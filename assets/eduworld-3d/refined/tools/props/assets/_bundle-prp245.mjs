// Source-proportioned carnivores. Each animal keeps the geometry, main colours,
// orientation and characteristic pieces decoded from its own original GLB.
import { allParts } from '../../kit.mjs';
import { readFileSync } from 'node:fs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const WIDTH = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const FORMAT = {
  5121: { bytes: 1, method: 'readUInt8', max: 255 },
  5123: { bytes: 2, method: 'readUInt16LE', max: 65535 },
  5125: { bytes: 4, method: 'readUInt32LE', max: 4294967295 },
  5126: { bytes: 4, method: 'readFloatLE', max: 1 },
};

const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, n) => a.map((v) => v * n);
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (v) => mul(v, 1 / (Math.hypot(...v) || 1));

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max, center: min.map((v, k) => (v + max[k]) / 2), size: min.map((v, k) => max[k] - v) };
}

function readAccessor(json, binary, index) {
  const a = json.accessors[index], view = json.bufferViews[a.bufferView], f = FORMAT[a.componentType], width = WIDTH[a.type];
  const stride = view.byteStride || width * f.bytes, start = (view.byteOffset || 0) + (a.byteOffset || 0), divisor = a.normalized ? f.max : 1;
  return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => binary[f.method](start + i * stride + k * f.bytes) / divisor));
}

function readOriginal(short) {
  const file = readFileSync(`${ORIGINALS}${short}.glb`), jsonBytes = file.readUInt32LE(12);
  const json = JSON.parse(file.subarray(20, 20 + jsonBytes).toString().trim()), binary = file.subarray(28 + jsonBytes), components = [];
  for (const node of json.nodes.filter((n) => n.mesh !== undefined)) {
    if (node.rotation || node.scale || node.matrix || node.translation?.some((v) => v !== 0)) throw Error(`${short}: unexpected source transform`);
    for (const primitive of json.meshes[node.mesh].primitives) {
      const positions = readAccessor(json, binary, primitive.attributes.POSITION), indices = readAccessor(json, binary, primitive.indices).flat();
      const factor = json.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
      const attrs = primitive.attributes.COLOR_0 === undefined ? positions.map(() => [1, 1, 1, 1]) : readAccessor(json, binary, primitive.attributes.COLOR_0);
      const verts = [], byPositionAndColor = new Map(), remap = positions.map((p, i) => {
        const color = attrs[i].slice(0, 3).map((v, k) => v * factor[k]);
        const key = `${p.map((v) => Math.round(v * 1e6)).join(',')}|${color.map((v) => v.toFixed(6)).join(',')}`;
        if (!byPositionAndColor.has(key)) {
          byPositionAndColor.set(key, verts.length);
          verts.push({ p, color });
        }
        return byPositionAndColor.get(key);
      });
      const parent = verts.map((_, i) => i), find = (i) => parent[i] === i ? i : (parent[i] = find(parent[i]));
      const coincident = new Map();
      verts.forEach((v, i) => {
        const key = v.p.map((x) => Math.round(x * 1e6)).join(',');
        if (!coincident.has(key)) coincident.set(key, []);
        coincident.get(key).push(i);
      });
      for (const ids of coincident.values()) for (let i = 1; i < ids.length; i++) parent[find(ids[i])] = find(ids[0]);
      const faces = [];
      for (let i = 0; i < indices.length; i += 3) {
        const tri = indices.slice(i, i + 3).map((v) => remap[v]);
        if (new Set(tri).size !== 3) continue;
        parent[find(tri[1])] = find(tri[0]); parent[find(tri[2])] = find(tri[0]); faces.push(tri);
      }
      const groups = new Map();
      for (const tri of faces) {
        const root = find(tri[0]); if (!groups.has(root)) groups.set(root, []); groups.get(root).push(tri);
      }
      for (const tris of groups.values()) {
        const used = [...new Set(tris.flat())], local = new Map(used.map((id, i) => [id, i]));
        const P = used.flatMap((id) => verts[id].p), C = used.map((id) => verts[id].color);
        const histogram = new Map();
        for (const c of C) { const key = c.map((v) => v.toFixed(6)).join(','); histogram.set(key, (histogram.get(key) || 0) + 1); }
        const base = [...histogram].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
        components.push({ index: components.length, material: primitive.material, positions: P, colors: C, indices: tris.flatMap((t) => t.map((id) => local.get(id))), base, colorCount: histogram.size, box: bounds(P) });
      }
    }
  }
  return { components, box: bounds(components.flatMap((c) => c.positions)) };
}

