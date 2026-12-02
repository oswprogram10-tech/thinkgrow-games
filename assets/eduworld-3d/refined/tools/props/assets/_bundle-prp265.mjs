// Six classroom work tables refined from the original models. Main surfaces,
// frames, panels and drawer colours are sampled from each matching source GLB.
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, labelTexture, woodTexture } from '../../style.mjs';
import { originalDesk, tiltedBox } from './_bundle-prp265-original.mjs';

const rgb = values => [...values.map(value => value / 255), 1];
const MATERIALS = [
  { name: 'Original warm ivory tabletop', color: rgb([206, 194, 166]) },
  { name: 'Original blue-grey frame', color: rgb([93, 116, 122]) },
  { name: 'Original powder-blue drawer faces', color: rgb([118, 151, 163]) },
  { name: 'Original warm drawer cabinet', color: rgb([161, 116, 70]) },
  { name: 'Original olive modesty panel', color: rgb([134, 156, 100]) },
  { name: 'Original rose teacher pedestal', color: rgb([173, 125, 136]) },
  { name: 'Original drafting edge', color: rgb([161, 116, 70]) },
  { name: 'Original drafting surface', color: rgb([171, 139, 88]) },
  { name: 'Brushed hardware', color: rgb(PALETTE.steel) },
  { name: 'Soft rubber feet', color: rgb(PALETTE.charcoal) },
  { name: 'Classroom label', texture: 0 },
  { name: 'Warm accent', color: rgb(PALETTE.butter) },
  { name: 'Original accessible-desk green', color: rgb([101, 147, 128]) },
  { name: 'Classroom notebook blue', color: rgb(PALETTE.sky) },
];
const [TOP, FRAME, BLUE, CABINET, OLIVE, PINK, EDGE, DRAFT, METAL, RUBBER, LABEL, ACCENT, ACCESS_GREEN, NOTEBOOK] = MATERIALS.map((_, i) => i);
const FAST = { seg: 1, res: 0.6, uv: 0.4 };
const SOFT = { seg: 2, res: 0.4, uv: 1 };
const ROUNDED = { seg: 1, res: 0.25, uv: 0.35 };

const rb = (mat, x, y, z, w, h, d, r = 0.006, opts = ROUNDED) => roundedBox(mat, x, y, z, w, h, d, r, opts);
const fastener = (x, y, z, r = 0.005, axis = 'y', material = METAL) =>
  cylinder(material, x, y, z, r, 0.003, { axis, seg: 10, res: 1, bevel: 0.001 });

function topSlab(W, D, H, x = 0, z = 0, material = TOP, thickness = 0.07, radius = 0.018) {
  const topY = H - 0.003;
  rb(material, x, topY - thickness / 2, z, W, thickness, D, radius, SOFT);
  return { topY, bottomY: topY - thickness };
}

function leg(x, z, top, tube = 0.05, { feet = true, collar = true } = {}) {
  const footH = feet ? 0.022 : 0;
  rb(FRAME, x, footH + (top - footH) / 2, z, tube, top - footH, tube, Math.min(0.008, tube * 0.18), FAST);
  if (feet) rb(RUBBER, x, footH / 2, z, tube + 0.01, footH, tube + 0.01, 0.006, FAST);
  if (collar) {
    rb(METAL, x, Math.min(top - 0.045, 0.16), z, tube + 0.004, 0.009, tube + 0.004, 0.003, FAST);
    rb(FRAME, x, top - 0.008, z, tube + 0.012, 0.012, tube + 0.012, 0.003, FAST);
  }
}

function cornerDetails(W, D, H, { insetX = 0.075, insetZ = 0.075, countX = 2, countZ = 2, centerX = 0, centerZ = 0 } = {}) {
  const topY = H - 0.003;
  for (let ix = 0; ix < countX; ix++) {
    const x = centerX + (countX === 1 ? 0 : (ix === 0 ? -1 : 1) * (W / 2 - insetX));
    for (let iz = 0; iz < countZ; iz++) {
      const z = centerZ + (countZ === 1 ? 0 : (iz === 0 ? -1 : 1) * (D / 2 - insetZ));
      // Tiny flush screw heads rise only to the catalog top plane.
      cylinder(METAL, x, topY + 0.0015, z, 0.0055, 0.003, { seg: 10, res: 1, bevel: 0.0008 });
    }
  }
}

