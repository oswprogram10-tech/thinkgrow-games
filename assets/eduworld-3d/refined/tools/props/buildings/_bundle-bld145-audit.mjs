import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const rows = readFileSync(`${RUN}/oc/runs/bld145/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function readGlb(path) {
  const data = readFileSync(path), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString());
  return { data, json, bin: data.subarray(28 + length) };
}

export function values(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const bytes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const method = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  return Array.from({ length: a.count * width }, (_, i) => glb.bin[method]((view.byteOffset || 0) + (a.byteOffset || 0) + Math.floor(i / width) * (view.byteStride || bytes * width) + (i % width) * bytes));
}

const fmt = (v) => v.map((n) => +n.toFixed(5));
if (process.argv[1]?.endsWith('_bundle-bld145-audit.mjs')) {
  const original = process.argv.includes('--original');
  let firstImages;
  for (const row of rows) {
    const path = original ? `${RUN}/refine/orig-bld/${row.short}.glb` : `/home/user/thinkgrow-games/assets/eduworld-3d/refined/${basename(row.path)}`;
    const g = readGlb(path), j = g.json, primitives = j.meshes.flatMap((m) => m.primitives);
    const points = primitives.reduce((n, p) => n + j.accessors[p.attributes.POSITION].count, 0);
    const bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (const p of primitives) {
      const a = j.accessors[p.attributes.POSITION];
      for (let k = 0; k < 3; k++) {
        bounds.min[k] = Math.min(bounds.min[k], a.min[k]);
        bounds.max[k] = Math.max(bounds.max[k], a.max[k]);
      }
    }
    const size = [0, 2, 1].map((k) => bounds.max[k] - bounds.min[k]);
    console.log(`${row.short}: ${(g.data.length / 1024).toFixed(1)} KB; ${points} points; ${j.images?.length || 0} textures`);
    console.log(`  size ${fmt(size).join(' x ')}; catalog ${row.w} x ${row.d} x ${row.h}; min ${fmt(bounds.min)}; max ${fmt(bounds.max)}; entrance ${JSON.stringify(row.entrance)}`);
    if (original) {
      console.log('  nodes', JSON.stringify(j.nodes));
      primitives.forEach((p, i) => {
        const m = j.materials[p.material], a = j.accessors[p.attributes.POSITION];
        console.log(`  ${i}: ${m?.name || p.material}; ${a.count} points; min ${fmt(a.min)}; max ${fmt(a.max)}; material ${JSON.stringify(m)}`);
        if (process.argv.includes('--colors')) {
          const pos = values(g, p.attributes.POSITION), colors = values(g, p.attributes.COLOR_0);
          const channels = j.accessors[p.attributes.COLOR_0].type === 'VEC4' ? 4 : 3, groups = new Map();
          for (let v = 0; v < a.count; v++) {
            const color = fmt(colors.slice(v * channels, v * channels + channels)).join(',');
            if (!groups.has(color)) groups.set(color, { count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], y: new Set() });
            const group = groups.get(color); group.count++;
            group.y.add(+pos[v * 3 + 1].toFixed(4));
            for (let k = 0; k < 3; k++) {
              group.min[k] = Math.min(group.min[k], pos[v * 3 + k]);
              group.max[k] = Math.max(group.max[k], pos[v * 3 + k]);
            }
          }
          for (const [color, c] of groups) console.log(`    color ${color}: ${c.count}; min ${fmt(c.min)}; max ${fmt(c.max)}; y ${[...c.y].sort((a, b) => a - b)}`);
        }
        if (process.argv.includes('--landmarks')) {
          const pos = values(g, p.attributes.POSITION), roof = new Set();
          for (let v = 0; v < a.count; v++) if (pos[v * 3 + 1] > 3.37) roof.add(fmt(pos.slice(v * 3, v * 3 + 3)).join(','));
          console.log('    upper landmarks', [...roof].join('; '));
        }
      });
    } else {
      const exact = size.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 0.00001);
      const centered = Math.abs(bounds.min[0] + bounds.max[0]) < 0.00001 && Math.abs(bounds.min[2] + bounds.max[2]) < 0.00001;
      if (points > 10000 || g.data.length > 450 * 1024 || (j.images?.length || 0) > 6 || !exact || !centered || Math.abs(bounds.min[1]) > 0.00001) throw new Error(`Budget, size or placement failed for ${row.short}`);
      const imageHashes = [], dimensions = [];
      for (const [i, image] of (j.images || []).entries()) {
        const view = j.bufferViews[image.bufferView], imageData = g.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
        imageHashes.push(createHash('sha256').update(imageData).digest('hex'));
        const { width, height } = await sharp(imageData).metadata(), limit = i === 3 ? 512 : 256;
        if (width > limit || height > limit) throw new Error(`Oversized texture ${i}: ${width}x${height}`);
        dimensions.push(`${width}x${height}`);
      }
      firstImages ??= imageHashes;
      if (JSON.stringify(imageHashes) !== JSON.stringify(firstImages)) throw new Error('Textures are not shared across the bundle');
      const glass = j.materials.find((m) => m.name === 'original opaque teal glazing');
      if (JSON.stringify(glass?.pbrMetallicRoughness.baseColorFactor) !== JSON.stringify([0.3467, 0.62396, 0.55834, 1]) || glass.alphaMode) throw new Error('Original flat glass was changed');
      const manifest = JSON.parse(readFileSync(`/home/user/thinkgrow-games/assets/eduworld-3d/refined/manifest/building-${row.short}.json`, 'utf8'));
      if (manifest[row.id]?.file !== basename(row.path)) throw new Error('Manifest points at the wrong model');
      console.log(`  PASS: exact dimensions, centered, y=0, budgets, original flat glass, manifest; shared textures ${dimensions.join(', ')}`);
    }
  }
}
