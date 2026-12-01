// Seven wetland species, thirteen catalog forms. Closed, opaque foliage: no alpha cards.
// Shape vocabulary: folded sedge straps, round rush culms, cattail cigars, thalia
// paddles/panicles, lobed buttercup leaves, notched floating hearts, four fan leaflets.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((x, i) => x + b[i]);
const sub = (a, b) => a.map((x, i) => x - b[i]);
const mul = (a, s) => a.map(x => x * s);
const lerp = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => mul(a, 1 / (Math.hypot(...a) || 1));
const dot = (a, b) => a.reduce((n, x, i) => n + x * b[i], 0);
const tinted = (color, factors) => color.map((x, i) => Math.min(255, x * factors[i]));
const rgba = color => [...color.map(x => x / 255), 1];
function random(seed) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6D2B79F5; let x = Math.imul(s ^ (s >>> 15), 1 | s); x ^= x + Math.imul(x ^ (x >>> 7), 61 | x); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
}
function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); }
  return { min, max };
}
function mesh(material, points, uvs, faces, outward) {
  const P = points.flat(), N = points.map(() => [0, 0, 0]), I = [];
  for (let t = 0; t < faces.length; t += 3) {
    let [a, b, c] = faces.slice(t, t + 3);
    let n = cross(sub(points[b], points[a]), sub(points[c], points[a]));
    if (outward && dot(n, add(add(outward[a], outward[b]), outward[c])) < 0) { [b, c] = [c, b]; n = mul(n, -1); }
    I.push(a, b, c);
    for (const i of [a, b, c]) N[i] = add(N[i], n);
  }
  const part = { material, positions: P, normals: N.flatMap(norm), uvs: uvs.flat(), indices: I, box: bounds(P) };
  allParts().push(part);
  return part;
}
function tube(material, path, radius, sides = 5) {
  const P = [], U = [], O = [], I = [];
  path.forEach((p, i) => {
    const t = norm(sub(path[Math.min(path.length - 1, i + 1)], path[Math.max(0, i - 1)]));
    const u = norm(cross(t, Math.abs(t[2]) < 0.85 ? [0, 0, 1] : [1, 0, 0])), v = cross(t, u);
    const r = Array.isArray(radius) ? radius[i] : radius;
    for (let j = 0; j < sides; j++) {
      const radial = add(mul(u, Math.cos(j * TAU / sides)), mul(v, Math.sin(j * TAU / sides)));
      P.push(add(p, mul(radial, r))); O.push(radial); U.push([j / sides, i / (path.length - 1)]);
    }
  });
  for (let i = 0; i < path.length - 1; i++) for (let j = 0; j < sides; j++) {
    const a = i * sides + j, b = i * sides + (j + 1) % sides, c = a + sides, d = b + sides;
    I.push(a, b, c, b, d, c);
  }
  for (const end of [0, path.length - 1]) {
    const center = P.length, t = norm(sub(path[end], path[end ? end - 1 : 1]));
    P.push(path[end]); O.push(t); U.push([0.5, end ? 1 : 0]);
    for (let j = 0; j < sides; j++) I.push(center, end * sides + j, end * sides + (j + 1) % sides);
  }
  return mesh(material, P, U, I, O);
}
// A very economical closed leaf: shared edges, rounded central ridge, curved outline.
function blade(material, base, tip, width, { sections = 5, lift = 0, thick = width * 0.075, strap = false, bend = 0, sweep = 1 } = {}) {
  const forward = norm(sub(tip, base));
  let side = norm([forward[2], 0, -forward[0]]);
  if (Math.hypot(...side) < 0.1) side = [1, 0, 0];
  const normal = norm(cross(forward, side));
  const P = [base], U = [[0.5, 0]], O = [mul(forward, -1)], I = [];
  for (let s = 1; s < sections; s++) {
    const t = s / sections, shape = Math.pow(Math.sin(Math.PI * t), strap ? 0.58 : 0.83);
    let center = add([base[0] + (tip[0] - base[0]) * t ** sweep, base[1] + (tip[1] - base[1]) * t, base[2] + (tip[2] - base[2]) * t ** sweep], [bend * Math.sin(Math.PI * t), lift * Math.sin(Math.PI * t), 0]);
    const half = width * shape / 2;
    const ring = [add(center, mul(side, -half)), add(center, mul(normal, thick * shape)), add(center, mul(side, half)), add(center, mul(normal, -thick * shape * 0.5))];
    P.push(...ring); U.push([0, t], [0.5, t], [1, t], [0.5, t]); O.push(mul(side, -1), normal, side, mul(normal, -1));
  }
  const tipIndex = P.length; P.push(tip); U.push([0.5, 1]); O.push(forward);
  for (let j = 0; j < 4; j++) I.push(0, 1 + j, 1 + (j + 1) % 4);
  for (let s = 0; s < sections - 2; s++) for (let j = 0; j < 4; j++) {
    const a = 1 + s * 4 + j, b = 1 + s * 4 + (j + 1) % 4;
    I.push(a, a + 4, b, b, a + 4, b + 4);
  }
  const last = 1 + (sections - 2) * 4;
  for (let j = 0; j < 4; j++) I.push(last + j, tipIndex, last + (j + 1) % 4);
  return mesh(material, P, U, I, O);
}
function ellipsoid(material, center, size, segments = 7) {
  const P = [add(center, [0, size[1], 0])], U = [[0.5, 0]], O = [[0, 1, 0]], I = [];
  for (const t of [Math.PI / 3, Math.PI * 2 / 3]) for (let j = 0; j < segments; j++) {
    const a = j * TAU / segments, n = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)];
    P.push(add(center, n.map((v, k) => v * size[k]))); O.push(n); U.push([j / segments, t / Math.PI]);
  }
  const bottom = P.length; P.push(add(center, [0, -size[1], 0])); O.push([0, -1, 0]); U.push([0.5, 1]);
  for (let j = 0; j < segments; j++) {
    const a = 1 + j, b = 1 + (j + 1) % segments, c = a + segments, d = b + segments;
    I.push(0, a, b, a, c, b, b, c, d, bottom, d, c);
  }
  return mesh(material, P, U, I, O);
}
function outlineLeaf(material, center, outline, angle, rx, rz, cup = 0.008) {
  const cs = Math.cos(angle), sn = Math.sin(angle);
  const rotate = (x, z, y) => add(center, [cs * x - sn * z, y, sn * x + cs * z]);
  const P = [add(center, [0, cup * 0.35, 0]), add(center, [0, -cup * 0.45, 0])], U = [[0.5, 0.5], [0.5, 0.5]], O = [[0, 1, 0], [0, -1, 0]], I = [];
  for (const lower of [false, true]) for (const [x, z] of outline) {
    P.push(rotate(x * rx, z * rz, lower ? -cup * 0.36 : 0));
    U.push([0.5 + x * 0.48, 0.5 + z * 0.48]);
    O.push(norm([0.12 * (x * cs - z * sn), lower ? -1 : 1, 0.12 * (x * sn + z * cs)]));
  }
  for (let i = 0; i < outline.length; i++) {
    const a = 2 + i, b = 2 + (i + 1) % outline.length;
    const c = a + outline.length, d = b + outline.length;
    I.push(0, a, b, 1, d, c, a, c, b, b, c, d);
  }
  const part = mesh(material, P, U, I, O);
  part.normals = O.flat();
  return part;
}
const PAD = Array.from({ length: 16 }, (_, i) => {
  const a = i * TAU / 16, r = i === 0 ? 0.15 : 1;
  return [Math.cos(a) * r, Math.sin(a) * r];
});
const LOBED = Array.from({ length: 15 }, (_, i) => {
  const a = i * TAU / 15, r = i % 5 === 0 ? 0.54 : (i % 5 === 1 || i % 5 === 4) ? 0.91 : 1;
  return [Math.cos(a) * r, Math.sin(a) * r];
});
const FAN = [[0.02, 0], [0.25, -0.55], [0.62, -0.75], [0.92, -0.58], [1.04, -0.28], [0.98, 0], [1.04, 0.28], [0.92, 0.58], [0.62, 0.75], [0.25, 0.55]];

