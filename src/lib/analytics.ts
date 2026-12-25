/** the GoatCounter site code, the part before .goatcounter.com. While it is empty nothing is sent or loaded */
const goatcounter: { code: string } = { code: 'tirednemo' };

type Count = (vars: { path: string; title?: string; event?: boolean }) => void;

declare global {
	interface Window {
		goatcounter?: { count?: Count };
	}
}

/** load GoatCounter (no cookies); it counts the page visit itself, and does nothing on localhost */
export function startAnalytics() {
	if (!goatcounter.code || document.querySelector('script[data-goatcounter]')) return;
	const script = document.createElement('script');
	script.async = true;
	script.dataset.goatcounter = `https://${goatcounter.code}.goatcounter.com/count`;
	script.src = 'https://gc.zgo.at/count.js';
	document.head.append(script);
}

/** count something that happened, like `app:RESUME.TXT`. Names stay short and fixed, since renaming splits the history */
export function track(name: string) {
	window.goatcounter?.count?.({ path: name, title: name, event: true });
}

/** a name safe to put inside an event, like `gp-house` */
export const slug = (text: string) =>
	text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
