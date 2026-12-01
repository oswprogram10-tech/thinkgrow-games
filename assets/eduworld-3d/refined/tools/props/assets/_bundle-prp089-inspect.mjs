// Bundle-local binary inspection: original vertex colours, layout, and final limits.
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const SHORTS = ['path-ramp-002', 'path-ramp-003', 'path-ramp-001', 'path-bridge-003', 'path-bridge-002', 'path-bridge-001'];
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export function readGlb(file) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  return { json: JSON.parse(bytes.subarray(20, 20 + jsonLength).toString()), binary: bytes.subarray(28 + jsonLength), bytes: bytes.length };
}

export function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const sizes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
  const size = sizes[a.componentType], stride = view.byteStride || width * size;
  const values = [];
  for (let i = 0; i < a.count; i++) {
    const v = [];
    for (let k = 0; k < width; k++) {
      const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * stride + k * size;
      let x = a.componentType === 5126 ? glb.binary.readFloatLE(offset) : a.componentType === 5125 ? glb.binary.readUInt32LE(offset) : a.componentType === 5123 ? glb.binary.readUInt16LE(offset) : glb.binary.readUInt8(offset);
      if (a.normalized && a.componentType !== 5126) x /= a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 4294967295;
      v.push(x);
    }
    values.push(v);
  }
  return values;
}

const rounded = v => v.map(x => +x.toFixed(6));
export function originalReport(short) {
  const glb = readGlb(`${ORIGINALS}${short}.glb`), groups = new Map();
  for (const mesh of glb.json.meshes) for (const p of mesh.primitives) {
    const positions = accessor(glb, p.attributes.POSITION), colors = p.attributes.COLOR_0 === undefined ? null : accessor(glb, p.attributes.COLOR_0);
    const factor = glb.json.materials[p.material].pbrMetallicRoughness.baseColorFactor;
    positions.forEach((v, i) => {
      const color = (colors?.[i] || [1, 1, 1]).slice(0, 3).map((c, k) => +(c * factor[k]).toFixed(6));
      const key = color.join(','), group = groups.get(key) || { color, count: 0, vertices: new Map(), min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      group.count++;
      group.vertices.set(rounded(v).join(','), rounded(v));
      for (let k = 0; k < 3; k++) { group.min[k] = Math.min(group.min[k], v[k]); group.max[k] = Math.max(group.max[k], v[k]); }
      groups.set(key, group);
    });
  }
  return { short, groups: [...groups.values()].map(g => ({ color: g.color, rgb: g.color.map(c => Math.round(c * 255)), count: g.count, min: rounded(g.min), max: rounded(g.max), ...(short.includes('ramp') ? { vertices: [...g.vertices.values()] } : {}) })) };
}

export function finalReport(short) {
  const file = new URL(`../../../ew3d-${short}-v1.glb`, import.meta.url), glb = readGlb(file);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], seen = new Set();
  let points = 0;
  for (const m of glb.json.meshes) for (const p of m.primitives) {
    const index = p.attributes.POSITION;
    if (!seen.has(index)) { points += glb.json.accessors[index].count; seen.add(index); }
    for (const v of accessor(glb, index)) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], v[k]); max[k] = Math.max(max[k], v[k]); }
  }
  return { short, KB: +(statSync(file).size / 1024).toFixed(2), points, textures: glb.json.textures?.length || 0, size: rounded([max[0] - min[0], max[2] - min[2], max[1] - min[1]]), min: rounded(min), max: rounded(max), centerXZ: rounded([(max[0] + min[0]) / 2, (max[2] + min[2]) / 2]) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const short of SHORTS) console.log(JSON.stringify(process.argv[2] === 'final' ? finalReport(short) : originalReport(short)));
}
