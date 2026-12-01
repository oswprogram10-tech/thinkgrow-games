// Family-local build, comparison, and GLB budget checks; never visits other families.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ROOT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat103';
const VIEWER = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function execute(args, options = {}) {
  const result = spawnSync(process.execPath, args, { stdio: 'inherit', ...options });
  if (result.error) throw result.error;
  if (result.status !== 0) throw new Error(`Command failed (${result.status}): ${args.join(' ')}`);
}

function parse(file) {
  const data = readFileSync(file);
  if (data.readUInt32LE(0) !== 0x46546c67) throw new Error(`Not a GLB: ${file}`);
  let json, bin;
  for (let offset = 12; offset < data.length;) {
    const length = data.readUInt32LE(offset), type = data.readUInt32LE(offset + 4);
    const body = data.subarray(offset + 8, offset + 8 + length);
    if (type === 0x4e4f534a) json = JSON.parse(body.toString('utf8'));
    if (type === 0x004e4942) bin = body;
    offset += 8 + length;
  }
  if (!json || !bin) throw new Error(`Incomplete GLB: ${file}`);
  return { json, bin, bytes: data.length };
}

async function audit(originals = false) {
  const stats = [], textureSignatures = new Set();
  for (const row of rows) {
    const file = originals ? `${VIEWER}/orig-bld/${row.short}.glb` : `${ROOT}/${basename(row.path)}`;
    const { json, bin, bytes } = parse(file);
    const primitives = json.meshes.flatMap(mesh => mesh.primitives);
    const positions = primitives.map(p => json.accessors[p.attributes.POSITION]);
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const accessor of positions) {
      const view = json.bufferViews[accessor.bufferView];
      if (accessor.componentType !== 5126) throw new Error('Expected floating-point POSITION');
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const v = bin.readFloatLE((view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
      }
    }
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const dimsOK = dimensions.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 0.00001);
    const centred = Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001;
    const grounded = Math.abs(min[1]) < 0.00001;
    const images = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const imageData = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(imageData).metadata();
      images.push({ width: meta.width, height: meta.height, alpha: meta.hasAlpha });
      textureSignatures.add(createHash('sha256').update(imageData).digest('hex'));
    }
    const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const texturesOK = images.length <= 4 && images.every(m => m.width >= 128 && m.width <= 256 && m.height >= 128 && m.height <= 256 && !m.alpha);
    const wrapperOK = originals || readFileSync(`${ROOT}/tools/props/assets/${row.short}.mjs`, 'utf8') === "export { default } from './_family-nat103.mjs';\n";
    const ok = originals || (points <= 6000 && bytes <= 300 * 1024 && dimsOK && centred && grounded && opaque && texturesOK && wrapperOK);
    const stat = { short: row.short, points, KB: +(bytes / 1024).toFixed(2), dimensions: dimensions.map(v => +v.toFixed(5)), floor: +min[1].toFixed(7), centred, textures: images, opaque, ok };
    if (originals) stat.colours = json.materials.map(m => ({ name: m.name, rgb: m.pbrMetallicRoughness?.baseColorFactor }));
    stats.push(stat);
    console.log(JSON.stringify(stat));
  }
  console.log(JSON.stringify({ models: stats.length, points: [Math.min(...stats.map(s => s.points)), Math.max(...stats.map(s => s.points))], KB: [Math.min(...stats.map(s => s.KB)), Math.max(...stats.map(s => s.KB))], uniqueTextureImages: textureSignatures.size, allPassed: stats.every(s => s.ok) }));
  if (stats.some(s => !s.ok)) process.exitCode = 1;
}

const command = process.argv[2];
if (command === 'build') {
  for (const row of rows) execute([`${ROOT}/tools/build.mjs`, '--asset', row.id], { cwd: `${ROOT}/tools` });
} else if (command === 'render') {
  // One view per file makes each row a direct original/refined comparison.
  const chosen = (process.argv[3] === 'expanded' ? [1, 3, 5, 7, 8, 9] : [0, 2, 4, 6, 8, 9]).map(i => rows[i]);
  const items = chosen.flatMap(row => {
    const dist = (row.h * 2.55).toFixed(2), aim = (row.h * 0.47).toFixed(2);
    return [`${row.name} 원본@${dist}@${aim}=${VIEWER}/orig-bld/${row.short}.glb`, `${row.name} 개선@${dist}@${aim}=${ROOT}/${basename(row.path)}`];
  });
  execute([`${VIEWER}/ev.cjs`, `${RUN}/cmp.png`, ...items], { cwd: VIEWER, env: { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) } });
} else if (command === 'check' || command === 'originals') {
  await audit(command === 'originals');
} else if (resolve(process.argv[1] || '') === fileURLToPath(import.meta.url)) {
  throw new Error('Use build, render, check, or originals');
}
