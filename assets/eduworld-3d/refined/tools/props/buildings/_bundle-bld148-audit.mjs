import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { basename, join } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld148';
const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));

export function readGlb(file) {
  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength));
  const bin = bytes.subarray(28 + jsonLength);
  return { bytes, json, bin };
}

export function accessorData(json, bin, index) {
  const a = json.accessors[index], v = json.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const [width, method, divisor] = { 5126: [4, 'readFloatLE', 1], 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295] }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => bin[method]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * n) + k * width) / (a.normalized ? divisor : 1)));
}

const rows = readFileSync(join(RUN, 'list.tsv'), 'utf8').trim().split('\n').map((line) => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const originals = process.argv.includes('--originals');
  let sharedImages;
  for (const row of rows) {
    const file = originals ? join(ORIGINALS, row.short + '.glb') : join(REFINED, basename(row.path));
    const { bytes, json, bin } = readGlb(file);
    const primitives = json.meshes.flatMap((mesh) => mesh.primitives);
    const accessors = primitives.map((p) => json.accessors[p.attributes.POSITION]);
    const points = accessors.reduce((sum, a) => sum + a.count, 0);
    const min = [0, 1, 2].map((k) => Math.min(...accessors.map((a) => a.min[k])));
    const max = [0, 1, 2].map((k) => Math.max(...accessors.map((a) => a.max[k])));
    const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
    console.log(`${row.short}: ${(bytes.length / 1024).toFixed(2)} KB, ${points} points, ${json.textures?.length || 0} textures`);
    console.log(`  ${got.map((v) => v.toFixed(4)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${min[1].toFixed(4)}, center xz ${((min[0] + max[0]) / 2).toFixed(4)},${((min[2] + max[2]) / 2).toFixed(4)}`);
    if (originals) {
      console.log('  nodes', JSON.stringify(json.nodes));
      if (process.argv.includes('--landmarks')) {
        const tops = new Set();
        for (const p of primitives) for (const v of accessorData(json, bin, p.attributes.POSITION)) {
          if (v[1] >= row.h - 0.001) tops.add(v.map((q) => q.toFixed(4)).join(','));
        }
        console.log('  roof ridge', [...tops]);
      }
      for (let i = 0; i < primitives.length; i++) {
        const p = primitives[i], a = accessors[i], m = json.materials[p.material];
        console.log(`  part ${i}: ${m.name} | ${JSON.stringify(m.pbrMetallicRoughness)} ${m.alphaMode || ''} | ${a.count} | [${a.min.map((v) => v.toFixed(3))}]..[${a.max.map((v) => v.toFixed(3))}]`);
        if (process.argv.includes('--details')) {
          const positions = accessorData(json, bin, p.attributes.POSITION), colors = accessorData(json, bin, p.attributes.COLOR_0), groups = new Map();
          for (let k = 0; k < positions.length; k++) {
            const key = colors[k].map((v) => v.toFixed(3)).join(',');
            if (!groups.has(key)) groups.set(key, []);
            groups.get(key).push(positions[k]);
          }
          for (const [color, vertices] of groups) {
            const lo = [0, 1, 2].map((k) => Math.min(...vertices.map((v) => v[k]))), hi = [0, 1, 2].map((k) => Math.max(...vertices.map((v) => v[k])));
            console.log(`    color [${color}]: ${vertices.length} vertices, [${lo.map((v) => v.toFixed(3))}]..[${hi.map((v) => v.toFixed(3))}]`);
            if (process.argv.includes('--pieces')) {
              for (let k = 0; k < vertices.length; k += 36) {
                const chunk = vertices.slice(k, k + 36);
                const cmin = [0, 1, 2].map((axis) => Math.min(...chunk.map((v) => v[axis]))), cmax = [0, 1, 2].map((axis) => Math.max(...chunk.map((v) => v[axis])));
                console.log(`      ${chunk.length}: [${cmin.map((v) => v.toFixed(3))}]..[${cmax.map((v) => v.toFixed(3))}]`);
              }
            }
          }
        }
      }
    } else {
      if (points > 10000 || bytes.length > 450 * 1024 || (json.textures?.length || 0) > 6) throw Error('Budget exceeded: ' + row.short);
      const target = [row.w, row.d, row.h];
      if (got.some((v, i) => Math.abs(v - target[i]) > 0.00001) || Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) throw Error('Incorrect bounds: ' + row.short);
      const images = [];
      for (const image of json.images || []) {
        const view = json.bufferViews[image.bufferView], data = bin.subarray(view.byteOffset, view.byteOffset + view.byteLength);
        const { width, height } = await sharp(data).metadata();
        if (Math.max(width, height) > (images.length === 0 ? 512 : 256)) throw Error('Texture dimension exceeded');
        images.push(createHash('sha256').update(data).digest('hex'));
      }
      if (sharedImages && JSON.stringify(images) !== JSON.stringify(sharedImages)) throw Error('Textures differ between bundle variants');
      sharedImages = images;
      const sign = primitives.find((p) => json.materials[p.material].name === 'Korean signboard');
      const signPositions = accessorData(json, bin, sign.attributes.POSITION);
      let landmark = false;
      for (let i = 0; i < signPositions.length; i += 24) {
        const panelPositions = signPositions.slice(i, i + 24);
        const panelBounds = [0, 1, 2].map((k) => [Math.min(...panelPositions.map((v) => v[k])), Math.max(...panelPositions.map((v) => v[k]))]);
        if (Math.abs(panelBounds[0][1] - panelBounds[0][0] - 1.80) < 0.00001 && Math.abs(panelBounds[1][1] - 3.17) < 0.00001) landmark = true;
      }
      if (!landmark) throw Error('Missing original teal landmark panel');
      const glass = json.materials.find((m) => m.name === 'Original opaque teal glass');
      if (glass.alphaMode || Math.abs(glass.pbrMetallicRoughness.baseColorFactor[1] - 0.623960) > 0.000001) throw Error('Glass changed');
      console.log('  exact centered bounds, restored 1.8 m emblem panel, original glass, shared sign/wood images: PASS');
    }
  }
}
