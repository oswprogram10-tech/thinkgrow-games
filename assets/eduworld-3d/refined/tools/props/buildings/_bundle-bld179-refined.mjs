// Original-derived auditorium refinements. A retains its low x-ridge gable;
// B keeps the broad front-to-back barrel vault and its taller tower.
import { allParts, box, cylinder, decal, prism } from '../../kit.mjs';
import { brickTexture, labelTexture, roofTexture } from '../../style.mjs';

const caches = {};
const linear = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const B = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
const boundsOf = p => ({
  min: [0, 1, 2].map(k => Math.min(...p.filter((_, i) => i % 3 === k))),
  max: [0, 1, 2].map(k => Math.max(...p.filter((_, i) => i % 3 === k))),
});

async function textureSet() {
  if (!caches.textures) caches.textures = Promise.all([
    roofTexture([92, 109, 115], { rows: 6, seed: 179, size: 256 }),
    brickTexture([163, 87, 68], { rows: 8, mortar: [195, 142, 123], seed: 179, size: 256 }),
    labelTexture([{ text: '실내 다목적 공연장', size: 50, color: '#fff4dc' }], {
      width: 512, height: 96, paper: '#28564f', border: '#eedda8', radius: 8, out: [512, 96],
    }),
    labelTexture([{ text: '12-3', size: 48, color: '#3d5148' }], {
      width: 160, height: 88, paper: '#f5e8c8', border: '#bd805d', radius: 10, out: [160, 88],
    }),
  ]);
  return caches.textures;
}

function mesh(material, positions, normals, uvs, indices) {
  allParts().push({ material, positions, normals, uvs, indices, box: boundsOf(positions) });
}

function barrelY(x, half, eave, rise) {
  return eave + rise * Math.sqrt(Math.max(0, 1 - (x / half) ** 2));
}

