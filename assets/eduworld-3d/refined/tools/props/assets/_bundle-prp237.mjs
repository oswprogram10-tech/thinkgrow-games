import { readFileSync } from 'node:fs';
import { allParts, cylinder, transform } from '../../kit.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const SIZE = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
const READ = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };

// Detail coordinates follow each source bird's own body, wing, bill and shank layout.
const BIRDS = {
  'a160-gull-001-v1': {
    h: .54044, primary: [206, 194, 166], wing: [
      [.365, .105, .292, -.095, .0075], [.385, .072, .325, -.065, .0070],
      [.350, .060, .305, -.025, .0065], [.330, .088, .288, -.105, .0060],
    ], tail: [[.300, -.300, .286, -.205, .0022], [.307, -.288, .292, -.195, .0020]],
    chest: [[.317, .205, .294, .135, .0060]],
    legs: { x: .062, z: .02, y: [.065, .125, .185], width: .010 }, bill: [.448, .268, .050, .0011],
  },
  'a160-shorebird-001-v1': {
    h: .33627, primary: [133, 119, 90], wing: [
      [.266, .010, .231, -.105, .0040], [.278, -.005, .240, -.080, .0036],
      [.252, -.020, .218, -.120, .0033], [.239, .000, .210, -.090, .0030],
    ], tail: [[.216, -.216, .210, -.147, .0013], [.222, -.207, .216, -.139, .0012]],
    chest: [[.221, .027, .203, -.018, .0030]],
    legs: { x: .034, z: -.035, y: [.055, .105, .155], width: .0055 }, bill: [.292, .136, .061, .00075],
  },
  'a160-crane-001-v1': {
    h: 1.81356, primary: [206, 194, 166], wing: [
      [1.095, .130, .930, -.205, .0150], [1.125, .100, .960, -.170, .0135],
      [1.070, .060, .910, -.210, .0120], [1.035, .020, .885, -.175, .0110],
      [.995, .120, .865, -.130, .0100],
    ], tail: [[.934, -.535, .914, -.335, .0040], [.955, -.510, .925, -.315, .0036]],
    chest: [[.944, .292, .859, .167, .0120], [.904, .255, .846, .138, .0090]],
    legs: { x: .100, z: -.005, y: [.16, .31, .46, .61, .76], width: .016 }, bill: [1.662, .448, .112, .0015],
  },
  'a160-egret-001-v1': {
    h: 1.37285, primary: [206, 194, 166], wing: [
      [.842, .070, .738, -.177, .0100], [.862, .045, .759, -.148, .0090],
      [.821, .010, .718, -.195, .0085], [.794, .040, .700, -.155, .0075],
    ], tail: [[.732, -.414, .716, -.276, .0028], [.749, -.395, .727, -.258, .0024]],
    chest: [[.727, .194, .681, .102, .0080]],
    legs: { x: .071, z: -.030, y: [.13, .25, .37, .49, .60], width: .012 }, bill: [1.267, .325, .100, .0011],
  },
  'a160-grey-heron-001-v1': {
    h: 1.56905, primary: [107, 128, 136], wing: [
      [.975, .085, .845, -.225, .0115], [.997, .052, .867, -.193, .0100],
      [.949, .018, .825, -.247, .0095], [.916, .048, .797, -.205, .0085],
    ], tail: [[.842, -.492, .824, -.330, .0032], [.859, -.467, .838, -.308, .0028]],
    chest: [[.819, .219, .779, .130, .0090]],
    legs: { x: .084, z: -.035, y: [.14, .28, .42, .56, .69], width: .014 }, bill: [1.448, .382, .122, .0013],
  },
  'a160-mallard-001-v1': {
    h: .50295, primary: [118, 121, 90], wing: [
      [.331, .074, .254, -.119, .0068], [.352, .047, .276, -.092, .0060],
      [.316, .020, .237, -.139, .0055], [.289, .050, .218, -.105, .0050],
    ], tail: [[.240, -.304, .232, -.188, .0020], [.252, -.287, .241, -.174, .0018]],
    chest: [[.264, .180, .229, .090, .0052]],
    legs: { x: .057, z: .02, y: [.055, .105, .155], width: .009 }, bill: [.418, .274, .055, .0010],
  },
};

