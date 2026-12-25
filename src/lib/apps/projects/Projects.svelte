<script lang="ts">
	import { windows } from '#lib/desktop/windows.svelte.ts';
	import { projects } from './projects-data.ts';
</script>

<div class="@container window-body p-4 sm:p-6">
	<ul class="grid auto-rows-fr gap-4 @md:grid-cols-2 @2xl:grid-cols-3">
		{#each projects as project (project.name)}
			<li class="flex">
				<button
					type="button"
					onclick={() => (windows.project = project)}
					class={[
						'flex w-full flex-col items-start gap-3.5 border-2 bg-panel px-4 py-4.5 text-left',
						project.award
							? 'border-theme shadow-[6px_6px_0_var(--color-theme)]'
							: 'border-line hover:border-theme'
					]}
				>
					<span class="flex h-4.5 w-full items-center justify-between gap-2">
						<project.icon class="size-4 flex-none text-muted" />
						{#if project.award}
							<span class="award-badge">
								{project.award}
							</span>
						{/if}
					</span>
					<span class="text-[15px] leading-5 font-bold uppercase">{project.name}</span>
					<span class="text-[11px] leading-4 text-soft uppercase">{project.summary}</span>
					<span class="mt-auto flex flex-wrap gap-1.5 pt-2">
						{#each project.stack.slice(0, 3) as tool (tool)}
							<span
								class="border border-theme px-1.5 py-1 text-[9px] font-bold text-theme uppercase"
							>
								{tool}
							</span>
						{/each}
					</span>
				</button>
			</li>
		{/each}
	</ul>
</div>

<div
	class="flex h-8 flex-none items-center justify-between gap-3 bg-panel px-4 font-mono text-[11px] text-muted"
>
	<span>{projects.length} OBJECTS</span>
	<span>● SYSTEM_READY: 100%</span>
</div>
