// Geometry lessons retain their original vertices, rod thicknesses and supports.
// Only the display furniture is softened; all colours come from this asset's GLB.
import { readFileSync } from 'node:fs';
import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { drawing, metalTexture } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const TYPES = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const COMPONENTS = {
  5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535],
  5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1],
};
const centre = p => p.min.map((v, k) => (v + p.max[k]) / 2);
const size = p => p.min.map((v, k) => p.max[k] - v);
const rgba = c => [...c.slice(0, 3), c[3] ?? 1];
const multiply = (c, amount) => c.map((v, k) => k === 3 ? v : v * amount);
const hex = c => '#' + c.slice(0, 3).map(v => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0')).join('');

export function sourceParts(short) {
  const buffer = readFileSync(ORIGINALS + short + '.glb');
  const jsonLength = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + jsonLength).toString());
  const binary = 28 + jsonLength;
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const [bytes, read, divisor] = COMPONENTS[a.componentType], dimensions = TYPES[a.type];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: dimensions }, (_, k) =>
      buffer[read](binary + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || dimensions * bytes) + k * bytes) / (a.normalized ? divisor : 1)));
  }
  const out = [];
  for (const primitive of json.meshes[0].primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const normals = accessor(primitive.attributes.NORMAL);
    const colors = accessor(primitive.attributes.COLOR_0);
    const indices = accessor(primitive.indices).flat();
    const parent = positions.map((_, i) => i);
    const root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const union = (a, b) => { parent[root(a)] = root(b); };
    const welded = new Map();
    positions.forEach((p, i) => {
      const key = p.map(v => v.toFixed(5)).join(',');
      if (welded.has(key)) union(i, welded.get(key)); else welded.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) {
      union(indices[i], indices[i + 1]); union(indices[i], indices[i + 2]);
    }
    const groups = new Map();
    positions.forEach((_, i) => {
      const key = root(i);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(i);
    });
    const originalMaterial = json.materials[primitive.material];
    const pbr = originalMaterial.pbrMetallicRoughness;
    for (const members of groups.values()) {
      const memberSet = new Set(members);
      const p = members.map(i => positions[i]);
      const remap = new Map(members.map((v, i) => [v, i]));
      const vertexColor = colors[members[0]];
      if (members.some(i => colors[i].some((v, k) => Math.abs(v - vertexColor[k]) > 1e-5))) throw Error('Unexpected varying source colour.');
      const color = rgba(vertexColor.map((v, k) => v * (pbr.baseColorFactor?.[k] ?? 1)));
      // The kit writes matte materials, so compensate for the source metal's reflectance.
      const matte = (pbr.metallicFactor ?? 0) > 0.3 ? multiply(color, 1 - pbr.metallicFactor) : color;
      out.push({
        sourceMaterial: primitive.material, originalMaterial: originalMaterial.name,
        originalColor: color, color: matte, metallic: pbr.metallicFactor ?? 0,
        min: [0, 1, 2].map(k => Math.min(...p.map(v => v[k]))),
        max: [0, 1, 2].map(k => Math.max(...p.map(v => v[k]))),
        positions: p, normals: members.map(i => normals[i]),
        indices: indices.filter(i => memberSet.has(i)).map(i => remap.get(i)),
      });
    }
  }
  return out;
}

function normalize(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const mid = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    p.positions = p.positions.map(v => v.map((x, k) => (x - mid[k]) * scale[k]));
    p.min = p.min.map((x, k) => (x - mid[k]) * scale[k]);
    p.max = p.max.map((x, k) => (x - mid[k]) * scale[k]);
    p.normals = p.normals.map(v => {
      const n = v.map((x, k) => x / scale[k]), length = Math.hypot(...n);
      return n.map(x => x / length);
    });
  }
}

