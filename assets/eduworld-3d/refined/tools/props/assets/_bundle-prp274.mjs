// Transit shelters: retain each source component's bounds, face colour and use.
// The sculpted roofs are taken directly from the originals; furniture and frames
// get rounded edges, fittings, glazing marks, signs and useful everyday details.
import { readFileSync, existsSync } from 'node:fs';
import { allParts, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { bundleTextures, TILES } from './_bundle-prp274-textures.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const detail = { seg: 1, res: 100, uv: 0.65 };
const rgba = c => [...c.slice(0, 3), 1];

function original(row) {
  const scratch = ORIGINALS + row.short + '.glb';
  const source = existsSync(scratch) ? scratch : new URL('../../../../../../server-games/tg-eduworld-3d/public/' + row.path, import.meta.url);
  const buf = readFileSync(source), jsonLength = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.subarray(20, 20 + jsonLength)), bin = buf.subarray(28 + jsonLength);
  const accessor = index => {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const [bytes, getter, denominator] = { 5126: [4, 'readFloatLE', 1], 5123: [2, 'readUInt16LE', 65535], 5121: [1, 'readUInt8', 255] }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const value = bin[getter]((v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || bytes * width) + k * bytes);
      return a.normalized ? value / denominator : value;
    }));
  };
  const components = [];
  gltf.meshes[0].primitives.forEach((p, pi) => {
    const positions = accessor(p.attributes.POSITION), normals = accessor(p.attributes.NORMAL);
    const colors = accessor(p.attributes.COLOR_0), indices = p.indices === undefined ? positions.map((_, i) => i) : accessor(p.indices).flat();
    const parent = positions.map((_, i) => i), root = i => parent[i] === i ? i : parent[i] = root(parent[i]);
    const join = (a, b) => { parent[root(b)] = root(a); }, seen = new Map();
    positions.forEach((point, i) => {
      const key = [...point, ...colors[i]].map(x => x.toFixed(4)).join(',');
      if (seen.has(key)) join(seen.get(key), i); else seen.set(key, i);
    });
    for (let i = 0; i < indices.length; i += 3) { join(indices[i], indices[i + 1]); join(indices[i], indices[i + 2]); }
    const groups = new Map();
    positions.forEach((_, i) => { const r = root(i); if (!groups.has(r)) groups.set(r, []); groups.get(r).push(i); });
    for (const group of groups.values()) {
      const min = [0, 1, 2].map(k => Math.min(...group.map(i => positions[i][k])));
      const max = [0, 1, 2].map(k => Math.max(...group.map(i => positions[i][k])));
      components.push({ pi, start: group[0], color: rgba(colors[group[0]]), emissive: gltf.materials[p.material]?.emissiveFactor, group,
        c: min.map((v, k) => (v + max[k]) / 2), s: min.map((v, k) => max[k] - v),
        positions, normals, indices, min, max });
    }
  });
  const min = [0, 1, 2].map(k => Math.min(...components.map(c => c.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...components.map(c => c.max[k])));
  return { components, min, max, find: (pi, start) => components.find(c => c.pi === pi && c.start === start) };
}

function surface(n, p) {
  if (n === '004') return p.pi === 2 ? 'glass' : 'paint';
  if (n === '001') return p.pi === 2 ? 'glass' : p.pi === 1 && [168, 204, 240].includes(p.start) ? 'wood' : 'paint';
  if (n === '002') return p.pi === 0 ? 'wood' : p.pi === 2 ? 'glass' : 'paint';
  if (p.pi === 0 && p.start >= 390) return 'wood';
  if (p.pi === 1 && [0, 72].includes(p.start)) return 'brick';
  return p.pi === 0 && p.start === 372 ? 'roof' : 'paint';
}

function rawComponent(component, material) {
  const remap = new Map(component.group.map((index, i) => [index, i]));
  const P = component.group.flatMap(i => component.positions[i]), N = component.group.flatMap(i => component.normals[i]);
  const I = [];
  for (let i = 0; i < component.indices.length; i += 3) {
    const tri = component.indices.slice(i, i + 3);
    if (tri.every(index => remap.has(index))) I.push(...tri.map(index => remap.get(index)));
  }
  const U = component.group.flatMap(i => [component.positions[i][0] / 0.8, component.positions[i][2] / 0.8]);
  const part = { material, positions: P, normals: N, indices: I, uvs: U, box: { min: [...component.min], max: [...component.max] } };
  allParts().push(part); return part;
}

