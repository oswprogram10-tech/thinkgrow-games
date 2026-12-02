// Rounded, source-faithful refinement for the donkey, pig, llama, horse, cattle
// and alpaca. Every base material and component bound is measured per original.
import { allParts } from '../../kit.mjs';
import { readOriginal, bounds } from './_bundle-prp247-source.mjs';
import { add, sub, mul, unit, refineComponent, stroke, surface, fitCatalog } from './_bundle-prp247-geometry.mjs';
import { coatAtlas, setCoatAtlasUvs } from './_bundle-prp247-texture.mjs';

const MEMBERS = new Set(['donkey', 'pig', 'llama', 'horse', 'cattle', 'alpaca'].map((animal) => `a160-${animal}-001-v1`));

function setup(short) {
  if (short.includes('donkey') || short.includes('horse')) return {
    face: [13, 14, 15, 16], muzzle: 16, neck: 14, eyes: [28, 30], ears: [[21, 22], [23, 24]],
    hooves: [3, 6, 9, 12], tail: 25, mane: 27,
  };
  if (short.includes('pig')) return {
    face: [17, 18, 19], muzzle: 19, neck: 18, eyes: [29, 31], ears: [[24, 25], [26, 27]],
    hooves: [3, 7, 11, 15], tail: 28,
  };
  if (short.includes('cattle')) return {
    face: [17, 18, 19], muzzle: 19, neck: 18, eyes: [30, 32], ears: [],
    hooves: [3, 7, 11, 15], tail: 26, horns: [28, 29],
  };
  return {
    face: [17, 18, 19], muzzle: 19, neck: 18, eyes: [29, 31], ears: [[24, 25], [26, 27]],
    hooves: [3, 7, 11, 15], tail: 28,
  };
}

function addFaceDetails(parts, source, m, ids, unitScale) {
  const muzzle = parts[ids.muzzle], b = muzzle.box;
  // The source already has paired eyes and glints. A fine raised upper lid
  // follows each original eye without changing its size or position.
  for (const eyeId of ids.eyes) {
    const eye = source.components[eyeId], sign = Math.sign(eye.box.center[0]) || 1;
    const r = Math.max(0.0012, eye.box.size[0] * 0.11);
    const path = [];
    for (let i = 0; i < 5; i++) {
      const t = i / 4 - 0.5;
      path.push([eye.box.center[0] + t * eye.box.size[0] * 0.72,
        eye.box.center[1] + eye.box.size[1] * (0.25 + 0.20 * (1 - 4 * t * t)),
        eye.box.max[2] + 0.0004]);
    }
    stroke(m.faceShade, path, r, 4);
  }

  // A small smile seam sits on the actual muzzle surface, just below its centre.
  const lip = [];
  for (let i = 0; i < 7; i++) {
    const t = (i / 6 - 0.5) * 0.86, x = b.center[0] + b.size[0] * t;
    const y = b.center[1] - b.size[1] * (0.22 - 0.10 * t * t);
    const hit = surface(muzzle, [x, y, b.max[2] + b.size[2] * 0.36], [0, 0, -1], 0.0002);
    if (hit) lip.push(hit.point);
  }
  if (lip.length > 2) stroke(m.faceShade, lip, unitScale * 0.0034, 4);

  // Soft cheek creases on both sides are inset into the source head and use its
  // own coat hue, darkened only enough to catch the room light.
  const head = parts[ids.face.at(-2)], hb = head.box;
  for (const side of [-1, 1]) for (let mark = 0; mark < 2; mark++) {
    const path = [];
    for (let i = 0; i < 3; i++) {
      const y = hb.center[1] - hb.size[1] * (0.02 + mark * 0.14 + i * 0.035);
      const z = hb.center[2] + hb.size[2] * (0.10 - i * 0.07);
      const hit = surface(head, [side * (hb.max[0] + 0.015), y, z], [-side, 0, 0], -unitScale * 0.001);
      if (hit) path.push(hit.point);
    }
    if (path.length > 2) stroke(m.faceShade, path, unitScale * 0.004, 4);
  }
}

