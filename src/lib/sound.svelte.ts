type Sound = 'locked' | 'startup';

const inBrowser = typeof window !== 'undefined';

// remembered between visits
export const sound = $state({ muted: inBrowser && localStorage.getItem('muted') === 'true' });

export function toggleMute() {
	sound.muted = !sound.muted;
	localStorage.setItem('muted', String(sound.muted));
}

export function play(name: Sound) {
	if (sound.muted) return;
	const audio = new Audio(`/sounds/${name}.wav`);
	audio.volume = 0.3;
	// browsers refuse to play before the visitor has clicked or pressed a key
	audio.play().catch(() => {});
}