let sharedTextures;
async function textures() {
  if (!sharedTextures) sharedTextures = Promise.all([
    texture(128, (u, v) => {
      const mid = Math.exp(-Math.pow((u - 0.5) / 0.018, 2));
      const vein = Math.pow(Math.max(0, Math.cos((v * 6 - Math.abs(u - 0.5) * 3.5) * TAU)), 24);
      const k = 0.91 + 0.07 * Math.sin(v * Math.PI) + mid * 0.05 + vein * 0.025;
      return [255 * k, 255 * k, 255 * k];
    }),
    texture(128, (u, v) => {
      const x = u - 0.5, z = v - 0.5, r = Math.hypot(x, z), a = Math.atan2(z, x);
      const vein = Math.pow(Math.max(0, Math.cos(a * 10 + r * 0.3)), 40);
      const k = 0.94 + vein * 0.055 - Math.max(0, r - 0.3) * 0.15;
      return [255 * k, 255 * k, 255 * k];
    }),
    texture(128, (u, v) => {
      const striation = Math.pow(Math.max(0, Math.cos((u * 8 + v * 0.7) * TAU)), 12);
      const dot = Math.sin(u * 113 + v * 91) * Math.sin(u * 77 - v * 137) > 0.83 ? 0.055 : 0;
      const k = 0.94 + v * 0.05 - striation * 0.025 - dot;
      return [255 * k, 255 * k, 255 * k];
    }),
    texture(128, (u, v) => {
      const grain = Math.sin(u * 173 + v * 87) * Math.sin(v * 199 - u * 37);
      const k = 0.86 + grain * 0.08 + Math.cos(u * TAU * 9) * 0.04;
      return [255 * k, 255 * k, 255 * k];
    }),
  ]);
  return sharedTextures;
}

