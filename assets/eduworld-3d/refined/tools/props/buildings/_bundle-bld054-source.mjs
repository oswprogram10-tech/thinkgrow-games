// Read-only source inspection and final budget checks for this bundle.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const SHORTS = ['fac-mf-209-v1', 'fac-mf-210-v1', 'fac-mf-231-v1', 'fac-mf-232-v1'];
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = fileURLToPath(new URL('../../../', import.meta.url));
const LIST = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld054/list.tsv';

export function readGlb(file) {
  const data = readFileSync(file), length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString());
  return { data, json, bin: data.subarray(28 + length) };
}

export function accessor(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const n = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const [bytes, method] = { 5120: [1, 'readInt8'], 5121: [1, 'readUInt8'], 5122: [2, 'readInt16LE'], 5123: [2, 'readUInt16LE'], 5125: [4, 'readUInt32LE'], 5126: [4, 'readFloatLE'] }[a.componentType];
  const out = [], start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || bytes * n;
  for (let i = 0; i < a.count; i++) for (let k = 0; k < n; k++) {
    let value = glb.bin[method](start + i * stride + k * bytes);
    if (a.normalized) value /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
    out.push(value);
  }
  return out;
}

function mul(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0);
  });
}
const IDENTITY = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1], s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [
    (1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0,
    ...t, 1,
  ];
}
const xyz = (p, m) => [0, 1, 2].map((k) => p[0] * m[k] + p[1] * m[4 + k] + p[2] * m[8 + k] + m[12 + k]);
const bounds = (p) => ({ min: [0, 1, 2].map((k) => Math.min(...p.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map((k) => Math.max(...p.filter((_, i) => i % 3 === k))) });
const rounded = (a) => a.map((v) => +v.toFixed(4));

export function geometry(glb) {
  const out = [];
  function visit(index, parent) {
    const node = glb.json.nodes[index], world = mul(parent, matrix(node));
    if (node.mesh !== undefined) for (const p of glb.json.meshes[node.mesh].primitives) {
      const raw = accessor(glb, p.attributes.POSITION), positions = [];
      for (let i = 0; i < raw.length; i += 3) positions.push(...xyz(raw.slice(i, i + 3), world));
      out.push({ name: node.name || glb.json.meshes[node.mesh].name, material: p.material, positions, colors: p.attributes.COLOR_0 === undefined ? [] : accessor(glb, p.attributes.COLOR_0), indices: p.indices === undefined ? Array.from({ length: raw.length / 3 }, (_, i) => i) : accessor(glb, p.indices), ...bounds(positions) });
    }
    for (const child of node.children || []) visit(child, world);
  }
  for (const root of glb.json.scenes[glb.json.scene || 0].nodes) visit(root, IDENTITY);
  return out;
}

export function components(part) {
  const parents = [], owners = new Map(), tris = [], channels = part.colors.length / (part.positions.length / 3);
  const root = (i) => parents[i] === i ? i : parents[i] = root(parents[i]);
  for (let i = 0; i < part.indices.length; i += 3) {
    const tri = part.indices.slice(i, i + 3), id = tris.length;
    parents.push(id); tris.push(tri);
    for (const v of tri) {
      const key = [...part.positions.slice(v * 3, v * 3 + 3), ...part.colors.slice(v * channels, (v + 1) * channels)].map((x) => x.toFixed(5)).join(',');
      if (owners.has(key)) parents[root(id)] = root(owners.get(key));
      else owners.set(key, id);
    }
  }
  const groups = new Map();
  tris.forEach((tri, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(...tri); });
  return [...groups.values()].map((indices) => {
    const positions = indices.flatMap((i) => part.positions.slice(i * 3, i * 3 + 3));
    return { positions, color: part.colors.slice(indices[0] * channels, (indices[0] + 1) * channels), material: part.material, ...bounds(positions) };
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const final = process.argv.includes('--final');
  const rows = readFileSync(LIST, 'utf8').trim().split('\n').map((line) => {
    const [id, short, path, name, w, d, h, entrance] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
  });
  let sharedTextures;
  for (const short of SHORTS) {
    const glb = readGlb(final ? `${REFINED}/ew3d-${short}.glb` : `${ORIGINALS}/${short}.glb`);
    const points = glb.json.meshes.reduce((sum, m) => sum + m.primitives.reduce((s, p) => s + glb.json.accessors[p.attributes.POSITION].count, 0), 0);
    const parts = geometry(glb), all = bounds(parts.flatMap((p) => p.positions));
    console.log(JSON.stringify({ short, KB: +(glb.data.length / 1024).toFixed(2), points, textures: glb.json.textures?.length || 0, min: rounded(all.min), max: rounded(all.max), dimensions: rounded(all.max.map((v, i) => v - all.min[i])) }));
    if (final) {
      if (points > 10000 || glb.data.length > 450 * 1024 || (glb.json.textures?.length || 0) > 6) throw Error(`${short}: over budget`);
      const row = rows.find((r) => r.short === short), dimensions = [all.max[0] - all.min[0], all.max[2] - all.min[2], all.max[1] - all.min[1]];
      if (dimensions.some((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) > 1e-5)) throw Error(`${short}: dimensions differ from catalog`);
      if (Math.abs(all.min[1]) > 1e-6 || Math.abs(all.min[0] + all.max[0]) > 1e-6 || Math.abs(all.min[2] + all.max[2]) > 1e-6) throw Error(`${short}: floor or center mismatch`);
      const hashes = [], sizes = [];
      for (let i = 0; i < glb.json.images.length; i++) {
        const image = glb.json.images[i], view = glb.json.bufferViews[image.bufferView];
        const bytes = glb.bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength), meta = await sharp(bytes).metadata();
        const limit = i === 3 ? 512 : 256;
        if (meta.width > limit || meta.height > limit) throw Error(`${short}: oversized texture ${i}`);
        sizes.push(`${meta.width}x${meta.height}`);
        hashes.push(createHash('sha256').update(bytes).digest('hex'));
      }
      if (sharedTextures && JSON.stringify(hashes) !== JSON.stringify(sharedTextures)) throw Error(`${short}: textures not shared`);
      sharedTextures = hashes;
      const manifest = JSON.parse(readFileSync(`${REFINED}/manifest/building-${short}.json`, 'utf8'));
      if (manifest[row.id]?.file !== `ew3d-${short}.glb` || manifest[row.id]?.path !== row.path) throw Error(`${short}: manifest mismatch`);
      console.log(`${dimensions.map((v) => v.toFixed(3)).join(' x ')} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${all.min[1].toFixed(3)}; centered; textures ${sizes.join(', ')}`);
    } else {
      console.log('materials', JSON.stringify(glb.json.materials));
      parts.flatMap(components).forEach((p, i) => console.log(JSON.stringify({ i, material: p.material, color: rounded(p.color), points: p.positions.length / 3, center: rounded(p.min.map((v, k) => (v + p.max[k]) / 2)), size: rounded(p.min.map((v, k) => p.max[k] - v)) })));
    }
  }
  if (final) console.log('PASS: four exact centered catalog envelopes, floor y=0, budgets, manifests, and six byte-identical shared textures.');
}
