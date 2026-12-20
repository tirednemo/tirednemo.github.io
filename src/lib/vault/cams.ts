/** a camera with a built room has a still for its tile */
export type Cam = { name: string; image?: string };

export const cams: Cam[] = [
	{ name: 'GP HOUSE', image: '/vault/gp-house.jpg' },
	{ name: 'IUT', image: '/vault/iut.jpg' },
	{ name: 'WORKSTATION', image: '/vault/workstation.jpg' },
	{ name: 'STUDIO', image: '/vault/studio.jpg' }
];