function readAccessor(json, binary, index) {
  const a = json.accessors[index], view = json.bufferViews[a.bufferView];
  const width = WIDTH[a.type], size = SIZE[a.componentType], read = READ[a.componentType];
  const divisor = a.normalized ? (a.componentType === 5121 ? 255 : a.componentType === 5123 ? 65535 : 4294967295) : 1;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) =>
    binary[read]((view.byteOffset || 0) + (a.byteOffset || 0) + i * (view.byteStride || width * size) + k * size) / divisor));
}

function loadSource(short) {
  const bytes = readFileSync(`${SOURCE}${short}.glb`), jsonLength = bytes.readUInt32LE(12);
  const json = JSON.parse(bytes.subarray(20, 20 + jsonLength)), binary = bytes.subarray(28 + jsonLength);
  const colours = new Map(), faces = [], bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
  for (const primitive of json.meshes[0].primitives) {
    const positions = readAccessor(json, binary, primitive.attributes.POSITION);
    const normals = readAccessor(json, binary, primitive.attributes.NORMAL);
    const vertexColours = readAccessor(json, binary, primitive.attributes.COLOR_0);
    const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor || [1, 1, 1, 1];
    const colourKeys = vertexColours.map(c => c.slice(0, 3).map((v, k) => Math.round(v * factor[k] * 255)).join(','));
    const indices = primitive.indices === undefined ? positions.map((_, i) => i) : readAccessor(json, binary, primitive.indices).flat();
    for (let i = 0; i < positions.length; i++) positions[i].forEach((v, k) => {
      bounds.min[k] = Math.min(bounds.min[k], v); bounds.max[k] = Math.max(bounds.max[k], v);
    });
    const keyed = new Map();
    for (let i = 0; i < indices.length; i += 3) {
      const ids = indices.slice(i, i + 3), key = colourKeys[ids[0]];
      if (!ids.every(id => colourKeys[id] === key)) throw new Error(`${short}: source triangle has mixed vertex colours`);
      let group = colours.get(key);
      if (!group) {
        const rgb = key.split(',').map(Number);
        group = { key, rgb, positions: [], normals: [], uvs: [], indices: [], vertices: new Map(), sums: [] };
        colours.set(key, group);
      }
      for (const old of ids) {
        const point = positions[old], normal = normals[old];
        const pointKey = point.map(v => v.toFixed(6)).join(',');
        let at = group.vertices.get(pointKey);
        if (at === undefined) {
          at = group.positions.length / 3; group.vertices.set(pointKey, at);
          group.positions.push(...point); group.normals.push(0, 0, 0); group.sums.push([0, 0, 0]);
          group.uvs.push(point[0] / .15, point[1] / .15);
        }
        normal.forEach((v, k) => group.sums[at][k] += v);
        group.indices.push(at);
      }
      faces.push({ points: ids.map(id => positions[id]), normals: ids.map(id => normals[id]), rgb: key.split(',').map(Number) });
    }
  }
  const list = [...colours.values()];
  for (const group of list) {
    group.sums.forEach((n, i) => {
      const length = Math.hypot(...n) || 1;
      n.forEach((v, k) => group.normals[i * 3 + k] = v / length);
    });
    delete group.sums; delete group.vertices;
    const min = [0, 1, 2].map(k => Math.min(...group.positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...group.positions.filter((_, i) => i % 3 === k)));
    group.box = { min, max };
    allParts().push(group);
  }
  const materials = list.map(group => ({ name: `Original colour ${group.key}`, color: [...group.rgb.map(v => v / 255), 1] }));
  list.forEach((group, i) => { group.material = i; });
  const colorId = new Map(list.map((group, i) => [group.key, i]));
  for (const p of allParts()) p.material = colorId.get(p.key);
  return { materials, colors: colorId, faces, bounds, list };
}

