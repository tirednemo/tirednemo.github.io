import type * as THREE from 'three';
import type { Effect } from '#lib/vault/room/audio.ts';

export type Item = {
	title: string;
	at: THREE.Vector3;
	fov?: number;
	kind?: 'bubble' | 'note' | 'found' | 'card';
	tag?: string;
	text?: string;
	/** on the card's button, or opened straight away without a card */
	link?: string;
	button?: string;
	sound?: Effect;
};

export type Room = {
	animate?: (time: number, delta: number) => void;
	hide?: string[];
	hideObjs?: THREE.Object3D[];
	/** only shown from outside */
	outsideObjs?: THREE.Object3D[];
	eye?: THREE.Vector3;
	corners: THREE.Vector3[];
	look?: { yaw: number; pitch: number };
	home?: { pos: THREE.Vector3; at: THREE.Vector3 };
	/** everything that any view of this scene hides or shows */
	hideAll: THREE.Object3D[];
	outsideAll: THREE.Object3D[];
	items: Item[];
	scene: THREE.Scene;
	walls: Record<string, THREE.Group>;
};

export type View = { yaw: number; pitch: number; zoom: number };

export type Mark = { x: number; y: number; show: boolean };

export type Arrow = Mark & { turn: number; size: number };

export function roomAt(index: number): Room;
export function lookKey(index: number): string;
