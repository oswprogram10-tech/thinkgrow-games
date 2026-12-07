// Coral and jellyfish: retain each source animal's anatomy, colours and part bounds.
// The originals carry their actual colours in COLOR_0, rather than their white PBR factors.
import { readFileSync } from 'node:fs';
import { allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const ROUND = 3;
const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const TAU = Math.PI * 2;
const add = (a, b) => a.map((x, k) => x + b[k]);
const sub = (a, b) => a.map((x, k) => x - b[k]);
const mul = (a, s) => a.map(x => x * s);
const dot = (a, b) => a.reduce((s, x, k) => s + x * b[k], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((x, k) => x * (1 - t) + b[k] * t);
const key = p => p.map(x => x.toFixed(6)).join(',');
const point = (p, i) => p.slice(i * 3, i * 3 + 3);
const average = ps => mul(ps.reduce((a, p) => add(a, p), [0, 0, 0]), 1 / ps.length);

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function source(row) {
  const bytes = readFileSync(ORIGINALS + row.short + '.glb');
  const length = bytes.readUInt32LE(12), gltf = JSON.parse(bytes.subarray(20, 20 + length));
  const bin = 28 + length, prim = gltf.meshes[0].primitives[0];
  function accessor(id) {
    const a = gltf.accessors[id], v = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const Reader = { 5126: Float32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType];
    if (!Reader || v.byteStride) throw Error('Unexpected original accessor layout');
    const values = new Reader(bytes.buffer, bytes.byteOffset + bin + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * width);
    return { values: Array.from(values), width, normalized: a.normalized, type: a.componentType };
  }
  const P = accessor(prim.attributes.POSITION).values, colour = accessor(prim.attributes.COLOR_0);
  const I = accessor(prim.indices).values, box = bounds(P), targets = [row.w, row.h, row.d];
  const scale = targets.map((v, k) => v / (box.max[k] - box.min[k]));
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    const origin = k === 1 ? box.min[k] : (box.min[k] + box.max[k]) / 2;
    P[i + k] = (P[i + k] - origin) * scale[k];
  }
  const palette = [], vertexMaterial = [], pbr = gltf.materials[prim.material].pbrMetallicRoughness;
  const factor = pbr.baseColorFactor || [1, 1, 1, 1], metallic = pbr.metallicFactor || 0;
  for (let i = 0; i < P.length / 3; i++) {
    const c = [0, 1, 2, 3].map(k => {
      let v = k < colour.width ? colour.values[i * colour.width + k] : 1;
      if (colour.normalized && colour.type !== 5126) v /= colour.type === 5121 ? 255 : 65535;
      return v * factor[k] * (k < 3 && metallic > 0.3 ? 1 - metallic : 1);
    });
    let m = palette.findIndex(p => key(p) === key(c));
    if (m < 0) { m = palette.length; palette.push(c); }
    vertexMaterial.push(m);
  }
  // Weld just for connectivity; each disconnected original part is kept separately.
  const weld = new Map(), parent = [], ids = [];
  const root = n => { while (parent[n] !== n) { parent[n] = parent[parent[n]]; n = parent[n]; } return n; };
  for (let i = 0; i < P.length / 3; i++) {
    const k = key(point(P, i));
    if (!weld.has(k)) { weld.set(k, parent.length); parent.push(parent.length); }
    ids.push(weld.get(k));
  }
  for (let i = 0; i < I.length; i += 3) {
    const a = root(ids[I[i]]);
    for (let j = 1; j < 3; j++) parent[root(ids[I[i + j]])] = a;
  }
  const groups = new Map();
  for (let i = 0; i < I.length; i += 3) {
    const r = root(ids[I[i]]);
    if (!groups.has(r)) groups.set(r, { indices: [], first: I[i] });
    groups.get(r).indices.push(...I.slice(i, i + 3));
  }
  const components = [...groups.values()].sort((a, b) => a.first - b.first);
  for (const c of components) {
    c.raw = c.indices.flatMap(i => point(P, i));
    c.box = bounds(c.raw);
    c.material = vertexMaterial[c.first];
    c.unique = new Map(c.indices.map(i => [key(point(P, i)), point(P, i)]));
  }
  return { P, I, palette, vertexMaterial, components };
}

function mesh(material, positions, indices, uvs = [], desired = null) {
  if (!uvs.length) for (let i = 0; i < positions.length; i += 3) uvs.push(positions[i] * 22, positions[i + 1] * 22);
  const normals = positions.map(() => 0);
  for (let i = 0; i < indices.length; i += 3) {
    let [a, b, c] = indices.slice(i, i + 3);
    let pa = point(positions, a), pb = point(positions, b), pc = point(positions, c);
    let normal = cross(sub(pb, pa), sub(pc, pa));
    if (desired && dot(normal, add(add(point(desired, a), point(desired, b)), point(desired, c))) < 0) {
      [b, c] = [c, b]; indices[i + 1] = b; indices[i + 2] = c;
      [pb, pc] = [pc, pb]; normal = mul(normal, -1);
    }
    if (Math.hypot(...normal) < 1e-13) continue;
    normal = unit(normal);
    // Angle weights avoid diagonal shading artifacts on the original triangulated rings.
    for (const [v, p, q, r] of [[a, pa, pb, pc], [b, pb, pc, pa], [c, pc, pa, pb]]) {
      const angle = Math.acos(Math.max(-1, Math.min(1, dot(unit(sub(q, p)), unit(sub(r, p))))));
      for (let k = 0; k < 3; k++) normals[v * 3 + k] += normal[k] * angle;
    }
  }
  for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function originalPart(src, comp) {
  const groups = new Map();
  for (let t = 0; t < comp.indices.length; t += 3) {
    const m = src.vertexMaterial[comp.indices[t]];
    if (!groups.has(m)) groups.set(m, { P: [], I: [], weld: new Map() });
    const g = groups.get(m);
    for (const i of comp.indices.slice(t, t + 3)) {
      const p = point(src.P, i), k = key(p);
      if (!g.weld.has(k)) { g.weld.set(k, g.P.length / 3); g.P.push(...p); }
      g.I.push(g.weld.get(k));
    }
  }
  for (const [m, g] of groups) mesh(m, g.P, g.I);
}

// The source swept tubes use eight sides and contiguous quad strips. Recover each
// actual ring, never guessed limb positions, for smoother versions and attached details.
function ringsOf(comp) {
  const n = comp.unique.size / 8;
  if (!Number.isInteger(n) || ![5, 9].includes(n)) throw Error('Unexpected original tube anatomy');
  return Array.from({ length: n }, (_, j) => {
    const ring = Array.from({ length: 8 }, (_, s) => point(comp.raw, j < n - 1 ? j * 48 + s * 6 : (j - 1) * 48 + s * 6 + 5));
    const center = average(ring), e0 = sub(ring[0], center), radius = Math.hypot(...e0), u = unit(e0);
    const v = unit(sub(sub(ring[1], center), mul(u, dot(sub(ring[1], center), u))));
    return { center, u, v, radius };
  });
}

function interpolateRing(rings, t) {
  const x = Math.max(0, Math.min(rings.length - 1, t * (rings.length - 1)));
  const a = Math.min(rings.length - 2, Math.floor(x)), f = x - a, r = rings[a], s = rings[a + 1];
  return { center: mix(r.center, s.center, f), u: unit(mix(r.u, s.u, f)), v: unit(mix(r.v, s.v, f)), radius: r.radius * (1 - f) + s.radius * f };
}

const radial = (r, angle) => add(mul(r.u, Math.cos(angle)), mul(r.v, Math.sin(angle)));
const skin = (r, angle, lift = 0) => add(r.center, mul(radial(r, angle), r.radius + lift));

function tube(material, rings, sides = 12, fit = null) {
  const P = [], U = [], N = [], I = [];
  rings.forEach((r, j) => {
    for (let s = 0; s < sides; s++) {
      const a = TAU * s / sides;
      P.push(...skin(r, a)); N.push(...radial(r, a)); U.push(s / sides, j / (rings.length - 1) * 3);
    }
  });
  for (let j = 0; j < rings.length - 1; j++) for (let s = 0; s < sides; s++) {
    const a = j * sides + s, b = j * sides + (s + 1) % sides, c = b + sides, d = a + sides;
    I.push(a, b, c, a, c, d);
  }
  for (const end of [0, rings.length - 1]) {
    const center = P.length / 3, r = rings[end];
    const adjacent = rings[end ? end - 1 : 1];
    P.push(...r.center); U.push(0.5, 0.5); N.push(...unit(sub(r.center, adjacent.center)));
    for (let s = 0; s < sides; s++) I.push(center, end * sides + s, end * sides + (s + 1) % sides);
  }
  if (fit) {
    const box = bounds(P);
    for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) P[i + k] = fit.min[k] + (P[i + k] - box.min[k]) / (box.max[k] - box.min[k]) * (fit.max[k] - fit.min[k]);
  }
  return mesh(material, P, I, U, N);
}

function smoothTube(comp, subdivision = 1) {
  const rings = ringsOf(comp), expanded = [];
  for (let j = 0; j <= (rings.length - 1) * subdivision; j++) expanded.push(interpolateRing(rings, j / ((rings.length - 1) * subdivision)));
  return tube(comp.material, expanded, 12, comp.box);
}

function coralTrunk(comp) {
  const { min, max } = comp.box, center = min.map((v, k) => (v + max[k]) / 2);
  const bottom = (max[0] - min[0]) / 2, top = bottom * (0.02975 / 0.04675), height = max[1] - min[1];
  const profile = [[0, bottom * 0.95], [0.004, bottom], [0.025, bottom + (top - bottom) * 0.025 / height], [height - 0.006, top + 0.0004], [height - 0.002, top], [height, top * 0.92]];
  const rings = profile.map(([y, radius]) => ({ center: [center[0], min[1] + y, center[2]], radius, u: [1, 0, 0], v: [0, 0, 1] }));
  tube(comp.material, rings, 16, comp.box);
}

function ribbon(material, positions, normals, width) {
  const P = [], I = [], N = [];
  positions.forEach((p, j) => {
    const tangent = sub(positions[Math.min(j + 1, positions.length - 1)], positions[Math.max(0, j - 1)]);
    const side = mul(unit(cross(normals[j], tangent)), width / 2);
    P.push(...sub(p, side), ...add(p, side)); N.push(...normals[j], ...normals[j]);
    if (j) { const a = (j - 1) * 2; I.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  });
  mesh(material, P, I, [], N);
}

function calyx(body, cavity, center, normal, radius, septa = false) {
  const n = unit(normal), u = unit(cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), v = cross(n, u);
  const P = [], I = [], N = [], count = 6;
  // Sink the outer skirt into its branch so the small calyx is physically attached.
  for (const [r, h] of [[1, -radius * 0.7], [0.79, radius * 0.21], [0.48, radius * 0.04]]) for (let s = 0; s < count; s++) {
    const a = s / count * TAU;
    P.push(...add(add(center, mul(add(mul(u, Math.cos(a)), mul(v, Math.sin(a))), radius * r)), mul(n, h)));
    N.push(...n);
  }
  for (let j = 0; j < 2; j++) for (let s = 0; s < count; s++) {
    const a = j * count + s, b = j * count + (s + 1) % count;
    I.push(a, b, b + count, a, b + count, a + count);
  }
  mesh(body, P, I, [], N);
  const p = add(center, mul(n, radius * 0.015)), C = [...p], CI = [], CN = [...n];
  for (let s = 0; s < count; s++) { C.push(...point(P, count * 2 + s)); CN.push(...n); CI.push(0, s + 1, (s + 1) % count + 1); }
  mesh(cavity, C, CI, [], CN);
  if (septa) for (let s = 0; s < 6; s++) {
    const angle = s / 6 * TAU, direction = add(mul(u, Math.cos(angle)), mul(v, Math.sin(angle)));
    const across = mul(unit(cross(n, direction)), radius * 0.075), a = add(center, mul(direction, radius * 0.18)), b = add(center, mul(direction, radius * 0.67));
    mesh(body, [...add(add(a, across), mul(n, radius * 0.08)), ...add(sub(a, across), mul(n, radius * 0.08)), ...add(b, mul(n, radius * 0.15))], [0, 1, 2], [], [...n, ...n, ...n]);
  }
}

function ellipsoid(material, center, radii, sides = 8, stacks = 4) {
  const P = [], I = [], N = [];
  for (let j = 0; j <= stacks; j++) for (let s = 0; s < sides; s++) {
    const t = Math.PI * j / stacks, a = TAU * s / sides;
    const p = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
    P.push(...p.map((x, k) => center[k] + x * radii[k])); N.push(...unit(p.map((x, k) => x / radii[k])));
  }
  for (let j = 0; j < stacks; j++) for (let s = 0; s < sides; s++) {
    const a = j * sides + s, b = j * sides + (s + 1) % sides; I.push(a, b, b + sides, a, b + sides, a + sides);
  }
  mesh(material, P, I, [], N);
}

function bell(src, row) {
  const comp = src.components[0], y0 = comp.box.min[1], h = comp.box.max[1] - y0;
  const outer = row.w / 2, inner = outer * 0.95, steps = 12, sides = 40;
  for (const inside of [false, true]) {
    const radius = inside ? inner : outer, height = h * (inside ? 0.9111111 : 1), P = [], N = [], U = [], I = [];
    for (let j = 0; j <= steps; j++) for (let s = 0; s < sides; s++) {
      const theta = Math.PI / 2 * j / steps, angle = TAU * s / sides;
      P.push(radius * Math.cos(theta) * Math.cos(angle), y0 + height * Math.sin(theta), radius * Math.cos(theta) * Math.sin(angle));
      N.push(...mul(unit([Math.cos(theta) * Math.cos(angle) / radius, Math.sin(theta) / height, Math.cos(theta) * Math.sin(angle) / radius]), inside ? -1 : 1)); U.push(s / sides, j / steps);
      if (j) { const a = (j - 1) * sides + s, b = (j - 1) * sides + (s + 1) % sides; I.push(a, b, b + sides, a, b + sides, a + sides); }
    }
    mesh(comp.material, P, I, U, N);
  }
  const rimMaterial = src.vertexMaterial[90], P = [], I = [], N = [];
  for (const radius of [inner, outer]) for (let s = 0; s < sides; s++) { const a = TAU * s / sides; P.push(radius * Math.cos(a), y0, radius * Math.sin(a)); N.push(0, -1, 0); }
  for (let s = 0; s < sides; s++) { const a = s, b = (s + 1) % sides; I.push(a, b, b + sides, a, b + sides, a + sides); }
  mesh(rimMaterial, P, I, [], N);
}

function coralDetails(src, detail) {
  // Original order: trunk, then seven branch / rounded tip / two ivory offshoot sets.
  src.components.forEach((c, i) => {
    if (![420, 228].includes(c.indices.length)) return;
    const rings = ringsOf(c), twig = c.indices.length === 228;
    const samples = twig ? [0.42, 0.76] : [0.25, 0.43, 0.62, 0.8];
    for (let j = 0; j < samples.length; j++) {
      const r = interpolateRing(rings, samples[j]);
      const front = Math.atan2(r.v[2], r.u[2]), a = front + (j % 2 ? Math.PI + 0.34 : -0.4 + j * 0.3);
      calyx(detail[c.material].lip, detail[c.material].pit, skin(r, a, 0.00065), radial(r, a), twig ? 0.0032 : 0.0046, ROUND >= 3 && j === 1);
    }
    if (ROUND >= 3) {
      // Fine longitudinal skeletal ridges, laid on the original branch surface.
      for (const a of [0.5, 2.6, 4.7]) {
        const points = [], normals = [];
        for (let j = 0; j < 6; j++) { const r = interpolateRing(rings, 0.12 + j * 0.14); points.push(skin(r, a, 0.0004)); normals.push(radial(r, a)); }
        ribbon(detail[c.material].lip, points, normals, twig ? 0.0007 : 0.001);
      }
    }
  });
  if (ROUND >= 3) {
    const trunk = src.components[0], { min, max } = trunk.box, cx = (min[0] + max[0]) / 2, cz = (min[2] + max[2]) / 2;
    const height = max[1] - min[1], bottom = (max[0] - min[0]) / 2, top = bottom * (0.02975 / 0.04675), m = detail[trunk.material];
    for (let j = 0; j < 6; j++) {
      const y = 0.032 + j * 0.026, a = j % 2 ? -Math.PI / 2 + 0.35 : Math.PI / 2 - 0.25;
      const r = bottom + (top - bottom) * y / height, n = [Math.cos(a), 0, Math.sin(a)];
      calyx(m.lip, m.pit, [cx + (r + 0.0005) * n[0], y, cz + (r + 0.0005) * n[2]], n, 0.0042, j === 2);
    }
    // Narrow calcium growth annuli, in the same rose as the original trunk.
    for (const y of [0.047, 0.103]) {
      const P = [], N = [], I = [], r = bottom + (top - bottom) * y / height + 0.00025;
      for (let j = 0; j < 24; j++) for (const side of [-1, 1]) {
        const a = TAU * j / 24; P.push(cx + r * Math.cos(a), y + side * 0.00055, cz + r * Math.sin(a)); N.push(Math.cos(a), 0, Math.sin(a));
        if (side === 1) { const k = j * 2, next = (j + 1) % 24 * 2; I.push(k, k + 1, next + 1, k, next + 1, next); }
      }
      mesh(m.lip, P, I, [], N);
    }
  }
}

function jellyDetails(src, row, detail) {
  const bellComp = src.components[0], y0 = bellComp.box.min[1], h = bellComp.box.max[1] - y0, radius = row.w / 2;
  const sage = bellComp.material, ivory = src.components[13].material;
  // Original thin tentacles and four thicker oral arms retain their individual paths.
  for (let i = 1; i < src.components.length; i++) {
    const comp = src.components[i], rings = ringsOf(comp), root = rings[0];
    const r = Math.hypot(root.center[0], root.center[2]);
    const innerY = y0 + h * 0.9111111 * Math.sqrt(1 - (r / (radius * 0.95)) ** 2);
    const top = { ...root, center: [root.center[0], innerY + 0.0008, root.center[2]] };
    tube(comp.material, [root, top], 8);
    if (ROUND >= 3 && i <= 12) {
      // Fine nematocyst bands stay the original tentacle diameter and rose hue.
      for (const t of [0.3, 0.66]) {
        const r = interpolateRing(rings, t), direction = unit(sub(rings.at(-1).center, root.center));
        const a = { ...r, radius: r.radius * 1.025, center: sub(r.center, mul(direction, 0.0005)) };
        const b = { ...r, radius: r.radius * 1.025, center: add(r.center, mul(direction, 0.0005)) };
        tube(detail[comp.material].lip, [a, b], 6);
      }
    }
    if (ROUND >= 3 && i > 12) {
      for (let k = 0; k < 2; k++) {
        const points = [], normals = [];
        for (let j = 0; j < 16; j++) {
          const t = 0.08 + j / 15 * 0.85, ring = interpolateRing(rings, t), angle = k * Math.PI + 0.35 * Math.sin(j * 1.7 + i);
          points.push(skin(ring, angle, 0.00055)); normals.push(radial(ring, angle));
        }
        ribbon(detail[ivory].pit, points, normals, 0.004);
      }
    }
  }
  // Very fine canals follow the bell, lifted off the surface to prevent z-fighting.
  for (let s = 0; s < 8; s++) {
    const a = TAU * s / 8, P = [], N = [];
    for (let j = 0; j < 16; j++) {
      const theta = 0.1 + j / 15 * 1.24;
      const n = unit([Math.cos(theta) * Math.cos(a) / radius, Math.sin(theta) / h, Math.cos(theta) * Math.sin(a) / radius]);
      P.push(add([radius * Math.cos(theta) * Math.cos(a), y0 + h * Math.sin(theta), radius * Math.cos(theta) * Math.sin(a)], mul(n, 0.00065))); N.push(n);
    }
    ribbon(detail[sage].pit, P, N, 0.00115);
  }
  if (ROUND >= 3) {
    // Scalloped, rounded ivory lip; the source's ivory remains on the underside rim.
    const P = [], N = [], I = [], sides = 64, radialSides = 4;
    for (let j = 0; j < sides; j++) for (let s = 0; s < radialSides; s++) {
      const a = TAU * j / sides, b = TAU * s / radialSides, r = radius * 0.975 + 0.0013 * Math.cos(b), y = y0 + 0.0017 + 0.0009 * Math.cos(a * 16) + 0.0012 * Math.sin(b);
      P.push(r * Math.cos(a), y, r * Math.sin(a)); N.push(Math.cos(b) * Math.cos(a), Math.sin(b), Math.cos(b) * Math.sin(a));
      const k = j * radialSides + s, n = j * radialSides + (s + 1) % radialSides, q = ((j + 1) % sides) * radialSides;
      I.push(k, n, q + (s + 1) % radialSides, k, q + (s + 1) % radialSides, q + s);
    }
    mesh(ivory, P, I, [], N);
    for (let s = 0; s < 8; s++) { const a = TAU * (s + 0.5) / 8; ellipsoid(ivory, [radius * 0.972 * Math.cos(a), y0 + 0.0012, radius * 0.972 * Math.sin(a)], [0.0027, 0.0017, 0.0027], 6, 3); }
  }
}

export default async function make(row) {
  const src = source(row), coral = row.short.includes('coral');
  if (src.components.length !== (coral ? 29 : 17)) throw Error('Original part layout changed');
  const materials = src.palette.map((color, i) => ({ name: `${coral ? 'Coral' : 'Jellyfish'} original vertex colour ${i}`, color }));
  const detail = src.palette.map((color, i) => {
    const lip = materials.length;
    materials.push({ name: `Fine raised tissue ${i}`, color: color.map((v, k) => k < 3 ? Math.min(1, v * 1.025) : v) });
    const pit = materials.length;
    materials.push({ name: `Small recessed anatomy ${i}`, color: color.map((v, k) => k < 3 ? v * (coral ? 0.89 : 0.95) : v) });
    return { lip, pit };
  });
  let textures = [];
  if (coral) {
    const dots = Array.from({ length: 36 }, (_, i) => {
      const x = (i * 37 + 11) % 128, y = (i * 53 + 19) % 128;
      return `<circle cx="${x}" cy="${y}" r="0.75" fill="none" stroke="#f4f4f4" stroke-width="0.6"/>`;
    }).join('');
    textures = [await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="white"/>${dots}</svg>`, 128, 128)];
    for (let i = 0; i < src.palette.length; i++) materials[i].texture = 0;
  }
  for (let i = 0; i < src.components.length; i++) {
    const c = src.components[i];
    if (ROUND >= 3 && coral && i === 0) coralTrunk(c);
    else if (ROUND >= 2 && !coral && i === 0) bell(src, row);
    else if (ROUND >= 2 && [420, 228].includes(c.indices.length)) smoothTube(c, (coral && c.indices.length === 420) || (!coral && i > 12) ? 2 : 1);
    else originalPart(src, c);
  }
  if (coral) coralDetails(src, detail);
  else jellyDetails(src, row, detail);
  // Surface relief stays inside the exact catalog envelope, including its floor.
  for (const p of allParts()) {
    const low = [-row.w / 2, 0, -row.d / 2], high = [row.w / 2, row.h, row.d / 2];
    for (let i = 0; i < p.positions.length; i++) p.positions[i] = Math.max(low[i % 3], Math.min(high[i % 3], p.positions[i]));
    p.box = bounds(p.positions);
  }
  const count = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (count > 6000) throw Error(`Bundle point budget exceeded: ${count}`);
  return { materials, textures, bake: { strength: 0.012, far: 0.035 } };
}
