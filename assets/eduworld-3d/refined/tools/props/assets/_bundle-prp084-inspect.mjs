import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp084';
export const ORIGINAL = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';

export function rows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}

export function glb(path) {
  const bytes = readFileSync(path);
  const length = bytes.readUInt32LE(12);
  return { json: JSON.parse(bytes.subarray(20, 20 + length).toString()), bytes };
}

export function vertexColours(path, coordinates = false) {
  const { json: j, bytes } = glb(path);
  const bin = 28 + bytes.readUInt32LE(12);
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
  const lengths = { 5121: 1, 5123: 2, 5126: 4 };
  const read = (index, n) => {
    const a = j.accessors[index], v = j.bufferViews[a.bufferView], size = lengths[a.componentType];
    const offset = bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + n * (v.byteStride ?? size * widths[a.type]);
    return Array.from({ length: widths[a.type] }, (_, k) => {
      const value = a.componentType === 5126 ? bytes.readFloatLE(offset + k * size) :
        a.componentType === 5123 ? bytes.readUInt16LE(offset + k * size) : bytes.readUInt8(offset + k);
      return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    });
  };
  const groups = new Map();
  for (const mesh of j.meshes) for (const p of mesh.primitives) {
    if (p.attributes.COLOR_0 === undefined) continue;
    for (let n = 0; n < j.accessors[p.attributes.POSITION].count; n++) {
      const color = read(p.attributes.COLOR_0, n).map(v => +v.toFixed(5));
      const pos = read(p.attributes.POSITION, n), key = color.join(',');
      const group = groups.get(key) ?? { color, points: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], ...(coordinates ? { coordinates: [new Set(), new Set(), new Set()] } : {}) };
      group.points++;
      for (let k = 0; k < 3; k++) { group.min[k] = Math.min(group.min[k], pos[k]); group.max[k] = Math.max(group.max[k], pos[k]); if (coordinates) group.coordinates[k].add(+pos[k].toFixed(5)); }
      groups.set(key, group);
    }
  }
  return [...groups.values()].sort((a, b) => b.points - a.points).map(g => coordinates ? { ...g, coordinates: g.coordinates.map(s => [...s].sort((a, b) => a - b)) } : g);
}

export function summary(row, original = false) {
  const path = original ? `${ORIGINAL}/${row.short}.glb` : `${REFINED}/${basename(row.path)}`;
  const { json: j } = glb(path);
  const primitives = j.meshes.flatMap(m => m.primitives);
  const points = primitives.reduce((n, p) => n + j.accessors[p.attributes.POSITION].count, 0);
  const min = [0, 1, 2].map(k => Math.min(...primitives.map(p => j.accessors[p.attributes.POSITION].min[k])));
  const max = [0, 1, 2].map(k => Math.max(...primitives.map(p => j.accessors[p.attributes.POSITION].max[k])));
  return {
    short: row.short, bytes: statSync(path).size, KB: +(statSync(path).size / 1024).toFixed(2), points,
    textures: j.textures?.length ?? 0, bounds: { min, max },
    size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]],
    materials: j.materials.map((m, i) => ({ index: i, name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor,
      texture: m.pbrMetallicRoughness?.baseColorTexture,
      parts: primitives.filter(p => p.material === i).map(p => ({ points: j.accessors[p.attributes.POSITION].count,
        min: j.accessors[p.attributes.POSITION].min, max: j.accessors[p.attributes.POSITION].max })) })),
    nodes: original ? j.nodes : undefined,
  };
}

