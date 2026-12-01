import { readFileSync } from 'node:fs';

export const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const RUN = `${SCRATCH}/oc/runs/prp128`;

export function readGlb(file) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8'));
  const binary = 28 + jsonLength;
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const offset = binary + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * size) + k * size;
      const value = a.componentType === 5126 ? bytes.readFloatLE(offset) : a.componentType === 5121 ? bytes.readUInt8(offset) : a.componentType === 5123 ? bytes.readUInt16LE(offset) : bytes.readUInt32LE(offset);
      return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    }));
  }
  return { bytes, json, accessor };
}

export const bounds = (points) => ({
  min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
  max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))),
});

export function original(short) {
  const glb = readGlb(`${SCRATCH}/refine/orig-bld/${short}.glb`);
  const primitive = glb.json.meshes[0].primitives[0];
  const P = glb.accessor(primitive.attributes.POSITION), C = glb.accessor(primitive.attributes.COLOR_0);
  const factor = glb.json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
  const colorAt = i => C[i].map((value, k) => value * factor[k]);
  const oval = short.includes('coffee-table-002'), variant = Number(short.match(/-(\d{3})-v1$/)[1]);
  const topCount = oval ? 276 : 84, frameCount = variant === 1 ? 144 : variant === 3 ? 108 : 252;
  const frame = [];
  for (let i = topCount; i < topCount + frameCount; i += 36) frame.push(bounds(P.slice(i, i + 36)));
  const tabs = [], coffee = short.includes('coffee');
  if (!coffee) for (let i = topCount + frameCount; i < P.length; i += 36) tabs.push(bounds(P.slice(i, i + 36)));
  const shelf = coffee && variant !== 1 ? bounds(P.slice(topCount + frameCount)) : null;
  const bars = [];
  for (const p of glb.json.meshes[0].primitives.slice(1)) {
    const positions = glb.accessor(p.attributes.POSITION);
    for (let i = 0; i < positions.length; i += 72) bars.push(bounds(positions.slice(i, i + 72)));
  }
  return {
    short, coffee, variant, oval, top: bounds(P.slice(0, topCount)), frame, tabs, shelf, bars,
    colors: { top: colorAt(0), frame: colorAt(topCount), accent: !coffee ? colorAt(topCount + frameCount) : null, wood: shelf ? colorAt(topCount + frameCount) : null },
  };
}

export const srgb = color => color.slice(0, 3).map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055)));
export const rows = () => readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: Number(w), d: Number(d), h: Number(h) };
});
