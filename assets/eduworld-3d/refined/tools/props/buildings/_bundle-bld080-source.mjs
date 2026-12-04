// Geometry inspection and output checks for the four bld080 craft workshops.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const SCRATCH = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
export const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const GAME = fileURLToPath(new URL('../../../../../../server-games/tg-eduworld-3d/public/', import.meta.url));
export const rows = () => readFileSync(`${SCRATCH}/oc/runs/bld080/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function readGlb(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + length)), bin: data.subarray(28 + length) };
}

export function accessor(glb, index) {
  const a = glb.json.accessors[index], v = glb.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const [method, size] = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2],
    5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] }[a.componentType];
  return Array.from({ length: a.count * width }, (_, i) => {
    let n = glb.bin[method]((v.byteOffset || 0) + (a.byteOffset || 0) + Math.floor(i / width) * (v.byteStride || width * size) + i % width * size);
    if (a.normalized) n /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
    return n;
  });
}

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

export function geometry(glb) {
  // These source meshes have identity transforms and are already in catalog coordinates.
  for (const node of glb.json.nodes) {
    if (node.translation?.some(v => Math.abs(v) > 1e-8) || node.scale?.some(v => Math.abs(v - 1) > 1e-8) ||
      node.rotation?.some((v, i) => Math.abs(v - (i === 3 ? 1 : 0)) > 1e-8)) throw Error('Unexpected source transform');
  }
  return glb.json.meshes.flatMap(mesh => mesh.primitives.map(p => {
    const positions = accessor(glb, p.attributes.POSITION);
    return { material: p.material, positions, normals: accessor(glb, p.attributes.NORMAL),
      colors: p.attributes.COLOR_0 === undefined ? [] : accessor(glb, p.attributes.COLOR_0),
      uvs: p.attributes.TEXCOORD_0 === undefined ? Array(positions.length / 3 * 2).fill(0) : accessor(glb, p.attributes.TEXCOORD_0),
      indices: p.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(glb, p.indices),
      box: bounds(positions) };
  }));
}

function components(part) {
  const parents = [], owners = new Map(), triangles = [], channels = part.colors.length / (part.positions.length / 3);
  const root = i => parents[i] === i ? i : parents[i] = root(parents[i]);
  for (let t = 0; t < part.indices.length; t += 3) {
    const tri = part.indices.slice(t, t + 3), id = triangles.length; parents.push(id); triangles.push(tri);
    for (const v of tri) {
      const key = [...part.positions.slice(v * 3, v * 3 + 3), ...part.colors.slice(v * channels, (v + 1) * channels)].map(x => x.toFixed(5)).join(',');
      if (owners.has(key)) parents[root(id)] = root(owners.get(key)); else owners.set(key, id);
    }
  }
  const groups = new Map();
  triangles.forEach((tri, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(...tri); });
  return [...groups.values()].map(group => {
    const positions = [], normals = [], uvs = [], indices = [], seen = new Map();
    for (const v of group) {
      const key = [...part.positions.slice(v * 3, v * 3 + 3), ...part.normals.slice(v * 3, v * 3 + 3)].map(x => x.toFixed(6)).join(',');
      if (!seen.has(key)) {
        seen.set(key, positions.length / 3); positions.push(...part.positions.slice(v * 3, v * 3 + 3));
        normals.push(...part.normals.slice(v * 3, v * 3 + 3)); uvs.push(...part.uvs.slice(v * 2, v * 2 + 2));
      }
      indices.push(seen.get(key));
    }
    const box = bounds(positions);
    return { material: part.material, positions, normals, uvs, indices, color: part.colors.slice(group[0] * channels, (group[0] + 1) * channels),
      box, center: box.min.map((v, k) => (v + box.max[k]) / 2), size: box.min.map((v, k) => box.max[k] - v) };
  });
}

export function source(row) {
  const library = `${GAME}${row.path}`;
  const glb = readGlb(existsSync(library) ? library : `${SCRATCH}/refine/orig-bld/${row.short}.glb`);
  return { glb, parts: geometry(glb).flatMap(components) };
}

function triangles(parts) {
  return parts.flatMap(p => Array.from({ length: p.indices.length / 3 }, (_, i) =>
    p.indices.slice(i * 3, i * 3 + 3).map(v => p.positions.slice(v * 3, v * 3 + 3).map(n => n.toFixed(5)).join(',')).sort().join('|')));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const final = process.argv.includes('--final'), round = a => a.map(v => +v.toFixed(5));
  let shared;
  for (const row of rows()) {
    if (!final) {
      const { glb, parts } = source(row);
      console.log(row.short, 'nodes', JSON.stringify(glb.json.nodes), 'materials', JSON.stringify(glb.json.materials));
      parts.forEach((p, i) => console.log(JSON.stringify({ i, mat: p.material, color: round(p.color), center: round(p.center), size: round(p.size), points: p.positions.length / 3 })));
      continue;
    }
    const glb = readGlb(`${REFINED}ew3d-${row.short}.glb`), parts = geometry(glb), box = bounds(parts.flatMap(p => p.positions));
    const size = [box.max[0] - box.min[0], box.max[2] - box.min[2], box.max[1] - box.min[1]];
    const points = glb.json.meshes.reduce((sum, m) => sum + m.primitives.reduce((s, p) => s + glb.json.accessors[p.attributes.POSITION].count, 0), 0);
    console.log(`${row.short}: ${(glb.data.length / 1024).toFixed(2)} KB; ${points} points; ${glb.json.textures?.length || 0} textures`);
    console.log(`${size.map(v => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${box.min[1].toFixed(3)}`);
    if (points > 10000 || glb.data.length > 450 * 1024 || (glb.json.textures?.length || 0) > 6) throw Error('Budget exceeded');
    if (size.some((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) > 1e-5) || Math.abs(box.min[1]) > 1e-6 ||
      Math.abs(box.min[0] + box.max[0]) > 1e-6 || Math.abs(box.min[2] + box.max[2]) > 1e-6) throw Error('Catalog envelope mismatch');
    const hashes = [];
    for (const image of glb.json.images || []) {
      const view = glb.json.bufferViews[image.bufferView], bytes = glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
      const meta = await sharp(bytes).metadata();
      if (meta.width > 256 || meta.height > 256) throw Error('Texture dimensions exceeded');
      hashes.push(createHash('sha256').update(bytes).digest('hex'));
    }
    if (shared && JSON.stringify(shared) !== JSON.stringify(hashes)) throw Error('Bundle textures differ'); shared = hashes;
    const door = parts.find(p => glb.json.materials[p.material].name === 'Entrance door at catalog position');
    if (!door || Math.abs((door.box.min[0] + door.box.max[0]) / 2 - row.entrance.x) > 1e-5 ||
      Math.abs(door.box.max[2] - row.entrance.z) > 1e-5 || row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Entrance mismatch');
    const original = source(row).parts;
    const landmarks = original.filter(p => (p.center[1] > 3 && p.size[0] > row.w * 0.6) ||
      (p.material === 0 && p.size[0] < 0.17 && p.size[1] > 3) || (p.material === 2 && p.color[0] < 0.5));
    const actualTriangles = new Set(triangles(parts));
    if (triangles(landmarks).some(t => !actualTriangles.has(t))) throw Error('Original roof, post, side wall or glazing geometry changed');
    const glass = glb.json.materials.find(m => m.name === 'Original clean opaque green glass');
    if (!glass || glass.alphaMode === 'BLEND' || glass.pbrMetallicRoughness.baseColorTexture ||
      glass.pbrMetallicRoughness.baseColorFactor.some((v, i) => Math.abs(v - [0.3467040658, 0.6239603758, 0.5583403707, 1][i]) > 1e-8)) throw Error('Original clean glass changed');
    for (const p of parts) if (p.positions.some(v => !Number.isFinite(v)) || p.normals.some(v => !Number.isFinite(v)) ||
      p.indices.some(i => i < 0 || i >= p.positions.length / 3)) throw Error('Invalid geometry');
    const manifest = JSON.parse(readFileSync(`${REFINED}manifest/building-${row.short}.json`, 'utf8'));
    if (manifest[row.id]?.file !== `ew3d-${row.short}.glb` || manifest[row.id]?.path !== row.path) throw Error('Manifest mismatch');
  }
  if (final) console.log('PASS: exact sizes, centered, floor y=0, entrance faces, original roof/post/wall/glass triangles, clean glazing, budgets, shared textures, valid geometry, manifests.');
}
