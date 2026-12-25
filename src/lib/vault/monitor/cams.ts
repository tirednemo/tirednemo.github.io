import { activityNow, dhakaNow, isNight, type Activity } from '#lib/shared/dhaka.ts';

/** activities that have a still of their own */
export type Cam = { name: string; image?: string; at?: Activity[] };

export const cams: Cam[] = [
	{ name: 'GP HOUSE', image: 'gp-house', at: ['away'] },
	{ name: 'IUT', image: 'iut' },
	{ name: 'WORKSTATION', image: 'workstation', at: ['desk', 'water'] },
	{ name: 'STUDIO', image: 'studio', at: ['sleep', 'phone', 'ukulele'] }
];

export function still({ image, at }: Cam, date: Date) {
	const now = dhakaNow(date);
	const doing = activityNow(now);
	return `/vault/${image}${at?.includes(doing) ? `-${doing}` : ''}${isNight(now) ? '-night' : ''}.webp`;
}
