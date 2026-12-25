<script lang="ts">
	import Cursor from '#lib/ui/Cursor.svelte';
	import { isMobile } from '#lib/shared/screen.svelte.ts';
	import Prompt from '#lib/ui/Prompt.svelte';
	import { bootLines } from './boot-lines.ts';

	let { onfinish }: { onfinish: () => void } = $props();

	const tags = {
		info: { label: 'info', color: 'text-[#4fb8c4]' },
		ok: { label: ' ok ', color: 'text-success' },
		warn: { label: 'warn', color: 'text-theme' },
		fail: { label: 'FAIL', color: 'text-danger' }
	};

	// one past the last line, so that line can show its status too
	const BOOTED = bootLines.length + 1;
	let count = $state(0);
	const booted = $derived(count === BOOTED);

	const user = 'tasnim';
	const command = 'startx';
	const PASSWORD_STEP = user.length + 1;
	const SHELL_STEP = PASSWORD_STEP + 1;
	const READY_STEP = SHELL_STEP + command.length;
	const pauses: Record<number, number> = {
		0: 200,
		[user.length]: 100,
		[PASSWORD_STEP]: 350,
		[SHELL_STEP]: 150
	};
	let step = $state(0);

	$effect(() => {
		if (step === READY_STEP) return;
		const delay = booted ? (pauses[step] ?? 45) : (bootLines[count - 1]?.delay ?? 0);
		const timer = setTimeout(() => {
			if (booted) step += 1;
			else count += 1;
		}, delay);
		return () => clearTimeout(timer);
	});

	$effect(() => {
		void [count, step];
		scrollTo(0, document.documentElement.scrollHeight);
	});

	// first press skips the boot, the next skips the typing, the last logs in
	function advance() {
		if (!booted) count = BOOTED;
		else if (step < READY_STEP) step = READY_STEP;
		else onfinish();
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' && !event.repeat) advance();
	}

	function onpointerup(event: PointerEvent) {
		if (event.button === 0) advance();
	}
</script>

<svelte:window {onkeydown} {onpointerup} />

<main class="relative terminal-screen">
	<h1 class="font-bold text-theme">BANANA_OS V4.71 — SYSTEM BOOT</h1>
	<p class="text-theme">KERNEL: 5.10.0-TAS</p>

	{#each bootLines.slice(0, count) as line, i (line.text)}
		{@const tag = tags[line.status]}
		<p>
			<span class="whitespace-pre">
				{#if i === count - 1 && line.status !== 'info'}
					[....]
				{:else}
					[<span class={tag.color}>{tag.label}</span>]
				{/if}
			</span>
			{line.text}{#if line.dots}<span
					class="inline-block animate-dots overflow-hidden align-bottom whitespace-nowrap motion-reduce:animate-none"
					style:width="{line.dots}ch"
					style:animation-duration="{line.delay}ms"
					style:animation-timing-function="steps({line.dots})"
				>
					{'.'.repeat(line.dots)}
				</span>{/if}
		</p>
	{/each}

	{#if booted}
		<p class="mt-4">
			banana-os login: {user.slice(0, step)}{#if step < PASSWORD_STEP}<Cursor />{/if}
		</p>

		{#if step >= PASSWORD_STEP}
			<p>
				Password: {#if step === PASSWORD_STEP}<Cursor />{/if}
			</p>
		{/if}

		{#if step >= SHELL_STEP}
			<p>Last login: Thu Dec 10 03:14 from 127.0.0.1</p>
			<p>
				<Prompt {user} />
				{command.slice(0, step - SHELL_STEP)}<Cursor />
			</p>
		{/if}

		{#if step === READY_STEP}
			<p class="mt-4 text-muted">{isMobile() ? 'tap to continue' : 'press ENTER to continue'}</p>
		{/if}
	{/if}

	{#if step < READY_STEP}
		<p class="absolute right-4 bottom-4 text-[11px] text-muted">
			{isMobile() ? 'tap' : 'ENTER'} to skip
		</p>
	{/if}

	<div
		class="absolute bottom-4 left-4 flex flex-col gap-1.5 text-[10px] font-bold tracking-[3px] text-[#8f822a]"
	>
		<p>SECURE_LINK: STABLE</p>
		<p>LOCATION: 23.8° N, 90.4° E</p>
	</div>
</main>
