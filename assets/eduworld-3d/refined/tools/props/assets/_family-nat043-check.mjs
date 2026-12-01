// Local inspection, sequential build, comparison, and budget checks for nat043 only.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = ROOT + '/oc/runs/nat043';
const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REFINED = resolve(TOOLS, '..');
const rows = readFileSync(RUN + '/list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function glb(path) {
  const b = readFileSync(path);
  const jsonLength = b.readUInt32LE(12);
  return { bytes: b.length, json: JSON.parse(b.subarray(20, 20 + jsonLength).toString()), bin: b.subarray(28 + jsonLength) };
}
function run(command, args, cwd = TOOLS, env = process.env) {
  const p = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (p.status !== 0) process.exit(p.status || 1);
}
const mode = process.argv[2];
const selection = process.argv.slice(3).filter(s => /^\d+$/.test(s)).map(Number);
const selected = selection.length ? selection.map(i => rows[i]) : rows;
if (mode === 'original') {
  for (const r of selected) {
    const { json, bytes } = glb(ROOT + '/refine/orig-bld/' + r.short + '.glb');
    const points = json.meshes.flatMap(m => m.primitives).reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
    console.log(JSON.stringify({ name: r.name, KB: +(bytes / 1024).toFixed(1), points, materials: json.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, texture: m.pbrMetallicRoughness?.baseColorTexture })) }));
  }
} else if (mode === 'build') {
  for (const r of selected) run(process.execPath, ['build.mjs', '--asset', r.id]);
} else if (mode === 'render' || mode === 'render-original') {
  const items = [];
  for (const r of selected.slice(0, 6)) {
    const camera = Math.max(r.w, r.d, r.h) * 2.65;
    const suffix = '@' + camera.toFixed(3) + '@' + (r.h * .45).toFixed(3);
    items.push(r.name.split(' · ')[0] + ' 원본' + suffix + '=orig-bld/' + r.short + '.glb');
    if (mode === 'render') items.push(r.name.split(' · ')[0] + ' 개선' + suffix + '=' + REFINED + '/' + basename(r.path));
  }
  const output = mode === 'render' ? (process.argv.includes('--extra') ? '/cmp-extra.png' : '/cmp.png') : '/orig-extra.png';
  run(process.execPath, ['ev.cjs', RUN + output, ...items], ROOT + '/refine', { ...process.env, VIEWS: '[["앞",0.55]]' });
} else if (mode === 'audit') {
  let failed = 0;
  const result = [], atlasHashes = new Set();
  for (const r of selected) {
    const { json, bytes, bin } = glb(REFINED + '/' + basename(r.path));
    let points = 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let valid = true;
    for (const p of json.meshes.flatMap(m => m.primitives)) {
      const a = json.accessors[p.attributes.POSITION], view = json.bufferViews[a.bufferView];
      points += a.count;
      const normal = json.accessors[p.attributes.NORMAL], normalView = json.bufferViews[normal.bufferView];
      if (normal.count !== a.count) valid = false;
      for (let i = 0; i < normal.count * 3; i++) if (!Number.isFinite(bin.readFloatLE((normalView.byteOffset || 0) + (normal.byteOffset || 0) + i * 4))) valid = false;
      const index = json.accessors[p.indices], indexView = json.bufferViews[index.bufferView];
      const stride = index.componentType === 5125 ? 4 : 2;
      for (let i = 0; i < index.count; i++) {
        const offset = (indexView.byteOffset || 0) + (index.byteOffset || 0) + i * stride;
        const value = stride === 4 ? bin.readUInt32LE(offset) : bin.readUInt16LE(offset);
        if (value >= a.count) valid = false;
      }
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const v = bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(v)) valid = false;
        min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
      }
    }
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const exact = got.every((n, i) => Math.abs(n - [r.w, r.d, r.h][i]) < 1e-6);
    const centered = Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6 && Math.abs(min[1]) < 1e-6;
    const textures = json.images || [];
    const dimensions = textures.map(im => {
      const v = json.bufferViews[im.bufferView], image = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength);
      atlasHashes.add(createHash('sha256').update(image).digest('hex'));
      if (im.mimeType === 'image/png') return [image.readUInt32BE(16), image.readUInt32BE(20)];
      return ['jpeg', 'jpeg'];
    });
    const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const matte = json.materials.every(m => m.pbrMetallicRoughness.roughnessFactor === 1 && m.pbrMetallicRoughness.metallicFactor === 0);
    const entryModule = readFileSync(TOOLS + '/props/assets/' + r.short + '.mjs', 'utf8') === "export { default } from './_family-nat043.mjs';\n";
    const manifest = JSON.parse(readFileSync(REFINED + '/manifest/asset-' + r.short + '.json', 'utf8'));
    const registered = manifest[r.id]?.file === basename(r.path) && manifest[r.id]?.path === r.path;
    const textureBudget = textures.length <= 4 && dimensions.every(d => d.every(n => typeof n === 'number' && n >= 128 && n <= 256));
    const ok = valid && exact && centered && opaque && matte && entryModule && registered && textureBudget && points <= 2500 && bytes <= 120 * 1024;
    if (!ok) failed++;
    const entry = { name: r.name, points, KB: +(bytes / 1024).toFixed(2), bytes, dimensions: got.map(n => +n.toFixed(4)), textures: dimensions, exact, centered, opaque, matte, entryModule, registered, ok };
    result.push(entry); console.log(JSON.stringify(entry));
  }
  console.log(JSON.stringify({ models: result.length, failed, sharedAtlasCount: atlasHashes.size, points: [Math.min(...result.map(x => x.points)), Math.max(...result.map(x => x.points))], KB: [Math.min(...result.map(x => x.KB)), Math.max(...result.map(x => x.KB))] }));
  if (failed) process.exit(1);
} else throw new Error('Expected original, build, render, render-original, or audit.');
