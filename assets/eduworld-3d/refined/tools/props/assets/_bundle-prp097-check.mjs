import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { basename, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp097';
const VIEW = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const TOOLS = fileURLToPath(new URL('../../', import.meta.url)), REFINED = resolve(TOOLS, '..');
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function run(args, cwd, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error(`prp097 command failed: node ${args.join(' ')}`);
}
function read(path) {
  const data = readFileSync(path), length = data.readUInt32LE(12);
  return { json: JSON.parse(data.subarray(20, 20 + length)), bin: data.subarray(28 + length), bytes: data.length };
}
function attribute(glb, index) {
  const a = glb.json.accessors[index], v = glb.json.bufferViews[a.bufferView], width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const [reader, bytes, divisor] = { 5126: ['readFloatLE', 4, 1], 5121: ['readUInt8', 1, 255], 5123: ['readUInt16LE', 2, 65535], 5125: ['readUInt32LE', 4, 4294967295] }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => glb.bin[reader]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * bytes) + k * bytes) / (a.normalized ? divisor : 1)));
}
const linear = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const srgb = v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);
async function meanColour(glb, material) {
  const pbr = glb.json.materials[material].pbrMetallicRoughness, factor = pbr.baseColorFactor.slice(0, 3), texture = pbr.baseColorTexture;
  if (!texture) return factor;
  const image = glb.json.images[glb.json.textures[texture.index].source], view = glb.json.bufferViews[image.bufferView];
  const encoded = glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
  const { data, info } = await sharp(encoded).removeAlpha().raw().toBuffer({ resolveWithObject: true }), sums = [0, 0, 0];
  for (let i = 0; i < data.length; i += info.channels) for (let k = 0; k < 3; k++) sums[k] += linear(data[i + k]);
  return sums.map((v, k) => v / (info.width * info.height) * factor[k]);
}
function originalColours(glb, rack) {
  const out = {};
  for (const mesh of glb.json.meshes) for (const p of mesh.primitives) {
    const ps = attribute(glb, p.attributes.POSITION), cs = attribute(glb, p.attributes.COLOR_0), factor = glb.json.materials[p.material].pbrMetallicRoughness.baseColorFactor;
    for (let i = 0; i < ps.length; i++) {
      const key = rack ? p.material === 0 ? 'wood' : 'frame' : p.material === 0 ? 'top' : ps[i][1] > 0.6 ? 'wood' : null;
      if (key && !out[key]) out[key] = cs[i].slice(0, 3).map((v, k) => v * factor[k]);
      if (!rack && p.material === 1 && cs[i][2] > cs[i][0] && !out.frame) out.frame = cs[i].slice(0, 3).map((v, k) => v * factor[k]);
    }
  }
  return out;
}

if (process.argv.includes('--build')) for (const row of rows) run(['build.mjs', '--asset', row.id], TOOLS);
if (process.argv.includes('--render')) {
  const output = process.argv[process.argv.indexOf('--render') + 1] || `${RUN}/cmp.png`;
  const back = process.argv.includes('--back'), views = JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + 0.7 : 0.55]]);
  const args = rows.flatMap(row => [
    `${row.name} 원본@2.9@0.68=orig-bld/${row.short}.glb`,
    `${row.name} 개선@2.9@0.68=${REFINED}/${basename(row.path)}`,
  ]);
  run(['ev.cjs', output, ...args], VIEW, { ...process.env, VIEWS: views });
  console.log(`comparison: ${output}`);
}
if (process.argv.includes('--audit')) {
  const textureSets = [];
  for (const row of rows) {
    const glb = read(`${REFINED}/${basename(row.path)}`), json = glb.json, positions = [], indices = [];
    let points = 0;
    for (const mesh of json.meshes) for (const p of mesh.primitives) {
      const ps = attribute(glb, p.attributes.POSITION), ns = attribute(glb, p.attributes.NORMAL), uv = attribute(glb, p.attributes.TEXCOORD_0), cs = attribute(glb, p.attributes.COLOR_0), ix = attribute(glb, p.indices).flat();
      points += ps.length; positions.push(...ps); indices.push(...ix);
      if ([ns, uv, cs].some(a => a.length !== ps.length) || ix.some(i => i >= ps.length)) throw new Error(`Invalid attribute/index data: ${row.short}`);
      if ([...ps.flat(), ...ns.flat(), ...uv.flat(), ...cs.flat()].some(v => !Number.isFinite(v))) throw new Error(`Non-finite geometry: ${row.short}`);
    }
    const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k]))), max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
    const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], desired = [row.w, row.d, row.h];
    if (actual.some((v, k) => Math.abs(v - desired[k]) > 0.000001) || Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw new Error(`Size/centering failed: ${row.short}`);
    if (points > 6000 || glb.bytes > 300000 || json.textures.length > 6) throw new Error(`Budget failed: ${row.short}`);
    if (json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw new Error(`Transparency found: ${row.short}`);
    const target = originalColours(read(`${VIEW}/orig-bld/${row.short}.glb`), row.short.includes('garment-rack')), colours = {};
    for (const [name, material] of [['frame', 0], ['wood', 1], ['top', 2]]) {
      if (!target[name]) continue;
      const actual = await meanColour(glb, material), source = target[name];
      if (actual.some((v, k) => Math.abs(srgb(v) - srgb(source[k])) > 0.03)) throw new Error(`Original ${name} colour mismatch: ${row.short}`);
      colours[name] = { original: source.map(v => +srgb(v).toFixed(2)), refined: actual.map(v => +srgb(v).toFixed(2)) };
    }
    const hashes = [];
    for (const image of json.images) {
      const view = json.bufferViews[image.bufferView], encoded = glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength), metadata = await sharp(encoded).metadata();
      if (metadata.width > 512 || metadata.height > 512) throw new Error(`Texture dimensions exceeded: ${row.short}`);
      hashes.push(createHash('sha256').update(encoded).digest('hex'));
    }
    textureSets.push(hashes);
    console.log(JSON.stringify({ short: row.short, name: row.name, bytes: glb.bytes, KB: +(glb.bytes / 1024).toFixed(2), points, textures: json.textures.length, size: actual.map(v => +v.toFixed(7)), catalog: desired, floor: min[1], centered: true, colours }));
  }
  if (textureSets.some(hashes => hashes.some((h, i) => h !== textureSets[0][i]))) throw new Error('prp097 texture reuse mismatch');
  console.log('PASS: dimensions, floor, centering, original colours, geometry, opacity, budgets; all six textures shared by all six models.');
}
