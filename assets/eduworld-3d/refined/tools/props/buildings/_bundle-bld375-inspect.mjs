import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';

export const runDir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld375';
export const originalDir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const refinedDir = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export function rows() {
  return readFileSync(`${runDir}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h, entrance] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  });
}
export function glb(path) {
  const buffer = readFileSync(path), jsonLength = buffer.readUInt32LE(12);
  return { json: JSON.parse(buffer.subarray(20, 20 + jsonLength).toString()), buffer,
    bin: buffer.subarray(28 + jsonLength) };
}
const rounded = a => a?.map(v => +v.toFixed(5));
function attribute(j, bin, index) {
  const a = j.accessors[index], view = j.bufferViews[a.bufferView];
  const count = { VEC2: 2, VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type];
  const bytes = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType];
  const offset = (view.byteOffset ?? 0) + (a.byteOffset ?? 0), stride = view.byteStride ?? count * bytes;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, k) => {
    const o = offset + i * stride + k * bytes;
    const v = a.componentType === 5126 ? bin.readFloatLE(o) : a.componentType === 5125 ? bin.readUInt32LE(o) : a.componentType === 5123 ? bin.readUInt16LE(o) : bin.readUInt8(o);
    return a.normalized ? v / (a.componentType === 5121 ? 255 : 65535) : v;
  }));
}
if (process.argv[1]?.endsWith('_bundle-bld375-inspect.mjs')) {
  for (const row of rows()) {
    const final = process.argv.includes('--final');
    const path = final ? `${refinedDir}/${basename(row.path)}` : `${originalDir}/${row.short}.glb`;
    const { json: j, bin } = glb(path);
    if (final) {
      const primitives = j.meshes.flatMap(m => m.primitives);
      const points = primitives.reduce((sum, p) => sum + j.accessors[p.attributes.POSITION].count, 0);
      const min = [0, 1, 2].map(k => Math.min(...primitives.map(p => j.accessors[p.attributes.POSITION].min[k])));
      const max = [0, 1, 2].map(k => Math.max(...primitives.map(p => j.accessors[p.attributes.POSITION].max[k])));
      const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
      const dimensionsMatch = size.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < .00001);
      const centered = Math.abs(min[0] + max[0]) < .00001 && Math.abs(min[2] + max[2]) < .00001;
      const grounded = Math.abs(min[1]) < .000001;
      const KB = statSync(path).size / 1024;
      const { default: sharp } = await import('sharp');
      const textures = [];
      for (const image of j.images ?? []) {
        const view = j.bufferViews[image.bufferView];
        const meta = await sharp(bin.subarray(view.byteOffset, view.byteOffset + view.byteLength)).metadata();
        textures.push([meta.width, meta.height]);
      }
      const textureBudget = textures.length <= 6 && textures.every(([w, h], i) => Math.max(w, h) <= (i === 0 ? 512 : 256));
      const ok = points <= 10000 && KB <= 450 && dimensionsMatch && centered && grounded && textureBudget;
      console.log(JSON.stringify({ short: row.short, KB: +KB.toFixed(2), points, size: rounded(size),
        min: rounded(min), max: rounded(max), dimensionsMatch, centered, grounded, textures, ok }));
      if (!ok) process.exitCode = 1;
      continue;
    }
    if (process.argv.includes('--components')) {
      console.log(row.short);
      for (const p of j.meshes[0].primitives) {
        const positions = attribute(j, bin, p.attributes.POSITION);
        const colors = attribute(j, bin, p.attributes.COLOR_0);
        const groups = [];
        for (let i = 0; i < positions.length; i++) {
          const color = JSON.stringify(rounded(colors[i]));
          if (groups.at(-1)?.key !== color) groups.push({ key: color, positions: [] });
          groups.at(-1).positions.push(positions[i]);
        }
        console.log(JSON.stringify({ mat: p.material, groups: groups.map(g => ({ color: JSON.parse(g.key), n: g.positions.length,
          min: rounded([0, 1, 2].map(k => Math.min(...g.positions.map(p => p[k])))),
          max: rounded([0, 1, 2].map(k => Math.max(...g.positions.map(p => p[k])))) })) }));
      }
      continue;
    }
    console.log(JSON.stringify({ short: row.short, KB: +(statSync(path).size / 1024).toFixed(2),
      points: j.meshes.reduce((sum, m) => sum + m.primitives.reduce((s, p) => s + j.accessors[p.attributes.POSITION].count, 0), 0),
      textures: j.textures?.length ?? 0,
      materials: final ? undefined : j.materials.map((m, i) => ({ i, name: m.name,
        pbr: m.pbrMetallicRoughness, alpha: m.alphaMode })),
      nodes: final ? undefined : j.nodes.map(n => ({ ...n, extras: undefined })),
      meshes: j.meshes.map(m => ({ name: m.name, primitives: m.primitives.map(p => ({
        mat: p.material, min: rounded(j.accessors[p.attributes.POSITION].min),
        max: rounded(j.accessors[p.attributes.POSITION].max), count: j.accessors[p.attributes.POSITION].count })) })) }, null, 2));
  }
}
