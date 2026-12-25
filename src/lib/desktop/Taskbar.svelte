<script lang="ts">
	import type { App } from '#lib/apps/registry.ts';
	import { dhakaClock } from '#lib/shared/dhaka.ts';
	import { trust } from '#lib/vault/lock/vault.svelte.ts';
	import SocialLinks from './SocialLinks.svelte';
	import StartMenu from './StartMenu.svelte';

	let {
		apps,
		games,
		windowOpen,
		onlaunch
	}: { apps: App[]; games: App[]; windowOpen: boolean; onlaunch: (app: App) => void } = $props();

	const tones = { AUTHORIZED: 'text-success', COMPROMISED: 'text-danger' };

	let now = $state(new Date());

	$effect(() => {
		const timer = setInterval(() => (now = new Date()), 1000);
		return () => clearInterval(timer);
	});
</script>

<footer
	class={[
		'relative z-30 flex h-12 flex-none animate-appear items-center justify-between border-t-2 border-line bg-surface pl-2.5 font-mono [animation-delay:350ms] motion-reduce:animate-none',
		windowOpen && 'short:hidden'
	]}
>
	<StartMenu {apps} {games} {onlaunch} />

	<div
		class="flex h-full items-center gap-3.5 border-l border-line pr-2.5 pl-4 text-muted pointer-coarse:gap-5"
	>
		<SocialLinks />
		<div class="hidden flex-col items-end text-[9px] leading-3.25 tracking-[1px] sm:flex">
			<span class={['font-bold', tones[trust()]]}>STATUS: {trust()}</span>
			<span>USER: TASNIM</span>
		</div>
		<span class="text-base font-bold whitespace-nowrap text-theme">
			{dhakaClock(now)}
		</span>
	</div>
</footer>
