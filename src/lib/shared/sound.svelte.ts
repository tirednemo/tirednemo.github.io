import { recall, remember } from './storage.ts';

type Sound = 'locked' | 'startup';

// starts muted, since the link is often opened at work
export const sound = $state({
	muted: recall('muted') !== 'false',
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
	// browsers refuse to play before the first click or key press
	audio.play().catch(() => {});
}