function grommet(x, z, topY) {
  cylinder(METAL, x, topY + 0.0008, z, 0.018, 0.0016, { seg: 18, res: 1 });
  cylinder(FRAME, x, topY + 0.0003, z, 0.0105, 0.001, { seg: 16, res: 1 });
}

function pencil(x, z, topY, length = 0.13, color = ACCENT, angle = 0) {
  const part = cylinder(color, x, topY + 0.0005, z, 0.0025, length, { axis: 'x', seg: 8, res: 1 });
  if (angle) transform(part, { rotY: angle, about: [x, topY + 0.0005, z] });
}

function workbook(x, z, topY) {
  rb(NOTEBOOK, x, topY + 0.005, z, 0.16, 0.01, 0.12, 0.004, FAST);
  rb(TOP, x, topY + 0.011, z, 0.145, 0.002, 0.105, 0.001, FAST);
  rb(ACCENT, x - 0.069, topY + 0.012, z, 0.008, 0.002, 0.108, 0.001, FAST);
}

function plaque(x, z, w, h, caption, topY) {
  decal(LABEL, x, topY + 0.0007, z, w, h, 'up');
}

function frontPlaque(x, y, z, w, h, facing = '+z') {
  decal(LABEL, x, y, z, w, h, facing);
}

function labelMaterial(caption) {
  return labelTexture([{ text: caption, size: 34, color: '#4f625d' }], {
    width: 320, height: 100, paper: '#f5efdc', border: '#9e8860', radius: 12, out: [256, 80],
  });
}

function addLegHook(x, y, z, side = 1) {
  const outward = side * 0.025;
  rb(METAL, x + outward * 0.35, y, z, 0.04, 0.012, 0.014, 0.004, FAST);
  rb(METAL, x + outward, y - 0.018, z, 0.012, 0.04, 0.014, 0.004, FAST);
  rb(METAL, x + outward * 1.35, y - 0.038, z, 0.024, 0.012, 0.014, 0.004, FAST);
}

function addCommonTopDetails(W, D, H, caption, { labelX = 0, labelZ = -D / 2 + 0.11, labelW = 0.29, labelH = 0.064, grommetAt = null } = {}) {
  const topY = H - 0.003;
  cornerDetails(W, D, H);
  plaque(labelX, labelZ, labelW, labelH, caption, topY);
  if (grommetAt) grommet(grommetAt[0], grommetAt[1], topY);
}

function studentDesk({ w: W, d: D, h: H }) {
  const top = topSlab(W, D, H);
  const legTop = H - 0.07, x = W / 2 - 0.07, z = D / 2 - 0.07;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(sx * x, sz * z, legTop);

  // Two-drawer pedestal on the original right-hand side; retain its tan carcass and blue fronts.
  const cabW = 0.28, cabD = 0.48, cabH = 0.36, cabX = W / 2 - 0.185, cabTop = H - 0.08;
  rb(CABINET, cabX, cabTop - cabH / 2, 0, cabW, cabH, cabD, 0.012, SOFT);
  for (const [cy, height] of [[0.405, 0.145], [0.565, 0.145]]) {
    rb(BLUE, cabX, cy, cabD / 2 + 0.006, cabW - 0.026, height, 0.018, 0.006, ROUNDED);
    rb(METAL, cabX, cy, cabD / 2 + 0.018, 0.102, 0.011, 0.012, 0.004, FAST);
    for (const sx of [-1, 1]) fastener(cabX + sx * 0.058, cy, cabD / 2 + 0.019, 0.0035, 'z');
  }
  // A small under-desk pencil rail and practical side hook stay inside the source silhouette.
  rb(FRAME, -0.04, H - 0.115, -D / 2 + 0.085, 0.32, 0.018, 0.026, 0.006, FAST);
  addLegHook(-W / 2 + 0.075, H - 0.12, 0.12, -1);
  addCommonTopDetails(W, D, H, '학습용품', { labelX: -0.12, labelZ: -0.13, labelW: 0.22, labelH: 0.052, grommetAt: [-W / 2 + 0.12, -D / 2 + 0.085] });
  pencil(-0.1, 0.08, top.topY, 0.14, ACCENT, -12);
  return { materials: MATERIALS, textures: [labelMaterial('학습용품')], bake: { strength: 0.12 } };
}

