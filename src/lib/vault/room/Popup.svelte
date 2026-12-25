<script lang="ts">
	import Trophy from '@lucide/svelte/icons/trophy';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import type { Item } from '#lib/vault/scenes/index.js';

	let {
		item,
		back,
		style,
		focus = $bindable()
	}: { item: Item; back: () => void; style: string; focus?: HTMLButtonElement } = $props();

	const ink = 'text-[#5a4632]';
	const pill =
		'inline-flex items-center gap-1 rounded-full px-4 py-1.5 text-xs font-extrabold select-none pointer-coarse:py-2.5';
</script>

{#snippet leave(label = 'Back to room')}
	<button
		bind:this={focus}
		type="button"
		onclick={back}
		class="{pill} bg-[#5a4632]/10 text-[#5a4632] hover:bg-[#5a4632]/20"
	>
		{label}
	</button>
{/snippet}

{#snippet open()}
	{#if item.link}
		<a
			href={item.link}
			target="_blank"
			rel="external noopener noreferrer"
			class="{pill} bg-[#5a4632] text-[#fff8e6] hover:bg-[#3f3022]"
		>
			{item.button ?? 'Open'}
			<ArrowUpRight class="size-3.5" />
		</a>
	{/if}
{/snippet}

<div
	role="dialog"
	aria-label={item.title}
	{style}
	class="absolute w-72 max-w-[calc(100%-1.5rem)] {ink}"
>
	{#if item.kind === 'bubble'}
		<div class="relative pt-3">
			<span
				class="absolute top-0 left-4 -rotate-3 rounded-full bg-[#fce029] px-3.5 py-1 font-heading text-xs font-extrabold shadow-sm"
			>
				{item.tag ?? item.title}
			</span>
			<div class="rounded-[28px] bg-[#fff8e6] px-5 pt-6 pb-4 shadow-[0_6px_0_rgb(90_70_50/.25)]">
				<p class="text-[15px] leading-6 font-bold">{item.text}</p>
				<div class="mt-3 flex items-center justify-between">
					{@render open()}
					<button
						bind:this={focus}
						type="button"
						onclick={back}
						aria-label="Back to room"
						class="hit relative ml-auto text-xl leading-none text-[#e0a800] hover:text-[#5a4632]"
					>
						▼
					</button>
				</div>
			</div>
		</div>
	{:else if item.kind === 'note'}
		<div
			class="relative -rotate-1 bg-[#fffdf5] p-5 pt-6 shadow-[0_8px_0_rgb(90_70_50/.2)]"
			style="border-radius: 6px 6px 18px 6px"
		>
			<span class="absolute -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 rotate-2 bg-[#f7d83a]/90"
			></span>
			<h3 class="font-heading text-xl leading-tight font-extrabold">{item.title}</h3>
			<p class="mt-2 text-[13px] leading-5">{item.text}</p>
			<div class="mt-3.5 flex flex-wrap gap-2">
				{@render open()}
				{@render leave()}
			</div>
		</div>
	{:else if item.kind === 'found'}
		<div
			class="rounded-[34px] border-4 border-[#fce029] bg-[#fff8e6] p-3 pr-6 shadow-[0_6px_0_rgb(90_70_50/.25)]"
		>
			<div class="flex items-center gap-3">
				<span class="flex size-14 flex-none items-center justify-center rounded-full bg-[#fce029]">
					<Trophy class="size-7" />
				</span>
				<div class="min-w-0">
					<p class="text-sm">You found</p>
					<h3 class="font-heading text-lg leading-tight font-extrabold">{item.title}</h3>
				</div>
			</div>
			{#if item.tag || item.text}
				<p class="mt-2.5 pl-1.5 text-xs leading-5">
					{#if item.tag}<b>{item.tag}.</b>{/if}
					{item.text}
				</p>
			{/if}
			<div class="mt-3 flex flex-wrap gap-2 pl-1.5">
				{@render open()}
				{@render leave()}
			</div>
		</div>
	{:else}
		<div class="rounded-[30px] bg-[#fff8e6] p-5 text-center shadow-[0_6px_0_rgb(90_70_50/.25)]">
			<span class="mx-auto flex size-12 items-center justify-center rounded-full bg-[#fce029]">
				<Sparkles class="size-6" />
			</span>
			<h3 class="mt-2 font-heading text-xl leading-tight font-extrabold">{item.title}</h3>
			<p class="mt-1.5 text-[13px] leading-5">{item.text}</p>
			<div class="mt-3.5 flex flex-wrap justify-center gap-2">
				{@render open()}
				{@render leave()}
			</div>
		</div>
	{/if}
</div>
