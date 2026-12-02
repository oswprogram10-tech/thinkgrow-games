import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const SIZE = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 };
const READ = { 5121: 'readUInt8', 5123: 'readUInt16LE', 5125: 'readUInt32LE', 5126: 'readFloatLE' };
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const PLUMAGE = '206,194,166', BILL = '156,121,59', CROWN = '171,112,104';

const BIRDS = {
  'a160-whooper-swan-001-v1': {
    body: [
      [.80, .11, .62, -.21, .020], [.82, .08, .63, -.19, .017],
      [.78, .14, .60, -.23, .021], [.76, .17, .58, -.25, .018],
      [.75, .20, .58, -.20, .015],
    ],
    tail: [[.60, -.34, .49, -.55, .017], [.61, -.32, .50, -.52, .014], [.58, -.31, .48, -.49, .011]],
    billZ: [.535, .635], legX: .155, legFrontZ: .12,
    legBands: [.105, .18, .26, .33], footY: .020,
    toeGrooves: [[-.194, .13, -.174, .13], [.194, .13, .174, .13]],
  },
  'a160-stork-001-v1': {
    body: [
      [1.06, .10, .84, -.28, .019], [1.08, .07, .86, -.26, .016],
      [1.04, .13, .83, -.30, .019], [1.02, .16, .81, -.31, .016],
      [1.00, .19, .80, -.27, .014],
    ],
    tail: [[.88, -.28, .78, -.48, .015], [.90, -.26, .80, -.45, .012], [.86, -.25, .77, -.43, .010]],
    billZ: [.335, .535], legX: .112, legFrontZ: .001,
    legBands: [.13, .27, .41, .55, .69, .75], footY: .018,
    toeGrooves: [[-.146, .015, -.126, .015], [.146, .015, .126, .015]],
    crown: true,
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
  const groups = new Map(), faces = [], bounds = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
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
    for (let i = 0; i < indices.length; i += 3) {
      const ids = indices.slice(i, i + 3), key = colourKeys[ids[0]];
      if (!ids.every(id => colourKeys[id] === key)) throw new Error(`${short}: source triangle has mixed vertex colours`);
      let group = groups.get(key);
      if (!group) groups.set(key, group = { key, rgb: key.split(',').map(Number), positions: [], normals: [], uvs: [], indices: [], vertices: new Map() });
      const tri = ids.map(id => positions[id]);
      faces.push({ points: tri, normals: ids.map(id => normals[id]), key });
      for (const id of ids) {
        const point = positions[id], normal = normals[id];
        const pointKey = `${point.map(v => v.toFixed(6)).join(',')}|${normal.map(v => v.toFixed(5)).join(',')}`;
        let at = group.vertices.get(pointKey);
        if (at === undefined) {
          at = group.positions.length / 3; group.vertices.set(pointKey, at);
          group.positions.push(...point); group.normals.push(...normal); group.uvs.push(point[0] / .15, point[1] / .15);
        }
        group.indices.push(at);
      }
    }
  }
  const list = [...groups.values()];
  const colours = new Map(list.map((group, i) => [group.key, i]));
  for (const group of list) {
    delete group.vertices;
    group.material = colours.get(group.key);
    group.box = { min: [0, 1, 2].map(k => Math.min(...group.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...group.positions.filter((_, i) => i % 3 === k))) };
    allParts().push(group);
  }
  const materials = list.map(group => ({ name: `Original ${short} ${group.key}`, color: [...group.rgb.map(v => v / 255), 1] }));
  return { materials, colours, faces, bounds, list };
}

// Finds the original mesh surface in a two-dimensional projection. This keeps every accent on its own source part.
function surfacePoint(src, key, axis, side, u, v) {
  const plane = axis === 0 ? [1, 2] : axis === 1 ? [0, 2] : [0, 1];
  let found = null;
  for (const face of src.faces) {
    if (face.key !== key) continue;
    const [a, b, c] = face.points, [p, q] = plane;
    const det = (b[p] - c[p]) * (a[q] - c[q]) + (c[p] - b[p]) * (a[q] - c[q]);
    if (Math.abs(det) < 1e-10) continue;
    const wa = ((b[p] - c[p]) * (u - c[p]) + (c[q] - b[q]) * (v - c[q])) / det;
    const wb = ((c[p] - a[p]) * (u - c[p]) + (a[q] - c[q]) * (v - c[q])) / det;
    const wc = 1 - wa - wb;
    if (wa < -1e-5 || wb < -1e-5 || wc < -1e-5) continue;
    const at = wa * a[axis] + wb * b[axis] + wc * c[axis];
    if (found === null || (side > 0 ? at > found[axis] : at < found[axis])) {
      found = [0, 1, 2]; found[axis] = at; found[p] = u; found[q] = v;
    }
  }
  return found;
}

