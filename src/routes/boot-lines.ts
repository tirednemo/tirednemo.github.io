type BootLine = {
	status: 'info' | 'ok' | 'warn' | 'fail';
	/** must be unique: it is the {#each} key */
	text: string;
	/** number of loading dots that type out after the text */
	dots?: number;
	/** how long the line takes to load, in ms */
	delay: number;
};

export const bootLines: BootLine[] = [
	{ status: 'info', text: 'BananaOS init: version 4.71 booting', delay: 30 },
	{ status: 'ok', text: 'Starting minion event dispatcher', delay: 40 },
	{ status: 'ok', text: 'Mounting encrypted volumes', dots: 12, delay: 250 },
	{ status: 'ok', text: 'Mounting /dev/banana', delay: 30 },
	{ status: 'ok', text: 'Setting preliminary keymap', delay: 25 },
	{ status: 'ok', text: 'Activating swap', delay: 25 },
	{ status: 'ok', text: 'Loading defense_grid.sys', dots: 14, delay: 180 },
	{ status: 'ok', text: 'Arming laser perimeter', delay: 35 },
	{ status: 'info', text: '/dev/banana: clean, 4710/8192 bananas', delay: 60 },
	{ status: 'warn', text: 'Moon not found, skipping heist module', delay: 120 },
	{ status: 'ok', text: 'Loading stuart_ai.exe', dots: 17, delay: 350 },
	{ status: 'ok', text: 'Starting surveillance daemon', delay: 30 },
	{ status: 'ok', text: 'Calibrating CCTV cameras 01-06', delay: 45 },
	{ status: 'fail', text: 'Failed to start intruder-detection.service', delay: 140 },
	{ status: 'ok', text: 'Cleaning up temporary files', delay: 30 },
	{ status: 'ok', text: 'Restoring last session', dots: 16, delay: 200 }
];
