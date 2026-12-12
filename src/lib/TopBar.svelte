<script lang="ts">
	let { onpoweroff }: { onpoweroff: () => void } = $props();

	import Power from '@lucide/svelte/icons/power';
	import Volume from '@lucide/svelte/icons/volume-2';
	import VolumeOff from '@lucide/svelte/icons/volume-x';
	import { sound, toggleMute } from '#lib/sound.svelte.ts';
</script>

<header
	class="flex h-8.5 animate-appear items-center justify-between border-b border-line bg-surface px-4.5 [animation-delay:350ms] motion-reduce:animate-none"
>
	<span class="text-[13px] font-bold tracking-tight text-white">BANANA_OS v4.71</span>
	<div class="flex gap-3.5 text-muted">
		<button
			type="button"
			class="hover:text-theme"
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
			class="hover:text-danger"
			aria-label="Restart"
			title="Restart"
			onclick={onpoweroff}
		>
			<Power class="size-4" />
		</button>
	</div>
</header>
