// @ts-nocheck
// What you see through the vault's windows, painted on canvases in layers from far to near.
// kit.js's viewPane slides the layers against each other as the camera moves.
import { canvasTex, viewPane } from './kit.js';

// skies and clouds are soft anyway, so they are stored at half size; what stands close to the window gets extra, except on phones
const dense = matchMedia('(pointer: coarse)').matches ? 1 : 1.6;
const crisp = (w, h, draw) => canvasTex(w * dense, h * dense, (g) => { g.scale(dense, dense); draw(g, w, h); });
const soft = (w, h, draw) => canvasTex(w / 2, h / 2, (g) => { g.scale(.5, .5); draw(g, w, h); });
let seed = 7;
const R = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (seed / 2147483647) * (b - a); };
const pick = (list) => list[Math.floor(R(0, list.length))];
const sky = (g, w, h, stops) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([s, c]) => gr.addColorStop(s, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
const glow = (g, x, y, r, color, a = 1) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(${color},${a})`); gr.addColorStop(.35, `rgba(${color},${a * .35})`); gr.addColorStop(1, `rgba(${color},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
const blob = (g, x, y, rx, ry = rx, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
const poly = (g, c, pts) => { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); g.fill(); };

/** a rounded mass of leaves: dark underneath, sunlit on top */
function crown(g, x, y, r, [dark, mid, light]) {
  [[dark, 1, 0, 14], [mid, .78, -.14, 16], [light, .5, -.34, 13]].forEach(([c, k, up, n]) => { g.fillStyle = c; for (let i = 0; i < n; i++) { const a = R(0, 6.3), d = Math.sqrt(R()) * r * k; blob(g, x + Math.cos(a) * d - (k < .8 ? r * .1 : 0), y + Math.sin(a) * d * .8 + up * r, r * R(.22, .4) * (.5 + k * .5)); } });
}
function puff(g, x, y, s, white, shade) {   // each tone is one path, so see-through night clouds don't show their lobes
  const lobes = [[-1.5, .1, .55], [-.8, -.3, .8], [.1, -.55, 1], [.95, -.2, .8], [1.65, .12, .5]], base = y + s * .5;
  const all = (dx, dy, k, c) => { g.save(); g.beginPath(); g.rect(x - s * 3, y - s * 3, s * 6, s * 3 + s * .5); g.clip(); g.fillStyle = c; g.beginPath(); lobes.forEach(([a, b, r]) => { g.moveTo(x + a * s + dx + r * s * k, y + b * s + dy); g.arc(x + a * s + dx, y + b * s + dy, r * s * k, 0, 7); }); g.rect(x - s * 1.6, base - s * .4, s * 3.3, s * .4); g.fill(); g.restore(); };
  all(0, s * .1, 1, shade); all(-s * .05, -s * .06, .94, white);
}
const clouds = (night, n, y0, y1, s0, s1, W = 2048) => soft(W, 1024, (g, w) => { for (let i = 0; i < n; i++) puff(g, (i + R(.35, .65)) * w / n, R(y0, y1), R(s0, s1), night ? 'rgba(96,112,170,.45)' : '#ffffff', night ? 'rgba(52,64,116,.4)' : '#cfe0f2'); });
function palm(g, x, y, s, trunk, greens) {
  g.strokeStyle = trunk; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const t = i / 12; g.lineWidth = s * (.075 - t * .03); g.beginPath(); g.moveTo(x + Math.sin(t * 1.5) * s * .1, y - t * s); g.lineTo(x + Math.sin((t + .09) * 1.5) * s * .1, y - (t + .09) * s); g.stroke(); }
  const tx = x + Math.sin(1.5) * s * .1, ty = y - s;
  for (let k = 0; k < 13; k++) { const a = -Math.PI * (k / 12) * 1.24 + .36, len = s * R(.42, .56), ex = tx + Math.cos(a) * len, ey = ty + Math.sin(a) * len * .62 + len * .4, cx = tx + Math.cos(a) * len * .55, cy = ty + Math.sin(a) * len * .8 - s * .05;
    g.fillStyle = greens[k % greens.length]; g.beginPath(); g.moveTo(tx, ty); g.quadraticCurveTo(cx, cy - s * .045, ex, ey); g.quadraticCurveTo(cx, cy + s * .05, tx, ty); g.fill(); }
  g.fillStyle = trunk; blob(g, tx, ty + s * .02, s * .035);
}

/* ================= GP House: Dhaka from the upper floors ================= */
const HOR = 600;   // horizon, on a 2048 x 1024 sheet
function tower(g, x, base, w, h, col, night, { side = .2, floors = 22, pitch = 26, lit = .42, haze } = {}) {
  const y = base - h, sw = w * side, dark = (a) => `rgba(20,30,60,${a})`;
  g.fillStyle = col; g.fillRect(x, y, w, h); const top = g.createLinearGradient(0, y, 0, base); top.addColorStop(0, night ? 'rgba(90,110,180,.16)' : 'rgba(255,255,255,.22)'); top.addColorStop(1, dark(.12)); g.fillStyle = top; g.fillRect(x, y, w, h);
  g.fillStyle = dark(night ? .35 : .17); g.fillRect(x + w - sw, y, sw, h);
  const style = Math.floor(R(0, 3)), cols = Math.max(2, Math.round((w - sw - 14) / pitch)), cw = (w - sw - 14) / cols;
  for (let yy = y + 16; yy < base - 8; yy += floors) {
    if (style === 1) { g.fillStyle = night ? 'rgba(160,180,230,.12)' : 'rgba(255,255,255,.55)'; g.fillRect(x - 2, yy + floors * .6, w - sw + 2, 3); }
    for (let c = 0; c < cols; c++) { const on = night && R() < lit; g.fillStyle = on ? pick(['#ffd98c', '#ffe9b8', '#ffc870', '#fff3d6', '#bfe0ff']) : night ? 'rgba(18,26,54,.75)' : pick(['rgba(72,112,156,.62)', 'rgba(96,142,186,.62)', 'rgba(150,196,226,.75)']);
      g.fillRect(x + 8 + c * cw, yy, cw * (style === 2 ? .92 : .62), floors * (style === 2 ? .66 : .52)); }
    for (let c = 0; c < 2; c++) { g.fillStyle = night && R() < lit * .7 ? 'rgba(255,205,130,.75)' : dark(.22); g.fillRect(x + w - sw + 4 + c * (sw - 6) / 2, yy, (sw - 10) / 2.4, floors * .5); }
  }
  g.fillStyle = night ? '#2a3256' : '#f7f4ee'; g.fillRect(x - 3, y - 5, w + 6, 7);
  if (R() < .8) { g.fillStyle = night ? '#1d2443' : '#b9bfc9'; const bx = x + R(.1, .5) * w; g.fillRect(bx, y - 24, w * .26, 20); g.fillStyle = night ? '#141a33' : '#2f3642'; for (let k = 0; k < 2; k++) { const tx = x + w * (.62 + k * .15); g.beginPath(); g.roundRect(tx, y - 20, 16, 15, 4); g.fill(); } }   // stair head and black water tanks
  if (haze) { const hz = g.createLinearGradient(0, y, 0, base); hz.addColorStop(0, `rgba(${haze},.0)`); hz.addColorStop(1, `rgba(${haze},.75)`); g.fillStyle = hz; g.fillRect(x - 4, y - 28, w + 8, h + 28); }
}
const dhakas = {};
export function dhakaView(night, w, h, shift = 0) {
  const dhaka = dhakas[night] ||= (() => { seed = 11;
    const far = canvasTex(2048, 1024, (g, W, H) => {
      const base = night ? [38, 48, 98] : [176, 204, 230];
      for (let i = 0; i < 46; i++) { const x = i * W / 45 + R(-20, 20), bw = R(26, 70), bh = R(40, 190) * (.6 + .5 * Math.sin(i * .35) ** 2), k = R(-10, 12); g.fillStyle = `rgb(${base.map((c) => c + k | 0)})`; g.fillRect(x, HOR + 12 - bh, bw, bh + 40);
        if (night) for (let n = 0; n < bh / 14; n++) { g.fillStyle = 'rgba(255,214,140,.7)'; g.fillRect(x + R(4, bw - 6), HOR + 8 - R(0, bh - 8), 3, 3); }
        if (night && bh > 150) glow(g, x + bw / 2, HOR + 8 - bh, 14, '255,80,70', .9); }
      const hz = g.createLinearGradient(0, HOR - 130, 0, HOR + 60); hz.addColorStop(0, night ? 'rgba(74,76,136,0)' : 'rgba(244,238,226,0)'); hz.addColorStop(1, night ? 'rgba(96,84,130,.75)' : 'rgba(244,238,226,.9)'); g.fillStyle = hz; g.fillRect(0, HOR - 130, W, 190);
      g.fillStyle = night ? '#1c2547' : '#d3cec6'; g.fillRect(0, HOR + 40, W, H); });
    const mid = canvasTex(2048, 1024, (g, W, H) => {
      const wall = night ? ['#26305a', '#2b3260', '#312f58', '#232c50', '#3a3350'] : ['#f1ece2', '#dfe7ee', '#e9d5c0', '#cfe0e8', '#d99b7c', '#f5dfa8', '#e7c4bb'];
      [[R(0, 20), 1], [0, 0]].forEach(([, back]) => { let x = -60; while (x < W) { const bw = R(back ? 90 : 100, back ? 150 : 180), bh = back ? R(230, 430) : R(110, 230); if (R() < (back ? .62 : .8)) tower(g, x, HOR + (back ? 120 : 190), bw, bh, pick(wall), night, { floors: back ? 21 : 25, haze: back ? (night ? '66,68,122' : '226,232,236') : null }); x += bw + R(8, 44); }
        if (back) return;
        for (let x = -30; x < W;) { const bw = R(70, 150); tower(g, x, HOR + 250, bw, R(50, 104), pick(wall), night, { floors: 24, lit: .5 }); x += bw + R(2, 14); } });   // low rooftops in front
      g.fillStyle = night ? '#161f3c' : '#aeaaa6'; g.fillRect(0, HOR + 250, W, H); });
    const near = canvasTex(2048, 1024, (g, W, H) => {
      // from the 8th floor the nearest things are the rooftops below
      for (let x = -40; x < W;) { const bw = R(130, 230), top = HOR + R(318, 352); tower(g, x, H + 30, bw, H + 30 - top, pick(night ? ['#1d2548', '#232a50', '#2a2a4c'] : ['#e3ddd2', '#cfd6dc', '#dcc3ac', '#c98f74', '#e6d6a8']), night, { floors: 30, pitch: 34, lit: .45 }); x += bw + R(3, 12); } });
    const back = soft(2048, 1024, (g, W, H) => { sky(g, W, H, night ? [[0, '#0a1034'], [.35, '#1a2562'], [.55, '#4a4a88'], [.62, '#7a6492'], [1, '#1c2547']] : [[0, '#3c97e6'], [.35, '#86c8f6'], [.56, '#dcf0f8'], [.62, '#fbeed8'], [1, '#d3cec6']]);
      if (night) { for (let i = 0; i < 170; i++) { g.fillStyle = `rgba(255,255,255,${R(.25, .95)})`; blob(g, R(0, W), R(0, 420), R(.8, 2.2)); } glow(g, 1500, 170, 220, '190,205,255', .5); g.fillStyle = '#fbf6e2'; blob(g, 1500, 170, 40); g.fillStyle = 'rgba(214,206,186,.6)'; blob(g, 1488, 160, 8); blob(g, 1512, 184, 11); blob(g, 1508, 154, 5); }
      else glow(g, 1640, 150, 420, '255,250,222', .95); });
    return { layers: [back, far, mid, near], clouds: clouds(night, 6, 120, 330, 34, 62) }; })();
  return viewPane(w, h, { ...dhaka, depths: [.2, .3, .62, 1.05], margin: [1.3, .95], shine: night ? .012 : .05, shift });
}

/* ================= IUT: the red campus across the lake, in the rain ================= */
const campuses = {};
export function campusView(night, w, h, shift = 0) {
  const campus = campuses[night] ||= (() => { seed = 23; const W = 1600, H = 960, Y = 560;   // Y = the far shore
    const back = soft(W, H, (g) => { sky(g, W, H, night ? [[0, '#0b1330'], [.4, '#1f2f5c'], [.58, '#41507e'], [1, '#1c2b4a']] : [[0, '#7f97ab'], [.35, '#a9bcc8'], [.58, '#e4e9e4'], [1, '#c6d6cc']]);
      for (let i = 0; i < 26; i++) glow(g, R(0, W), R(0, 330), R(120, 260), night ? '70,86,140' : pick(['255,255,255', '120,140,160']), night ? .3 : .34);
      if (night) glow(g, 420, 160, 210, '200,215,255', .5); });
    const far = canvasTex(W, H, (g) => { for (let i = 0; i < 44; i++) crown(g, i * W / 43, Y - 34 + R(-18, 10), R(34, 62), night ? ['#223257', '#2b3e68', '#364c78'] : ['#86a896', '#98b8a2', '#aecbb2']);
      [[60, 150, 240], [1180, 130, 330]].forEach(([x, hh, ww]) => { g.fillStyle = night ? '#3d3350' : '#c08a74'; g.fillRect(x, Y - hh, ww, hh); g.fillStyle = night ? '#4d3f5e' : '#d3a28b'; g.fillRect(x - 5, Y - hh - 8, ww + 10, 11);
        for (let a = x + 16; a < x + ww - 26; a += 36) for (let r = 0; r < 2; r++) { const on = night && R() < .5; if (on) glow(g, a + 9, Y - hh + 40 + r * 54, 30, '255,205,130', .6); g.fillStyle = on ? '#ffd98c' : night ? '#241f38' : '#8c5a4c'; const yy = Y - hh + 26 + r * 54; g.beginPath(); g.moveTo(a, yy + 32); g.lineTo(a, yy + 8); g.quadraticCurveTo(a + 9, yy - 8, a + 18, yy + 8); g.lineTo(a + 18, yy + 32); g.fill(); } });
      const m = g.createLinearGradient(0, Y - 110, 0, Y + 10); m.addColorStop(0, night ? 'rgba(80,96,146,0)' : 'rgba(232,238,232,0)'); m.addColorStop(1, night ? 'rgba(80,96,146,.5)' : 'rgba(232,238,232,.65)'); g.fillStyle = m; g.fillRect(0, Y - 110, W, 120); g.fillStyle = night ? '#24385a' : '#8fb87c'; g.fillRect(0, Y, W, H); });
    // The real gate stands in the lake: five parallel brick slabs, one behind the other, each cut by the same pointed arch,
    // so the front one frames the edges of the other four. A brick bridge walks into it from the right.
    const brick = night ? { lit: '#8d4a4a', face: '#6f3840', edge: '#4a2433', deep: '#2c1626', cap: '#a05c56' } : { lit: '#cf7152', face: '#b5523a', edge: '#83351f', deep: '#4b1e17', cap: '#dd8a68' };
    const GX = 736, GW = 186, GT = 286, GB = 606, STEP = 25;   // the front slab, and how far each one behind it peeks out to the left
    const slab = (g, i) => { const x = GX - i * STEP, top = GT + i * 6, bot = GB - i * 8, h = bot - top, k = 1 - i * .035, fh = GB - GT;
      // looking along the row, each arch behind sits a little to the left of the one before and a touch smaller
      const cx = GX + GW * .54 - i * 9, half = GW * .315 * k, foot = GB - fh * .115 - i * 4, spring = foot - fh * .365 * k, tip = foot - fh * .755 * k;
      const arch = (d = 0) => { g.moveTo(cx - half + d, foot); g.lineTo(cx - half + d, spring); g.bezierCurveTo(cx - half + d, spring - h * .17, cx - half * .5 + d, tip + h * .1, cx + d, tip); g.bezierCurveTo(cx + half * .5 + d, tip + h * .1, cx + half + d, spring - h * .17, cx + half + d, spring); g.lineTo(cx + half + d, foot); g.closePath(); };
      // the thickness of the wall, seen inside the right of the arch
      g.save(); g.beginPath(); arch(); g.clip(); g.fillStyle = brick.deep; g.beginPath(); g.rect(x, top, GW, h); arch(-7); g.fill('evenodd'); g.restore();
      const f = g.createLinearGradient(x, 0, x + (i ? STEP + 6 : GW), 0); f.addColorStop(0, brick.lit); f.addColorStop(i ? .45 : .6, brick.face); f.addColorStop(1, i ? brick.deep : brick.edge); g.fillStyle = f; g.beginPath(); g.rect(x, top, GW, h); arch(); g.fill('evenodd');
      if (i) { g.fillStyle = (night ? ['', '#54293a', '#4a2436', '#412032', '#381c2e'] : ['', '#94402b', '#863824', '#78301f', '#6a291b'])[i]; g.beginPath(); g.rect(x + STEP + 4, top + 8, GW - STEP - 4, h - 8); arch(); g.fill('evenodd'); g.strokeStyle = night ? '#7a4450' : '#b9583e'; g.lineWidth = 2; g.beginPath(); arch(); g.stroke(); }
      g.save(); g.beginPath(); g.rect(x, top, GW, h); arch(); g.clip('evenodd'); g.strokeStyle = night ? 'rgba(30,12,30,.34)' : 'rgba(96,32,18,.3)'; g.lineWidth = 1; for (let v = top + 6, r = 0; v < bot; v += 6.5, r++) { g.beginPath(); g.moveTo(x, v); g.lineTo(x + GW, v); g.stroke(); if (!i) for (let u = x + (r % 2) * 7; u < x + GW; u += 14) { g.beginPath(); g.moveTo(u, v); g.lineTo(u, v + 6.5); g.stroke(); } }
      const wet = g.createLinearGradient(0, bot - 60, 0, bot); wet.addColorStop(0, 'rgba(20,10,20,0)'); wet.addColorStop(1, 'rgba(20,14,22,.5)'); g.fillStyle = wet; g.fillRect(x, bot - 60, GW, 60);
      if (night) { g.globalCompositeOperation = 'lighter'; glow(g, x + (i ? STEP * .4 : GW * .12), bot - 70, 120, '255,150,80', .34); if (!i) glow(g, x + GW * .93, bot - 70, 110, '255,150,80', .3); } g.restore();
      g.strokeStyle = brick.cap; g.lineWidth = i ? 2 : 3; if (!i) { g.beginPath(); arch(); g.stroke(); } g.fillStyle = brick.cap; g.fillRect(x - 1, top - 3, GW + 2, 5); };
    const gate = (g) => { g.fillStyle = night ? '#5a3440' : '#c98a70'; g.fillRect(GX - STEP * 4 + 40, GB - 78, GW + STEP * 3, 34); for (let i = 4; i >= 0; i--) slab(g, i); };
    // one brick parapet of the bridge: a run of shallow arches above the deck, and wider ones below it over the water
    const bridge = (g, x0, y0, x1, y1, tall0, tall1, spans) => { const at = (t) => { const k = t * t * .35 + t * .65; return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, tall0 + (tall1 - tall0) * k]; };
      g.beginPath(); const [ax, ay] = at(0), [bx, by, bt] = at(1); g.moveTo(ax, ay); g.lineTo(bx, by); g.lineTo(bx, by + bt); g.lineTo(ax, ay + tall0);
      for (let n = 0; n < spans; n++) { const [p, py, pt] = at((n + .14) / spans), [q, qy, qt] = at((n + .88) / spans); for (const [hi, lo] of [[.14, .5], [.64, 1]]) { g.moveTo(p, py + pt * lo); g.lineTo(p, py + pt * (hi + .17)); g.quadraticCurveTo((p + q) / 2, (py + pt * hi + qy + qt * hi) / 2 - pt * .07, q, qy + qt * (hi + .17)); g.lineTo(q, qy + qt * lo); g.closePath(); } }
      g.fillStyle = brick.face; g.fill('evenodd'); g.strokeStyle = brick.cap; g.lineWidth = 5; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); g.lineWidth = 3; const m = .57; g.strokeStyle = brick.lit; g.beginPath(); g.moveTo(ax, ay + tall0 * m); g.lineTo(bx, by + bt * m); g.stroke(); };
    const shore = crisp(W, H, (g) => { g.fillStyle = night ? '#1b3148' : '#7fb566'; g.beginPath(); g.moveTo(0, Y - 8); for (let x = 0; x <= W; x += 80) g.lineTo(x, Y - 10 + Math.sin(x * .01) * 6); g.lineTo(W, H); g.lineTo(0, H); g.fill();
      // the far bank: a low red wall, the paved road, and the row of palms with pale trunks
      g.fillStyle = night ? '#4a2a3a' : '#a8543c'; g.fillRect(0, Y - 52, W, 24); g.fillStyle = brick.cap; g.fillRect(0, Y - 54, W, 3); g.fillStyle = night ? '#1f3a4c' : '#86bd62'; g.fillRect(0, Y - 28, W, 40);
      const leaves = night ? ['#17303c', '#1f3e48', '#295055'] : ['#2f6e3c', '#4d9147', '#78b356'];
      [[40, 232], [128, 246], [214, 238], [300, 254], [384, 240], [470, 252], [556, 236], [1090, 236], [1185, 250], [1290, 238], [1395, 254], [1500, 240]].forEach(([x, s]) => palm(g, x, Y - 8, s, night ? '#565a74' : '#cdbfa6', leaves));
      for (let i = 0; i < 26; i++) crown(g, i * W / 25 + R(-16, 16), Y - 2, R(7, 13), night ? ['#14283a', '#1c3648', '#284a58'] : ['#3b7a44', '#5fa052', '#8cc46a']);
      if (night) [258, 1140, 1440].forEach((x) => { g.fillStyle = '#2a3150'; g.fillRect(x - 2, Y - 92, 5, 92); glow(g, x, Y - 94, 90, '255,206,130', .95); g.fillStyle = '#fff3d0'; blob(g, x, Y - 94, 7); });
      sky(g, 0, 0, [[0, '#000'], [1, '#000']]); const lk = g.createLinearGradient(0, Y + 10, 0, H); (night ? [[0, '#33507c'], [.5, '#1f3558'], [1, '#132440']] : [[0, '#9fb8ac'], [.4, '#6f8f84'], [1, '#456459']]).forEach(([s, c]) => lk.addColorStop(s, c)); g.fillStyle = lk; g.fillRect(0, Y + 10, W, H);
      for (let i = 0; i < 90; i++) { const y = Y + 18 + R() ** 1.6 * 340, k = (y - Y) / 360; g.strokeStyle = `rgba(${night ? '170,195,240' : '255,255,255'},${R(.12, .4)})`; g.lineWidth = 1 + k * 1.6; g.beginPath(); g.ellipse(R(0, W), y, 10 + k * 34, 2.5 + k * 9, 0, 0, 7); g.stroke(); }
      // the causeway along the bank, then the gate, its reflection, and the bridge into it
      g.fillStyle = brick.face; g.fillRect(0, Y - 2, W, 26); g.fillStyle = brick.cap; g.fillRect(0, Y - 5, W, 4); g.fillStyle = night ? '#182c4a' : '#5f7f76'; for (let x = 14; x < W; x += 74) { g.beginPath(); g.moveTo(x, Y + 25); g.quadraticCurveTo(x + 27, Y - 5, x + 54, Y + 25); g.fill(); }
      g.save(); g.beginPath(); g.rect(0, GB - 34, W, H); g.clip(); g.globalAlpha = night ? .4 : .36; g.translate(0, GB * 2 - 4); g.scale(1, -1); gate(g); g.restore(); gate(g);
      g.fillStyle = night ? '#5a3440' : '#c98a70'; g.beginPath(); g.moveTo(GX + GW * .3, GB - 52); g.lineTo(GX + GW * .82, GB - 52); g.lineTo(W + 60, GB + 34); g.lineTo(W + 60, GB + 84); g.lineTo(GX + GW * .4, GB - 36); g.fill(); bridge(g, GX + GW * .66, GB - 78, W + 60, GB + 6, 74, 190, 9);
      if (night) [258, 1140, 1440].forEach((x) => { for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(255,208,136,${.5 - k * .05})`; blob(g, x + R(-7, 7), Y + 34 + k * 22, R(9, 22), 3); } }); });
    const near = crisp(W, H, (g) => {   // lotus and reeds at the near bank
      for (let i = 0; i < 46; i++) { const x = R(0, W), y = R(Y + 235, H - 40), s = R(16, 34) * (y / H); g.fillStyle = night ? pick(['#1e4450', '#275260']) : pick(['#5c9a5c', '#77b06a', '#4b8752']); g.beginPath(); g.moveTo(x, y); g.ellipse(x, y, s, s * .34, 0, .35, 6.1); g.fill(); if (i % 4 === 0) { g.fillStyle = night ? '#8a7aa8' : '#f3a6c4'; for (let k = -2; k <= 2; k++) blob(g, x + k * 5, y - 8, 4.5, 10, k * .4); } }
      for (let i = 0; i < 80; i++) { const x = R(0, 1) < .5 ? R(0, 330) : R(1280, W), b = R(70, 210); g.strokeStyle = night ? pick(['#122a34', '#1b3a44']) : pick(['#3f7d43', '#5d9a4c', '#2f6638']); g.lineWidth = R(3, 6); g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + R(-10, 10), H - b * .6, x + R(-46, 46), H - b); g.stroke(); } });
    return { layers: [back, far, shore, near], }; })();
  return viewPane(w, h, { ...campus, depths: [.12, .22, .5, .85], margin: [1.15, .85], rain: night ? .55 : .85, shift });
}

/* ================= the studio: a small town, the same one after dark with its windows lit ================= */
export function gardenView(night, w, h) {
  const W = 1280, H = 1024;
  // night is the day's painting with the dusk laid over it, so nothing in the view moves
  const dusk = (g) => { if (!night) return; g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(17,27,78,.74)'; g.fillRect(0, 0, W, H); g.restore(); };
  const back = soft(W, H, (g) => { sky(g, W, H, night ? [[0, '#0a1238'], [.4, '#1f3070'], [.62, '#4a5a9c'], [1, '#22406a']] : [[0, '#4aaaf2'], [.4, '#a5daf9'], [.62, '#f3f4e2'], [1, '#cfe6b0']]);
    if (night) { for (let i = 0; i < 130; i++) { g.fillStyle = `rgba(255,255,255,${R(.3, 1)})`; blob(g, R(0, W), R(0, 520), R(.9, 2.6)); } glow(g, 930, 230, 330, '190,205,255', .6); g.fillStyle = '#fffbe8'; blob(g, 930, 230, 62); g.fillStyle = 'rgba(222,214,190,.6)'; blob(g, 912, 216, 12); blob(g, 950, 250, 16); blob(g, 944, 204, 7); } else glow(g, 930, 230, 420, '255,250,215', 1); });
  seed = 41; const far = canvasTex(W, H, (g) => { [['#a8cdb4', 560, 46], ['#86ba8a', 610, 34]].forEach(([c, y, a], k) => { g.fillStyle = c; g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W; x += 16) g.lineTo(x, y + Math.sin(x * .006 + k * 2) * a + Math.sin(x * .017 + k) * a * .3); g.lineTo(W, H); g.fill(); });
    for (let i = 0; i < 30; i++) crown(g, i * W / 29, 640 + R(-12, 12), R(20, 38), ['#5f9f68', '#7fb878', '#a5d28c']); dusk(g); });
  const mid = crisp(W, H, (g) => {
    g.fillStyle = '#9ccb78'; g.beginPath(); g.moveTo(0, 700); g.quadraticCurveTo(400, 650, 760, 700); g.quadraticCurveTo(1020, 730, W, 690); g.lineTo(W, H); g.lineTo(0, H); g.fill();
    const homes = [['#fbeed6', '#c95f45', 60, 610, 150], ['#f0907a', '#7a4a4a', 235, 650, 130], ['#fff7e8', '#4f86b8', 390, 618, 155], ['#ffd766', '#a5563c', 575, 656, 135], ['#a9d8e8', '#5c5f86', 735, 625, 145], ['#fbe3e0', '#c95f45', 905, 655, 135], ['#fff2cf', '#4a8a6a', 1065, 622, 155]], panes = [[.12, .16], [.52, .16], [.52, .52]];
    homes.forEach(([wall, roof, x, y, s]) => {
      const bh = s * .8; g.fillStyle = wall; g.fillRect(x, y, s, bh); g.fillStyle = 'rgba(90,60,90,.13)'; g.fillRect(x + s * .74, y, s * .26, bh); poly(g, roof, [[x - 14, y + 6], [x + s * .5, y - s * .46], [x + s + 14, y + 6]]); poly(g, 'rgba(60,30,60,.16)', [[x + s * .5, y - s * .46], [x + s + 14, y + 6], [x + s * .62, y + 6]]);
      g.fillStyle = roof; g.fillRect(x + s * .72, y - s * .42, s * .12, s * .3);
      panes.forEach(([a, b]) => { g.fillStyle = '#fff'; g.fillRect(x + s * a - 3, y + s * b - 3, s * .24 + 6, s * .22 + 6); g.fillStyle = '#7fb8d8'; g.fillRect(x + s * a, y + s * b, s * .24, s * .22); g.fillStyle = 'rgba(255,255,255,.6)'; poly(g, 'rgba(255,255,255,.55)', [[x + s * a, y + s * (b + .22)], [x + s * (a + .14), y + s * b], [x + s * (a + .22), y + s * b], [x + s * (a + .07), y + s * (b + .22)]]); g.fillStyle = '#fff'; g.fillRect(x + s * (a + .115), y + s * b, 3, s * .22); });
      g.fillStyle = '#7a4a36'; g.beginPath(); g.roundRect(x + s * .15, y + s * .48, s * .2, s * .34, [12, 12, 0, 0]); g.fill(); });
    for (let i = 0; i < 34; i++) crown(g, i * W / 33 + R(-12, 12), 772 + R(-10, 14), R(24, 42), ['#4d9150', '#6fb35c', '#a0d374']); g.fillStyle = '#7cba60'; g.fillRect(0, 780, W, H); dusk(g);
    g.globalCompositeOperation = 'source-atop';   // the glow stays on the walls
    if (night) homes.forEach(([, , x, y, s], n) => panes.forEach(([a, b], k) => { if ((n * 2 + k) % 4 === 3 || y + s * (b + .22) > 748) return; const px = x + s * a, py = y + s * b, q = s * .24, t = s * .22; glow(g, px + q / 2, py + t / 2, s * .42, '255,196,104', .5); g.fillStyle = (n + k) % 3 ? '#ffd88a' : '#ffeab8'; g.fillRect(px, py, q, t); g.fillStyle = 'rgba(120,80,60,.8)'; g.fillRect(px + q / 2 - 1.5, py, 3, t); g.fillRect(px, py + t / 2 - 1.5, q, 3); })); });
  const near = crisp(W, H, (g) => { const greens = ['#3b8345', '#5aa34f', '#90cf66'];
    { g.fillStyle = '#8a6244'; g.beginPath(); g.moveTo(1112, 900); g.quadraticCurveTo(1130, 640, 1108, 470); g.lineTo(1150, 470); g.quadraticCurveTo(1158, 700, 1176, 900); g.fill(); [[1130, 420, 150], [1030, 500, 88], [1230, 490, 100]].forEach(([x, y, r]) => crown(g, x, y, r, greens)); }
    for (let i = 0; i < 26; i++) crown(g, i * W / 25, 905 + R(-14, 14), R(40, 62), greens); g.fillStyle = greens[0]; g.fillRect(0, 925, W, H);
    for (let i = 0; i < 46; i++) { const x = R(0, W), y = R(872, 950), c = pick(['#ff8fc2', '#ffffff', '#ffd23f', '#f2674f']); g.fillStyle = c; for (let p = 0; p < 5; p++) blob(g, x + Math.cos(p * 1.257) * 6, y + Math.sin(p * 1.257) * 6, 5); g.fillStyle = '#ffc53f'; blob(g, x, y, 3.6); } dusk(g); });
  return viewPane(w, h, { layers: [back, far, mid, near], clouds: clouds(night, 4, 110, 380, 36, 60, 1280), depths: [.12, .3, .62, 1.05], margin: [1.15, .85], shine: night ? 0 : .035, crisp: true });
}