function makeFeather(src, colorId, side, y1, z1, y2, z2, halfWidth, relief) {
  const dy = y2 - y1, dz = z2 - z1, length = Math.hypot(dy, dz);
  if (length < 1e-5) return;
  const py = -dz / length, pz = dy / length;
  const samples = [0, .24, .52, .80, 1], profile = [0, .58, 1, .48, 0];
  const P = [], N = [], U = [], I = [];
  const sampleX = (y, z) => {
    let found = side > 0 ? -Infinity : Infinity;
    for (const f of src.faces) {
      const c = f.rgb.join(','); if (c !== src.list[colorId].key) continue;
      const [a, b, d] = f.points;
      const det = (b[1] - d[1]) * (a[2] - d[2]) + (d[2] - b[2]) * (a[1] - d[1]);
      if (Math.abs(det) < 1e-10) continue;
      const u = ((b[1] - d[1]) * (z - d[2]) + (d[2] - b[2]) * (y - d[1])) / det;
      const v = ((d[1] - a[1]) * (z - d[2]) + (a[2] - d[2]) * (y - d[1])) / det;
      if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
      const x = u * a[0] + v * b[0] + (1 - u - v) * d[0];
      found = side > 0 ? Math.max(found, x) : Math.min(found, x);
    }
    return Number.isFinite(found) ? found : null;
  };
  for (let i = 0; i < samples.length; i++) {
    const t = samples[i], cy = y1 + dy * t, cz = z1 + dz * t, width = halfWidth * profile[i];
    for (const s of [-1, 0, 1]) {
      const y = cy + py * width * s, z = cz + pz * width * s, x = sampleX(y, z);
      if (x === null) return;
      const inset = side * (s === 0 ? relief : .0008);
      P.push(x + inset, y, z);
      const n = s === 0 ? [side, 0, 0] : [side * .40, -s * py * .92, -s * pz * .92], normalLength = Math.hypot(...n);
      N.push(...n.map(v => v / normalLength)); U.push(t, (s + 1) / 2);
    }
  }
  for (let i = 0; i < samples.length - 1; i++) {
    const a = i * 3, b = a + 3;
    const faces = [a, a + 3, a + 4, a, a + 4, a + 1, a + 1, a + 4, a + 5, a + 1, a + 5, a + 2];
    I.push(...(side > 0 ? faces : faces.map((v, j) => j % 3 === 1 ? faces[j + 1] : j % 3 === 2 ? faces[j - 1] : v)));
  }
  // Keep every raised feather on the original body surface and inside its exact source envelope.
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) P[i + k] = Math.max(src.bounds.min[k] + .00002, Math.min(src.bounds.max[k] - .00002, P[i + k]));
  const part = { material: colorId, positions: P, normals: N, uvs: U, indices: I };
  part.box = { min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))) };
  allParts().push(part);
}

function addFrontBand(src, material, xCenter, y, halfWidth, radius) {
  const target = new Set(['156,121,59']);
  let min = -Infinity;
  const surface = (x, yy) => {
    let found = -Infinity;
    for (const f of src.faces) {
      if (!target.has(f.rgb.join(','))) continue;
      const [a, b, c] = f.points;
      const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
      if (Math.abs(det) < 1e-10) continue;
      const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (yy - c[1])) / det;
      const v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (yy - c[1])) / det;
      if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
      found = Math.max(found, u * a[2] + v * b[2] + (1 - u - v) * c[2]);
    }
    return Number.isFinite(found) ? found : null;
  };
  const z = surface(xCenter, y); if (z === null) return;
  cylinder(material, xCenter, y, z + radius * .48, radius, halfWidth * 2, { axis: 'x', seg: 6, bevel: 0, res: .1 });
}

function rodBetween(material, a, b, radius) {
  const d = b.map((v, k) => v - a[k]);
  const part = cylinder(material, 0, 0, 0, radius, Math.hypot(...d), { axis: 'y', seg: 6, bevel: 0, res: .1 });
  transform(part, {
    rotX: Math.atan2(d[2], d[1]) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], Math.hypot(d[1], d[2])) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2),
  });
}

