import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { basename } from 'node:path';
import { SCRATCH, readGlb, source, bounds } from './_bundle-prp105-source.mjs';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const RUN = `${SCRATCH}/oc/runs/prp105`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function audit() {
  const shared = new Map();
  for (const row of rows) {
    const original = source(row.short), file = `${ROOT}${basename(row.path)}`, glb = readGlb(file), j = glb.json;
    const points = j.meshes.flatMap(m => m.primitives).reduce((n, p) => n + j.accessors[p.attributes.POSITION].count, 0);
    const b = bounds(glb.primitives.flatMap(p => p.positions)), got = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]];
    const exact = [row.w, row.d, row.h].every((v, k) => Math.abs(v - got[k]) < 0.000001);
    const centered = Math.abs(b.min[0] + b.max[0]) < 0.000001 && Math.abs(b.min[2] + b.max[2]) < 0.000001;
    const floor = Math.abs(b.min[1]) < 0.000001;
    const textures = j.textures?.length || 0;
    const sameColors = original.colors.every((color, i) => {
      const factor = j.materials.find(m => m.name === `Original part colour ${i + 1}`)?.pbrMetallicRoughness?.baseColorFactor;
      return factor && color.every((v, k) => Math.abs(v - factor[k]) < 0.000001);
    });
    const bytes = readFileSync(file), length = bytes.readUInt32LE(12), bin = bytes.subarray(28 + length);
    for (let i = 0; i < (j.images?.length || 0); i++) {
      const v = j.bufferViews[j.images[i].bufferView], digest = hash(bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength));
      if (shared.has(i) && shared.get(i) !== digest) throw Error(`Texture ${i} differs across bundle`);
      shared.set(i, digest);
    }
    const pass = points <= 6000 && glb.bytes <= 300000 && textures <= 6 && exact && centered && floor && sameColors;
    console.log(`${pass ? 'PASS' : 'FAIL'} ${row.short}: ${(glb.bytes / 1024).toFixed(1)} KB (${glb.bytes} bytes), ${points} points, ${textures} textures; ${got.map(v => v.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${b.min[1].toFixed(4)}; source colours ${sameColors ? 'exact' : 'MISMATCH'}`);
    if (!pass) throw Error(`Asset failed limits or placement: ${row.short}`);
  }
  console.log(`All six models pass; ${shared.size} texture images are identical across the bundle.`);
}

function render() {
  const args = [`${RUN}/cmp.png`];
  for (const row of rows) {
    const dist = process.argv[2] === 'render-detail' ? (row.short.includes('garland') ? 4.2 : 3.3) : 5.7;
    args.push(`${row.name} 원본@${dist}@0.46=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@${dist}@0.46=${ROOT}${basename(row.path)}`);
  }
  // One view per entry puts all six originals directly beside their refined versions.
  const views = process.argv[2] === 'render-back' ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]];
  const r = spawnSync(process.execPath, ['ev.cjs', ...args], {
    cwd: `${SCRATCH}/refine`, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify(views) },
  });
  if (r.status !== 0) throw Error(`Comparison render failed (${r.status})`);
  console.log(`${RUN}/cmp.png`);
}

if (process.argv[2]?.startsWith('render')) render(); else audit();
