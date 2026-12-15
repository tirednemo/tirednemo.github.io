<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { apps, commands, files, host, user } from './terminal-data.ts';

	type Entry = { input?: string } & (
		| { kind: 'text'; lines: string[]; tone?: 'muted' | 'error' }
		| { kind: 'list'; names: string[] }
		| { kind: 'help' }
	);

	let entries = $state<Entry[]>([]);
	let typed = $state<string[]>([]);
	let input = $state('');
	// how far up the history the arrow keys are
	let back = 0;

	let view: HTMLElement;
	let field: HTMLInputElement;

	// no autofocus on touch screens, where it would raise the keyboard
	function focus() {
		if (matchMedia('(pointer: fine)').matches) field.focus({ preventScroll: true });
	}
	onMount(focus);

	const text = (lines: string[], tone?: 'muted' | 'error'): Entry => ({
		kind: 'text',
		lines,
		tone
	});
	const error = (line: string) => text([line], 'error');

	const find = (names: string[], name: string) =>
		names.find((candidate) => candidate.toLowerCase() === name.toLowerCase());

	function execute(line: string): Entry | undefined {
		const [command, ...args] = line.split(/\s+/);
		const arg = args.join(' ');

		switch (command) {
			case '':
				return text([]);
			case 'help':
				return { kind: 'help' };
			case 'man': {
				if (!arg)
					return text(['What manual page do you want?', "For example, try 'man ls'."], 'muted');
				const pages = commands.filter((entry) => entry.usage.split(' ')[0] === arg);
				return pages.length
					? text(pages.map((entry) => `${entry.usage}  —  ${entry.about}`))
					: error(`No manual entry for ${arg}`);
			}
			case 'ls': {
				const flags = args.filter((value) => value.startsWith('-'));
				const invalid = flags.find((flag) => !/^-[al1]+$/.test(flag));
				if (invalid) return error(`ls: invalid option '${invalid}'`);
				const hidden = flags.some((flag) => flag.includes('a')) ? ['.', '..', '.password'] : [];
				return { kind: 'list', names: [...hidden, ...apps] };
			}
			case 'cat': {
				if (!arg) return error('cat: missing file name');
				const name = find(Object.keys(files), arg);
				if (name) return text(files[name]);
				const app = find(apps, arg);
				if (app?.endsWith('.DIR')) return error(`cat: ${app}: Is a directory`);
				if (app) return error(`cat: ${app}: binary file`);
				return error(`cat: ${arg}: No such file or directory`);
			}
			case 'whoami':
				return text([user]);
			case 'pwd':
				return text([`/home/${user}`]);
			case 'history':
				return text(typed.map((value, i) => `${i + 1}  ${value}`));
			case 'sudo':
				return error(`${user} is not in the sudoers file. This incident will be reported.`);
			case 'rm':
				return error('rm: cannot remove: Read-only file system');
			default:
				return error(`bash: ${command}: command not found`);
		}
	}

	async function run(line: string) {
		const command = line.trim();
		if (command) typed.push(command);
		back = 0;
		input = '';
		if (command === 'clear') {
			entries = [];
		} else {
			const output = execute(command);
			if (output) entries.push({ ...output, input: command });
		}
		focus();
		await tick();
		view.scrollTop = view.scrollHeight;
	}

	// shown as grey text in the prompt line, filled in by Tab
	const suggestion = $derived.by(() => {
		if (!input) return typed.length ? '' : 'help';
		const words = input.split(' ');
		const partial = words.pop()!.toLowerCase();
		if (!partial) return '';
		const options = !words.length
			? commands.map((entry) => entry.usage.split(' ')[0])
			: [...Object.keys(files), ...apps];
		const match = options.find(
			(option) => option.toLowerCase().startsWith(partial) && option.toLowerCase() !== partial
		);
		return match ? [...words, match].join(' ') : '';
	});

	function onkeydown(e: KeyboardEvent) {
		if (e.key === 'Tab' && !e.shiftKey) {
			// with nothing to suggest, Tab still moves focus as usual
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
	<button type="button" onclick={() => run(line)} class="text-theme underline">{label}</button>
{/snippet}

<!-- clicking the blank screen is a shortcut to the input, which Tab reaches anyway -->
<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	bind:this={view}
	onclick={() => getSelection()?.isCollapsed && focus()}
	class="@container window-body bg-screen p-4 font-mono text-xs leading-5.5"
>
	<div aria-live="polite">
		{#each entries as entry, i (i)}
			<div class="mb-3">
				{#if entry.input !== undefined}
					<p class="flex gap-2">{@render prompt()}<span>{entry.input}</span></p>
				{/if}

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
		<!-- 16px on phones stops them zooming in on focus -->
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
					<!-- there is no Tab key on phones, so there the text itself can be tapped -->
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
