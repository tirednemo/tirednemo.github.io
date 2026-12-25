<script lang="ts">
	import { onMount } from 'svelte';

	let {
		label,
		width,
		height,
		stats,
		banner,
		frame,
		onleave,
		canvas = $bindable()
	}: {
		label: string;
		/** the size of the board in the game's own units, whatever size it is shown at */
		width: number;
		height: number;
		stats: { label: string; value: string | number }[];
		/** the words over the board while nothing is moving */
		banner: { title: string; text: string; note?: string; good?: boolean } | null;
		/** moves the game on by this many seconds and draws it */
		frame: (seconds: number, g: CanvasRenderingContext2D) => void;
		/** the visitor looked away */
		onleave: () => void;
		canvas?: HTMLCanvasElement;
	} = $props();

	let roomX = $state(0);
	let roomY = $state(0);
	const scale = $derived(Math.max(Math.min(roomX / width, roomY / height), 0.1));

	onMount(() => {
		const g = canvas!.getContext('2d')!;
		let last = performance.now();
		let id = requestAnimationFrame(function loop(now) {
			// as many pixels as the screen really has, so it stays sharp at any size
			const ratio = scale * Math.min(devicePixelRatio, 2);
			const w = Math.round(width * ratio);
			const h = Math.round(height * ratio);
			if (canvas!.width !== w || canvas!.height !== h) {
				canvas!.width = w;
				canvas!.height = h;
			}
			g.setTransform(w / width, 0, 0, h / height, 0, 0);
			frame(Math.min((now - last) / 1000, 0.05), g);
			last = now;
			id = requestAnimationFrame(loop);
		});
		return () => cancelAnimationFrame(id);
	});
</script>

<svelte:window onblur={onleave} />
<svelte:document onvisibilitychange={() => document.hidden && onleave()} />

<div
	class="flex flex-none justify-between gap-4 border-b-2 border-line bg-panel px-4 py-2 font-mono text-xs"
>
	{#each stats as stat (stat.label)}
		<p class="text-muted">{stat.label} <b class="text-theme">{stat.value}</b></p>
	{/each}
</div>

<div class="relative m-3 min-h-0 flex-1" bind:clientWidth={roomX} bind:clientHeight={roomY}>
	<div
		class="absolute left-1/2 -translate-x-1/2 outline-2 outline-line"
		style:width="{width * scale}px"
		style:height="{height * scale}px"
	>
		<canvas bind:this={canvas} aria-label={label} class="size-full"></canvas>
		{#if banner}
			<div
				class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-bg/85 px-4 text-center font-mono"
				role="status"
			>
				<p class={['text-xl font-bold', banner.good ? 'text-success' : 'text-theme']}>
					{banner.title}
				</p>
				<p class="text-xs text-text">{banner.text}</p>
				{#if banner.note}<p class="text-xs text-muted">{banner.note}</p>{/if}
			</div>
		{/if}
	</div>
</div>
