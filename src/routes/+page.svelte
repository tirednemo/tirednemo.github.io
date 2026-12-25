<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import Boot from '#lib/boot/Boot.svelte';

	const site = 'https://tirednemo.github.io';
	const description =
		'Umme Tasnim Hasan, full stack and DevOps engineer in Dhaka. A portfolio built as a retro operating system.';

	let Desktop = $state.raw<Component<{ onshutdown: () => void }>>();

	const loadDesktop = () => import('#lib/desktop/Desktop.svelte');

	// fetched while the boot lines run
	onMount(() => void loadDesktop().catch(() => {}));

	async function login() {
		try {
			Desktop = (await loadDesktop()).default;
		} catch {
			// the site was updated or the connection dropped
			location.reload();
		}
	}
</script>

<svelte:head>
	<title>Banana OS | Umme Tasnim Hasan</title>
	<meta name="description" content={description} />
	<link rel="canonical" href="{site}/" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content="Banana OS" />
	<meta property="og:description" content={description} />
	<meta property="og:url" content="{site}/" />
	<meta property="og:image" content="{site}/social-preview.png" />
	<meta property="og:image:width" content="1280" />
	<meta property="og:image:height" content="640" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

{#if Desktop}
	<Desktop onshutdown={() => (Desktop = undefined)} />
{:else}
	<Boot onfinish={login} />
{/if}

<noscript>
	<p class="p-4 font-mono text-sm">
		Banana OS needs JavaScript. The short version: <a
			class="underline"
			rel="external"
			href="/resume.pdf"
		>
			resume
		</a>,
		<a class="underline" rel="external" href="https://github.com/tirednemo">GitHub</a>.
	</p>
</noscript>
