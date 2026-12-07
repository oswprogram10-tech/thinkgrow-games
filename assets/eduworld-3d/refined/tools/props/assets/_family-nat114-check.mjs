// Family-local build, render and binary-budget audit. Never modifies another family.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat114`;
const VIEW = `${SCRATCH}/refine`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const glb = file => {
  const data = readFileSync(file);
  if (data.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB ${file}`);
  const n = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + n).toString()), bin: data.subarray(28 + n) };
};
function run(command, args, cwd, env = process.env) {
  const result = spawnSync(command, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`${command} failed (${result.status})`);
}

const mode = process.argv[2];
if (mode === '--build') {
  for (const row of rows) run(process.execPath, ['build.mjs', '--asset', row.id], TOOLS);
} else if (mode === '--render' || mode === '--originals') {
  const onlyOriginals = mode === '--originals';
  const args = [resolve(VIEW, 'ev.cjs'), `${RUN}/cmp.png`];
  for (const row of rows) {
    const arch = row.name.includes('아치');
    const distance = arch ? 7.5 : 6.2, target = arch ? 1.28 : row.h * 0.48;
    args.push(`${row.name} 원본@${distance}@${target}=${VIEW}/orig-bld/${row.short}.glb`);
    if (!onlyOriginals) args.push(`${row.name} 개선@${distance}@${target}=${REFINED}/${basename(row.path)}`);
  }
  run(process.execPath, args, VIEW, { ...process.env, VIEWS: JSON.stringify([['앞', 0.55]]) });
} else if (mode === '--inspect') {
  for (const row of rows) {
    const { json } = glb(`${VIEW}/orig-bld/${row.short}.glb`);
    console.log(JSON.stringify({ name: row.name, nodes: json.nodes, materials: json.materials,
      meshes: json.meshes.map(mesh => ({ name: mesh.name, primitives: mesh.primitives.map(p => ({
        count: json.accessors[p.attributes.POSITION].count,
        min: json.accessors[p.attributes.POSITION].min, max: json.accessors[p.attributes.POSITION].max,
      })) })) }));
  }
} else if (mode === '--check') {
  let minKB = Infinity, maxKB = 0, minPoints = Infinity, maxPoints = 0;
  for (const row of rows) {
    const file = `${REFINED}/${basename(row.path)}`;
    const { data, json, bin } = glb(file);
    let points = 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
      const a = json.accessors[primitive.attributes.POSITION], view = json.bufferViews[a.bufferView];
      points += a.count;
      for (let i = 0; i < a.count; i++) for (let axis = 0; axis < 3; axis++) {
        const v = bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + axis * 4);
        if (!Number.isFinite(v)) throw Error(`Non-finite vertex ${row.short}`);
        min[axis] = Math.min(min[axis], v); max[axis] = Math.max(max[axis], v);
      }
      const index = json.accessors[primitive.indices], iv = json.bufferViews[index.bufferView];
      for (let i = 0; i < index.count; i++) {
        const bytes = index.componentType === 5125 ? 4 : 2;
        const offset = (iv.byteOffset || 0) + (index.byteOffset || 0) + i * bytes;
        const vertex = bytes === 4 ? bin.readUInt32LE(offset) : bin.readUInt16LE(offset);
        if (vertex >= a.count) throw Error(`Index outside primitive ${row.short}`);
      }
    }
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [row.w, row.d, row.h];
    if (got.some((v, i) => Math.abs(v - expected[i]) > 0.000002) || Math.abs(min[1]) > 0.000001
      || Math.abs(min[0] + max[0]) > 0.000002 || Math.abs(min[2] + max[2]) > 0.000002) {
      throw Error(`Catalog bounds or centering mismatch ${row.short}: ${got}; min ${min}; max ${max}`);
    }
    if (points > 4000 || data.length > 200 * 1024 || (json.textures || []).length > 4) throw Error(`Over budget ${row.short}`);
    for (const material of json.materials) {
      if (material.alphaMode && material.alphaMode !== 'OPAQUE') throw Error(`Transparency ${row.short}`);
      const pbr = material.pbrMetallicRoughness;
      if (pbr.metallicFactor !== 0 || pbr.roughnessFactor !== 1 || pbr.baseColorFactor[3] !== 1) throw Error(`Non-matte material ${row.short}`);
    }
    const images = [];
    for (const image of json.images || []) {
      const v = json.bufferViews[image.bufferView];
      const pixels = bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
      const metadata = await sharp(pixels).metadata();
      if (metadata.width < 128 || metadata.width > 256 || metadata.height < 128 || metadata.height > 256 || metadata.hasAlpha) {
        throw Error(`Invalid texture dimensions or alpha ${row.short}`);
      }
      images.push(`${metadata.width}x${metadata.height}`);
    }
    const wrapper = readFileSync(resolve(TOOLS, 'props/assets', `${row.short}.mjs`), 'utf8');
    if (wrapper !== "export { default } from './_family-nat114.mjs';\n") throw Error(`Incorrect wrapper ${row.short}`);
    const kb = data.length / 1024;
    minKB = Math.min(minKB, kb); maxKB = Math.max(maxKB, kb);
    minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
    console.log(`${row.name}: ${kb.toFixed(1)} KB; ${points} points; ${got.map(v => v.toFixed(4)).join(' x ')} m; y=0; centered; opaque textures ${images.join(', ')}`);
  }
  console.log(`PASS: 6 models; ${minKB.toFixed(1)}–${maxKB.toFixed(1)} KB; ${minPoints}–${maxPoints} points.`);
} else {
  throw Error('Use --inspect, --originals, --build, --render, or --check');
}
