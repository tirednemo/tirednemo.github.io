// @ts-nocheck
import * as THREE from 'three';
import { links } from '#lib/shared/links.ts';
import { stand } from './chibi.ts';
import { corkboard } from './corkboard-data.ts';
import { bush, canvasTex } from './kit.js';
import { blackM, monitor, officeChair, plantPot, steelM } from './props.js';
import { RX, RZ, archFrame } from './shell.js';
import { S, V3, add, ball, box, cyl, halo, lampLight, lathe, live, mat, night, place, plane, puffy, rnd, world } from './stage.js';
import { campusView } from './views.js';

/* ================= CAM 02 · IUT (research and university projects) ================= */
export function iutLab() {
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
