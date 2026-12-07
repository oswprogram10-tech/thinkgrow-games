// Refined ferret: the original low, long quadruped is retained, with smooth
// joined coat volumes, a softly tapered tail, source-positioned face details,
// and small paws, ear bowls, whiskers, nose and eye glints.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const COMPONENT = {
  5121: { bytes: 1, read: 'readUInt8', max: 255 },
  5123: { bytes: 2, read: 'readUInt16LE', max: 65535 },
  5125: { bytes: 4, read: 'readUInt32LE', max: 4294967295 },
  5126: { bytes: 4, read: 'readFloatLE', max: 1 },
};

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));
const rgba = (rgb) => [...rgb.map((v) => v / 255), 1];

function accessor(json, binary, index) {
  const a = json.accessors[index], view = json.bufferViews[a.bufferView], info = COMPONENT[a.componentType];
  const width = WIDTH[a.type], stride = view.byteStride || width * info.bytes;
  const start = (view.byteOffset || 0) + (a.byteOffset || 0), divisor = a.normalized ? info.max : 1;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
    binary[info.read](start + i * stride + k * info.bytes) / divisor));
}

function connectedParts(json, binary, primitive) {
  const positions = accessor(json, binary, primitive.attributes.POSITION);
  const colors = primitive.attributes.COLOR_0 === undefined ? null : accessor(json, binary, primitive.attributes.COLOR_0);
  const factor = json.materials[primitive.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
  const indexAccessor = json.accessors[primitive.indices], indexView = json.bufferViews[indexAccessor.bufferView];
  const indexInfo = COMPONENT[indexAccessor.componentType], stride = indexView.byteStride || indexInfo.bytes;
  const start = (indexView.byteOffset || 0) + (indexAccessor.byteOffset || 0);
  const index = Array.from({ length: indexAccessor.count }, (_, i) => binary[indexInfo.read](start + i * stride));
  const positionToId = new Map(), unique = [], vertexId = [];
  for (const p of positions) {
    const key = p.map((v) => Math.round(v * 1e6)).join(':');
    let id = positionToId.get(key);
    if (id === undefined) { id = unique.length; positionToId.set(key, id); unique.push({ p, colors: new Map() }); }
    vertexId.push(id);
    if (colors) {
      const rgb = colors[vertexId.length - 1].slice(0, 3).map((v, k) => Math.round(v * factor[k] * 255));
      const keyColor = rgb.join(',');
      unique[id].colors.set(keyColor, (unique[id].colors.get(keyColor) || 0) + 1);
    }
  }
  const parent = unique.map((_, i) => i);
  const find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
  for (let i = 0; i < index.length; i += 3) {
    const a = find(vertexId[index[i]]), b = find(vertexId[index[i + 1]]), c = find(vertexId[index[i + 2]]);
    parent[b] = a; parent[c] = a;
  }
  const groups = new Map();
  for (let i = 0; i < unique.length; i++) {
    const root = find(i);
    if (!groups.has(root)) groups.set(root, { positions: [], colors: new Map() });
    const group = groups.get(root), vertex = unique[i]; group.positions.push(vertex.p);
    for (const [color, count] of vertex.colors) group.colors.set(color, (group.colors.get(color) || 0) + count);
  }
  return [...groups.values()].map((group) => {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of group.positions) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p[k]); max[k] = Math.max(max[k], p[k]); }
    const color = [...group.colors].sort((a, b) => b[1] - a[1])[0]?.[0];
    return { positions: group.positions, min, max, color: color?.split(',').map(Number), count: group.positions.length };
  });
}

