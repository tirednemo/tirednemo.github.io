// @ts-nocheck
// The shell all rooms share: floor slab, cut-away walls and the light.
import * as THREE from 'three';
import { canvasTex } from './kit.js';
import { S, add, box, glowTex, live, mat, night, plane, rnd } from './stage.js';

export const RX = 5, RZ = 4.5, WH = 4.4;
export const brickTex = (rep) => canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#d9c3ab'; g.fillRect(0, 0, w, h); const rows = 24, bh = h / rows, bw = w / 10;
  for (let r = 0; r < rows; r++) for (let c = -1; c < 10; c++) { const x = (c + (r % 2) * .5) * bw, y = r * bh, li = rnd(37, 48), hue = rnd(8, 16); if (c < 0 && !(r % 2)) continue; g.fillStyle = Math.random() < .06 ? `hsl(${hue},38%,31%)` : `hsl(${hue},${rnd(48, 60)}%,${li}%)`;
    const paint = (px) => { g.beginPath(); g.roundRect(px + 3, y + 3, bw - 6, bh - 6, 3); g.fill(); g.save(); g.clip(); const f = g.fillStyle; g.fillStyle = 'rgba(255,214,180,.2)'; g.fillRect(px, y + 3, bw, 4); g.fillStyle = 'rgba(60,14,8,.24)'; g.fillRect(px, y + bh - 8, bw, 5); for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,205,170' : '70,20,10'},.13)`; g.fillRect(px + rnd(4, bw - 14), y + rnd(5, bh - 12), rnd(4, 20), rnd(2, 5)); } g.restore(); g.fillStyle = f; };
    paint(x); if (x + bw > w) paint(x - w); } }, rep);
