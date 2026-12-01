import { readFileSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const ROOT = join(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = join(SCRATCH, 'oc/runs/nat087');
const REFINE = join(SCRATCH, 'refine');
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const data = readFileSync(file);
  const jsonLength = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + jsonLength).toString().trim()), bin: 28 + jsonLength };
}

function run(command, args, cwd, env = process.env) {
  const result = spawnSync(command, args, { cwd, stdio: 'inherit', env });
  if (result.status !== 0) throw new Error(`${command} failed with status ${result.status}`);
}

const mode = process.argv[2];
if (mode === 'originals') {
  for (const row of rows.filter((_, i) => i % 3 === 0)) {
    const { json } = glb(join(REFINE, 'orig-bld', row.short + '.glb'));
    console.log(JSON.stringify({ name: row.name, nodes: json.nodes.map(n => n.name).filter(Boolean), materials: json.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })) }));
  }
} else if (mode === 'build') {
  const selection = process.argv[3];
  const selected = selection === 'samples' ? rows.filter((_, i) => i % 3 === 0) : rows;
  for (const row of selected) run(process.execPath, ['build.mjs', '--asset', row.id], TOOLS);
} else if (mode === 'render') {
  const selection = process.argv[3];
  const selected = selection === 'forms' ? [rows[1], rows[4], rows[7], rows[10], rows[13], rows[11]] : selection === 'split' ? [rows[2], rows[5], rows[8], rows[11], rows[14], rows[1]] : [rows[0], rows[3], rows[6], rows[9], rows[12], rows[2]];
  const args = ['ev.cjs', join(RUN, 'cmp.png')];
  for (const row of selected) {
    const distance = (Math.max(row.w, row.d) * 1.8 + row.h * 0.1).toFixed(2);
    const target = (row.h * 0.47).toFixed(2);
    args.push(`${row.name} 원본@${distance}@${target}=${join(REFINE, 'orig-bld', row.short + '.glb')}`);
    args.push(`${row.name} 개선@${distance}@${target}=${join(ROOT, basename(row.path))}`);
  }
  run(process.execPath, args, REFINE, { ...process.env, VIEWS: JSON.stringify(selection === 'back' ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]]) });
} else if (mode === 'audit') {
  const summary = [];
  let firstTextureHashes;
  for (const row of rows) {
    const file = join(ROOT, basename(row.path));
    const { data, json, bin } = glb(file);
    const primitives = json.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((sum, p) => sum + json.accessors[p.attributes.POSITION].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const primitive of primitives) {
      const accessor = json.accessors[primitive.attributes.POSITION];
      const view = json.bufferViews[accessor.bufferView];
      for (let i = 0; i < accessor.count; i++) for (let axis = 0; axis < 3; axis++) {
        const value = data.readFloatLE(bin + (view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 12) + axis * 4);
        min[axis] = Math.min(min[axis], value); max[axis] = Math.max(max[axis], value);
      }
    }
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const errors = dimensions.map((v, i) => Math.abs(v - [row.w, row.d, row.h][i]));
    const textureHashes = [];
    const textureDimensions = (json.images || []).map(image => {
      const view = json.bufferViews[image.bufferView];
      const start = bin + view.byteOffset;
      textureHashes.push(createHash('sha256').update(data.subarray(start, start + view.byteLength)).digest('hex'));
      return image.mimeType === 'image/png' ? [data.readUInt32BE(start + 16), data.readUInt32BE(start + 20)] : null;
    });
    firstTextureHashes ??= textureHashes;
    const reusedTextures = JSON.stringify(textureHashes) === JSON.stringify(firstTextureHashes);
    const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const wrappers = readFileSync(join(dirname(fileURLToPath(import.meta.url)), row.short + '.mjs'), 'utf8') === "export { default } from './_family-nat087.mjs';\n";
    const ok = points <= 6000 && statSync(file).size <= 300 * 1024 && (json.textures?.length || 0) <= 4 && textureDimensions.every(d => d && d.every(v => v >= 128 && v <= 256)) && reusedTextures && Math.max(...errors) < 0.00001 && Math.abs(min[1]) < 0.00001 && Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001 && opaque && wrappers;
    const item = { short: row.short, KB: +(data.length / 1024).toFixed(2), points, dimensions: dimensions.map(v => +v.toFixed(4)), floor: min[1], textures: json.textures?.length || 0, textureDimensions, reusedTextures, opaque, ok };
    summary.push(item); console.log(JSON.stringify(item));
  }
  console.log(JSON.stringify({ models: summary.length, KB: [Math.min(...summary.map(s => s.KB)), Math.max(...summary.map(s => s.KB))], points: [Math.min(...summary.map(s => s.points)), Math.max(...summary.map(s => s.points))], allPassed: summary.every(s => s.ok) }));
  if (summary.some(s => !s.ok)) process.exitCode = 1;
} else if (mode === 'colour') {
  const { data, info } = await sharp(join(RUN, 'cmp.png')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  function stats(column, row) {
    let count = 0, saturation = 0;
    for (let y = row * 380; y < row * 380 + 310; y++) for (let x = column * 480; x < (column + 1) * 480; x++) {
      const i = (y * info.width + x) * info.channels, r = data[i], g = data[i + 1], b = data[i + 2];
      const green = g > r * 1.06 && g > b * 1.06 && g - r > 12;
      const purple = b > g * 1.1 && r > g * 1.1;
      if (green || purple) { count++; saturation += (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(r, g, b); }
    }
    return { pixels: count, saturation: saturation / count };
  }
  let ok = true;
  for (let row = 0; row < info.height / 380; row++) {
    const original = stats(0, row), refined = stats(1, row), colourful = refined.saturation >= original.saturation;
    ok &&= colourful;
    console.log(JSON.stringify({ pair: row + 1, originalSaturation: +original.saturation.toFixed(3), refinedSaturation: +refined.saturation.toFixed(3), foliageAreaRatio: +(refined.pixels / original.pixels).toFixed(3), colourful }));
  }
  if (!ok) process.exitCode = 1;
} else throw new Error('Expected originals, build [samples], render [forms|split|back], audit, or colour');
