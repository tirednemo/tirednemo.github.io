<script lang="ts">
	import About from '#lib/apps/About.svelte';
	import Arsenal from '#lib/apps/Arsenal.svelte';
	import { viewing } from '#lib/apps/projects-data.ts';
	import Projects from '#lib/apps/Projects.svelte';
	import ProjectViewer from '#lib/apps/ProjectViewer.svelte';
	import Resume from '#lib/apps/Resume.svelte';
	import Terminal from '#lib/apps/Terminal.svelte';
	import Trophy from '#lib/apps/Trophy.svelte';
	import DesktopIcon from '#lib/DesktopIcon.svelte';
	import StuartButton from '#lib/StuartButton.svelte';
	import Taskbar from '#lib/Taskbar.svelte';
	import TopBar from '#lib/TopBar.svelte';
	import Window from '#lib/Window.svelte';
	import { play } from '#lib/sound.svelte.ts';
	import type { LucideIcon } from '@lucide/svelte';
	import FileText from '@lucide/svelte/icons/file-text';
	import FolderOpen from '@lucide/svelte/icons/folder-open';
	import Rocket from '@lucide/svelte/icons/rocket';
	import ShieldKeyhole from '@lucide/svelte/icons/shield-keyhole';
	import SquareTerminal from '@lucide/svelte/icons/square-terminal';
	import TrophyIcon from '@lucide/svelte/icons/trophy';
	import Wrench from '@lucide/svelte/icons/wrench';
	import { onMount, type Component } from 'svelte';
	import { fade } from 'svelte/transition';

	type App = {
		label: string;
		icon: LucideIcon;
		badge?: string;
		/** shown in a window when the icon is clicked */
		content?: Component;
		/** shown after the label in the title bar */
		subtitle?: string;
		/** for icons that do something else */
		onclick?: () => void;
	};

	const apps: App[] = [
		{ label: 'PROJECTS.DIR', icon: FolderOpen, content: Projects },
		{ label: 'RESUME.TXT', icon: FileText, content: Resume, subtitle: 'NOTEPAD++' },
		{
			label: 'ABOUT.EXE',
			icon: Rocket,
			content: About,
			subtitle: 'PROFILE_VIEWER'
		},
		{
			label: 'ARSENAL.SYS',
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
			onclick: () => play('locked')
		}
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

	function launch(app: App) {
		if (app.content) {
			openApp = app;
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
					badge={app.badge}
					onclick={() => launch(app)}
				/>
			</div>
		{/each}

		<div class="absolute right-5 bottom-5">
			<StuartButton />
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
				icon={Rocket}
				placement="viewer"
				onclose={() => viewing.set(null)}
			>
				{#key $viewing}
					<ProjectViewer project={$viewing} />
				{/key}
			</Window>
		{/if}
	</main>

	<Taskbar />
</div>