export function shell(pal) {
  // floors: oak boards, stone tiles, or carpet squares laid in turned pairs
  const floorT = pal.wood2 ? canvasTex(1024, 1024, (g, w, h) => { const rows = 10, ph = h / rows; for (let r = 0; r < rows; r++) { let x = -((r * 397) % 340); while (x < w) { const len = 340 + (r * 131 + x * 7 & 127), hue = rnd(27, 33), li = rnd(63, 73);
        g.fillStyle = `hsl(${hue},${rnd(42, 52)}%,${li}%)`; g.fillRect(x, r * ph, len, ph); g.save(); g.beginPath(); g.rect(x, r * ph, len, ph); g.clip();
        for (let k = 0; k < 13; k++) { const y0 = r * ph + rnd(0, ph); g.strokeStyle = `hsla(${hue - 5},45%,${li - 17}%,${rnd(.1, .3)})`; g.lineWidth = rnd(.8, 2.6); g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x + len * .3, y0 + rnd(-9, 9), x + len * .7, y0 + rnd(-9, 9), x + len, y0 + rnd(-5, 5)); g.stroke(); }
        g.restore(); g.fillStyle = 'rgba(84,50,24,.5)'; g.fillRect(x + len - 2, r * ph, 2.5, ph); g.fillStyle = 'rgba(255,240,215,.28)'; g.fillRect(x, r * ph + 1, len, 2); x += len; } g.fillStyle = 'rgba(84,50,24,.5)'; g.fillRect(0, (r + 1) * ph - 2.5, w, 2.5); } }, [2.5, 2.25])
    : pal.tile ? canvasTex(1024, 1024, (g, w, h) => { const n = 8, q = w / n; g.fillStyle = '#a5a29d'; g.fillRect(0, 0, w, h); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const li = rnd(-2.5, 2.5); g.fillStyle = `hsl(${rnd(34, 44)},${rnd(5, 9)}%,${((i * 3 + j * 5) % 7 < 2 ? 76 : 82) + li * .7}%)`; g.beginPath(); g.roundRect(i * q + 2, j * q + 2, q - 4, q - 4, 6); g.fill(); g.save(); g.clip();
        for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(255,255,255,${rnd(.08, .26)})`; g.lineWidth = rnd(2, 9); g.beginPath(); const y0 = j * q + rnd(0, q); g.moveTo(i * q, y0); g.quadraticCurveTo(i * q + q / 2, y0 + rnd(-36, 36), i * q + q, y0 + rnd(-24, 24)); g.stroke(); } g.restore(); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(i * q + 8, j * q + 3, q - 16, 2); } }, [2.5, 2.25])
    : canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#c3bdb6'; g.fillRect(0, 0, w, h); const wrap = (x, y, r, c) => { g.fillStyle = c; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) { if (x + dx < -r || x + dx > w + r || y + dy < -r || y + dy > h + r) continue; g.beginPath(); g.ellipse(x + dx, y + dy, r, r * .55, 0, 0, 7); g.fill(); } };
        for (let k = 0; k < 90; k++) { const cx = rnd(0, w), cy = rnd(0, h), c = k % 2 ? 'rgba(150,146,146,.1)' : 'rgba(226,218,206,.13)'; for (let m = 0; m < 14; m++) wrap(cx + rnd(-70, 70), cy + rnd(-34, 34), rnd(8, 34), c); }
        for (let k = 0; k < 15000; k++) { g.fillStyle = Math.random() < .5 ? 'rgba(120,114,112,.13)' : 'rgba(246,240,230,.17)'; g.fillRect(rnd(0, w), rnd(0, h), rnd(3, 11), 2); } }, [2.5, 2.25]);
  const wallT = pal.brick ? brickTex([3.4, 1.9])
    : pal.paper ? canvasTex(512, 1024, (g, w, h) => {   // wallpaper over a beadboard dado, one sheet from floor to ceiling
        const rail = h * .735, [a, b, c, d] = pal.paper; g.fillStyle = a; g.fillRect(0, 0, w, h); g.fillStyle = b; for (let x = 0; x < w; x += 128) g.fillRect(x, 0, 64, rail);
        for (let j = 0; j < 5; j++) for (let i = 0; i < 2; i++) { const x = 32 + i * 256 + (j % 2) * 128, y = 60 + j * 150; g.fillStyle = c; for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + Math.cos(p * 1.257) * 6, y + Math.sin(p * 1.257) * 6, 4.6, 0, 7); g.fill(); } g.fillStyle = d; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill(); }
        g.fillStyle = '#fbf3e2'; g.fillRect(0, rail, w, h - rail); for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(150,110,70,.26)'; g.fillRect(x, rail + 16, 2.5, h); g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(x + 3, rail + 16, 2, h); }
        g.fillStyle = '#fffaf0'; g.fillRect(0, rail - 4, w, 20); g.fillStyle = 'rgba(120,80,50,.3)'; g.fillRect(0, rail + 16, w, 5); }, [4, 1])
    : canvasTex(64, 64, (g, w, h) => { g.fillStyle = (pal.wall && pal.wall[0]) || '#ecedef'; g.fillRect(0, 0, w, h); });
  const from = S.children.length;   // whatever the shell adds from here on is structure, not furniture
  box(RX * 2 + .5, .4, RZ * 2 + .5, mat(0xc98d4e), -.25, -.2, -.25); box(RX * 2 + .54, .1, RZ * 2 + .54, mat(0x9a6434), -.25, -.36, -.25);
  box(RX * 2, .02, RZ * 2, mat(0xffffff, { map: floorT, roughness: pal.wood2 ? .5 : pal.tile ? .34 : 1 }), 0, .01, 0);
  { const under = plane(19, 17.5, new THREE.MeshBasicMaterial({ map: glowTex(), color: night ? 0x05081c : 0x4a6a8a, transparent: true, opacity: night ? .75 : .5, depthWrite: false }), .5, -.62, .5); under.rotation.x = -Math.PI / 2; under.castShadow = under.receiveShadow = false; live(under); }   // the whole room rests on a soft shadow
  const wallM = mat(0xffffff, { map: wallT, roughness: .9 }), trimM = mat(0xfffaf0), bandM = pal.band != null ? mat(pal.band) : null, capM = mat(pal.cap);
  // each wall is a group so a camera can hide the ones nearest to it; walls never cast shadows
  const walls = {};
  function wall(name, alongX, sign) { const g = new THREE.Group(); S.add(g); walls[name] = g; const len = (alongX ? RX : RZ) * 2;
    const at = (d) => alongX ? [0, sign * (RZ + d)] : [sign * (RX + d), 0];
    const mk = (w, h, dp, m, y, d) => { const [x, z] = at(d); const b = alongX ? box(w, h, dp, m, x, y, z, g) : box(dp, h, w, m, x, y, z, g); b.castShadow = false; return b; };
    const holes = pal.holes && pal.holes[name];
    if (holes) { // a wall with openings (pointed arches or one rectangle), so the view really is behind it
      const L = len + .5, sh = new THREE.Shape(); sh.moveTo(-L / 2, 0); sh.lineTo(L / 2, 0); sh.lineTo(L / 2, WH); sh.lineTo(-L / 2, WH); sh.lineTo(-L / 2, 0);
      (holes.xs || []).forEach(x => sh.holes.push(archShape(holes.w, holes.hs, x, holes.y, new THREE.Path())));
      if (holes.rect) { const r = holes.rect, h = new THREE.Path(); h.moveTo(r.x - r.w / 2, r.y); h.lineTo(r.x + r.w / 2, r.y); h.lineTo(r.x + r.w / 2, r.y + r.h); h.lineTo(r.x - r.w / 2, r.y + r.h); h.lineTo(r.x - r.w / 2, r.y); sh.holes.push(h); }
      const t = wallT.clone(); t.needsUpdate = true; t.repeat.set(wallT.repeat.x / L, wallT.repeat.y / WH); t.offset.x = .5;
      const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .25, bevelEnabled: false, curveSegments: 16 }), mat(0xffffff, { map: t, roughness: .9 })); g.add(slab);
      if (alongX) slab.position.set(0, 0, sign * (RZ + .25)); else { slab.rotation.y = -Math.PI / 2; slab.position.set(RX + .25, 0, 0); }
    } else mk(len + .5, WH, .25, wallM, WH / 2, .125);
    mk(len, .3, .06, trimM, .15, -.03); if (bandM) mk(len, .5, .04, bandM, 1.35, -.02); mk(len + .5, .12, .4, capM, WH + .06, .1); }
  wall('back', true, -1); wall('left', false, -1); { wall('front', true, 1); wall('right', false, 1);
    const lid = new THREE.Group(); S.add(lid); walls.ceiling = lid; box(RX * 2 + .5, .12, RZ * 2 + .5, new THREE.MeshBasicMaterial({ color: night ? 0x43353f : 0xe8d9c2 }), 0, WH - .04, 0, lid).castShadow = false;
    // the sun lights the outside of those walls, so a soft light from the other side lifts the inside
    const fill = new THREE.DirectionalLight(night ? 0x8fa4e0 : 0xffffff, night ? .25 : .5); fill.position.set(-6, 7, -8); S.add(fill); S.userData.fill = fill; }
  S.userData.walls = walls;
  // corners and skirting sit in a little shade, like in a real room
  const cornerT = canvasTex(256, 256, (g, w, h) => { const edge = (x0, y0, x1, y1, a) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }; edge(0, 0, 22, 0, .2); edge(w, 0, w - 22, 0, .2); edge(0, h, 0, h - 46, .26); });
  const stripT = canvasTex(4, 64, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(0,0,0,.42)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
  const shadeC = night ? 0x080a20 : pal.shade ?? 0x4a2c1c, shadeM = (map) => new THREE.MeshBasicMaterial({ map, color: shadeC, transparent: true, opacity: .8, depthWrite: false });
  for (const [name, x, z, ry, len] of [['back', 0, -RZ, 0, RX * 2], ['front', 0, RZ, Math.PI, RX * 2], ['left', -RX, 0, Math.PI / 2, RZ * 2], ['right', RX, 0, -Math.PI / 2, RZ * 2]]) {
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; walls[name].add(g); live(g);
    if (!(pal.holes && pal.holes[name]) && !(pal.glass || []).includes(name)) plane(len, WH, shadeM(cornerT), 0, WH / 2, (pal.gap ?? .045) - .004, g).castShadow = false;
    const f = plane(len, .7, shadeM(stripT), 0, .034, .35, g); f.rotation.x = -Math.PI / 2; f.castShadow = false; }
  S.children.slice(from).forEach((o) => o.traverse((c) => { c.userData.shell = true; }));
  // light: a big soft sky, reflections from a painted room, and one sun (at night, the moon) with soft shadows
// the ambient part of that painted room, as a plain light; only shiny things get the real reflections (see simplify in kit.js)
  { const [sky, ground, power] = night ? [[.09, .085, .2], [.085, .05, .085], .374] : [[.95, .95, .95], [.57, .45, .34], .56], amb = new THREE.HemisphereLight(0xffffff, 0xffffff, power); amb.color.setRGB(...sky); amb.groundColor.setRGB(...ground); S.add(amb); }
  S.add(night ? new THREE.HemisphereLight(0xffcfa2, 0x7a4a5e, .3) : new THREE.HemisphereLight(0xfff4e2, 0xf0bf90, pal.hemi ?? .3));
  const sun = night ? new THREE.DirectionalLight(0x7f98ff, .3) : new THREE.DirectionalLight(0xffe2b4, pal.sun ?? .92);
  sun.position.set(...(pal.sunAt || [6, 12, 8])); sun.target.position.set(0, 0, 0); S.add(sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .035; sun.shadow.radius = 3.2;
  // nothing that casts a shadow moves, so the shadow map is drawn once and again only when something loads or a wall goes
  sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; S.userData.refresh = () => { sun.shadow.needsUpdate = true; };
}

function archShape(w, hs, x, y, sh) { // w = half width, hs = height of straight sides
  sh = sh || new THREE.Shape(); sh.moveTo(x - w, y); sh.lineTo(x + w, y); sh.lineTo(x + w, y + hs); sh.quadraticCurveTo(x + w, y + hs + w * 1.1, x, y + hs + w * 1.65); sh.quadraticCurveTo(x - w, y + hs + w * 1.1, x - w, y + hs); sh.lineTo(x - w, y); return sh; }
// a pointed-arch frame, open in the middle
export function archFrame(w, hs, border, mat_, x, y, z, parent) {
  const sh = archShape(w + border, hs + border * .2, x, y - border * .2); sh.holes.push(archShape(w, hs, x, y, new THREE.Path()));
  const m = add(new THREE.Mesh(new THREE.ShapeGeometry(sh, 16), mat_), 0, 0, z, parent); m.castShadow = false; return m; }