function sharedDesk({ w: W, d: D, h: H }) {
  const top = topSlab(W, D, H), legTop = H - 0.07;
  const lx = W / 2 - 0.07, lz = D / 2 - 0.07;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(sx * lx, sz * lz, legTop);

  // The original olive modesty panel belongs at the rear (-z), between the two users.
  const panelW = W - 0.25, panelH = 0.25, panelD = 0.035;
  rb(OLIVE, 0, 0.48, -D / 2 + 0.073, panelW, panelH, panelD, 0.008, SOFT);
  for (const sx of [-1, 1]) {
    rb(FRAME, sx * (panelW / 2 - 0.045), 0.48, -D / 2 + 0.048, 0.025, 0.28, 0.026, 0.005, FAST);
    for (const sy of [-0.075, 0, 0.075]) fastener(sx * (panelW / 2 - 0.045), 0.48 + sy, -D / 2 + 0.032, 0.0035, 'z');
  }
  // Two discreet bag hooks under the outer edges and a cable clip at the rear rail.
  addLegHook(-lx, H - 0.13, D / 2 - 0.025, -1);
  addLegHook(lx, H - 0.13, D / 2 - 0.025, 1);
  rb(METAL, 0, H - 0.105, -D / 2 + 0.105, 0.07, 0.03, 0.018, 0.005, FAST);
  rb(FRAME, 0, H - 0.135, -D / 2 + 0.105, 0.06, 0.012, 0.016, 0.004, FAST);
  frontPlaque(0, 0.48, -D / 2 + 0.073 - 0.018, 0.36, 0.09, '-z');
  addCommonTopDetails(W, D, H, '함께 쓰는 책상', { labelX: 0, labelZ: D / 2 - 0.14, labelW: 0.36, labelH: 0.06, grommetAt: [W / 2 - 0.15, -D / 2 + 0.09] });
  pencil(-0.36, 0.12, top.topY, 0.18, ACCENT, 8);
  pencil(0.38, 0.12, top.topY, 0.18, FRAME, -8);
  return { materials: MATERIALS, textures: [labelMaterial('둘이 함께')], bake: { strength: 0.12 } };
}

function teacherLDesk({ w: W, d: D, h: H }) {
  const legTop = H - 0.07;
  // The two original slabs form a right-angle L; a fine expansion seam remains between them.
  const aW = W * 0.7193, aX = -W * 0.1403, aD = D * 0.52, aZ = D * 0.24;
  const bW = W * 0.2784, bX = W * 0.3608;
  topSlab(aW, aD, H, aX, aZ, TOP, 0.07, 0.016);
  topSlab(bW, D, H, bX, 0, TOP, 0.07, 0.016);

  const aLegX = [aX - aW / 2 + 0.07, aX + aW / 2 - 0.07];
  const aLegZ = [aZ - aD / 2 + 0.045, aZ + aD / 2 - 0.07];
  const bLegX = [bX - bW / 2 + 0.07, bX + bW / 2 - 0.07];
  const bLegZ = [-D / 2 + 0.07, D / 2 - 0.07];
  for (const x of aLegX) for (const z of aLegZ) leg(x, z, legTop, 0.05, { collar: false });
  for (const x of bLegX) for (const z of bLegZ) leg(x, z, legTop, 0.05, { collar: false });

  // Preserve the original rose pedestal under the left return, with three usable drawer fronts.
  const cabX = -W * 0.3123, cabZ = D * 0.24, cabW = W * 0.1624, cabD = D * 0.384, cabBottom = 0.04, cabTop = H - 0.08;
  rb(PINK, cabX, (cabTop + cabBottom) / 2, cabZ, cabW, cabTop - cabBottom, cabD, 0.012, SOFT);
  const frontZ = cabZ + cabD / 2 + 0.009, drawerW = cabW - 0.025, available = cabTop - cabBottom - 0.035;
  for (let i = 0; i < 3; i++) {
    const dh = (available - 0.012 * 2) / 3, cy = cabTop - 0.018 - dh / 2 - i * (dh + 0.012);
    rb(PINK, cabX, cy, frontZ, drawerW, dh, 0.017, 0.006, ROUNDED);
    rb(METAL, cabX, cy, frontZ + 0.010, Math.min(0.085, drawerW * 0.38), 0.01, 0.012, 0.004, FAST);
  }
  frontPlaque(cabX, 0.56, frontZ + 0.01, 0.15, 0.036, '+z');

  // Small joiner plates make the L seam and paired leg cluster read as one sturdy workstation.
  for (const z of [-D * 0.31, D * 0.31]) {
    rb(FRAME, aX + aW / 2 + 0.004, H - 0.086, z, 0.075, 0.012, 0.07, 0.004, FAST);
    fastener(aX + aW / 2 + 0.004, H - 0.078, z, 0.004);
  }
  cornerDetails(aW, aD, H, { centerX: aX, centerZ: aZ });
  plaque(aX - 0.14, aZ + 0.18, 0.25, 0.058, '교사용', H - 0.003);
  cornerDetails(bW, D, H, { insetX: 0.075, insetZ: 0.075, centerX: bX });
  addLegHook(aLegX[0], H - 0.14, aLegZ[1] - 0.015, -1);
  pencil(-0.54, 0.08, H - 0.003, 0.18, ACCENT, 10);
  rb(RUBBER, -0.31, H + 0.003, 0.08, 0.035, 0.012, 0.022, 0.004, FAST);
  workbook(-0.82, -0.12, H - 0.003);
  return { materials: MATERIALS, textures: [labelMaterial('교사용 책상')], bake: { strength: 0.12 } };
}

