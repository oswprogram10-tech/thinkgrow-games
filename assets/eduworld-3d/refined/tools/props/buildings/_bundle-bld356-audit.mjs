import { readFileSync, statSync } from 'node:fs';
import { buildingRow } from '../../build.mjs';

const originalRoot = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const refinedRoot = new URL('../../../', import.meta.url);
const shorts = ['bld-cct-l01-04-a-v1', 'bld-cct-l01-04-b-v1', 'bld-cct-l01-05-b-v1'];
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const multiply = (a, b) => Array.from({ length: 16 }, (_, k) => {
  const r = k % 4, c = Math.floor(k / 4);
  return [0, 1, 2, 3].reduce((s, i) => s + a[i * 4 + r] * b[c * 4 + i], 0);
});
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2*y*y - 2*z*z)*s[0], (2*x*y + 2*z*w)*s[0], (2*x*z - 2*y*w)*s[0], 0,
    (2*x*y - 2*z*w)*s[1], (1 - 2*x*x - 2*z*z)*s[1], (2*y*z + 2*x*w)*s[1], 0,
    (2*x*z + 2*y*w)*s[2], (2*y*z - 2*x*w)*s[2], (1 - 2*x*x - 2*y*y)*s[2], 0, ...t, 1];
}
const point = (m, p) => [0, 1, 2].map(r => m[r] * p[0] + m[4+r] * p[1] + m[8+r] * p[2] + m[12+r]);
const round = a => a.map(v => +v.toFixed(5));
const bounds = ps => ({ min: [0, 1, 2].map(k => Math.min(...ps.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...ps.map(p => p[k]))) });
function values(g, binary, index) {
  if (index === undefined) return null;
  const a = g.accessors[index], view = g.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const byteWidth = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  const stride = view.byteStride || width * byteWidth, start = (view.byteOffset || 0) + (a.byteOffset || 0);
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, j) => binary[read](start+i*stride+j*byteWidth) / (a.normalized ? (a.componentType === 5121 ? 255 : 65535) : 1)));
}
for (const short of shorts) {
  const source = process.argv.includes('--source'), row = buildingRow('model:ew3d-' + short);
  const file = source ? `${originalRoot}/${short}.glb` : new URL(row.path.split('/').at(-1), refinedRoot);
  const bytes = readFileSync(file), length = bytes.readUInt32LE(12);
  const g = JSON.parse(bytes.subarray(20, 20+length).toString()), binary = bytes.subarray(28+length);
  const meshes = [];
  const visit = (index, parent) => {
    const node = g.nodes[index], world = multiply(parent, matrix(node));
    if (node.mesh !== undefined) for (const primitive of g.meshes[node.mesh].primitives) {
      const positions = values(g, binary, primitive.attributes.POSITION).map(p => point(world, p));
      meshes.push({ name: node.name || g.meshes[node.mesh].name, material: primitive.material, positions, ...bounds(positions), count: positions.length, primitive });
    }
    for (const child of node.children || []) visit(child, world);
  };
  for (const node of g.scenes[g.scene || 0].nodes) visit(node, identity());
  const min = [0, 1, 2].map(k => Math.min(...meshes.map(p => p.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...meshes.map(p => p.max[k])));
  const positionIndices = new Set(g.meshes.flatMap(m => m.primitives).map(p => p.attributes.POSITION));
  const points = [...positionIndices].reduce((s, i) => s + g.accessors[i].count, 0);
  console.log(JSON.stringify({ short, KB: +(bytes.length/1024).toFixed(2), points, min: round(min), max: round(max), size: round(max.map((v, k) => v-min[k])), textures: (g.textures || []).length, entrance: row.entrance }));
  if (source) {
    console.log('materials', JSON.stringify(g.materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode }))));
    for (const mesh of meshes) {
      console.log('mesh', JSON.stringify({ name: mesh.name, material: mesh.material, min: round(mesh.min), max: round(mesh.max), count: mesh.count }));
      const colors = values(g, binary, mesh.primitive.attributes.COLOR_0);
      if (!colors) continue;
      let start = 0;
      for (let i = 1; i <= colors.length; i++) if (i === colors.length || colors[i].some((v, k) => Math.abs(v-colors[start][k]) > .0001)) {
        const ps = mesh.positions.slice(start, i), b = bounds(ps);
        console.log('color-run', JSON.stringify({ start, count: i-start, color: round(colors[start]), min: round(b.min), max: round(b.max) }));
        if (process.argv.includes('--roofs') && Math.abs(colors[start][0]-.12214) < .0001) console.log('roof vertices', JSON.stringify([...new Set(ps.map(p => JSON.stringify(round(p))))].map(p => JSON.parse(p))));
        if (process.argv.includes('--plan') && (i-start)%36 === 0) for (let at = start; at < i; at += 36) {
          const b = bounds(mesh.positions.slice(at, at+36));
          console.log('box', at, JSON.stringify({ center: round(b.max.map((v, k) => (v+b.min[k])/2)), size: round(b.max.map((v, k) => v-b.min[k])) }));
        }
        start = i;
      }
    }
  } else {
    if (points > 10000 || bytes.length > 450*1024 || (g.textures || []).length > 6) throw Error('Bundle budget exceeded');
    for (const [k, expected] of [[0, row.w], [1, row.h], [2, row.d]]) if (Math.abs(max[k]-min[k]-expected) > .00001) throw Error(`Catalog size mismatch ${short}: axis ${k}`);
    if (Math.abs(min[1]) > .00001 || Math.abs(min[0]+max[0]) > .00001 || Math.abs(min[2]+max[2]) > .00001) throw Error('Uncentered or ungrounded model');
    for (const image of g.images || []) {
      const view = g.bufferViews[image.bufferView], sharp = (await import('sharp')).default;
      const metadata = await sharp(binary.subarray(view.byteOffset || 0, (view.byteOffset || 0)+view.byteLength)).metadata();
      console.log('texture', metadata.width, metadata.height);
      if (metadata.width > 512 || metadata.height > 256) throw Error('Texture dimensions exceeded');
    }
    const manifest = new URL(`manifest/building-${short}.json`, refinedRoot);
    if (!statSync(manifest).size || !JSON.parse(readFileSync(manifest))[row.id]) throw Error('Missing manifest row');
  }
}
