import { activityNow, isNight } from '#lib/shared/dhaka.ts';
import type { Ambient } from './audio.ts';

/** what a room sounds like: where its camera is, and what time it is in Dhaka */
export function ambienceOf(camera: string): Ambient {
	const doing = activityNow();
	switch (camera) {
		case 'GP HOUSE':
			// typing and voices only while there are people in the office
			return doing === 'away' ? 'gpDay' : 'gpNight';
		case 'IUT':
			return isNight() ? 'rain' : 'iutDay';
		default:
			if (doing === 'sleep') return 'sleep';
			return isNight() ? 'studioNight' : 'studioDay';
	}
}
