import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const cache = new Map();

function readSource(short) {
  if (cache.has(short)) return cache.get(short);
  const data = readFileSync(`${ORIGINALS}/${short}.glb`);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const binary = 28 + jsonLength;
  const accessorValues = (index) => {
    const accessor = json.accessors[index], view = json.bufferViews[accessor.bufferView];
    const channels = { SCALAR: 1, VEC3: 3, VEC4: 4 }[accessor.type];
    const bytes = accessor.componentType === 5123 ? 2 : 4;
    const read = { 5126: 'readFloatLE', 5125: 'readUInt32LE', 5123: 'readUInt16LE' }[accessor.componentType];
    return Array.from({ length: accessor.count }, (_, i) => Array.from({ length: channels }, (_, k) =>
      data[read](binary + (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || channels * bytes) + k * bytes)));
  };
  const components = [];
  const groups = json.meshes[0].primitives.map((primitive) => {
    const accessor = json.accessors[primitive.attributes.COLOR_0];
    const view = json.bufferViews[accessor.bufferView];
    const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    const colors = new Map();
    for (let i = 0; i < accessor.count; i++) {
      const offset = binary + (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 16);
      const color = [0, 1, 2].map((k) => data.readFloatLE(offset + k * 4) * factor[k]);
      const key = color.map((c) => c.toFixed(7)).join(',');
      const entry = colors.get(key) || { color, count: 0 };
      entry.count++;
      colors.set(key, entry);
    }
    // Recover disconnected source parts by welding coincident triangle corners. Measurements
    // come from this model, including its own wheelbase, cab position and boom endpoints.
    const positions = accessorValues(primitive.attributes.POSITION);
    const indices = accessorValues(primitive.indices).flat();
    const parents = positions.map((_, i) => i), welded = new Map();
    const root = (i) => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(b)] = root(a); };
    positions.forEach((p, i) => {
      const key = p.map((v) => v.toFixed(5)).join(',');
      if (welded.has(key)) join(i, welded.get(key)); else welded.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) {
      join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]);
    }
    const connected = new Map();
    positions.forEach((_, i) => {
      const key = root(i), ids = connected.get(key) || [];
      ids.push(i); connected.set(key, ids);
    });
    for (const ids of connected.values()) {
      const points = [...new Map(ids.map((i) => [positions[i].map((v) => v.toFixed(6)).join(','), positions[i]])).values()];
      const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
      const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
      const colorOffset = binary + (view.byteOffset || 0) + (accessor.byteOffset || 0) + ids[0] * (view.byteStride || 16);
      components.push({ material: primitive.material, points, min, max,
        center: min.map((v, k) => (v + max[k]) / 2), size: max.map((v, k) => v - min[k]),
        color: [0, 1, 2].map((k) => data.readFloatLE(colorOffset + k * 4) * factor[k]),
      });
    }
    return [...colors.values()];
  });
  const source = { groups, components, materials: json.materials.map((m) => ({ name: m.name, factor: m.pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1] })) };
  cache.set(short, source);
  return source;
}

export function originalColors(short) {
  const { groups } = readSource(short);
  const pick = (group, predicate) => {
    const found = groups[group].filter(({ color }) => predicate(color)).sort((a, b) => b.count - a.count)[0];
    if (!found) throw new Error(`${short}: could not read a required original colour`);
    return found.color;
  };
  return {
    // The changing body pigment is sampled from this exact model, never its sibling.
    body: pick(0, ([r, g, b]) => r > 0.35 && r < 0.8 && g > 0.34 && b > 0.3 && Math.max(r, g, b) - Math.min(r, g, b) > 0.12),
    track: pick(0, ([r, g, b]) => r > 0.08 && r < 0.18 && g > 0.13 && g < 0.22 && b > 0.16 && b < 0.25),
    rubber: pick(0, ([r, g, b]) => r > 0.12 && r < 0.13 && g > 0.16 && g < 0.17 && b > 0.19 && b < 0.20),
    cleat: pick(0, ([r, g, b]) => r > 0.11 && r < 0.12 && g > 0.18 && g < 0.19 && b > 0.22 && b < 0.23),
    steel: pick(1, ([r, g, b]) => r > 0.25 && r < 0.42 && g > 0.30 && g < 0.49 && b > 0.32 && b < 0.51),
    ivory: pick(2, ([r, g, b]) => r > 0.8 && g > 0.75 && b > 0.62),
    fitting: pick(2, ([r, g, b]) => r > 0.89 && g > 0.84 && b > 0.74),
    glass: pick(2, ([r, g, b]) => r > 0.45 && r < 0.65 && g > 0.65 && g < 0.86 && b > 0.7 && b < 0.9),
    ink: pick(1, ([r, g, b]) => r < 0.08 && g < 0.12 && b < 0.18),
    cream: pick(0, ([r, g, b]) => r > 0.8 && g > 0.75 && b > 0.62),
  };
}

