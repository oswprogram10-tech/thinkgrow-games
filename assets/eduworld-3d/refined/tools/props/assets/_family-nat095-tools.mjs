// Inspection, sequential builds, and local visual checks for this rock family only.
import { readFileSync, statSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/nat095';
const REF = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
const TOOLS = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = resolve(TOOLS, '..');
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function glb(file) {
  const buffer = readFileSync(file), length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.toString('utf8', 20, 20 + length));
  return { json, bin: buffer.subarray(28 + length), bytes: buffer.length };
}

function accessor(g, index) {
  const a = g.json.accessors[index], v = g.json.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const sizes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
  const methods = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
  const size = sizes[a.componentType], stride = v.byteStride || n * size;
  const offset = (v.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => g.bin[methods[a.componentType]](offset + i * stride + k * size)));
}

function bounds(points) {
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  return { min, max, size: max.map((v, k) => v - min[k]) };
}

function components(g) {
  const out = [];
  for (const m of g.json.meshes) for (const p of m.primitives) {
    const pos = accessor(g, p.attributes.POSITION), parent = pos.map((_, i) => i), welded = new Map();
    const root = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
    const join = (a, b) => { parent[root(a)] = root(b); };
    pos.forEach((v, i) => { const key = v.map((x) => x.toFixed(5)).join(','); if (welded.has(key)) join(i, welded.get(key)); else welded.set(key, i); });
    const idx = p.indices === undefined ? pos.map((_, i) => i) : accessor(g, p.indices).flat();
    for (let i = 0; i < idx.length; i += 3) { join(idx[i], idx[i + 1]); join(idx[i], idx[i + 2]); }
    const groups = new Map();
    pos.forEach((v, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(v); });
    for (const points of groups.values()) out.push({ material: p.material, points: points.length, ...bounds(points) });
  }
  return out.map((c) => ({ ...c, min: c.min.map((v) => +v.toFixed(4)), max: c.max.map((v) => +v.toFixed(4)), size: c.size.map((v) => +v.toFixed(4)) }));
}

const op = process.argv[2], ids = process.argv.slice(3).map(Number);
const selected = ids.length ? rows.filter((_, i) => ids.includes(i + 1)) : rows;
if (op === 'originals') {
  for (const row of selected) {
    const g = glb(`${REF}/orig-bld/${row.short}.glb`);
    const colors = g.json.meshes.flatMap((m) => m.primitives.map((p) => {
      if (p.attributes.COLOR_0 === undefined) return null;
      const a = g.json.accessors[p.attributes.COLOR_0], cs = accessor(g, p.attributes.COLOR_0);
      const scale = a.componentType === 5121 ? 1 : 255;
      return { material: p.material, mean: [0, 1, 2].map((k) => Math.round(cs.reduce((sum, c) => sum + c[k], 0) / cs.length * scale)), first: cs.slice(0, 3).map((c) => c.slice(0, 3).map((x) => Math.round(x * scale))) };
    }));
    console.log(JSON.stringify({ name: row.name, colors, components: components(g) }));
  }
} else if (op === 'build') {
  for (const row of selected) {
    const result = spawnSync(process.execPath, ['build.mjs', '--asset', row.id], { cwd: TOOLS, stdio: 'inherit' });
    if (result.status !== 0) process.exit(result.status || 1);
  }
} else if (op === 'render' || op === 'render-originals') {
  const items = [];
  for (const row of selected) {
    const options = `@${row.h > 1 ? '5.0' : '5.4'}@${row.h > 1 ? '.66' : '.28'}`;
    items.push(`${row.name} 원본${options}=${REF}/orig-bld/${row.short}.glb`);
    if (op === 'render') items.push(`${row.name} 개선${options}=${OUT}/${basename(row.path)}`);
  }
  const result = spawnSync(process.execPath, ['ev.cjs', `${RUN}/${op === 'render' ? 'cmp' : 'remaining-originals'}.png`, ...items], {
    cwd: REF, stdio: 'inherit', env: { ...process.env, VIEWS: process.env.NAT095_VIEWS || JSON.stringify([['앞', .55]]) },
  });
  process.exit(result.status || 0);
} else if (op === 'audit') {
  let minKB = Infinity, maxKB = 0, minPoints = Infinity, maxPoints = 0;
  for (const row of selected) {
    const file = `${OUT}/${basename(row.path)}`, g = glb(file), j = g.json;
    const indices = new Set(j.meshes.flatMap((m) => m.primitives.map((p) => p.attributes.POSITION)));
    const points = [...indices].reduce((sum, i) => sum + j.accessors[i].count, 0);
    const ps = [...indices].flatMap((i) => accessor(g, i)), b = bounds(ps);
    const want = [row.w, row.h, row.d], error = Math.max(...b.size.map((v, k) => Math.abs(v - want[k])));
    const centerError = Math.max(Math.abs(b.min[1]), Math.abs(b.min[0] + b.max[0]), Math.abs(b.min[2] + b.max[2]));
    const images = [];
    for (const image of j.images || []) {
      const v = j.bufferViews[image.bufferView], bytes = g.bin.subarray(v.byteOffset, v.byteOffset + v.byteLength);
      const meta = await sharp(bytes).metadata();
      images.push({ width: meta.width, height: meta.height, alpha: meta.hasAlpha });
    }
    const opaque = j.materials.every((m) => !m.alphaMode || m.alphaMode === 'OPAQUE');
    const ok = points <= 3000 && g.bytes <= 150 * 1024 && images.length <= 4 && images.every((i) => i.width >= 128 && i.width <= 256 && i.height >= 128 && i.height <= 256 && !i.alpha) && opaque && error < .00001 && centerError < .00001;
    const entrySource = readFileSync(`${TOOLS}/props/assets/${row.short}.mjs`, 'utf8');
    const entryOK = entrySource === "export { default } from './_family-nat095.mjs';\n";
    const normalsOK = j.meshes.every((m) => m.primitives.every((p) => accessor(g, p.attributes.NORMAL).every((n) => n.every(Number.isFinite) && Math.abs(Math.hypot(...n) - 1) < .00001)));
    if (!entryOK || !normalsOK) process.exitCode = 1;
    console.log(JSON.stringify({ name: row.name, KB: +(statSync(file).size / 1024).toFixed(2), points, dimensionsWxDxH: [b.size[0], b.size[2], b.size[1]].map((x) => +x.toFixed(4)), floor: b.min[1], error, centerError, images, opaque, entryOK, normalsOK, ok: ok && entryOK && normalsOK }));
    if (!ok) process.exitCode = 1;
    minKB = Math.min(minKB, g.bytes / 1024); maxKB = Math.max(maxKB, g.bytes / 1024);
    minPoints = Math.min(minPoints, points); maxPoints = Math.max(maxPoints, points);
  }
  console.log(JSON.stringify({ rangeKB: [minKB, maxKB].map((v) => +v.toFixed(2)), rangePoints: [minPoints, maxPoints] }));
} else {
  throw new Error('Expected originals, build, render, render-originals, or audit.');
}
