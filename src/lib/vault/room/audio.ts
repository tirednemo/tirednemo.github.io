import { sound } from '#lib/shared/sound.svelte.ts';

/** recordings and their sources are in static/sounds/vault */
const effects = {
	dun: 'dun',
	strum: 'strum',
	click: 'magnet',
	water: 'water',
	page: 'page',
	cheer: 'cheer',
	whoosh: 'whoosh',
	clack: 'keys',
	beep: 'badge',
	squeak: 'marker',
	purr: 'purr',
	plane: 'plane'
} as const;

const beds = {
	sleep: { file: 'sleep', length: 36, ready: ['dun', 'strum', 'click', 'water', 'cheer'] },
	studioDay: {
		file: 'studio-day',
		length: 44,
		ready: ['dun', 'strum', 'click', 'water', 'cheer']
	},
	studioNight: {
		file: 'studio-night',
		length: 51.8919,
		ready: ['dun', 'strum', 'click', 'water', 'cheer']
	},
	iutDay: { file: 'iut-day', length: 40, ready: ['page', 'purr'] },
	rain: { file: 'iut-night', length: 40, ready: ['page', 'purr'] },
	gpDay: {
		file: 'gp-day',
		length: 44,
		ready: ['cheer', 'whoosh', 'clack', 'beep', 'squeak', 'plane']
	},
	gpNight: {
		file: 'gp-night',
		length: 36,
		ready: ['cheer', 'whoosh', 'clack', 'beep', 'squeak', 'plane']
	}
} satisfies Record<string, { file: string; length: number; ready: Effect[] }>;

export type Effect = keyof typeof effects;
export type Ambient = keyof typeof beds;

/** seconds of overlap at each end of a loop file, so the join is not heard */
const LAP = 0.25;

let ctx: AudioContext | undefined;
let master: GainNode;
let bed: GainNode;
let softener: BiquadFilterNode;
let muffled = false;

function start() {
	if (!ctx) {
		ctx = new AudioContext();
		master = ctx.createGain();
		master.gain.value = sound.volume;
		master.connect(ctx.destination);
		softener = ctx.createBiquadFilter();
		softener.frequency.value = muffled ? 500 : 20000;
		bed = ctx.createGain();
		bed.gain.value = muffled ? 0.45 : 1;
		bed.connect(softener).connect(master);
		document.addEventListener('visibilitychange', () => {
			if (document.hidden) void ctx?.suspend();
			else if (current) void ctx?.resume();
		});
	}
	if (ctx.state === 'suspended' && !document.hidden) void ctx.resume();
	return ctx;
}

const clips = new Map<string, Promise<AudioBuffer>>();

/** only downloaded once the sound is on */
function load(file: string) {
	let clip = clips.get(file);
	if (!clip) {
		clip = fetch(`/sounds/vault/${file}.mp3`)
			.then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.statusText))))
			.then((data) => start().decodeAudioData(data));
		clip.catch(() => clips.delete(file));
		clips.set(file, clip);
	}
	return clip;
}

type Voice = { source: AudioBufferSourceNode; amp: GainNode };

function fadeOut({ source, amp }: Voice, seconds: number) {
	const now = ctx!.currentTime;
	amp.gain.cancelScheduledValues(now);
	amp.gain.setTargetAtTime(0, now, seconds / 4);
	source.stop(now + seconds);
}

export function setLevel(volume: number) {
	if (ctx) master.gain.setTargetAtTime(volume, ctx.currentTime, 0.05);
}

let effect: Voice | undefined;
let plane: Voice | undefined;
let asked = 0;

export function playEffect(name: Effect) {
	if (sound.muted) return;
	const c = start();
	const flying = name === 'plane';
	const ask = flying ? asked : ++asked;
	const room = current;
	const from = c.currentTime;
	load(effects[name])
		.then((buffer) => {
			// too late to match the click, or muted meanwhile
			if (sound.muted || current !== room || (!flying && ask !== asked)) return;
			if (c.currentTime - from > 1.5) return;
			const voice = { source: c.createBufferSource(), amp: c.createGain() };
			voice.source.buffer = buffer;
			voice.source.connect(voice.amp).connect(master);
			voice.source.start();
			if (flying) plane = voice;
			else {
				if (effect) fadeOut(effect, 0.15);
				effect = voice;
			}
			voice.source.onended = () => {
				voice.amp.disconnect();
				if (effect === voice) effect = undefined;
				if (plane === voice) plane = undefined;
			};
		})
		.catch(() => {});
}

export function muffle(on: boolean) {
	muffled = on;
	if (!ctx) return;
	softener.frequency.setTargetAtTime(on ? 500 : 20000, ctx.currentTime, 0.15);
	bed.gain.setTargetAtTime(on ? 0.45 : 1, ctx.currentTime, 0.15);
}

type Playing = { kind: Ambient; voice?: Voice };
let current: Playing | undefined;

/** Call it inside an effect: it follows the mute switch, so unmuting starts it. */
export function ambient(kind: Ambient | null) {
	const want = sound.muted ? null : kind;
	if (current?.kind === want) return;
	if (current) {
		if (current.voice) fadeOut(current.voice, 0.9);
		// loops are big once unpacked, so only the playing one is kept
		clips.delete(beds[current.kind].file);
	}
	if (plane) fadeOut(plane, 0.9);
	if (!want && effect) fadeOut(effect, 0.2);
	current = undefined;
	if (!want) return;

	const mine: Playing = { kind: want };
	current = mine;
	const c = start();
	const { file, length, ready } = beds[want];
	load(file)
		.then((buffer) => {
			if (current !== mine) return;
			const source = c.createBufferSource();
			const amp = c.createGain();
			source.buffer = buffer;
			source.loop = true;
			source.loopStart = LAP;
			source.loopEnd = LAP + length;
			amp.gain.setValueAtTime(0, c.currentTime);
			amp.gain.setTargetAtTime(1, c.currentTime, 0.5);
			source.connect(amp).connect(bed);
			source.start(0, LAP);
			mine.voice = { source, amp };
			ready.forEach((name) => void load(effects[name]).catch(() => {}));
		})
		.catch(() => {
			if (current === mine) current = undefined;
		});
}
