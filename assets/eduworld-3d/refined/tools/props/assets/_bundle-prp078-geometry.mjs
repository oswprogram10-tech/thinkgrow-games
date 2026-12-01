import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { M, PRINT_RECTS } from './_bundle-prp078-materials.mjs';

export const soft = (m, x, y, z, w, h, d, r = 0.004, res = 1) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res, uv: 0.65 });
export const smallBox = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.3 });
export const tube = (m, x, y, z, r, len, axis = 'y', seg = 6) => cylinder(m, x, y, z, r, len, { axis, seg: Math.min(seg, 6), res: 1, uv: 0.3 });

export function verticalWood(x, y, z, w, h, d) {
  const p = soft(M.WOOD, x, y, z, w, h, d, 0.004, 0.42);
  for (let i = 0; i < p.positions.length / 3; i++) {
    // The wood recipe's grain follows its v axis; put v along the upright to get subtle vertical grain.
    p.uvs[2 * i] = (Math.abs(p.normals[3 * i]) > Math.abs(p.normals[3 * i + 2]) ? p.positions[3 * i + 2] : p.positions[3 * i]) / 0.8;
    p.uvs[2 * i + 1] = p.positions[3 * i + 1] / 0.8;
  }
  return p;
}

export function print(index, x, y, z, w, h, facing = '+z') {
  const p = decal(M.PRINT, x, y, z, w, h, facing), [u, v, tw, th] = PRINT_RECTS[index];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + 1 + n * (th - 2) : u + 1 + n * (tw - 2)) / 512);
  return p;
}

// A low point-count revolved profile, also used for hollow cups and concentric plate rims.
export function lathe(m, x, y, z, profile, seg = 8) {
  seg = Math.min(seg, 8);
  const positions = [], normals = [], uvs = [], indices = [];
  profile.forEach(([r, h], j) => {
    const before = profile[Math.max(0, j - 1)], after = profile[Math.min(profile.length - 1, j + 1)];
    const dr = after[0] - before[0], dh = after[1] - before[1], len = Math.hypot(dr, dh) || 1;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(x + r * c, y + h, z + r * s);
      normals.push(dh / len * c, -dr / len, dh / len * s);
      uvs.push(i / seg, h / 0.25);
    }
  });
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
  }
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  const p = { material: m, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p); return p;
}

function loopHandle(m, x, y, z, radius = 0.022) {
  const positions = [], normals = [], uvs = [], indices = [], rings = 8, sides = 4, thickness = 0.005;
  for (let i = 0; i <= rings; i++) {
    const a = (-125 + i / rings * 250) * Math.PI / 180;
    for (let j = 0; j <= sides; j++) {
      const b = j / sides * Math.PI * 2, rb = radius + Math.cos(b) * thickness;
      positions.push(x + Math.cos(a) * rb, y + Math.sin(a) * rb, z + Math.sin(b) * thickness);
      normals.push(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b));
      uvs.push(i / rings, j / sides);
    }
  }
  for (let i = 0; i < rings; i++) for (let j = 0; j < sides; j++) {
    const k = i * (sides + 1) + j;
    indices.push(k, k + 1, k + sides + 2, k, k + sides + 2, k + sides + 1);
  }
  allParts().push({ material: m, positions, normals, uvs, indices, box: { min: [x - radius - thickness, y - radius - thickness, z - thickness], max: [x + radius + thickness, y + radius + thickness, z + thickness] } });
}

export function screw(x, y, z, facing = '+z') {
  const axis = facing.endsWith('x') ? 'x' : 'z';
  tube(M.STEEL, x, y, z, 0.0045, 0.0025, axis, 6);
  if (axis === 'z') smallBox(M.COFFEE, x, y, z + (facing === '+z' ? 0.0014 : -0.0014), 0.005, 0.0008, 0.0004);
}

export function plateStack(x, y, z, radius = 0.07, count = 3) {
  for (let i = 0; i < count; i++) lathe(M.CERAMIC, x, y + i * 0.007, z, [
    [0, 0], [radius * 0.67, 0], [radius, 0.005], [radius, 0.008], [radius * 0.68, 0.0055], [0, 0.0055],
  ], 8);
}