async function draftingDesk(row) {
  const source = await originalDesk(row.short), originals = source.primitives[0].boxes;
  const top = originals[4], lip = originals[5], slab = tiltedBox(top);
  const [cx, cy, cz] = slab.center, radians = slab.angle * Math.PI / 180;
  // Reconstruct the source's 11-degree tilt, 65-mm board and exact leg centres.
  // All tabletop details are rotated with the board so none hover above its face.
  const onBoard = (material, x, y, z, w, h, d, radius = 0.004, options = FAST) => {
    const part = rb(material, cx + x, cy + y, cz + z, w, h, d, radius, options);
    return transform(part, { rotX: slab.angle, about: slab.center });
  };
  onBoard(EDGE, 0, 0, 0, slab.width, slab.height, slab.depth, 0.008, SOFT);
  rb(DRAFT, ...lip.center, ...lip.size, 0.004, SOFT);
  for (const original of originals.slice(0, 4)) {
    rb(FRAME, ...original.center, ...original.size, 0.006, FAST);
    rb(RUBBER, original.center[0], 0.011, original.center[2], original.size[0], 0.022, original.size[2], 0.004, FAST);
    // Straight upper sockets join the high pair of legs to the tilted board.
    const localZ = original.center[2] - cz;
    const boardBottom = cy - Math.tan(radians) * localZ - slab.height / (2 * Math.cos(radians));
    if (boardBottom > original.max[1]) {
      const bottom = original.max[1] - 0.012, upper = boardBottom + 0.008;
      rb(FRAME, original.center[0], (bottom + upper) / 2, original.center[2], 0.036, upper - bottom, 0.036, 0.005, FAST);
      cylinder(METAL, original.center[0] + Math.sign(original.center[0]) * 0.02, original.max[1] - 0.028, original.center[2], 0.009, 0.005, { axis: 'x', seg: 10, res: 1 });
    }
    rb(METAL, original.center[0], 0.15, original.center[2], original.size[0] + 0.001, 0.006, original.size[2] + 0.001, 0.002, FAST);
  }
  // Original blue-grey drawing pins, a shallow pencil stop and engraved ruler ticks.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 0.48, z = sz * 0.255;
    const pin = cylinder(FRAME, cx + x, cy + slab.height / 2 + 0.006, cz + z, 0.01, 0.014, { seg: 12, res: 1, bevel: 0.001 });
    transform(pin, { rotX: slab.angle, about: slab.center });
  }
  onBoard(DRAFT, 0, slab.height / 2 + 0.006, -slab.depth / 2 + 0.028, 0.72, 0.012, 0.012, 0.003);
  const nameSticker = decal(LABEL, cx + 0.35, cy + slab.height / 2 + 0.0003, cz - 0.245, 0.20, 0.035, 'up');
  transform(nameSticker, { rotX: slab.angle, about: slab.center });
  for (let i = 0; i <= 12; i++) {
    onBoard(DRAFT, -0.29 + i * 0.035, slab.height / 2 + 0.0003, -0.245, 0.002, 0.0006, i % 3 ? 0.014 : 0.024, 0.0002);
  }
  // Keep each source colour on its source part; subtle grain stays in the tan board.
  const materials = MATERIALS.map(material => ({ ...material }));
  materials[FRAME] = { ...materials[FRAME], color: originals[0].color };
  materials[EDGE] = { name: 'Source tan drafting board with fine wood grain', color: top.color, texture: 1 };
  materials[DRAFT] = { ...materials[DRAFT], color: lip.color };
  // A neutral texture modulates the source factor: baking its tan into an sRGB
  // image would darken the original's linear vertex colour on import.
  return { materials, textures: [labelMaterial('제도 책상'), woodTexture({ base: [255, 255, 255], grain: 0.015 }, { size: 128, seed: 265, marks: false })], bake: { strength: 0.04 } };
}

