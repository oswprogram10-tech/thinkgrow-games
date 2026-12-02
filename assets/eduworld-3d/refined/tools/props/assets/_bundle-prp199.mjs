// Traffic, construction-marshal and patrol figures.  The source mesh is kept as
// the silhouette and pose; the small additions are fitted around the measured
// source parts so every catalogue variant remains its own colour and stance.
import { readFileSync } from 'node:fs';
import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const key = c => c.map(v => Math.round(v * 255)).join('/');
const rgb = c => [...c.map(v => v / 255), 1];
const shade = (c, k) => c.map(v => Math.max(0, Math.min(1, v * k)));
const small = { seg: 1, res: 2, uv: 0.08 };
const rb = (m, x, y, z, w, h, d, r = 0.003) => roundedBox(m, x, y, z, w, h, d, r, small);
const pin = (m, x, y, z, radius = 0.004) => cylinder(m, x, y, z, radius, 0.004, { axis: 'z', seg: 8, res: 2 });

function readOriginal(short) {
  const bytes = readFileSync(`${ORIGINALS}${short}.glb`);
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
  const bin = bytes.subarray(28 + jsonLength);
  function read(index) {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytesPer = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const methods = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
    const method = methods[a.componentType];
    const divisor = a.normalized ? (2 ** (bytesPer * 8) - 1) : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * bytesPer) + k * bytesPer;
      return bin[method](offset) / divisor;
    }));
  }
  const components = [];
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const positions = read(primitive.attributes.POSITION), normals = read(primitive.attributes.NORMAL);
    const factor = gltf.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    const colors = read(primitive.attributes.COLOR_0).map(c => c.slice(0, 3).map((v, k) => v * factor[k]));
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : read(primitive.indices).flat();
    const parent = positions.map((_, i) => i), seen = new Map();
    const root = i => { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    positions.forEach((p, i) => {
      const k = [...p, ...colors[i]].map(v => v.toFixed(5)).join('/');
      if (seen.has(k)) join(i, seen.get(k)); else seen.set(k, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const k = root(indices[i]);
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(...indices.slice(i, i + 3));
    }
    for (const sourceIndices of groups.values()) {
      const ids = [...new Set(sourceIndices)];
      const min = [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k])));
      components.push({
        color: colors[ids[0]], positions, normals, sourceIndices, min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v),
        uniquePositions: new Set(ids.map(i => positions[i].map(v => v.toFixed(5)).join('/'))).size,
      });
    }
  }
  return { components, nodes: gltf.nodes };
}

// Weld each source component while retaining shallow facet normals.  The
// catalogue mesh is deliberately dense, but this keeps the refined copy under
// budget without losing its characteristic low-poly pose.
function sourcePart(c, material) {
  const positions = [], normals = [], uvs = [], indices = [], seen = new Map(), sums = [];
  for (const old of c.sourceIndices) {
    const p = c.positions[old], n = c.normals[old], k = p.map(v => v.toFixed(5)).join('/');
    const candidates = seen.get(k) || [];
    let at = candidates.find(i => n.reduce((s, v, j) => s + v * sums[i][j], 0) / (Math.hypot(...sums[i]) || 1) > 0.57);
    if (at === undefined) {
      at = positions.length / 3;
      positions.push(...p); normals.push(0, 0, 0);
      const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs)));
      const axes = axis === 2 ? [0, 1] : axis === 0 ? [2, 1] : [0, 2];
      uvs.push(p[axes[0]] / 0.08, p[axes[1]] / 0.08);
      sums.push([0, 0, 0]); candidates.push(at); seen.set(k, candidates);
    }
    for (let j = 0; j < 3; j++) sums[at][j] += n[j];
    indices.push(at);
  }
  sums.forEach((n, i) => { const l = Math.hypot(...n) || 1; for (let j = 0; j < 3; j++) normals[i * 3 + j] = n[j] / l; });
  return { material, positions, normals, uvs, indices, box: { min: [...c.min], max: [...c.max] } };
}

function weld(part) {
  if (part.decal) return;
  const seen = new Map(), remap = [], P = [], N = [], U = [];
  for (let i = 0; i < part.positions.length / 3; i++) {
    const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3);
    const k = [...p, ...n].map(v => v.toFixed(7)).join('/');
    if (!seen.has(k)) { seen.set(k, P.length / 3); P.push(...p); N.push(...n); U.push(...part.uvs.slice(i * 2, i * 2 + 2)); }
    remap.push(seen.get(k));
  }
  part.positions = P; part.normals = N; part.uvs = U; part.indices = part.indices.map(i => remap[i]);
}

