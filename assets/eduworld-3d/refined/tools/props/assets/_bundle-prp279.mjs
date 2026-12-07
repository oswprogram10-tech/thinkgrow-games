// Three bollards, measured against their own source GLBs. Front is +z.
// Source vertex colours override the general pastel palette: each painted,
// reflective, grey-metal and brass surface retains its original colour.
import { readFileSync } from 'node:fs';
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { paintTexture, metalTexture, drawing } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const TINY = { seg: 1, res: 2, uv: 0.2 };

function original(short) {
  const file = readFileSync(ORIGINALS + short + '.glb');
  const length = file.readUInt32LE(12);
  const gltf = JSON.parse(file.subarray(20, 20 + length));
  const binary = file.subarray(28 + length);
  const points = [], colours = new Map();
  function accessor(index) {
    const a = gltf.accessors[index], v = gltf.bufferViews[a.bufferView];
    const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const bytes = { 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[a.componentType];
    return Array.from({ length: a.count }, (_, i) => Array.from({ length: width }, (_, k) => {
      const offset = (v.byteOffset || 0) + (a.byteOffset || 0) + i * (v.byteStride || bytes * width) + k * bytes;
      const value = a.componentType === 5126 ? binary.readFloatLE(offset)
        : a.componentType === 5121 ? binary.readUInt8(offset)
          : a.componentType === 5123 ? binary.readUInt16LE(offset) : binary.readUInt32LE(offset);
      return a.normalized ? value / (a.componentType === 5121 ? 255 : 65535) : value;
    }));
  }
  for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
    const positions = accessor(primitive.attributes.POSITION);
    const colors = accessor(primitive.attributes.COLOR_0);
    const factor = gltf.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    positions.forEach((p, i) => {
      const c = colors[i].slice(0, 3).map((v, k) => v * factor[k]);
      const key = c.map(v => Math.round(v * 255)).join(',');
      colours.set(key, [...c, 1]);
      points.push({ p, key });
    });
  }
  return {
    colour(key) {
      if (!colours.has(key)) throw new Error(`${short}: missing original colour ${key}`);
      return colours.get(key);
    },
    bounds(key, predicate = () => true) {
      const P = points.filter(v => v.key === key && predicate(v.p)).map(v => v.p);
      if (!P.length) throw new Error(`${short}: missing measured part ${key}`);
      const min = [0, 1, 2].map(k => Math.min(...P.map(p => p[k])));
      const max = [0, 1, 2].map(k => Math.max(...P.map(p => p[k])));
      return { min, max, size: max.map((v, k) => v - min[k]), centre: max.map((v, k) => (v + min[k]) / 2) };
    },
  };
}

function mesh(material, P, N, U, I) {
  const box = {
    min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))),
  };
  const part = { material, positions: P, normals: N, uvs: U, indices: I, box };
  allParts().push(part);
  return part;
}

// A compact turned profile. Separate rows preserve the small machined ledges.
function lathe(material, x, z, profile, segments = 20) {
  const P = [], N = [], U = [], I = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j], before = profile[Math.max(0, j - 1)], after = profile[Math.min(profile.length - 1, j + 1)];
    const dr = after[0] - before[0], dy = after[1] - before[1], length = Math.hypot(dr, dy) || 1;
    for (let s = 0; s <= segments; s++) {
      const angle = s / segments * Math.PI * 2, c = Math.cos(angle), sn = Math.sin(angle);
      P.push(x + r * c, y, z + r * sn);
      N.push(dy / length * c, -dr / length, dy / length * sn);
      U.push(s / segments, y / 0.22);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let s = 0; s < segments; s++) {
    const a = j * (segments + 1) + s, b = a + segments + 1;
    I.push(a, b + 1, a + 1, a, b, b + 1);
  }
  return mesh(material, P, N, U, I);
}

