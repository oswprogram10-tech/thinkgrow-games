// Bundle-local inspection and serial rendering; never writes accepted assets.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = path.join(scratch, 'oc/runs/prp185');
const refine = path.join(scratch, 'refine');
const output = fileURLToPath(new URL('../../../', import.meta.url));
const rows = fs.readFileSync(path.join(run, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, library, name, w, d, h] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h };
});
const accepted = {
  'v96-touring-motorcycle-001-v1': '86ec4f8f6d0dae64087d091d1bd625c6e9fdc885a41a3f52f88c4998a56db712',
  'v96-touring-motorcycle-003-v1': '040613b9cd90ff1e2d73824b9f91270e30cabae830462c5e8be0db3aa4fcef23',
  'v96-touring-motorcycle-002-v1': 'a18cf7a428f6ffda9122596eaad9ed08b03d6ee265e6bfabb4a6d5d96dcc7fc0',
};

function glb(file) {
  const data = fs.readFileSync(file), length = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + length)), binary: 28 + length };
}

function colors(source) {
  const found = [];
  for (const m of source.json.meshes) for (const p of m.primitives) {
    const a = source.json.accessors[p.attributes.COLOR_0];
    if (!a) continue;
    const view = source.json.bufferViews[a.bufferView], count = a.type === 'VEC4' ? 4 : 3;
    for (let i = 0; i < a.count; i++) {
      const start = source.binary + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || count * 4);
      const rgb = [0, 1, 2].map((k) => source.data.readFloatLE(start + k * 4));
      if (!found.some((c) => c.every((v, k) => Math.abs(v - rgb[k]) < 1e-7))) found.push(rgb);
    }
  }
  return found;
}

function audit() {
  let sharedTextures;
  for (const row of rows) {
    const model = glb(path.join(output, path.basename(row.library))), g = model.json;
    const positions = new Set(g.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)));
    const accessors = [...positions].map((i) => g.accessors[i]);
    const points = accessors.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map((k) => Math.min(...accessors.map((a) => a.min[k])));
    const max = [0, 1, 2].map((k) => Math.max(...accessors.map((a) => a.max[k])));
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const catalog = [row.w, row.d, row.h];
    const textures = g.textures?.length || 0, bytes = model.data.length;
    const sha256 = crypto.createHash('sha256').update(model.data).digest('hex');
    const textureHashes = (g.images || []).map((image) => {
      const view = g.bufferViews[image.bufferView], start = model.binary + (view.byteOffset || 0);
      return crypto.createHash('sha256').update(model.data.subarray(start, start + view.byteLength)).digest('hex');
    }).join(',');
    sharedTextures ??= textureHashes;
    if (sharedTextures !== textureHashes) throw Error(row.short + ': shared bundle textures differ');
    if (points > 6000 || bytes > 300000 || textures > 6) throw Error(row.short + ': budget failed');
    if (size.some((v, k) => Math.abs(v - catalog[k]) > 1e-6) || Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) throw Error(row.short + ': dimensions/centering failed');
    if (accepted[row.short] && accepted[row.short] !== sha256) throw Error(row.short + ': accepted asset changed');
    const original = glb(path.join(refine, 'orig-bld', row.short + '.glb'));
    const body = colors(original).find((c) => c[0] > 0.39 && c[0] < 0.71 && c[1] > 0.49 && c[1] < 0.63);
    const paint = g.materials.find((m) => m.name === 'Original body paint').pbrMetallicRoughness.baseColorFactor;
    if (!body || body.some((v, k) => Math.abs(v - paint[k]) > 1e-7)) throw Error(row.short + ': original body color mismatch');
    console.log(JSON.stringify({ short: row.short, KB: +(bytes / 1024).toFixed(1), bytes, points, textures,
      sizeLine: size.map((v) => v.toFixed(4)).join(' x ') + ' (catalog ' + catalog.join(' x ') + '), floor at ' + min[1].toFixed(4),
      originalBodyColor: body, sharedBundleTextures: true, acceptedUnchanged: accepted[row.short] ? true : undefined }));
  }
}

function render(side) {
  const args = ['ev.cjs', path.join(run, 'cmp.png')];
  for (const row of rows) {
    args.push(`${row.name} 원본@3.2@0.52=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@3.2@0.52=${path.join(output, path.basename(row.library))}`);
  }
  const result = spawnSync(process.execPath, args, { cwd: refine, stdio: 'inherit', env: {
    ...process.env, ...(side ? { VIEWS: JSON.stringify([['낮', Math.PI / 2]]) } : {}),
  } });
  if (result.status !== 0) throw Error('Comparison render failed: ' + result.status);
  console.log('Comparison rendered: ' + path.join(run, 'cmp.png'));
}

if (process.argv[2] === 'audit') audit();
else if (process.argv[2] === 'render') render(false);
else if (process.argv[2] === 'side') render(true);
else throw Error('Use audit, render, or side');
