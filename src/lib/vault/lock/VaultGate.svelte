<script lang="ts">
	import Lock from '@lucide/svelte/icons/lock';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import X from '@lucide/svelte/icons/x';
	import { untrack } from 'svelte';
	import { vaultLines } from '#lib/peel-data.ts';
	import { isMobile } from '#lib/shared/screen.svelte.ts';
	import { attempt, clueAt, countdown, revealPassword, say, tries, vault } from './vault.svelte.ts';

	// always mounted, so the lockdown carries on while the card is closed
	let {
		open,
		onclose,
		onunlock,
		onlockout
	}: { open: boolean; onclose: () => void; onunlock: () => void; onlockout: () => void } = $props();

	let guess = $state('');
	let denied = $state<'warning' | 'starting' | 'lockdown' | false>(false);

	let opener: Element | null = null;
	$effect.pre(() => {
		if (open) opener ??= document.activeElement;
		else {
			denied = false;
			if (opener instanceof HTMLElement) opener.focus();
			opener = null;
		}
	});

	function submit(e: SubmitEvent) {
		e.preventDefault();
		if (!guess) return;
		const locking = vault.deadline !== null;
		if (attempt(guess)) onunlock();
		else denied = locking ? 'lockdown' : vault.deadline ? 'starting' : 'warning';
		guess = '';
	}

	$effect(() => {
		const { deadline } = vault;
		if (!deadline) return;
		const blurts = [
			{ at: clueAt.hint, show: () => say(vaultLines.hint, 'clue') },
			{ at: clueAt.reveal, show: revealPassword }
		];
		const tick = () => {
			vault.remaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
			if (blurts.length && vault.remaining <= blurts[0].at) blurts.shift()!.show();
			if (!vault.remaining) {
				clearInterval(timer);
				onlockout();
			}
		};
		const timer = setInterval(tick, 250);
		// untracked: the first tick reads and writes `remaining`, which would re-run this effect and reset the clues
		untrack(tick);
		return () => clearInterval(timer);
	});

	const takeFocus = (element: HTMLElement) => element.focus();

	// no autofocus on touch screens, where it would raise the keyboard
	const focus = (field: HTMLInputElement) => {
		if (!isMobile()) field.focus();
	};
</script>

{#if vault.deadline}
	<div
		class="pointer-events-none absolute inset-0 z-10 animate-pulse bg-danger/15 motion-reduce:animate-none"
	></div>
{/if}

{#if open && !vault.unlocked}
	<div
		role="dialog"
		aria-label="Classified vault"
		tabindex="-1"
		onkeydown={(e) => e.key === 'Escape' && onclose()}
		class={[
			'absolute top-28 left-1/2 z-10 flex w-105 max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-col items-center border-2 bg-surface px-6 py-6 font-mono shadow-hard sm:px-14 roomy:top-1/2 roomy:-translate-y-1/2 short:top-2 short:left-3 short:w-80 short:translate-x-0 short:px-8 short:py-4',
			denied ? 'border-danger' : 'border-theme'
		]}
	>
		<button
			type="button"
			onclick={onclose}
			class="hit absolute top-3 right-3 text-muted hover:text-white"
			aria-label="Close vault"
		>
			<X class="size-4" />
		</button>

		{#if denied}
			<TriangleAlert class="size-7.5 text-danger" />
			<h2 class="mt-3.5 text-base font-bold tracking-[2px] text-danger">ACCESS DENIED</h2>
			<p class="mt-4 text-center text-[11px] leading-4 text-soft">
				{#if denied === 'lockdown'}
					LOCKDOWN IN PROGRESS. SYSTEM SHUTDOWN IN {countdown()}.
				{:else if denied === 'starting'}
					NO ATTEMPTS REMAINING. LOCKING DOWN THE SYSTEM.
				{:else}
					WARNING: {tries - vault.wrong}
					{vault.wrong === tries - 1 ? 'ATTEMPT' : 'ATTEMPTS'} REMAINING. SECURITY PROTOCOLS WILL ENGAGE.
				{/if}
			</p>
			<button
				type="button"
				{@attach takeFocus}
				onclick={() => (denied = false)}
				class="mt-6 h-9 w-30 border border-danger bg-line text-[13px] hover:bg-danger hover:text-bg focus-visible:outline-danger pointer-coarse:h-10"
			>
				[OK]
			</button>
		{:else}
			<Lock class="size-7 text-theme" />
			<h2 class="mt-4 text-base font-bold">AUTHORIZATION REQUIRED</h2>
			<form onsubmit={submit} class="flex w-full flex-col items-center">
				<label for="passcode" class="mt-2 text-[11px] tracking-[1px] text-muted">
					ENTER PASSCODE:
				</label>
				<input
					id="passcode"
					type="text"
					{@attach focus}
					bind:value={guess}
					class="mt-4 h-9 w-full border-2 border-line bg-bg px-4 text-base tracking-[3px] outline-none [-webkit-text-security:disc] focus:border-theme"
					autocomplete="off"
					autocapitalize="off"
					spellcheck="false"
				/>
				<button
					type="submit"
					class="mt-4 h-8 w-full bg-theme text-[13px] font-bold text-bg hover:bg-white pointer-coarse:h-10"
				>
					SUBMIT
				</button>
			</form>
		{/if}
	</div>
{/if}
