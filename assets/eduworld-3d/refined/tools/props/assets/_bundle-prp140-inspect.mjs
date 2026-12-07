import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp140';
const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = new URL('../../../', import.meta.url);
export function readGlb(file) {
  const bytes = readFileSync(file);
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const bin = bytes.subarray(28 + length);
  return { bytes, json, bin };
}

function values(g, ai) {
  const a = g.json.accessors[ai], v = g.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const data = [];
  const bytes = { 5126: 4, 5125: 4, 5123: 2, 5121: 1 }[a.componentType];
  const offset = (v.byteOffset || 0) + (a.byteOffset || 0);
  const stride = v.byteStride || bytes * width;
  for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) {
    const p = offset + i * stride + k * bytes;
    data.push(a.componentType === 5126 ? g.bin.readFloatLE(p) : a.componentType === 5125 ? g.bin.readUInt32LE(p) : a.componentType === 5123 ? g.bin.readUInt16LE(p) : g.bin.readUInt8(p));
  }
  return data;
}

export async function audit(original = false, parts = false) {
  const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(l => l.split('\t'));
  let failed = false;
  const sharedTextures = new Map(), doorTextures = new Map();
  for (const [id, short, library, name, w, d, h] of rows) {
    const file = original ? `${ORIGINALS}/${short}.glb` : new URL(basename(library), REFINED);
    const g = readGlb(file), j = g.json;
    const primitives = j.meshes.flatMap(m => m.primitives);
    const points = primitives.reduce((s, p) => s + j.accessors[p.attributes.POSITION].count, 0);
    const positions = primitives.flatMap(p => values(g, p.attributes.POSITION));
    const min = [0, 1, 2].map(k => positions.reduce((v, p, i) => i % 3 === k ? Math.min(v, p) : v, Infinity));
    const max = [0, 1, 2].map(k => positions.reduce((v, p, i) => i % 3 === k ? Math.max(v, p) : v, -Infinity));
    const dimensions = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    const bytes = statSync(file).size, textures = j.textures?.length || 0;
    const textureSizes = [], textureHashes = [];
    for (const image of j.images || []) {
      const view = j.bufferViews[image.bufferView], start = view.byteOffset || 0;
      const imageBytes = g.bin.subarray(start, start + view.byteLength);
      const { width, height } = await sharp(imageBytes).metadata();
      textureSizes.push([width, height]);
      textureHashes.push(createHash('sha256').update(imageBytes).digest('hex'));
    }
    const errors = [];
    if (!original) {
      if (points > 6000) errors.push('POINTS');
      if (bytes > 300000) errors.push('BYTES');
      if (textures > 6) errors.push('TEXTURES');
      if (textureSizes.some(([width, height]) => width > 512 || height > 512)) errors.push('TEXTURE_SIZE');
      for (const index of [0, 1, 3, 4]) {
        if (sharedTextures.has(index) && sharedTextures.get(index) !== textureHashes[index]) errors.push(`SHARED_TEXTURE_${index}`);
        sharedTextures.set(index, textureHashes[index]);
      }
      const variant = short.match(/(\d{3})-v1$/)[1];
      if (doorTextures.has(variant) && doorTextures.get(variant) !== textureHashes[2]) errors.push('DOOR_TEXTURE');
      doorTextures.set(variant, textureHashes[2]);
      if (dimensions.some((v, i) => Math.abs(v - [+w, +d, +h][i]) > 0.000005)) errors.push('SIZE');
      if (Math.abs(min[1]) > 0.000005 || Math.abs(min[0] + max[0]) > 0.000005 || Math.abs(min[2] + max[2]) > 0.000005) errors.push('CENTER/FLOOR');
    }
    console.log(JSON.stringify({ short, name, bytes, KB: +(bytes / 1024).toFixed(2), points, textures, textureSizes, min, max, dimensions, catalog: [+w, +d, +h], errors }));
    if (process.argv.includes('--materials')) {
      console.log(JSON.stringify({ materials: j.materials, nodes: j.nodes?.map(n => ({ name: n.name, translation: n.translation, rotation: n.rotation, scale: n.scale, mesh: n.mesh })) }));
    }
    if (original) for (const p of primitives) {
      const a = j.accessors[p.attributes.POSITION];
      console.log(JSON.stringify({ material: j.materials[p.material]?.name, vertices: a.count, min: a.min, max: a.max, attributes: p.attributes }));
      if (p.attributes.COLOR_0 !== undefined) {
        const ca = j.accessors[p.attributes.COLOR_0], cs = values(g, p.attributes.COLOR_0), ps = values(g, p.attributes.POSITION);
        const n = ca.type === 'VEC4' ? 4 : 3, groups = new Map();
        for (let i = 0; i < a.count; i++) {
          const color = cs.slice(i * n, i * n + n).map(v => +v.toFixed(5)), key = JSON.stringify(color);
          let group = groups.get(key);
          if (!group) { group = { color, count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] }; groups.set(key, group); }
          group.count++;
          for (let k = 0; k < 3; k++) { group.min[k] = Math.min(group.min[k], ps[i * 3 + k]); group.max[k] = Math.max(group.max[k], ps[i * 3 + k]); }
        }
        console.log(JSON.stringify({ colors: [...groups.values()].sort((a, b) => b.count - a.count).map(g => ({ ...g, sRGB: g.color.slice(0, 3).map(v => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))) })) }));
      }
      if (parts && p.material === 0) {
        const ps = values(g, p.attributes.POSITION), batches = [];
        for (let s = 0; s < ps.length; s += 108) {
          const chunk = ps.slice(s, s + 108);
          const lo = [0, 1, 2].map(k => Math.min(...chunk.filter((_, i) => i % 3 === k)));
          const hi = [0, 1, 2].map(k => Math.max(...chunk.filter((_, i) => i % 3 === k)));
          batches.push({ min: lo.map(v => +v.toFixed(4)), max: hi.map(v => +v.toFixed(4)) });
        }
        console.log(JSON.stringify({ boxes36: batches }));
      }
    }
    if (errors.length) failed = true;
  }
  if (!original) console.log(JSON.stringify({ sharedTextureSlots: [...sharedTextures.keys()], sharedColourVariants: [...doorTextures.keys()], status: failed ? 'FAIL' : 'PASS' }));
  if (failed) process.exitCode = 1;
}

if (process.argv[1] === new URL(import.meta.url).pathname) await audit(process.argv.includes('--original'), process.argv.includes('--parts'));
