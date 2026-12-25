<script lang="ts">
	import Static from '#lib/Static.svelte';
	import { still, type Cam } from './cams.ts';

	let {
		cam,
		time,
		index,
		compact = false,
		current = false,
		busy = false,
		onclick
	}: {
		cam: Cam;
		/** a ticking clock, so the picture changes with the room */
		time: Date;
		index: number;
		compact?: boolean;
		current?: boolean;
		busy?: boolean;
		onclick?: () => void;
	} = $props();

	const tile = $derived([
		'scanlines relative flex aspect-video w-full items-center justify-center border-2 bg-[#101010]',
		compact ? 'text-[8px]' : 'text-[9px] tracking-[0.5px] @lg:text-[10px]',
		current ? 'border-theme' : 'border-line',
		onclick && 'group hover:border-theme'
	]);
	const picture = $derived(still(cam, time));
	const label = $derived(`CAM 0${index + 1} · ${cam.name}`);
</script>

{#snippet feed()}
	{#if cam.image}
		<!-- a still of the room, with a faint flicker so it reads as live -->
		<img src={picture} alt="" class="absolute inset-0 size-full object-cover" />
		<Static class="opacity-[0.14] mix-blend-screen" />
		<span class="absolute inset-0 scanlines opacity-40"></span>
	{:else}
		<Static />
	{/if}
	<span class="absolute top-1.5 left-1 bg-black/70 px-1 font-bold text-white">{label}</span>
	{#if !compact}
		<span class="absolute top-2 right-1.5 bg-black/70 px-1 font-bold text-danger">REC</span>
	{/if}
{/snippet}

{#if onclick}
	<button
		type="button"
		{onclick}
		disabled={busy}
		aria-label="Open {label}"
		aria-current={current}
		class={tile}
	>
		{@render feed()}
		{#if !compact}
			<span
				class="relative bg-black/70 px-2 py-1 font-bold text-theme opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
			>
				{busy ? 'CONNECTING...' : 'CLICK TO OPEN'}
			</span>
		{/if}
	</button>
{:else}
	<div class={tile}>{@render feed()}</div>
{/if}
