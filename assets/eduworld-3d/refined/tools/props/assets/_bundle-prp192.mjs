// Healthcare character bundle: the source pose and per-model palette stay authoritative.
// The added work is deliberately small and functional: badges, seams, pockets, grips,
// instrument marks, labels, and the little hardware a primary-school clinic would use.
import { readFileSync } from 'node:fs';
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';

const SOURCE_DIR = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const SIZE = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };

function readAccessor(bin, json, index) {
  const a = json.accessors[index], view = json.bufferViews[a.bufferView], bytes = SIZE[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: WIDTH[a.type] }, (_, k) => {
    const at = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || bytes * WIDTH[a.type]) + k * bytes;
    let value = a.componentType === 5126 ? bin.readFloatLE(at) : a.componentType === 5125 ? bin.readUInt32LE(at) : a.componentType === 5123 ? bin.readUInt16LE(at) : bin.readUInt8(at);
    if (a.normalized) value /= 2 ** (bytes * 8) - 1;
    return value;
  }));
}

function readOriginal(short) {
  const bytes = readFileSync(`${SOURCE_DIR}${short}.glb`), jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength)), bin = bytes.subarray(28 + jsonLength), components = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = readAccessor(bin, json, primitive.attributes.POSITION);
    const normals = readAccessor(bin, json, primitive.attributes.NORMAL);
    const colors = readAccessor(bin, json, primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : readAccessor(bin, json, primitive.indices).flat();
    const parent = positions.map((_, i) => i), seen = new Map();
    const root = (i) => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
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
      const ids = [...new Set(sourceIndices)], min = [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k]))), max = [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k])));
      components.push({ color: colors[ids[0]].slice(0, 3), positions, normals, sourceIndices, min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
        uniquePositions: new Set(ids.map(i => positions[i].map(v => v.toFixed(5)).join(','))).size });
    }
  }
  return { components, nodes: json.nodes || [] };
}

function sourcePart(component, material) {
  const positions = [], normals = [], uvs = [], indices = [], vertices = new Map(), sums = [];
  for (const old of component.sourceIndices) {
    const p = component.positions[old], n = component.normals[old], key = p.map(v => v.toFixed(5)).join(',');
    const candidates = vertices.get(key) || [];
    let at = candidates.find(i => {
      const length = Math.hypot(...sums[i]) || 1;
      return n.reduce((s, v, k) => s + v * sums[i][k] / length, 0) > 0.55;
    });
    if (at === undefined) { at = positions.length / 3; positions.push(...p); normals.push(0, 0, 0); uvs.push(p[0] / 0.065, p[1] / 0.065); sums.push([0, 0, 0]); candidates.push(at); vertices.set(key, candidates); }
    for (let k = 0; k < 3; k++) sums[at][k] += n[k];
    indices.push(at);
  }
  sums.forEach((n, i) => { const length = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) normals[i * 3 + k] = n[k] / length; });
  return { material, positions, normals, uvs, indices, box: { min: [...component.min], max: [...component.max] } };
}

const coarse = { seg: 1, res: 10, uv: 0.12 };
const rb = (m, x, y, z, w, h, d, r = 0.004) => roundedBox(m, x, y, z, w, h, d, Math.min(r, w / 2 - 0.0002, h / 2 - 0.0002, d / 2 - 0.0002), coarse);
const cy = (m, x, y, z, radius, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, radius, length, { axis, seg, bevel: Math.min(radius * 0.15, length * 0.15), res: 10, uv: 0.16 });
const key = (c) => c.map(v => Math.round(v * 255)).join('/');
const rgb = (c) => [...c, 1];
const hex = (c) => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');

function largest(cs, predicate = () => true) {
  return cs.filter(predicate).sort((a, b) => b.size[0] * b.size[1] * b.size[2] - a.size[0] * a.size[1] * a.size[2])[0];
}
function color(cs, wanted, fallback) { return cs.find(c => key(c.color) === wanted)?.color || fallback; }
function near(a, b, n = 0.02) { return Math.abs(a - b) < n; }
function addMaterial(materials, map, c, name) {
  const k = key(c);
  if (!map.has(k)) { map.set(k, materials.length); materials.push({ name: `${name} (${k})`, color: rgb(c) }); }
  return map.get(k);
}

