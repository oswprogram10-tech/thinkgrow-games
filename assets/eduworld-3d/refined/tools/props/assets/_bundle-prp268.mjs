import { roundedBox, box, cylinder, decal, transform, texture, noise, fbm } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture } from '../../style.mjs';
import { readOriginal, originalBox, orient, point, fitCatalog, srgb, linear } from './_bundle-prp268-original.mjs';
import { chalkAtlas, whiteAtlas, noticeAtlas, labelsAtlas } from './_bundle-prp268-art.mjs';

const M = { wood: 0, face: 1, tray: 2, metal: 3, rubber: 4, ink: 5, sky: 6, blush: 7, butter: 8, art: 9, label: 10, chalk: 11, pin: 12 };
const small = { seg: 1, res: 10, uv: 0.6 };
const rb = (mat, x, y, z, w, h, d, r = 0.003) => roundedBox(mat, x, y, z, w, h, d, r, small);
const cyl = (mat, x, y, z, r, length, axis = 'z', seg = 10) => cylinder(mat, x, y, z, r, length, { axis, seg, res: 10 });

function atlas(part, rect, width = 512, height = 512) {
  const [x, y, w, h] = rect, a = x / width, b = y / height, c = (x + w) / width, d = (y + h) / height;
  part.uvs = [a, d, c, d, c, b, a, b];
  return part;
}

function faceArt(source, rect, inset = 0.008) {
  const [w, h, d] = source.size;
  return orient(atlas(decal(M.art, 0, 0, d / 2 + 0.0006, w - inset * 2, h - inset * 2, '+z'), rect), source);
}

function label(x, y, z, w, h, index, facing = '+z') {
  return atlas(decal(M.label, x, y, z, w, h, facing), [(index % 2) * 256, Math.floor(index / 2) * 85, 256, 80], 512, 256);
}

function screw(x, y, z, facing = '+z', mat = M.metal, size = 0.007) {
  const head = cyl(mat, x, y, z, size, 0.0025, 'z', 8);
  const slot = box(M.ink, x, y, z + (facing === '-z' ? -1 : 1) * 0.0016, size * 0.95, 0.0012, 0.0006);
  return [head, slot];
}

function tray(source, mat = M.tray) {
  const [w, h, d] = source.size;
  const local = (x, y, z, a, b, c) => orient(rb(mat, x, y, z, a, b, c, 0.003), source);
  local(0, -h / 2 + 0.007, 0, w, 0.014, d);
  local(0, -0.002, d / 2 - 0.006, w, h - 0.004, 0.012);
  local(0, -0.002, -d / 2 + 0.005, w, h - 0.004, 0.01);
  for (const s of [-1, 1]) local(s * (w / 2 - 0.006), -0.002, 0, 0.012, h - 0.004, d - 0.014);
}

function eraser(x, y, z, w = 0.16) {
  rb(M.rubber, x, y + 0.004, z, w - 0.008, 0.008, 0.064, 0.003);
  rb(M.metal, x, y + 0.024, z, w, 0.032, 0.07, 0.007);
  for (const s of [-1, 1]) rb(M.rubber, x + s * w * 0.31, y + 0.041, z, 0.005, 0.002, 0.044, 0.0008);
}

function chalks(y, z, spacing = 0.22) {
  [-1, 0, 1].forEach((s, i) => {
    const p = cyl(M.chalk, s * spacing, y, z, 0.007, 0.105 - i * 0.013, 'x', 8);
    transform(p, { rotY: i === 1 ? 3 : -2, about: [s * spacing, y, z] });
    rb(M.chalk, s * spacing + 0.025, y + 0.007, z, 0.004, 0.001, 0.006, 0.0003);
  });
}

function markers(source, count = 3) {
  const y = source.center[1] + 0.001;
  for (let i = 0; i < count; i++) {
    const x = -0.30 + i * 0.17, z = source.center[2] + 0.005, cap = [M.ink, M.sky, M.blush][i];
    cyl(M.chalk, x, y, z, 0.008, 0.12, 'x', 8);
    cyl(cap, x + 0.061, y, z, 0.009, 0.032, 'x', 8);
    box(cap, x + 0.064, y + 0.007, z, 0.025, 0.004, 0.004);
  }
}

