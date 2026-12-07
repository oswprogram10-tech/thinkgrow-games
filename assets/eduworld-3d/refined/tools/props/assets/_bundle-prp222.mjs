// Source-faithful mountain rescuers, water lifeguards, and structural firefighters.
// Every original mesh component and its own per-model vertex colour is retained;
// the additions are small uniforms/equipment fittings placed from source bounds.
import { readFileSync } from 'node:fs';
import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const OPT = { uv: 0.12 };
const rgba = c => [...c, 1];
const rgbKey = c => c.slice(0, 3).map(v => Math.round(v * 255)).join('/');

function readOriginal(short) {
  const bytes = readFileSync(`${ORIGINALS}${short}.glb`);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not a GLB: ${short}`);
  const jsonLength = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const binary = bytes.subarray(28 + jsonLength);
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const sizes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
  const readers = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], size = sizes[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: widths[a.type] }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || widths[a.type] * size) + k * size;
      const raw = binary[readers[a.componentType]](offset);
      return raw / (a.normalized ? (2 ** (size * 8) - 1) : 1);
    }));
  };
  const components = [];
  for (const primitive of json.meshes.flatMap(m => m.primitives)) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colorAccessor = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
    const factor = json.materials[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const colors = colorAccessor.map(c => c.slice(0, 3).map((v, k) => v * factor[k]));
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
    const parents = positions.map((_, i) => i), seen = new Map();
    const root = i => {
      while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; }
      return i;
    };
    const join = (a, b) => { parents[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const key = `${p.map(v => v.toFixed(5)).join(',')}|${rgbKey(colors[i])}`;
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
        color: colors[ids[0]], positions, normals, sourceIndices, min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
      });
    }
  }
  return { components };
}

function sourcePart(component, material) {
  const positions = [], normals = [], uvs = [], indices = [], sums = [], vertices = new Map();
  for (const old of component.sourceIndices) {
    const p = component.positions[old], n = component.normals[old], key = p.map(v => v.toFixed(5)).join(',');
    const candidates = vertices.get(key) || [];
    let at = candidates.find(i => n.reduce((v, nk, k) => v + nk * sums[i][k], 0) / (Math.hypot(...sums[i]) || 1) > 0.62);
    if (at === undefined) {
      at = positions.length / 3;
      positions.push(...p); normals.push(0, 0, 0); uvs.push(p[0] / 0.12, p[1] / 0.12);
      sums.push([0, 0, 0]); candidates.push(at); vertices.set(key, candidates);
    }
    n.forEach((v, k) => sums[at][k] += v);
    indices.push(at);
  }
  sums.forEach((n, i) => n.forEach((v, k) => normals[i * 3 + k] = v / (Math.hypot(...n) || 1)));
  return { material, positions, normals, uvs, indices, box: { min: [...component.min], max: [...component.max] } };
}

function surfaceZ(component, x, y, back = false) {
  let best = back ? Infinity : -Infinity;
  for (let i = 0; i < component.sourceIndices.length; i += 3) {
    const [a, b, c] = component.sourceIndices.slice(i, i + 3).map(j => component.positions[j]);
    const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det;
    const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    const z = u * a[2] + v * b[2] + (1 - u - v) * c[2];
    best = back ? Math.min(best, z) : Math.max(best, z);
  }
  return Number.isFinite(best) ? best : (back ? component.min[2] : component.max[2]);
}

let atlasCache;
async function rescueAtlas() {
  if (!atlasCache) {
    const paper = '#eadfca', ink = '#26394a', accent = '#718f91';
    const names = ['산악 구조', '수상 구조', '소방 구조', '안전 요원', '현장 대응', '구조 장비', '구조대 119', '점검 완료'];
    const cells = names.map((name, i) => {
      const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
      const symbol = i % 4 === 2
        ? `<path d="M${x + 64} ${y + 26}v34m-17-17h34" stroke="${accent}" stroke-width="9" stroke-linecap="round"/>`
        : `<circle cx="${x + 64}" cy="${y + 44}" r="18" fill="none" stroke="${accent}" stroke-width="6"/><path d="m${x + 55} ${y + 44} 7 7 13-16" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
      return `<g><rect x="${x + 5}" y="${y + 5}" width="118" height="118" rx="13" fill="${paper}"/><rect x="${x + 8}" y="${y + 8}" width="112" height="112" rx="11" fill="none" stroke="${accent}" stroke-width="3"/>${symbol}<text x="${x + 64}" y="${y + 91}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${name.length > 5 ? 21 : 25}" fill="${ink}">${name}</text></g>`;
    }).join('');
    atlasCache = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${cells}</svg>`, 512, 256);
  }
  return atlasCache;
}

function addLabel(labelMaterial, component, x, y, w, h, tile, back = false) {
  const z = surfaceZ(component, x, y, back) + (back ? -0.0008 : 0.0008);
  const part = decal(labelMaterial, x, y, z, w, h, back ? '-z' : '+z');
  const tx = tile % 4, ty = Math.floor(tile / 4);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (part.uvs[i] * 0.94 + 0.03 + tx) / 4;
    part.uvs[i + 1] = (part.uvs[i + 1] * 0.94 + 0.03 + ty) / 2;
  }
  return part;
}

function addSurfaceBar(material, component, x, y, w, h, d = 0.002) {
  const z = surfaceZ(component, x, y) + d * 0.48;
  return box(material, x, y, z, w, h, d, OPT);
}

function exactCatalog(row) {
  const parts = allParts();
  const lo = [0, 1, 2].map(k => Math.min(...parts.filter(p => !p.decal).map(p => p.box.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...parts.filter(p => !p.decal).map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
    const min = [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k)));
    p.box = { min, max };
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} POSITION points exceeds the 6000-point budget`);
  return points;
}

