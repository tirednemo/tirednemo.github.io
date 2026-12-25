<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import { onMount } from 'svelte';
	import { links } from '#lib/shared/links.ts';
	import { isMobile } from '#lib/shared/screen.svelte.ts';
	import { awards, education, experience, profile, skills } from './resume-data.ts';

	const menu = ['FILE', 'EDIT', 'VIEW', 'SEARCH', 'FORMAT'];
	const bar = 'flex flex-none items-center bg-[#e6e6e6] font-bold text-[#333333]';

	let article: HTMLElement;

	// focus would raise the keyboard on a phone
	onMount(() => {
		if (isMobile()) return;
		article.focus({ preventScroll: true });
		getSelection()?.collapse(article, 0);
	});
</script>

{#snippet heading(text: string)}
	<h4 class="mt-9 text-base font-bold text-theme"># {text}</h4>
{/snippet}

{#snippet entry(name: string, period: string)}
	<div class="flex flex-wrap items-baseline justify-between gap-x-4">
		<h5 class="text-sm font-bold text-white">{name}</h5>
		<span class="text-xs text-muted">{period}</span>
	</div>
{/snippet}

{#snippet bullets(items: string[])}
	<ul class="mt-2.5 flex list-['*_'] flex-col gap-2 pl-[2ch] text-white">
		{#each items as item (item)}
			<li>{item}</li>
		{/each}
	</ul>
{/snippet}

<div class={[bar, 'h-7.5 gap-3 px-3 text-[11px] sm:px-4 pointer-coarse:h-10']}>
	<div class="flex min-w-0 gap-3 overflow-hidden sm:gap-6" aria-hidden="true">
		{#each menu as item (item)}
			<span>{item}</span>
		{/each}
	</div>
	<!-- typing is only for fun: this saves the real resume -->
	<a
		href={links.resume}
		download="Umme_Tasnim_Hasan_Resume.pdf"
		rel="external"
		class="ml-auto flex flex-none items-center gap-1.5 bg-theme px-2.5 py-1 text-bg hover:bg-bg hover:text-theme focus-visible:bg-bg focus-visible:text-theme pointer-coarse:px-3.5 pointer-coarse:py-2"
	>
		<Download class="size-3" />
		SAVE
	</a>
</div>

<div class="@container window-body bg-bg font-mono">
	<div class="flex min-h-full">
		<div
			class="relative hidden w-13.5 flex-none overflow-hidden bg-[#1a1a1a] @lg:block"
			aria-hidden="true"
		>
			<div class="absolute top-4.5 right-3 text-right text-xs leading-4 text-[#4f4f4f]">
				{#each { length: 300 }, i (i)}
					<div>{String(i + 1).padStart(2, '0')}</div>
				{/each}
			</div>
		</div>

		<!-- plain text editing shows the spaces between blocks as blank lines, unless they are flex columns -->
		<article
			bind:this={article}
			contenteditable="plaintext-only"
			spellcheck="false"
			aria-label="Resume text, editable"
			class="flex min-w-0 flex-1 flex-col p-5 text-[12.5px] text-soft caret-theme outline-none sm:p-6"
		>
			<h3 class="text-xl font-bold tracking-[0.5px] text-white"># UMME TASNIM HASAN</h3>
			<p class="mt-3 text-sm font-bold tracking-[2px] text-theme">&gt;&gt; FULL STACK ENGINEER</p>
			<p class="mt-4 leading-relaxed">{profile}</p>

			{@render heading('PROFESSIONAL_EXPERIENCE')}
			<div class="mt-5.5 flex flex-col gap-7">
				{#each experience as job, i (job.company)}
					<section
						class={['flex flex-col border-l-2 pl-4.5', i === 0 ? 'border-theme/50' : 'border-line']}
					>
						{@render entry(job.company, job.period)}
						<p class="mt-2.5">{job.role}</p>
						{@render bullets(job.points)}
					</section>
				{/each}
			</div>

			{@render heading('EDUCATION')}
			<div class="mt-4 flex flex-col">
				{@render entry(education.school, education.period)}
				<p class="mt-2">{education.degree}</p>
			</div>

			{@render heading('TECHNICAL_SKILLS')}
			<dl class="mt-4 flex flex-col gap-2">
				{#each skills as [group, list] (group)}
					<div>
						<dt class="inline font-bold text-white">{group}:</dt>
						<dd class="inline">{list}</dd>
					</div>
				{/each}
			</dl>

			{@render heading('AWARDS')}
			{@render bullets(awards)}
		</article>
	</div>
</div>

<div class={[bar, 'h-5.5 justify-between px-3 text-[10px]']} aria-hidden="true">
	<div class="flex gap-4">
		<span>LN 42, COL 12</span>
		<span>UTF-8</span>
		<span>WINDOWS (CRLF)</span>
	</div>
	<span class="flex items-center gap-1.5 text-[#137a3f]">
		<span class="size-1.75 rounded-full bg-[#137a3f]"></span>
		READY
	</span>
</div>