function rearDetails(source, isWall = false) {
  const [w, h, d] = source.size, back = source.center[2] - d / 2;
  for (const s of [-1, 1]) {
    const x = source.center[0] + s * (w / 2 - 0.13), y = source.center[1] + h / 2 - 0.12;
    rb(M.metal, x, y, back - 0.0008, 0.055, 0.075, 0.002, 0.003);
    screw(x, y - 0.018, back - 0.0026, '-z');
    if (isWall) cyl(M.rubber, x, y + 0.014, back - 0.002, 0.008, 0.003, 'z', 8);
  }
  label(source.center[0], source.center[1] - h / 2 + 0.09, back - 0.0007, 0.20, 0.063, 4, '-z');
  // Subtle joins in the original tan backing, without turning it into another material.
  for (const s of [-1, 1]) box(M.wood, s * w * 0.29, source.center[1], back - 0.0005, 0.002, h - 0.1, 0.001);
}

function frontFrameScrews(source) {
  const [w, h, d] = source.size;
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const p = point(source, x * (w / 2 - 0.021), y * (h / 2 - 0.021), d / 2 + 0.001);
    screw(...p, '+z', M.pin, 0.0045);
  }
}

function wallChalk(o) {
  const [back, face, shelf] = o.body;
  originalBox(M.wood, back, 0.009, 2);
  originalBox(M.face, face, 0.004);
  faceArt(face, [0, 0, 512, 256]);
  tray(shelf);
  chalks(0.049, 0.03625);
  eraser(0.60, 0.026, 0.03625);
  frontFrameScrews(back);
  label(-0.61, 0.018, 0.0869, 0.18, 0.024, 5);
  rearDetails(back, true);
}

function foldingChalk(o) {
  const [back, face, shelf, left, right] = o.body;
  originalBox(M.wood, back, 0.008, 2);
  originalBox(M.face, face, 0.003);
  faceArt(face, [0, 0, 512, 256]);
  tray(shelf);
  [left, right].forEach((wing, i) => {
    originalBox(M.face, wing, 0.006, 2);
    faceArt(wing, [i * 256, 256, 256, 256], 0.013);
    // Each leaf keeps its original green on the rear and on all four edges.
    for (const s of [-1, 1]) {
      const hingeX = i === 0 ? -0.632 : 0.632, hingeY = 0.5 + s * 0.32;
      cyl(M.pin, hingeX, hingeY, -0.089, 0.009, 0.075, 'y', 8);
      for (const dy of [-0.016, 0.016]) {
        screw((i ? -1 : 1) * (wing.size[0] / 2 - 0.019), s * 0.32 + dy, wing.size[2] / 2 + 0.001, '+z', M.pin, 0.0035)
          .forEach(p => orient(p, wing));
      }
    }
    const handle = rb(M.metal, 0, 0, wing.size[2] / 2 + 0.003, 0.022, 0.12, 0.008, 0.003);
    transform(handle, { move: [(i ? 1 : -1) * (wing.size[0] / 2 - 0.036), -0.20, 0] });
    orient(handle, wing);
  });
  chalks(0.049, -0.026, 0.18);
  eraser(0.42, 0.026, -0.022, 0.135);
  frontFrameScrews(back);
  label(0, 0.018, 0.025, 0.20, 0.023, 1);
  rearDetails(back, true);
}

function mobileBoard(o) {
  const [back, face, shelf] = o.body;
  originalBox(M.wood, back, 0.008, 2);
  originalBox(M.face, face, 0.004);
  faceArt(face, [0, 0, 512, 256]);
  tray(shelf);
  o.body.slice(3).forEach(p => originalBox(M.metal, p, 0.007));
  for (const s of [-1, 1]) {
    const x = s * 0.75;
    for (const z of [-0.26, 0.26]) {
      cylinder(M.rubber, x, 0.04, z, 0.04, 0.032, { axis: 'x', seg: 12, res: 10, bevel: 0.002 });
      cyl(M.metal, x, 0.084, z, 0.0095, 0.084, 'y', 8);
      cyl(M.metal, x + s * 0.017, 0.04, z, 0.015, 0.004, 'x', 8);
      rb(M.metal, x, 0.080, z + 0.015, 0.039, 0.016, 0.035, 0.004);
      if (z > 0) rb(M.rubber, x, 0.10, z + 0.026, 0.038, 0.009, 0.045, 0.003);
    }
    // Pivot bosses, locking knobs and a retaining collar touch the original uprights.
    cyl(M.metal, x, 1.178, 0, 0.027, 0.062, 'x', 10);
    cyl(M.rubber, x + s * 0.029, 1.178, 0, 0.024, 0.012, 'x', 10);
    rb(M.metal, x, 0.52, 0, 0.048, 0.027, 0.048, 0.004);
    screw(x, 0.52, 0.026, '+z', M.metal, 0.005);
    for (const z of [-0.29, 0.29]) {
      cyl(M.metal, x, 0.117, z, 0.004, 0.003, 'y', 8);
      box(M.ink, x, 0.1187, z, 0.004, 0.0006, 0.001);
    }
  }
  markers(shelf);
  eraser(0.47, shelf.center[1] - 0.008, shelf.center[2], 0.14);
  for (let i = 0; i < 3; i++) cyl([M.sky, M.blush, M.butter][i], 0.49 + i * 0.055, 1.53, 0.059, 0.014, 0.009, 'z', 10);
  frontFrameScrews(back);
  label(0.49, 0.723, 0.141, 0.22, 0.027, 2);
  rearDetails(back);
}