function ribbon(src, key, material, axis, side, start, end, halfWidth, { relief = .0018, feather = true } = {}) {
  const du = end[0] - start[0], dv = end[1] - start[1], length = Math.hypot(du, dv);
  if (length < 1e-5) return false;
  const pu = -dv / length, pv = du / length;
  const samples = feather ? [0, .25, .5, .75, 1] : [0, 1], profile = feather ? [0, .62, 1, .62, 0] : [1, 1];
  const cross = feather ? [-1, 0, 1] : [-1, 1], positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < samples.length; i++) {
    const t = samples[i], cu = start[0] + du * t, cv = start[1] + dv * t;
    for (const s of cross) {
      const u = cu + pu * halfWidth * profile[i] * s, v = cv + pv * halfWidth * profile[i] * s;
      const point = surfacePoint(src, key, axis, side, u, v);
      if (!point) return false;
      point[axis] += side * relief;
      positions.push(...point); normals.push(...[0, 1, 2].map(k => k === axis ? side : 0)); uvs.push(t, (s + 1) / 2);
    }
  }
  for (let i = 0; i < samples.length - 1; i++) {
    const a = i * cross.length, b = a + cross.length;
    indices.push(a, a + cross.length, b + 1, a, b + 1, a + 1);
    if (feather) indices.push(a + 1, b + 1, b + 2, a + 1, b + 2, a + 2);
  }
  const positiveWinding = axis === 1 ? -1 : 1;
  if (side !== positiveWinding) for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const part = { material, positions, normals, uvs, indices };
  part.box = { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) };
  allParts().push(part);
  return true;
}

function faceDashes(src, key, material, { normalAxis, normalSign = 1, minNormal = .5, width = .0025, relief = .0007, limit, select }) {
  const candidates = [];
  for (const face of src.faces) {
    if (face.key !== key) continue;
    const center = [0, 1, 2].map(k => (face.points[0][k] + face.points[1][k] + face.points[2][k]) / 3);
    const normal = [0, 1, 2].map(k => (face.normals[0][k] + face.normals[1][k] + face.normals[2][k]) / 3);
    const length = Math.hypot(...normal) || 1;
    for (let k = 0; k < 3; k++) normal[k] /= length;
    if (normal[normalAxis] * normalSign < minNormal || !select(center, normal)) continue;
    candidates.push({ face, center, normal });
  }
  candidates.sort((a, b) => a.center[2] - b.center[2] || a.center[1] - b.center[1] || a.center[0] - b.center[0]);
  const count = Math.min(limit, candidates.length);
  for (let i = 0; i < count; i++) {
    const { face, normal } = candidates[Math.floor((i + .5) * candidates.length / count)];
    const points = face.points;
    const edges = [[0, 1, 2], [1, 2, 0], [2, 0, 1]].map(([a, b, c]) => ({ a: points[a], b: points[b], c: points[c],
      length: Math.hypot(...points[a].map((v, k) => v - points[b][k])) })).sort((a, b) => b.length - a.length);
    const { a, b, c } = edges[0];
    const start = a.map((v, k) => v * .68 + b[k] * .22 + c[k] * .10);
    const end = a.map((v, k) => v * .22 + b[k] * .68 + c[k] * .10);
    const tangent = end.map((v, k) => v - start[k]), tangentLength = Math.hypot(...tangent) || 1;
    const across = [normal[1] * tangent[2] - normal[2] * tangent[1], normal[2] * tangent[0] - normal[0] * tangent[2], normal[0] * tangent[1] - normal[1] * tangent[0]];
    const acrossLength = Math.hypot(...across) || 1;
    const side = across.map(v => v / acrossLength * width);
    const positions = [
      ...start.map((v, k) => v - side[k] + normal[k] * relief),
      ...start.map((v, k) => v + side[k] + normal[k] * relief),
      ...end.map((v, k) => v + side[k] + normal[k] * relief),
      ...end.map((v, k) => v - side[k] + normal[k] * relief),
    ];
    const part = { material, positions, normals: [...normal, ...normal, ...normal, ...normal], uvs: [0, 0, 0, 1, 1, 1, 1, 0], indices: [0, 1, 2, 0, 2, 3] };
    part.box = { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, j) => j % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...positions.filter((_, j) => j % 3 === k))) };
    allParts().push(part);
  }
  return count;
}

