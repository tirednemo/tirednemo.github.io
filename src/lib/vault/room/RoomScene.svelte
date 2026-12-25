<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import { untrack } from 'svelte';
	import * as THREE from 'three';
	import type { Arrow, Item, Mark, Room, View } from '#lib/vault/scenes/index.js';

	let {
		room,
		inside,
		active,
		marks,
		view,
		spot,
		arrows
	}: {
		room: Room;
		/** false: the diorama seen from outside. true: standing in the room, looking around */
		inside: boolean;
		active: Item | null;
		marks: Mark[];
		/** where the viewer is looking, once inside */
		view: View;
		/** where you stand: 0 is the middle of the room, 1 to 4 are its corners */
		spot: number;
		/** one for each spot you could walk to */
		arrows: Arrow[];
	} = $props();

	const { size, dpr, invalidate, renderer } = useThrelte();
	const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const rad = THREE.MathUtils.degToRad;
	const deg = THREE.MathUtils.radToDeg;

	const defaultHome = {
		pos: new THREE.Vector3(12.5, 11.5, 14.5),
		at: new THREE.Vector3(-0.3, 1.2, 0)
	};
	const home = $derived(room.home ?? defaultHome);
	const middle = $derived(room.eye ?? new THREE.Vector3(0, 1.6, 0));
	const spots = $derived([middle, ...room.corners]);
	const eye = new THREE.Vector3();

	let camera = $state.raw<THREE.PerspectiveCamera>();
	const outsidePos = new THREE.Vector3();
	const insideAt = new THREE.Vector3();
	const at = new THREE.Vector3();
	const point = new THREE.Vector3();
	const direction = new THREE.Vector3();
	const start = performance.now();
	const now = untrack(() => ({ yaw: view.yaw, pitch: view.pitch, fov: 70 }));
	let blend = 0;
	let up = false;
	let fresh = true;

	// walls nearest the diorama's camera are hidden outside, and all of them are up once inside
	function walls(show: boolean) {
		const { walls, hide = [], hideObjs = [], outsideObjs = [], hideAll, outsideAll } = room;
		for (const [name, wall] of Object.entries(walls)) wall.visible = show || !hide.includes(name);
		for (const object of hideAll) object.visible = show || !hideObjs.includes(object);
		for (const object of outsideAll) object.visible = !show && outsideObjs.includes(object);
		// what just left or came back changes the lamps and the shadows, which are only drawn when asked for
		(room.scene.userData.refresh as ((inside: boolean) => void) | undefined)?.(show);
		up = show;
	}
	$effect(() => {
		void room;
		// a room rebuilt while someone stands in it keeps its walls up
		untrack(() => walls(inside && blend > 0.8));
		fresh = true;
	});

	/** draw the room once with every wall up, so the GPU has it all before anyone steps in and the glide never waits */
	function warmUp(camera: THREE.Camera) {
		fresh = room.scene.userData.cold = false;
		const culled: THREE.Object3D[] = [];
		const was = up;
		walls(true);
		room.scene.traverse((o) => {
			if (!o.frustumCulled) return;
			o.frustumCulled = false;
			culled.push(o);
		});
		renderer.render(room.scene, camera);
		for (const o of culled) o.frustumCulled = true;
		if (!was) walls(false);
		// a slow start says nothing about how the device keeps up afterwards
		calm = performance.now() + 2000;
	}

	// full sharpness, unless the device can't even keep up with a room at rest. It is judged only at rest and by
	// the typical frame, so a hiccup never blurs the picture
	let quality = $state(1);
	let calm = 0;
	let gaps: number[] = [];
	$effect(() => {
		void $size;
		const sharp = Math.min(devicePixelRatio, 2);
		dpr.set(Math.max(sharp > 1 ? 1 : 0.7, sharp * quality));
	});

	function watch(now: number, gap: number) {
		if (now < calm || gap > 500) return;
		gaps.push(gap);
		if (gaps.length < 20) return;
		const typical = gaps.sort((a, b) => a - b)[10];
		gaps = [];
		if (typical > 45 && quality > 0.4) {
			quality *= Math.max(0.6, Math.sqrt(33 / typical));
			calm = now + 500;
		}
	}

	// nothing in a room moves fast by itself, so 30 frames a second will do until the camera moves
	let drawn = 0;
	let moving = true;

	// the vertical field of view that shows a comfortable width, then narrowed by zoom
	function insideFov(aspect: number) {
		return Math.min(100, deg(2 * Math.atan(Math.tan(rad(45)) / aspect)));
	}

	// keep the whole diorama in view when the picture gets narrow
	function outsideFov(aspect: number) {
		return Math.min(80, Math.max(26, deg(2 * Math.atan((Math.tan(rad(13)) * 1.45) / aspect))));
	}

	function frame() {
		if (!camera) return;
		const time = performance.now();
		const gap = time - drawn;
		if (!moving && gap < 30) return;
		if (moving) gaps = [];
		else watch(time, gap);
		drawn = time;
		const delta = Math.min(gap / 1000, 0.25);
		const { width, height } = size.current;
		const aspect = width / height;
		const step = Math.min(delta, 0.1);
		const ease = 1 - Math.exp(-step * (reduce ? 30 : 5));

		if (!reduce) room.animate?.((performance.now() - start) / 1000, delta);

		// glide between the two views; the inside walls go up only once the camera is through them
		const was = blend;
		blend = reduce ? +inside : Math.min(1, Math.max(0, blend + (inside ? 1 : -1) * step * 0.7));
		const show = inside && blend > 0.8;
		if (blend !== was && show !== up) walls(show);
		const mix = blend * blend * (3 - 2 * blend);

		// walk to the chosen spot. Things are looked at from the middle, where their close-ups were framed
		const goal = active ? middle : spots[spot];
		if (!blend || reduce) eye.copy(goal);
		else eye.lerp(goal, 1 - Math.exp(-step * 3.5));
		const walking = eye.distanceTo(goal) > 0.01;

		let yaw = view.yaw;
		let pitch = view.pitch;
		let fov = insideFov(aspect) / view.zoom;
		if (active) {
			direction.copy(active.at).sub(middle);
			yaw = deg(Math.atan2(direction.x, -direction.z));
			pitch = deg(Math.atan2(direction.y, Math.hypot(direction.x, direction.z)));
			fov = active.fov ?? 34;
			// leave room for the card on wide screens
			if (width > 520) yaw += 9;
		}
		// turn the short way round
		const turn = ((yaw - now.yaw + 540) % 360) - 180;
		moving =
			blend !== +inside ||
			(blend > 0 && walking) ||
			(blend > 0 && Math.abs(turn) + Math.abs(pitch - now.pitch) + Math.abs(fov - now.fov) > 0.05);
		now.yaw += turn * ease;
		now.pitch += (pitch - now.pitch) * ease;
		now.fov += (fov - now.fov) * ease;

		const drift = reduce ? 0 : Math.sin((performance.now() - start) / 4000) * 0.35;
		outsidePos.copy(home.pos);
		outsidePos.x += drift;
		insideAt
			.set(
				Math.sin(rad(now.yaw)) * Math.cos(rad(now.pitch)),
				Math.sin(rad(now.pitch)),
				-Math.cos(rad(now.yaw)) * Math.cos(rad(now.pitch))
			)
			.add(eye);

		const fovNow = outsideFov(aspect) * (1 - mix) + now.fov * mix;
		if (Math.abs(camera.fov - fovNow) > 0.01 || camera.aspect !== aspect) {
			camera.fov = fovNow;
			camera.aspect = aspect;
			camera.updateProjectionMatrix();
		}
		camera.position.lerpVectors(outsidePos, eye, mix);
		at.lerpVectors(home.at, insideAt, mix);
		camera.lookAt(at);
		camera.updateMatrixWorld();
		// again when a model arrives late, as long as nobody is on the way in
		if (fresh || (room.scene.userData.cold && !blend)) warmUp(camera);

		const settled = blend > 0.95;
		room.items.forEach((item, i) => {
			const mark = marks[i];
			if (!mark || (!settled && !mark.show)) return;
			point.copy(item.at).project(camera!);
			mark.show = settled && point.z < 1 && Math.abs(point.x) < 0.98 && Math.abs(point.y) < 0.98;
			mark.x = ((point.x + 1) / 2) * width;
			mark.y = ((1 - point.y) / 2) * height;
		});
		arrows.forEach((arrow, i) => {
			if ((!settled || walking || active) && !arrow.show) return;
			// from a corner, the far one is reached through the middle
			const here = i === spot || (spot > 0 && i > 0 && Math.abs(i - spot) === 2);
			direction.copy(spots[i]).sub(eye).setY(0);
			const reach = Math.min(direction.length() * 0.55, eye.y * 1.75);
			point.copy(eye).addScaledVector(direction.normalize(), reach).setY(0.05).project(camera!);
			arrow.show =
				settled &&
				!walking &&
				!active &&
				!here &&
				point.z < 1 &&
				Math.abs(point.x) < 0.94 &&
				point.y < 0.9;
			arrow.x = ((point.x + 1) / 2) * width;
			// one right under your feet waits at the bottom of the picture
			arrow.y = ((1 - Math.max(point.y, -0.72)) / 2) * height;
			arrow.turn = deg(Math.atan2(direction.x, -direction.z)) - now.yaw;
			arrow.size = Math.min(1.5, view.zoom);
		});
		invalidate();
	}
	useTask(frame, { autoInvalidate: false });
</script>

<T.PerspectiveCamera makeDefault near={0.1} far={100} bind:ref={camera} />
{#key room.scene}
	<T is={room.scene} />
{/key}
