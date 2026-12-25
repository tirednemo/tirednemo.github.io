<script lang="ts">
	import Bot from '@lucide/svelte/icons/bot';
	import { tick, untrack } from 'svelte';
	import type { AppName } from '#lib/apps/names.ts';
	import { windows } from '#lib/desktop/windows.svelte.ts';
	import { isSmall } from '#lib/shared/screen.svelte.ts';
	import { vault, type Remark } from '#lib/vault/lock/vault.svelte.ts';
	import { greeting } from './peel-data.ts';
	import PeelChat, { type Message } from './PeelChat.svelte';
	import PeelToast from './PeelToast.svelte';

	let {
		openApp,
		onlaunch
	}: {
		openApp?: AppName;
		onlaunch: (name: AppName) => void;
	} = $props();

	const passing = 6000;

	let open = $state(false);
	let messages = $state<Message[]>([{ from: 'peel', text: greeting }]);
	let button: HTMLButtonElement;

	let toast = $state.raw<{ text: string; kind: Remark } | null>(null);

	const lockedDown = $derived(vault.deadline !== null);
	const aside = $derived(windows.maximized > 0 || (!!openApp && isSmall()));

	function toggle() {
		if (lockedDown) return;
		open = !open;
		toast = null;
	}

	async function close() {
		open = false;
		await tick();
		button.focus();
	}

	$effect(() => {
		if (!vault.said) return;
		toast = vault.said;
		open = false;
	});

	// a new window closes the chat, but his note can bring it back
	$effect(() => {
		void openApp;
		if (aside) open = false;
	});

	$effect(() => {
		if (toast?.kind !== 'mock' && !(toast?.kind === 'note' && aside)) return;
		const timer = setTimeout(() => (toast = null), passing);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		if (lockedDown) open = false;
		else if (untrack(() => toast?.kind) === 'clue') toast = null;
	});
</script>

{#if open}
	<PeelChat
		bind:messages
		onclose={close}
		onlaunch={(name: AppName) => {
			open = false;
			onlaunch(name);
		}}
	/>
{/if}

<div aria-live="polite">
	{#if toast}
		<PeelToast
			{...toast}
			class={aside ? 'bottom-0' : 'bottom-17'}
			onopen={toggle}
			onclose={() => (toast = null)}
		/>
	{/if}
</div>

<button
	bind:this={button}
	type="button"
	onclick={toggle}
	disabled={lockedDown}
	class={[
		'flex size-13.5 animate-appear items-center justify-center bg-theme text-bg shadow-hard [animation-delay:950ms] hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:animate-none',
		aside && 'invisible',
		open && 'small:invisible'
	]}
	aria-label={open ? 'Close chat with Peel' : 'Chat with Peel'}
	aria-expanded={open}
	title="Peel"
>
	<Bot class="size-7" />
</button>
