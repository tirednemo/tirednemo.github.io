type Sound = 'locked' | 'startup';

const inBrowser = typeof window !== 'undefined';

// remembered between visits, and muted until the visitor says otherwise, since the link is often opened at work
export const sound = $state({
	muted: !inBrowser || localStorage.getItem('muted') !== 'false',
	/** 0 to 1, for the vault's ambient and effects */
	volume: inBrowser ? Number(localStorage.getItem('volume') ?? 0.5) : 0.5
});

export function toggleMute() {
	sound.muted = !sound.muted;
	localStorage.setItem('muted', String(sound.muted));
}

export function setVolume(volume: number) {
	sound.volume = volume;
	localStorage.setItem('volume', String(volume));
}

export function play(name: Sound) {
	if (sound.muted) return;
	const audio = new Audio(`/sounds/${name}.wav`);
	audio.volume = 0.3;
	// browsers refuse to play before the visitor has clicked or pressed a key
	audio.play().catch(() => {});
}
