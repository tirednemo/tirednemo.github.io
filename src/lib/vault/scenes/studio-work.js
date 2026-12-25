// @ts-nocheck
import * as THREE from 'three';
import { links } from '#lib/shared/links.ts';
import { chibi } from './chibi.ts';
import { bush, canvasTex } from './kit.js';
import { codeTex, monitor, officeChair } from './props.js';
import { RZ } from './shell.js';
import { S, V3, add, ball, box, cyl, halo, lampLight, mat, night, place, plane, rnd } from './stage.js';
import { sticky, stringLights } from './studio-props.js';

/* ================= CAM 03 + 04 · the studio apartment: one room, two cameras ================= */
export function studioWork(activity) {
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
  const bosT = canvasTex(320, 180, (g, w, h) => {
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
