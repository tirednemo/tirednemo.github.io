export const colors: Record<string, string> = {
	r: '#ff4a4a',
	o: '#ffa62b',
	y: '#fce029',
	g: '#4ade80',
	b: '#7ad3ff'
};

// letters are colours, # is steel and takes two hits
export const boards = [
	['rrrrrrrrrr', 'oooooooooo', 'yyyyyyyyyy', 'gggggggggg', 'bbbbbbbbbb'],
	['r.r.r.r.r.', '.o.o.o.o.o', 'y.y.y.y.y.', '.g.g.g.g.g', 'b#b#b##b#b'],
	['.......##.', '.......yy.', '......yyy.', '#....yyyy.', 'yyyyyyyy..', '.yyyyyy...'],
	['##########', '#bbbbbbbb#', '#b.ryyr.b#', '#b.ryyr.b#', '#bbbbbbbb#', '###....###']
];

export const gifts = {
	wide: { good: true, share: 0.22, seconds: 14 },
	multi: { good: true, share: 0.2, seconds: 0 },
	slow: { good: true, share: 0.2, seconds: 9 },
	life: { good: true, share: 0.07, seconds: 0 },
	shrink: { good: false, share: 0.17, seconds: 10 },
	fast: { good: false, share: 0.14, seconds: 7 }
};
export type Gift = keyof typeof gifts;
export type Falling = { x: number; y: number; kind: Gift };

export function drawBrick(
	g: CanvasRenderingContext2D,
	kind: string,
	hits: number,
	x: number,
	y: number,
	width: number,
	height: number
) {
	const steel = kind === '#';
	g.fillStyle = steel ? '#8a8a8a' : colors[kind];
	g.fillRect(x, y, width, height);
	if (!steel) return;
	g.fillStyle = hits > 1 ? '#c4c4c4' : '#111111';
	if (hits > 1) g.fillRect(x, y, width, 3);
	else [0, 1, 2, 3].forEach((i) => g.fillRect(x + 20 + (i % 2) * 4, y + i * 4, 3, 4));
}

function shape(g: CanvasRenderingContext2D, ...points: [number, number][]) {
	g.beginPath();
	points.forEach(([x, y]) => g.lineTo(x, y));
	g.fill();
}

/** the shape differs too, so colour is not the only clue */
export function drawGift(g: CanvasRenderingContext2D, { x, y, kind }: Falling) {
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
		g.beginPath();
		g.arc(0, 0, 7, 0, Math.PI * 2);
		g.stroke();
		g.beginPath();
		g.moveTo(0, -4.5);
		g.lineTo(0, 0);
		g.lineTo(3.5, 2);
		g.stroke();
	} else if (kind === 'life') {
		[' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '].forEach((line, r) =>
			[...line].forEach((dot, c) => {
				if (dot === '#') g.fillRect(c * 2 - 7, r * 2 - 6, 2.1, 2.1);
			})
		);
	} else shape(g, [3, -8], [-6, 1.5], [-1, 1.5], [-3, 8], [6, -1.5], [1, -1.5]);
	g.restore();
}
