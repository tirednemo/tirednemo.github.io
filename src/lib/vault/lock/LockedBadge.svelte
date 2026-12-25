<script lang="ts">
	import { vault } from './vault.svelte.ts';

	let { class: className = '' }: { class?: string } = $props();
</script>

{#if !vault.unlocked}
	<span class={['bg-locked px-1 py-px text-[8px] font-bold text-white', className]}>LOCKED</span>
{/if}
