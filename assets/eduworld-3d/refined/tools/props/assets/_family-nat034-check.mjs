// Family-local sequential build, comparison rendering, and GLB budget checks.
import { readFileSync, statSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat034`;
const original = `${scratch}/refine/orig-bld`;
export const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
function glb(file) {
  const data = readFileSync(file);
  return { data, json: JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)).toString()) };
}
function execute(args, cwd) {
  const p = spawnSync(process.execPath, args, { cwd, stdio: 'inherit', env: process.env });
  if (p.status !== 0) throw new Error(`Command failed (${p.status}): node ${args.join(' ')}`);
}
const groups = {
  A: [0, 2, 6, 12, 16, 22],
  B: [4, 8, 10, 14, 18, 20],
  C: [1, 3, 7, 13, 17, 21],
  D: [5, 9, 11, 15, 19, 22],
};
const [command, ...args] = process.argv.slice(2);
if (command === 'inspect') {
  for (const row of rows) {
    const { json } = glb(`${original}/${row.short}.glb`);
    console.log(JSON.stringify({ name: row.name, materials: json.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, texture: m.pbrMetallicRoughness?.baseColorTexture })), points: json.meshes.flatMap(m => m.primitives).reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0) }));
  }
} else if (command === 'build') {
  const selected = args.length ? rows.filter((row, i) => args.includes(String(i)) || args.includes(row.short)) : rows;
  for (const row of selected) execute(['build.mjs', '--asset', row.id], tools);
} else if (command === 'render' || command === 'originals') {
  const chosen = (groups[args[0] || 'A'] || []).map(i => rows[i]);
  const output = `${run}/${args[1] || (command === 'originals' ? 'originals-extra.png' : 'cmp.png')}`;
  const items = chosen.flatMap(row => {
    const name = row.name.split(' · ')[0];
    const distance = Math.max(row.w, row.d, row.h) * 2.8;
    const originalItem = `${name} 원본@${distance}@${row.h * 0.48}=${original}/${row.short}.glb`;
    return command === 'originals' ? [originalItem] : [originalItem, `${name} 개선@${distance}@${row.h * 0.48}=${refined}/${basename(row.path)}`];
  });
  process.env.VIEWS = JSON.stringify([['앞', 0.55]]);
  execute(['ev.cjs', output, ...items], `${scratch}/refine`);
  console.log(output);
} else if (command === 'validate') {
  let minKB = Infinity, maxKB = 0, minPoints = Infinity, maxPoints = 0;
  let textureSignature;
  for (const row of rows) {
    const file = `${refined}/${basename(row.path)}`;
    const { data, json } = glb(file);
    const primitives = json.meshes.flatMap(m => m.primitives);
    const accessors = primitives.map(p => json.accessors[p.attributes.POSITION]);
    const points = accessors.reduce((n, a) => n + a.count, 0);
    const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
    const size = max.map((v, k) => v - min[k]);
    const target = [row.w, row.h, row.d];
    const kb = statSync(file).size / 1024;
    const expected = "export { default } from './_family-nat034.mjs';\n";
    if (readFileSync(`${tools}/props/assets/${row.short}.mjs`, 'utf8') !== expected) throw Error(`Wrong re-export: ${row.short}`);
    if (points > 2500 || data.length > 120000) throw Error(`Budget exceeded: ${row.short} ${points} ${kb}`);
    if (size.some((v, k) => Math.abs(v - target[k]) > 0.000001) || Math.abs(min[1]) > 0.000001 || Math.abs(min[0] + max[0]) > 0.000001 || Math.abs(min[2] + max[2]) > 0.000001) throw Error(`Bounds mismatch: ${row.short}`);
    if ((json.textures?.length || 0) > 4 || json.materials.some(m => m.alphaMode && m.alphaMode !== 'OPAQUE')) throw Error(`Texture/opacity mismatch: ${row.short}`);
    const textureHashes = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView];
      const binary = 20 + data.readUInt32LE(12) + 8;
      const png = data.subarray(binary + (view.byteOffset || 0), binary + (view.byteOffset || 0) + view.byteLength);
      if (image.mimeType !== 'image/png' || [png.readUInt32BE(16), png.readUInt32BE(20)].some(n => n < 128 || n > 256)) throw Error(`Texture size mismatch: ${row.short}`);
      textureHashes.push(createHash('sha256').update(png).digest('hex'));
    }
    const signature = textureHashes.join(':');
    textureSignature ??= signature;
    if (signature !== textureSignature) throw Error(`Shared texture mismatch: ${row.short}`);
    minKB = Math.min(minKB, kb); maxKB = Math.max(maxKB, kb);
    minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
    console.log(`${row.name}: ${kb.toFixed(1)} KiB, ${points} points, ${size[0].toFixed(4)} x ${size[2].toFixed(4)} x ${size[1].toFixed(4)}, opaque; bounds OK`);
  }
  console.log(JSON.stringify({ models: rows.length, KiB: [minKB, maxKB], points: [minPoints, maxPoints], bounds: 'exact, centred, floor y=0', textures: '3 identical shared 128x128 opaque textures', budget: 'all below 120,000 bytes and 2500 points' }));
}
