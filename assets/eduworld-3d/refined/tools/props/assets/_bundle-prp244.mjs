// Smooth, source-faithful refinement for the rhino and hippo. Every source
// component keeps its own measured bounds and original vertex/material colour.
import { allParts } from '../../kit.mjs';
import { readOriginal } from './_bundle-prp241-source.mjs';
import { refineComponent, surface, stroke, ellipsoid, fitCatalog } from './_bundle-prp241-geometry.mjs';

const MEMBERS = new Set(['a160-rhinoceros-001-v1', 'a160-hippopotamus-001-v1']);
const close = (a, b, epsilon = 1e-6) => Math.abs(a - b) < epsilon;

function sample(part, origin, direction, lift = 0.001) {
  return surface(part, origin, direction, lift)?.point ?? null;
}

function makeCurve(part, points, direction, offset, lift = 0.001) {
  const result = [];
  for (const [a, b] of points) {
    const origin = [0, 1, 2].map((k) => part.box.center[k] + (k === 0 ? a : k === 1 ? b : 0));
    origin[2] = part.box.max[2] + offset;
    const point = sample(part, origin, direction, lift);
    if (point) result.push(point);
  }
  return result;
}

function addFaceDetails(source, parts, mats, species) {
  const head = parts[14], muzzle = parts[15];
  const eyes = source.components.filter((c) => c.material === 2 && c.base[0] < 0.2 && c.box.size[0] > 0.04);
  const coat = mats.byColor.get(source.components[0].base.join(','));
  const muzzleColor = source.components[15].base;
  const crease = mats.detail(muzzleColor.map((v) => v * 0.52), 'Soft muzzle creases');
  const mouthPoints = [];
  for (let i = 0; i <= 8; i++) {
    const t = i / 8 - 0.5, x = t * muzzle.box.size[0] * 0.70;
    const y = -muzzle.box.size[1] * (species === 'hippo' ? 0.23 : 0.18) + Math.abs(t) * muzzle.box.size[1] * 0.06;
    mouthPoints.push([x, y]);
  }
  const mouth = makeCurve(muzzle, mouthPoints, [0, 0, -1], 0.08, 0.0007);
  if (mouth.length > 3) stroke(crease, mouth, muzzle.box.size[1] * 0.019, 5, false);

  // Preserve the original eyes and glints; add small raised upper lids that
  // follow each original eye's position on the cheek.
  for (const eye of eyes) {
    const side = Math.sign(eye.box.center[0]) || 1, center = eye.box.center;
    const path = [];
    for (let i = 0; i <= 6; i++) {
      const t = -1 + 2 * i / 6;
      const y = center[1] + eye.box.size[1] * (0.31 + 0.23 * (1 - t * t));
      const z = center[2] + t * eye.box.size[2] * 0.48;
      const hit = sample(head, [side * (head.box.max[0] + 0.15), y, z], [-side, 0, 0], 0.001);
      if (hit) path.push(hit);
    }
    if (path.length > 3) stroke(coat, path, eye.box.size[0] * 0.035, 5);
  }

  // Two inset nostrils are placed on the front of the soft muzzle, using the
  // very dark source eye/nose tone rather than introducing a new hue.
  const dark = source.components.find((c) => c.base[0] < 0.15 && c.base[1] < 0.18).base;
  const nostrilMat = mats.color(dark, 'Nostril shadow');
  for (const side of [-1, 1]) {
    const x = side * muzzle.box.size[0] * 0.22;
    const y = muzzle.box.center[1] + muzzle.box.size[1] * (species === 'hippo' ? 0.20 : 0.22);
    const hit = sample(muzzle, [x, y, muzzle.box.max[2] + 0.12], [0, 0, -1], 0.0015);
    if (hit) ellipsoid(nostrilMat, hit, [muzzle.box.size[0] * 0.035, muzzle.box.size[1] * 0.038, muzzle.box.size[2] * 0.010], 8, 5);
  }

  // Hippo muzzle whisker pores: paired shallow dots use the original dark
  // facial tone and sit on the front of the existing rounded snout.
  if (species === 'hippo') {
    for (const side of [-1, 1]) for (const [xScale, yScale] of [[0.25, -0.12], [0.34, 0.02]]) {
      const x = side * muzzle.box.size[0] * xScale;
      const y = muzzle.box.center[1] + muzzle.box.size[1] * yScale;
      const hit = sample(muzzle, [x, y, muzzle.box.max[2] + 0.12], [0, 0, -1], 0.0004);
      if (hit) ellipsoid(nostrilMat, hit, [muzzle.box.size[0] * 0.013, muzzle.box.size[1] * 0.020, muzzle.box.size[2] * 0.004], 7, 5);
    }
  }

  // A pair of short cheek folds add soft, animal-like expression without
  // altering the head contour.
  for (const side of [-1, 1]) {
    for (let j = 0; j < 2; j++) {
      const path = [];
      for (let i = 0; i <= 4; i++) {
        const t = i / 4;
        const y = head.box.center[1] - head.box.size[1] * (0.03 + j * 0.12 + t * 0.12);
        const z = head.box.center[2] + head.box.size[2] * (0.25 - t * 0.12);
        const hit = sample(head, [side * (head.box.max[0] + 0.14), y, z], [-side, 0, 0], 0.0006);
        if (hit) path.push(hit);
      }
      if (path.length > 3) stroke(crease, path, head.box.size[1] * 0.009, 4);
    }
  }
}

