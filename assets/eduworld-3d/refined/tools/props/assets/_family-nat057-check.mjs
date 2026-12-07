// Local sequential build, visual comparison and GLB-budget inspection for this family only.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat057`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line, i) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, index: i + 1 };
});
const [command = 'check', indices = '', view = '앞'] = process.argv.slice(2);
const selection = indices ? indices.split(',').map(i => rows[+i - 1]) : rows;
if (selection.some(r => !r)) throw Error('Unknown family index');
function run(file, args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, [file, ...args], { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`Failed ${file}: ${result.status}`);
}

if (command === 'build') {
  for (const row of selection) run('build.mjs', ['--asset', row.id], TOOLS);
} else if (command === 'render') {
  if (selection.length > 6) throw Error('Compare no more than six at a time');
  const args = [`${RUN}/cmp.png`];
  for (const row of selection) {
    const dist = Math.max(row.w, row.d, row.h * 1.15) * 2.55, target = row.h * 0.51;
    args.push(`${row.name} 원본@${dist}@${target}=${SCRATCH}/refine/orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@${dist}@${target}=${REFINED}/${basename(row.path)}`);
  }
  run('ev.cjs', args, `${SCRATCH}/refine`, { ...process.env, VIEWS: JSON.stringify([[view, view === '뒤' ? Math.PI + 0.7 : 0.55]]) });
  console.log(`${RUN}/cmp.png`);
} else if (command === 'check') {
  let minPoints = Infinity, maxPoints = 0, minKB = Infinity, maxKB = 0;
  let valid = true;
  for (const row of selection) {
    const bytes = readFileSync(`${REFINED}/${basename(row.path)}`);
    const jsonLength = bytes.readUInt32LE(12);
    const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength));
    const bin = bytes.subarray(28 + jsonLength);
    const low = [Infinity, Infinity, Infinity], high = [-Infinity, -Infinity, -Infinity];
    let points = 0, finite = true, triangles = 0;
    for (const mesh of gltf.meshes) for (const p of mesh.primitives) {
      const a = gltf.accessors[p.attributes.POSITION], buffer = gltf.bufferViews[a.bufferView];
      const stride = buffer.byteStride || 12, offset = (buffer.byteOffset || 0) + (a.byteOffset || 0);
      points += a.count;
      triangles += gltf.accessors[p.indices].count / 3;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const v = bin.readFloatLE(offset + i * stride + k * 4);
        finite &&= Number.isFinite(v); low[k] = Math.min(low[k], v); high[k] = Math.max(high[k], v);
      }
    }
    const got = [high[0] - low[0], high[2] - low[2], high[1] - low[1]];
    const exact = got.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 0.000002);
    const centered = Math.abs(low[0] + high[0]) < 0.000002 && Math.abs(low[2] + high[2]) < 0.000002;
    const floor = Math.abs(low[1]) < 0.000002;
    const images = [];
    for (const image of gltf.images || []) {
      const view = gltf.bufferViews[image.bufferView];
      const meta = await sharp(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
      images.push([meta.width, meta.height, meta.channels]);
    }
    const opaque = gltf.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const texturesOK = images.length <= 4 && images.every(([w, h, c]) => w >= 128 && w <= 256 && h >= 128 && h <= 256 && c === 3);
    const wrapper = readFileSync(resolve(TOOLS, 'props/assets', `${row.short}.mjs`), 'utf8');
    const wrapperOK = wrapper === "export { default } from './_family-nat057.mjs';\n";
    const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/asset-${row.short}.json`, 'utf8'));
    const manifestOK = manifest[row.id]?.file === basename(row.path);
    const kb = bytes.length / 1024;
    const ok = points <= 4000 && bytes.length <= 200000 && finite && exact && centered && floor && opaque && texturesOK && wrapperOK && manifestOK;
    valid &&= ok;
    minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
    minKB = Math.min(minKB, kb); maxKB = Math.max(maxKB, kb);
    console.log(`${ok ? 'PASS' : 'FAIL'} ${row.index}. ${row.name}: ${kb.toFixed(1)} KiB | ${points} points | ${triangles} triangles | ${got.map(n => n.toFixed(4)).join(' x ')} | floor ${low[1].toFixed(7)} | ${images.length} opaque 128px textures`);
    if (!ok) console.log({ finite, exact, centered, floor, opaque, texturesOK, wrapperOK, manifestOK });
  }
  console.log(`${selection.length} models; ${minKB.toFixed(1)}–${maxKB.toFixed(1)} KiB; ${minPoints}–${maxPoints} points; ${valid ? 'ALL PASS' : 'FAILED'}`);
  if (!valid) process.exitCode = 1;
} else throw Error(`Unknown action ${command}`);
