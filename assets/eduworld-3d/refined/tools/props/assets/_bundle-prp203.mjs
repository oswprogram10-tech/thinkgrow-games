// Orchard, field-crop and forestry workers. Keep every source mesh and its
// per-vertex palette, then add small job details within the source silhouette.
import { readFileSync } from 'node:fs';
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const TYPES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const COMPONENT_BYTES = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };

function readOriginal(short) {
  const bytes = readFileSync(`${SOURCE}${short}.glb`);
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw Error(`${short}: source is not a GLB`);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength));
  const bin = bytes.subarray(28 + jsonLength);
  const readValue = (offset, type) => {
    if (type === 5126) return bin.readFloatLE(offset);
    if (type === 5125) return bin.readUInt32LE(offset);
    if (type === 5123) return bin.readUInt16LE(offset);
    if (type === 5122) return bin.readInt16LE(offset);
    if (type === 5121) return bin.readUInt8(offset);
    if (type === 5120) return bin.readInt8(offset);
    throw Error(`unsupported source accessor type ${type}`);
  };
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const bytesPerValue = COMPONENT_BYTES[a.componentType], stride = view.byteStride || bytesPerValue * TYPES[a.type];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: TYPES[a.type] }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * bytesPerValue;
      let value = readValue(offset, a.componentType);
      if (a.normalized) value = a.componentType === 5120 ? Math.max(-1, value / 127) : value / (2 ** (bytesPerValue * 8) - 1);
      return value;
    }));
  };

  const components = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = positions.map((_, i) => i), seen = new Map();
    const root = i => {
      let n = i;
      while (parents[n] !== n) { parents[n] = parents[parents[n]]; n = parents[n]; }
      return n;
    };
    const join = (a, b) => { parents[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = [...p.map(v => v.toFixed(5)), ...colors[i].slice(0, 3).map(v => v.toFixed(4))].join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const key = root(indices[i]);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(...indices.slice(i, i + 3));
    }
    for (const sourceIndices of groups.values()) {
      const ids = [...new Set(sourceIndices)];
      const min = [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k])));
      components.push({
        color: colors[ids[0]].slice(0, 3), positions, normals, sourceIndices, min, max,
        uniquePositions: new Set(ids.map(i => positions[i].map(v => v.toFixed(5)).join(','))).size,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
      });
    }
  }
  return components;
}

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
      at = positions.length / 3;
      positions.push(...p); normals.push(0, 0, 0); uvs.push(p[0] / 0.065, p[1] / 0.065);
      sums.push([0, 0, 0]); candidates.push(at); vertices.set(key, candidates);
    }
    for (let k = 0; k < 3; k++) sums[at][k] += n[k];
    indices.push(at);
  }
  sums.forEach((n, i) => {
    const length = Math.hypot(...n) || 1;
    for (let k = 0; k < 3; k++) normals[i * 3 + k] = n[k] / length;
  });
  return { material, positions, normals, uvs, indices, box: { min: [...component.min], max: [...component.max] } };
}

const colorKey = rgb => rgb.map(v => Math.round(v * 255)).join('/');
const equalColor = (a, b) => colorKey(a) === colorKey(b);

