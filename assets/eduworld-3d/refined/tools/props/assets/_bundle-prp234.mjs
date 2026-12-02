// School counselling, facilities and office staff: retain each source figure
// and its own vertex palette, then finish the original uniform and equipment.
import { readFileSync } from 'node:fs';
import { allParts, box, roundedBox, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const rgb8 = c => c.map(v => Math.max(0, Math.min(255, Math.round(v * 255))));
const colorKey = c => rgb8(c).join(',');
const colorFactor = c => [...c, 1];

function readOriginal(short) {
  const bytes = readFileSync(`${SOURCE}${short}.glb`);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const bin = bytes.subarray(28 + jsonLength);
  const componentSize = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
  const arity = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const size = componentSize[a.componentType], width = arity[a.type], stride = view.byteStride || size * width;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * size;
      let value;
      if (a.componentType === 5126) value = bin.readFloatLE(offset);
      else if (a.componentType === 5125) value = bin.readUInt32LE(offset);
      else if (a.componentType === 5123) value = bin.readUInt16LE(offset);
      else if (a.componentType === 5122) value = bin.readInt16LE(offset);
      else if (a.componentType === 5120) value = bin.readInt8(offset);
      else value = bin.readUInt8(offset);
      if (a.normalized && a.componentType === 5120) value = Math.max(value / 127, -1);
      else if (a.normalized) value /= 2 ** (size * 8) - 1;
      return value;
    }));
  }

  const components = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parent = positions.map((_, i) => i), seen = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = [...p.map(v => v.toFixed(5)), ...colors[i].map(v => v.toFixed(4))].join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const r = root(indices[i]);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(...indices.slice(i, i + 3));
    }
    for (const sourceIndices of groups.values()) {
      const ids = [...new Set(sourceIndices)], min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (const i of ids) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], positions[i][k]); max[k] = Math.max(max[k], positions[i][k]); }
      components.push({ color: colors[ids[0]].slice(0, 3), positions, normals, sourceIndices, min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) });
    }
  }
  return components;
}

// Weld triangle-soup vertices without moving them; geometry bounds and pose
// remain the original's authority, including every head, hair, limb and item.
function sourcePart(component, material) {
  const positions = [], normals = [], uvs = [], indices = [], vertices = new Map(), sums = [];
  for (const old of component.sourceIndices) {
    const p = component.positions[old], n = component.normals[old], key = p.map(v => v.toFixed(5)).join(',');
    const candidates = vertices.get(key) || [];
    let at = candidates.find(i => {
      const length = Math.hypot(...sums[i]) || 1;
      return n.reduce((sum, v, k) => sum + v * sums[i][k] / length, 0) > 0.55;
    });
    if (at === undefined) {
      at = positions.length / 3; positions.push(...p); normals.push(0, 0, 0); uvs.push(p[0] / 0.065, p[1] / 0.065);
      sums.push([0, 0, 0]); candidates.push(at); vertices.set(key, candidates);
    }
    for (let k = 0; k < 3; k++) sums[at][k] += n[k];
    indices.push(at);
  }
  sums.forEach((n, i) => { const length = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) normals[i * 3 + k] = n[k] / length; });
  return { material, positions, normals, uvs, indices, box: { min: [...component.min], max: [...component.max] } };
}

function boundsOf(points) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], points[i + k]); max[k] = Math.max(max[k], points[i + k]);
  }
  return { min, max };
}

function fitCatalog(row) {
  const solid = allParts().filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...solid.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...solid.map(p => p.box.max[k])));
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
    for (let i = 0; i < part.normals.length; i += 3) {
      const n = [0, 1, 2].map(k => part.normals[i + k] / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / length;
    }
    part.box = boundsOf(part.positions);
  }
  return allParts().reduce((n, p) => n + p.positions.length / 3, 0);
}

