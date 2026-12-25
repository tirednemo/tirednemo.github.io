<script lang="ts">
	import { onMount, type Component } from 'svelte';
	import { cams } from './cams.ts';
	import FeedTile from './FeedTile.svelte';

	let RoomView = $state.raw<Component<{ index: number }>>();
	let connecting = $state(false);
	let camera = $state(0);
	let time = $state(new Date());

	const loadRoom = () => import('#lib/vault/room/RoomView.svelte');

	onMount(() => {
		// fetched early, as a camera is about to be opened
		void Promise.all([loadRoom(), import('#lib/vault/scenes/index.js')]).catch(() => {});
		const clock = setInterval(() => (time = new Date()), 1000);
		return () => clearInterval(clock);
	});

	async function open(i: number) {
		if (connecting) return;
		connecting = true;
		camera = i;
		try {
			RoomView = (await loadRoom()).default;
		} catch {
			// another click tries again
		}
		connecting = false;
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
					busy={connecting}
					onclick={cam.image ? () => open(i) : undefined}
				/>
			{/each}
		</div>
	</div>
{/if}
