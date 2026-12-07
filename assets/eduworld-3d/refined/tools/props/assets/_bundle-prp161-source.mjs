import { readFileSync } from 'node:fs';

export const RUN = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/oc/runs/prp161';
export const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';

export function readGlb(file) {
  const bytes = readFileSync(file);
  const length = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + length).toString());
  return { bytes, json, binary: bytes.subarray(28 + length) };
}

export function values(model, index) {
  const a = model.json.accessors[index], v = model.json.bufferViews[a.bufferView];
  const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
  const size = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
    const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * size) + k * size;
    let n = a.componentType === 5126 ? model.binary.readFloatLE(offset)
      : a.componentType === 5121 ? model.binary.readUInt8(offset)
        : a.componentType === 5123 ? model.binary.readUInt16LE(offset) : model.binary.readUInt32LE(offset);
    if (a.normalized) n /= a.componentType === 5121 ? 255 : 65535;
    return n;
  }));
}

export function source(row) {
  const model = readGlb(`${ORIGINALS}/${row.short}.glb`);
  const primitives = model.json.meshes[0].primitives.map(p => ({
    positions: values(model, p.attributes.POSITION),
    normals: values(model, p.attributes.NORMAL),
    colors: values(model, p.attributes.COLOR_0),
    indices: p.indices === undefined ? Array.from({ length: model.json.accessors[p.attributes.POSITION].count }, (_, i) => i) : values(model, p.indices).flat(),
  }));
  const carrier = row.short.includes('straddle-carrier');
  const color = (primitive, point) => primitives[primitive].colors[point].slice(0, 3);
  // These are each file's own original vertex colours. The original material
  // factors are white; preserving only those factors would lose the variants.
  const palette = {
    body: color(0, carrier ? 168 : 0),
    tyre: color(0, carrier ? 0 : 36),
    metal: color(1, 0),
    dark: color(1, 120),
    ivory: color(2, 0),
    ...(carrier ? {
      glass: color(2, 576),
      trim: primitives[2].colors.find(c => c[0] > 0.9).slice(0, 3),
      seat: primitives[1].colors.find(c => c[0] < 0.04).slice(0, 3),
    } : {}),
  };
  return { ...model, primitives, palette, carrier };
}

export function catalogRows() {
  return readFileSync(`${RUN}/list.tsv`, 'utf8').trim().split('\n').map(line => {
    const [id, short, path, name, w, d, h] = line.split('\t');
    return { id, short, path, name, w: +w, d: +d, h: +h };
  });
}
