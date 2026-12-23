import type * as THREE from 'three';

export type Item = {
	tag: string;
	title: string;
	text: string;
	at: THREE.Vector3;
	/** how tight the camera frames it, in degrees of view */
	fov?: number;
};

export type Room = {
	/** per-frame motion, in seconds */
	animate?: (time: number, delta: number) => void;
	/** walls to hide from this camera, by name */
	hide?: string[];
	hideObjs?: THREE.Object3D[];
	/** things shown only from outside, such as a flat stand-in for a view */
	outsideObjs?: THREE.Object3D[];
	eye?: THREE.Vector3;
	/** which way you face when you step inside */
	look?: { yaw: number; pitch: number };
	/** the diorama camera, when the default doesn't suit this view */
	home?: { pos: THREE.Vector3; at: THREE.Vector3 };
	/** every object any view of this scene hides or shows, so a view can reset the others' changes */
	hideAll: THREE.Object3D[];
	outsideAll: THREE.Object3D[];
	items: Item[];
	scene: THREE.Scene;
	walls: Record<string, THREE.Group>;
};

/** where the viewer looks: turn and tilt in degrees, and zoom */
export type View = { yaw: number; pitch: number; zoom: number };

export type Mark = { x: number; y: number; show: boolean };

/** the room a camera looks into, built the first time it is asked for */
export function roomAt(index: number): Room;
