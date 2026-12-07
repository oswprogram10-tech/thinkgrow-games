// Read every variant's own original, including the vertex colours used by this catalog.
import { readFileSync } from 'node:fs';

export const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export function glb(file) {
  const data = readFileSync(file);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  return { data, json, binary: 28 + jsonLength };
}
export function accessor(source, index) {
  const a = source.json.accessors[index], v = source.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const normalizer = a.normalized ? { 5121: 255, 5123: 65535 }[a.componentType] || 1 : 1;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
    source.data[read](source.binary + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * bytes) + k * bytes) / normalizer));
}
const srgb = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
export function readOriginalLook(short) {
  const source = glb(`${SCRATCH}/refine/orig-bld/${short}.glb`);
  const groups = source.json.meshes[0].primitives.map((p) => {
    const colors = accessor(source, p.attributes.COLOR_0);
    const factor = source.json.materials[p.material].pbrMetallicRoughness.baseColorFactor;
    const unique = new Map();
    colors.forEach((c) => {
      const linear = c.slice(0, 3).map((v, k) => v * factor[k]);
      unique.set(linear.map((v) => v.toFixed(5)).join(','), linear);
    });
    return [...unique.values()];
  });
  const forklift = short.includes('forklift');
  const colors = {
    body: groups[0][forklift ? 2 : 1], rubber: groups[0][0],
    frame: groups[forklift ? 0 : 1][forklift ? 3 : 0],
    dark: groups[forklift ? 0 : 1][1], ivory: groups[2][0],
  };
  return describeLook(short, colors);
}
function describeLook(short, colors) {
  return {
    linear: colors,
    rgb: Object.fromEntries(Object.entries(colors).map(([name, c]) => [name, c.map(srgb)])),
    stages: short.includes('-003-') ? 5 : short.includes('-002-') ? 4 : 3,
    forklift: short.includes('forklift'),
  };
}

// Exact Float32 snapshots, read and independently verified for all six originals.
// Production builds therefore continue to work after the temporary originals are removed.
const BODIES = {
  'v96-two-wheel-hand-truck-001-v1': [0.4507857859134674, 0.5972017645835876, 0.6444796919822693],
  'v96-two-wheel-hand-truck-003-v1': [0.68668532371521, 0.5028864741325378, 0.577580451965332],
  'v96-two-wheel-hand-truck-002-v1': [0.5457244515419006, 0.6172065734863281, 0.3967552185058594],
  'v96-forklift-001-v1': [0.4507857859134674, 0.5972017645835876, 0.6444796919822693],
  'v96-forklift-003-v1': [0.68668532371521, 0.5028864741325378, 0.577580451965332],
  'v96-forklift-002-v1': [0.5457244515419006, 0.6172065734863281, 0.3967552185058594],
};
export function originalLook(short) {
  if (!BODIES[short]) throw new Error(`Unknown prp160 original: ${short}`);
  return describeLook(short, {
    body: BODIES[short],
    rubber: [0.12477181851863861, 0.16513219475746155, 0.1946178376674652],
    frame: [0.3324515223503113, 0.40724021196365356, 0.43965718150138855],
    dark: [0.11697066575288773, 0.18447498977184296, 0.22696587443351746],
    ivory: [0.8549926280975342, 0.8069522380828857, 0.68668532371521],
  });
}
