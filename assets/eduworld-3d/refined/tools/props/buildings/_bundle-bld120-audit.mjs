import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld120';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export const rows = () => readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function readGlb(path) {
  const bytes = readFileSync(path);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${path}`);
  let json, bin;
  for (let offset = 12; offset < bytes.length;) {
    const size = bytes.readUInt32LE(offset), type = bytes.readUInt32LE(offset + 4);
    const chunk = bytes.subarray(offset + 8, offset + 8 + size);
    if (type === 0x4e4f534a) json = JSON.parse(chunk.toString());
    if (type === 0x004e4942) bin = chunk;
    offset += 8 + size;
  }
  return { json, bin, bytes: bytes.length };
}

export function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const method = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || size * components;
  const values = [];
  for (let i = 0; i < a.count; i++) for (let k = 0; k < components; k++) values.push(glb.bin[method](start + i * stride + k * size));
  return values;
}

function inspect() {
  for (const row of rows()) {
    const glb = readGlb(`${ORIGINALS}/${row.short}.glb`), j = glb.json;
    console.log(JSON.stringify({ short: row.short, bytes: glb.bytes, materials: j.materials,
      nodes: j.nodes, meshes: j.meshes.map((m, i) => ({ index: i, name: m.name, primitives: m.primitives.map(p => {
        const a = j.accessors[p.attributes.POSITION];
        return { material: p.material, points: a.count, min: a.min, max: a.max };
      }) })) }, null, 2));
  }
}

function profile() {
  for (const row of rows()) {
    const glb = readGlb(`${ORIGINALS}/${row.short}.glb`), groups = new Map();
    for (const mesh of glb.json.meshes) for (const p of mesh.primitives) {
      const P = accessor(glb, p.attributes.POSITION), C = accessor(glb, p.attributes.COLOR_0);
      const n = glb.json.accessors[p.attributes.COLOR_0].type === 'VEC4' ? 4 : 3;
      for (let i = 0; i < P.length / 3; i++) {
        const color = C.slice(i * n, i * n + n).map(x => +x.toFixed(4));
        const key = color.join(','), group = groups.get(key) || { color, count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], xy: new Set() };
        group.count++;
        for (let k = 0; k < 3; k++) { group.min[k] = Math.min(group.min[k], P[i * 3 + k]); group.max[k] = Math.max(group.max[k], P[i * 3 + k]); }
        group.xy.add(`${P[i * 3].toFixed(4)},${P[i * 3 + 1].toFixed(4)}`);
        groups.set(key, group);
      }
    }
    console.log(JSON.stringify({ short: row.short, groups: [...groups.values()].map(g => ({ ...g, xy: g.xy.size < 65 ? [...g.xy] : `${g.xy.size} pairs` })) }, null, 2));
  }
}

function components() {
  const row = rows()[0], glb = readGlb(`${ORIGINALS}/${row.short}.glb`);
  for (const p of glb.json.meshes[0].primitives) {
    const P = accessor(glb, p.attributes.POSITION), C = accessor(glb, p.attributes.COLOR_0), I = accessor(glb, p.indices);
    const n = P.length / 3, parent = Array.from({ length: n }, (_, i) => i), seen = new Map();
    const root = x => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    for (let i = 0; i < n; i++) {
      const key = P.slice(i * 3, i * 3 + 3).map(v => v.toFixed(4)).join(',') + C.slice(i * 4, i * 4 + 4).map(v => v.toFixed(3)).join(',');
      if (seen.has(key)) join(i, seen.get(key)); else seen.set(key, i);
    }
    for (let i = 0; i < I.length; i += 3) { join(I[i], I[i + 1]); join(I[i], I[i + 2]); }
    const groups = new Map();
    for (let i = 0; i < n; i++) {
      const key = root(i), g = groups.get(key) || { count: 0, color: C.slice(i * 4, i * 4 + 4), min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
      g.count++;
      for (let k = 0; k < 3; k++) { g.min[k] = Math.min(g.min[k], P[i * 3 + k]); g.max[k] = Math.max(g.max[k], P[i * 3 + k]); }
      groups.set(key, g);
    }
    console.log(JSON.stringify({ material: p.material, components: [...groups.values()] }, null, 2));
  }
}

async function audit() {
  let sharedTextureHashes;
  for (const row of rows()) {
    const file = row.path.split('/').pop(), glb = readGlb(`${REFINED}/${file}`), j = glb.json;
    let points = 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const mesh of j.meshes) for (const p of mesh.primitives) {
      const a = j.accessors[p.attributes.POSITION], P = accessor(glb, p.attributes.POSITION);
      points += a.count;
      for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
        min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
      }
    }
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
    const exact = got.every((value, k) => Math.abs(value - expected[k]) < 0.00002);
    const centred = Math.abs(min[0] + max[0]) < 0.00002 && Math.abs(min[2] + max[2]) < 0.00002;
    const grounded = Math.abs(min[1]) < 0.00002, textures = j.textures?.length || 0;
    const textureDetails = [];
    for (const image of j.images || []) {
      const view = j.bufferViews[image.bufferView], data = glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const metadata = await sharp(data).metadata();
      textureDetails.push({ width: metadata.width, height: metadata.height, hash: createHash('sha256').update(data).digest('hex').slice(0, 16) });
    }
    const hashes = textureDetails.map(t => t.hash).join(',');
    sharedTextureHashes ??= hashes;
    const sharedTextures = hashes === sharedTextureHashes;
    const textureSizesOK = textureDetails.every((t, i) => t.width <= (i === 0 ? 512 : 256) && t.height <= (i === 0 ? 512 : 256));
    const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/building-${row.short}.json`, 'utf8'))[row.id];
    const manifestOK = manifest?.file === file && manifest?.path === row.path && manifest?.role === 'building';
    const doorPositions = j.meshes.flatMap(mesh => mesh.primitives.filter(p => j.materials[p.material].name === 'Collection doors and brackets').flatMap(p => accessor(glb, p.attributes.POSITION)));
    let entranceOK = true;
    for (const x of [row.entrance.x - 0.47, row.entrance.x + 0.47]) for (const y of [0.18, 1.88]) {
      let found = false;
      for (let i = 0; i < doorPositions.length; i += 3) if (Math.abs(doorPositions[i] - x) < 0.00002 && Math.abs(doorPositions[i + 1] - y) < 0.00002 && Math.abs(doorPositions[i + 2] - row.entrance.z) < 0.00002) found = true;
      entranceOK &&= found;
    }
    const summary = { short: row.short, KB: +(glb.bytes / 1024).toFixed(2), points, textures,
      size: `${got.map(n => n.toFixed(4)).join(' x ')} (catalog ${expected.join(' x ')}), floor at ${min[1].toFixed(4)}`,
      min, max, exact, centred, grounded, entranceOK, manifestOK, sharedTextures, textureSizesOK, textureDetails,
      glass: j.materials.filter(m => /Original.*glass/i.test(m.name)).map(m => ({ name: m.name, color: m.pbrMetallicRoughness.baseColorFactor, alpha: m.alphaMode || 'OPAQUE' })) };
    console.log(JSON.stringify(summary));
    if (points > 10000 || glb.bytes > 450 * 1024 || textures > 6 || !exact || !centred || !grounded || !entranceOK || !manifestOK || !sharedTextures || !textureSizesOK) process.exitCode = 1;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv[2] === 'inspect') inspect();
  else if (process.argv[2] === 'profile') profile();
  else if (process.argv[2] === 'components') components();
  else await audit();
}