// Low-poly round iron scrolls, without the many separate intersecting cylinders.
function tube(material, points, radius = 0.009, sides = 6) {
  const P = [], N = [], U = [], I = [];
  points.forEach((p, j) => {
    const before = points[Math.max(0, j - 1)], after = points[Math.min(points.length - 1, j + 1)];
    const dx = after[0] - before[0], dy = after[1] - before[1], l = Math.hypot(dx, dy) || 1;
    for (let i = 0; i < sides; i++) {
      const a = i * Math.PI * 2 / sides, c = Math.cos(a), s = Math.sin(a), normal = [-dy / l * c, dx / l * c, s];
      P.push(...p.map((v, k) => v + normal[k] * radius)); N.push(...normal); U.push(i / sides, j / (points.length - 1));
    }
  });
  for (let j = 0; j < points.length - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = b + sides, d = a + sides;
    I.push(a, b, c, a, c, d);
  }
  const min = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } });
}

function sedum(material, cx, cy, cz, rx, ry, rz) {
  const P = [], N = [], U = [], I = [], sides = 8, rings = 3;
  for (let j = 0; j < rings; j++) {
    const a = j / (rings - 1) * Math.PI / 2;
    for (let i = 0; i < sides; i++) {
      const b = i / sides * Math.PI * 2, x = Math.cos(a) * Math.cos(b), y = Math.sin(a), z = Math.cos(a) * Math.sin(b);
      P.push(cx + x * rx, cy + y * ry, cz + z * rz);
      const norm = [x / rx, y / ry, z / rz], length = Math.hypot(...norm);
      N.push(...norm.map(v => v / length)); U.push(i / sides, j / (rings - 1));
    }
  }
  for (let j = 0; j < rings - 1; j++) for (let i = 0; i < sides; i++) {
    const a = j * sides + i, b = j * sides + (i + 1) % sides, c = b + sides, d = a + sides;
    I.push(a, c, b, a, d, c);
  }
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I,
    box: { min: [cx - rx, cy, cz - rz], max: [cx + rx, cy + ry, cz + rz] } });
}

// kit.mjs maps this array into GLTF material definitions. Preserve the source's
// optional emissiveFactor at that boundary, locally, without modifying the kit.
// Its base colours and the occlusion bake remain completely independent.
function keepEmission(materials) {
  Object.defineProperty(materials, 'map', { value(callback, thisArg) {
    const mapped = Array.prototype.map.call(this, callback, thisArg);
    for (let i = 0; i < mapped.length; i++) {
      if (this[i].emissive && mapped[i]?.pbrMetallicRoughness) mapped[i].emissiveFactor = [...this[i].emissive];
    }
    return mapped;
  } });
  return materials;
}

