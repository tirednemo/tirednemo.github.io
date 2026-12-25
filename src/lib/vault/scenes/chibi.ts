import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Activity } from '#lib/shared/dhaka.ts';

const loader = new GLTFLoader();

/** `at` is the hips, `turn` is in radians from +z, and `ready` gets the node that holds the prop */
export function chibi(
	parent: THREE.Object3D,
	pose: Exclude<Activity, 'away'>,
	at: THREE.Vector3,
	turn = 0,
	ready?: (hold: THREE.Object3D) => void
) {
	const holder = new THREE.Group();
	holder.position.copy(at);
	holder.rotation.y = turn;
	parent.add(holder);
	void bring(holder, `me-${pose}`).then((scene) => {
		const hold = scene?.getObjectByName('hold');
		if (hold) ready?.(hold);
	});
	return holder;
}

export type Colleague =
	| 'mate-a'
	| 'mate-b'
	| 'supervisor'
	| 'colleague-phone'
	| 'colleague-laptop'
	| 'colleague-desk'
	| 'colleague-notes'
	| 'colleague-board';

/** `at` is the feet of the IUT people, but the hips of the office ones (.307 above the feet) */
export function stand(parent: THREE.Object3D, who: Colleague, at: THREE.Vector3, turn = 0) {
	const holder = new THREE.Group();
	holder.position.copy(at);
	holder.rotation.y = turn;
	parent.add(holder);
	void bring(holder, who);
	return holder;
}

async function bring(holder: THREE.Object3D, file: string) {
	try {
		const { scene } = await loader.loadAsync(`/vault/chibi/${file}.glb`);
		scene.traverse((o) => {
			if (!(o instanceof THREE.Mesh)) return;
			const { color, map, vertexColors, transparent, opacity, side } =
				o.material as THREE.MeshStandardMaterial;
			o.material = new THREE.MeshLambertMaterial({
				color,
				map,
				vertexColors,
				transparent,
				opacity,
				side
			});
			const clear = transparent;
			o.castShadow = !clear;
			o.receiveShadow = !clear;
		});
		holder.add(scene);
		// shadows are only drawn on request
		holder.traverseAncestors((o) => (o.userData.refresh as (() => void) | undefined)?.());
		return scene;
	} catch (e) {
		console.warn('chibi failed:', e);
	}
}
