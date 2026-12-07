// Original component boundaries are retained, including the octagonal masts,
// stepped feet, separate backboards and the signal which faces +x on 001.
import { readFile } from 'node:fs/promises';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';

export const PARTS = {
  '001': {
    base: [0, 0, 120], mast: [0, 120, 48], cap: [0, 168, 72],
    mountLow: [0, 240, 36, 'round'], mountHigh: [0, 276, 36, 'round'],
    backboard: [0, 312, 36, 'round'], sideMount: [0, 348, 36, 'round'],
    button: [0, 384, 36, 'round'], gasket: [1, 0, 36, 'round'],
    housing: [1, 36, 36, 'round'],
    hoodRed: [1, 72, 36, 'hood'], hoodAmber: [1, 108, 36, 'hood'], hoodGreen: [1, 144, 36, 'hood'],
    sideHousing: [1, 180, 36, 'round'], sideHoodRed: [1, 216, 30, 'sideHood'], sideHoodGreen: [1, 246, 30, 'sideHood'],
    push: [1, 276, 72], red: [2, 0, 72], amber: [2, 72, 72], green: [2, 144, 72],
    sideRed: [2, 216, 72], sideGreen: [2, 288, 72],
  },
  '002': {
    base: [0, 0, 120], mast: [0, 120, 48], cap: [0, 168, 72],
    arm: [0, 240, 30, 'round'], armBrace: [0, 270, 36, 'round'],
    backboard: [0, 306, 36, 'round'], lowerBackboard: [0, 342, 36, 'round'], button: [0, 378, 36, 'round'],
    housing: [1, 0, 36, 'round'],
    hoodRed: [1, 36, 36, 'hood'], hoodAmber: [1, 72, 36, 'hood'], hoodGreen: [1, 108, 36, 'hood'],
    lowerHousing: [1, 144, 36, 'round'], push: [1, 180, 72],
    red: [2, 0, 72], amber: [2, 72, 72], green: [2, 144, 72],
    lowerRed: [2, 216, 96], lowerAmber: [2, 312, 96], lowerGreen: [2, 408, 96],
  },
  '003': {
    base: [0, 0, 120], mast: [0, 120, 48], backboard: [0, 168, 36, 'round'], button: [0, 204, 36, 'round'],
    cap: [1, 0, 48], housing: [1, 48, 36, 'round'],
    hoodRed: [1, 84, 36, 'hood'], hoodAmber: [1, 120, 36, 'hood'], hoodGreen: [1, 156, 36, 'hood'],
    push: [1, 192, 72], beacon: [2, 0, 72],
    red: [2, 72, 72], amber: [2, 144, 72], green: [2, 216, 72],
  },
  '004': {
    base: [0, 0, 120], mast: [0, 120, 48], housing: [0, 168, 36, 'round'], footBand: [1, 0, 48],
    hoodRed: [1, 48, 30, 'hood'], hoodAmber: [1, 78, 30, 'hood'], hoodGreen: [1, 108, 30, 'hood'],
    backHoodRed: [1, 138, 30, 'backHood'], backHoodAmber: [1, 168, 30, 'backHood'], backHoodGreen: [1, 198, 30, 'backHood'],
    rightHoodRed: [1, 228, 30, 'sideHood'], rightHoodAmber: [1, 258, 30, 'sideHood'], rightHoodGreen: [1, 288, 30, 'sideHood'],
    leftHoodRed: [1, 318, 30, 'leftHood'], leftHoodAmber: [1, 348, 30, 'leftHood'], leftHoodGreen: [1, 378, 30, 'leftHood'],
    cornice: [1, 408, 36, 'round'], roof: [1, 444, 72],
    red: [2, 0, 72], amber: [2, 72, 72], green: [2, 144, 72],
    backRed: [2, 216, 72], backAmber: [2, 288, 72], backGreen: [2, 360, 72],
    rightRed: [2, 432, 72], rightAmber: [2, 504, 72], rightGreen: [2, 576, 72],
    leftRed: [2, 648, 72], leftAmber: [2, 720, 72], leftGreen: [2, 792, 72],
  },
};

export function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]); max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

export async function source(short) {
  const body = await readFile(ORIGINALS + short + '.glb');
  const length = body.readUInt32LE(12), json = JSON.parse(body.subarray(20, 20 + length)), bin = body.subarray(28 + length);
  function accessor(index) {
    const a = json.accessors[index], v = json.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type], bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    const result = [];
    for (let i = 0; i < a.count; i++) for (let k = 0; k < width; k++) {
      const o = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || width * bytes) + k * bytes;
      let x = a.componentType === 5126 ? bin.readFloatLE(o) : a.componentType === 5121 ? bin.readUInt8(o) : a.componentType === 5123 ? bin.readUInt16LE(o) : bin.readUInt32LE(o);
      if (a.normalized) x /= { 5121: 255, 5123: 65535, 5125: 4294967295 }[a.componentType];
      result.push(x);
    }
    return { values: result, width };
  }
  const prims = json.meshes[0].primitives.map(p => ({
    positions: accessor(p.attributes.POSITION).values,
    normals: accessor(p.attributes.NORMAL).values,
    colors: accessor(p.attributes.COLOR_0),
    indices: p.indices === undefined ? null : accessor(p.indices).values,
    definition: json.materials[p.material],
  }));
  const suffix = short.slice(-3), parts = {};
  for (const [name, [pi, start, count, kind = 'original']] of Object.entries(PARTS[suffix])) {
    const p = prims[pi], positions = p.positions.slice(start * 3, (start + count) * 3);
    const color = p.colors.values.slice(start * p.colors.width, start * p.colors.width + 3);
    parts[name] = {
      name, kind, positions, normals: p.normals.slice(start * 3, (start + count) * 3), color: [...color, 1],
      physical: {
        metallicFactor: p.definition.pbrMetallicRoughness?.metallicFactor ?? 0,
        roughnessFactor: p.definition.pbrMetallicRoughness?.roughnessFactor ?? 1,
        ...(p.definition.emissiveFactor ? { emissiveFactor: p.definition.emissiveFactor } : {}),
      },
      indices: p.indices ? p.indices.filter((_, i, all) => {
        const t = Math.floor(i / 3) * 3; return all.slice(t, t + 3).every(v => v >= start && v < start + count);
      }).map(i => i - start) : Array.from({ length: count }, (_, i) => i),
      ...bounds(positions),
    };
  }
  return { parts, ...bounds(prims.flatMap(p => p.positions)) };
}