function atlasDecal(material, tile, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const tx = tile % 4, ty = Math.floor(tile / 4);
  p.uvs = p.uvs.map((v, i) => (v * 0.94 + 0.03 + (i % 2 ? ty : tx)) / 4);
  return p;
}

async function detailsAtlas() {
  const paper = '#' + PALETTE.ivory.map(v => v.toString(16).padStart(2, '0')).join('');
  const ink = '#' + PALETTE.navy.map(v => v.toString(16).padStart(2, '0')).join('');
  const teal = '#' + PALETTE.teal.map(v => v.toString(16).padStart(2, '0')).join('');
  const labels = [
    ['공사 안전', '안전 제일'], ['교통 유도', '천천히'], ['교통 경찰', '정지'], ['순찰 경찰', '안전 순찰'],
    ['작업중', '보호 장비'], ['어린이 보호', '좌우 확인'], ['무전기', '확인'], ['안전', '함께 지켜요'],
  ];
  let cells = '';
  for (let i = 0; i < labels.length; i++) {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    cells += `<g transform="translate(${x} ${y})"><rect x="4" y="4" width="120" height="120" rx="14" fill="${paper}"/><rect x="9" y="9" width="110" height="110" rx="11" fill="none" stroke="${teal}" stroke-width="4"/><path d="M24 34h26v26H24zM62 38h41M62 51h29" fill="none" stroke="${teal}" stroke-width="4"/><text x="64" y="83" text-anchor="middle" fill="${ink}" font-size="22">${labels[i][0]}</text><text x="64" y="108" text-anchor="middle" fill="${ink}" font-size="15">${labels[i][1]}</text></g>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${cells}</g></svg>`, 512, 256);
}

function componentByColor(cs, wanted) { return cs.find(c => key(c.color) === key(wanted)); }

