import { readFileSync } from 'node:fs';
import { allParts, box, cylinder, decal, roundedBox } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const COMPONENTS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const ACCESSOR_READERS = {
  5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'],
};

function sourceModel(short) {
  const bytes = readFileSync(`${SOURCE}/${short}.glb`);
  if (bytes.toString('ascii', 0, 4) !== 'glTF') throw new Error(`${short}: invalid original GLB`);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength));
  const binary = bytes.subarray(28 + jsonLength);
  const accessor = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView], [step, reader] = ACCESSOR_READERS[a.componentType] || [];
    if (!step) throw new Error(`${short}: unsupported source accessor ${index}`);
    const width = COMPONENTS[a.type], stride = view.byteStride || width * step, offset = (view.byteOffset || 0) + (a.byteOffset || 0);
    const divisor = a.normalized ? (a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 1) : 1;
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => binary[reader](offset + i * stride + k * step) / divisor));
  };
  const parts = [];
  for (const mesh of json.meshes || []) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION), colors = primitive.attributes.COLOR_0 === undefined
      ? positions.map(() => [1, 1, 1]) : accessor(primitive.attributes.COLOR_0).map((c) => c.slice(0, 3));
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).map((v) => v[0]);
    const parent = Array.from({ length: positions.length }, (_, i) => i);
    const root = (i) => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const join = (a, b) => { const ra = root(a), rb = root(b); if (ra !== rb) parent[rb] = ra; };
    const atPosition = new Map();
    for (let i = 0; i < positions.length; i++) {
      const key = positions[i].map((v) => v.toFixed(6)).join(',');
      if (atPosition.has(key)) join(i, atPosition.get(key)); else atPosition.set(key, i);
    }
    for (let i = 0; i + 2 < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < positions.length; i++) {
      const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i);
    }
    for (const ids of groups.values()) {
      const points = ids.map((i) => positions[i]);
      const min = [0, 1, 2].map((axis) => Math.min(...points.map((p) => p[axis])));
      const max = [0, 1, 2].map((axis) => Math.max(...points.map((p) => p[axis])));
      const colorVotes = new Map();
      for (const i of ids) {
        const key = colors[i].map((v) => Math.round(v * 10000)).join(',');
        colorVotes.set(key, (colorVotes.get(key) || 0) + 1);
      }
      const color = [...colorVotes.entries()].sort((a, b) => b[1] - a[1])[0][0].split(',').map((v) => Number(v) / 10000);
      parts.push({ material: primitive.material ?? 0, color, min, max,
        center: min.map((v, axis) => (v + max[axis]) / 2), size: min.map((v, axis) => max[axis] - v) });
    }
  }
  return { json, parts };
}

const close = (a, b, tolerance) => Math.abs(a - b) <= tolerance;
function nearest(parts, { material, size, center, label, tolerance = 0.012 }) {
  const candidates = parts.filter((p) => p.material === material && p.size.every((v, axis) => close(v, size[axis], tolerance)));
  if (!candidates.length) throw new Error(`Original pulley part not found: ${label}`);
  return candidates.sort((a, b) => {
    const score = (p) => p.center.reduce((sum, v, axis) => sum + (v - center[axis]) ** 2, 0);
    return score(a) - score(b);
  })[0];
}
const boundsCenter = (p) => p.center;
const sizeOf = (p) => p.size;

function boxPart(material, source, { radius = 0.005, res = 0.45, seg = 1 } = {}) {
  const [w, h, d] = sizeOf(source), [x, y, z] = boundsCenter(source);
  return roundedBox(material, x, y, z, w, h, d, radius, { res, seg, uv: 0.3 });
}

