/** Dhaka is UTC+6 all year, so there is no zone database to carry */
export function dhakaNow() {
	const t = new Date(Date.now() + 6 * 3600_000);
	return { day: t.getUTCDay(), hour: t.getUTCHours() + t.getUTCMinutes() / 60 };
}

/** the rooms go dark between about sunset and sunrise */
export function isNight({ hour } = dhakaNow()) {
	return hour < 6 || hour >= 18;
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
