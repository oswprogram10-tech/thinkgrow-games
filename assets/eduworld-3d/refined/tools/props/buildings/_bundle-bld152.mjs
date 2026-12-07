// Airport fire stations and ground-equipment sheds, A/B variants. Measured
// source shells retain open bays, exact roof forms, entrance offsets and wings.
import { box, cylinder } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures, label } from './_bundle-bld152-art.mjs';
import { dimensions, wall, framedWindow, gableRoof, barrelRoof, drainpipe, compactGeometry, roofSeams } from './_bundle-bld152-geometry.mjs';
import { frontDoor, rearDoor, streetLife, utilities, interior, officeInterior, finalDetails } from './_bundle-bld152-details.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (color) => [...color.map((v) => {
  v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
}), 1];

function materialsFor(s) {
  const materials = [], M = {};
  const add = (key, color, extra = {}) => { M[key] = materials.length; materials.push({ name: key, color: linear(color), ...extra }); };
  const accent = s.fire ? (s.expanded ? P.teal : mix(P.clay, P.blush, 0.25)) : (s.expanded ? P.navy : P.teal);
  const secondary = s.expanded ? (s.fire ? P.peach : P.butter) : (s.fire ? P.butter : P.mint);
  add('wall', s.expanded ? mix(P.cream, s.fire ? P.butter : P.peach, 0.28) : P.cream);
  add('inner', P.ivory);
  add('gable', s.expanded ? mix(P.cream, P.butter, 0.18) : P.cream);
  add('trim', P.ivory);
  add('sand', P.sand);
  add('accent', accent);
  add('secondary', secondary);
  add('roof', P.navy);
  // Source roof colours were already linear vertex colours, with metallic=0.
  materials[M.roof].color = s.expanded ? [0.1221, 0.195, 0.209, 1] : [0.1221, 0.1779, 0.2016, 1];
  add('roofEdge', mix(P.navy, P.teal, s.expanded ? 0.35 : 0.18));
  add('seam', mix(P.navy, P.steel, 0.24));
  add('door', s.expanded ? mix(P.navy, P.charcoal, 0.24) : mix(P.teal, P.navy, s.fire ? 0.42 : 0.65));
  add('glass', P.teal);
  materials[M.glass].color = [0.3467040658, 0.6239603758, 0.5583403707, 1];
  add('steel', mix(P.steel, P.navy, 0.30));
  add('dark', P.charcoal);
  add('rubber', P.charcoal.map((v) => v * 0.65));
  add('brass', P.brass);
  add('light', P.butter);
  add('sky', P.sky);
  add('blue', P.navy);
  add('engine', s.fire ? (s.expanded ? P.butter : mix(P.clay, P.blush, 0.17)) : (s.expanded ? P.butter : P.teal));
  add('engine2', s.fire ? (s.expanded ? P.teal : P.clay) : (s.expanded ? P.teal : P.clay));
  add('clay', s.expanded ? P.peach : P.clay);
  add('leaf', P.sage);
  add('leaf2', P.mint);
  add('wood', [255, 255, 255], { texture: 1 });
  add('floor', [255, 255, 255], { texture: 2 });
  add('sign', [255, 255, 255], { texture: 0 });
  return { M, materials };
}