export function mug(x, y, z, colour = M.CERAMIC) {
  lathe(colour, x, y, z, [[0, 0], [0.031, 0], [0.039, 0.079], [0.035, 0.081], [0.032, 0.012], [0, 0.012]], 8);
  loopHandle(colour, x + 0.044, y + 0.045, z);
  lathe(M.COFFEE, x, y + 0.066, z, [[0.034, 0], [0, 0]], 8);
}

export function takeawayCup(x, y, z, colour = M.MINT, number = 0) {
  lathe(M.PAPER, x, y, z, [[0, 0], [0.028, 0], [0.037, 0.106], [0, 0.106]], 8);
  lathe(colour, x, y + 0.03, z, [[0.0312, 0], [0.0346, 0.039]], 8);
  lathe(M.CERAMIC, x, y + 0.105, z, [[0.038, 0], [0.039, 0.005], [0.033, 0.01], [0, 0.01]], 8);
  smallBox(M.COFFEE, x, y + 0.1152, z + 0.016, 0.012, 0.0007, 0.003);
  print(number ? 8 + (number - 1) % 12 : 24, x, y + 0.05, z + 0.0348, 0.023, 0.024);
}

export function tray(x, y, z, w, d) {
  soft(M.IVORY, x, y + 0.005, z, w, 0.01, d, 0.004);
  for (const side of [-1, 1]) smallBox(M.KRAFT, x, y + 0.013, z + side * (d / 2 - 0.005), w - 0.014, 0.009, 0.006);
}

export function napkins(x, y, z, w = 0.12, d = 0.09) {
  soft(M.CLOTH, x, y + 0.007, z, w, 0.014, d, 0.004);
  for (const offset of [-0.003, 0.003]) smallBox(M.PAPER, x, y + 0.007 + offset, z + d / 2 + 0.0003, w * 0.94, 0.001, 0.001);
  for (const side of [-1, 1]) smallBox(M.KRAFT, x + side * (w / 2 - 0.009), y + 0.0143, z, 0.0011, 0.0005, d * 0.82);
}

export function bag(x, y, z, w = 0.12, h = 0.19, number = 1) {
  const d = w * 0.65;
  soft(M.KRAFT, x, y + h / 2, z, w, h, d, 0.004);
  smallBox(M.PAPER, x, y + h - 0.011, z + d / 2 + 0.0007, w - 0.008, 0.017, 0.002);
  for (const side of [-1, 1]) {
    const hz = z + side * d * 0.29;
    for (const hx of [-1, 1]) smallBox(M.KRAFT, x + hx * w * 0.24, y + h + 0.014, hz, 0.006, 0.031, 0.004);
    soft(M.KRAFT, x, y + h + 0.03, hz, w * 0.53, 0.007, 0.005, 0.002);
  }
  // Folded gusset seam and a numbered collection sticker face the open cubby (+z).
  smallBox(M.PAPER, x + w / 2 - 0.008, y + h * 0.45, z + d / 2 + 0.001, 0.0015, h * 0.73, 0.001);
  print(24, x, y + h * 0.46, z + d / 2 + 0.0018, w * 0.7, w * 0.35);
  print(8 + (number - 1) % 12, x - w * 0.19, y + h - 0.018, z + d / 2 + 0.002, 0.028, 0.028);
}

export function orderBox(x, y, z, w, number) {
  soft(M.KRAFT, x, y + 0.032, z, w, 0.064, 0.11, 0.006);
  soft(M.PAPER, x, y + 0.064, z, w + 0.006, 0.009, 0.116, 0.003);
  print(25, x, y + 0.0691, z, w * 0.67, w * 0.335, 'up');
  print(8 + (number - 1) % 12, x, y + 0.033, z + 0.0553, 0.034, 0.034);
}

export function slantedSeam(x, y, z, length, angle) {
  return transform(smallBox(M.PAPER, x, y, z, length, 0.0012, 0.0008), { rotZ: angle, about: [x, y, z] });
}