function retain(p, material) {
  const positions = [], normals = [], uvs = [], indices = [], seen = new Map();
  // Weld only identical position/normal pairs. Every original triangle stays intact.
  for (const originalIndex of p.indices) {
    const v = p.positions[originalIndex], n = p.normals[originalIndex];
    const key = [...v, ...n].join(',');
    let index = seen.get(key);
    if (index === undefined) {
      index = positions.length / 3; seen.set(key, index);
      positions.push(...v); normals.push(...n); uvs.push(v[0], v[2]);
    }
    indices.push(index);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [...p.min], max: [...p.max] } });
}

function atlasDecal(material, x, y, z, w, h, facing, cell) {
  const p = decal(material, x, y, z, w, h, facing);
  const [left, top, right, bottom] = cell;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = left + p.uvs[i] * (right - left);
    p.uvs[i + 1] = top + p.uvs[i + 1] * (bottom - top);
  }
}

function frameFace(frame, mesh, side, label, seam, cell) {
  // Replace the central flat face with coplanar panels and an inlaid label.
  // This avoids floating stickers or growth beyond the catalog footprint.
  const kept = [];
  for (let i = 0; i < mesh.indices.length; i += 3) {
    const triangle = mesh.indices.slice(i, i + 3);
    if (!triangle.every(index => Math.abs(mesh.normals[index * 3 + 2] - side) < 1e-6)) kept.push(...triangle);
  }
  mesh.indices = kept;
  const radius = 0.005, left = frame.min[0] + radius, right = frame.max[0] - radius;
  const bottom = frame.min[1] + radius, top = frame.max[1] - radius;
  const z = side > 0 ? frame.max[2] : frame.min[2], facing = side > 0 ? '+z' : '-z';
  const labelW = side > 0 ? 0.34 : 0.35, labelH = side > 0 ? 0.036 : 0.031;
  const y = centre(frame)[1] - 0.002, seamY = frame.max[1] - 0.008;
  const panel = (mat, x0, y0, x1, y1) => {
    if (x1 > x0 && y1 > y0) decal(mat, (x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0, y1 - y0, facing);
  };
  panel(frame.material, left, bottom, right, y - labelH / 2);
  panel(frame.material, left, y - labelH / 2, -labelW / 2, y + labelH / 2);
  panel(frame.material, labelW / 2, y - labelH / 2, right, y + labelH / 2);
  panel(frame.material, left, y + labelH / 2, right, seamY - 0.0009);
  panel(seam, left, seamY - 0.0009, right, seamY + 0.0009);
  panel(frame.material, left, seamY + 0.0009, right, top);
  atlasDecal(label, 0, y, z, labelW, labelH, facing, cell);
}

function plinthLabel(p, material, cell) {
  // Follow the original twelve-sided plinth instead of bridging it with a flat card.
  const [cx, cy, cz] = centre(p), half = 0.053, height = 0.032;
  const radius = size(p)[0] / 2, front = new Map();
  for (const v of p.positions) {
    const x = v[0] - cx, z = v[2] - cz;
    if (z >= -1e-6 && Math.hypot(x, z) > radius * 0.9) {
      const key = x.toFixed(7);
      if (!front.has(key) || front.get(key)[1] < z) front.set(key, [x, z]);
    }
  }
  const profile = [...front.values()].sort((a, b) => a[0] - b[0]);
  const knots = [-half, ...profile.map(v => v[0]).filter(x => x > -half + 1e-6 && x < half - 1e-6), half];
  const at = x => {
    for (let i = 0; i < profile.length - 1; i++) {
      const a = profile[i], b = profile[i + 1];
      if (x >= a[0] - 1e-6 && x <= b[0] + 1e-6) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
    }
    throw Error('Plinth label outside original profile.');
  };
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const x0 = knots[i], x1 = knots[i + 1], z0 = at(x0), z1 = at(x1);
    const length = Math.hypot(x1 - x0, z1 - z0), normal = [-(z1 - z0) / length, 0, (x1 - x0) / length];
    const base = positions.length / 3;
    for (const [x, y, z, v] of [[x0, -height / 2, z0, 1], [x1, -height / 2, z1, 1], [x1, height / 2, z1, 0], [x0, height / 2, z0, 0]]) {
      positions.push(cx + x + normal[0] * 0.00025, cy + y, cz + z + normal[2] * 0.00025);
      normals.push(...normal);
      uvs.push(cell[0] + (x + half) / (2 * half) * (cell[2] - cell[0]), cell[1] + v * (cell[3] - cell[1]));
    }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  allParts().push({ material, positions, normals, uvs, indices, decal: true, box: { min: [...p.min], max: [...p.max] } });
}

async function labelAtlas(ink, paper) {
  const font = 'Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif';
  const text = (x, y, value, fontSize = 25, anchor = 'middle') => `<text x="${x}" y="${y}" fill="${hex(ink)}" font-family="${font}" font-size="${fontSize}" font-weight="500" text-anchor="${anchor}">${value}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${hex(paper)}"/>
    <g fill="none" stroke="${hex(multiply(ink, 1.5))}" stroke-width="1.5">
      <rect x="5" y="5" width="502" height="54" rx="8"/><rect x="5" y="69" width="502" height="54" rx="8"/>
    </g>
    ${text(256, 43, '입체도형 · 전개도', 36)}${text(256, 107, '입체도형 · 모서리', 36)}
    ${text(85, 169, '정육면체', 23)}${text(256, 169, '정사면체', 23)}${text(427, 169, '정팔면체', 23)}
    ${text(256, 232, '수학 교구   |   사용 후 제자리에', 24)}
  </svg>`, 512, 256);
}

