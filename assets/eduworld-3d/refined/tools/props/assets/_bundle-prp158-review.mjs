import { readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const ROOT = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = SCRATCH + '/oc/runs/prp158';
const rows = readFileSync(RUN + '/list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function run(args, cwd, env = process.env) {
  const p = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (p.status !== 0) throw Error('Command failed: node ' + args.join(' '));
}

function inspect() {
  const shared = new Map();
  for (const row of rows) {
    const file = resolve(ROOT, basename(row.path)), b = readFileSync(file), jl = b.readUInt32LE(12);
    const j = JSON.parse(b.subarray(20, 20 + jl).toString()), bin = b.subarray(28 + jl);
    const ps = j.meshes.flatMap(m => m.primitives), points = ps.reduce((n, p) => n + j.accessors[p.attributes.POSITION].count, 0);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const p of ps) {
      const a = j.accessors[p.attributes.POSITION], view = j.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const v = bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        lo[k] = Math.min(lo[k], v); hi[k] = Math.max(hi[k], v);
      }
    }
    const dimensions = [hi[0] - lo[0], hi[2] - lo[2], hi[1] - lo[1]], target = [row.w, row.d, row.h];
    const center = [(lo[0] + hi[0]) / 2, (lo[2] + hi[2]) / 2];
    if (b.length > 300000 || points > 6000 || (j.textures?.length || 0) > 6) throw Error('Budget failure ' + row.short);
    if (dimensions.some((v, k) => Math.abs(v - target[k]) > 0.00001) || Math.abs(lo[1]) > 0.00001 || center.some(v => Math.abs(v) > 0.00001)) {
      throw Error('Exact catalog bounds failure ' + row.short + ': ' + JSON.stringify({ dimensions, target, lo, hi, center }));
    }
    for (const image of j.images || []) {
      const v = j.bufferViews[image.bufferView], hash = createHash('sha256').update(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)).digest('hex');
      shared.set(hash, (shared.get(hash) || 0) + 1);
    }
    console.log(`${row.short}: ${(statSync(file).size / 1024).toFixed(2)} KB; ${points} points; ${j.textures?.length || 0} textures; ` +
      `${dimensions.map(v => v.toFixed(4)).join(' x ')}; floor ${lo[1].toFixed(6)}; centered ${center.map(v => v.toFixed(6)).join(', ')}`);
  }
  console.log('Texture reuse counts:', [...shared.values()].join(', '));
}

const command = process.argv[2] || 'check';
if (command === 'build') {
  for (const row of rows) run(['build.mjs', '--asset', row.id], TOOLS);
  inspect();
} else if (command === 'render') {
  const view = process.argv[3], env = { ...process.env };
  delete env.VIEWS;
  if (view === 'front') env.VIEWS = JSON.stringify([['앞', 0.55]]);
  if (view === 'back') env.VIEWS = JSON.stringify([['뒤', Math.PI + 0.7]]);
  const args = [SCRATCH + '/refine/ev.cjs', RUN + '/cmp.png'];
  for (const row of rows) args.push(`${row.name} 원본@5.2@0.79=orig-bld/${row.short}.glb`,
    `${row.name} 개선@5.2@0.79=${resolve(ROOT, basename(row.path))}`);
  run(args, SCRATCH + '/refine', env);
  if (!view || view === 'all') {
    // ev.html's tiles are 480 x (360 image + 18 caption). Put each original beside its refinement,
    // with both original viewing angles on one row, retaining the rendered labels and image pixels.
    const source = readFileSync(RUN + '/cmp.png'), tiles = [];
    for (let i = 0; i < rows.length; i++) for (let a = 0; a < 2; a++) for (let refined = 0; refined < 2; refined++) {
      const input = await sharp(source).extract({ left: a * 480, top: (i * 2 + refined) * 378, width: 480, height: 378 }).toBuffer();
      tiles.push({ input, left: (a * 2 + refined) * 480, top: i * 380 });
    }
    await sharp({ create: { width: 1920, height: rows.length * 380, channels: 3, background: '#e6e5d9' } })
      .composite(tiles).png().toFile(RUN + '/cmp.png');
  }
} else if (command === 'check') inspect();
else throw Error('Unknown prp158 review command ' + command);
