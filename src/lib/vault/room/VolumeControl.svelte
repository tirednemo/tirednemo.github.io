<script lang="ts">
	import Volume from '@lucide/svelte/icons/volume-2';
	import VolumeOff from '@lucide/svelte/icons/volume-x';
	import { setVolume, sound, toggleMute } from '#lib/shared/sound.svelte.ts';

	const label = $derived(sound.muted ? 'Unmute' : 'Mute');
</script>

<div
	class="absolute bottom-3 left-3 z-10 flex h-9 items-center gap-2 rounded-full border-2 border-white/60 bg-bg/70 pr-3 backdrop-blur-sm pointer-coarse:h-11"
>
	<button
		type="button"
		onclick={toggleMute}
		aria-label={label}
		title={label}
		class="flex size-8 items-center justify-center rounded-full text-white hover:text-theme pointer-coarse:size-10"
	>
		{#if sound.muted}
			<VolumeOff class="size-4" />
		{:else}
			<Volume class="size-4" />
		{/if}
	</button>
	<input
		type="range"
		min="0"
		max="1"
		step="0.05"
		value={sound.volume}
		oninput={(e) => setVolume(e.currentTarget.valueAsNumber)}
		aria-label="Volume"
		class="h-full w-20 accent-theme"
	/>
</div>
