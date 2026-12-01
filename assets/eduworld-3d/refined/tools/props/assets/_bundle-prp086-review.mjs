import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { ORIGINALS } from './_bundle-prp086-materials.mjs';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/prp086`, viewer = `${scratch}/refine`;
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length)), bin = data.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5126: 4 }[a.componentType];
    const start = (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => {
      const o = start + i * (view.byteStride || size * n) + k * size;
      const value = size === 4 ? bin.readFloatLE(o) : size === 2 ? bin.readUInt16LE(o) : bin[o];
      return a.normalized ? value / (size === 1 ? 255 : 65535) : value;
    }));
  }
  return { json, bin, data, accessor };
}

function audit() {
  const hashes = [];
  for (const row of rows) {
    const source = glb(`${viewer}/orig-bld/${row.short}.glb`);
    const model = glb(resolve(refined, basename(row.path))), j = model.json;
    const primitives = j.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((sum, p) => sum + j.accessors[p.attributes.POSITION].count, 0);
    const positions = primitives.flatMap(p => model.accessor(p.attributes.POSITION));
    const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k])));
    const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
    const dims = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const wanted = [row.w, row.d, row.h];
    if (dims.some((v, k) => Math.abs(v - wanted[k]) > .000002) || Math.abs(min[1]) > .000001 ||
      Math.abs(min[0] + max[0]) > .000002 || Math.abs(min[2] + max[2]) > .000002) {
      throw new Error(`${row.short}: wrong exact dimensions, centre or floor: ${JSON.stringify({ min, max, dims })}`);
    }
    if (points > 6000 || model.data.length > 300000 || (j.textures?.length || 0) > 6) {
      throw new Error(`${row.short}: over budget (${points}, ${model.data.length} bytes, ${j.textures?.length} textures)`);
    }
    const colors = source.json.meshes.flatMap(m => m.primitives).flatMap(p => source.accessor(p.attributes.COLOR_0));
    for (const part of ['wood', 'ivory', 'door', 'handle']) {
      if (!colors.some(c => ORIGINALS[row.short][part].every((v, k) => Math.abs(c[k] - v) < .000001))) {
        throw new Error(`${row.short}: ${part} does not match this original's colour data`);
      }
    }
    const mapHashes = j.images.map(image => {
      const view = j.bufferViews[image.bufferView];
      return createHash('sha256').update(model.bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).digest('hex');
    });
    hashes.push(mapHashes);
    console.log(`${row.short}: ${(model.data.length / 1024).toFixed(1)} KB (${model.data.length} bytes), ${points} points, ${j.textures.length} textures`);
    console.log(`  ${dims[0].toFixed(3)} x ${dims[1].toFixed(3)} x ${dims[2].toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(3)}; exact bounds ${dims.map(v => v.toFixed(7)).join(' x ')}`);
  }
  if (hashes.some(h => h.some((hash, i) => hash !== hashes[0][i]))) throw new Error('Bundle texture payloads differ');
  console.log('All original colour samples verified; all four texture payloads reused byte-for-byte.');
}

async function render() {
  const output = `${run}/cmp.png`;
  const items = rows.flatMap(row => [
    `${row.name} 원본@3.6@0.85=orig-bld/${row.short}.glb`,
    `${row.name} 개선@3.6@0.85=${resolve(refined, basename(row.path))}`,
  ]);
  execFileSync(process.execPath, ['ev.cjs', output, ...items], { cwd: viewer, stdio: 'inherit' });
  // The viewer emits source front/back followed by refined front/back. Reorder
  // its unaltered pixels into adjacent source/refined pairs for both directions.
  const image = readFileSync(output), { data, info } = await sharp(image).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  // The viewport has spare pixels below the grid. Locate its black HTML
  // captions to measure the real cell height, including Korean font metrics.
  const bands = [];
  for (let y = 0; y < info.height; y++) {
    let ink = 0;
    for (let x = 0; x < info.width; x++) {
      const i = (y * info.width + x) * 3;
      if (data[i] < 48 && data[i + 1] < 48 && data[i + 2] < 48) ink++;
    }
    if (ink <= 20) continue;
    if (!bands.length || y - bands.at(-1)[1] > 3) bands.push([y, y]);
    else bands.at(-1)[1] = y;
  }
  if (bands.length !== rows.length * 2) throw new Error(`Unexpected viewer caption count: ${bands.length}`);
  const width = info.width, tileW = width / 2;
  const tileH = Math.round((bands.at(-1)[0] - bands[0][0]) / (bands.length - 1));
  const height = tileH * rows.length * 2, overlays = [];
  for (let i = 0; i < rows.length; i++) {
    for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
      const input = await sharp(image).extract({ left: view * tileW, top: (i * 2 + version) * tileH, width: tileW, height: tileH }).toBuffer();
      overlays.push({ input, left: version * tileW, top: (i * 2 + view) * tileH });
    }
  }
  await sharp({ create: { width, height, channels: 3, background: '#e6e5d9' } }).composite(overlays).png().toFile(output);
  console.log(`Comparison: ${output}`);
}

if (process.argv[2] === 'render') await render();
else audit();
