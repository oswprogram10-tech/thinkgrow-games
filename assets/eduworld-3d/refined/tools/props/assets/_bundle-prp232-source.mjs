// This bundle's original mesh is triangle soup. Recover its individual connected
// pieces before refining, so every limb, hair piece and carried item keeps its bounds.
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { allParts, roundedBox } from '../../kit.mjs';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp232';
export const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));

export function readGlb(file) {
  const buffer = readFileSync(file);
  let json, binary;
  for (let at = 12; at < buffer.length;) {
    const length = buffer.readUInt32LE(at), kind = buffer.readUInt32LE(at + 4);
    at += 8;
    if (kind === 0x4e4f534a) json = JSON.parse(buffer.toString('utf8', at, at + length));
    if (kind === 0x004e4942) binary = buffer.subarray(at, at + length);
    at += length;
  }
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const types = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] };
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = widths[a.type], [bytes, method, divisor] = types[a.componentType];
    const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || width * bytes;
    return Array.from({ length: a.count * width }, (_, i) => binary[method](start + Math.floor(i / width) * stride + i % width * bytes) / (a.normalized ? divisor : 1));
  }
  return { json, binary, accessor, bytes: buffer.length };
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i++) {
    const k = i % 3;
    min[k] = Math.min(min[k], positions[i]); max[k] = Math.max(max[k], positions[i]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}
const key3 = (a) => a.map((v) => v.toFixed(6)).join(',');
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const dot = (a, b) => a.reduce((s, v, k) => s + v * b[k], 0);

export function loadOriginal(row) {
  const glb = readGlb(`${ORIGINAL}/${row.short}.glb`), { json, accessor } = glb;
  const primitives = json.meshes.flatMap((m) => m.primitives).map((p) => ({
    p, positions: accessor(p.attributes.POSITION), normals: accessor(p.attributes.NORMAL),
    colors: accessor(p.attributes.COLOR_0), colorWidth: json.accessors[p.attributes.COLOR_0].type === 'VEC4' ? 4 : 3,
    indices: p.indices === undefined ? Array.from({ length: json.accessors[p.attributes.POSITION].count }, (_, i) => i) : accessor(p.indices),
  }));
  const envelope = bounds(primitives.flatMap((p) => p.positions)), target = [row.w, row.h, row.d];
  const scale = envelope.size.map((v, k) => target[k] / v);
  const components = [];
  for (const [pi, raw] of primitives.entries()) {
    const n = raw.positions.length / 3, parent = Uint32Array.from({ length: n }, (_, i) => i), welded = new Map();
    const root = (x) => parent[x] === x ? x : (parent[x] = root(parent[x]));
    for (let i = 0; i < n; i++) {
      const key = key3(raw.positions.slice(i * 3, i * 3 + 3));
      if (welded.has(key)) parent[i] = root(welded.get(key)); else welded.set(key, i);
    }
    for (let i = 0; i < raw.indices.length; i += 3) {
      const a = root(raw.indices[i]), b = root(raw.indices[i + 1]), c = root(raw.indices[i + 2]);
      parent[b] = a; parent[c] = a;
    }
    const groups = new Map();
    for (let t = 0; t < raw.indices.length; t += 3) {
      const r = root(raw.indices[t]);
      if (!groups.has(r)) groups.set(r, []);
      groups.get(r).push(...raw.indices.slice(t, t + 3));
    }
    let ordinal = 0;
    for (const ids of groups.values()) {
      const positions = ids.flatMap((i) => raw.positions.slice(i * 3, i * 3 + 3).map((v, k) => (v - envelope.center[k]) * scale[k] + (k === 1 ? row.h / 2 : 0)));
      const colors = ids.map((i) => raw.colors.slice(i * raw.colorWidth, i * raw.colorWidth + 3).map((v, k) => v * (json.materials[raw.p.material].pbrMetallicRoughness?.baseColorFactor?.[k] ?? 1)));
      const counts = new Map();
      for (const c of colors) { const key = key3(c); counts.set(key, (counts.get(key) || 0) + 1); }
      const color = [...counts].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
      const normals = ids.flatMap((i) => norm(raw.normals.slice(i * 3, i * 3 + 3).map((v, k) => v / scale[k])));
      components.push({ pi, ordinal: ordinal++, id: `${pi}:${ordinal - 1}`, positions, normals, colors, color, box: bounds(positions), count: ids.length });
    }
  }
  return { ...glb, components, body: components.filter((c) => c.pi === 0).slice(0, 40), scale, envelope };
}

export function putOriginal(component, materialFor, { rounded = true, texture = 'fabric' } = {}) {
  const c = component, made = [];
  // Original flat rectangular garments, pockets and cases get soft edges within
  // exactly the same envelope; anatomical pieces retain the original surface.
  if (rounded && c.count === 36 && c.colors.every((color) => key3(color) === key3(c.color))) {
    const [x, y, z] = c.box.center, [w, h, d] = c.box.size;
    made.push(roundedBox(materialFor(c.color, texture), x, y, z, w, h, d, Math.min(0.007, w * 0.09, h * 0.1, d * 0.25), { seg: 1, res: 2, uv: 0.18 }));
  } else {
    const neighbours = new Map();
    for (let i = 0; i < c.positions.length / 3; i++) {
      const key = key3(c.positions.slice(i * 3, i * 3 + 3));
      if (!neighbours.has(key)) neighbours.set(key, []);
      const n = c.normals.slice(i * 3, i * 3 + 3);
      if (!neighbours.get(key).some((v) => dot(v, n) > 0.9999)) neighbours.get(key).push(n);
    }
    const batches = new Map();
    for (let t = 0; t < c.positions.length / 3; t += 3) {
      const color = c.colors[t], colorKey = key3(color);
      if (!batches.has(colorKey)) batches.set(colorKey, { material: materialFor(color, texture), positions: [], normals: [], uvs: [], indices: [], welded: new Map() });
      const part = batches.get(colorKey);
      for (let a = 0; a < 3; a++) {
        const i = t + a, at = c.positions.slice(i * 3, i * 3 + 3), old = c.normals.slice(i * 3, i * 3 + 3);
        const near = neighbours.get(key3(at)).filter((n) => dot(n, old) > 0.55);
        const normal = norm(near.reduce((sum, n) => sum.map((v, k) => v + n[k]), [0, 0, 0]));
        const key = key3(at) + '/' + key3(normal);
        let index = part.welded.get(key);
        if (index === undefined) {
          index = part.positions.length / 3; part.welded.set(key, index);
          part.positions.push(...at); part.normals.push(...normal);
          const ax = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
          part.uvs.push(at[ax === 0 ? 2 : 0] / 0.18, at[ax === 1 ? 2 : 1] / 0.18);
        }
        part.indices.push(index);
      }
    }
    for (const part of batches.values()) {
      delete part.welded; part.box = bounds(part.positions); allParts().push(part); made.push(part);
    }
  }
  const result = bounds(made.flatMap((p) => p.positions));
  for (let k = 0; k < 3; k++) if (Math.abs(result.min[k] - c.box.min[k]) > 1e-6 || Math.abs(result.max[k] - c.box.max[k]) > 1e-6) throw Error(`Changed original part bounds: ${c.id}`);
  return made;
}

export function catalogRows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const row of catalogRows()) {
    if (process.argv.includes('--audit')) {
      const file = `${REFINED}/${row.path.split('/').at(-1)}`, g = readGlb(file), j = g.json;
      const positionIds = [...new Set(j.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)))];
      const b = bounds(positionIds.flatMap((i) => g.accessor(i))), points = positionIds.reduce((sum, i) => sum + j.accessors[i].count, 0);
      const textures = j.textures?.length || 0, bytes = statSync(file).size;
      if (points > 6000 || bytes > 300000 || textures > 6) throw Error(`Budget exceeded: ${row.short}`);
      const expected = [row.w, row.h, row.d];
      if (b.size.some((v, k) => Math.abs(v - expected[k]) > 1e-6) || Math.abs(b.min[1]) > 1e-6 || Math.abs(b.center[0]) > 1e-6 || Math.abs(b.center[2]) > 1e-6) throw Error(`Wrong exact dimensions: ${row.short}`);
      console.log(`${row.short}: ${(bytes / 1024).toFixed(1)} KB (${bytes} bytes); ${points} points; ${textures} textures; ${b.size[0].toFixed(4)} x ${b.size[2].toFixed(4)} x ${b.size[1].toFixed(4)}; floor ${b.min[1].toFixed(6)}; centered ${b.center[0].toFixed(6)}, ${b.center[2].toFixed(6)}`);
    } else {
      const source = loadOriginal(row);
      console.log(row.short, JSON.stringify(source.components.map((c) => ({ id: c.id, count: c.count, color: c.color, center: c.box.center.map((v) => +v.toFixed(4)), size: c.box.size.map((v) => +v.toFixed(4)) }))));
    }
  }
}
