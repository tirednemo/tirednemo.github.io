import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { dhakaNow } from '../dhaka.ts';

export type Activity = 'away' | 'sleep' | 'desk' | 'phone' | 'water' | 'ukulele';

const free: Activity[] = ['desk', 'phone', 'water', 'ukulele'];

/** where she is: asleep from midnight to 8, at the office Sunday to Thursday 8:30 to 18:00, otherwise at home */
export function activityNow({ day, hour } = dhakaNow()): Activity {
	if (hour < 8) return 'sleep';
	if (day <= 4 && hour >= 8.5 && hour < 18) return 'away';
	return free[Math.floor(hour) % free.length];
}

const loader = new GLTFLoader();

/**
 * One chibi, sculpted in its pose and sized for the studio, so nothing is computed at run time and only the
 * pose on show is downloaded. `at` is where the hips go and `turn` the way it faces, in radians from +z.
 * `ready` gets the `hold` node, which sits in the hands and carries the prop.
 */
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
	void bring(holder, pose).then((scene) => {
		const hold = scene?.getObjectByName('hold');
		if (hold) ready?.(hold);
	});
	return holder;
}

export type Colleague =
	| 'mate-a'
	| 'mate-b'
	| 'supervisor'
	| 'office-phone'
	| 'office-back'
	| 'office-server'
	| 'office-laptop'
	| 'office-board';

/**
 * someone else, turned `turn` radians from +z; `at` is the feet of the IUT people and the hips of the office ones,
 * whose feet are .307 below when standing
 */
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
			// they are all cloth, hair and skin, so the cheap matte material does
			o.material = new THREE.MeshLambertMaterial({
				color,
				map,
				vertexColors,
				transparent,
				opacity,
				side
			});
			const clear = transparent; // spectacles
			o.castShadow = !clear;
			o.receiveShadow = !clear;
		});
		holder.add(scene);
		// the room's shadows are drawn once, so ask for them again now that someone has walked in
		holder.traverseAncestors((o) => (o.userData.refresh as (() => void) | undefined)?.());
		return scene;
	} catch (e) {
		console.warn('chibi failed:', e);
	}
}
