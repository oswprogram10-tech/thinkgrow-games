// Local build/review/audit runner. Writes only this family's build outputs and cmp.png.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const TOOLS = path.resolve(HERE, '../..'), REFINED = path.resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = path.join(SCRATCH, 'oc/runs/nat089');
const rows = fs.readFileSync(path.join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});
const selected = [0, 1, 3, 6, 9, 14].map(i => rows[i]);
function run(args, cwd = TOOLS, env = process.env) {
  const r = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (r.status !== 0) throw Error(`Command failed (${r.status}): node ${args.join(' ')}`);
}
const action = process.argv[2];
if (action === 'build') {
  for (const row of process.argv[3] === 'all' ? rows : selected) run(['build.mjs', '--asset', row.id]);
} else if (action === 'render') {
  const view = process.argv[3] === 'back' ? ['뒤', Math.PI + .7] : ['앞', .55];
  const form = Number(process.argv[4]);
  const compare = form >= 1 && form <= 3 ? rows.filter((_, i) => i % 3 === form - 1) : selected;
  const args = [path.join(SCRATCH, 'refine/ev.cjs'), path.join(RUN, 'cmp.png')];
  for (const row of compare) {
    const camera = `@${(row.h * 2.75).toFixed(3)}@${(row.h * .52).toFixed(3)}`;
    args.push(`${row.name} 원본${camera}=${path.join(SCRATCH, 'refine/orig-bld', row.short + '.glb')}`);
    args.push(`${row.name} 개선${camera}=${path.join(REFINED, path.basename(row.library))}`);
  }
  run(args, path.join(SCRATCH, 'refine'), { ...process.env, VIEWS: JSON.stringify([view]) });
  // Verify the requested colour comparison in the same game-lit PNG we review.
  const { data, info } = await sharp(path.join(RUN, 'cmp.png')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < compare.length; i++) {
    const saturation = [];
    for (let side = 0; side < 2; side++) {
      let count = 0, total = 0;
      for (let y = i * 380; y < i * 380 + 330; y++) for (let x = side * 480; x < (side + 1) * 480; x++) {
        const off = (y * info.width + x) * info.channels, r = data[off], g = data[off + 1], b = data[off + 2];
        if (g > r * 1.08 && g > b * 1.07 && g > 55) { count++; total += (g - Math.min(r, b)) / g; }
      }
      saturation.push({ count, value: count ? total / count : 0 });
    }
    const ok = saturation[1].value >= saturation[0].value && saturation[1].count >= saturation[0].count * .70;
    console.log(`${ok ? 'PASS' : 'FAIL'} colour ${compare[i].short}: mean green saturation ${(saturation[0].value * 100).toFixed(1)}% original -> ${(saturation[1].value * 100).toFixed(1)}% refined; foliage pixels ${saturation[0].count} -> ${saturation[1].count}`);
    if (!ok) throw Error(`Colour comparison needs attention: ${compare[i].short}`);
  }
} else if (action === 'audit') {
  const textureHashes = new Set();
  let bad = false, lowKB = Infinity, highKB = 0, lowPoints = Infinity, highPoints = 0;
  for (const row of rows) {
    const file = path.join(REFINED, path.basename(row.library)), b = fs.readFileSync(file);
    const jsonSize = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + jsonSize).toString());
    const bin = b.subarray(28 + jsonSize), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let points = 0, triangles = 0;
    for (const mesh of j.meshes) for (const p of mesh.primitives) {
      const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView];
      points += a.count; triangles += j.accessors[p.indices].count / 3;
      const stride = v.byteStride || 12, off = (v.byteOffset || 0) + (a.byteOffset || 0);
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const value = bin.readFloatLE(off + i * stride + k * 4);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
      for (const key of ['NORMAL', 'TEXCOORD_0', 'COLOR_0']) if (j.accessors[p.attributes[key]].count !== a.count) throw Error(`Attribute mismatch: ${row.short}`);
    }
    const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], target = [row.w, row.d, row.h];
    const maxError = Math.max(...dims.map((v, k) => Math.abs(v - target[k])), Math.abs(min[1]), Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2]));
    const textures = [];
    for (const image of j.images || []) {
      const v = j.bufferViews[image.bufferView], bytes = bin.subarray(v.byteOffset, v.byteOffset + v.byteLength), metadata = await sharp(bytes).metadata();
      textures.push(`${metadata.width}x${metadata.height}${metadata.hasAlpha ? ' alpha' : ' RGB'}`);
      textureHashes.add(createHash('sha256').update(bytes).digest('hex'));
      if (metadata.hasAlpha || metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256) bad = true;
    }
    const opaque = j.materials.every(m => (!m.alphaMode || m.alphaMode === 'OPAQUE') && m.pbrMetallicRoughness.baseColorFactor[3] === 1);
    const wrapper = fs.readFileSync(path.join(HERE, row.short + '.mjs'), 'utf8');
    const exactWrapper = wrapper === "export { default } from './_family-nat089.mjs';\n";
    const ok = points <= 6000 && b.length <= 300 * 1024 && maxError < .00001 && textures.length <= 4 && opaque && exactWrapper;
    if (!ok) bad = true;
    const kb = b.length / 1024;
    lowKB = Math.min(lowKB, kb); highKB = Math.max(highKB, kb); lowPoints = Math.min(lowPoints, points); highPoints = Math.max(highPoints, points);
    console.log(`${ok ? 'PASS' : 'FAIL'} ${row.short}: ${kb.toFixed(2)} KB | ${points} points | ${triangles} triangles | ${dims.map(v => v.toFixed(4)).join(' x ')} | floor ${min[1].toFixed(6)} | error ${maxError.toExponential(2)} | ${textures.join(', ')} | opaque ${opaque}`);
  }
  console.log(`TOTAL ${rows.length}: ${lowKB.toFixed(2)}–${highKB.toFixed(2)} KB; ${lowPoints}–${highPoints} points; ${textureHashes.size} unique shared texture images.`);
  if (textureHashes.size !== 3) bad = true;
  if (bad) process.exitCode = 1;
} else {
  throw Error('Use build [all], render [back], or audit.');
}
