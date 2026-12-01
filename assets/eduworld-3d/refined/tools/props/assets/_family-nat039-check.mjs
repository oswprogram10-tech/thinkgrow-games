// Family-local build, comparison and binary-budget checks. Does not modify shared tools.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat039`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const [mode = 'verify', ...args] = process.argv.slice(2);
const selected = args.length ? args.map(i => rows[+i]) : rows;
if (selected.some(r => !r)) throw Error('Invalid row index');
function execute(command, argv, cwd, env = process.env) {
  const result = spawnSync(command, argv, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`${command} failed: ${result.status}`);
}
function unpack(file) {
  const data = readFileSync(file);
  const length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString());
  return { data, json, binary: data.subarray(28 + length) };
}
if (mode === 'build') {
  for (const row of selected) execute(process.execPath, ['build.mjs', '--asset', row.id], tools);
} else if (mode === 'render' || mode === 'original-render') {
  const picks = args.length ? selected : [rows[0], rows[3], rows[5], rows[7], rows[11], rows[15]];
  if (picks.length > 6) throw Error('At most six species per comparison');
  const items = [];
  for (const row of picks) {
    const dist = row.w < 0.6 ? 1.15 : 2.4;
    items.push(`${row.name} 원본@${dist}@${row.h * 0.42 || 0.01}=orig-bld/${row.short}.glb`);
    if (mode === 'render') items.push(`${row.name} 개선@${dist}@${row.h * 0.42 || 0.01}=${refined}/${basename(row.path)}`);
  }
  execute(process.execPath, ['ev.cjs', `${run}/cmp.png`, ...items], `${scratch}/refine`, {
    ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]),
  });
  console.log(`Comparison: ${run}/cmp.png`);
} else if (mode === 'originals') {
  for (const row of selected) {
    const { data, json } = unpack(`${scratch}/refine/orig-bld/${row.short}.glb`);
    const positions = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
    console.log(JSON.stringify({ name: row.name, kb: +(data.length / 1024).toFixed(1),
      points: positions.reduce((n, a) => n + a.count, 0), materials: json.materials.map(m => ({
        name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, texture: m.pbrMetallicRoughness?.baseColorTexture,
      })), nodes: json.nodes.length }));
  }
} else if (mode === 'verify') {
  const results = [], atlasHashes = new Set();
  for (const row of selected) {
    const { data, json, binary } = unpack(`${refined}/${basename(row.path)}`);
    const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    let points = 0;
    for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
      const accessor = json.accessors[primitive.attributes.POSITION];
      const view = json.bufferViews[accessor.bufferView];
      const start = (view.byteOffset || 0) + (accessor.byteOffset || 0);
      points += accessor.count;
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const v = binary.readFloatLE(start + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(v)) throw Error('Non-finite vertex');
        bounds.min[k] = Math.min(bounds.min[k], v);
        bounds.max[k] = Math.max(bounds.max[k], v);
      }
    }
    const wanted = [row.w, row.h, row.d];
    for (let k = 0; k < 3; k++) {
      if (Math.abs(bounds.max[k] - bounds.min[k] - wanted[k]) > 0.000001) throw Error(`Size mismatch ${row.short}`);
      const center = (bounds.max[k] + bounds.min[k]) / 2;
      if (Math.abs(center - (k === 1 ? row.h / 2 : 0)) > 0.000001) throw Error(`Center/floor mismatch ${row.short}`);
    }
    const dimensions = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const imageData = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      atlasHashes.add(createHash('sha256').update(imageData).digest('hex'));
      const metadata = await sharp(imageData).metadata();
      if (metadata.hasAlpha || ![128, 256].includes(metadata.width) || ![128, 256].includes(metadata.height)) throw Error('Texture dimensions/alpha');
      dimensions.push(`${metadata.width}x${metadata.height}`);
    }
    if (points > 2500 || data.length > 120000 || dimensions.length > 4) throw Error(`Budget exceeded: ${row.short}`);
    if (json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error('Transparency');
    if (json.materials.some(m => m.pbrMetallicRoughness.roughnessFactor !== 1 || m.pbrMetallicRoughness.metallicFactor !== 0)) throw Error('Non-matte material');
    const manifest = JSON.parse(readFileSync(`${refined}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error('Manifest mismatch');
    const wrapper = readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8');
    if (wrapper !== "export { default } from './_family-nat039.mjs';\n") throw Error('Wrapper mismatch');
    results.push({ name: row.name, points, kb: +(data.length / 1024).toFixed(2),
      size: `${row.w} x ${row.d} x ${row.h}`, textures: dimensions.join(', '), floor: +bounds.min[1].toFixed(6) });
  }
  if (atlasHashes.size !== 1) throw Error('Texture atlas is not shared across the family');
  for (const result of results) console.log(JSON.stringify(result));
  console.log(JSON.stringify({ total: results.length,
    points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))],
    kb: [Math.min(...results.map(r => r.kb)), Math.max(...results.map(r => r.kb))], sharedOpaqueAtlases: atlasHashes.size, allChecksPassed: true }));
} else throw Error(`Unknown mode: ${mode}`);
