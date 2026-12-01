// Family-local build, comparison and binary validation; never builds concurrently.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = path.resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = path.join(scratch, 'oc/runs/nat067');
const viewer = path.join(scratch, 'refine');
export const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const data = fs.readFileSync(file);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  return { data, json, bin: data.subarray(28 + jsonLength) };
}

function inspect() {
  for (const row of rows) {
    const { data, json } = glb(path.join(viewer, 'orig-bld', row.short + '.glb'));
    console.log(JSON.stringify({ short: row.short, name: row.name, kb: +(data.length / 1024).toFixed(1),
      materials: json.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, texture: m.pbrMetallicRoughness?.baseColorTexture })),
      points: json.meshes.flatMap(m => m.primitives).reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0),
      nodes: json.nodes.length, images: json.images?.length || 0 }));
  }
}

function build(filter) {
  for (const row of rows.filter(r => !filter || r.short.includes(filter))) {
    const child = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools, stdio: 'inherit' });
    if (child.status !== 0) throw Error('Build failed: ' + row.short);
  }
}

function render(shorts, originalOnly = false, view = '앞') {
  const selected = (shorts?.split(',') || ['broadleaf-003', 'conifer-001', 'flowers-002', 'regionalvegetation-002', 'reeds-002', 'shrub-003'])
    .map(s => rows.find(r => r.short.endsWith(s)));
  if (selected.some(r => !r) || selected.length > 6) throw Error('Select up to six valid models');
  const args = [path.join(viewer, 'ev.cjs'), path.join(run, 'cmp.png')];
  for (const row of selected) {
    const distance = Math.max(row.w * 1.75, row.d * 1.75, row.h * 2.15).toFixed(3);
    const prefix = row.name + '@' + distance + '@' + (row.h * .46).toFixed(3);
    args.push(prefix.replace('@', ' 원본@') + '=' + path.join(viewer, 'orig-bld', row.short + '.glb'));
    if (!originalOnly) args.push(prefix.replace('@', ' 개선@') + '=' + path.join(refined, path.basename(row.library)));
  }
  const child = spawnSync(process.execPath, args, { cwd: viewer, stdio: 'inherit',
    env: { ...process.env, VIEWS: JSON.stringify([[view, view === '뒤' ? Math.PI + .7 : .55]]) } });
  if (child.status !== 0) throw Error('Render failed');
  console.log('Comparison: ' + path.join(run, 'cmp.png'));
}

async function audit() {
  const sharp = (await import('sharp')).default;
  let bad = 0;
  const result = [];
  const imageHashes = new Set();
  for (const row of rows) {
    const { data, json, bin } = glb(path.join(refined, path.basename(row.library)));
    const primitives = json.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let invalid = false;
    for (const p of primitives) {
      const a = json.accessors[p.attributes.POSITION], v = json.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const x = bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
        if (!Number.isFinite(x)) invalid = true;
        min[k] = Math.min(min[k], x); max[k] = Math.max(max[k], x);
      }
      const ia = json.accessors[p.indices], iv = json.bufferViews[ia.bufferView];
      for (let i = 0; i < ia.count; i++) {
        const b = (iv.byteOffset || 0) + (ia.byteOffset || 0) + i * (ia.componentType === 5125 ? 4 : 2);
        if ((ia.componentType === 5125 ? bin.readUInt32LE(b) : bin.readUInt16LE(b)) >= a.count) invalid = true;
      }
    }
    const size = max.map((x, k) => x - min[k]);
    const exact = [row.w, row.h, row.d].every((x, k) => Math.abs(size[k] - x) < 0.00001);
    const centred = Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001 && Math.abs(min[1]) < 0.00001;
    const textureSizes = [];
    let imagesOpaque = true;
    for (const im of json.images || []) {
      const v = json.bufferViews[im.bufferView];
      const image = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength);
      const meta = await sharp(image).metadata();
      textureSizes.push([meta.width, meta.height]);
      imagesOpaque &&= !meta.hasAlpha;
      imageHashes.add(createHash('sha256').update(image).digest('hex'));
    }
    const opaque = imagesOpaque && json.materials.every(m => (!m.alphaMode || m.alphaMode === 'OPAQUE') && (m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1) === 1);
    const matte = json.materials.every(m => m.pbrMetallicRoughness?.metallicFactor === 0 && m.pbrMetallicRoughness?.roughnessFactor === 1);
    const baked = primitives.every(p => p.attributes.COLOR_0 !== undefined && json.accessors[p.attributes.COLOR_0].count === json.accessors[p.attributes.POSITION].count);
    const texturesOK = textureSizes.length <= 4 && textureSizes.every(s => s.every(x => x >= 128 && x <= 256));
    const file = fs.readFileSync(path.join(tools, 'props/assets', row.short + '.mjs'), 'utf8');
    const wrapperOK = file === "export { default } from './_family-nat067.mjs';\n";
    const ok = exact && centred && opaque && matte && baked && texturesOK && wrapperOK && !invalid && points <= 4000 && data.length <= 200000;
    if (!ok) bad++;
    const item = { short: row.short, kb: +(data.length / 1024).toFixed(2), points, size: [size[0], size[2], size[1]].map(x => +x.toFixed(5)), exact, centred, opaque, matte, baked, textureSizes, ok };
    result.push(item); console.log(JSON.stringify(item));
  }
  if (imageHashes.size !== 4) bad++;
  console.log(JSON.stringify({ models: result.length, failures: bad, uniqueSharedTextures: imageHashes.size,
    kbRange: [Math.min(...result.map(r => r.kb)), Math.max(...result.map(r => r.kb))],
    pointsRange: [Math.min(...result.map(r => r.points)), Math.max(...result.map(r => r.points))] }));
  if (bad) process.exitCode = 1;
}

const [command, value, view] = process.argv.slice(2);
if (command === 'inspect') inspect();
if (command === 'build') build(value);
if (command === 'render') render(value, false, view);
if (command === 'originals') render(value, true, view);
if (command === 'audit') await audit();
