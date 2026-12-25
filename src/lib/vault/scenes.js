// @ts-nocheck
// The vault's rooms, in plain three.js (no framework). Shapes and finishing are in kit.js, the window views in views.js.
// Kept dense and untyped on purpose: it is scene-building code, not app logic. Types live in scenes.d.ts.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { activityNow, isNight } from '../dhaka.ts';
import { corkboard } from '../apps/corkboard-data.ts';
import { links } from '../links.ts';
import { chibi, stand } from './chibi.ts';
import { broadleaf, bush, canvasTex, contactShadows, curtain, drape, mergeStill, pillow, simplify, snakePlant, potted, softBox, sunPatch, trail } from './kit.js';
import { campusView, dhakaView, gardenView } from './views.js';

// the rooms were tuned with three r128's colour handling and light units
THREE.ColorManagement.enabled = false;

  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  /** where a point on a group ends up in the room, for the sparkles that sit on things */
  const world = (g, x, y, z) => { g.updateWorldMatrix(true, false); return g.localToWorld(V3(x, y, z)); };
  const rnd = (a, b) => a + Math.random() * (b - a);

  let S = new THREE.Scene(); // the scene currently being built
  let night = false;         // Dhaka time, read once when the rooms are built

  /* ---------- helpers ---------- */
  const screenTex = canvasTex;
  let glow;
  const glowTex = () => glow ||= canvasTex(64, 64, (g, w) => { const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, w); });
  const rich = (c) => { const k = new THREE.Color(c); k.r **= 1.6; k.g **= 1.6; k.b **= 1.6; return k; };   // deeper, less chalky colours
  const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: rich(c), roughness: .75 }, o || {}));
  const live = (o) => { o.userData.live = true; return o; };   // it moves or changes, so it stays out of the merged room
  function add(mesh, x, y, z, parent) { mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; (parent || S).add(mesh); return mesh; }
  const box = (w, h, d, m, x, y, z, p) => add(new THREE.Mesh(softBox(w, h, d), m), x, y, z, p);
  const cyl = (rt, rb, h, m, x, y, z, p, seg) => add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), m), x, y, z, p);
  const ball = (r, m, x, y, z, p) => add(new THREE.Mesh(new THREE.SphereGeometry(r, r < .06 ? 10 : 18, r < .06 ? 8 : 14), m), x, y, z, p);
  const puffy = (w, h, d, m, x, y, z, p, square, plump) => add(new THREE.Mesh(pillow(w, h, d, square, plump), m), x, y, z, p);
  const lathe = (pts, m, x, y, z, p, seg = 28) => add(new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), seg), m), x, y, z, p);
  const place = (o, x, y, z, p) => { o.position.set(x, y, z); (p || S).add(o); return o; };
  const lampLight = (color, power, reach, x, y, z, p) => { const l = new THREE.PointLight(color, power, reach, 1.6); l.position.set(x, y, z); (p || S).add(l); return l; };
  const halo = (size, color, opacity, x, y, z, p) => { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false })); h.scale.setScalar(size); h.position.set(x, y, z); (p || S).add(h); return h; };
  const plane = (w, h, m, x, y, z, p) => add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, p);


  // KayKit Furniture Bits (CC0): the models share one texture atlas, so each file loads once and is cloned per use
  const gltf = new GLTFLoader(), kkCache = {};
  const atlas = new THREE.TextureLoader().load('/vault/kaykit/atlas.png'); atlas.flipY = false; atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 8;
  const kkLoad = (name) => kkCache[name] ||= gltf.loadAsync(`/vault/kaykit/${name}.gltf`).then((g) => {
    g.scene.traverse((o) => { if (!o.isMesh) return; o.castShadow = o.receiveShadow = true;
      for (const m of [].concat(o.material)) { m.map = atlas; m.color.set(0xffffff); m.needsUpdate = true; } });
    return g.scene; });
  function kk(name, x, y, z, ry, parent, s) {
    const holder = new THREE.Group(); holder.position.set(x, y, z); holder.rotation.y = ry || 0; if (s) holder.scale.setScalar(s); (parent || S).add(holder);
    kkLoad(name).then((src) => { holder.add(src.clone()); holder.traverseAncestors((o) => o.userData.refresh?.()); }).catch((e) => console.warn('model failed:', name, e));
    return holder;
  }

  function sticky(txt, x, y, z, ry, parent, col, size) {
    const t = canvasTex(128, 128, (g, w, h) => { g.fillStyle = col || '#ffe45c'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a3d1e'; g.font = `800 ${txt.length > 8 ? 19 : txt.length > 3 ? 28 : 56}px "Hiragino Sans","Noto Sans JP","Noto Sans KR",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4); });
    const p = plane(size || .32, size || .32, mat(0xffffff, { map: t, roughness: .9 }), x, y, z, parent); p.rotation.y = ry || 0; p.rotation.z = rnd(-.15, .15); p.castShadow = false; return p;
  }

/* ---------- shared room shell: floor slab, two cut-away walls, sunny light ---------- */
  const RX = 5, RZ = 4.5, WH = 4.4;
  const brickTex = (rep) => canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#d9c3ab'; g.fillRect(0, 0, w, h); const rows = 24, bh = h / rows, bw = w / 10;
    for (let r = 0; r < rows; r++) for (let c = -1; c < 10; c++) { const x = (c + (r % 2) * .5) * bw, y = r * bh, li = rnd(37, 48), hue = rnd(8, 16); if (c < 0 && !(r % 2)) continue; g.fillStyle = Math.random() < .06 ? `hsl(${hue},38%,31%)` : `hsl(${hue},${rnd(48, 60)}%,${li}%)`;
      const paint = (px) => { g.beginPath(); g.roundRect(px + 3, y + 3, bw - 6, bh - 6, 3); g.fill(); g.save(); g.clip(); const f = g.fillStyle; g.fillStyle = 'rgba(255,214,180,.2)'; g.fillRect(px, y + 3, bw, 4); g.fillStyle = 'rgba(60,14,8,.24)'; g.fillRect(px, y + bh - 8, bw, 5); for (let k = 0; k < 7; k++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,205,170' : '70,20,10'},.13)`; g.fillRect(px + rnd(4, bw - 14), y + rnd(5, bh - 12), rnd(4, 20), rnd(2, 5)); } g.restore(); g.fillStyle = f; };
      paint(x); if (x + bw > w) paint(x - w); } }, rep);
  function shell(pal) {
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

  /* ---------- shared props ---------- */
  const steelM = () => mat(0x8a929e, { metalness: .5, roughness: .4 }), blackM = () => mat(0x20242c, { roughness: .5 });
  function monitor(w, h, tex, x, y, z, ry, parent) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; (parent || S).add(g); const k = blackM();
    box(.34, .025, .22, k, 0, .013, 0, g); box(.07, .4, .03, k, 0, .2, -.06, g).rotation.x = -.06; box(w * .5, h * .5, .05, k, 0, .36 + h / 2, -.065, g);
    box(w + .045, h + .045, .04, k, 0, .36 + h / 2, -.023, g); plane(w, h, new THREE.MeshBasicMaterial({ map: tex }), 0, .36 + h / 2, 0, g).castShadow = false; return g; }
  function laptop(x, y, z, ry, parent, col, tex = codeTex()) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; parent.add(g); const m = mat(col, { metalness: .4, roughness: .4 });
    box(.36, .018, .24, m, 0, .009, 0, g); plane(.31, .1, mat(0x2b3140), 0, .0195, -.035, g).rotation.x = -Math.PI / 2; plane(.1, .06, mat(0xa4aab4), 0, .0195, .07, g).rotation.x = -Math.PI / 2;
    const lid = new THREE.Group(); lid.position.set(0, .015, -.12); lid.rotation.x = -.28; g.add(lid); box(.36, .24, .012, m, 0, .12, -.006, lid); plane(.335, .215, new THREE.MeshBasicMaterial({ map: tex }), 0, .12, .002, lid).castShadow = false; return g; }
  function codeTex() { return canvasTex(320, 180, (g, w, h) => { g.fillStyle = '#1e2433'; g.fillRect(0, 0, w, h); const c = ['#ffd23f', '#7ad3ff', '#9fe0a0', '#ff9ac2', '#e8e8e8'];
    for (let y = 16; y < h; y += 13) { let x = 10 + (Math.random() * 3 | 0) * 14; while (x < w - 30) { const l = rnd(14, 60); g.fillStyle = c[Math.random() * 5 | 0]; g.fillRect(x, y, l, 6); x += l + 8; if (Math.random() < .3) break; } } }); }
  const braidT = (colors) => canvasTex(512, 512, (g, w) => { const n = 13; for (let i = 0; i < n; i++) { const r = (w / 2) * (1 - i / n); g.fillStyle = colors[i % colors.length]; g.beginPath(); g.arc(w / 2, w / 2, r, 0, 7); g.fill(); const m = Math.round(r * .5); g.strokeStyle = 'rgba(90,50,30,.17)'; g.lineWidth = 2; for (let k = 0; k < m; k++) { const a = k / m * Math.PI * 2, r2 = r - w / 2 / n; g.beginPath(); g.moveTo(w / 2 + Math.cos(a) * r, w / 2 + Math.sin(a) * r); g.lineTo(w / 2 + Math.cos(a + .05) * r2, w / 2 + Math.sin(a + .05) * r2); g.stroke(); } } });
  function roundRug(r, colors, x, z, p) { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r, r + .02, .024, 56), mat(0xffffff, { map: braidT(colors), roughness: 1 })), x, .022, z, p); m.castShadow = false; return m; }
  /** a woven shade on a cord; warm and lit after dark */
  function pendant(x, z, drop, p, { color = 0xd9a860, size = 1, on = night, bulb = true } = {}) { const g = new THREE.Group(); g.position.set(x, WH - drop, z); (p || S).add(g); cyl(.007, .007, drop - .2, mat(0x5a4030), 0, (drop - .2) / 2 + .2, 0, g, 6).castShadow = false;
    const w = canvasTex(256, 128, (c, W, H) => { c.fillStyle = '#e9c084'; c.fillRect(0, 0, W, H); c.strokeStyle = 'rgba(130,80,36,.55)'; c.lineWidth = 3; for (let i = -8; i < 24; i++) { c.beginPath(); c.moveTo(i * 16, 0); c.lineTo(i * 16 + 70, H); c.moveTo(i * 16 + 70, 0); c.lineTo(i * 16, H); c.stroke(); } }, [3, 1]);
    const sh = lathe([[.05, .2], [.12, .18], [.22, .1], [.29, -.02], [.31, -.12]].map(([a, b]) => [a * size, b * size]), mat(0xffffff, { map: w, side: THREE.DoubleSide, roughness: .9, ...(on ? { emissive: 0xff9c3c, emissiveIntensity: .45 } : {}) }), 0, 0, 0, g); sh.castShadow = false;
    ball(.07 * size, new THREE.MeshBasicMaterial({ color: on ? 0xffedc0 : 0xfff6e4 }), 0, -.03, 0, g).castShadow = false; if (on) { halo(1.5 * size, 0xffb45e, .55, 0, -.08, 0, g); if (bulb) lampLight(0xffa85a, 3.6, 7, 0, -.3, 0, g); } return g; }
  /** little bulbs on a wire. Four shared materials take turns to dim, so a whole string stays cheap */
  let twinkle = [];
  const bulbM = () => twinkle.length ? twinkle : (twinkle = [0, 1, 2, 3].map(() => new THREE.MeshBasicMaterial({ color: 0xffe6a0 })));
  const flicker = (t, mats) => { const k = Math.floor(t * 1.2); mats.forEach((m, i) => m.color.setHex((k + i) % 4 ? 0xffe6a0 : 0xd9b46a)); };
  function stringLights(points, parent, n = 17, sag = .02) { const c = new THREE.CatmullRomCurve3(points), mats = bulbM(); add(new THREE.Mesh(new THREE.TubeGeometry(c, 44, .007, 4), mat(0x6a5a48)), 0, 0, 0, parent).castShadow = false;
    for (let k = 0; k < n; k++) { const q = c.getPoint(k / (n - 1)); ball(.03, mats[k % 4], q.x, q.y - sag, q.z, parent).castShadow = false; if (k % (night ? 2 : 4) === 0) halo(night ? .3 : .16, 0xffc870, night ? .6 : .3, q.x, q.y - sag, q.z, parent); } }

  /** a ceramic planter with soil, and something growing in it */
  function plantPot(x, z, s, pot, parent, tall) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s || 1); (parent || S).add(g);
    lathe([[0, 0], [.2, 0], [.225, .02], [.29, .5], [.3, .56], [.265, .56], [.25, .5], [0, .5]], mat(pot || 0xffffff, { roughness: .45 }), 0, 0, 0, g); cyl(.25, .25, .02, mat(0x5a3d2a, { roughness: 1 }), 0, .5, 0, g).castShadow = false;
    place(tall ? snakePlant(13, 1.15, .19) : broadleaf(13, 1.15), 0, .5, 0, g); return g; }
  function smallPot(x, y, z, s, parent, { pot = 0xd9693f, plant } = {}) { const g = new THREE.Group(); g.position.set(x, y, z); g.scale.setScalar(s); parent.add(g);
    lathe([[0, 0], [.075, 0], [.1, .15], [.115, .15], [.115, .195], [.095, .195], [.09, .17], [0, .17]], mat(pot, { roughness: .7 }), 0, 0, 0, g, 18); place(plant || bush(.13, 20), 0, .16, 0, g); return g; }
  function officeChair(x, z, ry, seat, parent, lift = 0, { frame = 0xf2f3f5, back = 0xe4e6ea, low, lean = 0 } = {}) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; (parent || S).add(g); const w = mat(frame, { roughness: .4 }), dark = mat(0x2b3140, { roughness: .5 });
    cyl(.03, .035, .36 + lift, w, 0, .27 + lift / 2, 0, g, 12); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5, l = box(.3, .035, .05, w, Math.cos(a) * .15, .075, Math.sin(a) * .15, g); l.rotation.y = -a; ball(.035, dark, Math.cos(a) * .29, .035, Math.sin(a) * .29, g); }
    puffy(.56, .15, .54, mat(seat, { roughness: .9 }), 0, .5 + lift, 0, g, .75, .7);
    const rest = new THREE.Group(); rest.position.set(0, .5 + lift, -.24); rest.rotation.x = -lean; g.add(rest);   // hinged at the back of the seat
    const b = add(new THREE.Mesh(backShell(), mat(back, { roughness: .6, side: THREE.DoubleSide })), 0, .42, 0, rest); b.rotation.x = -.1; if (low) { b.scale.y = .42; b.position.y = .24; } box(.07, .3, .035, w, 0, .12, -.025, rest);
    [-1, 1].forEach((k) => { box(.035, .2, .035, w, k * .285, .62 + lift, .02, g); box(.055, .035, .27, dark, k * .285, .73 + lift, .02, g); }); return g; }
  let backG; const backShell = () => backG ||= (() => { const g = new THREE.SphereGeometry(1, 18, 12), p = g.attributes.position, e = (v, k) => Math.sign(v) * Math.abs(v) ** k; for (let i = 0; i < p.count; i++) { const x = e(p.getX(i), .55) * .255, y = e(p.getY(i), .55) * .33; p.setXYZ(i, x, y, p.getZ(i) * .035 + x * x * 1.3); } g.computeVertexNormals(); return g; })();

  function archShape(w, hs, x, y, sh) { // w = half width, hs = height of straight sides
    sh = sh || new THREE.Shape(); sh.moveTo(x - w, y); sh.lineTo(x + w, y); sh.lineTo(x + w, y + hs); sh.quadraticCurveTo(x + w, y + hs + w * 1.1, x, y + hs + w * 1.65); sh.quadraticCurveTo(x - w, y + hs + w * 1.1, x - w, y + hs); sh.lineTo(x - w, y); return sh; }
  // a pointed-arch frame, open in the middle
  function archFrame(w, hs, border, mat_, x, y, z, parent) {
    const sh = archShape(w + border, hs + border * .2, x, y - border * .2); sh.holes.push(archShape(w, hs, x, y, new THREE.Path()));
    const m = add(new THREE.Mesh(new THREE.ShapeGeometry(sh, 16), mat_), 0, 0, z, parent); m.castShadow = false; return m; }

  /* ================= CAM 01 · GP HOUSE (Grameenphone office) =================
     Zones: meeting nook on the teal wall (back-left), brick wall with door, Spot Awards,
     glass curtain wall with the column bar, an L of bench desks in the front-right corner,
     geodesic dome lounge front-left. */
  function gpOffice() {
    const white = mat(0xffffff, { roughness: .5 });
    const deskTop = mat(0xefcf9e, { roughness: .5 }), legM = mat(0xfafafa, { roughness: .4 });
    const teal = 0x2aa7c9;

    /* ---------- walls ---------- */
    // back wall, left part: red brick with a red door, exit sign, Spot Awards
    const BRICK_X1 = -.8; const _S0 = S, BQ = new THREE.Group(), BQi = new THREE.Group(); BQ.position.set(-RX, 0, -5.3); BQ.rotation.y = Math.PI / 2; BQi.position.z = RZ + .05; BQ.add(BQi); _S0.add(BQ); S = BQi;
    const brickT = brickTex([1.5, 1.7]);
    box(BRICK_X1 + RX, WH, .06, mat(0xffffff, { map: brickT }), (BRICK_X1 - RX) / 2, WH / 2, -RZ + .03).castShadow = false;
    const doorG = new THREE.Group(); doorG.position.set(-4.35, 0, -RZ + .06); S.add(doorG);
    box(1.15, 2.45, .06, mat(0x8a3a24), 0, 1.225, 0, doorG); box(1.0, 2.35, .06, mat(0xc22a3c, { roughness: .5 }), 0, 1.175, .03, doorG); box(.8, .07, .07, mat(0xd8dce4, { metalness: .5, roughness: .3 }), 0, 1.12, .1, doorG);
    box(.24, .5, .02, mat(0xd8eef8, { roughness: .1 }), .2, 1.68, .07, doorG); 
    const exitT = canvasTex(320, 128, (g, w, h) => { g.fillStyle = '#12221c'; g.fillRect(0, 0, w, h); g.fillStyle = '#3cf08a'; g.beginPath(); g.moveTo(14, 64); g.lineTo(48, 38); g.lineTo(48, 54); g.lineTo(84, 54); g.lineTo(84, 74); g.lineTo(48, 74); g.lineTo(48, 90); g.fill();
      g.fillRect(102, 18, 70, 92); g.strokeStyle = '#12221c'; g.fillStyle = '#12221c'; g.lineWidth = 9; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.arc(132, 36, 8, 0, 7); g.fill(); g.beginPath(); g.moveTo(135, 52); g.lineTo(140, 72); g.lineTo(156, 84); g.moveTo(139, 72); g.lineTo(126, 88); g.lineTo(112, 88); g.moveTo(135, 54); g.lineTo(118, 64); g.moveTo(136, 54); g.lineTo(156, 62); g.stroke();
      g.fillStyle = '#3cf08a'; g.textAlign = 'center'; g.font = '700 40px "Kohinoor Bangla","Noto Sans Bengali",Vrinda,sans-serif'; g.fillText('বাহির', 244, 54); g.font = '800 36px Arial'; g.fillText('EXIT', 244, 102); });
    box(.72, .3, .05, mat(0x1c2420), 0, 2.72, .03, doorG); plane(.68, .27, new THREE.MeshBasicMaterial({ map: exitT }), 0, 2.72, .062, doorG).castShadow = false;
    if (night) { lampLight(0x35e07a, .7, 3.4, 0, 2.5, .5, doorG); halo(1.3, 0x35e07a, .5, 0, 2.72, .12, doorG); }   // the emergency light stays on
    S = _S0;

    // back wall, right part: glass curtain wall onto the city, timber handrail
    const GW = RX * 2, GX = 0;
    const glass = new THREE.Group(); glass.position.set(GX, 0, -RZ + .03); S.add(glass);
    place(dhakaView(night, GW, WH), 0, WH / 2, 0, glass);
    // the airport is close: now and then a plane crosses the glass, slowly climbing
    const jetT = canvasTex(256, 96, (g) => { const a = night ? '#aeb8d8' : '#ffffff', b = night ? '#7482b4' : '#c9d6e4', red = night ? '#a8505c' : '#e8463a'; const p = (c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill(); };
      p(red, [[34, 44], [12, 6], [36, 6], [66, 42]]); g.fillStyle = a; g.beginPath(); g.moveTo(16, 46); g.quadraticCurveTo(120, 34, 205, 36); g.quadraticCurveTo(246, 40, 250, 52); g.quadraticCurveTo(230, 64, 180, 64); g.quadraticCurveTo(80, 64, 16, 46); g.fill();
      p(b, [[118, 54], [156, 54], [112, 90], [92, 90]]); p(b, [[24, 48], [48, 50], [26, 62], [14, 62]]); g.fillStyle = night ? '#ffe2a0' : '#6aa6d0'; for (let x = 70; x < 210; x += 13) { g.beginPath(); g.arc(x, 47, 3, 0, 7); g.fill(); } });
    const jet = plane(.9, .34, new THREE.MeshBasicMaterial({ map: jetT, transparent: true, depthWrite: false }), 0, 3.2, .015, glass); jet.visible = false; jet.castShadow = false; live(jet);
    const strobe = ball(.025, new THREE.MeshBasicMaterial({ color: 0xff3b3b }), .02, -.04, .01, jet); strobe.castShadow = false;
    const flight = { next: 6, on: false, dir: 1 }, hall = S;   // hall: the sound is cued on the scene, which the room view wires up
    const curtainWall = (len, g, z) => { const steel = mat(0xf4f6f8, { roughness: .4 }), cable = mat(0x2a3038, { roughness: .5 }), chrome = mat(0x9aa3ae, { metalness: .7, roughness: .3 }), n = Math.round(len / 1.12);
      for (let i = 0; i <= n; i++) { const x = -len / 2 + i * len / n, post = i % 3 === 0; if (post) box(.14, WH, .12, steel, Math.min(len / 2 - .07, Math.max(-len / 2 + .07, x)), WH / 2, z + .07, g); else box(.022, WH, .022, cable, x, WH / 2, z + .03, g);
        if (!post) [.62, 1.72, 2.82, 3.85].forEach((y) => { [.78, -.78].forEach((a) => { box(.17, .02, .02, chrome, x, y, z + .05, g).rotation.z = a; }); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => ball(.021, cable, x + a * .06, y + b * .06, z + .062, g)); }); }
      [.62, 1.72, 2.82, 3.85].forEach((y) => box(len, .02, .022, cable, 0, y, z + .03, g)); box(len, .16, .12, steel, 0, 3.32, z + .1, g);
    };
    curtainWall(GW, glass, 0);

    // left wall: teal felt below a wood-slat band (meeting nook)
    box(.04, 2.9, RZ * 2 - .1, mat(0x6aa6a4, { roughness: 1 }), -RX + .02, 1.45 + .3, 0).castShadow = false;
    const slatT = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#6a4428'; g.fillRect(0, 0, w, h); g.fillStyle = '#a87a50'; for (let x = 0; x < w; x += 10) g.fillRect(x, 0, 6, h); }, [10, 1]);
    box(.06, 1.15, RZ * 2 - .1, mat(0xffffff, { map: slatT }), -RX + .03, WH - .58, 0).castShadow = false;
    const ledM = new THREE.MeshBasicMaterial({ color: 0xfff1c8 });
    if (night) { [-2.6, 0, 2.6].forEach((z) => halo(2.2, 0xffb866, .22, -RX + .2, WH - 1.25, z)); lampLight(0xffbe78, .9, 5, -RX + .7, WH - 1.5, 1.6); }
    box(.03, .03, RZ * 2 - .2, ledM, -RX + .08, WH - 1.17, 0).castShadow = false;

    // exposed ceiling nod: blue duct along both wall tops, on brackets
    const ductM = mat(0x3158c4, { roughness: .55 });
    const d1 = cyl(.2, .2, RX * 2 - .1, ductM, 0, WH - .32, -RZ + .32); d1.rotation.z = Math.PI / 2; d1.castShadow = false;
    const d2 = cyl(.2, .2, RZ * 2 - .1, ductM, -RX + .32, WH - .32, 0); d2.rotation.x = Math.PI / 2; d2.castShadow = false;
    for (let x = -4.5; x <= 4.5; x += 1.5) box(.06, .06, .3, mat(0x9aa3b2), x, WH - .32, -RZ + .15).castShadow = false;
    for (let z = -4; z <= 4; z += 1.6) box(.3, .06, .06, mat(0x9aa3b2), -RX + .15, WH - .32, z).castShadow = false;

    /* ---------- floor zones ---------- */

    /* ---------- meeting nook: SSO whiteboard, long white table, orange chairs ---------- */
    const board = new THREE.Group(); board.position.set(-RX + .06, 0, 2.5); board.rotation.y = Math.PI / 2; S.add(board);
    const ssoT = canvasTex(1024, 432, (g, w, h) => {
      g.fillStyle = '#16213f'; g.fillRect(0, 0, w, h);
      const pill = (t, x, y, o = {}) => { g.font = '700 15px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; const pw = g.measureText(t).width + 30, ph = 34;
        g.beginPath(); g.roundRect(x - pw / 2, y - ph / 2, pw, ph, 17); g.fillStyle = o.fill || '#1f2f57'; g.fill();
        g.lineWidth = 2; g.strokeStyle = o.line || '#4a5a9a'; g.setLineDash(o.dash ? [5, 4] : []); g.stroke(); g.setLineDash([]); g.fillStyle = '#f3f5ff'; g.fillText(t, x, y); };
      // two dashed orbits, like a solar system: the shared core's services inside, the products outside
      g.strokeStyle = '#5b6aa8'; g.lineWidth = 2; g.setLineDash([7, 6]);
      [[545, 205, 272, 104], [545, 208, 335, 180]].forEach(([cx, cy, rx, ry]) => { g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, 7); g.stroke(); }); g.setLineDash([]);
      g.save(); g.beginPath(); g.arc(547, 205, 40, 0, 7); g.clip(); g.fillStyle = '#f7d44a'; g.fillRect(500, 160, 90, 90); g.fillStyle = '#fbe9a8';
      [[-22, 14], [-6, 12], [12, 12], [28, 12]].forEach(([dy, hh], k) => { g.beginPath(); g.ellipse(547, 205 + dy, 52, hh / 2 + 1, -.35 + k * .05, 0, 7); g.fill(); }); g.restore();
      g.strokeStyle = '#3a2a14'; g.lineWidth = 2; [-10, 0, 10].forEach((dx) => { g.beginPath(); g.arc(547 + dx, 188, 3, 0, Math.PI); g.stroke(); });
      g.fillStyle = '#f48fb1'; [-20, 20].forEach((dx) => { g.beginPath(); g.arc(547 + dx, 196, 5, 0, 7); g.fill(); });
      g.font = '800 17px Arial'; g.textAlign = 'center'; g.fillStyle = '#f7d44a'; g.fillText('Galaxy core', 547, 262);
      // what the core shares with every product
      [['Sign-in', 545, 102, true], ['System portals', 334, 142], ['Users & roles', 755, 142], ['Notifications', 282, 232], ['Onboarding & orders', 807, 232], ['Subscription & billing', 427, 304], ['Products & pricing', 662, 304]]
        .forEach(([t, x, y, star]) => pill(star ? t + '  ★' : t, x, y, star ? { line: '#fce029' } : {}));
      // the products: blue = workforce, teal = GP Cloud, orange = cameras and security
      const blue = { fill: '#1f3a6a', line: '#6cb2ff' }, orange = { fill: '#3d2c45', line: '#ff8a4a' };
      pill('WFM Advanced', 544, 30, blue); pill('Attendance', 875, 90, blue); pill('GP Cloud', 213, 90, { fill: '#1f4a52', line: '#8de6d8' });
      pill('CC Camera', 214, 326, orange); pill('VTS', 876, 326, orange); pill('GP Shield', 545, 386, orange);
      pill('WFM Lite + TeamTracker', 856, 24, { fill: '#16213f', line: '#8d9bc7', dash: true }); pill('+ Camera Cloud', 214, 382, { fill: '#16213f', line: '#ff8a4a', dash: true }); pill('+ VMS', 876, 382, { fill: '#16213f', line: '#ff8a4a', dash: true});
      g.strokeStyle = '#8d9bc7'; g.lineWidth = 2; [[740, 24, 640, 30]].forEach(([x0, y0, x1, y1]) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); });
      [[214, 364, 214, 344], [876, 364, 876, 344]].forEach(([x0, y0, x1, y1]) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }); });
    box(3.3, 1.45, .05, mat(0xd8dce4), 0, 1.95, .0, board); plane(3.2, 1.35, mat(0xffffff, { map: ssoT, roughness: .3 }), 0, 1.95, .03, board).castShadow = false;
    box(3.1, .05, .1, mat(0xd8dce4), 0, 1.2, .06, board);
    [['#e8343c', -1.0], ['#1e88e5', -.85], ['#2b3140', -.7]].forEach(([c, x]) => { const mk = cyl(.018, .018, .14, mat(c), x, 1.25, .08, board); mk.rotation.z = Math.PI / 2; });
    const meet = new THREE.Group(); meet.position.set(-3.1, 0, 2.0); S.add(meet);
    { const t = new THREE.Shape([[-.4, -1.4], [.4, -1.4], [.58, -.5], [.58, .5], [.4, 1.4], [-.4, 1.4], [-.58, .5], [-.58, -.5]].map(([x, z]) => new THREE.Vector2(x, z))), tg = new THREE.ExtrudeGeometry(t, { depth: .035, bevelThickness: .012, bevelSize: .012, bevelSegments: 2 }); tg.rotateX(-Math.PI / 2); add(new THREE.Mesh(tg, white), 0, .96, 0, meet); } box(.12, .95, .12, mat(0xb0b6c2, { metalness: .5 }), 0, .48, -.8, meet); box(.12, .95, .12, mat(0xb0b6c2, { metalness: .5 }), 0, .48, .8, meet);
    box(.5, .04, .5, mat(0xb0b6c2, { metalness: .4 }), 0, .02, -.8, meet); box(.5, .04, .5, mat(0xb0b6c2, { metalness: .4 }), 0, .02, .8, meet);
    const conf = add(new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, .05, 3), mat(0x2b3140)), 0, 1.04, 0, meet); conf.rotation.y = .3;
    // colleague 4 takes notes at the head of the table, looking over at colleague 5, who presents from the far end, clear of the diagram.
    // He is too short for it, so he has borrowed a chair from the table to stand on
    const meeting = activityNow() === 'away';
    officeChair(-.72, .2, Math.PI / 2, 0xf0902a, meet); if (meeting) officeChair(-1.35, -1.55, 1.05, 0xf0902a, meet); else officeChair(-.72, -.6, Math.PI / 2, 0xf0902a, meet);
    const NOTES = Math.PI; laptop(0, .985, 1.14, NOTES + Math.PI, meet, 0xd9dce2, canvasTex(320, 200, (g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e88e5'; g.fillRect(0, 0, w, 18); g.fillRect(22, 34, 130, 14); g.fillStyle = '#5a6270'; [230, 190, 250, 160, 210, 120].forEach((l, i) => { g.fillRect(40, 66 + i * 21, l, 8); g.fillRect(22, 66 + i * 21, 8, 8); }); }));
    if (meeting) { stand(meet, 'office-laptop', V3(0, .78, 1.65), NOTES); stand(meet, 'office-board', V3(-1.35, .88, -1.55), 1.05); }
    [-.5, .4].forEach(z => { officeChair(.72, z, -Math.PI / 2, 0xf0902a, meet); });
    officeChair(0, 1.68, NOTES, 0xf0902a, meet, .12, { low: true });
    [[-.2, -.95], [.3, .1]].forEach(([x, z]) => { box(.22, .015, .3, mat(0xfffaf0), x, 1.02, z, meet); });
    cyl(.05, .04, .12, mat(0xfffaf0), .2, 1.07, -.5, meet); cyl(.05, .04, .12, mat(0xffd23f), .3, 1.07, .75, meet);
    // a loop of light over the table
    const overhead = new THREE.Group(); S.add(overhead);   // hidden from the diorama, where it would cover the board
    { const loop = new THREE.Group(); overhead.add(loop); loop.position.set(-3.1, 3.3, 2.0); const lit = new THREE.MeshBasicMaterial({ color: 0xfff6e2 }), hous = mat(0xf4f4f2); [[-.45, 0, .07, 2.2], [.45, 0, .07, 2.2], [0, -1.1, .97, .07], [0, 1.1, .97, .07]].forEach(([x, z, w, d]) => { box(w, .07, d, hous, x, 0, z, loop).castShadow = false; box(w - .015, .012, d - .015, lit, x, -.04, z, loop).castShadow = false; box(w - .02, .008, d - .02, lit, x, .037, z, loop).castShadow = false; });
      [[-.45, -1.0], [.45, -1.0], [-.45, 1.0], [.45, 1.0]].forEach(([x, z]) => { cyl(.004, .004, 1.05, mat(0x555b66), x, .55, z, loop, 5).castShadow = false; }); if (night) { halo(2.4, 0xffd9a0, .35, 0, -.1, 0, loop); lampLight(0xffc07e, 4.6, 7.5, -3.1, 2.95, 2.0); } }
    smallPot(.02, 1.015, -1.05, .9, meet, { pot: 0xfff3dc, plant: bush(.13, 20, { flower: 0xff9ac2, flowers: 7 }) });

    /* ---------- Spot Awards + on the brick ---------- */
    S = BQi; const spot = new THREE.Group(); spot.position.set(-2.9, 0, -RZ + .07); S.add(spot);
    spot.position.x = -2.3;
    const awards = [
      ['Best Co-Creator', 'NOV 2024', 'AppCity redesign & CMS'], ['Most Resilient', 'JAN 2025', 'Fast, adaptive delivery'],
      ['Most Innovative Mind', 'SEP 2025', 'Faster container builds'], ['Master of All Trades', 'OCT 2025', 'Unblocking the sprint'],
      ['Best Co-Creator', 'NOV 2025', 'Staging deploy readiness'], ['Most Resilient', 'NOV 2025', 'Stage deployment pipeline'],
      ['Best Co-Creator', 'JAN 2026', 'Speed with quality'], ['Most Empowering', 'JUL 2026', 'GP Cloud config']];
    const gold = mat(0xffc82c, { roughness: .3, emissive: 0x3a2600 }), plinth = mat(0x3b2a1a, { roughness: .6 });
    [3.0, 2.3].forEach((y) => box(2.7, .04, .2, mat(0x6a4428), 0, y, .1, spot));
    const trophyAt = [];
    awards.forEach(([title], i) => {
      const x = -.93 + (i % 4) * .62, y = (i < 4 ? 3.0 : 2.3) + .02;
      box(.24, .09, .16, plinth, x, y + .045, .1, spot);
      const words = title.toUpperCase().split(' '), cut = title.length > 13 ? Math.ceil(words.length / 2) : words.length;
      const plaque = canvasTex(256, 84, (g, w, h) => { g.fillStyle = '#e9c46a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3b2a1a'; g.font = '800 26px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
        const lines = cut < words.length ? [words.slice(0, cut).join(' '), words.slice(cut).join(' ')] : [title.toUpperCase()]; lines.forEach((t, k) => g.fillText(t, w / 2, h / 2 + (k - (lines.length - 1) / 2) * 28)); });
      plane(.22, .072, mat(0xffffff, { map: plaque, roughness: .5 }), x, y + .045, .182, spot).castShadow = false;
      cyl(.012, .02, .1, gold, x, y + .14, .1, spot); cyl(.075, .035, .13, gold, x, y + .255, .1, spot); cyl(.045, .045, .014, gold, x, y + .098, .1, spot);
      [-1, 1].forEach((k) => { const h = add(new THREE.Mesh(new THREE.TorusGeometry(.045, .009, 6, 14), gold), x + k * .085, y + .265, .1, spot); h.rotation.z = k > 0 ? -Math.PI / 2 : Math.PI / 2; h.scale.set(1, 1, 1); });
      trophyAt.push(V3(-4.88 + .12, y + .2, -5.3 - (-2.3 + (x))));
    });

    S = _S0;

    /* ---------- breakout by the glass: the column bar and its stools ---------- */
    const brk = new THREE.Group(); S.add(brk);
    const colX = 2.85, colZ = -2.55;
    cyl(.32, .32, WH, mat(0xd4d0c8, { roughness: .95 }), colX, WH / 2, colZ).castShadow = false;
    add(new THREE.Mesh(new THREE.CylinderGeometry(.78, .78, .06, 36), white), colX, 1.38, colZ);
    const flT = canvasTex(256, 32, (g, w, h) => { g.fillStyle = '#9fd6d2'; g.fillRect(0, 0, w, h); g.fillStyle = '#7fbcb8'; for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 3, h); }, [4, 1]);
    cyl(.5, .5, 1.35, mat(0xffffff, { map: flT, roughness: .8 }), colX, .68, colZ);
    const office = activityNow() === 'away';   // Sunday to Thursday, 8:30 to 18:00
    const seatAt = [colX - 1.1, colZ + .16], toBar = Math.atan2(1.1, -.16);
    [seatAt, [colX - .72, colZ + .92]].forEach(([x, z]) => { puffy(.4, .12, .4, white, x, 1.06, z, brk, .1, .7); cyl(.022, .022, 1.04, steelM(), x, .52, z, brk); const footRest = add(new THREE.Mesh(new THREE.TorusGeometry(.13, .012, 6, 20), steelM()), x, .35, z, brk); footRest.rotation.x = Math.PI / 2; cyl(.16, .16, .02, steelM(), x, .012, z, brk); });
    const spot0 = new THREE.Group(); spot0.position.set(seatAt[0], 0, seatAt[1]); spot0.rotation.y = toBar; brk.add(spot0);
    laptop(0, 1.41, .56, Math.PI, spot0, 0xb9bfca);
    { const tape = mat(0x1e88e5, { roughness: .8 }), loop = new THREE.CatmullRomCurve3([V3(-.28, 0, .70), V3(-.25, .004, .78), V3(-.29, .008, .87), V3(-.37, .004, .85), V3(-.38, 0, .76), V3(-.32, .006, .70)], true);   // office ID on its lanyard
      const l = add(new THREE.Mesh(new THREE.TubeGeometry(loop, 40, .009, 4, true), tape), 0, 1.419, 0, spot0); l.scale.y = 1;
      const idT = canvasTex(64, 96, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#1e88e5'; g.fillRect(0, 0, w, 22); g.fillStyle = '#f0c9b4'; g.beginPath(); g.arc(32, 46, 13, 0, 7); g.fill(); g.fillStyle = '#26242c'; g.beginPath(); g.arc(32, 42, 14, Math.PI, 0); g.fill(); g.fillStyle = '#8d9bc7'; g.fillRect(12, 68, 40, 5); g.fillRect(18, 79, 28, 5); });
      const id = new THREE.Group(); id.position.set(-.30, 1.418, .62); id.rotation.y = Math.PI - .15; spot0.add(id); box(.095, .008, .14, mat(0xffffff), 0, 0, 0, id); const f = plane(.088, .132, mat(0xffffff, { map: idT }), 0, .0055, 0, id); f.rotation.x = -Math.PI / 2; f.castShadow = false; }
    if (office) chibi(S, 'desk', V3(seatAt[0], 1.2, seatAt[1]), toBar);
    plantPot(-4.45, -4.0, .9, 0xffffff, null, true); plantPot(-2.1, -4.0, .85, 0xffffff, null, true); plantPot(4.45, -4.0, .95, 0xffffff, null, true); plantPot(3.85, -4.05, .6, 0xffffff, null, false);
    const trough = new THREE.Group(); trough.position.set(-.3, 0, -4.0); S.add(trough); box(1.5, .3, .34, blackM(), 0, .66, 0, trough); box(1.36, .02, .26, white, 0, .3, 0, trough);
    [[-.55, -.1], [.55, -.1], [-.55, .1], [.55, .1]].forEach(([x, z]) => box(.03, .52, .03, blackM(), x, .26, z, trough));
    place(snakePlant(19, .78, 0, [.64, .08]), 0, .78, 0, trough); [-.36, .3].forEach((x) => place(bush(.2, 26, { long: 1.15, wide: .3 }), x, .78, 0, trough));
    if (night) { lampLight(0xffb870, 4.2, 7.5, .9, 3.1, -1.9); lampLight(0xffb870, 4.2, 7.5, 2.1, 3.1, 2.0); }

    /* ---------- wavy bench desks (continuous runs, round joints) ---------- */
    const DR = new THREE.Group(); DR.position.set(1.6, 0, 3.6); DR.rotation.y = Math.PI; S.add(DR);   // along the teal wall
    let desks = new THREE.Group(); DR.add(desks);
    function deskRun(pts, flip = -1) {   // `flip`: the section used from the other side
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1]; const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
        const t = box(len, .06, .85, deskTop, (x0 + x1) / 2, 1.0, (z0 + z1) / 2, desks); t.rotation.y = -a;
        const k = i === flip ? -.38 : .38; box(len - .1, .4, .03, mat(0xe8e2d6), (x0 + x1) / 2 + Math.sin(a) * k, .74, (z0 + z1) / 2 - Math.cos(a) * k, desks).rotation.y = -a;
        let px = -dz / len, pz = dx / len; if (pz < 0) { px = -px; pz = -pz; }
        segs.push({ g: desks, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, a, len, px, pz }); }
      pts.forEach(([x, z], i) => { if (i > 0 && i < pts.length - 1) cyl(.425, .425, .06, deskTop, x, 1.0, z, desks, 32);
        // A-frame legs at each node, splayed across the depth
        const s = segs[Math.min(i, segs.length - 1)]; [-1, 1].forEach(k => box(.05, 1.0, .05, legM, x + s.px * k * .34, .5, z + s.pz * k * .34, desks));
        box(.05, .05, .72, legM, x, .06, z, desks).rotation.y = -s.a; });
      return segs;
    }
    const runA = deskRun([[-1.25, -.35], [.05, -.1], [1.3, -.3], [2.2, .55]], 2);
    const DRb = new THREE.Group(); DRb.position.set(5.5, 0, -.7); DRb.rotation.y = -Math.PI / 2; S.add(DRb);   /* along the glass */ desks = new THREE.Group(); DRb.add(desks);
    const runB = deskRun([[-.95, 1.75], [.45, 2.0], [1.8, 1.65], [3.15, 1.9]]);
    const face = s => Math.atan2(s.px, s.pz);
    const at = (s, f, side) => [s.cx + s.px * f + Math.cos(s.a) * (side || 0), s.cz + s.pz * f + Math.sin(s.a) * (side || 0)];
    function props(s, opts) {
      const [mx, mz] = at(s, -.18, opts.shift); const ry = face(s);
      const monT = opts.dim ? canvasTex(64, 36, (g, w, h) => { g.fillStyle = '#2b3140'; g.fillRect(0, 0, w, h); }) : (opts.tex || codeTex());
      if (opts.laptop) { const [lx, lz] = at(s, .19); laptop(lx, 1.035, lz, ry, s.g, 0xb9bfca, monT); }
      else monitor(.75, .42, monT, mx, 1.03, mz, ry, s.g);
      if (opts.dim) { const [cx, cz] = at(s, .82); officeChair(cx, cz, ry + Math.PI, teal, s.g); return; }
      if (!opts.laptop) { const [kx, kz] = at(s, .12); box(.5, .02, .16, mat(0xf2f2f2), kx, 1.04, kz, s.g).rotation.y = ry; }
      const [ux, uz] = at(s, .12, .36); box(.07, .025, .11, mat(0xf2f2f2), ux, 1.04, uz, s.g).rotation.y = ry;
      const [gx, gz] = at(s, .05, -.5); cyl(.05, .045, .12, mat(opts.mug || 0xfffaf0), gx, 1.09, gz, s.g);
      if (opts.book) { const [bx, bz] = at(s, .2, .55); box(.2, .03, .28, mat(opts.book), bx, 1.045, bz, s.g).rotation.y = ry; }
      if (opts.plant) { const [px2, pz2] = at(s, -.25, .55); smallPot(px2, 1.03, pz2, .8, s.g, { pot: 0xfff3dc }); }
      if (opts.phones) { const [hx, hz] = at(s, -.05, .58); const h = add(new THREE.Mesh(new THREE.TorusGeometry(.09, .022, 8, 18, Math.PI), mat(0x2b3140)), hx, 1.09, hz, s.g); h.rotation.set(Math.PI / 2, 0, ry); }
      if (opts.who) return sit(opts.who, s, .62, 0, Math.PI, s.g);
      const [cx, cz] = at(s, .72); officeChair(cx, cz, ry + Math.PI, teal, s.g);
    }
    // my desk: two monitors (code + pipelines), mug, plant, headphones
    // hips go .66 above a chair's own seat height; `lift` brings short legs up to the desk
    const LIFT = .16, sit = (who, s, f, side, turn, parent, opts) => { const [x, z] = at(s, f, side), ry = face(s) + turn; officeChair(x, z, ry, teal, parent, LIFT, opts); if (office) stand(parent, who, V3(x, .66 + LIFT, z), ry); };
    { const s = runA[0], ry = face(s), D = new THREE.Group(); DR.add(D);   // colleague 1, pushed back from it all with a game on
      const [mx, mz] = at(s, -.16, -.28); monitor(.75, .42, codeTex(), mx, 1.03, mz, ry - .2, D);
      const [kx, kz] = at(s, .14, -.2); box(.5, .02, .16, mat(0xf2f2f2), kx, 1.04, kz, D).rotation.y = ry;
      const [gx, gz] = at(s, .1, .45); cyl(.05, .045, .12, mat(0xfffaf0), gx, 1.09, gz, D);
      sit('office-phone', s, .98, .22, Math.PI - .75, D, { lean: office ? .5 : 0 }); }
    props(runA[1], { mug: 0xffd23f, book: 0xff8fc2, phones: true });
    { const s = runA[2], ry = face(s) + Math.PI, D = new THREE.Group(); DR.add(D);   // a free desk, used from the outer side
      const [lx, lz] = at(s, -.08); laptop(lx, 1.035, lz, ry, D, 0xb9bfca);
      const [gx, gz] = at(s, -.05, .45); cyl(.05, .045, .13, mat(0x2b3140), gx, 1.1, gz, D);
      const [cx, cz] = at(s, -.72); officeChair(cx, cz, ry + Math.PI, teal, D); }
    props(runB[2], { who: 'office-back', laptop: true, plant: true, mug: 0x2aa7c9 });   // colleague 2, at the corner end
    props(runB[1], { dim: true, shift: .16 });
    { const s = runB[0], ry = face(s), D = new THREE.Group(); DRb.add(D);   // colleague 3, one hand on the mouse
      const [mx, mz] = at(s, -.2, .46); monitor(.75, .42, canvasTex(320, 180, (g, w, h) => { g.fillStyle = '#10151c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) { g.fillStyle = '#26303c'; g.fillRect(12 + i * 76, 12 + k * 18, 68, 13); g.fillStyle = k === 4 && i === 2 ? '#ff7a3c' : '#5fe07a'; g.fillRect(16 + i * 76, 16 + k * 18, 5, 5); } }), mx, 1.03, mz, ry - .25, D);
      const [kx, kz] = at(s, .1, .3); box(.5, .02, .16, mat(0xf2f2f2), kx, 1.04, kz, D).rotation.y = ry;
      const [ux, uz] = at(s, .06, .02); box(.07, .025, .11, mat(0xf2f2f2), ux, 1.04, uz, D).rotation.y = ry;
      const [m2x, m2z] = at(s, -.22, -.33); monitor(.75, .42, codeTex(), m2x, 1.03, m2z, ry + .12, D);
      sit('office-server', s, .56, -.2, Math.PI, D); }

    /* ---------- geodesic dome lounge (front-left) ---------- */
    const dome = new THREE.Group(); dome.position.set(-3.35, 0, -2.2); S.add(dome);
    const ico = new THREE.IcosahedronGeometry(1.35, 1), pa = ico.attributes.position, seen = new Set(), rodM = mat(0xfaf6ec, { roughness: .45 });
    for (let i = 0; i < pa.count; i += 3) for (let e = 0; e < 3; e++) { const a = new THREE.Vector3().fromBufferAttribute(pa, i + e), b = new THREE.Vector3().fromBufferAttribute(pa, i + (e + 1) % 3);
      if (a.y < -.05 || b.y < -.05 || [a, b].some((v) => v.x > 1 && v.z > .3)) continue;   // no struts at the way in, where the seats leave a gap
      const key = [a, b].map(v => v.toArray().map(n => n.toFixed(2)).join(',')).sort().join('|'); if (seen.has(key)) continue; seen.add(key);
      const len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(.5); const rod = add(new THREE.Mesh(new THREE.CylinderGeometry(.034, .034, len, 6), rodM), mid.x, mid.y + .02, mid.z, dome); rod.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); }
    for (let k = 0; k < 7; k++) { const a = Math.PI * .25 + k * .62; const x = Math.cos(a) * 1.02, z = -Math.sin(a) * 1.02;
      box(.6, .36, .42, mat(0xefe4cc), x, .18, z, dome).rotation.y = a + Math.PI / 2; puffy(.66, .16, .48, mat(0x2f8f86, { roughness: .8 }), x, .42, z, dome, .8, .7).rotation.y = a + Math.PI / 2; }
    puffy(.42, .4, .2, mat(0xffd23f, { roughness: 1 }), -.62, .66, -.62, dome, .8, .3).rotation.y = .8; puffy(.42, .4, .2, mat(0xfff3dc, { roughness: 1 }), .1, .66, -.96, dome, .8, .3);
    if (night) lampLight(0xffb85e, 1.3, 4, 0, 1.0, 0, dome); smallPot(0, .52, 0, .75, dome, { pot: 0xfff3dc, plant: bush(.13, 18, { flower: 0xffd23f, flowers: 7 }) });
    cyl(.36, .34, .05, mat(0xd9a468), 0, .5, 0, dome, 32); cyl(.04, .04, .48, blackM(), 0, .25, 0, dome);
    plantPot(-4.5, 4.05, .8, 0xffffff, null, true); plantPot(4.55, 4.1, .85, 0xffffff, null, true); plantPot(4.6, -1.7, .7, 0xffffff, null, false);

    /* ---------- the two walls that only show from inside: front and right ---------- */
    const insideOnly = [];
    if (night) { lampLight(0x9fc8ff, 1.1, 3.4, 2.9, 1.7, 1.2); lampLight(0xffb060, 2.2, 5, 1.6, 2.2, 2.9); }   // screens left on
    else [[3.1, -.9], [2.6, 1.4], [1.0, .2]].forEach(([x, z], i) => S.add(sunPatch([[x + .2, z - 1.0], [x + .2, z + .6], [x - 1.5, z - .2], [x - 1.5, z - 1.8]], 3, 2, 0xffd9a0, [.2, .2, .14][i])));
    let easel;
    {
      const root = _S0;
      const F = new THREE.Group(); F.position.set(0, 0, RZ); F.rotation.y = Math.PI; root.add(F);
      const G = new THREE.Group(); G.position.set(RX, 0, 0); G.rotation.y = -Math.PI / 2; root.add(G); insideOnly.push(F, G);
      box(RX * 2 - .1, WH - .1, .04, mat(0x6aa6a4, { roughness: 1 }), 0, WH / 2 - .05, .02, F).castShadow = false;
      const dark = mat(0x3a3128, { roughness: .6 });
      const text = (g, str, x, y, size, color, weight) => { g.fillStyle = color; g.font = `${weight || 700} ${size}px "JetBrains Mono",ui-monospace,Menlo,monospace`; g.fillText(str, x, y); };

      // a standing whiteboard with the day's to-dos
      const todoT = canvasTex(320, 240, (g, w, h) => { g.fillStyle = '#fbfcfd'; g.fillRect(0, 0, w, h); text(g, 'TO DO', 20, 44, 32, '#2b3140', 800);
        ['ship the release', 'review PRs', 'rotate secrets', 'write the docs', 'coffee'].forEach((t, i) => { const y = 70 + i * 34, done = i < 2; g.strokeStyle = '#2b3140'; g.lineWidth = 3; g.strokeRect(22, y, 20, 20);
          if (done) { g.strokeStyle = '#1f9a4a'; g.beginPath(); g.moveTo(25, y + 10); g.lineTo(32, y + 18); g.lineTo(48, y - 6); g.stroke(); }
          text(g, t, 56, y + 18, 22, done ? '#9aa4ad' : '#2b3140', 600); if (done) { g.fillStyle = '#9aa4ad'; g.fillRect(56, y + 11, t.length * 13, 2); } }); });
      easel = new THREE.Group(); easel.position.set(1.9, 0, .55); easel.rotation.y = 0; F.add(easel);
      box(1.5, 1.1, .05, mat(0xe8e8e6, { roughness: .5 }), 0, 1.65, 0, easel); plane(1.4, 1.0, mat(0xffffff, { map: todoT, roughness: .5 }), 0, 1.65, .03, easel).castShadow = false;
      [-.6, .6].forEach((x) => box(.05, 1.15, .05, dark, x, .575, -.05, easel)); box(1.3, .04, .1, dark, 0, 1.05, .04, easel);
      [-.6, .6].forEach((x) => box(.05, .05, .5, dark, x, .025, 0, easel));
      place(dhakaView(night, RZ * 2, WH, .37), 0, WH / 2, .03, G);
      curtainWall(RZ * 2, G, .03);
      // overhead, only seen from inside: the zigzag lights over the desks
      const C = new THREE.Group(); root.add(C); insideOnly.push(C, overhead);
      const strip = (pts, y) => pts.slice(1).forEach(([x, z], i) => { const [a, b] = pts[i], l = Math.hypot(x - a, z - b), r = -Math.atan2(z - b, x - a); const hous = box(l + .08, .1, .13, mat(0xf4f4f2), (x + a) / 2, y + .055, (z + b) / 2, C); hous.rotation.y = r; hous.castShadow = false; const e = box(l + .06, .012, .09, ledM, (x + a) / 2, y, (z + b) / 2, C); e.rotation.y = r; e.castShadow = false; });
      strip([[-1.2, 3.9], [.1, 3.2], [1.4, 3.8], [2.6, 3.0], [3.3, 1.7], [2.7, .5], [3.4, -.8]], 3.55); strip([[-1.4, 2.6], [-.2, 1.8], [1.0, 2.3], [1.9, 1.2]], 3.55);
    }

    return {
      animate: (t, dt) => {
        if (!flight.on) { if (t < flight.next) return; Object.assign(flight, { on: true, dir: Math.random() < .5 ? 1 : -1 }); jet.position.set(-flight.dir * (GW / 2 + .8), rnd(2.8, 3.5), .015); jet.scale.x = flight.dir; jet.visible = true; hall.userData.cue?.('plane'); }
        jet.position.x += flight.dir * dt * .35; jet.position.y += dt * .015;
        strobe.visible = !night || Math.floor(t * 1.5) % 2 === 0;
        if (Math.abs(jet.position.x) > GW / 2 + .9) { flight.on = jet.visible = false; flight.next = t + rnd(30, 70); } },
      palette: { wall: ['#f4efe6'], cap: 0xf4ede0, glass: ['back', 'right'], gap: .07 }, eye: V3(-.6, 1.6, .5),
      corners: [V3(-4.45, 2.2, -3.95), V3(4.5, 2.3, -2.0), V3(4.45, 2.2, 3.95), V3(-4.45, 2.85, 4.1)],   // clear of the pillar and of heads
      hide: ['front', 'right', 'ceiling'], hideObjs: insideOnly,
      items: [
        { kind: 'card', title: 'One platform, many products', text: 'Galaxy is the shared platform behind the B2B products: sign-in, users, onboarding, orders and billing are built once and every product plugs in.', sound: 'whoosh', at: V3(-4.85, 1.95, 2.5) },
        { kind: 'card', title: 'The laptop at the pillar', text: 'Her part of Galaxy: the IAM service behind SSO for 900+ enterprise users. OAuth 2.0, 2FA and RBAC, in Spring Boot.', sound: 'clack', at: world(spot0, 0, 1.52, .56) },
        { kind: 'card', title: 'The lanyard', text: 'Reddot Digital, intern, 2023. Vivasoft, Software Engineer, 2024. Grameenphone, Lead Solution DevOps, since Sep 2024.', sound: 'beep', at: world(spot0, -.31, 1.47, .72) },
        { kind: 'card', title: 'The whiteboard', text: 'The DevOps half of the job: CI/CD pipelines, faster container builds and staging deploys.', sound: 'squeak', at: world(easel, 0, 1.65, .2) },
        ...awards.map(([title, date, gist], i) => ({ kind: 'found', tag: date, title, text: `Spot Award for: ${gist}.`, sound: 'cheer', at: trophyAt[i], fov: 24 })),
      ] };
  }

  /* ================= CAM 02 · IUT (research and university projects) ================= */
  function iutLab() {
    const benchTop = mat(0xe6bd86, { roughness: .5 }), steel = steelM(), black = blackM();
    const terracotta = mat(0xc4673f, { roughness: .8 }), cream = mat(0xf3e6d0, { roughness: .8 });
    const paperM = mat(0xfbfaf5, { roughness: .9 });
    function bench(w, d, x, z, ry, parent) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry || 0; (parent || S).add(g);
      box(w, .07, d, benchTop, 0, 1.0, 0, g); box(w - .1, .5, .04, mat(0xfaf0dc), 0, .7, -d / 2 + .05, g);
      [[-w / 2 + .08, -d / 2 + .08], [w / 2 - .08, -d / 2 + .08], [-w / 2 + .08, d / 2 - .08], [w / 2 - .08, d / 2 - .08]].forEach(([lx, lz]) => box(.06, 1.0, .06, steel, lx, .5, lz, g));
      box(w - .2, .04, d - .2, mat(0xf3dfbe), 0, .25, 0, g); return g; }   // lower shelf
    const chair = (x, z, ry) => officeChair(x, z, ry, 0xffd23f, null, 0, { frame: 0x4a5262, back: 0x3a4356 });
    // desk clutter: keyboard + mouse in front of a screen (local coords of a bench group, top at y = 1.035)
    function kbd(x, z, parent) { box(.62, .025, .2, mat(0x2b3140), x, 1.05, z, parent); box(.58, .01, .16, mat(0x4a5262), x, 1.066, z, parent); const m = box(.07, .03, .11, mat(0xe8e8ee), x + .45, 1.05, z, parent); return m; }
    function mug(x, z, c, parent) { cyl(.055, .05, .12, mat(c), x, 1.095, z, parent); const h = add(new THREE.Mesh(new THREE.TorusGeometry(.035, .01, 6, 12), mat(c)), x + .065, 1.1, z, parent); h.rotation.y = Math.PI / 2; }
    function papers(x, z, n, parent) { for (let i = 0; i < n; i++) box(.28, .006, .38, paperM, x, 1.04 + i * .007, z, parent); }   // neat, squared stack
    function notebook(x, z, c, parent) { box(.26, .03, .34, mat(c), x, 1.05, z, parent); }

    /* ---------- back wall: three pointed-arch openings onto campus ---------- */
    const iut = new THREE.Group(); iut.position.set(.2, 0, -RZ + .02); S.add(iut);
    const AW = .55, AH = 1.25, AY = 1.08;
    [-1.4, 0, 1.4].forEach(x => {
      archFrame(AW, AH, .12, terracotta, x, AY, .008, iut);
      box(.05, AH + AW * 1.4, .04, mat(0xfffaf0), x, AY + (AH + AW * 1.4) / 2, -.1, iut);                    // mullion
      box(AW * 2, .04, .04, mat(0xfffaf0), x, AY + AH * .62, -.1, iut); });
    box(4.6, .1, .42, cream, 0, AY - .05, .21, iut);                                                           // deep sill
    // perforated brick (jali) panel under the sill
    const jaliT = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#b3563a'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a2214';
      for (let y = 8; y < h - 6; y += 14) for (let x = (y / 14 % 2) * 8 + 4; x < w - 6; x += 16) { g.beginPath(); g.moveTo(x, y + 5); g.lineTo(x + 4, y); g.lineTo(x + 8, y + 5); g.lineTo(x + 4, y + 10); g.fill(); } }, [3, 1]);
    plane(4.3, .7, mat(0xffffff, { map: jaliT, roughness: .9 }), 0, .55, .01, iut).castShadow = false;
    box(4.4, .05, .06, terracotta, 0, .18, .03, iut);
    for (let i = 0; i < 6; i++) { const p = new THREE.Group(); p.position.set(-1.9 + i * .76, AY, .22); iut.add(p); cyl(.1, .08, .16, mat(0xd9693f), 0, .08, 0, p);
      place(bush(.115, 18, i % 2 ? { flower: [0xff8fc2, 0xffd23f, 0xffffff][(i - 1) / 2], flowers: 7 } : {}), 0, .14, 0, p); }
    lampLight(night ? 0x7f9cff : 0xdfeaff, night ? .5 : .5, 5, .2, 2.2, -3.2);
    // wall lamps: a rainy day wants them on as well
    const sconce = (x, y, z, ry) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; S.add(g); box(.12, .26, .04, mat(0x6a4a30), 0, 0, .02, g); cyl(.012, .012, .16, mat(0xd9a531, { metalness: .5 }), 0, .02, .1, g, 8).rotation.x = Math.PI / 2;
      lathe([[.05, .16], [.09, .1], [.13, -.02], [.14, -.08]], mat(0xffe3a8, { side: THREE.DoubleSide, emissive: 0xffa040, emissiveIntensity: night ? .75 : .4 }), 0, .02, .2, g, 20).castShadow = false; halo(night ? 1.5 : .9, 0xffb45e, night ? .6 : .3, 0, 0, .24, g); lampLight(0xffb060, night ? 2.6 : .4, 6, 0, -.15, .6, g); };
    sconce(-RX + .02, 2.95, 2.1, Math.PI / 2); sconce(-1.75, 3.05, -RZ + .02, 0); sconce(2.45, 3.05, -RZ + .02, 0);
    if (night) { lampLight(0xa8d0ff, 1.2, 3.8, -1.9, 1.8, 3.2); lampLight(0xffb060, 2, 5.5, 2.6, 2.4, 1.6); }

    // terracotta string course
    box(RX * 2, .08, .06, terracotta, 0, 3.45, -RZ + .04); box(.06, .08, RZ * 2, terracotta, -RX + .04, 3.45, 0);

    /* ---------- stego station (back-left): bench, two screens, Best Paper + research poster ---------- */
    const steg = new THREE.Group(); S.add(steg);
    const paper = new THREE.Group(); paper.position.set(-RX + .04, 0, 0); paper.rotation.y = Math.PI / 2; S.add(paper);
    const photo = url => { const t = new THREE.TextureLoader().load(url); t.anisotropy = 8; return t; };
    box(1.14, .84, .05, mat(0xd9a531, { metalness: .4, roughness: .35 }), -1.0, 2.5, .03, paper); plane(1.04, .74, new THREE.MeshBasicMaterial({ map: photo('/vault/best-paper.webp') }), -1.0, 2.5, .06, paper).castShadow = false;
    const posterT = canvasTex(300, 400, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b3140'; g.fillRect(0, 0, w, 96); g.fillStyle = '#ffd23f'; g.font = '800 17px Arial'; g.textAlign = 'left';
      ['A Degradation-Aware', 'Framework for Robust HiNet:', 'Enhancing Invertible Neural', 'Network-Based Steganography'].forEach((t, i) => g.fillText(t, 14, 24 + i * 21));
      g.translate(0, 96); g.scale(1, (h - 96) / (h - 54)); g.translate(0, -54);
      const img = (x, y, c1, c2) => { g.fillStyle = c1; g.fillRect(x, y, 70, 56); g.fillStyle = c2; g.beginPath(); g.ellipse(x + 35, y + 56, 40, 20, 0, Math.PI, 0); g.fill(); };
      img(20, 80, '#8fd6ff', '#7cc45a'); img(20, 160, '#ffd6e6', '#ff8fc2'); g.fillStyle = '#2b3140'; g.font = '800 26px Arial'; g.fillText('+', 46, 154);
      g.fillStyle = '#e8eefa'; g.fillRect(118, 110, 64, 90); g.strokeStyle = '#3f7be0'; g.lineWidth = 3; g.strokeRect(118, 110, 64, 90); g.fillStyle = '#3f7be0'; g.font = '800 14px Arial'; g.fillText('INN', 135, 160);
      img(208, 125, '#8fd6ff', '#7cc45a'); g.fillStyle = '#2b3140'; g.font = '700 12px Arial'; g.fillText('stego', 225, 200); g.fillText('cover', 36, 150); g.fillText('secret', 34, 230);
      g.strokeStyle = '#2b3140'; g.lineWidth = 2; g.beginPath(); g.moveTo(94, 130); g.lineTo(116, 140); g.moveTo(94, 190); g.lineTo(116, 175); g.moveTo(184, 155); g.lineTo(206, 155); g.stroke();
      g.fillStyle = '#c9d2df'; for (let y = 260; y < 380; y += 16) g.fillRect(18, y, rnd(160, 264), 7); g.fillStyle = '#d9a531'; g.beginPath(); g.arc(255, 355, 22, 0, 7); g.fill(); });
    box(.9, 1.2, .03, mat(0xffffff), .45, 2.5, .02, paper); plane(.83, 1.12, mat(0xffffff, { map: posterT }), .45, 2.5, .04, paper).castShadow = false;
    const sb = bench(2.5, .85, -3.55, -RZ + .5, 0, steg);
    const land = (g, w, h, noisy) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fd6ff'); gr.addColorStop(1, '#fff0c4'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#7cc45a'; g.beginPath(); g.ellipse(w * .3, h, w * .55, h * .35, 0, 0, 7); g.fill(); g.fillStyle = '#5fae4a'; g.beginPath(); g.ellipse(w * .8, h, w * .45, h * .3, 0, 0, 7); g.fill();
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(w * .78, h * .25, h * .1, 0, 7); g.fill();
      if (noisy) for (let i = 0; i < 2500; i++) { g.fillStyle = `rgba(${Math.random() * 255 | 0},${Math.random() * 255 | 0},${Math.random() * 255 | 0},.12)`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
    const coverT = canvasTex(320, 180, (g, w, h) => { land(g, w, h, false); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, 90, 22); g.fillStyle = '#fff'; g.font = '800 13px Arial'; g.fillText('COVER', 8, 16); });
    const stegoT = canvasTex(320, 180, (g, w, h) => { land(g, w, h, true); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, 200, 22); g.fillStyle = '#fff'; g.font = '800 13px Arial'; g.fillText('STEGO · noise + blur', 8, 16);
      g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(w - 96, h - 30, 88, 22); g.fillStyle = '#7ad37a'; g.font = '800 12px monospace'; g.fillText('SECRET ✓', w - 90, h - 14); });
    monitor(1.0, .56, coverT, -.55, 1.035, -.15, .12, sb); monitor(1.0, .56, stegoT, .55, 1.035, -.15, -.12, sb);
    kbd(-.15, .2, sb); mug(.95, .15, 0xffd23f, sb); papers(-1.0, .15, 4, sb); notebook(.7, .25, 0x3f7be0, sb);
    box(.16, .05, .1, mat(0x20242c), -1.05, 1.06, -.25, sb);                                                   // external drive
    box(.3, .2, .25, mat(0x5a6273), .9, .37, 0, sb);                                                          // drive enclosure on the lower shelf
    chair(-3.5, -2.85, Math.PI);

    /* ---------- gaming-style PC towers: a glass side panel showing RGB graphics cards ---------- */
    const fans = [], rgb = [];
    const glow = () => rgbM[rgb.length % 6], rgbM = [0, 1, 2, 3, 4, 5].map(() => new THREE.MeshBasicMaterial({ color: 0x7ad3ff }));   // six shared lights, so the hue still runs along the case
    function pcTower(x, z, parent) {
      const W = .26, D = .5, H = .5, g = new THREE.Group(); g.position.set(x, 1.035, z); g.rotation.y = -Math.PI / 2; g.scale.setScalar(1.3); parent.add(g);   // the glass side faces the room
      const shell = mat(0x15181f, { roughness: .45 }), boardM = mat(0x232733, { roughness: .6 });
      box(.02, H, D, shell, -W / 2 + .01, H / 2, 0, g); box(W, .02, D, shell, 0, H - .01, 0, g); box(W, .02, D, shell, 0, .01, 0, g);
      box(W, H, .02, shell, 0, H / 2, -D / 2 + .01, g); box(W, H, .02, shell, 0, H / 2, D / 2 - .01, g);
      box(.01, H - .04, D - .04, new THREE.MeshStandardMaterial({ color: 0x9fbdd0, transparent: true, opacity: .14, roughness: .05, depthWrite: false }), W / 2 - .005, H / 2, 0, g).castShadow = false;
      box(.012, H - .12, D - .1, boardM, -W / 2 + .04, H / 2 + .02, 0, g);                                           // motherboard
      box(.1, .09, .1, mat(0x3a4150, { metalness: .5, roughness: .4 }), -W / 2 + .06, H - .16, -.12, g);              // CPU cooler
      const fan = (fx, fy, fz, r) => { const f = new THREE.Group(); f.position.set(fx, fy, fz); f.rotation.y = Math.PI / 2; g.add(f);
        const ring = new THREE.Mesh(new THREE.TorusGeometry(r, r * .2, 6, 22), glow()); ring.castShadow = false; f.add(ring); rgb.push(ring);
        for (let k = 0; k < 7; k++) { const blade = new THREE.Mesh(new THREE.BoxGeometry(r * .32, r * .85, .004), mat(0x2a2f3a)); blade.rotation.z = k * Math.PI * 2 / 7; blade.translateY(r * .45); f.add(blade); }
        fans.push(f); live(f); };
      // the graphics card: a long slab lying across the case, two glowing fans facing the glass
      box(.1, .05, .34, mat(0x20242c, { metalness: .4, roughness: .35 }), -W / 2 + .08, .22, .02, g);
      box(.1, .012, .34, glow(), -W / 2 + .08, .2475, .02, g).castShadow = false; rgb.push(g.children[g.children.length - 1]);                                  // lit edge
      fan(-W / 2 + .136, .22, -.08, .065); fan(-W / 2 + .136, .22, .1, .065);
      fan(-W / 2 + .105, H - .16, .18, .05);                                                                        // case fan behind
      const edge = box(.012, H - .1, .012, glow(), W / 2 - .02, H / 2, -D / 2 + .03, g); edge.castShadow = false; rgb.push(edge);   // light strip down the front edge
      for (let r = 0; r < 2; r++) { box(.012, .12, .012, mat(0x20242c), -W / 2 + .06, H - .16, .02 + r * .035, g); const strip = box(.012, .012, .012, glow(), -W / 2 + .06, H - .095, .02 + r * .035, g); strip.castShadow = false; rgb.push(strip); }   // RAM
      return g; }

    /* ---------- centre island: Eureka + Shobdosharothi ---------- */
    const island = bench(4.8, 1.0, -1.85, 3.95, Math.PI);
    const flow = (g, w, h, rows) => { g.fillStyle = '#10131a'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 3;
      rows.forEach(([x, y, bw, bh, fill, label, tc]) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, bw, bh, 8); g.fill(); g.fillStyle = tc || '#10131a'; g.font = '800 14px Arial';
        label.split('\n').forEach((l, i, a) => g.fillText(l, x + bw / 2, y + bh / 2 + (i - (a.length - 1) / 2) * 16)); }); };
    const arrow = (g, x1, y1, x2, y2) => { g.strokeStyle = '#8b93a7'; g.lineWidth = 3; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      const a = Math.atan2(y2 - y1, x2 - x1); g.fillStyle = '#8b93a7'; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x2 - 10 * Math.cos(a - .5), y2 - 10 * Math.sin(a - .5)); g.lineTo(x2 - 10 * Math.cos(a + .5), y2 - 10 * Math.sin(a + .5)); g.fill(); };
    const ragT = canvasTex(480, 180, (g, w, h) => { flow(g, w, h, [[10, 20, 100, 44, '#8fd6ff', 'question'], [190, 20, 100, 44, '#c9a6ff', 'embed +\nretrieve'], [370, 20, 100, 44, '#ffd23f', 'textbook\nchunks'],
        [370, 116, 100, 44, '#ff8fc2', 'Gemma\n(fine-tuned)'], [190, 116, 100, 44, '#9be6a8', 'grounded\nanswer'], [10, 116, 100, 44, '#2b3140', 'app', '#fff']]);
      arrow(g, 114, 42, 186, 42); arrow(g, 294, 42, 366, 42); arrow(g, 420, 68, 420, 112); arrow(g, 366, 138, 294, 138); arrow(g, 186, 138, 114, 138); });
    const cadT = canvasTex(480, 180, (g, w, h) => { flow(g, w, h, [[10, 62, 84, 56, '#8fd6ff', 'speech\nclip'], [120, 62, 84, 56, '#c9a6ff', 'audio\nfeatures'],
        [240, 14, 86, 30, '#ffd23f', 'MLP'], [240, 54, 86, 30, '#ffd23f', 'CNN'], [240, 94, 86, 30, '#ffd23f', 'LSTM'], [240, 134, 86, 30, '#ffd23f', 'CNN-LSTM'], [356, 62, 114, 56, '#ff8fc2', 'emotion\n(75% best)']]);
      arrow(g, 98, 90, 116, 90); [29, 69, 109, 149].forEach(y => { arrow(g, 208, 90, 236, y); arrow(g, 330, y, 352, 90); }); });
    const eureka = new THREE.Group(); island.add(eureka); monitor(1.55, .66, ragT, -1.3, 1.035, -.15, .06, eureka);
    const shobdo = new THREE.Group(); island.add(shobdo); monitor(1.55, .66, cadT, 1.0, 1.035, -.15, -.06, shobdo);
    kbd(-1.45, .25, eureka); kbd(.85, .25, shobdo);
    mug(-2.0, .1, 0xff8fc2, eureka); notebook(.45, .3, 0xffd23f, island); papers(.5, -.28, 3, island);
    pcTower(-.2, -.1, island); pcTower(2.12, -.1, island);
    // headphones + desk mic on the Shobdo side
    const hp = new THREE.Group(); hp.position.set(1.55, 1.04, .05); shobdo.add(hp);
    const band = add(new THREE.Mesh(new THREE.TorusGeometry(.12, .022, 8, 20, Math.PI), mat(0xff8fc2)), 0, .02, 0, hp); band.rotation.x = -Math.PI / 2;
    [-.12, .12].forEach(x => cyl(.06, .06, .05, mat(0xff8fc2), x, .025, 0, hp));
    cyl(.06, .07, .03, black, 1.6, 1.05, .32, shobdo); cyl(.012, .012, .26, black, 1.6, 1.18, .32, shobdo); cyl(.035, .035, .11, steel, 1.6, 1.34, .32, shobdo);
    chair(-.55, 2.95, -.08); chair(-2.85, 2.95, .08);

    /* ---------- training terminal (right, beside the racks' cable run) ---------- */
    const term = bench(2.8, .85, 2.9, 4.05, Math.PI);
    const lossT = canvasTex(320, 180, (g, w, h) => { g.fillStyle = '#10131a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 13px Arial'; g.fillText('TRAINING · GPU 0–7', 10, 18);
      g.strokeStyle = '#3a4252'; g.lineWidth = 1; for (let y = 40; y < h - 10; y += 30) { g.beginPath(); g.moveTo(30, y); g.lineTo(w - 10, y); g.stroke(); }
      g.strokeStyle = '#ffd23f'; g.lineWidth = 3; g.beginPath(); for (let x = 30; x < w - 10; x++) { const y = 40 + 110 * Math.exp(-(x - 30) / 70) + Math.sin(x * .4) * 3; x === 30 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
      g.strokeStyle = '#7ad3ff'; g.beginPath(); for (let x = 30; x < w - 10; x++) { const y = 55 + 100 * Math.exp(-(x - 30) / 90) + Math.sin(x * .3) * 4; x === 30 ? g.moveTo(x, y) : g.lineTo(x, y); } g.stroke();
      g.fillStyle = '#ffd23f'; g.font = '700 11px monospace'; g.fillText('train', w - 60, 34); g.fillStyle = '#7ad3ff'; g.fillText('val', w - 60, 48); });
    const nvT = canvasTex(320, 180, (g, w, h) => { g.fillStyle = '#10131a'; g.fillRect(0, 0, w, h); g.font = '12px monospace';
      for (let i = 0; i < 8; i++) { g.fillStyle = '#c9d2df'; g.fillText('GPU' + i, 10, 22 + i * 19); g.fillStyle = '#2b3140'; g.fillRect(60, 12 + i * 19, 240, 12); g.fillStyle = i % 3 ? '#5fe07a' : '#ffd23f'; g.fillRect(60, 12 + i * 19, 150 + (i * 37) % 85, 12); } });
    monitor(.9, .5, lossT, -.75, 1.035, -.15, .1, term); monitor(.9, .5, nvT, .2, 1.035, -.15, -.1, term);
    pcTower(1.1, -.1, term);
    kbd(-.1, .2, term); mug(.75, .2, 0x3f7be0, term); box(.34, .02, .24, mat(0xb0b6c2, { metalness: .5, roughness: .3 }), .5, 1.045, .22, term);   // closed laptop
    chair(3.0, 3.1, 0);
    // wall clock
    const clk = new THREE.Group(); clk.position.set(-RX + .05, 3.0, 3.15); clk.rotation.y = Math.PI / 2; S.add(clk);
    const ct = canvasTex(128, 128, g => { g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = '#20242c'; g.lineWidth = 6; g.stroke();
      g.fillStyle = '#20242c'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.fillRect(64 + Math.cos(a) * 48 - 2, 64 + Math.sin(a) * 48 - 2, 4, 4); }
      g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 30); g.moveTo(64, 64); g.lineTo(88, 72); g.stroke(); });
    const cface = cyl(.26, .26, .05, mat(0xffffff, { map: ct }), 0, 0, .025, clk); cface.rotation.x = Math.PI / 2; cface.material.map.center.set(.5, .5);

    /* ---------- left wall: whiteboard + printer cabinet (back), corkboard (middle) ---------- */
    const wb = new THREE.Group(); wb.position.set(-RX + .04, 0, -2.5); wb.rotation.y = Math.PI / 2; S.add(wb);
    box(2.62, 1.19, .05, mat(0xd8dce4), 0, 2.45, 0, wb); plane(2.5, 1.07, new THREE.MeshBasicMaterial({ map: photo('/vault/flow.webp') }), 0, 2.45, .03, wb).castShadow = false;
    box(2.4, .05, .1, mat(0xd8dce4), 0, 1.83, .05, wb); [[-.6, 0xe8463a], [-.45, 0x3f7be0], [-.3, 0x2f9a4a]].forEach(([x, c]) => { const mk = cyl(.012, .012, .12, mat(c), x, 1.87, .06, wb); mk.rotation.z = Math.PI / 2; });
    // printer on a low steel cabinet beneath the whiteboard
    const cab = new THREE.Group(); cab.position.set(-RX + .38, 0, -2.3); S.add(cab);
    box(.7, .85, 1.5, mat(0xe6e9ee), 0, .43, 0, cab); [-.4, .4].forEach(z => box(.02, .7, .65, mat(0xd2d7de), .36, .43, z, cab)); [-.4, .4].forEach(z => box(.02, .04, .2, steel, .38, .6, z, cab));
    box(.55, .3, .55, mat(0xf2f3f5), 0, 1.0, -.25, cab); box(.45, .04, .3, mat(0x3a3f4a), .05, 1.17, -.25, cab); box(.32, .01, .22, paperM, .2, 1.03, -.25, cab);
    box(.4, .2, .3, mat(0xffffff), 0, .95, .45, cab);                                                       // ream of paper
    for (let i = 0; i < 4; i++) box(.06, .26, .22, mat(['#e8463a', '#3f7be0', '#ffd23f', '#2f9a4a'][i]), -.15 + i * .08, .98, .05, cab);   // binders

    const projT = canvasTex(720, 420, (g, w, h) => { g.fillStyle = '#d9a46a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { g.fillStyle = 'rgba(120,70,30,.3)'; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); }
      const tints = ['#fff6c8', '#ffe0ec', '#d8f0ff', '#e6ffd8', '#fff'];
      g.strokeStyle = '#d4202a'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 9; i++) { const x = 90 + (i % 5) * 138, y = 60 + Math.floor(i / 5) * 175; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      const fit = (txt, w, size, weight, min = 8) => { let fs = size; for (; fs > min; fs--) { g.font = `${weight} ${fs}px Arial`; if (g.measureText(txt).width <= w) break; } return fs; };
      const wrap = (txt, w) => { const lines = []; let cur = ''; txt.split(' ').forEach(word => { const next = cur ? `${cur} ${word}` : word; if (cur && g.measureText(next).width > w) { lines.push(cur); cur = word; } else cur = next; }); lines.push(cur); return lines; };
      corkboard.forEach(({ name, kind, course, tech }, i) => {
        const x = 30 + (i % 5) * 138, y = 60 + Math.floor(i / 5) * 175;
        g.save(); g.translate(x + 60, y + 70); g.rotate(rnd(-.05, .05)); g.textAlign = 'center'; g.textBaseline = 'alphabetic';
        g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(-56, -66, 120, 140); g.fillStyle = tints[i % 5]; g.fillRect(-60, -70, 120, 140);
        g.fillStyle = '#e8343c'; g.beginPath(); g.arc(0, -62, 6, 0, 7); g.fill();
        g.fillStyle = '#3a2a1a'; fit(name, 104, 13, 800); g.fillText(name, 0, -42);
        let ks = 12, kl; for (; ; ks--) { g.font = `${ks}px Arial`; kl = wrap(kind, 104); if (kl.length < 3 || ks <= 9) break; } kl.forEach((l, k) => g.fillText(l, 0, -20 - (kl.length - 1) * 6.5 + k * 13));
        g.font = 'italic 11px Arial'; g.fillStyle = '#6a5440'; g.fillText(course, 0, 4);
        g.fillStyle = ['#ffd23f', '#7cc45a', '#4d9cf0', '#ff8fc2'][i % 4]; g.fillRect(-46, 16, 92, 44);
        const lines = tech.split(', '); g.fillStyle = '#3a2a1a'; const fs = Math.min(...lines.map(l => fit(l, 84, 13, 800))); g.font = `800 ${fs}px Arial`;
        lines.forEach((l, k) => g.fillText(l, 0, 38 + (k - (lines.length - 1) / 2) * 15 + fs / 3));
        g.restore();
      }); });
    const proj = new THREE.Group(); proj.position.set(0, 0, RZ - .04); proj.rotation.y = Math.PI; S.add(proj);
    box(3.1, 1.85, .06, mat(0x9a6a3a), 0, 2.95, 0, proj); plane(2.98, 1.73, mat(0xffffff, { map: projT, roughness: .95 }), 0, 2.95, .035, proj).castShadow = false;
    // one sparkle per pinned card, found from the grid they were drawn on
    const corkCards = corkboard.map(({ name, github }, i) =>
      ({ title: name, link: github, fov: 22, at: world(proj, ((30 + (i % 5) * 138 + 60) / 720 - .5) * 2.98, 2.95 + (.5 - (60 + Math.floor(i / 5) * 175 + 70) / 420) * 1.73, .12) }));


    /* ---------- back-right corner: the coursework bookshelf ---------- */
    const courses = [
      ['AI · VISION', [['Artificial Intelligence', 'A+', 3], ['Machine Learning', 'B+', 3], ['Pattern Recognition', 'A+', 3], ['Digital Image Processing', 'A-', 3], ['Computer Graphics and Multimedia Systems', 'A+', 3]]],
      ['SOFTWARE', [['Software Engineering and Object Oriented Design', 'A+', 3], ['Object Oriented Programming', 'A', 3], ['Mobile Application Development', 'A+', 3], ['System Analysis and Design', 'A-', 2], ['Human Computer Interaction', 'A+', 3]]],
      ['SYSTEMS', [['Operating Systems', 'A', 3], ['Computer Networks', 'A-', 3], ['Wireless Networks', 'A+', 2], ['Parallel and Distributed Systems', 'A+', 3], ['Systems Programming', 'A', 3], ['Cryptography and Network Security', 'A', 3], ['Computer Organization and Architecture', 'A-', 3]]],
      ['THEORY', [['Data Structures', 'A-', 3], ['Algorithms', 'A-', 3], ['Algorithm Engineering', 'A', 2], ['Theory of Computing', 'A+', 3], ['Compiler Design', 'A-', 3], ['Discrete Mathematics', 'A+', 3], ['Database Management Systems', 'A-', 3]]]];
    const shelf = new THREE.Group(); shelf.position.set(3.75, 0, -RZ + .24); S.add(shelf);
    const wood = mat(0xb88655, { roughness: .8 });
    box(.06, 3.0, .44, wood, -1.0, 1.5, 0, shelf); box(.06, 3.0, .44, wood, 1.0, 1.5, 0, shelf); box(2.06, 3.0, .03, mat(0x8a6238), 0, 1.5, -.2, shelf);
    const rowHue = [['#c45fd6', '#7b5bd6', '#ff8fc2'], ['#3f7be0', '#2bb3a6', '#4d9cf0'], ['#e8463a', '#ff9a3c', '#d9693f'], ['#2f9a4a', '#ffd23f', '#7cc45a']];
    courses.forEach(([label, books], row) => {
      const y0 = .1 + row * .74;
      box(2.06, .1, .44, wood, 0, y0 - .05, 0, shelf);
      const lt = canvasTex(256, 24, (g, w, hh) => { g.fillStyle = '#20242c'; g.fillRect(0, 0, w, hh); g.fillStyle = '#ffd23f'; g.font = '800 17px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(label, w / 2, hh / 2 + 1); });
      plane(.8, .075, mat(0xffffff, { map: lt }), 0, y0 - .05, .222, shelf).castShadow = false;
      let x = -.93;
      books.forEach(([name, grade, credits], col) => { const bw = .03 + credits * .07 + (col * 7 % 3) * .01, h = .5 + ((col * 7 + row) % 5) * .025, c = rowHue[row][col % 3];
        const t = canvasTex(Math.round(bw * 400), Math.round(h * 400), (g, w, hh) => { g.fillStyle = c; g.fillRect(0, 0, w, hh); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, w, 8); g.fillRect(0, hh - 8, w, 8);
          g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, 28, 18, 0, 7); g.fill(); g.fillStyle = '#2b3140'; g.font = '800 17px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(grade, w / 2, 29);
          g.font = '800 12px Arial'; const max = hh - 64 - 8, lines = []; let cur = '';
          name.split(' ').forEach(wd => { const tryLine = cur ? cur + ' ' + wd : wd; if (cur && g.measureText(tryLine).width > max) { lines.push(cur); cur = wd; } else cur = tryLine; }); lines.push(cur);
          g.fillStyle = c === '#ffd23f' || c === '#7cc45a' ? '#2b3140' : '#fff'; g.textAlign = 'left'; g.save(); g.translate(w / 2, 64); g.rotate(Math.PI / 2);
          lines.forEach((l, i) => g.fillText(l, 0, (i - (lines.length - 1) / 2) * 15)); g.restore(); });
        const cx = x + bw / 2; x += bw + .012;
        box(bw - .01, h, .3, mat(c), cx, y0 + h / 2, .02, shelf); plane(bw - .01, h, mat(0xffffff, { map: t }), cx, y0 + h / 2, .172, shelf).castShadow = false; }); });
    box(2.06, .1, .44, wood, 0, 3.0, 0, shelf);
    /* ---------- plants ---------- */
    plantPot(-4.55, 2.35, .8, 0xffffff, null, true);
    plantPot(1.25, -3.55, .7, 0xffffff, null, true);
    plantPot(-2.05, -3.95, .62, 0xd9693f);
    // one of the campus cats, asleep on the sill
    { const c = new THREE.Group(); c.position.set(1.62, 1.08, -RZ + .27); c.rotation.y = .25; S.add(c); const f = mat(0xf0a050, { roughness: 1 }), w = mat(0xfff4e0, { roughness: 1 }), k = mat(0x4a3024); puffy(.44, .2, .27, f, 0, .09, 0, c, .1, .5); ball(.095, f, -.17, .12, .07, c).scale.set(1.1, .9, 1); ball(.05, w, -.185, .1, .14, c).scale.set(1.1, .7, .6); [-.05, .05].forEach((o) => { const e = add(new THREE.Mesh(new THREE.ConeGeometry(.032, .06, 4), f), -.17 + o, .215, .06, c); e.rotation.z = -o * 5; box(.028, .005, .005, k, -.17 + o * .75, .13, .163, c); });
      const tail = new THREE.CatmullRomCurve3([V3(.2, .05, -.02), V3(.24, .04, .1), V3(.1, .035, .17), V3(-.05, .035, .16)]); add(new THREE.Mesh(new THREE.TubeGeometry(tail, 16, .027, 7), f), 0, 0, 0, c); [-.04, .04, .1].forEach((x) => box(.02, .012, .16, mat(0xd07a34), x, .182 - Math.abs(x) * .1, 0, c)); }


    /* ---------- the two walls that only show from inside: right (campus windows) and front (projects) ---------- */
    const G = new THREE.Group(); G.position.set(RX, 0, 0); G.rotation.y = -Math.PI / 2; S.add(G);
    [-1.5, .9].forEach(x => {
      archFrame(AW, AH, .12, terracotta, x, AY, .008, G);
      box(.05, AH + AW * 1.4, .04, mat(0xfffaf0), x, AY + (AH + AW * 1.4) / 2, -.1, G); box(AW * 2, .04, .04, mat(0xfffaf0), x, AY + AH * .62, -.1, G);
      box(1.5, .1, .42, cream, x, AY - .05, .21, G); });
    box(1.14, .84, .05, mat(0xd9a531, { metalness: .4, roughness: .35 }), -3.35, 2.5, .03, G); plane(1.04, .74, new THREE.MeshBasicMaterial({ map: photo('/vault/degree.webp') }), -3.35, 2.5, .06, G).castShadow = false;
    // the rainy campus: a painted view behind each wall's openings
    place(campusView(night, 4.6, 2.7), .2, 2.2, -RZ - .26); place(campusView(night, 4.2, 2.7, .21), -.3, 2.2, -.26, G);
    if (!night) lampLight(0xffe6c4, 1.1, 5, .2, 2.0, 1.3);
    // by day the thesis team is here, talking it through; at night the lab is empty
    if (!night) { stand(S, 'supervisor', V3(-2.35, 0, -.75), .82); stand(S, 'mate-a', V3(-2.5, 0, .75), 1.05); stand(S, 'mate-b', V3(-1.2, 0, -1.6), .5); }

    return {
      palette: { brick: true, tile: true, wall: [], sun: .74, hemi: .34, band: 0xf3e6d0, cap: 0xe8d3bc,
        holes: { back: { xs: [-1.2, .2, 1.6], w: AW, hs: AH, y: AY }, right: { xs: [-1.5, .9], w: AW, hs: AH, y: AY } } }, eye: V3(1.6, 1.6, -.7),
      hide: ['front', 'right', 'ceiling'], hideObjs: [proj, G],
      animate: (t, dt) => { fans.forEach((f, i) => f.rotation.z -= dt * (8 + (i % 3))); const hue = (t * .08) % 1; rgbM.forEach((m, i) => m.color.setHSL((hue + i * .07) % 1, .85, .62)); },
      items: [
        { title: 'The thesis poster', link: links.springer, fov: 24, at: V3(-RX + .1, 2.5, -.45) },
        { link: '/certificates/best-paper-sci-2026.jpg', title: 'The best paper award', fov: 24, at: V3(-RX + .1, 2.5, 1.0) },
        { link: '/certificates/iut-bsc-cse.jpg', title: 'The graduation certificate', fov: 24, at: V3(RX - .1, 2.5, -3.35) },
        { kind: 'card', title: 'The transcript', text: 'Four years of CSE coursework, shelved by theme. CGPA 3.71/4.00, First Class.', sound: 'page', at: V3(3.75, 1.6, -4.0) },
        { kind: 'note', title: 'Eureka', text: 'React Native, Python and GCP. A study app that answers from your own notes, with RAG and Gemma.', link: 'https://github.com/tirednemo/eureka', button: 'GitHub', at: V3(-.55, 1.73, 4.1) },
        { kind: 'note', title: 'Cadence', text: 'Python, Keras and scikit-learn. Speech emotion recognition; the best model reaches 75% on RAVDESS and CREMA-D.', at: V3(-2.85, 1.73, 4.1) },
        { title: 'The campus cat', sound: 'purr', fov: 24, at: V3(1.62, 1.25, -RZ + .27) },
        ...corkCards,
      ] };
  }


  /* ================= CAM 03 + 04 · the studio apartment: one room, two cameras ================= */
  function studioWork(activity) {
    const G = new THREE.Group(); S.add(G);
    const R = new THREE.Group(); R.rotation.y = Math.PI; G.add(R);
    const W = (x, y, z) => V3(-x, y, -z);                         // local -> world, for hotspots
    const white = mat(0xffffff, { roughness: .55 }), offW = mat(0xf4f1ea, { roughness: .6 }), yellow = mat(0xffd23f, { roughness: .6 });
    const spine = ['#e8463a', '#3f7be0', '#ffd23f', '#2f8a4a', '#8a4ad9', '#ff8a3d', '#1e8a8a', '#ff8fc2', '#2b3140', '#f2efe6', '#7ad3ff', '#b8541e'];
    const BW = -RZ;                                              // the wall plane, local z
    const flat = (o) => { o.castShadow = false; return o; };
    // upright books in neat colour blocks along local x on a shelf top at height y
    function booksX(x0, x1, y, z, depth, parent, maxH) { let x = x0, i = 0; while (x < x1 - .07) { const w = rnd(.06, .08), h = (maxH || .34) * rnd(.82, 1);
        box(w, h, depth, mat(spine[Math.floor(i++ / 4) % spine.length]), x + w / 2, y + h / 2, z, parent); x += w + .004; } }

    /* ---------------- desk ---------------- */
    const desk = new THREE.Group(); R.add(desk);
    const DX = -3.2, DZ = BW + .46, DW = 3.0, DY = .98;
    box(DW, .06, .88, white, DX, DY, DZ, desk);
    box(.05, DY - .03, .84, white, DX - DW / 2 + .03, (DY - .03) / 2, DZ, desk);
    box(DW - .1, .3, .03, offW, DX, DY - .2, BW + .05, desk);
    const PX = DX + DW / 2 - .3;                                  // drawer pedestal x
    box(.55, .82, .78, white, PX, .43, DZ + .02, desk);
    for (let i = 0; i < 3; i++) { box(.5, .24, .01, offW, PX, .2 + i * .26, DZ + .42, desk); box(.16, .025, .03, yellow, PX, .26 + i * .26, DZ + .43, desk); }
    [[-.2, -.3], [.2, -.3], [-.2, .3], [.2, .3]].forEach(([x, z]) => ball(.025, mat(0x3a3a46), PX + x, .025, DZ + .02 + z, desk));
    // Banana OS main monitor + light bar + two straight sticky notes
    const bosT = screenTex(320, 180, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#ff9ab8'); sky.addColorStop(.6, '#ffd8a8'); sky.addColorStop(1, '#fff1c8'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
      g.fillStyle = '#fff6d6'; g.beginPath(); g.arc(250, 70, 30, 0, 7); g.fill();
      g.fillStyle = '#c9709a'; [[0, 110, 34, 70], [34, 90, 28, 90], [62, 120, 30, 60], [92, 100, 26, 80], [118, 126, 34, 54]].forEach(([x, y, bw, bh]) => g.fillRect(x, y, bw, bh));
      g.fillStyle = '#2b2440'; g.beginPath(); g.ellipse(190, 96, 36, 46, 0, 0, 7); g.fill(); g.fillRect(154, 96, 72, 54);
      g.fillStyle = '#ffe2c8'; g.beginPath(); g.ellipse(190, 90, 25, 30, 0, 0, 7); g.fill();
      g.fillStyle = '#2b2440'; g.beginPath(); g.ellipse(190, 68, 30, 20, 0, Math.PI, 0); g.fill(); g.fillRect(160, 66, 10, 40); g.fillRect(210, 66, 10, 40);
      g.fillStyle = '#e8343c'; g.beginPath(); g.moveTo(190, 58); g.lineTo(212, 48); g.lineTo(212, 70); g.fill(); g.beginPath(); g.moveTo(190, 58); g.lineTo(168, 48); g.lineTo(168, 70); g.fill();
      g.fillStyle = '#2b2440'; g.beginPath(); g.ellipse(180, 92, 3.5, 5.5, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(200, 92, 3.5, 5.5, 0, 0, 7); g.fill();
      g.fillStyle = '#f08a8a'; g.beginPath(); g.arc(190, 106, 3, 0, Math.PI); g.fill();
      g.fillStyle = '#3b4a8a'; g.beginPath(); g.moveTo(158, 150); g.lineTo(164, 120); g.lineTo(216, 120); g.lineTo(222, 150); g.fill();
      g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(0, 150, w, 30); g.fillStyle = '#fff'; g.font = '700 14px Arial'; g.fillText('"See you tomorrow, then."', 16, 170);
      g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 0, w, 6); g.fillStyle = '#ffd23f'; g.fillRect(0, 0, 118, 6); });
    const MX = DX - .3, top = DY + .03 + .36 + .7;
    const bos = new THREE.Group(); desk.add(bos); monitor(1.25, .7, bosT, MX, DY + .03, BW + .3, .05, bos);
    box(.5, .04, .06, mat(0x2b3140), MX, top + .06, BW + .27, bos); box(.46, .01, .02, new THREE.MeshBasicMaterial({ color: 0xfff1c2 }), MX, top + .035, BW + .3, bos);
    [['TODO', '#ffe45c', .62], ['ship it', '#ffb8dc', .46]].forEach(([t, c, dy]) => { const s = sticky(t, MX - .55, DY + .03 + .36 + dy, BW + .29, 0, bos, c); s.scale.setScalar(.45); s.rotation.z = 0; });
    monitor(.5, .82, codeTex(), DX + .85, DY + .03, BW + .32, -.3, desk);
    // keyboard on a desk mat, mouse on a yellow pad
    box(1.3, .008, .5, mat(0x2b3140, { roughness: .9 }), MX + .15, DY + .034, DZ + .12, desk);
    box(.72, .03, .22, mat(0xf2f2f2), MX, DY + .05, DZ + .12, desk);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) box(.045, .012, .04, mat(r === 3 && c > 3 && c < 8 ? 0xffd23f : 0xd9dbe0), MX - .3 + c * .055, DY + .07, DZ + .045 + r * .05, desk);
    cyl(.16, .16, .006, yellow, MX + .6, DY + .037, DZ + .14, desk, 24);
    const mouse = ball(.045, mat(0xf2f2f2), MX + .6, DY + .055, DZ + .14, desk); mouse.scale.set(.8, .5, 1.2);
    // headphones on a stand, over the pedestal
    const hp = new THREE.Group(); hp.position.set(PX, DY + .03, BW + .3); desk.add(hp);
    cyl(.09, .1, .02, mat(0x2b3140), 0, .01, 0, hp); cyl(.015, .015, .4, mat(0x2b3140), 0, .21, 0, hp);
    const band = add(new THREE.Mesh(new THREE.TorusGeometry(.12, .022, 8, 20, Math.PI), mat(0xffd23f)), 0, .4, 0, hp); band.rotation.y = Math.PI / 2;
    [-.12, .12].forEach(z => { const cup = cyl(.065, .065, .05, mat(0x2b3140), 0, .37, z, hp); cup.rotation.x = Math.PI / 2; });
    // mugs, pen cup, notebook stack, a sheet of paper, phone
    const mug = new THREE.Group(); mug.position.set(DX + .75, DY + .03, DZ + .28); desk.add(mug); cyl(.065, .06, .14, yellow, 0, .07, 0, mug);
    const handle = add(new THREE.Mesh(new THREE.TorusGeometry(.035, .012, 6, 12), yellow), .07, .075, 0, mug); handle.rotation.y = Math.PI / 2; cyl(.055, .055, .005, mat(0x6b3f1e), 0, .135, 0, mug);
    cyl(.05, .05, .12, mat(0xffffff), PX + .05, DY + .09, DZ + .3, desk); cyl(.052, .052, .005, mat(0x6b3f1e), PX + .05, DY + .147, DZ + .3, desk);
    cyl(.05, .045, .14, mat(0x7ad3ff), DX - 1.15, DY + .1, BW + .3, desk); [[0, 0xe8463a], [.015, 0x2b3140], [-.015, 0x3f7be0]].forEach(([o, c]) => cyl(.006, .006, .2, mat(c), DX - 1.15 + o, DY + .2, BW + .3 + o, desk));
    [[0xffd23f, 0], [0x3f7be0, .025], [0xff8fc2, .05]].forEach(([c, y]) => box(.32, .022, .42, mat(c), DX - 1.05, DY + .042 + y, DZ + .16, desk));
    const paper = plane(.3, .4, mat(0xfdfcf8, { side: THREE.DoubleSide }), DX + .55, DY + .036, DZ + .15, desk); paper.rotation.set(-Math.PI / 2, 0, 0); paper.castShadow = false;
    box(.1, .012, .2, mat(0x2b3140), DX + .55, DY + .045, DZ + .15, desk);
    // yellow desk lamp with a warm light
    const lamp = new THREE.Group(); lamp.position.set(DX - 1.3, DY + .03, BW + .28); desk.add(lamp);
    cyl(.1, .11, .03, yellow, 0, .015, 0, lamp); const a1 = cyl(.012, .012, .45, yellow, .07, .23, .04, lamp); a1.rotation.z = -.3;
    const a2 = cyl(.012, .012, .35, yellow, .2, .52, .1, lamp); a2.rotation.set(.4, 0, -1.1); const sh = cyl(.04, .11, .13, yellow, .33, .55, .2, lamp, 16); sh.rotation.set(.5, 0, -.5);
    lampLight(0xffb866, night ? 2 : .4, night ? 4 : 2.6, DX - .95, DY + .5, BW + .62, R); if (night) { halo(.8, 0xffc070, .6, DX - .95, DY + .5, BW + .5, R); lampLight(0xffa8c0, .8, 3, MX, DY + .8, BW + .9, R); }
    // succulent, cable run, power strip
    const succ = new THREE.Group(); succ.position.set(DX + 1.35, DY + .03, DZ + .3); desk.add(succ); cyl(.06, .05, .08, mat(0xffffff), 0, .04, 0, succ);
    place(bush(.075, 14, { long: .9, wide: .5 }), 0, .07, 0, succ);
    box(.35, .1, .15, mat(0xffffff), MX + .75, .05, BW + .25, desk);
    // under the desk: filing boxes; bin by the pedestal
    box(.42, .32, .34, mat(0xf3e6b4), DX - 1.2, .16, BW + .35, desk); box(.42, .32, .34, mat(0xdcecf7), DX - 1.2, .48, BW + .35, desk);
    const bin = new THREE.Group(); bin.position.set(PX - .5, 0, BW + .3); desk.add(bin); cyl(.15, .12, .34, mat(0xffd23f), 0, .17, 0, bin);
    const typing = activity === 'desk';
    officeChair(MX, typing ? -3.38 : -3.5, Math.PI, 0xffd23f, desk, typing ? .17 : 0);   // raised for typing, so the arms clear the desk
    if (typing) chibi(R, 'desk', V3(MX, .804, -3.42), Math.PI);

    /* ---------------- wall above the desk: project shelves and calendar ---------------- */
    const side = new THREE.Group(); R.add(side);
    const SX = -3.45, SW = 2.2;
    [2.3, 2.95].forEach(y => { box(SW, .045, .3, mat(0xd9b88a, { roughness: .6 }), SX, y, BW + .15, side); [-SW / 2 + .15, SW / 2 - .15].forEach(x => box(.03, .12, .2, mat(0xd9a531), SX + x, y - .08, BW + .1, side)); });
    const projBoxes = new THREE.Group(); side.add(projBoxes);
    [[0xdcecf7, -.72], [0xdcf0cc, -.1], [0xf3e6b4, .5]].forEach(([c, x]) => box(.55, .34, .26, mat(c), SX + x, 2.325 + .17, BW + .16, projBoxes));
    booksX(SX + .82, SX + SW / 2 - .02, 2.325, BW + .16, .22, side, .3);
    booksX(SX - SW / 2 + .04, SX + .2, 2.975, BW + .16, .22, side, .34);
    kk('cactus_small_B', SX + .55, 2.97, BW + .16, 0, side, .7);
    cyl(.07, .07, .16, mat(0xd8f0ff, { transparent: true, opacity: .55, roughness: .1 }), SX + .92, 3.055, BW + .16, side);
    for (let k = 0; k < 6; k++) ball(.018, new THREE.MeshBasicMaterial({ color: 0xffe08a }), SX + .92 + (k % 2 ? .02 : -.02), 3.01 + k * .02, BW + .16, side);
    const CX = -1.95;
    const calT = canvasTex(160, 200, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, 70); g.fillStyle = '#5a3d1e'; g.font = '800 20px Arial'; g.textAlign = 'center'; g.fillText('DEC', w / 2, 44);
      g.fillStyle = '#c9d2df'; for (let i = 0; i < 28; i++) g.fillRect(12 + (i % 7) * 20, 82 + Math.floor(i / 7) * 28, 14, 18); g.fillStyle = '#e8343c'; g.fillRect(72, 138, 14, 18); });
    flat(plane(.5, .64, mat(0xffffff, { map: calT }), CX, 2.4, BW + .02, side));

    /* ---------------- trophies over a 2 x 2 cube unit (right end of the zone) ---------------- */
    const tro = new THREE.Group(); tro.position.set(.05, 0, BW + .02); R.add(tro);
    box(1.0, .9, .4, mat(0xd9b88a, { roughness: .6 }), 0, .45, .2, tro);
    for (let c = 0; c < 2; c++) for (let r = 0; r < 2; r++) { const col = (c + r) % 2 ? 0xffd23f : 0xf4f1ea; box(.42, .36, .02, mat(col, { roughness: .9 }), -.24 + c * .48, .23 + r * .43, .41, tro); box(.12, .03, .02, mat(0x5a3d1e), -.24 + c * .48, .35 + r * .43, .425, tro); }
    [1.7, 2.4, 3.1].forEach(y => box(1.0, .05, .3, mat(0xd9b88a, { roughness: .6 }), 0, y, .15, tro));
    function cup(x, y, c, s) { const g = new THREE.Group(); g.position.set(x, y, .15); g.scale.setScalar(s || 1); tro.add(g); const m = mat(c, { metalness: .55, roughness: .3 });
      cyl(.1, .12, .06, mat(0x5a3d1e), 0, .03, 0, g); cyl(.03, .05, .14, m, 0, .13, 0, g);
      add(new THREE.Mesh(new THREE.SphereGeometry(.13, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(c, { metalness: .55, roughness: .3, side: THREE.DoubleSide })), 0, .34, 0, g); cyl(.13, .13, .01, m, 0, .34, 0, g);
      [-.14, .14].forEach(hx => { const hnd = add(new THREE.Mesh(new THREE.TorusGeometry(.05, .013, 6, 12), m), hx, .3, 0, g); hnd.rotation.y = Math.PI / 2; }); }
    cup(-.3, 1.725, 0xffd23f, .85); cup(.02, 1.725, 0xd8dce4, .75); cup(.32, 1.725, 0xe0a060, .7);
    const fm = {}, f$ = (c) => fm[c] ||= mat(c, { roughness: .65 }), INK = 0x2a2230;
    const part = (g, geo, c, x, y, z, sx = 1, sy = sx, sz = sx) => { const m = add(new THREE.Mesh(geo, f$(c)), x, y, z, g); m.scale.set(sx, sy, sz); return m; };
    const G1 = new THREE.SphereGeometry(1, 14, 10), CAP = new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI * .5), CONE = new THREE.ConeGeometry(1, 1, 12), ROD = new THREE.CylinderGeometry(1, 1, 1, 8), SKIRT = new THREE.CylinderGeometry(.55, 1, 1, 12);
    const face = (g, y, z, w = .026, r = .011) => [-1, 1].forEach((k) => { part(g, G1, INK, k * w, y, z, r, r * 1.35, r * .6); part(g, G1, 0xffffff, k * w + .003, y + .005, z + r * .5, r * .35); part(g, G1, 0xff9aa8, k * (w + .017), y - .02, z - .006, .009, .005, .004); });
    const person = (g, skin, hair, cloth) => { part(g, SKIRT, cloth, 0, .06, 0, .06, .1, .05); [-1, 1].forEach((k) => part(g, ROD, skin, k * .055, .085, .01, .012, .06, .012).rotation.z = k * .6); part(g, G1, skin, 0, .165, 0, .066, .062, .062); part(g, G1, hair, 0, .182, -.012, .073, .068, .066); part(g, CAP, hair, 0, .186, .012, .068, .046, .062).rotation.x = .35; face(g, .155, .058); };
    const FIGS = [
      (g) => { person(g, 0xffe0c8, 0xff8a5a, 0x3f6fd0); [-1, 1].forEach((k) => part(g, G1, 0xff8a5a, k * .058, .24, -.01, .03)); part(g, ROD, 0xd9b88a, .085, .12, .03, .005, .16, .005); part(g, new THREE.OctahedronGeometry(1), 0xffd23f, .085, .215, .03, .026); },                           // star keeper
      (g) => { part(g, G1, 0xe88a3a, 0, .065, 0, .055, .065, .05); part(g, G1, 0xfff3e0, 0, .06, .03, .036, .045, .026); part(g, G1, 0xe88a3a, 0, .16, 0, .064, .055, .056); part(g, G1, 0xfff3e0, 0, .145, .035, .042, .03, .03); [-1, 1].forEach((k) => part(g, CONE, 0xe88a3a, k * .04, .22, 0, .022, .05, .016)); part(g, new THREE.TorusGeometry(1, .3, 6, 14), 0x2f9f94, 0, .112, 0, .046).rotation.x = Math.PI / 2; face(g, .168, .054); part(g, ROD, INK, .085, .1, .03, .004, .09, .004); part(g, G1, 0xffd98a, .085, .05, .03, .022, .028, .022); },   // fox with a lantern
      (g) => { part(g, SKIRT, 0xfff3e0, 0, .06, 0, .06, .12, .055); part(g, CAP, 0x2f9f94, 0, .11, 0, .115, .1, .115); [[0, .2, .03], [.07, .165, .05], [-.065, .165, .055], [.03, .165, -.07]].forEach(([x, y, z]) => part(g, G1, 0xfff3e0, x, y, z, .017, .011, .017)); face(g, .075, .046); },                      // mushroom sprite
      (g) => { person(g, 0xf0c8a4, 0x35508f, 0xf4f1ea); part(g, G1, 0x35508f, 0, .19, -.09, .026, .06, .026).rotation.x = -.5; part(g, SKIRT, 0xd8433c, 0, .08, -.03, .065, .12, .03); part(g, ROD, 0xc6ccd6, .09, .14, .02, .007, .17, .004).rotation.z = -.35; part(g, ROD, 0xffd23f, .068, .075, .02, .022, .007, .008).rotation.z = -.35; },                                                                 // swordsman
      (g) => { part(g, ROD, 0xc6ccd6, 0, .05, 0, .005, .1, .005); part(g, G1, 0x6aa8e8, 0, .15, 0, .1, .068, .066); part(g, G1, 0xf4f8ff, 0, .13, .012, .086, .05, .058); part(g, CONE, 0x6aa8e8, -.12, .19, 0, .02, .07, .045).rotation.z = .9; part(g, G1, 0xffffff, .02, .235, 0, .03, .022, .024); part(g, G1, 0xffffff, .048, .25, 0, .02, .016, .018); face(g, .155, .06, .036); },   // cloud whale
      (g) => { person(g, 0xffe0c8, 0xc9a0f0, 0x4a3a7a); part(g, ROD, 0x4a3a7a, 0, .225, -.005, .1, .008, .1); part(g, CONE, 0x4a3a7a, .01, .285, -.01, .056, .12, .056).rotation.z = -.15; part(g, ROD, 0xffd23f, 0, .236, -.005, .057, .016, .057); part(g, ROD, 0xa87a50, -.09, .13, .02, .006, .24, .006); part(g, CONE, 0xe8b45a, -.09, .035, .02, .026, .06, .026); },                              // witch
      (g) => { part(g, G1, 0x7cc45a, 0, .06, 0, .06, .062, .052); part(g, G1, 0xf4f8d8, 0, .055, .025, .042, .046, .032); part(g, G1, 0x7cc45a, 0, .145, 0, .072, .05, .056); [-1, 1].forEach((k) => { part(g, G1, 0x7cc45a, k * .04, .188, .012, .024); part(g, G1, INK, k * .04, .192, .032, .009, .012, .006); part(g, G1, 0xff9aa8, k * .05, .138, .046, .01, .006, .005); }); part(g, ROD, 0xd8433c, 0, .092, .002, .06, .014, .053); part(g, CONE, 0xe8cf90, 0, .235, 0, .1, .055, .1); },   // frog in a straw hat
      (g) => { part(g, G1, 0xf6f8ff, 0, .13, 0, .072, .08, .066); part(g, SKIRT, 0xf6f8ff, 0, .075, 0, .078, .11, .07); [0, 1, 2, 3, 4].forEach((k) => part(g, G1, 0xf6f8ff, Math.cos(k * 1.257) * .058, .022, Math.sin(k * 1.257) * .05, .024)); face(g, .138, .06); part(g, ROD, 0xffd23f, 0, .035 + .04, .078, .02, .035, .02); part(g, new THREE.TorusGeometry(1, .28, 5, 10), 0xffd23f, .026, .078, .078, .011); },   // ghost with a cup of tea
    ];
    FIGS.forEach((make, i) => { const g = new THREE.Group(); g.position.set(-.33 + (i % 4) * .22, i < 4 ? 2.425 : 3.125, .16); g.scale.setScalar(1.15); tro.add(g); cyl(.075, .08, .012, f$(0xffffff), 0, .006, 0, g); make(g); });
    stringLights([V3(-.75, 3.92, .06), V3(-.35, 3.74, .08), V3(.05, 3.92, .06), V3(.45, 3.74, .08), V3(.85, 3.92, .06)], tro, 13); if (night) lampLight(0xffb866, 1.1, 4, .05, 3.3, 1.0, tro);

    side.traverse(o => { o.castShadow = false; });   // wall shelves are high up: their shadows would land far out on the floor
    tro.children.forEach(c => { if (c.position.y > 1.2 || c.isMesh && !c.position.y) c.traverse(o => { o.castShadow = false; }); });

    /* ---------------- export ---------------- */
    return { group: G,
      animate: () => {},
      items: [
        { title: 'The gaming monitor', link: links.steam, at: W(MX, 1.75, BW + .35) },
        { title: 'Headphones', link: links.spotify, fov: 30, at: W(PX, DY + .3, BW + .3) },
        { title: 'Anime figurines', link: links.anilist, at: W(.05, 2.9, BW + .3) },
        { kind: 'card', tag: 'Trophies', title: 'The other shelf', text: 'Top 10 of 1,600 at Geeky Solutions Learnathon 2.0 and 11th at IUT CodeRush (CTF).', sound: 'cheer', at: W(.05, 2.2, BW + .3) },
      ] };
  }

  /* ================= CAM 04 · STUDIO LIFE ZONE (everything in the studio except the workstation) =================
     Owned by the CAM 04 designer. Layout (see studio_glue.js):
       RIGHT wall (x=+RX): the huge window.   LEFT wall (x=-RX): bathroom/loft block (back-left), foyer + pink door, kitchenette, fridge.
       BACK wall (z=-RZ, x>-1.4): anime corner, music corner, reading nook (back-right).   FRONT wall: workstation (not ours: x>=-0.6, z>=2.4).
     Returns { backRight, frontLeft, cam3Items, cam4Items, animate }:
       backRight (hidden in CAM 03) = things on/against the back or right walls; frontLeft (hidden in CAM 04) = kitchen, foyer, dining.
       The loft/bathroom block and the centre floor are in neither group.
     Scale: 1 unit ≈ 0.75 m. Floor y = 0, counter top ≈ .925, low table ≈ .28, door 2.3, loft deck top 2.49, walls 4.4. Keep it tidy. */
  function studioLife(activity) {
    const M = (c, o) => mat(c, o);
    const white = M(0xffffff), offWhite = M(0xf6f3ec), wood = M(0xd9b88a, { roughness: .6 }), woodDark = M(0xa87a50, { roughness: .6 }), birch = M(0xe3c595, { roughness: .6 });
    const yellow = M(0xffd23f, { roughness: .6 }), yellowSoft = M(0xffe58a), steel = M(0xb0b6c2, { metalness: .6, roughness: .3 }), dark = M(0x2b3140);
    const glass = M(0xe8f4ff, { transparent: true, opacity: .55, roughness: .1 });
    const fairy = (points, parent) => stringLights(points, parent), glim = bulbM();
    function frameArt(w, h, draw, x, y, z, ry, parent, frameCol) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; parent.add(g);
      box(w + .08, h + .08, .04, M(frameCol == null ? 0xfafafa : frameCol), 0, 0, 0, g); const p = plane(w, h, M(0xffffff, { map: canvasTex(128, Math.round(128 * h / w), draw), roughness: .8 }), 0, 0, .022, g); p.castShadow = false; return g; }
    function jar(x, y, z, h, fill, parent) { cyl(.06, .06, h, glass, x, y + h / 2, z, parent); cyl(.052, .052, h * .7, M(fill), x, y + h * .36, z, parent); cyl(.062, .062, .03, woodDark, x, y + h + .015, z, parent); }
    const spine = ['#8b1e1e', '#1e3d8b', '#c9a23a', '#2f6b3a', '#5a2a6b', '#b8541e', '#1e6b6b', '#e8463a', '#3f7be0', '#f2d03a'];
    const BW = -RZ;   // back wall plane

    /* ============ LOFT over the bathroom (back-left block) ============ */
    const loft = new THREE.Group(); S.add(loft);
    const LX0 = -RX, LX1 = -1.4, LZ0 = -RZ, LZ1 = -1.9, LY = 2.35, DECK = LY + .14;
    box(.12, LY, LZ1 - LZ0, white, LX1, LY / 2, (LZ0 + LZ1) / 2, loft);                    // partition facing the room (east)
    box(LX1 - LX0, LY, .12, white, (LX0 + LX1) / 2, LY / 2, LZ1, loft);                    // partition facing the foyer (+z)
    box(LX1 - LX0 + .06, .14, LZ1 - LZ0 + .06, wood, (LX0 + LX1) / 2 + .03, LY + .07, (LZ0 + LZ1) / 2 + .03, loft);   // deck
    box(LX1 - LX0 + .06, .2, .04, woodDark, (LX0 + LX1) / 2 + .03, LY + .04, LZ1 + .08, loft); box(.04, .2, LZ1 - LZ0 + .06, woodDark, LX1 + .08, LY + .04, (LZ0 + LZ1) / 2 + .03, loft);
    // railing: along the foyer edge, and along the room edge with a gap where the ladder arrives (z -3.6..-2.8)
    const rail = M(0xffffff, { roughness: .4 });
    box(LX1 - LX0, .05, .05, rail, (LX0 + LX1) / 2, DECK + .72, LZ1 + .04, loft);
    for (let x = LX0 + .25; x < LX1 - .05; x += .32) box(.03, .72, .03, rail, x, DECK + .36, LZ1 + .04, loft);
    const GAP0 = -3.62, GAP1 = -2.78;
    box(.05, .05, GAP0 - LZ0, rail, LX1 + .02, DECK + .72, (LZ0 + GAP0) / 2, loft); for (let z = LZ0 + .25; z < GAP0; z += .32) box(.03, .72, .03, rail, LX1 + .02, DECK + .36, z, loft);
    box(.05, .05, LZ1 - GAP1, rail, LX1 + .02, DECK + .72, (GAP1 + LZ1) / 2, loft); for (let z = GAP1 + .2; z < LZ1; z += .32) box(.03, .72, .03, rail, LX1 + .02, DECK + .36, z, loft);
    box(.05, .95, .05, rail, LX1 + .02, DECK + .47, GAP0, loft); box(.05, .95, .05, rail, LX1 + .02, DECK + .47, GAP1, loft);   // grab posts
    // mattress (head against the left wall), yellow duvet, aligned pillows
    const bed = new THREE.Group(); bed.position.set(-3.4, DECK, -3.25); loft.add(bed);
    box(2.7, .24, 1.5, M(0xfafafa), 0, .12, 0, bed);
    const duvetT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#ffd766'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,246,214,.75)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 32, 0, 9, h); g.fillRect(0, i * 32, w, 9); } g.fillStyle = 'rgba(240,150,60,.35)'; for (let i = 0; i < 8; i++) { g.fillRect(i * 32 + 20, 0, 3, h); g.fillRect(0, i * 32 + 20, w, 3); } });
    puffy(2.08, .34, 1.72, activity === 'sleep' ? M(0xffd23f, { roughness: 1 }) : M(0xffffff, { map: duvetT, roughness: 1 }), .34, .21, 0, bed, .95, .75); puffy(.42, .3, 1.7, M(0xfff6dc, { roughness: 1 }), -.6, .24, 0, bed, .9, .6);
    [[-1.05, -.37, 0xfff6dc], [-1.05, .37, 0xffffff], [-.86, 0, 0xff9f86]].forEach(([x, z, c], i) => { puffy(.5, .26, i === 2 ? .46 : .7, M(c, { roughness: 1 }), x, .37 + (i === 2 ? .06 : 0), z, bed, .8, .25).rotation.z = -.22; });
    const asleep = activity === 'sleep';
    if (asleep) chibi(bed, 'sleep', V3(.05, .6, 0));   // tucked in, the raised part of the duvet comes with the model
    const chick = new THREE.Group(); chick.position.set(asleep ? -1.1 : -.6, asleep ? .42 : .36, asleep ? -.6 : -.5); bed.add(chick);
    ball(.15, yellow, 0, .14, 0, chick); ball(.1, yellow, .04, .3, 0, chick); add(new THREE.Mesh(new THREE.ConeGeometry(.03, .06, 8), M(0xffa62b)), .14, .3, 0, chick).rotation.z = -Math.PI / 2;
    [-.04, .04].forEach(z => ball(.015, dark, .12, .34, z, chick));
    const cat = new THREE.Group(); cat.position.set(asleep ? .95 : -.6, .36, .52); bed.add(cat);
    ball(.15, M(0xb8bcc4), 0, .13, 0, cat).scale.set(1.2, .9, 1); ball(.11, M(0xb8bcc4), .16, .26, 0, cat);
    [-.05, .05].forEach(z => add(new THREE.Mesh(new THREE.ConeGeometry(.035, .07, 4), M(0xb8bcc4)), .17, .38, z, cat));
    // baskets with books on the free strip by the room edge, a reading light on the rail, a little cactus
    [[-1.72, -4.15, 0xe8d6b0], [-1.72, -2.3, 0xffe58a]].forEach(([x, z, c]) => { box(.42, .3, .44, M(c), x, DECK + .15, z, loft); box(.44, .03, .46, M(0xc9a26a), x, DECK + .31, z, loft); });
    [['#3f7be0', 0], ['#e8463a', .06], ['#f2d03a', .12], ['#2f6b3a', .18]].forEach(([c, y]) => box(.34, .06, .26, M(c), -1.72, DECK + .36 + y, -4.15, loft));
    kk('cactus_small_B', -1.72, DECK + .32, -2.3, 0, loft, .55);
    const clip = new THREE.Group(); clip.position.set(-4.6, DECK + .72, LZ1 + .04); loft.add(clip);
    box(.06, .08, .08, white, 0, 0, 0, clip); cyl(.012, .012, .3, white, 0, .15, -.05, clip); cyl(.04, .09, .12, yellow, 0, .32, -.12, clip).rotation.x = -.6; if (night) { halo(.9, 0xffc070, .55, 0, .26, -.18, clip); lampLight(0xffb060, asleep ? .7 : 1.7, 4, .5, .5, -.8, clip); }
    fairy([V3(LX0 + .1, DECK + .74, LZ1 + .1), V3(-4.0, DECK + .6, LZ1 + .12), V3(-3.0, DECK + .74, LZ1 + .1), V3(-2.2, DECK + .6, LZ1 + .12), V3(LX1, DECK + .74, LZ1 + .1)], loft);
    // stair-cum-cupboard on the room side of the block: drawer steps up to the deck, a wardrobe at the high end
    const ladder = new THREE.Group(); S.add(ladder);   // (kept as the group name the hide list uses)
    { const SX0 = LX1 + .06, SW = .62, N = 7, run = .23, rise = DECK / N, z0 = LZ1 - .05, SCX = SX0 + SW / 2;
      const body = M(0xe3c595, { roughness: .65 }), front = M(0xd9b88a, { roughness: .6 }), handle = M(0x5a3d1e);
      for (let i = 1; i <= N; i++) { const h = i * rise, zc = z0 - (i - .5) * run, zf = z0 - (i - 1) * run;
        box(SW, h, run, body, SCX, h / 2, zc, ladder); box(SW + .02, .04, run + .02, front, SCX, h + .02, zc, ladder);
        box(SW - .08, rise - .05, .02, front, SCX, h - rise / 2, zf + .01, ladder); box(.16, .025, .02, handle, SCX, h - rise / 2 + .04, zf + .025, ladder); }
      const zT = z0 - N * run;   // where the wardrobe starts
      box(.03, 1.65, .5, front, SX0 + SW + .005, 1.0, zT + .5, ladder); box(.03, .06, .02, handle, SX0 + SW + .02, 1.1, zT + .28, ladder).scale.set(1, 1, 1);
      const wz = zT - .92 / 2;
      box(SW, .04, .92, body, SCX, .02, wz, ladder); box(SW, .04, .92, body, SCX, LY - .02, wz, ladder); box(.03, LY, .92, body, SX0 + SW - .015, LY / 2, wz, ladder);
      [zT - .02, zT - .9].forEach(z => box(SW, LY, .03, body, SCX, LY / 2, z, ladder));
      cyl(.012, .012, .88, steel, SCX, LY - .45, wz, ladder).rotation.x = Math.PI / 2; box(SW, .03, .9, front, SCX, .62, wz, ladder);
      [[.0, 0xf2e6c8], [-.26, 0xd9d4c8], [-.5, 0xb8c4cc]].forEach(([o, c]) => box(.3, .85, .06, M(c, { roughness: 1 }), SCX + .02, LY - .45 - .43, wz - o * .6 + .1, ladder).rotation.y = 1.5708);
    }
    // bathroom door on the foyer-facing side, with a WC sign and a little print
    const bath = new THREE.Group(); bath.position.set(-3.7, 0, LZ1 + .07); loft.add(bath);
    box(1.0, 2.16, .04, M(0xe3b77e), 0, 1.08, 0, bath); box(.84, 2.05, .04, M(0xf2a08c), 0, 1.02, .02, bath); [.5, 1.42].forEach((y) => box(.6, .72, .03, M(0xf8b6a2), 0, y, .035, bath)); ball(.04, M(0xffd23f, { metalness: .4, roughness: .3 }), .32, 1.0, .07, bath);

    /* ============ BACK-WALL ART above the loft (visible in CAM 04) ============ */
    const backArt = new THREE.Group(); S.add(backArt);
    frameArt(.7, .5, (g, w, h) => { g.fillStyle = '#e8f6ff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(90, 30, 18, 0, 7); g.fill(); g.fillStyle = '#7cc45a'; g.fillRect(0, 70, w, h - 70); }, -3.9, 3.45, BW + .03, 0, backArt);
    frameArt(.45, .6, (g, w, h) => { g.fillStyle = '#ffeef5'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff8fc2'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(64, 30 + i * 26, 10, 0, 7); g.fill(); } }, -2.9, 3.5, BW + .03, 0, backArt, 0xffd23f);
    add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-4.7, 3.98, BW + .06), V3(-3.6, 3.88, BW + .06), V3(-2.3, 3.98, BW + .06)]), 20, .006, 4), M(0xa87a50)), 0, 0, 0, backArt);
    [-4.4, -4.0, -3.2, -2.8].forEach((x, i) => plane(.18, .22, M([0xffe58a, 0x9fd6ff, 0xffb8dc, 0xb8f0a0][i]), x, 3.78, BW + .07, backArt).castShadow = false);

    /* ============ ANIME CORNER (back wall, right of the loft) ============ */
    const anime = new THREE.Group(); S.add(anime);
    const AX = 1.45, AZ = BW + .21;
    box(1.9, .5, .42, white, AX, .25, AZ, anime);
    for (let i = 0; i < 3; i++) { box(.58, .38, .01, M(0xeeeeee), AX - .63 + i * .63, .25, AZ + .215, anime); box(.12, .02, .02, woodDark, AX - .63 + i * .63, .38, AZ + .23, anime); }
    const tvT = canvasTex(320, 200, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#8fd6ff'); gr.addColorStop(1, '#ffe2f0'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ffb8dc'; for (let i = 0; i < 18; i++) { g.beginPath(); g.arc(rnd(0, w), rnd(0, 130), 4, 0, 7); g.fill(); }
      g.fillStyle = '#7cc45a'; g.fillRect(0, 150, w, 50); g.fillStyle = '#c95a3a'; g.fillRect(40, 90, 70, 60); g.fillStyle = '#5a3d2e'; g.beginPath(); g.moveTo(30, 92); g.lineTo(75, 60); g.lineTo(120, 92); g.fill();
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, 170, w, 30); g.fillStyle = '#fff'; g.font = '700 15px Arial'; g.fillText('EP. 12 · "A quiet day off"', 12, 190); });
    jar(AX + .85, .5, AZ + .02, .2, 0xe8c890, anime);                                                 // peanuts
    cyl(.05, .045, .08, glass, AX + .62, .54, AZ + .05, anime); cyl(.044, .04, .06, M(0x5a3418), AX + .62, .53, AZ + .05, anime); cyl(.046, .046, .015, white, AX + .62, .585, AZ + .05, anime);   // coffee jelly
    const tatamiT = canvasTex(512, 512, (g, w, h) => { [[0, 0, w, h / 3], [0, h / 3, w / 2, h * 2 / 3], [w / 2, h / 3, w / 2, h * 2 / 3]].forEach(([x, y, a, b], i) => { g.fillStyle = ['#dcd59a', '#d6d092', '#e0d9a2'][i]; g.fillRect(x, y, a, b); g.fillStyle = 'rgba(120,120,50,.13)'; if (a > b) for (let k = 0; k < b; k += 5) g.fillRect(x, y + k, a, 2); else for (let k = 0; k < a; k += 5) g.fillRect(x + k, y, 2, b);
      g.fillStyle = '#5d8a6a'; if (a > b) { g.fillRect(x, y, a, 11); g.fillRect(x, y + b - 11, a, 11); } else { g.fillRect(x, y, 11, b); g.fillRect(x + a - 11, y, 11, b); } }); });
    box(3.1, .03, 2.9, M(0xffffff, { map: tatamiT, roughness: 1 }), 3.4, .02, -2.8, anime).castShadow = false;
    // L-shaped sofa in the back-right corner, the kotatsu centred in the notch of the L
    const taken = activity === 'phone' || activity === 'ukulele';   // someone is on the long seat, so the owl moves over
    const sofa = new THREE.Group(); sofa.position.set(2.12, 0, -.63); anime.add(sofa);
    { const sofaM = M(0xf6c64c, { roughness: 1 }), cushM = M(0xfbdc85, { roughness: 1 }), knit = M(0xf08a5d, { roughness: 1 });
      puffy(2.34, .95, .34, sofaM, 1.55, .5, -3.74, sofa, .97, .9); box(2.0, .38, .8, sofaM, 1.65, .19, -3.35, sofa); box(.9, .38, 1.25, sofaM, 2.2, .19, -2.325, sofa);
      puffy(.3, .76, 1.0, sofaM, .55, .37, -3.4, sofa, .95, .85); puffy(.28, .72, 2.3, sofaM, 2.72, .35, -2.78, sofa, .97, .85);
      [[1.17, -3.35, .96, .74], [2.13, -3.35, .96, .74], [2.2, -2.3, .84, 1.12]].forEach(([x, z, w, d]) => puffy(w + .03, .25, d + .05, cushM, x, .425, z, sofa, .92, .8));
      [1.17, 2.13].forEach(x => { puffy(.95, .52, .3, cushM, x, .78, -3.5, sofa, .85, .6).rotation.x = -.12; });
      if (activity === 'phone') puffy(.52, .2, .48, yellow, 1.03, .6, -3.17, sofa, .7, .5);   // flattened, to lie against
      else puffy(.48, .46, .22, white, .95, .76, -3.3, sofa, .75, .25).rotation.x = -.25;
      puffy(.46, .44, .2, M(0xfff3dc, { roughness: 1 }), 2.4, .75, -3.3, sofa, .75, .25).rotation.x = -.25;
      puffy(.46, .2, .46, M(0xffb0cc, { roughness: 1 }), 2.3, .6, -2.62, sofa, .7, .3).rotation.y = .5; puffy(.95, .12, .5, knit, 2.2, .53, -1.95, sofa, .95, .8).rotation.y = .06;
      const duo = new THREE.Group(); duo.position.set(taken ? 2.4 : 1.65, .54, -3.15); sofa.add(duo);   // Duolingo owl plush
      const gr = M(0x58cc02, { roughness: .9 }), dk = M(0x46a802, { roughness: .9 }), or = M(0xffa62b, { roughness: .8 });
      ball(.15, gr, 0, .15, 0, duo).scale.set(1, 1.05, .9); ball(.11, M(0x9be83a, { roughness: .9 }), 0, .11, .06, duo).scale.set(1, 1, .5);
      [-.06, .06].forEach(x => { ball(.055, M(0xffffff), x, .25, .095, duo); ball(.026, M(0x222222), x, .25, .145, duo); });
      add(new THREE.Mesh(new THREE.ConeGeometry(.03, .05, 8), or), 0, .19, .14, duo).rotation.x = Math.PI / 2;
      [-.15, .15].forEach(x => ball(.04, dk, x, .14, 0, duo).scale.set(.45, 1, .7)); [-.09, .09].forEach(x => { add(new THREE.Mesh(new THREE.ConeGeometry(.03, .07, 6), dk), x, .33, -.01, duo); ball(.03, or, x * .7, .015, .09, duo).scale.set(1, .5, 1.4); }); }
    // the kotatsu: a patchwork quilt draped over a low heated table, pooling on the tatami, with a round-edged top on it
    { const quiltT = canvasTex(1024, 1024, (g, w, h) => { const n = 12, q = w / n, tones = ['#e2725b', '#f6e3bd', '#4f7f9c', '#f2b950', '#f6e3bd', '#d9604f', '#86ab8c'];
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = i * q, y = j * q, c = (i * 2 + j * 3) % 7; g.fillStyle = tones[c]; g.fillRect(x, y, q, q); g.fillStyle = c === 1 || c === 4 ? 'rgba(226,114,91,.75)' : 'rgba(255,246,222,.72)';
          if ((i + j) % 3 === 0) for (let k = 0; k < 9; k++) { g.beginPath(); g.arc(x + q * (.2 + (k % 3) * .3), y + q * (.2 + (k / 3 | 0) * .3), 6, 0, 7); g.fill(); } else if ((i + j) % 3 === 1) { for (let p = 0; p < 6; p++) { g.beginPath(); g.ellipse(x + q / 2 + Math.cos(p * 1.047) * 15, y + q / 2 + Math.sin(p * 1.047) * 15, 12, 6, p * 1.047, 0, 7); g.fill(); } } else for (let k = 0; k < 4; k++) g.fillRect(x + 10 + k * 19, y, 6, q);
          const sh = g.createRadialGradient(x + q / 2, y + q / 2, q * .3, x + q / 2, y + q / 2, q * .74); sh.addColorStop(0, 'rgba(60,20,20,0)'); sh.addColorStop(1, 'rgba(60,20,20,.3)'); g.fillStyle = sh; g.fillRect(x, y, q, q);
          g.strokeStyle = 'rgba(255,248,230,.6)'; g.lineWidth = 2; g.setLineDash([7, 5]); g.strokeRect(x + 6, y + 6, q - 12, q - 12); g.setLineDash([]); } });
      const k = new THREE.Group(); k.position.set(3.22, .03, -2.72); anime.add(k);
      add(new THREE.Mesh(drape(.47, .43, .83), M(0xffffff, { map: quiltT, roughness: 1, side: THREE.DoubleSide })), 0, 0, 0, k);
      const oak = M(0xb87945, { roughness: .45 }), slab = new THREE.Shape(), hw = .53, r = .1; slab.moveTo(-hw + r, -hw); slab.lineTo(hw - r, -hw); slab.quadraticCurveTo(hw, -hw, hw, -hw + r); slab.lineTo(hw, hw - r); slab.quadraticCurveTo(hw, hw, hw - r, hw); slab.lineTo(-hw + r, hw); slab.quadraticCurveTo(-hw, hw, -hw, hw - r); slab.lineTo(-hw, -hw + r); slab.quadraticCurveTo(-hw, -hw, -hw + r, -hw);
      const slabG = new THREE.ExtrudeGeometry(slab, { depth: .024, bevelThickness: .013, bevelSize: .013, bevelSegments: 2, curveSegments: 6 }); slabG.rotateX(-Math.PI / 2); add(new THREE.Mesh(slabG, oak), 0, .45, 0, k);
      for (let i = -3; i <= 3; i++) box(.004, .002, .96, M(0x8a5530), i * .14, .4885, 0, k).castShadow = false;
      const lap = new THREE.Group(); lap.position.set(.05, .488, 0); lap.rotation.y = Math.PI / 2; k.add(lap);
      box(.4, .016, .28, steel, 0, .008, .02, lap); box(.4, .26, .012, dark, 0, .15, -.12, lap).rotation.x = -.22;
      const scr = plane(.36, .22, new THREE.MeshBasicMaterial({ map: tvT }), 0, .15, -.112, lap); scr.rotation.x = -.22; scr.castShadow = false;
      lathe([[0, 0], [.06, 0], [.11, .05], [.1, .052], [.055, .015], [0, .015]], M(0xf7ead0, { roughness: .5 }), -.24, .488, .26, k); [[-.29, .28, 0], [-.2, .24, 0], [-.23, .32, 0], [-.245, .27, .045]].forEach(([x, z, y]) => { ball(.036, M(0xff8a1f, { roughness: .6 }), x, .53 + y, z, k).scale.y = .85; ball(.008, M(0x4f8a3a), x, .562 + y, z, k); });
      lathe([[0, 0], [.035, 0], [.045, .085], [.04, .085], [.032, .012], [0, .012]], M(0x7fa9a0, { roughness: .4 }), .3, .488, -.3, k); cyl(.038, .038, .004, M(0x9a6a2a), .3, .555, -.3, k);
      if (night) for (let i = 0; i < 1; i++) halo(1.5, 0xff8a3c, .3, 0, .22, 0, k);
      lampLight(0xff8a3c, night ? 1.5 : .45, 3, 0, .75, .1, k);
      // zabuton to sit on
      [[3.22, -1.42, 0, 0xf0b04e], [2.05, -2.62, 1.57, 0xe98a74]].forEach(([x, z, ry, c]) => { const zb = puffy(.72, .17, .66, M(c, { roughness: 1 }), x, .1, z, anime, .85, .45); zb.rotation.y = ry; ball(.022, M(0xfff3dc), x, .185, z, anime).scale.y = .4; });
      // a paper lantern on the low cabinet
      const pl = new THREE.Group(); pl.position.set(AX - .55, .5, AZ); anime.add(pl); const pm = M(0xfff0d0, { roughness: 1, emissive: 0xff9c4a, emissiveIntensity: night ? .8 : .12 }); add(new THREE.Mesh(new THREE.SphereGeometry(.2, 20, 14), pm), 0, .24, 0, pl).scale.y = .95;
      for (let i = -3; i <= 3; i++) { const y = i * .05; add(new THREE.Mesh(new THREE.TorusGeometry(Math.sqrt(.041 - y * y / .9), .0035, 4, 28), M(0xc9a26a)), 0, .24 + y, 0, pl).rotation.x = Math.PI / 2; } cyl(.09, .1, .04, M(0x8a5a34), 0, .02, 0, pl);
      if (night) { halo(1.4, 0xffb060, .5, 0, .24, .1, pl); lampLight(0xffaa5a, 2.6, 5.5, .15, .5, .7, pl); }
    }
    { const clock = new THREE.Group(); clock.position.set(3.67, 2.45, BW + .04); anime.add(clock); add(new THREE.Mesh(new THREE.CylinderGeometry(.22, .22, .04, 32), yellow), 0, 0, 0, clock).rotation.x = Math.PI / 2;
      add(new THREE.Mesh(new THREE.CircleGeometry(.18, 32), white), 0, 0, .025, clock); box(.02, .12, .01, dark, 0, .05, .03, clock); box(.09, .02, .01, dark, .04, 0, .03, clock); }
    
    
    

    /* ============ MUSIC CORNER (back wall, middle) ============ */
    const music = new THREE.Group(); music.position.x = .15; S.add(music);
    function instrument(scale, col, parent) { const g = new THREE.Group(); parent.add(g); const bm = M(col, { roughness: .45 });
      const a = cyl(.38 * scale, .38 * scale, .18 * scale, bm, 0, .55 * scale, 0, g, 28); a.rotation.x = Math.PI / 2; const b = cyl(.29 * scale, .29 * scale, .18 * scale, bm, 0, 1.0 * scale, 0, g, 28); b.rotation.x = Math.PI / 2;
      add(new THREE.Mesh(new THREE.CircleGeometry(.1 * scale, 20), M(0x3a2414)), 0, .82 * scale, .095 * scale, g); box(.1 * scale, 1.1 * scale, .06 * scale, M(0x7a4a24), 0, 1.75 * scale, 0, g); box(.16 * scale, .22 * scale, .06 * scale, M(0x5a3418), 0, 2.38 * scale, 0, g);
      box(.04 * scale, .02 * scale, .2 * scale, M(0x3a2414), 0, .55 * scale, .1 * scale, g).rotation.x = Math.PI / 2; return g; }
    const gStand = new THREE.Group(); gStand.position.set(-.45, 0, BW + .45); music.add(gStand);
    [-.18, .18].forEach(x => box(.04, .04, .4, M(0x2b2b34), x, .03, .05, gStand)); box(.04, .9, .04, M(0x2b2b34), 0, .45, -.14, gStand);
    const gtr = instrument(.85, 0xe39a52, gStand); gtr.position.set(0, .06, 0); gtr.rotation.x = -.15;
    const uke = instrument(.55, 0xffc36b, music); uke.position.set(.3, 1.35, BW + .08); cyl(.012, .012, .08, steel, .3, 2.73, BW + .04, music).rotation.x = Math.PI / 2;
    box(.4, .36, .26, M(0x2b2b34), .5, .18, BW + .2, music); box(.34, .26, .01, M(0x5a5a62), .5, .2, BW + .335, music);
    if (activity === 'phone')   // stretched out on the long seat, head propped on one hand
      chibi(anime, 'phone', V3(3.75, .727, -3.85), 0, (hold) => {
        box(.123, .25, .016, M(0xe9e6e0), 0, 0, 0, hold); box(.111, .234, .002, new THREE.MeshBasicMaterial({ color: 0xbfe4ff }), 0, 0, .009, hold);
      });
    if (activity === 'ukulele') {   // on the edge of the long seat, legs over the side
      uke.visible = false;
      chibi(anime, 'ukulele', V3(3.3, .624, -3.86), .3, (hold) => instrument(.229, 0xffc36b, hold));
    }

    /* ============ READING NOOK (back-right corner) ============ */
    const nook = new THREE.Group(); S.add(nook);
    const bk = new THREE.Group(); bk.position.set(4.2, 0, BW + .22); nook.add(bk);                     // bookshelf against the back wall, facing +z
    const sM = M(0xfafafa);
    box(1.4, 2.5, .04, sM, 0, 1.25, -.2, bk); [-.7, .7].forEach(x => box(.04, 2.5, .4, sM, x, 1.25, 0, bk)); [.05, .65, 1.25, 1.85, 2.48].forEach(y => box(1.44, .04, .42, sM, 0, y, 0, bk));
    [.07, .67, 1.27].forEach((y, row) => { let x = -.66, n = 0; while (x < .6) { const w = rnd(.05, .09), h = rnd(.32, .5); box(w, h, .28, M(spine[(row * 4 + Math.floor(n / 3)) % spine.length]), x + w / 2, y + .02 + h / 2, .02, bk); x += w + .008; n++; } });
    [0, 1, 2].forEach(i => box(.32, .06, .22, M(spine[i + 4]), -.42, 1.9 + i * .06, .02, bk));
    kk('cactus_small_B', .05, 1.87, .02, 0, bk, .6); box(.22, .14, .16, M(0xe8343c), .45, 1.94, .0, bk);
    bk.position.set(4.78, 0, 2.95); bk.rotation.y = -Math.PI / 2; bk.scale.x = .74;
    const lens = new THREE.Group(); lens.position.set(.36, 2.52, .05); lens.rotation.set(-Math.PI / 2, 0, .6); bk.add(lens);
    add(new THREE.Mesh(new THREE.TorusGeometry(.1, .02, 8, 24), M(0xd9a531, { metalness: .6, roughness: .3 })), 0, 0, 0, lens); add(new THREE.Mesh(new THREE.CircleGeometry(.1, 20), glass), 0, 0, 0, lens); cyl(.02, .025, .2, M(0x7a4a24), 0, -.2, 0, lens);
    const hat = new THREE.Group(); hat.position.set(-.3, 2.5, .02); bk.add(hat); cyl(.16, .16, .015, M(0x8a6a4a), 0, 0, 0, hat); cyl(.09, .1, .1, M(0x8a6a4a), 0, .06, 0, hat);

    /* ============ HUGE WINDOW on the right wall ============ */
    const win = new THREE.Group(); win.position.set(RX - .03, 0, -.4); win.rotation.y = -Math.PI / 2; S.add(win);
    const WW = 3.6, fM = M(0xffffff);
    place(gardenView(night, 3.75, 3.25), 0, 2.2, -.27, win);   // the same small town, day and night
    const flies = [];   // after dark the city view gives way to fireflies, in the deep view and in the diorama's flat one
    if (night) for (let k = 0; k < 26; k++) { const size = rnd(.13, .25), f = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: k % 4 ? 0xd2ff3a : 0xffdf4a, depthWrite: false, transparent: true })); f.scale.setScalar(size);
      f.position.set(rnd(-1.6, 1.6), .95 + rnd(0, 1) ** 1.5 * 2.3, rnd(-.22, -.06)); f.userData = { home: f.position.clone(), phase: rnd(0, 7), live: true }; win.add(f); flies.push(f); }
    if (!night) { S.add(sunPatch([[4.5, -1.95], [4.5, 1.15], [1.7, .35], [1.7, -2.75]], 3, 2, 0xffd08a, .3)); }
    else { const m = sunPatch([[4.5, -1.95], [4.5, 1.15], [2.2, .5], [2.2, -2.6]], 3, 2, 0x7f98ff, .16); S.add(m); }
    box(WW + .3, .15, .2, fM, 0, .66, .08, win); box(WW + .3, .15, .2, fM, 0, 3.74, .08, win); box(.15, 3.2, .2, fM, -WW / 2 - .07, 2.2, .08, win); box(.15, 3.2, .2, fM, WW / 2 + .07, 2.2, .08, win);
    box(.08, 3.0, .12, fM, -WW / 6, 2.2, .06, win); box(.08, 3.0, .12, fM, WW / 6, 2.2, .06, win); box(WW, .06, .1, fM, 0, 3.1, .06, win);
    box(WW + .5, .08, .62, M(0xfffaf0), 0, .62, .31, win);
    const heater = new THREE.Group(); heater.position.set(0, .3, .12); win.add(heater); box(2.4, .4, .08, white, 0, 0, 0, heater); for (let i = 0; i < 16; i++) box(.02, .36, .02, M(0xe8e8e8), -1.12 + i * .15, 0, .05, heater);
    const curT = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#ffd35c'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff3cf'; [[12, 12], [44, 44]].forEach(([x, y]) => { for (let p = 0; p < 5; p++) { g.beginPath(); g.arc(x + Math.cos(p * 1.257) * 4.4, y + Math.sin(p * 1.257) * 4.4, 3.3, 0, 7); g.fill(); } }); }, [3, 12]);
    [-1, 1].forEach(sg => { const x = sg * (WW / 2 + .3); add(new THREE.Mesh(curtain(.86, 3.45), M(0xffffff, { map: curT, side: THREE.DoubleSide, roughness: 1 })), x, 2.16, .3, win); add(new THREE.Mesh(new THREE.TorusGeometry(.19, .026, 8, 20), M(0xf08a5d)), x, 1.88, .31, win).rotation.x = Math.PI / 2; });
    cyl(.035, .035, WW + 1.2, M(0xd9a531), 0, 3.92, .3, win).rotation.z = Math.PI / 2; [-1, 1].forEach(sg => ball(.06, M(0xd9a531), sg * (WW / 2 + .62), 3.92, .3, win));
    fairy([V3(-WW / 2 - .2, 3.86, .36), V3(-.9, 3.65, .38), V3(0, 3.82, .36), V3(.9, 3.65, .38), V3(WW / 2 + .2, 3.86, .36)], win);
    // a wind chime from the middle of the curtain rod
    const chime = new THREE.Group(); chime.position.set(0, 3.92, .3); win.add(chime);
    { const tube = M(0xc9ced8, { metalness: .6, roughness: .3 }), wood2 = M(0xb08040);
      cyl(.004, .004, .42, M(0x8a8f99), 0, -.21, 0, chime); cyl(.1, .1, .025, wood2, 0, -.43, 0, chime);
      [.55, .42, .5, .36, .46].forEach((len, k) => { const a = k * Math.PI * 2 / 5; cyl(.014, .014, len, tube, Math.cos(a) * .07, -.45 - len / 2, Math.sin(a) * .07, chime); });
      cyl(.003, .003, .5, M(0x8a8f99), 0, -.7, 0, chime); ball(.025, wood2, 0, -.62, 0, chime); box(.1, .12, .012, wood2, 0, -1.0, 0, chime); }
    const garden = new THREE.Group(); win.add(garden); const bkPlant = new THREE.Group(); S.add(bkPlant);
    function pot(x, y, z, kind, parent, potCol) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
      lathe([[0, 0], [.1, 0], [.135, .19], [.158, .19], [.158, .245], [.13, .245], [.125, .215], [0, .215]], M(potCol || 0xdc7a50, { roughness: .7 }), 0, 0, 0, g, 20);
      if (kind) place(potted(kind), 0, .2, 0, g); return g; }
    ['rain lily', 'ixora', 'vinca', 'pentas', 'kamini', 'hibiscus', 'lantana'].forEach((k, i) => pot(-1.6 + i * .45, .66, .3, k, garden, i % 3 === 1 ? 0xffd23f : null));
    pot(1.65, .66, .3, null, garden, 0xffd23f); place(bush(.12, 20), 1.65, .86, .3, garden);          // the Rangoon creeper starts here
    const vine = new THREE.CatmullRomCurve3([V3(1.68, .95, .25), V3(1.82, 1.8, .2), V3(1.82, 2.8, .2), V3(1.5, 3.65, .22), V3(.4, 3.7, .24), V3(-.8, 3.66, .22)]);
    place(trail(vine, 58, .15, { flower: [0xf0285a, 0xffffff, 0xff7fa8], thick: .016 }), 0, 0, 0, garden);
    const can = new THREE.Group(); can.position.set(-.55, 0, .75); garden.add(can); cyl(.12, .13, .24, yellow, 0, .12, 0, can); cyl(.015, .025, .26, yellow, .16, .2, 0, can).rotation.z = -.9;
    add(new THREE.Mesh(new THREE.TorusGeometry(.08, .012, 6, 12, Math.PI), yellow), 0, .26, 0, can);
    let waterer;
    if (activity === 'water') {   // on a step stool at the sill, side-on to CAM 03, watering a pot
      can.visible = false; const spare = can.clone();
      waterer = new THREE.Group(); waterer.position.set(3.98, 0, -.9); waterer.rotation.y = Math.PI / 4; S.add(waterer);
      box(.44, .05, .34, yellow, 0, .575, .02, waterer); box(.44, .05, .2, yellow, 0, .285, -.24, waterer);
      [-.2, .2].forEach(x => { box(.04, .55, .3, white, x, .275, .02, waterer); box(.04, .26, .2, white, x, .13, -.24, waterer); });
      chibi(waterer, 'water', V3(0, .907, 0), 0, (hold) => {
        const out = new THREE.Group(); out.rotation.y = -Math.PI / 4; hold.add(out);   // its x points at the window
        const c = spare; c.visible = true; c.position.set(0, -.255, 0); c.scale.setScalar(.75);
        const tilt = new THREE.Group(); tilt.rotation.z = -.55; tilt.add(c); out.add(tilt);
        const wet = new THREE.MeshBasicMaterial({ color: 0x4fb4f2 });
        [-.012, 0, .012].forEach((z, i) => { const arc = new THREE.QuadraticBezierCurve3(V3(.15, -.13, z), V3(.24 + i * .02, -.09, z * 2), V3(.27 + i * .035, -.29, z * 4));
          add(new THREE.Mesh(new THREE.TubeGeometry(arc, 10, .009, 6), wet), 0, 0, 0, out).castShadow = false; });
      });
    }
    win.traverse(o => { o.castShadow = false; });   // pots, vine, frame and curtains would scatter small hard shadows over the floor
    [['blue daze', -1.3, 2.95], ['impatiens', .95, 2.8]].forEach(([k, x, y]) => { const hang = new THREE.Group(); hang.position.set(x, y, .55); garden.add(hang); const up = 3.88 - y;
      [-.1, .1].forEach(o => cyl(.004, .004, up, M(0xd9b88a), o * .5, up / 2, 0, hang, 5).rotation.z = o / up);
      lathe([[0, -.1], [.09, -.09], [.15, .03], [.15, .08], [.125, .08], [0, .05]], white, 0, 0, 0, hang, 18); place(potted(k, .19), 0, .03, 0, hang); hang.traverse(o => { o.castShadow = false; }); });
    place(plantPot(0, 0, .95, 0xf3b9a0), 4.35, 0, 2.0, bkPlant);

    /* ============ FOYER (left wall, local frame: wall at z=0, room toward -z) ============ */
    const foyer = new THREE.Group(); foyer.position.set(-RX, 0, 0); foyer.rotation.y = -Math.PI / 2; S.add(foyer);   // local x = world z
    const entry = new THREE.Group(); foyer.add(entry);
    const sr = new THREE.Group(); sr.position.set(-1.15, 0, -.17); entry.add(sr);                     // shoe rack between the bathroom block and the door
    box(.68, .04, .32, wood, 0, .45, 0, sr); box(.68, .04, .32, wood, 0, .22, 0, sr); [-.32, .32].forEach(x => box(.04, .47, .32, wood, x, .235, 0, sr));
    const shoe = (x, y, c) => [-.055, .055].forEach(o => { box(.09, .07, .22, M(c), x + o, y + .035, 0, sr); box(.09, .05, .08, M(c), x + o, y + .095, .06, sr); });
    shoe(-.16, .24, 0xffffff); shoe(.16, .24, 0x3f7be0); shoe(-.16, .47, 0xffd23f); shoe(.16, .47, 0xe8463a);
    box(.66, .06, .04, woodDark, -1.15, 2.0, -.03, entry); [-1.4, -1.15, -.9].forEach(x => cyl(.015, .015, .1, steel, x, 2.0, -.08, entry).rotation.x = Math.PI / 2);
    box(.32, .8, .14, yellow, -1.35, 1.58, -.12, entry); box(.26, .32, .06, M(0xf2e6c8), -.94, 1.75, -.1, entry);
    cyl(.08, .08, .35, white, -.65, .175, -.15, entry); cyl(.022, .05, .9, M(0x3f7be0), -.65, .55, -.15, entry);   // umbrella stand

    /* ============ KITCHENETTE + FRIDGE (left wall) ============ */
    const kit = new THREE.Group(); kit.position.set(-RX + .31, 0, 2.2); kit.rotation.y = -Math.PI / 2; S.add(kit);   // local -z faces the room
    const KW = 2.7;
    box(KW, .86, .6, M(0xf2c75c, { roughness: .6 }), 0, .45, 0, kit); box(KW, .08, .56, M(0xd8d2c6), 0, .04, .02, kit); box(KW + .04, .05, .64, M(0xe8e2d6), 0, .9, 0, kit);
    for (let i = 0; i < 4; i++) { box(KW / 4 - .04, .72, .01, M(0xffe08a), -KW / 2 + KW / 8 + i * KW / 4, .47, -.305, kit); box(.14, .02, .02, steel, -KW / 2 + KW / 8 + i * KW / 4, .74, -.32, kit); }
    const tileT = canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.strokeStyle = '#dfe6ea'; g.lineWidth = 2; for (let x = 0; x <= w; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, [6, 2]);
    plane(KW, .78, M(0xffffff, { map: tileT }), 0, 1.31, .29, kit).rotation.y = Math.PI;
    box(.5, .03, .38, steel, -.85, .935, 0, kit); box(.42, .02, .3, M(0x8a929e), -.85, .955, 0, kit); cyl(.02, .02, .25, steel, -.85, 1.05, .2, kit); cyl(.015, .015, .15, steel, -.85, 1.17, .13, kit).rotation.x = Math.PI / 2;
    box(.4, .04, .3, white, -.35, .945, .02, kit); [0, 1, 2, 3].forEach(i => cyl(.12, .12, .015, M([0xffffff, 0xffe58a, 0xffffff, 0x9fd6ff][i]), -.48 + i * .08, 1.07, .02, kit).rotation.z = Math.PI / 2);
    box(.62, .02, .44, M(0x20242c), .55, .935, 0, kit); [[.42, -.08], [.7, .1]].forEach(([x, z]) => cyl(.1, .1, .008, M(0x5a2a2a), x, .95, z, kit));
    const kettle = new THREE.Group(); kettle.position.set(.42, .95, -.08); kit.add(kettle);
    cyl(.1, .12, .2, white, 0, .1, 0, kettle); cyl(.06, .1, .06, white, 0, .23, 0, kettle); cyl(.015, .025, .12, white, -.13, .12, 0, kettle).rotation.z = .9; add(new THREE.Mesh(new THREE.TorusGeometry(.07, .012, 6, 16, Math.PI), yellow), 0, .26, 0, kettle).rotation.y = Math.PI / 2;
    cyl(.1, .09, .05, M(0x3a3a46), .7, .98, .1, kit);
    const rc = new THREE.Group(); rc.position.set(1.08, .925, .05); kit.add(rc);
    cyl(.15, .14, .22, M(0xfafafa), 0, .11, 0, rc); add(new THREE.Mesh(new THREE.SphereGeometry(.15, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), M(0xfafafa)), 0, .22, 0, rc).scale.y = .4; box(.08, .04, .02, M(0xff8a3d), 0, .12, -.15, rc);
    [[0xf4efe0, -.2], [0xe8a040, -.05], [0x6a8a3a, .1], [0xc83a2a, .25]].forEach(([c, x]) => jar(x, .925, .2, .2, c, kit));
    cyl(.06, .05, .14, yellow, -1.22, .995, .18, kit); [-.02, 0, .02].forEach((o, i) => cyl(.008, .008, .24, M(i ? 0x8a929e : 0xa87a50), -1.22 + o, 1.1, .18 + o, kit).rotation.z = o * 6);
    box(.36, .02, .22, wood, .02, .935, -.12, kit);
    const kMug = new THREE.Group(); kMug.position.set(-.08, .925, -.2); kit.add(kMug); cyl(.06, .055, .12, yellow, 0, .06, 0, kMug); add(new THREE.Mesh(new THREE.TorusGeometry(.035, .01, 6, 12), yellow), .07, .06, 0, kMug);
    const herb = new THREE.Group(); herb.position.set(1.22, .925, -.18); kit.add(herb); cyl(.07, .055, .12, M(0xe07a4a), 0, .06, 0, herb); place(bush(.1, 18), 0, .1, 0, herb);
    const towelT = canvasTex(32, 32, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd23f'; for (let i = 0; i < 4; i++) { g.fillRect(i * 8, 0, 4, h); g.fillRect(0, i * 8, w, 4); } });
    box(.6, .02, .02, steel, .55, .8, -.33, kit); plane(.26, .36, M(0xffffff, { map: towelT, side: THREE.DoubleSide }), .55, .62, -.345, kit).rotation.y = Math.PI;
    box(1.4, .66, .34, M(0xf2c75c, { roughness: .6 }), -.65, 2.18, .13, kit); [-1.0, -.3].forEach(x => { box(.68, .62, .01, M(0xffe08a), x, 2.18, -.045, kit); box(.02, .14, .02, steel, x + .28, 1.95, -.06, kit); });
    [1.62, 2.12].forEach(y => box(1.1, .04, .28, wood, .8, y, .16, kit));
    [[.4, 0xffd23f], [.58, 0xffffff], [.76, 0x9fd6ff], [.94, 0xffffff]].forEach(([x, c]) => cyl(.055, .05, .11, M(c), x, 1.695, .14, kit));
    [1.05, 1.2].forEach(x => cyl(.1, .06, .07, yellowSoft, x, 1.675, .14, kit));
    [0, 1, 2].forEach(i => cyl(.11, .11, .015, white, .5, 2.15 + i * .02, .14, kit));
    kk('cactus_small_A', 1.12, 2.14, .16, 0, kit, .45); box(.3, .2, .16, M(0xe8463a), .82, 2.24, .14, kit);
    const fridge = new THREE.Group(); fridge.position.set(-RX + .35, 0, 3.95); fridge.rotation.y = -Math.PI / 2; S.add(fridge);
    box(.66, 1.78, .64, M(0x6fb9ad), 0, .89, 0, fridge); box(.64, .01, .01, M(0xd8d8d8), 0, 1.25, -.325, fridge);
    box(.04, .3, .04, steel, -.26, 1.45, -.34, fridge); box(.04, .45, .04, steel, -.26, .9, -.34, fridge);
    [['冷蔵庫', '#ffe45c', .17, .5], ['Kühlschrank', '#9fe0ff', .1, 1.05], ['냉장고', '#ffb8dc', -.04, .88], ['ありがとう', '#b8f0a0', .16, .72]].forEach(([t, c, x, y]) => sticky(t, x, y, -.335, Math.PI, fridge, c, .17));
    // a painted resin souvenir from each trip, in relief
    const mm = {}, C$ = (c) => mm[c] ||= M(c, { roughness: .5 });
    const GB = new THREE.SphereGeometry(1, 10, 6), GS = new THREE.SphereGeometry(1, 5, 3), GH = new THREE.SphereGeometry(1, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2), GC = new THREE.CylinderGeometry(1, 1, 1, 10), bit = (g, geo, c, x, y, z, sx, sy = sx, sz = sx) => { const m = add(new THREE.Mesh(geo === GB && Math.max(sx, sy) < .08 ? GS : geo, C$(c)), x, y, z, g); m.scale.set(sx, sy, sz); m.castShadow = false; return m; };
    const taper = (g, c, x, y, z, r0, r1, h, n = 10) => { const m = add(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, n), C$(c)), x, y + h / 2, z, g); m.castShadow = false; return m; };
    const magnets = [
      (g) => { [-.3, .3].forEach((x) => { [[.21, 0, .62], [.18, .62, .34], [.14, .96, .22], [.09, 1.18, .16]].forEach(([r, y, h]) => { taper(g, 0xc9d4e2, x, y, .18, r, r * .95, h); for (let k = 0; k < h / .16 - .5; k++) taper(g, 0x7f90a8, x, y + .05 + k * .16, .18, r * 1.05, r * 1.05, .04); }); taper(g, 0xe8eef6, x, 1.34, .18, .05, .004, .3, 8); bit(g, GB, 0xe8eef6, x, 1.4, .18, .045); }); bit(g, GC, 0x8a9ab2, 0, .62, .2, .05, .4, .05).rotation.z = Math.PI / 2; [-1, 1].forEach((k) => { bit(g, GC, 0x8a9ab2, k * .07, .44, .2, .02, .34, .02).rotation.z = k * .4; }); },
      (g) => { for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; bit(g, GB, k % 2 ? 0xe07a1a : 0xf5a62e, Math.cos(a) * .5, .74 + Math.sin(a) * .5, .12, .23, .23, .16); } bit(g, GB, 0xf5a62e, 0, .74, .1, .56, .56, .2); bit(g, GB, 0xffd98a, 0, .72, .2, .43, .4, .24); [-1, 1].forEach((k) => { bit(g, GB, 0xffd27a, k * .4, 1.12, .2, .13, .13, .08); bit(g, GB, 0xf08a70, k * .4, 1.12, .26, .07, .07, .05); bit(g, GB, 0x2a2230, k * .16, .8, .42, .055, .075, .03); bit(g, GB, 0xffffff, k * .16 + .02, .83, .45, .018); bit(g, GB, 0xfff6e0, k * .09, .58, .42, .12, .1, .08); }); bit(g, GB, 0x7a3a24, 0, .67, .48, .075, .05, .04); },
      (g) => { const spire = (x, z, k) => { [[.5, 0, .2], [.41, .2, .2], [.32, .4, .22], [.23, .62, .24], [.14, .86, .28]].forEach(([r, y, h], i) => { const t = taper(g, i % 2 ? 0xe6d8b8 : 0xf7f0dd, x, y * k, z, r * k, (r - .07) * k, h * k, 8); t.scale.z = .5; const e = taper(g, 0xd8a83a, x, (y + h - .03) * k, z, (r - .04) * k, (r - .04) * k, .035 * k, 8); e.scale.z = .5; for (let q = -2; q < 3; q++) bit(g, GB, [0xe0623c, 0x3f9a7a, 0x3f6fd0][(q + 2 + i) % 3], x + q * r * .34 * k, (y + .07) * k, z + r * .46 * k * Math.cos(q * .3), .028 * k); }); taper(g, 0xd8a83a, x, 1.14 * k, z, .05 * k, .003, .4 * k, 8); }; spire(-.52, .1, .55); spire(.52, .1, .55); spire(0, .2, 1); },
      (g) => { const red = taper(g, 0xe8343c, .4, 1.09, .04, .27, .27, .06, 24); red.rotation.x = Math.PI / 2; const f = taper(g, 0x4a72b8, 0, 0, .1, .82, .17, 1.12, 14); f.scale.z = .42; const c = taper(g, 0xffffff, 0, .74, .1, .40, .175, .4, 14); c.scale.z = .45; [-.28, -.1, .1, .28].forEach((x, i) => { const d = bit(g, GB, 0xffffff, x, .72, .1 + .16 * Math.cos(x * 3), .1, i % 2 ? .2 : .13, .05); d.rotation.z = -x * .5; }); [[-.55, .1], [-.2, .06], [.25, .12], [.6, .06]].forEach(([x, y]) => { for (let k = 0; k < 5; k++) bit(g, GB, 0xffa8c6, x + Math.cos(k * 1.257) * .075, y + .06 + Math.sin(k * 1.257) * .075, .4, .058, .058, .03); bit(g, GB, 0xf06a94, x, y + .06, .43, .03); }); },
      (g) => { bit(g, GH, 0x5fae4c, 0, 0, .1, .8, .5, .28); [[-.44, .2], [-.18, .36], [.2, .34], [.46, .18], [.02, .16]].forEach(([x, y]) => bit(g, GB, 0x3f8a3c, x, y, .28, .15, .13, .1)); taper(g, 0xeef1f6, 0, .4, .14, .09, .06, .5); taper(g, 0xc3cad6, 0, .82, .14, .12, .24, .13); taper(g, 0x4a90d8, 0, .95, .14, .24, .24, .08); taper(g, 0xf4f6fa, 0, 1.03, .14, .24, .15, .1); taper(g, 0xeef1f6, 0, 1.13, .14, .08, .07, .12); taper(g, 0xd8433c, 0, 1.25, .14, .03, .02, .16, 8); taper(g, 0xffffff, 0, 1.41, .14, .02, .015, .08, 8); taper(g, 0xd8433c, 0, 1.49, .14, .015, .004, .14, 8); },
      (g) => { bit(g, GB, 0xfbf9f4, 0, .74, .16, .56, .49, .28); [-1, 1].forEach((k) => { bit(g, GB, 0x26222c, k * .42, 1.13, .1, .18, .18, .1); bit(g, GB, 0x26222c, k * .21, .76, .38, .125, .16, .07).rotation.z = k * .45; bit(g, GB, 0xffffff, k * .19, .78, .45, .042); bit(g, GB, 0xffa8b0, k * .36, .56, .34, .075, .045, .05); bit(g, GB, 0x26222c, k * .28, .2, .32, .17, .14, .12); }); bit(g, GB, 0x26222c, 0, .6, .45, .07, .045, .04); bit(g, GB, 0xfbf9f4, 0, .2, .1, .44, .3, .2); bit(g, GC, 0x6fae3c, .02, .2, .42, .045, 1.15, .045).rotation.z = Math.PI / 2 - .12; [[.6, .42, .5], [.44, .4, -.5]].forEach(([x, y, r]) => { bit(g, GB, 0x86c94e, x, y, .42, .05, .13, .025).rotation.z = r; }); }];
    magnets.forEach((make, i) => { const g = new THREE.Group(); g.position.set(.215 - (i % 3) * .172, 1.525 - (i / 3 | 0) * .2, -.322); g.rotation.y = Math.PI; g.scale.setScalar(.096); fridge.add(g); make(g); });
    const mw = new THREE.Group(); mw.position.set(0, 1.78, .02); fridge.add(mw); box(.6, .34, .44, M(0xe0644a), 0, .17, 0, mw); plane(.36, .22, M(0x2b3140), -.06, .17, -.222, mw).rotation.y = Math.PI; box(.12, .26, .01, M(0xd8d8d8), .2, .17, -.222, mw);

    /* ============ DINING in front of the kitchenette: white top, birch legs, yellow seat pads ============ */
    const dine = new THREE.Group(), frontLight = dine; S.add(dine);
    const DX = -2.9, DZ = 2.2;
    cyl(.48, .48, .05, white, DX, .95, DZ, dine); cyl(.04, .04, .9, birch, DX, .47, DZ, dine); [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 2 + Math.PI / 4; box(.45, .04, .06, birch, DX + Math.cos(a) * .2, .03, DZ + Math.sin(a) * .2, dine).rotation.y = -a; });
    function dChair(z, ry) { const g = new THREE.Group(); g.position.set(DX, 0, z); g.rotation.y = ry; dine.add(g);
      [[-.2, -.18], [.2, -.18], [-.2, .18], [.2, .18]].forEach(([x, zz]) => box(.04, .6, .04, birch, x, .3, zz, g));
      box(.46, .05, .44, white, 0, .62, 0, g); puffy(.46, .12, .44, yellow, 0, .675, 0, g, .8, .55); box(.46, .5, .04, white, 0, 1.0, -.2, g); [-.2, .2].forEach(x => box(.04, .45, .06, birch, x, .85, -.2, g)); }
    dChair(DZ - .78, 0); dChair(DZ + .78, Math.PI);
    [-.2, .2].forEach(o => box(.28, .01, .22, yellowSoft, DX, .978, DZ + o, dine));
    cyl(.05, .06, .2, glass, DX + .2, 1.075, DZ, dine); [0xffd23f, 0xffffff, 0xff8fc2].forEach((c, i) => { cyl(.006, .006, .2, M(0x4f8a3a), DX + .18 + i * .02, 1.22, DZ, dine); ball(.04, M(c), DX + .18 + i * .02, 1.33, DZ, dine); });
    cyl(.12, .08, .06, white, DX - .18, 1.005, DZ, dine); [[0xffa62b, -.04, 0], [0xe8343c, .04, 0], [0x7cc45a, 0, .04]].forEach(([c, o, y]) => ball(.04, M(c), DX - .18 + o, 1.05 + y, DZ + (y ? 0 : .02), dine));
    pendant(DX, DZ, 1.45, dine, { size: 1.1 });
    if (night) lampLight(0xffc27a, 1.3, 3.4, -4.1, 1.9, 2.4, frontLight);

    const backWall = new THREE.Group(), rightWall = new THREE.Group(), frontLeft = new THREE.Group(); S.add(backWall, rightWall, frontLeft);
    [anime, music, nook, backArt].forEach(o => backWall.add(o));
    [win, bk, bkPlant, waterer].filter(Boolean).forEach(o => rightWall.add(o));
    [kit, fridge, foyer, dine].forEach(o => frontLeft.add(o));
    const loftAll = new THREE.Group(); S.add(loftAll); loftAll.add(loft, ladder);   // loft + ladder hide together
    return { backWall, rightWall, frontLeft, loft: loftAll,
      animate: (t) => { chime.rotation.set(Math.sin(t * .7 + 1) * .04, 0, Math.sin(t * .9) * .05);
        flies.forEach(f => { const { home, phase } = f.userData; f.position.set(home.x + Math.sin(t * .4 + phase) * .22, home.y + Math.sin(t * .7 + phase * 2) * .14, home.z); f.material.opacity = .22 + .78 * Math.max(0, Math.sin(t * 1.3 + phase * 3)) ** 2; });
        flicker(t, glim); },
      cam3Items: [
        { title: 'The window plants', sound: 'water', at: V3(4.6, 1.5, -.4) },
        { title: 'The bookshelf', link: links.storygraph, at: V3(4.6, 1.5, 2.95) },
      ],
      cam4Items: [
        { title: 'Fridge magnets', sound: 'click', at: V3(-4.6, 1.4, 3.95) },
        { kind: 'bubble', tag: 'Green owl', title: 'The Duolingo owl', text: 'No streak freezes left 🔪', sound: 'dun', at: V3(taken ? 4.52 : 3.77, .8, -3.8) },
        { title: 'Guitar and ukulele', sound: 'strum', at: V3(.0, 1.3, -3.9) },
      ] };
  }

  /* ================= CAM 03 + 04 · STUDIO (glue, owned by the lead; do not edit) =================
     Layout: window on the RIGHT wall (x=+RX). Opposite it, on the LEFT wall (x=-RX): loft + bathroom block (back-left corner),
     foyer with the pink main door, kitchenette, and the dining area in front of the kitchenette. Workstation on the FRONT wall (z=+RZ).
     CAM 03 looks from (-x,-z): sees FRONT + RIGHT walls (workstation, window, bookshelf); BACK + LEFT are cut away.
     CAM 04 looks from (+x,+z): sees BACK + LEFT walls (loft, foyer, kitchen, dining, anime, music, armchair); FRONT + RIGHT are cut away. */
  function studio() {
    const activity = activityNow(), life = studioLife(activity), work = studioWork(activity);
    const items = [...work.items, ...life.cam3Items, ...life.cam4Items];   // one room, so both cameras offer the same sparkles
    roundRug(1.6, ['#f6c44e', '#fff6e0', '#fdeec8', '#fff6e0', '#fdeec8', '#fff6e0', '#fdeec8'], .1, 1.0);
    const pal = { plain: true, four: true, wood2: true, paper: ['#fdefc0', '#fbe8ac', '#ffffff', '#f5b13a'], band: null, cap: 0xf6ead2, sun: .84, hemi: .44, sunAt: [8, 10, 3.5], holes: { right: { rect: { x: -.4, y: .7, w: 3.5, h: 3.0 } } } };
    S.traverse(m => { if (m.material && m.material.isMeshBasicMaterial) m.castShadow = false; });   // glowing bulbs and screens should not throw shadows
    const anim = (t, dt) => { work.animate(t, dt); life.animate(t, dt); };
    const corners = [V3(-4.2, 3.75, -3.9), V3(4.5, 2.8, -4.0), V3(4.45, 2.4, 3.95), V3(-4.45, 2.2, 3.95)];   // the first is up on the loft
    return [
      { code: 'CAM 03', title: 'The Workstation', tag: 'side projects', intro: 'Her desk.', palette: pal, animate: anim,
        hide: ['back', 'left', 'ceiling'], hideObjs: [life.backWall, life.loft, life.frontLeft].filter(Boolean),
        home: { pos: V3(-8.6, 9.4, -10.2), at: V3(2.3, 1.3, 2.0) }, eye: V3(2.0, 1.6, 1.0), corners, look: { yaw: 159, pitch: -2 }, items },
      { code: 'CAM 04', title: 'The Studio', tag: 'off duty', intro: 'The rest of the flat.', palette: pal, animate: anim,
        hide: ['front', 'right', 'ceiling'], hideObjs: [work.group, life.rightWall].filter(Boolean),
        home: { pos: V3(12.5, 11.5, 14.5), at: V3(-1.2, 1.4, -1.0) }, eye: V3(.3, 1.6, -.3), corners, look: { yaw: 45, pitch: -13 }, items },
    ];
  }

