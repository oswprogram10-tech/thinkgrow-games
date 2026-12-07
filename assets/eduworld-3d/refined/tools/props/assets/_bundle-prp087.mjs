import { roundedBox, box, decal, transform, allParts } from '../../kit.mjs';
import { makeMaterials, REGIONS } from './_bundle-prp087-materials.mjs';

const R = { seg: 1, res: 10, uv: 1 };
const rb = (m, x, y, z, w, h, d, r = 0.008) => roundedBox(m, x, y, z, w, h, d, r, R);

function print(m, region, x, y, z, w, h, facing = '+z', rotation = 0) {
  const p = decal(m, x, y, z, w, h, facing), [u, v, uw, vh] = REGIONS[region];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * vh : u + n * uw) / 512);
  if (rotation) transform(p, { rotY: rotation, about: [x, y, z] });
  return p;
}

function woodPost(x, z, h = 1.26) {
  const post = rb(0, x, h / 2, z, 0.08, h, 0.08, 0.009);
  for (let i = 0; i < post.uvs.length; i += 2) {
    const k = i / 2 * 3;
    post.uvs[i] = post.positions[k + 1];
    post.uvs[i + 1] = Math.abs(post.normals[k]) > 0.5 ? post.positions[k + 2] : post.positions[k];
  }
  // Small matching wood end cap, warm metal ground shoe and surface-mounted fixings.
  rb(0, x, 1.231, z, 0.094, 0.032, 0.094, 0.006);
  rb(3, x, 0.045, z, 0.087, 0.09, 0.087, 0.004);
  for (const s of [-1, 1]) {
    print(2, 'plate', x, 0.405, z + s * 0.041, 0.061, 0.068, s > 0 ? '+z' : '-z');
    print(2, 'plate', x, 1.185, z + s * 0.041, 0.041, 0.047, s > 0 ? '+z' : '-z');
  }
}

function longRail(x, z0, z1) {
  const rail = rb(1, x, 1.25, (z0 + z1) / 2, 0.065, 0.065, z1 - z0, 0.016);
  textureFaces(rail, [2, 3], 'sleeve', p => [(p[0] - x) / 0.065 + 0.5, (1.2825 - p[1]) / 0.065]);
  for (const z of [z0 + 0.145, z1 - 0.145]) for (const s of [-1, 1]) {
    print(2, 'sleeve', x + s * 0.0329, 1.25, z, 0.045, 0.05, s > 0 ? '+x' : '-x');
  }
}

function textureFaces(part, faces, region, uvForPosition) {
  // Re-material the actual rounded faces, avoiding layered coplanar decals.
  const perFace = part.positions.length / 18;
  const removed = new Set();
  const [u, v, uw, vh] = REGIONS[region];
  for (const face of faces) {
    const start = face * perFace, end = start + perFace;
    const positions = part.positions.slice(start * 3, end * 3), normals = part.normals.slice(start * 3, end * 3);
    const uvs = [];
    for (let k = 0; k < positions.length; k += 3) {
      const [a, b] = uvForPosition(positions.slice(k, k + 3));
      uvs.push((u + 0.5 + a * (uw - 1)) / 512, (v + 0.5 + b * (vh - 1)) / 512);
    }
    const indices = part.indices.filter(n => n >= start && n < end).map(n => n - start);
    allParts().push({ material: 2, positions, normals, uvs, indices, box: part.box, decal: true });
    for (let i = start; i < end; i++) removed.add(i);
  }
  const map = new Map(), P = [], N = [], U = [];
  for (let i = 0; i < part.positions.length / 3; i++) if (!removed.has(i)) {
    map.set(i, P.length / 3);
    P.push(...part.positions.slice(i * 3, i * 3 + 3));
    N.push(...part.normals.slice(i * 3, i * 3 + 3));
    U.push(...part.uvs.slice(i * 2, i * 2 + 2));
  }
  part.indices = part.indices.filter(i => !removed.has(i)).map(i => map.get(i));
  part.positions = P; part.normals = N; part.uvs = U;
}

function endGrain(part, alongZ, x, z, w, d) {
  textureFaces(part, alongZ ? [2, 3] : [4, 5], 'endgrain', p => [alongZ ? (p[0] - x) / w + 0.5 : (p[2] - z) / d + 0.5, (0.55 - p[1]) / 0.1]);
}

function planks(cx, cz, width, depth, alongZ = false) {
  for (let i = 0; i < 10; i++) {
    const x = cx + (alongZ ? -width / 2 + width / 10 * (i + 0.5) : 0);
    const z = cz + (alongZ ? 0 : -depth / 2 + depth / 10 * (i + 0.5));
    const w = alongZ ? width / 10 * 0.95 : width;
    const d = alongZ ? depth : depth / 10 * 0.95;
    const plank = rb(0, x, 0.5, z, w, 0.1, d, 0.008);
    endGrain(plank, alongZ, x, z, w, d);
    print(2, 'plank', x, 0.5506, z, (alongZ ? d : w) - 0.024, (alongZ ? w : d) - 0.012, 'up', (alongZ ? 90 : 0) + (i % 2 ? 180 : 0));
  }
  // A shallow, joined apron, leaving the original 45 cm clear under the deck.
  for (const s of [-1, 1]) {
    rb(0, cx + s * (width / 2 - 0.07), 0.405, cz, 0.065, 0.11, depth - 0.12, 0.008);
    rb(0, cx, 0.405, cz + s * (depth / 2 - 0.07), width - 0.14, 0.11, 0.065, 0.008);
  }
}

