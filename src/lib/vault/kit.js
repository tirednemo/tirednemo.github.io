// @ts-nocheck
// The vault's building kit: soft-edged shapes, cloth, plants, window views, contact shadows, and the pass that
// merges a finished room into a few meshes. Kept dense and untyped like scenes.js, which is its only user.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

export function canvasTex(w, h, draw, rep) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
  return t;
}

/* ---------- shapes ---------- */
const boxes = {};
/** a box with softened edges, except where they would be too small to see or the box is a whole wall */
export function softBox(w, h, d) {
  return boxes[`${w},${h},${d}`] ||= (() => {
    const min = Math.min(w, h, d), max = Math.max(w, h, d);
    if (min < .02 || max < .12 || max > 6) return new THREE.BoxGeometry(w, h, d);
    return mergeVertices(new RoundedBoxGeometry(w, h, d, 1, Math.min(.035, min * .32)));
  })();
}

/** a stuffed shape: square 0 is an ellipsoid and 1 nearly a box, seen from above; plump likewise from the side */
export function pillow(w, h, d, square = .7, plump = .35) {
  const g = new THREE.SphereGeometry(1, 28, 16), p = g.attributes.position, uv = g.attributes.uv, pow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  for (let i = 0; i < p.count; i++) {
    const y = Math.min(1, Math.max(-1, p.getY(i))), r = Math.sqrt(1 - y * y), a = Math.atan2(p.getZ(i), p.getX(i)), side = r ** (1 - plump), ex = 1 - square * .8;
    p.setXYZ(i, pow(Math.cos(a), ex) * side * w / 2, pow(y, 1 - plump * .5) * h / 2, pow(Math.sin(a), ex) * side * d / 2);
    uv.setXY(i, p.getX(i) / w + .5, p.getZ(i) / d + .5);
  }
  g.computeVertexNormals(); return g;
}

