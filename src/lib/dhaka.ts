/** Dhaka is UTC+6 all year, so there is no zone database to carry */
export function dhakaNow(date = new Date()) {
	const t = new Date(date.getTime() + 6 * 3600_000);
	return { day: t.getUTCDay(), hour: t.getUTCHours() + t.getUTCMinutes() / 60 };
}

/** the rooms go dark between about sunset and sunrise */
export function isNight({ hour } = dhakaNow()) {
	return hour < 6 || hour >= 18;
}

export type Activity = 'away' | 'sleep' | 'desk' | 'phone' | 'water' | 'ukulele';

const free: Activity[] = ['desk', 'phone', 'water', 'ukulele'];

/** where she is: asleep from midnight to 8, at the office Sunday to Thursday 8:30 to 18:00, otherwise at home */
export function activityNow({ day, hour } = dhakaNow()): Activity {
	if (hour < 8) return 'sleep';
	if (day <= 4 && hour >= 8.5 && hour < 18) return 'away';
	return free[Math.floor(hour) % free.length];
}

/** the camera timestamp, like 21:48:05 */
export function dhakaStamp(date: Date) {
	return date.toLocaleTimeString('en-GB', { timeZone: 'Asia/Dhaka' });
}

/** the 12-hour clock for the taskbar, like 9:48 PM */
export function dhakaClock(date: Date) {
	return date.toLocaleTimeString('en-US', {
		hour: 'numeric',
		minute: '2-digit',
		timeZone: 'Asia/Dhaka'
	});
}
