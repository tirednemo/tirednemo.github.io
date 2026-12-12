<script lang="ts">
	import type { LucideIcon } from '@lucide/svelte';

	let {
		label,
		icon: Icon,
		badge,
		onclick
	}: { label: string; icon: LucideIcon; badge?: string; onclick: () => void } = $props();
</script>

<button type="button" {onclick} class="flex w-23.5 flex-col items-center gap-1.5">
	<span class="relative flex size-13.5 items-center justify-center bg-theme text-bg shadow-hard">
		<Icon class="size-6.5" />
		{#if badge}
			<span class="absolute -top-2 -right-1 bg-locked px-1 py-px text-[8px] font-bold text-white">
				{badge}
			</span>
		{/if}
	</span>
	<span class="bg-bg px-1 py-0.5 text-[10px] font-bold whitespace-nowrap text-white">{label}</span>
</button>
