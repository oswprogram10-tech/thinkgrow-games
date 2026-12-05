import { readFileSync, statSync } from 'node:fs';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export function readGlb(file) {
  const buffer = readFileSync(file), length = buffer.readUInt32LE(12);
  const json = JSON.parse(buffer.subarray(20, 20 + length).toString());
  const binary = buffer.subarray(28 + length);
  const accessor = index => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
    const type = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2], 5121: ['readUInt8', 1] }[a.componentType];
    if (!type) throw Error('Unsupported accessor type');
    const offset = (v.byteOffset || 0) + (a.byteOffset || 0), stride = v.byteStride || n * type[1];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: n }, (_, k) => binary[type[0]](offset + i * stride + k * type[1])));
  };
  return { json, binary, accessor, kb: statSync(file).size / 1024 };
}

if (process.argv[1]?.endsWith('_bundle-bld307-audit.mjs')) {
  let sharedImages;
  for (const file of process.argv.slice(2)) {
    const { json: j, binary, accessor, kb } = readGlb(file);
    if (process.env.FINAL) {
      const rows = readFileSync('/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld307/list.tsv', 'utf8').trim().split('\n').map(line => line.split('\t'));
      const row = rows.find(r => basename(r[2]) === basename(file));
      if (!row) throw Error('Model absent from bundle list');
      const accessors = [...new Set(j.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)))].map(i => j.accessors[i]);
      const points = accessors.reduce((sum, a) => sum + a.count, 0);
      const min = [0, 1, 2].map(k => Math.min(...accessors.map(a => a.min[k]))), max = [0, 1, 2].map(k => Math.max(...accessors.map(a => a.max[k])));
      const target = [+row[4], +row[6], +row[5]];
      for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - target[k]) > .00001 || Math.abs(k === 1 ? min[k] : min[k] + max[k]) > .00001) throw Error('Exact dimensions or centering failed');
      const images = await Promise.all(j.images.map(async image => {
        const view = j.bufferViews[image.bufferView], bytes = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength), meta = await sharp(bytes).metadata();
        return { size: [meta.width, meta.height], hash: createHash('sha256').update(bytes).digest('hex') };
      }));
      if (points > 15000 || kb > 700 || images.length > 6 || images.some((im, i) => Math.max(...im.size) > (i === 0 ? 512 : 256))) throw Error('Budget failed');
      if (sharedImages && images.some((im, i) => im.hash !== sharedImages[i].hash)) throw Error('Bundle textures differ');
      sharedImages = images;
      console.log(JSON.stringify({ model: row[1], kb: +kb.toFixed(2), points, size: `${(max[0] - min[0]).toFixed(3)} x ${(max[2] - min[2]).toFixed(3)} x ${(max[1] - min[1]).toFixed(3)} (catalog ${row[4]} x ${row[5]} x ${row[6]}), floor at ${min[1].toFixed(3)}`, exactBounds: true, sharedTextures: images.map(im => im.size), budget: 'PASS' }));
      continue;
    }
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    let points = 0;
    const nodes = j.nodes.filter(n => n.mesh !== undefined).map(n => {
      const primitives = j.meshes[n.mesh].primitives.map(p => {
        const coords = accessor(p.attributes.POSITION), lo = [0, 1, 2].map(k => Math.min(...coords.map(v => v[k]))), hi = [0, 1, 2].map(k => Math.max(...coords.map(v => v[k])));
        points += coords.length;
        const t = n.translation || [0, 0, 0], s = n.scale || [1, 1, 1];
        lo.forEach((v, k) => { min[k] = Math.min(min[k], v * s[k] + t[k]); max[k] = Math.max(max[k], hi[k] * s[k] + t[k]); });
        const round = a => a.map(v => +v.toFixed(4));
        const colors = p.attributes.COLOR_0 === undefined ? coords.map(() => [1, 1, 1]) : accessor(p.attributes.COLOR_0);
        if (process.env.PARTS) {
          const parents = coords.map((_, i) => i), roots = new Map(), root = i => parents[i] === i ? i : (parents[i] = root(parents[i]));
          coords.forEach((v, i) => { const key = v.map(x => x.toFixed(4)).join(',') + ':' + colors[i].join(','); if (roots.has(key)) parents[root(i)] = root(roots.get(key)); else roots.set(key, i); });
          const indices = p.indices === undefined ? coords.map((_, i) => i) : accessor(p.indices).flat();
          for (let i = 0; i < indices.length; i += 3) { parents[root(indices[i + 1])] = root(indices[i]); parents[root(indices[i + 2])] = root(indices[i]); }
          const components = new Map();
          coords.forEach((v, i) => { const key = root(i); if (!components.has(key)) components.set(key, []); components.get(key).push(v); });
          for (const [i, vertices] of components) {
            const a = [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), b = [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])));
            console.log(JSON.stringify({ color: round(colors[i]), center: round(a.map((v, k) => (v + b[k]) / 2)), size: round(a.map((v, k) => b[k] - v)), ...(vertices.length < 25 ? { vertices: vertices.map(round) } : {}) }));
          }
        }
        const groups = new Map();
        coords.forEach((v, i) => { const key = colors[i].map(x => +x.toFixed(3)).join(','); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(v); });
        const colored = [...groups].map(([color, vertices]) => {
          const a = [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), b = [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])));
          return { color, count: vertices.length, center: round(a.map((v, k) => (v + b[k]) / 2)), size: round(a.map((v, k) => b[k] - v)), ...(process.env.SHAPE ? { vertices: vertices.filter((v, i) => vertices.findIndex(q => q.every((x, k) => Math.abs(x - v[k]) < .0001)) === i).map(round) } : {}) };
        });
        return { material: p.material, count: coords.length, center: round(lo.map((v, k) => (v + hi[k]) / 2)), size: round(lo.map((v, k) => hi[k] - v)), ...(process.env.COLORS || process.env.SHAPE ? { colored } : {}) };
      });
      return { name: n.name, translation: n.translation, rotation: n.rotation, scale: n.scale, matrix: n.matrix, primitives };
    });
    console.log(JSON.stringify({ file: basename(file), kb: +kb.toFixed(2), points, bounds: { min, max }, textures: j.textures?.length || 0, materials: j.materials.map((m, i) => ({ i, name: m.name, color: m.pbrMetallicRoughness?.baseColorFactor, metallic: m.pbrMetallicRoughness?.metallicFactor, alpha: m.alphaMode })), ...(process.env.SUMMARY ? {} : { nodes }) }, null, 2));
  }
}