function boardwalk(row) {
  const corner = row.short.endsWith('002'), lookout = row.short.endsWith('003');
  const mainX = corner ? -0.9975 : 0, mainZ = lookout ? -0.01625 : 0;
  const width = corner ? 2 : row.w;
  planks(mainX, mainZ, width, 3);
  const postXs = [mainX - width / 2 + 0.12, mainX + width / 2 - 0.12];
  for (const x of postXs) {
    for (const z of [mainZ - 1.38, mainZ + 1.38]) woodPost(x, z);
    longRail(x, mainZ - 1.5, mainZ + 1.5);
    for (const s of [-1, 1]) print(2, 'plate', x, 0.405, mainZ + s * 1.463, 0.045, 0.065, s > 0 ? '+z' : '-z');
  }
  if (corner) {
    planks(1.0025, 0.5, 2, 2, true);
    for (const z of [-0.4, 1.4]) woodPost(1.8525, z);
    longRail(1.8525, -0.5, 1.5);
  }
  if (lookout) {
    const rail = rb(1, 0, 1.25, 1.48375, 3, 0.065, 0.065, 0.016);
    textureFaces(rail, [4, 5], 'sleeve', p => [(p[2] - 1.48375) / 0.065 + 0.5, (1.2825 - p[1]) / 0.065]);
    // A narrow, hanging interpretation plate; no change to the open deck layout.
    rb(0, 0, 1.095, 1.48, 0.5, 0.19, 0.035, 0.015);
    print(2, 'lookout', 0, 1.095, 1.499, 0.47, 0.16, '+z');
    print(2, 'lookout', 0, 1.095, 1.46, 0.47, 0.16, '-z');
    for (const x of [-0.18, 0.18]) rb(3, x, 1.198, 1.48, 0.018, 0.055, 0.018, 0.003);
  }
  const idX = postXs[0];
  print(2, 'id', idX + 0.041, 0.85, mainZ + 1.38, 0.057, 0.08, '+x');
  print(2, 'walk', mainX, 0.405, mainZ + 1.466, 0.45, 0.08, '+z');
  print(2, 'walk', mainX, 0.405, mainZ - 1.466, 0.45, 0.08, '-z');
}

function stair(row) {
  const landing = row.short.endsWith('003'), steps = landing ? 7 : 5;
  const W = row.w, D = row.d, H = row.h, rise = 0.18, run = 0.32;
  for (let i = 0; i < steps; i++) {
    const top = rise * (i + 1), z = -D / 2 + run * (i + 0.5), cap = 0.045;
    rb(0, 0, (top - cap) / 2, z, W - 0.008, top - cap, run - 0.003, 0.009);
    const tread = rb(0, 0, top - cap / 2, z, W, cap, run, 0.012);
    textureFaces(tread, [0], 'tread', p => [0.5 - p[0] / W, 0.5 - (p[2] - z) / run]);
    // Recessed line below the bullnose and tiny, flush fixing heads on side cheeks.
    box(3, 0, top - cap - 0.003, z - run / 2 + 0.0012, W - 0.08, 0.004, 0.001);
    for (const s of [-1, 1]) {
      const face = s > 0 ? '+x' : '-x';
      print(2, 'plate', s * (W / 2 - 0.0035), Math.max(0.055, top - 0.1), z, 0.028, 0.028, face);
    }
  }
  if (landing) {
    rb(1, 0, (H - 0.045) / 2, D / 2 - 0.4006, W - 0.008, H - 0.045, 0.7988, 0.012);
    rb(1, 0, H - 0.0225, D / 2 - 0.4, W, 0.045, 0.8, 0.012);
    for (const x of [-0.3, 0.3]) box(3, x, H - 0.001, D / 2 - 0.4, 0.003, 0.002, 0.75);
  }
  // Delicate casting/expansion seams on the original full-height +z end face.
  for (const x of [-W / 6, W / 6]) box(3, x, H * 0.48, D / 2 - 0.001, 0.004, H * 0.82, 0.002);
  const labelZ = D / 2 - 0.0003;
  print(2, landing ? 'caution' : 'slow', 0, H * 0.62, labelZ, Math.min(W * 0.32, 0.55), 0.15, '+z');
  print(2, 'id', -W / 2 + 0.17, H * 0.24, labelZ, 0.19, 0.095, '+z');
  for (const x of [-W / 2 + 0.07, W / 2 - 0.07]) {
    print(2, 'plate', x, 0.09, D / 2 - 0.0003, 0.035, 0.035, '+z');
  }
}

export default async function make(row) {
  const materials = await makeMaterials(row.short);
  if (row.short.startsWith('path-stairs-')) stair(row); else boardwalk(row);
  // Verify every printed plane as well as the solids against the exact envelope.
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) {
      if (Math.abs(p.positions[i]) > row.w / 2 + 1e-7 || p.positions[i + 1] < -1e-7 || p.positions[i + 1] > row.h + 1e-7 || Math.abs(p.positions[i + 2]) > row.d / 2 + 1e-7) {
        throw new Error(`Detail outside catalog envelope: ${row.short} ${p.positions.slice(i, i + 3)}`);
      }
    }
  }
  return { ...materials, bake: { strength: 0.24, far: 0.22 } };
}
