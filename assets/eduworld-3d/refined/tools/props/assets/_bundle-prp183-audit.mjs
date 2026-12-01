import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp183';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';

export function readGlb(file) {
  const bytes = fs.readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binary = bytes.subarray(28 + jsonLength);
  return { bytes, json, binary };
}

export function readAccessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const formats = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2], 5121: ['readUInt8', 1] };
  const [method, size] = formats[a.componentType];
  const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || components * size;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) => glb.binary[method](start + i * stride + k * size)));
}

export function rows() {
  return fs.readFileSync(path.join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
    const [id, short, library, name, w, d, h] = line.split('\t');
    return { id, short, library, name, w: +w, d: +d, h: +h };
  });
}

export function components(glb) {
  const result = [];
  for (const primitive of glb.json.meshes.flatMap(m => m.primitives)) {
    const positions = readAccessor(glb, primitive.attributes.POSITION);
    const colors = readAccessor(glb, primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : readAccessor(glb, primitive.indices).flat();
    const parents = positions.map((_, i) => i), seen = new Map();
    function root(i) { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; }
    function join(a, b) { parents[root(b)] = root(a); }
    positions.forEach((p, i) => {
      const key = p.map(n => Math.round(n * 1e5)).join(',') + '/' + colors[i].map(n => n.toFixed(5)).join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    positions.forEach((_, i) => { const key = root(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(i); });
    for (const ids of groups.values()) {
      const points = ids.map(i => positions[i]);
      result.push({ primitive, ids, color: colors[ids[0]], min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) });
    }
  }
  return result;
}

async function report(row, original, detailed) {
  const glb = readGlb(original ? path.join(ORIGINALS, row.short + '.glb') : path.join(REFINED, path.basename(row.library)));
  const { json: j, bytes } = glb;
  const ps = j.meshes.flatMap(m => m.primitives);
  const points = ps.reduce((n, p) => n + j.accessors[p.attributes.POSITION].count, 0);
  const xyz = ps.flatMap(p => readAccessor(glb, p.attributes.POSITION));
  const min = [0, 1, 2].map(k => Math.min(...xyz.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...xyz.map(p => p[k])));
  const result = { short: row.short, bytes: bytes.length, KB: +(bytes.length / 1024).toFixed(2), points, textures: j.textures?.length || 0, min, max,
    size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]].map(n => +n.toFixed(6)), catalog: [row.w, row.d, row.h] };
  if (detailed) {
    result.materials = j.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness }));
    result.nodes = j.nodes;
    result.meshes = j.meshes.map(m => ({ name: m.name, parts: m.primitives.map(p => ({ material: p.material, count: j.accessors[p.attributes.POSITION].count, min: j.accessors[p.attributes.POSITION].min, max: j.accessors[p.attributes.POSITION].max })) }));
  }
  if (process.argv.includes('--colors')) {
    result.colors = ps.map(p => {
      const colors = readAccessor(glb, p.attributes.COLOR_0), positions = readAccessor(glb, p.attributes.POSITION), groups = new Map();
      colors.forEach((c, i) => {
        const key = c.map(n => +n.toFixed(6)).join(',');
        if (!groups.has(key)) groups.set(key, []);
        groups.get(key).push(positions[i]);
      });
      return { material: p.material, groups: [...groups].map(([color, positions]) => ({ color, count: positions.length,
        min: [0, 1, 2].map(k => +Math.min(...positions.map(p => p[k])).toFixed(5)),
        max: [0, 1, 2].map(k => +Math.max(...positions.map(p => p[k])).toFixed(5)) })) };
    });
  }
  if (process.argv.includes('--components')) result.components = components(glb).map(c => ({ material: c.primitive.material, count: c.ids.length,
    color: c.color.map(n => +n.toFixed(4)), min: c.min.map(n => +n.toFixed(5)), max: c.max.map(n => +n.toFixed(5)) }));
  if (!original) {
    const textureSizes = await Promise.all((j.images || []).map(async image => {
      const view = j.bufferViews[image.bufferView], start = view.byteOffset || 0;
      const metadata = await sharp(glb.binary.subarray(start, start + view.byteLength)).metadata();
      return [metadata.width, metadata.height];
    }));
    const source = readGlb(path.join(ORIGINALS, row.short + '.glb'));
    const wheels = components(source).filter(c => c.primitive.material === 0 && c.ids.length >= 168);
    const white = [246, 246, 242].map(n => ((n / 255 + 0.055) / 1.055) ** 2.4);
    const wheelDeltas = wheels.map(c => {
      const sameColor = wheel => wheel.color.every((n, i) => Math.abs(n - c.color[i]) < 1e-6);
      const siblings = wheels.filter(sameColor);
      const center = c.min.map((v, k) => (v + c.max[k]) / 2);
      const material = j.materials.findIndex(m => c.color.slice(0, 3).every((v, k) => Math.abs(m.pbrMetallicRoughness.baseColorFactor[k] - Math.min(1, v / white[k])) < 1e-6));
      const vertices = ps.filter(p => p.material === material).flatMap(p => readAccessor(glb, p.attributes.POSITION)).filter(p => {
        const distance = center => p.reduce((s, v, k) => s + (v - center[k]) ** 2, 0);
        return siblings.every(sibling => distance(center) <= distance(sibling.min.map((v, k) => (v + sibling.max[k]) / 2)) + 1e-12);
      });
      const actualMin = [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), actualMax = [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k])));
      return Math.max(...actualMin.map((n, k) => Math.abs(n - c.min[k])), ...actualMax.map((n, k) => Math.abs(n - c.max[k])));
    });
    result.textureSizes = textureSizes;
    result.wheelMaxDeviationMetres = Math.max(...wheelDeltas);
    result.pass = points <= 6000 && bytes.length <= 300000 && (j.textures?.length || 0) <= 6 &&
      result.size.every((n, i) => Math.abs(n - result.catalog[i]) < 0.00001) && Math.abs(min[1]) < 0.00001 &&
      Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001 &&
      textureSizes.every(size => size.every(n => n <= 512)) && result.wheelMaxDeviationMetres < 0.000005;
  }
  return result;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--render')) {
    const args = rows().flatMap(row => [
      `${row.name} 원본@3.4@0.51=orig-bld/${row.short}.glb`,
      `${row.name} 개선@3.4@0.51=${REFINED}/${path.basename(row.library)}`,
    ]);
    const child = spawnSync('node', ['ev.cjs', path.join(RUN, 'cmp.png'), ...args], { cwd: path.dirname(ORIGINALS), stdio: 'inherit' });
    process.exitCode = child.status ?? 1;
  } else {
    const original = process.argv.includes('--original');
    const selected = rows().filter((r, i) => !process.argv.includes('--first') || i === 0);
    const results = await Promise.all(selected.map(row => report(row, original, process.argv.includes('--detail'))));
    console.log(JSON.stringify(results, null, 2));
    if (!original && results.some(r => !r.pass)) process.exitCode = 1;
  }
}
