import { readFileSync } from 'node:fs';
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const TAUPE = [0.57758, 0.52100, 0.41254, 1];
const CREAM = [0.94731, 0.87137, 0.70838, 1];
const names = [
  ['CN 타워', 'CN TOWER · 전망대'],
  ['동방명주', 'ORIENTAL PEARL · SHANGHAI'],
  ['광저우타워', 'CANTON TOWER · GUANGZHOU'],
  ['스페이스 니들', 'SPACE NEEDLE · SEATTLE'],
];

const bounds = positions => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
};

function readOriginal(short) {
  const data = readFileSync(`${ORIGINALS}/${short}.glb`), jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString().trim()), binary = data.subarray(28 + jsonLength);
  const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const types = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  const get = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], [bytes, fn, scale] = types[a.componentType];
    const count = sizes[a.type], start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || count * bytes;
    return Array.from({ length: a.count * count }, (_, i) => binary[fn](start + Math.floor(i / count) * stride + (i % count) * bytes) / (a.normalized ? scale : 1));
  };
  const parts = json.meshes.flatMap(mesh => mesh.primitives.map(p => {
    const positions = get(p.attributes.POSITION), colorAccessor = p.attributes.COLOR_0;
    return { material: p.material, positions, normals: get(p.attributes.NORMAL),
      uvs: p.attributes.TEXCOORD_0 === undefined ? Array(positions.length / 3 * 2).fill(0) : get(p.attributes.TEXCOORD_0),
      colors: colorAccessor === undefined ? Array(positions.length).fill(1) : get(colorAccessor),
      colorSize: colorAccessor === undefined ? 3 : sizes[json.accessors[colorAccessor].type],
      indices: p.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : get(p.indices), box: bounds(positions) };
  }));
  return { json, parts };
}