/** a quilt over a square table: flat on top, falling in folds, then spreading over the floor with a plump hem */
export function drape(half, top, spread, folds = 5) {
  const rows = [[0, top], [half * .55, top], [half * .92, top], [half + .015, top - .02], [half + .05, top - .07], [half + .085, top * .62], [half + .12, top * .36], [half + .17, .105], [half + .26, .07], [spread * .82, .062], [spread * .94, .06], [spread, .04], [spread - .005, .004]];
  const N = 112, pos = [], uv = [], index = []; let arc = 0;
  rows.forEach(([s, y], j) => {
    if (j) arc += Math.hypot(s - rows[j - 1][0], y - rows[j - 1][1]);
    const t = Math.min(1, Math.max(0, (j - 2) / 6)), loose = t * t * (3 - 2 * t), sq = 8 - 4.6 * loose;
    for (let i = 0; i < N; i++) {
      const a = i / N * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), edge = (Math.abs(c) ** sq + Math.abs(n) ** sq) ** (-1 / sq);
      const corner = Math.abs(Math.sin(a * 2)) ** 3, wave = Math.sin(a * folds * 2 + 1.3) * .5 + Math.sin(a * (folds * 3 + 1)) * .3 + Math.sin(a * 23 + 2) * .2;
      const r = s * edge + loose * (wave * .034 + corner * .02), lift = j > 6 && j < 11 ? Math.max(0, wave) * .035 : 0;
      pos.push(r * c, y + lift, r * n); uv.push(.5 + arc * edge * c, .5 + arc * edge * n);
      if (j) { const k = (i + 1) % N, A = (j - 1) * N + i, B = (j - 1) * N + k, C = j * N + i, D = j * N + k; index.push(A, B, C, B, D, C); }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
  g.computeVertexNormals(); return g;
}

/** a hanging curtain: a pleated sheet, gathered at the tie */
export function curtain(w, h, tie = .42, pleats = 7) {
  const g = new THREE.PlaneGeometry(w, h, pleats * 8, 18), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w, v = p.getY(i) / h + .5, pinch = Math.exp(-(((v - tie) / .16) ** 2)), wide = 1 - .52 * pinch - .12 * v;
    p.setX(i, u * w * wide); p.setZ(i, Math.sin(u * pleats * Math.PI * 2) * (.055 - .02 * pinch) * (1 + .5 * (1 - v)) + pinch * .05 * Math.cos(u * Math.PI));
  }
  g.computeVertexNormals(); return g;
}

/* ---------- plants ---------- */
const tint = (c) => new THREE.Color(c);
function leaf(len, wide, bend, base, tip, edge) {   // a creased, arching blade along +y
  const rows = 6, pos = [], col = [], index = [], a = tint(base), b = tint(tip), e = tint(edge ?? tip), c = new THREE.Color();
  for (let j = 0; j <= rows; j++) { const t = j / rows, half = wide / 2 * (Math.sin(Math.PI * Math.min(1, .1 + t * .9)) ** .7), y = len * t * (1 - bend * .25 * t), z = len * bend * t * t * .7;
    [-1, 0, 1].forEach((s) => { pos.push(s * half, y, z - (s ? half * .28 : 0) * -1); c.copy(a).lerp(b, t); if (s && edge != null) c.lerp(e, .8); else if (!s) c.multiplyScalar(.88); col.push(c.r, c.g, c.b); });
    if (j) for (let s = 0; s < 2; s++) { const A = (j - 1) * 3 + s, C = j * 3 + s; index.push(A, A + 1, C, A + 1, C + 1, C); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals(); return g;
}
function painted(geo, color) { const g = geo.index ? geo : mergeVertices(geo), n = g.attributes.position.count, c = tint(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.deleteAttribute('uv'); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
let foliage;
const foliageM = () => foliage ||= new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .62 });
const M4 = (pos, rot, s = 1) => new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(rot), typeof s === 'number' ? V3(s, s, s) : s);
const rnd = (a, b) => a + Math.random() * (b - a);
function grown(parts) { const m = new THREE.Mesh(mergeGeometries(parts), foliageM()); m.castShadow = m.receiveShadow = true; return m; }

/** upright sword leaves with pale edges */
export function snakePlant(n = 11, height = 1, radius = .16, box) {
  const parts = [];
  for (let k = 0; k < n; k++) { const a = k * 2.4, r = radius * Math.sqrt((k + .5) / n), h = height * rnd(.62, 1);
    const at = box ? V3(rnd(-box[0], box[0]), 0, rnd(-box[1], box[1])) : V3(Math.cos(a) * r, 0, Math.sin(a) * r);
    parts.push(leaf(h, .1 * (.6 + height * .4), rnd(.05, .24), 0x2c6338, k % 3 ? 0x67a850 : 0x4d8f45, 0xd4d66a).applyMatrix4(M4(at, new THREE.Euler(rnd(-.06, .12), a + rnd(-.5, .5), rnd(-.1, .1), 'YXZ')))); }
  return grown(parts);
}

/** a dome of leaves, with flowers if given a colour */
export function bush(radius = .2, n = 34, { base = 0x2f7238, tip = 0x7cc458, long = .75, wide = .42, flower, flowers = 9, center = 0xffe27a, tall = 1.1 } = {}) {
  const parts = [], petal = new THREE.SphereGeometry(.5, 6, 4);
  for (let k = 0; k < n; k++) { const y = 1 - (k + .5) / n * 1.25, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.4 + rnd(-.2, .2), tilt = Math.acos(Math.max(-1, y)) * .92;
    parts.push(leaf(radius * long * rnd(1, 1.3), radius * wide, rnd(.4, .9), base, k % 3 ? tip : 0x5fae4a)
      .applyMatrix4(M4(V3(Math.cos(a) * r * radius * .5, radius * (.55 + y * .5) * tall, Math.sin(a) * r * radius * .5), new THREE.Euler(tilt, -a + Math.PI / 2, 0, 'YXZ')))); }
  parts.push(painted(new THREE.SphereGeometry(radius * .62, 10, 8), 0x2f6b34).applyMatrix4(M4(V3(0, radius * .62 * tall, 0), new THREE.Euler(), V3(1, tall, 1))));
  if (flower != null) for (let k = 0; k < flowers; k++) { const y = 1 - (k + .5) / flowers * .95, r = Math.sqrt(1 - y * y), a = k * 2.4 + 1, s = radius * .2, q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(Math.cos(a) * r, y, Math.sin(a) * r).normalize());
    const at = V3(Math.cos(a) * r * radius * 1.12, radius * (.62 + y * .98) * tall, Math.sin(a) * r * radius * 1.12);
    for (let p = 0; p < 5; p++) { const b = p * Math.PI * .4, m = new THREE.Matrix4().compose(V3(Math.cos(b) * s * .62, 0, Math.sin(b) * s * .62), new THREE.Quaternion().setFromAxisAngle(V3(0, 1, 0), -b), V3(s, s * .35, s * .8));
      parts.push(painted(petal.clone(), flower).applyMatrix4(m).applyMatrix4(new THREE.Matrix4().compose(at, q, V3(1, 1, 1)))); }
    parts.push(painted(petal.clone(), center).applyMatrix4(M4(V3(0, s * .14, 0), new THREE.Euler(), s * .5)).applyMatrix4(new THREE.Matrix4().compose(at, q, V3(1, 1, 1)))); }
  return grown(parts);
}

/** a tall house plant: broad leaves on arching stems */
// one flat, slightly cupped flower: `n` petals in a single small mesh, cheap enough for whole heads of them
function blossom(at, dir, r, n, color, eye, { round = .55, cup = .25, deep } = {}) {
  const pos = [0, 0, 0], col = [], index = [], c = tint(color).multiplyScalar(1.3), d = tint(deep ?? color).multiplyScalar(1.3), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.clone().normalize()), spin = rnd(0, 6);
  col.push(d.r, d.g, d.b);
  for (let k = 0; k < n; k++) { const a = spin + k * Math.PI * 2 / n, w = Math.PI / n * (round + .4), i = pos.length / 3;
    [[a - w * .9, .62, .1], [a - w * .5, .96, cup], [a + w * .5, .96, cup], [a + w * .9, .62, .1]].forEach(([b, l, y]) => { pos.push(Math.cos(b) * l * r, y * r, Math.sin(b) * l * r); col.push(c.r, c.g, c.b); });
    index.push(0, i + 1, i, 0, i + 2, i + 1, 0, i + 3, i + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(index); g.computeVertexNormals();
  const m = new THREE.Matrix4().compose(at, q, V3(1, 1, 1)), out = [g.applyMatrix4(m)];
  if (eye != null) out.push(painted(new THREE.OctahedronGeometry(r * .2), eye).applyMatrix4(M4(V3(0, r * .1, 0), new THREE.Euler())).applyMatrix4(m));
  return out;
}
const onDome = (k, n, low = .95) => { const y = 1 - (k + .5) / n * low, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.4 + 1; return V3(Math.cos(a) * r, y, Math.sin(a) * r); };
/** a head of tiny florets, like ixora, pentas or lantana */
function head(at, dir, r, count, n, colors, size) { const out = [], up = dir.clone().normalize(); for (let k = 0; k < count; k++) { const d = onDome(k, count, .8).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), up)); out.push(...blossom(at.clone().addScaledVector(d, r), d, size, n, colors[k * colors.length / count | 0], null, { round: .35, cup: .1 })); } return out; }
function leaves(radius, n, { base, tip, long, wide, tall = 1.1, spill = 0 }) { const parts = [];
  for (let k = 0; k < n; k++) { const y = 1 - (k + .5) / n * (1.25 + spill), r = Math.sqrt(Math.max(.12, 1 - y * y)), a = k * 2.4 + rnd(-.2, .2), tilt = Math.acos(Math.max(-1, y)) * .92;
    parts.push(leaf(radius * long * rnd(.9, 1.25), radius * wide, rnd(.3, .8), base, tip).applyMatrix4(M4(V3(Math.cos(a) * r * radius * .55, radius * (.55 + y * .55) * tall, Math.sin(a) * r * radius * .55), new THREE.Euler(tilt, -a + Math.PI / 2, 0, 'YXZ')))); }
  parts.push(painted(new THREE.IcosahedronGeometry(radius * .62, 1), base).applyMatrix4(M4(V3(0, radius * .62 * tall, 0), new THREE.Euler(), V3(1, tall, 1)))); return parts; }