function smoothNormals(P, I) {
  const N = P.map(() => 0);
  for (let i = 0; i < I.length; i += 3) {
    const ids = I.slice(i, i + 3), p = ids.map((id) => P.slice(id * 3, id * 3 + 3));
    const n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
    for (const id of ids) for (let k = 0; k < 3; k++) N[id * 3 + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) N.splice(i, 3, ...unit(N.slice(i, i + 3)));
  return N;
}

function subdivide(component, passes = 1) {
  let P = component.positions.slice(), I = component.indices.slice();
  for (let pass = 0; pass < passes; pass++) {
    const V = Array.from({ length: P.length / 3 }, (_, i) => P.slice(i * 3, i * 3 + 3));
    const edges = new Map(), adjacent = V.map(() => new Set()), keyOf = (a, b) => a < b ? `${a},${b}` : `${b},${a}`;
    for (let i = 0; i < I.length; i += 3) {
      const tri = I.slice(i, i + 3);
      for (let j = 0; j < 3; j++) {
        const a = tri[j], b = tri[(j + 1) % 3], opposite = tri[(j + 2) % 3], key = keyOf(a, b);
        adjacent[a].add(b); adjacent[b].add(a);
        if (!edges.has(key)) edges.set(key, { a, b, opposite: [] });
        edges.get(key).opposite.push(opposite);
      }
    }
    const boundary = V.map(() => []);
    for (const e of edges.values()) if (e.opposite.length === 1) { boundary[e.a].push(e.b); boundary[e.b].push(e.a); }
    const next = V.map((p, i) => {
      if (boundary[i].length === 2) return add(mul(p, .75), mul(add(V[boundary[i][0]], V[boundary[i][1]]), .125));
      const n = adjacent[i].size, beta = n === 3 ? 3 / 16 : 3 / (8 * n);
      return add(mul(p, 1 - n * beta), mul([...adjacent[i]].reduce((sum, id) => add(sum, V[id]), [0, 0, 0]), beta));
    });
    for (const e of edges.values()) {
      const ends = add(V[e.a], V[e.b]);
      e.id = next.length;
      next.push(e.opposite.length === 2 ? add(mul(ends, .375), mul(add(V[e.opposite[0]], V[e.opposite[1]]), .125)) : mul(ends, .5));
    }
    const refined = [];
    for (let i = 0; i < I.length; i += 3) {
      const [a, b, c] = I.slice(i, i + 3), ab = edges.get(keyOf(a, b)).id, bc = edges.get(keyOf(b, c)).id, ca = edges.get(keyOf(c, a)).id;
      refined.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca);
    }
    P = next.flat(); I = refined;
  }
  const fitted = bounds(P), target = component.box;
  P = P.map((v, i) => { const k = i % 3; return target.min[k] + (v - fitted.min[k]) * target.size[k] / fitted.size[k]; });
  return { positions: P, indices: I };
}

function addMesh(material, P, I) {
  const N = smoothNormals(P, I), UV = [];
  for (let i = 0; i < P.length; i += 3) UV.push(P[i] / .16, P[i + 2] / .16);
  const part = { material, positions: P, indices: I, normals: N, uvs: UV, box: bounds(P) };
  allParts().push(part); return part;
}

function recordSource(component, material, subdivisions = 0) {
  const { positions, indices } = subdivisions ? subdivide(component, subdivisions) : { positions: component.positions.slice(), indices: component.indices.slice() };
  const part = addMesh(material, positions, indices);
  part.sourceIndex = component.index;
  return part;
}