async function labelAtlas() {
  const ink = hex([PALETTE.navy[0] / 255, PALETTE.navy[1] / 255, PALETTE.navy[2] / 255]);
  const paper = hex([PALETTE.ivory[0] / 255, PALETTE.ivory[1] / 255, PALETTE.ivory[2] / 255]);
  const mint = hex([PALETTE.mint[0] / 255, PALETTE.mint[1] / 255, PALETTE.mint[2] / 255]);
  const words = [['의사', '건강 확인'], ['안내', '천천히 함께'], ['재활', '운동 기록'], ['치과', '치아 건강'], ['보건실', '안전 점검'], ['기록', '오늘도 힘내요'], ['손잡이', '잡고 이동'], ['완료', '깨끗하게']];
  const cells = words.map(([a, b], i) => {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 128;
    return `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="122" height="122" rx="12" fill="${paper}" stroke="${mint}" stroke-width="5"/><circle cx="27" cy="30" r="11" fill="${mint}"/><path d="M27 20v20M17 30h20" stroke="${paper}" stroke-width="5"/><text x="74" y="43" text-anchor="middle" font-size="27" fill="${ink}">${a}</text><path d="M16 73h96M26 91h76M37 108h54" stroke="${ink}" stroke-width="4" stroke-linecap="round"/><text x="64" y="119" text-anchor="middle" font-size="12" fill="${ink}">${b}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${cells}</g></svg>`, 512, 256);
}

function atlasDecal(mat, tile, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), tx = tile % 4, ty = Math.floor(tile / 4);
  for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = (p.uvs[i] * 0.96 + 0.02 + tx) / 4; p.uvs[i + 1] = (p.uvs[i + 1] * 0.96 + 0.02 + ty) / 2; }
  return p;
}

function lineFront(m, x, y, z, w, h, d = 0.002) { return rb(m, x, y, z, w, h, d, Math.min(0.0015, h * 0.2)); }

function addShoeDetails(cs, dark, metal) {
  for (const shoe of cs.filter(c => c.center[1] < 0.20 && c.size[0] > 0.07 && c.size[1] < 0.16)) {
    lineFront(dark, shoe.center[0], Math.max(0.014, shoe.max[1] - 0.015), shoe.max[2] + 0.001, shoe.size[0] * 0.72, 0.004, 0.006);
    for (let i = 0; i < 2; i++) lineFront(metal, shoe.center[0], shoe.max[1] - 0.028, shoe.min[2] + shoe.size[2] * (0.47 + i * 0.18), shoe.size[0] * 0.32, 0.0025, 0.003);
  }
}

function addHairSeam(hair, seam) {
  if (!hair) return;
  lineFront(seam, hair.center[0], hair.max[1] - Math.min(0.012, hair.size[1] * 0.12), hair.max[2] + 0.001, hair.size[0] * 0.70, 0.003, 0.002);
}

function fitExact(row, materials) {
  const parts = allParts(), solids = parts.filter(p => !p.decal), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of solids) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]); }
  const scale = [row.w / (hi[0] - lo[0]), row.h / (hi[1] - lo[1]), row.d / (hi[2] - lo[2])], origin = [(hi[0] + lo[0]) / 2, lo[1], (hi[2] + lo[2]) / 2];
  for (const p of parts) {
    const positions = [], normals = [], uvs = [], seen = new Map(), remap = [];
    for (let i = 0; i < p.positions.length / 3; i++) {
      const at = [0, 1, 2].map(k => (p.positions[i * 3 + k] - origin[k]) * scale[k]);
      const nn = [0, 1, 2].map(k => p.normals[i * 3 + k] / scale[k]), length = Math.hypot(...nn) || 1, n = nn.map(v => v / length);
      const pointKey = p.decal ? `${i}` : [...at, ...n].map(v => v.toFixed(6)).join(',');
      let j = p.decal ? undefined : seen.get(pointKey);
      if (j === undefined) { j = positions.length / 3; seen.set(pointKey, j); positions.push(...at); normals.push(...n); uvs.push(...p.uvs.slice(i * 2, i * 2 + 2)); }
      remap[i] = j;
    }
    const indices = [];
    for (let i = 0; i < p.indices.length; i += 3) {
      const tri = p.indices.slice(i, i + 3).map(j => remap[j]);
      if (new Set(tri).size === 3) indices.push(...tri);
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = indices;
    p.box = { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) };
  }
  const count = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (count > 6000) throw Error(`${row.short}: ${count} POSITION points exceeds 6000`);
  return count;
}

