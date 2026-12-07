// Family-local build, comparison, and binary-budget checks. No shared files change.
import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const HERE = dirname(fileURLToPath(import.meta.url));
const TOOLS = resolve(HERE, '../..'), REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = join(SCRATCH, 'oc/runs/nat076');
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const selected = [1, 4, 7, 10, 13, 14].map((i) => rows[i]);
const command = process.argv[2] || 'audit';
function run(args, cwd, extraEnv = {}) {
  const p = spawnSync(process.execPath, args, {
    cwd, stdio: 'inherit', env: { ...process.env, ...extraEnv },
  });
  if (p.error) throw p.error;
  if (p.status !== 0) throw new Error(`nat076 subprocess exited ${p.status}: ${args.join(' ')}`);
}
if (command === 'build' || command === 'build-selected') {
  for (const row of command === 'build' ? rows : selected) run(['build.mjs', '--asset', row.id], TOOLS);
} else if (command === 'compare') {
  const args = ['ev.cjs', join(RUN, 'cmp.png')];
  for (const row of selected) {
    const name = row.name.replace(' · ', ' ').replace('넓어진 성장 수형', '성장형').replace('갈라진 줄기·비대칭 수형', '갈라진 비대칭형');
    const distance = Math.max(row.w, row.d, row.h) * 2.55;
    const target = row.h * .49;
    args.push(`${name} 원본@${distance}@${target}=orig-bld/${row.short}.glb`);
    args.push(`${name} 개선@${distance}@${target}=${join(REFINED, basename(row.path))}`);
  }
  run(args, join(SCRATCH, 'refine'), { VIEWS: process.env.NAT076_VIEWS || '[["앞",0.55]]' });
  console.log(`Final comparison: ${join(RUN, 'cmp.png')}`);
} else if (command === 'audit') {
  const hashes = new Set(), results = [];
  for (const row of rows) {
    const wrapper = readFileSync(join(HERE, `${row.short}.mjs`), 'utf8');
    if (wrapper !== "export { default } from './_family-nat076.mjs';\n") throw new Error(`Unexpected wrapper: ${row.short}`);
    const file = join(REFINED, basename(row.path)), bytes = readFileSync(file);
    if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error(`Invalid GLB: ${row.short}`);
    const jsonLength = bytes.readUInt32LE(12);
    const doc = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
    const binStart = 28 + jsonLength;
    let points = 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const m of doc.meshes) for (const p of m.primitives) {
      const a = doc.accessors[p.attributes.POSITION];
      points += a.count;
      if (a.componentType !== 5126) throw new Error('Expected float positions');
      const v = doc.bufferViews[a.bufferView], start = binStart + (v.byteOffset || 0) + (a.byteOffset || 0);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const n = bytes.readFloatLE(start + i * (v.byteStride || 12) + k * 4);
        if (!Number.isFinite(n)) throw new Error('Nonfinite position');
        min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
      }
    }
    const expected = [row.w, row.h, row.d];
    const errors = expected.map((n, k) => Math.abs(n - (max[k] - min[k])));
    if (Math.max(...errors) > .00001 || Math.abs(min[1]) > .00001 || Math.abs(min[0] + max[0]) > .00001 || Math.abs(min[2] + max[2]) > .00001) {
      throw new Error(`Incorrect exact bounds: ${row.short}: ${JSON.stringify({ min, max, expected })}`);
    }
    if (points > 6000 || bytes.length > 300000) throw new Error(`Budget exceeded: ${row.short}: ${points} points, ${bytes.length} bytes`);
    if ((doc.textures || []).length > 4) throw new Error('Texture budget exceeded');
    for (const m of doc.materials || []) {
      if (m.alphaMode && m.alphaMode !== 'OPAQUE') throw new Error('Transparent material');
      if ((m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1) !== 1) throw new Error('Material opacity');
    }
    for (const image of doc.images || []) {
      const view = doc.bufferViews[image.bufferView];
      const imageBytes = bytes.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
      const { data, info } = await sharp(imageBytes).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      if (info.width < 128 || info.height < 128 || info.width > 256 || info.height > 256) throw new Error('Texture dimensions');
      for (let i = 3; i < data.length; i += 4) if (data[i] !== 255) throw new Error('Nonopaque image');
      hashes.add(createHash('sha256').update(imageBytes).digest('hex'));
    }
    const manifest = JSON.parse(readFileSync(join(REFINED, 'manifest', `asset-${row.short}.json`), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw new Error('Manifest mismatch');
    const kb = statSync(file).size / 1024;
    results.push({ name: row.name, points, kb });
    console.log(`${row.name}: ${points} points, ${kb.toFixed(1)} KiB, ${row.w} x ${row.d} x ${row.h}, floor=0, centered, ${doc.textures?.length || 0} texture(s)`);
  }
  if (hashes.size !== 1) throw new Error(`Expected one shared atlas; found ${hashes.size}`);
  console.log(JSON.stringify({ models: results.length, points: [Math.min(...results.map((r) => r.points)), Math.max(...results.map((r) => r.points))], KiB: [Math.min(...results.map((r) => r.kb)), Math.max(...results.map((r) => r.kb))], sharedAtlases: hashes.size }));
} else throw new Error(`Unknown nat076 review command: ${command}`);