function accessibleDesk({ w: W, d: D, h: H }) {
  const top = topSlab(W, D, H), legTop = H - 0.07, lx = W / 2 - 0.07, lz = D / 2 - 0.07;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(sx * lx, sz * lz, legTop);
  // Keep the original low green back panel and the full open knee space at +z.
   rb(ACCESS_GREEN, 0, 0.63, -D / 2 + 0.07, W - 0.17, 0.10, 0.035, 0.006, SOFT);
  for (const sx of [-1, 1]) {
    rb(FRAME, sx * (W / 2 - 0.105), 0.63, -D / 2 + 0.045, 0.035, 0.12, 0.03, 0.005, FAST);
    fastener(sx * (W / 2 - 0.105), 0.63, -D / 2 + 0.025, 0.004, 'z');
    // Short side gussets reinforce the rear only; the front stays clear for access.
    rb(FRAME, sx * (W / 2 - 0.09), 0.42, -D / 2 + 0.08, 0.026, 0.29, 0.035, 0.006, FAST);
  }
  rb(FRAME, 0, H - 0.112, -D / 2 + 0.085, W - 0.22, 0.018, 0.03, 0.005, FAST);
  frontPlaque(0, 0.63, -D / 2 + 0.05 - 0.018, 0.34, 0.055, '-z');
  addCommonTopDetails(W, D, H, '모두의 책상', { labelX: 0, labelZ: D / 2 - 0.14, labelW: 0.33, labelH: 0.058, grommetAt: [W / 2 - 0.14, -D / 2 + 0.09] });
  addLegHook(-lx, H - 0.14, 0.12, -1);
  pencil(-0.25, 0.15, top.topY, 0.17, ACCENT, 7);
  rb(RUBBER, -0.02, top.topY + 0.006, 0.15, 0.036, 0.012, 0.024, 0.004, FAST);
  workbook(0.21, -0.15, top.topY);
  return { materials: MATERIALS, textures: [labelMaterial('편하게 쓰세요')], bake: { strength: 0.12 } };
}

