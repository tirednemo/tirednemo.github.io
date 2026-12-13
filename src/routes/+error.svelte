<script lang="ts">
	import { goto } from '$app/navigation';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import Cursor from '#lib/Cursor.svelte';
	import Prompt from '#lib/Prompt.svelte';

	function onkeydown(event: KeyboardEvent) {
		// a focused link already handles Enter by itself
		if (event.key !== 'Enter' || event.repeat || event.target instanceof HTMLAnchorElement) return;
		void goto(resolve('/'));
	}
</script>

<svelte:window {onkeydown} />

<svelte:head>
	<title>{page.status} | Banana OS</title>
</svelte:head>

<main class="terminal-screen">
	<p><Prompt /> cd {page.url.pathname}</p>

	{#if page.status === 404}
		<p>bash: cd: {page.url.pathname}: No such file or directory</p>
	{:else}
		<p class="text-danger">{page.status}: {page.error?.message}</p>
	{/if}

	<p class="mt-4">
		<Prompt />
		<a class="hover:text-theme" href={resolve('/')}>cd ~</a>
		<Cursor />
	</p>
</main>
