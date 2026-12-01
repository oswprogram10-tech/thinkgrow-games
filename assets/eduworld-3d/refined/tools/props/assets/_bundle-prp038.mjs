// Six related wardrobes, preserving the original 1/3/2 doors and 4/16/9 drawers.
// Front is +z. The carcass fixes the exact x/y bounds; the handle tips fix +z.
import { roundedBox, cylinder, decal, allParts, transform } from '../../kit.mjs';
import { LOOKS, M, materialsFor } from './_bundle-prp038-materials.mjs';

const small = { seg: 1, res: 4, uv: 0.6 };
const body = { seg: 1, res: 0.7, uv: 1.1 };
function rb(mat, x, y, z, w, h, d, r = 0.004, opt = small) {
  const part = roundedBox(mat, x, y, z, w, h, d, r, opt);
  if (mat === M.wood && h > 0.1) for (let i = 0; i < part.uvs.length; i += 2) {
    [part.uvs[i], part.uvs[i + 1]] = [part.uvs[i + 1], part.uvs[i]];
  }
  return part;
}
function stamp(index, x, y, z, w, h, facing = '+z') {
  const part = decal(M.atlas, x, y, z, w, h, facing);
  const u0 = ((index % 4) * 128 + 1) / 512;
  const v0 = (Math.floor(index / 4) * 64 + 1) / 512;
  const u1 = ((index % 4 + 1) * 128 - 1) / 512;
  const v1 = ((Math.floor(index / 4) + 1) * 64 - 1) / 512;
  part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return part;
}