function addDetails(src, row, config) {
  const bodyMat = src.colours.get(PLUMAGE), billMat = src.colours.get(BILL);
  if (bodyMat === undefined || billMat === undefined) throw new Error(`${row.short}: missing an original plumage or bill colour`);
  const accent = new Map();
  const shade = key => {
    if (!accent.has(key)) {
      const rgb = key.split(',').map(v => Math.round(Number(v) * .83));
      accent.set(key, src.materials.length);
      src.materials.push({ name: `Subtle ${key} feather and groove accents`, color: [...rgb.map(v => v / 255), 1] });
    }
    return accent.get(key);
  };
  const bodyAccent = shade(PLUMAGE), billAccent = shade(BILL);

  // Layered feather vanes follow the same ivory wing and tail surfaces on each bird.
  for (const side of [-1, 1]) {
    for (const [y1, z1, y2, z2, width] of config.body) ribbon(src, PLUMAGE, bodyAccent, 0, side, [y1, z1], [y2, z2], width);
    for (const [y1, z1, y2, z2, width] of config.tail) ribbon(src, PLUMAGE, bodyAccent, 0, side, [y1, z1], [y2, z2], width, { relief: .0012 });
  }

  // Short inset strokes are laid directly on visible mesh triangles, so the feather lines cannot float off a curved wing.
  for (const side of [-1, 1]) {
    faceDashes(src, PLUMAGE, bodyAccent, { normalAxis: 0, normalSign: side, minNormal: .55, width: .0042, relief: .0010, limit: 19,
      select: c => side * c[0] > (config.crown ? .085 : .12) && c[1] >= (config.crown ? .87 : .52) && c[1] <= (config.crown ? 1.06 : .80) && c[2] >= -.31 && c[2] <= .16 });
    faceDashes(src, PLUMAGE, bodyAccent, { normalAxis: 0, normalSign: side, minNormal: .55, width: .0036, relief: .0008, limit: 6,
      select: c => side * c[0] > (config.crown ? .08 : .11) && c[1] >= (config.crown ? .78 : .46) && c[1] <= (config.crown ? .94 : .64) && c[2] >= -.56 && c[2] <= -.28 });
  }

  // Fine shank bands, feathered foot-web grooves, and a raised bill keel use only the bird's own gold.
  for (const side of [-1, 1]) faceDashes(src, BILL, billAccent, { normalAxis: 2, normalSign: 1, minNormal: .35, width: .0028, relief: .0009, limit: 8,
    select: c => side * c[0] > 0 && Math.abs(Math.abs(c[0]) - config.legX) < (config.crown ? .055 : .065) && c[1] > .07 && c[1] < (config.crown ? .78 : .40) });
  for (const side of [-1, 1]) faceDashes(src, BILL, billAccent, { normalAxis: 2, normalSign: 1, minNormal: .25, width: .0032, relief: .0007, limit: 5,
    select: c => side * c[0] > 0 && c[1] < .045 && Math.abs(c[0]) > config.legX * 1.1 && Math.abs(c[0]) < config.legX * 1.7 && c[2] > -.04 && c[2] < .30 });
  for (const [x1, z1, x2, z2] of config.toeGrooves) {
    ribbon(src, BILL, billAccent, 1, 1, [x1, z1], [x2, z2], .0015, { relief: .0005, feather: false });
  }
  for (const side of [-1, 1]) faceDashes(src, BILL, billAccent, { normalAxis: 0, normalSign: side, minNormal: .25, width: .0025, relief: .0008, limit: 5,
    select: c => c[1] > (config.crown ? 1.40 : 1.25) && c[2] > config.billZ[0] - .035 && c[2] < config.billZ[1] + .035 });

  // A small nostril crease sits near the base of the bill, in its source gold on both sides.
  for (const side of [-1, 1]) faceDashes(src, BILL, billAccent, { normalAxis: 0, normalSign: side, minNormal: .35, width: .004, relief: .001, limit: 1,
    select: c => side * c[0] > 0 && c[1] > (config.crown ? 1.40 : 1.25) && c[2] > config.billZ[0] && c[2] < config.billZ[0] + .035 });

  // The stork's warm crown patch is retained in its original location and colour.
  if (config.crown) {
    const crownMat = src.colours.get(CROWN);
    if (crownMat === undefined) throw new Error(`${row.short}: missing its original crown colour`);
    const crownAccent = shade(CROWN);
    faceDashes(src, CROWN, crownAccent, { normalAxis: 1, normalSign: 1, minNormal: .25, width: .0018, relief: .0004, limit: 6,
      select: c => c[1] > 1.60 && c[2] > .13 && c[2] < .25 });
  }
}

function fitCatalog(row, sourceBounds) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], part.positions[i + k]); hi[k] = Math.max(hi[k], part.positions[i + k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const offset = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] + offset[k]) * scale[k];
      const n = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), length = Math.hypot(...n) || 1;
      n.forEach((v, k) => { part.normals[i + k] = v / length; });
    }
    part.box = { min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
  }
  if (Math.abs(sourceBounds.min[1]) > .0001) throw new Error(`${row.short}: source model does not stand on y=0`);
}

export default async function make(row) {
  const config = BIRDS[row.short];
  if (!config) throw new Error(`Unsupported bird in prp238: ${row.short}`);
  const src = loadSource(row.short);
  addDetails(src, row, config);
  fitCatalog(row, src.bounds);
  const points = allParts().reduce((n, part) => n + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials: src.materials, textures: [], bake: { rays: 24, far: .07, strength: .20 } };
}
