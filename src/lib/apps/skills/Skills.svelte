<script lang="ts">
	import { groups } from './skills-data.ts';
</script>

<div class="flex window-body flex-col gap-6.5 p-5 font-mono sm:p-6">
	{#each groups as group, i (group.name)}
		<section class="flex flex-col gap-3.5">
			<h3
				class="flex items-center gap-2.5 text-[13px] font-bold tracking-[3px] text-theme uppercase"
			>
				<span class="bg-theme px-1.25 py-px text-xs tracking-normal text-bg">
					{String(i + 1).padStart(2, '0')}
				</span>
				{group.name}
			</h3>
			<ul class="flex flex-wrap gap-2">
				{#each group.skills as name (name)}
					<li class="flex items-center gap-2 chip">
						<span class="size-1.25 bg-theme"></span>
						{name}
					</li>
				{/each}
			</ul>
		</section>
	{/each}
</div>
