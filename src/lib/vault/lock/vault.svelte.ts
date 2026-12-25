import { files } from '#lib/apps/terminal-data.ts';
import { vaultLines } from '#lib/peel-data.ts';
import { play } from '#lib/shared/sound.svelte.ts';

const password = files['.password'][0];
/** wrong tries before the lockdown */
export const tries = 3;
const lockdownSeconds = 2 * 60;
/** seconds left when the clues appear: at the start, then the `ls -a` hint, then the password */
export const clueAt = { hint: 60, reveal: 5 };
/** mocking leaves each clue alone this long: after the first, around the second, from before the third to the end */
const quietFor = 10;

/** a note stays until closed; a clue is pinned for the lockdown; a mock fades by itself */
export type Remark = 'note' | 'clue' | 'mock';

export const vault = $state({
	wrong: 0,
	unlocked: false,
	/** when the lockdown shuts the system down */
	deadline: null as number | null,
	/** seconds left of the lockdown */
	remaining: lockdownSeconds,
	/** the latest thing Peel blurts out; a new object each time, so repeats still count */
	said: null as { text: string; kind: Remark } | null
});

export function trust() {
	return vault.deadline ? 'COMPROMISED' : 'AUTHORIZED';
}

export function countdown() {
	const { remaining } = vault;
	return `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
}

function quiet() {
	const { remaining } = vault;
	return (
		remaining > lockdownSeconds - quietFor ||
		Math.abs(remaining - clueAt.hint) <= quietFor ||
		remaining <= clueAt.reveal + quietFor
	);
}

export function say(text: string, kind: Remark = 'note') {
	vault.said = { text, kind };
}

export function revealPassword() {
	say(vaultLines.reveal(password), 'clue');
}

let lastTaunt = -1;

function taunt() {
	const { taunts } = vaultLines;
	let i;
	do i = Math.floor(Math.random() * taunts.length);
	while (i === lastTaunt);
	lastTaunt = i;
	return taunts[i];
}

export function attempt(guess: string) {
	if (guess === password) {
		if (vault.wrong >= 2) say(vaultLines.welcomeBack);
		vault.unlocked = true;
		vault.deadline = null;
		return true;
	}
	play('locked');
	if (vault.deadline) {
		if (!quiet()) say(taunt(), 'mock');
		return false;
	}
	vault.wrong += 1;
	if (vault.wrong === 2) say(vaultLines.wrongTwice);
	else if (vault.wrong === tries) {
		vault.deadline = Date.now() + lockdownSeconds * 1000;
		vault.remaining = lockdownSeconds;
		say(vaultLines.lockdown, 'clue');
	}
	return false;
}

/** a restarted system remembers nothing */
export function resetVault() {
	Object.assign(vault, { wrong: 0, unlocked: false, deadline: null, said: null });
}
