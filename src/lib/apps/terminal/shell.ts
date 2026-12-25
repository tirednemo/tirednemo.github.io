import { commands, files, listing, user } from './terminal-data.ts';

type Tone = 'muted' | 'error';

export type Output =
	| { kind: 'text'; lines: string[]; tone?: Tone }
	| { kind: 'list'; names: string[] }
	| { kind: 'help' };

const text = (lines: string[], tone?: Tone): Output => ({ kind: 'text', lines, tone });
const error = (line: string) => text([line], 'error');

const find = (names: string[], name: string) =>
	names.find((candidate) => candidate.toLowerCase() === name.toLowerCase());

const verb = (usage: string) => usage.split(' ')[0];

function man(name: string) {
	if (!name) return text(['What manual page do you want?', "For example, try 'man ls'."], 'muted');
	const pages = commands.filter((command) => verb(command.usage) === name);
	return pages.length
		? text(pages.map((command) => `${command.usage}  —  ${command.about}`))
		: error(`No manual entry for ${name}`);
}

function ls(args: string[]): Output {
	const flags = args.filter((value) => value.startsWith('-'));
	const invalid = flags.find((flag) => !/^-[al1]+$/.test(flag));
	if (invalid) return error(`ls: invalid option '${invalid}'`);
	const hidden = flags.some((flag) => flag.includes('a')) ? ['.', '..', '.password'] : [];
	return { kind: 'list', names: [...hidden, ...listing] };
}

function cat(name: string) {
	if (!name) return error('cat: missing file name');
	const file = find(Object.keys(files), name);
	if (file) return text(files[file]);
	const app = find(listing, name);
	if (app?.endsWith('.DIR')) return error(`cat: ${app}: Is a directory`);
	if (app) return error(`cat: ${app}: binary file`);
	return error(`cat: ${name}: No such file or directory`);
}

export function execute(line: string, history: string[]): Output {
	const [command, ...args] = line.split(/\s+/);
	const arg = args.join(' ');

	switch (command) {
		case '':
			return text([]);
		case 'help':
			return { kind: 'help' };
		case 'man':
			return man(arg);
		case 'ls':
			return ls(args);
		case 'cat':
			return cat(arg);
		case 'whoami':
			return text([user]);
		case 'pwd':
			return text([`/home/${user}`]);
		case 'history':
			return text(history.map((value, i) => `${i + 1}  ${value}`));
		case 'sudo':
			return error(`${user} is not in the sudoers file. This incident will be reported.`);
		case 'rm':
			return error('rm: cannot remove: Read-only file system');
		default:
			return error(`bash: ${command}: command not found`);
	}
}

export function complete(input: string) {
	const words = input.split(' ');
	const partial = words.pop()!.toLowerCase();
	if (!partial) return '';
	const options = words.length
		? [...Object.keys(files), ...listing]
		: commands.map((command) => verb(command.usage));
	const match = options.find(
		(option) => option.toLowerCase().startsWith(partial) && option.toLowerCase() !== partial
	);
	return match ? [...words, match].join(' ') : '';
}
