import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp166';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const OUTPUT = '/home/user/thinkgrow-games/assets/eduworld-3d/refined';
export function glb(file) {
  const data = readFileSync(file);
  const size = data.readUInt32LE(12);
  return { data, json: JSON.parse(data.subarray(20, 20 + size).toString()), bin: data.subarray(28 + size) };
}
export function rows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}
export function accessor(asset, index) {
  const a = asset.json.accessors[index], v = asset.json.bufferViews[a.bufferView];
  const count = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 }[a.type];
  const size = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  const read = { 5120: 'readInt8', 5121: 'readUInt8', 5122: 'readInt16LE', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: count }, (_, k) => asset.bin[read]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || size * count) + k * size)));
}
export function components(asset) {
  const out = [];
  for (const mesh of asset.json.meshes) for (const p of mesh.primitives) {
    const pos = accessor(asset, p.attributes.POSITION), normals = accessor(asset, p.attributes.NORMAL), colours = accessor(asset, p.attributes.COLOR_0);
    const index = p.indices === undefined ? pos.map((_, i) => i) : accessor(asset, p.indices).flat();
    const parent = pos.map((_, i) => i), root = i => parent[i] === i ? i : (parent[i] = root(parent[i]));
    const shared = new Map();
    for (let i = 0; i < pos.length; i++) {
      const key = pos[i].map(v => v.toFixed(5)).join(',') + '/' + colours[i].map(v => v.toFixed(5)).join(',');
      if (shared.has(key)) parent[root(i)] = root(shared.get(key)); else shared.set(key, i);
    }
    for (let i = 0; i < index.length; i += 3) for (let k = 1; k < 3; k++) parent[root(index[i + k])] = root(index[i]);
    const groups = new Map();
    for (let i = 0; i < index.length; i += 3) {
      const key = root(index[i]);
      if (!groups.has(key)) groups.set(key, { positions: [], normals: [], indices: [], color: colours[index[i]], material: p.material });
      const g = groups.get(key);
      for (let k = 0; k < 3; k++) { const at = index[i + k]; g.indices.push(g.positions.length / 3); g.positions.push(...pos[at]); g.normals.push(...normals[at]); }
    }
    for (const g of groups.values()) {
      g.min = [0, 1, 2].map(k => Math.min(...g.positions.filter((_, i) => i % 3 === k)));
      g.max = [0, 1, 2].map(k => Math.max(...g.positions.filter((_, i) => i % 3 === k)));
      out.push(g);
    }
  }
  return out;
}
function stats(row, original) {
  const file = original ? `${ORIGINALS}/${row.short}.glb` : `${OUTPUT}/${row.path.split('/').at(-1)}`;
  const asset = glb(file), j = asset.json;
  const points = j.meshes.reduce((sum, m) => sum + m.primitives.reduce((s, p) => s + j.accessors[p.attributes.POSITION].count, 0), 0);
  const primitives = j.meshes.flatMap(m => m.primitives);
  const min = [0, 1, 2].map(k => Math.min(...primitives.map(p => j.accessors[p.attributes.POSITION].min[k])));
  const max = [0, 1, 2].map(k => Math.max(...primitives.map(p => j.accessors[p.attributes.POSITION].max[k])));
  const result = { short: row.short, KB: +(asset.data.length / 1024).toFixed(2), bytes: asset.data.length, points, textures: (j.textures || []).length, size: [max[0] - min[0], max[2] - min[2], max[1] - min[1]].map(x => +x.toFixed(6)), min, max };
  if (original) {
    result.materials = j.materials.map((m, i) => ({ i, name: m.name, rgba: m.pbrMetallicRoughness?.baseColorFactor }));
    result.nodes = j.nodes.map(n => ({ name: n.name, mesh: n.mesh, t: n.translation, r: n.rotation, s: n.scale, matrix: n.matrix }));
    result.meshes = j.meshes.map(m => ({ name: m.name, parts: m.primitives.map(p => ({ mat: p.material, count: j.accessors[p.attributes.POSITION].count, min: j.accessors[p.attributes.POSITION].min, max: j.accessors[p.attributes.POSITION].max })) }));
    if (process.argv.includes('--colours')) {
      result.colours = primitives.map(p => {
        const pos = accessor(asset, p.attributes.POSITION), colour = accessor(asset, p.attributes.COLOR_0);
        const groups = new Map();
        colour.forEach((c, i) => {
          const key = c.map(v => +v.toFixed(5)).join(',');
          if (!groups.has(key)) groups.set(key, { rgb: c.map(v => +v.toFixed(5)), count: 0, min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity], runs: [] });
          const g = groups.get(key); g.count++;
          for (let k = 0; k < 3; k++) { g.min[k] = Math.min(g.min[k], pos[i][k]); g.max[k] = Math.max(g.max[k], pos[i][k]); }
          let run = g.runs.at(-1);
          if (!run || run.end !== i) { run = { start: i, end: i, min: [...pos[i]], max: [...pos[i]] }; g.runs.push(run); }
          run.end = i + 1;
          for (let k = 0; k < 3; k++) { run.min[k] = Math.min(run.min[k], pos[i][k]); run.max[k] = Math.max(run.max[k], pos[i][k]); }
        });
        return { material: p.material, attributes: p.attributes, groups: [...groups.values()].map(g => ({ ...g, min: g.min.map(v => +v.toFixed(5)), max: g.max.map(v => +v.toFixed(5)), runs: g.runs.map(r => ({ count: r.end - r.start, min: r.min.map(v => +v.toFixed(5)), max: r.max.map(v => +v.toFixed(5)) })) })) };
      });
      delete result.materials; delete result.nodes; delete result.meshes;
      if (process.argv.includes('--compact')) result.colours.forEach(p => p.groups.forEach(g => { delete g.runs; }));
    }
    if (process.argv.includes('--components')) {
      result.components = components(asset).map((g, i) => ({ i, color: g.color.map(v => +v.toFixed(5)), count: g.positions.length / 3, min: g.min.map(v => +v.toFixed(5)), max: g.max.map(v => +v.toFixed(5)) }));
      delete result.materials; delete result.nodes; delete result.meshes;
    }
  } else {
    const actual = primitives.flatMap(p => accessor(asset, p.attributes.POSITION));
    const actualMin = [0, 1, 2].map(k => Math.min(...actual.map(v => v[k]))), actualMax = [0, 1, 2].map(k => Math.max(...actual.map(v => v[k])));
    result.actualSize = [actualMax[0] - actualMin[0], actualMax[2] - actualMin[2], actualMax[1] - actualMin[1]].map(x => +x.toFixed(6));
    const exact = result.size.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < 0.00001);
    const positionsExact = result.actualSize.every((v, i) => Math.abs(v - [row.w, row.d, row.h][i]) < .00001);
    const original = glb(`${ORIGINALS}/${row.short}.glb`), mainColours = components(original).map(g => g.color).filter(c => Math.abs(c[0] - .55834) > .00001);
    result.sourceColoursRetained = mainColours.every(c => j.materials.some(m => m.pbrMetallicRoughness.baseColorFactor.slice(0, 3).every((v, k) => Math.abs(v - c[k]) < .000001)));
    result.pass = asset.data.length <= 450000 && points <= 10000 && result.textures <= 6 && exact && positionsExact && result.sourceColoursRetained && Math.abs(actualMin[1]) < 0.00001 && Math.abs(actualMin[0] + actualMax[0]) < 0.00001 && Math.abs(actualMin[2] + actualMax[2]) < 0.00001;
  }
  return result;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--pair-layout')) {
    const file = `${RUN}/cmp.png`, data = readFileSync(file), { width, height } = await sharp(data).metadata();
    const overlays = [];
    for (let pair = 0; pair < 6; pair++) for (let view = 0; view < 2; view++) for (let version = 0; version < 2; version++) {
      const top = pair * 760 + version * 380, left = view * 480;
      overlays.push({ input: await sharp(data).extract({ left, top, width: 480, height: 380 }).toBuffer(), left: version * 480, top: pair * 760 + view * 380 });
    }
    await sharp({ create: { width, height, channels: 3, background: '#e6e5d9' } }).composite(overlays).png().toFile(file);
    console.log('Final comparison: original left, refined right; front and back for all six models.');
    process.exit(0);
  }
  const original = process.argv.includes('--original');
  const selected = rows().filter(r => !process.argv.includes('--short') || r.short === process.argv[process.argv.indexOf('--short') + 1]);
  const report = selected.map(r => stats(r, original));
  let audit;
  if (process.argv.includes('--audit') && !original) {
    const hashes = [];
    const textureDimensions = [];
    for (const row of selected) {
      const asset = glb(`${OUTPUT}/${row.path.split('/').at(-1)}`);
      const images = asset.json.images.map(image => { const v = asset.json.bufferViews[image.bufferView]; return asset.bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength); });
      hashes.push(images.map(data => createHash('sha256').update(data).digest('hex')));
      const sizes = [];
      for (const data of images) { const m = await sharp(data).metadata(); sizes.push([m.width, m.height]); }
      textureDimensions.push(sizes);
    }
    const sharedTextures = hashes.every(h => JSON.stringify(h) === JSON.stringify(hashes[0]));
    const maxTextureSize = Math.max(...textureDimensions.flat(2));
    audit = { sharedTextures, maxTextureSize, uniqueTextureImages: new Set(hashes.flat()).size };
    if (!sharedTextures || maxTextureSize > 512) process.exitCode = 1;
  }
  console.log(JSON.stringify(audit ? { models: report, audit } : report, null, 2));
  if (!original && report.some(r => !r.pass)) process.exitCode = 1;
}