function easelBoard(o) {
  const [back, face, shelf, lip] = o.body;
  originalBox(M.wood, back, 0.007, 2);
  originalBox(M.face, face, 0.004);
  orient(atlas(decal(M.art, 0, 0, face.size[2] / 2 + 0.0006, 0.63, 0.69, '+z'), [0, 256, 256, 256]), face);
  tray(shelf);
  originalBox(M.wood, lip, 0.006);
  o.legs.forEach(p => originalBox(M.wood, p, 0.004));
  for (const leg of o.legs.slice(0, 2)) for (const y of [1.13, 0.78]) {
    const major = leg.size.indexOf(Math.max(...leg.size)), longAxis = leg.axes[major];
    const along = (y - leg.center[1]) / longAxis[1];
    const center = leg.center.map((v, k) => v + longAxis[k] * along);
    const exit = Math.min(...leg.axes.map((axis, k) => {
      if (Math.abs(axis[2]) < 1e-8) return Infinity;
      const local = k === major ? along : 0;
      return ((axis[2] > 0 ? 1 : -1) * leg.size[k] / 2 - local) / axis[2];
    }).filter(v => v > 0));
    screw(center[0], y, center[2] + exit + 0.001, '+z', M.pin, y > 1 ? 0.006 : 0.005);
  }
  // Two small spring clips on the original wooden top frame.
  for (const x of [-0.48, 0.48]) {
    rb(M.metal, x, 1.501, 0.145, 0.036, 0.031, 0.01, 0.003);
    cyl(M.pin, x, 1.505, 0.152, 0.004, 0.027, 'x', 8);
  }
  markers(shelf, 2);
  eraser(0.31, 0.689, 0.193, 0.12);
  const backZ = back.center[2] - back.size[2] / 2;
  rb(M.metal, 0, 1.42, backZ - 0.002, 0.065, 0.09, 0.005, 0.004);
  for (const y of [1.395, 1.446]) screw(0, y, backZ - 0.005, '-z', M.pin, 0.005);
  // A narrow stay fixes the rear leg at its original spread, rather than adding a fourth leg.
  const rear = o.legs[2].center, front = [0, 0.84, backZ + 0.01];
  const midpoint = rear.map((v, k) => (v + front[k]) / 2), dy = front[1] - rear[1], dz = front[2] - rear[2];
  const stay = rb(M.pin, ...midpoint, 0.014, 0.012, Math.hypot(dy, dz), 0.003);
  transform(stay, { rotX: -Math.atan2(dy, dz) * 180 / Math.PI, about: midpoint });
  frontFrameScrews(back);
  label(0, 0.684, 0.2603, 0.20, 0.028, 3);
  label(0.24, 0.84, backZ - 0.0008, 0.20, 0.063, 4, '-z');
}

