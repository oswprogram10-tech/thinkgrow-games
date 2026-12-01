// Family-local build / comparison / binary checks. Run from refined/tools.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat105`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const mode = process.argv[2] || 'check';
const pick = process.argv.slice(3);
const selected = pick.length ? rows.filter(r => pick.some(p => r.short.includes(p))) : rows;

if (mode === 'build') {
  for (const row of selected) execFileSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
} else if (mode === 'render') {
  const models = pick.length ? selected.slice(0, 6) : rows.filter((_, i) => [0, 2, 4, 6, 8, 9].includes(i));
  const items = models.flatMap(row => {
    const camera = `@${Math.max(10.5, row.h * 2.05).toFixed(3)}@${(row.h * 0.48).toFixed(3)}`;
    return [
      `${row.name} 원본${camera}=${SCRATCH}/refine/orig-bld/${row.short}.glb`,
      `${row.name} 개선${camera}=${REFINED}/${basename(row.path)}`,
    ];
  });
  execFileSync(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...items], {
    cwd: `${SCRATCH}/refine`, stdio: 'inherit',
    env: { ...process.env, VIEWS: process.env.VIEWS || JSON.stringify([['앞', 0.55]]) },
  });
  console.log(`Final comparison: ${RUN}/cmp.png`);
} else if (mode === 'check' || mode === 'originals') {
  const stats = [], hashes = new Set();
  for (const row of selected) {
    const path = mode === 'originals' ? `${SCRATCH}/refine/orig-bld/${row.short}.glb` : `${REFINED}/${basename(row.path)}`;
    const data = readFileSync(path);
    if (data.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not a GLB: ${path}`);
    const jsonLength = data.readUInt32LE(12);
    const gltf = JSON.parse(data.subarray(20, 20 + jsonLength).toString('utf8'));
    const bin = data.subarray(20 + jsonLength + 8);
    const accessors = new Set(gltf.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const points = [...accessors].reduce((sum, i) => sum + gltf.accessors[i].count, 0);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (const i of accessors) {
      const a = gltf.accessors[i], view = gltf.bufferViews[a.bufferView];
      for (let v = 0; v < a.count; v++) for (let k = 0; k < 3; k++) {
        const n = bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + v * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(n)) throw new Error(`Non-finite vertex: ${row.short}`);
        lo[k] = Math.min(lo[k], n); hi[k] = Math.max(hi[k], n);
      }
    }
    const dimensions = hi.map((v, k) => v - lo[k]);
    const kb = data.length / 1024;
    const images = [];
    for (const image of gltf.images || []) {
      const view = gltf.bufferViews[image.bufferView];
      const bytes = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(bytes).metadata();
      hashes.add(createHash('sha256').update(bytes).digest('hex'));
      images.push({ width: meta.width, height: meta.height, alpha: meta.hasAlpha });
    }
    if (mode === 'check') {
      const expected = [row.w, row.h, row.d];
      if (dimensions.some((v, k) => Math.abs(v - expected[k]) > 0.000002)) throw new Error(`Catalog size mismatch: ${row.short}`);
      if (Math.abs(lo[1]) > 0.000001 || [0, 2].some(k => Math.abs(lo[k] + hi[k]) > 0.000001)) throw new Error(`Floor / center mismatch: ${row.short}`);
      if (points > 6000 || data.length > 300 * 1024) throw new Error(`Over budget: ${row.short}`);
      if (images.length > 4 || images.some(i => i.alpha || i.width < 128 || i.width > 256 || i.height < 128 || i.height > 256)) throw new Error(`Texture budget / opacity error: ${row.short}`);
      if (gltf.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error(`Transparent material: ${row.short}`);
      const wrapper = readFileSync(resolve(TOOLS, 'props/assets', `${row.short}.mjs`), 'utf8');
      if (wrapper !== "export { default } from './_family-nat105.mjs';\n") throw new Error(`Unexpected wrapper: ${row.short}`);
      const manifest = JSON.parse(readFileSync(resolve(REFINED, 'manifest', `asset-${row.short}.json`), 'utf8'));
      if (manifest[row.id]?.file !== basename(row.path)) throw new Error(`Manifest mismatch: ${row.short}`);
    }
    stats.push({ name: row.name, kb, points });
    console.log(`${row.name}: ${kb.toFixed(1)} KB; ${points} points; ${dimensions[0].toFixed(4)} x ${dimensions[2].toFixed(4)} x ${dimensions[1].toFixed(4)}; floor ${lo[1].toFixed(6)}; ${images.length} opaque textures`);
    if (mode === 'originals') console.log(JSON.stringify(gltf.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor }))));
  }
  console.log(`RANGE ${Math.min(...stats.map(s => s.kb)).toFixed(1)}–${Math.max(...stats.map(s => s.kb)).toFixed(1)} KB; ${Math.min(...stats.map(s => s.points))}–${Math.max(...stats.map(s => s.points))} points; ${hashes.size} unique texture images across family.`);
} else {
  throw new Error(`Unknown mode: ${mode}`);
}