/** the plants on her own balcony, each with its own leaf and flower; the origin is the soil */
export function potted(kind, R = .165) {
  const spots = (n, out, tall, low, f) => { for (let k = 0; k < n; k++) { const d = onDome(k, n, low); f(V3(d.x * R * out, R * (.6 + d.y * .95) * tall, d.z * R * out), d, k); } };
  let P;
  if (kind === 'blue daze') { P = leaves(R, 46, { base: 0x5f8f6e, tip: 0xa3c79a, long: .5, wide: .26, tall: .9, spill: .35 });
    for (let k = 0; k < 9; k++) { const a = k * .7, c = new THREE.QuadraticBezierCurve3(V3(Math.cos(a) * R * .6, R * .7, Math.sin(a) * R * .6), V3(Math.cos(a) * R * 1.35, R * .6, Math.sin(a) * R * 1.35), V3(Math.cos(a) * R * 1.4, -R * rnd(.6, 1.9), Math.sin(a) * R * 1.4)); P.push(painted(new THREE.TubeGeometry(c, 6, .004, 3), 0x6f9a72));
      for (let i = 1; i < 6; i++) { const p = c.getPoint(i / 5); P.push(leaf(R * .36, R * .22, .4, 0x5f8f6e, 0xa3c79a).applyMatrix4(M4(p, new THREE.Euler(1.2, a + i * 2.2, 0, 'YXZ')))); if (i % 2) P.push(...blossom(p.clone().add(V3(Math.cos(a) * .02, .01, Math.sin(a) * .02)), V3(Math.cos(a), .4, Math.sin(a)), R * .17, 5, 0x3f7df2, 0xffffff, { round: .75 })); } }
    spots(20, 1.12, .95, 1.1, (p, d) => P.push(...blossom(p, d, R * .18, 5, 0x3f7df2, 0xffffff, { round: .75 }))); }
  else if (kind === 'impatiens') { P = leaves(R, 34, { base: 0x3f8a3e, tip: 0x8fd069, long: .66, wide: .36, tall: 1, spill: .3 });
    spots(24, 1.2, 1, 1.25, (p, d) => P.push(...blossom(p, d, R * .27, 5, 0xff4326, 0xfff0d8, { round: .8, cup: .12 }))); }
  else if (kind === 'ixora') { P = leaves(R, 44, { base: 0x1f5a30, tip: 0x3f8a40, long: .62, wide: .3, tall: 1.05 });
    spots(7, 1.05, 1.15, .8, (p, d) => P.push(...head(p, d, R * .24, 12, 4, [0xe0202c, 0xf0343a], R * .17))); }
  else if (kind === 'pentas') { P = leaves(R, 32, { base: 0x3f8f45, tip: 0x86cc62, long: .85, wide: .28, tall: 1.2 });
    spots(8, 1.05, 1.3, .8, (p, d) => P.push(...head(p, d.clone().add(V3(0, .8, 0)), R * .22, 11, 5, [0xff1f84, 0xff4a9e], R * .16))); }
  else if (kind === 'vinca') { P = leaves(R, 36, { base: 0x256a38, tip: 0x5cae50, long: .72, wide: .34, tall: 1.1 }); const c = [[0xd81b8a, 0xffe27a], [0x9a5be0, 0xffffff], [0xffffff, 0xe83a7a]];
    spots(15, 1.18, 1.15, .95, (p, d, k) => P.push(...blossom(p, d, R * .27, 5, ...c[k % 3], { round: .85, cup: .05 }))); }
  else if (kind === 'hibiscus') { P = leaves(R, 30, { base: 0x246b34, tip: 0x62b04e, long: .95, wide: .5, tall: 1.5 });
    [[.75, .8, .55], [-.6, 1.05, .6], [.05, 1.75, .35], [-.85, .55, -.35], [.7, 1.35, -.5]].forEach(([x, y, z]) => { const d = V3(x, .35, z).normalize(), at = V3(x * R * 1.25, y * R * 1.1, z * R * 1.25); P.push(...blossom(at, d, R * .58, 5, 0xffd21f, 0xc8242c, { round: .9, cup: .3, deep: 0xf5b414 }));
      P.push(painted(new THREE.CylinderGeometry(.004, .006, R * .5, 4), 0xffe89a).applyMatrix4(new THREE.Matrix4().compose(at.clone().addScaledVector(d, R * .28), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d), V3(1, 1, 1))), painted(new THREE.OctahedronGeometry(R * .08), 0xff9a1f).applyMatrix4(M4(at.clone().addScaledVector(d, R * .54), new THREE.Euler()))); }); }
  else if (kind === 'kamini') { P = leaves(R, 78, { base: 0x1f5a2c, tip: 0x4a9a42, long: .42, wide: .24, tall: 1.35 });
    spots(16, 1.12, 1.4, .95, (p, d) => P.push(...blossom(p, d, R * .15, 5, 0xffffff, 0xf4e6a0, { round: .3, cup: .35 }))); }
  else if (kind === 'lantana') { P = leaves(R, 38, { base: 0x35753a, tip: 0x74b052, long: .6, wide: .36, tall: 1.05 });
    spots(10, 1.14, 1.1, .95, (p, d) => P.push(...head(p, d, R * .19, 12, 4, [0xffa21a, 0xff7a1f, 0xe8321f], R * .14))); }
  else { P = [];   // rain lily: a tuft of grass with pink stars held above it
    for (let k = 0; k < 34; k++) { const a = k * 2.4, r = R * .5 * Math.sqrt(k / 34); P.push(leaf(R * rnd(1.5, 2.2), R * .085, rnd(.35, 1.0), 0x3f8a3c, 0x8fd060).applyMatrix4(M4(V3(Math.cos(a) * r, 0, Math.sin(a) * r), new THREE.Euler(rnd(.05, .45), -a + Math.PI / 2, 0, 'YXZ')))); }
    for (let k = 0; k < 7; k++) { const a = k * 2.4, h = R * rnd(1.5, 2.15), at = V3(Math.cos(a) * R * .75, h, Math.sin(a) * R * .75), c = new THREE.QuadraticBezierCurve3(V3(Math.cos(a) * .02, 0, Math.sin(a) * .02), V3(Math.cos(a) * .04, h * .7, Math.sin(a) * .04), at); P.push(painted(new THREE.TubeGeometry(c, 5, .004, 3), 0x6fae50), ...blossom(at, V3(Math.cos(a) * .7, 1, Math.sin(a) * .7), R * .34, 6, 0xff86bd, 0xffd84a, { round: .5, cup: .6, deep: 0xfff0f4 })); } }
  return grown(P);
}
export function broadleaf(n = 11, height = 1.2, { base = 0x2a6a3a, tip = 0x5fae58 } = {}) {
  const parts = [];
  for (let k = 0; k < n; k++) { const a = k * 2.4, t = (k + 1) / n, out = .16 + .22 * (1 - t) + rnd(0, .08), h = height * (.35 + .65 * t), top = V3(Math.cos(a) * out, h, Math.sin(a) * out);
    parts.push(painted(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V3(0, 0, 0), V3(Math.cos(a) * out * .25, h * .7, Math.sin(a) * out * .25), top), 5, .012, 5), 0x4f8a45));
    parts.push(leaf(height * .34 * rnd(.85, 1.15), height * .2, .75, base, tip).applyMatrix4(M4(top, new THREE.Euler(rnd(.85, 1.25), -a + Math.PI / 2, 0, 'YXZ')))); }
  return grown(parts);
}

