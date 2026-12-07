// Family-local build, binary-budget audit, and game-loader comparison tools.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const tools = fileURLToPath(new URL('../../', import.meta.url));
const refined = resolve(tools, '..');
const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat041`;
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const [mode = 'audit', ...args] = process.argv.slice(2);
const selected = args.length ? args.map(Number).map(i => rows[i]) : rows;
function execute(file, argv, cwd, env = process.env) {
  const result = spawnSync(process.execPath, [file, ...argv], { cwd, env, stdio: 'inherit' });
  if (result.status !== 0) throw Error(`Command failed: ${file} (${result.status})`);
}
function glb(file) {
  const bytes = readFileSync(file);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  return { bytes, json };
}
if (mode === 'build') {
  for (const row of selected) execute('build.mjs', ['--asset', row.id], tools);
} else if (mode === 'originals' || mode === 'render') {
  const items = selected.flatMap(row => {
    const distance = (Math.max(row.w, row.d, row.h) * 2.5).toFixed(3);
    const target = (row.h * 0.43).toFixed(3);
    const label = row.name.split(' · ')[0];
    const original = `${label} 원본@${distance}@${target}=${scratch}/refine/orig-bld/${row.short}.glb`;
    return mode === 'originals' ? [original] : [original, `${label} 개선@${distance}@${target}=${refined}/${basename(row.path)}`];
  });
  execute('ev.cjs', [`${run}/cmp.png`, ...items], `${scratch}/refine`, {
    ...process.env, VIEWS: JSON.stringify([['앞', 0.55]])
  });
} else if (mode === 'inspect') {
  for (const row of selected) {
    const { json } = glb(`${scratch}/refine/orig-bld/${row.short}.glb`);
    console.log(JSON.stringify({ name: row.name, materials: json.materials.map(m => ({
      name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor,
      texture: m.pbrMetallicRoughness?.baseColorTexture
    })) }));
  }
} else if (mode === 'audit') {
  let failed = false;
  const imageHashes = new Set();
  const results = selected.map(row => {
    const { bytes, json } = glb(`${refined}/${basename(row.path)}`);
    const positions = json.meshes.flatMap(m => m.primitives).map(p => json.accessors[p.attributes.POSITION]);
    const points = positions.reduce((n, p) => n + p.count, 0);
    const binaryStart = 20 + bytes.readUInt32LE(12) + 8;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let finite = true;
    for (const accessor of positions) {
      const view = json.bufferViews[accessor.bufferView];
      const start = binaryStart + (view.byteOffset || 0) + (accessor.byteOffset || 0);
      for (let i = 0; i < accessor.count; i++) for (let k = 0; k < 3; k++) {
        const value = bytes.readFloatLE(start + i * (view.byteStride || 12) + k * 4);
        if (!Number.isFinite(value)) finite = false;
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const sizeOK = dimensions.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 1e-6);
    const centerOK = Math.abs(min[1]) < 1e-7 && Math.abs(min[0] + max[0]) < 1e-7 && Math.abs(min[2] + max[2]) < 1e-7;
    const opaque = json.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const wrappersOK = readFileSync(resolve(tools, 'props/assets', `${row.short}.mjs`), 'utf8') === "export { default } from './_family-nat041.mjs';\n";
    const manifest = JSON.parse(readFileSync(resolve(refined, 'manifest', `asset-${row.short}.json`), 'utf8'))[row.id];
    const manifestOK = manifest?.file === basename(row.path) && manifest?.path === row.path && Boolean(manifest?.refines);
    const textureSizes = (json.images || []).map(image => {
      const view = json.bufferViews[image.bufferView];
      const start = 20 + bytes.readUInt32LE(12) + 8 + (view.byteOffset || 0);
      const png = bytes.subarray(start, start + view.byteLength);
      imageHashes.add(createHash('sha256').update(png).digest('hex'));
      return image.mimeType === 'image/png' ? [png.readUInt32BE(16), png.readUInt32BE(20)] : [];
    });
    const ok = points <= 2500 && bytes.length <= 120 * 1024 && (json.textures?.length || 0) <= 4 && sizeOK && centerOK && finite && opaque && wrappersOK && manifestOK && textureSizes.every(s => s.length && s.every(v => v >= 128 && v <= 256));
    if (!ok) failed = true;
    const result = { name: row.name, short: row.short, KB: +(bytes.length / 1024).toFixed(2), points, dimensions: dimensions.map(v => +v.toFixed(6)), floor: min[1], centered: centerOK, textures: textureSizes, ok };
    console.log(JSON.stringify(result));
    return result;
  });
  console.log(JSON.stringify({ models: results.length, KB: [Math.min(...results.map(r => r.KB)), Math.max(...results.map(r => r.KB))], points: [Math.min(...results.map(r => r.points)), Math.max(...results.map(r => r.points))], sharedTextures: imageHashes.size, maxTexturesPerModel: Math.max(...results.map(r => r.textures.length)), allOK: !failed }));
  if (failed) process.exitCode = 1;
} else throw Error(`Unknown mode: ${mode}`);