function annulusZ(material, cx, cy, cz, outer, inner, depth, segments = 20) {
  const positions = [], normals = [], uvs = [], indices = [];
  const appendStrip = (kind, normalMode) => {
    const base = positions.length / 3;
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      const outerPoint = [cx + outer * c, cy + outer * s], innerPoint = [cx + inner * c, cy + inner * s];
      if (kind === 'front' || kind === 'back') {
        const z = cz + (kind === 'front' ? depth / 2 : -depth / 2), n = kind === 'front' ? [0, 0, 1] : [0, 0, -1];
        for (const p of [outerPoint, innerPoint]) { positions.push(p[0], p[1], z); normals.push(...n); uvs.push((p[0] - cx) / (outer * 2) + 0.5, (p[1] - cy) / (outer * 2) + 0.5); }
      } else {
        const r = kind === 'outer' ? outer : inner, n = kind === 'outer' ? [c, s, 0] : [-c, -s, 0];
        positions.push(cx + r * c, cy + r * s, cz - depth / 2, cx + r * c, cy + r * s, cz + depth / 2);
        normals.push(...n, ...n); uvs.push(i / segments, 0, i / segments, 1);
      }
    }
    for (let i = 0; i < segments; i++) {
      const a = base + i * 2, b = a + 2;
      if (kind === 'front') indices.push(a, b, b + 1, a, b + 1, a + 1);
      else if (kind === 'back') indices.push(a, b + 1, b, a, a + 1, b + 1);
      else if (kind === 'outer') indices.push(a, a + 1, b + 1, a, b + 1, b);
      else indices.push(a, b + 1, a + 1, a, b, b + 1);
    }
  };
  appendStrip('front'); appendStrip('back'); appendStrip('outer'); appendStrip('inner');
  const part = { material, positions, normals, uvs, indices,
    box: { min: [cx - outer, cy - outer, cz - depth / 2], max: [cx + outer, cy + outer, cz + depth / 2] } };
  allParts().push(part);
  return part;
}

function arc(cx, cy, radius, start, end, count, z) {
  return Array.from({ length: count + 1 }, (_, i) => {
    const a = start + ((end - start) * i) / count;
    return [cx + Math.cos(a) * radius, cy + Math.sin(a) * radius, z];
  });
}
function ropePath(material, points, radius) {
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy);
    if (length < 1e-5) continue;
    const p = cylinder(material, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2,
      radius, length + radius * 0.6, { axis: 'y', seg: 6, res: 0.2, caps: true });
    const angle = Math.atan2(-dx, dy) * 180 / Math.PI;
    if (angle) {
      // Rotation around the segment centre keeps the round cord aligned between its two sampled points.
      const c = Math.cos(angle * Math.PI / 180), s = Math.sin(angle * Math.PI / 180);
      for (let j = 0; j < p.positions.length; j += 3) {
        const x = p.positions[j] - p.box.min[0] - (p.box.max[0] - p.box.min[0]) / 2;
        const y = p.positions[j + 1] - p.box.min[1] - (p.box.max[1] - p.box.min[1]) / 2;
        p.positions[j] = (a[0] + b[0]) / 2 + x * c - y * s;
        p.positions[j + 1] = (a[1] + b[1]) / 2 + x * s + y * c;
        const nx = p.normals[j], ny = p.normals[j + 1];
        p.normals[j] = nx * c - ny * s; p.normals[j + 1] = nx * s + ny * c;
      }
      p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      for (let j = 0; j < p.positions.length; j += 3) for (let k = 0; k < 3; k++) {
        p.box.min[k] = Math.min(p.box.min[k], p.positions[j + k]); p.box.max[k] = Math.max(p.box.max[k], p.positions[j + k]);
      }
    }
  }
}

