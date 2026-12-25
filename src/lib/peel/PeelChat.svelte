<script module lang="ts">
	import type { Reply } from './peel-data.ts';

	export type Message = Reply & { from: 'peel' | 'you' };
</script>

<script lang="ts">
	import Bot from '@lucide/svelte/icons/bot';
	import X from '@lucide/svelte/icons/x';
	import { onMount, tick } from 'svelte';
	import type { AppName } from '#lib/apps/names.ts';
	import { trust } from '#lib/vault/lock/vault.svelte.ts';
	import { joke, questions } from './peel-data.ts';

	let {
		messages = $bindable(),
		onclose,
		onlaunch
	}: { messages: Message[]; onclose: () => void; onlaunch: (name: AppName) => void } = $props();

	let thinking = $state(false);
	let panel: HTMLElement;
	let log: HTMLElement;

	async function scroll() {
		await tick();
		if (log) log.scrollTop = log.scrollHeight;
	}

	onMount(() => {
		panel.focus({ preventScroll: true });
		void scroll();
	});

	async function ask({ ask, reply, wary }: (typeof questions)[number]) {
		const answer: Reply = trust() === 'AUTHORIZED' ? reply : { ...reply, text: wary };
		messages.push({ from: 'you', text: ask }, { from: 'peel', ...answer });
		await scroll();
	}

	async function tellJoke() {
		thinking = true;
		messages.push({ from: 'you', text: 'Tell me a joke' });
		await scroll();
		messages.push({ from: 'peel', text: await joke() });
		thinking = false;
		await scroll();
	}

	const chip = 'chip flex-none font-bold text-theme hover:border-theme';
</script>

<div
	bind:this={panel}
	role="dialog"
	aria-label="Chat with Peel"
	tabindex="-1"
	onkeydown={(e) => e.key === 'Escape' && onclose()}
	class="flex flex-col bg-panel font-mono text-xs leading-4.5 outline-none small:fixed small:inset-x-0 small:top-8.5 small:bottom-12 roomy:absolute roomy:right-0 roomy:bottom-17 roomy:h-125 roomy:max-h-[calc(100dvh-11rem)] roomy:w-88 roomy:border-2 roomy:border-bg roomy:shadow-window"
>
	<header
		class="flex h-9.5 flex-none items-center justify-between bg-surface pr-3 pl-3.5 pointer-coarse:h-11"
	>
		<h2 class="flex items-center gap-2.5 font-bold text-theme">
			<Bot class="size-4" />
			PEEL_AI.EXE
		</h2>
		<button
			type="button"
			onclick={onclose}
			class="hit relative text-theme hover:text-white"
			aria-label="Close chat"
		>
			<X class="size-4" />
		</button>
	</header>

	<div bind:this={log} class="flex window-body flex-col gap-3.5 p-4" aria-live="polite">
		<p class="text-center text-[10px] tracking-[2px] text-muted">[ CONNECTION ESTABLISHED ]</p>
		{#each messages as message, i (i)}
			{#if message.from === 'you'}
				<div class="flex flex-col items-end gap-1">
					<p class="font-bold text-muted">YOU:</p>
					<p class="border-l-3 border-theme bg-[#2b2b2b] px-3 py-1.5">{message.text}</p>
				</div>
			{:else}
				<div class="flex flex-col items-start gap-1.5 text-theme">
					<p class="font-bold">PEEL&gt;</p>
					<p class="whitespace-pre-line">{message.text}</p>
					{#if message.app}
						<button type="button" onclick={() => onlaunch(message.app!)} class={chip}>
							Open {message.app}
						</button>
					{/if}
					{#if message.links}
						<div class="flex flex-wrap gap-2">
							{#each message.links as link (link.href)}
								<a href={link.href} target="_blank" rel="external noopener noreferrer" class={chip}>
									{link.label}
								</a>
							{/each}
						</div>
					{/if}
				</div>
			{/if}
		{/each}
		{#if thinking}
			<p class="text-muted">Peel is thinking...</p>
		{/if}
	</div>

	<div
		class="flex flex-none flex-wrap gap-2 border-t-2 border-line p-3 text-[11px] short:flex-nowrap short:overflow-x-auto"
	>
		{#each questions as question (question.ask)}
			<button type="button" disabled={thinking} onclick={() => ask(question)} class={chip}>
				{question.ask}
			</button>
		{/each}
		<button type="button" disabled={thinking} onclick={tellJoke} class={chip}>
			Tell me a joke
		</button>
	</div>
</div>