async function audit(row) {
  const { json: j, bytes } = glb(`${REFINED}/${basename(row.path)}`);
  const bin = 28 + bytes.readUInt32LE(12), hashes = [], sizes = [], means = [];
  for (const image of j.images) {
    const view = j.bufferViews[image.bufferView], start = bin + (view.byteOffset ?? 0);
    const imageBytes = bytes.subarray(start, start + view.byteLength);
    hashes.push(createHash('sha256').update(imageBytes).digest('hex'));
    const { data, info } = await sharp(imageBytes).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    sizes.push([info.width, info.height]);
    const sums = [0, 0, 0];
    for (let n = 0; n < data.length; n += info.channels) for (let k = 0; k < 3; k++) {
      const s = data[n + k] / 255; sums[k] += s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
    }
    means.push(sums.map(v => v / (info.width * info.height)));
  }
  const colors = vertexColours(`${ORIGINAL}/${row.short}.glb`);
  const isCart = row.short.includes('kitchen-cart-');
  const expected = [
    ['Source ivory laminate', colors.find(g => g.color[0] > .8)?.color],
    ['Source coloured doors and shelf lips', colors.find(g => isCart ? g.min[1] > .19 && g.min[1] < .20 : g.min[1] > .012 && g.min[1] < .013)?.color],
    ['Source blue grey hardware', colors.find(g => isCart ? g.min[1] > .04 && g.min[1] < .045 : g.min[1] > .29 && g.min[1] < .31)?.color],
    ...(!isCart ? [['Source warm oak carcass', colors.find(g => g.color[0] > .6 && g.color[0] < .7 && g.color[2] < .3)?.color]] : []),
  ];
  const colorErrors = expected.map(([name, wanted]) => {
    if (!wanted) throw new Error(`${row.short}: missing original colour ${name}`);
    const pbr = j.materials.find(m => m.name === name).pbrMetallicRoughness;
    const average = means[pbr.baseColorTexture.index];
    return { name, maxLinearError: Math.max(...average.map((v, k) => Math.abs(v * pbr.baseColorFactor[k] - wanted[k]))) };
  });
  const valid = sizes.every(([w, h]) => w <= 512 && h <= 512) &&
    j.materials.every(m => !m.alphaMode || m.alphaMode === 'OPAQUE') &&
    colorErrors.every(c => c.maxLinearError < .00001);
  if (!valid) process.exitCode = 1;
  return { short: row.short, valid, imageSizes: sizes, colorErrors, textureHashes: hashes };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--audit')) {
    let first;
    for (const row of rows()) {
      const result = await audit(row);
      first ??= result.textureHashes;
      result.identicalBundleTextures = result.textureHashes.every((hash, i) => hash === first[i]);
      if (!result.identicalBundleTextures) process.exitCode = 1;
      delete result.textureHashes;
      console.log(JSON.stringify(result));
    }
    process.exit(process.exitCode ?? 0);
  }
  if (process.argv.includes('--render')) {
    const back = process.argv.includes('--back');
    const args = rows().flatMap(row => [
      `${row.name} 원본@3.2@0.39=orig-bld/${row.short}.glb`,
      `${row.name} 개선@3.2@0.39=${REFINED}/${basename(row.path)}`,
    ]);
    const render = spawnSync(process.execPath, ['ev.cjs', `${RUN}/cmp.png`, ...args], {
      cwd: `${ORIGINAL}/..`, stdio: 'inherit',
      env: { ...process.env, VIEWS: JSON.stringify([[back ? '뒤' : '앞', back ? Math.PI + .7 : .55]]) },
    });
    if (render.error) throw render.error;
    console.log(`Comparison ${back ? 'back' : 'front'}: ${RUN}/cmp.png`);
    process.exit(render.status ?? 1);
  }
  const original = process.argv.includes('--original');
  for (const row of rows()) {
    const result = summary(row, original);
    if (original) result.vertexColours = vertexColours(`${ORIGINAL}/${row.short}.glb`);
    if (!original) {
      const target = [row.w, row.d, row.h];
      result.valid = result.points <= 6000 && result.bytes <= 300000 && result.textures <= 6 &&
        result.size.every((v, k) => Math.abs(v - target[k]) < 0.000002) &&
        Math.abs(result.bounds.min[1]) < 0.000001 &&
        Math.abs(result.bounds.min[0] + result.bounds.max[0]) < 0.000001 &&
        Math.abs(result.bounds.min[2] + result.bounds.max[2]) < 0.000001;
      delete result.materials;
      if (!result.valid) process.exitCode = 1;
    }
    console.log(JSON.stringify(result));
  }
}
