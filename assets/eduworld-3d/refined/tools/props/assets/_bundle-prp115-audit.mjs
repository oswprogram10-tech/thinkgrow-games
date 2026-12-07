import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp115';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = fileURLToPath(new URL('../../..', import.meta.url));

export function readGlb(file) {
  const data = readFileSync(file);
  const length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString());
  return { json, data, binaryOffset: 28 + length };
}

export function original(short) {
  return readGlb(`${ORIGINALS}/${short}.glb`).json;
}

export function readAccessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const divisor = a.normalized ? { 5121: 255, 5123: 65535 }[a.componentType] || 1 : 1;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) =>
    glb.data[read](glb.binaryOffset + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || bytes * components) + k * bytes) / divisor));
}

export function originalColors(short) {
  const glb = readGlb(`${ORIGINALS}/${short}.glb`), groups = new Map();
  for (const primitive of glb.json.meshes.flatMap(m => m.primitives)) {
    const positions = readAccessor(glb, primitive.attributes.POSITION);
    const colors = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1, 1]) : readAccessor(glb, primitive.attributes.COLOR_0);
    const factor = glb.json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    positions.forEach((position, i) => {
      const color = colors[i].slice(0, 3).map((value, k) => value * factor[k]);
      const key = color.map(x => Math.round(x * 255)).join(',');
      if (!groups.has(key)) groups.set(key, { rgb: color.map(x => +(x * 255).toFixed(2)), count: 0, min: [...position], max: [...position] });
      const group = groups.get(key); group.count++;
      for (let k = 0; k < 3; k++) { group.min[k] = Math.min(group.min[k], position[k]); group.max[k] = Math.max(group.max[k], position[k]); }
    });
  }
  return [...groups.values()].sort((a, b) => b.count - a.count);
}

function summarize(file, details) {
  const { json: g, data, binaryOffset } = readGlb(file);
  const positions = [...new Set(g.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
  const points = positions.reduce((sum, i) => sum + g.accessors[i].count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const i of positions) {
    const a = g.accessors[i], v = g.bufferViews[a.bufferView];
    for (let j = 0; j < a.count; j++) for (let k = 0; k < 3; k++) {
      const x = data.readFloatLE(binaryOffset + (v.byteOffset || 0) + (a.byteOffset || 0) + j * (v.byteStride || 12) + k * 4);
      min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x);
    }
  }
  const summary = { file, bytes: statSync(file).size, KB: +(data.length / 1024).toFixed(2), points,
    textures: g.textures?.length || 0, bounds: { min, max }, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]] };
  if (details) {
    summary.nodes = g.nodes;
    summary.materials = g.materials;
    summary.primitives = g.meshes.flatMap(m => m.primitives.map(p => ({ material: p.material, points: g.accessors[p.attributes.POSITION].count,
      min: g.accessors[p.attributes.POSITION].min, max: g.accessors[p.attributes.POSITION].max })));
    summary.colors = originalColors(file.split('/').pop().replace('.glb', ''));
  }
  return summary;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
  let sharedTextures;
  for (const row of rows) {
    const isOriginal = process.argv.includes('--original');
    const file = isOriginal ? `${ORIGINALS}/${row.short}.glb` : `${REFINED}/${row.path.split('/').pop()}`;
    const result = summarize(file, isOriginal);
    if (isOriginal && process.argv.includes('--shapes')) {
      const glb = readGlb(file);
      const byColor = new Map();
      for (const p of glb.json.meshes.flatMap(m => m.primitives)) {
        const positions = readAccessor(glb, p.attributes.POSITION), colors = readAccessor(glb, p.attributes.COLOR_0);
        colors.forEach((color, i) => {
          const key = color.slice(0, 3).map(x => Math.round(x * 255)).join(',');
          if (!byColor.has(key)) byColor.set(key, new Set());
          byColor.get(key).add(positions[i].map(x => +x.toFixed(5)).join(','));
        });
      }
      result.shapes = [...byColor].filter(([, p]) => p.size < 65).map(([rgb, positions]) => ({ rgb, positions: [...positions] }));
      delete result.nodes; delete result.materials; delete result.primitives; delete result.colors;
    }
    if (!isOriginal) {
      const glb = readGlb(file), hashes = [], imageSizes = [];
      for (const image of glb.json.images || []) {
        const view = glb.json.bufferViews[image.bufferView];
        const bytes = glb.data.subarray(glb.binaryOffset + (view.byteOffset || 0), glb.binaryOffset + (view.byteOffset || 0) + view.byteLength);
        hashes.push(createHash('sha256').update(bytes).digest('hex'));
        const metadata = await sharp(bytes).metadata();
        imageSizes.push([metadata.width, metadata.height]);
      }
      sharedTextures ??= hashes;
      result.sharedTexturesMatch = JSON.stringify(hashes) === JSON.stringify(sharedTextures);
      result.textureSizes = imageSizes;
      const sourceColors = originalColors(row.short).map(c => c.rgb);
      result.originalHuesMatch = glb.json.materials.filter(m => m.name.startsWith(`Original ${row.short} `)).every(material => {
        const rgb = material.pbrMetallicRoughness.baseColorFactor.slice(0, 3);
        const peak = Math.max(...rgb);
        return sourceColors.some(source => source.every((value, k) => Math.abs(value / Math.max(...source) - rgb[k] / peak) < 0.0002));
      });
      const expected = [row.w, row.d, row.h];
      result.pass = result.points <= 6000 && result.bytes <= 300 * 1024 && result.textures <= 6 &&
        result.sharedTexturesMatch && result.originalHuesMatch && imageSizes.every(size => size.every(value => value <= 512)) &&
        expected.every((value, i) => Math.abs(value - result.size[i]) < 0.00001) &&
        Math.abs(result.bounds.min[1]) < 0.000001 &&
        Math.abs(result.bounds.min[0] + result.bounds.max[0]) < 0.000001 &&
        Math.abs(result.bounds.min[2] + result.bounds.max[2]) < 0.000001;
      if (!result.pass) process.exitCode = 1;
    }
    console.log(JSON.stringify({ short: row.short, ...result }));
  }
}