function barrelRoof(m, row, zBack, zFront) {
  const half = row.w / 2, nx = 48, thickness = 0.13;
  const positions = [], normals = [], uvs = [], indices = [];
  for (const lower of [false, true]) {
    for (const z of [zBack, zFront]) for (let i = 0; i <= nx; i++) {
      const x = -half + row.w * i / nx, y = barrelY(x, half, 3.98, 1.50) - (lower ? thickness : 0);
      const root = Math.sqrt(Math.max(0.02, 1 - (x / half) ** 2));
      const slope = -1.50 * x / (half * half * root), len = Math.hypot(slope, 1);
      const sign = lower ? -1 : 1;
      positions.push(x, y, z);
      normals.push(sign * -slope / len, sign / len, 0);
      uvs.push(x / 1.4, z / 1.4);
    }
  }
  const rowSize = nx + 1, layerSize = rowSize * 2;
  for (let layer = 0; layer < 2; layer++) {
    const base = layer * layerSize;
    for (let i = 0; i < nx; i++) {
      const a = base + i, b = a + 1, c = base + rowSize + i + 1, d = base + rowSize + i;
      indices.push(...(layer ? [a, b, c, a, c, d] : [a, d, c, a, c, b]));
    }
  }
  for (const side of [-1, 1]) {
    const x = side * half, base = positions.length / 3;
    positions.push(x, 3.98, zBack, x, 3.98, zFront, x, 3.85, zFront, x, 3.85, zBack);
    for (let i = 0; i < 4; i++) normals.push(side, 0, 0);
    uvs.push(zBack, 3.98, zFront, 3.98, zFront, 3.85, zBack, 3.85);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  for (const [z, nz] of [[zBack, -1], [zFront, 1]]) {
    for (let i = 0; i < nx; i++) {
      const x0 = -half + row.w * i / nx, x1 = -half + row.w * (i + 1) / nx;
      const y0 = barrelY(x0, half, 3.98, 1.50), y1 = barrelY(x1, half, 3.98, 1.50), base = positions.length / 3;
      positions.push(x0, y0, z, x1, y1, z, x1, y1 - thickness, z, x0, y0 - thickness, z);
      for (let k = 0; k < 4; k++) normals.push(0, 0, nz);
      uvs.push(x0, y0, x1, y1, x1, y1 - thickness, x0, y0 - thickness);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  mesh(m.roof, positions, normals, uvs, indices);
}

function barrelEnd(m, row, z, facing) {
  const half = row.w / 2, slices = 40, positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < slices; i++) {
    const x0 = -half + row.w * i / slices, x1 = -half + row.w * (i + 1) / slices;
    const y0 = barrelY(x0, half, 3.98, 1.50) - 0.13, y1 = barrelY(x1, half, 3.98, 1.50) - 0.13;
    const base = positions.length / 3;
    positions.push(x0, 0.18, z, x1, 0.18, z, x1, y1, z, x0, y0, z);
    for (let k = 0; k < 4; k++) normals.push(0, 0, facing);
    uvs.push(x0, 0.18, x1, 0.18, x1, y1, x0, y0);
    indices.push(...(facing > 0 ? [base, base + 1, base + 2, base, base + 2, base + 3] : [base, base + 2, base + 1, base, base + 3, base + 2]));
  }
  mesh(m.endWall, positions, normals, uvs, indices);
}

function windowFront(m, x, y, z, w, h) {
  // Pane, interior curtain colour, trim and sill occupy staggered planes.
  B(m.glass, x, y, z + 0.006, w - 0.14, h - 0.14, 0.022);
  for (const dx of [-1, 1]) B(m.trim, x + dx * (w / 2 - 0.035), y, z + 0.045, 0.07, h + 0.04, 0.07);
  for (const dy of [-1, 1]) B(m.trim, x, y + dy * (h / 2 - 0.035), z + 0.045, w - 0.06, 0.07, 0.07);
  B(m.trim, x, y, z + 0.06, 0.035, h - 0.05, 0.038);
  B(m.trim, x, y - 0.08, z + 0.064, w - 0.12, 0.03, 0.04);
  for (const dx of [-1, 1]) B(m.curtain, x + dx * w * 0.37, y, z - 0.026, w * 0.09, h * 0.76, 0.018);
  B(m.stone, x, y - h / 2 - 0.08, z + 0.07, w + 0.14, 0.07, 0.15);
}

function windowSide(m, xWall, sign, z, y, w, h) {
  const paneX = sign * (xWall + 0.015), frameX = sign * (xWall + 0.055);
  B(m.glass, paneX, y, z, 0.022, h - 0.13, w - 0.13);
  for (const dz of [-1, 1]) B(m.trim, frameX, y, z + dz * (w / 2 - 0.035), 0.07, h + 0.04, 0.07);
  for (const dy of [-1, 1]) B(m.trim, frameX, y + dy * (h / 2 - 0.035), z, 0.07, 0.07, w - 0.06);
  B(m.trim, sign * (xWall + 0.073), y, z, 0.04, h - 0.08, 0.035);
  B(m.trim, sign * (xWall + 0.075), y - 0.08, z, 0.04, 0.035, w - 0.12);
  B(m.stone, sign * (xWall + 0.075), y - h / 2 - 0.08, z, 0.15, 0.07, w + 0.14);
  // A little interior silhouette stays behind the flat opaque green pane.
  B(m.curtain, sign * (xWall - 0.018), y, z - w * 0.33, 0.018, h * 0.75, w * 0.12);
  B(m.accent, sign * (xWall - 0.020), y - 0.24, z + w * 0.15, 0.026, 0.16, 0.16);
}

function sign(m, signMaterial, numberMaterial, x, entryFront, row, variant) {
  const w = variant ? 5.74 : 4.16, fasciaZ = row.d / 2 - 0.06;
  const signW = variant ? 3.48 : 2.95, signY = 2.43;
  B(m.signBack, x, signY, fasciaZ - 0.045, signW + 0.12, 0.33, 0.075);
  decal(signMaterial, x, signY, fasciaZ + 0.001, signW, 0.25, '+z');
  const nx = x + w / 2 - 0.24;
  B(m.trim, nx, 1.89, entryFront + 0.04, 0.32, 0.20, 0.06);
  decal(numberMaterial, nx, 1.89, entryFront + 0.076, 0.25, 0.14, '+z');
}

function entrance(m, row, variant, signMaterial, numberMaterial) {
  const { x, z } = row.entrance;
  const width = variant ? 5.68 : 4.02, depth = variant ? 1.65 : 1.10;
  const front = variant ? 3.8635 : 3.885, back = front - depth, cz = (back + front) / 2;
  const wallTop = 2.28, canopyFront = row.d / 2;
  B(m.wall, x, (0.18 + wallTop) / 2, cz, width, wallTop - 0.18, depth);
  B(m.stone, x, 0.10, cz, width + 0.15, 0.20, depth + 0.15);

  // The source lobby's low flat roof is edged by a real cream parapet rim.
  const roofD = depth + 0.40, roofZ = cz + 0.03, roofW = width + 0.40;
  B(m.roof, x, 2.345, roofZ, roofW, 0.13, roofD);
  const rail = 0.10, railH = 0.28, railY = 2.42;
  for (const sx of [-1, 1]) B(m.trim, x + sx * (roofW / 2 - rail / 2), railY, roofZ, rail, railH, roofD);
  for (const sz of [-1, 1]) B(m.trim, x, railY, roofZ + sz * (roofD / 2 - rail / 2), roofW, railH, rail);

  // Full-width, shallow green canopy retains the distinctive original roofline.
  const canopyW = variant ? 5.82 : 4.16, canopyDepth = canopyFront - (front - 0.52);
  B(m.canopy, x, 2.12, (canopyFront + front - 0.52) / 2, canopyW, 0.14, canopyDepth);
  B(m.canopyDark, x, 2.11, canopyFront - 0.025, canopyW, 0.12, 0.05);
  for (let i = -3; i <= 3; i++) B(m.canopyStripe, x + i * canopyW / 8, 2.12, canopyFront - 0.014, 0.025, 0.145, 0.020);

  const windowOffset = variant ? 1.57 : 1.17, windowW = variant ? 1.18 : 0.90;
  for (const side of [-1, 1]) windowFront(m, x + side * windowOffset, 1.17, front + 0.012, windowW, 1.10);

  // Recessed double doors lie at the recorded entrance and remain dark/saturated.
  const doorW = 0.90, doorH = 1.52, doorY = 0.94;
  B(m.trim, x, 0.98, front + 0.035, doorW + 0.16, doorH + 0.20, 0.10);
  for (const side of [-1, 1]) {
    const leafX = x + side * doorW * 0.245;
    B(m.door, leafX, doorY, front + 0.092, doorW * 0.48, doorH, 0.06);
    B(m.glass, leafX, 1.39, front + 0.13, 0.15, 0.28, 0.025);
    B(m.brass, x + side * 0.045, 0.97, front + 0.14, 0.025, 0.24, 0.025);
    B(m.brass, leafX, 0.42, front + 0.14, doorW * 0.36, 0.035, 0.025);
  }
  B(m.stone, x, 0.08, z + 0.06, 1.22, 0.16, 0.28);
  B(m.trim, x, 0.035, z + 0.25, 1.42, 0.07, 0.18);

  sign(m, signMaterial, numberMaterial, x, front, row, variant);
  for (const side of [-1, 1]) {
    const lampX = x + side * (width / 2 - 0.18);
    B(m.dark, lampX, 1.89, front + 0.07, 0.13, 0.20, 0.07);
    B(m.light, lampX, 1.89, front + 0.115, 0.075, 0.13, 0.025);
  }
}

function tower(m, row, variant) {
  const cx = variant ? -0.0225 : -0.06, cz = variant ? -2.53 : -2.44;
  const w = variant ? 6.22 : 5.99, d = variant ? 3.07 : 3.10;
  const base = variant ? 4.05 : 3.60, top = row.h - 0.28;
  box(m.brick, cx, (base + top) / 2, cz, w, top - base, d, { uv: 1.5, res: 0 });
  // Four separate coping rails leave the dark inset roof visible.
  const outerW = w + 0.20, outerD = d + 0.20, rail = 0.12, railY = row.h - 0.14;
  for (const sz of [-1, 1]) B(m.trim, cx, railY, cz + sz * (outerD / 2 - rail / 2), outerW, 0.28, rail);
  for (const sx of [-1, 1]) B(m.trim, cx + sx * (outerW / 2 - rail / 2), railY, cz, rail, 0.28, outerD - 2 * rail);
  box(m.roof, cx, row.h - 0.2675, cz, w - 0.06, 0.025, d - 0.06, { uv: 1.5, res: 0 });
  B(m.vent, cx + 0.55, row.h - 0.21, cz - 0.36, 1.15, 0.16, 0.55);
  for (let i = 0; i < 5; i++) B(m.dark, cx + 0.18 + i * 0.18, row.h - 0.12, cz - 0.075, 0.025, 0.035, 0.32);
  // Subtle paired pilaster lines and a small theatre badge enrich the original tower face.
  const faceZ = cz + d / 2 + 0.012;
  for (const dx of [-1.85, -1.65, 1.65, 1.85]) B(m.brickEdge, cx + dx, (base + top) / 2, faceZ, 0.035, top - base - 0.26, 0.025);
  B(m.trim, cx, base + 0.42, faceZ + 0.015, 0.50, 0.30, 0.035);
  B(m.signBack, cx, base + 0.42, faceZ + 0.04, 0.35, 0.19, 0.025);
  B(m.brass, cx, base + 0.42, faceZ + 0.057, 0.035, 0.13, 0.012);
}

function mainShell(m, row, variant) {
  const back = variant ? -4.2885 : -4.34, front = variant ? 2.8885 : 3.11;
  const centerZ = (back + front) / 2, depth = front - back;
  if (!variant) {
    const cx = -0.06, wallW = 8.60, xWall = wallW / 2 + cx, eave = 3.53;
    B(m.floor, cx, 0.09, centerZ, wallW - 0.10, 0.18, depth - 0.10);
    for (const side of [-1, 1]) B(m.wall, cx + side * (wallW / 2 - 0.11), (eave + 0.18) / 2, centerZ, 0.22, eave - 0.18, depth);
    B(m.wall, cx, (eave + 0.18) / 2, back, wallW - 0.20, eave - 0.18, 0.20);
    B(m.wall, cx, (eave + 0.18) / 2, front, wallW - 0.20, eave - 0.18, 0.20);
    const roofBack = -4.415, roofFront = 3.185, roofDepth = roofFront - roofBack;
    prism(m.roof, m.wall, cx, eave, (roofBack + roofFront) / 2, 8.75, roofDepth, 0.70, { ridge: 'x', slab: 0.12, uv: 1.4, res: 0 });
    B(m.trim, cx, eave - 0.04, roofBack + 0.015, 8.75, 0.08, 0.055);
    B(m.trim, cx, eave - 0.04, roofFront - 0.015, 8.75, 0.08, 0.055);
    // The left eave and side sills set the exact original x limits.
    B(m.trim, -row.w / 2 + 0.015, 3.49, centerZ, 0.03, 0.075, depth + 0.24);
    const xRight = row.w / 2 - 0.15;
    for (const side of [-1, 1]) for (const z of [-2.805, -0.615, 1.575]) windowSide(m, xRight, side, z, 2.39, 1.20, 0.65);
  } else {
    const wallW = row.w - 0.30, xWall = wallW / 2, eave = 3.98;
    B(m.floor, 0, 0.09, centerZ, wallW - 0.10, 0.18, depth - 0.10);
    for (const side of [-1, 1]) B(m.wall, side * (xWall - 0.11), (eave + 0.18) / 2, centerZ, 0.22, eave - 0.18, depth);
    B(m.wall, 0, (eave + 0.18) / 2, back, wallW - 0.22, eave - 0.18, 0.20);
    barrelEnd(m, row, front + 0.01, 1);
    barrelEnd(m, row, back - 0.01, -1);
    barrelRoof(m, row, -row.d / 2, front);
    for (const side of [-1, 1]) for (const z of [-2.88, -0.78, 1.33]) windowSide(m, xWall, side, z, 2.40, 1.20, 0.68);
  }
}

function utilitiesAndStreet(m, row, variant) {
  const back = variant ? -4.2885 : -4.34;
  const xSide = variant ? row.w / 2 - 0.15 : row.w / 2 - 0.15;
  // Rear downpipes, wall AC unit with louvres, and a tiny side plaque.
  for (const x of [-row.w / 2 + 0.34, row.w / 2 - 0.34]) {
    cylinder(m.metal, x, 1.27, back - 0.025, 0.027, 2.45, { seg: 8, res: 0.2 });
    for (const y of [0.43, 1.46, 2.36]) B(m.trim, x, y, back - 0.025, 0.10, 0.035, 0.07);
  }
  const acZ = variant ? -3.74 : -3.78, acX = xSide - 0.08;
  B(m.metal, acX, 0.92, acZ, 0.20, 0.055, 0.76);
  B(m.vent, acX, 1.27, acZ, 0.28, 0.64, 0.90);
  B(m.dark, acX + 0.15, 1.27, acZ, 0.025, 0.42, 0.59);
  for (let i = 0; i < 5; i++) B(m.metal, acX + 0.18, 1.10 + i * 0.085, acZ + 0.30, 0.025, 0.025, 0.27);
  cylinder(m.metal, acX + 0.18, 1.27, acZ, 0.13, 0.025, { axis: 'x', seg: 10, res: 0.2 });
  const plaqueX = xSide + 0.025;
  B(m.signBack, plaqueX, 1.87, -0.52, 0.05, 0.30, 0.72);
  B(m.brass, plaqueX + 0.035, 1.87, -0.52, 0.025, 0.20, 0.54);

  // Two modest terracotta planters make the lobby feel inhabited.
  const { x, z } = row.entrance;
  const span = variant ? 2.95 : 2.20;
  for (const side of [-1, 1]) {
    const px = x + side * span, pz = z + 0.20;
    cylinder(m.pot, px, 0.15, pz, 0.15, 0.30, { seg: 8, res: 0.2 });
    cylinder(m.soil, px, 0.305, pz, 0.12, 0.018, { seg: 8, res: 0.2 });
    for (const [dx, dz, h] of [[-0.05, 0, 0.30], [0.035, 0.03, 0.39], [0.065, -0.04, 0.28]]) {
      cylinder(m.leafStem, px + dx, 0.31 + h / 2, pz + dz, 0.016, h, { seg: 6, res: 0.2 });
      B(m.leaf, px + dx, 0.31 + h, pz + dz, 0.14, 0.12, 0.12);
    }
  }
  // A compact slatted waiting bench, waste bin and slot stay beside the lobby.
  const bx = row.w / 2 - 1.05, bz = row.entrance.z - 0.68;
  for (const dx of [-0.48, 0.48]) {
    B(m.metal, bx + dx, 0.23, bz, 0.05, 0.46, 0.28);
    B(m.metal, bx + dx, 0.55, bz - 0.12, 0.045, 0.52, 0.05);
  }
  for (const dz of [-0.09, 0, 0.09]) B(m.bench, bx, 0.45, bz + dz, 1.14, 0.055, 0.075);
  for (const y of [0.48, 0.63, 0.78]) B(m.bench, bx, y, bz - 0.15, 1.14, 0.07, 0.035);
  const binX = row.w / 2 - 0.30, binZ = bz + 0.12;
  B(m.vent, binX, 0.31, binZ, 0.34, 0.54, 0.30);
  B(m.trim, binX, 0.59, binZ, 0.36, 0.05, 0.32);
  B(m.dark, binX, 0.51, binZ + 0.154, 0.18, 0.07, 0.018);
}

export async function makeAuditorium(row) {
  const variant = row.short.endsWith('-b-v1');
  const textures = await textureSet(), materials = [], m = {};
  const add = (key, name, color) => { m[key] = materials.push({ name, color: linear(color) }) - 1; };
  add('wall', variant ? 'Clear sage-green auditorium render' : 'Warm butter-cream auditorium render', variant ? [207, 228, 188] : [239, 220, 171]);
  add('floor', variant ? 'Warm grey interior floor' : 'Warm sandstone interior floor', variant ? [183, 190, 169] : [211, 191, 153]);
  add('trim', 'Warm ivory architectural trim', [248, 241, 216]);
  m.roof = materials.push({ name: variant ? 'Original dark slate barrel roof' : 'Original dark slate gable roof', texture: 0 }) - 1;
  m.brick = materials.push({ name: variant ? 'Terracotta fly tower masonry' : 'Warm brick fly tower masonry', texture: 1 }) - 1;
  add('endWall', 'Warm cream solid barrel-vault end walls', [240, 221, 178]);
  add('brickEdge', 'Brick pilaster detail', variant ? [158, 78, 60] : [177, 90, 65]);
  m.glass = materials.push({ name: 'Clean flat jade glazing', color: [0.346704, 0.623960, 0.558340, 1] }) - 1;
  add('curtain', variant ? 'Soft ochre interiors behind glass' : 'Soft warm interiors behind glass', variant ? [226, 188, 122] : [232, 195, 132]);
  add('accent', variant ? 'Coral auditorium interior detail' : 'Teal auditorium interior detail', variant ? [176, 108, 92] : [105, 153, 126]);
  add('door', variant ? 'Saturated indigo double entrance doors' : 'Saturated deep-jade double entrance doors', variant ? [42, 59, 112] : [19, 76, 59]);
  add('canopy', variant ? 'Deep teal full-width lobby canopy' : 'Leaf-green full-width lobby canopy', variant ? [45, 122, 121] : [105, 146, 74]);
  add('canopyDark', 'Canopy fascia shade', variant ? [31, 83, 89] : [74, 108, 56]);
  add('canopyStripe', 'Fine warm canopy pinstripe', [242, 231, 198]);
  add('stone', 'Warm stone sills and entrance steps', [222, 208, 174]);
  add('brass', 'Brass pulls and theatre hardware', [201, 157, 78]);
  add('signBack', variant ? 'Navy sign and plaque edging' : 'Deep green sign and plaque edging', variant ? [42, 64, 88] : [41, 77, 60]);
  m.sign = materials.push({ name: 'Korean auditorium nameboard', texture: 2 }) - 1;
  m.number = materials.push({ name: 'Neighbourhood number plate', texture: 3 }) - 1;
  add('dark', 'Dark roof inset and grille slots', [48, 56, 58]);
  add('vent', 'Matte rooftop ventilation equipment', variant ? [102, 133, 144] : [111, 128, 132]);
  add('metal', 'Rainwater goods and AC brackets', [137, 151, 151]);
  add('bench', variant ? 'Honey oak lobby bench' : 'Birch lobby bench', variant ? [185, 140, 83] : [220, 191, 137]);
  add('light', 'Warm entrance lanterns', [255, 218, 132]);
  add('pot', 'Terracotta plant pots', variant ? [181, 105, 77] : [196, 119, 82]);
  add('soil', 'Planter soil', [93, 69, 49]);
  add('leafStem', 'Plant stems', [78, 106, 57]);
  add('leaf', 'Sage foliage', variant ? [106, 151, 75] : [121, 161, 78]);

  mainShell(m, row, variant);
  entrance(m, row, variant, m.sign, m.number);
  tower(m, row, variant);
  utilitiesAndStreet(m, row, variant);

  // Bounds stay exactly on the catalog footprint without adding a plaza slab.
  // Small edge rails coincide with the original outer eaves/canopy edges.
  if (variant) {
    B(m.trim, -row.w / 2 + 0.015, 3.94, -0.78, 0.03, 0.08, 7.30);
  }
  return { materials, textures, bake: { strength: 0.15 } };
}
