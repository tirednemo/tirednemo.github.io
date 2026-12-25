<script lang="ts">
	import Boot from './Boot.svelte';
	import Desktop from './Desktop.svelte';

	let loggedIn = $state(false);
</script>

<svelte:head>
	<title>Banana OS</title>
	<meta name="description" content="Portfolio" />
	<meta property="og:type" content="website" />
	<meta property="og:title" content="Banana OS" />
	<meta property="og:description" content="A portfolio built as a retro operating system." />
	<meta property="og:url" content="https://tirednemo.github.io/" />
	<meta property="og:image" content="https://tirednemo.github.io/social-preview.png" />
	<meta property="og:image:width" content="1280" />
	<meta property="og:image:height" content="640" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

{#if loggedIn}
	<Desktop onshutdown={() => (loggedIn = false)} />
{:else}
	<Boot onfinish={() => (loggedIn = true)} />
{/if}
