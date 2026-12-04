import { readFileSync } from 'node:fs';
import { basename, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const scratch = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad';
const refined = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const rows = readFileSync(`${scratch}/oc/runs/bld150/list.tsv`, 'utf8').trim().split('\n').map((line) => {
  const [id, short, library, name, w, d, h, entrance] = line.split('\t');
  return { id, short, library, name, w: +w, d: +d, h: +h, entrance: JSON.parse(entrance) };
});

function load(file) {
  const bytes = readFileSync(file), jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString());
  const binary = bytes.subarray(28 + jsonLength);
  const accessor = (index) => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const component = { 5121: [1, 'readUInt8', 255], 5123: [2, 'readUInt16LE', 65535], 5125: [4, 'readUInt32LE', 4294967295], 5126: [4, 'readFloatLE', 1] }[a.componentType];
    const stride = view.byteStride || component[0] * width, offset = (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const v = binary[component[1]](offset + i * stride + k * component[0]);
      return a.normalized ? v / component[2] : v;
    }));
  };
  return { bytes, json, binary, accessor };
}

const round = (v) => +v.toFixed(5);
const bounds = (points) => ({
  min: [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k]))),
  max: [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k]))),
});

function sourceParts(model) {
  const components = [];
  for (const primitive of model.json.meshes.flatMap((m) => m.primitives)) {
    const points = model.accessor(primitive.attributes.POSITION);
    const colors = primitive.attributes.COLOR_0 === undefined ? points.map(() => [1, 1, 1]) : model.accessor(primitive.attributes.COLOR_0);
    const indices = primitive.indices === undefined ? points.map((_, i) => i) : model.accessor(primitive.indices).flat();
    const parents = points.map((_, i) => i), seen = new Map();
    const root = (i) => parents[i] === i ? i : (parents[i] = root(parents[i]));
    const join = (a, b) => { parents[root(a)] = root(b); };
    points.forEach((p, i) => {
      const key = `${p.map(round)}|${colors[i].map(round)}`;
      if (seen.has(key)) join(i, seen.get(key));
      else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) {
      join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]);
    }
    const groups = new Map();
    points.forEach((p, i) => {
      const key = root(i);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(i);
    });
    for (const group of groups.values()) {
      const b = bounds(group.map((i) => points[i]));
      components.push({
        material: primitive.material,
        color: colors[group[0]].map(round),
        points: group.length,
        min: b.min.map(round), max: b.max.map(round),
        ...(b.min[1] > 3.35 ? { xy: [...new Set(group.map((i) => `${round(points[i][0])},${round(points[i][1])}`))] } : {}),
      });
    }
  }
  return components;
}

function frontRay(model, x, y) {
  let closest = { z: -Infinity, material: null };
  for (const primitive of model.json.meshes.flatMap((m) => m.primitives)) {
    const points = model.accessor(primitive.attributes.POSITION);
    const indices = primitive.indices === undefined ? points.map((_, i) => i) : model.accessor(primitive.indices).flat();
    for (let i = 0; i < indices.length; i += 3) {
      const [a, b, c] = indices.slice(i, i + 3).map((k) => points[k]);
      const denominator = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(denominator) < 1e-10) continue;
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / denominator;
      const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / denominator;
      if (u < -1e-7 || v < -1e-7 || u + v > 1.0000001) continue;
      const z = u * a[2] + v * b[2] + (1 - u - v) * c[2];
      if (z > closest.z) closest = { z, material: model.json.materials[primitive.material].name };
    }
  }
  return closest;
}

let failed = false;
for (const row of rows) {
  const source = process.argv.includes('--source');
  const file = source ? `${scratch}/refine/orig-bld/${row.short}.glb` : `${refined}/${basename(row.library)}`;
  const model = load(file);
  if (source) {
    console.log(JSON.stringify({ short: row.short, parts: sourceParts(model) }, null, 1));
    continue;
  }
  const primitives = model.json.meshes.flatMap((m) => m.primitives);
  const points = primitives.reduce((n, p) => n + model.json.accessors[p.attributes.POSITION].count, 0);
  const b = bounds(primitives.flatMap((p) => model.accessor(p.attributes.POSITION)));
  const size = [b.max[0] - b.min[0], b.max[2] - b.min[2], b.max[1] - b.min[1]];
  const textures = (model.json.images || []).map((image) => {
    const view = model.json.bufferViews[image.bufferView];
    const bytes = model.binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    return { bytes: bytes.length, hash: createHash('sha256').update(bytes).digest('hex').slice(0, 16),
      ...(image.mimeType === 'image/png' ? { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) } : {}) };
  });
  const exact = size.every((v, k) => Math.abs(v - [row.w, row.d, row.h][k]) < 0.00001);
  const centered = Math.abs(b.min[0] + b.max[0]) < 0.00001 && Math.abs(b.min[2] + b.max[2]) < 0.00001;
  const grounded = Math.abs(b.min[1]) < 0.00001;
  const leaf = primitives.find((p) => model.json.materials[p.material].name === 'door');
  const doorBounds = bounds(model.accessor(leaf.attributes.POSITION));
  const doorX = (doorBounds.min[0] + doorBounds.max[0]) / 2;
  const doorWidth = doorBounds.max[0] - doorBounds.min[0], doorHeight = doorBounds.max[1] - doorBounds.min[1];
  const doorVisible = frontRay(model, doorX + doorWidth * 0.1, doorBounds.min[1] + doorHeight * 0.3).material === 'door';
  const entranceMatches = Math.abs(doorX - row.entrance.x) < 1e-5 && Math.abs(doorBounds.max[2] - row.entrance.z) < 0.02;
  const isB = row.short.includes('-b-'), left = -row.w / 2, right = row.w / 2 - (isB ? 1.4 : 0);
  const center = (left + right) / 2, bay = (right - left - 0.30) / 4;
  const openFront = [-1, 1].every((side) => frontRay(model, center + side * bay, 2.2).z < row.d / 2 - 0.8);
  const ok = exact && centered && grounded && entranceMatches && doorVisible && openFront
    && points <= 15000 && model.bytes.length <= 700 * 1024 && textures.length <= 6;
  failed ||= !ok;
  console.log(JSON.stringify({ short: row.short, KB: +(model.bytes.length / 1024).toFixed(2), points,
    size: size.map(round), min: b.min.map(round), max: b.max.map(round), entrance: row.entrance,
    door: { x: round(doorX), frontZ: round(doorBounds.max[2]), entranceMatches, visible: doorVisible },
    openFront, textures, exact, centered, grounded, ok }));
}
if (failed) process.exitCode = 1;
