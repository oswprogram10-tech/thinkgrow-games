import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp096';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const rows = () => readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
  const [id, short, path, name, w, d, h] = line.split('\t');
  return { id, short, path, name, w: +w, d: +d, h: +h };
});

export function readGlb(path) {
  const data = readFileSync(path);
  const length = data.readUInt32LE(12);
  const json = JSON.parse(data.subarray(20, 20 + length).toString());
  const bin = data.subarray(28 + length);
  return { json, bin, bytes: data.length };
}

export function original(short) {
  return readGlb(`${ORIGINALS}/${short}.glb`);
}

export function attribute(glb, index) {
  const a = glb.json.accessors[index], view = glb.json.bufferViews[a.bufferView];
  const readers = { 5126: ['readFloatLE', 4], 5125: ['readUInt32LE', 4], 5123: ['readUInt16LE', 2], 5121: ['readUInt8', 1] };
  const [read, bytes] = readers[a.componentType];
  const width = { VEC2: 2, VEC3: 3, VEC4: 4, SCALAR: 1 }[a.type];
  const start = (view.byteOffset || 0) + (a.byteOffset || 0), stride = view.byteStride || width * bytes;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
    const v = glb.bin[read](start + i * stride + k * bytes);
    return a.normalized ? v / (a.componentType === 5121 ? 255 : 65535) : v;
  }));
}

export function originalParts(glb) {
  return glb.json.meshes.flatMap(mesh => mesh.primitives.flatMap(p => {
    const positions = attribute(glb, p.attributes.POSITION), colours = p.attributes.COLOR_0 === undefined ? [] : attribute(glb, p.attributes.COLOR_0);
    const blocks = [];
    for (let i = 0; i < positions.length; i += 36) {
      const ps = positions.slice(i, i + 36);
      blocks.push({ material: p.material, min: [0, 1, 2].map(k => +Math.min(...ps.map(v => v[k])).toFixed(5)), max: [0, 1, 2].map(k => +Math.max(...ps.map(v => v[k])).toFixed(5)), colour: colours[i]?.map(v => +v.toFixed(5)) });
    }
    return blocks;
  }));
}

export function summarize({ json, bytes }) {
  return {
    bytes,
    materials: json.materials.map((m, index) => ({ index, name: m.name, ...m.pbrMetallicRoughness, alpha: m.alphaMode })),
    nodes: json.nodes.map(n => ({ name: n.name, mesh: n.mesh, translation: n.translation, rotation: n.rotation, scale: n.scale })),
    meshes: json.meshes.map(m => ({ name: m.name, parts: m.primitives.map(p => ({ material: p.material, count: json.accessors[p.attributes.POSITION].count, min: json.accessors[p.attributes.POSITION].min, max: json.accessors[p.attributes.POSITION].max })) })),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  for (const row of rows()) {
    const glb = original(row.short);
    if (process.argv.includes('--colours')) {
      console.log(JSON.stringify({ short: row.short, colours: glb.json.meshes[0].primitives.map(p => {
        const ps = attribute(glb, p.attributes.POSITION), ns = attribute(glb, p.attributes.NORMAL), cs = attribute(glb, p.attributes.COLOR_0);
        const runs = new Map();
        for (let i = 0; i < cs.length; i++) {
          const key = JSON.stringify(cs[i].map(v => +v.toFixed(5)));
          if (!runs.has(key)) runs.set(key, { colour: cs[i], front: [], back: [], other: 0 });
          const record = runs.get(key);
          if (ns[i][2] > .99) record.front.push(ps[i]);
          else if (ns[i][2] < -.99) record.back.push(ps[i]);
          else record.other++;
        }
        return { material: p.material, colours: [...runs.values()].map(v => ({ colour: v.colour, frontCount: v.front.length, backCount: v.back.length, otherCount: v.other, frontSample: v.front[0] })) };
      }) }));
    } else console.log(JSON.stringify({ short: row.short, ...summarize(glb), blocks: originalParts(glb) }));
  }
}
