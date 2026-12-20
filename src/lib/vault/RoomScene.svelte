<script lang="ts">
	import { T, useTask, useThrelte } from '@threlte/core';
	import { untrack } from 'svelte';
	import * as THREE from 'three';
	import type { Item, Mark, Room, View } from './scenes.js';

	let {
		room,
		inside,
		active,
		marks,
		view
	}: {
		room: Room;
		/** false: the diorama seen from outside. true: standing in the room, looking around */
		inside: boolean;
		active: Item | null;
		marks: Mark[];
		/** where the viewer is looking, once inside */
		view: View;
	} = $props();

	const { size } = useThrelte();
	const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
	const rad = THREE.MathUtils.degToRad;
	const deg = THREE.MathUtils.radToDeg;

	const defaultHome = {
		pos: new THREE.Vector3(12.5, 11.5, 14.5),
		at: new THREE.Vector3(-0.3, 1.2, 0)
	};
	const home = $derived(room.home ?? defaultHome);
	const eye = $derived(room.eye ?? new THREE.Vector3(0, 1.6, 0));

	let camera = $state.raw<THREE.PerspectiveCamera>();
	const outsidePos = new THREE.Vector3();
	const insideAt = new THREE.Vector3();
	const at = new THREE.Vector3();
	const point = new THREE.Vector3();
	const direction = new THREE.Vector3();
	const start = performance.now();
	const now = untrack(() => ({ yaw: view.yaw, pitch: view.pitch, fov: 70 }));
	let blend = 0;

	// walls nearest the diorama's camera are hidden outside, and all of them are up once inside
	function walls(show: boolean) {
		const { walls, hide = [], hideObjs = [], outsideObjs = [], hideAll, outsideAll } = room;
		for (const [name, wall] of Object.entries(walls)) wall.visible = show || !hide.includes(name);
		for (const object of hideAll) object.visible = show || !hideObjs.includes(object);
		for (const object of outsideAll) object.visible = !show && outsideObjs.includes(object);
	}
	$effect(() => {
		void room;
		untrack(() => walls(false));
	});

	// the vertical field of view that shows a comfortable width, then narrowed by zoom
	function insideFov(aspect: number) {
		return Math.min(100, deg(2 * Math.atan(Math.tan(rad(45)) / aspect)));
	}

	// keep the whole diorama in view when the picture gets narrow
	function outsideFov(aspect: number) {
		return Math.min(60, Math.max(26, deg(2 * Math.atan((Math.tan(rad(13)) * 1.41) / aspect))));
	}

	useTask((delta) => {
		if (!camera) return;
		const { width, height } = size.current;
		const aspect = width / height;
		const step = Math.min(delta, 0.1);
		const ease = 1 - Math.exp(-step * (reduce ? 30 : 5));

		if (!reduce) room.animate?.((performance.now() - start) / 1000, delta);

		// glide between the two views; the inside walls go up only once the camera is through them
		const was = blend;
		blend = reduce ? +inside : Math.min(1, Math.max(0, blend + (inside ? 1 : -1) * step * 0.7));
		if (blend !== was) {
			walls(inside && blend > 0.8);
			const fill = room.scene.userData.fill as THREE.Light | undefined;
			if (fill) fill.visible = inside && blend > 0.8;
		}
		const mix = blend * blend * (3 - 2 * blend);

		let yaw = view.yaw;
		let pitch = view.pitch;
		let fov = insideFov(aspect) / view.zoom;
		if (active) {
			direction.copy(active.at).sub(eye);
			yaw = deg(Math.atan2(direction.x, -direction.z));
			pitch = deg(Math.atan2(direction.y, Math.hypot(direction.x, direction.z)));
			fov = active.fov ?? 34;
			// leave room for the card on wide screens
			if (width > 520) yaw += 9;
		}
		// turn the short way round
		now.yaw += (((yaw - now.yaw + 540) % 360) - 180) * ease;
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

		const settled = blend > 0.95;
		room.items.forEach((item, i) => {
			const mark = marks[i];
			if (!mark || (!settled && !mark.show)) return;
			point.copy(item.at).project(camera!);
			mark.show = settled && point.z < 1 && Math.abs(point.x) < 0.98 && Math.abs(point.y) < 0.98;
			mark.x = ((point.x + 1) / 2) * width;
			mark.y = ((1 - point.y) / 2) * height;
		});
	});
</script>

<T.PerspectiveCamera makeDefault near={0.1} far={100} bind:ref={camera} />
<T is={room.scene} />
