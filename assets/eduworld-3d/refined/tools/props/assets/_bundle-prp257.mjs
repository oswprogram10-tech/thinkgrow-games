// Forest and riverside small mammals. Each animal is refined from its own source
// GLB so its stance, separate forms, colour patches, and defining tail/spines remain.
import { allParts } from '../../kit.mjs';
import { bounds, readOriginal } from './_bundle-prp257-source.mjs';
import { fitCatalog, sourceColourParts, sourcePart, stroke, surface } from './_bundle-prp257-geometry.mjs';

const rgba = (c) => [...c, 1];
const SPECIES = {
  hedgehog: { smooth: [0, 13, 14, 15, 21], body: 0, face: 14, muzzle: 15, ears: [], tail: 21, paws: [3, 6, 9, 12], eyes: [16, 17, 18], quills: true },
  'raccoon-dog': { smooth: [0, 2, 8, 14, 20, 25, 26, 27, 33], body: 0, face: 26, muzzle: 27, ears: [31, 32], tail: 33, paws: [3, 9, 15, 21], eyes: [29, 30] },
  chipmunk: { smooth: [2, 6, 9, 13, 15, 16, 17, 23], body: 0, face: 16, muzzle: 17, ears: [21, 22], tail: 23, paws: [3, 7, 10, 14], eyes: [19, 20], stripes: true },
  beaver: { smooth: [0, 2, 5, 8, 11, 13, 14, 15], body: 0, face: 14, muzzle: 15, ears: [19, 20], tail: 21, paws: [3, 6, 9, 12], eyes: [17, 18], paddle: true },
  otter: { smooth: [0, 2, 8, 14, 20, 25, 26, 27, 33], body: 0, face: 26, muzzle: 27, ears: [31, 32], tail: 33, paws: [3, 9, 15, 21] },
  badger: { smooth: [0, 2, 8, 14, 20, 25, 27, 33], body: 0, face: 26, muzzle: 27, ears: [31, 32], tail: 33, paws: [3, 9, 15, 21] },
};
const ALLOWED = new Set(Object.keys(SPECIES).map((s) => `a160-${s}-001-v1`));

const midpoint = (a, b) => a.map((v, k) => (v + b[k]) / 2);

function addFurChannels(part, shadow, scale = 1) {
  if (!part) return;
  const b = part.box, radius = Math.max(.00035, Math.min(.00135, b.size[0] * .0065)) * scale;
  for (const side of [-1, 1]) for (let lane = 0; lane < 3; lane++) {
    const path = [];
    for (let j = 0; j < 5; j++) {
      const t = j / 4, z = b.min[2] + b.size[2] * (.27 + lane * .22 + t * .24);
      const y = b.center[1] + b.size[1] * (.20 - t * .30 + (lane - 1) * .055);
      const hit = surface(part, [side * (b.max[0] + b.size[0] * .32), y, z], [-side, 0, 0], .00018);
      if (hit) path.push(hit);
    }
    if (path.length > 2) stroke(shadow, path, radius, 4);
  }
}

function addFaceAccents(parts, source, cfg, shadow, dark, short) {
  const muzzle = parts[cfg.muzzle], face = parts[cfg.face];
  if (!muzzle) return;
  const b = muzzle.box, r = Math.max(.00028, Math.min(.00078, b.size[0] * .018));
  // A gentle mouth curve hugs the original muzzle's +z surface.
  const smile = [];
  for (let i = 0; i < 7; i++) {
    const t = i / 6 - .5, x = b.center[0] + b.size[0] * t * .67;
    const y = b.min[1] + b.size[1] * (.28 + .17 * Math.abs(t));
    const hit = surface(muzzle, [x, y, b.max[2] + b.size[2] * .8], [0, 0, -1], .00018);
    if (hit) smile.push(hit);
  }
  if (smile.length > 3) stroke(dark, smile, r * .7, 4);

  // Whisker roots are short, same-dark-as-the-original-nose marks on the cheeks.
  for (const side of [-1, 1]) for (let row = 0; row < 2; row++) {
    const path = [];
    for (let j = 0; j < 3; j++) {
      const t = j / 2, x = side * b.size[0] * (.23 + .24 * t);
      const y = b.center[1] - b.size[1] * (.02 + row * .18) - t * b.size[1] * .04;
      const hit = surface(muzzle, [x, y, b.max[2] + b.size[2] * .85], [0, 0, -1], .00015);
      if (hit) path.push(hit);
    }
    if (path.length > 1) stroke(dark, path, r * .46, 4);
  }

  // Rounded brow sweeps sit just above the original dark eyes and never cover them.
  const eyeParts = source.components.filter((c) => c.material === 2 && Math.min(...c.base) < .2 && c.box.center[1] > b.center[1]);
  for (const eye of eyeParts) {
    const side = Math.sign(eye.box.center[0]) || (eye.index % 2 ? 1 : -1), path = [];
    for (let j = 0; j < 5; j++) {
      const t = j / 4 - .5, x = eye.box.center[0] + t * eye.box.size[0] * 1.9;
      const y = eye.box.max[1] + eye.box.size[1] * (.42 - .20 * Math.abs(t));
      const hit = surface(face || muzzle, [x, y, (face || muzzle).box.max[2] + .04], [0, 0, -1], .00013);
      if (hit) path.push(hit);
    }
    if (path.length > 2) stroke(shadow, path, Math.max(.00025, Math.min(.0007, eye.box.size[0] * .04)), 4);
  }
}