function addCoatDetails(parts, m, ids, unitScale) {
  const body = parts[0], b = body.box;
  // Six directional brushed-fur marks add soft definition along the barrel.
  for (const side of [-1, 1]) for (let mark = 0; mark < 3; mark++) {
    const path = [];
    for (let i = 0; i < 3; i++) {
      const z = b.center[2] + b.size[2] * ((mark - 1) * 0.16 - i * 0.025);
      const y = b.center[1] + b.size[1] * (0.16 - (mark % 2) * 0.18 - i * 0.035);
      const hit = surface(body, [side * (b.max[0] + 0.02), y, z], [-side, 0, 0], -unitScale * 0.001);
      if (hit) path.push(hit.point);
    }
    if (path.length > 2) stroke(m.coatShade, path, unitScale * 0.0045, 4);
  }

  // Fine tendons on the outer lower legs follow their original rounded forms.
  const lowerLegs = ids.hooves.map((hoof) => Math.max(0, hoof - (ids.hooves[0] === 3 && ids.hooves[1] === 6 ? 1 : 1)));
  for (const id of lowerLegs) {
    const leg = parts[id], lb = leg.box, side = Math.sign(lb.center[0]) || 1, path = [];
    for (let i = 0; i < 3; i++) {
      const y = lb.min[1] + lb.size[1] * (0.18 + i * 0.07), z = lb.center[2] + lb.size[2] * 0.12;
      const hit = surface(leg, [lb.center[0] + side * (lb.size[0] * 0.52 + 0.01), y, z], [-side, 0, 0], -unitScale * 0.0007);
      if (hit) path.push(hit.point);
    }
    if (path.length > 2) stroke(m.coatShade, path, unitScale * 0.003, 4);
  }
}

function addHoofDetails(parts, m, ids, unitScale) {
  for (const id of ids.hooves) {
    const hoof = parts[id], b = hoof.box, path = [];
    // A narrow split on the forward face reads as a natural cloven hoof seam.
    for (let i = 0; i < 5; i++) {
      const y = b.min[1] + b.size[1] * (0.15 + i * 0.16);
      const hit = surface(hoof, [b.center[0], y, b.max[2] + 0.012], [0, 0, -1], 0.0002);
      if (hit) path.push(hit.point);
    }
    if (path.length > 2) stroke(m.hoofShade, path, Math.min(b.size[0] * 0.018, unitScale * 0.0038), 4);
  }
}

function addEarDetails(parts, source, m, ids, unitScale) {
  for (const [, innerId] of ids.ears) {
    const inner = parts[innerId], b = inner.box, path = [];
    for (let i = 0; i < 4; i++) {
      const y = b.min[1] + b.size[1] * (0.18 + i * 0.19);
      const x = b.center[0] + b.size[0] * (i / 3 - 0.5) * 0.08;
      const hit = surface(inner, [x, y, b.max[2] + 0.008], [0, 0, -1], 0.00015);
      if (hit) path.push(hit.point);
    }
    if (path.length > 2) stroke(m.earShade, path, Math.min(b.size[0] * 0.025, unitScale * 0.0028), 4);
  }
}

function addHornRings(parts, m, ids, unitScale) {
  for (const id of ids.horns || []) {
    const horn = parts[id], b = horn.box, path = [], y = b.min[1] + b.size[1] * 0.24;
    for (let i = 0; i <= 8; i++) {
      const a = i / 8 * Math.PI * 2, direction = [Math.cos(a), 0, Math.sin(a)];
      const origin = [b.center[0] + direction[0] * Math.max(b.size[0], b.size[2]), y,
        b.center[2] + direction[2] * Math.max(b.size[0], b.size[2])];
      const hit = surface(horn, origin, mul(direction, -1), -unitScale * 0.0004);
      if (hit) path.push(hit.point);
    }
    if (path.length > 5) stroke(m.hornShade, path, unitScale * 0.003, 4);
  }
}

function addManeDetails(parts, m, ids, unitScale) {
  if (ids.mane === undefined) return;
  const mane = parts[ids.mane], b = mane.box;
  for (const side of [-1, 1]) for (let line = 0; line < 2; line++) {
    const path = [];
    for (let i = 0; i < 4; i++) {
      const y = b.center[1] + b.size[1] * (0.23 - line * 0.34 - i * 0.045);
      const z = b.center[2] + b.size[2] * ((line - 0.5) * 0.18 + i * 0.055);
      const hit = surface(mane, [side * (b.max[0] + 0.02), y, z], [-side, 0, 0], -unitScale * 0.001);
      if (hit) path.push(hit.point);
    }
    if (path.length > 2) stroke(m.maneShade, path, Math.max(0.0025, unitScale * 0.004), 4);
  }
}

