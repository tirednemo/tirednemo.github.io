<script lang="ts">
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import Compass from '@lucide/svelte/icons/compass';
	import MapPin from '@lucide/svelte/icons/map-pin';
	import Minimize2 from '@lucide/svelte/icons/minimize-2';
	import Minus from '@lucide/svelte/icons/minus';
	import PanelRight from '@lucide/svelte/icons/panel-right';
	import Volume from '@lucide/svelte/icons/volume-2';
	import VolumeOff from '@lucide/svelte/icons/volume-x';
	import Plus from '@lucide/svelte/icons/plus';
	import { Canvas } from '@threlte/core';
	import { onMount, tick, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { NoToneMapping, PCFShadowMap } from 'three';
	import { activityNow, dhakaStamp, isNight } from '#lib/dhaka.ts';
	import { setVolume, sound, toggleMute } from '#lib/sound.svelte.ts';
	import Static from '#lib/Static.svelte';
	import { ambient, muffle, playEffect, setLevel, type Ambient } from './audio.ts';
	import { slug, track } from '#lib/analytics.ts';
	import { cams } from './cams.ts';
	import FeedTile from './FeedTile.svelte';
	import Popup from './Popup.svelte';
	import RoomScene from './RoomScene.svelte';
	import type { Arrow, Item, Mark, Room, View } from './scenes.js';

	let { index: first = 0 }: { index?: number } = $props();

	let index = $state(untrack(() => first));
	let roomAt = $state.raw<(index: number) => Room>();
	let lookKey: ((index: number) => string) | undefined;
	let look = $state('');
	const room = $derived.by(() => {
		void look;
		return roomAt?.(index) as Room;
	});
	let loaded = $state(false);
	let failed = $state(false);
	let active = $state.raw<Item | null>(null);
	let ready = $state(false);
	let marks = $state<Mark[]>([]);
	let boxWidth = $state(0);
	let boxHeight = $state(0);
	const seen = new SvelteSet<Item>();
	let time = $state(new Date());
	let card = $state<HTMLButtonElement>();
	let surface: HTMLElement;
	let sidebar = $state(false);
	let inside = $state(false);
	// where you stand once inside: 0 in the middle, 1 to 4 in the corners
	let spot = $state(0);
	let facing = 0;
	const arrows = $state<Arrow[]>(
		Array.from({ length: 5 }, () => ({ x: 0, y: 0, show: false, turn: 0, size: 1 }))
	);

	const start: View = { yaw: -40, pitch: -6, zoom: 1 };
	const view = $state<View>({ ...start });
	const limits = { pitch: 80, minZoom: 1, maxZoom: 4 };
	let holding: ReturnType<typeof setInterval> | undefined;

	type Step = { yaw?: number; pitch?: number; zoom?: number };

	const wrap = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;

	function nudge(step: Step, times = 1) {
		// turning all the way round wraps; looking up and down stops short of the poles
		view.yaw = wrap(view.yaw + (step.yaw ?? 0) * times);
		// with your back in a corner there is a quarter turn to look around in
		if (spot) view.yaw = wrap(facing + Math.min(45, Math.max(-45, wrap(view.yaw - facing))));
		view.pitch = Math.min(
			limits.pitch,
			Math.max(-limits.pitch, view.pitch + (step.pitch ?? 0) * times)
		);
		view.zoom = Math.min(
			limits.maxZoom,
			Math.max(limits.minZoom, view.zoom + (step.zoom ?? 0) * times)
		);
	}

	function hold(step: Step) {
		nudge(step, 6);
		clearInterval(holding);
		holding = setInterval(() => nudge(step), 40);
	}

	function release() {
		clearInterval(holding);
	}

	const keys: Record<string, Step> = {
		ArrowLeft: { yaw: -1.4 },
		ArrowRight: { yaw: 1.4 },
		ArrowUp: { pitch: 0.8 },
		ArrowDown: { pitch: -0.8 },
		'+': { zoom: 0.03 },
		'=': { zoom: 0.03 },
		'-': { zoom: -0.03 }
	};
	const down = new SvelteSet<string>();
	let keyLoop: ReturnType<typeof setInterval> | undefined;

	function keydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			// with nothing left to back out of, Escape goes on to close the window
			if (!active && !inside) return;
			if (active) home();
			else if (spot) walk(0);
			else inside = false;
			e.preventDefault();
			return;
		}
		if (!inside || active || e.ctrlKey || e.metaKey || e.altKey) return;
		const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
		if (key === 'r') return reset();
		if (!keys[key]) return;
		e.preventDefault();
		down.add(key);
		keyLoop ??= setInterval(() => down.forEach((held) => nudge(keys[held])), 33);
	}

	function keyup(e: KeyboardEvent) {
		down.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
		if (!down.size) stopKeys();
	}

	function stopKeys() {
		down.clear();
		clearInterval(keyLoop);
		keyLoop = undefined;
	}

	let dragging = $state(false);
	let last = { x: 0, y: 0 };

	function grab(e: PointerEvent) {
		if (e.button !== 0) return;
		dragging = true;
		last = { x: e.clientX, y: e.clientY };
		(e.currentTarget as Element).setPointerCapture(e.pointerId);
	}

	function drag(e: PointerEvent) {
		if (!dragging) return;
		const dx = e.clientX - last.x;
		const dy = e.clientY - last.y;
		last = { x: e.clientX, y: e.clientY };
		// the picture follows the hand, so the view turns the other way
		nudge({ yaw: -dx * (0.25 / view.zoom), pitch: dy * (0.2 / view.zoom) });
	}

	function wheel(e: WheelEvent) {
		// a pinch or ctrl+wheel arrives as ctrl+wheel and is handled at the window
		if (e.ctrlKey) return;
		e.preventDefault();
		nudge({ zoom: -e.deltaY * 0.002 * view.zoom });
	}

	const cardPosition = $derived.by(() => {
		if (!active || !room || boxWidth <= 520) return '';
		const mark = marks[room.items.indexOf(active)];
		if (!mark) return '';
		const left = Math.min(Math.max(mark.x + 56, 12), boxWidth - 300);
		const top = Math.min(Math.max(mark.y - 90, 56), boxHeight - 230);
		return `left:${left}px;top:${top}px`;
	});

	function reset() {
		if (spot) Object.assign(view, { yaw: facing, pitch: -14, zoom: 1 });
		else Object.assign(view, start, room?.look);
	}

	/** go and stand somewhere else in the room. In a corner you face the middle of it */
	function walk(to: number) {
		spot = to;
		view.zoom = 1;
		if (to) {
			const { x, z } = room.corners[to - 1];
			facing = (Math.atan2(-x, z) * 180) / Math.PI;
			reset();
		} else view.pitch = start.pitch;
		surface?.focus({ preventScroll: true });
	}

	// the clock crossed dusk, dawn or a change of what she is doing: the room is built again to match
	function lookChanged() {
		look = lookKey!(index);
		marks = room.items.map(() => ({ x: 0, y: 0, show: false }));
		active = null;
		ready = false;
		seen.clear();
	}

	function select(i: number) {
		index = i;
		look = lookKey!(i);
		marks = room.items.map(() => ({ x: 0, y: 0, show: false }));
		active = null;
		ready = false;
		inside = false;
		spot = 0;
		reset();
		surface.focus({ preventScroll: true });
	}

	onMount(() => {
		// three.js and the models only load once the vault is opened
		void (async () => {
			try {
				({ roomAt, lookKey } = await import('./scenes.js'));
				look = lookKey(index);
				marks = room.items.map(() => ({ x: 0, y: 0, show: false }));
				loaded = true;
				await tick();
				surface?.focus({ preventScroll: true });
			} catch {
				failed = true;
			}
		})();
		// pinch, ctrl+wheel and ctrl +/- zoom the room here, not the browser page
		const pinch = (e: WheelEvent) => {
			if (!e.ctrlKey) return;
			e.preventDefault();
			if (inside && !active) nudge({ zoom: -e.deltaY * 0.01 * view.zoom });
		};
		const zoomKeys = (e: KeyboardEvent) => {
			if (!(e.ctrlKey || e.metaKey) || !['+', '=', '-', '_', '0'].includes(e.key)) return;
			e.preventDefault();
			if (!inside || active) return;
			if (e.key === '0') reset();
			else nudge({ zoom: e.key === '+' || e.key === '=' ? 0.25 : -0.25 });
		};
		const stop = (e: Event) => e.preventDefault();
		window.addEventListener('wheel', pinch, { passive: false });
		window.addEventListener('keydown', zoomKeys);
		// Safari reports a pinch as a gesture
		document.addEventListener('gesturestart', stop);
		document.addEventListener('gesturechange', stop);
		const clock = setInterval(() => {
			time = new Date();
			if (lookKey && lookKey(index) !== look) lookChanged();
		}, 1000);
		return () => {
			clearInterval(clock);
			window.removeEventListener('wheel', pinch);
			window.removeEventListener('keydown', zoomKeys);
			document.removeEventListener('gesturestart', stop);
			document.removeEventListener('gesturechange', stop);
			stopKeys();
			clearInterval(holding);
		};
	});

	function focus(item: Item) {
		track(`vault:item:${slug(cams[index].name)}:${slug(item.title)}`);
		active = item;
		ready = false;
		seen.add(item);
		if (item.sound) playEffect(item.sound);
		// in the click itself, or a browser takes it for a pop-up
		if (item.link && !item.kind) window.open(item.link, '_blank', 'noopener,noreferrer');
		setTimeout(() => {
			if (active !== item) return;
			ready = true;
			void tick().then(() => card?.focus({ preventScroll: true }));
		}, 650);
	}

	function home() {
		active = null;
		ready = false;
		surface?.focus({ preventScroll: true });
	}

	// what the room sounds like: where it is, and what time it is in Dhaka
	function bed(): Ambient {
		const night = isNight();
		// typing and voices only while there are people in the office
		if (index === 0) return activityNow() === 'away' ? 'gpDay' : 'gpNight';
		if (index === 1) return night ? 'rain' : 'iutDay';
		if (activityNow() === 'sleep') return 'sleep';
		return night ? 'studioNight' : 'studioDay';
	}

	$effect(() => {
		void index;
		void look;
		ambient(loaded ? bed() : null);
		return () => ambient(null);
	});
	// a card open dulls the ambient so its effect comes through
	$effect(() => {
		if (loaded) track(`vault:feed:${slug(cams[index].name)}`);
	});
	$effect(() => {
		if (inside) track('vault:inside');
	});
	$effect(() => setLevel(sound.volume));
	$effect(() => muffle(!!active?.kind && ready));
	$effect(() => {
		if (!room) return;
		const scene = room.scene;
		scene.userData.cue = playEffect;
		return () => delete scene.userData.cue;
	});

	const pad =
		'flex size-9 items-center justify-center rounded-full border-2 border-white/60 bg-bg/70 text-white backdrop-blur-sm select-none touch-none hover:border-theme active:bg-theme active:text-bg';