function addLegAndBodyDetails(parts, mats, species) {
  const coat = parts[0].material;
  const shadow = mats.detail(parts[0].sourceColor.map((v) => v * 0.65), 'Natural skin fold');
  // Short shallow folds at the ankle joints, following each round source leg.
  for (const id of [2, 5, 8, 11]) {
    const leg = parts[id], b = leg.box, y = b.min[1] + b.size[1] * (species === 'hippo' ? 0.20 : 0.18);
    const ring = [];
    for (let i = 0; i <= 10; i++) {
      const a = i / 10 * Math.PI * 2;
      const origin = [b.center[0] + Math.cos(a) * b.size[0] * 1.3, y,
        b.center[2] + Math.sin(a) * b.size[2] * 1.3];
      const hit = surface(leg, origin, [b.center[0] - origin[0], 0, b.center[2] - origin[2]], 0.0005);
      if (hit) ring.push(hit.point);
    }
    if (ring.length > 6) stroke(shadow, ring, Math.min(b.size[0], b.size[2]) * 0.023, 4, false);
  }

  // The shoulder and rump carry fine short crease marks, placed directly on
  // the rounded body surface and kept in the source coat family.
  for (const [id, rows] of [[0, 4], [13, 2]]) {
    const body = parts[id], b = body.box;
    for (const side of [-1, 1]) for (let j = 0; j < rows; j++) {
      const path = [];
      for (let i = 0; i <= 3; i++) {
        const t = i / 3;
        const y = b.center[1] + b.size[1] * (0.13 - j * 0.12 - t * 0.09);
        const z = b.center[2] + b.size[2] * ((j / Math.max(1, rows - 1) - 0.5) * 0.54 + t * 0.05);
        const hit = sample(body, [side * (b.max[0] + 0.12), y, z], [-side, 0, 0], 0.0004);
        if (hit) path.push(hit);
      }
      if (path.length > 2) stroke(shadow, path, b.size[0] * 0.008, 4);
    }
  }

  // A narrow crease and small toe grooves define the broad, rounded feet.
  for (const id of [3, 6, 9, 12]) {
    const foot = parts[id], b = foot.box, path = [];
    for (let i = 0; i <= 5; i++) {
      const x = b.center[0] + b.size[0] * (i / 5 - 0.5) * 0.35;
      const hit = sample(foot, [x, b.center[1], b.max[2] + 0.04], [0, 0, -1], 0.0004);
      if (hit) path.push(hit);
    }
    if (path.length > 3) stroke(shadow, path, b.size[1] * 0.08, 4, false);
  }
}

function addRhinoHornRings(parts, mats) {
  const horn = parts[26], b = horn.box;
  const ringMat = mats.detail(horn.sourceColor.map((v) => v * 0.72), 'Keratin growth ridges');
  for (const t of [0.24, 0.43, 0.62, 0.78]) {
    const y = b.min[1] + b.size[1] * t, ring = [];
    for (let i = 0; i <= 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const origin = [b.center[0] + Math.cos(a) * b.size[0], y, b.center[2] + Math.sin(a) * b.size[2]];
      const direction = [b.center[0] - origin[0], 0, b.center[2] - origin[2]];
      const hit = surface(horn, origin, direction, 0.0003);
      if (hit) ring.push(hit.point);
    }
    if (ring.length > 6) stroke(ringMat, ring, Math.min(b.size[0], b.size[2]) * 0.016, 4, false);
  }
}

export default async function make(row) {
  if (!MEMBERS.has(row.short)) throw Error('Not a prp244 asset: ' + row.short);
  const species = row.short.includes('rhinoceros') ? 'rhino' : 'hippo';
  const source = readOriginal(row.short), materials = [], byColor = new Map();
  const color = (rgb, name = 'Original source colour') => {
    const key = rgb.map((v) => Number(v).toFixed(6)).join(',');
    if (!byColor.has(key)) {
      byColor.set(key, materials.length);
      materials.push({ name: `${name} ${key}`, color: [...rgb, 1] });
    }
    return byColor.get(key);
  };
  const materialFor = (component) => color(component.base, 'Source material');
  const detail = (rgb, name) => color(rgb, name);
  const parts = [];
  for (const component of source.components) {
    const smooth = [0, 13, 14, 15].includes(component.index) ? 1 : 0;
    const part = refineComponent(component, materialFor(component), smooth);
    part.sourceColor = component.base.slice();
    parts.push(part);
  }
  const mats = { materials, byColor, color, detail };
  addFaceDetails(source, parts, mats, species);
  addLegAndBodyDetails(parts, mats, species);
  if (species === 'rhino') addRhinoHornRings(parts, mats);

  const scale = fitCatalog(row);
  if (scale.some((v) => Math.abs(v - 1) > 0.001)) throw Error('Source silhouette is not catalog-sized: ' + scale.join(','));
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp244 point budget exceeded: ${points}`);
  for (let i = 0; i < parts.length; i++) {
    const actual = parts[i].box, expected = source.components[i].box;
    for (let k = 0; k < 3; k++) {
      if (!close(actual.min[k], expected.min[k], 0.002) || !close(actual.max[k], expected.max[k], 0.002)) {
        throw Error(`Source component ${i} bounds changed on axis ${k}`);
      }
    }
  }
  return { materials, textures: [], bake: { strength: 0.16, far: 0.1, rays: 32 } };
}