export default async function make(row) {
  const src = original(row), n = row.short.slice(-3), materials = [], cache = new Map();
  const mat = (name, color, kind = 'paint') => {
    const tex = { paint: 0, wood: 1, glass: 2, atlas: 3, brick: 4, roof: 5 }[kind];
    const key = kind + ':' + color.join(',');
    if (!cache.has(key)) { cache.set(key, materials.length); materials.push({ name, color: rgba(color), texture: tex }); }
    return cache.get(key);
  };
  const from = (pi, start, kind, name) => { const p = src.find(pi, start); return mat(name || `${n}-${pi}-${start}`, p.color, kind || surface(n, p)); };
  const color = (pi, start) => src.find(pi, start).color;
  const rb = (material, x, y, z, w, h, d, radius = 0.005) => roundedBox(material, x, y, z, w, h, d, radius, detail);
  const atlas = (tile, x, y, z, w, h, facing = '+z', tint = [1, 1, 1, 1]) => {
    const material = mat(`${tile} print`, tint, 'atlas');
    const part = decal(material, x, y, z, w, h, facing), [tx, ty, tw, th] = TILES[tile];
    part.uvs = part.uvs.map((v, i) => ((i % 2 ? ty : tx) + 1 + v * ((i % 2 ? th : tw) - 2)) / 512);
    return part;
  };
  const screw = (x, y, z, facing = '+z', tint = [1, 1, 1, 1], size = 0.019) => atlas('screw', x, y, z, size, size, facing, tint);

  for (const p of src.components) {
    const material = mat(`${n} source ${p.pi}:${p.start}`, p.color, surface(n, p));
    if (p.emissive) materials[material].emissive = p.emissive;
    const sculpted = n === '001' && p.pi === 0 && [348, 366].includes(p.start) ||
      n === '003' && (p.pi === 0 && p.start === 372 || p.pi === 2 && p.start !== 0);
    if (sculpted) { rawComponent(p, material); continue; }
    const [x, y, z] = p.c, [w, h, d] = p.s;
    if (n === '003' && p.pi === 0 && p.start < 336) {
      cylinder(material, x, y, z, w / 2, h, { seg: p.start === 0 || p.start === 120 ? 12 : 8, bevel: 0.003, res: 100 });
    } else {
      const r = Math.min(0.018, w * 0.12, h * 0.18, d * 0.12);
      const greenLayer = n === '002' && p.pi === 1 && p.start === 144;
      const made = roundedBox(material, x, greenLayer ? y - 0.005 : y, z, w, greenLayer ? h - 0.01 : h, d,
        Math.max(0.0003, r), { ...detail, uv: surface(n, p) === 'brick' ? 0.75 : 0.8 });
      if (surface(n, p) === 'wood' && h > w * 3) {
        made.uvs = made.uvs.map((v, i, uv) => uv[i % 2 ? i - 1 : i + 1]);
      }
      if (surface(n, p) === 'glass') {
        made.uvs = [];
        for (let i = 0; i < made.positions.length; i += 3) {
          const pos = made.positions.slice(i, i + 3), normal = made.normals.slice(i, i + 3);
          const a = Math.abs(normal[2]) > 0.5 ? 0 : Math.abs(normal[0]) > 0.5 ? 2 : 0;
          const b = Math.abs(normal[1]) > 0.5 ? 2 : 1;
          made.uvs.push((pos[a] - p.min[a]) / p.s[a], 1 - (pos[b] - p.min[b]) / p.s[b]);
        }
      }
    }
  }

  if (n === '004') {
    const iron = from(0, 0), shell = from(0, 120), teal = from(0, 156);
    // Split canopy skin, recessed light strip, rain channel and neat end caps.
    rb(teal, 0, 2.422, 0.57, 2.72, 0.014, 0.025, 0.006);
    rb(shell, 0, 2.512, -0.535, 2.98, 0.014, 0.018, 0.004);
    rb(iron, 0, 2.425, -0.53, 2.78, 0.022, 0.026, 0.005);
    for (const x of [-1.42, 1.42]) {
      for (const z of [-0.46, 0.6]) {
        rb(iron, x, 2.365, z, 0.14, 0.065, 0.14, 0.009);
        for (const dx of [-0.065, 0.065]) screw(x + dx, 0.081, z, 'up', color(0, 0), 0.022);
        screw(x, 2.36, z + 0.073, '+z', color(0, 0), 0.024);
      }
    }
    // The screen and amber header stay on the original right-hand pedestal.
    atlas('smart', 1.075, 1.23, 0.406, 0.218, 0.79, '+z', color(2, 72));
    atlas('pod', 1.075, 1.69, 0.411, 0.215, 0.065, '+z', color(1, 180));
    atlas('vent', 1.075, 0.42, 0.381, 0.22, 0.11, '+z', color(0, 264));
    atlas('service', 1.221, 0.78, 0.285, 0.14, 0.19, '+x');
    for (const y of [0.16, 1.79]) screw(1.075, y, 0.381, '+z', color(0, 264));
    rb(iron, 1.075, 0.66, 0.384, 0.05, 0.042, 0.008, 0.005);
    cylinder(shell, 1.075, 0.66, 0.392, 0.012, 0.008, { axis: 'z', seg: 8, res: 100 });
    for (const x of [1.015, 1.135]) {
      cylinder(iron, x, 0.745, 0.385, 0.021, 0.008, { axis: 'z', seg: 8, res: 100 });
      cylinder(shell, x, 0.745, 0.391, 0.013, 0.006, { axis: 'z', seg: 8, res: 100 });
    }
    for (const x of [-0.265, 0.265]) rb(iron, x, 0.491, 0.1, 0.003, 0.002, 0.205, 0.0005);
    atlas('seat', 0, 0.458, 0.222, 0.24, 0.045);
    atlas('access', -1.1, 0.63, -0.458, 0.25, 0.125);
    for (const x of [-1.06, -0.7, -0.34, 0.02, 0.38, 0.74, 1.1])
      rb(shell, x, 1.08, -0.475, 0.035, 0.019, 0.034, 0.003);
  }

  if (n === '001') {
    const frame = from(0, 36), feet = from(0, 0), wood = from(1, 168), white = from(1, 0);
    atlas('route', 0.925, 1.4, -0.4544, 0.444, 0.989, '+z', color(1, 276));
    for (const x of [0.72, 1.13]) for (const y of [0.93, 1.87]) screw(x, y, -0.4515, '+z', [1, 1, 1, 1], 0.018);
    // White glazing bands, asymmetrical glass return and original yellow sign.
    atlas('bus', 0, 2.5, 0.840, 0.174, 0.076);
    rb(frame, -0.82, 2.382, -0.66, 0.025, 0.047, 0.06);
    rb(frame, 0.82, 2.382, -0.66, 0.025, 0.047, 0.06);
    for (const x of [-1.25, 1.25]) for (const z of [-0.48, 0.48]) {
      screw(x, 0.16, z + 0.051, '+z', color(0, 36), 0.022);
      screw(x, 2.22, z + 0.051, '+z', color(0, 36), 0.022);
      for (const dx of [-0.047, 0.047]) screw(x + dx, 0.051, z, 'up', color(0, 0), 0.018);
    }
    // Timber end grain, individual slat fixings and two modest metal arm rests.
    for (const x of [-0.69, 0.69]) {
      for (const z of [-0.38, -0.26, -0.14]) screw(x, 0.496, z, 'up', color(1, 168), 0.018);
      rb(feet, x, 0.555, -0.23, 0.024, 0.13, 0.024, 0.006);
      rb(feet, x, 0.615, -0.23, 0.028, 0.025, 0.28, 0.009);
      rb(wood, x, 0.63, -0.23, 0.04, 0.015, 0.23, 0.007);
    }
    atlas('seat', 0, 0.48, -0.093, 0.25, 0.027);
    atlas('access', -1.235, 0.79, 0.02, 0.24, 0.12, '+x');
    atlas('caution', -0.86, 1.109, -0.463, 0.32, 0.045);
    // Glazing clips, roof gutter and slim rainwater pipe inside the footprint.
    for (const x of [-1.18, 1.16]) for (const y of [0.36, 2.08]) rb(frame, x, y, -0.458, 0.035, 0.045, 0.024, 0.004);
    rb(frame, 0, 2.435, -0.72, 3.08, 0.03, 0.035, 0.008);
    cylinder(frame, 1.225, 1.24, -0.574, 0.017, 2.31, { seg: 8, res: 100 });
    for (const y of [0.26, 1.98]) rb(white, 1.225, y, -0.572, 0.047, 0.02, 0.052, 0.004);
  }

  if (n === '002') {
    const wood = from(0, 0), fascia = from(0, 168), metal = from(1, 0), green = from(1, 144);
    atlas('eco', 0.85, 1.375, -0.4535, 0.486, 0.935, '+z', color(1, 174));
    for (const x of [0.625, 1.075]) for (const y of [0.93, 1.82]) screw(x, y, -0.452, '+z', [1, 1, 1, 1], 0.016);
    for (const x of [-1.25, 1.25]) for (const z of [-0.48, 0.48]) {
      for (const dx of [-0.05, 0.05]) screw(x + dx, 0.061, z, 'up', color(1, 0), 0.018);
      rb(metal, x, 2.27, z + 0.065, 0.083, 0.13, 0.012, 0.003);
      for (const y of [2.23, 2.31]) screw(x, y, z + 0.072, '+z', color(1, 0), 0.021);
    }
    rb(wood, -0.09, 1.29, -0.48, 0.045, 1.76, 0.055, 0.005);
    for (let i = 0; i < 9; i++) for (const x of [-1.125, -0.09]) screw(x, 0.43 + i * 0.2, -0.458, '+z', color(0, 0), 0.014);
    for (const x of [-0.68, 0.68]) for (const z of [-0.38, -0.26, -0.14]) screw(x, 0.491, z, 'up', color(0, 528), 0.017);
    atlas('timber', -1.25, 1.65, 0.542, 0.1, 0.07);
    atlas('seat', 0.12, 0.472, -0.093, 0.24, 0.03);
    // Sedum sits in the original 10cm growing layer, never above its old top.
    for (let i = 0; i < 14; i++) {
      const x = -1.37 + (i % 7) * 0.45, z = i < 7 ? -0.52 : 0.48;
      sedum(green, x, 2.588, z, 0.075 + (i % 3) * 0.012, 0.012, 0.055);
      atlas('leaf', x, 2.600, z, 0.075, 0.06, 'up', color(1, 144));
    }
    rb(fascia, 0, 2.471, 0.734, 3.08, 0.024, 0.024, 0.004);
    rb(fascia, 0, 2.471, -0.734, 3.08, 0.024, 0.024, 0.004);
    cylinder(fascia, 1.335, 1.245, -0.53, 0.019, 2.35, { seg: 8, res: 100 });
    for (const y of [0.22, 1.97]) rb(metal, 1.335, y, -0.53, 0.044, 0.024, 0.053, 0.004);
    for (const x of [-1.25, 1.25]) {
      const brace = rb(wood, x, 2.185, 0.315, 0.06, 0.06, 0.39, 0.008);
      transform(brace, { rotX: -40, about: [x, 2.185, 0.315] });
    }
  }

  if (n === '003') {
    const iron = from(0, 0), wood = from(0, 390), stone = from(1, 36);
    // Cast-iron bench brackets actually connect the seat and the two back slats.
    for (const x of [-0.7, 0.7]) {
      for (const z of [-0.35, -0.13]) cylinder(iron, x, 0.22, z, 0.014, 0.44, { seg: 8, res: 100 });
      rb(iron, x, 0.43, -0.24, 0.032, 0.028, 0.28, 0.007);
      rb(iron, x, 0.037, -0.24, 0.033, 0.023, 0.28, 0.007);
      rb(iron, x, 0.62, -0.418, 0.027, 0.36, 0.025, 0.006);
      for (const y of [0.62, 0.76]) screw(x, y, -0.378, '+z', color(0, 390), 0.019);
      for (const z of [-0.36, -0.24, -0.12]) screw(x, 0.481, z, 'up', color(0, 390), 0.019);
      rb(iron, x, 0.55, -0.16, 0.025, 0.15, 0.025, 0.006);
      rb(wood, x, 0.632, -0.22, 0.042, 0.025, 0.25, 0.009);
    }
    for (const x of [-1.25, 1.25]) for (const z of [-0.46, 0.48]) {
      const sign = x < 0 ? 1 : -1;
      const points = Array.from({ length: 7 }, (_, i) => {
        const a = i / 6 * Math.PI / 2;
        return [x + sign * 0.29 * (1 - Math.cos(a)), 1.97 + 0.29 * Math.sin(a), z];
      });
      tube(iron, points, 0.012);
      tube(iron, Array.from({ length: 9 }, (_, i) => {
        const a = i / 8 * Math.PI * 1.5, r = 0.06 * (1 - i / 16);
        return [x + sign * (0.087 + Math.cos(a) * r), 2.165 + Math.sin(a) * r, z];
      }), 0.007);
      cylinder(iron, x, 2.215, z, 0.084, 0.032, { seg: 8, res: 100 });
      if (z < 0) for (const dx of [-0.09, 0.09]) screw(x + dx, 0.801, z, 'up', color(1, 36), 0.018);
    }
    rb(iron, 0, 2.309, 0.604, 0.76, 0.105, 0.013, 0.007);
    atlas('heritage', 0, 2.31, 0.612, 0.73, 0.091);
    atlas('seat', 0, 0.46, -0.073, 0.24, 0.03);
    for (const x of [-1.25, 1.25]) {
      atlas('rosette', x, 0.56, -0.378, 0.09, 0.09, '+z', color(1, 0));
      rb(stone, x, 0.036, -0.46, 0.245, 0.045, 0.165, 0.005);
      cylinder(iron, x, 2.216, 0.48, 0.075, 0.008, { seg: 8, res: 100 });
    }
  }

  // Re-centre the source footprint, keeping all original centres relative to one
  // another. Normalise only the floating-point source bounds, never the design.
  const origin = [(src.min[0] + src.max[0]) / 2, src.min[1], (src.min[2] + src.max[2]) / 2];
  const scale = [row.w / (src.max[0] - src.min[0]), row.h / (src.max[1] - src.min[1]), row.d / (src.max[2] - src.min[2])];
  for (const p of allParts()) {
    p.positions = p.positions.map((v, i) => (v - origin[i % 3]) * scale[i % 3]);
    p.box = { min: p.box.min.map((v, k) => (v - origin[k]) * scale[k]), max: p.box.max.map((v, k) => (v - origin[k]) * scale[k]) };
  }
  return { materials: keepEmission(materials), textures: await bundleTextures(), bake: { strength: 0.06 } };
}
