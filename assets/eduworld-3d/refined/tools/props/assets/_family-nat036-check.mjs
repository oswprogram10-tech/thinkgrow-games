import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat036`;
const tools = fileURLToPath(new URL('../..', import.meta.url));
const refined = resolve(tools, '..');
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function glb(file) {
  const b = readFileSync(file);
  const j = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
  return { b, j };
}
function call(command, args, cwd, env = {}) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } });
  if (result.status !== 0) throw Error(`${command} exited ${result.status}`);
}
const [mode = 'check', ...filters] = process.argv.slice(2);
const selected = rows.filter(r => !filters.length || filters.some(f => r.short.includes(f)));
if (mode === 'originals') {
  for (const r of selected) {
    const { b, j } = glb(`${scratch}/refine/orig-bld/${r.short}.glb`);
    const binStart = 28 + b.readUInt32LE(12), colors = new Map();
    for (const p of j.meshes.flatMap(m => m.primitives)) {
      const a = j.accessors[p.attributes.COLOR_0];
      if (!a) continue;
      const v = j.bufferViews[a.bufferView], size = a.componentType === 5126 ? 4 : 1;
      const stride = v.byteStride || size * (a.type === 'VEC4' ? 4 : 3);
      for (let i = 0; i < a.count; i++) {
        const at = binStart + (v.byteOffset || 0) + (a.byteOffset || 0) + i * stride;
        const rgb = [0, 1, 2].map(k => Math.round(a.componentType === 5126 ? b.readFloatLE(at + k * 4) * 255 : b[at + k]));
        const key = rgb.join(','); colors.set(key, (colors.get(key) || 0) + 1);
      }
    }
    console.log(r.name, JSON.stringify([...colors].sort((a, b) => b[1] - a[1]).slice(0, 8)));
  }
} else if (mode === 'build') {
  for (const r of selected) call(process.execPath, ['build.mjs', '--asset', r.id], tools);
} else if (mode === 'render-originals') {
  const species = ['nymphaea-nouchali', 'nymphaea-lotus', 'nymphaea-mexicana', 'nuphar-lutea'];
  const args = rows.filter(r => species.some(s => r.short.includes(`${s}-001`))).map(r => `${r.name} 원본@2.4@0.1=orig-bld/${r.short}.glb`);
  call(process.execPath, ['ev.cjs', `${run}/cmp.png`, ...args], `${scratch}/refine`);
} else if (mode === 'render' || mode === 'render-extra') {
  const models = mode === 'render-extra'
    ? ['nelumbo-lutea-002', 'nymphaea-tetragona-002', 'nymphaea-alba-002', 'nymphaea-lotus-001', 'nymphaea-mexicana-002', 'nymphaea-nouchali-002']
    : ['nelumbo-nucifera-002', 'nymphaea-alba-001', 'nymphaea-odorata-001', 'nymphaea-caerulea-002', 'nymphaea-nouchali-001', 'nuphar-lutea-001'];
  const comparisons = rows.filter(r => models.some(s => r.short.includes(s)));
  const args = comparisons.flatMap(r => [
    `${r.name} 원본@2.4@0.1=orig-bld/${r.short}.glb`,
    `${r.name} 개선@2.4@0.1=${refined}/${basename(r.path)}`,
  ]);
  call(process.execPath, ['ev.cjs', `${run}/cmp.png`, ...args], `${scratch}/refine`, { VIEWS: '[["앞",0.55]]' });
} else if (mode === 'check') {
  const results = [], sharedImages = new Set();
  for (const r of selected) {
    const { b, j } = glb(`${refined}/${basename(r.path)}`);
    const accessors = j.meshes.flatMap(m => m.primitives.map(p => j.accessors[p.attributes.POSITION]));
    const points = accessors.reduce((s, a) => s + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const error = Math.max(Math.abs(max[0] - min[0] - r.w), Math.abs(max[1] - min[1] - r.h), Math.abs(max[2] - min[2] - r.d), Math.abs(min[1]), Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2]));
    const wrapper = readFileSync(new URL(`${r.short}.mjs`, import.meta.url), 'utf8');
    if (wrapper !== "export { default } from './_family-nat036.mjs';\n") throw Error(`Unexpected wrapper ${r.short}`);
    if (points > 2500 || b.length > 120000 || (j.textures?.length || 0) > 4 || error > 0.000002) throw Error(`Budget or bounds failure ${r.short}: ${points} points, ${b.length} bytes, error ${error}`);
    if (j.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`Transparency ${r.short}`);
    const binStart = 28 + b.readUInt32LE(12);
    const imageHashes = [];
    const dimensions = (j.images || []).map(image => {
      const view = j.bufferViews[image.bufferView];
      const imageBuffer = b.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
      imageHashes.push(createHash('sha256').update(imageBuffer).digest('hex'));
      // Family textures are PNG, so IHDR stores the dimensions at 16/20.
      if (image.mimeType !== 'image/png') throw Error('Expected reusable PNG texture');
      const w = imageBuffer.readUInt32BE(16), h = imageBuffer.readUInt32BE(20);
      if (w < 128 || w > 256 || h < 128 || h > 256) throw Error(`Texture dimensions ${w} x ${h}`);
      return `${w}x${h}`;
    });
    sharedImages.add(imageHashes.join(','));
    const manifest = JSON.parse(readFileSync(`${refined}/manifest/asset-${r.short}.json`, 'utf8'));
    if (manifest[r.id]?.file !== basename(r.path) || manifest[r.id]?.path !== r.path) throw Error(`Manifest mismatch ${r.short}`);
    const result = { name: r.name, short: r.short, points, bytes: b.length, KB: +(b.length / 1024).toFixed(2), boundsError: +error.toFixed(9), textures: dimensions };
    results.push(result);
    console.log(JSON.stringify(result));
  }
  if (sharedImages.size !== 1) throw Error('Family textures are not shared identically');
  console.log(JSON.stringify({ models: results.length, KB: [Math.min(...results.map(r => r.KB)), Math.max(...results.map(r => r.KB))], bytes: [Math.min(...results.map(r => r.bytes)), Math.max(...results.map(r => r.bytes))], points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], sharedTextures: 3 }));
} else throw Error(`Unknown mode ${mode}`);
