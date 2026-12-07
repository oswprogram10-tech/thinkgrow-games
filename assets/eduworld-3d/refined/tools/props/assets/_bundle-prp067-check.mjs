import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { createHash } from 'node:crypto';
import { originalLook } from './_bundle-prp067-materials.mjs';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp067';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export const rows = () => readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function glb(path) {
  const bytes = readFileSync(path);
  if (bytes.readUInt32LE(0) !== 0x46546c67) throw Error(`Not a GLB: ${path}`);
  const jsonLength = bytes.readUInt32LE(12);
  return { json: JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8')), bytes };
}

export function accessor(data, index) {
  const a = data.json.accessors[index], v = data.json.bufferViews[a.bufferView];
  const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const bytesPer = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const binStart = 28 + data.bytes.readUInt32LE(12);
  const offset = binStart + (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || components * bytesPer;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: components }, (_, k) => {
    const n = data.bytes[read](offset + i * stride + k * bytesPer);
    return a.normalized ? n / ({ 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType] || 1) : n;
  }));
}

if (process.argv[2] === '--parts') {
  for (const row of rows().filter((r) => r.short.endsWith('001-v1'))) {
    const data = glb(join(ORIGINALS, row.short + '.glb'));
    console.log(row.short);
    for (const p of data.json.meshes.flatMap((m) => m.primitives)) {
      const points = accessor(data, p.attributes.POSITION), colors = accessor(data, p.attributes.COLOR_0);
      let run;
      for (let j = 0; j < points.length; j++) {
        const key = colors[j].slice(0, 3).map((v) => Math.round(v * 255)).join(',');
        if (run?.color !== key) {
          if (run) console.log(JSON.stringify(run));
          run = { color: key, start: j, count: 0, min: [...points[j]], max: [...points[j]] };
        }
        run.count++;
        points[j].forEach((v, k) => { run.min[k] = Math.min(run.min[k], v); run.max[k] = Math.max(run.max[k], v); });
      }
      console.log(JSON.stringify(run));
      if (p.material === 0) for (let i = 0; i < 360; i += 36) {
        const block = points.slice(i, i + 36);
        console.log(' block', i, 'min', [0, 1, 2].map((k) => Math.min(...block.map((p) => p[k]))), 'max', [0, 1, 2].map((k) => Math.max(...block.map((p) => p[k]))));
      }
    }
  }
} else if (process.argv[2] === '--originals') {
  for (const row of rows()) {
    const data = glb(join(ORIGINALS, row.short + '.glb')), { json } = data;
    console.log(row.short);
    json.materials.forEach((m, i) => console.log(' material', i, m.name, JSON.stringify(m.pbrMetallicRoughness)));
    json.meshes.forEach((mesh, i) => mesh.primitives.forEach((p) => {
      const a = json.accessors[p.attributes.POSITION];
      console.log(' primitive', i, mesh.name, 'material', p.material, 'points', a.count, 'bounds', a.min, a.max);
      const points = accessor(data, p.attributes.POSITION), colors = accessor(data, p.attributes.COLOR_0);
      const groups = new Map();
      colors.forEach((color, j) => {
        const rgb = color.slice(0, 3).map((v) => Math.round(v * 255));
        const key = rgb.join(','), group = groups.get(key) || { rgb, count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
        group.count++;
        points[j].forEach((v, k) => { group.min[k] = Math.min(group.min[k], v); group.max[k] = Math.max(group.max[k], v); });
        groups.set(key, group);
      });
      console.log(' vertex colours', JSON.stringify([...groups.values()].sort((a, b) => b.count - a.count).slice(0, 16)));
    }));
    console.log(' nodes', JSON.stringify(json.nodes));
  }
} else if (process.argv[2] === '--final') {
  const sharp = (await import('sharp')).default, shared = new Map();
  for (const row of rows()) {
    const path = join(REFINED, basename(row.path));
    const data = glb(path), { json } = data;
    const primitives = json.meshes.flatMap((m) => m.primitives);
    const positions = primitives.map((p) => json.accessors[p.attributes.POSITION]);
    const points = positions.reduce((sum, a) => sum + a.count, 0);
    const vertices = primitives.flatMap((p) => accessor(data, p.attributes.POSITION));
    const min = [0, 1, 2].map((k) => Math.min(...vertices.map((a) => a[k])));
    const max = [0, 1, 2].map((k) => Math.max(...vertices.map((a) => a[k])));
    const actual = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const expected = [row.w, row.d, row.h];
    const textures = json.textures?.length || 0;
    const bytes = statSync(path).size;
    if (points > 6000 || bytes > 300 * 1024 || textures > 6 ||
        actual.some((v, k) => Math.abs(v - expected[k]) > 1e-6) ||
        Math.abs(min[1]) > 1e-6 || Math.abs(min[0] + max[0]) > 1e-6 || Math.abs(min[2] + max[2]) > 1e-6) {
      throw Error(`Budget or exact bounds failed: ${row.short} ${JSON.stringify({ points, bytes, textures, min, max })}`);
    }
    const look = originalLook(row);
    const binStart = 28 + data.bytes.readUInt32LE(12);
    for (const [index, rgb] of [[0, look.panel], [1, look.wood], ...(look.rail ? [[2, look.rail]] : [])]) {
      const view = json.bufferViews[json.images[index].bufferView];
      const image = data.bytes.subarray(binStart + view.byteOffset, binStart + view.byteOffset + view.byteLength);
      const stats = await sharp(image).stats(), metadata = await sharp(image).metadata();
      if (metadata.width > 512 || metadata.height > 512) throw Error(`Oversize texture: ${row.short}`);
      const actual = stats.channels.slice(0, 3).map((c) => {
        const s = c.mean / 255;
        return 255 * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4);
      });
      if (actual.some((n, k) => Math.abs(n - rgb[k]) > 4)) {
        throw Error(`Texture hue mismatch: ${row.short}, texture ${index}, original ${rgb}, actual ${actual}`);
      }
      const key = `${index}:${rgb.join(',')}`, hash = createHash('sha256').update(image).digest('hex');
      if (shared.has(key) && shared.get(key) !== hash) throw Error(`Shared texture differs: ${key}`);
      shared.set(key, hash);
    }
    if (look.wheel) {
      const railPrimitive = primitives.find((p) => p.material === 2), rail = accessor(data, railPrimitive.attributes.POSITION);
      for (const x of look.wheel.xs) {
        const wheel = rail.filter(([vx, y, z]) => Math.abs(vx - x) < 0.09 && Math.abs(y - look.wheel.y) < 0.09 && z > row.d / 2 - 0.035);
        if (wheel.length < 175 || Math.abs(Math.max(...wheel.map((v) => v[1])) - look.wheel.y - look.wheel.radius) > 1e-5 ||
            Math.abs(Math.min(...wheel.map((v) => v[1])) - look.wheel.y + look.wheel.radius) > 1e-5) {
          throw Error(`Missing or misplaced original-size crank: ${row.short} at ${x}`);
        }
      }
    }
    const entry = readFileSync(new URL(`./${row.short}.mjs`, import.meta.url), 'utf8').trim();
    if (entry !== "export { default } from './_bundle-prp067.mjs';") throw Error(`Unexpected asset entry: ${row.short}`);
    console.log(`${row.short}: ${(bytes / 1024).toFixed(1)} KB, ${points} points, ${textures} textures; ${actual.map((v) => v.toFixed(4)).join(' x ')} (catalog ${expected.join(' x ')}), floor at ${min[1].toFixed(3)}`);
  }
  console.log('PASS: actual vertex bounds, centred footprint, floor, budgets, own-original texture colours, shared textures, and all nine archive cranks.');
}
