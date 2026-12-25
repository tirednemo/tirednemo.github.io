// @ts-nocheck
// Props only the studio uses.
import * as THREE from 'three';
import { canvasTex } from './kit.js';
import { WH } from './shell.js';
import { S, add, ball, cyl, halo, lampLight, lathe, mat, night, plane, rnd } from './stage.js';

export function sticky(txt, x, y, z, ry, parent, col, size) {
  const t = canvasTex(128, 128, (g, w, h) => { g.fillStyle = col || '#ffe45c'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a3d1e'; g.font = `800 ${txt.length > 8 ? 19 : txt.length > 3 ? 28 : 56}px "Hiragino Sans","Noto Sans JP","Noto Sans KR",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4); });
  const p = plane(size || .32, size || .32, mat(0xffffff, { map: t, roughness: .9 }), x, y, z, parent); p.rotation.y = ry || 0; p.rotation.z = rnd(-.15, .15); p.castShadow = false; return p;
}

const braidT = (colors) => canvasTex(512, 512, (g, w) => { const n = 13; for (let i = 0; i < n; i++) { const r = (w / 2) * (1 - i / n); g.fillStyle = colors[i % colors.length]; g.beginPath(); g.arc(w / 2, w / 2, r, 0, 7); g.fill(); const m = Math.round(r * .5); g.strokeStyle = 'rgba(90,50,30,.17)'; g.lineWidth = 2; for (let k = 0; k < m; k++) { const a = k / m * Math.PI * 2, r2 = r - w / 2 / n; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); g.lineTo(w / 2 + Math.cos(a + .05) * r2, w / 2 + Math.sin(a + .05) * r2); g.stroke(); } } });
export function roundRug(r, colors, x, z, p) { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r + .02, .024, 56), mat(0xffffff, { map: braidT(colors), roughness: 1 })), x, .022, z, p); m.castShadow = false; return m; }
/** a woven shade on a cord; warm and lit after dark */
export function pendant(x, z, drop, p, { color = 0xd9a860, size = 1, on = night, bulb = true } = {}) { const g = new THREE.Group(); g.position.set(x, WH - drop, z); (p || S).add(g); cyl(.007, .007, drop - .2, mat(0x5a4030), 0, (drop - .2) / 2 + .2, 0, g, 6).castShadow = false;
  const w = canvasTex(256, 128, (c, W, H) => { c.fillStyle = '#e9c084'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(130,80,36,.55)'; c.lineWidth = 3; for (let i = -8; i < 24; i++) { c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16 + 70, H); c.moveTo(i * 16 + 70, 0); c.lineTo(i * 16, H); c.stroke(); } }, [3, 1]);
  const sh = lathe([[.05, .2], [.12, .18], [.22, .1], [.29, -.02], [.31, -.12]].map(([a, b]) => [a * size, b * size]), mat(0xffffff, { map: w, side: THREE.DoubleSide, roughness: .9, ...(on ? { emissive: 0xff9c3c, emissiveIntensity: .45 } : {}) }), 0, 0, 0, g); sh.castShadow = false;
  ball(.07 * size, new THREE.MeshBasicMaterial({ color: on ? 0xffedc0 : 0xfff6e4 }), 0, -.03, 0, g).castShadow = false; if (on) { halo(1.5 * size, 0xffb45e, .55, 0, -.08, 0, g); if (bulb) lampLight(0xffa85a, 3.6, 7, 0, -.3, 0, g); } return g; }
/** little bulbs on a wire. Four shared materials take turns to dim, so a whole string stays cheap */
let twinkle = [];
export const newBulbs = () => { twinkle = []; };
export const bulbM = () => twinkle.length ? twinkle : (twinkle = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ color: 0xffe6a0 })));
export const flicker = (t, mats) => { const k = Math.floor(t * 1.2); mats.forEach((m, i) => m.color.setHex((k + i) % 4 ? 0xffe6a0 : 0xd9b46a)); };
export function stringLights(points, parent, n = 17, sag = .02) { const c = new THREE.CatmullRomCurve3(points), mats = bulbM(); add(new THREE.Mesh(new THREE.TubeGeometry(c, 44, .007, 4), mat(0x6a5a48)), 0, 0, 0, parent).castShadow = false;
  for (let k = 0; k < n; k++) { const q = c.getPoint(k / (n - 1)); ball(.03, mats[k % 4], q.x, q.y - sag, q.z, parent).castShadow = false; if (k % (night ? 2 : 4) === 0) halo(night ? .3 : .16, 0xffc870, night ? .6 : .3, q.x, q.y - sag, q.z, parent); } }
