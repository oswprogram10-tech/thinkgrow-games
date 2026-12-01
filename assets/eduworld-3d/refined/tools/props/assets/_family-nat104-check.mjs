// Family-local runner: sequential builds/renders and exact GLB checks for the ten nat104 trees.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ROOT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat104';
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
    const accessors = primitives.map(p => json.accessors[p.attributes.POSITION]);
    const points = accessors.reduce((sum, a) => sum + a.count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const accessor of accessors) {
      const view = json.bufferViews[accessor.bufferView];
      if (accessor.componentType !== 5126) throw new Error('Expected floating-point POSITION');
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const value = bin.readFloatLE((view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) throw new Error(`Non-finite position: ${file}`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const exact = size.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 0.00001);
    const centred = Math.abs(min[0] + max[0]) < 0.00001 && Math.abs(min[2] + max[2]) < 0.00001;
    const grounded = Math.abs(min[1]) < 0.00001;
    const images = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const imageData = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(imageData).metadata();
      images.push({ w: meta.width, h: meta.height, alpha: meta.hasAlpha });
      textureSignatures.add(createHash('sha256').update(imageData).digest('hex'));
    }
    const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const materialsOK = json.materials.every(m => {
      const pbr = m.pbrMetallicRoughness;
      return pbr?.baseColorFactor?.every(v => Number.isFinite(v) && v >= 0 && v <= 1)
        && pbr.metallicFactor === 0 && pbr.roughnessFactor === 1;
    });
    const textureOK = images.length <= 4 && images.every(m => m.w >= 128 && m.w <= 256 && m.h >= 128 && m.h <= 256 && !m.alpha);
    const wrapperOK = originals || readFileSync(`${ROOT}/tools/props/assets/${row.short}.mjs`, 'utf8') === "export { default } from './_family-nat104.mjs';\n";
    const ok = originals || (points <= 6000 && bytes <= 300 * 1024 && exact && centred && grounded && opaque && materialsOK && textureOK && wrapperOK);
    const stat = { short: row.short, points, KB: +(bytes / 1024).toFixed(2), size: size.map(v => +v.toFixed(5)), floor: +min[1].toFixed(7), centred, exact, images, opaque, materialsOK, ok };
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
  const indices = process.argv[3] === 'expanded' ? [1, 3, 5, 7, 9, 0] : [0, 2, 4, 6, 8, 3];
  const angle = process.argv[4] === 'back' ? Math.PI + 0.7 : 0.55;
  const items = indices.flatMap(i => {
    const row = rows[i], dist = (row.h * 2.55).toFixed(2), aim = (row.h * 0.47).toFixed(2);
    return [`${row.name} 원본@${dist}@${aim}=${VIEWER}/orig-bld/${row.short}.glb`, `${row.name} 개선@${dist}@${aim}=${ROOT}/${basename(row.path)}`];
  });
  execute([`${VIEWER}/ev.cjs`, `${RUN}/cmp.png`, ...items], { cwd: VIEWER, env: { ...process.env, VIEWS: JSON.stringify([['앞', angle]]) } });
} else if (command === 'check' || command === 'originals') {
  await audit(command === 'originals');
} else {
  throw new Error('Use build, render [expanded] [back], check, or originals');
}
