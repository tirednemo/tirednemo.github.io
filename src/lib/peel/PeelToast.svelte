<script lang="ts">
	import X from '@lucide/svelte/icons/x';
	import { vault, type Remark } from '#lib/vault/lock/vault.svelte.ts';

	let {
		text,
		kind,
		class: className,
		onopen,
		onclose
	}: {
		/** **bold** words stand out */
		text: string;
		kind: Remark;
		class?: string;
		onopen: () => void;
		onclose: () => void;
	} = $props();

	const parts = $derived(text.split(/\*\*(.+?)\*\*/));
</script>

{#snippet speech()}
	<span class="block font-bold text-theme">PEEL&gt;</span>
	{#each parts as part, i (i)}{#if i % 2}<strong class="text-theme">
				{part}
			</strong>{:else}{part}{/if}{/each}
{/snippet}

<div
	class={[
		'absolute right-0 flex w-72 max-w-[calc(100vw-2.5rem)] items-start gap-2 border-2 bg-surface p-3 font-mono text-xs leading-4.5 shadow-hard',
		vault.deadline ? 'border-danger' : 'border-theme',
		className
	]}
>
	{#if kind === 'note'}
		<button type="button" onclick={onopen} class="flex-1 text-left">{@render speech()}</button>
	{:else}
		<p class="flex-1">{@render speech()}</p>
	{/if}
	{#if kind !== 'clue'}
		<button
			type="button"
			onclick={onclose}
			class="hit relative text-muted hover:text-white"
			aria-label="Dismiss"
		>
			<X class="size-3.5" />
		</button>
	{/if}
</div>