/** leaves along a curve, for a climber or a trailing plant */
export function trail(curve, n, size, { base = 0x3b7f3c, tip = 0x86c95c, flower, thick = .012 } = {}) {
  const parts = [painted(new THREE.TubeGeometry(curve, 40, thick, 5), 0x4f7a3a)], petal = new THREE.SphereGeometry(.5, 6, 4);
  for (let k = 0; k < n; k++) { const p = curve.getPoint((k + .5) / n);
    parts.push(leaf(size * rnd(.8, 1.2), size * .7, .5, base, tip).applyMatrix4(M4(p, new THREE.Euler(rnd(.5, 1.5), rnd(0, 6.3), 0, 'YXZ'))));
    if (flower && k % 3 === 0) for (let q = 0; q < 6; q++) { const a = q * 1.05 + k, d = V3(Math.cos(a), -.5, Math.sin(a)), at = p.clone().add(V3(Math.cos(a) * size * .3, -size * (.25 + (q % 3) * .22), Math.sin(a) * size * .3 + .03)); parts.push(...blossom(at, d, size * .19, 5, flower[(k / 3 + q) % flower.length | 0], null, { round: .45, cup: .15 })); } }
  return grown(parts);
}

/* ---------- light ---------- */
let envDay, envNight;
/** a tiny painted sky-and-room for reflections and soft ambient light */
export const surroundings = (night) => {
  const make = () => { const t = canvasTex(256, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); (night ? [[0, '#2b3a80'], [.5, '#43407a'], [1, '#4a3348']] : [[0, '#ffffff'], [.45, '#e6eef8'], [.55, '#e9d9c4'], [1, '#a98c70']]).forEach(([s, c]) => gr.addColorStop(s, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = night ? '#ffc98a' : '#ffffff'; (night ? [[40, 44, 10, 8], [150, 40, 12, 8], [210, 50, 8, 6]] : [[30, 26, 34, 34], [140, 22, 44, 40]]).forEach((r) => g.fillRect(...r)); });
    t.mapping = THREE.EquirectangularReflectionMapping; return t; };
  return night ? (envNight ||= make()) : (envDay ||= make());
};

