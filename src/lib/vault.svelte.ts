import { files } from './apps/terminal-data.ts';
import { vaultLines } from './peel-data.ts';
import { play } from './sound.svelte.ts';

const password = files['.password'][0];
/** wrong tries before the lockdown */
export const tries = 3;
const lockdownSeconds = 2 * 60;

export const vault = $state({
	wrong: 0,
	unlocked: false,
	/** when the lockdown shuts the system down */
	deadline: null as number | null,
	/** seconds left of the lockdown */
	remaining: lockdownSeconds,
	/** the latest thing Peel blurts out; a new object each time, so repeats still count */
	said: null as { text: string } | null
});

export function trust() {
	return vault.deadline ? 'COMPROMISED' : 'AUTHORIZED';
}

export function countdown() {
	const { remaining } = vault;
	return `${String(Math.floor(remaining / 60)).padStart(2, '0')}:${String(remaining % 60).padStart(2, '0')}`;
}

export function say(text: string) {
	vault.said = { text };
}

export function attempt(guess: string) {
	if (guess === password) {
		if (vault.wrong >= 2) say(vaultLines.welcomeBack);
		vault.unlocked = true;
		vault.deadline = null;
		return true;
	}
	play('locked');
	// the third wrong one starts the lockdown, later ones change nothing
	if (vault.deadline) return false;
	vault.wrong += 1;
	if (vault.wrong === 2) say(vaultLines.wrongTwice);
	else if (vault.wrong === tries) {
		vault.deadline = Date.now() + lockdownSeconds * 1000;
		vault.remaining = lockdownSeconds;
		say(vaultLines.lockdown);
	}
	return false;
}

/** a restarted system remembers nothing */
export function resetVault() {
	Object.assign(vault, { wrong: 0, unlocked: false, deadline: null, said: null });
}
