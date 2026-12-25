// @ts-nocheck
// Furniture that turns up in more than one room.
import * as THREE from 'three';
import { broadleaf, bush, canvasTex, snakePlant } from './kit.js';
import { S, add, ball, box, cyl, lathe, mat, place, plane, puffy, rnd } from './stage.js';

/* ---------- shared props ---------- */
export const steelM = () => mat(0x8a929e, { metalness: .5, roughness: .4 }), blackM = () => mat(0x20242c, { roughness: .5 });
export function monitor(w, h, tex, x, y, z, ry, parent) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; (parent || S).add(g); const k = blackM();
  box(.34, .025, .22, k, 0, .013, 0, g); box(.07, .4, .03, k, 0, .2, -.06, g).rotation.x = -.06; box(w * .5, h * .5, .05, k, 0, .36 + h / 2, -.065, g);
  box(w + .045, h + .045, .04, k, 0, .36 + h / 2, -.023, g); plane(w, h, new THREE.MeshBasicMaterial({ map: tex }), 0, .36 + h / 2, 0, g).castShadow = false; return g; }
export function laptop(x, y, z, ry, parent, col, tex = codeTex()) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); const m = mat(col, { metalness: .4, roughness: .4 });
  box(.36, .018, .24, m, 0, .009, 0, g); plane(.31, .1, mat(0x2b3140), 0, .0195, -.035, g).rotation.x = -Math.PI / 2; plane(.1, .06, mat(0xa4aab4), 0, .0195, .07, g).rotation.x = -Math.PI / 2;
  const lid = new THREE.Group(); lid.position.set(0, .015, -.12); lid.rotation.x = -.28; g.add(lid); box(.36, .24, .012, m, 0, .12, -.006, lid); plane(.335, .215, new THREE.MeshBasicMaterial({ map: tex }), 0, .12, .002, lid).castShadow = false; return g; }
export function codeTex() { return canvasTex(320, 180, (g, w, h) => { g.fillStyle = '#1e2433'; g.fillRect(0, 0, w, h); const c = ['#ffd23f', '#7ad3ff', '#9fe0a0', '#ff9ac2', '#e8e8e8'];
  for (let y = 16; y < h; y += 13) { let x = 10 + (Math.random() * 3 | 0) * 14; while (x < w - 30) { const l = rnd(14, 60); g.fillStyle = c[Math.random() * 5 | 0]; g.fillRect(x, y, l, 6); x += l + 8; if (Math.random() < .3) break; } } }); }

/** a ceramic planter with soil, and something growing in it */
export function plantPot(x, z, s, pot, parent, tall) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s || 1); (parent || S).add(g);
  lathe([[0, 0], [.2, 0], [.225, .02], [.29, .5], [.3, .56], [.265, .56], [.25, .5], [0, .5]], mat(pot || 0xffffff, { roughness: .45 }), 0, 0, 0, g); cyl(.25, .25, .02, mat(0x5a3d2a, { roughness: 1 }), 0, .5, 0, g).castShadow = false;
  place(tall ? snakePlant(13, 1.15, .19) : broadleaf(13, 1.15), 0, .5, 0, g); return g; }
export function smallPot(x, y, z, s, parent, { pot = 0xd9693f, plant } = {}) { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
  lathe([[0, 0], [.075, 0], [.1, .15], [.115, .15], [.115, .195], [.095, .195], [.09, .17], [0, .17]], mat(pot, { roughness: .7 }), 0, 0, 0, g, 18); place(plant || bush(.13, 20), 0, .16, 0, g); return g; }
export function officeChair(x, z, ry, seat, parent, lift = 0, { frame = 0xf2f3f5, back = 0xe4e6ea, low, lean = 0 } = {}) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; (parent || S).add(g); const w = mat(frame, { roughness: .4 }), dark = mat(0x2b3140, { roughness: .5 });
  cyl(.03, .035, .36 + lift, w, 0, .27 + lift / 2, 0, g, 12); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5, l = box(.3, .035, .05, w, Math.cos(a) * .15, .075, Math.sin(a) * .15, g); l.rotation.y = -a; ball(.035, dark, Math.cos(a) * .29, .035, Math.sin(a) * .29, g); }
  puffy(.56, .15, .54, mat(seat, { roughness: .9 }), 0, .5 + lift, 0, g, .75, .7);
  const rest = new THREE.Group(); rest.position.set(0, .5 + lift, -.24); rest.rotation.x = -lean; g.add(rest);   // hinged at the back of the seat
  const b = add(new THREE.Mesh(backShell(), mat(back, { roughness: .6, side: THREE.DoubleSide })), 0, .42, 0, rest); b.rotation.x = -.1; if (low) { b.scale.y = .42; b.position.y = .24; } box(.07, .3, .035, w, 0, .12, -.025, rest);
  [-1, 1].forEach((k) => { box(.035, .2, .035, w, k * .285, .62 + lift, .02, g); box(.055, .035, .27, dark, k * .285, .73 + lift, .02, g); }); return g; }
let backG; export const backShell = () => backG ||= (() => { const g = new THREE.SphereGeometry(1, 18, 12), p = g.attributes.position, e = (v, k) => Math.sign(v) * Math.abs(v) ** k; for (let i = 0; i < p.count; i++) { const x = e(p.getX(i), .55) * .255, y = e(p.getY(i), .55) * .33; p.setXYZ(i, x, y, p.getZ(i) * .035 + x * x * 1.3); } g.computeVertexNormals(); return g; })();
