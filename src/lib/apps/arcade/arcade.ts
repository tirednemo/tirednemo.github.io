import { isMobile } from '#lib/shared/screen.svelte.ts';
import { sound } from '#lib/shared/sound.svelte.ts';
import { recall, remember } from '#lib/shared/storage.ts';

export const upright = () => isMobile() && innerHeight > innerWidth;

let ctx: AudioContext | undefined;

export function beep(
	notes: number[],
	{
		each = 0.06,
		type = 'square',
		gain = 0.05
	}: { each?: number; type?: OscillatorType; gain?: number } = {}
) {
	if (sound.muted) return;
	ctx ??= new AudioContext();
	if (ctx.state === 'suspended') void ctx.resume();
	const now = ctx.currentTime;
	const end = now + notes.length * each;
	const tone = ctx.createOscillator();
	const amp = ctx.createGain();
	tone.type = type;
	notes.forEach((note, i) => tone.frequency.setValueAtTime(note, now + i * each));
	amp.gain.setValueAtTime(gain, now);
	amp.gain.setValueAtTime(gain, Math.max(now, end - 0.03));
	amp.gain.linearRampToValueAtTime(0, end + 0.02);
	tone.connect(amp).connect(ctx.destination);
	tone.start(now);
	tone.stop(end + 0.03);
	tone.onended = () => amp.disconnect();
}

export const readBest = (game: string) => Number(recall(`best:${game}`)) || 0;
export const saveBest = (game: string, score: number) => remember(`best:${game}`, score);

/** shortcuts, text fields, or space on a focused button */
export function notForGame(e: KeyboardEvent) {
	if (e.ctrlKey || e.metaKey || e.altKey) return true;
	const on = e.target instanceof Element ? e.target : null;
	if (on?.closest('input, textarea, [contenteditable]')) return true;
	return e.key === ' ' && !!on?.closest('button, a');
}