export default async function make(row) {
  const parts = sourceParts(row.short);
  normalize(parts, row);
  const materials = [], colorMaterials = new Map();
  function material(color, name) {
    const key = color.join(',');
    if (!colorMaterials.has(key)) {
      colorMaterials.set(key, materials.length); materials.push({ name, color });
    }
    return colorMaterials.get(key);
  }
  const frame = parts.find(p => p.sourceMaterial === 0 && size(p)[0] > row.w * 0.99);
  const top = parts.find(p => p.sourceMaterial === 0 && size(p)[0] > row.w * 0.95 && size(p)[1] < 0.02);
  const legs = parts.filter(p => p.sourceMaterial === 1 && p.positions.length === 36);
  const feet = parts.filter(p => p.sourceMaterial === 0 && p.min[1] < 0.001);
  const support = parts.find(p => p.sourceMaterial === 1 && p.positions.length !== 36);
  if (!frame || !top || legs.length !== 4 || feet.length !== 4 || !support) throw Error('Unexpected original stand structure.');
  for (const p of parts) {
    p.material = material(p.color, `${p.originalMaterial}-${colorMaterials.size}`);
    if ((p.sourceMaterial === 0 || p.sourceMaterial === 1) && p.positions.length === 36) {
      const [x, y, z] = centre(p), [w, h, d] = size(p);
      const radius = p === frame ? 0.005 : p === top ? 0.002 : p.sourceMaterial === 1 ? 0.0025 : 0.006;
      const segments = p.sourceMaterial === 0 ? 2 : 1;
      p.mesh = roundedBox(p.material, x, y, z, w, h, d, radius, { seg: segments, res: 2 });
    } else retain(p, p.material);
  }
  const rubber = material(feet[0].color, 'Original charcoal rubber');
  const sole = material(multiply(feet[0].color, 0.65), 'Rubber sole joints');
  const ink = material(multiply(feet[0].color, 1.5), 'Fine recessed hardware lines');
  const seam = material(multiply(frame.color, 0.86), 'Frame edge seam');
  const hardware = materials.length;
  materials.push({ name: 'Brushed original grey fasteners', texture: 1 });
  const label = materials.length;
  materials.push({ name: 'Shared Korean lesson labels', texture: 0 });
  const ivory = top.color;

  // Foot socket lips and leg fixing heads fit inside the original part envelopes.
  for (let i = 0; i < legs.length; i++) {
    const leg = legs[i], foot = feet[i], [x, , z] = centre(leg), [w, , d] = size(leg);
    roundedBox(rubber, x, foot.max[1] + 0.003, z, w + 0.008, 0.008, d + 0.008, 0.002, { seg: 1, res: 2 });
    const front = z > 0 ? 1 : -1, boltY = leg.max[1] - 0.028;
    cylinder(hardware, x, boltY, z + front * (d / 2 + 0.0008), 0.0045, 0.0016, { axis: 'z', seg: 8, res: 2 });
    box(ink, x, boltY, z + front * (d / 2 + 0.0017), 0.005, 0.0009, 0.0003);
    for (const side of [-1, 1]) {
      box(sole, x, foot.min[1] + 0.012, z + side * (size(foot)[2] / 2 + 0.0002), size(foot)[0] * 0.68, 0.0015, 0.0008);
    }
  }
  // Flush laminate screws sit away from the lesson pieces, one at each corner.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (top.max[0] - 0.026), z = sz * (top.max[2] - 0.026);
    cylinder(hardware, x, top.max[1] + 0.0005, z, 0.004, 0.001, { seg: 8, res: 2 });
    box(ink, x, top.max[1] + 0.0011, z, 0.005, 0.0003, 0.0008);
  }
  const isNet = row.short.endsWith('002');
  frameFace(frame, frame.mesh, 1, label, seam, [0, isNet ? 0 : 0.25, 1, isNet ? 0.25 : 0.5]);
  frameFace(frame, frame.mesh, -1, label, seam, [0, 0.75, 1, 1]);
  if (isNet) {
    const tiles = parts.filter(p => p.sourceMaterial === 2 && p.positions.length === 36);
    for (let i = 0; i < tiles.length; i++) for (let j = i + 1; j < tiles.length; j++) {
      const a = centre(tiles[i]), b = centre(tiles[j]);
      const dx = Math.abs(a[0] - b[0]), dz = Math.abs(a[2] - b[2]);
      const adjacentX = dz < 1e-5 && Math.abs(dx - 0.18) < 0.001;
      const adjacentZ = dx < 1e-5 && Math.abs(dz - 0.18) < 0.001;
      if (!adjacentX && !adjacentZ) continue;
      const x = (a[0] + b[0]) / 2, z = (a[2] + b[2]) / 2, y = tiles[i].max[1] - 0.005;
      cylinder(hardware, x, y, z, 0.0035, 0.043, { axis: adjacentX ? 'z' : 'x', seg: 8, res: 2 });
      for (const sign of [-1, 1]) box(hardware, x + (adjacentX ? sign * 0.006 : 0), y - 0.002, z + (adjacentZ ? sign * 0.006 : 0), adjacentX ? 0.009 : 0.028, 0.002, adjacentZ ? 0.009 : 0.028);
    }
  } else {
    const plinths = parts.filter(p => p.sourceMaterial === 0 && p.positions.length !== 36).sort((a, b) => centre(a)[0] - centre(b)[0]);
    for (let i = 0; i < plinths.length; i++) {
      const p = plinths[i], [x] = centre(p);
      plinthLabel(p, label, [i / 3, 0.5, (i + 1) / 3, 0.75]);
      const radius = size(p)[0] / 2;
      cylinder(seam, x, p.min[1] + 0.008, 0, radius + 0.00025, 0.002, { seg: 12, caps: false, res: 2 });
      for (const sign of [-1, 1]) {
        const bx = x + sign * radius * 0.55, bz = -radius * 0.40;
        cylinder(hardware, bx, p.max[1] + 0.0005, bz, 0.0034, 0.001, { seg: 8, res: 2 });
        box(ink, bx, p.max[1] + 0.0011, bz, 0.0042, 0.0003, 0.0007);
      }
    }
  }
  return {
    materials,
    textures: [await labelAtlas(feet[0].color, ivory), await metalTexture(support.color.slice(0, 3).map(v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)), { size: 64, seed: 355 })],
    bake: { strength: 0.12 },
  };
}
