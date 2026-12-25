type Zoom = {
	/** a pinch or ctrl+wheel, as a share of the present zoom */
	by: (share: number) => void;
	/** ctrl with + or -, a fixed step */
	step: (amount: number) => void;
	/** ctrl+0 */
	reset: () => void;
};

/** pinch, ctrl+wheel and ctrl +/- zoom the room and not the browser page, until the returned function is called */
export function takeOverPageZoom({ by, step, reset }: Zoom) {
	const stop = (e: Event) => e.preventDefault();

	function wheel(e: WheelEvent) {
		if (!e.ctrlKey) return;
		e.preventDefault();
		by(-e.deltaY * 0.01);
	}

	function keydown(e: KeyboardEvent) {
		if (!(e.ctrlKey || e.metaKey) || !['+', '=', '-', '_', '0'].includes(e.key)) return;
		e.preventDefault();
		if (e.key === '0') reset();
		else step(e.key === '+' || e.key === '=' ? 0.25 : -0.25);
	}

	window.addEventListener('wheel', wheel, { passive: false });
	window.addEventListener('keydown', keydown);
	// Safari reports a pinch as a gesture
	document.addEventListener('gesturestart', stop);
	document.addEventListener('gesturechange', stop);

	return () => {
		window.removeEventListener('wheel', wheel);
		window.removeEventListener('keydown', keydown);
		document.removeEventListener('gesturestart', stop);
		document.removeEventListener('gesturechange', stop);
	};
}
