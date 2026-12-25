<script module lang="ts">
	const placements = {
		main: 'roomy:top-10 roomy:left-48 roomy:h-159 roomy:max-h-[calc(100%-4rem)] roomy:w-194.5 roomy:max-w-[calc(100%-13.5rem)] roomy:two-columns:left-60 roomy:two-columns:max-w-[max(100%-21rem,24rem)]',
		viewer:
			'roomy:top-24 roomy:left-60 roomy:h-130 roomy:max-h-[calc(100%-7rem)] roomy:w-158 roomy:max-w-[calc(100%-16.5rem)] roomy:lg:left-90 roomy:lg:max-w-[calc(100%-24rem)]'
	};
</script>

<script lang="ts">
	import type { LucideIcon } from '@lucide/svelte';
	import Square from '@lucide/svelte/icons/square';
	import X from '@lucide/svelte/icons/x';
	import { onDestroy, onMount, type Snippet } from 'svelte';
	import { isSmall } from '#lib/shared/screen.svelte.ts';
	import { windows } from './windows.svelte.ts';

	let {
		title,
		icon: Icon,
		onclose,
		children,
		placement = 'main'
	}: {
		title: string;
		icon: LucideIcon;
		onclose: () => void;
		children: Snippet;
		placement?: keyof typeof placements;
	} = $props();

	let section: HTMLElement;
	let header: HTMLElement;
	let maximized = $state(false);

	let x = $state(0);
	let y = $state(0);
	let grabX = 0;
	let grabY = 0;

	const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

	function startDrag(e: PointerEvent) {
		if (maximized || e.button !== 0 || (e.target as Element).closest('button')) return;
		grabX = e.clientX - x;
		grabY = e.clientY - y;
		header.setPointerCapture(e.pointerId);
	}

	function drag(e: PointerEvent) {
		if (header.hasPointerCapture(e.pointerId)) moveTo(e.clientX - grabX, e.clientY - grabY);
	}

	function moveTo(toX: number, toY: number) {
		const area = section.offsetParent!;
		// offsetLeft/Top ignore the transform
		const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = section;
		x = clamp(toX, -left, Math.max(area.clientWidth - width - left, -left));
		y = clamp(toY, -top, Math.max(area.clientHeight - height - top, -top));
	}

	function toggleMaximized() {
		maximized = !maximized;
		windows.maximized += maximized ? 1 : -1;
	}

	// read before the contents mount, as they may take focus
	const opener = document.activeElement;
	onMount(() => {
		if (!section.contains(document.activeElement)) section.focus({ preventScroll: true });
	});

	onDestroy(() => {
		if (maximized) windows.maximized -= 1;
		// only if focus is still ours, so a window replacing this one keeps it
		const focused = document.activeElement;
		if (opener instanceof HTMLElement && (focused === document.body || section?.contains(focused)))
			opener.focus({ preventScroll: true });
	});

	function keydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && !e.defaultPrevented) onclose();
	}

	const control =
		'relative hit flex size-5.5 items-center justify-center border-2 border-bg pointer-coarse:size-7';
</script>

<svelte:window onresize={() => !maximized && moveTo(x, y)} />

<div
	bind:this={section}
	style:transform={maximized ? undefined : `translate(${x}px, ${y}px)`}
	class={[
		'absolute flex flex-col bg-surface outline-none',
		maximized
			? 'inset-0'
			: ['small:inset-0 roomy:border-2 roomy:border-bg roomy:shadow-window', placements[placement]]
	]}
	role="dialog"
	aria-label={title}
	tabindex="-1"
	onkeydown={keydown}
>
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<header
		bind:this={header}
		class="flex h-9.5 flex-none touch-none items-center justify-between gap-3 bg-theme pr-2.5 pl-3.5 text-bg pointer-coarse:h-11"
		ondblclick={(e) => !(e.target as Element).closest('button') && !isSmall() && toggleMaximized()}
		onpointerdown={startDrag}
		onpointermove={drag}
	>
		<div class="flex min-w-0 items-center gap-2.5">
			<Icon class="size-4 flex-none" />
			<h2 class="truncate font-mono text-sm font-bold">{title}</h2>
		</div>
		<div class="flex flex-none gap-1.5 pointer-coarse:gap-2.5">
			<button
				type="button"
				onclick={toggleMaximized}
				class={[control, 'small:hidden']}
				aria-label={maximized ? 'Restore window' : 'Maximize window'}
			>
				<Square class="size-3" />
			</button>
			<button
				type="button"
				onclick={onclose}
				class={[control, 'bg-locked text-white']}
				aria-label="Close {title}"
			>
				<X class="size-3.5" />
			</button>
		</div>
	</header>

	<div class="flex min-h-0 flex-1 flex-col">
		{@render children()}
	</div>
</div>