function addEarAndPawDetails(parts, cfg, shadow) {
  for (const id of cfg.ears || []) {
    const ear = parts[id]; if (!ear) continue;
    const b = ear.box, path = [];
    for (let j = 0; j < 5; j++) {
      const t = .12 + .76 * j / 4, x = b.center[0] - b.size[0] * .11;
      const hit = surface(ear, [x, b.min[1] + b.size[1] * t, b.max[2] + b.size[2] * .8], [0, 0, -1], .00012);
      if (hit) path.push(hit);
    }
    if (path.length > 2) stroke(shadow, path, Math.max(.00022, Math.min(.00055, b.size[0] * .02)), 4);
  }
  for (const id of cfg.paws || []) {
    const paw = parts[id]; if (!paw) continue;
    const b = paw.box, path = [];
    for (let j = 0; j < 5; j++) {
      const x = b.min[0] + b.size[0] * (.15 + .70 * j / 4);
      const hit = surface(paw, [x, b.max[1] + b.size[1] * .7, b.center[2] + b.size[2] * .17], [0, -1, 0], .00008);
      if (hit) path.push(hit);
    }
    if (path.length > 2) stroke(shadow, path, Math.max(.00018, Math.min(.00042, b.size[0] * .008)), 4);
  }
}

function addChipmunkStripes(body, shadow) {
  if (!body) return;
  const b = body.box, radius = Math.max(.00028, Math.min(.00056, b.size[0] * .0045));
  for (const lane of [-1, 0, 1]) {
    const path = [];
    for (let j = 0; j < 5; j++) {
      const t = j / 4, x = b.center[0] + lane * b.size[0] * .18;
      const z = b.center[2] + b.size[2] * (.17 - t * .50);
      const y = b.max[1] + b.size[1] * .42;
      const hit = surface(body, [x, y, z], [0, -1, 0], .00012);
      if (hit) path.push(hit);
    }
    if (path.length > 2) stroke(shadow, path, radius, 4);
  }
}

function addBeaverTailScales(tail, shadow) {
  if (!tail) return;
  const b = tail.box, r = Math.max(.0003, Math.min(.00065, b.size[0] * .0038));
  for (let line = 0; line < 4; line++) {
    const path = [];
    for (let j = 0; j < 5; j++) {
      const t = j / 4, x = b.center[0] + b.size[0] * ((line - 1.5) * .14 + (t - .5) * .15);
      const z = b.min[2] + b.size[2] * (.20 + t * .60);
      const hit = surface(tail, [x, b.max[1] + b.size[1] * .12, z], [0, -1, 0], .0001);
      if (hit) path.push(hit);
    }
    if (path.length > 2) stroke(shadow, path, r, 4);
  }
}

export default async function make(row) {
  if (!ALLOWED.has(row.short)) throw Error('Not in the forest mammal bundle: ' + row.short);
  const species = row.short.slice(5, -7), cfg = SPECIES[species], source = readOriginal(row.short);
  const materials = [], materialByColor = new Map();
  const materialFor = (color, name = 'source coat') => {
    const key = color.map((v) => v.toFixed(6)).join(',');
    if (!materialByColor.has(key)) {
      materialByColor.set(key, materials.length);
      materials.push({ name: `${row.short} ${name}`, color: rgba(color) });
    }
    return materialByColor.get(key);
  };
  const originalMats = source.components.map((c) => materialFor(c.base));
  const parts = [];
  for (const c of source.components) {
    if (c.colorCount > 1) {
      const split = sourceColourParts(c, (color) => materialFor(color, 'original colour patch'));
      parts[c.index] = split.find((p) => p.material === originalMats[c.index]) || split[0];
    } else {
      parts[c.index] = sourcePart(c, originalMats[c.index], cfg.smooth.includes(c.index));
    }
  }

  const coat = source.components[0].base;
  const shadow = materialFor(coat.map((v) => v * .86), 'subtle coat grooves');
  const darkest = source.components.filter((c) => c.material === 2 || c.index >= 16)
    .map((c) => c.base).sort((a, b) => a.reduce((s, v) => s + v, 0) - b.reduce((s, v) => s + v, 0))[0] || coat.map((v) => v * .58);
  const dark = materialFor(darkest, 'original dark face detail');

  addFurChannels(parts[cfg.body], shadow, cfg.quills ? .72 : 1);
  if (!cfg.quills && !cfg.paddle && !cfg.stripes && cfg.tail !== undefined) addFurChannels(parts[cfg.tail], shadow, .72);
  addFaceAccents(parts, source, cfg, shadow, dark, species);
  addEarAndPawDetails(parts, cfg, shadow);
  if (cfg.stripes) addChipmunkStripes(parts[cfg.body], shadow);
  if (cfg.paddle) addBeaverTailScales(parts[cfg.tail], shadow);

  fitCatalog(row);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`Forest mammal point budget exceeded for ${row.short}: ${points}`);
  for (const c of source.components) {
    if (c.colorCount > 1) continue;
    const got = parts[c.index]?.box;
    if (got && got.size.some((v, k) => Math.abs(v / c.box.size[k] - 1) > .03)) throw Error(`Source part bounds changed: ${row.short} component ${c.index}`);
  }
  return { materials, textures: [], bake: { strength: .16, far: .10, rays: 32 } };
}
