// Family-only build, render and GLB audit helper. Builds/renders are sequential.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const tools = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const output = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat076`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const mode = process.argv[2] || 'audit';
const subset = process.argv[3] ? process.argv[3].split(',').map(Number) : rows.map((_, i) => i);

function execute(args, options) {
  const result = spawnSync(process.execPath, args, { stdio: 'inherit', ...options });
  if (result.status !== 0) throw new Error(`Command failed: ${args.join(' ')} (${result.status})`);
}

function glb(file) {
  const buffer = readFileSync(file);
  if (buffer.toString('utf8', 0, 4) !== 'glTF') throw new Error(`Invalid GLB: ${file}`);
  const length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.toString('utf8', 20, 20 + length));
  return { buffer, json, binaryOffset: 20 + length + 8 };
}

if (mode === 'build') {
  for (const i of subset) execute(['build.mjs', '--asset', rows[i].id], { cwd: tools });
} else if (mode === 'render' || mode === 'forms' || mode === 'back') {
  const chosen = process.argv[3] ? subset : mode === 'forms' ? [1,2,4,5,7,8] : [0,3,6,9,12,8];
  const args = [`${scratch}/refine/ev.cjs`, `${run}/cmp.png`];
  for (const i of chosen) {
    const row = rows[i], label = row.name.replace(' · ', ' ');
    const dist = Math.max(row.w, row.d, row.h) * 2.55, look = row.h * .49;
    if (mode !== 'forms') args.push(`${label} 원본@${dist}@${look}=${scratch}/refine/orig-bld/${row.short}.glb`);
    args.push(`${label} 개선@${dist}@${look}=${output}/${basename(row.path)}`);
  }
  execute(args, { cwd: `${scratch}/refine`, env: { ...process.env, VIEWS: JSON.stringify(mode === 'back' ? [['뒤',Math.PI+.7]] : [['앞', .55]]) } });
} else if (mode === 'audit' || mode === 'originals') {
  const metrics = [];
  for (const row of subset.map((i) => rows[i])) {
    const file = mode === 'originals' ? `${scratch}/refine/orig-bld/${row.short}.glb` : `${output}/${basename(row.path)}`;
    const { buffer, json: j, binaryOffset } = glb(file);
    const positions = [...new Set(j.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)))];
    const points = positions.reduce((sum, a) => sum + j.accessors[a].count, 0);
    const min = [Infinity,Infinity,Infinity], max = [-Infinity,-Infinity,-Infinity];
    for (const a of positions) {
      const accessor = j.accessors[a];
      if (accessor.componentType !== 5126) throw new Error('Expected float positions');
      const view = j.bufferViews[accessor.bufferView], start = binaryOffset + (view.byteOffset || 0) + (accessor.byteOffset || 0), stride = view.byteStride || 12;
      for (let v = 0; v < accessor.count; v++) for (let k = 0; k < 3; k++) {
        const n = buffer.readFloatLE(start + v * stride + k * 4);
        if (!Number.isFinite(n)) throw new Error(`Non-finite position: ${row.short}`);
        min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
      }
    }
    const sizes = [max[0]-min[0],max[2]-min[2],max[1]-min[1]], catalog = [row.w,row.d,row.h];
    const error = Math.max(...sizes.map((v,i) => Math.abs(v-catalog[i])),Math.abs(min[1]),Math.abs(min[0]+max[0]),Math.abs(min[2]+max[2]));
    const images = (j.images || []).map((image) => {
      const v = j.bufferViews[image.bufferView], data = buffer.subarray(binaryOffset+(v.byteOffset||0),binaryOffset+(v.byteOffset||0)+v.byteLength);
      return { hash: createHash('sha256').update(data).digest('hex').slice(0,16), mime: image.mimeType, pngSize: image.mimeType === 'image/png' ? [data.readUInt32BE(16),data.readUInt32BE(20)] : null };
    });
    const opaque = (j.materials || []).every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const kb = buffer.length / 1024;
    if (mode === 'audit') {
      if (points > 6000 || kb > 300 || images.length > 4 || error > .00001 || !opaque) throw new Error(`Budget or bounds failed: ${row.short}`);
      if (images.some((image) => image.pngSize?.some((s) => s < 128 || s > 256))) throw new Error('Texture size out of budget');
      const entry = readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8');
      if (entry !== "export { default } from './_family-nat076.mjs';\n") throw new Error(`Entrypoint mismatch: ${row.short}`);
      const manifest = JSON.parse(readFileSync(`${output}/manifest/asset-${row.short}.json`, 'utf8'));
      if (manifest[row.id]?.file !== basename(row.path)) throw new Error(`Manifest mismatch: ${row.short}`);
    }
    metrics.push({ name: row.name, short: row.short, kb: +kb.toFixed(2), points, sizes: sizes.map((v) => +v.toFixed(4)), error, textures: images.length, opaque, images });
  }
  for (const row of metrics) console.log(`${row.short}\t${row.kb} KB\t${row.points} points\t${row.sizes.join(' x ')}\terr ${row.error.toExponential(2)}\t${row.textures} opaque texture(s)`);
  console.log(JSON.stringify({ count: metrics.length, kb: [Math.min(...metrics.map((r)=>r.kb)),Math.max(...metrics.map((r)=>r.kb))], points: [Math.min(...metrics.map((r)=>r.points)),Math.max(...metrics.map((r)=>r.points))], maxBoundsError: Math.max(...metrics.map((r)=>r.error)), sharedImages: [...new Set(metrics.flatMap((r)=>r.images.map((im)=>`${im.hash} ${im.pngSize?.join('x')}`)))] }, null, 2));
} else throw new Error(`Unknown mode: ${mode}`);
