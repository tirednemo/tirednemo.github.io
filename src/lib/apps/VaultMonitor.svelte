<script lang="ts">
	import Static from '#lib/Static.svelte';

	const cams = [
		{ name: 'MAIN LAB', note: 'SECTOR 8 · CEILING NE', intel: 5 },
		{ name: 'SERVER ROOM', note: 'COLD AISLE · 18°C', intel: 3 },
		{ name: 'WORKSHOP', note: 'BENCH 1 · WALL MOUNT', intel: 3 },
		{ name: 'TROPHY ROOM', note: 'EAST WING · MOTION ARMED', intel: 3 },
		{ name: "BOSS'S OFFICE", note: 'PRIVATE · DO NOT RECORD', intel: 3 },
		{ name: "PEEL'S CLOSET", note: 'STORAGE · LOW PRIORITY', intel: 2 }
	];
</script>

<div class="@container window-body bg-screen p-2.5 font-mono">
	<div class="grid auto-rows-fr gap-2 @lg:grid-cols-3">
		{#each cams as cam, i (cam.name)}
			<!-- static until the 3D rooms arrive -->
			<div
				class="relative flex aspect-4/3 items-center justify-center border-2 border-line bg-[#101010] scanlines text-[9px] tracking-[0.5px] text-muted @lg:text-[8px]"
			>
				<Static />
				<p class="absolute top-2 left-1.5 bg-black/70 px-1 font-bold text-white">
					CAM 0{i + 1} · {cam.name}
				</p>
				<p class="absolute top-2 right-1.5 bg-black/70 px-1 font-bold text-danger">REC</p>
				<p class="absolute bottom-2 left-1.5 bg-black/70 px-1 text-soft">{cam.note}</p>
				<p class="absolute right-1.5 bottom-2 bg-black/70 px-1 text-soft">
					INTEL <span class="text-theme">0</span>/{cam.intel}
				</p>
			</div>
		{/each}
	</div>
</div>
