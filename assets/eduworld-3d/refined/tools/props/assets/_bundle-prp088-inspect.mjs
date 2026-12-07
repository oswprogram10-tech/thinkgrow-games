import { readFileSync, statSync, existsSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp088';
export const ORIG = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function readGlb(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString());
  return { json, binary: data.subarray(28 + length), bytes: data.length };
}

export function values(glb, index) {
  const a = glb.json.accessors[index], v = glb.json.bufferViews[a.bufferView];
  const dims = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const types = { 5120: ['readInt8', 1, 127], 5121: ['readUInt8', 1, 255], 5122: ['readInt16LE', 2, 32767], 5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 4294967295], 5126: ['readFloatLE', 4, 1] };
  const [method, size, scale] = types[a.componentType], out = [];
  for (let i = 0; i < a.count; i++) {
    const item = [];
    for (let k = 0; k < dims; k++) item.push(glb.binary[method]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || size * dims) + k * size) / (a.normalized ? scale : 1));
    out.push(item);
  }
  return out;
}

const srgb = v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
const round = x => +x.toFixed(5);
const fromSrgb = v => { const s = v / 255; return s <= .04045 ? s / 12.92 : Math.pow((s + .055) / 1.055, 2.4); };

async function checkFinal(g, row, sharedImages) {
  const j = g.json;
  for (const mesh of j.meshes) for (const p of mesh.primitives) {
    const count = j.accessors[p.attributes.POSITION].count;
    for (const [name, index] of Object.entries(p.attributes)) {
      if (j.accessors[index].count !== count || values(g, index).some(v => v.some(x => !Number.isFinite(x)))) throw new Error(`${row.short}: invalid ${name}`);
    }
    const P = values(g, p.attributes.POSITION), N = values(g, p.attributes.NORMAL), indices = values(g, p.indices).flat();
    if (indices.some(i => i < 0 || i >= count || !Number.isInteger(i))) throw new Error(`${row.short}: invalid index`);
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3), u = P[b].map((v, k) => v - P[a][k]), v = P[c].map((v, k) => v - P[a][k]);
      const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const dot = cross.reduce((s, n, k) => s + n * (N[a][k] + N[b][k] + N[c][k]), 0);
      if (dot < -.00000001) throw new Error(`${row.short}: reversed triangle in material ${p.material}`);
    }
  }
  if (j.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error(`${row.short}: transparency`);
  const means = [];
  for (let i = 0; i < j.images.length; i++) {
    const view = j.bufferViews[j.images[i].bufferView], image = g.binary.subarray(view.byteOffset, view.byteOffset + view.byteLength);
    const hash = createHash('sha256').update(image).digest('hex');
    if (sharedImages[i] && sharedImages[i] !== hash) throw new Error(`${row.short}: texture ${i} is not reused`);
    sharedImages[i] = hash;
    const { data, info } = await sharp(image).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    if (Math.max(info.width, info.height) > 512) throw new Error(`${row.short}: large texture`);
    const mean = [0, 0, 0];
    for (let k = 0; k < data.length; k += info.channels) for (let c = 0; c < 3; c++) mean[c] += fromSrgb(data[k + c]) / (info.width * info.height);
    means.push(mean);
  }
  const original = readGlb(`${ORIG}/${row.short}.glb`), originalBody = original.json.meshes[0].primitives[0];
  const reference = values(original, originalBody.attributes.COLOR_0)[0].slice(0, 3);
  const material = j.materials[0].pbrMetallicRoughness, mean = means[material.baseColorTexture.index];
  const actual = material.baseColorFactor.slice(0, 3).map((v, k) => v * mean[k]);
  console.log('main surface colour, original / refined before shade:', JSON.stringify(reference.map(srgb)), '/', JSON.stringify(actual.map(srgb)));
  if (reference.some((v, k) => Math.abs(srgb(v) - srgb(actual[k])) > 1)) throw new Error(`${row.short}: main colour drift`);
}

if (process.argv[1]?.endsWith('_bundle-prp088-inspect.mjs')) {
  const final = process.argv.includes('--final');
  const sharedImages = [];
  for (const row of rows) {
    const file = final ? `${REFINED}/${basename(row.path)}` : `${ORIG}/${row.short}.glb`;
    if (!existsSync(file)) { console.log(`${row.short}: missing`); continue; }
    const g = readGlb(file), j = g.json;
    const positions = j.meshes.flatMap(m => m.primitives.flatMap(p => values(g, p.attributes.POSITION)));
    const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
    const points = j.meshes.reduce((sum, m) => sum + m.primitives.reduce((s, p) => s + j.accessors[p.attributes.POSITION].count, 0), 0);
    console.log(`\n${row.short}: ${(statSync(file).size / 1024).toFixed(1)} KB; ${points} points; ${j.textures?.length || 0} textures`);
    console.log('bounds', JSON.stringify({ min: min.map(round), max: max.map(round), size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]].map(round), catalog: [row.w, row.d, row.h] }));
    if (final) {
      if (points > 10000 || g.bytes > 450 * 1024 || (j.textures?.length || 0) > 6) throw new Error(`${row.short}: budget`);
      for (const [k, size] of [[0, row.w], [1, row.h], [2, row.d]]) if (Math.abs(max[k] - min[k] - size) > 0.000002) throw new Error(`${row.short}: size axis ${k}`);
      if (Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw new Error(`${row.short}: centering`);
      await checkFinal(g, row, sharedImages);
      continue;
    }
    console.log('nodes', JSON.stringify(j.nodes));
    console.log('materials', JSON.stringify(j.materials));
    for (const mesh of j.meshes) for (const p of mesh.primitives) {
      const pos = values(g, p.attributes.POSITION), count = pos.length;
      const b = { min: [0, 1, 2].map(k => round(Math.min(...pos.map(v => v[k])))), max: [0, 1, 2].map(k => round(Math.max(...pos.map(v => v[k])))) };
      const hist = new Map();
      if (p.attributes.COLOR_0 !== undefined) for (const c of values(g, p.attributes.COLOR_0)) {
        const key = c.slice(0, 3).map(v => +v.toFixed(6)).join(','); hist.set(key, (hist.get(key) || 0) + 1);
      }
      console.log('primitive', JSON.stringify({ material: p.material, count, bounds: b, colors: [...hist].sort((a, b) => b[1] - a[1]).slice(0, 16).map(([c, n]) => ({ linear: c, srgb: c.split(',').map(Number).map(srgb), count: n })), y: [...new Set(pos.map(v => round(v[1])))].slice(0, 25), xz: [...new Set(pos.map(v => `${round(v[0])},${round(v[2])}`))].slice(0, 50) }));
    }
  }
  if (final) console.log('\nPASS: exact sizes and centering, budgets, valid mesh attributes and winding, opaque materials, original main colours, and 3 identical shared textures.');
}
