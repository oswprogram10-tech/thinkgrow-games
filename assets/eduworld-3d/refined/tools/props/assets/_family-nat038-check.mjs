// Family-local build, comparison, and binary budget checks. No shared files change.
import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat038`;
const REVIEW = `${SCRATCH}/refine`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const species = row => row.short.replace(/^nature-landscape-plus-/, '').replace(/-\d{3}-v1$/, '');
const unique = rows.filter(row => row.short.includes('-001-v1'));

function glb(file) {
  const bytes = readFileSync(file), json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  const binStart = 28 + bytes.readUInt32LE(12);
  return { bytes, json, binStart };
}

function accessor(doc, index) {
  const a = doc.json.accessors[index], view = doc.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const componentSize = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
    const offset = doc.binStart + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * componentSize) + k * componentSize;
    const v = doc.bytes[read](offset);
    return a.normalized ? v / (a.componentType === 5121 ? 255 : 65535) : v;
  }));
}

function run(args, cwd, env = {}) {
  const result = spawnSync(process.execPath, args, { cwd, env: { ...process.env, ...env }, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`Command failed (${result.status}): node ${args.join(' ')}`);
}

const [mode = 'verify', selection = 'main'] = process.argv.slice(2);
let selected = selection === 'all' ? rows : selection === 'frogbit' ? rows.filter(row => /hydrocharis|limnobium/.test(row.short)) : selection === 'azolla' ? rows.filter(row => row.short.includes('azolla')) : selection === 'other'
  ? unique.filter(row => /laevigatum|natans|caroliniana|lemna-minor/.test(row.short))
  : unique.filter(row => /hydrocharis|spongia|minima|molesta|pinnata|spirodela/.test(row.short));
if (selection === 'spread') selected = selected.map(row =>
  /hydrocharis|minima|pinnata/.test(row.short) ? rows.find(candidate => candidate.short === row.short.replace('-001-v1', '-002-v1')) : row);

if (mode === 'build') {
  for (const row of selection === 'all' ? rows : selected) run(['build.mjs', '--asset', row.id], TOOLS);
} else if (mode === 'compare' || mode === 'originals') {
  const chosen = mode === 'originals' ? unique.filter(row => /salvinia-natans|azolla|lemna|spirodela|hydrocharis/.test(row.short)) : selected;
  const items = chosen.flatMap(row => {
    const dist = row.w > .7 ? 2.25 : 1.35;
    const original = `${row.name} 원본@${dist}@0.08=orig-bld/${row.short}.glb`;
    return mode === 'originals' ? [original] : [original, `${row.name} 개선@${dist}@0.08=${REFINED}/${basename(row.path)}`];
  });
  run(['ev.cjs', `${RUN}/cmp.png`, ...items], REVIEW, { VIEWS: JSON.stringify([['앞', .55]]) });
} else if (mode === 'inspect') {
  for (const row of unique) {
    const doc = glb(`${REVIEW}/orig-bld/${row.short}.glb`);
    console.log(JSON.stringify({ name: row.name, species: species(row), kb: +(doc.bytes.length / 1024).toFixed(1),
      points: doc.json.meshes.flatMap(m => m.primitives).reduce((s, p) => s + doc.json.accessors[p.attributes.POSITION].count, 0),
      materials: doc.json.materials.map(m => ({ name: m.name, ...m.pbrMetallicRoughness })),
      textures: doc.json.images?.length || 0,
    }));
  }
} else if (mode === 'verify') {
  let minimumKB = Infinity, maximumKB = 0, minimumPoints = Infinity, maximumPoints = 0;
  let errors = 0;
  const textureHashes = new Map();
  const sharp = (await import('sharp')).default;
  for (const row of rows) {
    const file = `${REFINED}/${basename(row.path)}`, doc = glb(file), { json } = doc;
    const primitives = json.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((s, p) => s + json.accessors[p.attributes.POSITION].count, 0);
    const positions = primitives.flatMap(p => accessor(doc, p.attributes.POSITION));
    const lo = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k])));
    const hi = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
    const dimensions = hi.map((v, k) => v - lo[k]);
    const expected = [row.w, row.h, row.d];
    const issues = [];
    if (points > 2500) issues.push('point budget');
    if (doc.bytes.length > 120 * 1024) issues.push('KB budget');
    if (dimensions.some((v, k) => Math.abs(v - expected[k]) > 1e-6)) issues.push('catalog dimensions');
    if (Math.abs(lo[1]) > 1e-7 || Math.abs(lo[0] + hi[0]) > 1e-7 || Math.abs(lo[2] + hi[2]) > 1e-7) issues.push('floor/centering');
    if ((json.images?.length || 0) > 4) issues.push('texture count');
    if (json.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness.baseColorFactor?.[3] !== 1)) issues.push('transparency');
    for (const [index, image] of (json.images || []).entries()) {
      const view = json.bufferViews[image.bufferView];
      const data = doc.bytes.subarray(doc.binStart + view.byteOffset, doc.binStart + view.byteOffset + view.byteLength);
      const metadata = await sharp(data).metadata();
      if (metadata.width < 128 || metadata.height < 128 || metadata.width > 256 || metadata.height > 256 || metadata.hasAlpha) issues.push('texture size/alpha');
      const digest = createHash('sha256').update(data).digest('hex');
      if (textureHashes.has(index) && textureHashes.get(index) !== digest) issues.push('nonshared texture');
      textureHashes.set(index, digest);
    }
    for (const primitive of primitives) {
      const normals = accessor(doc, primitive.attributes.NORMAL);
      if (normals.some(n => !n.every(Number.isFinite) || Math.abs(Math.hypot(...n) - 1) > .002)) issues.push('invalid normals');
    }
    const entry = readFileSync(`${TOOLS}/props/assets/${row.short}.mjs`, 'utf8');
    if (entry !== "export { default } from './_family-nat038.mjs';\n") issues.push('entry contents');
    const kb = statSync(file).size / 1024;
    minimumKB = Math.min(minimumKB, kb); maximumKB = Math.max(maximumKB, kb);
    minimumPoints = Math.min(minimumPoints, points); maximumPoints = Math.max(maximumPoints, points);
    errors += issues.length;
    console.log(`${issues.length ? 'FAIL' : 'OK'} ${row.short}: ${kb.toFixed(2)} KB, ${points} points; ${dimensions[0].toFixed(4)} × ${dimensions[2].toFixed(4)} × ${dimensions[1].toFixed(4)}; ${json.images?.length || 0} textures${issues.length ? '; ' + issues.join(', ') : ''}`);
  }
  console.log(`RANGE ${minimumKB.toFixed(2)}–${maximumKB.toFixed(2)} KB; ${minimumPoints}–${maximumPoints} points; ${rows.length} models; ${textureHashes.size} shared opaque textures; ${errors} errors`);
  process.exitCode = errors ? 1 : 0;
} else {
  throw Error(`Unknown mode: ${mode}`);
}
