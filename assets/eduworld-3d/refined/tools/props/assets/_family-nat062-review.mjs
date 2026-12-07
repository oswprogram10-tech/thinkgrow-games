// Sequential builds, game-loader comparison renders, and binary GLB budget checks.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { reset, allParts } from '../../kit.mjs';
import make from './_family-nat062.mjs';

const TOOLS = fileURLToPath(new URL('../..', import.meta.url));
const REFINED = path.resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = path.join(SCRATCH, 'oc/runs/nat062');
const rows = fs.readFileSync(path.join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});
const mode = process.argv[2] || 'check';
const selected = process.argv[3] ? process.argv[3].split(',').map(Number).map(i => rows[i]) : rows;
function run(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`Command failed: node ${args.join(' ')}`);
}
if (mode === 'build') {
  for (const row of selected) run(['build.mjs', '--asset', row.id], TOOLS);
} else if (mode === 'render') {
  const choices = process.argv[3] ? selected : [rows[0], rows[2], rows[4], rows[6], rows[10], rows[12]];
  if (choices.length > 6) throw new Error('At most six comparison species per render.');
  const image = process.env.NAT062_IMAGE === 'others' ? 'cmp-others.png' : 'cmp.png';
  const args = ['ev.cjs', path.join(RUN, image)];
  for (const row of choices) {
    const distance = Math.max(row.w, row.d, row.h * 1.7) * 2.00;
    const label = row.name.replace(' · 기본 개화·군락', '').replace(' · 넓게 퍼진 비대칭 군락', ' (퍼짐)');
    const camera = `@${distance.toFixed(3)}@${(row.h * .43).toFixed(3)}`;
    args.push(`${label} 원본${camera}=${path.join(SCRATCH, 'refine/orig-bld', row.short + '.glb')}`);
    args.push(`${label} 개선${camera}=${path.join(REFINED, path.basename(row.library))}`);
  }
  const view = process.env.NAT062_BACK ? [['뒤', Math.PI + .70]] : [['앞', .55]];
  run(args, path.join(SCRATCH, 'refine'), { ...process.env, VIEWS: JSON.stringify(view) });
  console.log(`Final comparison: ${path.join(RUN, image)}`);
} else if (mode === 'check') {
  const totals = [];
  let sharedImageHashes;
  for (const row of selected) {
    reset();
    await make(row);
    for (const part of allParts()) {
      let volume = 0;
      for (let i = 0; i < part.indices.length; i += 3) {
        const [a, b, c] = part.indices.slice(i, i + 3).map(j => part.positions.slice(j * 3, j * 3 + 3));
        volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
      }
      if (volume <= 0) throw new Error(`Inward or zero-volume surface: ${row.short}, material ${part.material}`);
    }
    const filename = path.join(REFINED, path.basename(row.library)), buffer = fs.readFileSync(filename);
    const jsonLength = buffer.readUInt32LE(12), json = JSON.parse(buffer.toString('utf8', 20, 20 + jsonLength));
    const binStart = 20 + jsonLength + 8;
    const primitives = json.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
    const sourcePoints = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
    if (points !== sourcePoints) throw new Error(`Outdated geometry build: ${row.short}`);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const prim of primitives) {
      const accessor = json.accessors[prim.attributes.POSITION], view = json.bufferViews[accessor.bufferView];
      const base = binStart + (view.byteOffset || 0) + (accessor.byteOffset || 0);
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const v = buffer.readFloatLE(base + i * 12 + k * 4);
        if (!Number.isFinite(v)) throw new Error(`Non-finite vertex: ${row.short}`);
        min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
      }
    }
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
    if (got.some((v, k) => Math.abs(v - expected[k]) > .000001) || Math.abs(min[1]) > .000001 || Math.abs(min[0] + max[0]) > .000001 || Math.abs(min[2] + max[2]) > .000001) throw new Error(`Bounds mismatch: ${row.short}`);
    if (points > 2500 || buffer.length > 120 * 1024) throw new Error(`Budget exceeded: ${row.short}: ${points} points, ${buffer.length / 1024} KB`);
    if ((json.textures || []).length > 4 || json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE' || m.pbrMetallicRoughness.baseColorFactor[3] !== 1)) throw new Error(`Material constraints: ${row.short}`);
    const imageHashes = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const bytes = buffer.subarray(binStart + (view.byteOffset || 0), binStart + (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(bytes).metadata();
      imageHashes.push(createHash('sha256').update(bytes).digest('hex'));
      if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw new Error(`Texture constraints: ${row.short}`);
    }
    sharedImageHashes ??= imageHashes;
    if (JSON.stringify(imageHashes) !== JSON.stringify(sharedImageHashes)) throw new Error(`Textures not reused: ${row.short}`);
    const forwarding = fs.readFileSync(path.join(TOOLS, 'props/assets', row.short + '.mjs'), 'utf8');
    if (forwarding !== "export { default } from './_family-nat062.mjs';\n") throw new Error(`Incorrect forwarding file: ${row.short}`);
    const kb = buffer.length / 1024;
    totals.push({ points, kb });
    console.log(`${row.name}: ${points} points, ${kb.toFixed(2)} KB; ${got.map(v => v.toFixed(4)).join(' x ')}; floor=${min[1].toFixed(6)}`);
  }
  console.log(`PASS ${totals.length} models; ${Math.min(...totals.map(t => t.points))}–${Math.max(...totals.map(t => t.points))} points; ${Math.min(...totals.map(t => t.kb)).toFixed(2)}–${Math.max(...totals.map(t => t.kb)).toFixed(2)} KB; centered; exact dimensions; opaque 128px shared textures.`);
} else throw new Error(`Unknown mode: ${mode}`);
