// Robotics, software and laboratory people: rebuild each original figure from
// its own measured GLB, then add fine, role-specific surface detail.
import { allParts, decal } from '../../kit.mjs';
import { fabricTexture, drawing } from '../../style.mjs';
import { readFileSync } from 'node:fs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const CLOSE = (a, b, e = 0.0001) => a.every((v, i) => Math.abs(v - b[i]) < e);
let texturePromise;

const sharedTextures = () => texturePromise ??= Promise.all([
  fabricTexture([255, 255, 255], { seed: 225, size: 128 }),
  drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#fff"/>
    <g font-family="WenQuanYi Zen Hei" fill="#28333a">
      <rect x="8" y="8" width="240" height="28" rx="6" fill="#e5ebeb"/>
      <circle cx="23" cy="22" r="5" fill="#697c80"/><text x="36" y="27" font-size="14">개발 환경 · 준비</text>
      <path d="M18 54h66m-66 16h104m-104 16h76m-76 16h116m-116 16h72m-72 16h98m-98 16h54m-54 16h108m-108 16h78m-78 16h118" stroke="#64777b" stroke-width="5" stroke-linecap="round"/>
      <path d="M151 55h62m-62 16h44m-44 16h66m-66 16h42m-42 16h70" stroke="#9aa8a8" stroke-width="4" stroke-linecap="round"/>
      <rect x="264" y="8" width="240" height="28" rx="6" fill="#e5ebeb"/>
      <text x="384" y="28" text-anchor="middle" font-size="15">로봇 제어 패널</text>
      <rect x="272" y="48" width="224" height="44" rx="7" fill="#f4f5ef" stroke="#697c80" stroke-width="3"/>
      <text x="286" y="75" font-size="15">모터 상태</text><circle cx="470" cy="70" r="8" fill="#697c80"/>
      <rect x="272" y="103" width="224" height="44" rx="7" fill="#f4f5ef" stroke="#697c80" stroke-width="3"/>
      <text x="286" y="130" font-size="15">센서 확인</text><path d="M427 125h48" stroke="#697c80" stroke-width="5" stroke-linecap="round"/>
      <rect x="272" y="158" width="224" height="44" rx="7" fill="#f4f5ef" stroke="#697c80" stroke-width="3"/>
      <text x="286" y="185" font-size="15">안전 점검</text><circle cx="470" cy="180" r="8" fill="#697c80"/>
      <rect x="8" y="264" width="240" height="28" rx="6" fill="#e5ebeb"/>
      <text x="128" y="284" text-anchor="middle" font-size="15">실험 기록 · 01</text>
      <path d="M20 318h65m-65 18h92m-92 18h50m-50 18h80m-80 18h58" stroke="#596c70" stroke-width="5" stroke-linecap="round"/>
      <rect x="112" y="316" width="116" height="84" rx="8" fill="#f5f4ed" stroke="#77878a" stroke-width="3"/>
      <path d="M126 380l22-27 18 16 22-30 25 41" fill="none" stroke="#77878a" stroke-width="4"/>
      <rect x="264" y="264" width="240" height="28" rx="6" fill="#e5ebeb"/>
      <text x="384" y="284" text-anchor="middle" font-size="15">이름표</text>
      <path d="M280 322h98m-98 18h134m-134 18h84m-84 18h118" stroke="#65777a" stroke-width="5" stroke-linecap="round"/>
    </g>
  </svg>`, 512, 512),
]);

function readGlb(path) {
  const data = readFileSync(path);
  if (data.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not a GLB: ${path}`);
  let json, binary;
  for (let at = 12; at < data.length;) {
    const length = data.readUInt32LE(at), type = data.readUInt32LE(at + 4), chunk = data.subarray(at + 8, at + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString());
    if (type === 0x004e4942) binary = chunk;
    at += 8 + length;
  }
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const kinds = { 5120: [1, 'readInt8', 127], 5121: [1, 'readUInt8', 255], 5122: [2, 'readInt16LE', 32767], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], width = widths[a.type], [bytes, method, divisor] = kinds[a.componentType];
    const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || width * bytes;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = binary[method](start + i * stride + k * bytes);
      return a.normalized ? Math.max(-1, value / divisor) : value;
    }));
  };
  return { json, accessor };
}

