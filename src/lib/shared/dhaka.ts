/** UTC+6 all year, so no time zone data is needed */
export function dhakaNow(date = new Date()) {
	const t = new Date(date.getTime() + 6 * 3600_000);
	return { day: t.getUTCDay(), hour: t.getUTCHours() + t.getUTCMinutes() / 60 };
}

export function isNight({ hour } = dhakaNow()) {
	return hour < 6 || hour >= 18;
}

export type Activity = 'away' | 'sleep' | 'desk' | 'phone' | 'water' | 'ukulele';

const free: Activity[] = ['desk', 'phone', 'water', 'ukulele'];

/** asleep 0:00 to 8:00, at the office Sunday to Thursday 8:30 to 18:00, otherwise at home */
export function activityNow({ day, hour } = dhakaNow()): Activity {
	if (hour < 8) return 'sleep';
	if (day <= 4 && hour >= 8.5 && hour < 18) return 'away';
	return free[Math.floor(hour) % free.length];
}

export function dhakaStamp(date: Date) {
	return date.toLocaleTimeString('en-GB', { timeZone: 'Asia/Dhaka' });
}

export function dhakaClock(date: Date) {
	return date.toLocaleTimeString('en-US', {
		hour: 'numeric',
		minute: '2-digit',
		timeZone: 'Asia/Dhaka'
	});
}
