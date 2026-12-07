// Sequential bundle-only runner; no builds or renders overlap.
import { spawnSync } from 'node:child_process';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { rows, audit, RUN, REFINE, OUTPUT } from './_bundle-prp114-audit.mjs';
import { glb } from './_bundle-prp114-audit.mjs';
import { ORIGINALS } from './_bundle-prp114-originals.mjs';
import sharp from 'sharp';

const tools = fileURLToPath(new URL('../../', import.meta.url));
function run(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error('Command failed: node ' + args.join(' '));
}
const mode = process.argv[2];
if (mode === 'build') for (const row of rows()) run(['build.mjs', '--asset', row.id], tools);
if (mode === 'render' || mode === 'front' || mode === 'detail' || mode === 'inspect') {
  const distance = mode === 'detail' || mode === 'inspect' ? 2.0 : 2.4;
  const selected = mode === 'inspect' ? rows().filter(row => row.short === process.argv[3]) : rows();
  if (!selected.length) throw Error('No bundle model selected');
  const args = selected.flatMap(row => [
    `${row.name} 원본@${distance}@0.4=orig-bld/${row.short}.glb`,
    `${row.name} 개선@${distance}@0.4=${join(OUTPUT, basename(row.path))}`,
  ]);
  run(['ev.cjs', join(RUN, 'cmp.png'), ...args], REFINE,
    mode === 'front' ? { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) } : process.env);
}
if (mode === 'colors') for (const row of rows()) {
  const g = glb(join(OUTPUT, basename(row.path))), p = ORIGINALS[row.short];
  const originals = { 0: p.main, 1: p.frame, 2: p.ivory, 7: p.wood };
  for (const [index, expected] of Object.entries(originals)) {
    if (!expected) continue;
    const m = g.json.materials[+index], texture = g.json.textures[m.pbrMetallicRoughness.baseColorTexture.index];
    const img = g.json.images[texture.source], view = g.json.bufferViews[img.bufferView];
    const { data, info } = await sharp(g.binary.subarray(view.byteOffset, view.byteOffset + view.byteLength)).raw().toBuffer({ resolveWithObject: true });
    const mean = [0, 0, 0];
    for (let i = 0; i < data.length; i += info.channels) for (let k = 0; k < 3; k++) {
      const v = data[i + k] / 255;
      mean[k] += (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4) * 255;
    }
    const sampled = mean.map(v => +(v / info.width / info.height).toFixed(2));
    const pass = sampled.every((v, k) => Math.abs(v - expected[k]) < 4);
    console.log(JSON.stringify({ short: row.short, material: m.name, original: expected, meanLinearRGB255: sampled, pass }));
    if (!pass) process.exitCode = 1;
  }
}
if (mode === 'check' || mode === 'build') for (const row of rows()) {
  const result = audit(join(OUTPUT, basename(row.path)));
  const correctSize = [row.w, row.d, row.h].every((v, k) => Math.abs(v - result.size[k]) < 0.00003);
  const centered = Math.abs(result.min[0] + result.max[0]) < 0.00002 && Math.abs(result.min[2] + result.max[2]) < 0.00002;
  const pass = result.bytes <= 300000 && result.points <= 6000 && result.textures <= 6 && correctSize && centered && Math.abs(result.min[1]) < 0.00001;
  console.log(JSON.stringify({ short: row.short, ...result, pass }));
  if (!pass) process.exitCode = 1;
}
