<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { isMobile } from '#lib/shared/screen.svelte.ts';
	import { complete, execute, type Output } from './shell.ts';
	import { commands, files, host, user } from './terminal-data.ts';

	type Entry = Output & { input: string };

	let entries = $state<Entry[]>([]);
	let typed = $state<string[]>([]);
	let input = $state('');
	let back = 0;

	let view: HTMLElement;
	let field: HTMLInputElement;

	// focus would raise the keyboard on touch screens
	function focus() {
		if (!isMobile()) field.focus({ preventScroll: true });
	}
	onMount(focus);

	async function run(line: string) {
		const command = line.trim();
		if (command) typed.push(command);
		back = 0;
		input = '';
		if (command === 'clear') {
			entries = [];
		} else {
			entries.push({ ...execute(command, typed), input: command });
		}
		focus();
		await tick();
		view.scrollTop = view.scrollHeight;
	}

	const suggestion = $derived.by(() => {
		if (input) return complete(input);
		return typed.length ? '' : 'help';
	});

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Tab' && !e.shiftKey) {
			// with nothing to suggest, Tab moves focus as usual
			if (!suggestion) return;
			e.preventDefault();
			input = suggestion;
		} else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
			e.preventDefault();
			back = Math.min(Math.max(back + (e.key === 'ArrowUp' ? 1 : -1), 0), typed.length);
			input = back ? typed[typed.length - back] : '';
		}
	}
</script>

{#snippet prompt()}
	<span class="flex-none font-bold text-theme">{user}@{host}:~$</span>
{/snippet}

{#snippet command(line: string, label: string)}
	<button
		type="button"
		onclick={() => run(line)}
		class="min-w-9 text-left text-theme underline hover:text-text"
	>
		{label}
	</button>
{/snippet}

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	bind:this={view}
	onclick={() => getSelection()?.isCollapsed && focus()}
	class="@container window-body bg-screen p-4 font-mono text-xs leading-5.5 pointer-coarse:leading-7"
>
	<div aria-live="polite">
		{#each entries as entry, i (i)}
			<div class="mb-3">
				<p class="flex gap-2">{@render prompt()}<span>{entry.input}</span></p>

				{#if entry.kind === 'text'}
					{#each entry.lines as line, n (n)}
						<p
							class={[
								'min-h-5.5 whitespace-pre-wrap',
								entry.tone === 'error' ? 'text-danger' : entry.tone ? 'text-muted' : 'text-soft'
							]}
						>
							{line}
						</p>
					{/each}
				{:else if entry.kind === 'list'}
					<ul class="grid grid-cols-2 gap-x-4 text-soft @lg:grid-cols-4">
						{#each entry.names as name (name)}
							<li>
								{#if files[name]}
									<button
										type="button"
										onclick={() => run(`cat ${name}`)}
										class="text-left underline hover:text-theme"
									>
										{name}
									</button>
								{:else}
									{name}
								{/if}
							</li>
						{/each}
					</ul>
				{:else}
					<ul>
						{#each commands as item (item.usage)}
							<li class="flex gap-3">
								<span class="w-20 flex-none">
									{#if item.run}
										{@render command(item.run, item.usage)}
									{:else}
										<span class="text-theme">{item.usage}</span>
									{/if}
								</span>
								<span class="text-muted">{item.about}</span>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		{/each}
	</div>

	<form
		class="flex items-center gap-2"
		onsubmit={(e) => {
			e.preventDefault();
			void run(input);
		}}
	>
		{@render prompt()}
		<!-- under 16px, phones zoom in on focus -->
		<div class="relative min-w-0 flex-1 text-base sm:text-xs">
			<input
				bind:this={field}
				bind:value={input}
				{onkeydown}
				class="w-full bg-transparent caret-theme outline-none"
				aria-label="Terminal command"
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
				enterkeyhint="go"
			/>
			{#if suggestion}
				<div class="pointer-events-none absolute inset-0 flex items-center whitespace-pre">
					<span class="invisible">{input}</span>
					<!-- phones have no Tab key, so the suggestion can be tapped -->
					<button
						type="button"
						tabindex="-1"
						onclick={() => run(suggestion)}
						class="text-muted pointer-coarse:pointer-events-auto"
					>
						{suggestion.slice(input.length)}
					</button>
					<kbd class="ml-3 border border-line px-1 text-[10px] text-muted pointer-coarse:hidden">
						tab
					</kbd>
				</div>
			{/if}
		</div>
	</form>
</div>
