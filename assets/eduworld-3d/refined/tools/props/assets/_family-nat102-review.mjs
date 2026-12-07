// Family-local sequential build, comparison render, and GLB budget checks.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${ROOT}/oc/runs/nat102`;
const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const REFINED = resolve(TOOLS, '..');
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(path) {
  const bytes = readFileSync(path);
  if (bytes.readUInt32LE(0) !== 0x46546c67 || bytes.readUInt32LE(8) !== bytes.length) throw Error(`Invalid GLB: ${path}`);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength).replace(/\0+$/, '').trim());
  const binary = bytes.subarray(28 + jsonLength);
  return { bytes, json, binary };
}

function accessorData(model, index) {
  const a = model.json.accessors[index], view = model.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const [size, method] = { 5121: [1, 'readUInt8'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
  const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || width * size;
  return Array.from({ length: a.count * width }, (_, i) => model.binary[method](start + Math.floor(i / width) * stride + (i % width) * size));
}

function geometryInfo(model) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  const positionAccessors = new Set();
  let triangles = 0;
  for (const mesh of model.json.meshes) for (const p of mesh.primitives) {
    positionAccessors.add(p.attributes.POSITION);
    const positions = accessorData(model, p.attributes.POSITION);
    const normals = p.attributes.NORMAL === undefined ? null : accessorData(model, p.attributes.NORMAL);
    if (positions.some(n => !Number.isFinite(n)) || normals?.some(n => !Number.isFinite(n))) throw Error('Nonfinite geometry');
    for (let i = 0; i < positions.length; i++) {
      min[i % 3] = Math.min(min[i % 3], positions[i]);
      max[i % 3] = Math.max(max[i % 3], positions[i]);
    }
    if (p.indices !== undefined) {
      const indices = accessorData(model, p.indices);
      if (indices.some(i => i >= positions.length / 3)) throw Error('Index out of bounds');
      triangles += indices.length / 3;
    } else triangles += positions.length / 9;
  }
  return { points: [...positionAccessors].reduce((s, i) => s + model.json.accessors[i].count, 0), triangles, min, max, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]] };
}

function execute(command, args, cwd, env = process.env) {
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`${command} failed: ${result.status}`);
}

const command = process.argv[2];
const subset = process.argv[3] ? rows.filter(row => row.short.includes(process.argv[3])) : rows;
if (command === 'originals') {
  for (const row of rows) {
    const model = glb(`${ROOT}/refine/orig-bld/${row.short}.glb`);
    console.log(JSON.stringify({ name: row.name, ...geometryInfo(model), materials: model.json.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, texture: m.pbrMetallicRoughness?.baseColorTexture })) }));
  }
} else if (command === 'build') {
  for (const row of subset) execute(process.execPath, ['build.mjs', '--asset', row.id], TOOLS);
} else if (command === 'check') {
  const results = [], textureHashes = new Map();
  for (const row of rows) {
    const path = `${REFINED}/${basename(row.path)}`, model = glb(path), info = geometryInfo(model);
    const dimensions = [row.w, row.d, row.h];
    const error = Math.max(...info.size.map((n, i) => Math.abs(n - dimensions[i])));
    const centreError = Math.max(Math.abs(info.min[0] + info.max[0]), Math.abs(info.min[2] + info.max[2]));
    const imageSizes = [];
    for (const img of model.json.images || []) {
      const view = model.json.bufferViews[img.bufferView];
      const bytes = model.binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(bytes).metadata();
      imageSizes.push([meta.width, meta.height]);
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
      textureHashes.set(hash, (textureHashes.get(hash) || 0) + 1);
      if (meta.width < 128 || meta.height < 128 || meta.width > 256 || meta.height > 256 || meta.hasAlpha) throw Error(`${row.short}: invalid texture`);
    }
    const wrapper = readFileSync(new URL(`./${row.short}.mjs`, import.meta.url), 'utf8');
    if (wrapper !== "export { default } from './_family-nat102.mjs';\n") throw Error(`${row.short}: wrapper differs`);
    const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error(`${row.short}: manifest mismatch`);
    if (info.points > 6000 || model.bytes.length > 300 * 1024 || error > 0.00001 || centreError > 0.00001 || Math.abs(info.min[1]) > 0.00001 || imageSizes.length > 4) throw Error(`${row.short}: budget or bounds failed`);
    if (model.json.materials.some(m => (m.alphaMode && m.alphaMode !== 'OPAQUE') || m.pbrMetallicRoughness.baseColorFactor[3] !== 1 || m.pbrMetallicRoughness.roughnessFactor !== 1)) throw Error(`${row.short}: opacity/matte check failed`);
    results.push({ species: row.short.replace('nature-conifer-pinus-', ''), KB: +(model.bytes.length / 1024).toFixed(2), points: info.points, triangles: info.triangles, size: info.size.map(n => +n.toFixed(4)), floor: info.min[1], textures: imageSizes, materials: model.json.materials.length });
  }
  for (const result of results) console.log(JSON.stringify(result));
  console.log(JSON.stringify({ KB: [Math.min(...results.map(r => r.KB)), Math.max(...results.map(r => r.KB))], points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], sharedTextures: [...textureHashes].map(([hash, uses]) => ({ hash, uses })) }));
} else if (command === 'render') {
  // Five distinct species plus a sixth panel to check the expanded-growth habit.
  const selected = process.argv[3] === 'growth'
    ? [rows[1], rows[3], rows[5], rows[7], rows[9], rows[0]]
    : [rows[0], rows[2], rows[4], rows[6], rows[8], rows[9]];
  const items = selected.flatMap(row => [
    `${row.name} 원본@${(row.h * 2.8).toFixed(3)}@${(row.h * 0.5).toFixed(3)}=${ROOT}/refine/orig-bld/${row.short}.glb`,
    `${row.name} 개선@${(row.h * 2.8).toFixed(3)}@${(row.h * 0.5).toFixed(3)}=${REFINED}/${basename(row.path)}`,
  ]);
  const views = process.argv[4] === 'back' ? '[["뒤",3.84]]' : '[["앞",0.55]]';
  execute(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...items], `${ROOT}/refine`, { ...process.env, VIEWS: views });
  console.log(`Final/current comparison: ${RUN}/cmp.png`);
} else if (command === 'colors') {
  const { data, info } = await sharp(`${RUN}/cmp.png`).raw().toBuffer({ resolveWithObject: true });
  for (let row = 0; row < 6; row++) {
    const panels = [];
    for (let col = 0; col < 2; col++) {
      let count = 0, saturation = 0, green = 0, luminance = 0;
      for (let y = row * 380; y < row * 380 + 355; y++) for (let x = col * 480; x < (col + 1) * 480; x++) {
        const at = (y * info.width + x) * info.channels, [r, g, b] = data.subarray(at, at + 3);
        if (g > r * 1.035 && g > b * 1.015 && g - Math.min(r, b) > 12 && g > 35) {
          count++; saturation += (g - Math.min(r, b)) / g; green += g - (r + b) / 2; luminance += (r + g + b) / 3;
        }
      }
      panels.push({ pixels: count, saturation: +(saturation / count).toFixed(3), green: +(green / count).toFixed(2), brightness: +(luminance / count).toFixed(2) });
    }
    console.log(JSON.stringify({ row: row + 1, original: panels[0], refined: panels[1] }));
  }
} else {
  throw Error('Use originals, build [short substring], check, render, or colors');
}
