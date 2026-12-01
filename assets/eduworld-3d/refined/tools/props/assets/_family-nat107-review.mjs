// Local, serial build/render and budget checks for this family only.
import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = join(ROOT, 'oc/runs/nat107');
const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = join(TOOLS, '..');
const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
let referenceTextures;

function run(command, args, options = {}) {
  const result = spawnSync(command, args, { cwd: TOOLS, stdio: 'inherit', ...options });
  if (result.status !== 0) throw new Error(`${command} exited ${result.status}: ${result.error || ''}`);
}

function parse(file) {
  const bytes = readFileSync(file);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not GLB: ${file}`);
  const jsonLength = bytes.readUInt32LE(12);
  return { bytes, json: JSON.parse(bytes.subarray(20, 20 + jsonLength).toString()), binary: bytes.subarray(28 + jsonLength) };
}

async function inspect(row, original) {
  const file = original ? join(ROOT, 'refine/orig-bld', `${row.short}.glb`) : join(REFINED, basename(row.path));
  const { bytes, json, binary } = parse(file);
  const positions = json.meshes.flatMap(mesh => mesh.primitives.map(primitive => json.accessors[primitive.attributes.POSITION]));
  const points = positions.reduce((sum, accessor) => sum + accessor.count, 0);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const accessor of positions) {
    if (accessor.componentType !== 5126) throw new Error('Expected float POSITION');
    const view = json.bufferViews[accessor.bufferView];
    for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
      const value = binary.readFloatLE((view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
      if (!Number.isFinite(value)) throw new Error('Non-finite vertex');
      min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
    }
  }
  const textureSizes = [];
  const textureHashes = [];
  for (const image of json.images || []) {
    const view = json.bufferViews[image.bufferView];
    const imageBytes = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const metadata = await sharp(imageBytes).metadata();
    textureHashes.push(createHash('sha256').update(imageBytes).digest('hex'));
    textureSizes.push([metadata.width, metadata.height, metadata.channels]);
  }
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const wanted = [row.w, row.d, row.h];
  const centered = Math.max(Math.abs(min[0] + max[0]), Math.abs(min[2] + max[2])) < 0.00001;
  const exact = size.every((value, k) => Math.abs(value - wanted[k]) < 0.00001) && Math.abs(min[1]) < 0.00001 && centered;
  const opaque = json.materials.every(material => !material.alphaMode || material.alphaMode === 'OPAQUE');
  const matte = json.materials.every(material => material.pbrMetallicRoughness?.roughnessFactor === 1 && material.pbrMetallicRoughness?.metallicFactor === 0);
  const budget = points <= 6000 && bytes.length <= 300 * 1024 && textureSizes.length <= 4 && textureSizes.every(([w, h, channels]) => w >= 128 && h >= 128 && w <= 256 && h <= 256 && channels === 3);
  const entry = { short: row.short, KB: +(bytes.length / 1024).toFixed(2), points, size: size.map(value => +value.toFixed(5)), floor: min[1], centered, textureSizes, opaque, exact, budget };
  if (original) entry.colours = json.materials.map(material => ({ name: material.name, colour: material.pbrMetallicRoughness?.baseColorFactor }));
  console.log(JSON.stringify(entry));
  if (!original) {
    if (!exact || !budget || !opaque || !matte) throw new Error(`Validation failed: ${row.short}`);
    const module = readFileSync(join(TOOLS, 'props/assets', `${row.short}.mjs`), 'utf8');
    if (module !== "export { default } from './_family-nat107.mjs';\n") throw new Error(`Re-export mismatch: ${row.short}`);
    if (json.asset.extras?.refines !== row.id) throw new Error(`Wrong generated asset: ${row.short}`);
    const manifest = JSON.parse(readFileSync(join(REFINED, 'manifest', `asset-${row.short}.json`), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw new Error(`Manifest mismatch: ${row.short}`);
    referenceTextures ??= textureHashes;
    if (JSON.stringify(referenceTextures) !== JSON.stringify(textureHashes)) throw new Error(`Textures not shared: ${row.short}`);
  }
  return entry;
}

const [mode = 'check', ...selection] = process.argv.slice(2);
const selected = selection.length ? rows.filter(row => selection.some(text => row.short.includes(text))) : rows;
if (mode === 'build') {
  for (const row of selected) run(process.execPath, ['build.mjs', '--asset', row.id]);
} else if (mode === 'compare' || mode === 'back') {
  // One pair per species plus an expanded low juniper: six pairs in total.
  const samples = [rows[0], rows[2], rows[4], rows[6], rows[8], rows[5]];
  const args = [join(ROOT, 'refine/ev.cjs'), join(RUN, mode === 'compare' ? 'cmp.png' : 'cmp-back.png')];
  for (const row of samples) {
    const distance = Math.max(9.1, row.h * 2.65, row.w * 2.7);
    const label = `${row.name}@${distance.toFixed(2)}@${(row.h * 0.49).toFixed(2)}`;
    args.push(`${label.replace('@', ' 원본@')}=${join(ROOT, 'refine/orig-bld', row.short + '.glb')}`);
    args.push(`${label.replace('@', ' 개선@')}=${join(REFINED, basename(row.path))}`);
  }
  run(process.execPath, args, { cwd: join(ROOT, 'refine'), env: { ...process.env, VIEWS: JSON.stringify([[mode === 'compare' ? '앞' : '뒤', mode === 'compare' ? 0.55 : Math.PI + 0.7]]) } });
} else if (mode === 'check' || mode === 'originals') {
  const results = [];
  for (const row of selected) results.push(await inspect(row, mode === 'originals'));
  console.log(JSON.stringify({ models: results.length, KB: [Math.min(...results.map(row => row.KB)), Math.max(...results.map(row => row.KB))], points: [Math.min(...results.map(row => row.points)), Math.max(...results.map(row => row.points))], ...(mode === 'check' ? { exactReexports: true, manifestsValid: true, sharedTexturesIdentical: true, matte: true } : {}) }));
} else if (mode === 'colour') {
  const image = sharp(join(RUN, 'cmp.png'));
  const samples = [rows[0], rows[2], rows[4], rows[6], rows[8], rows[5]];
  for (let pair = 0; pair < samples.length; pair++) {
    const saturation = [];
    for (let side = 0; side < 2; side++) {
      const { data, info } = await image.clone().extract({ left: side * 480, top: pair * 376, width: 480, height: 330 }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
      let sum = 0, count = 0;
      for (let i = 0; i < data.length; i += info.channels) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        if (g <= r * 1.025 || g < b * 0.92 || g < 40) continue;
        const high = Math.max(r, g, b), low = Math.min(r, g, b);
        sum += (high - low) / high; count++;
      }
      if (!count) throw new Error(`No foliage colour samples: ${samples[pair].short}`);
      saturation.push(sum / count);
    }
    console.log(JSON.stringify({ short: samples[pair].short, originalSaturation: +saturation[0].toFixed(3), refinedSaturation: +saturation[1].toFixed(3), colourful: saturation[1] >= saturation[0] }));
    if (saturation[1] < saturation[0]) throw new Error('Refined foliage became less colourful');
  }
} else throw new Error(`Unknown mode: ${mode}`);
