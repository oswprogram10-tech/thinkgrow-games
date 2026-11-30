// Family-local sequential build, comparison renderer, and GLB budget/dimension audit.
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = dirname(TOOLS.replace(/\/$/, ''));
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = join(SCRATCH, 'oc/runs/nat031');
const VIEWER = join(SCRATCH, 'refine');
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const data = readFileSync(file);
  const json = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString());
  return { data, json };
}

function run(args, options = {}) {
  const result = spawnSync(process.execPath, args, { cwd: TOOLS, stdio: 'inherit', ...options });
  if (result.status !== 0) throw Error(`Command failed (${result.status}): ${args.join(' ')}`);
}

const [mode = 'audit', selection = 'all'] = process.argv.slice(2);
const chosen = selection === 'all' ? rows : rows.filter((_, index) => selection.split(',').map(Number).includes(index));

if (mode === 'inspect') {
  for (const row of chosen) {
    const { json, data } = glb(join(VIEWER, 'orig-bld', row.short + '.glb'));
    console.log(row.name, row.short, (data.length / 1024).toFixed(1) + ' KB');
    console.log(JSON.stringify((json.materials || []).map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, texture: m.pbrMetallicRoughness?.baseColorTexture }))));
  }
} else if (mode === 'geometry') {
  const { reset, allParts, writeGlb } = await import('../../kit.mjs');
  const make = (await import('./_family-nat031.mjs')).default;
  let failed = false;
  for (const row of chosen) {
    reset();
    try {
      const { materials, textures } = await make(row);
      const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
      const bytes = writeGlb(materials, textures).length;
      console.log(`${row.name}: ${points} points, ${(bytes / 1024).toFixed(2)} KB${bytes > 120000 ? ' TOO LARGE' : ''}`);
      if (bytes > 120000) failed = true;
    } catch (error) { console.log(error.message); failed = true; }
  }
  if (failed) process.exitCode = 1;
} else if (mode === 'build') {
  for (const row of chosen) run([join(TOOLS, 'build.mjs'), '--asset', row.id]);
} else if (mode === 'render' || mode === 'originals') {
  const group = selection === 'second' ? [12, 14, 16, 18, 20, 22] : [0, 2, 4, 6, 8, 10];
  const indices = process.env.NAT031_INDICES ? process.env.NAT031_INDICES.split(',').map(Number) : group;
  const output = process.argv[4] || (selection === 'second' ? 'cmp-other.png' : 'cmp.png');
  const items = [];
  for (const index of indices) {
    const row = rows[index], label = row.name.split(' · ')[0];
    const distance = Math.max(1.05, row.h * 2.8), target = row.h * 0.46;
    items.push(`${label} 원본@${distance}@${target}=${join(VIEWER, 'orig-bld', row.short + '.glb')}`);
    if (mode === 'render') items.push(`${label} 개선@${distance}@${target}=${join(REFINED, basename(row.path))}`);
  }
  run([join(VIEWER, 'ev.cjs'), join(RUN, output), ...items], {
    cwd: VIEWER,
    env: { ...process.env, VIEWS: process.env.VIEWS || JSON.stringify([['앞', 0.55]]) },
  });
  console.log(join(RUN, output));
} else if (mode === 'audit') {
  let minPoints = Infinity, maxPoints = 0, minKB = Infinity, maxKB = 0, maxError = 0;
  const textureHashes = new Set();
  const modelHashes = new Set();
  for (const row of chosen) {
    const { data, json } = glb(join(REFINED, basename(row.path)));
    const primitives = json.meshes.flatMap(mesh => mesh.primitives);
    const accessors = primitives.map(p => json.accessors[p.attributes.POSITION]);
    const points = accessors.reduce((n, a) => n + a.count, 0);
    const binStart = 20 + data.readUInt32LE(12) + 8;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const accessor of accessors) {
      const view = json.bufferViews[accessor.bufferView];
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const value = data.readFloatLE(binStart + (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) throw Error(`Non-finite position: ${row.short}`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const size = max.map((v, k) => v - min[k]);
    const error = Math.max(Math.abs(size[0] - row.w), Math.abs(size[1] - row.h), Math.abs(size[2] - row.d), Math.abs(min[1]), Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2]));
    const kb = data.length / 1024;
    if (points > 2500 || data.length > 120000 || error > 0.000001 || (json.textures || []).length > 4) throw Error(`Budget or dimensions: ${row.short}: ${points} points, ${kb} KB, error ${error}`);
    if (json.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness?.baseColorFactor?.[3] !== 1)) throw Error(`Non-opaque material: ${row.short}`);
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const bytes = data.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
      const hash = createHash('sha256').update(bytes).digest('hex');
      if (!textureHashes.has(hash)) {
        const metadata = await sharp(bytes).metadata();
        if (metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256 || metadata.hasAlpha) throw Error(`Texture dimensions or alpha: ${row.short}`);
      }
      textureHashes.add(hash);
    }
    const wrapper = readFileSync(join(TOOLS, 'props/assets', row.short + '.mjs'), 'utf8');
    if (wrapper !== "export { default } from './_family-nat031.mjs';\n") throw Error(`Unexpected wrapper: ${row.short}`);
    const manifest = JSON.parse(readFileSync(join(REFINED, 'manifest', 'asset-' + row.short + '.json'), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path) || manifest[row.id]?.path !== row.path) throw Error(`Manifest mismatch: ${row.short}`);
    const hash = createHash('sha256').update(data).digest('hex');
    if (modelHashes.has(hash)) throw Error(`Duplicate model: ${row.short}`);
    modelHashes.add(hash);
    minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
    minKB = Math.min(minKB, kb); maxKB = Math.max(maxKB, kb); maxError = Math.max(maxError, error);
    console.log(`${row.name}: ${points} points, ${kb.toFixed(2)} KB; ${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)}; ${json.textures?.length || 0} textures`);
  }
  console.log(`FINAL: ${chosen.length} models; ${minPoints}–${maxPoints} points; ${minKB.toFixed(2)}–${maxKB.toFixed(2)} KB; maximum dimension/centering error ${maxError}; ${textureHashes.size} unique shared textures.`);
} else {
  throw Error(`Unknown mode: ${mode}`);
}