function connectedSourceParts(glb) {
  const result = [];
  for (const [primitive, p] of glb.json.meshes[0].primitives.entries()) {
    const positions = glb.accessor(p.attributes.POSITION), normals = glb.accessor(p.attributes.NORMAL);
    const colors = glb.accessor(p.attributes.COLOR_0), indices = glb.accessor(p.indices).flat();
    const colorWidth = glb.json.accessors[p.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
    const factor = glb.json.materials[p.material].pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const parent = positions.map((_, i) => i), seen = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    positions.forEach((v, i) => {
      const c = colors[i].slice(0, 3), key = `${v.map(x => x.toFixed(6)).join(',')}/${c.map(x => x.toFixed(5)).join(',')}`;
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    positions.forEach((_, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
    for (const vertices of groups.values()) {
      const membership = new Set(vertices), triangles = [];
      for (let i = 0; i < indices.length; i += 3) if (membership.has(indices[i])) triangles.push(indices.slice(i, i + 3));
      const min = [0, 1, 2].map(k => Math.min(...vertices.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...vertices.map(i => positions[i][k])));
      result.push({ primitive, sourceMaterial: p.material, vertices, triangles, positions, normals,
        color: colors[vertices[0]].slice(0, 3).map((v, k) => v * factor[k]), min, max,
        size: min.map((v, k) => max[k] - v), center: min.map((v, k) => (v + max[k]) / 2) });
    }
  }
  return result;
}

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  return { min, max };
}
const norm = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
const colorKey = (color, texture) => `${color.map(v => v.toFixed(6)).join(',')}/${texture ?? '-'}`;

function sourceGeometry(part, material, mapPoint, region) {
  const positions = [], normals = [], uvs = [], indices = [], byPosition = new Map(), accumulated = [];
  const vertexRemap = new Map();
  for (const index of part.vertices) {
    const p = mapPoint(part.positions[index]), key = p.map(v => v.toFixed(7)).join(',');
    let output = byPosition.get(key);
    if (output === undefined) {
      output = positions.length / 3; byPosition.set(key, output); positions.push(...p); accumulated.push([0, 0, 0]);
      uvs.push(p[0] * 18, p[1] * 18);
    }
    const n = part.normals[index]; for (let k = 0; k < 3; k++) accumulated[output][k] += n[k];
    vertexRemap.set(index, output);
  }
  for (let i = 0; i < accumulated.length; i++) normals.push(...norm(accumulated[i]));
  for (const tri of part.triangles) indices.push(...tri.map(i => vertexRemap.get(i)));
  const geometry = { material, positions, normals, uvs, indices, box: bounds(positions), sourceIndex: part.index };
  if (region) {
    const [rx, ry, rw, rh] = region, [xmin, ymin] = part.min, [xmax, ymax] = part.max;
    const sx = Math.max(0.0001, xmax - xmin), sy = Math.max(0.0001, ymax - ymin);
    for (let i = 0; i < positions.length; i += 3) {
      const normalZ = part.normals[part.vertices.find(v => vertexRemap.get(v) === i / 3)]?.[2] ?? 0;
      const front = normalZ > 0.55;
      const px = Math.max(0, Math.min(1, (positions[i] - xmin) / sx));
      const py = Math.max(0, Math.min(1, (positions[i + 1] - ymin) / sy));
      const r = front ? region : [0.91, 0.91, 0.07, 0.07];
      uvs[i / 3 * 2] = r[0] + px * r[2];
      uvs[i / 3 * 2 + 1] = r[1] + (1 - py) * r[3];
    }
  }
  allParts().push(geometry); return geometry;
}

function surfaceZ(geometry, x, y, front = true) {
  const hits = [], P = geometry.positions, I = geometry.indices;
  for (let i = 0; i < I.length; i += 3) {
    const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3;
    const den = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
    if (Math.abs(den) < 1e-12) continue;
    const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / den;
    const v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / den;
    if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) hits.push(u * P[a + 2] + v * P[b + 2] + (1 - u - v) * P[c + 2]);
  }
  if (hits.length) return front ? Math.max(...hits) : Math.min(...hits);
  return front ? geometry.box.max[2] : geometry.box.min[2];
}

function addRibbon(target, material, a, b, width, front = true, limits) {
  const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
  if (length < 0.0001) return;
  const ox = -dy / length * width / 2, oy = dx / length * width / 2;
  const xy = [[a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy], [b[0] + ox, b[1] + oy], [a[0] + ox, a[1] + oy]];
  const positions = xy.flatMap(([x0, y0]) => {
    const x = Math.max(target.box.min[0] + 0.0002, Math.min(target.box.max[0] - 0.0002, x0));
    const y = Math.max(target.box.min[1] + 0.0002, Math.min(target.box.max[1] - 0.0002, y0));
    const z0 = surfaceZ(target, x, y, front) + (front ? 0.00018 : -0.00018);
    const z = limits ? Math.max(limits[0][2], Math.min(limits[1][2], z0)) : z0;
    return [x, y, z];
  });
  const n = [0, 0, front ? 1 : -1], made = { material, positions, normals: [...n, ...n, ...n, ...n],
    uvs: [0, 1, 1, 1, 1, 0, 0, 0], indices: front ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2], decal: true, box: bounds(positions) };
  allParts().push(made);
}

function addDot(target, material, x, y, radius, limits) {
  const positions = [], normals = [], uvs = [], indices = [], count = 8;
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI * 2, px = Math.max(target.box.min[0] + 0.0003, Math.min(target.box.max[0] - 0.0003, x + Math.cos(a) * radius));
    const py = Math.max(target.box.min[1] + 0.0003, Math.min(target.box.max[1] - 0.0003, y + Math.sin(a) * radius));
    let z = surfaceZ(target, px, py) + 0.00018;
    if (limits) z = Math.max(limits[0][2], Math.min(limits[1][2], z));
    positions.push(px, py, z); normals.push(0, 0, 1); uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 - Math.sin(a) * 0.5);
  }
  const centerZ = positions.filter((_, i) => i % 3 === 2).reduce((s, v) => s + v, 0) / count;
  positions.push(x, y, centerZ); normals.push(0, 0, 1); uvs.push(0.5, 0.5);
  const center = count;
  for (let i = 0; i < count; i++) indices.push(center, i, (i + 1) % count);
  allParts().push({ material, positions, normals, uvs, indices, decal: true, box: bounds(positions) });
}

