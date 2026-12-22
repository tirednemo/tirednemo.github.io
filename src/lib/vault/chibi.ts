import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { dhakaNow } from '../dhaka.ts';

export type Activity = 'away' | 'sleep' | 'desk' | 'phone' | 'water' | 'ukulele';

const free: Activity[] = ['desk', 'phone', 'water', 'ukulele'];

/** where she is: asleep from midnight to 8, at the office Sunday to Thursday 8:30 to 18:00, otherwise at home */
export function activityNow({ day, hour } = dhakaNow()): Activity {
	// TEMP: ?pose=sleep|away|desk|phone|water|ukulele to preview a pose; remove before launch
	const forced = new URLSearchParams(location.search).get('pose') as Activity | null;
	if (forced) return forced;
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
	loader
		.loadAsync(`/vault/chibi/${pose}.glb`)
		.then(({ scene }) => {
			scene.traverse((o) => {
				if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
			});
			holder.add(scene);
			const hold = scene.getObjectByName('hold');
			if (hold) ready?.(hold);
		})
		.catch((e: unknown) => console.warn('chibi failed:', e));
	return holder;
}
