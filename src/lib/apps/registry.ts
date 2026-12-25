import type { LucideIcon } from '@lucide/svelte';
import BrickWall from '@lucide/svelte/icons/brick-wall';
import FileText from '@lucide/svelte/icons/file-text';
import FolderOpen from '@lucide/svelte/icons/folder-open';
import ShieldKeyhole from '@lucide/svelte/icons/shield-keyhole';
import SquareTerminal from '@lucide/svelte/icons/square-terminal';
import TrophyIcon from '@lucide/svelte/icons/trophy';
import User from '@lucide/svelte/icons/user';
import Worm from '@lucide/svelte/icons/worm';
import Wrench from '@lucide/svelte/icons/wrench';
import type { Component } from 'svelte';
import VaultMonitor from '#lib/vault/monitor/VaultMonitor.svelte';
import About from './about/About.svelte';
import Slither from './arcade/Slither.svelte';
import Smash from './arcade/Smash.svelte';
import { desktopApps, games as gameNames, type AppName } from './names.ts';
import Projects from './projects/Projects.svelte';
import Resume from './resume/Resume.svelte';
import Skills from './skills/Skills.svelte';
import Terminal from './terminal/Terminal.svelte';
import Trophy from './trophy/Trophy.svelte';

type Details = {
	icon: LucideIcon;
	content: Component;
	subtitle?: string;
	dir?: boolean;
	locked?: boolean;
};

export type App = Details & { name: AppName };

const details: Record<AppName, Details> = {
	'PROJECTS.DIR': { icon: FolderOpen, content: Projects, dir: true },
	'RESUME.TXT': { icon: FileText, content: Resume, subtitle: 'NOTEPAD++' },
	'ABOUT.EXE': { icon: User, content: About, subtitle: 'PROFILE_VIEWER' },
	'SKILLS.SYS': { icon: Wrench, content: Skills, subtitle: 'TECHNICAL_SKILLS' },
	'TROPHY.LOG': { icon: TrophyIcon, content: Trophy, subtitle: 'AWARDS' },
	'TERMINAL.EXE': { icon: SquareTerminal, content: Terminal },
	'CLASSIFIED.VAULT': {
		icon: ShieldKeyhole,
		content: VaultMonitor,
		subtitle: 'SECURITY_MONITOR',
		locked: true
	},
	'SLITHER.EXE': { icon: Worm, content: Slither, subtitle: 'ARCADE' },
	'SMASH.EXE': { icon: BrickWall, content: Smash, subtitle: 'ARCADE' }
};

export const findApp = (name: AppName): App => ({ name, ...details[name] });

export const apps = desktopApps.map(findApp);
export const games = gameNames.map(findApp);