function turned(material, x, z, radius, bottom, top, bevel = 0.003, segments = 20) {
  const b = Math.min(bevel, (top - bottom) / 3);
  return lathe(material, x, z, [[0, bottom], [radius - b, bottom], [radius, bottom + b],
    [radius, top - b], [radius - b, top], [0, top]], segments);
}

function tube(material, path, radius, segments = 8, closed = false) {
  const P = [], N = [], U = [], I = [];
  path.forEach((p, i) => {
    const before = path[closed ? (i - 1 + path.length - 1) % (path.length - 1) : Math.max(0, i - 1)];
    const after = path[closed ? (i + 1) % (path.length - 1) : Math.min(path.length - 1, i + 1)];
    const dx = after[0] - before[0], dy = after[1] - before[1], length = Math.hypot(dx, dy) || 1;
    for (let s = 0; s <= segments; s++) {
      const a = s / segments * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      const n = [-dy / length * c, dx / length * c, sn];
      P.push(p[0] + n[0] * radius, p[1] + n[1] * radius, p[2] + n[2] * radius);
      N.push(...n); U.push(i / (path.length - 1), s / segments);
    }
  });
  for (let j = 0; j < path.length - 1; j++) for (let s = 0; s < segments; s++) {
    const a = j * (segments + 1) + s, b = a + segments + 1;
    I.push(a, a + 1, b + 1, a, b + 1, b);
  }
  return mesh(material, P, N, U, I);
}

function ring(material, x, y, z, radius, thickness) {
  const path = Array.from({ length: 21 }, (_, i) => {
    const a = i / 20 * Math.PI * 2;
    return [x + radius * Math.cos(a), y + radius * Math.sin(a), z];
  });
  return tube(material, path, thickness, 6, true);
}

function bolt(material, slot, x, y, z, axis = 'y', radius = 0.008) {
  cylinder(material, x, y, z, radius, 0.0035, { axis, seg: 6, res: 1 });
  if (axis === 'y') roundedBox(slot, x, y + 0.0019, z, radius * 1.15, 0.00065, 0.0012, 0.0002, TINY);
  else roundedBox(slot, x, y, z + (z < 0 ? -0.002 : 0.002), radius * 1.15, 0.0012, 0.00065, 0.0002, TINY);
}

function anchor(material, slot, x, y, z) {
  turned(material, x, z, 0.012, y, y + 0.0018, 0.0005, 10);
  bolt(material, slot, x, y + 0.0035, z);
}

function wrappedSurface(material, x, y, z, radius, w, h, sign = 1) {
  const P = [], N = [], U = [], I = [], segments = 8;
  const angle = Math.asin(w / (2 * radius));
  for (let row = 0; row <= 1; row++) for (let i = 0; i <= segments; i++) {
    const a = -angle + i / segments * 2 * angle;
    const nx = sign * Math.sin(a), nz = sign * Math.cos(a);
    P.push(x + radius * nx, y + (row - 0.5) * h, z + radius * nz);
    N.push(nx, 0, nz); U.push(i / segments, 1 - row);
  }
  for (let i = 0; i < segments; i++) I.push(i, i + 1, i + segments + 2, i, i + segments + 2, i + segments + 1);
  const part = mesh(material, P, N, U, I);
  part.decal = true;
  return part;
}

function plaque(material, variant, x, y, z, w, h, facing = '+z', radius = 0) {
  const p = radius ? wrappedSurface(material, x, y, z, radius, w, h, facing === '-z' ? -1 : 1)
    : decal(material, x, y, z, w, h, facing);
  for (let i = 1; i < p.uvs.length; i += 2) p.uvs[i] = (variant + p.uvs[i]) / 3;
}