function addSurfaceCard(target, material, x, y, w, h, region, limits) {
  const xy = [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
  const positions = xy.flatMap(([px, py]) => {
    const sx = Math.max(target.box.min[0] + 0.0002, Math.min(target.box.max[0] - 0.0002, px));
    const sy = Math.max(target.box.min[1] + 0.0002, Math.min(target.box.max[1] - 0.0002, py));
    let z = surfaceZ(target, sx, sy) + 0.00016;
    if (limits) z = Math.max(limits[0][2], Math.min(limits[1][2], z));
    return [sx, sy, z];
  });
  const [u, v, uw, vh] = region;
  allParts().push({ material, positions, normals: [0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1],
    uvs: [u, v + vh, u + uw, v + vh, u + uw, v, u, v], indices: [0, 1, 2, 0, 2, 3], decal: true, box: bounds(positions) });
}

function setRegionUv(part, region) {
  const [rx, ry, rw, rh] = region;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = rx + part.uvs[i] * rw;
    part.uvs[i + 1] = ry + part.uvs[i + 1] * rh;
  }
}

export default async function make(row) {
  const glb = readGlb(`${SOURCE}/${row.short}.glb`), raw = connectedSourceParts(glb);
  const sourceMin = [0, 1, 2].map(k => Math.min(...raw.map(p => p.min[k])));
  const sourceMax = [0, 1, 2].map(k => Math.max(...raw.map(p => p.max[k])));
  const scale = [row.w / (sourceMax[0] - sourceMin[0]), row.h / (sourceMax[1] - sourceMin[1]), row.d / (sourceMax[2] - sourceMin[2])];
  const sourceCenter = sourceMin.map((v, k) => k === 1 ? v : (v + sourceMax[k]) / 2);
  const mapPoint = p => p.map((v, k) => (v - sourceCenter[k]) * scale[k]);
  const source = raw.map((p, index) => {
    const min = mapPoint(p.min), max = mapPoint(p.max);
    return { ...p, index, min, max, size: min.map((v, k) => max[k] - v), center: min.map((v, k) => (v + max[k]) / 2) };
  });
  const torso = source[13], outfit = torso.color, pants = source[0].color;
  const role = row.short.includes('robotics') ? 'robotics' : row.short.includes('software') ? 'software' : 'laboratory';
  const activity = row.short.includes('-002-'), limits = [[-row.w / 2, 0, -row.d / 2], [row.w / 2, row.h, row.d / 2]];
  const materials = [], materialIds = new Map();
  const mat = (name, color, texture) => {
    const key = colorKey(color, texture);
    if (!materialIds.has(key)) {
      materialIds.set(key, materials.length);
      materials.push({ name, color: [...color, 1], ...(texture === undefined ? {} : { texture }) });
    }
    return materialIds.get(key);
  };
  const seam = mat('Original uniform · tonal stitching', outfit.map(v => v * 0.78));
  const stitch = mat('Original trouser · raised seam', pants.map(v => Math.min(1, v * 1.42)));
  const ivory = source.find(p => p.color[0] > 0.72 && p.color[1] > 0.64 && p.color[2] > 0.52)?.color || outfit;
  const equipmentInk = source.find(p => p.color[0] < 0.14 && p.color[1] < 0.18 && p.color[2] < 0.20)?.color || pants;
  const paper = mat('Original warm cream · insignia', ivory);
  const ink = mat('Original deep equipment tone · fine detail', equipmentInk);
  const uiRegion = role === 'software' ? [0.01, 0.01, 0.48, 0.48] : role === 'robotics' ? [0.51, 0.01, 0.48, 0.48] : [0.01, 0.51, 0.48, 0.48];
  const uiMaterial = color => mat('Original-colour printed equipment detail', color, 1);
  const built = source.map(part => {
    const isGarment = CLOSE(part.color, outfit);
    let texture;
    if (isGarment) texture = 0;
    let region;
    if (role === 'robotics' && part.index === (activity ? 55 : 50)) { texture = 1; region = uiRegion; }
    if (role === 'software' && part.color[0] > 0.40 && part.color[1] > 0.54 && part.color[2] > 0.56 && part.size[0] > row.w * 0.40 && part.size[1] > row.h * 0.10) { texture = 1; region = uiRegion; }
    const material = mat(isGarment ? 'Original garment colour · soft weave' : `Original figure colour · ${part.index}`, part.color, texture);
    const geometry = sourceGeometry(part, material, mapPoint, region);
    part.geometry = geometry;
    return geometry;
  });

  const scaled = row.h / (activity ? 1.78 : 1.74), [tx, ty] = torso.center, [tw, th] = torso.size;
  const seamWidth = 0.0016 * scaled, epsilon = 0.00018;
  const line = (part, a, b, width = seamWidth, front = true, material = seam) => addRibbon(part.geometry, material, a, b, width, front, limits);
  // Shoulder yokes, side seams, hem and a small stitched chest pocket follow
  // the source torso's own front and rear surfaces.
  for (const front of [true, false]) {
    line(torso, [tx - tw * 0.34, ty + th * 0.31], [tx, ty + th * 0.34], seamWidth, front);
    line(torso, [tx, ty + th * 0.34], [tx + tw * 0.34, ty + th * 0.31], seamWidth, front);
    line(torso, [tx - tw * 0.38, ty - th * 0.36], [tx + tw * 0.38, ty - th * 0.36], seamWidth * 0.8, front);
    for (const side of [-1, 1]) line(torso, [tx + side * tw * 0.43, ty - th * 0.22], [tx + side * tw * 0.42, ty + th * 0.22], seamWidth * 0.75, front);
  }
  if (role === 'laboratory') {
    for (const side of [-1, 1]) {
      line(torso, [tx + side * tw * 0.08, ty + th * 0.39], [tx + side * tw * 0.28, ty + th * 0.10], seamWidth * 1.08, true);
      line(torso, [tx + side * tw * 0.28, ty + th * 0.10], [tx + side * tw * 0.34, ty - th * 0.34], seamWidth * 0.88, true);
    }
  }
  const pocketX = tx - tw * 0.23, pocketY = ty + th * 0.03;
  const pocketW = tw * 0.23, pocketH = th * 0.15;
  for (const [a, b] of [
    [[pocketX - pocketW / 2, pocketY + pocketH / 2], [pocketX + pocketW / 2, pocketY + pocketH / 2]],
    [[pocketX - pocketW / 2, pocketY - pocketH / 2], [pocketX + pocketW / 2, pocketY - pocketH / 2]],
    [[pocketX - pocketW / 2, pocketY - pocketH / 2], [pocketX - pocketW / 2, pocketY + pocketH / 2]],
    [[pocketX + pocketW / 2, pocketY - pocketH / 2], [pocketX + pocketW / 2, pocketY + pocketH / 2]],
  ]) line(torso, a, b, seamWidth * 0.72, true);
  addSurfaceCard(torso.geometry, uiMaterial(ivory), tx + tw * 0.275, ty + th * 0.20,
    tw * 0.19, th * 0.115, [0.51, 0.51, 0.48, 0.48], limits);
  const buttons = role === 'laboratory' ? 2 : 3;
  for (let i = 0; i < buttons; i++) addDot(torso.geometry, ink, tx + tw * 0.10, ty + th * (0.16 - i * 0.17), 0.0031 * scaled, limits);
  const cuffs = source.filter(p => CLOSE(p.color, outfit) && p.size[0] > 0.055 && p.size[0] < 0.13 &&
    p.size[1] > 0.065 && Math.abs(p.center[0] - tx) > tw * 0.45 && p.center[1] < ty);
  for (const cuff of cuffs) {
    const x = cuff.center[0], y = cuff.center[1], half = cuff.size[0] * 0.24;
    for (const front of [true, false]) {
      line(cuff, [x - half, y - cuff.size[1] * 0.17], [x + half, y - cuff.size[1] * 0.17], seamWidth * 0.78, front);
      line(cuff, [x - half, y - cuff.size[1] * 0.24], [x + half, y - cuff.size[1] * 0.24], seamWidth * 0.55, front);
    }
  }
  // Pant creases, knee bar tacks and shoe welts stay inside the original limbs.
  for (const index of [1, 7]) {
    const leg = source[index], x = leg.center[0];
    line(leg, [x, leg.min[1] + leg.size[1] * 0.18], [x, leg.max[1] - leg.size[1] * 0.10], seamWidth * 0.66, true, stitch);
    line(leg, [x - leg.size[0] * 0.25, leg.center[1]], [x + leg.size[0] * 0.25, leg.center[1]], seamWidth * 0.6, true, stitch);
  }
  for (const index of [0, 6]) {
    const foot = source[index], x = foot.center[0], y = foot.min[1] + foot.size[1] * 0.24;
    line(foot, [x - foot.size[0] * 0.30, y], [x + foot.size[0] * 0.30, y], seamWidth * 0.7, true, stitch);
    line(foot, [x - foot.size[0] * 0.12, y + foot.size[1] * 0.20], [x + foot.size[0] * 0.12, y + foot.size[1] * 0.20], seamWidth * 0.65, true, stitch);
  }

  if (role === 'software') {
    const laptopBase = source.find(p => p.size[0] > row.w * 0.48 && p.size[2] > row.d * 0.26 && p.size[1] < row.h * 0.04);
    if (laptopBase) {
      const keyMat = mat('Original dark trouser-blue · keyboard keys', pants);
      const top = laptopBase.max[1] + epsilon, cols = 9, rows = 3;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const x = laptopBase.center[0] + (c - (cols - 1) / 2) * laptopBase.size[0] * 0.066;
        const z = laptopBase.center[2] + laptopBase.size[2] * (0.16 + r * 0.105);
        const p = decal(keyMat, x, top, z, laptopBase.size[0] * 0.043, laptopBase.size[2] * 0.047, 'up');
        for (let i = 1; i < p.positions.length; i += 3) p.positions[i] = Math.min(limits[1][1], p.positions[i]);
        p.box = bounds(p.positions);
      }
      decal(mat('Original equipment frame · trackpad', source.find(p => p.color[0] < 0.4 && p.color[1] < 0.5)?.color || pants),
        laptopBase.center[0], Math.min(limits[1][1], top), laptopBase.center[2] + laptopBase.size[2] * 0.48,
        laptopBase.size[0] * 0.25, laptopBase.size[2] * 0.105, 'up');
    }
  }

  if (role === 'laboratory') {
    const tubes = source.filter(p => p.color[0] > 0.40 && p.color[1] > 0.54 && p.color[2] > 0.56 && p.size[1] > row.h * 0.075 && p.size[0] < row.w * 0.12);
    for (const tube of tubes) {
      for (const t of [0.37, 0.50, 0.63]) {
        const y = tube.min[1] + tube.size[1] * t, half = tube.size[0] * (t === 0.50 ? 0.27 : 0.17);
        line(tube, [tube.center[0] - half, y], [tube.center[0] + half, y], seamWidth * 0.8, true);
      }
      if (Math.abs(tube.center[0]) < row.w * 0.19) addSurfaceCard(tube.geometry, uiMaterial(ivory), tube.center[0], tube.center[1],
        tube.size[0] * 0.78, tube.size[1] * 0.15, [0.01, 0.51, 0.48, 0.48], limits);
    }
    const tray = source.find(p => p.color[0] < 0.40 && p.color[1] > 0.37 && p.color[2] > 0.39 && p.size[0] > row.w * 0.60 && p.size[2] > row.d * 0.38 && p.size[1] < row.h * 0.04);
    if (tray) {
      const labelMaterial = uiMaterial(ivory), x = tray.center[0] - tray.size[0] * 0.30;
      const z = tray.center[2] + tray.size[2] * 0.29, y = Math.min(limits[1][1], tray.max[1] + epsilon);
      const tag = decal(labelMaterial, x, y, z, tray.size[0] * 0.16, tray.size[2] * 0.13, 'up');
      setRegionUv(tag, [0.01, 0.51, 0.48, 0.48]);
      for (let i = 1; i < tag.positions.length; i += 3) tag.positions[i] = y;
      tag.box = bounds(tag.positions);
    }
  }

  if (role === 'robotics') {
    // The original panel buttons and stripe layout remain in front of the new
    // screen print; corner fasteners sit inside its existing cream face.
    const panel = source[activity ? 55 : 50];
    for (const side of [-1, 1]) for (const high of [-1, 1]) {
      const x = panel.center[0] + side * panel.size[0] * 0.43;
      const y = panel.center[1] + high * panel.size[1] * 0.41;
      addDot(panel.geometry, ink, x, y, 0.0022 * scaled, limits);
    }
  }

  const textures = await sharedTextures();
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} POSITION points exceeds the 6000-point bundle limit`);
  if (textures.length > 6) throw new Error(`${row.short}: ${textures.length} textures exceeds the six-texture bundle limit`);
  if (materials.length > 24) throw new Error(`${row.short}: unexpected material growth (${materials.length})`);
  let maxDeviation = 0;
  for (const part of source) {
    const actual = bounds(part.geometry.positions);
    for (let k = 0; k < 3; k++) maxDeviation = Math.max(maxDeviation, Math.abs(actual.min[k] - part.min[k]), Math.abs(actual.max[k] - part.max[k]));
  }
  if (maxDeviation > 0.00002) throw new Error(`${row.short}: a rebuilt original part changed bounds by ${maxDeviation.toFixed(7)}m`);
  console.log(`  ${source.length} original components preserved; ${points} POSITION points; ${textures.length} shared textures; maximum original-part bound deviation ${maxDeviation.toFixed(7)}m`);
  return { materials, textures, bake: { rays: 28, far: row.h * 0.045, strength: 0.22 } };
}