function recordColorFaces(component, materialFor, defaultMaterial) {
  const groups = new Map();
  const colorKey = (c) => c.map((v) => v.toFixed(6)).join(',');
  for (let i = 0; i < component.indices.length; i += 3) {
    const tri = component.indices.slice(i, i + 3), avg = [0, 1, 2].map((k) => tri.reduce((n, id) => n + component.colors[id][k], 0) / 3);
    const nearest = component.colors.reduce((best, c) => {
      const d = c.reduce((n, v, k) => n + (v - avg[k]) ** 2, 0); return !best || d < best.d ? { color: c, d } : best;
    }, null).color;
    const key = colorKey(nearest);
    if (!groups.has(key)) groups.set(key, { color: nearest, tris: [] });
    groups.get(key).tris.push(tri);
  }
  if (groups.size < 2) return [recordSource(component, defaultMaterial)];
  const out = [];
  for (const { color, tris } of groups.values()) {
    const remap = new Map(), P = [], I = [];
    for (const tri of tris) for (const old of tri) {
      if (!remap.has(old)) { remap.set(old, remap.size); P.push(...component.positions.slice(old * 3, old * 3 + 3)); }
      I.push(remap.get(old));
    }
    out.push(addMesh(materialFor(color), P, I));
  }
  return out;
}

function hit(part, origin, direction, lift = 0) {
  const ray = unit(direction), P = part.positions;
  let best = Infinity, point = null, normal = null;
  for (let i = 0; i < part.indices.length; i += 3) {
    const ids = part.indices.slice(i, i + 3), [a, b, c] = ids.map((id) => P.slice(id * 3, id * 3 + 3));
    const e1 = sub(b, a), e2 = sub(c, a), h = cross(ray, e2), det = dot(e1, h);
    if (Math.abs(det) < 1e-10) continue;
    const f = 1 / det, s = sub(origin, a), u = f * dot(s, h), q = cross(s, e1), v = f * dot(ray, q), t = f * dot(e2, q);
    if (u < -1e-6 || v < -1e-6 || u + v > 1.000001 || t < 0 || t >= best) continue;
    best = t;
    normal = unit(ids.reduce((sum, id, j) => add(sum, mul(part.normals.slice(id * 3, id * 3 + 3), [1 - u - v, u, v][j])), [0, 0, 0]));
    point = add(add(origin, mul(ray, t)), mul(normal, lift));
  }
  return point ? { point, normal } : null;
}

function stroke(material, path, radius, sides = 5) {
  if (path.length < 2) return;
  const P = [], I = [];
  for (let j = 0; j < path.length; j++) {
    const tangent = unit(sub(path[Math.min(j + 1, path.length - 1)], path[Math.max(0, j - 1)]));
    const u = unit(cross(tangent, Math.abs(tangent[1]) < .9 ? [0, 1, 0] : [1, 0, 0])), v = unit(cross(tangent, u));
    const taper = radius * (.36 + .64 * Math.sin(Math.PI * j / (path.length - 1)));
    for (let i = 0; i < sides; i++) {
      const a = i * Math.PI * 2 / sides, n = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
      P.push(...add(path[j], mul(n, taper)));
    }
  }
  for (let j = 0; j < path.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = a + sides, d = b + sides;
    I.push(a, b, d, a, d, c);
  }
  addMesh(material, P, I);
}

function ellipsoid(material, center, radii, longitude = 8, latitude = 6) {
  const P = [], I = [];
  for (let j = 0; j <= latitude; j++) {
    const phi = Math.PI * j / latitude;
    for (let i = 0; i <= longitude; i++) {
      const theta = Math.PI * 2 * i / longitude;
      P.push(center[0] + radii[0] * Math.sin(phi) * Math.cos(theta), center[1] + radii[1] * Math.cos(phi), center[2] + radii[2] * Math.sin(phi) * Math.sin(theta));
    }
  }
  const stride = longitude + 1;
  for (let j = 0; j < latitude; j++) for (let i = 0; i < longitude; i++) {
    const a = j * stride + i, b = a + stride; I.push(a, a + 1, b, a + 1, b + 1, b);
  }
  addMesh(material, P, I);
}

function rgba(c) { return [...c, 1]; }
function key(c) { return c.map((v) => v.toFixed(6)).join(','); }
function luminance(c) { return c[0] * .2126 + c[1] * .7152 + c[2] * .0722; }

function addFurGrooves(body, material, scale, count = 3) {
  const b = body.box;
  for (const side of [-1, 1]) for (let j = 0; j < count; j++) {
    const z0 = b.center[2] + b.size[2] * ((j / Math.max(1, count - 1) - .5) * .48), path = [];
    for (let i = 0; i < 5; i++) {
      const t = i / 4 - .5, y = b.center[1] + b.size[1] * (.12 + t * .27 + (j % 2 ? .035 : -.025));
      const z = z0 + b.size[2] * t * .15;
      const p = hit(body, [side * (b.max[0] + .15), y, z], [-side, 0, 0], .0002);
      if (p) path.push(p.point);
    }
     if (path.length > 2) stroke(material, path, scale * .011, 4);
  }
}

