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
  function shell() {
    const floorT = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#b9bcc0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5000; i++) { const v = rnd(150, 215) | 0; g.fillStyle = `rgba(${v},${v},${v + 4},.5)`; g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), 1); } }, [4, 4]);
    const wallT = canvasTex(64, 64, (g, w, h) => { g.fillStyle = '#ecedef'; g.fillRect(0, 0, w, h); }, [1, 1]);
    box(RX * 2 + .5, .4, RZ * 2 + .5, mat(0xc98d4e), -.25, -.2, -.25);
    box(RX * 2, .02, RZ * 2, mat(0xffffff, { map: floorT, roughness: .6 }), 0, .01, 0);
    const wallM = mat(0xffffff, { map: wallT, roughness: .9 }), trimM = mat(0xfffaf0), capM = mat(0xd8dadf);
    // each wall is a group so a camera can hide the ones nearest to it; walls never cast shadows
    const walls = {};
    function wall(name, alongX, sign) { const g = new THREE.Group(); S.add(g); walls[name] = g; const len = (alongX ? RX : RZ) * 2;
      const at = (d) => alongX ? [0, sign * (RZ + d)] : [sign * (RX + d), 0];
      const mk = (w, h, dp, m, y, d) => { const [x, z] = at(d); const b = alongX ? box(w, h, dp, m, x, y, z, g) : box(dp, h, w, m, x, y, z, g); b.castShadow = false; return b; };
      mk(len + .5, WH, .25, wallM, WH / 2, .125); mk(len, .3, .06, trimM, .15, -.03); mk(len + .5, .12, .4, capM, WH + .06, .1); }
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
      eye: V3(-.8, 1.6, .6),
      hide: ['front', 'right', 'ceiling'], hideObjs: insideOnly,
      items: [
        { tag: 'Galaxy', title: 'One platform, many products', text: 'Galaxy is the shared platform behind the B2B products: sign-in, users, onboarding, orders and billing are built once and every product plugs in. She built the sign-in at its centre, the IAM service behind SSO for 900+ enterprise users: OAuth 2.0, 2FA, RBAC, in Spring Boot.', at: V3(-4.85, 2.25, 2.4) },
        ...awards.map(([title, date, gist], i) => ({ tag: date, title, text: `Spot Award for: ${gist}.`, at: trophyAt[i], fov: 24 })),
      ] };
  }

export function buildRooms() {
  const rooms = [];
  for (const build of [gpOffice]) {
    const scene = new THREE.Scene();
    S = scene;
    const view = build();
    shell();
    // the old light units were scaled by pi; the soft fill is dimmed further so surfaces keep their shading
    scene.traverse((o) => {
      if (o.isHemisphereLight) o.intensity *= Math.PI * 0.65;
      else if (o.isDirectionalLight) o.intensity *= Math.PI * 0.8;
      else if (o.isLight) o.intensity *= Math.PI * 0.6;
    });
    rooms.push({ ...view, scene, walls: scene.userData.walls });
  }
  return { rooms };
}
