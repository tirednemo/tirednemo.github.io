import type * as THREE from 'three';
import type { Effect } from '#lib/vault/room/audio.ts';

export type Item = {
	title: string;
	at: THREE.Vector3;
	/** how tight the camera frames it, in degrees of view */
	fov?: number;
	/** a card in the room's own style; without one the camera only zooms in */
	kind?: 'bubble' | 'note' | 'found' | 'card';
	/** the small label: a name on a bubble, a date on a banner */
	tag?: string;
	text?: string;
	/** opened in a new tab. With a card it sits on a button, without one it opens as the camera zooms in */
	link?: string;
	button?: string;
	sound?: Effect;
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
	/** where else you can stand, one spot near each corner, going round the room */
	corners: THREE.Vector3[];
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

/** an arrow on the floor: where on screen, which way it points and how big it looks */
export type Arrow = Mark & { turn: number; size: number };

/** the room a camera looks into, built the first time it is asked for */
export function roomAt(index: number): Room;
export function lookKey(index: number): string;