export default async function make(row) {
  if (!MEMBERS.has(row.short)) throw Error('Not a prp247 farm animal: ' + row.short);
  const source = readOriginal(row.short), ids = setup(row.short), materials = [], byColor = new Map(), parts = [];
  const cattleCoat = row.short.includes('cattle');
  const materialFor = (component, gain = 1, name = 'source') => {
    const color = component.base.map((v) => Math.max(0, Math.min(1, v * gain)));
    const key = color.map((v) => v.toFixed(6)).join(',');
    if (!byColor.has(key)) {
      byColor.set(key, materials.length);
      materials.push({ name: `${row.short} ${name} ${key}`, color: [...color, 1] });
    }
    return byColor.get(key);
  };

  const atlasMaterial = cattleCoat ? materials.push({ name: `${row.short} original patch atlas`, color: [1, 1, 1, 1], texture: 0 }) - 1 : null;

  const coat = materialFor(source.components[0], 1, 'original coat');
  const hoof = materialFor(source.components[ids.hooves[0]], 1, 'original hoof');
  const face = materialFor(source.components[ids.muzzle], 1, 'original face');
  const earSource = ids.ears.length ? source.components[ids.ears[0][1]] : source.components[ids.face[0]];
  const ear = materialFor(earSource, 1, 'original ear');
  const hornSource = source.components[ids.horns?.[0] ?? ids.muzzle];
  const horn = materialFor(hornSource, 1, 'original horn');
  const m = {
    coat, hoof, face, ear, horn,
    coatShade: materialFor(source.components[0], 0.88, 'coat grooves'),
    faceShade: materialFor(source.components[ids.muzzle], 0.72, 'muzzle and lid seams'),
    hoofShade: materialFor(source.components[ids.hooves[0]], 0.60, 'hoof clefts'),
    earShade: materialFor(earSource, 0.78, 'ear folds'),
    hornShade: materialFor(hornSource, 0.84, 'horn growth rings'),
    maneShade: ids.mane === undefined ? coat : materialFor(source.components[ids.mane], 0.78, 'mane channels'),
  };

  const smooth = new Set([0, ...ids.face]);
  if (ids.tail !== undefined) smooth.add(ids.tail);
  if (ids.mane !== undefined) smooth.add(ids.mane);
  const componentParts = [];
  for (const component of source.components) {
    const isPatchAtlas = cattleCoat && component.index === 0;
    const refined = refineComponent(component, materialFor(component), smooth.has(component.index) ? 1 : 0,
      1, isPatchAtlas ? null : (color) => materialFor({ base: color }, 1, 'original coat marking'));
    const group = Array.isArray(refined) ? refined : [refined];
    if (isPatchAtlas) {
      group[0].material = atlasMaterial;
      setCoatAtlasUvs(group[0], component);
    }
    componentParts[component.index] = group;
    parts[component.index] = group[0];
  }

  const unitScale = Math.min(row.w, row.d, row.h);
  addFaceDetails(parts, source, m, ids, unitScale);
  addCoatDetails(parts, m, ids, unitScale);
  addHoofDetails(parts, m, ids, unitScale);
  addEarDetails(parts, source, m, ids, unitScale);
  addHornRings(parts, m, ids, unitScale);
  addManeDetails(parts, m, ids, unitScale);

  const scale = fitCatalog(row);
  if (scale.some((v) => Math.abs(v - 1) > 0.03)) throw Error(`Added detail changed ${row.short} silhouette: ${scale.join(',')}`);
  for (let i = 0; i < source.components.length; i++) {
    const actual = bounds(componentParts[i].flatMap((part) => part.positions)), expected = source.components[i].box;
    if (actual.size.some((v, k) => Math.abs(actual.size[k] / expected.size[k] - 1) > 0.03)) {
      throw Error(`Source component ${i} changed bounds in ${row.short}`);
    }
  }
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short} exceeds 6000 points: ${points}`);
  const textures = cattleCoat ? [await coatAtlas(source.components[0])] : [];
  return { materials, textures, bake: { strength: 0.30, far: 0.13, rays: 24 } };
}