function roundGroupDesk({ w: W, d: D, h: H }) {
  const radius = Math.min(W, D) / 2, topY = H - 0.003, thickness = 0.065;
  cylinder(TOP, 0, topY - thickness / 2, 0, radius, thickness, { seg: 40, bevel: 0.006, res: 1 });
  // Central pedestal and the same compact four-way cross base as the source model.
  const shaftTop = topY - thickness, shaftBottom = 0.065;
  cylinder(FRAME, 0, (shaftTop + shaftBottom) / 2, 0, 0.052, shaftTop - shaftBottom, { seg: 20, bevel: 0.006, res: 0.1 });
  cylinder(FRAME, 0, 0.095, 0, 0.078, 0.05, { seg: 20, bevel: 0.008, res: 1 });
  const armLength = 1.04, armW = 0.052;
  rb(FRAME, 0, 0.045, 0, armLength, 0.045, armW, 0.012, FAST);
  rb(FRAME, 0, 0.045, 0, armW, 0.045, armLength, 0.012, FAST);
  for (const [dx, dz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    // Each foot and ferrule sits directly beneath an arm, touching its end.
    const x = dx * (armLength / 2 - 0.035), z = dz * (armLength / 2 - 0.035);
    rb(RUBBER, x, 0.012, z, 0.056, 0.024, 0.056, 0.006, FAST);
    rb(METAL, x, 0.066, z, 0.054, 0.009, 0.054, 0.003, FAST);
    fastener(x, 0.0715, z, 0.005);
    decal(FRAME, x, 0.0731, z, 0.007, 0.001, 'up');
  }
  cylinder(FRAME, 0, shaftTop - 0.015, 0, 0.09, 0.025, { seg: 20, bevel: 0.005, res: 1 });
  // A small Korean table marker and four flush fasteners add a friendly shared-work identity.
  plaque(0, 0, 0.34, 0.075, '함께 이야기해요', topY);
  pencil(-0.22, 0.30, topY, 0.16, ACCENT, -12);
  rb(RUBBER, 0.02, topY + 0.006, 0.30, 0.036, 0.012, 0.024, 0.004, FAST);
  workbook(0.24, 0.30, topY);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(METAL, sx * 0.42, topY - 0.0015, sz * 0.42, 0.0055, 0.003, { seg: 10, res: 1 });
  }
  // A fine engraved radial index mark provides a clear centre without changing the ivory top.
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, x = Math.cos(a) * 0.57, z = Math.sin(a) * 0.57;
    rb(EDGE, x, topY - 0.001, z, 0.018, 0.002, 0.003, 0.001, FAST);
    transform(allParts().at(-1), { rotY: -a * 180 / Math.PI, about: [x, topY - 0.001, z] });
  }
  return { materials: MATERIALS, textures: [labelMaterial('함께 이야기해요')], bake: { strength: 0.12 } };
}

const MAKERS = {
  'interior-plus-desk-001-v1': studentDesk,
  'interior-plus-desk-002-v1': sharedDesk,
  'interior-plus-desk-003-v1': teacherLDesk,
  'interior-plus-desk-004-v1': draftingDesk,
  'interior-plus-desk-005-v1': roundGroupDesk,
  'interior-plus-desk-006-v1': accessibleDesk,
};

function exactCatalogFit(row) {
  const parts = allParts(), solid = parts.filter(part => !part.decal);
  const min = [0, 1, 2].map(axis => Math.min(...solid.map(part => part.box.min[axis])));
  const max = [0, 1, 2].map(axis => Math.max(...solid.map(part => part.box.max[axis])));
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      part.positions[i] = (part.positions[i] - (min[0] + max[0]) / 2) * scale[0];
      part.positions[i + 1] = (part.positions[i + 1] - min[1]) * scale[1];
      part.positions[i + 2] = (part.positions[i + 2] - (min[2] + max[2]) / 2) * scale[2];
      const n = [part.normals[i] / scale[0], part.normals[i + 1] / scale[1], part.normals[i + 2] / scale[2]];
      const length = Math.hypot(...n) || 1;
      part.normals[i] = n[0] / length; part.normals[i + 1] = n[1] / length; part.normals[i + 2] = n[2] / length;
    }
    const positions = part.positions;
    part.box = {
      min: [0, 1, 2].map(axis => Math.min(...positions.filter((_, i) => i % 3 === axis))),
      max: [0, 1, 2].map(axis => Math.max(...positions.filter((_, i) => i % 3 === axis))),
    };
  }
}

export default async function make(row) {
  const maker = MAKERS[row.short];
  if (!maker) throw new Error(`No prp265 desk builder for ${row.short}`);
  const result = await maker(row);
  exactCatalogFit(row);
  result.textures = await Promise.all(result.textures);
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} POSITION points exceeds the 6000-point limit`);
  if (result.textures.length > 6) throw new Error(`${row.short}: texture budget exceeded`);
  // Include decals in this check: the kit's size check covers solid parts only.
  const bounds = allParts().map(part => part.box);
  const min = [0, 1, 2].map(axis => Math.min(...bounds.map(box => box.min[axis])));
  const max = [0, 1, 2].map(axis => Math.max(...bounds.map(box => box.max[axis])));
  const dimensions = [row.w, row.h, row.d];
  if (dimensions.some((v, axis) => Math.abs(max[axis] - min[axis] - v) > 1e-6)) throw new Error(`${row.short}: geometry or decal exceeds the exact catalog size`);
  return result;
}
