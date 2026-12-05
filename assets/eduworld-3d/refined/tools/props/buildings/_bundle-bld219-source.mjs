// Bundle-local source reader: preserve the catalog shells, roofs and landmarks.
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
export const SHORTS = ['08-a', '08-b', '09-a', '09-b'].map(s => `bld-cct-c04-${s}-v1`);
const identity = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
function multiply(a, b) {
  return Array.from({ length: 16 }, (_, i) => {
    const r = i % 4, c = Math.floor(i / 4);
    return [0, 1, 2, 3].reduce((s, k) => s + a[k * 4 + r] * b[c * 4 + k], 0);
  });
}
function matrix(node) {
  if (node.matrix) return node.matrix;
  const [x, y, z, w] = node.rotation || [0, 0, 0, 1];
  const s = node.scale || [1, 1, 1], t = node.translation || [0, 0, 0];
  return [(1 - 2 * (y * y + z * z)) * s[0], 2 * (x * y + z * w) * s[0], 2 * (x * z - y * w) * s[0], 0,
    2 * (x * y - z * w) * s[1], (1 - 2 * (x * x + z * z)) * s[1], 2 * (y * z + x * w) * s[1], 0,
    2 * (x * z + y * w) * s[2], 2 * (y * z - x * w) * s[2], (1 - 2 * (x * x + y * y)) * s[2], 0, ...t, 1];
}

