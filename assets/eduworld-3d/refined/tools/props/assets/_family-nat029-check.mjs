// Family-local build, comparison, and GLB budget verification utility.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const TOOLS = fileURLToPath(new URL('../../', import.meta.url));
const ROOT = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat029`;
const VIEW = `${SCRATCH}/refine`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const mode = process.argv[2] || 'check';
const readGlb = path => {
  const bytes = readFileSync(path), len = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + len));
  return { bytes, json, bin: bytes.subarray(28 + len) };
};

if (mode === 'inspect') {
  const toSrgb = x => Math.round(255 * (x <= .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055));
  for (const row of rows.filter((_, i) => i % 2 === 0)) {
    const { json, bin } = readGlb(`${VIEW}/orig-bld/${row.short}.glb`);
    console.log(row.name);
    console.log(JSON.stringify(json.materials.map((m, mi) => {
      const primitive = json.meshes.flatMap(m => m.primitives).find(p => p.material === mi), a = json.accessors[primitive.attributes.COLOR_0], view = json.bufferViews[a.bufferView];
      const size = a.componentType === 5126 ? 4 : 1, width = a.type === 'VEC4' ? 4 : 3, sum = [0, 0, 0];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const offset = (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || size * width) + k * size;
        sum[k] += size === 4 ? bin.readFloatLE(offset) : bin.readUInt8(offset) / 255;
      }
      return { name: m.name, vertexSrgb: sum.map(v => toSrgb(v / a.count)), points: a.count };
    })));
  }
} else if (mode === 'build') {
  const from = +(process.argv[3] || 0), to = +(process.argv[4] || rows.length);
  for (const row of rows.slice(from, to)) execFileSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
} else if (mode === 'render') {
  // Each sheet contains no more than six species; one view puts original/refined side by side.
  const indices = (process.argv[3] || '0,6,8,14,18,22').split(',').map(Number);
  if (indices.length > 6) throw Error('At most six species per comparison');
  const args = [];
  for (const index of indices) {
    const row = rows[index], title = row.name.split(' · ')[0], dist = Math.max(.62, row.h * 2.6), look = row.h * .43;
    args.push(`${title} 원본@${dist}@${look}=${VIEW}/orig-bld/${row.short}.glb`);
    args.push(`${title} 개선@${dist}@${look}=${ROOT}/${basename(row.path)}`);
  }
  const views = process.argv[4] === 'back' ? [['뒤', Math.PI + .7]] : process.argv[4] === 'low' ? [['낮', .55]] : [['앞', .55]];
  execFileSync(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...args], { cwd: VIEW, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify(views) } });
  console.log(`${RUN}/cmp.png`);
} else if (mode === 'check') {
  let minPoints = Infinity, maxPoints = 0, minBytes = Infinity, maxBytes = 0, maxError = 0;
  const textureHashes = new Set();
  for (const row of rows) {
    const wrapper = readFileSync(`${TOOLS}/props/assets/${row.short}.mjs`, 'utf8');
    if (wrapper !== "export { default } from './_family-nat029.mjs';\n") throw Error(`Bad wrapper ${row.short}`);
    const { bytes, json, bin } = readGlb(`${ROOT}/${basename(row.path)}`);
    const positionIds = new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const points = [...positionIds].reduce((n, id) => n + json.accessors[id].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const mesh of json.meshes) for (const primitive of mesh.primitives) {
      for (const key of ['POSITION', 'NORMAL', 'TEXCOORD_0', 'COLOR_0']) {
        const a = json.accessors[primitive.attributes[key]], view = json.bufferViews[a.bufferView];
        if (key !== 'COLOR_0') for (let i = 0; i < a.count * (key === 'TEXCOORD_0' ? 2 : 3); i++) {
          const value = bin.readFloatLE((view.byteOffset || 0) + (a.byteOffset || 0) + 4 * i);
          if (!Number.isFinite(value)) throw Error(`${row.short}: non-finite ${key}`);
          if (key === 'POSITION') { const k = i % 3; min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value); }
        }
      }
      const n = json.accessors[primitive.attributes.NORMAL], nv = json.bufferViews[n.bufferView];
      for (let i = 0; i < n.count; i++) {
        const v = [0, 1, 2].map(k => bin.readFloatLE((nv.byteOffset || 0) + i * 12 + k * 4));
        if (Math.abs(Math.hypot(...v) - 1) > .005) throw Error(`${row.short}: nonunit normal`);
      }
      const a = json.accessors[primitive.indices], view = json.bufferViews[a.bufferView];
      const size = a.componentType === 5125 ? 4 : 2, count = json.accessors[primitive.attributes.POSITION].count;
      for (let i = 0; i < a.count; i++) {
        const at = (view.byteOffset || 0) + i * size, index = size === 2 ? bin.readUInt16LE(at) : bin.readUInt32LE(at);
        if (index >= count) throw Error(`${row.short}: bad index`);
      }
    }
    const targets = [row.w, row.h, row.d];
    const error = Math.max(...targets.map((v, k) => Math.abs(max[k] - min[k] - v)), Math.abs(min[1]), Math.abs(max[0] + min[0]), Math.abs(max[2] + min[2]));
    if (error > 1e-6) throw Error(`${row.short}: incorrect catalog fit ${error}`);
    if (points > 2500 || bytes.length > 120000) throw Error(`${row.short}: ${points} points, ${bytes.length} bytes exceeds budget`);
    if ((json.images?.length || 0) > 4) throw Error('Texture count exceeded');
    const hashes = [];
    for (const img of json.images || []) {
      const view = json.bufferViews[img.bufferView], data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
      const meta = await sharp(data).metadata();
      if (![128, 256].includes(meta.width) || ![128, 256].includes(meta.height) || meta.hasAlpha) throw Error(`${row.short}: bad texture`);
      hashes.push(createHash('sha256').update(data).digest('hex').slice(0, 12));
    }
    textureHashes.add(hashes.join('|'));
    if (json.materials.some(m => (m.alphaMode || 'OPAQUE') !== 'OPAQUE' || m.pbrMetallicRoughness.roughnessFactor !== 1)) throw Error('Materials must be opaque and matte');
    const manifest = JSON.parse(readFileSync(`${ROOT}/manifest/asset-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path)) throw Error(`${row.short}: wrong manifest`);
    minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
    minBytes = Math.min(minBytes, bytes.length); maxBytes = Math.max(maxBytes, bytes.length); maxError = Math.max(maxError, error);
    console.log(`${row.name}\t${points} points\t${(bytes.length / 1024).toFixed(1)} KiB\t${bytes.length} bytes\t${row.w} x ${row.d} x ${row.h}`);
  }
  if (textureHashes.size !== 1) throw Error('Family textures are not identical');
  console.log(JSON.stringify({ models: rows.length, points: [minPoints, maxPoints], KiB: [minBytes / 1024, maxBytes / 1024], bytes: [minBytes, maxBytes], maxDimensionError: maxError, sharedTextureSets: textureHashes.size }));
} else throw Error(`Unknown mode ${mode}`);