function beamEnds(component) {
  const center = component.center;
  const yy = component.points.reduce((s, p) => s + (p[1] - center[1]) ** 2, 0);
  const zz = component.points.reduce((s, p) => s + (p[2] - center[2]) ** 2, 0);
  const yz = component.points.reduce((s, p) => s + (p[1] - center[1]) * (p[2] - center[2]), 0);
  const angle = Math.atan2(2 * yz, yy - zz) / 2;
  const direction = [0, Math.cos(angle), Math.sin(angle)];
  const half = Math.max(...component.points.map((p) => (p[1] - center[1]) * direction[1] + (p[2] - center[2]) * direction[2]));
  return [-1, 1].map((sign) => center.map((v, k) => v + sign * half * direction[k]));
}

export function originalLayout(short) {
  const { components } = readSource(short), colors = originalColors(short);
  const close = (a, b) => Math.abs(a - b) < 0.0001;
  const body = (part) => part.color.every((v, k) => close(v, colors.body[k]));
  const one = (name, predicate) => {
    const part = components.find(predicate);
    if (!part) throw new Error(`${short}: missing original ${name}`);
    return part;
  };
  const cab = one('cab shell', (p) => p.material === 0 && body(p) && close(p.size[0], 0.6006) && close(p.size[1], 0.73));
  const base = one('cab base', (p) => p.material === 0 && body(p) && close(p.size[0], 0.66) && close(p.size[1], 0.30));
  const engine = one('side engine box', (p) => p.material === 0 && body(p) && close(p.size[0], 0.50) && close(p.size[1], 0.60));
  const bucket = one('bucket shell', (p) => p.material === 0 && close(p.size[0], 0.70) && close(p.size[1], 0.42) && close(p.size[2], 0.50));
  const links = components.filter((p) => p.material === 1 && body(p) && close(p.size[0], 0.17)).sort((a, b) => b.center[2] - a.center[2]);
  if (links.length !== 2) throw new Error(`${short}: expected the original two boom links`);
  return {
    cab, base, engine, bucket, foot: beamEnds(links[0])[0], crown: beamEnds(links[0])[1], wrist: beamEnds(links[1])[0],
    teeth: components.filter(p => p.material === 0 && close(p.size[0], 0.055) && close(p.size[1], 0.04) && p.center[2] < bucket.center[2]),
    tracks: components.filter((p) => p.material === 0 && close(p.size[0], 0.25) && close(p.size[1], 0.40)),
    rollers: components.filter((p) => p.material === 1 && close(p.size[0], 0.03) && close(p.size[1], 0.256)),
    wheels: components.filter((p) => p.material === 0 && close(p.size[0], 0.13) && p.size[1] > 0.6),
    panes: components.filter((p) => p.material === 2 && p.color.every((v, k) => close(v, colors.glass[k]))),
    mirrors: components.filter((p) => p.material === 0 && body(p) && close(p.size[0], 0.11) && close(p.size[1], 0.08)),
    chassis: one('chassis', (p) => p.material === 0 && p.size[0] > 0.8 && p.size[0] < 0.95 && p.size[1] < 0.2 && p.size[2] > 1),
    components,
  };
}

export function originalMaterials(short) { return readSource(short).materials; }
