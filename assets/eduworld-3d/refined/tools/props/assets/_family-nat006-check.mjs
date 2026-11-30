// Family-local build, audit and contact-sheet runner. Never reads/writes another
// family's assets. All child builds/renders run synchronously, one at a time.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
const ROOT = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = ROOT + '/oc/runs/nat006', TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), OUTPUT = resolve(TOOLS, '..');
const rows = readFileSync(RUN + '/list.tsv', 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function run(args, cwd = TOOLS, env = process.env) {
  const result = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw new Error('Child failed: ' + args.join(' '));
}
function parse(file) {
  const bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12), json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  return { bytes, json, binary: bytes.subarray(28 + jsonLength) };
}
async function audit(original = false) {
  const results = [], textureHashes = new Set();
  for (const row of rows) {
    const file = original ? ROOT + '/refine/orig-bld/' + row.short + '.glb' : OUTPUT + '/' + basename(row.path);
    const { bytes, json, binary } = parse(file), positions = [...new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))];
    const points = positions.reduce((n, i) => n + json.accessors[i].count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let validGeometry = true;
    for (const i of positions) {
      const accessor = json.accessors[i], view = json.bufferViews[accessor.bufferView], start = (view.byteOffset || 0) + (accessor.byteOffset || 0), stride = view.byteStride || 12;
      for (let j = 0; j < accessor.count; j++) for (let k = 0; k < 3; k++) {
        const value = binary.readFloatLE(start + j * stride + k * 4);
        validGeometry &&= Number.isFinite(value);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const textureSizes = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView], data = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength), meta = await sharp(data).metadata();
      textureHashes.add(createHash('sha256').update(data).digest('hex'));
      textureSizes.push(meta.width + 'x' + meta.height);
      if (!original && (meta.hasAlpha || ![128, 256].includes(meta.width) || ![128, 256].includes(meta.height))) throw new Error('Invalid texture: ' + row.short);
    }
    const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]], expected = [row.w, row.d, row.h];
    const dimensionError = Math.max(...actual.map((v, k) => Math.abs(v - expected[k])));
    const centered = Math.abs(min[0] + max[0]) < 1e-6 && Math.abs(min[2] + max[2]) < 1e-6 && Math.abs(min[1]) < 1e-6;
    const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const baked = json.meshes.every(m => m.primitives.every(p => p.attributes.COLOR_0 !== undefined));
    const wrapperExact = original || readFileSync(resolve(TOOLS, 'props/assets', row.short + '.mjs'), 'utf8') === "export { default } from './_family-nat006.mjs';\n";
    const ok = points <= 2500 && bytes.length <= 120 * 1024 && (json.textures || []).length <= 4 && dimensionError < 1e-6 && centered && opaque && baked && validGeometry && wrapperExact;
    const result = { name: row.name, short: row.short, KB: +(bytes.length / 1024).toFixed(2), points, textures: textureSizes, dimensions: actual.map(v => +v.toFixed(6)), dimensionError, centered, opaque, baked, validGeometry, wrapperExact, ok };
    results.push(result); console.log(JSON.stringify(result));
  }
  console.log(JSON.stringify({ models: results.length, KB: [Math.min(...results.map(r => r.KB)), Math.max(...results.map(r => r.KB))], points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], sharedTextureImages: textureHashes.size, allPass: results.every(r => r.ok) }));
  if (!original && results.some(r => !r.ok)) process.exitCode = 1;
}
const [mode = 'audit', arg] = process.argv.slice(2);
if (mode === 'build') {
  for (const row of rows) if (!arg || row.short.includes(arg) || row.name.includes(arg)) run(['build.mjs', '--asset', row.id]);
} else if (mode === 'render') {
  const indices = [0, 2, 4, 12, 14, 16], args = [ROOT + '/refine/ev.cjs', RUN + '/cmp.png'];
  for (const index of indices) {
    const row = rows[index], distance = Math.max(row.h * 2.55, row.w * 2.25, row.d * 2.25), look = row.h * .48;
    args.push(`${row.name.split(' · ')[0]} 원본@${distance}@${look}=${ROOT}/refine/orig-bld/${row.short}.glb`);
    args.push(`${row.name.split(' · ')[0]} 개선@${distance}@${look}=${OUTPUT}/${basename(row.path)}`);
  }
  run(args, ROOT + '/refine', { ...process.env, VIEWS: '[["앞",0.55]]' });
} else if (mode === 'render-others') {
  const args = [ROOT + '/refine/ev.cjs', RUN + '/cmp-others.png'];
  for (const index of [6, 8, 10, 18, 20, 22]) {
    const row = rows[index], distance = Math.max(row.h * 2.55, row.w * 2.25, row.d * 2.25), look = row.h * .48;
    args.push(`${row.name.split(' · ')[0]} 원본@${distance}@${look}=${ROOT}/refine/orig-bld/${row.short}.glb`);
    args.push(`${row.name.split(' · ')[0]} 개선@${distance}@${look}=${OUTPUT}/${basename(row.path)}`);
  }
  run(args, ROOT + '/refine', { ...process.env, VIEWS: '[["앞",0.55]]' });
} else if (mode === 'render-forms' || mode === 'render-forms-others') {
  const indices = mode === 'render-forms' ? [0, 2, 10, 14, 18, 22] : [4, 6, 8, 12, 16, 20];
  const args = [ROOT + '/refine/ev.cjs', RUN + '/' + mode + '.png'];
  for (const index of indices) {
    const pair = rows.slice(index, index + 2), distance = Math.max(...pair.flatMap(row => [row.h * 2.6, row.w * 2.3, row.d * 2.3])), look = Math.max(...pair.map(row => row.h)) * .48;
    for (const row of pair) args.push(`${row.name}@${distance}@${look}=${OUTPUT}/${basename(row.path)}`);
  }
  run(args, ROOT + '/refine', { ...process.env, VIEWS: '[["앞",0.55]]' });
} else if (mode === 'audit' || mode === 'originals') await audit(mode === 'originals');
else throw new Error('Unknown check mode: ' + mode);
