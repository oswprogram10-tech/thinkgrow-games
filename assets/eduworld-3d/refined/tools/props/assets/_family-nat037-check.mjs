// Family-local build, comparison, and binary-budget checks. No unrelated assets are touched.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';

const tools = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat037`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const data = readFileSync(file);
  if (data.readUInt32LE(0) !== 0x46546c67) throw Error(`Not a GLB: ${file}`);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString('utf8').trim());
  return { data, json, binaryStart: 28 + jsonLength };
}

function execute(file, args, cwd, env = {}) {
  const result = spawnSync(process.execPath, [file, ...args], {
    cwd, env: { ...process.env, ...env }, stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(`${basename(file)} exited ${result.status}`);
}

const command = process.argv[2] || 'audit';
const filter = process.argv[3];
if (command === 'build') {
  for (const row of rows.filter(r => !filter || r.short.includes(filter))) {
    execute(`${tools}/build.mjs`, ['--asset', row.id], tools);
  }
} else if (command === 'render') {
  const primary = [
    'nuphar-lutea-002', 'victoria-cruziana-002', 'euryale-ferox-002',
    'nymphoides-indica-002', 'nymphoides-aquatica-001', 'trapa-natans-002',
  ];
  const secondary = [
    'nuphar-japonica-001', 'victoria-amazonica-001', 'nymphoides-peltata-001',
    'nymphoides-cristata-001', 'euryale-ferox-001', 'trapa-natans-001',
  ];
  const chosen = (filter === 'secondary' ? secondary : primary).map(key => rows.find(r => r.short.includes(key)));
  const args = [`${run}/cmp.png`];
  for (const row of chosen) {
    const dist = Math.max(2.4, Math.max(row.w, row.d) * 1.92);
    const label = row.name.split(' · ')[0];
    args.push(`${label} 원본@${dist}@${row.h * 0.4}=orig-bld/${row.short}.glb`);
    args.push(`${label} 개선@${dist}@${row.h * 0.4}=${refined}/${basename(row.path)}`);
  }
  execute(`${scratch}/refine/ev.cjs`, args, `${scratch}/refine`, {
    VIEWS: filter === 'back' ? '[["뒤",3.84]]' : '[["앞",0.55]]',
  });
  console.log(`Comparison: ${run}/cmp.png`);
} else if (command === 'originals') {
  for (const row of rows.filter(r => r.short.includes('-001-') || r.short.includes('lutea'))) {
    const { json, data } = glb(`${scratch}/refine/orig-bld/${row.short}.glb`);
    console.log(row.name, (data.length / 1024).toFixed(1), 'KB', JSON.stringify(json.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor }))));
  }
} else if (command === 'audit') {
  const require = createRequire(import.meta.url);
  const sharp = require('sharp');
  const summary = [];
  const imageHashes = new Set();
  const { createHash } = await import('node:crypto');
  for (const row of rows) {
    const entry = readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8');
    if (entry !== "export { default } from './_family-nat037.mjs';\n") throw Error(`Incorrect entry point: ${row.short}`);
    const manifest = JSON.parse(readFileSync(`${refined}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error(`Incorrect manifest: ${row.short}`);
    const { data, json, binaryStart } = glb(`${refined}/${basename(row.path)}`);
    const positions = [...new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))].map(i => json.accessors[i]);
    const points = positions.reduce((n, a) => n + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [row.w, row.d, row.h];
    if (actual.some((v, k) => Math.abs(v - expected[k]) > 1e-6)) throw Error(`Incorrect exact dimensions: ${row.short}`);
    if (Math.abs(min[1]) > 1e-7 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) throw Error(`Incorrect centering/floor: ${row.short}`);
    if (points > 2500 || data.length > 120000) throw Error(`Over budget: ${row.short}: ${points} points, ${data.length} bytes`);
    for (const accessor of positions) {
      const view = json.bufferViews[accessor.bufferView];
      const begin = binaryStart + (view.byteOffset || 0) + (accessor.byteOffset || 0);
      const stride = view.byteStride || 12;
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const value = data.readFloatLE(begin + i * stride + k * 4);
        if (!Number.isFinite(value) || value < min[k] - 1e-6 || value > max[k] + 1e-6) throw Error(`Invalid position: ${row.short}`);
      }
    }
    if ((json.images?.length || 0) > 4) throw Error('Too many textures');
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const bytes = data.subarray(binaryStart + (view.byteOffset || 0), binaryStart + (view.byteOffset || 0) + view.byteLength);
      const metadata = await sharp(bytes).metadata();
      if (metadata.width < 128 || metadata.height < 128 || metadata.width > 256 || metadata.height > 256 || metadata.hasAlpha) throw Error('Invalid texture dimensions/alpha');
      imageHashes.add(createHash('sha256').update(bytes).digest('hex'));
    }
    if (json.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || (m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1) !== 1)) throw Error('Transparent material');
    if (json.materials.some(m => m.pbrMetallicRoughness?.roughnessFactor !== 1 || m.pbrMetallicRoughness?.metallicFactor !== 0)) throw Error('Non-matte material');
    summary.push({ short: row.short, points, kb: data.length / 1024 });
    console.log(`${row.name}: ${points} points, ${(data.length / 1024).toFixed(2)} KB; ${actual.map(v => v.toFixed(4)).join(' x ')}; centered, y=0; ${json.images.length} opaque textures`);
  }
  console.log(JSON.stringify({ models: summary.length, points: [Math.min(...summary.map(r => r.points)), Math.max(...summary.map(r => r.points))], kb: [Math.min(...summary.map(r => r.kb)), Math.max(...summary.map(r => r.kb))], uniqueFamilyTextures: imageHashes.size }));
} else {
  throw Error(`Unknown command ${command}`);
}