function faceFinishing(sourceParts, materials, palette, kind) {
  const head = sourceParts[26], muzzle = sourceParts[27];
  if (!head || !muzzle) return;
  const eyes = sourceParts.map((p) => p).filter((p) => p?.sourceMaterial === 2 && p.baseLuma < .20).sort((a, b) => a.box.center[0] - b.box.center[0]);
  const faceUnit = Math.min(muzzle.box.size[0], muzzle.box.size[1]);
  for (const eye of eyes) {
    const side = Math.sign(eye.box.center[0]) || 1, r = Math.max(eye.box.size[0], eye.box.size[1]);
    const path = [];
    for (let i = 0; i < 6; i++) {
      const t = i / 5 - .5, x = eye.box.center[0] + t * r * 1.6;
      const y = eye.box.center[1] + r * (.43 + .13 * (1 - 4 * t * t));
      const q = hit(head, [x, y, head.box.max[2] + .15], [0, 0, -1], .00025);
      if (q) path.push(q.point);
    }
     if (path.length > 2) stroke(palette.coatLine, path, Math.max(faceUnit * .014, .0009), 5);
    // A subtle cheek crease, rooted just outside the eye and following the head.
    const cheek = [];
    for (let i = 0; i < 4; i++) {
      const y = eye.box.center[1] - r * (.25 + i * .18), x = eye.box.center[0] + side * r * .35;
      const q = hit(head, [x, y, head.box.max[2] + .14], [0, 0, -1], .00015);
      if (q) cheek.push(q.point);
    }
     if (cheek.length > 2) stroke(palette.coatLine, cheek, Math.max(faceUnit * .009, .00065), 4);
  }

  const mouth = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8 - .5, x = muzzle.box.center[0] + muzzle.box.size[0] * t * .74;
    const y = muzzle.box.center[1] - muzzle.box.size[1] * (.24 - .10 * 4 * t * t);
    const q = hit(muzzle, [x, y, muzzle.box.max[2] + .15], [0, 0, -1], .00025);
    if (q) mouth.push(q.point);
  }
   if (mouth.length > 3) stroke(palette.muzzleLine, mouth, Math.max(faceUnit * .022, .001), 5);

  // Whisker follicles are tiny flush dots on each muzzle pad.
  for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
    const x = muzzle.box.center[0] + side * muzzle.box.size[0] * (.20 + (j % 2) * .11);
    const y = muzzle.box.center[1] - muzzle.box.size[1] * (.05 + j * .12);
    const q = hit(muzzle, [x, y, muzzle.box.max[2] + .15], [0, 0, -1], .0008);
     if (q) ellipsoid(palette.muzzleLine, q.point, [faceUnit * .026, faceUnit * .026, faceUnit * .014], 7, 5);
  }

  // Paw pads remain source-coloured; fine crescent creases pick out the toes.
  const toeIds = [4, 5, 6, 10, 11, 12, 16, 17, 18, 22, 23, 24];
  for (const id of toeIds) {
    const toe = sourceParts[id]; if (!toe) continue;
    const path = [];
    for (let i = 0; i < 4; i++) {
      const t = i / 3 - .5, x = toe.box.center[0] + toe.box.size[0] * t * .62;
      const y = toe.box.center[1] - toe.box.size[1] * .12;
      const q = hit(toe, [x, y, toe.box.max[2] + .10], [0, 0, -1], .00025);
      if (q) path.push(q.point);
    }
     if (path.length > 2) stroke(palette.claw, path, Math.max(toe.box.size[0] * .030, .00045), 4);
  }

  if (kind === 'lion') {
    // Short combed locks travel over the source's existing layered mane lobes.
    for (const id of [34, 36, 38, 40, 42, 44, 46]) {
      const mane = sourceParts[id]; if (!mane) continue;
      const b = mane.box, path = [];
      for (let i = 0; i < 4; i++) {
        const t = i / 3 - .5, x = b.center[0] + b.size[0] * t * .44;
        const y = b.center[1] + b.size[1] * (.18 - i * .12), z = b.max[2];
        const q = hit(mane, [x, y, z + .12], [0, 0, -1], .0002);
        if (q) path.push(q.point);
      }
       if (path.length > 2) stroke(palette.maneLine, path, Math.max(Math.min(b.size[0], b.size[1]) * .025, .0018), 4);
    }
  }
}