function fitToCatalog(row, sourceBounds) {
  const spans = [0, 1, 2].map(k => sourceBounds.max[k] - sourceBounds.min[k]);
  const target = [row.w, row.h, row.d], scale = target.map((v, k) => v / spans[k]);
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - (sourceBounds.min[k] + sourceBounds.max[k]) / 2) * scale[k] + (k === 1 ? row.h / 2 : 0);
      const n = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n) || 1;
      n.forEach((v, k) => { part.normals[i + k] = v / length; });
    }
    part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
  }
}

function addDetails(src, row, config) {
  const featherKey = config.primary.join(',');
  const featherMaterial = src.colors.get(featherKey);
  const goldMaterial = src.colors.get('156,121,59');
  if (featherMaterial === undefined || goldMaterial === undefined) throw new Error(`Missing source detail colour for ${row.short}`);

  // A fan of individually tapered covert feathers on both original wing surfaces.
  const relief = Math.max(.0020, row.h * .0030);
  for (const side of [-1, 1]) for (const [y1, z1, y2, z2, width] of config.wing) {
    makeFeather(src, featherMaterial, side, y1, z1, y2, z2, width, relief);
  }
  // Short tail-vane grooves follow the existing rear feather fan.
  for (const side of [-1, 1]) for (const [y1, z1, y2, z2, width] of config.tail) {
    makeFeather(src, featherMaterial, side, y1, z1, y2, z2, width * 1.45, relief * .78);
  }
  // A few raised shoulder/breast coverts layer into the source wing without changing its contour.
  for (const side of [-1, 1]) for (const [y1, z1, y2, z2, width] of config.chest) {
    makeFeather(src, featherMaterial, side, y1, z1, y2, z2, width, relief * .72);
  }
  // Fine raised shank scutes, matching the source's own golden legs.
  for (const side of [-1, 1]) for (const y of config.legs.y) {
    addFrontBand(src, goldMaterial, side * config.legs.x, y, config.legs.width, Math.max(.0012, row.h * .0015));
  }
  // A subtle upper-mandible keel gives the original unaltered bill a crisp ridge.
  const [billY, billZ, billLength, billRadius] = config.bill;
  rodBetween(goldMaterial, [0, billY, billZ - billLength / 2], [0, billY + .0012, billZ + billLength / 2], billRadius);
  // Same-colour claw caps pick out the tips of the original forward toes.
  const goldFaces = src.faces.filter(f => f.rgb.join(',') === '156,121,59');
  for (const side of [-1, 1]) {
    const feet = goldFaces.flatMap(f => f.points).filter(p => p[1] < .03 && side * p[0] > .025);
    if (!feet.length) continue;
    const tip = feet.reduce((a, p) => p[2] > a[2] ? p : a, feet[0]);
    const radius = Math.max(.0005, row.h * .0006);
    const x = Math.max(src.bounds.min[0] + radius, Math.min(src.bounds.max[0] - radius, tip[0]));
    cylinder(goldMaterial, x, Math.max(.004, tip[1]), tip[2] - radius * 2.5, radius, radius * 4, { axis: 'z', seg: 6, bevel: 0, res: .1 });
  }
}

export default async function make(row) {
  const config = BIRDS[row.short];
  if (!config) throw new Error(`Unsupported bird in prp237: ${row.short}`);
  const src = loadSource(row.short);
  if (Math.abs(src.bounds.max[1] - src.bounds.min[1] - config.h) > .0001) throw new Error(`Unexpected source height for ${row.short}`);
  if (!src.colors.has(config.primary.join(','))) throw new Error(`Original primary plumage colour is missing for ${row.short}`);
  addDetails(src, row, config);
  fitToCatalog(row, src.bounds);
  const points = allParts().reduce((n, part) => n + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials: src.materials, textures: [], bake: { rays: 24, far: .09, strength: .22 } };
}
