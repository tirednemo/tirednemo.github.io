<script lang="ts">
	import { startAnalytics } from '#lib/shared/analytics.ts';
	import { onMount } from 'svelte';
	import type { LayoutProps } from './$types';
	import './layout.css';

	let { children }: LayoutProps = $props();

	onMount(startAnalytics);
</script>

{@render children()}