/** sunlight through a window, lying on the floor as bright panes. Corners run round the patch in world x, z */
export function sunPatch([a, b, c, d], cols, rows, color, opacity, y = .045) {
  const t = canvasTex(256, 256, (g, w, h) => { const inset = 7; g.shadowColor = '#fff'; g.shadowBlur = 9; g.fillStyle = '#fff';
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) g.fillRect(12 + i * (w - 24) / cols + inset, 12 + j * (h - 24) / rows + inset, (w - 24) / cols - inset * 2, (h - 24) / rows - inset * 2);
    g.globalCompositeOperation = 'destination-in'; g.shadowBlur = 0; const f = g.createLinearGradient(0, 0, 0, h); f.addColorStop(0, 'rgba(0,0,0,1)'); f.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = f; g.fillRect(0, 0, w, h); });
  const g = new THREE.PlaneGeometry(1, 1, 12, 12), p = g.attributes.position, mix = (u, v, k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i) + .5, v = .5 - p.getY(i); p.setXYZ(i, mix(u, v, 0), y, mix(u, v, 1)); }
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = 3; return m;
}

/* ---------- a view through a window ----------
   One flat pane that works out where each painted layer would be seen, so the city slides behind the frame as the
   camera moves, from inside the room and from the diorama alike, without anything standing outside the walls. */
