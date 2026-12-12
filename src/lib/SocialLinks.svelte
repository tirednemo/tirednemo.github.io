<script lang="ts">
	import Mail from '@lucide/svelte/icons/mail';

	// Lucide ships no brand logos, so these two are drawn in its outline style
	const brands = [
		{
			label: 'GitHub',
			href: 'https://github.com/tirednemo',
			path: 'M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65S8.93 17.38 9 18v4M9 18c-4.51 2-5-2-7-2'
		},
		{
			label: 'LinkedIn',
			href: 'https://www.linkedin.com/in/tasnimhasan-',
			path: 'M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM2 4a2 2 0 1 0 4 0a2 2 0 1 0-4 0'
		}
	];
</script>

{#each brands as brand (brand.label)}
	<a
		href={brand.href}
		target="_blank"
		rel="noopener noreferrer"
		class="hover:text-theme"
		aria-label={brand.label}
		title={brand.label}
	>
		<svg
			class="size-4"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			stroke-width="2"
			stroke-linecap="round"
			stroke-linejoin="round"
			aria-hidden="true"
		>
			<path d={brand.path} />
		</svg>
	</a>
{/each}
<a
	href="mailto:tasnimhasanwork@gmail.com"
	class="hover:text-theme"
	aria-label="Email"
	title="Email"
>
	<Mail class="size-4" />
</a>
