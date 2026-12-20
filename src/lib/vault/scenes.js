// @ts-nocheck
// The GP House room, ported as-is from the design prototype (plain three.js, no framework).
// Kept dense and untyped on purpose: it is scene-building code, not app logic. Types live in scenes.d.ts.
import * as THREE from 'three';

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
  const mat = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .75 }, o || {}));
  function add(mesh, x, y, z, parent) { mesh.position.set(x, y, z); mesh.castShadow = mesh.receiveShadow = true; (parent || S).add(mesh); return mesh; }
  const box = (w, h, d, m, x, y, z, p) => add(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m), x, y, z, p);
  const cyl = (rt, rb, h, m, x, y, z, p, seg) => add(new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 20), m), x, y, z, p);
  const ball = (r, m, x, y, z, p) => add(new THREE.Mesh(new THREE.SphereGeometry(r, 18, 14), m), x, y, z, p);
  const plane = (w, h, m, x, y, z, p) => add(new THREE.Mesh(new THREE.PlaneGeometry(w, h), m), x, y, z, p);

/* ---------- shared room shell: floor slab, two cut-away walls, sunny light ---------- */
  const RX = 5, RZ = 4.5, WH = 4.4;
  function shell(pal) {
    const floorT = pal.tile ? canvasTex(256, 256, (g, w, h) => { for (let y = 0; y < h; y += 64) for (let x = 0; x < w; x += 64) { g.fillStyle = `hsl(210,${rnd(10, 16)}%,${rnd(72, 79)}%)`; g.fillRect(x, y, 64, 64); g.fillStyle = 'rgba(80,90,110,.25)'; g.fillRect(x, y, 64, 2); g.fillRect(x, y, 2, 64); } }, [6, 6])
      : canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b9bcc0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = rnd(150, 215) | 0; g.fillStyle = `rgba(${v},${v},${v + 4},.5)`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), 1); } }, [4, 4]);
    const wallT = pal.brick ? canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#e8d3bc'; g.fillRect(0, 0, w, h);
        for (let y = 0, row = 0; y < h; y += 22, row++) for (let x = (row % 2) * -32; x < w; x += 64) { g.fillStyle = `hsl(${rnd(6, 14)},${rnd(48, 60)}%,${rnd(42, 52)}%)`; g.fillRect(x + 2, y + 2, 60, 18); } }, [5, 3])
      : canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#ecedef'; g.fillRect(0, 0, w, h); }, [1, 1]);
    box(RX * 2 + .5, .4, RZ * 2 + .5, mat(0xc98d4e), -.25, -.2, -.25);
    box(RX * 2, .02, RZ * 2, mat(0xffffff, { map: floorT, roughness: .6 }), 0, .01, 0);
    const wallM = mat(0xffffff, { map: wallT, roughness: .9 }), trimM = mat(0xfffaf0), bandM = pal.band != null ? mat(pal.band) : null, capM = mat(pal.cap);
    // each wall is a group so a camera can hide the ones nearest to it; walls never cast shadows
    const walls = {};
    function wall(name, alongX, sign) { const g = new THREE.Group(); S.add(g); walls[name] = g; const len = (alongX ? RX : RZ) * 2;
      const at = (d) => alongX ? [0, sign * (RZ + d)] : [sign * (RX + d), 0];
      const mk = (w, h, dp, m, y, d) => { const [x, z] = at(d); const b = alongX ? box(w, h, dp, m, x, y, z, g) : box(dp, h, w, m, x, y, z, g); b.castShadow = false; return b; };
      const holes = pal.holes && pal.holes[name];
      if (holes) { // a wall with pointed-arch openings, so the view really is behind it
        const L = len + .5, sh = new THREE.Shape(); sh.moveTo(-L / 2, 0); sh.lineTo(L / 2, 0); sh.lineTo(L / 2, WH); sh.lineTo(-L / 2, WH); sh.lineTo(-L / 2, 0);
        holes.xs.forEach(x => sh.holes.push(archShape(holes.w, holes.hs, x, holes.y, new THREE.Path())));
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
    S.add(new THREE.HemisphereLight(0xfffaf0, 0xe8c48a, 0.75));
    const sun = new THREE.DirectionalLight(0xfff2cc, 1.05); sun.position.set(6, 12, 8); sun.target.position.set(0, 0, 0); S.add(sun, sun.target);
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
  function officeChair(x, z, ry, seat, parent) { const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = ry; (parent || S).add(g); const w = mat(0xf2f3f5, { roughness: .5 });
    cyl(.035, .035, .42, w, 0, .25, 0, g); for (let i = 0; i < 5; i++) { const l = box(.34, .035, .05, w, 0, .04, 0, g); l.rotation.y = i * Math.PI * 2 / 5; l.translateX(.17); }
    box(.52, .1, .5, mat(seat), 0, .5, 0, g); box(.5, .62, .05, mat(0xd8dade), 0, .88, -.23, g); return g; }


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
    const viewT = canvasTex(768, 420, (g, w, h) => {
      const sky = g.createLinearGradient(0, 0, 0, 230); sky.addColorStop(0, '#aeb9bf'); sky.addColorStop(1, '#e6eae8'); g.fillStyle = sky; g.fillRect(0, 0, w, h);
      g.fillStyle = '#7b9a78'; g.fillRect(0, 205, w, 40);                                                         // tree line
      g.fillStyle = '#74ab5c'; g.fillRect(0, 232, w, 66);                                                         // lawn
      const brick = '#b0502f', dark = '#5e2416';
      g.fillStyle = brick; g.fillRect(330, 52, 210, 246); g.fillStyle = '#c9683f'; g.fillRect(330, 52, 210, 8);    // the gate
      for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#bb5a38' : '#9a4328'; g.fillRect(318 - i * 13, 70 + i * 8, 9, 228 - i * 8); }
      g.fillStyle = dark; g.beginPath(); g.moveTo(398, 298); g.lineTo(398, 170); g.quadraticCurveTo(398, 112, 440, 92); g.quadraticCurveTo(482, 112, 482, 170); g.lineTo(482, 298); g.fill();
      const palm = (x, y, s) => { g.strokeStyle = '#6e6048'; g.lineWidth = 6 * s; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 5 * s, y - 70 * s, x + 2 * s, y - 130 * s); g.stroke(); g.fillStyle = '#3f7e3a';
        for (let k = 0; k < 9; k++) { g.save(); g.translate(x + 2 * s, y - 130 * s); g.rotate(k * .7); g.beginPath(); g.ellipse(24 * s, 0, 30 * s, 6 * s, .25, 0, 7); g.fill(); g.restore(); } };
      [[40, 290, 1.05], [96, 292, .95], [150, 290, 1.1], [205, 292, 1], [262, 291, .9]].forEach(p => palm(...p));
      const lk = g.createLinearGradient(0, 298, 0, h); lk.addColorStop(0, '#6c8f80'); lk.addColorStop(1, '#3d5b52'); g.fillStyle = lk; g.fillRect(0, 298, w, h - 298);
      g.fillStyle = brick; g.fillRect(540, 262, 228, 38); g.fillStyle = '#c9683f'; g.fillRect(540, 256, 228, 8);   // the bridge
      g.fillStyle = dark; for (let ax = 556; ax < 750; ax += 48) { g.beginPath(); g.moveTo(ax, 300); g.lineTo(ax, 284); g.quadraticCurveTo(ax + 14, 268, ax + 28, 284); g.lineTo(ax + 28, 300); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let y = 312; y < h; y += 16) { g.beginPath(); const x = rnd(0, 500); g.moveTo(x, y); g.lineTo(x + rnd(60, 220), y); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.5; for (let i = 0; i < 70; i++) { const x = rnd(0, w), y = rnd(0, 250); g.beginPath(); g.moveTo(x, y); g.lineTo(x - 5, y + 20); g.stroke(); }   // rain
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
    const flat = plane(4.2, 2.3, new THREE.MeshBasicMaterial({ map: viewT }), .2, 2.2, -RZ - .18); flat.castShadow = false;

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


export function buildRooms() {
  const rooms = [];
  // a builder returns one view, or several cameras looking at the same scene
  for (const build of [gpOffice, iutLab]) {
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
