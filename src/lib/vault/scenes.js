// @ts-nocheck
// The GP House room, ported as-is from the design prototype (plain three.js, no framework).
// Kept dense and untyped on purpose: it is scene-building code, not app logic. Types live in scenes.d.ts.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { activityNow, chibi } from './chibi.ts';

// the rooms were tuned with three r128's colour handling and light units
THREE.ColorManagement.enabled = false;

  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const rnd = (a, b) => a + Math.random() * (b - a);

  let S = new THREE.Scene(); // the scene currently being built

  /* ---------- helpers ---------- */
  function canvasTex(w, h, draw, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]); }
    return t;
  }
  const screenTex = canvasTex;
  const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .75 }, o || {}));
  function add(mesh, x, y, z, parent) { mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; (parent || S).add(mesh); return mesh; }
  const box = (w, h, d, m, x, y, z, p) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z, p);
  const cyl = (rt, rb, h, m, x, y, z, p, seg) => add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), m), x, y, z, p);
  const ball = (r, m, x, y, z, p) => add(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), m), x, y, z, p);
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
    kkLoad(name).then((src) => holder.add(src.clone())).catch((e) => console.warn('model failed:', name, e));
    return holder;
  }

  function sticky(txt, x, y, z, ry, parent, col, size) {
    const t = canvasTex(128, 128, (g, w, h) => { g.fillStyle = col || '#ffe45c'; g.fillRect(0, 0, w, h); g.fillStyle = '#5a3d1e'; g.font = `800 ${txt.length > 8 ? 19 : txt.length > 3 ? 28 : 56}px "Hiragino Sans","Noto Sans JP","Noto Sans KR",Arial,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2 + 4); });
    const p = plane(size || .32, size || .32, mat(0xffffff, { map: t, roughness: .9 }), x, y, z, parent); p.rotation.y = ry || 0; p.rotation.z = rnd(-.15, .15); p.castShadow = false; return p;
  }

/* ---------- shared room shell: floor slab, two cut-away walls, sunny light ---------- */
  const RX = 5, RZ = 4.5, WH = 4.4;
  function shell(pal) {
    const floorT = pal.wood2 ? canvasTex(512, 512, (g, w, h) => { for (let y = 0; y < h; y += 48) { let x = (y / 48 % 2) * -120; while (x < w) { const len = rnd(200, 320); g.fillStyle = `hsl(${rnd(32, 38)},${rnd(30, 40)}%,${rnd(78, 84)}%)`; g.fillRect(x, y, len, 46); g.fillStyle = 'rgba(120,90,50,.18)'; g.fillRect(x + len - 2, y, 2, 46); x += len; } g.fillStyle = 'rgba(120,90,50,.2)'; g.fillRect(0, y + 46, w, 2); } }, [3, 3])
      : pal.tile ? canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = `hsl(210,${rnd(10, 16)}%,${rnd(72, 79)}%)`; g.fillRect(x, y, 64, 64); g.fillStyle = 'rgba(80,90,110,.25)'; g.fillRect(x, y, 64, 2); g.fillRect(x, y, 2, 64); } }, [6, 6])
      : canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b9bcc0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = rnd(150, 215) | 0; g.fillStyle = `rgba(${v},${v},${v + 4},.5)`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), 1); } }, [4, 4]);
    const wallT = pal.brick ? canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e8d3bc'; g.fillRect(0, 0, w, h);
        for (let y = 0, row = 0; y < h; y += 22, row++) for (let x = (row % 2) * -32; x < w; x += 64) { g.fillStyle = `hsl(${rnd(6, 14)},${rnd(48, 60)}%,${rnd(42, 52)}%)`; g.fillRect(x + 2, y + 2, 60, 18); } }, [5, 3])
      : canvasTex(64, 64, (g, w, h) => { g.fillStyle = (pal.wall && pal.wall[0]) || '#ecedef'; g.fillRect(0, 0, w, h); }, [1, 1]);
    box(RX * 2 + .5, .4, RZ * 2 + .5, mat(0xc98d4e), -.25, -.2, -.25);
    box(RX * 2, .02, RZ * 2, mat(0xffffff, { map: floorT, roughness: .6 }), 0, .01, 0);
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
        const t = wallT.clone(); t.needsUpdate = true; t.repeat.set(wallT.repeat.x / L, wallT.repeat.y / WH);
        const slab = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: .25, bevelEnabled: false, curveSegments: 16 }), mat(0xffffff, { map: t, roughness: .9 })); g.add(slab);
        if (alongX) slab.position.set(0, 0, sign * (RZ + .25)); else { slab.rotation.y = -Math.PI / 2; slab.position.set(RX + .25, 0, 0); }
      } else mk(len + .5, WH, .25, wallM, WH / 2, .125);
      mk(len, .3, .06, trimM, .15, -.03); if (bandM) mk(len, .5, .04, bandM, 1.35, -.02); mk(len + .5, .12, .4, capM, WH + .06, .1); }
    wall('back', true, -1); wall('left', false, -1); { wall('front', true, 1); wall('right', false, 1);
      const lid = new THREE.Group(); S.add(lid); walls.ceiling = lid; box(RX * 2 + .5, .12, RZ * 2 + .5, new THREE.MeshBasicMaterial({ color: 0xe9ebee }), 0, WH - .04, 0, lid).castShadow = false;
      // the sun lights the outside of those walls, so a soft light from the other side lifts the inside
      const fill = new THREE.DirectionalLight(0xffffff, .5); fill.position.set(-6, 7, -8); fill.visible = false; S.add(fill); S.userData.fill = fill; }
    S.userData.walls = walls;
    S.add(new THREE.HemisphereLight(0xfffaf0, 0xe8c48a, pal.hemi || 0.75));
    const sun = new THREE.DirectionalLight(0xfff2cc, pal.sun || 1.05); sun.position.set(6, 12, 8); sun.target.position.set(0, 0, 0); S.add(sun, sun.target);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 30 }); sun.shadow.bias = -.001; sun.shadow.normalBias = .06;
  }

  /* ---------- shared props ---------- */
  const steelM = () => mat(0x8a929e, { metalness: .5, roughness: .4 }), blackM = () => mat(0x20242c, { roughness: .5 });
  function monitor(w, h, tex, x, y, z, ry, parent) { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; (parent || S).add(g); const k = blackM();
    box(.3, .03, .22, k, 0, .015, 0, g); box(.06, .35, .06, k, 0, .19, -.03, g);
    box(w + .06, h + .06, .05, k, 0, .36 + h / 2, -.03, g); plane(w, h, new THREE.MeshBasicMaterial({ map: tex }), 0, .36 + h / 2, 0, g).castShadow = false; return g; }
  function codeTex() { return canvasTex(320, 180, (g, w, h) => { g.fillStyle = '#1e2433'; g.fillRect(0, 0, w, h); const c = ['#ffd23f', '#7ad3ff', '#9fe0a0', '#ff9ac2', '#e8e8e8'];
    for (let y = 16; y < h; y += 13) { let x = 10 + (Math.random() * 3 | 0) * 14; while (x < w - 30) { const l = rnd(14, 60); g.fillStyle = c[Math.random() * 5 | 0]; g.fillRect(x, y, l, 6); x += l + 8; if (Math.random() < .3) break; } } }); }
  function plantPot(x, z, s, pot, parent, tall) { const g = new THREE.Group(); g.position.set(x, 0, z); g.scale.setScalar(s || 1); (parent || S).add(g);
    cyl(.28, .22, .55, mat(pot || 0xffffff), 0, .28, 0, g);
    if (tall) { for (let k = 0; k < 9; k++) { const l = box(.07, rnd(.8, 1.4), .02, mat(k % 2 ? 0x3f7a3a : 0x5a9a44), rnd(-.15, .15), .9, rnd(-.15, .15), g); l.rotation.set(rnd(-.25, .25), rnd(0, 3), rnd(-.25, .25)); } }
    else for (let k = 0; k < 9; k++) { const l = ball(.26, mat(k % 2 ? 0x5fae4a : 0x4f9a44), rnd(-.22, .22), rnd(.75, 1.5), rnd(-.22, .22), g); l.scale.y = 1.3; }
    return g; }
  function officeChair(x, z, ry, seat, parent, lift = 0) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; (parent || S).add(g); const w = mat(0xf2f3f5, { roughness: .5 });
    cyl(.035, .035, .42 + lift, w, 0, .25 + lift / 2, 0, g); for (let i = 0; i < 5; i++) { const l = box(.34, .035, .05, w, 0, .04, 0, g); l.rotation.y = i * Math.PI * 2 / 5; l.translateX(.17); }
    box(.52, .1, .5, mat(seat), 0, .5 + lift, 0, g); box(.5, .62, .05, mat(0xd8dade), 0, .88 + lift, -.23, g); return g; }


  function archShape(w, hs, x, y, sh) { // w = half width, hs = height of straight sides
    sh = sh || new THREE.Shape(); sh.moveTo(x - w, y); sh.lineTo(x + w, y); sh.lineTo(x + w, y + hs); sh.quadraticCurveTo(x + w, y + hs + w * 1.1, x, y + hs + w * 1.65); sh.quadraticCurveTo(x - w, y + hs + w * 1.1, x - w, y + hs); sh.lineTo(x - w, y); return sh; }
  // a pointed-arch frame, open in the middle
  function archFrame(w, hs, border, mat_, x, y, z, parent) {
    const sh = archShape(w + border, hs + border * .2, x, y - border * .2); sh.holes.push(archShape(w, hs, x, y, new THREE.Path()));
    const m = add(new THREE.Mesh(new THREE.ShapeGeometry(sh, 20), mat_), 0, 0, z, parent); m.castShadow = false; return m; }

  /* ================= CAM 01 · GP HOUSE (Grameenphone office) =================
     Zones: meeting nook on the teal wall (back-left), brick wall with door, Spot Awards,
     glass curtain wall with the column bar, an L of bench desks in the front-right corner,
     geodesic dome lounge front-left. */
  function gpOffice() {
    const white = mat(0xffffff, { roughness: .5 });
    const deskTop = mat(0xf1e6d2, { roughness: .45 }), legM = mat(0xfafafa, { roughness: .4 });
    const teal = 0x2aa7c9;

    /* ---------- walls ---------- */
    // back wall, left part: red brick with a red door, exit sign, Spot Awards
    const BRICK_X1 = -.8; const _S0 = S, BQ = new THREE.Group(), BQi = new THREE.Group(); BQ.position.set(-RX, 0, -5.3); BQ.rotation.y = Math.PI / 2; BQi.position.z = RZ + .05; BQ.add(BQi); _S0.add(BQ); S = BQi;
    const brickT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#d8c0a8'; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += 20, r++) for (let x = (r % 2) * -30; x < w; x += 60) { g.fillStyle = `hsl(${rnd(8, 14)},${rnd(44, 54)}%,${rnd(40, 48)}%)`; g.fillRect(x + 2, y + 2, 56, 16); } }, [3, 3]);
    box(BRICK_X1 + RX, WH, .06, mat(0xffffff, { map: brickT }), (BRICK_X1 - RX) / 2, WH / 2, -RZ + .03).castShadow = false;
    const doorG = new THREE.Group(); doorG.position.set(-4.35, 0, -RZ + .06); S.add(doorG);
    box(1.15, 2.45, .06, mat(0x8a3a24), 0, 1.225, 0, doorG); box(1.0, 2.35, .06, mat(0xc0452c, { roughness: .45 }), 0, 1.175, .03, doorG);
    box(.62, .62, .02, mat(0xd8eef8, { roughness: .1 }), 0, 1.65, .07, doorG); box(.06, .3, .05, mat(0xd8dce4, { metalness: .5 }), .38, 1.1, .09, doorG);
    const exitT = canvasTex(128, 48, (g, w, h) => { g.fillStyle = '#1f9a4a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = '800 22px Arial'; g.fillText('← EXIT', 14, 32); });
    box(.56, .22, .05, mat(0xf2f2f2), 0, 2.72, .03, doorG); plane(.52, .19, new THREE.MeshBasicMaterial({ map: exitT }), 0, 2.72, .06, doorG).castShadow = false;
    S = _S0;

    // back wall, right part: glass curtain wall onto the city, timber handrail
    const cityT = canvasTex(880, 300, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#bfe0ff'); gr.addColorStop(1, '#f2f7fb'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.9)'; [[80, 50], [330, 70], [620, 45], [820, 80]].forEach(([x, y]) => [0, 18, 36].forEach((d, k) => { g.beginPath(); g.arc(x + d, y - (k % 2) * 8, 16, 0, 7); g.fill(); }));
      let x = 0; while (x < w) { const bw = rnd(40, 90), bh = rnd(90, 230); g.fillStyle = ['#d9dee6', '#c8d6e6', '#e6e0d6', '#b9cde0', '#cf9c84'][Math.random() * 5 | 0]; g.fillRect(x, h - bh, bw, bh);
        g.fillStyle = 'rgba(70,110,160,.45)'; for (let yy = h - bh + 8; yy < h - 6; yy += 14) for (let xx = x + 5; xx < x + bw - 6; xx += 10) g.fillRect(xx, yy, 6, 8); x += bw + rnd(4, 14); } });
    const GW = RX * 2, GX = 0;
    const glass = new THREE.Group(); glass.position.set(GX, 0, -RZ + .03); S.add(glass);
    plane(GW, WH, new THREE.MeshBasicMaterial({ map: cityT }), 0, WH / 2, 0, glass).castShadow = false;
    const mull = mat(0xf2f4f6, { roughness: .35 });
    for (let i = 0; i <= 9; i++) box(.07, WH, .08, mull, -GW / 2 + .035 + i * (GW - .07) / 9, WH / 2, .04, glass);
    [1.3, 2.6, 3.8].forEach(y => box(GW, .05, .08, mull, 0, y, .04, glass));
    for (let i = 0; i <= 9; i++) { const x = -GW / 2 + .4 + i * (GW - .8) / 9; box(.05, .5, .05, mull, x, .25, .03, glass).castShadow = false; box(.05, .5, .05, mull, x, .25, .03, glass); }
    
    
    

    // left wall: teal felt below a wood-slat band (meeting nook)
    box(.04, 2.9, RZ * 2 - .1, mat(0x5a9a9c, { roughness: 1 }), -RX + .02, 1.45 + .3, 0).castShadow = false;
    const slatT = canvasTex(256, 64, (g, w, h) => { g.fillStyle = '#6a4428'; g.fillRect(0, 0, w, h); g.fillStyle = '#a87a50'; for (let x = 0; x < w; x += 10) g.fillRect(x, 0, 6, h); }, [10, 1]);
    box(.06, 1.15, RZ * 2 - .1, mat(0xffffff, { map: slatT }), -RX + .03, WH - .58, 0).castShadow = false;
    const ledM = new THREE.MeshBasicMaterial({ color: 0xfff1c8 });
    box(.03, .03, RZ * 2 - .2, ledM, -RX + .08, WH - 1.17, 0).castShadow = false;

    // exposed ceiling nod: blue duct along both wall tops, on brackets
    const ductM = mat(0x2f52b8, { roughness: .55 });
    const d1 = cyl(.2, .2, RX * 2 - .1, ductM, 0, WH - .32, -RZ + .32); d1.rotation.z = Math.PI / 2; d1.castShadow = false;
    const d2 = cyl(.2, .2, RZ * 2 - .1, ductM, -RX + .32, WH - .32, 0); d2.rotation.x = Math.PI / 2; d2.castShadow = false;
    for (let x = -4.5; x <= 4.5; x += 1.5) box(.06, .06, .3, mat(0x9aa3b2), x, WH - .32, -RZ + .15).castShadow = false;
    for (let z = -4; z <= 4; z += 1.6) box(.3, .06, .06, mat(0x9aa3b2), -RX + .15, WH - .32, z).castShadow = false;

    /* ---------- floor zones ---------- */
    const rugT = (a, b) => canvasTex(256, 256, (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = b; g.lineWidth = 6; for (let i = -h; i < w; i += 40) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); } });
    box(2.0, .02, 3.6, mat(0xffffff, { map: rugT('#e9e2d4', '#d9cdb8'), roughness: 1 }), -3.35, .025, 2.5).castShadow = false;
    const roundRug = add(new THREE.Mesh(new THREE.CylinderGeometry(1.65, 1.65, .02, 40), mat(0xffffff, { map: rugT('#d7eef0', '#bfe2e6'), roughness: 1 })), -3.35, .025, -2.2); roundRug.castShadow = false;

    /* ---------- meeting nook: SSO whiteboard, long white table, orange chairs ---------- */
    const board = new THREE.Group(); board.position.set(-RX + .06, 0, 2.4); board.rotation.y = Math.PI / 2; S.add(board);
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
    box(3.3, 1.45, .05, mat(0xd8dce4), 0, 2.25, .0, board); plane(3.2, 1.35, mat(0xffffff, { map: ssoT, roughness: .3 }), 0, 2.25, .03, board).castShadow = false;
    box(3.1, .05, .1, mat(0xd8dce4), 0, 1.5, .06, board);
    [['#e8343c', -1.0], ['#1e88e5', -.85], ['#2b3140', -.7]].forEach(([c, x]) => { const mk = cyl(.018, .018, .14, mat(c), x, 1.55, .08, board); mk.rotation.z = Math.PI / 2; });
    const meet = new THREE.Group(); meet.position.set(-3.35, 0, 2.5); S.add(meet);
    box(1.0, .06, 2.7, white, 0, .98, 0, meet); box(.12, .95, .12, mat(0xb0b6c2, { metalness: .5 }), 0, .48, -.8, meet); box(.12, .95, .12, mat(0xb0b6c2, { metalness: .5 }), 0, .48, .8, meet);
    box(.5, .04, .5, mat(0xb0b6c2, { metalness: .4 }), 0, .02, -.8, meet); box(.5, .04, .5, mat(0xb0b6c2, { metalness: .4 }), 0, .02, .8, meet);
    const conf = add(new THREE.Mesh(new THREE.CylinderGeometry(.14, .16, .05, 3), mat(0x2b3140)), 0, 1.04, 0, meet); conf.rotation.y = .3;
    [-.5, .4].forEach(z => { officeChair(-.72, z, Math.PI / 2, 0xf0902a, meet); officeChair(.72, z, -Math.PI / 2, 0xf0902a, meet); });
    officeChair(0, 1.65, Math.PI, 0xf0902a, meet);
    [[-.2, -.95], [.25, .55]].forEach(([x, z]) => { box(.22, .015, .3, mat(0xfffaf0), x, 1.02, z, meet); });
    cyl(.05, .04, .12, mat(0xfffaf0), .2, 1.07, -.5, meet); cyl(.05, .04, .12, mat(0xffd23f), -.25, 1.07, .9, meet);
    /* ---------- Spot Awards + on the brick ---------- */
    S = BQi; const spot = new THREE.Group(); spot.position.set(-2.9, 0, -RZ + .07); S.add(spot);
    spot.position.x = -2.3;
    const awards = [
      ['Best Co-Creator', 'NOV 2024', 'AppCity redesign'], ['Most Resilient', 'JAN 2025', 'Fast, adaptive delivery'],
      ['Most Innovative Mind', 'SEP 2025', 'Faster container builds'], ['Master of All Trades', 'OCT 2025', 'Unblocked the sprint'],
      ['Best Co-Creator', 'NOV 2025', 'Staging deploy readiness'], ['Most Resilient', 'NOV 2025', 'Stage deployment pipeline'],
      ['Best Co-Creator', 'JAN 2026', 'Speed with quality'], ['Most Empowering', 'JUL 2026', 'Catalog and config']];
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
    cyl(.5, .5, 1.35, mat(0xffffff, { map: flT }), colX, .68, colZ);
    [[colX - .95, colZ + .45], [colX + .2, colZ + 1.0]].forEach(([x, z]) => { cyl(.17, .17, .05, white, x, 1.0, z, brk); cyl(.022, .022, 1.0, steelM(), x, .5, z, brk); const footRest = add(new THREE.Mesh(new THREE.TorusGeometry(.13, .012, 6, 20), steelM()), x, .35, z, brk); footRest.rotation.x = Math.PI / 2; cyl(.16, .16, .02, steelM(), x, .012, z, brk); });
    cyl(.05, .04, .12, mat(0xffd23f), colX - .55, 1.47, colZ + .3); cyl(.05, .04, .12, mat(0xfffaf0), colX + .3, 1.47, colZ + .55);
    plantPot(-4.45, -4.0, .9, 0xffffff, null, true); plantPot(-2.1, -4.0, .85, 0xffffff, null, true); plantPot(4.45, -4.0, .95, 0xffffff, null, true); plantPot(3.85, -4.05, .6, 0xffffff, null, false);
    const trough = new THREE.Group(); trough.position.set(-.3, 0, -4.0); S.add(trough); box(1.2, .28, .3, blackM(), 0, .66, 0, trough);
    [[-.55, -.1], [.55, -.1], [-.55, .1], [.55, .1]].forEach(([x, z]) => box(.03, .52, .03, blackM(), x, .26, z, trough));
    for (let k = 0; k < 14; k++) { const l = box(.06, rnd(.45, .8), .02, mat(k % 2 ? 0x3f7a3a : 0x6a9a44), rnd(-.52, .52), 1.05, rnd(-.07, .07), trough); l.rotation.set(rnd(-.2, .2), rnd(0, 3), rnd(-.2, .2)); }
    

    /* ---------- wavy bench desks (continuous runs, round joints) ---------- */
    const DR = new THREE.Group(); DR.position.set(4.1, 0, 0); DR.rotation.y = -Math.PI / 2; S.add(DR);
    let desks = new THREE.Group(); DR.add(desks);
    function deskRun(pts) {
      const segs = [];
      for (let i = 0; i < pts.length - 1; i++) { const [x0, z0] = pts[i], [x1, z1] = pts[i + 1]; const dx = x1 - x0, dz = z1 - z0, len = Math.hypot(dx, dz), a = Math.atan2(dz, dx);
        const t = box(len, .06, .85, deskTop, (x0 + x1) / 2, 1.0, (z0 + z1) / 2, desks); t.rotation.y = -a;
        box(len - .1, .4, .03, mat(0xe8e2d6), (x0 + x1) / 2 + Math.sin(a) * .38, .74, (z0 + z1) / 2 - Math.cos(a) * .38, desks).rotation.y = -a;
        let px = -dz / len, pz = dx / len; if (pz < 0) { px = -px; pz = -pz; }
        segs.push({ g: desks, cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, a, len, px, pz }); }
      pts.forEach(([x, z], i) => { if (i > 0 && i < pts.length - 1) cyl(.425, .425, .06, deskTop, x, 1.0, z, desks, 32);
        // A-frame legs at each node, splayed across the depth
        const s = segs[Math.min(i, segs.length - 1)]; [-1, 1].forEach(k => box(.05, 1.0, .05, legM, x + s.px * k * .34, .5, z + s.pz * k * .34, desks));
        box(.05, .05, .72, legM, x, .06, z, desks).rotation.y = -s.a; });
      return segs;
    }
    const runA = deskRun([[-1.25, -.35], [.2, -.1], [1.55, -.45], [3.05, -.2]]);
    const DRb = new THREE.Group(); DRb.position.set(2.25, 0, 5.6); DRb.rotation.y = Math.PI; S.add(DRb); desks = new THREE.Group(); DRb.add(desks);
    const runB = deskRun([[-.95, 1.75], [.45, 2.0], [1.8, 1.65], [3.15, 1.9]]);
    const face = s => Math.atan2(s.px, s.pz);
    const at = (s, f, side) => [s.cx + s.px * f + Math.cos(s.a) * (side || 0), s.cz + s.pz * f + Math.sin(s.a) * (side || 0)];
    function props(s, opts) {
      const [mx, mz] = at(s, -.18); const ry = face(s);
      const monT = opts.dim ? canvasTex(64, 36, (g, w, h) => { g.fillStyle = '#2b3140'; g.fillRect(0, 0, w, h); }) : (opts.tex || codeTex());
      monitor(.75, .42, monT, mx, 1.03, mz, ry, s.g);
      if (opts.dim) { const [cx, cz] = at(s, .72); officeChair(cx, cz, ry + Math.PI, teal, s.g); return; }
      const [kx, kz] = at(s, .12); const kb = box(.5, .02, .16, mat(0xf2f2f2), kx, 1.04, kz, s.g); kb.rotation.y = ry;
      const [ux, uz] = at(s, .12, .36); box(.07, .025, .11, mat(0xf2f2f2), ux, 1.04, uz, s.g).rotation.y = ry;
      const [gx, gz] = at(s, .05, -.5); cyl(.05, .045, .12, mat(opts.mug || 0xfffaf0), gx, 1.09, gz, s.g);
      if (opts.book) { const [bx, bz] = at(s, .2, .55); box(.2, .03, .28, mat(opts.book), bx, 1.045, bz, s.g).rotation.y = ry; }
      if (opts.plant) { const [px2, pz2] = at(s, -.25, .55); cyl(.07, .06, .12, mat(0xffffff), px2, 1.09, pz2, s.g); ball(.1, mat(0x5fae4a), px2, 1.22, pz2, s.g); }
      if (opts.phones) { const [hx, hz] = at(s, -.05, .58); const h = add(new THREE.Mesh(new THREE.TorusGeometry(.09, .022, 8, 18, Math.PI), mat(0x2b3140)), hx, 1.09, hz, s.g); h.rotation.set(Math.PI / 2, 0, ry); }
      const [cx, cz] = at(s, .72); officeChair(cx, cz, ry + Math.PI, teal, s.g);
    }
    // my desk: two monitors (code + pipelines), mug, plant, headphones
    const myDesk = new THREE.Group(); DR.add(myDesk);
    { const s = runA[0]; const ry = face(s); const [m1x, m1z] = at(s, -.18, -.38), [m2x, m2z] = at(s, -.18, .4);
      monitor(.75, .42, codeTex(), m1x, 1.03, m1z, ry + .12, myDesk);
      monitor(.75, .42, canvasTex(320, 180, (g, w, h) => { g.fillStyle = '#f4f7fb'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b3140'; g.font = '800 16px Arial'; g.fillText('PIPELINES', 10, 22);
        for (let i = 0; i < 7; i++) { g.fillStyle = '#5fe07a'; g.fillRect(10, 36 + i * 19, 14, 14); g.fillStyle = '#c9d2df'; g.fillRect(32, 40 + i * 19, rnd(80, 250), 6); } }), m2x, 1.03, m2z, ry - .12, myDesk);
      const [kx, kz] = at(s, .12); box(.5, .02, .16, mat(0xf2f2f2), kx, 1.04, kz, myDesk).rotation.y = ry;
      const [gx, gz] = at(s, .08, .6); cyl(.05, .045, .13, mat(0xffd23f), gx, 1.1, gz, myDesk);
      const [px2, pz2] = at(s, -.2, -.65); cyl(.07, .06, .12, mat(0xffffff), px2, 1.09, pz2, myDesk); ball(.1, mat(0x5fae4a), px2, 1.22, pz2, myDesk);
      const [nx, nz] = at(s, .25, -.45); box(.22, .03, .3, mat(0x2aa7c9), nx, 1.045, nz, myDesk).rotation.y = ry;
      const [cx, cz] = at(s, .72); officeChair(cx, cz, ry + Math.PI, teal, myDesk); }
    props(runA[1], { mug: 0xffd23f, book: 0xff8fc2, phones: true }); props(runA[2], { dim: true });
    props(runB[0], { plant: true, mug: 0x2aa7c9 }); props(runB[1], { dim: true }); props(runB[2], { book: 0x7cc45a, phones: true, mug: 0xfffaf0 });

    /* ---------- geodesic dome lounge (front-left) ---------- */
    const dome = new THREE.Group(); dome.position.set(-3.35, 0, -2.2); S.add(dome);
    const ico = new THREE.IcosahedronGeometry(1.35, 1), pa = ico.attributes.position, seen = new Set(), rodM = mat(0xf3ead6, { roughness: .45 });
    for (let i = 0; i < pa.count; i += 3) for (let e = 0; e < 3; e++) { const a = new THREE.Vector3().fromBufferAttribute(pa, i + e), b = new THREE.Vector3().fromBufferAttribute(pa, i + (e + 1) % 3);
      if (a.y < -.05 || b.y < -.05) continue; const key = [a, b].map(v => v.toArray().map(n => n.toFixed(2)).join(',')).sort().join('|'); if (seen.has(key)) continue; seen.add(key);
      const len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(.5); const rod = add(new THREE.Mesh(new THREE.CylinderGeometry(.025, .025, len, 6), rodM), mid.x, mid.y + .02, mid.z, dome); rod.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); }
    for (let k = 0; k < 7; k++) { const a = Math.PI * .25 + k * .62; const x = Math.cos(a) * 1.02, z = -Math.sin(a) * 1.02;
      box(.6, .36, .42, mat(0xefe4cc), x, .18, z, dome).rotation.y = a + Math.PI / 2; box(.6, .08, .42, mat(0x3f9a8a), x, .4, z, dome).rotation.y = a + Math.PI / 2; }
    box(.35, .3, .12, mat(0xffd23f), -.6, .6, -.6, dome).rotation.y = .8; box(.35, .3, .12, mat(0xfffaf0), .1, .6, -.95, dome);
    cyl(.32, .32, .04, mat(0xc98d4e), 0, .5, 0, dome); cyl(.04, .04, .48, blackM(), 0, .25, 0, dome);
    plantPot(-4.55, .15, .8, 0xffffff, null, true); plantPot(4.55, 4.1, .85, 0xffffff, null, true); plantPot(4.6, -1.5, .7, 0xffffff, null, false);

    /* ---------- the two walls that only show from inside: front and right ---------- */
    const insideOnly = [];
    {
      const root = _S0;
      const F = new THREE.Group(); F.position.set(0, 0, RZ); F.rotation.y = Math.PI; root.add(F);
      const G = new THREE.Group(); G.position.set(RX, 0, 0); G.rotation.y = -Math.PI / 2; root.add(G); insideOnly.push(F, G);
      box(RX * 2 - .1, WH - .1, .04, mat(0x5a9a9c, { roughness: 1 }), 0, WH / 2 - .05, .02, F).castShadow = false;
      const dark = mat(0x3a3128, { roughness: .6 });
      const text = (g, str, x, y, size, color, weight) => { g.fillStyle = color; g.font = `${weight || 700} ${size}px "JetBrains Mono",ui-monospace,Menlo,monospace`; g.fillText(str, x, y); };

      // a standing whiteboard with the day's to-dos
      const todoT = canvasTex(320, 240, (g, w, h) => { g.fillStyle = '#fbfcfd'; g.fillRect(0, 0, w, h); text(g, 'TO DO', 20, 44, 32, '#2b3140', 800);
        ['ship the release', 'review PRs', 'rotate secrets', 'write the docs', 'coffee'].forEach((t, i) => { const y = 70 + i * 34, done = i < 2; g.strokeStyle = '#2b3140'; g.lineWidth = 3; g.strokeRect(22, y, 20, 20);
          if (done) { g.strokeStyle = '#1f9a4a'; g.beginPath(); g.moveTo(25, y + 10); g.lineTo(32, y + 18); g.lineTo(48, y - 6); g.stroke(); }
          text(g, t, 56, y + 18, 22, done ? '#9aa4ad' : '#2b3140', 600); if (done) { g.fillStyle = '#9aa4ad'; g.fillRect(56, y + 11, t.length * 13, 2); } }); });
      const easel = new THREE.Group(); easel.position.set(1.9, 0, .55); easel.rotation.y = 0; F.add(easel);
      box(1.5, 1.1, .05, mat(0xe8e8e6, { roughness: .5 }), 0, 1.65, 0, easel); plane(1.4, 1.0, mat(0xffffff, { map: todoT, roughness: .5 }), 0, 1.65, .03, easel).castShadow = false;
      [-.6, .6].forEach((x) => box(.05, 1.15, .05, dark, x, .575, -.05, easel)); box(1.3, .04, .1, dark, 0, 1.05, .04, easel);
      [-.6, .6].forEach((x) => box(.05, .05, .5, dark, x, .025, 0, easel));
      plane(RZ * 2, WH, new THREE.MeshBasicMaterial({ map: cityT }), 0, WH / 2, .03, G).castShadow = false;
      for (let i = 0; i <= 8; i++) box(.07, WH, .08, mull, -RZ + .035 + i * (RZ * 2 - .07) / 8, WH / 2, .06, G).castShadow = false;
      [1.3, 2.6, 3.8].forEach((y) => { box(RZ * 2, .05, .08, mull, 0, y, .06, G).castShadow = false; });
    }

    return {
      palette: { wall: ['#ecedef'], cap: 0xd8dadf }, eye: V3(-.8, 1.6, .6),
      hide: ['front', 'right', 'ceiling'], hideObjs: insideOnly,
      items: [
        { tag: 'Galaxy', title: 'One platform, many products', text: 'Galaxy is the shared platform behind the B2B products: sign-in, users, onboarding, orders and billing are built once and every product plugs in. She built the sign-in at its centre, the IAM service behind SSO for 900+ enterprise users: OAuth 2.0, 2FA, RBAC, in Spring Boot.', at: V3(-4.85, 2.25, 2.4) },
        ...awards.map(([title, date, gist], i) => ({ tag: date, title, text: `Spot Award for: ${gist}.`, at: trophyAt[i], fov: 24 })),
      ] };
  }

  /* the campus seen through the IUT windows: the brick gate, palms, a lake with a bridge, rain. Local z is the distance beyond the wall. */
  function campusScene() {
    const group = new THREE.Group(), flatMat = (c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).convertSRGBToLinear(), side: THREE.DoubleSide });
    const put = (m, x, y, z, parent) => { m.position.set(x, y, z); m.castShadow = m.receiveShadow = false; (parent || group).add(m); return m; };
    const brick = flatMat(0xa24a2e), dark = flatMat(0x5e2416), light = flatMat(0xc2623c);
    const sky = canvasTex(8, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#aab5bb'); gr.addColorStop(.7, '#dfe4e3'); gr.addColorStop(1, '#eef0ee'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    put(new THREE.Mesh(new THREE.PlaneGeometry(260, 110), new THREE.MeshBasicMaterial({ map: sky })), 0, 30, -90);
    put(new THREE.Mesh(new THREE.PlaneGeometry(260, 60), flatMat(0x74ab5c)), 0, -.8, -50).rotation.x = -Math.PI / 2;     // lawn
    put(new THREE.Mesh(new THREE.PlaneGeometry(260, 6), flatMat(0x7b9a78)), 0, 2.2, -68);                                // tree line
    // the lake, with light streaks that drift
    const waterT = canvasTex(256, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6f8fa3'); gr.addColorStop(1, '#3f5e73'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(255,255,255,${rnd(.05, .2)})`; g.fillRect(rnd(0, w), rnd(0, h), rnd(14, 60), 2); } }, [10, 4]);
    const lake = put(new THREE.Mesh(new THREE.PlaneGeometry(260, 29), new THREE.MeshBasicMaterial({ map: waterT })), 0, -.9, -15); lake.rotation.x = -Math.PI / 2;
    // raindrops landing on the water
    const ringG = new THREE.RingGeometry(.8, 1, 24), rings = [];
    for (let i = 0; i < 40; i++) { const r = put(new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false })), rnd(-22, 22), -.88, rnd(-26, -1.5)); r.rotation.x = -Math.PI / 2; rings.push({ r, phase: Math.random() }); }
    // the gate: a tall brick slab with a pointed arch and vertical fins
    const gate = new THREE.Group(); gate.position.set(-6, -.8, -32); group.add(gate);
    const sh = new THREE.Shape(); sh.moveTo(-4.5, 0); sh.lineTo(4.5, 0); sh.lineTo(4.5, 12); sh.lineTo(-4.5, 12); sh.lineTo(-4.5, 0); sh.holes.push(archShape(2.2, 5.5, 0, 0, new THREE.Path()));
    put(new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 4, bevelEnabled: false, curveSegments: 14 }), brick), 0, 0, -2, gate);
    put(new THREE.Mesh(new THREE.PlaneGeometry(4.6, 10), dark), 0, 4.9, -2.2, gate);
    for (let i = 0; i < 5; i++) put(new THREE.Mesh(new THREE.BoxGeometry(.5, 11.5 - i * 1.1, 1.2), i % 2 ? light : brick), -5 - i * .9, (11.5 - i * 1.1) / 2, 0, gate);
    // palms
    const trunk = flatMat(0x6e6048), leaf = flatMat(0x3f7e3a), leaf2 = flatMat(0x57963f);
    const leafG = new THREE.PlaneGeometry(3.6, .55, 8, 1); leafG.rotateX(-Math.PI / 2);
    { const q = leafG.attributes.position; for (let i = 0; i < q.count; i++) { const t = (q.getX(i) + 1.8) / 3.6; q.setZ(i, q.getZ(i) * (1 - .85 * t)); q.setY(i, .5 * t - 1.5 * t * t); } }
    const palm = (x, z, h) => { const p = new THREE.Group(); p.position.set(x, -.8, z); group.add(p);
      put(new THREE.Mesh(new THREE.CylinderGeometry(.2, .32, h, 8), trunk), 0, h / 2, 0, p);
      for (let k = 0; k < 14; k++) { const arm = new THREE.Group(); arm.position.y = h; arm.rotation.y = k * Math.PI * 2 / 14 + (x % 1); p.add(arm); const l = put(new THREE.Mesh(leafG, k % 2 ? leaf : leaf2), .1, 0, 0, arm); l.rotation.z = (k % 3) * .12; l.scale.setScalar(.9 + (k % 4) * .08); } };
    for (let i = 0; i < 9; i++) palm(-26 + i * 2.2, -30 - (i % 3) * 1.5, 7 + (i * 7 % 3) * .8);
    palm(20, -33, 8);
    // the bridge: a brick deck on arches, across the right of the lake
    const bs = new THREE.Shape(); bs.moveTo(0, 0); bs.lineTo(26, 0); bs.lineTo(26, 1.7); bs.lineTo(0, 1.7); bs.lineTo(0, 0);
    for (let i = 0; i < 5; i++) bs.holes.push(archShape(.95, .3, 2.6 + i * 4.6, 0, new THREE.Path()));
    put(new THREE.Mesh(new THREE.ExtrudeGeometry(bs, { depth: 1.6, bevelEnabled: false, curveSegments: 10 }), brick), 1, -1.1, -15.5);
    put(new THREE.Mesh(new THREE.BoxGeometry(26, .18, 1.9), light), 14, .66, -14.7);
    // rain
    const N = 900, pos = new Float32Array(N * 6), drop = [];
    for (let i = 0; i < N; i++) drop.push([rnd(-34, 34), rnd(-1, 15), rnd(-5, -45)]);
    const rainG = new THREE.BufferGeometry(); rainG.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const rain = new THREE.LineSegments(rainG, new THREE.LineBasicMaterial({ color: 0xe6eef4, transparent: true, opacity: .5 })); rain.frustumCulled = false; group.add(rain);
    const fill = () => { drop.forEach(([x, y, z], i) => pos.set([x, y, z, x - .12, y - .7, z], i * 6)); rainG.attributes.position.needsUpdate = true; }; fill();
    return { group, update(t, dt) {
      drop.forEach(d => { d[1] -= dt * 16; if (d[1] < -1) d[1] += 16; }); fill();
      waterT.offset.x = t * .006; waterT.offset.y = Math.sin(t * .3) * .01;
      rings.forEach(o => { const p = (t * .55 + o.phase) % 1; o.r.scale.setScalar(.1 + p * 1.1); o.r.material.opacity = (1 - p) * .55; }); } };
  }

  /* ================= CAM 02 · IUT (research and university projects) ================= */
  function iutLab() {
    const benchTop = mat(0xf4f6f8, { roughness: .45 }), steel = steelM(), black = blackM();
    const terracotta = mat(0xc4673f, { roughness: .8 }), cream = mat(0xf3e6d0, { roughness: .8 });
    const paperM = mat(0xfbfaf5, { roughness: .9 });
    function bench(w, d, x, z, ry, parent) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry || 0; (parent || S).add(g);
      box(w, .07, d, benchTop, 0, 1.0, 0, g); box(w - .1, .5, .04, mat(0xdfe3e8), 0, .7, -d / 2 + .05, g);
      [[-w / 2 + .08, -d / 2 + .08], [w / 2 - .08, -d / 2 + .08], [-w / 2 + .08, d / 2 - .08], [w / 2 - .08, d / 2 - .08]].forEach(([lx, lz]) => box(.06, 1.0, .06, steel, lx, .5, lz, g));
      box(w - .2, .04, d - .2, mat(0xe6e9ee), 0, .25, 0, g); return g; }   // lower shelf
    function chair(x, z, ry) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; S.add(g);
      cyl(.04, .04, .45, steel, 0, .25, 0, g); for (let i = 0; i < 5; i++) { const l = box(.36, .04, .06, black, 0, .04, 0, g); l.rotation.y = i * Math.PI * 2 / 5; l.translateX(.18); }
      box(.55, .1, .52, mat(0x2b3140), 0, .52, 0, g); box(.52, .62, .08, mat(0x2b3140), 0, .9, -.24, g); box(.5, .5, .02, mat(0xffd23f), 0, .92, -.195, g); return g; }
    // desk clutter: keyboard + mouse in front of a screen (local coords of a bench group, top at y = 1.035)
    function kbd(x, z, parent) { box(.62, .025, .2, mat(0x2b3140), x, 1.05, z, parent); box(.58, .01, .16, mat(0x4a5262), x, 1.066, z, parent); const m = box(.07, .03, .11, mat(0xe8e8ee), x + .45, 1.05, z, parent); return m; }
    function mug(x, z, c, parent) { cyl(.055, .05, .12, mat(c), x, 1.095, z, parent); const h = add(new THREE.Mesh(new THREE.TorusGeometry(.035, .01, 6, 12), mat(c)), x + .065, 1.1, z, parent); h.rotation.y = Math.PI / 2; }
    function papers(x, z, n, parent) { for (let i = 0; i < n; i++) box(.28, .006, .38, paperM, x, 1.04 + i * .007, z, parent); }   // neat, squared stack
    function notebook(x, z, c, parent) { box(.26, .03, .34, mat(c), x, 1.05, z, parent); }

    /* ---------- back wall: three pointed-arch openings onto campus ---------- */
    const iut = new THREE.Group(); iut.position.set(.2, 0, -RZ + .02); S.add(iut);
    const viewLayer = (n) => canvasTex(768, 420, (g, w, h) => {
      if (n === 0) { const sky = g.createLinearGradient(0, 0, 0, 230); sky.addColorStop(0, '#aeb9bf'); sky.addColorStop(1, '#e6eae8'); g.fillStyle = sky; g.fillRect(0, 0, w, h); }
      if (n === 0) { g.fillStyle = '#7b9a78'; g.fillRect(0, 205, w, 40); }
      if (n === 0) { g.fillStyle = '#74ab5c'; g.fillRect(0, 232, w, 66); }
      const brick = '#b0502f', dark = '#5e2416';
      if (n === 1) { g.fillStyle = brick; g.fillRect(330, 52, 210, 246); g.fillStyle = '#c9683f'; g.fillRect(330, 52, 210, 8); }
      if (n === 1) { for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#bb5a38' : '#9a4328'; g.fillRect(318 - i * 13, 70 + i * 8, 9, 228 - i * 8); } }
      if (n === 1) { g.fillStyle = dark; g.beginPath(); g.moveTo(398, 298); g.lineTo(398, 170); g.quadraticCurveTo(398, 112, 440, 92); g.quadraticCurveTo(482, 112, 482, 170); g.lineTo(482, 298); g.fill(); }
      const palm = (x, y, s) => { g.strokeStyle = '#6e6048'; g.lineWidth = 6 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 5 * s, y - 70 * s, x + 2 * s, y - 130 * s); g.stroke(); g.fillStyle = '#3f7e3a';
        for (let k = 0; k < 9; k++) { g.save(); g.translate(x + 2 * s, y - 130 * s); g.rotate(k * .7); g.beginPath(); g.ellipse(24 * s, 0, 30 * s, 6 * s, .25, 0, 7); g.fill(); g.restore(); } };
      if (n === 1) { [[40, 290, 1.05], [96, 292, .95], [150, 290, 1.1], [205, 292, 1], [262, 291, .9]].forEach(p => palm(...p)); }
      if (n === 2) { const lk = g.createLinearGradient(0, 298, 0, h); lk.addColorStop(0, '#6c8f80'); lk.addColorStop(1, '#3d5b52'); g.fillStyle = lk; g.fillRect(0, 298, w, h - 298); }
      if (n === 2) { g.fillStyle = brick; g.fillRect(540, 262, 228, 38); g.fillStyle = '#c9683f'; g.fillRect(540, 256, 228, 8); }
      if (n === 2) { g.fillStyle = dark; for (let ax = 556; ax < 750; ax += 48) { g.beginPath(); g.moveTo(ax, 300); g.lineTo(ax, 284); g.quadraticCurveTo(ax + 14, 268, ax + 28, 284); g.lineTo(ax + 28, 300); g.fill(); } }
      if (n === 2) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let y = 312; y < h; y += 16) { g.beginPath(); const x = rnd(0, 500); g.moveTo(x, y); g.lineTo(x + rnd(60, 220), y); g.stroke(); } }
      if (n === 2) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; for (let i = 0; i < 70; i++) { const x = rnd(0, w), y = rnd(0, 250); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 20); g.stroke(); } }
    });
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
      for (let k = 0; k < 4; k++) { const l = ball(.08, mat(k % 2 ? 0x5fae4a : 0x4f9a44), rnd(-.05, .05), .2 + rnd(0, .1), rnd(-.05, .05), p); l.scale.y = 1.3; }
      if (i % 2) ball(.035, mat(0xff8fc2), 0, .34, .04, p); }
    const sunL = new THREE.PointLight(0xfff0c0, .45, 6, 2); sunL.position.set(.2, 2.2, -3.4); S.add(sunL);

    // terracotta string course
    box(RX * 2, .08, .06, terracotta, 0, 3.45, -RZ + .04); box(.06, .08, RZ * 2, terracotta, -RX + .04, 3.45, 0);

    /* ---------- stego station (back-left): bench, two screens, Best Paper + research poster ---------- */
    const steg = new THREE.Group(); S.add(steg);
    const paper = new THREE.Group(); paper.position.set(-RX + .04, 0, 0); paper.rotation.y = Math.PI / 2; S.add(paper);
    const photo = url => { const t = new THREE.TextureLoader().load(url); t.anisotropy = 8; return t; };
    box(1.14, .84, .05, mat(0xd9a531, { metalness: .4, roughness: .35 }), -1.0, 2.5, .03, paper); plane(1.04, .74, new THREE.MeshBasicMaterial({ map: photo('/vault/best-paper.jpg') }), -1.0, 2.5, .06, paper).castShadow = false;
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
    const glow = () => new THREE.MeshBasicMaterial({ color: 0x7ad3ff });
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
        fans.push(f); };
      // the graphics card: a long slab lying across the case, two glowing fans facing the glass
      box(.1, .05, .34, mat(0x20242c, { metalness: .4, roughness: .35 }), -W / 2 + .08, .22, .02, g);
      box(.1, .012, .34, glow(), -W / 2 + .08, .2475, .02, g).castShadow = false; rgb.push(g.children[g.children.length - 1]);                                  // lit edge
      fan(-W / 2 + .136, .22, -.08, .065); fan(-W / 2 + .136, .22, .1, .065);
      fan(-W / 2 + .105, H - .16, .18, .05);                                                                        // case fan behind
      const edge = box(.012, H - .1, .012, glow(), W / 2 - .02, H / 2, -D / 2 + .03, g); edge.castShadow = false; rgb.push(edge);   // light strip down the front edge
      for (let r = 0; r < 2; r++) { box(.012, .12, .012, mat(0x20242c), -W / 2 + .06, H - .16, .02 + r * .035, g); const strip = box(.012, .012, .012, glow(), -W / 2 + .06, H - .095, .02 + r * .035, g); strip.castShadow = false; rgb.push(strip); }   // RAM
      return g; }

    /* ---------- centre island: Eureka + Shobdosharothi ---------- */
    const mat2 = box(4.6, .012, 2.7, mat(0x2f4a6e, { roughness: 1 }), -1.85, .018, 3.2); mat2.castShadow = false;      // anti-static floor mat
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
    box(2.62, 1.19, .05, mat(0xd8dce4), 0, 2.45, 0, wb); plane(2.5, 1.07, new THREE.MeshBasicMaterial({ map: photo('/vault/flow.jpg') }), 0, 2.45, .03, wb).castShadow = false;
    box(2.4, .05, .1, mat(0xd8dce4), 0, 1.83, .05, wb); [[-.6, 0xe8463a], [-.45, 0x3f7be0], [-.3, 0x2f9a4a]].forEach(([x, c]) => { const mk = cyl(.012, .012, .12, mat(c), x, 1.87, .06, wb); mk.rotation.z = Math.PI / 2; });
    // printer on a low steel cabinet beneath the whiteboard
    const cab = new THREE.Group(); cab.position.set(-RX + .38, 0, -2.3); S.add(cab);
    box(.7, .85, 1.5, mat(0xe6e9ee), 0, .43, 0, cab); [-.4, .4].forEach(z => box(.02, .7, .65, mat(0xd2d7de), .36, .43, z, cab)); [-.4, .4].forEach(z => box(.02, .04, .2, steel, .38, .6, z, cab));
    box(.55, .3, .55, mat(0xf2f3f5), 0, 1.0, -.25, cab); box(.45, .04, .3, mat(0x3a3f4a), .05, 1.17, -.25, cab); box(.32, .01, .22, paperM, .2, 1.03, -.25, cab);
    box(.4, .2, .3, mat(0xffffff), 0, .95, .45, cab);                                                       // ream of paper
    for (let i = 0; i < 4; i++) box(.06, .26, .22, mat(['#e8463a', '#3f7be0', '#ffd23f', '#2f9a4a'][i]), -.15 + i * .08, .98, .05, cab);   // binders

    const projT = canvasTex(720, 420, (g, w, h) => { g.fillStyle = '#d9a46a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2000; i++) { g.fillStyle = 'rgba(120,70,30,.3)'; g.fillRect(rnd(0, w), rnd(0, h), 2, 2); }
      const cards = [['HANGMAN', 'C++ · 2020', '#fff6c8'], ['BOOKWORM BEAR', 'C++ word game', '#ffe0ec'], ['BONGOFOODIES', 'C++ + SQL', '#d8f0ff'], ['SIMCITY LIVEIT', 'JavaFX · OAuth', '#e6ffd8'], ['BUILD&BUDGET', '2023', '#fff'],
        ['YUMCAST', '2023', '#fff6c8'], ['NOT-SO-CLASSROOM', 'React + Node', '#ffe0ec'], ['PANELOOZA', 'AI comics · Next.js', '#d8f0ff'], ['PACMAN AI', 'agents · RL', '#e6ffd8'], ['SHOBDO', 'Bangla voice UI', '#fff']];
      g.strokeStyle = '#d4202a'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 9; i++) { const x = 90 + (i % 5) * 138, y = 60 + Math.floor(i / 5) * 175; i ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke();
      cards.forEach(([t, s, c], i) => { const x = 30 + (i % 5) * 138, y = 60 + Math.floor(i / 5) * 175; g.save(); g.translate(x + 60, y + 70); g.rotate(rnd(-.05, .05)); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(-56, -66, 120, 140); g.fillStyle = c; g.fillRect(-60, -70, 120, 140);
        g.fillStyle = '#3a2a1a'; let fs = 13; g.textAlign = 'center'; for (; fs > 8; fs--) { g.font = `800 ${fs}px Arial`; if (g.measureText(t).width < 108) break; } g.fillText(t, 0, -30); g.font = '12px Arial'; g.fillText(s, 0, -10); g.fillStyle = ['#ffd23f', '#7cc45a', '#4d9cf0', '#ff8fc2'][i % 4]; g.fillRect(-40, 10, 80, 44); g.fillStyle = '#e8343c'; g.beginPath(); g.arc(0, -62, 6, 0, 7); g.fill(); g.restore(); }); });
    const proj = new THREE.Group(); proj.position.set(0, 0, RZ - .04); proj.rotation.y = Math.PI; S.add(proj);
    box(3.1, 1.85, .06, mat(0x9a6a3a), 0, 2.95, 0, proj); plane(2.98, 1.73, mat(0xffffff, { map: projT, roughness: .95 }), 0, 2.95, .035, proj).castShadow = false;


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
    plantPot(-2.05, -3.95, .55, 0xd9693f);

    /* ---------- the two walls that only show from inside: right (campus windows) and front (projects) ---------- */
    const G = new THREE.Group(); G.position.set(RX, 0, 0); G.rotation.y = -Math.PI / 2; S.add(G);
    [-1.5, .9].forEach(x => {
      archFrame(AW, AH, .12, terracotta, x, AY, .008, G);
      box(.05, AH + AW * 1.4, .04, mat(0xfffaf0), x, AY + (AH + AW * 1.4) / 2, -.1, G); box(AW * 2, .04, .04, mat(0xfffaf0), x, AY + AH * .62, -.1, G);
      box(1.5, .1, .42, cream, x, AY - .05, .21, G); });
    box(1.14, .84, .05, mat(0xd9a531, { metalness: .4, roughness: .35 }), -3.35, 2.5, .03, G); plane(1.04, .74, new THREE.MeshBasicMaterial({ map: photo('/vault/degree.jpg') }), -3.35, 2.5, .06, G).castShadow = false;
    // the rainy campus far behind the openings, so it moves like a real view; the diorama gets a flat picture just behind them
    const campusBack = campusScene(); campusBack.group.position.set(.2, 1.5, -RZ); S.add(campusBack.group);
    const campusRight = campusBack.group.clone(); campusRight.rotation.y = -Math.PI / 2; campusRight.position.set(RX, 1.5, -.3); S.add(campusRight);
    const flat = new THREE.Group(); S.add(flat);   // the diorama's view: three painted layers a little apart, so it still shifts with the camera
    [[0, .18, 1], [1, .9, 1.06], [2, .1, 1]].forEach(([n, d, k]) => { const m = plane(4.2 * k, 2.3 * k, new THREE.MeshBasicMaterial({ map: viewLayer(n), transparent: n > 0 }), .2, 2.2, -RZ - d, flat); m.castShadow = false; });

    return {
      palette: { brick: true, tile: true, wall: [], band: 0xf3e6d0, cap: 0xe8d3bc,
        holes: { back: { xs: [-1.2, .2, 1.6], w: AW, hs: AH, y: AY }, right: { xs: [-1.5, .9], w: AW, hs: AH, y: AY } } }, eye: V3(.6, 1.6, -1.4),
      hide: ['front', 'right', 'ceiling'], hideObjs: [proj, G, campusBack.group, campusRight], outsideObjs: [flat],
      animate: (t, dt) => { campusBack.update(t, dt); fans.forEach((f, i) => f.rotation.z -= dt * (8 + (i % 3))); const hue = (t * .08) % 1; rgb.forEach((s, i) => s.material.color.setHSL((hue + i * .07) % 1, .85, .62)); },
      items: [
        { tag: 'Coursework', title: 'The Transcript', text: 'Four years of CSE coursework, shelved by theme. CGPA 3.71/4.00, 181.75 credits, rank 27 of 86, First Class.', at: V3(3.75, 1.6, -4.0) },
        { tag: 'B.Sc. · June 2024', title: 'The Degree', text: 'Bachelor of Science in Computer Science and Engineering, Islamic University of Technology, placed in the First Class.', at: V3(RX - .1, 2.5, -3.35) },
        { tag: 'IUT · 2020–2024', title: 'The Red Heaven', text: 'B.Sc. in Computer Science and Engineering, Islamic University of Technology. CGPA 3.71/4.00.', at: V3(.2, 2.35, -4.3) },
        { tag: 'Best Paper · SCI-2026', title: 'The picture in the picture', text: 'A Degradation-Aware Framework for Robust HiNet: Enhancing Invertible Neural Network-Based Steganography. Best Paper at SCI-2026, Hanoi.', at: V3(-3.5, 1.75, -3.95) },
        { tag: 'Project · 2024', title: 'Eureka', text: 'An engineering study companion app that answers from your own notes, with RAG and Gemma. React Native.', at: V3(-.55, 1.73, 4.1) },
        { tag: 'Project · 2023', title: 'Cadence', text: 'Speech emotion recognition: MLP, CNN, LSTM and CNN-LSTM models benchmarked on RAVDESS and CREMA-D, the best one (75% accuracy) served through a Flask API.', at: V3(-2.85, 1.73, 4.1) },
        { tag: 'Coursework & teams', title: 'Four years on one corkboard', text: 'Hangman and Bookworm Bear (C++ games), BongoFoodies (C++ + SQL), SimCity LiveIt (JavaFX with Google/Facebook login), Build&Budget, YumCast, Not-So-Classroom, Panelooza (AI comics, Next.js) and Shobdosharothi.', at: V3(0, 2.95, 4.3) },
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
    const fairy = [];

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
    const lampL = new THREE.PointLight(0xffd88a, .4, 2.6, 2); lampL.position.set(DX - 1.0, DY + .5, BW + .6); R.add(lampL);
    // succulent, cable run, power strip
    const succ = new THREE.Group(); succ.position.set(DX + 1.35, DY + .03, DZ + .3); desk.add(succ); cyl(.06, .05, .08, mat(0xffffff), 0, .04, 0, succ);
    for (let k = 0; k < 6; k++) { const l = ball(.03, mat(0x7cc45a), Math.cos(k) * .025, .1, Math.sin(k) * .025, succ); l.scale.y = 1.6; }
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
    function fig(kind, x, y, s) { const g = new THREE.Group(); g.position.set(x, y + .025, .15); g.scale.setScalar(s || 1); tro.add(g);
      cyl(.07, .075, .012, mat(0xffffff), 0, .006, 0, g);
      if (kind === 'dora') { const bl = mat(0x2f8fe0, { roughness: .7 }), wh = mat(0xffffff, { roughness: .7 });
        cyl(.055, .065, .1, bl, 0, .06, 0, g); ball(.045, wh, 0, .06, .035, g).scale.z = .4; ball(.085, bl, 0, .18, 0, g); ball(.065, wh, 0, .17, .035, g).scale.set(1, .9, .6);
        cyl(.06, .06, .014, mat(0xe8343c), 0, .125, 0, g); ball(.014, mat(0xffd23f), 0, .11, .06, g); ball(.012, mat(0xe8343c), 0, .19, .09, g); [-.02, .02].forEach(o => ball(.01, mat(0x222222), o, .215, .085, g)); }
      else if (kind === 'robot') { const m = mat(0xd8dce4, { roughness: .5 });
        box(.1, .1, .08, m, 0, .065, 0, g); box(.09, .07, .07, mat(0xffffff), 0, .155, 0, g); [-.02, .02].forEach(o => ball(.01, mat(0xffd23f), o, .16, .037, g)); cyl(.006, .006, .05, m, 0, .21, 0, g); ball(.014, mat(0xe8343c), 0, .24, 0, g); }
      else if (kind === 'cat') { const wh = mat(0xfaf6ee, { roughness: .8 });
        ball(.06, wh, 0, .075, 0, g).scale.set(1, 1.1, .9); ball(.055, wh, 0, .16, .005, g); [-.035, .035].forEach(o => { const e = add(new THREE.Mesh(new THREE.ConeGeometry(.02, .04, 4), wh), o, .21, 0, g); e.rotation.z = -o * 6; });
        cyl(.045, .045, .012, mat(0xe8343c), 0, .115, .01, g); ball(.012, mat(0xffd23f), 0, .1, .055, g); [-.018, .018].forEach(o => ball(.008, mat(0x222222), o, .165, .052, g)); cyl(.012, .012, .07, wh, .06, .12, .04, g).rotation.z = -.3; }
      else { const [, hair, dress] = kind; cyl(.03, .06, .09, mat(dress, { roughness: .7 }), 0, .06, 0, g); ball(.06, mat(0xffe2c8), 0, .16, 0, g);
        const hm = mat(hair, { roughness: .6 }); add(new THREE.Mesh(new THREE.SphereGeometry(.066, 12, 8, 0, Math.PI * 2, 0, Math.PI * .62), hm), 0, .168, -.004, g); [-.065, .065].forEach(o => ball(.025, hm, o, .13, -.01, g));
        [-.022, .022].forEach(o => ball(.008, mat(0x222222), o, .155, .055, g)); } }
    [['dora', -.33], [[0, 0xff8fc2, 0xffffff], -.11], ['cat', .11], [[0, 0x3a2a1a, 0x3f7be0], .33]].forEach(([k, x]) => fig(k, x, 2.4, 1));
    [['robot', -.33], [[0, 0xffd23f, 0xe8463a], -.11], ['dora', .11], [[0, 0x2b2b34, 0x7cc45a], .33]].forEach(([k, x]) => fig(k, x, 3.1, .95));
    for (let k = 0; k <= 10; k++) { const t = k / 10; fairy.push(ball(.022, new THREE.MeshBasicMaterial({ color: 0xffe6a0 }), -.5 + t * 1.0, 3.95 - Math.sin(t * Math.PI * 2) ** 2 * .1, .05, tro)); }

    side.traverse(o => { o.castShadow = false; });   // wall shelves are high up: their shadows would land far out on the floor
    tro.children.forEach(c => { if (c.position.y > 1.2) c.traverse(o => { o.castShadow = false; }); });

    /* ---------------- export ---------------- */
    let tLast = 0;
    return { group: G,
      animate: (t) => { if (t - tLast > .5) { tLast = t; fairy.forEach((b, i) => b.material.color.setHex(((Math.floor(t * 2) + i) % 4) ? 0xffe6a0 : 0xc9a860)); } },
      items: [
        { tag: 'Break', title: 'Anime between commits', text: 'The big screen is mostly for the next episode. The tall one holds the code.', at: W(MX, 1.75, BW + .35) },
        { tag: 'Tinkering', title: 'Boxes on the shelf', text: 'A fork of Open Library, an OpenTelemetry experiment, and the portfolios before this one.', at: W(SX - .1, 2.5, BW + .2) },
        { tag: 'Trophies', title: 'The other shelf', text: 'Top 10 of 1,600 at Geeky Solutions Learnathon 2.0 and 11th at IUT CodeRush (CTF). A shelf of anime figurines next to them.', at: W(.05, 2.2, BW + .3) },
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
    const bulbs = [];
    function fairy(points, parent) { const c = new THREE.CatmullRomCurve3(points); add(new THREE.Mesh(new THREE.TubeGeometry(c, 40, .008, 4), M(0x5a5a50)), 0, 0, 0, parent).castShadow = false;
      for (let k = 0; k <= 16; k++) { const p = c.getPoint(k / 16); const b = ball(.03, new THREE.MeshBasicMaterial({ color: 0xffe6a0 }), p.x, p.y - .02, p.z, parent); b.castShadow = false; bulbs.push(b); } }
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
    box(1.95, .12, 1.54, yellow, .36, .3, 0, bed); box(.35, .13, 1.55, M(0xfff6d6), -.66, .3, 0, bed);
    for (let k = 0; k < 6; k++) box(.05, .004, 1.5, M(0xffefa0), .0 + k * .3, .363, 0, bed);
    [[-1.08, -.36, 0xfff6d6], [-1.08, .36, 0xffffff], [-.84, 0, 0xffd23f]].forEach(([x, z, c]) => box(.42, .16, .62, M(c), x, .34, z, bed));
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
    box(.06, .08, .08, white, 0, 0, 0, clip); cyl(.012, .012, .3, white, 0, .15, -.05, clip); cyl(.04, .09, .12, yellow, 0, .32, -.12, clip).rotation.x = -.6;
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
    box(.92, 2.12, .04, offWhite, 0, 1.06, 0, bath); box(.82, 2.05, .03, M(0xfafafa), 0, 1.02, .02, bath); ball(.035, steel, .3, 1.0, .06, bath);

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
    box(3.0, .03, 2.7, M(0xe6b25e, { roughness: 1 }), 3.4, .015, -2.8, anime).castShadow = false;
    // L-shaped sofa in the back-right corner, the kotatsu centred in the notch of the L
    const taken = activity === 'phone' || activity === 'ukulele';   // someone is on the long seat, so the owl moves over
    const sofa = new THREE.Group(); sofa.position.set(2.12, 0, -.63); anime.add(sofa);
    { const sofaM = M(0xe9cf9c, { roughness: .95 }), cushM = M(0xf8ecd0, { roughness: 1 }), knit = M(0xf08a5d, { roughness: 1 });
      box(2.2, .88, .22, sofaM, 1.55, .44, -3.76, sofa); box(2.0, .38, .8, sofaM, 1.65, .19, -3.35, sofa); box(.9, .38, 1.25, sofaM, 2.2, .19, -2.325, sofa);
      box(.2, .72, .92, sofaM, .55, .36, -3.41, sofa); box(.18, .66, 2.17, sofaM, 2.74, .33, -2.785, sofa);
      [[1.17, -3.35, .96, .74], [2.13, -3.35, .96, .74], [2.2, -2.3, .84, 1.12]].forEach(([x, z, w, d]) => box(w, .16, d, cushM, x, .46, z, sofa));
      [1.17, 2.13].forEach(x => box(.92, .42, .2, cushM, x, .75, -3.52, sofa));
      if (activity === 'phone') box(.42, .13, .4, yellow, 1.03, .605, -3.17, sofa);   // flattened, to lie against
      else box(.4, .38, .12, yellow, .95, .75, -3.3, sofa).rotation.x = -.22;
      box(.38, .36, .12, white, 2.4, .74, -3.3, sofa).rotation.x = -.22;
      box(.4, .1, .4, M(0xffb8dc), 2.3, .59, -2.62, sofa).rotation.y = .5; box(.7, .04, .46, knit, 2.2, .56, -1.95, sofa).rotation.y = .12;
      const duo = new THREE.Group(); duo.position.set(taken ? 2.4 : 1.65, .54, -3.15); sofa.add(duo);   // Duolingo owl plush
      const gr = M(0x58cc02, { roughness: .9 }), dk = M(0x46a802, { roughness: .9 }), or = M(0xffa62b, { roughness: .8 });
      ball(.15, gr, 0, .15, 0, duo).scale.set(1, 1.05, .9); ball(.11, M(0x9be83a, { roughness: .9 }), 0, .11, .06, duo).scale.set(1, 1, .5);
      [-.06, .06].forEach(x => { ball(.055, M(0xffffff), x, .25, .095, duo); ball(.026, M(0x222222), x, .25, .145, duo); });
      add(new THREE.Mesh(new THREE.ConeGeometry(.03, .05, 8), or), 0, .19, .14, duo).rotation.x = Math.PI / 2;
      [-.15, .15].forEach(x => ball(.04, dk, x, .14, 0, duo).scale.set(.45, 1, .7)); [-.09, .09].forEach(x => { add(new THREE.Mesh(new THREE.ConeGeometry(.03, .07, 6), dk), x, .33, -.01, duo); ball(.03, or, x * .7, .015, .09, duo).scale.set(1, .5, 1.4); }); }
    { const quiltT = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#efe3cc'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9a7a5a'; g.lineWidth = 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = 16 + i * 32, y = 16 + j * 32; g.beginPath(); g.moveTo(x - 5, y - 5); g.lineTo(x + 5, y + 5); g.moveTo(x + 5, y - 5); g.lineTo(x - 5, y + 5); g.stroke(); } }, [3, 3]);
      const quilt = M(0xffffff, { map: quiltT, roughness: 1 }), cream = M(0xf6ecd8, { roughness: 1 });
      const k = new THREE.Group(); k.position.set(3.32, 0, -2.78); anime.add(k);
      box(.9, .1, .9, cream, 0, .05, 0, k); box(.8, .34, .8, quilt, 0, .25, 0, k); box(.88, .07, .88, cream, 0, .43, 0, k);
      box(.76, .05, .76, M(0x7a4a2a, { roughness: .6 }), 0, .485, 0, k);
      const lap = new THREE.Group(); lap.position.set(.05, .51, 0); lap.rotation.y = Math.PI / 2; k.add(lap);
      box(.4, .016, .28, steel, 0, .008, .02, lap); box(.4, .26, .012, dark, 0, .15, -.12, lap).rotation.x = -.22;
      const scr = plane(.36, .22, new THREE.MeshBasicMaterial({ map: tvT }), 0, .15, -.112, lap); scr.rotation.x = -.22; scr.castShadow = false;
      cyl(.08, .06, .04, white, -.22, .53, .24, k); [[-.24, .26], [-.19, .22], [-.18, .28]].forEach(([x, z]) => ball(.035, M(0xff9a2a), x, .59, z, k));
      cyl(.045, .04, .09, yellow, .28, .55, -.26, k);
      const kl = new THREE.PointLight(0xff9a50, .6, 2.5, 2); kl.position.set(0, .25, 0); k.add(kl);
      box(.6, .1, .6, M(0xfff3c4), 3.32, .05, -1.75, anime); }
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
    // the view: painted layers at different depths behind the opening, so it shifts as the camera moves. The diorama gets a shallow stack, the inside view a deep one.
    const layerT = [
      canvasTex(512, 440, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5cb8ff'); gr.addColorStop(1, '#d8f0ff'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        const sun = g.createRadialGradient(400, 90, 10, 400, 90, 130); sun.addColorStop(0, '#fffde8'); sun.addColorStop(.3, 'rgba(255,240,150,.95)'); sun.addColorStop(1, 'rgba(255,240,150,0)'); g.fillStyle = sun; g.fillRect(0, 0, w, h);
        g.fillStyle = '#fff'; [[90, 100], [250, 150]].forEach(([x, y]) => [0, 22, 44, 66].forEach((d, k) => { g.beginPath(); g.arc(x + d, y - (k % 2) * 11, 22, 0, 7); g.fill(); }));
        g.fillStyle = '#6f9a7a'; g.beginPath(); g.moveTo(0, 300); g.quadraticCurveTo(160, 230, 300, 285); g.quadraticCurveTo(420, 250, 512, 280); g.lineTo(512, h); g.lineTo(0, h); g.fill(); }),
      canvasTex(512, 440, (g, w, h) => { g.fillStyle = '#88b86a'; g.beginPath(); g.moveTo(0, 360); g.quadraticCurveTo(250, 320, 512, 350); g.lineTo(512, h); g.lineTo(0, h); g.fill();
        [['#e8d6b8', 20], ['#d94a3a', 100], ['#f2e6c8', 185], ['#3f7be0', 270], ['#ffd23f', 350], ['#e8d6b8', 430]].forEach(([c, x], i) => { const y = 318 + (i % 2) * 8; g.fillStyle = c; g.fillRect(x, y, 66, 62); g.fillStyle = '#5a3d2e'; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 33, y - 36); g.lineTo(x + 72, y); g.fill();
          g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(x + 10, y + 14, 14, 16); g.fillRect(x + 42, y + 14, 14, 16); }); }),
      canvasTex(512, 440, (g, w) => { g.fillStyle = '#4f9a44'; for (let x = -10; x < w + 20; x += 34) { g.beginPath(); g.arc(x, 425, 26, 0, 7); g.fill(); }
        g.fillStyle = '#6a4a2e'; g.fillRect(430, 220, 14, 200); g.fillStyle = '#5fae4a'; [[437, 200, 52], [405, 235, 36], [470, 240, 38]].forEach(([x, y, r]) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }); }),
    ];
    const layers = (depths, grow) => { const g = new THREE.Group(); win.add(g);
      layerT.forEach((t, i) => { const k = 1 + depths[i] * grow; const m = plane(3.5 * k, 3.0 * k, new THREE.MeshBasicMaterial({ map: t, transparent: i > 0 }), 0, 2.2, -.3 - depths[i], g); m.castShadow = false; });
      return g; };
    const outside3d = layers([8, 2.5, .6], .5), outsideFlat = layers([.7, .45, .2], .06);
    box(WW + .3, .15, .2, fM, 0, .66, .08, win); box(WW + .3, .15, .2, fM, 0, 3.74, .08, win); box(.15, 3.2, .2, fM, -WW / 2 - .07, 2.2, .08, win); box(.15, 3.2, .2, fM, WW / 2 + .07, 2.2, .08, win);
    box(.08, 3.0, .12, fM, -WW / 6, 2.2, .06, win); box(.08, 3.0, .12, fM, WW / 6, 2.2, .06, win); box(WW, .06, .1, fM, 0, 3.1, .06, win);
    box(WW + .5, .08, .62, M(0xfffaf0), 0, .62, .31, win);
    const heater = new THREE.Group(); heater.position.set(0, .3, .12); win.add(heater); box(2.4, .4, .08, white, 0, 0, 0, heater); for (let i = 0; i < 16; i++) box(.02, .36, .02, M(0xe8e8e8), -1.12 + i * .15, 0, .05, heater);
    const curT = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#ffd23f'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe58a'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 6, h); }, [3, 1]);
    [-1, 1].forEach(sg => { const x = sg * (WW / 2 + .32); cyl(.18, .32, 3.5, M(0xffffff, { map: curT }), x, 2.12, .3, win, 12).scale.z = .45; add(new THREE.Mesh(new THREE.TorusGeometry(.2, .02, 6, 16), M(0xd9a531)), x, 1.5, .3, win).rotation.x = Math.PI / 2; });
    cyl(.035, .035, WW + 1.2, M(0xd9a531), 0, 3.92, .3, win).rotation.z = Math.PI / 2; [-1, 1].forEach(sg => ball(.06, M(0xd9a531), sg * (WW / 2 + .62), 3.92, .3, win));
    fairy([V3(-WW / 2 - .2, 3.86, .36), V3(-.9, 3.65, .38), V3(0, 3.82, .36), V3(.9, 3.65, .38), V3(WW / 2 + .2, 3.86, .36)], win);
    const garden = new THREE.Group(); win.add(garden);
    function pot(x, y, z, col, s, parent, potCol) { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g);
      cyl(.15 * s, .11 * s, .24 * s, M(potCol || 0xe07a4a), 0, .12 * s, 0, g); cyl(.155 * s, .155 * s, .04 * s, M(potCol ? 0xffffff : 0xf08a58), 0, .24 * s, 0, g);
      for (let k = 0; k < 6; k++) ball(.1 * s, M(0x5fae4a), rnd(-.07, .07) * s, (.33 + rnd(0, .13)) * s, rnd(-.07, .07) * s, g).scale.y = 1.2;
      for (let k = 0; k < 8; k++) ball(.042 * s, M(col, { roughness: .5 }), rnd(-.11, .11) * s, (.4 + rnd(0, .16)) * s, rnd(-.09, .11) * s, g); return g; }
    [0xe8343c, 0xff8fc2, 0x4d7cf0, 0xff6fa8, 0xd92a5a, 0xffa62b, 0xffb8dc].forEach((c, i) => pot(-1.6 + i * .45, .66, .3, c, 1, garden, i % 3 === 1 ? 0xffd23f : null));   // ixora, vinca, blue daze, impatiens, pentas, lantana, rain lily
    pot(1.65, .66, .3, 0xff7fb0, 1, garden);                                                       // Rangoon creeper
    const vine = new THREE.CatmullRomCurve3([V3(1.68, .95, .25), V3(1.82, 1.8, .2), V3(1.82, 2.8, .2), V3(1.5, 3.65, .22), V3(.4, 3.7, .24), V3(-.8, 3.66, .22)]);
    add(new THREE.Mesh(new THREE.TubeGeometry(vine, 60, .02, 6), M(0x4f8a3a)), 0, 0, 0, garden);
    for (let k = 0; k < 30; k++) { const p = vine.getPoint(k / 30); ball(.04, M(k % 3 ? 0xff7fb0 : 0xffffff, { roughness: .5 }), p.x + rnd(-.05, .05), p.y + rnd(-.05, .05), p.z + .05, garden); if (k % 2) ball(.045, M(0x5fae4a), p.x + rnd(-.06, .06), p.y + rnd(-.06, .06), p.z + .03, garden); }
    const can = new THREE.Group(); can.position.set(-.55, 0, .75); garden.add(can); cyl(.12, .13, .24, yellow, 0, .12, 0, can); cyl(.015, .025, .26, yellow, .16, .2, 0, can).rotation.z = -.9;
    add(new THREE.Mesh(new THREE.TorusGeometry(.08, .012, 6, 12, Math.PI), yellow), 0, .26, 0, can);
    let waterer;
    if (activity === 'water') {   // on a step stool at the sill, side-on to CAM 03, watering a pot
      can.visible = false;
      waterer = new THREE.Group(); waterer.position.set(3.98, 0, -.9); waterer.rotation.y = Math.PI / 4; S.add(waterer);
      box(.44, .05, .34, yellow, 0, .575, .02, waterer); box(.44, .05, .2, yellow, 0, .285, -.24, waterer);
      [-.2, .2].forEach(x => { box(.04, .55, .3, white, x, .275, .02, waterer); box(.04, .26, .2, white, x, .13, -.24, waterer); });
      chibi(waterer, 'water', V3(0, .907, 0), 0, (hold) => {
        const out = new THREE.Group(); out.rotation.y = -Math.PI / 4; hold.add(out);   // its x points at the window
        const c = can.clone(); c.visible = true; c.position.set(0, -.255, 0); c.scale.setScalar(.75);
        const tilt = new THREE.Group(); tilt.rotation.z = -.55; tilt.add(c); out.add(tilt);
        const wet = new THREE.MeshBasicMaterial({ color: 0x4fb4f2 });
        [-.012, 0, .012].forEach((z, i) => { const arc = new THREE.QuadraticBezierCurve3(V3(.15, -.13, z), V3(.24 + i * .02, -.09, z * 2), V3(.27 + i * .035, -.29, z * 4));
          add(new THREE.Mesh(new THREE.TubeGeometry(arc, 10, .009, 6), wet), 0, 0, 0, out).castShadow = false; });
      });
    }
    win.traverse(o => { o.castShadow = false; });   // pots, vine, frame and curtains would scatter small hard shadows over the floor
    const hang = new THREE.Group(); hang.position.set(-1.25, 3.05, .55); garden.add(hang); [-.1, .1].forEach(o => cyl(.004, .004, .8, M(0xd9b88a), o, .45, 0, hang).rotation.z = o * 1.2);
    cyl(.13, .1, .16, white, 0, 0, 0, hang); for (let k = 0; k < 10; k++) ball(.05, M(0x5fae4a), rnd(-.12, .12), -.05 - k * .05, rnd(-.12, .12), hang);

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
    const herb = new THREE.Group(); herb.position.set(1.22, .925, -.18); kit.add(herb); cyl(.07, .055, .12, M(0xe07a4a), 0, .06, 0, herb); for (let k = 0; k < 6; k++) ball(.05, M(0x5fae4a), rnd(-.04, .04), .15 + rnd(0, .07), rnd(-.04, .04), herb);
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
    [['冷蔵庫', '#ffe45c', .1, 1.66], ['Kühlschrank', '#9fe0ff', .1, 1.05], ['냉장고', '#ffb8dc', -.04, .88], ['ありがとう', '#b8f0a0', .16, .72]].forEach(([t, c, x, y]) => sticky(t, x, y, -.335, Math.PI, fridge, c, .17));
    const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.fill(); };
    const icons = [   // one little landmark per country
      g => { g.fillStyle = '#bfe6ff'; g.fillRect(0, 0, 90, 60); [28, 52].forEach(x => { g.fillStyle = '#c9d2df'; g.fillRect(x, 22, 11, 30); poly(g, '#aab4c4', [[x - 1, 22], [x + 5.5, 4], [x + 12, 22]]); g.fillStyle = '#8a96aa'; g.fillRect(x + 4, 2, 3, 4); }); g.fillStyle = '#8a96aa'; g.fillRect(39, 32, 13, 4); g.fillStyle = '#7cc45a'; g.fillRect(0, 50, 90, 10); },
      g => { g.fillStyle = '#ffe7c8'; g.fillRect(0, 0, 90, 60); g.fillStyle = '#7ad3ff'; g.fillRect(0, 48, 90, 12); [24, 40, 56].forEach(x => { g.fillStyle = '#d9dde6'; g.fillRect(x, 20, 10, 30); }); g.fillStyle = '#8a96aa'; g.fillRect(14, 14, 62, 6); poly(g, '#8a96aa', [[76, 14], [84, 12], [76, 20]]); g.fillStyle = '#7cc45a'; g.beginPath(); g.arc(46, 12, 3, 0, 7); g.fill(); },
      g => { g.fillStyle = '#ffe2d0'; g.fillRect(0, 0, 90, 60); [[45, 1, 1], [21, 22, .55], [69, 22, .55]].forEach(([x, y, k]) => { poly(g, '#f4efe8', [[x - 14 * k, 52], [x - 8 * k, 30 + (1 - k) * 10], [x - 3 * k, 14 + (1 - k) * 14], [x, y + 4 + (1 - k) * 18], [x + 3 * k, 14 + (1 - k) * 14], [x + 8 * k, 30 + (1 - k) * 10], [x + 14 * k, 52]]); g.fillStyle = '#d9a531'; g.fillRect(x - 1, y + (1 - k) * 18, 2, 6); }); g.fillStyle = '#e0a060'; g.fillRect(0, 52, 90, 8); },
      g => { g.fillStyle = '#cfe9ff'; g.fillRect(0, 0, 90, 60); g.fillStyle = '#e8343c'; g.beginPath(); g.arc(18, 14, 7, 0, 7); g.fill(); poly(g, '#5b7bb0', [[8, 54], [36, 20], [45, 12], [54, 20], [82, 54]]); poly(g, '#ffffff', [[36, 20], [45, 12], [54, 20], [49, 24], [45, 20], [41, 25]]); g.fillStyle = '#7cc45a'; g.fillRect(0, 52, 90, 8); },
      g => { g.fillStyle = '#d8ecff'; g.fillRect(0, 0, 90, 60); g.fillStyle = '#7cc45a'; g.beginPath(); g.ellipse(45, 58, 44, 14, 0, Math.PI, 0); g.fill(); g.fillStyle = '#8a96aa'; g.fillRect(43, 24, 4, 30); g.fillRect(44.5, 6, 1, 18); g.fillStyle = '#e8343c'; g.beginPath(); g.ellipse(45, 26, 10, 4, 0, 0, 7); g.fill(); g.fillStyle = '#c9d2df'; g.fillRect(40, 20, 10, 6); },
      g => { g.fillStyle = '#ffe0d0'; g.fillRect(0, 0, 90, 60); poly(g, '#7fae6a', [[0, 60], [0, 30], [26, 18], [52, 36], [78, 14], [90, 20], [90, 60]]); g.fillStyle = '#c9a070'; poly(g, '#c9a070', [[0, 40], [26, 26], [52, 42], [78, 22], [90, 28], [90, 34], [78, 28], [52, 48], [26, 32], [0, 46]]); g.fillStyle = '#a07a4a'; for (let x = 4; x < 88; x += 9) g.fillRect(x, 30 - Math.abs(x - 45) * .08, 4, 3); g.fillStyle = '#b08a5a'; g.fillRect(60, 8, 14, 12); poly(g, '#8a4a30', [[58, 8], [67, 2], [76, 8]]); },
    ];
    icons.forEach((paint, i) => { const x = .22 - (i % 3) * .14, y = 1.47 - Math.floor(i / 3) * .11;
      box(.12, .08, .012, M(0xffffff), x, y, -.332, fridge).castShadow = false; plane(.108, .068, new THREE.MeshBasicMaterial({ map: canvasTex(90, 60, g => paint(g)) }), x, y, -.34, fridge).rotation.y = Math.PI; });
    const mw = new THREE.Group(); mw.position.set(0, 1.78, .02); fridge.add(mw); box(.6, .34, .44, M(0xe0644a), 0, .17, 0, mw); plane(.36, .22, M(0x2b3140), -.06, .17, -.222, mw).rotation.y = Math.PI; box(.12, .26, .01, M(0xd8d8d8), .2, .17, -.222, mw);

    /* ============ DINING in front of the kitchenette: white top, birch legs, yellow seat pads ============ */
    const dine = new THREE.Group(); S.add(dine);
    const DX = -2.9, DZ = 2.2;
    cyl(.48, .48, .05, white, DX, .95, DZ, dine); cyl(.04, .04, .9, birch, DX, .47, DZ, dine); [0, 1, 2, 3].forEach(i => { const a = i * Math.PI / 2 + Math.PI / 4; box(.45, .04, .06, birch, DX + Math.cos(a) * .2, .03, DZ + Math.sin(a) * .2, dine).rotation.y = -a; });
    function dChair(z, ry) { const g = new THREE.Group(); g.position.set(DX, 0, z); g.rotation.y = ry; dine.add(g);
      [[-.2, -.18], [.2, -.18], [-.2, .18], [.2, .18]].forEach(([x, zz]) => box(.04, .6, .04, birch, x, .3, zz, g));
      box(.46, .05, .44, white, 0, .62, 0, g); box(.42, .05, .4, yellow, 0, .67, 0, g); box(.46, .5, .04, white, 0, 1.0, -.2, g); [-.2, .2].forEach(x => box(.04, .45, .06, birch, x, .85, -.2, g)); }
    dChair(DZ - .78, 0); dChair(DZ + .78, Math.PI);
    [-.2, .2].forEach(o => box(.28, .01, .22, yellowSoft, DX, .978, DZ + o, dine));
    cyl(.05, .06, .2, glass, DX + .2, 1.075, DZ, dine); [0xffd23f, 0xffffff, 0xff8fc2].forEach((c, i) => { cyl(.006, .006, .2, M(0x4f8a3a), DX + .18 + i * .02, 1.22, DZ, dine); ball(.04, M(c), DX + .18 + i * .02, 1.33, DZ, dine); });
    cyl(.12, .08, .06, white, DX - .18, 1.005, DZ, dine); [[0xffa62b, -.04, 0], [0xe8343c, .04, 0], [0x7cc45a, 0, .04]].forEach(([c, o, y]) => ball(.04, M(c), DX - .18 + o, 1.05 + y, DZ + (y ? 0 : .02), dine));
    const pend = new THREE.Group(); pend.position.set(DX, 0, DZ); dine.add(pend); cyl(.006, .006, 1.3, dark, 0, WH - .65, 0, pend); cyl(.08, .26, .2, yellow, 0, WH - 1.35, 0, pend);   // pendant lamp

    const backWall = new THREE.Group(), rightWall = new THREE.Group(), frontLeft = new THREE.Group(); S.add(backWall, rightWall, frontLeft);
    [anime, music, nook, backArt].forEach(o => backWall.add(o));
    [win, bk, waterer].filter(Boolean).forEach(o => rightWall.add(o));
    [kit, fridge, foyer, dine].forEach(o => frontLeft.add(o));
    const loftAll = new THREE.Group(); S.add(loftAll); loftAll.add(loft, ladder);   // loft + ladder hide together
    return { backWall, rightWall, frontLeft, loft: loftAll, outside3d, outsideFlat,
      animate: (t) => { const k = Math.floor(t * 2); bulbs.forEach((b, i) => b.material.color.setHex(((k + i) % 4) ? 0xffe6a0 : 0xb8a060)); },
      cam3Items: [
        { tag: 'Window', title: 'Eight pots on the sill', text: 'Ixora, vinca, blue daze, impatiens, pentas, hibiscus, lantana and Rangoon creeper.', at: V3(4.6, 1.5, -.4) },
        { tag: 'Bookshelf', title: 'The detective shelf', text: 'Tin Goenda, Feluda and Kakababu. Dan Brown and Muhammed Zafar Iqbal\'s sci-fi.', at: V3(4.6, 1.5, 2.95) },
      ],
      cam4Items: [
        { tag: 'Travel', title: 'Fridge magnets', text: 'Petronas Towers, Marina Bay Sands, Wat Arun, Mt Fuji, N Seoul Tower and the Great Wall: Malaysia, Singapore, Thailand, Japan, Korea and China.', at: V3(-4.6, 1.4, 3.95) },
        { tag: 'Languages', title: 'The Duolingo owl', text: 'Japanese on Duolingo, German just started, and a little Korean. The owl insists on a daily streak.', at: V3(taken ? 4.52 : 3.77, .8, -3.8) },
        { tag: 'Loft', title: 'Bed up the stairs', text: 'A sleeping loft over the bathroom, reached by a stair cupboard with drawer steps and a wardrobe. Yellow sheets and fairy lights.', at: V3(-3.3, 3.0, -3.25) },
        { tag: 'Languages', title: 'The fridge, in three languages', text: 'Sticky notes in Japanese, German and Korean on everything that stands still.', at: V3(-4.6, 1.15, 3.95) },
        { tag: 'Watchlist', title: 'The anime corner', text: 'Spy×Family, Doraemon, The Apothecary Diaries, Sakamoto Days, Saiki K., Barakamon, Himouto! Umaru-chan. Mostly isekai and slice of life.', at: V3(1.45, 1.05, -4.1) },
        { tag: 'Practice', title: 'Guitar & ukulele', text: 'Learning both with Yousician.', at: V3(.0, 1.3, -3.9) },
      ] };
  }

  /* ================= CAM 03 + 04 · STUDIO (glue, owned by the lead; do not edit) =================
     Layout: window on the RIGHT wall (x=+RX). Opposite it, on the LEFT wall (x=-RX): loft + bathroom block (back-left corner),
     foyer with the pink main door, kitchenette, and the dining area in front of the kitchenette. Workstation on the FRONT wall (z=+RZ).
     CAM 03 looks from (-x,-z): sees FRONT + RIGHT walls (workstation, window, bookshelf); BACK + LEFT are cut away.
     CAM 04 looks from (+x,+z): sees BACK + LEFT walls (loft, foyer, kitchen, dining, anime, music, armchair); FRONT + RIGHT are cut away. */
  function studio() {
    const activity = activityNow(), life = studioLife(activity), work = studioWork(activity);
    const pal = { plain: true, four: true, wood2: true, wall: ['#fbf9f4'], band: null, cap: 0xece6da, hemi: .85, sun: .55, holes: { right: { rect: { x: -.4, y: .7, w: 3.5, h: 3.0 } } } };
    S.traverse(m => { if (m.material && m.material.isMeshBasicMaterial) m.castShadow = false; });   // glowing bulbs and screens should not throw shadows
    const anim = (t, dt) => { work.animate(t, dt); life.animate(t, dt); };
    return [
      { code: 'CAM 03', title: 'The Workstation', tag: 'side projects', intro: 'Her desk.', palette: pal, animate: anim,
        hide: ['back', 'left', 'ceiling'], hideObjs: [life.backWall, life.loft, life.frontLeft, life.outside3d].filter(Boolean), outsideObjs: [life.outsideFlat],
        home: { pos: V3(-8.6, 9.4, -10.2), at: V3(2.3, 1.3, 2.0) }, eye: V3(2.0, 1.6, 1.0), look: { yaw: 159, pitch: -2 }, items: work.items.concat(life.cam3Items || []) },
      { code: 'CAM 04', title: 'The Studio', tag: 'off duty', intro: 'The rest of the flat.', palette: pal, animate: anim,
        hide: ['front', 'right', 'ceiling'], hideObjs: [work.group, life.rightWall].filter(Boolean),
        home: { pos: V3(12.5, 11.5, 14.5), at: V3(-1.2, 1.4, -1.0) }, eye: V3(.3, 1.6, -.3), look: { yaw: 45, pitch: -13 }, items: life.cam4Items || life.items || [] },
    ];
  }

export function buildRooms() {
  const rooms = [];
  // a builder returns one view, or several cameras looking at the same scene
  for (const build of [gpOffice, iutLab, studio]) {
    const scene = new THREE.Scene();
    S = scene;
    const out = build();
    const views = Array.isArray(out) ? out : [out];
    shell(views[0].palette);
    // the old light units were scaled by pi; the soft fill is dimmed further so surfaces keep their shading
    scene.traverse((o) => {
      if (o.isHemisphereLight) o.intensity *= Math.PI * 0.65;
      else if (o.isDirectionalLight) o.intensity *= Math.PI * 0.8;
      else if (o.isLight) o.intensity *= Math.PI * 0.6;
    });
    const hideAll = [...new Set(views.flatMap((v) => v.hideObjs ?? []))];
    const outsideAll = [...new Set(views.flatMap((v) => v.outsideObjs ?? []))];
    for (const view of views) rooms.push({ ...view, scene, walls: scene.userData.walls, hideAll, outsideAll });
  }
  return { rooms };
}