export default async function make(row) {
  const original = readOriginal(row.short), cs = original.components, materials = [], materialMap = new Map();
  const makeMat = (c, name) => addMaterial(materials, materialMap, c, name);
  for (const c of cs) allParts().push(sourcePart(c, makeMat(c.color, 'Original source colour')));

  const isDoctor = row.short.includes('doctor'), isRehab = row.short.includes('rehabilitation-therapist'), isDental = row.short.includes('dental-care-worker');
  const active = row.short.includes('-002-'), coatColor = isRehab ? color(cs, active ? '136/130/179' : '136/154/101', cs[0].color) : color(cs, '218/204/175', cs[0].color);
  const uniform = makeMat(coatColor, isRehab ? 'Original therapy uniform' : 'Original ivory coat and cap');
  const navyColor = color(cs, '25/38/50', color(cs, '25/38/50', PALETTE.navy.map(v => v / 255))), navy = makeMat(navyColor, 'Original navy footwear and trousers');
  const steelColor = color(cs, '85/109/118', PALETTE.steel.map(v => v / 255)), steel = makeMat(steelColor, 'Original blue grey equipment');
  const skin = makeMat(color(cs, isRehab ? (active ? '101/48/28' : '175/105/67') : isDental ? '125/67/42' : '149/77/44', PALETTE.clay.map(v => v / 255)), 'Original skin accent');
  const hair = makeMat(color(cs, isRehab ? (active ? '42/38/32' : '19/18/17') : isDental ? (active ? '96/66/41' : '66/37/20') : (active ? '30/22/18' : '96/66/41'), PALETTE.charcoal.map(v => v / 255)), 'Original hair');
  const warm = makeMat(color(cs, '218/204/175', coatColor), 'Original warm ivory details');
  const bagColor = color(cs, '154/108/62', coatColor), bag = makeMat(bagColor, 'Original tan carry case');
  const labelMat = materials.length; materials.push({ name: 'Korean clinic labels', texture: 0 });
  const torso = isRehab ? largest(cs, c => key(c.color) === key(coatColor) && c.center[1] > 0.45 && c.center[1] < 1.05 && c.size[1] > 0.25) : largest(cs, c => key(c.color) === key(coatColor) && c.center[1] > 0.8 && c.size[0] > 0.25);
  const front = torso?.max[2] || 0.12, back = torso?.min[2] || -0.12, bodyX = torso?.center[0] || 0, top = torso?.max[1] || 1.35;

  // Shared uniform finish: collar, pocket welt, badge, rear yoke seam and a tiny fastener row.
  if (torso) {
    for (const side of [-1, 1]) lineFront(warm, bodyX + side * torso.size[0] * 0.18, top - 0.025, front + 0.004, torso.size[0] * 0.25, 0.020, 0.010);
    lineFront(steel, bodyX, torso.center[1] + 0.01, front + 0.004, 0.004, torso.size[1] * 0.68, 0.003);
    lineFront(uniform, bodyX - torso.size[0] * 0.24, torso.center[1] - torso.size[1] * 0.05, front + 0.005, torso.size[0] * 0.22, 0.006, 0.004);
    atlasDecal(labelMat, isDental ? 3 : isRehab ? 2 : 0, bodyX - torso.size[0] * 0.24, top - 0.11, front + 0.006, Math.min(0.15, torso.size[0] * 0.38), 0.055);
    atlasDecal(labelMat, isDental ? 4 : isRehab ? 5 : 4, bodyX, torso.max[1] - 0.11, back - 0.006, Math.min(0.15, torso.size[0] * 0.38), 0.050, '-z');
    lineFront(steel, bodyX, top - 0.052, back - 0.004, torso.size[0] * 0.58, 0.003, 0.004);
    lineFront(steel, bodyX, torso.center[1] - 0.07, back - 0.004, 0.003, torso.size[1] * 0.34, 0.004);
    for (const x of [-0.022, 0.022]) cy(steel, bodyX + x, torso.center[1] + 0.01, front + 0.009, 0.004, 0.004, 'z', 6);
  }

  // Source hands carry the same interaction pose; the watch and cuff make that pose readable.
  const grips = original.nodes.filter(n => n.name === 'grip.left' || n.name === 'grip.right');
  if (grips.length) {
    const g = grips[0].translation;
    cy(steel, g[0], g[1] + 0.025, g[2] + 0.017, 0.014, 0.006, 'z', 8);
    for (const side of [-1, 1]) lineFront(skin, g[0] + side * 0.012, g[1], g[2] + 0.018, 0.008, 0.032, 0.006);
    for (const hand of grips) {
      lineFront(uniform, hand.translation[0], hand.translation[1] + 0.052, hand.translation[2] + 0.016, 0.072, 0.016, 0.010);
      lineFront(steel, hand.translation[0], hand.translation[1] + 0.043, hand.translation[2] + 0.022, 0.061, 0.003, 0.004);
    }
  }
  addShoeDetails(cs, navy, steel);
  addHairSeam(largest(cs, c => key(c.color) === key(color(cs, isRehab ? (active ? '42/38/32' : '19/18/17') : isDental ? (active ? '96/66/41' : '66/37/20') : (active ? '30/22/18' : '96/66/41'), PALETTE.charcoal.map(v => v / 255))) && c.center[1] > 1.35), steel);

  if (isDoctor) {
    // The handheld chart remains in front of the source coat; these are its paper rows and pen clip.
    const chart = largest(cs, c => key(c.color) === key(coatColor) && c.center[1] > 0.95 && c.center[1] < 1.35 && c.size[0] > 0.30);
    if (chart) {
      atlasDecal(labelMat, active ? 1 : 0, chart.center[0], chart.center[1] + 0.025, chart.max[2] + 0.006, chart.size[0] * 0.52, chart.size[1] * 0.16);
      for (let i = 0; i < 3; i++) lineFront(steel, chart.center[0], chart.center[1] - 0.035 - i * 0.030, chart.max[2] + 0.007, chart.size[0] * (0.44 - i * 0.04), 0.004, 0.003);
      lineFront(steel, chart.min[0] + chart.size[0] * 0.17, chart.max[1] - 0.028, chart.max[2] + 0.008, 0.006, 0.050, 0.004);
    }
    const coatPocket = torso && { x: bodyX + torso.size[0] * 0.28, y: torso.center[1] - 0.06, z: front + 0.008 };
    if (coatPocket) {
      lineFront(steel, coatPocket.x, coatPocket.y, coatPocket.z, torso.size[0] * 0.18, 0.003, 0.004);
      lineFront(navy, coatPocket.x + 0.026, coatPocket.y + 0.026, coatPocket.z, 0.006, 0.040, 0.004);
    }
    // A compact stethoscope sits over the coat without changing the source-held chart.
    const sx = torso ? torso.size[0] * 0.17 : 0.045, sy = torso ? torso.center[1] + torso.size[1] * 0.16 : 1.18;
    lineFront(steel, bodyX - sx, sy, front + 0.010, 0.006, torso.size[1] * 0.18, 0.004);
    lineFront(steel, bodyX + sx, sy, front + 0.010, 0.006, torso.size[1] * 0.18, 0.004);
    lineFront(steel, bodyX, sy - torso.size[1] * 0.13, front + 0.011, sx * 1.85, 0.006, 0.004);
    cy(steel, bodyX, sy - torso.size[1] * 0.16, front + 0.014, 0.018, 0.006, 'z', 8);
    if (active && torso) {
      rb(navy, bodyX + torso.size[0] * 0.34, top - 0.13, front + 0.012, 0.035, 0.052, 0.020, 0.005);
      atlasDecal(labelMat, 4, bodyX + torso.size[0] * 0.34, top - 0.13, front + 0.023, 0.026, 0.026);
    }
  } else if (isRehab) {
    // The original front mobility frame stays in front. Add soft grip sleeves, height pins, and a care tag.
    const frame = largest(cs, c => key(c.color) === '218/204/175' && c.center[1] > 0.85 && c.center[1] < 1.35 && c.size[0] > 0.10);
    if (frame) {
      for (const side of [-1, 1]) {
        lineFront(bag, frame.center[0] + side * frame.size[0] * 0.42, frame.center[1] + frame.size[1] * 0.36, frame.max[2] + 0.006, 0.022, 0.050, 0.018);
        for (let i = 0; i < 3; i++) cy(steel, frame.center[0] + side * frame.size[0] * 0.42, frame.min[1] + 0.05 + i * 0.045, frame.max[2] + 0.012, 0.005, 0.004, 'z', 6);
      }
      atlasDecal(labelMat, active ? 2 : 1, frame.center[0], frame.max[1] - 0.035, frame.max[2] + 0.008, Math.min(0.18, frame.size[0] * 0.7), 0.042);
      lineFront(steel, frame.center[0], frame.center[1] - frame.size[1] * 0.18, frame.max[2] + 0.008, frame.size[0] * 0.62, 0.006, 0.004);
    }
    const casePart = largest(cs, c => key(c.color) === key(bagColor) && c.size[1] > 0.10);
    if (casePart) {
      lineFront(bag, casePart.center[0], casePart.max[1] - 0.012, casePart.max[2] + 0.005, casePart.size[0] * 0.66, 0.004, 0.004);
      atlasDecal(labelMat, 6, casePart.center[0], casePart.center[1], casePart.max[2] + 0.006, casePart.size[0] * 0.50, casePart.size[1] * 0.18);
    }
    if (torso) for (const side of [-1, 1]) lineFront(warm, bodyX + side * torso.size[0] * 0.20, torso.min[1] + 0.06, front + 0.005, 0.028, 0.008, 0.008);
  } else if (isDental) {
    // Cap seam and mask pleats keep the dental silhouette, while the blue-grey mirror remains on its source side.
    const cap = largest(cs, c => key(c.color) === key(coatColor) && c.center[1] > 1.5 && c.size[0] > 0.20);
    if (cap) { lineFront(steel, cap.center[0], cap.center[1] - 0.014, cap.max[2] + 0.004, cap.size[0] * 0.72, 0.004, 0.004); atlasDecal(labelMat, 3, cap.center[0], cap.center[1] + 0.018, cap.max[2] + 0.005, 0.040, 0.030); }
    const mask = largest(cs, c => key(c.color) === key(coatColor) && c.center[1] > 1.20 && c.center[1] < 1.48 && c.size[0] > 0.10 && c.size[0] < 0.24);
    if (mask) for (let i = -1; i <= 1; i++) lineFront(steel, mask.center[0], mask.center[1] + i * 0.014, mask.max[2] + 0.006, mask.size[0] * 0.67, 0.0025, 0.003);
    const mirror = largest(cs, c => key(c.color) === '85/109/118' && c.center[1] > 0.95 && c.size[0] > 0.05);
    if (mirror) {
      cy(steel, mirror.center[0], mirror.center[1], mirror.max[2] + 0.007, Math.min(0.037, mirror.size[0] * 0.40), 0.006, 'z', 10);
      cy(warm, mirror.center[0], mirror.center[1], mirror.max[2] + 0.011, Math.min(0.026, mirror.size[0] * 0.28), 0.004, 'z', 10);
    }
    const kit = largest(cs, c => key(c.color) === '124/177/188');
    if (kit) { atlasDecal(labelMat, 5, kit.center[0], kit.center[1], kit.max[2] + 0.004, kit.size[0] * 0.70, kit.size[1] * 0.24); lineFront(steel, kit.center[0], kit.min[1] + 0.018, kit.max[2] + 0.005, kit.size[0] * 0.55, 0.003, 0.003); }
    if (torso) {
      const probeX = bodyX + torso.size[0] * 0.28, probeY = torso.center[1] - 0.12;
      lineFront(steel, probeX, probeY, front + 0.012, 0.005, 0.115, 0.004);
      cy(steel, probeX, probeY + 0.064, front + 0.015, 0.012, 0.004, 'z', 8);
      lineFront(warm, bodyX + torso.size[0] * 0.29, torso.center[1] - 0.03, front + 0.012, 0.060, 0.004, 0.004);
    }
  }

  fitExact(row, materials);
  return { materials, textures: [await labelAtlas()], bake: { strength: 0.10, far: 0.045, rays: 32 } };
}