export function viewPane(w, h, { layers, depths, margin, clouds, rain = 0, shine = 0, shift = 0, crisp = false }) {
  const n = layers.length;
  const m = new THREE.ShaderMaterial({
    uniforms: { layer: { value: layers }, depth: { value: depths }, cloud: { value: clouds ?? layers[0] }, time: { value: 0 }, pane: { value: new THREE.Vector2(w / 2, h / 2) }, span: { value: new THREE.Vector2(w + margin[0] * 2, h + margin[1] * 2) }, shift: { value: shift } },
    vertexShader: `varying vec3 at; varying vec3 eye; void main() { at = position; eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform sampler2D layer[${n}]; uniform sampler2D cloud; uniform float depth[${n}]; uniform float time; uniform float shift; uniform vec2 span; varying vec3 at; varying vec3 eye;
      float hash(float n) { return fract(sin(n * 91.7) * 4375.5); }
      float streaks(vec2 p, float speed) { p.x += p.y * .1; float c = floor(p.x), k = hash(c), y = fract(p.y * (.35 + k * .2) + time * speed * (.8 + k * .5) + k * 17.); return smoothstep(.86, 1., y) * step(.5, k) * smoothstep(.5, .1, abs(fract(p.x) - .5)); }
      void main() {
        vec3 d = at - eye; vec2 slide = d.xy / max(.05, abs(d.z)); slide /= 1. + .32 * length(slide); slide.y *= .62;
        vec3 col = vec3(0.); vec2 uv;
        ${layers.map((_, i) => `uv = .5 + (at.xy + slide * depth[${i}]) / span; ${i ? `{ vec4 s = texture2D(layer[${i}], uv); col = mix(col, s.rgb, ${crisp ? 'smoothstep(.3, .9, s.a)' : 's.a'}); }` : `uv.x += shift; col = texture2D(layer[0], uv).rgb;${clouds ? ` { vec4 s = texture2D(cloud, vec2(fract(uv.x * .9 + time * .0016), uv.y)); col = mix(col, s.rgb, s.a); }` : ''}`}`).join('\n        ')}
        ${rain ? `vec2 r = at.xy + slide * .3; col += vec3(.75, .85, 1.) * ${rain.toFixed(2)} * (streaks(r * vec2(62., 2.1), 2.4) * .34 + streaks((r + 3.3) * vec2(96., 3.4), 3.1) * .22);` : ''}
        ${shine ? `float s = at.x * .5 + at.y - slide.x * 1.4; col += ${shine.toFixed(3)} * (smoothstep(.0, .08, fract(s * .28)) - smoothstep(.2, .3, fract(s * .28)));` : ''}
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }` });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); mesh.userData.live = true; return mesh;
}

/* ---------- finishing a room ---------- */
const hull = (pts) => { pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list) => { const out = []; for (const p of list) { while (out.length > 1 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop(); out.push(p); } out.pop(); return out; }; return half(pts).concat(half([...pts].reverse())); };
const rootOf = (o, toggled) => { for (let p = o; p; p = p.parent) if (toggled.has(p)) return p; return null; };

