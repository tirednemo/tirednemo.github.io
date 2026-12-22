<script lang="ts">
	import Grip from '@lucide/svelte/icons/grip';
	import SocialLinks from '#lib/SocialLinks.svelte';
	import { dhakaClock } from '#lib/dhaka.ts';
	import { trust } from '#lib/vault.svelte.ts';

	const tones = { AUTHORIZED: 'text-success', COMPROMISED: 'text-danger' };

	let now = $state(new Date());

	$effect(() => {
		const timer = setInterval(() => (now = new Date()), 1000);
		return () => clearInterval(timer);
	});
</script>

<footer
	class="flex h-12 animate-appear items-center justify-between border-t-2 border-line bg-surface pl-2.5 font-mono [animation-delay:350ms] motion-reduce:animate-none"
>
	<div class="flex items-center gap-3">
		<button
			type="button"
			class="flex h-9 w-29 items-center justify-center gap-2 bg-theme text-sm font-bold text-bg shadow-hard"
		>
			<Grip class="size-4.5" strokeWidth={3} />
			SYSTEMS
		</button>
		<span class="h-7 w-px bg-line"></span>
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