// A single continuous low-poly U pull; no hidden overlapping cylinders.
function pull(x, y, front, length, vertical = false, radius = 0.006, reach = 0.034) {
  const elbow = Math.min(0.012, length / 5), half = length / 2;
  const path = [[-half, 0], [-half, reach - elbow], [-half + elbow * 0.3, reach - elbow * 0.3],
    [-half + elbow, reach], [half - elbow, reach], [half - elbow * 0.3, reach - elbow * 0.3],
    [half, reach - elbow], [half, 0]];
  const P = [], N = [], U = [], I = [], sides = 6;
  for (let j = 0; j < path.length; j++) {
    const prev = path[Math.max(0, j - 1)], next = path[Math.min(path.length - 1, j + 1)];
    const len = Math.hypot(next[0] - prev[0], next[1] - prev[1]);
    const tangent = [(next[0] - prev[0]) / len, (next[1] - prev[1]) / len];
    for (let i = 0; i < sides; i++) {
      const a = 2 * Math.PI * i / sides;
      const n = [-tangent[1] * Math.cos(a), Math.sin(a), tangent[0] * Math.cos(a)];
      const p = [path[j][0] + n[0] * radius, n[1] * radius, path[j][1] + n[2] * radius];
      P.push(x + (vertical ? p[1] : p[0]), y + (vertical ? p[0] : p[1]), front + p[2]);
      N.push(...(vertical ? [n[1], n[0], n[2]] : n));
      U.push(i / sides, j / 12);
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = b + sides, d = a + sides;
    I.push(...(vertical ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  }
  const min = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
  allParts().push({ material: M.metal, positions: P, normals: N, uvs: U, indices: I, box: { min, max } });
  for (const end of [-1, 1]) {
    const px = x + (vertical ? 0 : end * half), py = y + (vertical ? end * half : 0);
    stamp(13, px, py, front + 0.001, radius * 2.8, radius * 2.8);
  }
}

function lock(x, y, front) {
  cylinder(M.metal, x, y, front + 0.002, 0.012, 0.004, { axis: 'z', seg: 10, res: 1 });
  stamp(14, x, y, front + 0.0041, 0.015, 0.015);
}

// A slim routed outline sits flush on the painted face and follows rounded corners.
function outline(x, y, z, width, height, thickness = 0.0025) {
  const radius = 0.018, P = [], N = [], U = [], I = [];
  for (const [cx, cy, start] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
    for (let k = 0; k <= 3; k++) {
      const angle = (start + k * 30) * Math.PI / 180;
      for (const inset of [0, thickness]) {
        P.push(x + cx * (width / 2 - radius) + Math.cos(angle) * (radius - inset),
          y + cy * (height / 2 - radius) + Math.sin(angle) * (radius - inset), z);
        N.push(0, 0, 1); U.push(0, 0);
      }
    }
  }
  for (let i = 0; i < 16; i++) {
    const a = 2 * i, b = 2 * ((i + 1) % 16);
    I.push(a, b, b + 1, a, b + 1, a + 1);
  }
  allParts().push({ material: M.accent, positions: P, normals: N, uvs: U, indices: I,
    decal: true, box: { min: [x - width / 2, y - height / 2, z], max: [x + width / 2, y + height / 2, z] } });
}

function faceDetails(x, bottom, top, width, front, number, sliding) {
  const panelH = top - bottom;
  // A numbered brass label holder, a hanger label, and a shallow vent grille.
  rb(M.metal, x, top - 0.135, front + 0.002, 0.116, 0.064, 0.004, 0.003);
  stamp(4 + number, x, top - 0.135, front + 0.0042, 0.104, 0.052);
  stamp(number ? 1 + (number % 3) : 0, x, top - 0.225, front + 0.0006, Math.min(0.22, width * 0.6), 0.078);
  stamp(12, x, bottom + panelH * 0.12, front + 0.0006, Math.min(0.19, width * 0.6), 0.062);
  const handleX = x + width * 0.3;
  const handleY = sliding ? 0.94 : 1.09;
  pull(handleX, handleY, front + 0.003, 0.15, true, 0.008, 0.029);
  lock(handleX, handleY - 0.115, front);
  // Little surface fasteners are real marks in the shared atlas.
  for (const sy of [bottom + 0.04, top - 0.04]) for (const sx of [-1, 1])
    stamp(13, x + sx * (width / 2 - 0.024), sy, front + 0.0006, 0.009, 0.009);
}

export default async function make(row) {
  const key = row.short.match(/-(00[123])-v1$/)?.[1];
  const look = LOOKS[key];
  if (!look) throw new Error(`Unknown prp038 variant ${row.short}`);
  const drawers = row.short.includes('with-drawers');
  const { w: W, h: H, d: D } = row;
  const back = -D / 2, front = D / 2, face = front - 0.041;
  const bodyFront = face - 0.023, bodyDepth = bodyFront - back, bodyZ = (bodyFront + back) / 2;
  const wall = 0.032, bottom = drawers ? 0.4325 : 0.024, top = H - 0.024;
  // Continuous rounded side gables, top/bottom boards and recessed plywood back.
  for (const side of [-1, 1]) rb(M.wood, side * (W / 2 - wall / 2 - 0.0005), H / 2, bodyZ, wall, H, bodyDepth, 0.008, body);
  for (const y of [0.018, H - 0.018]) rb(M.wood, 0, y, bodyZ, W, 0.036, bodyDepth, 0.008, body);
  rb(M.wood, 0, H / 2, back + 0.0125, W - 0.04, H - 0.04, 0.024, 0.006, body);
  // A dark recessed front substrate makes actual gaps rather than drawn seams.
  rb(M.ink, 0, H / 2, face - 0.026, W - 0.04, H - 0.035, 0.012, 0.005, body);
  // Original front cap and heel strips, with two slim sliding tracks.
  for (const y of [0.012, H - 0.012]) {
    rb(M.edge, 0, y, bodyFront + 0.006, W - 0.015, 0.02, 0.026, 0.003);
    if (!drawers) rb(M.metal, 0, y + (y < 0.1 ? 0.009 : -0.009), face - 0.004, W - 0.055, 0.005, 0.029, 0.0018);
  }
  const module = W / look.doors;
  for (let i = 0; i < look.doors; i++) {
    const x = -W / 2 + module * (i + 0.5), width = module - 0.026;
    const z = face - (drawers ? 0 : (i % 2) * 0.005);
    rb(M.paint, x, (top + bottom) / 2, z - 0.014, width, top - bottom, 0.028, 0.009, { ...small, res: 0.7 });
    outline(x, (top + bottom) / 2, z + 0.00045, width - 0.038, top - bottom - 0.038);
    faceDetails(x, bottom, top, width, z, i, !drawers);
    if (i === look.doors - 1) {
      // One small personal tag tied to the last handle, tucked inside the footprint.
      const hx = x + width * 0.3, hy = drawers ? 1.09 : 0.94;
      const tagX = hx + 0.033, tagY = hy - 0.13;
      rb(M.edge, tagX, tagY, z + 0.025, 0.07, 0.044, 0.003, 0.004);
      stamp(16, tagX, tagY, z + 0.0267, 0.066, 0.036);
      const cord = cylinder(M.rubber, hx + 0.006, hy - 0.09, z + 0.027,
        0.0013, Math.hypot(0.012, 0.03), { axis: 'y', seg: 5, caps: false, res: 1 });
      transform(cord, { rotZ: Math.atan2(0.012, 0.03) * 180 / Math.PI,
        about: [hx + 0.006, hy - 0.09, z + 0.027] });
    }
    if (drawers) for (const y of [bottom + 0.18, (bottom + top) / 2, top - 0.18]) {
      cylinder(M.metal, x - width / 2 + 0.005, y, z + 0.0005, 0.005, 0.026, { axis: 'y', seg: 6, res: 1 });
    }
    if (!drawers) {
      // Tall original sliding pulls remain separate from the small door handles.
      if (i === 0) for (const sx of [-1, 1]) pull(sx * W * 0.22, 0.95, face + 0.001, 0.24, true, 0.0085, 0.032);
    }
  }
  if (drawers) {
    // Keep the catalog's original 420 mm drawer bank and the exact drawer grid.
    rb(M.wood, 0, 0.421, bodyZ + 0.008, W - 0.02, 0.022, bodyDepth, 0.004);
    const cw = W / look.cols, rh = 0.42 / look.rows;
    for (let c = 0; c < look.cols; c++) for (let r = 0; r < look.rows; r++) {
      const x = -W / 2 + cw * (c + 0.5), y = rh * (r + 0.5);
      const dw = cw - 0.025, dh = rh - 0.024;
      rb(M.paint, x, y, face - 0.014, dw, dh, 0.028, 0.006);
      pull(x, y - dh * 0.08, face + 0.002, Math.min(0.17, dw * 0.53), false, 0.007, 0.032);
      stamp(8 + (c + r) % 4, x, y + dh * 0.27, face + 0.0007, Math.min(0.09, dw * 0.29), Math.min(0.029, dh * 0.28));
    }
    for (let r = 1; r <= look.rows; r++) {
      const y = 0.42 * r / look.rows;
      for (const side of [-1, 1]) {
        decal(M.ink, side * (W / 2 - 0.0002), y, bodyZ, bodyDepth - 0.075, 0.0025, side > 0 ? '+x' : '-x');
      }
      decal(M.ink, 0, y, back + 0.0001, W - 0.08, 0.0025, '-z');
    }
  }
  // Return lips and visible side joint screws; no new protruding silhouette.
  for (const side of [-1, 1]) {
    for (const y of [0.058, H - 0.058]) for (const z of [back + 0.055, bodyFront - 0.055])
      stamp(13, side * (W / 2 - 0.0002), y, z, 0.011, 0.011, side > 0 ? '+x' : '-x');
  }
  // A split back panel, inset corner brackets and a small care label.
  decal(M.ink, 0, H / 2, back + 0.0001, 0.003, H - 0.09, '-z');
  stamp(18, -W * 0.23, drawers ? 0.54 : 0.21, back + 0.0001, 0.24, 0.094, '-z');
  // Shallow brass L brackets secure the inset back without extending its bounds.
  for (const side of [-1, 1]) {
    const x = side * (W / 2 - 0.065), y = H - 0.075;
    rb(M.metal, x - side * 0.014, y, back + 0.0013, 0.055, 0.019, 0.0025, 0.001);
    rb(M.metal, x, y + 0.014, back + 0.0013, 0.019, 0.055, 0.0025, 0.001);
  }
  for (const x of [-W / 2 + 0.065, W / 2 - 0.065]) for (const y of [0.075, H - 0.075]) {
    stamp(13, x, y, back + (y > H / 2 ? 0.00001 : 0.0001), 0.012, 0.012, '-z');
  }
  // Exact symmetric depth: the round pulls top out at +D/2.
  // Their surface radius has a cos(0)=1 ring at the straight middle segment.
  const all = allParts();
  const geom = all.filter(p => !p.decal);
  const zMax = Math.max(...geom.map(p => p.box.max[2]));
  // This tiny uniform z mapping preserves the original front position and fixes sub-mm reach differences.
  const scaleZ = D / (zMax - back);
  for (const part of all) {
    for (let i = 2; i < part.positions.length; i += 3) part.positions[i] = back + (part.positions[i] - back) * scaleZ;
    for (let i = 0; i < part.normals.length; i += 3) {
      const len = Math.hypot(part.normals[i], part.normals[i + 1], part.normals[i + 2] / scaleZ);
      part.normals[i] /= len; part.normals[i + 1] /= len; part.normals[i + 2] /= scaleZ * len;
    }
    part.box.min[2] = back + (part.box.min[2] - back) * scaleZ;
    part.box.max[2] = back + (part.box.max[2] - back) * scaleZ;
  }
  return { ...await materialsFor(look), bake: { strength: 0.42, far: 0.24 } };
}
