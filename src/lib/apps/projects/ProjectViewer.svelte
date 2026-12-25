<script lang="ts">
	import CodeXml from '@lucide/svelte/icons/code-xml';
	import Download from '@lucide/svelte/icons/download';
	import Globe from '@lucide/svelte/icons/globe';
	import type { Project } from './projects-data.ts';

	let { project }: { project: Project } = $props();

	const yellow = 'border-theme text-theme hover:bg-theme hover:text-bg';
	const links = $derived(
		[
			{ label: 'GITHUB.LNK', icon: CodeXml, href: project.github, style: yellow },
			{
				label: 'LIVE.URL',
				icon: Globe,
				href: project.live,
				style:
					'border-success text-success shadow-[4px_4px_0_var(--color-success)] hover:bg-success hover:text-bg'
			},
			{
				label: 'CERTIFICATE.JPG',
				icon: Download,
				href: project.certificate && `/certificates/${project.certificate}.jpg`,
				style: yellow
			}
		].filter((link) => link.href)
	);
</script>

<article class="window-body p-5 sm:p-8">
	<div class="flex flex-wrap items-center gap-4">
		<h3 class="text-3xl font-bold uppercase">{project.name}</h3>
		{#if project.award}
			<span class="award-badge">
				{project.award}
			</span>
		{/if}
	</div>
	<div class="mt-3 flex flex-wrap items-center justify-between gap-2 border-b-3 border-theme pb-5">
		<p class="text-lg font-bold text-theme uppercase">{project.tagline}</p>
		<p class="font-mono text-[10px] text-muted uppercase">{project.period}</p>
	</div>

	<ul class="mt-5 flex flex-wrap gap-2">
		{#each project.stack as tool (tool)}
			<li
				class="border-2 border-theme px-3 py-1.5 font-mono text-[10px] font-bold text-theme uppercase"
			>
				{tool}
			</li>
		{/each}
	</ul>

	<p class="mt-6 border-l-3 border-theme pl-4.5 text-[13px] leading-6 text-soft">
		{project.description}
	</p>

	{#each project.images ?? [] as image (image.file)}
		<img
			src="/projects/{image.file}"
			alt={image.alt}
			loading="lazy"
			class="mt-6 w-full border-2 border-line"
		/>
	{/each}

	{#if links.length}
		<h4 class="mt-6 font-mono text-[10px] font-bold tracking-[2px] text-theme">RESOURCES:</h4>
		<div class="mt-3 flex flex-wrap gap-3.5">
			{#each links as link (link.label)}
				<a
					href={link.href}
					target="_blank"
					rel="external noopener noreferrer"
					class={[
						'flex h-10.5 min-w-40 flex-1 items-center justify-center gap-2 border-2 font-mono text-[11px] font-bold',
						link.style
					]}
				>
					<link.icon class="size-3.5" />
					{link.label}
				</a>
			{/each}
		</div>
	{/if}
</article>

<div class="flex h-8 flex-none items-center bg-panel px-4 font-mono text-[9px] text-muted">
	<span class="truncate">PATH: C:\USERS\PEEL\APPS\{project.file}.EXE</span>
</div>
