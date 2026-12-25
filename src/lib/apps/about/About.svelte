<script lang="ts">
	import { links } from '#lib/shared/links.ts';
	import { facts, stack, story } from './about-data.ts';

	const button =
		'flex h-10 max-w-36.5 flex-1 items-center justify-center text-[13px] font-bold shadow-hard';
</script>

<div class="@container window-body">
	<div class="flex flex-col gap-8 p-5 sm:p-8 @xl:flex-row">
		<div class="flex w-57 flex-none flex-col gap-4 self-center @xl:self-start">
			<div class="h-48 w-40 self-center border-4 border-theme bg-line p-2 @xl:h-74.5 @xl:w-full">
				<img
					src="/avatar.png"
					alt="Pixel avatar of Tasnim with an eyepatch and dungarees"
					class="size-full bg-linear-to-b from-[#6b6b6b] to-[#2c2c2c] object-cover object-bottom [image-rendering:pixelated]"
				/>
			</div>

			<div class="flex flex-col gap-1.5 border-l-4 border-theme bg-bg px-4 py-3.5">
				<h3 class="mb-1 font-bold text-theme">UMME_TASNIM_HASAN</h3>
				<dl class="flex flex-col gap-1.5 text-[11px] font-bold text-muted">
					{#each facts as [name, value] (name)}
						<div class="flex gap-1">
							<dt>{name}:</dt>
							<dd class="text-white">{value}</dd>
						</div>
					{/each}
					<div class="flex items-center gap-1">
						<dt>STATUS:</dt>
						<dd class="flex items-center gap-1.5 text-theme">
							<span class="size-1.75 rounded-full bg-theme"></span>
							OVERTHINKING
						</dd>
					</div>
				</dl>
			</div>
		</div>

		<div class="flex flex-1 flex-col items-start">
			<h3 class="text-[38px] leading-none font-bold tracking-[-1.5px] text-white">
				I LIKE <span class="text-[#4a9fe8]">BUILDING</span><br />THINGS
			</h3>
			<span class="mt-4 h-1 w-30 bg-theme"></span>

			<div
				class="mt-6 flex flex-col gap-3 border-l-2 border-line pl-4.5 text-[14px] leading-6 text-soft"
			>
				{#each story as paragraph (paragraph)}
					<p>{paragraph}</p>
				{/each}
			</div>

			<h4 class="mt-6 font-mono text-[11px] font-bold tracking-[2px] text-theme">CORE_STACK.CMD</h4>
			<ul class="mt-3.5 flex flex-wrap gap-2">
				{#each stack as tool (tool)}
					<li class="chip font-bold">
						{tool}
					</li>
				{/each}
			</ul>
		</div>
	</div>
</div>

<div class="flex flex-none justify-center gap-3 border-t-2 border-line p-4 short:py-2">
	<a
		href="{links.email}?subject=Let's%20talk"
		rel="external"
		class={[button, 'bg-theme text-bg hover:bg-white']}
	>
		HIRE_ME.BAT
	</a>
	<a
		href={links.linkedin}
		target="_blank"
		rel="external noopener noreferrer"
		class={[button, 'bg-[#0a66c2] text-white hover:bg-white hover:text-[#0a66c2]']}
	>
		LINKEDIN.LNK
	</a>
</div>