export default async function make(row) {
  const species = /습지사초|carex/.test(row.name + row.short) ? 'carex'
    : /골풀|juncus/.test(row.name + row.short) ? 'juncus'
      : /왜성부들|typha/.test(row.name + row.short) ? 'typha'
        : /물칸나|thalia/.test(row.name + row.short) ? 'thalia'
          : /습지미나리아재비|ranunculus/.test(row.name + row.short) ? 'ranunculus'
            : /노랑어리연꽃|nymphoides/.test(row.name + row.short) ? 'nymphoides' : 'marsilea';
  const wide = /넓게|비대칭/.test(row.name) || /002-v1$/.test(row.short);
  const rng = random(`nat066:${species}:${wide ? 'spreading' : 'basic'}`);
  const R = (a, b) => a + (b - a) * rng();
  const W = row.w, D = row.d, H = row.h, B = Math.min(W, D);
  // Botanical tints derive only from the shared palette. Keep actual green/yellow/purple
  // chroma instead of letting the furniture palette turn leaves sage-grey in game light.
  const greens = {
    carex: [0.45, 0.72, 0.37], juncus: [0.38, 0.66, 0.32], typha: [0.42, 0.71, 0.30],
    thalia: [0.47, 0.72, 0.42], ranunculus: [0.39, 0.72, 0.29], nymphoides: [0.41, 0.73, 0.30], marsilea: [0.36, 0.72, 0.34],
  };
  const green = tinted(PALETTE.sage, greens[species]);
  const yellow = tinted(PALETTE.butter, [1.055, 0.91, 0.18]);
  const purple = tinted(PALETTE.lilac, [0.73, 0.43, 0.91]);
  const brown = tinted(PALETTE.clay, [0.56, 0.47, 0.34]);
  const materials = [
    { name: `${species}: fresh veined leaf`, color: rgba(green), texture: 0 },
    { name: `${species}: older green leaf`, color: rgba(tinted(green, [0.85, 0.91, 0.79])), texture: 0 },
    { name: `${species}: young green leaf`, color: rgba(tinted(green, [1.11, 1.07, 0.96])), texture: 0 },
    { name: `${species}: green petioles`, color: rgba(tinted(green, [0.82, 0.90, 0.80])), texture: 3 },
    { name: 'golden five-lobed petals', color: rgba(yellow), texture: 2 },
    { name: 'warm pollen and developing anthers', color: rgba(tinted(PALETTE.brass, [1.03, 0.79, 0.32])), texture: 3 },
    { name: 'violet thalia florets', color: rgba(purple), texture: 2 },
    { name: 'warm brown seedhead', color: rgba(brown), texture: 3 },
    { name: 'golden tan sedge and rush seeds', color: rgba(tinted(PALETTE.brass, [0.82, 0.76, 0.53])), texture: 3 },
    { name: `${species}: radial leaf veins`, color: rgba(green), texture: 1 },
  ];
  const leafMat = () => rng() < 0.24 ? 1 : rng() < 0.23 ? 2 : 0;
  const stem = (a, b, radius = B * 0.007, material = 3, sides = 5) => tube(material, [a, b], [radius, radius * 0.6], sides);
  const flower = (c, radius, { violet = false, fringed = false, petals = 5, phase = R(0, TAU) } = {}) => {
    for (let p = 0; p < petals; p++) {
      const a = phase + p * TAU / petals;
      const center = add(c, [Math.cos(a) * radius * 0.52, radius * 0.015, Math.sin(a) * radius * 0.52]);
      const segments = fringed ? 12 : 8;
      const oval = Array.from({ length: segments }, (_, i) => {
        const t = (i + 0.5) * TAU / segments, edge = fringed && i % 2 ? 0.87 : 1;
        return [Math.cos(t) * edge, Math.sin(t) * edge];
      });
      outlineLeaf(violet ? 6 : 4, center, oval, a, radius * 0.52, radius * (fringed ? 0.35 : 0.4), radius * 0.1);
    }
    ellipsoid(violet ? 6 : 5, add(c, [0, radius * 0.045, 0]), [radius * 0.19, radius * 0.14, radius * 0.19], 6);
  };

  if (species === 'carex') {
    const clumps = wide ? [[-0.26, -0.20], [0.23, -0.28], [-0.19, 0.27], [0.24, 0.18]] : [[-0.20, -0.18], [0.24, 0], [-0.09, 0.25]];
    clumps.forEach(([x, z], group) => {
      const base = [x * W, 0, z * D], count = 20, phase = R(0, TAU);
      for (let i = 0; i < count; i++) {
        const a = phase + i * 2.399963, outward = i < 3 ? 0.13 : R(0.23, 0.42);
        const tip = add(base, [Math.cos(a) * W * outward, H * R(0.43, 0.85), Math.sin(a) * D * outward]);
        blade(leafMat(), add(base, [R(-0.02, 0.02) * B, 0, R(-0.02, 0.02) * B]), tip, B * R(0.021, 0.029), { strap: true, lift: H * R(0.11, 0.2), thick: B * 0.0025, sweep: 1.45 });
      }
      for (let i = 0; i < 2; i++) {
        const a = phase + i * 2.7, top = add(base, [Math.cos(a) * W * 0.12, H * (0.84 + i * 0.07 - group * 0.018), Math.sin(a) * D * 0.1]);
        stem(base, top, B * 0.004);
        const seedBase = add(top, [0, -H * 0.05, 0]);
        tube(8, [seedBase, add(seedBase, [0, H * 0.025, 0]), top, add(top, [0, H * 0.035, 0])], [B * 0.002, B * 0.012, B * 0.01, B * 0.0006], 5);
      }
    });
  } else if (species === 'juncus') {
    const clumps = wide ? [[-0.28, -0.25], [0.21, -0.28], [-0.21, 0.24], [0.28, 0.19]] : [[-0.21, 0.20], [0.24, 0.10], [0, -0.24]];
    clumps.forEach(([x, z], group) => {
      const base = [W * x, 0, D * z];
      for (let i = 0; i < 18; i++) {
        const a = i * 2.399963 + R(-0.3, 0.3), spread = R(0.08, 0.22);
        const top = add(base, [W * Math.cos(a) * spread, H * R(0.65, 0.99), D * Math.sin(a) * spread]);
        const start = add(base, [Math.cos(a) * B * 0.02, 0, Math.sin(a) * B * 0.02]);
        tube(i % 4 === 0 ? 2 : 0, [start, lerp(start, top, 0.6), top], [B * 0.008, B * 0.007, B * 0.0015], 5);
        if (i < 2) {
          const junction = lerp(start, top, 0.77);
          for (let j = 0; j < 3; j++) {
            const an = a + j * 2.2, c = add(junction, [Math.cos(an) * B * 0.027, H * (0.006 + j * 0.008), Math.sin(an) * B * 0.027]);
            stem(junction, c, B * 0.0025, 8, 4);
            ellipsoid(8, c, [B * 0.011, H * 0.013, B * 0.011], 5);
          }
        }
      }
    });
  } else if (species === 'typha') {
    const clumps = wide ? [[-0.22, -0.18], [0.25, -0.07], [-0.10, 0.26]] : [[-0.18, 0.11], [0.17, -0.17]];
    clumps.forEach(([x, z], group) => {
      const base = [x * W, 0, z * D], phase = R(0, TAU);
      for (let i = 0; i < 7; i++) {
        const a = phase + i * 2.399963, lean = i < 3 ? 0.11 : R(0.29, 0.43);
        const tip = add(base, [Math.cos(a) * W * lean, H * R(0.48, 0.9), Math.sin(a) * D * lean]);
        blade(leafMat(), base, tip, B * R(0.031, 0.044), { strap: true, sections: 6, lift: H * 0.12, thick: B * 0.003 });
      }
      for (let i = 0; i < 2; i++) {
        const a = phase + i * 2.8, h = H * (0.88 - i * 0.09 + group * 0.015);
        const top = add(base, [Math.cos(a) * W * 0.13, h, Math.sin(a) * D * 0.14]);
        stem(base, add(top, [0, H * 0.035, 0]), B * 0.0065);
        const r = B * 0.023, l = H * R(0.15, 0.19);
        tube(7, [add(top, [0, -l, 0]), add(top, [0, -l + r * 0.7, 0]), add(top, [0, -r * 0.7, 0]), top], [r * 0.65, r, r, r * 0.65], 8);
        tube(8, [top, add(top, [0, H * 0.055, 0])], [r * 0.24, r * 0.14], 5);
      }
    });
  } else if (species === 'thalia') {
    const clumps = wide ? [[-0.23, -0.18], [0.26, -0.07], [-0.06, 0.23]] : [[-0.18, 0.16], [0.19, -0.17]];
    clumps.forEach(([x, z], group) => {
      const base = [x * W, 0, z * D];
      for (let i = 0; i < (wide ? 3 : 4); i++) {
        const a = R(0, TAU), reach = R(0.15, 0.3), rise = H * R(0.10, 0.29);
        const leafBase = add(base, [Math.cos(a) * W * reach * 0.3, rise, Math.sin(a) * D * reach * 0.3]);
        const tip = add(leafBase, [Math.cos(a) * W * reach, H * R(0.06, 0.23), Math.sin(a) * D * reach]);
        stem(base, leafBase, B * 0.008);
        blade(leafMat(), leafBase, tip, B * R(0.25, 0.31), { sections: 6, lift: H * 0.018, thick: B * 0.009 });
      }
      const tip = add(base, [W * (group === 1 ? 0.11 : -0.12), H * R(0.86, 1), D * R(-0.12, 0.11)]);
      stem(base, tip, B * 0.009);
      for (let j = 0; j < 5; j++) {
        const junction = lerp(base, tip, 0.67 + j * 0.061), a = j * 2.399963 + group;
        const end = add(junction, [W * Math.cos(a) * (0.12 - j * 0.014), H * 0.055, D * Math.sin(a) * (0.10 - j * 0.011)]);
        stem(junction, end, B * 0.0038);
        flower(end, B * R(0.043, 0.057), { violet: true, petals: 3, phase: a });
        ellipsoid(6, lerp(junction, end, 0.59), [B * 0.016, H * 0.018, B * 0.014], 5);
      }
      ellipsoid(6, tip, [B * 0.011, H * 0.014, B * 0.011], 5);
    });
  } else if (species === 'ranunculus') {
    const count = wide ? 10 : 8, sites = [];
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963 + 0.4, r = i === 0 ? 0.05 : R(0.21, 0.39);
      const base = [Math.cos(a) * W * r, H * 0.015, Math.sin(a) * D * r]; sites.push(base);
      if (i) stem(sites[Math.max(0, i - 2)], base, B * 0.006);
      for (let j = 0; j < 2; j++) {
        const an = a + j * 2.6;
        const c = add(base, [Math.cos(an) * B * 0.07, H * R(0.13, 0.33), Math.sin(an) * B * 0.07]);
        stem(base, c, B * 0.005);
        outlineLeaf(leafMat(), c, LOBED, an, B * 0.094, B * 0.075, H * 0.025);
      }
      const c = add(base, [R(-0.06, 0.06) * W, H * R(0.58, 0.91), R(-0.055, 0.055) * D]);
      stem(base, c, B * 0.0058);
      flower(c, B * R(0.115, 0.133));
      if (i % 3 === 0) {
        const bud = lerp(base, c, 0.75); bud[0] += B * 0.05;
        stem(lerp(base, c, 0.5), bud, B * 0.0035);
        ellipsoid(2, bud, [B * 0.013, B * 0.021, B * 0.013], 6);
      }
    }
  } else if (species === 'nymphoides') {
    const count = wide ? 13 : 10, sites = [];
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963 + 0.6, r = i === 0 ? 0 : R(0.18, 0.41);
      const c = [Math.cos(a) * W * r, H * R(0.15, 0.31), Math.sin(a) * D * r]; sites.push(c);
      const base = [c[0] * 0.81, 0, c[2] * 0.81];
      stem(base, c, B * 0.0045);
      if (i) stem([0, H * 0.025, 0], base, B * 0.004);
      const size = B * R(0.078, 0.115);
      outlineLeaf(9, c, PAD, a + R(-0.7, 0.7), size, size * R(0.83, 0.98), H * 0.018);
    }
    for (let i = 0; i < (wide ? 6 : 4); i++) {
      const base = sites[(i * 2 + 1) % sites.length], a = i * 2.1;
      const c = add(base, [Math.cos(a) * B * 0.055, H * R(0.39, 0.62), Math.sin(a) * B * 0.055]);
      stem(base, c, B * 0.0048);
      flower(c, B * R(0.085, 0.105), { fringed: true });
    }
  } else {
    const count = wide ? 15 : 11, sites = [];
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963 + 0.8, r = i === 0 ? 0.03 : R(0.17, 0.39);
      const base = [Math.cos(a) * W * r, H * 0.018, Math.sin(a) * D * r]; sites.push(base);
      if (i) tube(3, [[0, H * 0.018, 0], [base[0] * 0.52, H * 0.014, base[2] * 0.43], base], B * 0.0045, 4);
      const c = add(base, [R(-0.025, 0.025) * W, H * R(0.48, 0.91), R(-0.025, 0.025) * D]);
      stem(base, c, B * 0.0042);
      const size = B * R(0.070, 0.085), phase = R(0, TAU);
      for (let j = 0; j < 4; j++) {
        const angle = phase + j * Math.PI / 2;
        const start = add(c, [Math.cos(angle) * size * 0.07, 0, Math.sin(angle) * size * 0.07]);
        outlineLeaf(j % 3 === 0 ? 2 : 9, start, FAN, angle, size, size * 0.66, H * 0.025);
      }
    }
  }

  // Fit the actual plant surface, never an invisible sizing box. Correct normals for
  // anisotropic catalog fitting, keep roots on zero, and remeasure every part for AO.
  const parts = allParts(), boxes = parts.map(p => bounds(p.positions));
  const min = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k]))), max = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const scale = [W, H, D].map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - center[k]) * scale[k];
      const n = norm(part.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k];
    }
    part.box = bounds(part.positions);
  }
  // Embed only the atlas tiles and material records actually used by this species.
  // The source texture bytes stay shared and deterministic across all thirteen forms.
  const usedMaterials = [...new Set(parts.map(p => p.material))].sort((a, b) => a - b);
  const usedTextures = [...new Set(usedMaterials.map(i => materials[i].texture))].sort((a, b) => a - b);
  const materialMap = new Map(usedMaterials.map((value, index) => [value, index]));
  const textureMap = new Map(usedTextures.map((value, index) => [value, index]));
  for (const part of parts) part.material = materialMap.get(part.material);
  const familyTextures = await textures();
  return {
    materials: usedMaterials.map(i => ({ ...materials[i], texture: textureMap.get(materials[i].texture) })),
    textures: usedTextures.map(i => familyTextures[i]),
    bake: { strength: 0.27, far: Math.min(0.14, H * 0.18) },
  };
}
