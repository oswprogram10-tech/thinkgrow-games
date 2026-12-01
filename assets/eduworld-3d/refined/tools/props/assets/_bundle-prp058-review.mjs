import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = join(scratch, 'oc/runs/prp058');
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(path) {
  const data = readFileSync(path);
  if (data.readUInt32LE(0) !== 0x46546c67) throw Error(`Invalid GLB: ${path}`);
  const jsonLength = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + jsonLength).toString()), bin: 28 + jsonLength };
}

const mode = process.argv[2] || 'audit';
if (mode === 'color-check') {
  const samples = [];
  const meta = await sharp(join(run, 'cmp.png')).metadata();
  for (const [label, left, top] of [['original-left', 142, 1202], ['refined-left', 564, 1202],
    ['original-right', 218, 1210], ['refined-right', 640, 1210]]) {
    const crop = await sharp(join(run, 'cmp.png')).extract({ left: Math.round(left * meta.width / 842),
      top: Math.round(top * meta.height / 2000), width: 12, height: 12 }).toBuffer();
    const stats = await sharp(crop).stats();
    samples.push({ label, rgb: stats.channels.slice(0, 3).map(c => +c.mean.toFixed(2)) });
  }
  console.log(JSON.stringify({ width: meta.width, height: meta.height, samples }));
} else if (mode === 'sample') {
  const row = rows.find(r => r.short === 'interior-200-vanity-cabinet-001-v1');
  const { data, json, bin } = glb(join(scratch, 'refine/orig-bld', `${row.short}.glb`));
  const read = (index, vertex, components) => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    if (a.componentType !== 5126) throw Error('Expected floating-point source attributes.');
    const start = bin + (v.byteOffset || 0) + (a.byteOffset || 0) + vertex * (v.byteStride || components * 4);
    return Array.from({ length: components }, (_, k) => data.readFloatLE(start + k * 4));
  };
  const samples = [];
  for (const mesh of json.meshes) for (const p of mesh.primitives) {
    const material = json.materials[p.material];
    if (p.attributes.COLOR_0 === undefined) continue;
    const found = new Map();
    for (let i = 0; i < json.accessors[p.attributes.POSITION].count; i++) {
      const [x, y, z] = read(p.attributes.POSITION, i, 3);
      const normal = read(p.attributes.NORMAL, i, 3);
      if (y < 0.044 || y > 0.636 || Math.abs(z - 0.284) > 0.0001 || Math.abs(x) < 0.01 || normal[2] < 0.99) continue;
      const color = read(p.attributes.COLOR_0, i, 4);
      const rgb = color.slice(0, 3).map(n => +(n * 255).toFixed(4));
      const key = rgb.join(',');
      const entry = found.get(key) || { rgb, color, vertices: 0 };
      entry.vertices++;
      found.set(key, entry);
    }
    if (found.size) samples.push({ material: material.name, factor: material.pbrMetallicRoughness.baseColorFactor,
      samples: [...found.values()].sort((a, b) => b.vertices - a.vertices) });
  }
  console.log(JSON.stringify({ short: row.short, samples }));
} else if (mode === 'inspect') {
  for (const row of rows) {
    const { data, json, bin } = glb(join(scratch, 'refine/orig-bld', `${row.short}.glb`));
    console.log(JSON.stringify({ short: row.short, nodes: json.nodes,
      materials: json.materials?.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor })),
      meshes: json.meshes.map(m => ({ name: m.name, parts: m.primitives.map(p => {
        const a = json.accessors[p.attributes.POSITION];
        const view = json.bufferViews[a.bufferView], chunks = [];
        for (let start = 0; start < a.count; start += 36) {
          const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
          for (let i = start; i < Math.min(start + 36, a.count); i++) for (let k = 0; k < 3; k++) {
            const n = data.readFloatLE(bin + (view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || 12) + k * 4);
            min[k] = Math.min(min[k], n); max[k] = Math.max(max[k], n);
          }
          chunks.push({ min: min.map(n => +n.toFixed(4)), max: max.map(n => +n.toFixed(4)) });
        }
        return { material: p.material, count: a.count, min: a.min, max: a.max, chunks };
      }) })) }));
  }
} else if (mode === 'build') {
  for (const row of rows) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: join(refined, 'tools'), stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
  }
} else if (mode === 'render') {
  const back = process.argv.includes('--back');
  const args = [join(scratch, 'refine/ev.cjs'), join(run, 'cmp.png')];
  for (const row of rows) {
    args.push(`${row.name} 원본@2.9@0.69=orig-bld/${row.short}.glb`);
    args.push(`${row.name} 개선@2.9@0.69=${join(refined, basename(row.path))}`);
  }
  const result = spawnSync(process.execPath, args, { cwd: join(scratch, 'refine'),
    env: { ...process.env, VIEWS: JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + 0.7 : 0.55]]) }, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
  console.log(`Rendered ${back ? 'back' : 'front'} pairs: ${join(run, 'cmp.png')}`);
} else if (mode === 'audit') {
  let sharedImages;
  for (const row of rows) {
    const { data, json, bin } = glb(join(refined, basename(row.path)));
    let points = 0;
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const mesh of json.meshes) for (const p of mesh.primitives) {
      const a = json.accessors[p.attributes.POSITION];
      points += a.count;
      const v = json.bufferViews[a.bufferView];
      for (let i = 0; i < a.count; i++) for (let k = 0; k < 3; k++) {
        const value = data.readFloatLE(bin + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12) + 4 * k);
        if (!Number.isFinite(value)) throw Error(`Invalid coordinate: ${row.short}`);
        min[k] = Math.min(min[k], value); max[k] = Math.max(max[k], value);
      }
    }
    const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const dimensions = [row.w, row.d, row.h];
    const textures = json.textures?.length || 0;
    const imageChecks = [];
    for (const image of json.images || []) {
      const view = json.bufferViews[image.bufferView], start = bin + (view.byteOffset || 0);
      const content = data.subarray(start, start + view.byteLength), meta = await sharp(content).metadata();
      imageChecks.push({ width: meta.width, height: meta.height, hash: createHash('sha256').update(content).digest('hex') });
    }
    const signatures = JSON.stringify(imageChecks.map(i => i.hash));
    sharedImages ??= signatures;
    const imageReuse = signatures === sharedImages;
    const manifest = JSON.parse(readFileSync(join(refined, 'manifest', `asset-${row.short}.json`), 'utf8'));
    const manifestOK = manifest[row.id]?.file === basename(row.path) && manifest[row.id]?.path === row.path;
    const opaque = json.materials.every(m => (!m.alphaMode || m.alphaMode === 'OPAQUE') && (m.pbrMetallicRoughness?.baseColorFactor?.[3] ?? 1) === 1);
    const center = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
    const ok = points <= 6000 && data.length <= 300000 && textures <= 6 &&
      size.every((n, i) => Math.abs(n - dimensions[i]) < 1e-6) && Math.abs(min[1]) < 1e-6 && center.every(n => Math.abs(n) < 1e-6) &&
      imageReuse && manifestOK && opaque && imageChecks.every(i => i.width <= 512 && i.height <= 512);
    console.log(JSON.stringify({ short: row.short, sha256: createHash('sha256').update(data).digest('hex'), KB: +(data.length / 1024).toFixed(2), bytes: data.length,
      points, textures, maxTextureSize: Math.max(...imageChecks.flatMap(i => [i.width, i.height])), imageReuse, manifestOK, opaque,
      size: size.map(n => +n.toFixed(7)), floor: +min[1].toFixed(8), center, ok }));
    if (!ok) process.exitCode = 1;
  }
} else throw Error(`Unknown review mode: ${mode}`);
