import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
const originalRoot = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
const variants = [
  { short: 'bld-cct-l06-12-a-v1', w: 8.87, d: 8.92, h: 6.48, x: -0.06, z: 4.01 },
  { short: 'bld-cct-l06-12-b-v1', w: 9.557, d: 8.877, h: 6.93, x: -1.49642, z: 3.9885 },
];

function parse(file) {
  const data = readFileSync(file);
  const jsonLength = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + jsonLength).toString());
  const binStart = 20 + jsonLength + 8;
  const widths = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const reads = { 5120: ['readInt8', 1], 5121: ['readUInt8', 1], 5122: ['readInt16LE', 2], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
  function accessor(index) {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = widths[a.type], [method, bytes] = reads[a.componentType];
    const stride = view.byteStride || width * bytes;
    const start = binStart + (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => data[method](start + i * stride + k * bytes)));
  }
  return { json, accessor };
}

const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const row = i % 4, col = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((sum, k) => sum + a[k * 4 + row] * b[col * 4 + k], 0);
  });
}
function localMatrix(n) {
  if (n.matrix) return n.matrix;
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1];
  const s = n.scale || [1, 1, 1], t = n.translation || [0, 0, 0];
  return [
    (1 - 2 * y * y - 2 * z * z) * s[0], (2 * x * y + 2 * z * w) * s[0], (2 * x * z - 2 * y * w) * s[0], 0,
    (2 * x * y - 2 * z * w) * s[1], (1 - 2 * x * x - 2 * z * z) * s[1], (2 * y * z + 2 * x * w) * s[1], 0,
    (2 * x * z + 2 * y * w) * s[2], (2 * y * z - 2 * x * w) * s[2], (1 - 2 * x * x - 2 * y * y) * s[2], 0,
    ...t, 1,
  ];
}
const worldPoint = (p, m) => [0, 1, 2].map(k => p[0] * m[k] + p[1] * m[k + 4] + p[2] * m[k + 8] + m[k + 12]);
const bounds = points => ({
  min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
  max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))),
});
const format = b => `${b.min.map(v => v.toFixed(4)).join(', ')} .. ${b.max.map(v => v.toFixed(4)).join(', ')}`;

function components(points, faces) {
  const parent = points.map((_, i) => i), positions = new Map();
  const get = i => parent[i] === i ? i : (parent[i] = get(parent[i]));
  const join = (a, b) => { parent[get(a)] = get(b); };
  points.forEach((p, i) => {
    const key = p.map(v => v.toFixed(5)).join(':');
    if (positions.has(key)) join(i, positions.get(key));
    else positions.set(key, i);
  });
  for (let i = 0; i < faces.length; i += 3) { join(faces[i], faces[i + 1]); join(faces[i], faces[i + 2]); }
  const groups = new Map();
  points.forEach((p, i) => { const key = get(i); if (!groups.has(key)) groups.set(key, []); groups.get(key).push(p); });
  return [...groups.values()].map(bounds);
}

export function audit(original = false) {
  for (const row of variants) {
    const file = original ? `${originalRoot}/${row.short}.glb` : `${root}/ew3d-${row.short}.glb`;
    const { json, accessor } = parse(file);
    const positionAccessors = json.accessors.filter((a, i) => json.meshes.some(m => m.primitives.some(p => p.attributes.POSITION === i)));
    const points = positionAccessors.reduce((sum, a) => sum + a.count, 0), kb = statSync(file).size / 1024;
    const allPoints = [];
    console.log(`\n${row.short}: ${kb.toFixed(2)} KB, ${points} points, ${json.textures?.length || 0} textures`);
    if (original) console.log('Materials:', JSON.stringify(json.materials.map(m => ({ name: m.name, ...m.pbrMetallicRoughness, alphaMode: m.alphaMode }))));
    function walk(index, parentMatrix) {
      const node = json.nodes[index], matrix = multiply(parentMatrix, localMatrix(node));
      if (node.mesh !== undefined) for (const primitive of json.meshes[node.mesh].primitives) {
        const positions = accessor(primitive.attributes.POSITION).map(p => worldPoint(p, matrix));
        allPoints.push(...positions);
        if (original) {
          const faces = primitive.indices === undefined ? positions.map((_, i) => i) : accessor(primitive.indices).flat();
          console.log(`  ${node.name || json.meshes[node.mesh].name || ''} / ${json.materials[primitive.material]?.name || primitive.material}: ${format(bounds(positions))}`);
          for (const b of components(positions, faces)) console.log(`    ${format(b)}`);
        }
      }
      for (const child of node.children || []) walk(child, matrix);
    }
    for (const index of json.scenes[json.scene || 0].nodes) walk(index, identity());
    const b = bounds(allPoints), dimensions = b.max.map((v, k) => v - b.min[k]);
    console.log(`  size: ${dimensions[0].toFixed(3)} x ${dimensions[2].toFixed(3)} x ${dimensions[1].toFixed(3)} (catalog ${row.w} x ${row.d} x ${row.h}), floor at ${b.min[1].toFixed(3)}`);
    console.log(`  bounds: ${format(b)}; entrance ${row.x}, ${row.z}, +z`);
    if (!original) {
      const expected = [[-row.w / 2, 0, -row.d / 2], [row.w / 2, row.h, row.d / 2]];
      for (const [i, actual] of [b.min, b.max].entries()) for (let k = 0; k < 3; k++) {
        if (Math.abs(actual[k] - expected[i][k]) > 0.00001) throw Error(`Bounds mismatch for ${row.short}, axis ${k}`);
      }
      if (points > 10000 || kb > 450 || (json.textures?.length || 0) > 6) throw Error(`Budget exceeded for ${row.short}`);
    }
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) audit(process.argv.includes('--original'));
