<script lang="ts">
	import Power from '@lucide/svelte/icons/power';
	import Volume from '@lucide/svelte/icons/volume-2';
	import VolumeOff from '@lucide/svelte/icons/volume-x';
	import { sound, toggleMute } from '#lib/shared/sound.svelte.ts';
	import { countdown, vault } from '#lib/vault/lock/vault.svelte.ts';

	let { onpoweroff }: { onpoweroff: () => void } = $props();
</script>

<header
	class={[
		'relative flex h-8.5 flex-none animate-appear items-center justify-between border-b px-4.5 [animation-delay:350ms] motion-reduce:animate-none',
		vault.deadline ? 'border-danger bg-danger' : 'border-line bg-surface'
	]}
>
	<h1 class="text-[13px] font-bold tracking-tight text-white">BANANA_OS v4.71</h1>
	{#if vault.deadline}
		<p class="absolute inset-x-0 text-center font-mono text-xs font-extrabold text-white">
			<span role="alert" class="hidden md:inline">
				UNAUTHORIZED ACCESS DETECTED — LOCKDOWN INITIATED &nbsp;
			</span>
			<!-- outside the alert, so it is not announced every second -->
			<span class="text-base">{countdown()}</span>
		</p>
	{/if}
	<div
		class={[
			'relative flex gap-3.5 pointer-coarse:gap-6',
			vault.deadline ? 'text-white' : 'text-muted'
		]}
	>
		<button
			type="button"
			class="hit relative hover:text-theme"
			aria-label="Mute sounds"
			aria-pressed={sound.muted}
			onclick={toggleMute}
		>
			{#if sound.muted}
				<VolumeOff class="size-4" />
			{:else}
				<Volume class="size-4" />
			{/if}
		</button>
		<button
			type="button"
			class={['hit relative', vault.deadline ? 'hover:text-bg' : 'hover:text-danger']}
			aria-label="Restart"
			title="Restart"
			onclick={onpoweroff}
		>
			<Power class="size-4" />
		</button>
	</div>
</header>
