// Family-local build, game-render and binary budget checks; never touches another family.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { basename, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = resolve(SCRATCH, 'oc/runs/nat110');
const rows = readFileSync(resolve(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function load(file) {
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Not GLB: ${file}`);
  return { bytes, json: JSON.parse(bytes.subarray(20, 20 + length)), binary: bytes.subarray(28 + length) };
}

const command = process.argv[2] || 'audit';
if (command === 'build') {
  for (const row of rows) execFileSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
} else if (command === 'render') {
  const grown = process.argv.includes('grown'), back = process.argv.includes('back');
  const selected = rows.filter((_, i) => i % 2 === (grown ? 1 : 0));
  // Five species plus the other Douglas-fir form, always paired at the same distance.
  selected.push(rows[grown ? 8 : 9]);
  const items = selected.flatMap(row => {
    const distance = Math.max(15.9, row.h * 2.15, row.w * 2.45, row.d * 2.45).toFixed(2);
    const label = `${row.name}@${distance}@${(row.h * 0.48).toFixed(2)}`;
    return [
      `${label.replace('@', ' 원본@')}=${resolve(SCRATCH, 'refine/orig-bld', row.short + '.glb')}`,
      `${label.replace('@', ' 개선@')}=${resolve(REFINED, basename(row.path))}`,
    ];
  });
  execFileSync(process.execPath, ['ev.cjs', resolve(RUN, 'cmp.png'), ...items], {
    cwd: resolve(SCRATCH, 'refine'), stdio: 'inherit',
    env: { ...process.env, VIEWS: JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + 0.7 : 0.55]]) },
  });
  console.log(resolve(RUN, 'cmp.png'));
} else if (command === 'audit') {
  const textureHashes = new Set(), results = [];
  for (const row of rows) {
    const { bytes, json, binary } = load(resolve(REFINED, basename(row.path)));
    const primitives = json.meshes.flatMap(mesh => mesh.primitives);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let points = 0;
    for (const p of primitives) {
      const a = json.accessors[p.attributes.POSITION], view = json.bufferViews[a.bufferView];
      points += a.count;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const n = binary.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(n)) throw Error(`Nonfinite vertex: ${row.short}`);
        min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
      }
    }
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const dimensionError = Math.max(...dimensions.map((v, i) => Math.abs(v - [row.w, row.d, row.h][i])));
    const centeringError = Math.max(Math.abs(max[0] + min[0]), Math.abs(max[2] + min[2]), Math.abs(min[1]));
    if (points > 6000 || bytes.length > 300 * 1024 || dimensionError > 0.00001 || centeringError > 0.00001) throw Error(`Size/budget failure: ${row.short}`);
    if ((json.textures?.length || 0) > 4 || json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`Opacity/texture budget failure: ${row.short}`);
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView], data = binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      const meta = await sharp(data).metadata();
      if (meta.width < 128 || meta.height < 128 || meta.width > 256 || meta.height > 256 || meta.hasAlpha) throw Error(`Texture format failure: ${row.short}`);
      textureHashes.add(createHash('sha256').update(data).digest('hex'));
    }
    const source = readFileSync(resolve(TOOLS, 'props/assets', row.short + '.mjs'), 'utf8');
    if (source !== "export { default } from './_family-nat110.mjs';\n") throw Error(`Re-export differs: ${row.short}`);
    results.push({ name: row.name, KB: +(bytes.length / 1024).toFixed(1), points, size: dimensions.map(v => v.toFixed(4)).join(' × '), error: dimensionError });
  }
  console.table(results);
  console.log(`PASS: ${rows.length} exact catalog boxes, centered at y=0; ${Math.min(...results.map(r => r.KB))}–${Math.max(...results.map(r => r.KB))} KB; ${Math.min(...results.map(r => r.points))}–${Math.max(...results.map(r => r.points))} POSITION points; 3 opaque 128px textures/model, ${textureHashes.size} unique textures in the family.`);
} else throw Error(`Unknown command: ${command}`);
