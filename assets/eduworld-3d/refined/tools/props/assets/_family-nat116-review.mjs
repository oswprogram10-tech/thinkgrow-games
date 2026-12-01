// Family-local sequential runner and audit; never writes another family's files.
import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const REFINED = resolve(TOOLS, '..');
const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const RUN = `${SCRATCH}/oc/runs/nat116`;
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const command = process.argv[2] || 'check';
const only = process.argv[3];
function run(args, cwd, env = process.env) {
  const child = spawnSync(process.execPath, args, { cwd, env, stdio: 'inherit' });
  if (child.status !== 0) throw new Error(`Command failed (${child.status}): ${args.join(' ')}`);
}
function parse(file) {
  const data = readFileSync(file);
  if (data.readUInt32LE(0) !== 0x46546c67 || data.readUInt32LE(8) !== data.length) throw new Error(`Invalid GLB: ${file}`);
  const length = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + length).toString()), bin: data.subarray(28 + length) };
}

if (command === 'build') {
  for (const row of rows.filter((r) => !only || r.short.includes(only))) run(['build.mjs', '--asset', row.id], TOOLS);
} else if (command === 'render' || command === 'back') {
  const items = rows.flatMap((row) => {
    const distance = Math.max(row.h * 1.90, row.w * 2.0, row.d * 2.0);
    const view = `@${distance.toFixed(3)}@${(row.h * 0.49).toFixed(3)}`;
    return [`${row.name} 원본${view}=${SCRATCH}/refine/orig-bld/${row.short}.glb`, `${row.name} 개선${view}=${REFINED}/${basename(row.path)}`];
  });
  const views = command === 'back' ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]];
  run(['ev.cjs', `${RUN}/${command === 'back' ? 'cmp-back' : 'cmp'}.png`, ...items], `${SCRATCH}/refine`, { ...process.env, VIEWS: JSON.stringify(views) });
} else if (command === 'check' || command === 'originals') {
  const source = command === 'originals', results = [];
  let shared;
  for (const row of rows) {
    const file = source ? `${SCRATCH}/refine/orig-bld/${row.short}.glb` : `${REFINED}/${basename(row.path)}`;
    const { data, json: g, bin } = parse(file);
    const primitives = g.meshes.flatMap((mesh) => mesh.primitives);
    const positions = primitives.map((p) => g.accessors[p.attributes.POSITION]);
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const accessor of positions) {
      const view = g.bufferViews[accessor.bufferView];
      if (accessor.componentType !== 5126 || accessor.type !== 'VEC3') throw new Error(`${row.short}: unsupported position accessor`);
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const v = bin.readFloatLE((view.byteOffset || 0) + (accessor.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(v)) throw new Error(`${row.short}: non-finite position`);
        min[k] = Math.min(min[k], v); max[k] = Math.max(max[k], v);
      }
    }
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
    const sizes = [], hashes = [];
    for (const image of g.images || []) {
      const view = g.bufferViews[image.bufferView];
      const bytes = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(bytes).metadata();
      sizes.push(`${meta.width}x${meta.height}/${meta.channels}ch`);
      hashes.push(createHash('sha256').update(bytes).digest('hex'));
      if (!source && (meta.width < 128 || meta.height < 128 || meta.width > 256 || meta.height > 256 || meta.hasAlpha)) throw new Error(`${row.short}: texture size/opacity failed`);
    }
    if (!source) {
      if (!dimensions.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 0.000005) || !center.every((v) => Math.abs(v) < 0.000005)) throw new Error(`${row.short}: exact dimensions/floor/centering failed`);
      if (points > 6000 || data.length > 300 * 1024 || (g.textures || []).length > 4) throw new Error(`${row.short}: budget failed`);
      if (g.materials.some((m) => (m.alphaMode || 'OPAQUE') !== 'OPAQUE' || m.pbrMetallicRoughness.baseColorFactor[3] !== 1 || m.pbrMetallicRoughness.metallicFactor !== 0 || m.pbrMetallicRoughness.roughnessFactor !== 1)) throw new Error(`${row.short}: opaque/matte material failed`);
      if (g.materials.some((m) => m.pbrMetallicRoughness.baseColorFactor.some((v) => !Number.isFinite(v) || v < 0 || v > 1))) throw new Error(`${row.short}: material factor out of range`);
      if (shared && JSON.stringify(shared) !== JSON.stringify(hashes)) throw new Error(`${row.short}: family texture images differ`);
      shared = hashes;
      if (readFileSync(resolve(TOOLS, 'props/assets', `${row.short}.mjs`), 'utf8') !== "export { default } from './_family-nat116.mjs';\n") throw new Error(`${row.short}: forwarding module is not exact`);
    }
    const result = { name: row.name, KB: +(data.length / 1024).toFixed(1), points, dimensions: dimensions.map((v) => +v.toFixed(4)), floor: +min[1].toFixed(6), center: [center[0], center[2]].map((v) => +v.toFixed(6)), textures: sizes };
    if (source) result.colors = g.materials.map((m) => ({ name: m.name, rgba: m.pbrMetallicRoughness?.baseColorFactor }));
    console.log(JSON.stringify(result));
    results.push(result);
  }
  console.log(JSON.stringify({ models: results.length, KB: [Math.min(...results.map((r) => r.KB)), Math.max(...results.map((r) => r.KB))], points: [Math.min(...results.map((r) => r.points)), Math.max(...results.map((r) => r.points))], sharedOpaqueTextures: !source && shared.length }));
} else if (command === 'color') {
  const { data, info } = await sharp(`${RUN}/cmp.png`).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let j = 0; j < rows.length; j++) {
    const greens = [];
    for (let side = 0; side < 2; side++) {
      const sum = [0, 0, 0], chroma = [], pixelCount = { n: 0 };
      for (let y = j * 380; y < j * 380 + 260; y++) for (let x = side * 480; x < (side + 1) * 480; x++) {
        const p = (y * info.width + x) * 3, c = [data[p], data[p + 1], data[p + 2]];
        if (c[1] < c[0] + 12 || c[1] < c[2] + 12) continue;
        pixelCount.n++;
        c.forEach((v, k) => { sum[k] += v; });
        chroma.push((Math.max(...c) - Math.min(...c)) / Math.max(...c));
      }
      greens.push({ greenPixels: pixelCount.n, rgb: sum.map((v) => Math.round(v / pixelCount.n)), saturation: +(chroma.reduce((a, b) => a + b, 0) / chroma.length).toFixed(3) });
    }
    console.log(JSON.stringify({ name: rows[j].name, original: greens[0], refined: greens[1] }));
  }
} else throw new Error(`Unknown command: ${command}`);
