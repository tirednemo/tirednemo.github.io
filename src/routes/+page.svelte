<script lang="ts">
	import Boot from './Boot.svelte';
	import Desktop from './Desktop.svelte';

	let loggedIn = $state(false);
</script>

<svelte:head>
	<title>Banana OS</title>
	<meta name="description" content="Portfolio" />
</svelte:head>

{#if loggedIn}
	<Desktop onshutdown={() => (loggedIn = false)} />
{:else}
	<Boot onfinish={() => (loggedIn = true)} />
{/if}
