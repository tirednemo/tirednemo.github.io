<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import { activities, entries } from './trophy-data.ts';

	const tagColors = { award: 'bg-theme', placement: 'bg-soft', certification: 'bg-success' };
</script>

{#snippet scan(file: string | undefined, name: string)}
	{#if file}
		<a
			href="/certificates/{file}.jpg"
			target="_blank"
			rel="external noopener noreferrer"
			class="hit relative ml-1 inline-block align-text-bottom text-theme [--hit-height:2rem] hover:text-text"
			aria-label="Open certificate: {name}"
			title="Open certificate"
		>
			<Download class="size-3.5" />
		</a>
	{/if}
{/snippet}

<div class="@container window-body p-5 font-mono text-xs leading-5 sm:p-6 pointer-coarse:leading-6">
	<ul class="flex flex-col gap-3.5">
		{#each entries as entry (entry.title)}
			<li class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
				<span class="w-22 flex-none whitespace-nowrap text-muted">[{entry.date}]</span>
				<span class={['w-28 flex-none text-center font-bold text-bg', tagColors[entry.kind]]}>
					{entry.tag}
				</span>
				<div class="w-full @lg:w-auto @lg:flex-1">
					<p>
						{entry.title}
						{@render scan(entry.certificate, entry.title)}
					</p>
					{#if entry.detail}
						<p class="text-muted">{entry.detail}</p>
					{/if}
					{#if entry.results}
						<ul class="text-muted">
							{#each entry.results as result (result.name)}
								<li>
									{result.name}
									{@render scan(result.certificate, result.name)}
								</li>
							{/each}
						</ul>
					{/if}
				</div>
			</li>
		{/each}
	</ul>

	<p class="mt-6 border-t-2 border-line pt-4 text-muted">
		<span class="font-bold">// ALSO_LOGGED:</span>
		{activities}
	</p>
</div>
