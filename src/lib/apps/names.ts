/** desktop icons, in order */
export const desktopApps = [
	'PROJECTS.DIR',
	'RESUME.TXT',
	'ABOUT.EXE',
	'SKILLS.SYS',
	'TROPHY.LOG',
	'TERMINAL.EXE',
	'CLASSIFIED.VAULT'
] as const;

/** only in the start menu */
export const games = ['SLITHER.EXE', 'SMASH.EXE'] as const;

export type AppName = (typeof desktopApps)[number] | (typeof games)[number];