function colorHex(part) { return part.color.slice(0, 3).map((v) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0')).join(''); }
function makeLabelSvg(paper, ink, accent) {
  const bg = `#${colorHex(paper)}`, fg = `#${colorHex(ink)}`, line = `#${colorHex(accent)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="112"><rect width="320" height="112" rx="12" fill="${bg}"/><rect x="5" y="5" width="310" height="102" rx="9" fill="none" stroke="${line}" stroke-width="5"/><text x="160" y="48" font-family="WenQuanYi Zen Hei" font-size="30" fill="${fg}" text-anchor="middle">도르래 실험</text><path d="M73 79h174M97 78V61m126 17V61M97 61c17-27 38-27 55 0m16 0c17-27 38-27 55 0" fill="none" stroke="${line}" stroke-width="5" stroke-linecap="round"/><circle cx="97" cy="61" r="8" fill="${line}"/><circle cx="223" cy="61" r="8" fill="${line}"/><text x="160" y="101" font-family="WenQuanYi Zen Hei" font-size="18" fill="${fg}" text-anchor="middle">힘과 움직임 살펴보기</text></svg>`;
}

function fitCatalog(row) {
  const parts = allParts().filter((p) => !p.decal);
  const min = [0, 1, 2].map((axis) => Math.min(...parts.map((p) => p.box.min[axis])));
  const max = [0, 1, 2].map((axis) => Math.max(...parts.map((p) => p.box.max[axis])));
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) {
      part.positions[i] = (part.positions[i] - (min[0] + max[0]) / 2) * scale[0];
      part.positions[i + 1] = (part.positions[i + 1] - min[1]) * scale[1];
      part.positions[i + 2] = (part.positions[i + 2] - (min[2] + max[2]) / 2) * scale[2];
      const n = [part.normals[i] / scale[0], part.normals[i + 1] / scale[1], part.normals[i + 2] / scale[2]], len = Math.hypot(...n) || 1;
      for (let axis = 0; axis < 3; axis++) part.normals[i + axis] = n[axis] / len;
    }
    const points = part.positions;
    part.box = { min: [0, 1, 2].map((k) => Math.min(...points.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map((k) => Math.max(...points.filter((_, i) => i % 3 === k))) };
  }
}

export default async function make(row) {
  const original = sourceModel(row.short), sourceParts = original.parts;
  const materials = [], textures = [], materialByColor = new Map();
  const materialOf = (part, name, metal = false) => {
    const metallic = original.json.materials?.[part.material]?.pbrMetallicRoughness?.metallicFactor || 0;
    // The source metallic highlights disappear in the matte refined materials;
    // a square-root correction retains the original brass/steel value in the room render.
    const factor = metal && metallic > 0.3 ? 1 - metallic : 1;
    const color = part.color.slice(0, 3).map((v) => v * factor);
    const key = color.map((v) => Math.round(v * 10000)).join(',');
    if (!materialByColor.has(key)) {
      materialByColor.set(key, materials.length);
      materials.push({ name, color: [...color, 1] });
    }
    return materialByColor.get(key);
  };
  const derived = (part, name, factor) => {
    const color = part.color.slice(0, 3).map((v) => Math.max(0, Math.min(1, v * factor)));
    const key = color.map((v) => Math.round(v * 10000)).join(',');
    if (!materialByColor.has(key)) { materialByColor.set(key, materials.length); materials.push({ name, color: [...color, 1] }); }
    return materialByColor.get(key);
  };
  const matFrame = (p) => materialOf(p, 'Original painted frame color', true);
  const matDark = (p) => materialOf(p, 'Original deep navy hardware');
  const matMetal = (p) => materialOf(p, 'Original darkened metal', true);

  const platform = nearest(sourceParts, { material: 0, size: [0.85, 0.0614, 0.5856], center: [0, 0.255, 0], label: 'platform apron', tolerance: 0.002 });
  const surface = nearest(sourceParts, { material: 0, size: [0.8264, 0.0113, 0.5619], center: [0, 0.2918, 0], label: 'ivory platform surface', tolerance: 0.002 });
  const header = nearest(sourceParts, { material: 0, size: [0.7933, 0.0567, 0.085], center: [0, 1.3033, -0.1039], label: 'top crossbar', tolerance: 0.003 });
  const uprights = sourceParts.filter((p) => p.material === 0 && p.size.every((v, i) => close(v, [0.0519, 1.0058, 0.0614][i], 0.003)))
    .sort((a, b) => a.center[0] - b.center[0]);
  if (uprights.length !== 2) throw new Error(`${row.short}: expected two original uprights, found ${uprights.length}`);
  const pads = sourceParts.filter((p) => p.material === 0 && p.size.every((v, i) => close(v, [0.0803, 0.0519, 0.0803][i], 0.003)));
  const legs = sourceParts.filter((p) => p.material === 1 && p.size.every((v, i) => close(v, [0.0425, 0.1889, 0.0425][i], 0.003)));
  const wheelBodies = sourceParts.filter((p) => p.material === 1 && p.size[0] > 0.16 && p.size[0] < 0.27 &&
    close(p.size[0], p.size[1], 0.003) && close(p.size[2], 0.0567, 0.004)).sort((a, b) => b.center[1] - a.center[1]);
  const wheelFaces = sourceParts.filter((p) => p.material === 1 && p.size[0] > 0.15 && p.size[0] < 0.23 &&
    close(p.size[0], p.size[1], 0.003) && close(p.size[2], 0.018, 0.003));
  const hubs = sourceParts.filter((p) => p.material === 1 && p.size[0] < 0.061 && close(p.size[0], p.size[1], 0.003) && p.size[2] > 0.08);
  const bearings = sourceParts.filter((p) => p.material === 1 && p.size[0] < 0.04 && p.size[2] < 0.04 && p.size[1] > 0.12);
  const loads = sourceParts.filter((p) => p.material === 2 && p.center[1] < 0.8 && p.size[1] > 0.09 && p.size[2] > 0.06);
  const rope = sourceParts.find((p) => p.material === 2 && p.size[0] > 0.2 && p.size[1] > 0.5 && p.size[2] < 0.025);
  const handles = sourceParts.filter((p) => p.material === 1 && p.center[1] < 0.9 && p.size[0] > 0.085 && p.size[0] < 0.11 && p.size[1] < 0.04 && p.size[2] > 0.035);
  if (!rope || !wheelBodies.length || !loads.length || pads.length !== 4 || legs.length !== 4) throw new Error(`${row.short}: incomplete source pulley layout`);

  // The original four feet, square supports and full-size display platform remain in place.
  for (const p of pads) boxPart(matFrame(p), p, { radius: 0.008, res: 0.15, seg: 1 });
  for (const p of legs) boxPart(matDark(p), p, { radius: 0.005, res: 0.2, seg: 1 });
  boxPart(matFrame(platform), platform, { radius: 0.012, res: 0.35, seg: 1 });
  boxPart(matFrame(surface), surface, { radius: 0.004, res: 0.45, seg: 1 });
  for (const p of uprights) boxPart(matFrame(p), p, { radius: 0.008, res: 0.4, seg: 1 });
  boxPart(matFrame(header), header, { radius: 0.008, res: 0.4, seg: 1 });

  // The wheel supports keep their original thickness and sit behind each wheel, as in the source.
  for (const p of bearings) boxPart(matMetal(p), p, { radius: 0.004, res: 0.25, seg: 1 });
  // Keep the original short horizontal pull grip on the free end of the single-rope rigs.
  for (const p of handles) boxPart(matMetal(p), p, { radius: 0.006, res: 0.12, seg: 1 });

  for (const body of wheelBodies) {
    const face = wheelFaces.sort((a, b) => Math.hypot(...a.center.map((v, i) => v - body.center[i])) - Math.hypot(...b.center.map((v, i) => v - body.center[i])))[0];
    const hub = hubs.sort((a, b) => Math.hypot(...a.center.map((v, i) => v - body.center[i])) - Math.hypot(...b.center.map((v, i) => v - body.center[i])))[0];
    if (!face || !hub) throw new Error(`${row.short}: pulley face or hub missing`);
    cylinder(matFrame(body), body.center[0], body.center[1], body.center[2], body.size[0] / 2, body.size[2],
      { axis: 'z', seg: 16, bevel: 0.004, caps: true, res: 0.08 });
    // The pale source component is an annular face ring; the colored sheave remains visible through its centre.
    const outer = face.size[0] / 2, inner = outer * 0.72;
    annulusZ(matFrame(face), face.center[0], face.center[1], face.center[2], outer, inner, face.size[2], 16);
    cylinder(matMetal(hub), hub.center[0], hub.center[1], hub.center[2], hub.size[0] / 2, hub.size[2],
      { axis: 'z', seg: 12, bevel: 0.003, caps: true, res: 0.08 });
    const capZ = hub.center[2] + hub.size[2] / 2 - 0.0028;
    cylinder(matMetal(hub), hub.center[0], hub.center[1], capZ, hub.size[0] * 0.25, 0.0056,
      { axis: 'z', seg: 6, bevel: 0.0008, caps: true, res: 0.04 });
  }

  // Source loads retain their dimensions, placement and original blue/red/amber colors.
  for (const p of loads) {
    const material = materialOf(p, 'Original load color');
    if (close(p.size[0], p.size[2], 0.012) && p.size[0] > 0.12) {
      cylinder(material, p.center[0], p.center[1], p.center[2], p.size[0] / 2, p.size[1], { axis: 'y', seg: 16, bevel: 0.006, caps: true, res: 0.08 });
    } else {
      boxPart(material, p, { radius: 0.009, res: 0.2, seg: 1 });
      box(derived(p, 'Load face mark in the original color family', 0.72), p.center[0], p.center[1], p.center[2] + p.size[2] / 2 - 0.002,
        Math.min(0.025, p.size[0] * 0.23), p.size[1] * 0.58, 0.0035, { res: 0.2, uv: 0.2 });
    }
  }

  // A narrow guide scale and small fasteners make the stand read as a classroom demonstration rig.
  const darkSource = nearest(sourceParts, { material: 0, size: [0.0803, 0.0519, 0.0803], center: pads[0].center, label: 'dark foot accent', tolerance: 0.003 });
  const darkMat = matDark(darkSource), fastener = matMetal(hubs[0]);
  const right = uprights.find((p) => p.center[0] > 0), rightFaceZ = right.center[2] + right.size[2] / 2;
  for (let i = 0; i < 7; i++) {
    const y = 0.42 + i * 0.065, width = i % 2 === 0 ? 0.023 : 0.012;
    box(darkMat, right.center[0] - right.size[0] * 0.20, y, rightFaceZ - 0.001,
      width, 0.0028, 0.002, { res: 0, uv: 0.2 });
  }
  const barFrontZ = header.center[2] + header.size[2] / 2;
  for (const x of [-0.35, 0.35]) cylinder(fastener, x, header.center[1], barFrontZ - 0.0015, 0.005, 0.003,
    { axis: 'z', seg: 8, caps: true, res: 0.04 });
  const frontZ = platform.center[2] + platform.size[2] / 2;
  const plateMat = matFrame(surface);
  roundedBox(plateMat, 0, platform.center[1], frontZ - 0.004, 0.18, 0.052, 0.008, 0.003, { res: 0.12, seg: 1, uv: 0.2 });
  for (const x of [-0.068, 0.068]) cylinder(fastener, x, platform.center[1], frontZ - 0.0015, 0.0035, 0.003,
    { axis: 'z', seg: 8, caps: true, res: 0.03 });
  const labelMaterial = materials.length;
  materials.push({ name: 'Printed Korean pulley lesson label', texture: 0 });
  decal(labelMaterial, 0, platform.center[1], frontZ, 0.148, 0.052, '+z');
  textures.push(await drawing(makeLabelSvg(surface, darkSource, header), 256, 90));

  // Rebuild the cord around the exact source wheel/load positions, with its source color and plane.
  const cordMaterial = materialOf(rope, 'Original pulley cord color'), cordRadius = rope.size[2] / 2, cordZ = rope.center[2];
  const sortedWheels = [...wheelBodies].sort((a, b) => b.center[1] - a.center[1]);
  if (sortedWheels.length === 1) {
    const wheel = sortedWheels[0], radius = wheel.size[0] / 2;
    const leftLoad = loads.reduce((a, b) => a.center[0] < b.center[0] ? a : b), handle = handles[0];
    const leftX = wheel.center[0] - radius, rightX = wheel.center[0] + radius;
    const curve = arc(wheel.center[0], wheel.center[1], radius, Math.PI, 0, 12, cordZ);
    ropePath(cordMaterial, [[leftX, leftLoad.max[1], cordZ], ...curve, [rightX, wheel.center[1], cordZ]], cordRadius);
    ropePath(cordMaterial, [[rightX, wheel.center[1], cordZ], [rightX, handle?.max[1] ?? 0.8, cordZ]], cordRadius);
  } else if (row.short.endsWith('002')) {
    const high = sortedWheels[0], low = sortedWheels[sortedWheels.length - 1], highR = high.size[0] / 2, lowR = low.size[0] / 2;
    const handle = handles[0], anchorX = low.center[0] - lowR, anchorY = rope.max[1] - cordRadius;
    const lowerArc = arc(low.center[0], low.center[1], lowR, Math.PI, Math.PI * 2, 8, cordZ);
    const upperArc = arc(high.center[0], high.center[1], highR, Math.PI, 0, 8, cordZ);
     const handleY = handle?.max[1] ?? rope.min[1];
    ropePath(cordMaterial, [[anchorX, anchorY, cordZ], [anchorX, low.center[1], cordZ], ...lowerArc,
      [high.center[0] - highR, high.center[1], cordZ], ...upperArc,
      [high.center[0] + highR, high.center[1], cordZ], [high.center[0] + highR, handleY, cordZ]], cordRadius);
  } else {
    // Both wheels sit at the same height, so pick left/right by x (not by the height sort) so each cord drops onto its weight.
    const byX = [...wheelBodies].sort((a, b) => a.center[0] - b.center[0]);
    const left = byX[0], right = byX[byX.length - 1], r = left.size[0] / 2;
    const leftLoad = loads.reduce((a, b) => a.center[0] < b.center[0] ? a : b), rightLoad = loads.reduce((a, b) => a.center[0] > b.center[0] ? a : b);
    const leftX = left.center[0] - r, rightX = right.center[0] + r, topY = left.center[1] + r;
    const leftArc = arc(left.center[0], left.center[1], r, Math.PI, Math.PI / 2, 6, cordZ);
    const rightArc = arc(right.center[0], right.center[1], r, Math.PI / 2, 0, 6, cordZ);
    ropePath(cordMaterial, [[leftX, leftLoad.max[1], cordZ], ...leftArc,
      [right.center[0], topY, cordZ], ...rightArc,
      [rightX, right.center[1], cordZ], [rightX, rightLoad.max[1], cordZ]], cordRadius);
  }

  fitCatalog(row);
  return { materials, textures, bake: { rays: 36, far: Math.max(0.08, row.h * 0.13), strength: 0.12 } };
}
