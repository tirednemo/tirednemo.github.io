<script lang="ts">
	import MapPin from '@lucide/svelte/icons/map-pin';
	import PanelRight from '@lucide/svelte/icons/panel-right';
	import { dhakaStamp } from '#lib/shared/dhaka.ts';
	import { cams } from '#lib/vault/monitor/cams.ts';
	import FeedTile from '#lib/vault/monitor/FeedTile.svelte';

	let {
		index,
		time,
		hidden,
		onselect
	}: {
		/** the camera on show */
		index: number;
		time: Date;
		/** the list steps aside for a card, and comes back after it */
		hidden: boolean;
		onselect: (index: number) => void;
	} = $props();

	let open = $state(false);
	const label = $derived(open ? 'Hide camera list' : 'Show camera list');
</script>

<div class="absolute top-2.5 left-3 flex items-center gap-2 text-[11px] font-bold">
	<button
		type="button"
		onclick={() => (open = !open)}
		aria-expanded={open}
		aria-label={label}
		title={label}
		class={[
			'hit relative flex h-6.5 items-center border-2 px-1.5 hover:border-theme',
			open ? 'border-theme bg-theme text-bg' : 'border-line bg-bg/85 text-white'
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
	<span class="hidden @xs:inline">{dhakaStamp(time)}</span>
</div>

{#if open && !hidden}
	<aside
		class="absolute top-12 bottom-15 left-3 flex window-body w-40 flex-col gap-2 border-2 border-line bg-bg/85 p-2 pointer-coarse:bottom-17"
		aria-label="Cameras"
	>
		{#each cams as cam, i (cam.name)}
			<FeedTile
				{cam}
				{time}
				index={i}
				compact
				current={i === index}
				onclick={cam.image ? () => onselect(i) : undefined}
			/>
		{/each}
	</aside>
{/if}