function boundsOf(components) {
  const min = [0, 1, 2].map(k => Math.min(...components.map(c => c.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...components.map(c => c.max[k])));
  return { min, max };
}

function surfaceAlong(component, axis, x, y, back = false) {
  const axes = axis === 1 ? [0, 2] : [0, 1];
  let best = back ? Infinity : -Infinity;
  for (let i = 0; i < component.sourceIndices.length; i += 3) {
    const source = component.sourceIndices.slice(i, i + 3).map(j => component.positions[j]);
    const [a, b, c] = source.map(p => [p[axes[0]], p[axes[1]]]);
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    const z = u * source[0][axis] + v * source[1][axis] + (1 - u - v) * source[2][axis];
    best = back ? Math.min(best, z) : Math.max(best, z);
  }
  return Number.isFinite(best) ? best : back ? component.min[axis] : component.max[axis];
}
const surfaceZ = (component, x, y, back = false) => surfaceAlong(component, 2, x, y, back);
const surfaceY = (component, x, z) => surfaceAlong(component, 1, x, z);

function labelAtlas() {
  const paper = '#daccaf', ink = '#192632', trim = '#556d76';
  const words = [
    ['과수원', '수확 기록'], ['열매 확인', '작업표'], ['과수원', '안전 작업'], ['손수확', '품질 확인'],
    ['논밭 관리', '생육 점검'], ['작물 확인', '작업 기록'], ['논밭 관리', '안전 작업'], ['농작물', '현장 점검'],
    ['산림 관리', '숲 지킴이'], ['수목 점검', '작업 기록'], ['산림 관리', '안전 작업'], ['숲 가꾸기', '현장 확인'],
    ['작업자', '안전 장비'], ['오늘도', '안전하게'], ['점검 완료', '작업팀 01'], ['함께 지켜요', '우리 숲'],
  ];
  let cells = '';
  for (let i = 0; i < words.length; i++) {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    cells += `<g transform="translate(${x} ${y})"><rect x="5" y="5" width="118" height="118" rx="14" fill="${paper}"/><rect x="8" y="8" width="112" height="112" rx="12" fill="none" stroke="${trim}" stroke-width="4"/><path d="M19 29h20m-10-10v20" stroke="${trim}" stroke-width="3" stroke-linecap="round"/><text x="75" y="39" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="${ink}">${words[i][0]}</text><path d="M20 52h88" stroke="${trim}" stroke-width="2"/><text x="64" y="80" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${ink}">${words[i][1]}</text><text x="64" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="11" fill="${trim}">현장 확인</text></g>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${paper}"/>${cells}</svg>`, 512, 512);
}

function finishTextures() {
  // White backgrounds retain the exact source baseColorFactors. Only tiny
  // neutral threads and grain lines darken them; no hue is shifted.
  return [
    drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><defs><pattern id="f" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fff"/><path d="M0 2h8M2 0v8" stroke="#f6f6f6" stroke-width="0.7"/><path d="M0 6h8M6 0v8" stroke="#fbfbfb" stroke-width="0.6"/></pattern></defs><rect width="128" height="128" fill="url(#f)"/></svg>', 128, 128),
    drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><defs><pattern id="s" width="16" height="8" patternUnits="userSpaceOnUse"><rect width="16" height="8" fill="#fff"/><path d="m-8 0 8 4 8-4 8 4 8-4M-8 4l8 4 8-4 8 4 8-4" fill="none" stroke="#e9e9e9" stroke-width="0.8"/></pattern></defs><rect width="128" height="128" fill="url(#s)"/></svg>', 128, 128),
    drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fff"/><g fill="none" stroke="#ededed" stroke-width="0.7"><path d="M0 14c35-5 50 6 81 0s28-2 47 0M0 31c32 3 58-4 84 0s24 2 44 0M0 46c39-3 52 5 82 0s31-2 46 0M0 68c35-5 50 6 81 0s28-2 47 0M0 91c32 3 58-4 84 0s24 2 44 0M0 113c39-3 52 5 82 0s31-2 46 0"/></g></svg>', 128, 128),
  ];
}

export default async function make(row) {
  const components = readOriginal(row.short), bounds = boundsOf(components);
  const short = row.short;
  const role = short.includes('orchard-worker') ? 'orchard' : short.includes('field-crop-farmer') ? 'field' : 'forest';
  const activity = short.endsWith('002-v1');
  const shirt = components.find(c => c.size[0] > 0.39 && c.size[1] > 0.40 && c.center[1] > 0.95 && c.center[1] < 1.28);
  if (!shirt) throw Error(`${short}: original torso component not found`);
  const materials = [], materialByColor = new Map();
  const matFor = (color, texture) => {
    const key = `${colorKey(color)}:${texture ?? 'plain'}`;
    if (!materialByColor.has(key)) {
      materialByColor.set(key, materials.length);
      materials.push({ name: `source color ${key}`, color: [...color, 1], ...(texture !== undefined ? { texture } : {}) });
    }
    return materialByColor.get(key);
  };
  const ivoryColor = [218 / 255, 204 / 255, 175 / 255];
  const earthColor = [154 / 255, 108 / 255, 62 / 255];
  const isHat = c => c.center[1] > row.h * 0.91 && c.size[0] > 0.25 && c.size[1] < 0.20;
  const isBasket = c => role === 'orchard' && equalColor(c.color, earthColor) && c.size[0] > 0.28 && c.center[1] < 0.82;
  const isCloth = c => equalColor(c.color, shirt.color) ||
    (equalColor(c.color, [25 / 255, 38 / 255, 50 / 255]) && c.size[1] > 0.20 && c.center[1] < 0.91) ||
    (equalColor(c.color, ivoryColor) && c.size[1] > 0.14 && c.center[1] < 1.40 && c.size[0] > 0.02) ||
    (equalColor(c.color, earthColor) && c.size[0] > 0.09 && c.size[0] < 0.18 && c.size[1] > 0.12);
  for (const c of components) {
    const finish = isHat(c) ? 2 : isBasket(c) || (role === 'field' && equalColor(c.color, earthColor) && c.size[1] > 0.28) ? 3 : isCloth(c) ? 1 : undefined;
    const material = matFor(c.color, finish);
    // Box-like source equipment gets only a 2–4 mm edge radius, preserving
    // its exact placement and bounds; every body mesh keeps its source vertices.
    const soften = c.uniquePositions === 8 && (isBasket(c) || (isCloth(c) && c.size[2] > 0.012) ||
      (equalColor(c.color, [85 / 255, 109 / 255, 118 / 255]) && c.size[0] > 0.07));
    if (soften) {
      const r = Math.min(0.004, ...c.size.map(v => v * 0.15));
      roundedBox(material, ...c.center, c.size[0], c.size[1], c.size[2], r, { seg: 1, res: 8, uv: 0.065 });
    } else allParts().push(sourcePart(c, material));
  }

  const labelMaterial = materials.length;
  materials.push({ name: 'Korean work labels', texture: 0 });
  const sourceMat = rgb => {
    const component = components.find(c => equalColor(c.color, rgb.map(v => v / 255)));
    if (!component) throw Error(`${row.short}: missing original detail color ${rgb.join('/')}`);
    return matFor(component.color);
  };
  const ivory = sourceMat([218, 204, 175]);
  const steel = sourceMat([85, 109, 118]);
  const dark = sourceMat([25, 38, 50]);
  const textures = [await labelAtlas(), ...await Promise.all(finishTextures())];

  const within = (x, y, z, w, h, d, pad = -0.0015) =>
    x - w / 2 >= bounds.min[0] + pad && x + w / 2 <= bounds.max[0] - pad &&
    y - h / 2 >= bounds.min[1] + pad && y + h / 2 <= bounds.max[1] - pad &&
    z - d / 2 >= bounds.min[2] + pad && z + d / 2 <= bounds.max[2] - pad;
  const addBox = (material, x, y, z, w, h, d) => {
    if (!within(x, y, z, w, h, d)) return null;
    return box(material, x, y, z, w, h, d, { uv: 0.08 });
  };
  const addPin = (material, x, y, z, radius = 0.004, depth = 0.003) => {
    if (!within(x, y, z, radius * 2, radius * 2, depth)) return null;
    return cylinder(material, x, y, z, radius, depth, { axis: 'z', seg: 8, bevel: 0, res: 1 });
  };
  const addBadge = (component, tile, x, y, w, h, back = false) => {
    const part = decal(labelMaterial, x, y, 0, w, h, back ? '-z' : '+z');
    const tx = tile % 4, ty = Math.floor(tile / 4);
    // A small grid conforms to the real source surface, preventing clipped
    // label corners on the round crown and angled sleeves.
    const cols = component.uniquePositions === 8 ? 1 : 4, rows = component.uniquePositions === 8 ? 1 : 3;
    part.positions = []; part.normals = []; part.uvs = []; part.indices = [];
    for (let iy = 0; iy <= rows; iy++) for (let ix = 0; ix <= cols; ix++) {
      const u = ix / cols, v = iy / rows;
      const px = x + (back ? -1 : 1) * (u - 0.5) * w, py = y + (v - 0.5) * h;
      const pz = surfaceZ(component, px, py, back) + (back ? -0.0003 : 0.0003);
      part.positions.push(px, py, pz);
      part.normals.push(0, 0, back ? -1 : 1);
      part.uvs.push((u * 0.96 + 0.02 + tx) / 4, ((1 - v) * 0.96 + 0.02 + ty) / 4);
    }
    for (let iy = 0; iy < rows; iy++) for (let ix = 0; ix < cols; ix++) {
      const a = iy * (cols + 1) + ix, b = a + 1, c = a + cols + 1, d = c + 1;
      part.indices.push(a, b, d, a, d, c);
    }
    part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
    return part;
  };
  const lineOn = (component, material, x, y, w, h, back = false) => {
    const faceZ = surfaceZ(component, x, y, back);
    const d = 0.0024, z = faceZ + (back ? d * 0.25 : -d * 0.25);
    return addBox(material, x, y, z, w, h, d);
  };

  const shirtMaterial = matFor(shirt.color, 1);
  const chestX = shirt.center[0], chestY = shirt.max[1] - shirt.size[1] * 0.28;
  const roleTile = role === 'orchard' ? (activity ? 2 : 0) : role === 'field' ? (activity ? 6 : 4) : (activity ? 10 : 8);
  const nameplate = components.find(c => equalColor(c.color, ivoryColor) && c.size[0] > 0.07 && c.size[0] < 0.11 && c.size[1] > 0.05 && c.size[1] < 0.08 && c.center[1] > 1.1);
  if (nameplate) addBadge(nameplate, roleTile, nameplate.center[0], nameplate.center[1], nameplate.size[0] * 0.94, nameplate.size[1] * 0.85);

  // A stitched chest pocket, shirt fasteners and a tiny reinforced top edge.
  const pocketX = chestX + shirt.size[0] * 0.22, pocketY = chestY - shirt.size[1] * 0.18;
  const pocketZ = surfaceZ(shirt, pocketX, pocketY) + 0.0013;
  addBox(shirtMaterial, pocketX, pocketY, pocketZ, 0.078, 0.061, 0.0025);
  lineOn(shirt, ivory, pocketX, pocketY + 0.026, 0.060, 0.0022);
  for (const side of [-1, 1]) {
    addPin(steel, pocketX + side * 0.032, pocketY - 0.023, pocketZ + 0.001, 0.0025, 0.002);
    for (let i = 0; i < 3; i++) addBox(ivory, pocketX + side * 0.032, pocketY - 0.012 + i * 0.009, pocketZ + 0.002, 0.0024, 0.0024, 0.001);
  }
  for (let i = 0; i < 3; i++) {
    const y = chestY - 0.025 - i * 0.044, z = surfaceZ(shirt, chestX + 0.015, y) + 0.002;
    addPin(steel, chestX + 0.015, y, z, 0.0032, 0.0022);
  }

  // Fine back yoke and center seam follow the same source-colored shirt.
  const backY = shirt.max[1] - shirt.size[1] * 0.25;
  lineOn(shirt, ivory, chestX, backY, shirt.size[0] * 0.52, 0.0022, true);
  lineOn(shirt, shirtMaterial, chestX, shirt.center[1] - 0.025, 0.0022, shirt.size[1] * 0.42, true);

  // Small job tabs on the visible sleeves, sized to the original arm pieces.
  const sleeves = components.filter(c => equalColor(c.color, shirt.color) && Math.abs(c.center[0] - chestX) > 0.15 &&
    c.size[0] > 0.12 && c.size[0] < 0.30 && c.size[1] > 0.11 && c.size[1] < 0.32 && c.center[1] > 0.97 && c.center[1] < 1.34)
    .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1]);
  const seenSides = new Set();
  for (const sleeve of sleeves) {
    const side = Math.sign(sleeve.center[0] - chestX);
    if (seenSides.has(side)) continue;
    seenSides.add(side);
    const x = sleeve.center[0], y = sleeve.center[1] + sleeve.size[1] * 0.12;
    addBadge(sleeve, 12 + (activity ? 1 : 0), x, y, 0.052, 0.036);
  }

  // A small brim-side stitched mark stays within the existing crown silhouette.
  const hats = components.filter(c => c.center[1] > row.h * 0.91 && c.size[0] > 0.25 && c.size[1] > 0.12 && c.size[1] < 0.20);
  const hat = hats.sort((a, b) => b.size[1] - a.size[1])[0];
  if (hat) addBadge(hat, roleTile, hat.center[0], hat.center[1] - hat.size[1] * 0.08, 0.046, 0.031);

  // The original has reflective chest bands on the crop and forestry uniforms.
  // Tiny source-steel fasteners make their ends read as attached tape.
  const bands = components.filter(c => equalColor(c.color, [218 / 255, 204 / 255, 175 / 255]) && c.size[0] > 0.30 && c.size[1] < 0.04 && c.center[1] > 0.9);
  for (const band of bands) for (const side of [-1, 1]) {
    const x = band.center[0] + side * (band.size[0] * 0.45);
    addPin(steel, x, band.center[1], band.max[2] - 0.002, 0.003, 0.002);
  }

  // Follow the original canvas pocket or belt pouch, including the orchard
  // apron pocket in its original shirt color. Zipper teeth are printed-sized.
  const pouches = components.filter(c => equalColor(c.color, earthColor) && c.size[0] > 0.10 && c.size[0] < 0.18 && c.size[1] > 0.14 && c.size[1] < 0.20);
  const apronPocket = role === 'orchard' ? components.find(c => equalColor(c.color, shirt.color) && c.uniquePositions === 8 && c.size[0] > 0.20 && c.size[0] < 0.26 && c.size[1] > 0.10 && c.size[1] < 0.14) : null;
  for (const pouch of [...pouches, ...(apronPocket ? [apronPocket] : [])]) {
    const z = pouch.max[2] + 0.0007;
    const inset = pouch.size[0] * 0.43;
    addBox(steel, pouch.center[0], pouch.max[1] - 0.018, z, pouch.size[0] * 0.78, 0.003, 0.002);
    for (let i = 0; i < 6; i++) addBox(ivory, pouch.center[0] - inset * 0.78 + i * inset * 0.31, pouch.max[1] - 0.018, z + 0.001, 0.0022, 0.0045, 0.001);
    addPin(steel, pouch.center[0] + inset * 0.74, pouch.max[1] - 0.027, z + 0.001, 0.004, 0.002);
    for (const side of [-1, 1]) addBox(steel, pouch.center[0] + side * inset, pouch.center[1] - 0.008, z, 0.0015, pouch.size[1] * 0.68, 0.0015);
  }

  if (role === 'field') {
    // The short hand-tool head remains slate blue: add two fixing screws,
    // a narrow cutting bevel and grip wraps on the existing wood handle.
    const tool = components.find(c => equalColor(c.color, [85 / 255, 109 / 255, 118 / 255]) && c.size[0] > 0.17 && c.size[1] < 0.08);
    const handle = components.find(c => equalColor(c.color, earthColor) && c.size[1] > 0.28 && c.size[0] < 0.05);
    if (tool) {
      lineOn(tool, ivory, tool.center[0], tool.min[1] + 0.008, tool.size[0] * 0.79, 0.0018);
      for (const side of [-1, 1]) addPin(dark, tool.center[0] + side * 0.035, tool.center[1], tool.max[2] + 0.0005, 0.004, 0.002);
    }
    if (handle) for (let i = 0; i < 3; i++) {
      const y = handle.min[1] + 0.035 + i * 0.014;
      addBox(steel, handle.center[0], y, handle.max[2], handle.size[0] * 0.78, 0.0032, 0.002);
    }
  }

  if (role === 'orchard') {
    // Preserve the original basket, fruit and handle. Add a harvest ticket,
    // four small handle-side rivets and a pair of neat crate edge marks.
    const panels = components.filter(c => equalColor(c.color, [154 / 255, 108 / 255, 62 / 255]) && c.size[0] > 0.28 && c.size[1] > 0.16 && c.size[2] < 0.05 && c.center[1] < 0.82);
    const frontPanel = panels.sort((a, b) => b.center[2] - a.center[2])[0];
    if (frontPanel) {
      addBadge(frontPanel, activity ? 3 : 1, frontPanel.center[0], frontPanel.center[1] - 0.012, 0.112, 0.052);
      for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        addPin(steel, frontPanel.center[0] + sx * frontPanel.size[0] * 0.43,
          frontPanel.center[1] + sy * frontPanel.size[1] * 0.34,
          frontPanel.max[2] - 0.0015, 0.004, 0.003);
      }
      lineOn(frontPanel, steel, frontPanel.center[0], frontPanel.min[1] + 0.018, frontPanel.size[0] * 0.74, 0.002, false);
    }
    // Short stems sit on the source fruit rather than replacing their shapes
    // or moving any of the original pink, purple, golden or green colors.
    const fruit = components.filter(c => c.center[1] > 0.70 && c.center[1] < 0.80 && c.size[0] > 0.09 && c.size[0] < 0.11 && c.size[1] > 0.10 && c.size[1] < 0.13 && c.size[2] > 0.09);
    const stemMaterial = matFor(earthColor);
    for (const piece of fruit) {
      const top = surfaceY(piece, piece.center[0], piece.center[2]);
      addBox(stemMaterial, piece.center[0], top + 0.005, piece.center[2], 0.006, 0.012, 0.006);
    }
  }

  if (role === 'forest') {
    // A Korean inspection label and double-stitched edge on the rear pack panel.
    const rearPanels = components.filter(c => equalColor(c.color, [218 / 255, 204 / 255, 175 / 255]) &&
      c.size[0] > 0.20 && c.size[1] > 0.10 && c.size[2] < 0.05 && c.center[1] > 0.92 && c.center[1] < 1.30 && c.center[2] < -0.16);
    const rear = rearPanels.sort((a, b) => a.size[0] * a.size[1] - b.size[0] * b.size[1])[0];
    if (rear) {
      addBadge(rear, activity ? 11 : 9, rear.center[0], rear.center[1] + 0.015, 0.118, 0.062, true);
      for (const side of [-1, 1]) {
        const x = rear.center[0] + side * rear.size[0] * 0.40;
        lineOn(rear, steel, x, rear.center[1], 0.0025, rear.size[1] * 0.70, true);
        addPin(steel, x, rear.max[1] - 0.018, rear.min[2] + 0.001, 0.0034, 0.002);
      }
    }
  }

  // A compact label and two tactile controls on the original side radio or tool box.
  const radios = components.filter(c => equalColor(c.color, [85 / 255, 109 / 255, 118 / 255]) &&
    c.size[0] > 0.07 && c.size[0] < 0.23 && c.size[1] > 0.045 && c.size[1] < 0.17 && c.size[2] > 0.018 && c.size[2] < 0.09 &&
    c.center[1] > 0.84 && c.center[1] < 1.30 && c.center[2] > 0.02);
  const radio = radios.sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  if (radio) {
    addBadge(radio, role === 'forest' ? 14 : role === 'field' ? 5 : 13, radio.center[0], radio.center[1] + radio.size[1] * 0.17, Math.min(0.070, radio.size[0] * 0.62), Math.min(0.038, radio.size[1] * 0.32));
    const z = surfaceZ(radio, radio.center[0], radio.center[1]) - 0.002;
    addPin(ivory, radio.center[0] - radio.size[0] * 0.24, radio.center[1] - radio.size[1] * 0.22, z, 0.003, 0.002);
    addPin(dark, radio.center[0] + radio.size[0] * 0.22, radio.center[1] - radio.size[1] * 0.22, z, 0.0025, 0.002);
  }

  // Two flat lace bars conform to each original shoe's upper surface.
  const shoes = components.filter(c => equalColor(c.color, [25 / 255, 38 / 255, 50 / 255]) && c.center[1] < 0.10 && c.size[0] > 0.11 && c.size[1] > 0.09 && c.size[1] < 0.14);
  for (const shoe of shoes) {
    for (let i = 0; i < 2; i++) {
      const z = shoe.center[2] + shoe.size[2] * (0.11 + 0.12 * i), positions = [], uvs = [], indices = [];
      for (let iz = 0; iz < 2; iz++) for (let ix = 0; ix < 5; ix++) {
        const px = shoe.center[0] + (ix / 4 - 0.5) * shoe.size[0] * 0.34, pz = z + (iz - 0.5) * 0.003;
        positions.push(px, surfaceY(shoe, px, pz) + 0.0003, pz); uvs.push(ix / 4, iz);
      }
      for (let ix = 0; ix < 4; ix++) indices.push(ix, ix + 6, ix + 1, ix, ix + 5, ix + 6);
      const part = { material: steel, positions, normals: positions.map((_, k) => k % 3 === 1 ? 1 : 0), uvs, indices, decal: true };
      part.box = { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, j) => j % 3 === k))), max: [0, 1, 2].map(k => Math.max(...positions.filter((_, j) => j % 3 === k))) };
      allParts().push(part);
    }
  }

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${short}: ${points} POSITION points exceeds 6000`);
  console.log(`${short}: ${points} POSITION points`);
  // Catalog values are rounded to 0.1 mm. This minute correction makes the
  // final bounds exact while preserving all relative proportions and poses.
  const completed = boundsOf(allParts().map(p => p.box));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (completed.max[k] - completed.min[k]));
  const origin = [(completed.min[0] + completed.max[0]) / 2, completed.min[1], (completed.min[2] + completed.max[2]) / 2];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
    for (let i = 0; i < part.normals.length; i += 3) {
      const n = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / length;
    }
    part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
  }
  return { materials, textures, bake: { rays: 32, far: 0.045, strength: 0.10 } };
}