function sheetTexture(role, variant, paper, ink, accent) {
  const title = role === 'counsellor'
    ? (variant ? '마음 상담' : '상담 기록')
    : role === 'office'
      ? (variant ? '학교 운영' : '행정 지원') : '시설 점검';
  const subtitle = role === 'counsellor' ? '함께 듣고 생각해요' : role === 'office' ? '교직원 안내 자료' : '안전하게 점검해요';
  const p = `rgb(${paper.join(',')})`, i = `rgb(${ink.join(',')})`, a = `rgb(${accent.join(',')})`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="210">
    <rect width="320" height="210" rx="12" fill="${p}"/>
    <rect x="7" y="7" width="306" height="196" rx="10" fill="none" stroke="${a}" stroke-width="5"/>
    <rect x="18" y="17" width="284" height="46" rx="7" fill="${a}"/>
    <text x="160" y="49" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="29" font-weight="bold" fill="${p}">${title}</text>
    <text x="160" y="89" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="17" fill="${i}">${subtitle}</text>
    <path d="M34 108h252M34 137h252M34 166h252" stroke="${a}" stroke-width="3" stroke-linecap="round" opacity=".72"/>
    <rect x="39" y="116" width="10" height="10" rx="2" fill="${i}"/><path d="m41 121 3 3 6-8" stroke="${p}" stroke-width="2" fill="none"/>
    <rect x="39" y="145" width="10" height="10" rx="2" fill="${i}"/><path d="m41 150 3 3 6-8" stroke="${p}" stroke-width="2" fill="none"/>
    <text x="160" y="191" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="15" fill="${i}">차근차근, 함께해요</text>
  </svg>`;
  return drawing(svg, 256, 168);
}

export default async function make(row) {
  const components = readOriginal(row.short), materials = [], materialMap = new Map();
  const mat = color => {
    const key = colorKey(color);
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name: `Original vertex colour ${key}`, color: colorFactor(color) });
    }
    return materialMap.get(key);
  };
  const findColor = target => {
    const component = components.find(c => colorKey(c.color) === target.join(','));
    if (!component) throw new Error(`${row.short}: source colour ${target.join(',')} is absent`);
    return component.color;
  };
  for (const component of components) allParts().push(sourcePart(component, mat(component.color)));

  const ivory = findColor([218, 204, 175]), steel = findColor([85, 109, 118]), ink = findColor([25, 38, 50]);
  const role = row.short.includes('counsellor') ? 'counsellor' : row.short.includes('facilities-worker') ? 'facility' : 'office';
  const variant = row.short.includes('-002-') ? 1 : 0;
  const uniform = components.filter(c => c.size[0] > 0.30 && c.size[1] > 0.36 && c.size[2] > 0.12 && c.center[1] > 0.85 && c.center[1] < 1.4)
    .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  if (!uniform) throw new Error(`${row.short}: could not locate the original uniform torso`);
  const labelTexture = await sheetTexture(role, variant, rgb8(ivory), rgb8(ink), rgb8(steel));
  const labelMaterial = materials.length;
  materials.push({ name: 'Original-ivory Korean staff papers and tags', texture: 0 });
  const textures = [labelTexture];
  const small = (material, x, y, z, w, h, d, r = 0) => r
    ? roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: 0.12, uv: 0.1 })
    : box(material, x, y, z, w, h, d, { uv: 0.1 });
  const tag = (x, y, z, w, h, facing = '+z') => decal(labelMaterial, x, y, z, w, h, facing);

  // Back yoke, front placket and gentle double seams use the source ivory or
  // uniform colour and stay tucked within the original torso silhouette.
  const cloth = mat(uniform.color), ivoryMat = mat(ivory), steelMat = mat(steel), inkMat = mat(ink);
  const seamY = uniform.max[1] - uniform.size[1] * 0.20;
  for (const [z, depth] of [[uniform.max[2] - 0.002, 0.002], [uniform.min[2] + 0.002, 0.002]]) {
    small(ivoryMat, uniform.center[0], seamY, z, uniform.size[0] * 0.60, 0.0025, depth);
    for (const side of [-1, 1]) small(ivoryMat,
      uniform.center[0] + side * uniform.size[0] * 0.30, seamY - 0.018, z,
      0.0022, 0.035, depth);
  }
  for (let i = 0; i < 3; i++) {
    const y = uniform.min[1] + uniform.size[1] * (0.34 + i * 0.11);
    small(ivoryMat, uniform.center[0] + uniform.size[0] * 0.37, y, uniform.max[2] - 0.001,
      0.010, 0.010, 0.002, 0.003);
  }

  // Fine sleeve cuff piping follows each original bent arm without extending
  // its bounds. These components are selected by the source uniform colour.
  const cuffs = components.filter(c => colorKey(c.color) === colorKey(uniform.color)
    && Math.abs(c.center[0] - uniform.center[0]) > 0.15 && c.center[1] > 0.92 && c.center[1] < 1.34
    && c.size[0] > 0.075 && c.size[0] < 0.22 && c.size[1] > 0.085 && c.size[1] < 0.40);
  for (const cuff of cuffs) {
    small(ivoryMat, cuff.center[0], cuff.min[1] + cuff.size[1] * 0.15, cuff.max[2] - 0.001,
      cuff.size[0] * 0.42, 0.0024, 0.002);
    small(ivoryMat, cuff.center[0], cuff.min[1] + cuff.size[1] * 0.21, cuff.max[2] - 0.001,
      cuff.size[0] * 0.35, 0.0016, 0.002);
  }

  // A quiet stitched Korean staff mark on the back of each original uniform.
  tag(uniform.center[0], uniform.max[1] - uniform.size[1] * 0.30, uniform.min[2] - 0.001,
    Math.min(0.15, uniform.size[0] * 0.36), 0.054, '-z');
  const boards = role === 'facility' ? [] : components.filter(c => colorKey(c.color) === colorKey(ivory)
    && c.size[0] > 0.29 && c.size[1] > 0.20 && c.size[2] < 0.07 && c.center[1] > 0.72 && c.center[1] < 1.4)
    .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1]);
  const board = boards[0];
  if (board) {
    const x = board.center[0], z = board.max[2] + 0.003;
    // A real clip, four corner studs and a printed school document keep the
    // source clipboard in the same hands and orientation as its original.
    small(steelMat, x, board.max[1] - board.size[1] * 0.055, z,
      Math.min(0.12, board.size[0] * 0.34), 0.014, 0.006, 0.004);
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) small(steelMat,
      x + dx * board.size[0] * 0.44, board.center[1] + dy * board.size[1] * 0.43, z,
      0.006, 0.006, 0.003, 0.002);
    tag(x, board.center[1] - board.size[1] * 0.045, z + 0.003,
      board.size[0] * 0.70, board.size[1] * 0.55);
    for (let i = 0; i < 3; i++) small(steelMat,
      board.min[0] + board.size[0] * (0.16 + i * 0.08), board.min[1] + board.size[1] * 0.12, z,
      0.012, 0.012, 0.003, 0.002);
    // A slim pen is clipped along the board's own edge, staying on its face.
    const penX = board.max[0] - board.size[0] * 0.075, penZ = z + 0.004;
    small(steelMat, penX, board.center[1] - board.size[1] * 0.015, penZ,
      0.006, board.size[1] * 0.36, 0.003, 0.002);
    small(inkMat, penX, board.center[1] + board.size[1] * 0.17, penZ + 0.001,
      0.008, 0.014, 0.003, 0.002);
  }

  // Shoe piping and two tiny laces on each source shoe, plus narrow sole marks.
  const shoes = components.filter(c => c.center[1] < 0.15 && c.size[0] > 0.10 && c.size[1] < 0.15 && c.size[2] > 0.12);
  for (const shoe of shoes) {
    small(steelMat, shoe.center[0], Math.min(shoe.max[1] - 0.009, 0.019), shoe.max[2] - shoe.size[2] * 0.10,
      shoe.size[0] * 0.56, 0.0024, 0.004);
    for (let i = 0; i < 2; i++) small(ivoryMat, shoe.center[0], shoe.max[1] - 0.021 - i * 0.014,
      shoe.center[2] + shoe.size[2] * 0.12, shoe.size[0] * 0.26, 0.0024, 0.002);
  }

  if (role === 'facility') {
    // Original source-tan tool pouch: add a stitched flap, a small checklist
    // label and its familiar steel fastening. No new carried tool is invented.
    const pouches = components.filter(c => colorKey(c.color) === '154,108,62'
      && c.center[1] > 0.72 && c.center[1] < 1.12 && c.size[0] > 0.08 && c.size[1] > 0.10)
      .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1]);
    const pouch = pouches[0];
    if (pouch) {
      const z = pouch.max[2] - 0.001;
      small(ivoryMat, pouch.center[0], pouch.max[1] - pouch.size[1] * 0.20, z,
        pouch.size[0] * 0.62, 0.0025, 0.002);
      small(steelMat, pouch.center[0], pouch.max[1] - pouch.size[1] * 0.38, z + 0.001,
        0.018, 0.015, 0.003, 0.003);
      tag(pouch.center[0], pouch.center[1] - pouch.size[1] * 0.08, pouch.max[2] + 0.001,
        Math.min(0.075, pouch.size[0] * 0.56), 0.042);
      for (const s of [-1, 1]) small(steelMat,
        pouch.center[0] + s * pouch.size[0] * 0.37, pouch.center[1] - pouch.size[1] * 0.35, z + 0.001,
        0.005, 0.005, 0.003, 0.002);
    }
    const caps = components.filter(c => colorKey(c.color) === colorKey(uniform.color)
      && c.center[1] > 1.55 && c.size[0] > 0.25 && c.size[1] < 0.22)
      .sort((a, b) => b.size[0] * b.size[2] - a.size[0] * a.size[2]);
    const cap = caps[0];
    if (cap) {
      small(ivoryMat, cap.center[0], cap.center[1] - cap.size[1] * 0.18, cap.max[2] - 0.002,
        cap.size[0] * 0.58, 0.003, 0.003);
      for (const side of [-1, 1]) small(steelMat,
        cap.center[0] + side * cap.size[0] * 0.24, cap.center[1] - cap.size[1] * 0.03, cap.max[2] - 0.003,
        0.008, 0.008, 0.003, 0.003);
    }
  }

  const points = fitCatalog(row);
  if (points > 6000) throw new Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  if (textures.length > 6) throw new Error(`${row.short}: ${textures.length} textures exceeds 6`);
  console.log(`${row.short}: ${points} POSITION points; ${textures.length} texture`);
  return { materials, textures, bake: { rays: 32, far: 0.045, strength: 0.10 } };
}
