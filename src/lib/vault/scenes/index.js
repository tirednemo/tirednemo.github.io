// @ts-nocheck
// The vault's rooms, in plain three.js (no framework). Kept dense and untyped on purpose: it is scene-building code,
// not app logic. Types live in index.d.ts. Each room has its own file; stage, shell, props, kit and views are shared.
import * as THREE from 'three';
import { activityNow, isNight } from '#lib/shared/dhaka.ts';
import { gpOffice } from './gp-house.js';
import { iutLab } from './iut.js';
import { contactShadows, mergeStill, simplify } from './kit.js';
import { RX, RZ, WH, shell } from './shell.js';
import { V3, newStage, night } from './stage.js';
import { studio } from './studio.js';

// the rooms were tuned with three r128's colour handling and light units
THREE.ColorManagement.enabled = false;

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
  const scene = newStage(isNight());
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
