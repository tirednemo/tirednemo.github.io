<script lang="ts">
	// TV static: random grey noise, drawn small and scaled up so the grain is chunky
	const width = 160;
	const height = 120;
	const frameMs = 1000 / 14;

	let { class: className = 'opacity-45' }: { class?: string } = $props();

	let canvas = $state<HTMLCanvasElement>();

	$effect(() => {
		const context = canvas?.getContext('2d');
		if (!context) return;
		const image = context.createImageData(width, height);
		const draw = () => {
			for (let i = 0; i < image.data.length; i += 4) {
				const grey = Math.random() * 255;
				image.data[i] = image.data[i + 1] = image.data[i + 2] = grey;
				image.data[i + 3] = 255;
			}
			context.putImageData(image, 0, 0);
		};
		draw();
		if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

		let frame = 0;
		let last = 0;
		const loop = (time: number) => {
			if (time - last >= frameMs) {
				last = time;
				draw();
			}
			frame = requestAnimationFrame(loop);
		};
		frame = requestAnimationFrame(loop);
		return () => cancelAnimationFrame(frame);
	});
</script>

<canvas
	bind:this={canvas}
	{width}
	{height}
	aria-hidden="true"
	class={['absolute inset-0 size-full object-cover [image-rendering:pixelated]', className]}
></canvas>
