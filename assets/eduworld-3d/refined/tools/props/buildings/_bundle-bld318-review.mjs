import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { basename, join } from 'node:path';
import sharp from 'sharp';

// Only this bundle's original files, refined files, and named comparison are used.
const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld318';
const viewer = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

if (process.argv.includes('--render')) {
  const output = join(run, 'cmp.png');
  const items = rows.flatMap(row => {
    const name = row.name.replace(' · 기본형', '').replace(' · 확장·구조변형', '');
    return [`${name} 원본@11.8@2.29=orig-bld/${row.short}.glb`,
      `${name} 개선@11.8@2.29=${join(refined, basename(row.path))}`];
  });
  execFileSync(process.execPath, ['ev.cjs', output, ...items], { cwd: viewer, stdio: 'inherit' });
  // The supplied viewer puts front/back beside one another. Rearrange its cells
  // so each original/refined view is adjacent, with front then back per model.
  const png = readFileSync(output), { width } = await sharp(png).metadata();
  // ev.html's cells are 360 px images + 18 px Korean caption line boxes. Its viewport
  // uses 380 px per row and consequently has spare pixels below the whole grid.
  const cw = width / 2, ch = 378, height = ch * items.length, patches = [];
  for (let pair = 0; pair < rows.length; pair++) for (let view = 0; view < 2; view++) {
    for (let variant = 0; variant < 2; variant++) {
      patches.push({ input: await sharp(png).extract({ left: view * cw,
        top: (pair * 2 + variant) * ch, width: cw, height: ch }).toBuffer(),
      left: variant * cw, top: (pair * 2 + view) * ch });
    }
  }
  writeFileSync(output, await sharp({ create: { width, height, channels: 3,
    background: '#e6e5d9' } }).composite(patches).png().toBuffer());
  console.log(output);
}

for (const row of rows) {
  const b = readFileSync(join(refined, basename(row.path)));
  const j = JSON.parse(b.toString('utf8', 20, 20 + b.readUInt32LE(12)));
  const positions = j.meshes.flatMap(m => m.primitives).map(p => j.accessors[p.attributes.POSITION]);
  const points = positions.reduce((sum, a) => sum + a.count, 0);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(a => a.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(a => a.max[k])));
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  if (points > 10000 || b.length > 450 * 1024 || j.textures.length > 6 ||
    size.some((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) > .00001) ||
    Math.abs(min[1]) > .00001 || Math.abs(min[0] + max[0]) > .00001 || Math.abs(min[2] + max[2]) > .00001) {
    throw Error(`Budget or bounds failed: ${row.short}`);
  }
  console.log(`${row.short}: ${(b.length / 1024).toFixed(2)} KB; ${points} points; ${j.textures.length} textures; ` +
    `${size.map(v => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}`);
}
