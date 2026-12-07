// Build and inspect only nat047; renders use the game's unmodified viewer and loader.
import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const tools = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = resolve(scratch, 'oc/runs/nat047');
const rows = readFileSync(resolve(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const buffer = readFileSync(file), length = buffer.readUInt32LE(12);
  return { buffer, json: JSON.parse(buffer.subarray(20, 20 + length).toString()), bin: 28 + length };
}

function accessor(model, index) {
  const a = model.json.accessors[index], v = model.json.bufferViews[a.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) => {
    const value = model.buffer[read](model.bin + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || components * bytes) + k * bytes);
    return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
  }));
}

async function inspect(original = false) {
  const stats = [], shared = new Set();
  for (const row of rows) {
    const file = original ? resolve(scratch, 'refine/orig-bld', row.short + '.glb') : resolve(refined, basename(row.path));
    const model = glb(file), j = model.json, primitives = j.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((sum, p) => sum + j.accessors[p.attributes.POSITION].count, 0);
    if (original) {
      const colors = primitives.map(p => {
        if (p.attributes.COLOR_0 === undefined) return 'no vertex colours';
        const values = accessor(model, p.attributes.COLOR_0);
        return values[0].map((_, k) => Math.round(values.reduce((s, c) => s + c[k], 0) / values.length * 255));
      });
      console.log(`${row.name}: mean foliage / flower RGB ${JSON.stringify(colors)}`);
      continue;
    }
    const positions = primitives.flatMap(p => accessor(model, p.attributes.POSITION));
    const lo = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k])));
    const hi = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
    const wanted = [row.w, row.h, row.d];
    const error = Math.max(...wanted.map((v, k) => Math.abs(hi[k] - lo[k] - v)), Math.abs(lo[1]), Math.abs(lo[0] + hi[0]), Math.abs(lo[2] + hi[2]));
    const bytes = statSync(file).size, textures = j.textures?.length || 0;
    if (points > 3000 || bytes > 150 * 1024 || textures > 4 || error > 1e-6) throw Error(`${row.short}: budget / exact bounds failed`);
    for (const m of j.materials) {
      if (m.alphaMode && m.alphaMode !== 'OPAQUE') throw Error(`${row.short}: transparent material`);
      const pbr = m.pbrMetallicRoughness;
      if (pbr.roughnessFactor !== 1 || pbr.metallicFactor !== 0 || pbr.baseColorFactor[3] !== 1) throw Error(`${row.short}: material is not opaque matte`);
    }
    for (const image of j.images || []) {
      const view = j.bufferViews[image.bufferView];
      const bytes = model.buffer.subarray(model.bin + view.byteOffset, model.bin + view.byteOffset + view.byteLength);
      const hash = createHash('sha256').update(bytes).digest('hex');
      if (!shared.has(hash)) {
        const metadata = await sharp(bytes).metadata();
        if (metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256 || metadata.hasAlpha) throw Error(`${row.short}: incorrect texture dimensions or alpha`);
      }
      shared.add(hash);
    }
    const manifest = JSON.parse(readFileSync(resolve(refined, 'manifest', 'asset-' + row.short + '.json'), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path) || manifest[row.id]?.path !== row.path) throw Error(`${row.short}: manifest does not match catalog`);
    const wrapper = readFileSync(resolve(tools, 'props/assets', row.short + '.mjs'), 'utf8');
    if (wrapper !== "export { default } from './_family-nat047.mjs';\n") throw Error(`${row.short}: incorrect re-export`);
    stats.push({ points, kb: bytes / 1024, error });
    console.log(`${row.short}: ${points} points; ${(bytes / 1024).toFixed(1)} KB; ${row.w} × ${row.d} × ${row.h} m; floor 0; bounds error ${error.toExponential(1)}; ${textures} textures`);
  }
  if (stats.length) console.log(`PASS ${stats.length} models; ${Math.min(...stats.map(s => s.points))}–${Math.max(...stats.map(s => s.points))} points; ${Math.min(...stats.map(s => s.kb)).toFixed(1)}–${Math.max(...stats.map(s => s.kb)).toFixed(1)} KB; ${shared.size} shared texture images`);
}

const mode = process.argv[2];
if (mode === '--build') {
  const keys = process.argv.slice(3);
  for (const row of rows.filter(r => !keys.length || keys.some(k => r.short.includes(k)))) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
  }
} else if (mode === '--check' || mode === '--original-colors') {
  await inspect(mode === '--original-colors');
} else if (mode === '--render' || mode === '--originals') {
  const keys = process.argv.slice(3);
  const defaults = mode === '--originals' ? ['veronica', 'mazus', 'isotoma', 'sagina', 'gypsophila', 'scleranthus'] : ['veronica', 'mazus', 'isotoma', 'leptinella', 'dymondia', 'dichondra'];
  const chosen = (keys.length ? keys : defaults).slice(0, 6).map(key => rows.findLast(r => r.short.includes(key)));
  const items = [];
  for (const row of chosen) {
    if (!row) throw Error('Unknown render selection');
    const distance = Math.max(row.w, row.d, row.h * 1.5) * 2.35;
    const label = `${row.name.split(' · ')[0]}@${distance.toFixed(3)}@${(row.h * 0.43).toFixed(4)}`;
    items.push(`${label.replace('@', ' 원본@')}=${resolve(scratch, 'refine/orig-bld', row.short + '.glb')}`);
    if (mode !== '--originals') items.push(`${label.replace('@', ' 개선@')}=${resolve(refined, basename(row.path))}`);
  }
  const result = spawnSync(process.execPath, ['ev.cjs', resolve(run, 'cmp.png'), ...items], {
    cwd: resolve(scratch, 'refine'), stdio: 'inherit', env: { ...process.env, VIEWS: process.env.VIEWS || '[["앞",0.55]]' }
  });
  if (result.status !== 0) process.exit(result.status || 1);
  console.log(resolve(run, 'cmp.png'));
} else {
  throw Error('Use --build, --check, --original-colors, --originals, or --render [up to six species keys]');
}
