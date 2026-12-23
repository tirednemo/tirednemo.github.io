/** a camera with a built room has stills for its tile, by day and after dark */
export type Cam = { name: string; image?: string; night?: string };

export const cams: Cam[] = [
	{ name: 'GP HOUSE', image: '/vault/gp-house.jpg', night: '/vault/gp-house-night.jpg' },
	{ name: 'IUT', image: '/vault/iut.jpg', night: '/vault/iut-night.jpg' },
	{ name: 'WORKSTATION', image: '/vault/workstation.jpg', night: '/vault/workstation-night.jpg' },
	{ name: 'STUDIO', image: '/vault/studio.jpg', night: '/vault/studio-night.jpg' }
];
