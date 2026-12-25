<script lang="ts">
	import About from '#lib/apps/About.svelte';
	import Arsenal from '#lib/apps/Arsenal.svelte';
	import { viewing } from '#lib/apps/projects-data.ts';
	import Projects from '#lib/apps/Projects.svelte';
	import ProjectViewer from '#lib/apps/ProjectViewer.svelte';
	import Resume from '#lib/apps/Resume.svelte';
	import Slither from '#lib/apps/Slither.svelte';
	import Smash from '#lib/apps/Smash.svelte';
	import Terminal from '#lib/apps/Terminal.svelte';
	import Trophy from '#lib/apps/Trophy.svelte';
	import VaultMonitor from '#lib/vault/monitor/VaultMonitor.svelte';
	import DesktopIcon from '#lib/DesktopIcon.svelte';
	import { layout } from '#lib/layout.svelte.ts';
	import Peel from '#lib/Peel.svelte';
	import Taskbar from '#lib/Taskbar.svelte';
	import TopBar from '#lib/TopBar.svelte';
	import Vault from '#lib/vault/lock/VaultGate.svelte';
	import Window from '#lib/Window.svelte';
	import { play } from '#lib/shared/sound.svelte.ts';
	import { track } from '#lib/shared/analytics.ts';
	import { resetVault, vault } from '#lib/vault/lock/vault.svelte.ts';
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
	import { onMount, type Component } from 'svelte';
	import { fade } from 'svelte/transition';

	type App = {
		label: string;
		icon: LucideIcon;
		badge?: string;
		dir?: boolean;
		/** shown in a window when the icon is clicked */
		content?: Component;
		/** shown after the label in the title bar */
		subtitle?: string;
		/** for icons that do something else */
		onclick?: () => void;
	};

	const apps: App[] = [
		{ label: 'PROJECTS.DIR', icon: FolderOpen, dir: true, content: Projects },
		{ label: 'RESUME.TXT', icon: FileText, content: Resume, subtitle: 'NOTEPAD++' },
		{
			label: 'ABOUT.EXE',
			icon: User,
			content: About,
			subtitle: 'PROFILE_VIEWER'
		},
		{
			label: 'SKILLS.SYS',
			icon: Wrench,
			content: Arsenal,
			subtitle: 'TECHNICAL_SKILLS'
		},
		{
			label: 'TROPHY.LOG',
			icon: TrophyIcon,
			content: Trophy,
			subtitle: 'AWARDS'
		},
		{ label: 'TERMINAL.EXE', icon: SquareTerminal, content: Terminal },
		{
			label: 'CLASSIFIED.VAULT',
			icon: ShieldKeyhole,
			badge: 'LOCKED',
			onclick: openVault
		}
	];

	// only in the start menu, not on the desktop
	const games: App[] = [
		{ label: 'SLITHER.EXE', icon: Worm, content: Slither, subtitle: 'ARCADE' },
		{ label: 'SMASH.EXE', icon: BrickWall, content: Smash, subtitle: 'ARCADE' }
	];

	let { onshutdown }: { onshutdown: () => void } = $props();
	let shuttingDown = $state(false);

	// wait for the switch-off animation before leaving
	$effect(() => {
		if (!shuttingDown) return;
		const timer = setTimeout(onshutdown, 600);
		return () => clearTimeout(timer);
	});

	onMount(() => play('startup'));

	let openApp = $state<App | null>(null);
	/** the vault's password card */
	let gate = $state(false);
	resetVault();

	const monitor: App = {
		label: 'CLASSIFIED.VAULT',
		icon: ShieldKeyhole,
		content: VaultMonitor,
		subtitle: 'SECURITY_MONITOR'
	};

	const menuApps = $derived(
		apps.map((app) =>
			app.onclick === openVault && vault.unlocked ? { ...app, badge: undefined } : app
		)
	);

	function openVault() {
		track('vault:open');
		if (vault.unlocked) openApp = monitor;
		else gate = true;
		viewing.set(null);
	}

	function launch(app: App) {
		track(`app:${app.label}`);
		if (app.content) {
			openApp = app;
			gate = false;
			viewing.set(null);
		} else app.onclick?.();
	}
</script>

<div
	class={[
		'flex h-dvh flex-col overflow-hidden bg-desktop',
		shuttingDown && 'animate-crt-off motion-reduce:animate-none'
	]}
	in:fade|global={{ duration: 400 }}
>
	<TopBar onpoweroff={() => (shuttingDown = true)} />

	<!-- icons wrap into a new column when the screen is short -->
	<main
		class="relative flex min-h-0 flex-1 flex-col flex-wrap content-start gap-x-2 gap-y-5 px-5 pt-7.5"
	>
		{#each apps as app, i (app.label)}
			<div
				class="animate-appear motion-reduce:animate-none"
				style:animation-delay="{500 + i * 60}ms"
			>
				<DesktopIcon
					label={app.label}
					icon={app.icon}
					dir={app.dir}
					badge={menuApps[i].badge}
					onclick={() => launch(app)}
				/>
			</div>
		{/each}

		<!-- above the windows, which come later in the page -->
		<!-- hidden, not removed, while a window is maximized, so the chat is kept -->
		<!-- on a small screen it would cover the corner of a game's board, so it steps aside there too -->
		<div
			class={[
				'absolute right-5 bottom-5 z-20',
				layout.maximized > 0 && 'hidden',
				games.some((game) => game.label === openApp?.label) && 'max-sm:hidden'
			]}
		>
			<Peel
				onlaunch={(label) => {
					const app = [...apps, ...games].find((candidate) => candidate.label === label);
					if (app) launch(app);
				}}
			/>
		</div>

		{#if openApp?.content}
			<Window
				title={[openApp.label, openApp.subtitle].filter(Boolean).join(' — ')}
				icon={openApp.icon}
				onclose={() => (openApp = null)}
			>
				<openApp.content />
			</Window>
		{/if}

		<!-- the viewer belongs to the projects folder and goes when it does -->
		{#if openApp?.content === Projects && $viewing}
			<Window
				title="{$viewing.file}.APP — PROJECT_VIEWER"
				icon={User}
				placement="viewer"
				onclose={() => viewing.set(null)}
			>
				{#key $viewing}
					<ProjectViewer project={$viewing} />
				{/key}
			</Window>
		{/if}

		<Vault
			open={gate}
			onclose={() => (gate = false)}
			onunlock={() => {
				track('vault:unlocked');
				gate = false;
				openApp = monitor;
			}}
			onlockout={() => (shuttingDown = true)}
		/>
	</main>

	<Taskbar apps={menuApps} {games} onlaunch={launch} />
</div>
