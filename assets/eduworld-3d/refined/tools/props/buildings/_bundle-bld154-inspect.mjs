// Bundle-local binary audit; run with "original" for the source parts or "final" for strict output checks.
import { readFileSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld154';
const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = new URL('../../../', import.meta.url);
const rows = readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

function localPoint(p, node) {
  if (node.matrix) {
    const m = node.matrix, [x, y, z] = p;
    return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
  }
  const v = p.map((x, k) => x * (node.scale?.[k] ?? 1));
  const [qx, qy, qz, qw] = node.rotation || [0, 0, 0, 1];
  const [x, y, z] = v;
  const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
  return [x + qw * tx + qy * tz - qz * ty, y + qw * ty + qz * tx - qx * tz, z + qw * tz + qx * ty - qy * tx].map((a, k) => a + (node.translation?.[k] ?? 0));
}

function readGlb(file) {
  const bytes = readFileSync(file);
  const json = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
  const binStart = 20 + bytes.readUInt32LE(12) + 8;
  return { bytes, json, binStart };
}

const f = n => n.toFixed(5).replace(/0+$/, '').replace(/\.$/, '');
const original = process.argv[2] === 'original';
let sharedImageHashes;
for (const row of rows) {
  const file = original ? `${ORIGINALS}/${row.short}.glb` : new URL(basename(row.path), REFINED);
  const { bytes, json: g, binStart } = readGlb(file);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  let points = 0;
  console.log(`\n${row.short}: ${(bytes.length / 1024).toFixed(2)} KB; ${g.textures?.length || 0} textures`);
  if (original) g.materials.forEach((m, i) => console.log(`  material ${i} ${m.name}: ${JSON.stringify(m.pbrMetallicRoughness)} alpha=${m.alphaMode || 'OPAQUE'}`));
  function walk(index, parents = []) {
    const node = g.nodes[index], chain = [node, ...parents];
    if (node.mesh !== undefined) for (const p of g.meshes[node.mesh].primitives) {
      const acc = g.accessors[p.attributes.POSITION];
      points += acc.count;
      const pmin = [Infinity, Infinity, Infinity], pmax = [-Infinity, -Infinity, -Infinity], positions = [];
      const view = g.bufferViews[acc.bufferView];
      for (let i = 0; i < acc.count; i++) {
        const offset = binStart + (view.byteOffset || 0) + (acc.byteOffset || 0) + i * (view.byteStride || 12);
        let v = [0, 1, 2].map(k => bytes.readFloatLE(offset + 4 * k));
        for (const n of chain) v = localPoint(v, n);
        positions.push(v);
        for (let k = 0; k < 3; k++) {
          pmin[k] = Math.min(pmin[k], v[k]); pmax[k] = Math.max(pmax[k], v[k]);
          min[k] = Math.min(min[k], v[k]); max[k] = Math.max(max[k], v[k]);
        }
      }
      if (original) {
        console.log(`  ${node.name || `node ${index}`} / ${g.materials[p.material]?.name || p.material}: [${pmin.map(f)}] .. [${pmax.map(f)}] (${acc.count} points)`);
        const parents = positions.map((_, i) => i), same = new Map();
        const root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
        const join = (a, b) => { parents[root(a)] = root(b); };
        positions.forEach((v, i) => { const key = v.map(a => a.toFixed(5)).join(','); if (same.has(key)) join(i, same.get(key)); else same.set(key, i); });
        let indices = positions.map((_, i) => i);
        if (p.indices !== undefined) {
          const ia = g.accessors[p.indices], iv = g.bufferViews[ia.bufferView], base = binStart + (iv.byteOffset || 0) + (ia.byteOffset || 0);
          indices = Array.from({ length: ia.count }, (_, i) => ia.componentType === 5125 ? bytes.readUInt32LE(base + 4 * i) : bytes.readUInt16LE(base + 2 * i));
        }
        for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
        const components = new Map();
        positions.forEach((v, i) => { const r = root(i); if (!components.has(r)) components.set(r, []); components.get(r).push(i); });
        for (const ids of components.values()) {
          const lo = [0, 1, 2].map(k => Math.min(...ids.map(i => positions[i][k]))), hi = [0, 1, 2].map(k => Math.max(...ids.map(i => positions[i][k])));
          let color = '';
          if (p.attributes.COLOR_0 !== undefined) {
            const ca = g.accessors[p.attributes.COLOR_0], cv = g.bufferViews[ca.bufferView], channels = ca.type === 'VEC4' ? 4 : 3;
            const stride = cv.byteStride || channels * (ca.componentType === 5126 ? 4 : 1), offset = binStart + (cv.byteOffset || 0) + (ca.byteOffset || 0) + ids[0] * stride;
            color = ' color=[' + Array.from({ length: channels }, (_, k) => ca.componentType === 5126 ? f(bytes.readFloatLE(offset + 4 * k)) : f(bytes[offset + k] / 255)).join(',') + ']';
          }
          console.log(`    component [${lo.map(f)}] .. [${hi.map(f)}]${color}`);
          if (Math.abs(hi[1] - 2.38) < 0.0001) console.log('    roof vertices ' + [...new Set(ids.map(i => positions[i].map(f).join(',')))].join(' | '));
        }
      }
    }
    for (const child of node.children || []) walk(child, chain);
  }
  for (const n of g.scenes[g.scene || 0].nodes) walk(n);
  const size = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  console.log(`  ${points} points; size ${size.map(f).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}); floor ${f(min[1])}`);
  console.log(`  bounds [${min.map(f)}] .. [${max.map(f)}]; entrance ${JSON.stringify(row.entrance)}`);
  if (!original) {
    const expected = [row.w, row.d, row.h];
    if (points > 10000 || bytes.length > 450 * 1024 || (g.textures?.length || 0) > 6) throw Error(`Budget exceeded: ${row.short}`);
    if (size.some((v, k) => Math.abs(v - expected[k]) > 0.00001) || Math.abs(min[1]) > 0.00001 || Math.abs(min[0] + max[0]) > 0.00001 || Math.abs(min[2] + max[2]) > 0.00001) throw Error(`Bounds mismatch: ${row.short}`);
    const imageHashes = [];
    for (const [index, image] of (g.images || []).entries()) {
      const view = g.bufferViews[image.bufferView], imageBytes = bytes.subarray(binStart + view.byteOffset, binStart + view.byteOffset + view.byteLength);
      const metadata = await sharp(imageBytes).metadata(), limit = index === 0 ? 512 : 256;
      if (metadata.width > limit || metadata.height > limit) throw Error('Texture is above its resolution budget');
      console.log(`  texture ${index}: ${metadata.width} x ${metadata.height}`);
      imageHashes.push(createHash('sha256').update(imageBytes).digest('hex'));
    }
    if (sharedImageHashes && JSON.stringify(sharedImageHashes) !== JSON.stringify(imageHashes)) throw Error('Bundle textures are not reused');
    sharedImageHashes = imageHashes;
    const door = g.materials.findIndex(m => m.name === 'Entrance dark teal');
    if (door < 0) throw Error('Missing entrance material');
    const doorP = g.meshes.flatMap(m => m.primitives).find(p => p.material === door);
    const a = g.accessors[doorP.attributes.POSITION];
    if (Math.abs((a.min[0] + a.max[0]) / 2 - row.entrance.x) > 0.00001 || Math.abs(a.max[2] - row.entrance.z) > 0.00001) throw Error('Door is off its entrance');
    const manifest = JSON.parse(readFileSync(new URL(`manifest/building-${row.short}.json`, REFINED), 'utf8'));
    if (manifest[row.id]?.file !== basename(row.path) || manifest[row.id]?.path !== row.path) throw Error('Manifest mismatch');
    console.log(`  entrance leaf centre x=${f((a.min[0] + a.max[0]) / 2)}, front z=${f(a.max[2])}; PASS`);
  }
}
if (!original) console.log('\nPASS: all four exact sizes, centred bounds, y=0, entrance positions, vertex/KB budgets, manifests and identical shared textures.');
