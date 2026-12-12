<script lang="ts">
	import { bootLines } from './boot-lines';

	let { onfinish }: { onfinish: () => void } = $props();

	const tags = {
		info: { label: 'info', color: 'text-[#4fb8c4]' },
		ok: { label: ' ok ', color: 'text-success' },
		warn: { label: 'warn', color: 'text-theme' },
		fail: { label: 'FAIL', color: 'text-danger' }
	};

	// boot: lines on screen. One past the last line, so that line can show its status too.
	const BOOTED = bootLines.length + 1;
	let count = $state(0);
	const booted = $derived(count === BOOTED);

	// login: every step types one character or prints the next prompt
	const user = 'tasnim';
	const command = 'startx';
	const PASSWORD_STEP = user.length + 1;
	const SHELL_STEP = PASSWORD_STEP + 1;
	const READY_STEP = SHELL_STEP + command.length;
	// longer waits before these steps; every other step is one keystroke
	const pauses: Record<number, number> = {
		0: 400,
		[user.length]: 300,
		[PASSWORD_STEP]: 900,
		[SHELL_STEP]: 500
	};
	let step = $state(0);

	let leaving = $state(false);

	// advances the boot, then the login, and stops at the prompt
	$effect(() => {
		if (step === READY_STEP) return;
		const delay = booted ? (pauses[step] ?? 90) : (bootLines[count - 1]?.delay ?? 0);
		const timer = setTimeout(() => {
			if (booted) step += 1;
			else count += 1;
		}, delay);
		return () => clearTimeout(timer);
	});

	// short black screen, like a display server starting
	$effect(() => {
		if (!leaving) return;
		const timer = setTimeout(onfinish, 300);
		return () => clearTimeout(timer);
	});

	// first press skips the boot, the next skips the typing, the last runs startx
	function advance() {
		if (!booted) count = BOOTED;
		else if (step < READY_STEP) step = READY_STEP;
		else leaving = true;
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Enter' && !event.repeat) advance();
	}

	function onpointerup(event: PointerEvent) {
		if (event.button === 0) advance(); // ignore right and middle clicks
	}
</script>

<svelte:window {onkeydown} {onpointerup} />

{#snippet cursor()}
	<span
		class="inline-block h-4 w-2 animate-blink bg-theme align-text-bottom motion-reduce:animate-none"
		aria-hidden="true"
	></span>
{/snippet}

<div
	class="relative min-h-screen bg-[#0a0a0a] px-4 pt-4 pb-20 font-mono text-[13px] leading-snug text-[#c4c4c4]"
>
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
			banana-os login: {user.slice(0, step)}{#if step < PASSWORD_STEP}{@render cursor()}{/if}
		</p>

		{#if step >= PASSWORD_STEP}
			<p>
				Password: {#if step === PASSWORD_STEP}{@render cursor()}{/if}
			</p>
		{/if}

		{#if step >= SHELL_STEP}
			<p>Last login: Thu Dec 10 03:14 from 127.0.0.1</p>
			<p>
				<span class="text-theme">[{user}@banana-os ~]$</span>
				{command.slice(0, step - SHELL_STEP)}{@render cursor()}
			</p>
		{/if}

		{#if step === READY_STEP}
			<p class="mt-4 text-[#6b6b62]">press ENTER or tap</p>
		{/if}
	{/if}

	<div
		class="absolute bottom-4 left-4 flex flex-col gap-1.5 text-[10px] font-bold tracking-[3px] text-[#6e6420]"
	>
		<p>SECURE_LINK: STABLE</p>
		<p>LOCATION: 77.5° S, 106.0° E</p>
	</div>
</div>

{#if leaving}
	<div class="fixed inset-0 bg-black"></div>
{/if}
