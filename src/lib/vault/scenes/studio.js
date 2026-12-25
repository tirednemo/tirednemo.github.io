// @ts-nocheck
import { activityNow } from '#lib/shared/dhaka.ts';
import { S, V3 } from './stage.js';
import { studioLife } from './studio-life.js';
import { newBulbs, roundRug } from './studio-props.js';
import { studioWork } from './studio-work.js';

/* ---------- STUDIO: one room with two cameras ----------
   CAM 03 looks from (-x, -z) at the front and right walls, CAM 04 from (+x, +z) at the back and left ones */
export function studio() {
  newBulbs();
  const activity = activityNow(), life = studioLife(activity), work = studioWork(activity);
  const items = [...work.items, ...life.cam3Items, ...life.cam4Items];   // both cameras offer the same sparkles
  roundRug(1.6, ['#f6c44e', '#fff6e0', '#fdeec8', '#fff6e0', '#fdeec8', '#fff6e0', '#fdeec8'], .1, 1.0);
  const pal = { plain: true, four: true, wood2: true, paper: ['#fdefc0', '#fbe8ac', '#ffffff', '#f5b13a'], band: null, cap: 0xf6ead2, sun: .84, hemi: .44, sunAt: [8, 10, 3.5], holes: { right: { rect: { x: -.4, y: .7, w: 3.5, h: 3.0 } } } };
  S.traverse(m => { if (m.material && m.material.isMeshBasicMaterial) m.castShadow = false; });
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
