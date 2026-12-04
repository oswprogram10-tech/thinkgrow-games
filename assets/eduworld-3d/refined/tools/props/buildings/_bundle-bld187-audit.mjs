import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export function readGlb(file) {
  const data = readFileSync(file);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const bin = data.subarray(28 + jsonLength);
  return { data, json, bin };
}

export function accessorValues(glb, index) {
  const a = glb.json.accessors[index], v = glb.json.bufferViews[a.bufferView];
  const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const bytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const getter = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const start = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || bytes * count;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, k) => glb.bin[getter](start + i * stride + k * bytes)));
}

function inspect(file, full) {
  const glb = readGlb(file), j = glb.json;
  let points = 0;
  const meshes = (j.meshes || []).map((m, index) => ({ index, name: m.name, primitives: m.primitives.map(p => {
    const a = j.accessors[p.attributes.POSITION]; points += a.count;
    return { material: p.material, points: a.count, min: a.min, max: a.max, attributes: p.attributes };
  }) }));
  const result = { file: basename(file), KB: +(glb.data.length / 1024).toFixed(2), points, textures: j.textures?.length || 0,
    materials: j.materials?.map((m, index) => ({ index, name: m.name, pbr: m.pbrMetallicRoughness, alphaMode: m.alphaMode })),
    ...(full ? { nodes: j.nodes, meshes } : { bounds: meshes.flatMap(m => m.primitives.map(p => ({ min: p.min, max: p.max }))) }) };
  console.log(JSON.stringify(result, null, 2));
}

async function verifyBundle() {
  const root = '/home/user/thinkgrow-games/assets/eduworld-3d/refined/';
  const list = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld187/list.tsv';
  let sharedImageHashes;
  for (const line of readFileSync(list, 'utf8').trim().split('\n')) {
    const [id, short, library, name, w, d, h] = line.split('\t');
    const glb = readGlb(root + basename(library)), { data, json: j } = glb;
    const indices = new Set(j.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const points = [...indices].reduce((sum, index) => sum + j.accessors[index].count, 0);
    const min = [0, 1, 2].map(k => Math.min(...[...indices].map(i => j.accessors[i].min[k])));
    const max = [0, 1, 2].map(k => Math.max(...[...indices].map(i => j.accessors[i].max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [+w, +d, +h], exact = size.every((v, i) => Math.abs(v - expected[i]) < 0.000003);
    const centered = Math.abs(max[0] + min[0]) < 0.000003 && Math.abs(max[2] + min[2]) < 0.000003;
    const actualPositions = [...indices].flatMap(index => accessorValues(glb, index));
    const actualMin = [0, 1, 2].map(k => Math.min(...actualPositions.map(p => p[k])));
    const actualMax = [0, 1, 2].map(k => Math.max(...actualPositions.map(p => p[k])));
    const storedBoundsMatch = actualMin.every((v, k) => Math.abs(v - min[k]) < 0.000003 && Math.abs(actualMax[k] - max[k]) < 0.000003);
    const imageHashes = [], textureSizes = [];
    for (const image of j.images || []) {
      const view = j.bufferViews[image.bufferView], bytes = glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      imageHashes.push(createHash('sha256').update(bytes).digest('hex'));
      const meta = await sharp(bytes).metadata(); textureSizes.push([meta.width, meta.height]);
    }
    sharedImageHashes ??= imageHashes;
    const reusedTextures = imageHashes.every((hash, i) => hash === sharedImageHashes[i]);
    const texturesWithinBudget = textureSizes.every(s => s.every(v => v <= 256));
    const wall = j.materials[0], glass = j.materials[3];
    const flatWallAndGlass = !wall.pbrMetallicRoughness.baseColorTexture && !glass.pbrMetallicRoughness.baseColorTexture && !glass.alphaMode;
    const geometryFinite = actualPositions.every(p => p.every(Number.isFinite));
    const ok = exact && centered && storedBoundsMatch && geometryFinite && reusedTextures && texturesWithinBudget && flatWallAndGlass && Math.abs(min[1]) < 0.000003 && points <= 10000 && data.length <= 450 * 1024 && (j.textures?.length || 0) <= 6;
    console.log(JSON.stringify({ short, name, KB: +(data.length / 1024).toFixed(2), points, textures: j.textures?.length || 0, textureSizes, reusedTextures, flatWallAndGlass, size, expected, floor: min[1], centered, exact, storedBoundsMatch, ok }));
    if (!ok) process.exitCode = 1;
  }
}

function colorParts(file) {
  const glb = readGlb(file);
  console.log(basename(file));
  for (const p of glb.json.meshes[0].primitives) {
    const positions = accessorValues(glb, p.attributes.POSITION), colors = accessorValues(glb, p.attributes.COLOR_0);
    const runs = [];
    for (let i = 0; i < positions.length; i++) {
      const color = colors[i].map(v => +v.toFixed(4)), key = color.join(',');
      let run = runs.at(-1);
      if (run?.key !== key) { run = { key, start: i, count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }; runs.push(run); }
      run.count++;
      for (let k = 0; k < 3; k++) { run.min[k] = Math.min(run.min[k], positions[i][k]); run.max[k] = Math.max(run.max[k], positions[i][k]); }
    }
    console.log(JSON.stringify({ material: p.material, runs: runs.map(r => ({ ...r, min: r.min.map(x => +x.toFixed(4)), max: r.max.map(x => +x.toFixed(4)) })) }, null, 2));
  }
}

function boxes(file) {
  const glb = readGlb(file);
  console.log(basename(file));
  for (const p of glb.json.meshes[0].primitives) {
    const P = accessorValues(glb, p.attributes.POSITION), C = accessorValues(glb, p.attributes.COLOR_0);
    console.log('material', p.material);
    for (let i = 0; i < P.length; i += 36) {
      const positions = P.slice(i, i + 36), min = [0, 1, 2].map(k => Math.min(...positions.map(v => v[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(v => v[k])));
      console.log(JSON.stringify({ start: i, color: C[i].map(v => +v.toFixed(4)), center: min.map((v, k) => +((v + max[k]) / 2).toFixed(5)), size: min.map((v, k) => +(max[k] - v).toFixed(5)), unique: [0, 1, 2].map(k => [...new Set(positions.map(v => +v[k].toFixed(5)))]) }));
    }
  }
}

if (process.argv[1]?.endsWith('_bundle-bld187-audit.mjs')) {
  const args = process.argv.slice(2), full = args.includes('--full');
  if (args.includes('--bundle')) await verifyBundle();
  for (const file of args.filter(a => !a.startsWith('--'))) args.includes('--boxes') ? boxes(file) : args.includes('--parts') ? colorParts(file) : inspect(file, full);
}
