<script lang="ts">
	import { onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import DesktopIcon from '#lib/DesktopIcon.svelte';
	import type { LucideIcon } from '@lucide/svelte';
	import FolderOpen from '@lucide/svelte/icons/folder-open';
	import FileText from '@lucide/svelte/icons/file-text';
	import Rocket from '@lucide/svelte/icons/rocket';
	import Wrench from '@lucide/svelte/icons/wrench';
	import Trophy from '@lucide/svelte/icons/trophy';
	import SquareTerminal from '@lucide/svelte/icons/square-terminal';
	import ShieldKeyhole from '@lucide/svelte/icons/shield-keyhole';
	import StuartButton from '#lib/StuartButton.svelte';
	import Taskbar from '#lib/Taskbar.svelte';
	import TopBar from '#lib/TopBar.svelte';
	import { play } from '#lib/sound.svelte.ts';

	const apps: { label: string; icon: LucideIcon; badge?: string }[] = [
		{ label: 'PROJECTS.DIR', icon: FolderOpen },
		{ label: 'RESUME.TXT', icon: FileText },
		{ label: 'ABOUT.EXE', icon: Rocket },
		{ label: 'ARSENAL.SYS', icon: Wrench },
		{ label: 'TROPHY.LOG', icon: Trophy },
		{ label: 'TERMINAL.EXE', icon: SquareTerminal },
		{ label: 'CLASSIFIED.VAULT', icon: ShieldKeyhole, badge: 'LOCKED' }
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
				<DesktopIcon {...app} onclick={() => app.badge && play('locked')} />
			</div>
		{/each}

		<div class="absolute right-5 bottom-5">
			<StuartButton />
		</div>
	</main>

	<Taskbar />
</div>
