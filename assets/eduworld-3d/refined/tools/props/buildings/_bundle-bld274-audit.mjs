import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const source = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const root = fileURLToPath(new URL('../../../', import.meta.url));
const shorts = ['bld-cct-c23-10-a-v1', 'bld-cct-c23-10-b-v1'];
const sizes = [[5.84, 4.905, 3.33], [6.7558, 5.0718, 5.7183]];
const entrances = [[0, 2.2075], [-.1375, 2.1109]];
const round = value => +value.toFixed(5);

function parse(path) {
  const bytes = readFileSync(path), length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  const data = bytes.subarray(28 + length);
  const accessor = index => {
    const a = json.accessors[index], view = json.bufferViews[a.bufferView];
    const width = { VEC2: 2, VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type];
    const step = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const read = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = data[read]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * step) + k * step);
      return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    }));
  };
  return { bytes, json, accessor };
}

for (const [i, short] of shorts.entries()) {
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
    console.log(JSON.stringify({ nodes: json.nodes, materials: json.materials }));
    for (const p of primitives) {
      const ps = accessor(p.attributes.POSITION);
      const cs = p.attributes.COLOR_0 === undefined ? ps.map(() => [1, 1, 1, 1]) : accessor(p.attributes.COLOR_0);
      const groups = [];
      for (let j = 0; j < ps.length; j++) {
        const color = cs[j].map(round).join(',');
        if (!groups.length || groups.at(-1).color !== color) groups.push({ color, count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] });
        const g = groups.at(-1); g.count++;
        for (let k = 0; k < 3; k++) { g.min[k] = Math.min(g.min[k], ps[j][k]); g.max[k] = Math.max(g.max[k], ps[j][k]); }
      }
      console.log(JSON.stringify({ material: json.materials[p.material].name, groups: groups.map(g => ({ ...g, min: g.min.map(round), max: g.max.map(round) })) }));
    }
  } else {
    if (bytes.length > 450 * 1024 || points > 10000 || (json.textures?.length || 0) > 6) throw Error('Budget exceeded');
    if (got.some((n, k) => Math.abs(n - sizes[i][k]) > .00002) || Math.abs(min[1]) > .00001 || Math.abs(min[0] + max[0]) > .00002 || Math.abs(min[2] + max[2]) > .00002) throw Error('Catalog bounds do not match');
    const door = primitives.find(p => json.materials[p.material].name === 'deep teal door leaf');
    const ps = accessor(door.attributes.POSITION);
    const [x, z] = entrances[i];
    if (!ps.some(p => Math.abs(p[0] - (x - .39)) < .00001 && Math.abs(p[2] - z) < .00001)) throw Error('Door does not reach the catalog entrance');
    console.log('PASS: exact centered bounds, floor y=0, entrance leaf, and all budgets.');
  }
}
