// Run the supplied game-light renderer once, then pair matching original/refined
// views into columns. Only this bundle's requested cmp.png is written.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { rows, ROOT, REFINED } from './_bundle-bld069-source.mjs';

const out = `${ROOT}/oc/runs/bld069/cmp.png`;
const items = rows().flatMap((row) => {
  const label = row.name.replace(' · 기본형', '').replace(' · 확장·구조변형', '');
  return [`${label} 원본@11.9@2.29=orig-bld/${row.short}.glb`, `${label} 개선@11.9@2.29=${REFINED}/ew3d-${row.short}.glb`];
});
const result = spawnSync(process.execPath, ['ev.cjs', out, ...items], { cwd: `${ROOT}/refine`, stdio: 'inherit' });
if (result.status !== 0) throw Error(`Comparison renderer exited ${result.status}`);
const rendered = readFileSync(out), tiles = [];
for (let model = 0; model < 4; model++) for (let view = 0; view < 2; view++) for (let improved = 0; improved < 2; improved++) {
  const tile = await sharp(rendered).extract({ left: view * 480, top: (model * 2 + improved) * 380, width: 480, height: 380 }).png().toBuffer();
  tiles.push({ input: tile, left: improved * 480, top: (model * 2 + view) * 380 });
}
await sharp({ create: { width: 960, height: 3040, channels: 3, background: '#e6e5d9' } }).composite(tiles).png().toFile(out);
console.log(`Final originals/refined, front/back: ${out}`);