function corkBoard(o) {
  const [back, face, shelf, first, second] = o.body;
  originalBox(M.wood, back, 0.008, 2);
  originalBox(M.face, face, 0.003);
  tray(shelf);
  [first, second].forEach((paper, i) => {
    // Keep both original paper rectangles and their ivory; a backing connects them to the cork.
    const mounted = { ...paper, center: [paper.center[0], paper.center[1], 0.01075], size: [paper.size[0], paper.size[1], 0.019] };
    originalBox(M.tray, mounted, 0.002);
    const printed = decal(M.art, paper.center[0], paper.center[1], 0.0209, paper.size[0] - 0.005, paper.size[1] - 0.005, '+z');
    atlas(printed, [i * 256, 0, 256, 256], 512, 256);
    cyl(M.pin, paper.center[0], paper.center[1] + 0.1275, 0.0255, 0.0115, 0.017, 'z', 10);
    cyl(M.pin, paper.center[0], paper.center[1] + 0.1275, 0.035, 0.005, 0.006, 'z', 8);
    // A lifted lower corner and a tiny fold remain the same ivory as the paper.
    const fold = box(M.tray, paper.center[0] + paper.size[0] / 2 - 0.013, paper.center[1] - paper.size[1] / 2 + 0.014, 0.0215, 0.023, 0.026, 0.001);
    transform(fold, { rotY: -10, about: [paper.center[0] + paper.size[0] / 2 - 0.025, paper.center[1] - paper.size[1] / 2 + 0.014, 0.0215] });
  });
  // Spare pins in a shallow tray well, rather than more notices that change the original layout.
  rb(M.wood, -0.54, 0.020, 0.029, 0.13, 0.012, 0.055, 0.004);
  for (let i = 0; i < 3; i++) cyl(M.pin, -0.58 + i * 0.035, 0.035, 0.029, 0.007, 0.018, 'y', 8);
  label(0, 1.074, -0.019, 0.27, 0.026, 0);
  frontFrameScrews(back);
  rearDetails(back, true);
}

export default async function make(row) {
  const original = readOriginal(row.short), type = Number(row.short.match(/teachingboard-(\d+)/)[1]);
  const wood = original.body[0].color, face = original.body[1].color, ivory = original.body[2].color;
  const steel = type === 1 ? original.primitives[1].colors[216] : type === 3 ? original.body[3].color : linear(PALETTE.steel);
  const wheel = type === 3 ? original.primitives[1].colors[0] : steel.map((v, i) => i === 3 ? 1 : v * 0.69);
  const pin = type === 4 ? original.primitives[1].colors[0] : linear(PALETTE.brass);
  const textures = [
    await woodTexture({ base: srgb(wood), grain: WOODS.oak.grain * 0.55 }, { size: 256, seed: 268, marks: true }),
    type === 4 ? await texture(256, (u, v) => {
      const coarse = fbm(u, v, 64, 268, 2), fleck = noise(u, v, 128, 112);
      const shade = 1 + (coarse - 0.5) * 0.06 + (fleck - 0.5) * 0.09 - (fleck > 0.88 ? 0.035 : 0);
      return srgb(face).map(v => v * shade);
    }) : await paintTexture(srgb(face), { size: 128, seed: 268, chips: 1 }),
    await metalTexture(srgb(steel), { size: 128, seed: 268 }),
    type === 1 || type === 5 ? await chalkAtlas(face) : type === 4 ? await noticeAtlas(ivory) : await whiteAtlas(face),
    await labelsAtlas(),
  ];
  const materials = [
    { name: 'Original warm tan wood · fine oak grain', texture: 0 },
    { name: type === 4 ? 'Original warm cork · fine flecks' : 'Original board surface colour', texture: 1 },
    { name: 'Original ivory tray and paper', color: ivory },
    { name: 'Original blue grey hardware', texture: 2 },
    { name: 'Original dark wheel rubber and eraser felt', color: wheel },
    { name: 'Fine blue ink and screw slots', color: linear(PALETTE.navy) },
    { name: 'Sky marker caps and magnets', color: linear(PALETTE.sky) },
    { name: 'Blush marker caps and magnets', color: linear(PALETTE.blush) },
    { name: 'Butter chalk and magnet', color: linear(PALETTE.butter) },
    { name: 'Korean classroom writing and original ivory notices', texture: 3 },
    { name: 'Shared handling and inventory labels', texture: 4 },
    { name: 'Original ivory chalk and marker barrels', color: ivory },
    { name: 'Original brass pins and small hinge fittings', color: pin },
  ];
  if (type === 1) wallChalk(original);
  else if (type === 5) foldingChalk(original);
  else if (type === 3) mobileBoard(original);
  else if (type === 6) easelBoard(original);
  else if (type === 4) corkBoard(original);
  else throw Error('Unexpected teaching board variant');
  fitCatalog(row);
  return { materials, textures, bake: { strength: 0.12 } };
}