const MEMBERS = new Set(['wolf', 'polar-bear', 'brown-bear', 'lion', 'fox', 'cheetah'].map((s) => `a160-${s}-001-v1`));

export default async function make(row) {
  if (!MEMBERS.has(row.short)) throw Error(`Unsupported asset in prp245: ${row.short}`);
  const source = readOriginal(row.short), materials = [], materialMap = new Map();
  const materialFor = (rgb, label = 'source colour') => {
    const id = key(rgb);
    if (!materialMap.has(id)) {
      materialMap.set(id, materials.length);
      materials.push({ name: `${row.short} ${label} ${id}`, color: rgba(rgb) });
    }
    return materialMap.get(id);
  };
  const perPart = [], bodyBase = source.components[0].base;
  for (const c of source.components) {
    const sourceMat = materialFor(c.base);
    const smooth = [0, 2, 8, 14, 20, 25, 26, 27].includes(c.index) || c.positions.length === 216;
    const shouldSmooth = smooth && !(row.short.includes('cheetah') && [0, 2, 8, 14, 20].includes(c.index)) &&
      !(row.short.includes('lion') && [2, 8, 14, 20].includes(c.index));
    const pieces = c.colorCount > 1 && c.index === 0 ? recordColorFaces(c, (rgb) => materialFor(rgb, 'original coat marking'), sourceMat) : [recordSource(c, sourceMat, shouldSmooth ? 1 : 0)];
    for (const p of pieces) {
      p.sourceMaterial = c.material; p.baseLuma = luminance(c.base); p.base = c.base;
    }
    perPart[c.index] = pieces[0];
  }

  const shade = (rgb, ratio, label) => materialFor(rgb.map((v) => v * ratio), label);
   const coatLine = shade(bodyBase, .73, 'subtle coat strand');
  const muzzleBase = source.components[27]?.base || bodyBase;
   const muzzleLine = shade(muzzleBase, .62, 'muzzle crease');
  const maneBase = row.short.includes('lion') ? source.components[34].base : bodyBase;
   const maneLine = shade(maneBase, .80, 'mane groove');
  const darkestCoat = source.components.filter((c) => c.material === 0).map((c) => c.base).sort((a, b) => luminance(a) - luminance(b))[0];
  const claw = shade(darkestCoat, .84, 'soft claw crease');
  const scale = Math.min(row.w, row.h, row.d);
  const palette = { coatLine, muzzleLine, maneLine, claw };

   addFurGrooves(perPart[0], coatLine, scale, 5);
   addFurGrooves(perPart[25], coatLine, scale, 3);
  faceFinishing(perPart, materials, palette, row.short.includes('lion') ? 'lion' : 'other');

  // Small directional fur accents on the back of the source-shaped tail.
  const tail = source.components.find((c) => c.material === 0 && c.positions.length === 216);
  if (tail) {
    const part = perPart[tail.index], b = part.box, path = [];
    for (let i = 0; i < 5; i++) {
      const t = i / 4 - .5, x = b.center[0] + b.size[0] * t * .20;
      const y = b.center[1] + b.size[1] * (.10 - i * .05), z = b.max[2] + .12;
      const q = hit(part, [x, y, z], [0, 0, -1], .0002);
      if (q) path.push(q.point);
    }
    if (path.length > 2) stroke(coatLine, path, scale * .005, 4);
  }

  // Each source component was smoothed only in place and re-fitted to its own
  // decoded box; the final tiny global correction is for four-decimal catalog rounding.
  const actual = allParts(), box = bounds(actual.flatMap((p) => p.positions)), target = [row.w, row.h, row.d];
  const fit = target.map((v, k) => v / box.size[k]);
  for (const p of actual) {
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - (k === 1 ? box.min[k] : box.center[k])) * fit[k];
        p.normals[i + k] /= fit[k];
        p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]); p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
      }
      const n = unit(p.normals.slice(i, i + 3)); n.forEach((v, k) => { p.normals[i + k] = v; });
    }
  }
  const points = actual.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: POSITION point budget exceeded (${points})`);
  return { materials, textures: [], bake: { strength: .14, far: .12, rays: 32 } };
}
