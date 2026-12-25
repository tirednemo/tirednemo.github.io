<script lang="ts">
	import { onDestroy, onMount } from 'svelte';
	import { fade } from 'svelte/transition';
	import type { AppName } from '#lib/apps/names.ts';
	import ProjectViewer from '#lib/apps/projects/ProjectViewer.svelte';
	import { apps, findApp, games, type App } from '#lib/apps/registry.ts';
	import Peel from '#lib/peel/Peel.svelte';
	import { track } from '#lib/shared/analytics.ts';
	import { play } from '#lib/shared/sound.svelte.ts';
	import { resetVault, vault } from '#lib/vault/lock/vault.svelte.ts';
	import VaultGate from '#lib/vault/lock/VaultGate.svelte';
	import DesktopIcon from './DesktopIcon.svelte';
	import Taskbar from './Taskbar.svelte';
	import TopBar from './TopBar.svelte';
	import Window from './Window.svelte';
	import { windows } from './windows.svelte.ts';

	let { onshutdown }: { onshutdown: () => void } = $props();

	let openApp = $state.raw<App | null>(null);
	let gate = $state(false);
	let shuttingDown = $state(false);

	resetVault();
	onMount(() => play('startup'));
	onDestroy(() => (windows.project = null));

	$effect(() => {
		if (!shuttingDown) return;
		const timer = setTimeout(onshutdown, 600);
		return () => clearTimeout(timer);
	});

	function launch(app: App) {
		track(`app:${app.name}`);
		if (app.locked) track('vault:open');
		windows.project = null;
		gate = !!app.locked && !vault.unlocked;
		if (!gate) openApp = app;
	}

	function unlock() {
		track('vault:unlocked');
		gate = false;
		windows.project = null;
		openApp = findApp('CLASSIFIED.VAULT');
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

	<main
		class="relative flex min-h-0 flex-1 flex-col flex-wrap content-start gap-x-2 gap-y-5 px-5 pt-7.5"
	>
		{#each apps as app, i (app.name)}
			<div
				class="animate-appear motion-reduce:animate-none"
				style:animation-delay="{500 + i * 60}ms"
			>
				<DesktopIcon {app} onclick={() => launch(app)} />
			</div>
		{/each}

		<div class="pointer-events-none absolute right-5 bottom-5 z-20 *:pointer-events-auto">
			<Peel openApp={openApp?.name} onlaunch={(name: AppName) => launch(findApp(name))} />
		</div>

		{#if openApp}
			<Window
				title={[openApp.name, openApp.subtitle].filter(Boolean).join(' — ')}
				icon={openApp.icon}
				onclose={() => {
					openApp = null;
					windows.project = null;
				}}
			>
				<openApp.content />
			</Window>
		{/if}

		{#if windows.project}
			<Window
				title="{windows.project.file}.APP — PROJECT_VIEWER"
				icon={windows.project.icon}
				placement="viewer"
				onclose={() => (windows.project = null)}
			>
				{#key windows.project}
					<ProjectViewer project={windows.project} />
				{/key}
			</Window>
		{/if}

		<VaultGate
			open={gate}
			onclose={() => (gate = false)}
			onunlock={unlock}
			onlockout={() => (shuttingDown = true)}
		/>
	</main>

	<Taskbar {apps} {games} windowOpen={!!openApp} onlaunch={launch} />
</div>
