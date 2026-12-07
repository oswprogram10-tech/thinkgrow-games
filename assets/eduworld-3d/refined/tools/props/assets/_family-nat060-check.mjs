// Family-local sequential builder, visual comparison, and binary GLB audit.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const tools = fileURLToPath(new URL('../../', import.meta.url)), refined = path.resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = path.join(scratch, 'oc/runs/nat060');
const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});
const mode = process.argv[2] || 'check';
if (mode === 'build') {
  const subset = process.argv[3] ? process.argv[3].split(',').map(Number) : rows.map((_, i) => i);
  for (const index of subset) {
    const child = spawnSync(process.execPath, ['build.mjs', '--asset', rows[index].id], { cwd: tools, stdio: 'inherit' });
    if (child.status !== 0) process.exit(child.status || 1);
  }
} else if (mode === 'render') {
  const subset = process.argv[3] ? process.argv[3].split(',').map(Number) : [0, 3, 4, 7, 13, 16];
  const args = [path.join(run, 'cmp.png')];
  for (const index of subset) {
    const r = rows[index], label = r.name.split(' · ')[0];
    const dist = Math.max(.87, Math.max(r.w, r.d) * 1.85), look = r.h * .48;
    args.push(`${label} 원본@${dist}@${look}=${path.join(scratch, 'refine/orig-bld', r.short + '.glb')}`);
    args.push(`${label} 개선@${dist}@${look}=${path.join(refined, path.basename(r.library))}`);
  }
  const child = spawnSync(process.execPath, ['ev.cjs', ...args], {
    cwd: path.join(scratch, 'refine'), stdio: 'inherit',
    env: { ...process.env, VIEWS: process.env.NAT060_VIEWS || JSON.stringify([['앞', .55]]) },
  });
  if (child.error) throw child.error;
  process.exit(child.status ?? 1);
} else if (mode === 'check') {
  const summary = [], textureHashes = new Set();
  for (const r of rows) {
    const file = path.join(refined, path.basename(r.library)), b = fs.readFileSync(file);
    if (b.readUInt32LE(0) !== 0x46546c67 || b.readUInt32LE(8) !== b.length) throw Error(`Invalid GLB ${r.short}`);
    const length = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + length).toString()), binary = b.subarray(28 + length);
    const primitives = j.meshes.flatMap(m => m.primitives);
    let points = 0, triangles = 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of primitives) {
      const a = j.accessors[p.attributes.POSITION], v = j.bufferViews[a.bufferView];
      points += a.count; triangles += j.accessors[p.indices].count / 3;
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const n = binary.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + k * 4);
        if (!Number.isFinite(n)) throw Error(`Non-finite vertex ${r.short}`);
        min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
      }
      const ia = j.accessors[p.indices], iv = j.bufferViews[ia.bufferView], edges = new Map();
      const width = ia.componentType === 5125 ? 4 : 2;
      const indexAt = i => width === 4 ? binary.readUInt32LE((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * width) : binary.readUInt16LE((iv.byteOffset || 0) + (ia.byteOffset || 0) + i * width);
      for (let i = 0; i < ia.count; i += 3) {
        const tri = [indexAt(i), indexAt(i + 1), indexAt(i + 2)];
        if (tri.some(n => n >= a.count) || new Set(tri).size !== 3) throw Error(`Invalid triangle ${r.short}`);
        for (let k = 0; k < 3; k++) {
          const start = tri[k], end = tri[(k + 1) % 3], key = `${Math.min(start, end)}:${Math.max(start, end)}`;
          const edge = edges.get(key) || { count: 0, winding: 0 };
          edge.count++; edge.winding += start < end ? 1 : -1; edges.set(key, edge);
        }
      }
      if ([...edges.values()].some(e => e.count !== 2 || e.winding !== 0)) throw Error(`Open or inconsistently wound surface ${r.short}`);
    }
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], target = [r.w, r.d, r.h];
    if (got.some((v, k) => Math.abs(v - target[k]) > 1e-6) || Math.abs(min[1]) > 1e-7 || Math.abs(max[0] + min[0]) > 1e-7 || Math.abs(max[2] + min[2]) > 1e-7) throw Error(`Dimension/centering failure ${r.short}`);
    if (points > 2500 || b.length > 120000 || (j.textures?.length || 0) > 4) throw Error(`Budget failure ${r.short}`);
    if (j.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness.baseColorFactor[3] !== 1 || m.pbrMetallicRoughness.roughnessFactor !== 1)) throw Error(`Material failure ${r.short}`);
    for (const image of j.images || []) {
      const v = j.bufferViews[image.bufferView], img = binary.subarray(v.byteOffset, v.byteOffset + v.byteLength);
      if (img.toString('ascii', 1, 4) !== 'PNG' || img.readUInt32BE(16) !== 128 || img.readUInt32BE(20) !== 128) throw Error(`Texture size failure ${r.short}`);
      textureHashes.add(createHash('sha256').update(img).digest('hex'));
    }
    const entry = fs.readFileSync(path.join(tools, 'props/assets', r.short + '.mjs'), 'utf8');
    if (entry !== "export { default } from './_family-nat060.mjs';\n") throw Error(`Wrong entrypoint ${r.short}`);
    const manifest = JSON.parse(fs.readFileSync(path.join(refined, 'manifest', `asset-${r.short}.json`), 'utf8'));
    if (manifest[r.id]?.file !== path.basename(r.library)) throw Error(`Wrong manifest ${r.short}`);
    const result = { short: r.short, KB: +(b.length / 1024).toFixed(2), points, triangles, dimensions: got.map(v => +v.toFixed(4)), grounded: true, centered: true, closedSurfaces: true, textures: j.textures.length };
    summary.push(result); console.log(JSON.stringify(result));
  }
  if (textureHashes.size !== 1) throw Error('Family textures are not shared identically');
  console.log(JSON.stringify({ models: summary.length, KB: [Math.min(...summary.map(s => s.KB)), Math.max(...summary.map(s => s.KB))], points: [Math.min(...summary.map(s => s.points)), Math.max(...summary.map(s => s.points))], uniqueTextures: textureHashes.size, comparison: path.join(run, 'cmp.png') }));
} else throw Error(`Unknown mode ${mode}`);
