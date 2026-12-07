// Family-local build, original inspection, comparison, and binary budget checks.
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url));
const TOOLS = join(HERE, '../..');
const REFINED = join(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = join(SCRATCH, 'oc/runs/nat024');
const VIEWER = join(SCRATCH, 'refine');
export const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(path) {
  const data = readFileSync(path);
  if (data.readUInt32LE(0) !== 0x46546c67) throw Error(`Not a GLB: ${path}`);
  const jsonLength = data.readUInt32LE(12);
  const doc = JSON.parse(data.toString('utf8', 20, 20 + jsonLength));
  return { doc, data, binary: data.subarray(28 + jsonLength) };
}

function accessorValues(asset, index) {
  const a = asset.doc.accessors[index], view = asset.doc.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const stride = view.byteStride || width * bytes;
  const start = (view.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
    const n = asset.binary[read](start + i * stride + k * bytes);
    return a.normalized && a.componentType !== 5126 ? n / (2 ** (bytes * 8) - 1) : n;
  }));
}

function inspect() {
  for (const row of rows.filter((_, i) => i % 2 === 0)) {
    const a = glb(join(VIEWER, 'orig-bld', `${row.short}.glb`));
    const primitives = a.doc.meshes.flatMap((m) => m.primitives);
    console.log(JSON.stringify({
      name: row.name,
      materials: a.doc.materials?.map((m) => ({ name: m.name, ...m.pbrMetallicRoughness })),
      points: primitives.reduce((n, p) => n + a.doc.accessors[p.attributes.POSITION].count, 0),
      colors: primitives.map((p) => {
        if (p.attributes.COLOR_0 === undefined) return null;
        const c = accessorValues(a, p.attributes.COLOR_0);
        return { mean: c[0].map((_, k) => +(c.reduce((s, v) => s + v[k], 0) / c.length).toFixed(3)), sample: c.slice(0, 3) };
      }),
    }));
  }
}

function build(selected = rows) {
  for (const row of selected) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
  }
}

function render(mode) {
  const originalsOnly = mode === 'originals';
  const indices = mode === 'other' ? [3, 9, 11, 15, 19, 21] : [0, 4, 6, 12, 16, 22];
  const args = [join(VIEWER, 'ev.cjs'), join(RUN, 'cmp.png')];
  for (const index of indices) {
    const row = rows[index];
    const label = row.name.split(' · ')[0];
    const camera = `@${(Math.max(row.w, row.d) * 2.05).toFixed(4)}@${(row.h * 0.45).toFixed(4)}`;
    args.push(`${label} 원본${camera}=${join(VIEWER, 'orig-bld', row.short + '.glb')}`);
    if (!originalsOnly) args.push(`${label} 개선${camera}=${join(REFINED, basename(row.path))}`);
  }
  const result = spawnSync(process.execPath, args, {
    cwd: VIEWER,
    env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) },
    stdio: 'inherit',
  });
  if (result.status !== 0) process.exit(result.status || 1);
  console.log(join(RUN, 'cmp.png'));
}

async function verify() {
  const results = [];
  let sharedHashes;
  for (const row of rows) {
    const a = glb(join(REFINED, basename(row.path)));
    const primitives = a.doc.meshes.flatMap((m) => m.primitives);
    let points = 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of primitives) {
      points += a.doc.accessors[p.attributes.POSITION].count;
      for (const v of accessorValues(a, p.attributes.POSITION)) for (let k = 0; k < 3; k++) {
        if (!Number.isFinite(v[k])) throw Error(`Non-finite vertex: ${row.short}`);
        min[k] = Math.min(min[k], v[k]); max[k] = Math.max(max[k], v[k]);
      }
      const n = accessorValues(a, p.attributes.NORMAL);
      if (n.some((v) => Math.abs(Math.hypot(...v) - 1) > 0.002)) throw Error(`Invalid normal: ${row.short}`);
      const vertices = accessorValues(a, p.attributes.POSITION);
      for (const [i] of accessorValues(a, p.indices)) if (i >= vertices.length) throw Error(`Invalid triangle: ${row.short}`);
    }
    const target = [row.w, row.h, row.d];
    for (let k = 0; k < 3; k++) {
      if (Math.abs(max[k] - min[k] - target[k]) > 1e-6) throw Error(`Wrong bounds: ${row.short}`);
      if (Math.abs(k === 1 ? min[k] : min[k] + max[k]) > 1e-6) throw Error(`Not grounded/centered: ${row.short}`);
    }
    if (points > 2500 || a.data.length > 120 * 1024) throw Error(`Over budget: ${row.short}`);
    if ((a.doc.textures?.length || 0) > 4) throw Error(`Too many textures: ${row.short}`);
    if (a.doc.materials.some((m) => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`Transparent material: ${row.short}`);
    const textures = (a.doc.images || []).map((image) => {
      const view = a.doc.bufferViews[image.bufferView];
      return a.binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    });
    for (const image of textures) {
      const meta = await sharp(image).metadata();
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256) throw Error(`Wrong texture dimensions: ${row.short}`);
      if (meta.hasAlpha) throw Error(`Alpha texture: ${row.short}`);
    }
    const hashes = textures.map((image) => createHash('sha256').update(image).digest('hex'));
    if (sharedHashes && JSON.stringify(hashes) !== JSON.stringify(sharedHashes)) throw Error(`Textures not reused: ${row.short}`);
    sharedHashes = hashes;
    const forwarding = readFileSync(join(HERE, row.short + '.mjs'), 'utf8');
    if (forwarding !== "export { default } from './_family-nat024.mjs';\n") throw Error(`Wrong forwarding script: ${row.short}`);
    results.push({ short: row.short, points, KB: +(a.data.length / 1024).toFixed(2), size: [target[0], target[2], target[1]], textures: textures.length });
  }
  results.forEach((r) => console.log(JSON.stringify(r)));
  console.log(JSON.stringify({ models: results.length, points: [Math.min(...results.map((r) => r.points)), Math.max(...results.map((r) => r.points))], KB: [Math.min(...results.map((r) => r.KB)), Math.max(...results.map((r) => r.KB))], exactBounds: true, grounded: true, centered: true, opaque: true, sharedOpaque128Textures: sharedHashes.length }));
}

const command = process.argv[2];
if (command === 'inspect') inspect();
else if (command === 'build') build(process.argv[3] === 'samples' ? rows.filter((_, i) => [0, 4, 6, 12, 16, 22].includes(i)) : rows);
else if (command === 'render') render(process.argv[3]);
else if (command === 'verify') await verify();
