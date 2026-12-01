import { readFileSync } from 'node:fs';

export const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const RUN = `${SCRATCH}/oc/runs/prp148`;
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';

export function glb(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length));
  const binary = 28 + length;
  const read = index => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const readers = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = bytes[readers[a.componentType]](binary + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * size) + k * size);
      return a.normalized ? value / ({ 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType] || 1) : value;
    }));
  };
  return { bytes, json, binary, read };
}

export const colourKey = c => c.slice(0, 3).map(v => v.toFixed(5)).join(',');
export function bounds(points) {
  const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: max.map((v, k) => v - min[k]) };
}

// The original material factors are white. Its actual colours are in COLOR_0.
// Read each asset independently, including its ivory, wood, lights and windows.
export function original(short) {
  const source = glb(`${SCRATCH}/refine/orig-bld/${short}.glb`);
  const primitives = source.json.meshes[0].primitives.map(p => {
    const factor = source.json.materials[p.material].pbrMetallicRoughness.baseColorFactor;
    return { P: source.read(p.attributes.POSITION), N: source.read(p.attributes.NORMAL),
      C: source.read(p.attributes.COLOR_0).map(c => c.slice(0, 3).map((v, k) => v * factor[k])) };
  });
  const [body, frame, detail] = primitives;
  const colours = {
    tyre: body.C[0], chassis: body.C[672], body: body.C[708],
    ivory: body.C[852], steel: frame.C.find((c, i) => Math.abs(frame.P[i][0]) > 0.66 && c[0] > 0.3),
    dark: frame.C.find(c => c[0] < 0.05),
    glass: detail.C.find(c => c[2] > 0.8 && c[0] < 0.6),
    handle: detail.C.find(c => c[0] > 0.90 && c[0] < 0.99),
    tail: detail.C.find(c => c[0] > 0.65 && c[0] < 0.7 && c[1] < 0.4),
    head: detail.C.find(c => c[0] > 0.99),
  };
  const dump = short.includes('dump');
  if (dump) colours.wood = body.C.find(c => c[0] > 0.60 && c[0] < 0.61 && c[1] < 0.46);
  for (const [name, c] of Object.entries(colours)) if (!c) throw Error(`${short}: missing original ${name}`);
  const solids = [];
  for (let i = 672; i < body.P.length; i += 36) {
    const points = body.P.slice(i, i + 36);
    solids.push({ ...bounds(points), points, colour: body.C[i], upperCab: i === 744, sourceIndex: i });
  }
  const glassKey = colourKey(colours.glass), windows = [];
  for (let i = 0; i < detail.P.length; i += 6) {
    if (colourKey(detail.C[i]) !== glassKey) continue;
    const points = [...new Map(detail.P.slice(i, i + 6).map(p => [p.join(','), p])).values()];
    windows.push({ points, normal: detail.N[i] });
  }
  const cab = solids.find(p => p.upperCab);
  const s = -solids[1].center[2] / 1.12;
  const cargo = solids.filter(p => p.sourceIndex > 924 && p.center[2] > 0.1 && p.size[2] > 1.5);
  return { ...source, primitives, colours, solids, windows, cab, s, dump, cargo };
}
