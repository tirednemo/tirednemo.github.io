import { SvelteSet } from 'svelte/reactivity';
import type { View } from '#lib/vault/scenes/index.js';

export type Step = { yaw?: number; pitch?: number; zoom?: number };

const start: View = { yaw: -40, pitch: -6, zoom: 1 };
const steepest = 80;
const closest = 4;
/** degrees to each side, with your back in a corner */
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

export class Look {
	readonly view = $state<View>({ ...start });
	dragging = $state(false);

	/** null in the middle of the room */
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
		view.pitch = clamp(view.pitch + pitch * times, -steepest, steepest);
		view.zoom = clamp(view.zoom + zoom * times, 1, closest);
	}

	reset(ahead?: Partial<View>) {
		if (this.#facing === null) Object.assign(this.view, start, ahead);
		else Object.assign(this.view, { yaw: this.#facing, pitch: -14, zoom: 1 });
	}

	standInCorner({ x, z }: { x: number; z: number }) {
		this.#facing = (Math.atan2(-x, z) * 180) / Math.PI;
		this.reset();
	}

	standInMiddle() {
		this.#facing = null;
		Object.assign(this.view, { pitch: start.pitch, zoom: 1 });
	}

	hold(step: Step) {
		this.nudge(step, 6);
		clearInterval(this.#holding);
		this.#holding = setInterval(() => this.nudge(step), 40);
	}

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
		this.nudge({ yaw: -dx * (0.25 / this.view.zoom), pitch: dy * (0.2 / this.view.zoom) });
	};

	drop = () => {
		this.dragging = false;
	};

	wheel = (e: WheelEvent) => {
		// handled in page-zoom.ts
		if (e.ctrlKey) return;
		e.preventDefault();
		this.zoomBy(-e.deltaY * 0.002);
	};

	zoomBy(share: number) {
		this.nudge({ zoom: share * this.view.zoom });
	}
}
