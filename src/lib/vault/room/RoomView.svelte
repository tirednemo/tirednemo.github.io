<script lang="ts">
	import { Canvas } from '@threlte/core';
	import { onMount, tick, untrack } from 'svelte';
	import { SvelteSet } from 'svelte/reactivity';
	import { NoToneMapping, PCFShadowMap } from 'three';
	import { slug, track } from '#lib/shared/analytics.ts';
	import { dhakaNow, isNight } from '#lib/shared/dhaka.ts';
	import { isMobile } from '#lib/shared/screen.svelte.ts';
	import { sound } from '#lib/shared/sound.svelte.ts';
	import Static from '#lib/ui/Static.svelte';
	import { cams } from '#lib/vault/monitor/cams.ts';
	import type { Arrow, Item, Mark, Room } from '#lib/vault/scenes/index.js';
	import { ambienceOf } from './ambience.ts';
	import { ambient, muffle, playEffect, setLevel } from './audio.ts';
	import CameraList from './CameraList.svelte';
	import { Look } from './look.svelte.ts';
	import LookControls from './LookControls.svelte';
	import Markers from './Markers.svelte';
	import { takeOverPageZoom } from './page-zoom.ts';
	import Popup from './Popup.svelte';
	import RoomScene from './RoomScene.svelte';
	import VolumeControl from './VolumeControl.svelte';

	let { index: first = 0 }: { index?: number } = $props();

	let index = $state(untrack(() => first));
	const camera = $derived(cams[index].name);
	let time = $state(new Date());

	// three.js and the models only load once the vault is opened
	let scenes = $state.raw<typeof import('#lib/vault/scenes/index.js')>();
	let failed = $state(false);
	/** what the room looks like right now; when it changes, the room is built again to match */
	let lookKey = $state('');
	const room = $derived.by((): Room | undefined => {
		void lookKey;
		return scenes?.roomAt(index);
	});

	let surface: HTMLElement;
	let width = $state(0);
	let height = $state(0);

	const look = new Look();
	let inside = $state(false);
	/** where you stand once inside: 0 in the middle, 1 to 4 in the corners */
	let spot = $state(0);

	/** the thing being looked at, and whether the camera has arrived there */
	let active = $state.raw<Item | null>(null);
	let arrived = $state(false);
	const seen = new SvelteSet<Item>();
	let cardButton = $state<HTMLButtonElement>();

	// where things are on the screen, kept up to date by RoomScene
	let marks = $state<Mark[]>([]);
	const arrows = $state<Arrow[]>(
		Array.from({ length: 5 }, () => ({ x: 0, y: 0, show: false, turn: 0, size: 1 }))
	);

	const focusRoom = () => surface?.focus({ preventScroll: true });

	/** show the room afresh: another one, or this one built again */
	function refresh() {
		lookKey = scenes!.lookKey(index);
		marks = room!.items.map(() => ({ x: 0, y: 0, show: false }));
		active = null;
		arrived = false;
	}

	function select(i: number) {
		index = i;
		refresh();
		inside = false;
		stepToMiddle();
		focusRoom();
	}

	function stepToMiddle() {
		spot = 0;
		look.standInMiddle();
		look.reset(room?.look);
	}

	function stepInside() {
		stepToMiddle();
		inside = true;
		focusRoom();
	}

	function leave() {
		inside = false;
		focusRoom();
	}

	/** go and stand somewhere else in the room */
	function walk(to: number) {
		spot = to;
		if (to) look.standInCorner(room!.corners[to - 1]);
		else look.standInMiddle();
		focusRoom();
	}

	function focus(item: Item) {
		track(`vault:item:${slug(camera)}:${slug(item.title)}`);
		active = item;
		arrived = false;
		seen.add(item);
		if (item.sound) playEffect(item.sound);
		// in the click itself, or a browser takes it for a pop-up
		if (item.link && !item.kind) window.open(item.link, '_blank', 'noopener,noreferrer');
		setTimeout(() => {
			if (active !== item) return;
			arrived = true;
			void tick().then(() => cardButton?.focus({ preventScroll: true }));
		}, 650);
	}

	function zoomOut() {
		active = null;
		arrived = false;
		focusRoom();
	}

	/** one step back out, or false with nothing left to back out of */
	function backOut() {
		if (active) zoomOut();
		else if (inside && spot) walk(0);
		else if (inside) inside = false;
		else return false;
		return true;
	}

	function keydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			// Escape goes on to close the window
			if (backOut()) e.preventDefault();
			return;
		}
		if (!inside || active || e.ctrlKey || e.metaKey || e.altKey) return;
		if (e.key.toLowerCase() === 'r') look.reset(room?.look);
		else if (look.press(e)) e.preventDefault();
	}

	/** beside the thing it is about, or in the corner when there is no room beside it */
	const cardPosition = $derived.by(() => {
		const mark = active && room && marks[room.items.indexOf(active)];
		if (!mark || width <= 520) return `left:12px;top:${height < 320 ? 8 : 64}px`;
		const left = Math.min(Math.max(mark.x + 56, 12), width - 300);
		const top = Math.max(Math.min(Math.max(mark.y - 90, 56), height - 230), 8);
		return `left:${left}px;top:${top}px`;
	});

	async function load() {
		try {
			scenes = await import('#lib/vault/scenes/index.js');
			refresh();
			await tick();
			focusRoom();
		} catch {
			failed = true;
		}
	}

	onMount(() => {
		void load();
		const ready = () => inside && !active;
		const givePageZoomBack = takeOverPageZoom({
			by: (share) => ready() && look.zoomBy(share),
			step: (zoom) => ready() && look.nudge({ zoom }),
			reset: () => ready() && look.reset(room?.look)
		});
		const clock = setInterval(() => {
			time = new Date();
			// past dusk, dawn or a change of what she is doing
			if (scenes && scenes.lookKey(index) !== lookKey) {
				refresh();
				seen.clear();
			}
		}, 1000);
		return () => {
			clearInterval(clock);
			givePageZoomBack();
			look.stop();
		};
	});

	$effect(() => {
		void lookKey;
		ambient(scenes ? ambienceOf(camera) : null);
		return () => ambient(null);
	});
	$effect(() => setLevel(sound.volume));
	// a card open dulls the ambient so its effect comes through
	$effect(() => muffle(!!active?.kind && arrived));
	$effect(() => {
		if (!room) return;
		const { userData } = room.scene;
		userData.cue = playEffect;
		return () => delete userData.cue;
	});

	$effect(() => {
		if (scenes) track(`vault:feed:${slug(camera)}`);
	});
	$effect(() => {
		if (inside) track('vault:inside');
	});
