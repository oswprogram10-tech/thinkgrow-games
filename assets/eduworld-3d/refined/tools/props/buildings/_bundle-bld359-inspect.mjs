import { readFileSync, statSync } from 'node:fs';
import sharp from 'sharp';

// Binary GLB inspection and final budget checks for this bundle only.
async function inspect(file) {
  const buffer = readFileSync(file);
  const json = JSON.parse(buffer.subarray(20, 20 + buffer.readUInt32LE(12)).toString());
  const binary = 28 + buffer.readUInt32LE(12);
  function values(ai) {
    const a = json.accessors[ai], view = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const get = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' }[a.componentType];
    const start = binary + (view.byteOffset || 0) + (a.byteOffset || 0);
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const v = buffer[get](start + i * (view.byteStride || width * bytes) + k * bytes);
      return a.normalized ? v / (a.componentType === 5121 ? 255 : 65535) : v;
    }));
  }
  let points = 0;
  const primitives = [];
  for (const [index, node] of (json.nodes || []).entries()) {
    if (node.mesh === undefined) continue;
    for (const primitive of json.meshes[node.mesh].primitives) {
      const accessor = json.accessors[primitive.attributes.POSITION];
      points += accessor.count;
      primitives.push({ node: index, name: node.name, material: primitive.material,
        min: accessor.min, max: accessor.max, count: accessor.count,
        ...(node.translation ? { translation: node.translation } : {}),
        ...(node.scale ? { scale: node.scale } : {}),
        ...(node.rotation ? { rotation: node.rotation } : {}),
        ...(node.matrix ? { matrix: node.matrix } : {}) });
      if (process.argv.includes('--detail')) {
        const positions = values(primitive.attributes.POSITION);
        const colors = primitive.attributes.COLOR_0 === undefined ? null : values(primitive.attributes.COLOR_0);
        const indices = values(primitive.indices).flat();
        const roots = positions.map((_, i) => i), coordinates = new Map();
        const root = i => roots[i] === i ? i : (roots[i] = root(roots[i]));
        const join = (a, b) => { roots[root(a)] = root(b); };
        positions.forEach((p, i) => {
          const key = p.map(n => n.toFixed(5)).join(',');
          if (coordinates.has(key)) join(i, coordinates.get(key));
          else coordinates.set(key, i);
        });
        for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
        const groups = new Map();
        positions.forEach((p, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
        primitives.at(-1).parts = [...groups.values()].map(ids => ({
          min: [0, 1, 2].map(k => +Math.min(...ids.map(i => positions[i][k])).toFixed(5)),
          max: [0, 1, 2].map(k => +Math.max(...ids.map(i => positions[i][k])).toFixed(5)),
          color: colors?.[ids[0]]?.map(n => +n.toFixed(4)), points: ids.length,
          ...(ids.length === 18 ? { vertices: [...new Map(ids.map(i => [positions[i].join(','), positions[i].map(n => +n.toFixed(5))])).values()] } : {})
        }));
      }
    }
  }
  if (process.argv.includes('--summary')) {
    const min = [0, 1, 2].map(k => Math.min(...primitives.map(p => p.min[k])));
    const max = [0, 1, 2].map(k => Math.max(...primitives.map(p => p.max[k])));
    const dimensions = { w: max[0] - min[0], d: max[2] - min[2], h: max[1] - min[1] };
    const expected = file.includes('-10-b-') ? { w: 7.8536, d: 5.9666, h: 5.17 } : { w: 7.28, d: 6.22, h: 4.28 };
    const images = await Promise.all((json.images || []).map(async image => {
      const view = json.bufferViews[image.bufferView];
      const metadata = await sharp(buffer.subarray(binary + (view.byteOffset || 0), binary + (view.byteOffset || 0) + view.byteLength)).metadata();
      return { width: metadata.width, height: metadata.height };
    }));
    const pass = points <= 10000 && buffer.length <= 450 * 1024 && images.length <= 6 &&
      ['w', 'd', 'h'].every(k => Math.abs(dimensions[k] - expected[k]) < .00001) &&
      Math.abs(min[1]) < .00001 && Math.abs(min[0] + max[0]) < .00001 && Math.abs(min[2] + max[2]) < .00001;
    if (!pass) process.exitCode = 1;
    return { file, KB: +(statSync(file).size / 1024).toFixed(2), points,
      textures: (json.textures || []).length, images, min, max, dimensions, pass };
  }
  return { file, KB: +(statSync(file).size / 1024).toFixed(2), points,
    textures: (json.textures || []).length,
    materials: json.materials, primitives };
}
for (const file of process.argv.slice(2).filter(a => !a.startsWith('--'))) {
  if (process.argv.includes('--pixels')) {
    const image = sharp(file);
    const regions = { A: [650, 245], B: [650, 1035] };
    const samples = {};
    async function sample(left, top) {
      const { data, info } = await image.clone().extract({ left, top, width: 16, height: 16 }).raw().toBuffer({ resolveWithObject: true });
      return [0, 1, 2].map(channel => {
        let sum = 0;
        for (let i = channel; i < data.length; i += info.channels) sum += data[i];
        return +(sum / (info.width * info.height)).toFixed(1);
      });
    }
    for (const [variant, [left, top]] of Object.entries(regions)) {
      samples[variant] = { originalWallRGB: await sample(left, top), refinedWallRGB: await sample(left, top + 380) };
    }
    console.log(JSON.stringify(samples, null, 2));
  } else console.log(JSON.stringify(await inspect(file), null, process.argv.includes('--detail') ? 0 : 2));
}
