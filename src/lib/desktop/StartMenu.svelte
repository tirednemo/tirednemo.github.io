<script lang="ts">
	import Grip from '@lucide/svelte/icons/grip';
	import type { App } from '#lib/apps/registry.ts';
	import LockedBadge from '#lib/vault/lock/LockedBadge.svelte';

	let { apps, games, onlaunch }: { apps: App[]; games: App[]; onlaunch: (app: App) => void } =
		$props();

	let open = $state(false);
	let menu = $state<HTMLElement>();
	let button: HTMLButtonElement;

	function pick(app: App) {
		open = false;
		onlaunch(app);
	}

	function closeOnOutside(e: PointerEvent) {
		const target = e.target as Node;
		if (open && !menu?.contains(target) && !button.contains(target)) open = false;
	}

	function closeOnEscape(e: KeyboardEvent) {
		if (!open || e.key !== 'Escape') return;
		open = false;
		button.focus();
	}
</script>

<svelte:window onpointerdown={closeOnOutside} onkeydown={closeOnEscape} />

{#snippet entries(list: App[])}
	{#each list as app (app.name)}
		<li>
			<button
				type="button"
				onclick={() => pick(app)}
				class="flex w-full items-center gap-3 px-3 py-2 text-left text-xs font-bold text-text hover:bg-theme hover:text-bg focus-visible:bg-theme focus-visible:text-bg pointer-coarse:py-2.75"
			>
				<app.icon class="size-4 flex-none" />
				<span class="flex-1">{app.name}</span>
				{#if app.locked}
					<LockedBadge />
				{/if}
			</button>
		</li>
	{/each}
{/snippet}

<button
	bind:this={button}
	type="button"
	aria-expanded={open}
	onclick={() => (open = !open)}
	class="flex h-9 w-29 flex-none items-center justify-center gap-2 bg-theme text-sm font-bold text-bg shadow-hard hover:bg-white"
>
	<Grip class="size-4.5" strokeWidth={3} />
	SYSTEMS
</button>

{#if open}
	<ul
		bind:this={menu}
		class="absolute bottom-full left-2.5 mb-1 grid w-56 animate-appear border-2 border-bg bg-surface py-1 shadow-window motion-reduce:animate-none short:w-112 short:grid-cols-2"
	>
		{@render entries(apps)}
		<li
			class="col-span-full mx-3 my-1 flex items-center gap-2 text-[9px] text-muted"
			aria-hidden="true"
		>
			GAMES
			<span class="h-px flex-1 bg-line"></span>
		</li>
		{@render entries(games)}
	</ul>
{/if}