</script>

<svelte:window onpointerup={look.releaseButton} onblur={look.stop} />

<!-- the container takes keyboard focus, so the arrow keys work whenever the picture does -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	bind:this={surface}
	tabindex="-1"
	onkeydown={keydown}
	onkeyup={(e) => look.letGo(e)}
	class={[
		'@container relative min-h-0 flex-1 overflow-hidden bg-linear-to-b font-mono outline-none',
		isNight(dhakaNow(time)) ? 'from-[#0b1030] to-[#2f3f75]' : 'from-[#bfe6ff] to-[#fff4c4]'
	]}
	bind:clientWidth={width}
	bind:clientHeight={height}
>
	{#if room}
		<!-- the room was tuned for three r128, so no colour management or tone mapping -->
		<div class="absolute inset-0">
			<!-- RoomScene decides when to draw, and how sharply -->
			<Canvas
				renderMode="on-demand"
				shadows={PCFShadowMap}
				colorManagementEnabled={false}
				toneMapping={NoToneMapping}
			>
				<RoomScene {room} {inside} {active} {marks} view={look.view} {spot} {arrows} />
			</Canvas>
		</div>

		<VolumeControl />

		{#if !inside}
			<button type="button" class="group absolute inset-0 cursor-zoom-in" onclick={stepInside}>
				<!-- above the volume where the two would meet -->
				<span
					class="absolute bottom-17 left-1/2 -translate-x-1/2 bg-bg/85 px-3 py-1.5 text-[11px] font-bold whitespace-nowrap text-theme group-hover:bg-theme group-hover:text-bg @md:bottom-4"
				>
					{isMobile() ? 'TAP' : 'CLICK'} TO STEP INSIDE
				</span>
			</button>
		{:else if active}
			<button
				type="button"
				class="absolute inset-0 cursor-zoom-out"
				aria-label="Zoom out"
				onclick={zoomOut}
				tabindex="-1"
			></button>
		{:else}
			<div
				class={['absolute inset-0 touch-none', look.dragging ? 'cursor-grabbing' : 'cursor-grab']}
				role="presentation"
				onpointerdown={look.grab}
				onpointermove={look.drag}
				onpointerup={look.drop}
				onpointercancel={look.drop}
				onwheel={look.wheel}
			></div>
			<Markers items={room.items} {marks} {arrows} {seen} onwalk={walk} onfocus={focus} />
			<LookControls {look} onreset={() => look.reset(room.look)} onleave={leave} />
		{/if}

		<CameraList {index} {time} hidden={!!active} onselect={select} />

		{#if active?.kind && arrived}
			<Popup item={active} back={zoomOut} style={cardPosition} bind:focus={cardButton} />
		{/if}
	{:else}
		<div class="absolute inset-0 bg-[#101010]">
			<Static />
			<p
				class="absolute inset-0 flex items-center justify-center text-xs font-bold tracking-[3px] text-white [text-shadow:0_0_4px_#000]"
				role="status"
			>
				{failed ? 'FEED LOST. CLOSE THE VAULT AND TRY AGAIN' : 'CONNECTING...'}
			</p>
		</div>
	{/if}
</div>
