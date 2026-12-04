import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { reset, allParts } from '../../kit.mjs';
import make from './_bundle-bld076.mjs';

const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/bld076';
const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const REFINED = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';

export const rows = () => readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h, entrance] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

export function loadGlb(file) {
  const bytes = readFileSync(file);
  let json, binary;
  for (let at = 12; at < bytes.length;) {
    const length = bytes.readUInt32LE(at), type = bytes.readUInt32LE(at + 4);
    at += 8;
    if (type === 0x4e4f534a) json = JSON.parse(bytes.subarray(at, at + length));
    if (type === 0x004e4942) binary = bytes.subarray(at, at + length);
    at += length;
  }
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const method = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = binary[method]((view.byteOffset || 0) + (a.byteOffset || 0)
        + i * (view.byteStride || width * size) + k * size);
      return a.normalized && a.componentType !== 5126 ? value / (2 ** (8 * size) - 1) : value;
    }));
  };
  return { json, accessor, bytes: bytes.length };
}

const bounds = points => ({
  min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
  max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))),
});
const f = n => +n.toFixed(5);

export function connectedParts(file) {
  const { json, accessor } = loadGlb(file), parts = [];
  for (const node of json.nodes) {
    if (node.mesh === undefined) continue;
    if (node.matrix || node.rotation || node.scale || node.translation?.some(n => n !== 0)) {
      throw Error('Audit expects untransformed source geometry');
    }
    for (const primitive of json.meshes[node.mesh].primitives) {
      const P = accessor(primitive.attributes.POSITION);
      const C = primitive.attributes.COLOR_0 === undefined ? P.map(() => [1, 1, 1, 1]) : accessor(primitive.attributes.COLOR_0);
      const I = primitive.indices === undefined ? P.map((_, i) => i) : accessor(primitive.indices).flat();
      const parents = Array.from({ length: I.length / 3 }, (_, i) => i), seen = new Map();
      const root = i => { while (parents[i] !== i) { parents[i] = parents[parents[i]]; i = parents[i]; } return i; };
      for (let t = 0; t < parents.length; t++) for (const v of I.slice(t * 3, t * 3 + 3)) {
        const key = [...P[v], ...C[v]].map(n => n.toFixed(6)).join('/');
        if (seen.has(key)) parents[root(t)] = root(seen.get(key));
        else seen.set(key, t);
      }
      const groups = new Map();
      for (let t = 0; t < parents.length; t++) {
        const r = root(t);
        if (!groups.has(r)) groups.set(r, []);
        groups.get(r).push(t);
      }
      for (const triangles of groups.values()) {
        const vertices = [...new Set(triangles.flatMap(t => I.slice(t * 3, t * 3 + 3)))];
        const box = bounds(vertices.map(v => P[v]));
        const mat = json.materials[primitive.material], pbr = mat.pbrMetallicRoughness || {};
        const color = C[vertices[0]].map((n, i) => n * (pbr.baseColorFactor?.[i] ?? 1));
        parts.push({ box, size: box.max.map((n, k) => n - box.min[k]), color,
          material: mat.name || primitive.material, alpha: mat.alphaMode || 'OPAQUE', metallic: pbr.metallicFactor || 0,
          points: vertices.length });
      }
    }
  }
  return parts;
}

function source() {
  for (const row of rows()) {
    const file = `${ORIGINALS}/${row.short}.glb`, { json } = loadGlb(file), parts = connectedParts(file);
    console.log(`\n${row.short}: ${parts.length} connected original parts; ${json.materials.length} materials`);
    for (const [i, part] of parts.entries()) {
      console.log(JSON.stringify({ i, min: part.box.min.map(f), max: part.box.max.map(f),
        size: part.size.map(f), color: part.color.map(f), material: part.material,
        ...(part.alpha !== 'OPAQUE' ? { alpha: part.alpha } : {}), ...(part.metallic > .3 ? { metallic: part.metallic } : {}) }));
    }
  }
}

async function finalAudit() {
  let bad = false;
  for (const row of rows()) {
    const file = `${REFINED}/${row.path.split('/').pop()}`, { json, accessor, bytes } = loadGlb(file);
    const positionIndices = new Set(json.meshes.flatMap(m => m.primitives.map(p => p.attributes.POSITION)));
    const points = [...positionIndices].reduce((n, index) => n + json.accessors[index].count, 0);
    const box = bounds([...positionIndices].flatMap(accessor)), size = box.max.map((v, k) => v - box.min[k]);
    const expected = [row.w, row.h, row.d];
    const centered = Math.abs(box.min[0] + box.max[0]) < .00001 && Math.abs(box.min[2] + box.max[2]) < .00001;
    const exact = size.every((n, k) => Math.abs(n - expected[k]) < .00001) && Math.abs(box.min[1]) < .00001;
    const textures = json.textures?.length || 0;
    reset();
    const { materials } = await make(row), parts = allParts(), source = connectedParts(`${ORIGINALS}/${row.short}.glb`);
    const close = (a, b) => Math.abs(a - b) < .00001;
    const sameBox = (a, b) => ['min', 'max'].every(key => a[key].every((v, k) => close(v, b[key][k])));
    const combine = list => bounds(list.flatMap(p => [p.box.min, p.box.max]));
    const tall = row.h > 4;
    const canopyMaterial = materials.findIndex(m => m.name === 'Original canopy colour');
    const canopies = parts.filter(p => p.material === canopyMaterial);
    const originalCanopies = source.filter(p => Math.abs(p.color[0] - (tall ? .48515 : .28315)) < .00001);
    const canopyMatches = sameBox(combine(canopies), combine(originalCanopies));
    const post = p => close(p.box.max[1] - p.box.min[1], 2.15) && close(p.box.max[0] - p.box.min[0], .10)
      && close(p.box.max[2] - p.box.min[2], .10);
    const posts = parts.filter(post), originalPosts = source.filter(post);
    const postsMatch = posts.length === originalPosts.length && originalPosts.every(p => posts.some(q => sameBox(p.box, q.box)));
    const rearMaterial = materials.findIndex(m => m.name === 'Original dark green service door');
    const rearDoor = parts.find(p => p.material === rearMaterial);
    const originalRearDoor = source.find(p => p.box.max[2] < 0 && close(p.size[0], .65) && close(p.size[1], 1.45));
    const rearDoorMatches = sameBox(rearDoor.box, originalRearDoor.box);
    const sign = p => close(p.box.max[0] - p.box.min[0], 1.65) && close(p.box.max[1] - p.box.min[1], .75);
    const originalSign = source.find(sign), refinedSign = parts.find(sign);
    const signMatches = sameBox(refinedSign.box, originalSign.box);
    const pass = exact && centered && canopyMatches && postsMatch && rearDoorMatches && signMatches
      && points <= 10000 && bytes <= 450 * 1024 && textures <= 6;
    bad ||= !pass;
    console.log(JSON.stringify({ short: row.short, KB: f(bytes / 1024), points, textures,
      min: box.min.map(f), max: box.max.map(f), size: [size[0], size[2], size[1]].map(f), exact, centered,
      canopyMatches, postsMatch, rearDoorMatches, signMatches, pass }));
  }
  if (bad) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === 'source') source();
  else await finalAudit();
}
