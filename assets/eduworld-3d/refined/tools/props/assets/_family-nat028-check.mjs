// Serial build, GLB validation, and game-loader comparison runner for nat028 only.
import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { reset, allParts } from '../../kit.mjs';
import make from './_family-nat028.mjs';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = join(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/nat028');
const viewer = join(scratch, 'refine');
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const mode = process.argv[2] || 'check';
const subset = process.argv[3] ? process.argv[3].split(',').map(Number).map(i => rows[i]) : rows;
function exec(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env });
  if (result.status !== 0) throw Error(`Failed (${result.status}): node ${args.join(' ')}`);
}
function glb(file) {
  const buffer = readFileSync(file), jsonSize = buffer.readUInt32LE(12);
  const j = JSON.parse(buffer.subarray(20, 20 + jsonSize).toString());
  return { j, buffer, binStart: 28 + jsonSize };
}

if (mode === 'dry' || mode === 'geometry') {
  for (const row of subset) {
    reset();
    try {
      const result = await make(row);
      const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
      console.log(`${row.name}\t${row.short}\t${points} points\t${result.textures.length} textures`);
      if (mode === 'geometry') {
        let surfaceErrors = 0, invertedSurfaces = 0;
        for (const p of allParts()) {
          const edges = new Map(); let volume = 0;
          for (let i = 0; i < p.indices.length; i += 3) {
            const ids = p.indices.slice(i, i + 3), v = ids.map(id => p.positions.slice(id * 3, id * 3 + 3));
            const a = v[1].map((n, k) => n - v[0][k]), b = v[2].map((n, k) => n - v[0][k]);
            const normal = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
            volume += v[0].reduce((n, x, k) => n + x * normal[k], 0) / 6;
            for (let e = 0; e < 3; e++) {
              const a = ids[e], b = ids[(e + 1) % 3], key = `${Math.min(a, b)}:${Math.max(a, b)}`;
              const edge = edges.get(key) || { count: 0, winding: 0 }; edge.count++; edge.winding += a < b ? 1 : -1; edges.set(key, edge);
            }
          }
          if ([...edges.values()].some(e => e.count !== 2 || e.winding !== 0)) surfaceErrors++;
          if (volume <= 0) invertedSurfaces++;
        }
        console.log(JSON.stringify({ surfaceErrors, invertedSurfaces }));
        if (surfaceErrors || invertedSurfaces) process.exitCode = 1;
      }
    } catch (error) { console.error(`${row.name}: ${error.message}`); process.exitCode = 1; }
  }
} else if (mode === 'build') {
  for (const row of subset) exec(['build.mjs', '--asset', row.id], tools);
} else if (mode === 'originals') {
  for (const row of subset) {
    const { j } = glb(join(viewer, 'orig-bld', row.short + '.glb'));
    console.log(JSON.stringify({ name: row.name, materials: j.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, texture: m.pbrMetallicRoughness?.baseColorTexture })) }));
  }
} else if (mode === 'render' || mode === 'render-orig') {
  // Use six distinct species per comparison; a single view puts each pair side by side.
  const selected = process.argv[3] ? subset : [rows[0], rows[2], rows[6], rows[10], rows[12], rows[20]];
  const destination = process.argv[4] || 'cmp.png';
  const items = selected.flatMap(row => {
    const name = row.name.split(' · ')[0];
    const d = Math.max(.74, row.h * 3.0, row.w * 2.8), ly = row.h * .46;
    const original = `${name} 원본@${d}@${ly}=${join(viewer, 'orig-bld', row.short + '.glb')}`;
    return mode === 'render-orig' ? [original] : [original, `${name} 개선@${d}@${ly}=${join(refined, basename(row.path))}`];
  });
  exec(['ev.cjs', join(run, destination), ...items], viewer, { ...process.env, VIEWS: process.env.VIEWS || JSON.stringify([['앞', .55]]) });
} else if (mode === 'check') {
  const results = [], hashes = new Set();
  for (const row of subset) {
    const source = join(tools, 'props/assets', row.short + '.mjs');
    if (readFileSync(source, 'utf8') !== "export { default } from './_family-nat028.mjs';\n") throw Error(`Invalid forwarding file: ${row.short}`);
    const file = join(refined, basename(row.path)), { j, buffer, binStart } = glb(file);
    const primitives = j.meshes.flatMap(m => m.primitives), points = primitives.reduce((n, p) => n + j.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of primitives) {
      const a = j.accessors[p.attributes.POSITION];
      for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], a.min[k]); max[k] = Math.max(max[k], a.max[k]); }
      const normal = j.accessors[p.attributes.NORMAL], view = j.bufferViews[normal.bufferView];
      for (let v = 0; v < normal.count; v++) {
        const ns = [0, 1, 2].map(k => buffer.readFloatLE(binStart + (view.byteOffset || 0) + (normal.byteOffset || 0) + v * 12 + k * 4));
        if (ns.some(n => !Number.isFinite(n)) || Math.abs(Math.hypot(...ns) - 1) > .002) throw Error(`Invalid normal: ${row.short}`);
      }
    }
    const span = max.map((v, k) => v - min[k]), expected = [row.w, row.h, row.d];
    if (span.some((v, k) => Math.abs(v - expected[k]) > 1e-6) || Math.abs(min[1]) > 1e-7 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) throw Error(`Bounds mismatch: ${row.short}`);
    const bytes = statSync(file).size;
    if (points > 2500 || bytes > 120 * 1024) throw Error(`Budget exceeded: ${row.short}: ${points} points, ${bytes} bytes`);
    if (j.textures.length > 4 || j.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness.baseColorFactor[3] !== 1 || m.pbrMetallicRoughness.roughnessFactor !== 1)) throw Error(`Material budget: ${row.short}`);
    for (const image of j.images) {
      const v = j.bufferViews[image.bufferView];
      const bytes = buffer.subarray(binStart + v.byteOffset, binStart + v.byteOffset + v.byteLength);
      const hash = createHash('sha256').update(bytes).digest('hex');
      if (!hashes.has(hash)) {
        const meta = await sharp(bytes).metadata();
        if (meta.width < 128 || meta.width > 256 || meta.height < 128 || meta.height > 256 || meta.hasAlpha) throw Error(`Texture dimensions or alpha: ${row.short}`);
      }
      hashes.add(hash);
    }
    const manifest = JSON.parse(readFileSync(join(refined, 'manifest', 'asset-' + row.short + '.json'), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error(`Manifest mismatch: ${row.short}`);
    results.push({ name: row.name, short: row.short, points, KB: +(bytes / 1024).toFixed(2) });
    console.log(`${row.name}\t${points} points\t${(bytes / 1024).toFixed(2)} KB\t${span[0].toFixed(4)} x ${span[2].toFixed(4)} x ${span[1].toFixed(4)}\tfloor=${min[1].toFixed(4)}`);
  }
  console.log(JSON.stringify({ models: results.length, KB: [Math.min(...results.map(r => r.KB)), Math.max(...results.map(r => r.KB))], points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], uniqueSharedTextures: hashes.size }));
} else throw Error(`Unknown mode: ${mode}`);