// The source stores its colours as vertex colours. Reading them here keeps the
// refined coat, nose, eye and highlight colours on the same original swatches.
function readOriginal(short) {
  const file = readFileSync(`${ORIGINALS}${short}.glb`);
  const jsonLength = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonLength).toString().trim());
  const binary = file.subarray(28 + jsonLength);
  const mesh = json.meshes[0], primitive = (material) => mesh.primitives.find((p) => p.material === material);
  const colorsOf = (p) => {
    if (!p?.attributes.COLOR_0) throw new Error(`${short}: missing original vertex colours`);
    const values = accessor(json, binary, p.attributes.COLOR_0);
    const factor = json.materials[p.material]?.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
    const counts = new Map();
    for (const value of values) {
      const rgb = value.slice(0, 3).map((c, i) => Math.round(c * factor[i] * 255));
      const key = rgb.join(','); counts.set(key, (counts.get(key) || 0) + 1);
    }
    return [...counts].map(([key, count]) => ({ rgb: key.split(',').map(Number), count })).sort((a, b) => b.count - a.count);
  };
  const coat = colorsOf(primitive(0)), details = colorsOf(primitive(2));
  return {
    coat: coat[0].rgb,
    marking: coat[1]?.rgb || coat[0].rgb,
    eye: [...details].sort((a, b) => a.rgb.reduce((s, v) => s + v, 0) - b.rgb.reduce((s, v) => s + v, 0))[0].rgb,
    glint: [...details].sort((a, b) => b.rgb.reduce((s, v) => s + v, 0) - a.rgb.reduce((s, v) => s + v, 0))[0].rgb,
    anchors: Object.fromEntries(json.nodes.filter((n) => n.translation).map((n) => [n.name, n.translation])),
    components: json.meshes[0].primitives.flatMap((p) => connectedParts(json, binary, p).map((component) => ({ ...component, material: p.material }))),
  };
}

function record(material, positions, normals, indices) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, uvs: Array(positions.length / 3 * 2).fill(0), indices, box: { min, max } };
  allParts().push(part); return part;
}

function ellipsoid(material, center, radii, longitude = 12, latitude = 7) {
  const P = [], N = [], I = [];
  for (let j = 0; j <= latitude; j++) {
    const phi = -Math.PI / 2 + Math.PI * j / latitude, cp = Math.cos(phi), sp = Math.sin(phi);
    for (let i = 0; i <= longitude; i++) {
      const theta = 2 * Math.PI * i / longitude, ct = Math.cos(theta), st = Math.sin(theta);
      P.push(center[0] + radii[0] * cp * ct, center[1] + radii[1] * sp, center[2] + radii[2] * cp * st);
      N.push(...unit([cp * ct / radii[0], sp / radii[1], cp * st / radii[2]]));
    }
  }
  const stride = longitude + 1;
  for (let j = 0; j < latitude; j++) for (let i = 0; i < longitude; i++) {
    const a = j * stride + i, b = a + stride;
    I.push(a, b, b + 1, a, b + 1, a + 1);
  }
  return record(material, P, N, I);
}

