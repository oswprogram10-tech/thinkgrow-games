// Bundle-only verification and comparison. Builds and rendering are sequential.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { basename, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${ROOT}/oc/runs/prp195`, REFINE = `${ROOT}/refine`;
const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const OUTPUT = resolve(TOOLS, '..');
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

async function check() {
  let sharedHashes;
  for (const row of rows) {
    const file = `${OUTPUT}/${basename(row.path)}`, bytes = readFileSync(file);
    const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
    const positions = json.meshes.flatMap(m => m.primitives.map(p => json.accessors[p.attributes.POSITION]));
    const points = positions.reduce((n, a) => n + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const textures = json.textures?.length || 0;
    if (bytes.length > 300000 || points > 6000 || textures > 6) throw Error(`${row.short}: budget failure (${bytes.length} bytes, ${points} points, ${textures} textures)`);
    if (size.some((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) > 0.000002)) throw Error(`${row.short}: size mismatch ${size}`);
    if (Math.abs(min[1]) > 1e-7 || Math.abs(min[0] + max[0]) > 1e-7 || Math.abs(min[2] + max[2]) > 1e-7) throw Error(`${row.short}: floor/centering mismatch`);
    const bin = bytes.subarray(28 + bytes.readUInt32LE(12)), hashes = [];
    for (const image of json.images) {
      const view = json.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      const metadata = await sharp(data).metadata();
      if (metadata.width > 512 || metadata.height > 512) throw Error(`${row.short}: oversized texture`);
      hashes.push(createHash('sha256').update(data).digest('hex'));
    }
    if (sharedHashes && hashes.some((hash, i) => hash !== sharedHashes[i])) throw Error(`${row.short}: textures were not shared across the bundle`);
    sharedHashes = hashes;
    console.log(`${row.short}: ${(bytes.length / 1024).toFixed(1)} KB (${bytes.length} bytes), ${points} points, ${textures} textures; ${size.map(v => v.toFixed(4)).join(' x ')}; floor ${min[1].toFixed(4)}`);
  }
}

async function render() {
  const renderRows = process.argv.includes('--focus') ? rows.filter((_, i) => [0, 3, 5].includes(i)) : rows;
  const items = renderRows.flatMap(row => [
    `${row.name} 원본@3.4@0.81=orig-bld/${row.short}.glb`,
    `${row.name} 개선@3.4@0.81=${OUTPUT}/${basename(row.path)}`,
  ]);
  const out = `${RUN}/cmp.png`;
  const result = spawnSync(process.execPath, ['ev.cjs', out, ...items], { cwd: REFINE, stdio: 'inherit', env: { ...process.env, VIEWS: '[["앞",0.55],["뒤",3.8415926535897933]]' } });
  if (result.status !== 0) throw Error(`comparison renderer failed: ${result.status}`);
  // The viewer lays out front/back together. Rearrange the existing PNG so
  // original and refined are adjacent for both views of each of the six models.
  const buffer = readFileSync(out), metadata = await sharp(buffer).metadata();
  // ev.html uses a 360px image and an 18px Korean caption in this environment.
  // Its viewport reserves 380px,
  // so dividing the screenshot height would gradually cut into the next row.
  const cellW = metadata.width / 2, cellH = 378;
  const height = cellH * renderRows.length * 2;
  const cells = [];
  for (let i = 0; i < renderRows.length; i++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
    const input = await sharp(buffer).extract({ left: view * cellW, top: (i * 2 + version) * cellH, width: cellW, height: cellH }).toBuffer();
    cells.push({ input, left: version * cellW, top: (i * 2 + view) * cellH });
  }
  await sharp({ create: { width: metadata.width, height, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toFile(out);
  console.log(out);
}

if (process.argv.includes('--build')) {
  for (const row of rows) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
    if (result.status !== 0) throw Error(`build failed: ${row.id}`);
  }
}
if (process.argv.includes('--check')) await check();
if (process.argv.includes('--render')) await render();