export function loadSource(short) {
  const buffer = readFileSync(`${SOURCE}${short}.glb`);
  const length = buffer.readUInt32LE(12), gltf = JSON.parse(buffer.toString('utf8', 20, 20 + length));
  const binary = buffer.subarray(28 + length);
  const sizes = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  const types = { 5121: ['readUInt8', 1], 5123: ['readUInt16LE', 2], 5125: ['readUInt32LE', 4], 5126: ['readFloatLE', 4] };
  function accessor(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView], n = sizes[a.type];
    const [read, bytes] = types[a.componentType], stride = v.byteStride || n * bytes;
    const out = [];
    for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) {
      out.push(binary[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * stride + j * bytes));
    }
    return out;
  }
  const parts = [];
  function visit(index, parent) {
    const node = gltf.nodes[index], m = multiply(parent, matrix(node));
    for (const [pi, p] of (gltf.meshes?.[node.mesh]?.primitives || []).entries()) {
      const input = accessor(p.attributes.POSITION), normal = p.attributes.NORMAL === undefined ? input.map(() => 0) : accessor(p.attributes.NORMAL);
      const positions = [], normals = [];
      for (let i = 0; i < input.length; i += 3) {
        const v = input.slice(i, i + 3), n = normal.slice(i, i + 3);
        for (let k = 0; k < 3; k++) positions.push(m[k] * v[0] + m[k + 4] * v[1] + m[k + 8] * v[2] + m[k + 12]);
        const transformed = [0, 1, 2].map(k => m[k] * n[0] + m[k + 4] * n[1] + m[k + 8] * n[2]);
        const len = Math.hypot(...transformed) || 1;
        normals.push(...transformed.map(v => v / len));
      }
      const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
      const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
      const colorAccessor = p.attributes.COLOR_0 === undefined ? undefined : gltf.accessors[p.attributes.COLOR_0];
      const colors = colorAccessor ? accessor(p.attributes.COLOR_0).map(v => colorAccessor.normalized && colorAccessor.componentType !== 5126 ? v / (colorAccessor.componentType === 5121 ? 255 : 65535) : v) : undefined;
      parts.push({ name: node.name || `node${index}:${pi}`, material: p.material, positions, normals, sourceColors: colors,
        uvs: p.attributes.TEXCOORD_0 === undefined ? Array(positions.length / 3 * 2).fill(0) : accessor(p.attributes.TEXCOORD_0),
        indices: p.indices === undefined ? Array.from({ length: positions.length / 3 }, (_, i) => i) : accessor(p.indices),
        box: { min, max } });
    }
    for (const child of node.children || []) visit(child, m);
  }
  for (const root of gltf.scenes[gltf.scene || 0].nodes) visit(root, identity());
  return { materials: gltf.materials, parts };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--audit')) {
    const refined = fileURLToPath(new URL('../../../', import.meta.url));
    const catalog = [[6.08, 4.7, 3.53], [7.0246, 4.8765, 5.7183], [5.36, 4.84, 3.53], [6.2182, 5.0067, 5.7183]];
    const entrances = [[0, 2.1], [-.1375, 2.01325], [0, 2.17], [-.1375, 2.07835]];
    let sharedHashes;
    const sharp = (await import('sharp')).default;
    for (const [modelIndex, short] of SHORTS.entries()) {
      const file = `${refined}ew3d-${short}.glb`, b = readFileSync(file);
      const jsonLength = b.readUInt32LE(12);
      const gltf = JSON.parse(b.toString('utf8', 20, 20 + jsonLength));
      const positions = gltf.meshes.flatMap(m => m.primitives.map(p => gltf.accessors[p.attributes.POSITION]));
      const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p.min[k])));
      const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p.max[k])));
      const points = positions.reduce((s, a) => s + a.count, 0);
      const result = { short, KB: +(b.length / 1024).toFixed(2), points, textures: gltf.textures?.length || 0,
        size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]].map(v => +v.toFixed(6)),
        center: [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2].map(v => +v.toFixed(6)), floor: min[1] };
      const doorMaterial = gltf.materials.findIndex(m => m.name === 'Deep saturated painted door');
      const doorPrimitives = gltf.meshes.flatMap(m => m.primitives).filter(p => p.material === doorMaterial);
      const entry = entrances[modelIndex], corners = new Set();
      for (const primitive of doorPrimitives) {
        const a = gltf.accessors[primitive.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
        const n = gltf.accessors[primitive.attributes.NORMAL], nv = gltf.bufferViews[n.bufferView];
        for (let i = 0; i < a.count; i++) {
          const offset = 28 + jsonLength + (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || 12);
          const normalOffset = 28 + jsonLength + (nv.byteOffset || 0) + (n.byteOffset || 0) + i * (nv.byteStride || 12);
          const x = b.readFloatLE(offset), y = b.readFloatLE(offset + 4), z = b.readFloatLE(offset + 8);
          if (Math.abs(z - entry[1]) < .00001 && b.readFloatLE(normalOffset + 8) > .99) {
            for (const side of [-1, 1]) for (const yy of [.18, 1.58]) {
              if (Math.abs(x - entry[0] - side * .36) < .00001 && Math.abs(y - yy) < .00001) corners.add(`${side}:${yy}`);
            }
          }
        }
      }
      result.entranceExact = corners.size === 4;
      const manifest = JSON.parse(readFileSync(`${refined}manifest/building-${short}.json`, 'utf8'));
      result.manifestCorrect = manifest[`model:ew3d-${short}`]?.file === `ew3d-${short}.glb`;
      const hashes = [], imageSizes = [];
      for (const image of gltf.images || []) {
        const view = gltf.bufferViews[image.bufferView];
        const bytes = b.subarray(28 + jsonLength + (view.byteOffset || 0), 28 + jsonLength + (view.byteOffset || 0) + view.byteLength);
        hashes.push(createHash('sha256').update(bytes).digest('hex'));
        const info = await sharp(bytes).metadata(); imageSizes.push([info.width, info.height]);
      }
      if (sharedHashes && JSON.stringify(sharedHashes) !== JSON.stringify(hashes)) throw Error('Textures are not shared across bundle');
      sharedHashes = hashes;
      result.imageSizes = imageSizes;
      result.catalogExact = result.size.every((v, i) => Math.abs(v - catalog[modelIndex][i]) < .00002) && result.center.every(v => Math.abs(v) < .00001) && Math.abs(result.floor) < .00001;
      console.log(JSON.stringify(result));
      if (points > 10000 || b.length > 450 * 1024 || result.textures > 6) throw Error('Bundle exceeds budget');
      if (!result.catalogExact) throw Error('Model is not exactly centered at catalog size');
      if (!result.entranceExact || !result.manifestCorrect) throw Error('Entrance or manifest verification failed');
      if (imageSizes.some(([w, h], i) => w > (i === 0 ? 512 : 256) || h > (i === 0 ? 512 : 256))) throw Error('Texture exceeds resolution budget');
    }
    process.exit(0);
  }
  for (const short of SHORTS) {
    const { materials, parts } = loadSource(short);
    console.log(short, 'points', parts.reduce((s, p) => s + p.positions.length / 3, 0));
    console.log(JSON.stringify(materials.map((m, i) => ({ i, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode })), null, 2));
    console.log(parts.map((p, i) => ({ i, name: p.name, mat: p.material, points: p.positions.length / 3,
      min: p.box.min.map(v => +v.toFixed(5)), max: p.box.max.map(v => +v.toFixed(5)) })));
    if (process.argv.includes('--windows')) {
      const p = parts[2];
      for (let start = 0; start < p.positions.length / 3; start += start === 72 ? 114 : 36) {
        const count = start === 72 ? 114 : 36, xyz = p.positions.slice(start * 3, (start + count) * 3);
        console.log('WINDOW', start, JSON.stringify({ min: [0, 1, 2].map(k => +Math.min(...xyz.filter((_, i) => i % 3 === k)).toFixed(5)), max: [0, 1, 2].map(k => +Math.max(...xyz.filter((_, i) => i % 3 === k)).toFixed(5)) }));
      }
    }
    if (process.argv.includes('--detail') && /08-/.test(short)) for (const p of parts) {
      const colors = p.sourceColors || [], channels = colors.length / (p.positions.length / 3);
      const groups = [];
      for (let start = 0; start < p.positions.length / 3;) {
        const color = colors.slice(start * channels, (start + 1) * channels);
        let end = start + 1;
        while (end < p.positions.length / 3 && color.every((c, k) => Math.abs(c - colors[end * channels + k]) < 1e-5)) end++;
        const xyz = p.positions.slice(start * 3, end * 3);
        groups.push({ start, n: end - start, color: color.map(v => +v.toFixed(4)),
          min: [0, 1, 2].map(k => +Math.min(...xyz.filter((_, i) => i % 3 === k)).toFixed(5)),
          max: [0, 1, 2].map(k => +Math.max(...xyz.filter((_, i) => i % 3 === k)).toFixed(5)) });
        start = end;
      }
      console.log('MAT', p.material, JSON.stringify(groups));
    }
  }
}
