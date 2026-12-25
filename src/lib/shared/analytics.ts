const goatcounter: { code: string } = { code: 'tirednemo' };

type Count = (vars: { path: string; title?: string; event?: boolean }) => void;

declare global {
	interface Window {
		goatcounter?: { count?: Count };
	}
}

export function startAnalytics() {
	if (!goatcounter.code || document.querySelector('script[data-goatcounter]')) return;
	const script = document.createElement('script');
	script.async = true;
	script.dataset.goatcounter = `https://${goatcounter.code}.goatcounter.com/count`;
	script.src = 'https://gc.zgo.at/count.js';
	document.head.append(script);
}

/** renaming an event splits its history */
export function track(name: string) {
	window.goatcounter?.count?.({ path: name, title: name, event: true });
}

export const slug = (text: string) =>
	text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');
