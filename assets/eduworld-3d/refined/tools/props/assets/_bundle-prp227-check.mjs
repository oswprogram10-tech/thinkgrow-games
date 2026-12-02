import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join, basename } from 'node:path';
import { ROOT, readGlb, original, components, bounds } from './_bundle-prp227-source.mjs';
import { neutral } from './_bundle-prp227-textures.mjs';
import sharp from 'sharp';
const tools = fileURLToPath(new URL('../..', import.meta.url)), refined = join(tools, '..');
const rows = readFileSync(`${ROOT}/oc/runs/prp227/list.tsv`, 'utf8').trim().split('\n').map(line => { const [id, short, path, name, w, d, h] = line.split('\t'); return { id, short, path, name, w: +w, d: +d, h: +h }; });
const command = process.argv[2] || 'check';
function run(args, cwd, env = {}) { const r = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env: { ...process.env, ...env } }); if (r.status !== 0) throw new Error(`${args[0]} exited ${r.status}`); }
if (command === 'build') for (const row of rows) run(['build.mjs', '--asset', row.id], tools);
else if (command === 'render' || command === 'render-back') {
  const output = `${ROOT}/oc/runs/prp227/cmp.png`, args = ['ev.cjs', output];
  for (const row of rows) args.push(`${row.name} 원본@3.4@0.81=orig-bld/${row.short}.glb`, `${row.name} 개선@3.4@0.81=${join(refined, basename(row.path))}`);
  run(args, `${ROOT}/refine`, { VIEWS: JSON.stringify([[command === 'render-back' ? '뒤' : '앞', command === 'render-back' ? Math.PI + 0.7 : 0.55]]) }); console.log(output);
} else if (command === 'audit') {
  const { default: make } = await import('./_bundle-prp227.mjs'), { reset, allParts } = await import('../../kit.mjs');
  for (const row of rows) {
    reset(); await make(row);
    const model = original(row.short), cs = components(model), ratios = [row.w / model.bounds.size[0], row.h / model.bounds.size[1], row.d / model.bounds.size[2]];
    let maxError = 0;
    for (const [i, c] of cs.entries()) {
      const made = allParts().filter(p => p.sourceComponent === i);
      if (!made.length) throw new Error(`Source component ${i} lost in ${row.short}`);
      const got = bounds(made.flatMap(p => p.positions));
      for (const side of ['min', 'max']) for (let k = 0; k < 3; k++) {
        const expected = (c.box[side][k] - (k === 1 ? model.bounds.min[1] : model.bounds.center[k])) * ratios[k];
        maxError = Math.max(maxError, Math.abs(expected - got[side][k]));
      }
    }
    if (maxError > 0.000001) throw new Error(`Original component bounds changed: ${row.short}: ${maxError}`);
    console.log(`${row.short}: all ${cs.length} original connected components retained; greatest part-bound error ${maxError.toFixed(9)} m`);
  }
} else {
  for (const row of rows) {
    const file = join(refined, basename(row.path)), model = readGlb(file), g = model.gltf;
    const points = g.meshes.reduce((n, m) => n + m.primitives.reduce((s, p) => s + g.accessors[p.attributes.POSITION].count, 0), 0), textures = g.textures?.length || 0, b = model.bounds;
    const sizes = [b.size[0], b.size[2], b.size[1]], expected = [row.w, row.d, row.h], error = Math.max(...sizes.map((v, i) => Math.abs(v - expected[i])), Math.abs(b.min[1]), Math.abs(b.center[0]), Math.abs(b.center[2]));
    const source = original(row.short), oldColors = new Set(components(source).map(p => p.color.map(v => v.toFixed(5)).join(','))), represented = new Set(g.materials.map(m => { const t = m.pbrMetallicRoughness.baseColorTexture?.index, c = m.pbrMetallicRoughness.baseColorFactor.slice(0, 3); return c.map((v, i) => (t !== undefined && (t < 3 || t === 4) ? v * neutral[i] : v).toFixed(5)).join(','); }));
    console.log(`${row.short}: ${(model.bytes / 1024).toFixed(1)} KB (${model.bytes} bytes), ${points} points, ${textures} textures | ${sizes.map(v => v.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor ${b.min[1].toFixed(6)}, centre x/z ${b.center[0].toFixed(6)}/${b.center[2].toFixed(6)}, max size error ${error.toFixed(7)} | ${oldColors.size} source colours`);
    if (points > 6000 || model.bytes > 300000 || textures > 6 || error > 0.00001) throw new Error(`Budget or exact bounds failed: ${row.short}`);
    for (const color of oldColors) if (!represented.has(color)) throw new Error(`Original colour missing: ${row.short}: ${color}`);
    const dims = [];
    for (const image of g.images || []) { const v = g.bufferViews[image.bufferView], m = await sharp(model.binary.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength)).metadata(); if (m.width > 512 || m.height > 512) throw new Error('Texture over 512 px'); dims.push(`${m.width}x${m.height}`); }
    console.log(`  textures ${dims.join(', ')}; all original main colours retained`);
  }
}
