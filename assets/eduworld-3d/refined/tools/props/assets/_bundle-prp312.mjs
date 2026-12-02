// Watershed classroom relief models. The three lessons share this refinement,
// while the original GLB supplies each one's colours and precise river layout.
import { allParts, roundedBox, cylinder, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { loadOriginal, emitOriginal, components, surfaceAt, fitCatalog, bounds } from './_bundle-prp312-source.mjs';
import { sharedTextures, originalMaterial, ATLAS, atlasDecal, srgbLinear } from './_bundle-prp312-surfaces.mjs';

const small = { seg: 1, res: 2, uv: 0.25 };

function stone(material, x, y, z, rx, ry, rz, turn) {
  const P = [], N = [], U = [], I = [], seg = 7, rings = 4;
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, b = j / rings * Math.PI;
    const n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    P.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
    const q = n.map((v, k) => v / [rx, ry, rz][k]), length = Math.hypot(...q);
    N.push(...q.map((v) => v / length)); U.push(i / seg, j / rings);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) };
  allParts().push(part); transform(part, { rotY: turn, about: [x, y, z] });
}

export default async function make(row) {
  const { roles: src } = loadOriginal(row), materials = [];
  const mat = (group, texture) => { materials.push(originalMaterial(group, texture)); return materials.length - 1; };
  const BASE = mat(src.base, 0), BROWN = mat(src.earthBrown, 1), TAN = mat(src.earthTan, 1);
  const BARK = mat(src.trunks, 1), GRASS = mat(src.terrain, 2), WATER = mat(src.water, 3), PINE = mat(src.foliage, 2);
  const PRINT = materials.push({ name: 'Shared Korean labels and inset hardware', texture: 4 }) - 1;
  const DARK = materials.push({ name: 'Recesses', color: [...PALETTE.charcoal.map(srgbLinear), 1] }) - 1;
  const METAL = materials.push({ name: 'Small fixing screws', color: [...PALETTE.steel.map((v) => srgbLinear(v) * 0.68), 1] }) - 1;
  const base = src.base.box, baseW = base.max[0] - base.min[0], baseD = base.max[2] - base.min[2], baseH = base.max[1];
  const front = base.max[2], back = base.min[2], centerZ = (front + back) / 2;
  const variant = Number(row.short.slice(-3)) - 1;

  // Same coloured tray and thickness, now with a softly eased painted edge.
  roundedBox(BASE, 0, baseH / 2, centerZ, baseW, baseH, baseD, 0.008, { seg: 2, res: 2, uv: 0.35 });
  emitOriginal(src.earthBrown, BROWN, { crease: 0.995, uv: 0.6 });
  emitOriginal(src.earthTan, TAN, { crease: 0.995, uv: 0.6 });
  emitOriginal(src.terrain, GRASS, { crease: 0.7, uv: 0.24 });
  emitOriginal(src.water, WATER, { crease: 0.65, uv: 0.21 });
  emitOriginal(src.trunks, BARK, { crease: 0.7, uv: 0.1 });
  emitOriginal(src.foliage, PINE, { crease: 0.7, uv: 0.12 });

  // A modest identification plate sits below the lesson, clear of all channels.
  const titleY = baseH + 0.022;
  atlasDecal(PRINT, ATLAS.titles[variant], -0.10, titleY, front + 0.00035, 0.48, 0.044);
  atlasDecal(PRINT, ATLAS.serials[variant], baseW * 0.34, baseH + 0.026, front + 0.00035, 0.145, 0.032);
  atlasDecal(PRINT, ATLAS.caution, 0, baseH + 0.071, back - 0.00035, 0.34, 0.071, '-z');

  // Corner fixings and the fine seam belong to the painted tray, retaining its
  // full original depth rather than turning it into a thin stand.
  for (const z of [front + 0.0004, back - 0.0004]) {
    const facing = z > centerZ ? '+z' : '-z';
    for (const x of [-baseW * 0.43, baseW * 0.43]) {
      atlasDecal(PRINT, ATLAS.screw, x, baseH * 0.52, z, 0.019, 0.019, facing);
    }
    roundedBox(BASE, 0, 0.027, z > centerZ ? front - 0.00025 : back + 0.00025, baseW - 0.034, 0.0022, 0.001, 0.0004, small);
  }
  for (const side of [-1, 1]) {
    // Shallow inset carrying grips are printed onto matching wooden cheeks.
    const x = side * (baseW / 2 + 0.00035);
    atlasDecal(PRINT, ATLAS.grip, x, baseH + 0.083, centerZ + 0.03, 0.20, 0.05, side > 0 ? '+x' : '-x');
  }

  // Keep all four original trees, with small moulded pebbles and textured bark
  // close to their feet. These never cover or alter the educational water paths.
  const trunks = components(src.trunks).sort((a, b) => a.box.min[0] - b.box.min[0] || a.box.min[2] - b.box.min[2]);
  for (const [i, trunk] of trunks.entries()) {
    const x = (trunk.box.min[0] + trunk.box.max[0]) / 2, z = (trunk.box.min[2] + trunk.box.max[2]) / 2;
    for (const side of [-1, 1]) {
      const sx = x + side * 0.037, sz = z + 0.024 + i * 0.001;
      const y = surfaceAt(src.terrain, sx, sz);
      stone(TAN, sx, y + 0.001, sz, 0.017, 0.007, 0.010, i * 41 + side * 25);
    }
  }

  if (src.dam) {
    const DAM = mat(src.dam, 0), b = src.dam.box;
    const [x, y, z] = b.min.map((v, k) => (v + b.max[k]) / 2), [w, h, d] = b.min.map((v, k) => b.max[k] - v);
    roundedBox(DAM, x, y, z, w, h, d, 0.003, small);
    // Original barrier width, height, thickness and crossing position are kept.
    roundedBox(DARK, x, y - 0.003, b.max[2] + 0.0005, w * 0.46, h * 0.64, 0.001, 0.0004, small);
    roundedBox(DAM, x, y - 0.002, b.max[2] + 0.0014, w * 0.44, h * 0.60, 0.001, 0.0004, small);
    for (const xx of [-0.41, 0.41]) {
      cylinder(METAL, x + w * xx, y + h * 0.14, b.max[2] + 0.0018, 0.0045, 0.002, { axis: 'z', seg: 8, res: 1 });
      atlasDecal(PRINT, ATLAS.screw, x + w * xx, y + h * 0.14, b.max[2] + 0.003, 0.008, 0.008);
    }
    atlasDecal(PRINT, ATLAS.gauge, x - w * 0.30, y, b.max[2] + 0.001, 0.015, h * 0.78);
  }

  fitCatalog(row);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.08 } };
}
