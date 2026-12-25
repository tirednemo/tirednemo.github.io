// @ts-nocheck
import * as THREE from 'three';
import { links } from '#lib/shared/links.ts';
import { chibi } from './chibi.ts';
import { bush, canvasTex, curtain, drape, potted, sunPatch, trail } from './kit.js';
import { plantPot } from './props.js';
import { RX, RZ } from './shell.js';
import { S, V3, add, ball, box, cyl, glowTex, halo, lampLight, lathe, mat, night, place, plane, puffy, rnd } from './stage.js';
import { bulbM, flicker, pendant, sticky, stringLights } from './studio-props.js';
import { gardenView } from './views.js';

/* ================= CAM 04 · STUDIO LIFE ZONE (everything in the studio except the workstation) =================
   Owned by the CAM 04 designer. Layout (see studio_glue.js):
     RIGHT wall (x=+RX): the huge window.   LEFT wall (x=-RX): bathroom/loft block (back-left), foyer + pink door, kitchenette, fridge.
     BACK wall (z=-RZ, x>-1.4): anime corner, music corner, reading nook (back-right).   FRONT wall: workstation (not ours: x>=-0.6, z>=2.4).
   Returns { backRight, frontLeft, cam3Items, cam4Items, animate }:
     backRight (hidden in CAM 03) = things on/against the back or right walls; frontLeft (hidden in CAM 04) = kitchen, foyer, dining.
     The loft/bathroom block and the centre floor are in neither group.
   Scale: 1 unit ≈ 0.75 m. Floor y = 0, counter top ≈ .925, low table ≈ .28, door 2.3, loft deck top 2.49, walls 4.4. Keep it tidy. */
export function studioLife(activity) {
  const M = (c, o) => mat(c, o);
  const white = M(0xffffff), wood = M(0xd9b88a, { roughness: .6 }), woodDark = M(0xa87a50, { roughness: .6 }), birch = M(0xe3c595, { roughness: .6 });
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
  // baskets with books on the free strip by the room edge, a reading light on the rail
  [[-1.72, -4.15, 0xe8d6b0], [-1.72, -2.3, 0xffe58a]].forEach(([x, z, c]) => { box(.42, .3, .44, M(c), x, DECK + .15, z, loft); box(.44, .03, .46, M(0xc9a26a), x, DECK + .31, z, loft); });
  [['#3f7be0', 0], ['#e8463a', .06], ['#f2d03a', .12], ['#2f6b3a', .18]].forEach(([c, y]) => box(.34, .06, .26, M(c), -1.72, DECK + .36 + y, -4.15, loft));
  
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
  box(.22, .14, .16, M(0xe8343c), .45, 1.94, .0, bk);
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
  box(.3, .2, .16, M(0xe8463a), .82, 2.24, .14, kit);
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