</script>

<svelte:window
	onpointerup={release}
	onblur={() => {
		release();
		stopKeys();
	}}
/>

{#snippet control(label: string, step: Step, Icon: typeof Plus, extra = '')}
	<button
		type="button"
		class={[pad, extra]}
		aria-label={label}
		title={label}
		onpointerdown={() => hold(step)}
		onpointerleave={release}
		onpointercancel={release}
		onclick={(e) => e.detail === 0 && nudge(step, 6)}
	>
		<Icon class="size-4" />
	</button>
{/snippet}

<!-- the container takes keyboard focus, so the arrow keys work whenever the picture does -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={surface}
	tabindex="-1"
	onkeydown={keydown}
	onkeyup={keyup}
	class={[
		'relative min-h-0 flex-1 overflow-hidden bg-linear-to-b font-mono outline-none',
		look.startsWith('true') ? 'from-[#0b1030] to-[#2f3f75]' : 'from-[#bfe6ff] to-[#fff4c4]'
	]}
	bind:clientWidth={boxWidth}
	bind:clientHeight={boxHeight}
>
	{#if loaded && room}
		<!-- the room was tuned for three r128, so no colour management or tone mapping -->
		<div class="absolute inset-0">
			<!-- RoomScene decides when to draw, and how sharply -->
			<Canvas
				renderMode="on-demand"
				shadows={PCFShadowMap}
				colorManagementEnabled={false}
				toneMapping={NoToneMapping}
			>
				<RoomScene {room} {inside} {active} {marks} {view} {spot} {arrows} />
			</Canvas>
		</div>

		<div
			class="absolute bottom-3 left-3 z-10 flex h-9 items-center gap-2 rounded-full border-2 border-white/60 bg-bg/70 pr-3 backdrop-blur-sm"
		>
			<button
				type="button"
				onclick={toggleMute}
				aria-label={sound.muted ? 'Unmute' : 'Mute'}
				aria-pressed={sound.muted}
				title={sound.muted ? 'Unmute' : 'Mute'}
				class="flex size-8 items-center justify-center rounded-full text-white hover:text-theme"
			>
				{#if sound.muted}
					<VolumeOff class="size-4" />
				{:else}
					<Volume class="size-4" />
				{/if}
			</button>
			<input
				type="range"
				min="0"
				max="1"
				step="0.05"
				value={sound.volume}
				oninput={(e) => setVolume(e.currentTarget.valueAsNumber)}
				aria-label="Volume"
				class="w-20 accent-theme"
			/>
		</div>

		{#if !inside}
			<button
				type="button"
				class="group absolute inset-0 cursor-zoom-in"
				aria-label="Step inside the room"
				onclick={() => {
					spot = 0;
					reset();
					inside = true;
					surface.focus();
				}}
			>
				<span
					class="absolute bottom-4 left-1/2 -translate-x-1/2 bg-bg/85 px-3 py-1.5 text-[11px] font-bold text-theme group-hover:bg-theme group-hover:text-bg"
				>
					CLICK TO STEP INSIDE
				</span>
			</button>
		{/if}

		{#if inside && !active}
			<div
				class={['absolute inset-0 touch-none', dragging ? 'cursor-grabbing' : 'cursor-grab']}
				role="presentation"
				onpointerdown={grab}
				onpointermove={drag}
				onpointerup={() => (dragging = false)}
				onpointercancel={() => (dragging = false)}
				onwheel={wheel}
			></div>
		{/if}

		{#if active}
			<button
				type="button"
				class="absolute inset-0 cursor-zoom-out"
				aria-label="Zoom out"
				onclick={home}
				tabindex="-1"
			></button>
		{/if}

		<!-- arrows lying on the floor, like in a street view -->
		{#each arrows as arrow, i (i)}
			{#if arrow.show && inside && !active}
				<button
					type="button"
					onclick={() => walk(i)}
					aria-label={i ? `Walk to corner ${i}` : 'Walk to the middle'}
					title={i ? 'Walk to this corner' : 'Walk to the middle'}
					style:left="{arrow.x}px"
					style:top="{arrow.y}px"
					style:transform="scale({arrow.size})"
					class="group absolute -mt-8 -ml-8 flex size-16 items-center justify-center"
				>
					<span
						class="flex size-16 items-center justify-center rounded-full border-2 border-theme bg-bg/70 text-theme group-hover:bg-theme group-hover:text-bg group-focus-visible:border-theme"
						style:transform="perspective(160px) rotateX(52deg) rotateZ({arrow.turn}deg)"
					>
						<ChevronUp class="size-11" strokeWidth={3.5} />
					</span>
				</button>
			{/if}
		{/each}

		{#each room.items as item, i (item)}
			{#if marks[i]?.show && inside && !active}
				<button
					type="button"
					onclick={() => focus(item)}
					aria-label="Look at {item.title}"
					style:left="{marks[i].x}px"
					style:top="{marks[i].y}px"
					style:animation-delay="{i * 0.4}s"
					class={[
						'absolute -mt-5.5 -ml-5.5 size-11 animate-twinkle text-3xl text-white [text-shadow:0_0_2px_#c47a00,0_0_2px_#c47a00,0_0_14px_#ffb800] motion-reduce:animate-none',
						seen.has(item) && 'opacity-60'
					]}
				>
					✦
				</button>
			{/if}
		{/each}

		<div class="absolute top-2.5 left-3 flex items-center gap-2 text-[11px] font-bold">
			<button
				type="button"
				onclick={() => (sidebar = !sidebar)}
				aria-expanded={sidebar}
				aria-label={sidebar ? 'Hide camera list' : 'Show camera list'}
				title={sidebar ? 'Hide camera list' : 'Show camera list'}
				class={[
					'flex h-6.5 items-center border-2 px-1.5 hover:border-theme',
					sidebar ? 'border-theme bg-theme text-bg' : 'border-line bg-bg/85 text-white'
				]}
			>
				<PanelRight class="size-3.5" />
			</button>
			<span class="pointer-events-none bg-bg/85 px-2 py-1 text-theme">CAM 0{index + 1}</span>
			<span class="pointer-events-none flex items-center gap-1.5 bg-theme px-2 py-1 text-bg">
				<MapPin class="size-3.5" />
				{cams[index].name}
			</span>
		</div>
		<div
			class="pointer-events-none absolute top-2.5 right-3 flex gap-3 bg-bg/85 px-2 py-1 text-[11px] font-bold text-white"
		>
			<span class="text-danger">● REC</span>
			<span>{dhakaStamp(time)}</span>
		</div>

		{#if sidebar && !active}
			<aside
				class="absolute top-12 bottom-3 left-3 flex window-body w-40 flex-col gap-2 border-2 border-line bg-bg/85 p-2"
				aria-label="Cameras"
			>
				{#each cams as cam, i (cam.name)}
					<FeedTile
						{cam}
						{time}
						index={i}
						compact
						current={i === index}
						onclick={cam.image ? () => select(i) : undefined}
					/>
				{/each}
			</aside>
		{/if}

		{#if inside && !active}
			<div
				class="absolute right-3 bottom-3 flex flex-col items-center gap-2"
				role="group"
				aria-label="Camera controls"
			>
				<button
					type="button"
					class={pad}
					aria-label="Back to the diorama"
					title="Back to the diorama (Esc)"
					onclick={() => {
						inside = false;
						surface.focus();
					}}
				>
					<Minimize2 class="size-4" />
				</button>
				<button
					type="button"
					class={[pad, 'size-11']}
					aria-label="Reset view"
					title="Reset view"
					onclick={reset}
				>
					<Compass class="size-6" style="transform: rotate({-view.yaw}deg)" />
				</button>
				<div
					class="flex flex-col items-center overflow-hidden rounded-full border-2 border-white/60 bg-bg/70 backdrop-blur-sm"
				>
					{@render control('Zoom in', { zoom: 0.025 }, Plus, 'border-0')}
					<span class="h-px w-5 bg-white/40"></span>
					{@render control('Zoom out', { zoom: -0.025 }, Minus, 'border-0')}
				</div>
			</div>
		{/if}

		{#if active?.kind && ready}
			<Popup item={active} back={home} style={cardPosition} bind:focus={card} />
		{/if}
	{:else}
		<div class="absolute inset-0 bg-[#101010]">
			<Static />
			<p
				class="absolute inset-0 flex items-center justify-center text-xs font-bold tracking-[3px] text-white [text-shadow:0_0_4px_#000]"
			>
				{failed ? 'FEED LOST' : 'CONNECTING...'}
			</p>
		</div>
	{/if}
</div>
