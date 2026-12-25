<script lang="ts">
	import Bot from '@lucide/svelte/icons/bot';
	import X from '@lucide/svelte/icons/x';
	import { tick, untrack } from 'svelte';
	import { greeting, joke, questions, type Reply } from './peel-data.ts';
	import { trust, vault, type Remark } from '#lib/vault/lock/vault.svelte.ts';

	let { onlaunch }: { onlaunch: (label: string) => void } = $props();

	type Message = Reply & { from: 'peel' | 'you' };

	let open = $state(false);
	// kept while the panel is closed, so the chat is still there next time
	let messages = $state<Message[]>([{ from: 'peel', text: greeting }]);
	let thinking = $state(false);

	let log = $state<HTMLElement>();
	let button: HTMLButtonElement;

	// the toast he pops up for a vault remark: one at a time, a new one replaces the last
	type Toast = { text: string; kind: Remark };
	let toast = $state<Toast | null>(null);
	let fade: ReturnType<typeof setTimeout>;
	const lockedDown = $derived(vault.deadline !== null);

	function show(text: string, kind: Remark) {
		clearTimeout(fade);
		open = false;
		toast = { text, kind };
		if (kind === 'mock') fade = setTimeout(() => (toast = null), 6000);
	}

	async function scroll() {
		await tick();
		if (log) log.scrollTop = log.scrollHeight;
	}

	async function toggle() {
		if (lockedDown) return;
		open = !open;
		toast = null;
		if (open) await scroll();
	}

	function close() {
		open = false;
		button.focus();
	}

	$effect(() => {
		const line = vault.said;
		if (!line) return;
		untrack(() => show(line.text, line.kind));
	});

	// the clues end with the lockdown, and there is no chat during one
	$effect(() => {
		if (vault.deadline) {
			open = false;
			return;
		}
		untrack(() => {
			if (toast?.kind === 'clue') toast = null;
		});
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

	const chip = 'chip font-bold text-theme hover:border-theme';
</script>

{#if open}
	<div
		role="dialog"
		aria-label="Chat with Peel"
		tabindex="-1"
		onkeydown={(e) => e.key === 'Escape' && close()}
		class={[
			'absolute flex h-125 max-h-[calc(100dvh-11rem)] w-88 max-w-[calc(100vw-2.5rem)] flex-col border-2 border-bg bg-panel font-mono text-xs leading-4.5 shadow-window',
			'right-0 bottom-17'
		]}
	>
		<header class="flex h-9.5 flex-none items-center justify-between bg-surface pr-2.5 pl-3.5">
			<h2 class="flex items-center gap-2.5 font-bold text-theme">
				<Bot class="size-4" />
				PEEL_AI.EXE
			</h2>
			<button type="button" onclick={close} class="text-theme" aria-label="Close chat">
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
							<button
								type="button"
								onclick={() => {
									open = false;
									onlaunch(message.app!);
								}}
								class={chip}
							>
								Open {message.app}
							</button>
						{/if}
						{#if message.links}
							<div class="flex flex-wrap gap-2">
								{#each message.links as link (link.href)}
									<a
										href={link.href}
										target="_blank"
										rel="external noopener noreferrer"
										class={chip}
									>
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

		<div class="flex flex-none flex-wrap gap-2 border-t-2 border-line p-3 text-[11px]">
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
{/if}

{#snippet words(text: string)}{#each text.split(/\*\*(.+?)\*\*/) as part, i (i)}{#if i % 2}<strong
				class="text-theme"
			>
				{part}
			</strong>{:else}{part}{/if}{/each}{/snippet}

<div aria-live="polite">
	{#if toast}
		<div
			class={[
				'absolute flex w-72 max-w-[calc(100vw-2.5rem)] items-start gap-2 border-2 bg-surface p-3 font-mono text-xs leading-4.5 shadow-hard',
				'right-0 bottom-17',
				lockedDown ? 'border-danger' : 'border-theme'
			]}
		>
			{#if toast.kind === 'note'}
				<button type="button" onclick={toggle} class="flex-1 text-left">
					<span class="block font-bold text-theme">PEEL&gt;</span>
					{@render words(toast.text)}
				</button>
			{:else}
				<p class="flex-1">
					<span class="block font-bold text-theme">PEEL&gt;</span>
					{@render words(toast.text)}
				</p>
			{/if}
			{#if toast.kind !== 'clue'}
				<button
					type="button"
					onclick={() => (toast = null)}
					class="text-muted"
					aria-label="Dismiss"
				>
					<X class="size-3.5" />
				</button>
			{/if}
		</div>
	{/if}
</div>

<button
	bind:this={button}
	type="button"
	onclick={toggle}
	disabled={lockedDown}
	class={[
		'flex animate-appear items-center justify-center bg-theme text-bg shadow-hard [animation-delay:950ms] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:animate-none',
		'size-13.5'
	]}
	aria-label={open ? 'Close chat with Peel' : 'Chat with Peel'}
	aria-expanded={open}
	title="Peel"
>
	<Bot class="size-7" />
</button>
