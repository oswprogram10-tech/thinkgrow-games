import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const shorts = ['bld-cct-c08-08-a-v1', 'bld-cct-c08-08-b-v1', 'bld-cct-c08-09-a-v1', 'bld-cct-c08-09-b-v1'];
const sizes = [[4.96, 4.75, 3.33], [5.7702, 4.9416, 5.7183], [6, 4.96, 3.33], [6.935, 5.1369, 5.7183]];
const round = n => +n.toFixed(5);

function parse(path) {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const data = bytes.subarray(28 + length);
  const accessor = index => {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { VEC2: 2, VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type];
    const bytesPer = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = data[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * bytesPer) + k * bytesPer);
      return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    }));
  };
  return { bytes, json, accessor };
}

for (const [index, short] of shorts.entries()) {
  const original = process.argv.includes('--source');
  const { bytes, json, accessor } = parse(original ? source + short + '.glb' : root + 'ew3d-' + short + '.glb');
  const primitives = json.meshes.flatMap(m => m.primitives);
  const positions = primitives.flatMap(p => accessor(p.attributes.POSITION));
  const min = [0, 1, 2].map(k => Math.min(...positions.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...positions.map(p => p[k])));
  const got = [max[0] - min[0], max[2] - min[2], max[1] - min[1]];
  const points = primitives.reduce((n, p) => n + json.accessors[p.attributes.POSITION].count, 0);
  console.log(`${short}: ${(bytes.length / 1024).toFixed(1)} KB; ${points} points; ${json.textures?.length || 0} textures; size ${got.map(round).join(' x ')}; min ${min.map(round)}; max ${max.map(round)}`);
  if (original) {
    for (const p of primitives) {
      const ps = accessor(p.attributes.POSITION), cs = p.attributes.COLOR_0 === undefined ? ps.map(() => [1, 1, 1, 1]) : accessor(p.attributes.COLOR_0);
      const groups = [];
      for (let i = 0; i < ps.length; i++) {
        const color = cs[i].map(round).join(',');
        if (!groups.length || groups.at(-1).color !== color) groups.push({ color, count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
        const g = groups.at(-1); g.count++;
        for (let k = 0; k < 3; k++) { g.min[k] = Math.min(g.min[k], ps[i][k]); g.max[k] = Math.max(g.max[k], ps[i][k]); }
      }
      console.log(JSON.stringify({ material: json.materials[p.material].name, groups: groups.map(g => ({ ...g, min: g.min.map(round), max: g.max.map(round) })) }));
    }
  } else {
    if (bytes.length > 450 * 1024 || points > 10000 || (json.textures?.length || 0) > 6) throw Error('Budget exceeded');
    if (got.some((n, k) => Math.abs(n - sizes[index][k]) > .00002) || Math.abs(min[1]) > .00001 || Math.abs(min[0] + max[0]) > .00002 || Math.abs(min[2] + max[2]) > .00002) throw Error('Catalog bounds do not match');
  }
}
