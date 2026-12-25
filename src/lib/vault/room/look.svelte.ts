import { SvelteSet } from 'svelte/reactivity';
import type { View } from '#lib/vault/scenes/index.js';

export type Step = { yaw?: number; pitch?: number; zoom?: number };

const start: View = { yaw: -40, pitch: -6, zoom: 1 };
const steepest = 80;
const closest = 4;
/** with your back in a corner there is a quarter turn to look around in, this far to each side */
const cornerSwing = 45;

const keys: Record<string, Step> = {
	ArrowLeft: { yaw: -1.4 },
	ArrowRight: { yaw: 1.4 },
	ArrowUp: { pitch: 0.8 },
	ArrowDown: { pitch: -0.8 },
	'+': { zoom: 0.03 },
	'=': { zoom: 0.03 },
	'-': { zoom: -0.03 }
};

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);
const wrap = (angle: number) => ((((angle + 180) % 360) + 360) % 360) - 180;
const nameOf = (e: KeyboardEvent) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);

/** which way the visitor looks once inside a room, and everything that turns their head: keys, drags, wheel and buttons */
export class Look {
	readonly view = $state<View>({ ...start });
	dragging = $state(false);

	/** the way a corner faces, or null in the middle of the room, where you can turn all the way round */
	#facing: number | null = null;
	#last = { x: 0, y: 0 };
	#down = new SvelteSet<string>();
	#keyLoop: ReturnType<typeof setInterval> | undefined;
	#holding: ReturnType<typeof setInterval> | undefined;

	nudge({ yaw = 0, pitch = 0, zoom = 0 }: Step, times = 1) {
		const { view } = this;
		view.yaw = wrap(view.yaw + yaw * times);
		if (this.#facing !== null) {
			const swing = clamp(wrap(view.yaw - this.#facing), -cornerSwing, cornerSwing);
			view.yaw = wrap(this.#facing + swing);
		}
		// looking up and down stops short of the poles
		view.pitch = clamp(view.pitch + pitch * times, -steepest, steepest);
		view.zoom = clamp(view.zoom + zoom * times, 1, closest);
	}

	/** back to the way this spot faces; `ahead` is what the room itself wants you to see first */
	reset(ahead?: Partial<View>) {
		if (this.#facing === null) Object.assign(this.view, start, ahead);
		else Object.assign(this.view, { yaw: this.#facing, pitch: -14, zoom: 1 });
	}

	/** stand in a corner at x, z and face the middle of the room */
	standInCorner({ x, z }: { x: number; z: number }) {
		this.#facing = (Math.atan2(-x, z) * 180) / Math.PI;
		this.reset();
	}

	/** back in the middle, still looking the same way */
	standInMiddle() {
		this.#facing = null;
		Object.assign(this.view, { pitch: start.pitch, zoom: 1 });
	}

	/** a button on the screen, pressed and kept down */
	hold(step: Step) {
		this.nudge(step, 6);
		clearInterval(this.#holding);
		this.#holding = setInterval(() => this.nudge(step), 40);
	}

	/** true when the key is one that looks around */
	press(e: KeyboardEvent) {
		const key = nameOf(e);
		if (!keys[key]) return false;
		this.#down.add(key);
		this.#keyLoop ??= setInterval(() => this.#down.forEach((held) => this.nudge(keys[held])), 33);
		return true;
	}

	letGo(e: KeyboardEvent) {
		this.#down.delete(nameOf(e));
		if (!this.#down.size) this.#stopKeys();
	}

	#stopKeys() {
		this.#down.clear();
		clearInterval(this.#keyLoop);
		this.#keyLoop = undefined;
	}

	releaseButton = () => clearInterval(this.#holding);

	/** let go of everything, as when the window loses focus */
	stop = () => {
		this.releaseButton();
		this.#stopKeys();
	};

	grab = (e: PointerEvent) => {
		if (e.button !== 0) return;
		this.dragging = true;
		this.#last = { x: e.clientX, y: e.clientY };
		(e.currentTarget as Element).setPointerCapture(e.pointerId);
	};

	drag = (e: PointerEvent) => {
		if (!this.dragging) return;
		const dx = e.clientX - this.#last.x;
		const dy = e.clientY - this.#last.y;
		this.#last = { x: e.clientX, y: e.clientY };
		// the picture follows the hand, so the view turns the other way
		this.nudge({ yaw: -dx * (0.25 / this.view.zoom), pitch: dy * (0.2 / this.view.zoom) });
	};

	drop = () => {
		this.dragging = false;
	};

	wheel = (e: WheelEvent) => {
		// a pinch or ctrl+wheel arrives as ctrl+wheel and is handled at the window
		if (e.ctrlKey) return;
		e.preventDefault();
		this.zoomBy(-e.deltaY * 0.002);
	};

	/** by a share of the present zoom, so it feels the same near and far */
	zoomBy(share: number) {
		this.nudge({ zoom: share * this.view.zoom });
	}
}