function tubePath(material, controls, radii, sides = 8, steps = 2) {
  const samples = [];
  for (let span = 0; span < controls.length - 1; span++) {
    const p0 = controls[Math.max(0, span - 1)], p1 = controls[span], p2 = controls[span + 1], p3 = controls[Math.min(controls.length - 1, span + 2)];
    const r0 = radii[Math.max(0, span - 1)], r1 = radii[span], r2 = radii[span + 1], r3 = radii[Math.min(radii.length - 1, span + 2)];
    for (let j = 0; j < steps; j++) {
      const t = j / steps, t2 = t * t, t3 = t2 * t;
      const catmull = (a, b, c, d) => .5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      samples.push({ point: [0, 1, 2].map((k) => catmull(p0[k], p1[k], p2[k], p3[k])), radius: catmull(r0, r1, r2, r3) });
    }
  }
  samples.push({ point: [...controls.at(-1)], radius: radii.at(-1) });
  const P = [], N = [], I = [];
  for (let j = 0; j < samples.length; j++) {
    const tangent = unit(sub(samples[Math.min(j + 1, samples.length - 1)].point, samples[Math.max(j - 1, 0)].point));
    const u = unit(cross(tangent, Math.abs(tangent[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), v = unit(cross(tangent, u));
    for (let i = 0; i < sides; i++) {
      const a = 2 * Math.PI * i / sides, radial = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
      P.push(...add(samples[j].point, mul(radial, Math.max(0, samples[j].radius)))); N.push(...radial);
    }
  }
  for (let j = 0; j < samples.length - 1; j++) for (let i = 0; i < sides; i++) {
    const next = (i + 1) % sides, a = j * sides + i, b = j * sides + next, c = (j + 1) * sides + next, d = (j + 1) * sides + i;
    I.push(a, b, c, a, c, d);
  }
  return record(material, P, N, I);
}

function fitPartBounds(part, target) {
  const old = part.box, scale = target.min.map((_, k) => (target.max[k] - target.min[k]) / (old.max[k] - old.min[k] || 1));
  part.box = { min: [...target.min], max: [...target.max] };
  for (let i = 0; i < part.positions.length; i += 3) {
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = target.min[k] + (part.positions[i + k] - old.min[k]) * scale[k];
      part.normals[i + k] /= scale[k];
    }
    const n = unit(part.normals.slice(i, i + 3)); n.forEach((v, k) => { part.normals[i + k] = v; });
  }
  return part;
}

function tailFromSource(material, component) {
  const { min, max, positions } = component, span = max[2] - min[2], bins = 10;
  const slices = Array.from({ length: bins }, () => []);
  for (const p of positions) {
    const i = Math.min(bins - 1, Math.floor((p[2] - min[2]) / span * bins));
    slices[i].push(p);
  }
  const controls = [], radii = [];
  for (let i = bins - 1; i >= 0; i--) {
    const ps = slices[i];
    if (!ps.length) continue;
    const center = [0, 1, 2].map((k) => ps.reduce((sum, p) => sum + p[k], 0) / ps.length);
    controls.push(center);
    radii.push(Math.max(.001, ...ps.map((p) => Math.hypot(p[0] - center[0], p[1] - center[1]))));
  }
  const part = tubePath(material, controls, radii, 8, 2);
  return fitPartBounds(part, { min: [...min], max: [...max] });
}

function ferret(row, source, mat) {
  const coatRGB = source.coat.join(','), markRGB = source.marking.join(',');
  const eyeRGB = source.eye.join(','), glintRGB = source.glint.join(',');
  const bodyParts = source.components.filter((c) => c.material === 0);
  // Rebuild every source component from its measured original bounds: the
  // torso, head, short legs, feet, ears, face marks and long tail all retain
  // their own dimensions and placement instead of borrowing sibling anatomy.
  for (const component of bodyParts) {
    const color = component.color?.join(',') || coatRGB;
    const material = color === markRGB ? mat.marking : mat.coat;
    const isTail = material === mat.coat && component.max[2] - component.min[2] > .25 && component.min[2] < 0;
    if (isTail) tailFromSource(material, component);
    else {
      const center = component.min.map((v, k) => (v + component.max[k]) / 2);
      const radii = component.min.map((v, k) => Math.max(.0001, (component.max[k] - v) / 2));
      ellipsoid(material, center, radii, component.count > 100 ? 14 : 10, component.count > 100 ? 8 : 6);
    }
  }
  for (const component of source.components.filter((c) => c.material === 2)) {
    const color = component.color?.join(',') || eyeRGB;
    const material = color === glintRGB ? mat.glint : mat.eye;
    const center = component.min.map((v, k) => (v + component.max[k]) / 2);
    const radii = component.min.map((v, k) => Math.max(.0001, (component.max[k] - v) / 2));
    ellipsoid(material, center, radii, 10, 6);
  }

  // A handful of soft whiskers are added on the muzzle without changing its
  // source bounds; their fine tips sit within the original face envelope.
  for (const side of [-1, 1]) for (const y of [.108, .115, .122]) {
    tubePath(mat.coat, [[side * .019, y, .463], [side * .034, y + (y - .115) * .35, .469], [side * .044, y + (y - .115) * .65, .475]], [.0012, .0009, .0002], 5, 2);
  }
}

function fitCatalog(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], part.positions[i + k]); hi[k] = Math.max(hi[k], part.positions[i + k]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / (hi[k] - lo[k]));
  for (const part of parts) {
    part.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - (k === 1 ? lo[k] : (lo[k] + hi[k]) / 2)) * scale[k];
        part.normals[i + k] /= scale[k];
        part.box.min[k] = Math.min(part.box.min[k], part.positions[i + k]);
        part.box.max[k] = Math.max(part.box.max[k], part.positions[i + k]);
      }
      const n = unit(part.normals.slice(i, i + 3));
      n.forEach((v, k) => { part.normals[i + k] = v; });
    }
  }
}

export default async function make(row) {
  if (row.short !== 'a160-ferret-001-v1') throw new Error(`Unsupported asset in prp254: ${row.short}`);
  const source = readOriginal(row.short);
  const materials = [
    { name: 'Original ferret warm coat', color: rgba(source.coat) },
    { name: 'Original ferret dark nose, ear bowls and paw tips', color: rgba(source.marking) },
    { name: 'Original ferret dark eyes', color: rgba(source.eye) },
    { name: 'Original ferret warm eye glints', color: rgba(source.glint) },
  ];
  const mat = { coat: 0, marking: 1, eye: 2, glint: 3 };
  ferret(row, source, mat);
  fitCatalog(row);
  const points = allParts().reduce((n, part) => n + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: POSITION point budget exceeded (${points})`);
  return { materials, textures: [], bake: { strength: .18, far: .14, rays: 32 } };
}
