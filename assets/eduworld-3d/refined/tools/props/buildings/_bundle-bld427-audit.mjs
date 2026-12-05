import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ROOT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const rows = readFileSync(`${RUN}/oc/runs/bld427/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

async function inspect(file, detailed) {
  const bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binaryStart = 28 + jsonLength;
  const values = index => {
    const a = gltf.accessors[index], view = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, j) =>
      bytes[read](binaryStart + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * size) + j * size)));
  };
  const records = [], min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const node of gltf.nodes) {
    if (node.mesh === undefined) continue;
    const mesh = gltf.meshes[node.mesh];
    for (const p of mesh.primitives) {
      const positions = values(p.attributes.POSITION);
      const place = v => {
        const q = v.map((a, k) => a * (node.scale?.[k] ?? 1));
        if (node.matrix) return [0, 1, 2].map(k => q[0] * node.matrix[k] + q[1] * node.matrix[4 + k] + q[2] * node.matrix[8 + k] + node.matrix[12 + k]);
        return q.map((a, k) => a + (node.translation?.[k] || 0));
      };
      const ps = positions.map(place), lo = [0, 1, 2].map(k => Math.min(...ps.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...ps.map(p => p[k])));
      for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], lo[k]); max[k] = Math.max(max[k], hi[k]); }
      const record = { name: node.name || mesh.name, material: gltf.materials[p.material]?.name, points: positions.length,
        min: lo.map(v => +v.toFixed(5)), max: hi.map(v => +v.toFixed(5)) };
      if (detailed && (process.argv.includes('--components') || process.argv.includes('--plan'))) {
        const parent = positions.map((_, i) => i), root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
        const connect = (a, b) => parent[root(a)] = root(b);
        const seen = new Map();
        ps.forEach((v, i) => { const key = v.map(v => v.toFixed(5)).join(','); if (seen.has(key)) connect(i, seen.get(key)); else seen.set(key, i); });
        const indices = p.indices === undefined ? positions.map((_, i) => [i]).flat() : values(p.indices).flat();
        for (let i = 0; i < indices.length; i += 3) { connect(indices[i], indices[i + 1]); connect(indices[i], indices[i + 2]); }
        const components = new Map();
        ps.forEach((v, i) => { const r = root(i); if (!components.has(r)) components.set(r, []); components.get(r).push(v); });
        record.components = [...components.values()].map(ps => ({ n: ps.length,
          min: [0, 1, 2].map(k => +Math.min(...ps.map(p => p[k])).toFixed(5)),
          max: [0, 1, 2].map(k => +Math.max(...ps.map(p => p[k])).toFixed(5)),
          ...(ps.length <= 8 ? { vertices: ps.map(p => p.map(v => +v.toFixed(5))) } : {}) }));
      }
      records.push(record);
      if (process.argv.includes('--roof') && record.material.includes('Roof')) {
        console.log('roof vertices', [...new Set(ps.filter(v => v[1] > 3.3).map(v => v.map(v => +v.toFixed(5)).join(',')))].slice(0, 30));
        console.log('high roof vertices', [...new Set(ps.filter(v => v[1] >= 5.11).map(v => v.map(v => +v.toFixed(5)).join(',')))].slice(0, 30));
      }
    }
  }
  const points = gltf.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((n, p) => n + gltf.accessors[p.attributes.POSITION].count, 0), 0);
  const imageInfo = await Promise.all((gltf.images || []).map(async image => {
    const view = gltf.bufferViews[image.bufferView], data = bytes.subarray(binaryStart + (view.byteOffset || 0), binaryStart + (view.byteOffset || 0) + view.byteLength);
    const { width, height } = await sharp(data).metadata();
    return { width, height, hash: createHash('sha256').update(data).digest('hex') };
  }));
  if (process.argv.includes('--plan')) {
    console.log(file.split('/').pop());
    for (const mesh of gltf.meshes) for (const p of mesh.primitives) {
      const colors = p.attributes.COLOR_0 === undefined ? [] : values(p.attributes.COLOR_0);
      const unique = [...new Set(colors.map(c => c.join(',')))];
      console.log('colors', gltf.materials[p.material].name, unique);
    }
    for (const r of records) for (const c of r.components || []) {
      const size = c.max.map((v, k) => +(v - c.min[k]).toFixed(5));
      if (size.some(v => v > 1.6) || (r.material.includes('Roof') && c.min[1] > 3)) {
        console.log(r.material, JSON.stringify({ min: c.min, max: c.max, size }));
      }
    }
    return undefined;
  }
  return { file, KB: +(bytes.length / 1024).toFixed(2), points, textures: gltf.textures?.length || 0,
    ...(detailed ? {} : { imageInfo }),
    bounds: { min, max }, size: `${(max[0] - min[0]).toFixed(4)} x ${(max[2] - min[2]).toFixed(4)} x ${(max[1] - min[1]).toFixed(4)}`,
    ...(detailed ? { materials: gltf.materials.map(m => ({ name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode })), records } : {}),
    budget: { points: points <= 10000, KB: bytes.length <= 450 * 1024, textures: (gltf.textures?.length || 0) <= 6,
      textureSize: imageInfo.every(image => image.width <= 256 && image.height <= 256) } };
}

const source = process.argv.includes('--source'), number = process.argv.find(a => /^00[1-5]$/.test(a));
let textureHashes;
if (process.argv.includes('--pixels')) {
  const { data, info } = await sharp(`${RUN}/oc/runs/bld427/cmp.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const wall = (x0, y0) => {
    const histogram = new Map();
    for (let y = 55; y < 325; y++) for (let x = 35; x < 445; x++) {
      const offset = ((y0 + y) * info.width + x0 + x) * info.channels;
      const [r, g, b] = data.subarray(offset, offset + 3);
      // Isolate the warm plaster; reject background, jade glass, slate and the
      // much brighter cream frames. Compare the dominant flat wall pixels.
      if (r < 155 || r > 235 || g < 145 || b < 110 || b > 215 || r - g < 2 || r - g > 24 || g - b < 14 || g - b > 46) continue;
      const key = [r, g, b].map(v => Math.floor(v / 8)).join(',');
      const entry = histogram.get(key) || { count: 0, rgb: [0, 0, 0] };
      entry.count++;
      [r, g, b].forEach((v, k) => entry.rgb[k] += v);
      histogram.set(key, entry);
    }
    const largest = [...histogram.values()].sort((a, b) => b.count - a.count)[0];
    return { pixels: largest.count, rgb: largest.rgb.map(v => +(v / largest.count).toFixed(1)) };
  };
  for (let i = 0; i < rows.length; i++) console.log(JSON.stringify({ short: rows[i].short,
    front: { original: wall(0, i * 760), refined: wall(0, i * 760 + 380) },
    back: { original: wall(480, i * 760), refined: wall(480, i * 760 + 380) } }));
} else for (const row of rows.filter(r => !number || r.short.includes(`-${number}-`))) {
  const file = source ? `${RUN}/refine/orig-bld/${row.short}.glb` : `${ROOT}/${row.path.split('/').pop()}`;
  const result = await inspect(file, source);
  if (!source && result) {
    const expectedMin = [-row.w / 2, 0, -row.d / 2], expectedMax = [row.w / 2, row.h, row.d / 2];
    result.exactDimensions = expectedMin.every((v, k) => Math.abs(v - result.bounds.min[k]) < 1e-6)
      && expectedMax.every((v, k) => Math.abs(v - result.bounds.max[k]) < 1e-6);
    const hashes = result.imageInfo.map(image => image.hash).join(',');
    textureHashes ??= hashes;
    result.sharedTextures = textureHashes === hashes;
    if (!result.exactDimensions || !result.sharedTextures || !Object.values(result.budget).every(Boolean)) throw Error(`Validation failed: ${row.short}`);
  }
  if (result) console.log(JSON.stringify(result, null, 2));
}
