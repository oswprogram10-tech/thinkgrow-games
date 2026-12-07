// Family-scoped sequential build, original/refined comparison, and GLB budget audit.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const TOOLS = fileURLToPath(new URL('../..', import.meta.url));
const OUTPUT = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat070`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const [mode = 'audit', ...args] = process.argv.slice(2);
const indices = args.length ? args.map(Number) : rows.map((_, i) => i);
const selected = indices.map(i => rows[i]);
function execute(command, args, cwd, env = process.env) {
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`${command} exited ${result.status}`);
}
function glb(file) {
  const buffer = readFileSync(file), jsonLength = buffer.readUInt32LE(12);
  if (buffer.readUInt32LE(0) !== 0x46546c67 || buffer.readUInt32LE(8) !== buffer.length) throw Error(`Bad GLB ${file}`);
  return { buffer, doc: JSON.parse(buffer.subarray(20, 20 + jsonLength).toString()), binaryStart: 28 + jsonLength };
}
if (mode === 'build') {
  for (const r of selected) execute(process.execPath, ['build.mjs', '--asset', r.id], TOOLS);
} else if (mode === 'render') {
  const compare = args.length ? selected : [rows[0], rows[4], rows[8], rows[9], rows[13], rows[14]];
  if (compare.length > 6) throw Error('Use no more than six comparison pairs');
  const items = compare.flatMap(r => [
    `${r.name} 원본@15.5@2.99=orig-bld/${r.short}.glb`,
    `${r.name} 개선@15.5@2.99=${OUTPUT}/${basename(r.path)}`,
  ]);
  execute(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...items], `${SCRATCH}/refine`, { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) });
  console.log(`Comparison: ${RUN}/cmp.png`);
} else if (mode === 'audit') {
  const summary = [];
  for (const r of selected) {
    const { buffer, doc, binaryStart } = glb(`${OUTPUT}/${basename(r.path)}`);
    const positions = new Set(doc.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const points = [...positions].reduce((sum, i) => sum + doc.accessors[i].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let badNormals = 0;
    for (const index of positions) {
      const a = doc.accessors[index], view = doc.bufferViews[a.bufferView];
      const start = binaryStart + (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || 12;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const value = buffer.readFloatLE(start + i * stride + k * 4);
        if (!Number.isFinite(value)) throw Error(`Non-finite position in ${r.short}`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    for (const p of doc.meshes.flatMap(m => m.primitives)) {
      const a = doc.accessors[p.attributes.NORMAL], v = doc.bufferViews[a.bufferView], start = binaryStart + (v.byteOffset || 0) + (a.byteOffset || 0);
      for (let i = 0; i < a.count; i++) {
        const length = Math.hypot(...[0, 1, 2].map(k => buffer.readFloatLE(start + i * 12 + k * 4)));
        if (!Number.isFinite(length) || Math.abs(length - 1) > 0.01) badNormals++;
      }
    }
    const size = max.map((v, i) => v - min[i]), target = [r.w, r.h, r.d];
    const error = Math.max(...size.map((v, i) => Math.abs(v - target[i])), Math.abs(min[1]), Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2]));
    const textureInfo = [];
    for (const image of doc.images || []) {
      const view = doc.bufferViews[image.bufferView];
      const meta = await sharp(buffer.subarray(binaryStart + (view.byteOffset || 0), binaryStart + (view.byteOffset || 0) + view.byteLength)).metadata();
      textureInfo.push({ width: meta.width, height: meta.height, alpha: meta.hasAlpha });
    }
    const wrapper = readFileSync(resolve(TOOLS, 'props/assets', `${r.short}.mjs`), 'utf8');
    const opaque = doc.materials.every(m => (!m.alphaMode || m.alphaMode === 'OPAQUE') && (m.pbrMetallicRoughness.baseColorFactor?.[3] ?? 1) === 1);
    const ok = points <= 6000 && buffer.length <= 300 * 1024 && error < 0.00001 && !badNormals && opaque && textureInfo.length <= 4 && textureInfo.every(t => t.width >= 128 && t.width <= 256 && t.height >= 128 && t.height <= 256 && !t.alpha) && wrapper === "export { default } from './_family-nat070.mjs';\n";
    summary.push({ short: r.short, name: r.name, KB: +(buffer.length / 1024).toFixed(2), points, size: [size[0], size[2], size[1]].map(x => +x.toFixed(4)), floor: +min[1].toFixed(6), centered: error < 0.00001, textureInfo, badNormals, ok });
  }
  console.log(JSON.stringify(summary, null, 2));
  console.log(`RANGE: ${Math.min(...summary.map(r => r.KB))}–${Math.max(...summary.map(r => r.KB))} KB; ${Math.min(...summary.map(r => r.points))}–${Math.max(...summary.map(r => r.points))} points; ${summary.filter(r => r.ok).length}/${summary.length} passed`);
  if (summary.some(r => !r.ok)) process.exitCode = 1;
} else {
  throw Error(`Unknown mode ${mode}`);
}
