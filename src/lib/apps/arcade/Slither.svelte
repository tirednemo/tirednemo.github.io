<script lang="ts">
	import { onMount } from 'svelte';
	import { isMobile } from '#lib/shared/screen.svelte.ts';
	import Arcade from './Arcade.svelte';
	import { beep, notForGame, readBest, saveBest, upright } from './arcade.ts';

	const tall = upright();
	const cols = tall ? 18 : 24;
	const rows = tall ? 24 : 18;
	const cell = 20;
	const slowest = 0.2;
	const fastest = 0.075;
	const goldenEvery = 5;
	const goldenSeconds = 6;

	type Point = { x: number; y: number };
	const keys: Record<string, Point> = {
		arrowup: { x: 0, y: -1 },
		w: { x: 0, y: -1 },
		arrowdown: { x: 0, y: 1 },
		s: { x: 0, y: 1 },
		arrowleft: { x: -1, y: 0 },
		a: { x: -1, y: 0 },
		arrowright: { x: 1, y: 0 },
		d: { x: 1, y: 0 }
	};

	// k is the stalk and tip, y the fruit
	const banana = [
		'........k.',
		'.......yk.',
		'.......yy.',
		'......yyy.',
		'.....yyyy.',
		'....yyyy..',
		'k..yyyyy..',
		'yyyyyyy...',
		'.yyyyy....',
		'..yyy.....'
	];

	const rainbow = Array.from({ length: 36 }, (_, i) => `hsl(${140 + i * 10} 85% 62%)`);

	let canvas = $state<HTMLCanvasElement>();
	let phase = $state<'ready' | 'playing' | 'paused' | 'over' | 'won'>('ready');
	let score = $state(0);
	let best = $state(0);
	let length = $state(3);
	let record = $state(false);

	let snake: Point[] = [];
	/** where the tail was a move ago, so it slides too */
	let trail: Point = { x: 0, y: 0 };
	let heading: Point = { x: 1, y: 0 };
	/** waiting turns, so two quick presses can't fold the snake onto itself */
	let queued: Point[] = [];
	let food: Point | null = null;
	let golden: (Point & { left: number }) | null = null;
	let bites = 0;
	let step = slowest;
	let lag = 0;
	let endedAt = 0;

	const same = (a: Point, b: Point) => a.x === b.x && a.y === b.y;

	function reset() {
		snake = [4, 3, 2].map((x) => ({ x, y: 9 }));
		trail = { x: 1, y: 9 };
		heading = { x: 1, y: 0 };
		queued = [];
		golden = null;
		bites = 0;
		step = slowest;
		lag = 0;
		score = 0;
		length = 3;
		record = false;
		food = free();
		phase = 'ready';
	}

	function free(): Point | null {
		const open: Point[] = [];
		for (let x = 0; x < cols; x++)
			for (let y = 0; y < rows; y++) {
				const p = { x, y };
				if (![...snake, food, golden].some((q) => q && same(p, q))) open.push(p);
			}
		return open[Math.floor(Math.random() * open.length)] ?? null;
	}

	function end(how: 'over' | 'won') {
		phase = how;
		endedAt = performance.now();
		record = score > best;
		if (record) {
			best = score;
			saveBest('slither', best);
		}
		if (how === 'won' || record) beep([523, 659, 784, 1047], { each: 0.09 });
		else beep([330, 262, 208, 156], { each: 0.11 });
	}

	function go() {
		// a key still held down should not skip the score
		if ((phase === 'over' || phase === 'won') && performance.now() - endedAt < 400) return;
		if (phase === 'over' || phase === 'won') reset();
		phase = 'playing';
	}

	function turn(to: Point) {
		if (phase === 'over' || phase === 'won') return;
		if (phase !== 'playing') go();
		const last = queued.at(-1) ?? heading;
		if (to.x === -last.x && to.y === -last.y) return;
		if (same(to, last)) return;
		if (queued.length < 2) queued.push(to);
	}

	function tick() {
		heading = queued.shift() ?? heading;
		const head = { x: snake[0].x + heading.x, y: snake[0].y + heading.y };
		const eating = !!food && same(head, food);
		const body = eating ? snake : snake.slice(0, -1);
		if (
			head.x < 0 ||
			head.y < 0 ||
			head.x >= cols ||
			head.y >= rows ||
			body.some((p) => same(p, head))
		)
			return end('over');
		trail = snake.at(-1)!;
		snake.unshift(head);
		if (!eating) snake.pop();
		if (golden && same(head, golden)) {
			score += 50;
			golden = null;
			beep([784, 988, 1175, 1568], { each: 0.05 });
		}
		if (!eating) return;
		score += 10;
		length = snake.length;
		bites++;
		step = Math.max(fastest, step - 0.004);
		beep([440, 660]);
		food = null;
		food = free();
		if (!food) return end('won');
		if (bites % goldenEvery === 0) {
			const spot = free();
			if (spot) golden = { ...spot, left: goldenSeconds };
		}
	}

	function fruit(g: CanvasRenderingContext2D, p: Point, flesh: string) {
		banana.forEach((line, y) =>
			[...line].forEach((dot, x) => {
				if (dot === '.') return;
				g.fillStyle = dot === 'k' ? '#8a5a2b' : flesh;
				g.fillRect(p.x * cell + 2 + x * 1.6, p.y * cell + 2 + y * 1.6, 1.7, 1.7);
			})
		);
	}

	function frame(seconds: number, g: CanvasRenderingContext2D) {
		if (phase === 'playing') {
			if (golden && (golden.left -= seconds) <= 0) golden = null;
			lag += seconds;
			while (lag >= step && phase === 'playing') {
				lag -= step;
				tick();
			}
		}
		const moving = phase === 'playing' || phase === 'paused';
		const along = moving ? Math.min(lag / step, 1) : 1;

		g.fillStyle = '#111111';
		g.fillRect(0, 0, cols * cell, rows * cell);
		g.fillStyle = '#222222';
		for (let x = 0; x < cols; x++)
			for (let y = 0; y < rows; y++) g.fillRect(x * cell + 9, y * cell + 9, 2, 2);

		if (food) fruit(g, food, '#fce029');
		if (golden) {
			g.fillStyle = '#5a3d00';
			g.fillRect(golden.x * cell, golden.y * cell, cell, cell);
			fruit(g, golden, '#ffffff');
			g.fillStyle = '#fce029';
			g.fillRect(
				golden.x * cell,
				(golden.y + 1) * cell - 2,
				(cell * golden.left) / goldenSeconds,
				2
			);
		}

		const dead = phase === 'over';
		for (let i = snake.length - 1; i >= 0; i--) {
			const from = snake[i + 1] ?? trail;
			const x = (from.x + (snake[i].x - from.x) * along) * cell;
			const y = (from.y + (snake[i].y - from.y) * along) * cell;
			g.fillStyle = dead ? '#8a8a8a' : rainbow[i % rainbow.length];
			g.fillRect(x + 1, y + 1, cell - 2, cell - 2);
			if (i) continue;
			g.fillStyle = '#111111';
			for (const side of [-1, 1])
				g.fillRect(
					x + cell / 2 + heading.x * 4 + heading.y * side * 4 - 1.5,
					y + cell / 2 + heading.y * 4 + heading.x * side * 4 - 1.5,
					3,
					3
				);
		}
	}

	const banner = $derived.by(() => {
		if (phase === 'playing') return null;
		const again = isMobile() ? 'TAP' : 'SPACE OR CLICK';
		if (phase === 'paused') return { title: 'PAUSED', text: `${again} TO GO ON` };
		if (phase === 'ready')
			return {
				title: 'SLITHER',
				text: isMobile() ? 'SWIPE TO START AND TO TURN' : 'ARROW KEYS OR WASD TO START'
			};
		const title = phase === 'won' ? 'YOU ATE EVERYTHING' : record ? 'NEW BEST!' : 'GAME OVER';
		return {
			title,
			text: `SCORE ${score}. ${again} TO PLAY AGAIN`,
			good: phase === 'won' || record
		};
	});

	function pause() {
		if (phase === 'playing') phase = 'paused';
	}

	function keydown(e: KeyboardEvent) {
		if (notForGame(e)) return;
		const key = e.key.toLowerCase();
		if (keys[key]) turn(keys[key]);
		else if (key === 'p' && phase === 'playing') pause();
		else if ((key === ' ' || key === 'p') && !e.repeat) go();
		else if (key !== ' ') return;
		e.preventDefault();
	}

	let from: Point | null = null;
	function down(e: PointerEvent) {
		from = { x: e.clientX, y: e.clientY };
		if (phase !== 'playing' && phase !== 'ready') go();
	}
	function swipe(e: PointerEvent) {
		if (!from) return;
		const dx = e.clientX - from.x;
		const dy = e.clientY - from.y;
		if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
		from = { x: e.clientX, y: e.clientY };
		turn(Math.abs(dx) > Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) });
	}

	onMount(() => {
		best = readBest('slither');
		reset();
	});
</script>

<svelte:window
	onkeydown={keydown}
	onpointermove={swipe}
	onpointerup={() => (from = null)}
	onpointercancel={() => (from = null)}
/>

<div
	class="flex min-h-0 flex-1 touch-none flex-col bg-bg select-none"
	onpointerdown={down}
	role="presentation"
>
	<Arcade
		bind:canvas
		label="Slither, a snake game"
		width={cols * cell}
		height={rows * cell}
		stats={[
			{ label: 'SCORE', value: score },
			{ label: 'LENGTH', value: length },
			{ label: 'BEST', value: best }
		]}
		{banner}
		{frame}
		onleave={pause}
	/>
</div>
