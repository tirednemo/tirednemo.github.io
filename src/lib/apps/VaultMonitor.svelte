<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import { cams } from '#lib/vault/cams.ts';
	import FeedTile from '#lib/vault/FeedTile.svelte';

	// the 3D part is a separate chunk, fetched on the first click
	let RoomView = $state.raw<Component>();
	let opening = $state(false);
	let camera = $state(0);
	let time = $state(new Date());

	onMount(() => {
		const clock = setInterval(() => (time = new Date()), 1000);
		return () => clearInterval(clock);
	});

	async function open(i: number) {
		if (opening) return;
		opening = true;
		camera = i;
		RoomView = (await import('#lib/vault/RoomView.svelte')).default;
		opening = false;
	}
</script>

{#if RoomView}
	<RoomView index={camera} />
{:else}
	<div class="@container window-body bg-screen p-2.5 font-mono">
		<div class="grid auto-rows-fr gap-2 @lg:grid-cols-2">
			{#each cams as cam, i (cam.name)}
				<FeedTile
					{cam}
					{time}
					index={i}
					busy={opening}
					onclick={cam.image ? () => open(i) : undefined}
				/>
			{/each}
		</div>
	</div>
{/if}