function fit(row, materials) {
  const parts = allParts(), solids = parts.filter(p => !p.decal);
  const lo = [0, 1, 2].map(k => Math.min(...solids.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const hi = [0, 1, 2].map(k => Math.max(...solids.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const scale = [row.w / (hi[0] - lo[0]), row.h / (hi[1] - lo[1]), row.d / (hi[2] - lo[2])];
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    p.positions = p.positions.map((v, i) => (v - origin[i % 3]) * scale[i % 3]);
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), l = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / l;
    }
    weld(p);
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  console.log(`${row.short}: ${points} POSITION points`);
}

export default async function make(row) {
  const original = readOriginal(row.short), cs = original.components;
  const role = row.short.includes('construction-traffic-marshal') ? 0 : row.short.includes('traffic-police-officer') ? 1 : 2;
  const active = row.short.includes('-002-');

  // These measurements come from this model's own GLB, never from its sibling.
  const body = cs.filter(c => c.size[0] > 0.25 && c.size[1] > 0.25 && c.center[1] > 0.75 && c.center[1] < 1.4).sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  const uniform = body.color, uniformKey = key(uniform);
  const pants = cs.find(c => c.size[1] > 0.5 && c.center[1] > 0.3 && c.center[1] < 0.95 && c.size[0] < 0.18)?.color || cs[0].color;
  const pantsKey = key(pants);
  const ivory = cs.find(c => key(c.color) === '218/204/175')?.color || [218 / 255, 204 / 255, 175 / 255];
  const skinPart = cs.filter(c => c.size[0] > 0.2 && c.size[1] > 0.2 && c.center[1] > 1.3 && key(c.color) !== uniformKey).sort((a, b) => b.size[1] - a.size[1])[0];
  const hat = cs.filter(c => c.center[1] > 1.6 && c.size[0] > 0.25).sort((a, b) => b.size[0] - a.size[0])[0];
  const steelSource = cs.find(c => key(c.color) === '85/109/118')?.color || PALETTE.steel.map(v => v / 255);
  const tanSource = cs.find(c => key(c.color) === '154/108/62')?.color || skinPart?.color || ivory;
  const materials = [], materialMap = new Map();
  const material = (c, name = 'source colour') => {
    const k = `${key(c)}:${name}`;
    if (!materialMap.has(k)) { materialMap.set(k, materials.length); materials.push({ name: `${name} ${key(c)}`, color: [...c, 1] }); }
    return materialMap.get(k);
  };
  const uniformMat = material(uniform, 'uniform');
  const uniformShade = material(shade(uniform, 0.78), 'uniform stitching');
  const pantsMat = material(pants, 'trousers and shoes');
  const ivoryMat = material(ivory, 'warm ivory');
  const steelMat = material(steelSource, 'equipment metal');
  const tanMat = material(tanSource, 'wood and leather');
  const skinMat = material(skinPart?.color || tanSource, 'skin detail');
  const labelMat = materials.length; materials.push({ name: 'Korean safety labels', texture: 0 });

  // Keep every original component and its own original colour.  Clothing gets
  // the source colour too; the baked occlusion supplies the soft material read.
  for (const c of cs) {
    const m = material(c.color, key(c.color) === uniformKey ? 'uniform' : key(c.color) === pantsKey ? 'trousers and shoes' : 'source colour');
    allParts().push(sourcePart(c, m));
  }

  const bx = body.center[0], by = body.center[1], front = body.max[2] + 0.003, back = body.min[2] - 0.003;
  const bw = body.size[0], bh = body.size[1];

  // Shared uniform finish: collar, placket, pocket seam, three buttons, and a
  // small role patch on both faces.  None of these changes the source outfit.
  rb(ivoryMat, bx - bw * 0.12, body.max[1] - bh * 0.10, front, bw * 0.22, bh * 0.075, 0.009, 0.003);
  rb(ivoryMat, bx + bw * 0.12, body.max[1] - bh * 0.10, front, bw * 0.22, bh * 0.075, 0.009, 0.003);
  rb(uniformShade, bx, by - bh * 0.03, front + 0.004, 0.008, bh * 0.66, 0.005, 0.0015);
  rb(uniformShade, bx - bw * 0.22, by - bh * 0.20, front + 0.003, bw * 0.22, bh * 0.19, 0.005, 0.0015);
  for (const dy of [-0.10, 0, 0.10]) pin(steelMat, bx, by + dy * bh, front + 0.006, 0.005);
  atlasDecal(labelMat, role + (active ? 4 : 0), bx + bw * 0.24, by + bh * 0.15, front + 0.006, bw * 0.30, bh * 0.17);
  atlasDecal(labelMat, role + 1, bx, body.max[1] - bh * 0.20, back, bw * 0.34, bh * 0.11, '-z');

  // Hat band, badge and two small ventilation marks retain the hat's own source
  // colour while making the silhouette read as a working uniform.
  if (hat) {
    const hatFront = hat.max[2] + 0.002;
    rb(uniformShade, hat.center[0], hat.min[1] + hat.size[1] * 0.30, hatFront, hat.size[0] * 0.68, hat.size[1] * 0.07, 0.008, 0.002);
    atlasDecal(labelMat, role, hat.center[0], hat.center[1] + hat.size[1] * 0.03, hatFront + 0.004, 0.038, 0.038);
    for (const sx of [-1, 1]) rb(uniformShade, hat.center[0] + sx * hat.size[0] * 0.18, hat.center[1] - hat.size[1] * 0.10, hatFront - 0.002, 0.012, 0.008, 0.003, 0.001);
  }

  // Footwear: recessed sole, two lace bars and a heel tab for each original
  // shoe.  The components remain in exactly their original positions.
  const shoes = cs.filter(c => c.center[1] < 0.2 && c.size[0] > 0.10).sort((a, b) => a.center[0] - b.center[0]).slice(0, 2);
  for (const shoe of shoes) {
    rb(uniformShade, shoe.center[0], shoe.min[1] + 0.006, shoe.max[2] + 0.001, shoe.size[0] * 0.78, 0.009, shoe.size[2] * 0.36, 0.002);
    for (const z of [shoe.center[2] + shoe.size[2] * 0.16, shoe.center[2] + shoe.size[2] * 0.30]) rb(steelMat, shoe.center[0], shoe.max[1] + 0.001, z, shoe.size[0] * 0.42, 0.004, 0.004, 0.001);
    rb(pantsMat, shoe.center[0], shoe.max[1] - 0.012, shoe.min[2] + 0.007, shoe.size[0] * 0.23, shoe.size[1] * 0.32, 0.006, 0.002);
  }

  // Small sleeve snaps follow both the lowered and raised arm poses.
  const cuffs = cs.filter(c => key(c.color) === uniformKey && c.size[0] > 0.10 && c.size[0] < 0.18 && c.size[1] > 0.10 && c.center[1] < 1.42 && c.center[1] > 0.65 && c !== body);
  for (const cuff of cuffs.slice(0, 2)) pin(steelMat, cuff.center[0], cuff.center[1], cuff.max[2] + 0.004, 0.004);

  if (role === 0) {
    // Construction marshal: keep the source's handheld paddle/rod and add a
    // reflective grip, a stamped stop face, and a small safety-check tag.
    const paddle = cs.filter(c => key(c.color) === key(tanSource) && c.center[1] > 0.82 && c.center[1] < 1.20 && c.size[0] > 0.08).sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
    if (paddle) {
      const z = paddle.max[2] + 0.003;
      atlasDecal(labelMat, 0, paddle.center[0], paddle.center[1], z, paddle.size[0] * 0.70, paddle.size[1] * 0.50);
      rb(ivoryMat, paddle.center[0], paddle.min[1] + paddle.size[1] * 0.22, z + 0.002, paddle.size[0] * 0.72, 0.009, 0.004, 0.001);
      pin(steelMat, paddle.center[0], paddle.max[1] - 0.012, z + 0.004, 0.004);
    }
    const shaft = cs.filter(c => key(c.color) === key(tanSource) && c.size[1] > 0.25 && c.size[0] < 0.06).sort((a, b) => b.size[1] - a.size[1])[0];
    if (shaft) {
      for (const f of [0.28, 0.38, 0.48]) rb(ivoryMat, shaft.center[0], shaft.min[1] + shaft.size[1] * f, shaft.max[2] + 0.002, 0.038, 0.007, 0.005, 0.001);
      rb(uniformShade, shaft.center[0], shaft.min[1] + 0.025, shaft.max[2] + 0.003, 0.042, 0.016, 0.009, 0.002);
    }
    atlasDecal(labelMat, 4, bx - bw * 0.24, by - bh * 0.02, front + 0.006, bw * 0.22, bh * 0.10);
  } else if (role === 1) {
    // Traffic police: the source baton/radio remains on its own side; add a
    // visible grip ring, radio display and a pair of badge pins.
    const tool = cs.filter(c => c.center[0] > bx + 0.08 && c.center[1] > 0.78 && c.center[1] < 1.30 && c.size[0] > 0.04).sort((a, b) => b.size[1] - a.size[1])[0];
    if (tool) {
      const z = tool.max[2] + 0.004;
      rb(steelMat, tool.center[0], tool.min[1] + tool.size[1] * 0.28, z, tool.size[0] * 0.50, 0.008, 0.006, 0.001);
      atlasDecal(labelMat, 2, tool.center[0], tool.center[1] + tool.size[1] * 0.12, z + 0.004, tool.size[0] * 0.70, tool.size[1] * 0.24);
      for (const f of [0.18, 0.50, 0.82]) pin(ivoryMat, tool.center[0], tool.min[1] + tool.size[1] * f, z + 0.006, 0.003);
    }
    rb(ivoryMat, bx + bw * 0.16, by - bh * 0.19, front + 0.005, bw * 0.18, bh * 0.08, 0.006, 0.001);
    pin(steelMat, bx + bw * 0.16, by - bh * 0.19, front + 0.010, 0.004);
  } else {
    // Patrol police: the original chest straps and side pouch keep their own
    // colours; a radio label, clasp and two strap rivets add the patrol read.
    const pouch = cs.filter(c => c.center[0] > bx + 0.08 && c.center[1] > 0.78 && c.center[1] < 1.18 && c.size[0] > 0.06).sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
    if (pouch) {
      const z = pouch.max[2] + 0.004;
      atlasDecal(labelMat, 3, pouch.center[0], pouch.center[1], z, pouch.size[0] * 0.72, pouch.size[1] * 0.24);
      rb(steelMat, pouch.center[0], pouch.max[1] - 0.015, z + 0.004, pouch.size[0] * 0.46, 0.008, 0.006, 0.001);
      for (const sx of [-1, 1]) pin(ivoryMat, pouch.center[0] + sx * pouch.size[0] * 0.27, pouch.max[1] - 0.012, z + 0.008, 0.003);
    }
    for (const sx of [-1, 1]) pin(steelMat, bx + sx * bw * 0.13, by + bh * 0.08, front + 0.007, 0.004);
    atlasDecal(labelMat, 7, bx, by - bh * 0.21, front + 0.006, bw * 0.28, bh * 0.10);
  }

  fit(row, materials);
  return { materials, textures: [await detailsAtlas()], bake: { strength: 0.13, far: 0.055, rays: 32 } };
}
