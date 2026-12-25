// @ts-nocheck
import * as THREE from 'three';
import { activityNow } from '#lib/shared/dhaka.ts';
import { chibi, stand } from './chibi.ts';
import { bush, canvasTex, snakePlant, sunPatch } from './kit.js';
import { blackM, codeTex, laptop, monitor, officeChair, plantPot, smallPot, steelM } from './props.js';
import { RX, RZ, WH, brickTex } from './shell.js';
import { S, V3, add, ball, box, buildInto, cyl, halo, lampLight, live, mat, night, place, plane, puffy, rnd, world } from './stage.js';
import { dhakaView } from './views.js';

/* ================= CAM 01 · GP HOUSE (Grameenphone office) =================
   Zones: meeting nook on the teal wall (back-left), brick wall with door, Spot Awards,
   glass curtain wall with the column bar, an L of bench desks in the front-right corner,
   geodesic dome lounge front-left. */
export function gpOffice() {
  const white = mat(0xffffff, { roughness: .5 });
  const deskTop = mat(0xefcf9e, { roughness: .5 }), legM = mat(0xfafafa, { roughness: .4 });
  const teal = 0x2aa7c9;

  /* ---------- walls ---------- */
  // back wall, left part: red brick with a red door, exit sign, Spot Awards
  const BRICK_X1 = -.8; const _S0 = S, BQ = new THREE.Group(), BQi = new THREE.Group(); BQ.position.set(-RX, 0, -5.3); BQ.rotation.y = Math.PI / 2; BQi.position.z = RZ + .05; BQ.add(BQi); _S0.add(BQ); buildInto(BQi);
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
  buildInto(_S0);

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
  if (meeting) { stand(meet, 'colleague-notes', V3(0, .78, 1.65), NOTES); stand(meet, 'colleague-board', V3(-1.35, .88, -1.55), 1.05); }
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
  buildInto(BQi); const spot = new THREE.Group(); spot.position.set(-2.9, 0, -RZ + .07); S.add(spot);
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

  buildInto(_S0);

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
    sit('colleague-phone', s, .98, .22, Math.PI - .75, D, { lean: office ? .5 : 0 }); }
  props(runA[1], { mug: 0xffd23f, book: 0xff8fc2, phones: true });
  { const s = runA[2], ry = face(s) + Math.PI, D = new THREE.Group(); DR.add(D);   // a free desk, used from the outer side
    const [lx, lz] = at(s, -.08); laptop(lx, 1.035, lz, ry, D, 0xb9bfca);
    const [gx, gz] = at(s, -.05, .45); cyl(.05, .045, .13, mat(0x2b3140), gx, 1.1, gz, D);
    const [cx, cz] = at(s, -.72); officeChair(cx, cz, ry + Math.PI, teal, D); }
  props(runB[2], { who: 'colleague-laptop', laptop: true, plant: true, mug: 0x2aa7c9 });   // colleague 2, at the corner end
  props(runB[1], { dim: true, shift: .16 });
  { const s = runB[0], ry = face(s), D = new THREE.Group(); DRb.add(D);   // colleague 3, one hand on the mouse
    const [mx, mz] = at(s, -.2, .46); monitor(.75, .42, canvasTex(320, 180, (g, w, h) => { g.fillStyle = '#10151c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) for (let k = 0; k < 9; k++) { g.fillStyle = '#26303c'; g.fillRect(12 + i * 76, 12 + k * 18, 68, 13); g.fillStyle = k === 4 && i === 2 ? '#ff7a3c' : '#5fe07a'; g.fillRect(16 + i * 76, 16 + k * 18, 5, 5); } }), mx, 1.03, mz, ry - .25, D);
    const [kx, kz] = at(s, .1, .3); box(.5, .02, .16, mat(0xf2f2f2), kx, 1.04, kz, D).rotation.y = ry;
    const [ux, uz] = at(s, .06, .02); box(.07, .025, .11, mat(0xf2f2f2), ux, 1.04, uz, D).rotation.y = ry;
    const [m2x, m2z] = at(s, -.22, -.33); monitor(.75, .42, codeTex(), m2x, 1.03, m2z, ry + .12, D);
    sit('colleague-desk', s, .56, -.2, Math.PI, D); }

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
