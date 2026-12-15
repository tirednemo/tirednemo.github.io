import { awards, education, experience, profile, skills } from './resume-data.ts';

export const user = 'tasnim';
export const host = 'banana-os';

/** the desktop icons as `ls` lists them, alphabetically. Keep in step with Desktop.svelte */
export const apps = [
	'ABOUT.EXE',
	'ARSENAL.SYS',
	'CLASSIFIED.VAULT',
	'PROJECTS.DIR',
	'RESUME.TXT',
	'TERMINAL.EXE',
	'TROPHY.LOG'
];

const resume = [
	profile,
	'',
	...experience.flatMap((job) => [
		`${job.company}  (${job.period})`,
		job.role,
		...job.points.map((point) => `- ${point}`),
		''
	]),
	`${education.school}  (${education.period})`,
	education.degree,
	'',
	...skills.map(([area, list]) => `${area}: ${list}`),
	'',
	...awards
];

/** what `cat` can print */
export const files: Record<string, string[]> = {
	'RESUME.TXT': resume,
	'.password': ['b4n4n4-0v3rl0rd']
};

/** `run` marks the ones that work without an argument, so they can be tapped */
export const commands = [
	{ usage: 'help', about: 'list these commands', run: 'help' },
	{ usage: 'man ls', about: 'explain one command, such as ls', run: 'man ls' },
	{ usage: 'ls', about: 'list files', run: 'ls' },
	{ usage: 'ls -a', about: 'list files, including hidden ones', run: 'ls -a' },
	{ usage: 'cat FILE', about: 'print a file' },
	{ usage: 'whoami', about: 'print your username', run: 'whoami' },
	{ usage: 'history', about: 'list what you have typed', run: 'history' },
	{ usage: 'clear', about: 'clear the screen', run: 'clear' }
];
