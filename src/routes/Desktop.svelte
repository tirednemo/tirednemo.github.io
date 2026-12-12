<script lang="ts">
	import github from '#lib/images/github.svg';
	import logo from '#lib/images/svelte-logo.svg';
</script>

<div class="min-h-screen bg-bg p-4 font-mono text-[13px]">
	<header>
		<div class="corner">
			<a href="https://svelte.dev/docs/kit">
				<img src={logo} alt="SvelteKit" />
			</a>
		</div>

		<nav>
			<svg viewBox="0 0 2 3" aria-hidden="true">
				<path d="M0,0 L1,2 C1.5,3 1.5,3 2,3 L2,0 Z" />
			</svg>
			<svg viewBox="0 0 2 3" aria-hidden="true">
				<path d="M0,0 L0,3 C0.5,3 0.5,3 1,2 L2,0 Z" />
			</svg>
		</nav>

		<div class="corner">
			<a href="https://github.com/sveltejs/kit">
				<img src={github} alt="GitHub" />
			</a>
		</div>
	</header>
</div>
