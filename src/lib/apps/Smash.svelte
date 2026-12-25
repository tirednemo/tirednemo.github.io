<script lang="ts">
	import { onMount } from 'svelte';
	import { isMobile } from '#lib/shared/screen.svelte.ts';
	import Arcade from './Arcade.svelte';
	import { beep, notForGame, readBest, saveBest, upright } from './arcade.ts';

	const width = 480;
	const height = upright() ? 640 : 360;
	const paddleHeight = 10;
	const paddleY = height - 24;
	const radius = 5;
	const columns = 10;
	const brickWidth = width / columns;
	const brickHeight = 18;
	const top = 36;
	const colors: Record<string, string> = {
		r: '#ff4a4a',
		o: '#ffa62b',
		y: '#fce029',
		g: '#4ade80',
		b: '#7ad3ff'
	};

	// each letter is a colour, and # is a steel brick that takes two hits
	const boards = [
		['rrrrrrrrrr', 'oooooooooo', 'yyyyyyyyyy', 'gggggggggg', 'bbbbbbbbbb'],
		['r.r.r.r.r.', '.o.o.o.o.o', 'y.y.y.y.y.', '.g.g.g.g.g', 'b#b#b##b#b'],
		// a banana
		['.......##.', '.......yy.', '......yyy.', '#....yyyy.', 'yyyyyyyy..', '.yyyyyy...'],
		// the vault
		['##########', '#bbbbbbbb#', '#b.ryyr.b#', '#b.ryyr.b#', '#bbbbbbbb#', '###....###']
	];

	// what a broken brick may drop: green ones to catch, red ones to dodge. How likely each is, and how long it lasts
	const gifts = {
		wide: { good: true, share: 0.22, seconds: 14 },
		multi: { good: true, share: 0.2, seconds: 0 },
		slow: { good: true, share: 0.2, seconds: 9 },
		life: { good: true, share: 0.07, seconds: 0 },
		shrink: { good: false, share: 0.17, seconds: 10 },
		fast: { good: false, share: 0.14, seconds: 7 }
	};
	type Gift = keyof typeof gifts;

	let canvas = $state<HTMLCanvasElement>();
	let phase = $state<'ready' | 'playing' | 'paused' | 'over'>('ready');
	let score = $state(0);
	let best = $state(0);
	let lives = $state(3);
	let board = $state(1);
	let record = $state(false);

	let paddle = width / 2;
	let paddleWidth = 72;
	let balls: { x: number; y: number; dx: number; dy: number }[] = [];
	/** hits left in each brick, 0 for a gap */
	let bricks: number[][] = [];
	let falling: { x: number; y: number; kind: Gift }[] = [];
	const lasting = { wide: 0, slow: 0, shrink: 0, fast: 0 };
	/** bricks broken since the ball last touched the paddle; each one is worth more than the one before */
	let streak = 0;
	let left = false;
	let right = false;
	let endedAt = 0;

	const layout = () => boards[(board - 1) % boards.length];
	const speed = () =>
		Math.min(265 + board * 15, 400) * (lasting.slow > 0 ? 0.68 : lasting.fast > 0 ? 1.35 : 1);
	const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

	function stock() {
		bricks = layout().map((line) => [...line].map((c) => (c === '.' ? 0 : c === '#' ? 2 : 1)));
	}

	function serve() {
		phase = 'ready';
		falling = [];
		lasting.wide = lasting.slow = lasting.shrink = lasting.fast = 0;
		streak = 0;
		balls = [{ x: paddle, y: paddleY - radius, dx: 0, dy: -1 }];
	}

	function reset() {
		score = 0;
		lives = 3;
		board = 1;
		record = false;
		stock();
		serve();
	}

	function go() {
		if (phase === 'over') {
			// a tap meant for the last ball should not skip the score
			if (performance.now() - endedAt > 400) reset();
		} else if (phase === 'paused') phase = 'playing';
		else if (phase === 'ready') {
			phase = 'playing';
			const angle = -Math.PI / 2 + (Math.random() - 0.5) * 0.8;
			balls[0].dx = Math.cos(angle);
			balls[0].dy = Math.sin(angle);
			beep([392, 523]);
		}
	}

	function lose() {
		lives--;
		if (lives > 0) {
			beep([294, 220, 165], { each: 0.09 });
			return serve();
		}
		phase = 'over';
		falling = [];
		endedAt = performance.now();
		record = score > best;
		if (record) {
			best = score;
			saveBest('smash', best);
			beep([523, 659, 784, 1047], { each: 0.09 });
		} else beep([330, 262, 208, 156], { each: 0.12 });
	}

	function drop(x: number, y: number) {
		if (Math.random() > 0.17 || falling.length > 1) return;
		let pick = Math.random();
		for (const kind of Object.keys(gifts) as Gift[]) {
			pick -= gifts[kind].share;
			if (pick <= 0) return void falling.push({ x, y, kind });
		}
	}

	function open(kind: Gift) {
		if (gifts[kind].good) {
			score += 25;
			beep([659, 880, 1175], { each: 0.05 });
		} else beep([311, 233], { each: 0.08 });
		if (kind === 'life') lives = Math.min(lives + 1, 5);
		else if (kind === 'multi') {
			const { x, y, dx, dy } = balls[0];
			const angle = Math.atan2(dy, dx);
			for (const turn of [-0.35, 0.35])
				if (balls.length < 6)
					balls.push({ x, y, dx: Math.cos(angle + turn), dy: Math.sin(angle + turn) });
		} else {
			// opposites cancel, so the latest one caught is the one that counts
			if (kind === 'wide' || kind === 'shrink') lasting.wide = lasting.shrink = 0;
			else lasting.slow = lasting.fast = 0;
			lasting[kind] = gifts[kind].seconds;
		}
	}

	function hit(row: number, col: number) {
		bricks[row][col]--;
		if (bricks[row][col] > 0) return beep([220], { type: 'triangle', gain: 0.12 });
		streak = Math.min(streak + 1, 10);
		score += 10 * streak;
		// a streak climbs the scale
		beep([392 * 2 ** ([0, 2, 4, 7, 9, 12, 14, 16, 19, 21][streak - 1] / 12)], { each: 0.05 });
		drop((col + 0.5) * brickWidth, top + (row + 0.5) * brickHeight);
	}

	/** one small step of one ball. Small enough that it can never pass through a brick */
	function roll(ball: (typeof balls)[number], distance: number) {
		ball.x += ball.dx * distance;
		ball.y += ball.dy * distance;
		if (ball.x < radius || ball.x > width - radius) {
			ball.dx = ball.x < radius ? Math.abs(ball.dx) : -Math.abs(ball.dx);
			ball.x = clamp(ball.x, radius, width - radius);
			beep([165], { each: 0.025, gain: 0.025 });
		}
		if (ball.y < radius) {
			ball.dy = Math.abs(ball.dy);
			ball.y = radius;
			beep([165], { each: 0.025, gain: 0.025 });
		}
		if (
			ball.dy > 0 &&
			ball.y + radius >= paddleY &&
			ball.y <= paddleY + paddleHeight &&
			Math.abs(ball.x - paddle) <= paddleWidth / 2 + radius
		) {
			// the further from the middle it lands, the shallower it leaves
			const angle = -Math.PI / 2 + clamp((ball.x - paddle) / (paddleWidth / 2), -1, 1);
			ball.dx = Math.cos(angle);
			ball.dy = Math.sin(angle);
			ball.y = paddleY - radius;
			streak = 0;
			beep([247], { each: 0.04 });
		}

		// the brick it is deepest into, if any
		let deepest: { row: number; col: number; x: number; y: number; depth: number } | undefined;
		const near = (at: number, size: number) => [
			Math.floor((at - radius) / size),
			Math.floor((at + radius) / size)
		];
		for (const row of new Set(near(ball.y - top, brickHeight)))
			for (const col of new Set(near(ball.x, brickWidth))) {
				if (!bricks[row]?.[col]) continue;
				const x = ball.x - clamp(ball.x, col * brickWidth, (col + 1) * brickWidth);
				const y = ball.y - clamp(ball.y, top + row * brickHeight, top + (row + 1) * brickHeight);
				const depth = radius - Math.hypot(x, y);
				if (depth > 0 && depth > (deepest?.depth ?? 0)) deepest = { row, col, x, y, depth };
			}
		if (!deepest) return;
		// away from the side it touched
		if (Math.abs(deepest.x) > Math.abs(deepest.y))
			ball.dx = Math.sign(deepest.x) * Math.abs(ball.dx);
		else ball.dy = (Math.sign(deepest.y) || -Math.sign(ball.dy)) * Math.abs(ball.dy);
		hit(deepest.row, deepest.col);
	}

	function move(seconds: number) {
		const target = lasting.wide > 0 ? 116 : lasting.shrink > 0 ? 44 : 72;
		paddleWidth += (target - paddleWidth) * Math.min(seconds * 12, 1);
		paddle += (+right - +left) * 420 * seconds;
		paddle = clamp(paddle, paddleWidth / 2, width - paddleWidth / 2);
		if (phase === 'ready') {
			balls[0].x = paddle;
			return;
		}
		for (const kind of Object.keys(lasting) as (keyof typeof lasting)[]) lasting[kind] -= seconds;

		const distance = speed() * seconds;
		const steps = Math.ceil(distance / 3);
		for (let i = 0; i < steps; i++) for (const ball of balls) roll(ball, distance / steps);

		for (const gift of falling) gift.y += 110 * seconds;
		falling = falling.filter((gift) => {
			const caught =
				gift.y > paddleY - 6 &&
				gift.y < paddleY + paddleHeight + 6 &&
				Math.abs(gift.x - paddle) < paddleWidth / 2 + 12;
			if (caught) open(gift.kind);
			return !caught && gift.y < height + 10;
		});

		if (bricks.every((line) => line.every((b) => !b))) {
			board++;
			score += 100;
			beep([523, 659, 784, 1047, 1319], { each: 0.08 });
			stock();
			return serve();
		}
		balls = balls.filter((ball) => ball.y < height + radius);
		if (!balls.length) lose();
	}

	function shape(g: CanvasRenderingContext2D, ...points: [number, number][]) {
		g.beginPath();
		points.forEach(([x, y]) => g.lineTo(x, y));
		g.fill();
	}

	/** square ends for the good ones and pointed ends for the bad, so the colour is not the only clue */
	function capsule(g: CanvasRenderingContext2D, { x, y, kind }: (typeof falling)[number]) {
		const { good } = gifts[kind];
		g.save();
		g.translate(x, y);
		g.fillStyle = good ? colors.g : colors.r;
		if (good) g.fillRect(-15, -10, 30, 20);
		else shape(g, [-19, 0], [-12, -10], [12, -10], [19, 0], [12, 10], [-12, 10]);
		g.fillStyle = g.strokeStyle = '#111111';
		g.lineWidth = 2;
		if (kind === 'wide') {
			g.fillRect(-7, -1.5, 14, 3);
			for (const s of [-1, 1]) shape(g, [s * 12, 0], [s * 6, -6], [s * 6, 6]);
		} else if (kind === 'shrink') {
			g.fillRect(-1, -7, 2, 14);
			for (const s of [-1, 1]) {
				shape(g, [s * 3, 0], [s * 8, -5], [s * 8, 5]);
				g.fillRect(s * 10 - 3, -1.5, 6, 3);
			}
		} else if (kind === 'multi') {
			for (const [dx, dy] of [
				[-7, 3],
				[0, -4],
				[7, 3]
			]) {
				g.beginPath();
				g.arc(dx, dy, 3.5, 0, Math.PI * 2);
				g.fill();
			}
		} else if (kind === 'slow') {
			// a clock
			g.beginPath();
			g.arc(0, 0, 7, 0, Math.PI * 2);
			g.stroke();
			g.beginPath();
			g.moveTo(0, -4.5);
			g.lineTo(0, 0);
			g.lineTo(3.5, 2);
			g.stroke();
		} else if (kind === 'life') {
			// a heart, in square steps
			[' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '].forEach((line, r) =>
				[...line].forEach((dot, c) => {
					if (dot === '#') g.fillRect(c * 2 - 7, r * 2 - 6, 2.1, 2.1);
				})
			);
		} else shape(g, [3, -8], [-6, 1.5], [-1, 1.5], [-3, 8], [6, -1.5], [1, -1.5]);
		g.restore();
	}

	function frame(seconds: number, g: CanvasRenderingContext2D) {
		if (phase === 'playing' || phase === 'ready') move(seconds);
		g.fillStyle = '#111111';
		g.fillRect(0, 0, width, height);
		const lines = layout();
		bricks.forEach((line, r) =>
			line.forEach((hits, c) => {
				if (!hits) return;
				const steel = lines[r][c] === '#';
				const x = c * brickWidth + 1;
				const y = top + r * brickHeight + 1;
				g.fillStyle = steel ? '#8a8a8a' : colors[lines[r][c]];
				g.fillRect(x, y, brickWidth - 2, brickHeight - 2);
				if (!steel) return;
				g.fillStyle = hits > 1 ? '#c4c4c4' : '#111111';
				// a bright edge while it is whole, a crack once it has been hit
				if (hits > 1) g.fillRect(x, y, brickWidth - 2, 3);
				else [0, 1, 2, 3].forEach((i) => g.fillRect(x + 20 + (i % 2) * 4, y + i * 4, 3, 4));
			})
		);
		for (const gift of falling) capsule(g, gift);
		g.fillStyle = lasting.wide > 0 ? colors.g : lasting.shrink > 0 ? colors.r : '#f3f3f3';
		g.fillRect(paddle - paddleWidth / 2, paddleY, paddleWidth, paddleHeight);
		g.fillStyle = lasting.slow > 0 ? colors.b : lasting.fast > 0 ? colors.r : '#fce029';
		for (const ball of balls) {
			g.beginPath();
			g.arc(ball.x, ball.y, radius, 0, Math.PI * 2);
			g.fill();
		}
	}

	const banner = $derived.by(() => {
		if (phase === 'playing') return null;
		const again = isMobile() ? 'TAP' : 'SPACE OR CLICK';
		if (phase === 'paused') return { title: 'PAUSED', text: `${again} TO GO ON` };
		if (phase === 'ready')
			return {
				title: `BOARD ${board}`,
				note: 'CATCH THE GREEN DROPS, DODGE THE RED ONES',
				text: isMobile()
					? 'SLIDE TO MOVE. TAP TO LAUNCH'
					: 'MOUSE OR ARROW KEYS TO MOVE. SPACE OR CLICK TO LAUNCH'
			};
		return {
			title: record ? 'NEW BEST!' : 'GAME OVER',
			text: `SCORE ${score}. ${again} TO PLAY AGAIN`,
			good: record
		};
	});

	function pause() {
		left = right = false;
		if (phase === 'playing') phase = 'paused';
	}

	function keys(e: KeyboardEvent, pressed: boolean) {
		// a key let go always counts, wherever the focus is by then
		if (pressed && notForGame(e)) return;
		const key = e.key.toLowerCase();
		if (key === 'arrowleft' || key === 'a') left = pressed;
		else if (key === 'arrowright' || key === 'd') right = pressed;
		else if (!pressed) return;
		else if (key === 'p' && phase === 'playing') pause();
		else if (key === ' ' || key === 'p') {
			if (!e.repeat) go();
		} else return;
		if (pressed) e.preventDefault();
	}

	const press = (e: KeyboardEvent) => keys(e, true);
	const release = (e: KeyboardEvent) => keys(e, false);

	function point(e: PointerEvent) {
		if (!canvas) return;
		const box = canvas.getBoundingClientRect();
		paddle = ((e.clientX - box.left) / box.width) * width;
	}

	onMount(() => {
		best = readBest('smash');
		reset();
	});
</script>

<svelte:window onkeydown={press} onkeyup={release} onpointermove={point} />

<!-- the whole window is the playing field, so the paddle keeps following when the pointer leaves the board -->
<div
	class="flex min-h-0 flex-1 touch-none flex-col bg-bg select-none"
	onpointerdown={(e) => {
		point(e);
		go();
	}}
	role="presentation"
>
	<Arcade
		bind:canvas
		label="Smash, a brick breaking game"
		{width}
		{height}
		stats={[
			{ label: 'SCORE', value: score },
			{ label: 'BOARD', value: board },
			{ label: 'LIVES', value: lives },
			{ label: 'BEST', value: best }
		]}
		{banner}
		{frame}
		onleave={pause}
	/>
</div>