function colorGroups(model) {
  const groups = new Map();
  for (const part of model.parts) for (let t = 0; t < part.indices.length; t += 3) {
    const first = part.indices[t], factor = model.json.materials[part.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    const color = [0, 1, 2].map(k => +(part.colors[first * part.colorSize + k] * factor[k]).toFixed(5));
    const key = color.join(',');
    if (!groups.has(key)) groups.set(key, { color, positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
    const g = groups.get(key);
    for (let j = 0; j < 3; j++) {
      const v = part.indices[t + j], p = part.positions.slice(v * 3, v * 3 + 3), n = part.normals.slice(v * 3, v * 3 + 3);
      const id = [...p, ...n].map(x => x.toFixed(5)).join(',');
      if (!g.vertices.has(id)) { g.vertices.set(id, g.positions.length / 3); g.positions.push(...p); g.normals.push(...n); g.uvs.push(0, 0); }
      g.indices.push(g.vertices.get(id));
    }
  }
  return [...groups.values()].map(({ vertices, ...p }) => ({ ...p, box: bounds(p.positions) }));
}

function components(part) {
  const tris = part.indices.length / 3, parents = Array.from({ length: tris }, (_, i) => i), seen = new Map();
  const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
  for (let t = 0; t < tris; t++) for (let j = 0; j < 3; j++) {
    const v = part.indices[t * 3 + j], key = part.positions.slice(v * 3, v * 3 + 3).map(x => x.toFixed(4)).join(',');
    if (seen.has(key)) parents[root(t)] = root(seen.get(key)); else seen.set(key, t);
  }
  const groups = new Map();
  for (let t = 0; t < tris; t++) {
    const r = root(t); if (!groups.has(r)) groups.set(r, { positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
    const g = groups.get(r);
    for (let j = 0; j < 3; j++) {
      const v = part.indices[t * 3 + j];
      if (!g.vertices.has(v)) { g.vertices.set(v, g.positions.length / 3); g.positions.push(...part.positions.slice(v * 3, v * 3 + 3)); g.normals.push(...part.normals.slice(v * 3, v * 3 + 3)); g.uvs.push(...part.uvs.slice(v * 2, v * 2 + 2)); }
      g.indices.push(g.vertices.get(v));
    }
  }
  return [...groups.values()].map(({ vertices, ...p }) => ({ ...p, box: bounds(p.positions) }));
}

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
function materialSet(groups, kind, textures) {
  const materials = groups.map((g, i) => ({ name: `bld416 original surface ${i}`, color: [...g.color, 1] })), id = {};
  const add = (key, name, color) => id[key] = materials.push({ name: `bld416 ${name}`, color }) - 1;
  const ids = { source: groups.map((_, i) => i) };
  id.cream = 1;
  id.taupe = 0;
  id.glass = kind === 2 ? 3 : kind === 3 ? 3 : 4;
  id.mast = kind === 2 ? 2 : 3;
  id.door = groups.length > 5 ? 5 : add('door', 'deep blue entry door', rgb(PALETTE.navy, 0.70));
  id.frame = add('frame', 'warm ivory trim', CREAM);
  id.metal = add('metal', 'dark bronze fittings', rgb(PALETTE.charcoal, 0.60));
  id.wood = add('wood', 'warm timber', rgb(PALETTE.clay, 0.78));
  id.signback = add('sign backing', 'deep teal landmark sign panels', [0.105, 0.305, 0.32, 1]);
  id.green = add('green', 'deep green leaves', [0.20, 0.40, 0.16, 1]);
  id.leaf = add('leaf', 'sunlit leaves', [0.39, 0.58, 0.20, 1]);
  id.pot = add('pot', 'terracotta planters', rgb(PALETTE.clay, 0.82));
  id.light = add('light', 'warm door lamps', [1, 0.68, 0.28, 1]);
  id.paper = add('paper', 'notice board paper', rgb(PALETTE.cream, 0.96));
  id.sign = materials.push({ name: 'bld416 shared Korean landmark signs', color: [1, 1, 1, 1], texture: 0 }) - 1;
  return { materials, id, ids };
}

let sharedSign;
async function sharedTextures() {
  if (sharedSign) return sharedSign;
  const { drawing } = await import('../../style.mjs');
  const colors = ['#2d6670', '#8a4f61', '#39756f', '#576b79'];
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f5eddc"/>';
  for (let i = 0; i < 4; i++) {
    const y = i * 48;
    svg += `<rect x="3" y="${y + 2}" width="506" height="44" rx="5" fill="${colors[i]}" stroke="#d9bd82" stroke-width="3"/>`;
    svg += `<text x="256" y="${y + 27}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" font-weight="bold" fill="#fff4d8">${names[i][0]}</text>`;
    svg += `<text x="256" y="${y + 41}" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#f5dca8">${names[i][1]}</text>`;
  }
  svg += '<rect x="4" y="197" width="504" height="25" rx="4" fill="#fff9ec" stroke="#bca77e" stroke-width="2"/><text x="256" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#36565a">전망 안내 · 관람 시간 09:00–22:00</text>';
  svg += '<rect x="4" y="228" width="144" height="24" rx="4" fill="#d9bd82"/><text x="76" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" font-weight="bold" fill="#3b4d4a">12-3 · 안내</text>';
  svg += '<rect x="152" y="228" width="356" height="24" rx="4" fill="#2d6670"/><text x="330" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff4d8">전망대 입구  ·  환영합니다</text></svg>';
  sharedSign = [await drawing(svg, 512, 256)];
  return sharedSign;
}

function emit(part, material) { allParts().push({ ...part, material }); }
function emitOriginal(groups, ids) {
  groups.forEach((group, i) => components(group).forEach(part => emit(part, ids.source[i])));
}
function atlasLabel(mat, x, y, z, w, h, region, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = region;
  p.uvs = [u / 512, (v + rh) / 256, (u + rw) / 512, (v + rh) / 256, (u + rw) / 512, v / 256, u / 512, v / 256];
  return p;
}
function signBoard(M, kind, x, y, wallZ, width = 1.55, height = 0.34) {
  const depth = 0.075, z = wallZ + depth / 2;
  box(M.frame, x, y, z, width + 0.12, height + 0.10, depth);
  box(M.signback, x, y, wallZ + depth + 0.006, width + 0.04, height + 0.025, 0.012);
  atlasLabel(M.sign, x, y, wallZ + depth + 0.018, width, height, [0, kind * 48, 512, 48]);
  for (const sx of [-1, 1]) cylinder(M.metal, x + sx * width / 2, y, wallZ + depth + 0.018, 0.018, 0.012, { axis: 'z', seg: 8, res: 8 });
}
function smallPlaque(M, kind, x, y, wallZ, width = 0.34, height = 0.17) {
  const z = wallZ + 0.036;
  box(M.metal, x, y, wallZ + 0.02, width + 0.06, height + 0.055, 0.04);
  atlasLabel(M.sign, x, y, wallZ + 0.046, width, height, [4, 197, 504, 25]);
  box(M.metal, x - width * 0.32, y - height * 0.23, wallZ + 0.047, 0.035, 0.012, 0.008);
  box(M.metal, x + width * 0.32, y - height * 0.23, wallZ + 0.047, 0.035, 0.012, 0.008);
}

function windowFront(M, x, y, wallZ, width, height) {
  box(M.glass, x, y, wallZ - 0.012, width, height, 0.024);
  for (const sx of [-1, 1]) box(M.frame, x + sx * (width / 2 + 0.026), y, wallZ + 0.024, 0.045, height + 0.10, 0.05);
  for (const sy of [-1, 1]) box(M.frame, x, y + sy * (height / 2 + 0.026), wallZ + 0.024, width + 0.10, 0.045, 0.05);
  box(M.frame, x, y, wallZ + 0.026, 0.026, height, 0.045);
  box(M.frame, x, y - 0.02, wallZ + 0.030, width, 0.024, 0.05);
  // The warm counter, ticket reader and poster sit just inside the opaque original-colour pane.
  box(M.wood, x, y - height * 0.31, wallZ - 0.055, width * 0.72, 0.035, 0.018);
  box(M.green, x - width * 0.20, y + height * 0.06, wallZ - 0.050, width * 0.16, height * 0.31, 0.018);
  box(M.light, x + width * 0.19, y + height * 0.10, wallZ - 0.048, width * 0.11, height * 0.16, 0.018);
}

function doorAndEntry(M, row, { floor = 0.16, wallZ = row.entrance.z - 0.075, width = 1.0, height = 1.88, signY = 2.26, windows = true } = {}) {
  const { x, z } = row.entrance, face = z, jamb = 0.075;
  box(M.door, x, floor + height / 2, face - 0.024, width, height, 0.048);
  for (const s of [-1, 1]) box(M.frame, x + s * (width / 2 + jamb / 2), floor + height / 2, face + 0.018, jamb, height + 0.09, 0.075);
  box(M.frame, x, floor + height + 0.045, face + 0.018, width + jamb * 2, 0.09, 0.075);
  box(M.metal, x, floor + height * 0.68, face + 0.039, width - 0.11, 0.025, 0.014);
  box(M.wood, x + width * 0.30, floor + height * 0.48, face + 0.043, 0.026, 0.18, 0.018);
  // Two shallow steps finish at the catalog entrance marker and stay within the landmark footprint.
  box(M.taupe, x, floor + 0.055, face + 0.055, width + 0.32, 0.11, 0.11);
  box(M.frame, x, floor + 0.027, face + 0.17, width + 0.42, 0.054, 0.12);
  signBoard(M, Number(row.short.match(/twr-0([5-8])/)[1]) - 5, x, signY, wallZ, Math.min(1.52, width + 0.45), 0.28);
  smallPlaque(M, 0, x + width * 0.64, floor + 1.72, wallZ + 0.005, 0.25, 0.13);
  // A warm wall lamp is mounted beside the entry frame.
  const lx = x - width / 2 - 0.18, ly = floor + height - 0.24;
  box(M.metal, lx, ly, face - 0.02, 0.05, 0.18, 0.07);
  box(M.metal, lx, ly + 0.075, face + 0.02, 0.14, 0.035, 0.10);
  box(M.light, lx, ly - 0.02, face + 0.035, 0.085, 0.12, 0.065);
  box(M.metal, lx, ly - 0.085, face + 0.025, 0.13, 0.025, 0.10);
  if (windows) {
    const wy = floor + 1.24, ww = 0.38, wx = width / 2 + 0.38;
    windowFront(M, x - wx, wy, wallZ + 0.005, ww, 0.66);
    windowFront(M, x + wx, wy, wallZ + 0.005, ww, 0.66);
  }
}

function acUnit(M, xWall, y, z) {
  // Back of the case touches the side wall; the grille and pipes sit outside its face.
  box(M.frame, xWall + 0.11, y, z, 0.22, 0.34, 0.48);
  box(M.glass, xWall + 0.226, y + 0.015, z, 0.012, 0.24, 0.35);
  for (let i = -2; i <= 2; i++) box(M.metal, xWall + 0.237, y + i * 0.038, z, 0.012, 0.012, 0.34);
  for (const dz of [-0.15, 0.15]) box(M.metal, xWall + 0.14, y - 0.21, z + dz, 0.06, 0.025, 0.04);
  cylinder(M.metal, xWall + 0.26, y - 0.29, z - 0.19, 0.018, 0.24, { seg: 8, res: 2 });
}

function planter(M, x, z, floor, scale = 1) {
  roundedBox(M.pot, x, floor + 0.12 * scale, z, 0.32 * scale, 0.24 * scale, 0.30 * scale, 0.016 * scale, { seg: 1, res: 0.5 });
  box(M.wood, x, floor + 0.245 * scale, z, 0.27 * scale, 0.018, 0.25 * scale);
  for (let i = 0; i < 3; i++) roundedBox(i === 1 ? M.leaf : M.green, x + Math.cos(i * 2.1) * 0.085 * scale, floor + (0.34 + i * 0.035) * scale, z + Math.sin(i * 2.1) * 0.055 * scale, 0.19 * scale, 0.20 * scale, 0.17 * scale, 0.035 * scale, { seg: 1, res: 0.5 });
}
function bench(M, x, z, floor, angle = 0) {
  const start = allParts().length;
  for (const s of [-1, 1]) {
    box(M.metal, s * 0.36, floor + 0.20, 0, 0.05, 0.40, 0.28);
    box(M.metal, s * 0.36, floor + 0.50, -0.105, 0.04, 0.36, 0.04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, 0, floor + 0.39, -0.11 + i * 0.105, 0.94, 0.045, 0.075);
  for (let i = 0; i < 2; i++) box(M.wood, 0, floor + 0.57 + i * 0.12, -0.105, 0.94, 0.075, 0.035);
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, 0, z] });
}
function bin(M, x, z, floor) {
  roundedBox(M.metal, x, floor + 0.23, z, 0.23, 0.46, 0.22, 0.018, { seg: 1, res: 0.5 });
  box(M.frame, x, floor + 0.47, z, 0.25, 0.035, 0.24);
  box(M.door, x, floor + 0.32, z + 0.114, 0.12, 0.035, 0.008);
}
function infoStand(M, x, z, floor, kind) {
  for (const s of [-1, 1]) box(M.metal, x + s * 0.28, floor + 0.40, z, 0.035, 0.80, 0.035);
  box(M.frame, x, floor + 0.92, z, 0.68, 0.42, 0.075);
  atlasLabel(M.sign, x, floor + 0.92, z + 0.039, 0.61, 0.14, [4, 197, 504, 25]);
  box(M.wood, x, floor + 0.72, z, 0.54, 0.025, 0.035);
  // A small brass number plate keeps the access point easy to find.
  atlasLabel(M.sign, x, floor + 0.53, z + 0.044, 0.25, 0.09, [4, 228, 144, 24]);
}

function frontMullions(M, radius, y0, y1, count = 16) {
  for (let i = 0; i < count; i++) {
    const a = i * Math.PI * 2 / count, mid = (y0 + y1) / 2;
    const p = box(M.frame, radius, mid, 0, 0.028, y1 - y0, 0.035);
    transform(p, { rotY: -a * 180 / Math.PI, about: [0, mid, 0], move: [0, 0, 0] });
    // box's centre follows the turn about the tower axis; the radial face stays a few mm outside the glass.
  }
}

function tubePath(material, points, radius, sides = 4) {
  const P = [], N = [], U = [], I = [], count = points.length;
  const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let j = 0; j < count; j++) {
    const before = points[Math.max(0, j - 1)], after = points[Math.min(count - 1, j + 1)], p = points[j];
    const tangent = norm(after.map((v, k) => v - before[k])), radial = norm([p[0], 0, p[2]]), side = norm(cross(tangent, radial));
    for (let s = 0; s < sides; s++) {
      const a = s * Math.PI * 2 / sides, offset = radial.map((v, k) => (v * Math.cos(a) + side[k] * Math.sin(a)) * radius);
      P.push(...p.map((v, k) => v + offset[k])); N.push(...norm(offset)); U.push(s / sides, j / Math.max(1, count - 1));
    }
  }
  for (let j = 0; j < count - 1; j++) for (let s = 0; s < sides; s++) {
    const a = j * sides + s, b = j * sides + (s + 1) % sides, c = (j + 1) * sides + (s + 1) % sides, d = (j + 1) * sides + s;
    I.push(a, b, c, a, c, d);
  }
  emit({ positions: P, normals: N, uvs: U, indices: I, box: bounds(P) }, material);
}

function tri(material, a, b, c) {
  const u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
  let n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
  const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
  const P = [...a, ...b, ...c];
  emit({ positions: P, normals: [...n, ...n, ...n], uvs: [0, 0, 1, 0, 0, 1], indices: [0, 1, 2], box: bounds(P) }, material);
}

function lathe(M, material, profile, segments = 28) {
  // Flat-colour smooth silhouette, with each vertical strip kept as its own clean surface.
  for (let j = 0; j < profile.length - 1; j++) {
    const [y0, rx0, rz0 = rx0] = profile[j], [y1, rx1, rz1 = rx1] = profile[j + 1], P = [], N = [], U = [], I = [];
    for (const [y, rx, rz] of [[y0, rx0, rz0], [y1, rx1, rz1]]) for (let i = 0; i <= segments; i++) {
      const a = i * Math.PI * 2 / segments, x = rx * Math.cos(a), z = rz * Math.sin(a), n = [Math.cos(a) / Math.max(0.01, rx), 0, Math.sin(a) / Math.max(0.01, rz)], l = Math.hypot(...n);
      P.push(x, y, z); N.push(n[0] / l, n[1], n[2] / l); U.push(i / segments, y);
    }
    for (let i = 0; i < segments; i++) { const a = i, b = i + segments + 1; I.push(a, b + 1, a + 1, a, b, b + 1); } // same winding as kit cylinder
    emit({ positions: P, normals: N, uvs: U, indices: I, box: bounds(P) }, material);
  }
}

function makeCanton(M, row) {
  const W = row.w, D = row.d, H = row.h;
  box(M.taupe, 0, 0.08, 0, W, 0.16, D);
  cylinder(M.glass, 0, 14.12, 0, 0.64, 27.92, { seg: 20, res: 40 });
  const levels = [0.18, 2.98, 5.78, 8.59, 11.39, 14.20, 17.00, 19.81, 22.61, 25.41, 28.22];
  const profile = [[0.18, 4.00, 3.30], [2.98, 3.60, 2.95], [5.78, 3.04, 2.50], [8.59, 2.48, 2.04], [11.39, 1.98, 1.64], [14.20, 1.72, 1.43], [17.00, 1.79, 1.49], [19.81, 2.08, 1.72], [22.61, 2.54, 2.10], [25.41, 3.02, 2.50], [28.22, 3.47, 2.86]];
  const at = y => {
    let i = 0; while (i < profile.length - 2 && y > profile[i + 1][0]) i++;
    const a = profile[i], b = profile[i + 1], t = (y - a[0]) / (b[0] - a[0]);
    return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  };
  const samples = 37;
  for (const direction of [-1, 1]) for (let strand = 0; strand < 18; strand++) {
    const start = strand * Math.PI * 2 / 18, path = [];
    for (let j = 0; j < samples; j++) {
      const t = j / (samples - 1), y = 0.18 + t * (28.22 - 0.18), [rx, rz] = at(y), a = start + direction * t * Math.PI * 1.24;
      path.push([rx * Math.cos(a), y, rz * Math.sin(a)]);
    }
    tubePath(M.cream, path, 0.020, 4);
  }
  for (const y of levels) {
    const [rx, rz] = at(y), path = [];
    for (let j = 0; j <= 36; j++) { const a = j * Math.PI * 2 / 36; path.push([rx * Math.cos(a), y, rz * Math.sin(a)]); }
    tubePath(M.mast, path, 0.036, 4);
  }
  // The original broad, pale-aqua crown and its needle remain the top silhouette.
  // Profile measured from the original: a broad band (r 2.3) rounding into a low dome.
  lathe(M, M.mast, [[26.70, 1.50], [26.90, 2.10], [27.40, 2.30], [28.80, 2.20], [29.20, 1.70], [29.70, 1.30], [30.20, 0.75], [30.40, 0.25]], 28);
  for (let i = 0; i < 28; i++) { const a0 = i * Math.PI * 2 / 28, a1 = (i + 1) * Math.PI * 2 / 28;
    tri(M.mast, [0, 26.70, 0], [1.50 * Math.cos(a0), 26.70, 1.50 * Math.sin(a0)], [1.50 * Math.cos(a1), 26.70, 1.50 * Math.sin(a1)]); }
  cylinder(M.cream, 0, 34.10, 0, 0.21, 7.80, { seg: 12, res: 20 });
  // The original door kiosk stays at the front foot of the tower.
  box(M.door, 0, 1.225, 1.869, 1.81, 2.15, 3.372);
  box(M.cream, 0, 2.34, 2.0365, 1.936, 0.41, 3.707);
  for (const s of [-1, 1]) box(M.door, s * 0.72, 1.225, (3.555 + row.entrance.z) / 2, 0.10, 2.15, row.entrance.z - 3.555);
  doorAndEntry(M, row, { floor: 0.16, wallZ: 3.67, width: 1.30, height: 1.88, signY: 2.38, windows: false });
  acUnit(M, 0.88, 1.26, 3.13);
  infoStand(M, -3.92, 1.10, 0.16, 2);
  planter(M, 4.18, -3.32, 0.16, 0.72);
  planter(M, -4.15, -3.28, 0.16, 0.72);
  bin(M, 3.80, 2.90, 0.16);
}

function detailOriginal(M, row, kind) {
  const { entrance } = row;
  if (kind === 0) {
    doorAndEntry(M, row, { floor: 0.16, wallZ: 1.59, width: 1.18, height: 1.88, signY: 2.30 });
    acUnit(M, 1.35, 1.25, -0.55);
    frontMullions(M, 2.535, 18.20, 19.05, 18);
    infoStand(M, -2.36, 0.30, 0.16, kind);
    planter(M, -2.30, 2.45, 0.16, 0.78); planter(M, 2.33, 2.42, 0.16, 0.78);
    bench(M, 2.28, -0.85, 0.16, -12); bin(M, -2.30, -1.28, 0.16);
    // A small rooftop exhaust and its cap sit on the existing entrance block.
    box(M.metal, -0.92, 2.07, -0.52, 0.18, 0.22, 0.18); box(M.frame, -0.92, 2.20, -0.52, 0.23, 0.035, 0.23);
  } else if (kind === 1) {
    doorAndEntry(M, row, { floor: 0.16, wallZ: 1.48, width: 1.12, height: 1.88, signY: 2.33 });
    frontMullions(M, 3.405, 7.55, 8.44, 20); frontMullions(M, 2.475, 18.15, 19.05, 16); frontMullions(M, 0.90, 24.94, 25.86, 12);
    infoStand(M, -3.72, 1.72, 0.16, kind); planter(M, 3.77, -3.72, 0.16, 0.72); bin(M, -3.74, -3.66, 0.16);
    // The existing three-legged pearl supports remain exposed around every globe.
    cylinder(M.mast, 0, 1.12, -1.18, 0.025, 1.88, { seg: 8, res: 4 });
  } else if (kind === 3) {
    // A compact access booth stays below the tripod, with no new tall shaft through its open legs.
    box(M.cream, 0, 0.98, -0.23, 0.98, 1.64, 0.46);
    box(M.cream, 0, 1.82, -0.23, 1.10, 0.08, 0.55);
    doorAndEntry(M, row, { floor: 0, wallZ: 0, width: 0.70, height: 1.62, signY: 1.88, windows: false });
    windowFront(M, -0.31, 1.06, -0.01, 0.18, 0.56);
    windowFront(M, 0.31, 1.06, -0.01, 0.18, 0.56);
    // A few clean mullions frame the original turquoise observation band.
    frontMullions(M, 3.535, 15.05, 15.92, 16);
    infoStand(M, -2.50, 1.55, 0, kind); planter(M, 2.46, 1.70, 0, 0.75); bench(M, 0, 2.55, 0, 0);
    box(M.metal, 0, 2.10, -0.47, 0.36, 0.20, 0.20); box(M.frame, 0, 2.22, -0.47, 0.40, 0.035, 0.22);
  }
  void entrance;
}

export default async function make(row) {
  const kind = Number(row.short.match(/twr-0([5-8])/)[1]) - 5, textures = await sharedTextures();
  const model = kind === 2 ? null : readOriginal(row.short), groups = model ? colorGroups(model) : [
    { color: TAUPE }, { color: CREAM }, { color: [0.63076, 0.72306, 0.69387] }, { color: [0.37626, 0.59720, 0.63076] },
  ];
  const { materials, id } = materialSet(groups, kind, textures), M = id;
  if (kind === 2) makeCanton(M, row);
  else {
    emitOriginal(groups, { source: groups.map((_, i) => i) });
    detailOriginal(M, row, kind);
  }
  const extent = bounds(allParts().flatMap(p => p.positions));
  const scale = [row.w / (extent.max[0] - extent.min[0]), row.h / (extent.max[1] - extent.min[1]), row.d / (extent.max[2] - extent.min[2])];
  const center = [(extent.min[0] + extent.max[0]) / 2, extent.min[1], (extent.min[2] + extent.max[2]) / 2];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
    p.box = bounds(p.positions);
  }
  return { materials, textures, bake: { strength: 0.15 } };
}
