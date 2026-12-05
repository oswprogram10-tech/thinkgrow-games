import { readFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const run = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld348';
const originals = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const refined = fileURLToPath(new URL('../../../', import.meta.url));
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, i) => {
  const r = i % 4, c = Math.floor(i / 4);
  return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0);
});
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1];
  const m = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0,
    2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0,
    2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0,
    ...(node.translation || [0, 0, 0]), 1];
  for (let c = 0; c < 3; c++) for (let r = 0; r < 3; r++) m[c * 4 + r] *= s[c];
  return m;
}
const point = (m, p) => [0, 1, 2].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
const bounds = () => ({ min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
const extend = (b, p) => p.forEach((v, k) => { b.min[k] = Math.min(b.min[k], v); b.max[k] = Math.max(b.max[k], v); });
const nums = a => a.map(v => +v.toFixed(5));

export function inspect(file, components = false) {
  const buffer = readFileSync(file), n = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + n).toString());
  const bin = buffer.subarray(28 + n), all = bounds(), parts = [];
  const position = i => {
    const a = json.accessors[i], v = json.bufferViews[a.bufferView];
    if (a.componentType !== 5126) throw Error('Expected float positions');
    return Array.from({ length: a.count }, (_, p) => [0, 1, 2].map(k =>
      bin.readFloatLE((v.byteOffset || 0) + (a.byteOffset || 0) + p * (v.byteStride || 12) + k * 4)));
  };
  function walk(i, parent) {
    const node = json.nodes[i], m = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of json.meshes[node.mesh].primitives) {
      const b = bounds(), points = position(p.attributes.POSITION).map(v => point(m, v));
      for (const v of points) { extend(b, v); extend(all, v); }
      parts.push({ name: node.name || json.meshes[node.mesh].name || String(i), material: p.material,
        points: points.length, min: nums(b.min), max: nums(b.max) });
      if (components) {
        const a = json.accessors[p.indices], view = json.bufferViews[a.bufferView];
        const bytes = { 5121: 1, 5123: 2, 5125: 4 }[a.componentType];
        const index = q => bin.readUIntLE((view.byteOffset || 0) + (a.byteOffset || 0) + q * bytes, bytes);
        const parent = points.map((_, j) => j), welded = new Map();
        const root = j => { while (parent[j] !== j) { parent[j] = parent[parent[j]]; j = parent[j]; } return j; };
        const union = (j, k) => { parent[root(j)] = root(k); };
        points.forEach((v, j) => {
          const key = v.map(c => c.toFixed(5)).join(',');
          if (welded.has(key)) union(j, welded.get(key)); else welded.set(key, j);
        });
        for (let q = 0; q < a.count; q += 3) { union(index(q), index(q + 1)); union(index(q), index(q + 2)); }
        const groups = new Map();
        points.forEach((v, j) => {
          const key = root(j);
          if (!groups.has(key)) groups.set(key, { ...bounds(), indices: [] });
          const g = groups.get(key); extend(g, v); g.indices.push(j);
        });
        const color = p.attributes.COLOR_0 === undefined ? null : json.accessors[p.attributes.COLOR_0];
        for (const g of groups.values()) {
          const c = color && (() => {
            const v = json.bufferViews[color.bufferView], n = color.type === 'VEC4' ? 4 : 3, stride = v.byteStride || n * (color.componentType === 5126 ? 4 : 1);
            const off = (v.byteOffset || 0) + (color.byteOffset || 0) + g.indices[0] * stride;
            return [0, 1, 2].map(k => color.componentType === 5126 ? bin.readFloatLE(off + k * 4) : bin.readUInt8(off + k) / 255);
          })();
          console.log(JSON.stringify({ material: p.material, color: c && nums(c), min: nums(g.min), max: nums(g.max), vertices: g.indices.length }));
        }
      }
    }
    for (const child of node.children || []) walk(child, m);
  }
  for (const i of json.scenes[json.scene || 0].nodes) walk(i, identity());
  const points = json.meshes.reduce((s, m) => s + m.primitives.reduce((t, p) => t + json.accessors[p.attributes.POSITION].count, 0), 0);
  const images = (json.images || []).map(image => {
    const v = json.bufferViews[image.bufferView];
    return bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  });
  return { json, images, parts, min: all.min, max: all.max, points, kb: buffer.length / 1024, bytes: buffer.length };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const original = process.argv.includes('--originals');
  const rows = readFileSync(join(run, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h, entrance] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  });
  let imageHashes;
  for (const row of rows) {
    const filter = process.argv.indexOf('--short');
    if (filter >= 0 && row.short !== process.argv[filter + 1]) continue;
    const data = inspect(original ? join(originals, row.short + '.glb') : join(refined, basename(row.path)), process.argv.includes('--components'));
    const size = [data.max[0] - data.min[0], data.max[2] - data.min[2], data.max[1] - data.min[1]];
    console.log(JSON.stringify({ short: row.short, KB: +data.kb.toFixed(2), points: data.points, textures: data.json.textures?.length || 0,
      size: nums(size), catalog: [row.w, row.d, row.h], min: nums(data.min), max: nums(data.max), entrance: row.entrance }));
    if (original) {
      console.log(JSON.stringify({ materials: data.json.materials }));
      console.log(JSON.stringify({ parts: data.parts }));
    } else {
      if (data.points > 10000 || data.bytes > 450 * 1024 || (data.json.textures?.length || 0) > 6) throw Error('Bundle budget exceeded');
      const target = [row.w, row.d, row.h];
      if (size.some((n, i) => Math.abs(n - target[i]) > 1e-5) || Math.abs(data.min[1]) > 1e-6
        || Math.abs(data.min[0] + data.max[0]) > 1e-5 || Math.abs(data.min[2] + data.max[2]) > 1e-5) throw Error('Exact catalog bounds failed');
      for (const p of data.parts) if (p.min.some(n => !Number.isFinite(n)) || p.max.some(n => !Number.isFinite(n))) throw Error('Invalid geometry');
      const hashes = data.images.map(image => createHash('sha256').update(image).digest('hex'));
      if (imageHashes && JSON.stringify(hashes) !== JSON.stringify(imageHashes)) throw Error('Textures are not shared across the bundle');
      imageHashes = hashes;
      for (let i = 0; i < data.images.length; i++) {
        const { width, height } = await sharp(data.images[i]).metadata();
        if (width > (i === 0 ? 512 : 256) || height > 256) throw Error('Texture dimensions exceeded');
      }
    }
  }
  if (process.argv.includes('--pixels')) {
    const { data, info } = await sharp(join(run, 'cmp.png')).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const normal = v => { const l = Math.hypot(...v); return v.map(n => n / l); };
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const dot = (a, b) => a.reduce((s, n, k) => s + n * b[k], 0);
    function project(p, angle) {
      const c = [Math.sin(angle) * 11, 11 * .62, Math.cos(angle) * 11];
      const forward = normal([-c[0], 2.08 - c[1], -c[2]]), right = normal(cross(forward, [0, 1, 0])), up = cross(right, forward);
      const v = p.map((n, k) => n - c[k]), depth = dot(v, forward), t = Math.tan(16 * Math.PI / 180);
      return [(1 + dot(v, right) / (depth * t * 4 / 3)) * 240, (1 - dot(v, up) / (depth * t)) * 180];
    }
    function sample(x, y) {
      const out = [0, 0, 0];
      for (let yy = -2; yy <= 2; yy++) for (let xx = -2; xx <= 2; xx++) {
        const offset = ((Math.round(y) + yy) * info.width + Math.round(x) + xx) * info.channels;
        for (let k = 0; k < 3; k++) out[k] += data[offset + k] / 25;
      }
      return out.map(n => Math.round(n));
    }
    rows.forEach((row, i) => {
      const front = -.375 + (row.d - 1.25) / 2, back = -.375 - (row.d - 1.25) / 2;
      for (let view = 0; view < 2; view++) {
        const p = view ? [0, row.h > 4 ? 3.6 : 2.6, back] : [0, row.h > 4 ? 3.25 : 2.68, front];
        // The unchanged viewer's 360 px image and Korean caption make a 378 px row.
        const [x, y] = project(p, view ? Math.PI + .7 : .55), screenY = y + (i * 2 + view) * 378;
        console.log(JSON.stringify({ wallPixels: row.short, view: view ? 'back' : 'front', originalRGB: sample(x, screenY), refinedRGB: sample(x + 480, screenY) }));
      }
    });
  }
}
