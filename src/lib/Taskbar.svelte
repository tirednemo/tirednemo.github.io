<script module lang="ts">
	import type { LucideIcon } from '@lucide/svelte';

	type MenuItem = { label: string; icon: LucideIcon; badge?: string };
</script>

<script lang="ts" generics="T extends MenuItem">
	import Grip from '@lucide/svelte/icons/grip';
	import SocialLinks from '#lib/SocialLinks.svelte';
	import { dhakaClock } from '#lib/shared/dhaka.ts';
	import { trust } from '#lib/vault/lock/vault.svelte.ts';

	let { apps, games, onlaunch }: { apps: T[]; games: T[]; onlaunch: (app: T) => void } = $props();

	const tones = { AUTHORIZED: 'text-success', COMPROMISED: 'text-danger' };

	let open = $state(false);
	let menu = $state<HTMLElement>();
	let button = $state<HTMLButtonElement>();

	function pick(app: T) {
		open = false;
		onlaunch(app);
	}

	function closeOnOutside(e: PointerEvent) {
		const target = e.target as Node;
		if (open && !menu?.contains(target) && !button?.contains(target)) open = false;
	}

	function closeOnEscape(e: KeyboardEvent) {
		if (!open || e.key !== 'Escape') return;
		open = false;
		button?.focus();
	}

	let now = $state(new Date());

	$effect(() => {
		const timer = setInterval(() => (now = new Date()), 1000);
		return () => clearInterval(timer);
	});
</script>

<svelte:window onpointerdown={closeOnOutside} onkeydown={closeOnEscape} />

{#snippet entries(list: T[])}
	{#each list as app (app.label)}
		<li>
			<button
				type="button"
				role="menuitem"
				onclick={() => pick(app)}
				class="flex w-full items-center gap-3 px-3 py-2 text-left text-xs font-bold text-text hover:bg-theme hover:text-bg focus-visible:bg-theme focus-visible:text-bg"
			>
				<app.icon class="size-4 flex-none" />
				<span class="flex-1">{app.label}</span>
				{#if app.badge}
					<span class="bg-locked px-1 py-px text-[8px] text-white">{app.badge}</span>
				{/if}
			</button>
		</li>
	{/each}
{/snippet}

<footer
	class="relative flex h-12 animate-appear items-center justify-between border-t-2 border-line bg-surface pl-2.5 font-mono [animation-delay:350ms] motion-reduce:animate-none"
>
	<div class="flex items-center gap-3">
		<button
			bind:this={button}
			type="button"
			aria-haspopup="menu"
			aria-expanded={open}
			onclick={() => (open = !open)}
			class="flex h-9 w-29 items-center justify-center gap-2 bg-theme text-sm font-bold text-bg shadow-hard"
		>
			<Grip class="size-4.5" strokeWidth={3} />
			SYSTEMS
		</button>
		<span class="h-7 w-px bg-line"></span>
		{#if open}
			<ul
				bind:this={menu}
				role="menu"
				class="absolute bottom-full left-2.5 z-30 mb-1 flex w-56 animate-appear flex-col border-2 border-bg bg-surface py-1 font-mono shadow-window motion-reduce:animate-none"
			>
				{@render entries(apps)}
				<li role="separator" class="mx-3 my-1 flex items-center gap-2 text-[9px] text-muted">
					GAMES
					<span class="h-px flex-1 bg-line"></span>
				</li>
				{@render entries(games)}
			</ul>
		{/if}
	</div>

	<div class="flex h-full items-center gap-3.5 border-l border-line pr-2.5 pl-4 text-muted">
		<SocialLinks />
		<div class="hidden flex-col items-end text-[9px] leading-3.25 tracking-[1px] sm:flex">
			<span class={['font-bold', tones[trust()]]}>STATUS: {trust()}</span>
			<span>USER: TASNIM</span>
		</div>
		<span class="text-base font-bold text-theme">
			{dhakaClock(now)}
		</span>
	</div>
</footer>
