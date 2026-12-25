/** localStorage throws when the browser blocks site data */
export function recall(key: string) {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

export function remember(key: string, value: string | number | boolean) {
	try {
		localStorage.setItem(key, String(value));
	} catch {
		// blocked or full
	}
}
