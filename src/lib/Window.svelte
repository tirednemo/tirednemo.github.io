<script module lang="ts">
	// where each kind of window starts out
	const placements = {
		main: 'top-6 right-3 bottom-6 left-3 sm:top-10 sm:right-auto sm:bottom-auto sm:left-48 sm:h-159 sm:max-h-[calc(100%-4rem)] sm:w-194.5 sm:max-w-[calc(100%-13.5rem)]',
		// opens over the main one, offset down and to the right
		viewer:
			'top-10 right-3 bottom-3 left-3 sm:top-24 sm:right-auto sm:bottom-auto sm:left-48 sm:h-130 sm:max-h-[calc(100%-7rem)] sm:w-158 sm:max-w-[calc(100%-13.5rem)] lg:left-90 lg:max-w-[calc(100%-24rem)]'
	};
</script>

<script lang="ts">
	import type { LucideIcon } from '@lucide/svelte';
	import Square from '@lucide/svelte/icons/square';
	import X from '@lucide/svelte/icons/x';
	import { onDestroy, onMount, type Snippet } from 'svelte';
	import { layout } from '#lib/layout.svelte.ts';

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
	let maximized = $state(false);

	// how far the window has been dragged from where CSS put it
	let x = $state(0);
	let y = $state(0);
	// where inside that offset the pointer took hold
	let grabX = 0;
	let grabY = 0;

	type HeaderEvent = PointerEvent & { currentTarget: HTMLElement };

	const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

	function startDrag(e: HeaderEvent) {
		if (maximized || e.button !== 0 || (e.target as Element).closest('button')) return;
		grabX = e.clientX - x;
		grabY = e.clientY - y;
		// released by the browser when the button comes up
		e.currentTarget.setPointerCapture(e.pointerId);
	}

	function drag(e: HeaderEvent) {
		if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
		const area = section.offsetParent!;
		// offsetLeft/Top ignore the transform, so these limit the offset itself
		const { offsetLeft: left, offsetTop: top, offsetWidth: width, offsetHeight: height } = section;
		x = clamp(e.clientX - grabX, -left, area.clientWidth - width - left);
		y = clamp(e.clientY - grabY, -top, area.clientHeight - height - top);
	}

	function toggleMaximized() {
		maximized = !maximized;
		layout.maximized += maximized ? 1 : -1;
	}

	// read before the contents mount, as they may take focus themselves
	const opener = document.activeElement;
	onMount(() => {
		if (!section.contains(document.activeElement)) section.focus({ preventScroll: true });
	});

	onDestroy(() => {
		if (maximized) layout.maximized -= 1;
		// only if focus is still ours, so a window replacing this one keeps it
		const focused = document.activeElement;
		if (opener instanceof HTMLElement && (focused === document.body || section?.contains(focused)))
			opener.focus({ preventScroll: true });
	});

	function keydown(e: KeyboardEvent) {
		if (e.key === 'Escape' && !e.defaultPrevented) onclose();
	}

	const control = 'flex size-5.5 items-center justify-center border-2 border-bg';
</script>

<div
	bind:this={section}
	style:transform={maximized ? undefined : `translate(${x}px, ${y}px)`}
	class={[
		'absolute flex flex-col border-2 border-bg bg-surface shadow-window outline-none',
		maximized ? 'inset-0' : placements[placement]
	]}
	role="dialog"
	aria-label={title}
	tabindex="-1"
	onkeydown={keydown}
>
	<!-- dragging is a pointer-only convenience, nothing depends on it -->
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<header
		class="flex h-9.5 flex-none touch-none items-center justify-between bg-theme pr-2.5 pl-3.5 text-bg"
		onpointerdown={startDrag}
		onpointermove={drag}
	>
		<div class="flex items-center gap-2.5">
			<Icon class="size-4" />
			<h2 class="font-mono text-sm font-bold">{title}</h2>
		</div>
		<div class="flex gap-1.5">
			<button
				type="button"
				onclick={toggleMaximized}
				class={control}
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