function coreShell(M, s) {
  const depth = s.front - s.back, cz = (s.front + s.back) / 2;
  box(M.floor, s.cx, 0.09, cz, s.bodyW, 0.18, depth, { uv: 1.6 });

  const rearWindows = [s.cx - s.bodyW * 0.27, s.cx + s.bodyW * 0.27]
    .map((u) => ({ u, y: s.expanded ? 2.64 : 2.22, w: s.fire ? 0.88 : 1.28, h: 0.62 }));
  wall(M, M.wall, '-z', s.rear, s.left, s.right, 0.18, s.top, 0.15,
    [...rearWindows, { u: s.cx, y: 0.98, w: 0.62, h: 1.60 }]);
  for (const h of rearWindows) framedWindow(M, '-z', s.rear, h.u, h.y, h.w, h.h, false);
  rearDoor(M, s);

  const zs = [s.back + depth * 0.27, s.back + depth * 0.67];
  for (const side of [-1, 1]) {
    const plane = side < 0 ? s.left : s.right;
    const facing = side < 0 ? '-x' : '+x';
    const holes = (s.expanded && side > 0) ? [] : zs.map((u) => ({ u, y: s.expanded ? 2.65 : 2.18, w: s.fire ? 0.94 : 1.18, h: 0.62 }));
    if (s.expanded && side > 0) {
      // The original annex's left-side windows face into the bay through the
      // shared wall. Preserve their openings as well as their external twins.
      const wingDepth = 2 * s.entrance.z - 0.21;
      for (const k of [-1, 1]) holes.push({ u: -0.045 + k * wingDepth * 0.27, y: 1.145, w: 0.60, h: 0.70 });
    }
    wall(M, M.wall, facing, plane, s.back, s.front, 0.18, s.top, 0.16, holes);
    if (!(s.expanded && side > 0)) for (const h of holes) framedWindow(M, facing, plane, h.u, h.y, h.w, h.h);
    box(M.accent, plane + side * 0.012, 0.34, cz, 0.024, 0.30, depth);
    box(M.secondary, plane + side * 0.026, 0.53, cz, 0.018, 0.045, depth);
  }
  for (const [a, b] of [[s.left, s.cx - 0.43], [s.cx + 0.43, s.right]]) {
    box(M.accent, (a + b) / 2, 0.34, s.rear - 0.013, b - a, 0.30, 0.024);
    box(M.secondary, (a + b) / 2, 0.53, s.rear - 0.025, b - a, 0.045, 0.018);
  }

  const cell = s.bodyW / s.bays;
  for (let i = 0; i <= s.bays; i++) {
    const x = s.left + i * cell;
    // Original 140 mm posts, not enlarged facade piers.
    box(M.trim, x, (0.18 + s.top) / 2, s.front - 0.07, 0.14, s.top - 0.18, 0.14);
    box(M.steel, x, 0.199, s.front - 0.07, 0.18, 0.038, 0.18);
  }
  box(M.wall, s.cx, s.top - 0.105, s.front - 0.050, s.bodyW, 0.45, 0.15);
  for (let i = 0; i < s.bays; i++) {
    const x = s.left + (i + 0.5) * cell;
    for (let k = 0; k < 3; k++) box(M.roofEdge, x, s.top - 0.395 + k * 0.12, s.front + 0.03, cell - 0.25, 0.07, 0.07);
    box(M.accent, x, s.top - 0.47, s.front + 0.075, 0.31, 0.30, 0.045);
    label(M, [i * 64, 392, 64, 56], x, s.top - 0.47, s.front + 0.103, 0.27, 0.25);
  }

  if (!s.expanded) {
    wall(M, M.wall, '+z', s.front + 0.05, s.entrance.x - 0.53, s.entrance.x + 0.53, 0.18, 2.88, 0.18,
      [{ u: s.entrance.x, y: 0.98, w: 0.65, h: 1.60 }]);
  }
  const signW = s.fire ? 2.76 : 3.70, signY = s.top + 0.025;
  box(M.accent, s.cx, signY, s.front + 0.13, signW, 0.75, 0.09);
  label(M, [0, s.atlas * 96, 512, 90], s.cx, signY, s.front + 0.181, signW - 0.055, 0.69);
  // Two fixed sign lamps attach to the fascia rather than hovering above it.
  for (const dx of [-signW * 0.35, signW * 0.35]) {
    box(M.steel, s.cx + dx, signY + 0.29, s.front + 0.185, 0.035, 0.035, 0.11);
    box(M.dark, s.cx + dx, signY + 0.26, s.front + 0.205, 0.16, 0.065, 0.05);
    box(M.light, s.cx + dx, signY + 0.218, s.front + 0.205, 0.12, 0.018, 0.04);
  }
}