// what each camera shows: the builder of its scene, and which of that scene's views it is
const cameras = [[gpOffice, 0], [iutLab, 0], [studio, 0], [studio, 1]], built = new Map();

/** the room a camera looks into. A room is only built when it is first opened, so a slow device never pays for the others */
export function roomAt(index) {
  const [build, view] = cameras[index], now = lookKey(index), old = built.get(build);
  if (old?.key !== now) { if (old) scrap(old.views[0].scene); built.set(build, { key: now, views: makeRoom(build) }); }
  return built.get(build).views[view];
}

/** hand a replaced room's memory back to the graphics card. Anything the new room shares with it is simply sent again */
function scrap(scene) {
  scene.traverse((o) => {
    o.geometry?.dispose(); o.shadow?.dispose();
    for (const m of [o.material].flat()) if (m) { [...Object.values(m).filter((t) => t !== m.envMap), ...Object.values(m.uniforms ?? {}).flatMap((u) => u.value)].forEach((t) => t?.isTexture && t.dispose()); m.dispose(); }
  });
}

/** what a camera's room looks like right now: a room built under another key is out of date and gets built again.
    Only what shows in that room counts, so the office isn't rebuilt because she picked up her ukulele at home */
export function lookKey(index) {
  const [build] = cameras[index], doing = activityNow();
  return `${isNight()}:${build === studio ? doing : build === gpOffice ? doing === 'away' : ''}`;
}

