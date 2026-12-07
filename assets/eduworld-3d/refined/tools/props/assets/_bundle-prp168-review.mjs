import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { glb, rows, originalModel, bounds, RUN, ORIGINALS, REFINED } from './_bundle-prp168-source.mjs';

const refineDir = ORIGINALS.slice(0, ORIGINALS.lastIndexOf('/'));
const tools = `${REFINED}/tools`;
const execute = (file, args, cwd, env = process.env) => {
  const result = spawnSync(process.execPath, [file, ...args], { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`${file} failed: ${result.status}`);
};

if (process.argv.includes('--build')) {
  for (const row of rows()) execute('build.mjs', ['--asset', row.id], tools);
}

if (process.argv.includes('--render')) {
  const close = process.argv.includes('--close'), both = process.argv.includes('--both');
  const views = both ? [['앞', 0.55], ['뒤', Math.PI + 0.7]] : [['뒤', Math.PI + 0.7]];
  const args = [`${RUN}/cmp.png`];
  for (const row of rows()) {
    const dist = close ? (row.short.includes('glider') ? 8.3 : 6.6) : 12.6;
    const label = `${row.short.includes('glider') ? '글라이더' : '프로펠러 비행기'} ${row.short.match(/-(\d{3})-v1$/)[1]}`;
    args.push(`${label} 원본@${dist}@0.63=${ORIGINALS}/${row.short}.glb`);
    args.push(`${label} 개선@${dist}@0.63=${REFINED}/${row.path.split('/').pop()}`);
  }
  execute('ev.cjs', args, refineDir, { ...process.env, VIEWS: JSON.stringify(views) });
  if (both) {
    // ev renders each asset's front/back together. Reorder its cells so the original
    // and refined versions are adjacent for BOTH views of all six catalog entries.
    const png = readFileSync(`${RUN}/cmp.png`), width = 480, height = 380, layers = [];
    for (let model = 0; model < rows().length; model++) for (let view = 0; view < 2; view++) for (let improved = 0; improved < 2; improved++) {
      const cell = await sharp(png).extract({ left: view * width, top: (model * 2 + improved) * height, width, height }).toBuffer();
      layers.push({ input: cell, left: improved * width, top: (model * 2 + view) * height });
    }
    const paired = await sharp({ create: { width: width * 2, height: height * rows().length * 2, channels: 3, background: '#e6e5d9' } }).composite(layers).png().toBuffer();
    writeFileSync(`${RUN}/cmp.png`, paired);
  }
  console.log(`Comparison: ${RUN}/cmp.png`);
}

const sharedHashes = new Map();
for (const row of rows()) {
  const file = `${REFINED}/${row.path.split('/').pop()}`, output = glb(file), { json, accessor, binary } = output;
  const positions = [...new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
  const points = positions.reduce((sum, index) => sum + json.accessors[index].count, 0);
  const b = bounds(positions.flatMap(index => accessor(index))), size = b.min.map((v, k) => b.max[k] - v);
  const wanted = [row.w, row.h, row.d], errors = size.map((v, k) => Math.abs(v - wanted[k]));
  if (points > 10000 || output.bytes > 450 * 1024 || (json.textures || []).length > 6) throw new Error(`Hard budget failure ${row.short}`);
  if (Math.max(...errors) > 0.000001 || Math.abs(b.min[1]) > 0.000001 || Math.abs(b.min[0] + b.max[0]) > 0.000001 || Math.abs(b.min[2] + b.max[2]) > 0.000001) throw new Error(`Exact envelope failure ${row.short}: ${JSON.stringify(b)}`);
  for (const p of json.meshes.flatMap(m => m.primitives)) {
    for (const attribute of Object.values(p.attributes)) if (accessor(attribute).some(n => !Number.isFinite(n))) throw new Error(`Non-finite geometry ${row.short}`);
    const count = json.accessors[p.attributes.POSITION].count;
    if (accessor(p.indices).some(index => index < 0 || index >= count)) throw new Error(`Invalid triangle ${row.short}`);
  }
  const textureHashes = [];
  for (const [imageIndex, image] of (json.images || []).entries()) {
    const v = json.bufferViews[image.bufferView], bytes = binary.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
    const { width, height } = await sharp(bytes).metadata();
    if (width > 512 || height > 512) throw new Error(`Texture dimensions ${row.short}: ${width}x${height}`);
    if (imageIndex < 4) {
      const { data, info } = await sharp(bytes).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      for (let i = 0; i < data.length; i += info.channels) if (Math.max(data[i], data[i + 1], data[i + 2]) - Math.min(data[i], data[i + 1], data[i + 2]) > 1) throw new Error(`Surface texture introduces a hue bias: ${row.short}, image ${imageIndex}`);
    }
    textureHashes.push(createHash('sha256').update(bytes).digest('hex'));
  }
  if (sharedHashes.size) {
    const first = sharedHashes.values().next().value;
    if (textureHashes.some((hash, i) => hash !== first[i])) throw new Error(`Textures are not shared: ${row.short}`);
  }
  sharedHashes.set(row.short, textureHashes);
  const original = originalModel(row);
  const whiteLinear = ((246 / 255 + 0.055) / 1.055) ** 2.4;
  for (const [material, expected] of [[0, original.groups[0][0].color], [1, original.groups[0][1].color]]) {
    const actual = json.materials[material].pbrMetallicRoughness.baseColorFactor;
    if (expected.some((n, k) => Math.abs(n - actual[k] * whiteLinear) > 0.000001)) throw new Error(`Original material colour mismatch: ${row.short}`);
  }
  console.log(`${row.short}\t${(output.bytes / 1024).toFixed(1)} KB (${output.bytes} bytes)\t${points} points\t${json.textures.length} textures\t${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${b.min[1].toFixed(4)}\tPASS`);
}
console.log('PASS: exact catalog bounds, centred X/Z, floor Y=0, all three hard budgets, shared textures, and source body/ivory colours.');
