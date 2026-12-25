<script lang="ts">
	import type { LucideIcon } from '@lucide/svelte';
	import Compass from '@lucide/svelte/icons/compass';
	import Minimize2 from '@lucide/svelte/icons/minimize-2';
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import type { Look, Step } from './look.svelte.ts';

	let { look, onreset, onleave }: { look: Look; onreset: () => void; onleave: () => void } =
		$props();

	const frame = 'border-2 border-white/60 bg-bg/70 backdrop-blur-sm';
	const button =
		'flex size-9 items-center justify-center rounded-full text-white select-none touch-none hover:text-theme active:bg-theme active:text-bg pointer-coarse:size-11';
</script>

<!-- a click from the keyboard comes with no pointer, so it moves by one step -->
{#snippet zoom(label: string, step: Step, Icon: LucideIcon)}
	<button
		type="button"
		class={button}
		aria-label={label}
		title={label}
		onpointerdown={() => look.hold(step)}
		onpointerleave={look.releaseButton}
		onpointercancel={look.releaseButton}
		onclick={(e) => e.detail === 0 && look.nudge(step, 6)}
	>
		<Icon class="size-4" />
	</button>
{/snippet}

<!-- side by side where there is no height to stack them -->
<div
	class="absolute right-3 bottom-3 flex flex-col items-center gap-2 short:flex-row"
	role="group"
	aria-label="Camera controls"
>
	<button
		type="button"
		class={[button, frame]}
		aria-label="Back to the diorama"
		title="Back to the diorama (Esc)"
		onclick={onleave}
	>
		<Minimize2 class="size-4" />
	</button>
	<button
		type="button"
		class={[button, frame, 'size-11']}
		aria-label="Reset view"
		title="Reset view (R)"
		onclick={onreset}
	>
		<Compass class="size-6" style="transform: rotate({-look.view.yaw}deg)" />
	</button>
	<div class={['flex flex-col items-center overflow-hidden rounded-full short:flex-row', frame]}>
		{@render zoom('Zoom in', { zoom: 0.025 }, Plus)}
		<span class="h-px w-5 bg-white/40 short:h-5 short:w-px"></span>
		{@render zoom('Zoom out', { zoom: -0.025 }, Minus)}
	</div>
</div>
