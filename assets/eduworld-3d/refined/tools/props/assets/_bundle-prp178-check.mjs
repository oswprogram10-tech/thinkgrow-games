// Bundle-only verification and comparison layout. Never reads or writes another worker's outputs.
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { assetRow } from '../../build.mjs';
import { original, readGlb } from './_bundle-prp178-source.mjs';

const SHORTS = ['field-medical-trailer-001', 'field-medical-trailer-003', 'field-medical-trailer-002',
  'mobile-clinic-bus-001', 'mobile-clinic-bus-003', 'mobile-clinic-bus-002'].map(s => 'v96-' + s + '-v1');
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const CMP = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp178/cmp.png';

async function audit() {
  for (const short of SHORTS) {
    const row = assetRow('model:ew3d-' + short), source = original(row);
    const { json, data, accessor } = readGlb(resolve(REFINED, basename(row.path)));
    const positions = json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION));
    const points = positions.reduce((sum, i) => sum + json.accessors[i].count, 0);
    const bounds = positions.map(i => json.accessors[i]);
    const min = [0, 1, 2].map(k => Math.min(...bounds.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...bounds.map(a => a.max[k])));
    const size = min.map((v, k) => max[k] - v), target = [row.w, row.h, row.d];
    if (points > 6000 || data.length > 300000 || json.textures.length > 6) throw Error(short + ': hard budget exceeded');
    if (size.some((v, k) => Math.abs(v - target[k]) > 0.000002) || Math.abs(min[1]) > 0.000002 ||
      Math.abs(min[0] + max[0]) > 0.000002 || Math.abs(min[2] + max[2]) > 0.000002) throw Error(short + ': size or centering differs');
    const colors = json.materials.map(m => m.pbrMetallicRoughness.baseColorFactor);
    for (const p of source.components) {
      if (!colors.some(c => c.every((v, i) => Math.abs(v - p.color[i]) < 0.000001))) throw Error(short + ': missing original colour ' + p.color);
    }
    for (const image of json.images) {
      const view = json.bufferViews[image.bufferView], jsonLength = data.readUInt32LE(12);
      const bytes = data.subarray(28 + jsonLength + (view.byteOffset || 0), 28 + jsonLength + (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(bytes).metadata();
      if (meta.width > 512 || meta.height > 512) throw Error(short + ': oversized texture');
    }
    if (json.materials.some(m => m.alphaMode === 'BLEND')) throw Error(short + ': transparent material');
    for (const i of positions) if (accessor(i).some(p => p.some(v => !Number.isFinite(v)))) throw Error(short + ': invalid geometry');
    console.log(`${short}\t${(data.length / 1024).toFixed(1)} KB (${data.length} bytes)\t${points} points\t${json.textures.length} textures\t${size[0].toFixed(3)} x ${size[2].toFixed(3)} x ${size[1].toFixed(3)}, floor ${min[1].toFixed(3)}, centered; original colours exact`);
  }
}

async function pairColumns() {
  // ev.cjs draws each asset's two views together. Arrange them into original/refined columns.
  const input = readFileSync(CMP), meta = await sharp(input).metadata();
  const cellW = meta.width / 2, cellH = 380;
  if (meta.width !== 960 || meta.height !== SHORTS.length * cellH * 2) throw Error('Unexpected comparison layout');
  const cells = [];
  for (let model = 0; model < SHORTS.length; model++) for (let view = 0; view < 2; view++) for (let refined = 0; refined < 2; refined++) {
    const crop = await sharp(input).extract({ left: view * cellW, top: (model * 2 + refined) * cellH, width: cellW, height: cellH }).toBuffer();
    cells.push({ input: crop, left: refined * cellW, top: (model * 2 + view) * cellH });
  }
  const output = await sharp({ create: { width: meta.width, height: meta.height, channels: 3, background: '#e6e5d9' } }).composite(cells).png().toBuffer();
  writeFileSync(CMP, output);
  console.log('Comparison: originals left, refinements right; each model front then back. ' + CMP);
}

if (process.argv[2] === '--pair-columns') await pairColumns();
else await audit();