/** soft dark pools where things meet the floor and the walls. Every hideable group gets its own, so they leave together */
export function contactShadows(scene, toggled, RX, RZ, WH, color, strength, gap = .045, holes = {}) {
  scene.updateMatrixWorld(true);
  const PX = 56, faces = [
    { name: 'floor', w: RX * 2, h: RZ * 2, uv: (p) => [p.x + RX, p.z + RZ], away: (p) => p.y, place: (m, k) => { m.rotation.x = -Math.PI / 2; m.position.set(0, .038 + k * .0008, 0); } },
    { name: 'back', w: RX * 2, h: WH, uv: (p) => [p.x + RX, WH - p.y], away: (p) => p.z + RZ, place: (m, k) => m.position.set(0, WH / 2, -RZ + gap + k * .0008) },
    { name: 'front', w: RX * 2, h: WH, uv: (p) => [RX - p.x, WH - p.y], away: (p) => RZ - p.z, place: (m, k) => { m.rotation.y = Math.PI; m.position.set(0, WH / 2, RZ - gap - k * .0008); } },
    { name: 'left', w: RZ * 2, h: WH, uv: (p) => [RZ - p.z, WH - p.y], away: (p) => p.x + RX, place: (m, k) => { m.rotation.y = Math.PI / 2; m.position.set(-RX + gap + k * .0008, WH / 2, 0); } },
    { name: 'right', w: RZ * 2, h: WH, uv: (p) => [p.z + RZ, WH - p.y], away: (p) => RX - p.x, place: (m, k) => { m.rotation.y = -Math.PI / 2; m.position.set(RX - gap - k * .0008, WH / 2, 0); } }];
  const sheets = new Map(), v = new THREE.Vector3();
  scene.traverseVisible((o) => {
    if (!o.isMesh || o.userData.live || o.userData.shell || o.material.transparent) return;
    o.geometry.boundingBox || o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, corners = [];
    for (let i = 0; i < 8; i++) corners.push(v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld).clone());
    for (const f of faces) {
      const near = Math.min(...corners.map(f.away)), far = Math.max(...corners.map(f.away)), floor = f.name === 'floor';
      if (near < -.4 || near > (floor ? 1.25 : .16) || far - near < .045 || far < .05) continue;
      const pts = corners.map(f.uv), xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
      if (Math.max(...xs) - Math.min(...xs) > 3.5 || Math.max(...ys) - Math.min(...ys) > (floor ? 3.5 : 3.2)) continue;
      const root = rootOf(o, toggled), key = `${f.name}|${root ? root.id : ''}`;
      let s = sheets.get(key); if (!s) { const c = document.createElement('canvas'); c.width = f.w * PX; c.height = f.h * PX; sheets.set(key, s = { f, root, c, g: c.getContext('2d', { willReadFrequently: true }) }); }
      const h = hull(pts), blob = (grow, a, dy = 0) => { const g = s.g; g.save(); g.shadowColor = `rgba(0,0,0,${a})`; g.shadowBlur = grow * PX; g.shadowOffsetX = 4000; g.fillStyle = '#000'; g.beginPath(); h.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * PX - 4000, (y + dy) * PX)); g.fill(); g.restore(); };
      const small = (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys)) < .012;
      if (floor) { if (near < .12) blob(.16, small ? .22 : .5); if (!small) blob(.7, .34 * (1 - near / 1.3)); } else if (!small) { blob(.12, .3, .025); blob(.45, .22, .09); }
    }
  });
  let k = 0;
  for (const { f, root, c, g } of sheets.values()) { const cut = holes[f.name];   // no shade on the open window
    if (cut) { const list = cut.rect ? [cut.rect] : cut.xs.map((x) => ({ x, y: cut.y, w: cut.w * 2, h: cut.hs + cut.w * 1.3 })); for (const r of list) g.clearRect((f.w / 2 + r.x - r.w / 2) * PX, (WH - r.y - r.h) * PX, r.w * PX, r.h * PX); } // keep only the part with something on it: a see-through sheet costs the same wherever it is empty
    const { data } = g.getImageData(0, 0, c.width, c.height); let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
    for (let y = 0, p = 3; y < c.height; y++) for (let x = 0; x < c.width; x++, p += 4) if (data[p] > 3) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; y1 = y; }
    if (x1 < 0) continue; x1++; y1++; const part = document.createElement('canvas'); part.width = x1 - x0; part.height = y1 - y0; part.getContext('2d').drawImage(c, -x0, -y0);
    const quad = new THREE.PlaneGeometry(part.width / PX, part.height / PX); quad.translate((x0 + x1) / 2 / PX - f.w / 2, f.h / 2 - (y0 + y1) / 2 / PX, 0);
    const t = new THREE.CanvasTexture(part); const m = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({ map: t, color, transparent: true, opacity: strength, depthWrite: false }));
    f.place(m, k++ % 12); m.renderOrder = 1; m.userData.live = true; m.raycast = () => {}; const holder = root ?? (f.name === 'floor' ? scene : scene.userData.walls[f.name]); scene.add(m); m.updateMatrixWorld(true); holder.attach(m); }
}

