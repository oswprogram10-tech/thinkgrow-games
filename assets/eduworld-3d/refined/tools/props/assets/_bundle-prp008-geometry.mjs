// Bundle-local, seam-welded versions of the kit's rounded shapes. World-space UVs
// keep the repeated powder coat continuous, with fewer than 6,000 points per room.
import { roundedBox, box, cylinder, decal, allParts } from '../../kit.mjs';

export function soft(mat, x, y, z, w, h, d, r = 0.012, res = 10) {
  const p = roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res, uv: 0.65 });
  return weld(p);
}

function weld(p) {
  const positions = [], normals = [], uvs = [], indices = [], remap = [], seen = new Map();
  for (let i = 0; i < p.positions.length / 3; i++) {
    const v = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
    const key = [...v, ...n].map(a => Math.round(a * 1e6)).join('/');
    let index = seen.get(key);
    if (index === undefined) {
      index = positions.length / 3; seen.set(key, index);
      positions.push(...v); normals.push(...n);
      const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
      const ab = axis === 0 ? [2, 1] : axis === 1 ? [0, 2] : [0, 1];
      uvs.push(v[ab[0]] / 0.65, v[ab[1]] / 0.65);
    }
    remap.push(index);
  }
  for (let i = 0; i < p.indices.length; i += 3) {
    const a = remap[p.indices[i]], b = remap[p.indices[i + 1]], c = remap[p.indices[i + 2]];
    if (a !== b && b !== c && c !== a) indices.push(a, b, c);
  }
  Object.assign(p, { positions, normals, uvs, indices });
  return p;
}

export const flat = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.65 });
export const tube = (m, x, y, z, r, length, axis = 'y', seg = 10, inner) => {
  if (inner !== undefined) return ring(m, x, y, z, r, inner, length, axis, seg);
  return weld(cylinder(m, x, y, z, r, length, { axis, seg, res: 10 }));
};

export function ring(material, x, y, z, outer, inner, length, axis = 'z', seg = 20) {
  const positions = [], normals = [], uvs = [], indices = [];
  const place = (a, b, c) => axis === 'z' ? [a, c, b] : axis === 'x' ? [b, a, c] : [a, b, c];
  // Separate inside/outside/front/back rings preserve the rounded trim's crisp lip.
  for (const [r, h, nr, nh] of [[outer, -length / 2, 1, 0], [outer, length / 2, 1, 0],
    [inner, -length / 2, -1, 0], [inner, length / 2, -1, 0],
    [outer, length / 2, 0, 1], [inner, length / 2, 0, 1],
    [outer, -length / 2, 0, -1], [inner, -length / 2, 0, -1]]) {
    for (let i = 0; i <= seg; i++) {
      const a = Math.PI * 2 * i / seg, c = Math.cos(a), s = Math.sin(a);
      const v = place(r * c, h, r * s), n = place(nr * c, nh, nr * s);
      positions.push(x + v[0], y + v[1], z + v[2]); normals.push(...n); uvs.push(i / seg, h);
    }
  }
  for (let strip = 0; strip < 4; strip++) for (let i = 0; i < seg; i++) {
    const a = strip * 2 * (seg + 1) + i, b = a + seg + 1;
    let face = [a, a + 1, b + 1, a, b + 1, b];
    if ((strip === 1 || strip === 3) !== (axis === 'x')) face = [a, b + 1, a + 1, a, b, b + 1];
    indices.push(...face);
  }
  const half = axis === 'z' ? [outer, outer, length / 2] : axis === 'x' ? [length / 2, outer, outer] : [outer, length / 2, outer];
  const p = { material, positions, normals, uvs, indices, box: { min: [x, y, z].map((v, k) => v - half[k]), max: [x, y, z].map((v, k) => v + half[k]) } };
  allParts().push(p); return weld(p);
}

export function ball(material, x, y, z, radius, sy = 1, seg = 12, rings = 7) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const p = Math.PI * j / rings, a = Math.PI * 2 * i / seg;
    const n = [Math.sin(p) * Math.cos(a), Math.cos(p), Math.sin(p) * Math.sin(a)];
    positions.push(x + n[0] * radius, y + n[1] * radius * sy, z + n[2] * radius);
    normals.push(...n); uvs.push(i / seg, j / rings);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    indices.push(a, a + 1, b + 1, a, b + 1, b);
  }
  const p = { material, positions, normals, uvs, indices, box: { min: [x - radius, y - radius * sy, z - radius], max: [x + radius, y + radius * sy, z + radius] } };
  allParts().push(p); return p;
}

export const ATLAS = {
  ocular: [0, 0, 256, 64], proton: [256, 0, 256, 64],
  school: [0, 64, 256, 64], rehab: [256, 64, 256, 64],
  speech: [0, 128, 256, 64], trauma: [256, 128, 256, 64],
  chart: [0, 192, 128, 128], eyes: [128, 192, 128, 128],
  vitals: [256, 192, 128, 128], phonics: [384, 192, 128, 128],
  mirror: [0, 320, 128, 128], exercise: [128, 320, 128, 128],
  lesson: [256, 320, 128, 128], sterile: [384, 320, 128, 64],
  clean: [384, 384, 128, 64],
  bin1: [0, 448, 64, 64], bin2: [64, 448, 64, 64], bin3: [128, 448, 64, 64],
  step1: [192, 448, 64, 64], step2: [256, 448, 64, 64], step3: [320, 448, 64, 64],
  cup: [384, 448, 64, 64], book: [448, 448, 64, 64],
  footL: [448, 448, 32, 64], footR: [480, 448, 32, 64],
};

export function sticker(mat, key, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, a, b] = ATLAS[key];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + 1 + n * (b - 2) : u + 1 + n * (a - 2)) / 512);
  return p;
}
