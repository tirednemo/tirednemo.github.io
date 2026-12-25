import { recall, remember } from './storage.ts';

type Sound = 'locked' | 'startup';

// remembered between visits, and muted until the visitor says otherwise, since the link is often opened at work
export const sound = $state({
	muted: recall('muted') !== 'false',
	/** 0 to 1, for the vault's ambient and effects */
	volume: Number(recall('volume') ?? 0.5)
});

export function toggleMute() {
	sound.muted = !sound.muted;
	remember('muted', sound.muted);
}

export function setVolume(volume: number) {
	sound.volume = volume;
	remember('volume', volume);
}

export function play(name: Sound) {
	if (sound.muted) return;
	const audio = new Audio(`/sounds/${name}.wav`);
	audio.volume = 0.3;
	// browsers refuse to play before the visitor has clicked or pressed a key
	audio.play().catch(() => {});
}