/** metal and glass keep the full material and real reflections; everything matte gets a far cheaper one that looks the same */
export function simplify(scene, night) {
  const matte = new Map();
  scene.traverse((o) => { const m = o.material; if (!m?.isMeshStandardMaterial) return;
    if ((m.metalness > .2 || m.roughness < .4) && !m.map) { m.envMap = surroundings(night); m.envMapIntensity = night ? .3 : .42; return; }
    if (!matte.has(m)) { const { color, map, emissive, emissiveIntensity, side, vertexColors, transparent, opacity, depthWrite } = m; matte.set(m, new THREE.MeshLambertMaterial({ color, map, emissive, emissiveIntensity, side, vertexColors, transparent, opacity, depthWrite })); }
    o.material = matte.get(m); });
}

/** fold everything that never moves into one mesh per surface: hundreds of draw calls become a few dozen */
export function mergeStill(scene, toggled) {
  scene.updateMatrixWorld(true); const bins = new Map(), inv = new Map(), rel = new THREE.Matrix4(), tick = (n) => Math.round((n ?? 0) * 10);
  (function visit(o, root) {
    if (o.userData.live || !o.visible) return; if (toggled.has(o)) root = o;
    const m = o.material;
    if (o.isMesh && !o.isInstancedMesh && !Array.isArray(m) && !m.transparent && (m.isMeshStandardMaterial || m.isMeshLambertMaterial || m.isMeshBasicMaterial)) {
      const std = !m.isMeshBasicMaterial, shiny = !!m.envMap, own = !std || m.map || m.bumpMap, tone = `${tick(m.roughness)},${tick(m.metalness)},${m.emissive?.getHex()},${tick(m.emissiveIntensity)},${m.side}`;
      const key = [root.id, std ? tone : m.uuid, shiny, m.map?.uuid, m.bumpMap?.uuid, o.castShadow, o.receiveShadow].join('|');
      let bin = bins.get(key); if (!bin) bins.set(key, bin = { root, m, std, own, cast: o.castShadow, get: o.receiveShadow, list: [] }); bin.list.push(o);
    }
    for (const c of [...o.children]) visit(c, root);
  })(scene, scene);
  for (const { root, m, std, own, cast, get, list } of bins.values()) {
    if (list.length < 2) continue;
    if (!inv.has(root)) inv.set(root, root.matrixWorld.clone().invert());
    const parts = list.map((o) => { let g = o.geometry; g = g.index ? g.clone() : mergeVertices(g.clone());
      const n = g.attributes.position.count; for (const a of Object.keys(g.attributes)) if (!['position', 'normal', ...(own ? ['uv'] : []), ...(std ? ['color'] : [])].includes(a)) g.deleteAttribute(a);
      g.morphAttributes = {};
      if (std) { const { r, g: gg, b } = o.material.color, was = g.attributes.color, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.set(was ? [was.getX(i) * r, was.getY(i) * gg, was.getZ(i) * b] : [r, gg, b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); }
      return g.applyMatrix4(rel.multiplyMatrices(inv.get(root), o.matrixWorld)); });
    const geo = mergeGeometries(parts); if (!geo) continue;
    let mm = m; if (std) { mm = m.clone(); mm.color.set(0xffffff); mm.vertexColors = true; }
    const mesh = new THREE.Mesh(geo, mm); mesh.castShadow = cast; mesh.receiveShadow = get; root.add(mesh);
    for (const o of list) { if (o.children.length) { const g = new THREE.Group(); g.position.copy(o.position); g.quaternion.copy(o.quaternion); g.scale.copy(o.scale); o.parent.add(g); for (const c of [...o.children]) g.add(c); } o.removeFromParent(); }
  }
}