function makeRoom(build) {
  night = isNight(); twinkle = [];
  const scene = new THREE.Scene();
  S = scene;
  const out = build();   // one view, or several cameras looking at the same scene
  const views = Array.isArray(out) ? out : [out];
  shell(views[0].palette);
  scene.traverse((o) => { if (o.isDirectionalLight || o.isHemisphereLight) o.intensity *= Math.PI * .8; else if (o.isLight) o.intensity *= Math.PI * .6; });   // the old light units were scaled by pi
  const hideAll = [...new Set(views.flatMap((v) => v.hideObjs ?? []))];
  const outsideAll = [...new Set(views.flatMap((v) => v.outsideObjs ?? []))];
  const toggled = new Set([...Object.values(scene.userData.walls), ...hideAll, ...outsideAll]);
  contactShadows(scene, toggled, RX, RZ, WH, night ? 0x070818 : views[0].palette.shade ?? 0x4a2c1c, night ? .72 : .62, views[0].palette.gap, views[0].palette.holes);
  // a lamp goes out with the part of the room it hangs in, so nobody pays for light they can't see the source of
  const lamps = []; scene.traverse((o) => { if (o.isPointLight) lamps.push({ lamp: o, home: o.parent }); });
  for (const { lamp } of lamps) scene.attach(lamp);
  const { fill, refresh } = scene.userData; fill.visible = false;
  /** call with inside when walls come or go, and with nothing when a model has arrived that the GPU hasn't seen */
  scene.userData.refresh = (inside) => { refresh(); if (inside === undefined) scene.userData.cold = true; else fill.visible = inside;
    for (const { lamp, home } of lamps) { lamp.visible = true; for (let o = home; o; o = o.parent) lamp.visible &&= o.visible; } };
  scene.userData.refresh(false);
  simplify(scene, night);
  mergeStill(scene, toggled);
  const panes = []; scene.traverse((o) => { if (o.material?.uniforms?.time) panes.push(o.material.uniforms.time); });
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => V3(x * 4.45, 2.2, z * 3.95));
  return views.map((view) => ({ corners, ...view, animate: (t, dt) => { view.animate?.(t, dt); for (const time of panes) time.value = t; }, scene, walls: scene.userData.walls, hideAll, outsideAll }));
}