function officeWing(M, s) {
  const { x: x, z: ez } = s.entrance;
  const left = x - 0.70, right = x + 0.70, back = -ez + 0.06, front = ez - 0.15;
  const depth = front - back, cz = (front + back) / 2;
  box(M.floor, x, 0.10, -0.045, 1.55, 0.16, 2 * ez - 0.06);
  const sideWindows = [-1, 1].map((k) => ({ u: -0.045 + k * depth * 0.27, y: 1.145, w: 0.60, h: 0.70 }));
  for (const [facing, plane] of [['-x', left], ['+x', right]]) {
    wall(M, M.wall, facing, plane, back, front, 0.18, 2.38, 0.10, sideWindows);
    for (const h of sideWindows) framedWindow(M, facing, plane, h.u, h.y, h.w, h.h);
  }
  const rearWindows = [-0.35, 0.35].map((dx) => ({ u: x + dx, y: 1.22, w: 0.266, h: 0.65 }));
  wall(M, M.wall, '-z', back, left + 0.10, right - 0.10, 0.18, 2.38, 0.10, rearWindows);
  for (const h of rearWindows) framedWindow(M, '-z', back, h.u, h.y, h.w, h.h);
  wall(M, M.wall, '+z', front, left + 0.10, right - 0.10, 0.18, 2.38, 0.10,
    [{ u: x, y: 0.88, w: 0.42, h: 1.40 }]);
  for (const side of [-1, 1]) {
    box(M.accent, x + side * 0.711, 0.34, cz, 0.024, 0.30, depth);
    box(M.secondary, x + side * 0.724, 0.53, cz, 0.018, 0.045, depth);
  }
  for (const [a, b] of [[left, x - 0.29], [x + 0.29, right]]) box(M.accent, (a + b) / 2, 0.34, front + 0.013, b - a, 0.30, 0.024);
  // Original flat roof deck and its four narrow raised parapets.
  box(M.roof, x, 2.445, -0.045, 1.80, 0.13, 2 * ez + 0.19);
  for (const side of [-1, 1]) box(M.wall, x + side * 0.90, 2.52, -0.045, 0.10, 0.28, 2 * ez + 0.19);
  for (const z of [-ez - 0.14, ez + 0.05]) box(M.wall, x, 2.52, z, 1.80, 0.28, 0.10);
  officeInterior(M, s);
}

export default async function make(row) {
  const short = row.short || row.id?.replace(/^model:ew3d-/, '') || '';
  const match = short.match(/t11-(06|07)-([ab])-v1$/);
  if (!match) throw new Error(`Unexpected bld152 building: ${short}`);
  if (!row.entrance || row.entrance.nx !== 0 || row.entrance.nz !== 1) throw new Error(`Unexpected entrance: ${short}`);
  const expanded = match[2] === 'b', fire = match[1] === '06';
  const s = { ...dimensions(row, expanded, fire), atlas: (fire ? 0 : 2) + (expanded ? 1 : 0) };
  const { M, materials } = materialsFor(s), textures = await bundleTextures();
  coreShell(M, s);
  if (expanded) officeWing(M, s);
  const roofAt = expanded ? barrelRoof(M, s) : gableRoof(M, s);
  roofSeams(M, s, roofAt);
  frontDoor(M, s);
  interior(M, s, roofAt);
  finalDetails(M, s);
  utilities(M, s, roofAt);
  streetLife(M, s);
  for (const x of [s.left + 0.075, s.right - 0.075]) drainpipe(M, x, s.rear - 0.045, s.top - 0.06, s.roofBack + 0.025);
  // B's office downpipe fits under the outer parapet without increasing width.
  if (expanded) {
    const px = s.entrance.x + 0.77, pz = -s.entrance.z + 0.015;
    cylinder(M.roofEdge, px, 1.38, pz, 0.024, 2.32, { seg: 8, res: 12 });
    box(M.roofEdge, px - 0.03, 2.52, pz, 0.08, 0.05, 0.06);
  }
  compactGeometry();
  return { materials, textures, bake: { strength: 0.15 } };
}
