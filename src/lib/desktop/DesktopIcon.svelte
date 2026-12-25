<script lang="ts">
	import type { App } from '#lib/apps/registry.ts';
	import LockedBadge from '#lib/vault/lock/LockedBadge.svelte';

	let { app, onclick }: { app: App; onclick: () => void } = $props();
</script>

<button type="button" {onclick} class="group flex w-23.5 flex-col items-center gap-1.5">
	<span
		class={[
			'relative flex size-13.5 items-center justify-center',
			app.dir
				? 'bg-theme text-bg shadow-hard'
				: 'text-theme drop-shadow-[3px_3px_0_var(--color-screen)]'
		]}
	>
		<app.icon class={app.dir ? 'size-6.5' : 'size-13'} strokeWidth={app.dir ? 2 : 1.5} />
		{#if app.locked}
			<LockedBadge class="absolute -top-2 -right-1" />
		{/if}
	</span>
	<span
		class="bg-bg px-1 py-0.5 text-[10px] font-bold whitespace-nowrap text-white group-hover:bg-theme group-hover:text-bg"
	>
		{app.name}
	</span>
</button>