async function sharedTextures() {
  // White recipes are neutral multipliers; source colours live in the materials.
  const white = [255, 255, 255];
  const cells = Array.from({ length: 12 }, (_, y) => Array.from({ length: 12 }, (_, x) =>
    `<path d="M${x * 12},${y * 12 + 6}l6,-6l6,6l-6,6z" fill="none" stroke="#f5f5f5" stroke-width="0.6"/>`).join('')).join('');
  const labels = [1, 2, 3].map((n, i) => `<g transform="translate(0,${i * 64})"><rect x="2" y="2" width="380" height="60" rx="8" fill="white" stroke="#858585" stroke-width="2"/><text x="18" y="39" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="30" fill="#303030">보행 안전</text><path d="M260 12v40" stroke="#a0a0a0"/><text x="322" y="39" font-family="sans-serif" font-size="27" text-anchor="middle" fill="#444">B-0${n}</text></g>`).join('');
  return [
    await paintTexture(white, { size: 128, seed: 279, chips: 1 }),
    // The writer uses matte metal, whereas these originals use metallic=.48.
    // An achromatic response multiplier restores that apparent value without
    // changing the source RGB factor, hue, or placement of any main colour.
    await metalTexture([202, 202, 202], { size: 128, seed: 279 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144"><rect width="144" height="144" fill="white"/>${cells}</svg>`, 128, 128),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="384" height="192">${labels}</svg>`, 384, 192),
    // Coated metal needs the same value correction, with much finer variation
    // than exposed brushed metal. Shared identically by all three models.
    await paintTexture([202, 202, 202], { size: 128, seed: 279, chips: 1 }),
  ];
}

function square(row, source, M) {
  const body = source.bounds('42,154,159');
  const cap = source.bounds('9,18,32', p => p[1] > 0.89);
  const base = source.bounds('9,18,32', p => p[1] < 0.11);
  const [bw, bh, bd] = body.size;
  roundedBox(M.paint, ...body.centre, bw, bh, bd, 0.005, { seg: 2, res: 0.3, uv: 0.25 });
  roundedBox(M.dark, 0, base.centre[1], 0, row.w, base.size[1], row.d, 0.007, { seg: 2, res: 1, uv: 0.24 });
  roundedBox(M.dark, 0, (cap.min[1] + row.h) / 2, 0, cap.size[0], row.h - cap.min[1], cap.size[2], 0.0045, { seg: 2, res: 1 });
  // Cap's moulded lip, a hairline joint, and two captive service screws.
  roundedBox(M.dark, 0, cap.min[1] + 0.004, 0, cap.size[0] - 0.004, 0.004, cap.size[2] - 0.004, 0.0015, TINY);
  for (const x of [-0.065, 0.065]) bolt(M.grey, M.dark, x, cap.centre[1], cap.size[2] / 2 + 0.0002, 'z', 0.005);
  for (const x of [-0.116, 0.116]) for (const z of [-0.099, 0.099]) anchor(M.grey, M.dark, x, base.max[1] - 0.001, z);
  // Retain the two ivory reflectors on BOTH of the original faces.
  for (const sign of [-1, 1]) for (const high of [false, true]) {
    const ref = source.bounds('255,239,188', p => p[2] * sign > 0 && (high ? p[1] > 0.75 : p[1] < 0.71));
    roundedBox(M.reflect, ...ref.centre, ...[ref.size[0], ref.size[1], ref.size[2]], 0.003, TINY);
    decal(M.prism, 0, ref.centre[1], sign * (Math.abs(ref.centre[2]) + ref.size[2] / 2 + 0.00015), ref.size[0] - 0.009, ref.size[1] - 0.007, sign > 0 ? '+z' : '-z');
  }
  plaque(M.label, 1, 0, 0.37, bd / 2 + 0.0003, 0.100, 0.025);
  // Flush rear inspection cover: same teal, with a narrow recessed outline.
  roundedBox(M.recess, 0, 0.315, -bd / 2 - 0.0002, 0.098, 0.171, 0.0015, 0.004, TINY);
  roundedBox(M.paint, 0, 0.315, -bd / 2 - 0.001, 0.092, 0.165, 0.0016, 0.003, TINY);
  for (const y of [0.245, 0.385]) bolt(M.grey, M.dark, 0, y, -bd / 2 - 0.002, 'z', 0.0035);
}

function classic(row, source, M) {
  const stem = source.bounds('9,18,32', p => p[1] > 0.06 && p[1] < 0.70 && Math.abs(p[0]) < 0.10 && Math.abs(p[2]) < 0.10);
  const r = stem.size[0] / 2;
  const base = source.bounds('9,18,32', p => p[1] < 0.07 && Math.abs(p[0]) > 0.11);
  turned(M.dark, 0, 0, row.w / 2, 0, base.max[1], 0.007, 16);
  turned(M.dark, 0, 0, r, 0.06369, 0.68994, 0.003, 24);
  for (const y of [0.16187, 0.65014]) {
    const collar = source.bounds('179,119,38', p => Math.abs(p[1] - y) < 0.03);
    const cr = collar.size[0] / 2, low = collar.min[1], high = collar.max[1];
    lathe(M.brass, 0, 0, [[0, low], [cr - 0.004, low], [cr, low + 0.003], [cr, low + 0.009],
      [cr - 0.0018, low + 0.011], [cr - 0.0018, high - 0.011], [cr, high - 0.009],
      [cr, high - 0.003], [cr - 0.004, high], [0, high]], 24);
  }
  const band = source.bounds('255,239,188');
  turned(M.prism, 0, 0, band.size[0] / 2, band.min[1], band.max[1], 0.0015, 24);
  // Small navy neck joins the original ivory ring to its separate cap flange.
  turned(M.dark, 0, 0, 0.088, 0.748, 0.769, 0.001, 24);
  turned(M.dark, 0, 0, 0.106145, 0.764245, 0.812015, 0.003, 24);
  // Original ball's measured extrema and height steps, with softer latitudes.
  lathe(M.dark, 0, 0, [[0, 0.74832], [0.05927, 0.76758], [0.095905, 0.818],
    [0.095905, 0.88032], [0.05927, 0.93074], [0, row.h]], 24);
  // Discreet footing anchors, brass setting screws and an asset plaque.
  for (const s of [-1, 1]) for (const t of [-1, 1]) anchor(M.darkMetal, M.recess, s * 0.09, base.max[1] - 0.001, t * 0.09);
  for (const sign of [-1, 1]) bolt(M.brass, M.dark, 0, 0.649, sign * 0.1148, 'z', 0.0045);
  plaque(M.label, 0, 0, 0.485, 0, 0.084, 0.021, '+z', r + 0.0004);
  // A sealed rear service plate stays within the post's original envelope.
  wrappedSurface(M.recess, 0, 0.32, 0, r + 0.00025, 0.060, 0.132, -1);
  wrappedSurface(M.dark, 0, 0.32, 0, r + 0.00045, 0.056, 0.128, -1);
  for (const y of [0.269, 0.371]) bolt(M.darkMetal, M.dark, 0, y, -r - 0.0005, 'z', 0.003);
}

function twin(row, source, M) {
  const span = (row.w - row.d) / 2;
  const body = source.bounds('55,121,80', p => p[0] < -0.3 && p[1] <= 0.67001);
  const stemRadius = 0.062; // Source post: x/z thickness 0.124, never thinned.
  const headRadius = 0.07133;
  for (const sign of [-1, 1]) {
    const x = sign * span;
    turned(M.grey, x, 0, row.d / 2, 0, 0.06, 0.005, 16);
    turned(M.paint, x, 0, stemRadius, 0.06, body.max[1], 0.002, 20);
    // Green weld toe, same green as the shaft; grey remains on the base.
    turned(M.paint, x, 0, stemRadius + 0.002, 0.059, 0.067, 0.002, 20);
    const ref = source.bounds('255,239,188', p => p[0] * sign > 0);
    turned(M.prism, x, 0, ref.size[0] / 2, ref.min[1], ref.max[1], 0.0013, 20);
    lathe(M.paint, x, 0, [[0, 0.635], [0.04408, 0.64932], [headRadius, 0.68682],
      [headRadius, 0.73318], [0.04408, 0.77068], [0, row.h]], 10);
    // Narrow cap assembly seam and a flush rivet under the reflector band.
    turned(M.recess, x, 0, headRadius - 0.0005, 0.687, 0.689, 0.0004, 10);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) anchor(M.grey, M.dark, x + sx * 0.070, 0.059, sz * 0.070);
    plaque(M.label, 2, x, 0.435, 0, 0.060, 0.015, '+z', stemRadius + 0.00035);
    bolt(M.paint, M.recess, x, 0.54, stemRadius - 0.0008, 'z', 0.004);
    // Each end ferrule is physically seated in the original post.
    cylinder(M.grey, x - sign * 0.055, 0.56, 0, 0.024, 0.031, { axis: 'x', seg: 12, res: 1, bevel: 0.001 });
  }
  // Original catenary is y=.39 + .17*(x/.43)^2, radius 19 mm.
  const path = Array.from({ length: 25 }, (_, i) => {
    const x = -span + 2 * span * i / 24;
    return [x, 0.39 + 0.17 * (x / span) ** 2, 0];
  });
  tube(M.grey, path, 0.019, 10);
  // Preserve all three original brass links and their dimensions.
  for (const x of [-0.25, 0, 0.25]) {
    const y = x === 0 ? 0.39 : 0.44746;
    ring(M.brass, x, y, 0, 0.034, 0.009);
    // A short lock sleeve bridges the link's seam without hiding the hole.
    cylinder(M.brass, x, y - 0.034, 0, 0.0096, 0.020, { axis: 'x', seg: 8, res: 1 });
  }
}

export default async function make(row) {
  const source = original(row.short), number = row.short.slice(-3);
  const materials = [];
  function material(name, key, texture) {
    const index = materials.length;
    materials.push({ name: `${row.short}:${name}`, color: source.colour(key), ...(texture === undefined ? {} : { texture }) });
    return index;
  }
  const isTwin = number === '003', isSquare = number === '002';
  const bodyKey = isSquare ? '42,154,159' : isTwin ? '55,121,80' : '9,18,32';
  const M = {
    paint: material('original-body', bodyKey, isSquare ? 0 : 4),
    dark: isTwin ? material('post-detail', '55,121,80', 4) : material('original-navy-cap-and-base', '9,18,32', 4),
    grey: -1,
    brass: -1,
    reflect: material('original-ivory-reflector', '255,239,188'),
    prism: material('original-ivory-microprism', '255,239,188', 2),
    label: material('ivory-safety-identification', '255,239,188', 3),
  };
  // Grey fasteners are small mechanical details; all main surfaces use source colours.
  if (isTwin) M.grey = material('original-grey-base-and-connector', '85,104,121', 1);
  else if (isSquare) { M.grey = materials.length; materials.push({ name: 'small-steel-fasteners', color: [0.28, 0.33, 0.38, 1], texture: 1 }); }
  else M.grey = material('navy-fasteners', '9,18,32', 1);
  if (!isSquare) M.brass = material('original-brass-collars-or-links', '179,119,38', 1);
  M.darkMetal = material('painted-metal-fasteners', bodyKey, 1);
  M.recess = materials.length;
  materials.push({ name: 'fine-assembly-seams', color: source.colour(bodyKey).map((v, i) => i === 3 ? 1 : v * 0.64) });
  if (isSquare) square(row, source, M);
  else if (isTwin) twin(row, source, M);
  else if (number === '001') classic(row, source, M);
  else throw new Error(`Unexpected bollard ${row.short}`);
  const points = allParts().reduce((n, part) => n + part.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.10 } };
}
