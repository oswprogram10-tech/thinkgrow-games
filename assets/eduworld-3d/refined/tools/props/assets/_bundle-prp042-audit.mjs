import { readFileSync, statSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const runDir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp042';
export const refineDir = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine';
export const outputDir = fileURLToPath(new URL('../../../', import.meta.url));
export const rows = () => readFileSync(join(runDir, 'list.tsv'), 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

function point(v, n) {
  let [x, y, z] = v.map((p, i) => p * (n.scale?.[i] ?? 1));
  if (n.rotation) {
    const [qx, qy, qz, qw] = n.rotation;
    const tx = 2 * (qy * z - qz * y), ty = 2 * (qz * x - qx * z), tz = 2 * (qx * y - qy * x);
    [x, y, z] = [x + qw * tx + qy * tz - qz * ty, y + qw * ty + qz * tx - qx * tz, z + qw * tz + qx * ty - qy * tx];
  }
  if (n.matrix) {
    const m = n.matrix;
    return [m[0]*x+m[4]*y+m[8]*z+m[12], m[1]*x+m[5]*y+m[9]*z+m[13], m[2]*x+m[6]*y+m[10]*z+m[14]];
  }
  return [x, y, z].map((p, i) => p + (n.translation?.[i] ?? 0));
}

export function inspect(file, detail = false) {
  const bytes = readFileSync(file), len = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + len));
  const bin = 28 + len;
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity], parts = [];
  let points = 0;
  for (const mesh of gltf.meshes ?? []) for (const p of mesh.primitives) points += gltf.accessors[p.attributes.POSITION].count;
  const visit = (ni, parents = []) => {
    const node = gltf.nodes[ni], transforms = [node, ...parents];
    if (node.mesh !== undefined) for (const p of gltf.meshes[node.mesh].primitives) {
      const a = gltf.accessors[p.attributes.POSITION], v = gltf.bufferViews[a.bufferView];
      const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < a.count; i++) {
        const start = bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * (v.byteStride ?? 12);
        const raw = [0, 4, 8].map(k => bytes.readFloatLE(start + k));
        const at = transforms.reduce((r, t) => point(r, t), raw);
        at.forEach((c, k) => { lo[k] = Math.min(lo[k], c); hi[k] = Math.max(hi[k], c); min[k] = Math.min(min[k], c); max[k] = Math.max(max[k], c); });
      }
      if (detail) {
        const colorAccessor = gltf.accessors[p.attributes.COLOR_0], cv = colorAccessor ? gltf.bufferViews[colorAccessor.bufferView] : null;
        const groups = new Map();
        for (let i = 0; i < a.count; i++) {
          const pos = bin + (v.byteOffset ?? 0) + (a.byteOffset ?? 0) + i * (v.byteStride ?? 12);
          const at = transforms.reduce((r, t) => point(r, t), [0, 4, 8].map(k => bytes.readFloatLE(pos + k)));
          let key = 'none';
          if (cv) {
            const size = colorAccessor.type === 'VEC4' ? 4 : 3, float = colorAccessor.componentType === 5126;
            const cpos = bin + (cv.byteOffset ?? 0) + (colorAccessor.byteOffset ?? 0) + i * (cv.byteStride ?? size * (float ? 4 : 1));
            key = [0, 1, 2].map(k => +(float ? bytes.readFloatLE(cpos + k * 4) : bytes[cpos + k] / 255).toFixed(3)).join(',');
          }
          const group = groups.get(key) ?? { color: key, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], points: 0 };
          at.forEach((c, k) => { group.min[k] = Math.min(group.min[k], c); group.max[k] = Math.max(group.max[k], c); });
          group.points++;
          groups.set(key, group);
        }
        parts.push({ name: node.name, min: lo.map(v => +v.toFixed(4)), max: hi.map(v => +v.toFixed(4)), points: a.count, groups: [...groups.values()].map(g => ({ ...g, min: g.min.map(v => +v.toFixed(4)), max: g.max.map(v => +v.toFixed(4)) })) });
      }
    }
    for (const child of node.children ?? []) visit(child, transforms);
  };
  for (const ni of gltf.scenes[gltf.scene ?? 0].nodes) visit(ni);
  return { file: basename(file), bytes: statSync(file).size, KB: +(bytes.length / 1024).toFixed(1), points, textures: gltf.textures?.length ?? 0, min, max, size: [max[0]-min[0], max[2]-min[2], max[1]-min[1]].map(v => +v.toFixed(5)), ...(detail ? { parts } : {}) };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const original = process.argv.includes('--original');
  for (const row of rows()) {
    const file = original ? join(refineDir, 'orig-bld', row.short + '.glb') : join(outputDir, basename(row.path));
    const result = inspect(file, original);
    if (!original) {
      const expected = [row.w, row.d, row.h];
      const exact = result.size.every((v, i) => Math.abs(v - expected[i]) < 0.00002);
      const centred = Math.abs(result.min[0] + result.max[0]) < 0.00002 && Math.abs(result.min[2] + result.max[2]) < 0.00002;
      const floor = Math.abs(result.min[1]) < 0.00002;
      result.pass = exact && centred && floor && result.points <= 6000 && result.bytes <= 300000 && result.textures <= 6;
      if (!result.pass) process.exitCode = 1;
    }
    console.log(JSON.stringify(result));
  }
}
