// Family-local build, comparison and GLB budget inspection. No shared tool modifications.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = resolve(SCRATCH, 'oc/runs/nat115');
const VIEWER = resolve(SCRATCH, 'refine');
const rows = readFileSync(resolve(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});

function run(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) throw Error(`${args[0]} exited ${result.status}`);
}

async function verify() {
  const require = createRequire(new URL('../../kit.mjs', import.meta.url));
  const sharp = require('sharp');
  let commonImages;
  for (const row of rows) {
    const file = resolve(REFINED, basename(row.library));
    const b = readFileSync(file), jsonLength = b.readUInt32LE(12);
    const j = JSON.parse(b.toString('utf8', 20, 20 + jsonLength));
    const binaryStart = 20 + jsonLength + 8;
    const primitives = j.meshes.flatMap((mesh) => mesh.primitives);
    const points = primitives.reduce((sum, p) => sum + j.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of primitives) {
      const a = j.accessors[p.attributes.POSITION], view = j.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const value = b.readFloatLE(binaryStart + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) throw Error(`${row.short}: invalid position`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const wanted = [row.w, row.h, row.d], sizes = max.map((v, k) => v - min[k]);
    if (sizes.some((v, k) => Math.abs(v - wanted[k]) > 0.000002)) throw Error(`${row.short}: dimensions mismatch`);
    if (Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw Error(`${row.short}: placement mismatch`);
    if (points > 6000 || b.length > 300000) throw Error(`${row.short}: over budget`);
    if (j.materials.some((m) => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`${row.short}: non-opaque material`);
    if (j.images.length > 4) throw Error(`${row.short}: too many textures`);
    const hashes = [];
    for (const image of j.images) {
      const view = j.bufferViews[image.bufferView];
      const data = b.subarray(binaryStart + (view.byteOffset || 0), binaryStart + (view.byteOffset || 0) + view.byteLength);
      const info = await sharp(data).metadata();
      if (info.hasAlpha || info.width < 128 || info.width > 256 || info.height < 128 || info.height > 256) throw Error(`${row.short}: invalid texture`);
      hashes.push(createHash('sha256').update(data).digest('hex'));
    }
    if (commonImages && JSON.stringify(commonImages) !== JSON.stringify(hashes)) throw Error(`${row.short}: textures are not shared`);
    commonImages ??= hashes;
    const source = readFileSync(resolve(TOOLS, 'props/assets', row.short + '.mjs'), 'utf8');
    if (source !== "export { default } from './_family-nat115.mjs';\n") throw Error(`${row.short}: unexpected wrapper`);
    console.log(`${row.name}: ${(b.length / 1024).toFixed(1)} KiB (${b.length} bytes), ${points} points; ${sizes[0].toFixed(4)} x ${sizes[2].toFixed(4)} x ${sizes[1].toFixed(4)} m; centred; floor 0; ${j.images.length} shared opaque textures`);
  }
}

for (const flag of process.argv.slice(2)) {
  if (flag === '--build') for (const row of rows) run(['build.mjs', '--asset', row.id], TOOLS);
  else if (flag === '--render' || flag === '--render-back') {
    const items = rows.flatMap((row) => {
      const distance = row.h < 2 ? 4.7 : 10.7;
      const lookAt = row.h < 2 ? 0.58 : 1.94;
      return [
        `${row.name} 원본@${distance}@${lookAt}=orig-bld/${row.short}.glb`,
        `${row.name} 개선@${distance}@${lookAt}=${resolve(REFINED, basename(row.library))}`,
      ];
    });
    const views = flag === '--render-back' ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]];
    run(['ev.cjs', resolve(RUN, 'cmp.png'), ...items], VIEWER, { ...process.env, VIEWS: JSON.stringify(views) });
  } else if (flag === '--verify') await verify();
  else throw Error(`Unknown family review option: ${flag}`);
}
