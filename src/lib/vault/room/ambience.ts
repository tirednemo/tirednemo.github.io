import { activityNow, isNight } from '#lib/shared/dhaka.ts';
import type { Ambient } from './audio.ts';

export function ambienceOf(camera: string): Ambient {
	const doing = activityNow();
	switch (camera) {
		case 'GP HOUSE':
			return doing === 'away' ? 'gpDay' : 'gpNight';
		case 'IUT':
			return isNight() ? 'rain' : 'iutDay';
		default:
			if (doing === 'sleep') return 'sleep';
			return isNight() ? 'studioNight' : 'studioDay';
	}
}
