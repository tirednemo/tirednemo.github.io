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

<main
	class="min-h-screen bg-[#0a0a0a] px-4 pt-4 pb-20 font-mono text-[13px] leading-snug text-[#c4c4c4]"
>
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
