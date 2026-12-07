// Family-local build, comparison, and GLB budget inspection. No shared tooling is modified.
import { readFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const run = `${scratch}/oc/runs/nat065`;
const tools = fileURLToPath(new URL('../..', import.meta.url));
const refined = resolve(tools, '..');
const rows = readFileSync(`${run}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});
const mode = process.argv[2] || 'audit';
const selection = process.argv[3]?.split(',').map(Number);
const chosen = selection ? selection.map(i => rows[i]) : rows;

function glbInfo(row, original = false) {
  const path = original ? `${scratch}/refine/orig-bld/${row.short}.glb` : `${refined}/${basename(row.path)}`;
  const buffer = readFileSync(path);
  const json = JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)).toString('utf8'));
  const primitives = json.meshes.flatMap(mesh => mesh.primitives);
  const positions = [...new Set(primitives.map(p => p.attributes.POSITION))].map(i => json.accessors[i]);
  const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p.min?.[k] ?? NaN)));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p.max?.[k] ?? NaN)));
  const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const binaryStart = 28 + buffer.readUInt32LE(12);
  const images = (json.images || []).map(image => {
    const view = json.bufferViews[image.bufferView], start = binaryStart + (view.byteOffset || 0);
    const data = buffer.subarray(start, start + view.byteLength);
    return { width: data.readUInt32BE(16), height: data.readUInt32BE(20), bytes: data.length,
      sha256: createHash('sha256').update(data).digest('hex') };
  });
  if (!original) for (const primitive of primitives) {
    const count = json.accessors[primitive.attributes.POSITION].count;
    for (const attribute of ['NORMAL', 'TEXCOORD_0', 'COLOR_0']) {
      if (json.accessors[primitive.attributes[attribute]]?.count !== count) throw Error(`Invalid ${attribute}: ${row.short}`);
    }
  }
  return { name: row.name, short: row.short, KB: +(buffer.length / 1024).toFixed(2), bytes: buffer.length,
    points, size: size.map(n => +n.toFixed(7)), min: min.map(n => +n.toFixed(7)),
    max: max.map(n => +n.toFixed(7)), textures: json.textures?.length || 0, images,
    materials: json.materials.map(m => ({ name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor,
      alpha: m.alphaMode || 'OPAQUE' })) };
}

if (mode === 'originals' || mode === 'audit') {
  const result = chosen.map(row => glbInfo(row, mode === 'originals'));
  for (const info of result) console.log(JSON.stringify(mode === 'originals' ? info : {
    name: info.name, short: info.short, KB: info.KB, bytes: info.bytes, points: info.points, size: info.size, min: info.min,
    textures: info.textures, textureSize: info.images.map(image => `${image.width}x${image.height}`),
  }));
  if (mode === 'audit') {
    for (let i = 0; i < chosen.length; i++) {
      const info = result[i], row = chosen[i];
      if (info.points > 2500 || info.bytes > 120000 || info.textures > 4) throw Error(`Budget: ${row.short}`);
      if (info.materials.some(m => m.alpha !== 'OPAQUE' || (m.color?.[3] ?? 1) !== 1)) throw Error(`Transparency: ${row.short}`);
      if (info.images.some(image => image.width < 128 || image.width > 256 || image.height < 128 || image.height > 256)) throw Error(`Texture size: ${row.short}`);
      if (info.size.some((n, k) => Math.abs(n - [row.w, row.d, row.h][k]) > 1e-6)) throw Error(`Size: ${row.short}`);
      if (Math.abs(info.min[1]) > 1e-6 || Math.abs(info.min[0] + info.max[0]) > 1e-6 || Math.abs(info.min[2] + info.max[2]) > 1e-6) throw Error(`Placement: ${row.short}`);
      if (readFileSync(fileURLToPath(new URL(`./${row.short}.mjs`, import.meta.url)), 'utf8') !== "export { default } from './_family-nat065.mjs';\n") throw Error(`Wrapper: ${row.short}`);
    }
    if (new Set(result.flatMap(info => info.images.map(image => image.sha256))).size !== 1) throw Error('Atlas was not reused');
    console.log(JSON.stringify({ models: result.length, KB: [Math.min(...result.map(x => x.KB)), Math.max(...result.map(x => x.KB))],
      points: [Math.min(...result.map(x => x.points)), Math.max(...result.map(x => x.points))], allPassed: true }));
  }
} else if (mode === 'build') {
  for (const row of chosen) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: tools, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
  }
} else if (mode === 'compare' || mode === 'view-original') {
  const sample = selection ? chosen : [rows[0], rows[2], rows[6], rows[8], rows[10], rows[12]];
  if (sample.length > 6) throw Error('At most six species per comparison');
  const labels = sample.flatMap(row => {
    const distance = (Math.max(row.w, row.d, row.h * 1.35) * 2.15).toFixed(3);
    const aim = Math.max(0.012, row.h * 0.43).toFixed(3);
    const original = `${row.name} 원본@${distance}@${aim}=${scratch}/refine/orig-bld/${row.short}.glb`;
    return mode === 'view-original' ? [original] : [original, `${row.name} 개선@${distance}@${aim}=${refined}/${basename(row.path)}`];
  });
  const filename = process.argv[4] || 'cmp.png';
  const views = process.env.NAT065_BACK ? [['뒤', Math.PI + 0.7]] : [['앞', 0.55]];
  const result = spawnSync(process.execPath, ['ev.cjs', `${run}/${filename}`, ...labels], {
    cwd: `${scratch}/refine`, stdio: 'inherit', env: { ...process.env, VIEWS: JSON.stringify(views) },
  });
  if (result.status !== 0) process.exit(result.status || 1);
  console.log(`${run}/${filename}`);
} else throw Error(`Unknown mode: ${mode}`);