export default async function make(row) {
  const { components } = readOriginal(row.short);
  const materials = [], materialByColor = new Map();
  const mat = color => {
    const key = rgbKey(color);
    if (!materialByColor.has(key)) {
      materialByColor.set(key, materials.length);
      materials.push({ name: `Original source colour ${key}`, color: rgba(color) });
    }
    return materialByColor.get(key);
  };
  for (const c of components) allParts().push(sourcePart(c, mat(c.color)));

  const short = row.short;
  const family = short.includes('mountain-rescuer') ? 'mountain' : short.includes('water-lifeguard') ? 'water' : 'fire';
  const tile = family === 'mountain' ? 0 : family === 'water' ? 1 : 2;
  const torso = components.filter(c => c.size[0] > 0.36 && c.size[1] > 0.34 && c.center[1] > row.h * 0.55 && c.center[1] < row.h * 0.76)
    .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  const hat = components.filter(c => c.max[1] > row.h - 0.035 && c.size[0] > 0.26 && c.size[0] < 0.39 && c.size[1] > 0.10 && c.size[1] < 0.22)
    .sort((a, b) => b.size[0] - a.size[0])[0];
  if (!torso || !hat) throw new Error(`${short}: could not identify source torso and hat bounds`);

  const colorList = [...new Map(components.map(c => [rgbKey(c.color), c.color])).values()];
  const sourceColor = (rgb, fallback) => colorList.find(c => rgbKey(c) === rgb) || fallback;
  const navy = sourceColor('25/38/50', torso.color), ivory = sourceColor('218/204/175', torso.color);
  const steel = sourceColor('85/109/118', navy), uniform = mat(torso.color), dark = mat(navy), light = mat(ivory), metal = mat(steel);
  const labelMaterial = materials.length;
  materials.push({ name: 'Korean rescue-service insignia', texture: 0 });

  // A short equipment patch and tonal uniform construction details sit on the actual source torso surface.
  addLabel(labelMaterial, torso, torso.center[0] - torso.size[0] * 0.245, torso.center[1] + torso.size[1] * 0.235,
    Math.min(0.142, torso.size[0] * 0.34), 0.058, tile);
  const pocketX = torso.center[0] + torso.size[0] * 0.285, pocketY = torso.center[1] - torso.size[1] * 0.22;
  const pocketZ = surfaceZ(torso, pocketX, pocketY) + 0.003;
  box(uniform, pocketX, pocketY, pocketZ, 0.080, 0.063, 0.006, OPT);
  addSurfaceBar(light, torso, pocketX, pocketY + 0.024, 0.070, 0.003, 0.002);
  for (const s of [-1, 1]) addSurfaceBar(light, torso, pocketX + s * 0.034, pocketY - 0.006, 0.0025, 0.032, 0.0018);

  // A compact field radio (or lifeguard whistle) and its lit control panel make the role equipment legible at a glance.
  const commX = torso.center[0] + torso.size[0] * 0.285, commY = torso.center[1] + torso.size[1] * 0.105;
  const commZ = surfaceZ(torso, commX, commY) + 0.006;
  if (family === 'water') {
    box(dark, commX, commY, commZ, 0.031, 0.018, 0.009, OPT);
    box(light, commX, commY - 0.002, commZ + 0.0055, 0.014, 0.004, 0.002, OPT);
    cylinder(metal, commX, commY + 0.010, commZ + 0.003, 0.004, 0.013, { axis: 'y', seg: 6, res: 0.1 });
  } else {
    box(dark, commX, commY, commZ, 0.052, 0.084, 0.014, OPT);
    box(light, commX, commY + 0.012, commZ + 0.0082, 0.035, 0.031, 0.002, OPT);
    box(metal, commX, commY - 0.028, commZ + 0.0082, 0.023, 0.004, 0.002, OPT);
    cylinder(light, commX, commY - 0.043, commZ + 0.006, 0.0045, 0.002, { axis: 'z', seg: 6, res: 0.1 });
    box(dark, commX + 0.013, commY + 0.057, commZ + 0.003, 0.003, 0.024, 0.003, OPT);
  }
  const zipperX = torso.center[0] + torso.size[0] * 0.07;
  const zipperY = torso.center[1] - torso.size[1] * 0.03;
  addSurfaceBar(dark, torso, zipperX, zipperY, 0.0035, Math.min(0.145, torso.size[1] * 0.32));
  addSurfaceBar(metal, torso, zipperX, zipperY - 0.047, 0.013, 0.009);
  for (const s of [-1, 1]) {
    const x = torso.center[0] + s * torso.size[0] * 0.33, y = torso.max[1] - torso.size[1] * 0.10;
    addSurfaceBar(uniform, torso, x, y, Math.min(0.050, torso.size[0] * 0.13), 0.012, 0.0025);
  }
  for (const dy of [-0.025, 0.005, 0.035]) {
    const y = torso.center[1] + dy, x = torso.center[0] - torso.size[0] * 0.06;
    cylinder(light, x, y, surfaceZ(torso, x, y) + 0.002, 0.0042, 0.002, { axis: 'z', seg: 6, res: 0.1 });
  }

  // Helmet lettering, a brim seam, and a pair of small side rivets follow the original cap bounds.
  addLabel(labelMaterial, hat, hat.center[0], hat.center[1] - hat.size[1] * 0.12, 0.074, 0.038, 6);
  const brimY = hat.min[1] + hat.size[1] * 0.19;
  addSurfaceBar(mat(hat.color), hat, hat.center[0], brimY, hat.size[0] * 0.68, 0.0035, 0.0018);
  for (const s of [-1, 1]) {
    const x = hat.center[0] + s * hat.size[0] * 0.34, y = brimY + 0.006;
    cylinder(metal, x, y, surfaceZ(hat, x, y) + 0.0015, 0.0032, 0.0015, { axis: 'z', seg: 6, res: 0.1 });
  }

  // Cuff tabs are placed on the source-coloured sleeves, including the pointing/extended pose variant.
  const sleeves = components.filter(c => rgbKey(c.color) === rgbKey(torso.color)
    && Math.abs(c.center[0] - torso.center[0]) > 0.15
    && c.center[1] > row.h * 0.49 && c.center[1] < row.h * 0.78
    && c.size[0] > 0.075 && c.size[0] < 0.20 && c.size[1] > 0.08 && c.size[1] < 0.25)
    .sort((a, b) => a.center[0] - b.center[0]);
  const usedSleeves = [];
  for (const c of sleeves) {
    if (usedSleeves.some(q => Math.abs(q.center[0] - c.center[0]) < 0.08)) continue;
    usedSleeves.push(c);
    const y = c.center[1] - c.size[1] * 0.30;
    addSurfaceBar(uniform, c, c.center[0], y, Math.min(0.038, c.size[0] * 0.44), 0.008, 0.0018);
    if (usedSleeves.length === 2) break;
  }

  // The original backpack or SCBA stays untouched; its labels and fittings are aligned to its own rear mesh bounds.
  const gear = components.filter(c => c.center[1] > row.h * 0.53 && c.center[1] < row.h * 0.82
    && c.center[2] < torso.center[2] - 0.075 && c.size[0] > 0.21 && c.size[1] > 0.16 && c.size[2] > 0.065)
    .sort((a, b) => (b.size[0] * b.size[1]) - (a.size[0] * a.size[1]))[0];
  if (gear) {
    const y = Math.min(gear.max[1] - 0.055, gear.center[1] + gear.size[1] * 0.22);
    addLabel(labelMaterial, gear, gear.center[0], y, Math.min(0.108, gear.size[0] * 0.43), 0.043, 7, true);
    if (family === 'mountain') {
      for (const s of [-1, 1]) {
        const x = gear.center[0] + s * gear.size[0] * 0.29, yy = gear.center[1] - gear.size[1] * 0.22;
        const z = surfaceZ(gear, x, yy, true) - 0.001;
        box(metal, x, yy, z, 0.014, 0.022, 0.002, OPT);
        box(light, x, yy, z - 0.0012, 0.006, 0.010, 0.002, OPT);
      }
      for (const s of [-1, 1]) {
        const x = gear.center[0] + s * gear.size[0] * 0.38, y = gear.center[1];
        box(metal, x, y, surfaceZ(gear, x, y, true) - 0.001, 0.004, gear.size[1] * 0.56, 0.002, OPT);
      }
    }
  }

  // Reflective keeper bands mark the original ring carried by each rescuer; the ring itself remains source-coloured.
  if (family !== 'fire') {
    const rings = components.filter(c => c.center[1] > 0.25 && c.center[1] < 1.0
      && Math.abs(c.center[0] - torso.center[0]) > 0.15 && c.size[0] > 0.29 && c.size[1] > 0.28
      && c.size[2] < 0.09).sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1]);
    const ring = rings[0];
    if (ring) for (const s of [-1, 1]) {
      const y = ring.center[1] + s * ring.size[1] * 0.38, x = ring.center[0];
      const z = surfaceZ(ring, x, y) + 0.001;
      box(light, x, y, z, Math.min(0.048, ring.size[0] * 0.18), 0.014, 0.002, OPT);
    }
  }

  // The firefighter's original twin air cylinders receive source-coloured valve caps and neck bands.
  if (family === 'fire') {
    const tanks = components.filter(c => c.center[1] > row.h * 0.59 && c.center[1] < row.h * 0.84
      && c.center[2] < torso.center[2] - 0.04 && c.size[0] > 0.085 && c.size[0] < 0.16
      && c.size[1] > 0.34 && c.size[2] > 0.09);
    const done = [];
    for (const tank of tanks) {
      if (done.some(c => Math.abs(c.center[0] - tank.center[0]) < 0.07)) continue;
      done.push(tank);
      const capY = tank.max[1] - 0.012;
      cylinder(steel === navy ? dark : metal, tank.center[0], capY, tank.center[2], 0.015, 0.012, { axis: 'y', seg: 8, res: 0.1 });
      const bandY = tank.max[1] - 0.065;
      box(metal, tank.center[0], bandY, tank.center[2] + tank.size[2] * 0.44, tank.size[0] * 0.64, 0.006, 0.003, OPT);
      const gaugeY = tank.center[1] + tank.size[1] * 0.12, gaugeZ = surfaceZ(tank, tank.center[0], gaugeY, true) - 0.003;
      cylinder(light, tank.center[0], gaugeY, gaugeZ, 0.022, 0.004, { axis: 'z', seg: 8, res: 0.1 });
      cylinder(dark, tank.center[0], gaugeY, gaugeZ - 0.003, 0.014, 0.004, { axis: 'z', seg: 8, res: 0.1 });
      if (done.length === 2) break;
    }
  }

  // Small eye-level-safe boot laces and soles add a finished workwear touch without changing foot proportions.
  const shoes = components.filter(c => c.min[1] < 0.004 && c.center[1] < 0.15 && c.size[0] > 0.10 && c.size[1] < 0.15)
    .sort((a, b) => a.center[0] - b.center[0]);
  const seenShoes = [];
  for (const shoe of shoes) {
    if (seenShoes.some(c => Math.abs(c.center[0] - shoe.center[0]) < 0.06)) continue;
    seenShoes.push(shoe);
    const laceY = shoe.max[1] - shoe.size[1] * 0.28, laceZ = shoe.center[2] + shoe.size[2] * 0.22;
    for (const dx of [-0.012, 0.012]) box(light, shoe.center[0] + dx, laceY, laceZ, 0.025, 0.0025, 0.0015, OPT);
    box(dark, shoe.center[0], shoe.min[1] + 0.008, shoe.center[2] + shoe.size[2] * 0.28,
      shoe.size[0] * 0.62, 0.002, 0.003, OPT);
    if (seenShoes.length === 2) break;
  }

  const points = exactCatalog(row);
  console.log(`${short}: ${points} POSITION points`);
  return { materials, textures: [await rescueAtlas()], bake: { rays: 28, far: 0.045, strength: 0.13 } };
}
