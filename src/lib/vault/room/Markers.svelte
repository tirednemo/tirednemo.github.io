<script lang="ts">
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import type { Arrow, Item, Mark } from '#lib/vault/scenes/index.js';

	let {
		items,
		marks,
		arrows,
		seen,
		onwalk,
		onfocus
	}: {
		items: Item[];
		/** where each item is on the screen, in the same order */
		marks: Mark[];
		arrows: Arrow[];
		seen: Set<Item>;
		onwalk: (spot: number) => void;
		onfocus: (item: Item) => void;
	} = $props();
</script>

<!-- arrows lying on the floor, like in a street view -->
{#each arrows as arrow, i (i)}
	{#if arrow.show}
		<button
			type="button"
			onclick={() => onwalk(i)}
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

{#each items as item, i (item)}
	{#if marks[i]?.show}
		<button
			type="button"
			onclick={() => onfocus(item)}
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
