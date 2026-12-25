// @ts-nocheck
// The scene being built, and the small helpers every room is made with.
import * as THREE from 'three';
import { canvasTex, pillow, softBox } from './kit.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
/** where a point on a group ends up in the room, for the sparkles that sit on things */
export const world = (g, x, y, z) => { g.updateWorldMatrix(true, false); return g.localToWorld(V3(x, y, z)); };
export const rnd = (a, b) => a + Math.random() * (b - a);

export let S = new THREE.Scene(); // the scene currently being built
export let night = false;         // Dhaka time, read once when the rooms are built

/** where new pieces go until told otherwise: the scene being built, or a group standing in for it */
export function buildInto(target) { S = target; }
/** a new, empty room, lit for the time it is in Dhaka */
export function newStage(dark) { night = dark; return S = new THREE.Scene(); }

/* ---------- helpers ---------- */
let glow;
export const glowTex = () => glow ||= canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
const rich = (c) => { const k = new THREE.Color(c); k.r **= 1.6; k.g **= 1.6; k.b **= 1.6; return k; };   // deeper, less chalky colours
export const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: rich(c), roughness: .75 }, o || {}));
export const live = (o) => { o.userData.live = true; return o; };   // it moves or changes, so it stays out of the merged room
export function add(mesh, x, y, z, parent) { mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; (parent || S).add(mesh); return mesh; }
export const box = (w, h, d, m, x, y, z, p) => add(new THREE.Mesh(softBox(w, h, d), m), x, y, z, p);
export const cyl = (rt, rb, h, m, x, y, z, p, seg) => add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), m), x, y, z, p);
export const ball = (r, m, x, y, z, p) => add(new THREE.Mesh(new THREE.SphereGeometry(r, r < .06 ? 10 : 18, r < .06 ? 8 : 14), m), x, y, z, p);
export const puffy = (w, h, d, m, x, y, z, p, square, plump) => add(new THREE.Mesh(pillow(w, h, d, square, plump), m), x, y, z, p);
export const lathe = (pts, m, x, y, z, p, seg = 28) => add(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), m), x, y, z, p);
export const place = (o, x, y, z, p) => { o.position.set(x, y, z); (p || S).add(o); return o; };
export const lampLight = (color, power, reach, x, y, z, p) => { const l = new THREE.PointLight(color, power, reach, 1.6); l.position.set(x, y, z); (p || S).add(l); return l; };
export const halo = (size, color, opacity, x, y, z, p) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); h.scale.setScalar(size); h.position.set(x, y, z); (p || S).add(h); return h; };
export const plane = (w, h, m, x, y, z, p) => add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, p);
