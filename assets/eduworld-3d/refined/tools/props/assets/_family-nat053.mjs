// Wetland herbs: eleven botanical silhouettes, two individually seeded clumps each.
// Closed, opaque leaf/petal meshes; three identical 128px textures across the family.
import { allParts, texture, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map(v => v * k);
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const tint = (c, factors) => c.map((v, i) => v * factors[i]);
const linear = c => [...c.map(v => Math.pow(Math.max(0, Math.min(255, v)) / 255, 2.2)), 1];
const polar = (r, a, y = 0) => [r * Math.cos(a), y, r * Math.sin(a)];

function random(seed) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return (h >>> 0) / 4294967296; };
}

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
}

function mesh(material) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [] };
  const vertex = (p, n, u = .5, v = .5) => {
    const i = part.positions.length / 3;
    part.positions.push(...p); part.normals.push(...unit(n)); part.uvs.push(u, v);
    return i;
  };
  const face = (a, b, c, n) => {
    const get = i => part.positions.slice(i * 3, i * 3 + 3);
    if (dot(cross(sub(get(b), get(a)), sub(get(c), get(a))), n) < 0) [b, c] = [c, b];
    part.indices.push(a, b, c);
  };
  const done = () => { part.box = bounds(part.positions); allParts().push(part); return part; };
  return { vertex, face, done };
}

function frame(direction) {
  const d = unit(direction);
  const side = unit(cross(Math.abs(d[1]) > .98 ? [0, 0, 1] : [0, 1, 0], d));
  return { d, side, normal: unit(cross(d, side)) };
}

// Five-sided tapered stalk, with closed ends and smooth cylindrical normals.
function stalk(a, b, radius = .008, material = 3, top = .76) {
  const { d, side, normal } = frame(sub(b, a)), m = mesh(material), rings = [];
  for (let end = 0; end < 2; end++) {
    const row = [];
    for (let j = 0; j < 5; j++) {
      const angle = j / 5 * TAU, n = add(mul(side, Math.cos(angle)), mul(normal, Math.sin(angle)));
      row.push(m.vertex(add(end ? b : a, mul(n, radius * (end ? top : 1))), n, j / 5, end));
    }
    rings.push(row);
  }
  for (let j = 0; j < 5; j++) {
    const k = (j + 1) % 5;
    const outward = sub(partPoint(rings[0][j]), a);
    m.face(rings[0][j], rings[1][j], rings[1][k], outward);
    m.face(rings[0][j], rings[1][k], rings[0][k], outward);
  }
  function partPoint(i) {
    // The ring's radial direction is also its outward face direction.
    const angle = i % 5 / 5 * TAU;
    return add(a, add(mul(side, Math.cos(angle)), mul(normal, Math.sin(angle))));
  }
  for (let j = 1; j < 4; j++) {
    m.face(rings[0][0], rings[0][j], rings[0][j + 1], mul(d, -1));
    m.face(rings[1][0], rings[1][j], rings[1][j + 1], d);
  }
  return m.done();
}

function curve(points, radius = .008, material = 3) {
  for (let i = 1; i < points.length; i++) stalk(points[i - 1], points[i], radius * (1 - .3 * i / points.length), material);
}

// Smooth closed ellipsoid: fourteen points for a bud or a rounded pollen button.
function bud(c, rx, ry = rx, rz = rx, material = 4, segments = 6, latitudes = 3) {
  const m = mesh(material), south = m.vertex(add(c, [0, -ry, 0]), [0, -1, 0], .5, 1), rings = [];
  for (let j = 1; j < latitudes; j++) {
    const phi = -Math.PI / 2 + Math.PI * j / latitudes, row = [];
    for (let i = 0; i < segments; i++) {
      const a = i / segments * TAU, n = [Math.cos(phi) * Math.cos(a), Math.sin(phi), Math.cos(phi) * Math.sin(a)];
      row.push(m.vertex(add(c, [n[0] * rx, n[1] * ry, n[2] * rz]), [n[0] / rx, n[1] / ry, n[2] / rz], i / segments, 1 - j / latitudes));
    }
    rings.push(row);
  }
  const north = m.vertex(add(c, [0, ry, 0]), [0, 1, 0], .5, 0);
  for (let i = 0; i < segments; i++) {
    const k = (i + 1) % segments, n = [Math.cos(i / segments * TAU), 0, Math.sin(i / segments * TAU)];
    m.face(south, rings[0][i], rings[0][k], [0, -1, 0]);
    for (let j = 1; j < rings.length; j++) {
      m.face(rings[j - 1][i], rings[j][i], rings[j][k], n);
      m.face(rings[j - 1][i], rings[j][k], rings[j - 1][k], n);
    }
    m.face(north, rings.at(-1)[i], rings.at(-1)[k], [0, 1, 0]);
  }
  return m.done();
}

// A folded, gently inflated blade, rather than a transparent billboard.
function leaf(a, b, width, material = 0, shape = 'oval', roll = 0) {
  const len = Math.hypot(...sub(b, a)), f = frame(sub(b, a));
  const side = add(mul(f.side, Math.cos(roll)), mul(f.normal, Math.sin(roll)));
  const normal = add(mul(f.normal, Math.cos(roll)), mul(f.side, -Math.sin(roll)));
  const m = mesh(material), rows = [0, .15, .36, .64, .85, 1], perimeter = new Map();
  for (const sign of [1, -1]) {
    const grid = [];
    for (let j = 0; j < rows.length; j++) {
      const t = rows[j], row = [], across = j === 0 || j === rows.length - 1 ? [0] : [-1, 0, 1];
      const profile = Math.pow(Math.sin(Math.PI * t), shape === 'lance' ? 1.12 : .62);
      for (const s of across) {
        const edge = Math.abs(s) === 1 || j === 0 || j === rows.length - 1, key = `${j}:${s}`;
        if (sign < 0 && edge) { row.push(perimeter.get(key)); continue; }
        const arch = Math.sin(Math.PI * t) * len * .065;
        const thickness = Math.sin(Math.PI * t) * (1 - Math.abs(s)) * width * .075;
        let p = add(mix(a, b, t), mul(side, s * width * profile / 2));
        p = add(p, mul(normal, arch + sign * thickness));
        const n = edge ? add(mul(side, s), mul(f.d, (t - .5) * .8)) : mul(normal, sign);
        const index = m.vertex(p, n, .5 + s * profile / 2, t);
        if (edge) perimeter.set(key, index);
        row.push(index);
      }
      grid.push(row);
    }
    const n = mul(normal, sign);
    for (let j = 1; j < grid.length; j++) {
      const prev = grid[j - 1], next = grid[j];
      if (prev.length === 1) {
        m.face(prev[0], next[0], next[1], n); m.face(prev[0], next[1], next[2], n);
      } else if (next.length === 1) {
        m.face(prev[0], next[0], prev[1], n); m.face(prev[1], next[0], prev[2], n);
      } else for (let k = 0; k < 2; k++) {
        m.face(prev[k], next[k], next[k + 1], n); m.face(prev[k], next[k + 1], prev[k + 1], n);
      }
    }
  }
  return m.done();
}

// Outline leaves for sagittate arum, notched floating pads and divided fern pinnae.
function outlineLeaf(a, b, width, material, kind = 'arrow') {
  const { d, side, normal } = frame(sub(b, a)), len = Math.hypot(...sub(b, a));
  let outline;
  if (kind === 'arrow') outline = [[0, 0], [-.34, -.17], [-.52, -.09], [-.47, .24], [-.33, .58], [-.16, .85], [0, 1], [.16, .85], [.33, .58], [.47, .24], [.52, -.09], [.34, -.17]];
  else if (kind === 'pad') outline = [[0, .13], [-.18, -.04], [-.38, .02], [-.51, .22], [-.5, .49], [-.34, .80], [-.12, .98], [.12, .98], [.34, .8], [.50, .49], [.51, .22], [.38, .02], [.18, -.04]];
  else {
    outline = [[0, 0]];
    for (let i = 1; i <= 6; i++) outline.push([-Math.sin(Math.PI * i / 7) * (i % 2 ? .49 : .32), i / 7]);
    outline.push([0, 1]);
    for (let i = 6; i >= 1; i--) outline.push([Math.sin(Math.PI * i / 7) * (i % 2 ? .49 : .32), i / 7]);
  }
  const m = mesh(material), perimeter = [];
  for (const sign of [1, -1]) {
    const center = m.vertex(add(mix(a, b, .46), mul(normal, len * .07 + sign * width * .055)), mul(normal, sign), .5, .46);
    const ring = sign < 0 ? perimeter : outline.map(([x, t]) => {
      const p = add(add(a, mul(d, t * len)), add(mul(side, x * width), mul(normal, Math.sin(t * Math.PI) * len * .025)));
      const n = unit(add(mul(side, x * 1.8), mul(d, (t - .46) * .8)));
      return m.vertex(p, n, x + .5, Math.max(0, t));
    });
    if (sign > 0) perimeter.push(...ring);
    for (let i = 0; i < ring.length; i++) m.face(center, ring[i], ring[(i + 1) % ring.length], mul(normal, sign));
  }
  return m.done();
}

function flower(c, radius, material = 4, petals = 5, normal = [0, 1, .22], cup = .12) {
  normal = unit(normal);
  const side = unit(cross(normal, [0, 0, 1])), along = unit(cross(side, normal));
  const m = mesh(material), count = petals * (radius > .05 ? 8 : 5), perimeter = [];
  for (const sign of [1, -1]) {
    const center = m.vertex(add(c, mul(normal, sign * radius * .06)), mul(normal, sign), .5, .5), ring = sign < 0 ? perimeter : [];
    for (let i = 0; sign > 0 && i < count; i++) {
      const a = i / count * TAU, r = radius * (.73 + .27 * Math.cos(a * petals));
      const radial = add(mul(side, Math.cos(a)), mul(along, Math.sin(a)));
      const p = add(c, add(mul(radial, r), mul(normal, radius * cup)));
      ring.push(m.vertex(p, radial, .5 + Math.cos(a) * .47, .5 + Math.sin(a) * .47));
    }
    if (sign > 0) perimeter.push(...ring);
    for (let i = 0; i < count; i++) m.face(center, ring[i], ring[(i + 1) % count], mul(normal, sign));
  }
  return m.done();
}

let sharedTextures;
function textures() {
  return sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-Math.pow((u - .5) / .012, 2));
      const branch = Math.exp(-Math.pow(Math.sin((v * 6.5 - Math.abs(u - .5) * 3.1) * Math.PI) / .13, 2));
      const margin = Math.pow(Math.abs(u - .5) * 2, 2);
      const shade = .88 + midrib * .075 + branch * .035 - margin * .045 + Math.sin(v * 18 + u * 5) * .013;
      return P.white.map(c => c * shade);
    }, { png: true }),
    texture(128, (u, v) => {
      const r = Math.hypot(u - .5, v - .5), veins = Math.cos(Math.atan2(v - .5, u - .5) * 15) * .012;
      const speck = Math.pow(Math.max(0, Math.sin(u * 113) * Math.sin(v * 101)), 12) * .055;
      return P.white.map(c => c * (.94 + r * .065 + veins - speck));
    }, { png: true }),
    texture(128, (u, v) => {
      const shade = .9 + Math.sin(u * TAU * 7) * .032 + Math.sin(v * 63 + u * 4) * .018;
      return P.white.map(c => c * shade);
    }, { png: true }),
  ]);
}

const SPECIES = [
  { name: '브룩라임', key: 'veronica', green: [.51, .78, .45], bloom: tint(P.sky, [.40, .60, .98]) },
  { name: '물양귀비', key: 'hydrocleys', green: [.46, .72, .38], bloom: tint(P.butter, [.99, .86, .24]) },
  { name: '황금버튼', key: 'cotula', green: [.57, .77, .38], bloom: tint(P.butter, [1, .82, .19]) },
  { name: '메도우스위트', key: 'filipendula', green: [.45, .69, .40], bloom: P.cream },
  { name: '습지아스클레피아스', key: 'asclepias', green: [.46, .73, .50], bloom: mix(tint(P.blush, [.90, .40, .64]), P.blush, .18) },
  { name: '그린애로아룸', key: 'peltandra', green: [.42, .68, .40], bloom: mix(P.butter, P.sage, .65) },
  { name: '물냉이', key: 'nasturtium', green: [.42, .76, .39], bloom: P.ivory },
  { name: '물미나리', key: 'oenanthe', green: [.53, .82, .38], bloom: P.white },
  { name: '미꾸리낚시형 물여뀌', key: 'persicaria', green: [.54, .73, .40], bloom: mix(tint(P.lilac, [.64, .40, .87]), P.lilac, .12) },
  { name: '워터스프라이트', key: 'ceratopteris', green: [.56, .85, .37], bloom: P.sage },
  { name: '워터호손', key: 'aponogeton', green: [.45, .70, .42], bloom: P.ivory },
];

function fit(parts, row) {
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const sizes = [row.w, row.h, row.d], scale = sizes.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - min[k]) * scale[k] - (k === 1 ? 0 : sizes[k] / 2);
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = SPECIES.find(s => row.name.startsWith(s.name));
  if (!species) throw new Error(`nat053: unknown species ${row.name}`);
  const start = allParts().length, wide = row.name.includes('넓게'), rand = random(`${species.key}:${row.short}:${wide}`);
  const phase = rand() * TAU, green = tint(P.sage, species.green), lighter = mix(green, P.sage, .16);
  const materials = [
    { name: `${species.key} veined green`, color: linear(green), texture: 0 },
    { name: 'Young leaf', color: linear(lighter), texture: 0 },
    { name: 'Lower leaf', color: linear(mul(green, .86)), texture: 0 },
    { name: 'Matte ridged stems', color: linear(mix(green, P.brass, .18)), texture: 2 },
    { name: `${species.key} petals`, color: linear(species.bloom), texture: 1 },
    { name: 'Petal highlights', color: linear(mix(species.bloom, P.ivory, .19)), texture: 1 },
    { name: 'Golden pollen', color: linear(tint(P.butter, [.98, .76, .18])), texture: 1 },
    { name: 'Flower throat and ripe anthers', color: linear(tint(P.clay, [.58, .48, .4])), texture: 1 },
    { name: 'Flower crowns', color: linear(P.ivory), texture: 1 },
    { name: 'Pale green cream arum spathe', color: linear(mix(green, P.ivory, .80)), texture: 0 },
  ];
  const angle = i => phase + i * 2.399963 + (rand() - .5) * .35;
  const shoot = (i, count, height = 1) => {
    const a = angle(i), root = polar(wide ? .16 : .10, a), tip = add(root, polar(.08 + rand() * .09, a, height * (.82 + rand() * .18)));
    const knee = mix(root, tip, .48); knee[0] += (rand() - .5) * .05;
    curve([root, knee, tip], .009);
    return { a, root, tip, at: t => mix(root, tip, t) };
  };
  const opposite = (s, levels, len, width, shape = 'oval') => {
    for (let j = 0; j < levels; j++) {
      const t = .20 + j * .19, p = s.at(t), a = s.a + j * 1.35;
      for (const sign of [-1, 1]) {
        const v = polar(len * (1 - j * .10), a + (sign < 0 ? Math.PI : 0), len * (.24 + rand() * .35));
        const q = add(p, mul(v, .13)); stalk(p, q, .0035);
        leaf(q, add(p, v), width * (1 - j * .08), j === 0 ? 2 : (j % 2), shape, (rand() - .5) * .35);
      }
    }
  };
  const compound = (a, b, pairs = 3, size = .105, lobed = false) => {
    stalk(a, b, .004);
    const { side, d } = frame(sub(b, a));
    for (let j = 0; j < pairs; j++) {
      const t = .23 + j * .23, p = mix(a, b, t);
      for (const sign of [-1, 1]) {
        const tip = add(p, add(mul(side, sign * size * (.9 - j * .11)), mul(d, size * .42)));
        (lobed ? outlineLeaf : leaf)(p, tip, size * .5, j % 2, lobed ? 'fern' : 'oval');
      }
    }
    leaf(mix(a, b, .78), add(b, mul(d, size * .45)), size * .55, 1, 'oval');
  };

  if (species.key === 'veronica') {
    for (let i = 0; i < (wide ? 5 : 4); i++) {
      const s = shoot(i, 4, i === 0 ? 1 : .86);
      opposite(s, 3, .25, .145);
      for (let j = 0; j < 3; j++) {
        const p = s.at(.73 + j * .105), q = add(p, polar(.065, s.a + j * 2, .035));
        stalk(p, q, .003);
        flower(q, .051, j % 2 ? 5 : 4, 4, [.15, 1, .55]);
        bud(add(q, [0, .008, .004]), .009, .007, .009, 8);
      }
      bud(add(s.tip, [0, .016, 0]), .018, .027, .018, 4);
    }
  } else if (species.key === 'hydrocleys' || species.key === 'aponogeton') {
    const poppy = species.key === 'hydrocleys', count = wide ? 6 : 5;
    for (let i = 0; i < count; i++) {
      const a = angle(i), center = polar(.25 + rand() * .12, a, .09 + (i % 3) * .045);
      const len = poppy ? .52 : .60, width = poppy ? .43 : .40, direction = polar(1, a + .35);
      const base = add(center, mul(direction, -len * .46)), tip = add(center, mul(direction, len * .54));
      tip[1] += .025 * (i % 2 ? 1 : -1);
      curve([[0, 0, 0], mul(base, .45), base], .008);
      if (poppy) outlineLeaf(base, tip, width, i % 3 === 0 ? 1 : 0, 'pad');
      else leaf(base, tip, width, i % 3 === 0 ? 1 : 0, 'oval', (rand() - .5) * .16);
    }
    for (let i = 0; i < (wide ? 3 : 2); i++) {
      const a = phase + i * 2.8, p = polar(.16, a, .70 + i * .12);
      curve([[0, 0, 0], [p[0] * .6, p[1] * .55, p[2] * .6], p], .009);
      if (poppy) {
        for (let j = 0; j < 3; j++) {
          const direction = a + j / 3 * TAU, c = add(p, polar(.065, direction, .022));
          const petal = bud(c, .091, .028, .065, i % 2 ? 5 : 4, 8, 4);
          transform(petal, { rotY: -direction * 180 / Math.PI, about: c });
        }
        bud(add(p, [0, .028, .004]), .040, .023, .040, 6);
        for (let j = 0; j < 5; j++) bud(add(p, polar(.025, j / 5 * TAU, .048)), .008, .012, .008, 7);
      } else {
        for (const sign of [-1, 1]) {
          const q = add(p, polar(.16, a + sign * .64, .08)); stalk(p, q, .007, 3);
          for (let j = 0; j < 5; j++) {
            const c = mix(p, q, .15 + j * .18), side = polar(.035 * (j % 2 ? -1 : 1), a + Math.PI / 2, .012);
            bud(add(c, side), .039, .025, .030, j % 2 ? 5 : 4);
            bud(add(add(c, side), [0, .027, .004]), .009, .008, .009, 7);
          }
        }
      }
    }
  } else if (species.key === 'cotula') {
    for (let i = 0; i < (wide ? 6 : 5); i++) {
      const s = shoot(i, 5, .77 + rand() * .23);
      for (let j = 0; j < 3; j++) {
        const p = s.at(.18 + j * .19), a = s.a + j * 2.2;
        for (const sign of [-1, 1]) outlineLeaf(p, add(p, polar(.23 - j * .018, a + (sign < 0 ? Math.PI : 0), .12)), .083, j % 2, 'fern');
      }
      bud(s.tip, .078, .049, .078, 4, 9, 4);
      for (let j = 0; j < 3; j++) bud(add(s.tip, polar(.034, j * TAU / 3, .044)), .008, .006, .008, 6);
    }
  } else if (species.key === 'peltandra') {
    for (let i = 0; i < (wide ? 9 : 7); i++) {
      const a = angle(i), root = polar(.065, a), base = polar(.13 + rand() * .07, a, .35 + rand() * .21);
      const tip = add(base, polar(.31 + rand() * .11, a, .23 + rand() * .19));
      curve([root, mix(root, base, .6), base], .011);
      outlineLeaf(base, tip, .29 + rand() * .065, i % 3 === 0 ? 1 : 0, 'arrow');
    }
    for (let i = 0; i < 2; i++) {
      const a = phase + i * 2.5, p = polar(.10, a, .66 + i * .14), tip = add(p, [.018, .23, -.015]);
      stalk(polar(.04, a), p, .012);
      leaf(add(p, [-.025, -.085, .038]), add(tip, [.035, .045, -.018]), .19, 9, 'oval', -.22);
      stalk(p, tip, .018, 6, .65); bud(tip, .012, .024, .012, 6);
    }
  } else if (species.key === 'ceratopteris') {
    for (let i = 0; i < (wide ? 7 : 6); i++) {
      const a = angle(i), root = polar(.055, a), reach = .37 + rand() * .12, height = .65 + rand() * .35;
      const points = [root, polar(reach * .20, a, height * .40), polar(reach * .59, a, height * .79), polar(reach, a, height)];
      curve(points, .008);
      const side = polar(1, a + Math.PI / 2);
      const at = t => t <= .4 ? mix(points[0], points[1], t / .4) : t <= .79 ? mix(points[1], points[2], (t - .4) / .39) : mix(points[2], points[3], (t - .79) / .21);
      for (let j = 0; j < 6; j++) {
        const t = .18 + j * .145, p = at(t), size = .23 * (1 - j * .13);
        for (const sign of [-1, 1]) {
          const tip = add(p, add(mul(side, sign * size), polar(size * .32, a, size * .26)));
          outlineLeaf(p, tip, size * .42, j % 2, 'fern');
        }
      }
      leaf(at(.89), add(points[3], polar(.045, a, .025)), .045, 1, 'lance');
    }
    const p = polar(.08, phase + 1, .25);
    curve([[.02, 0, 0], p, add(p, [.035, .09, 0]), add(p, [.065, .08, .01])], .01, 1);
    bud(add(p, [.065, .08, .01]), .022, .030, .022, 1);
  } else {
    const milkweed = species.key === 'asclepias', knotweed = species.key === 'persicaria';
    const cress = species.key === 'nasturtium', meadow = species.key === 'filipendula';
    const count = wide ? 4 : 3;
    for (let i = 0; i < count; i++) {
      const s = shoot(i, count, .88 + rand() * .12);
      if (milkweed) opposite(s, 3, .31, .116, 'lance');
      else if (knotweed) {
        for (let j = 0; j < 5; j++) {
          const p = s.at(.16 + j * .125), a = s.a + j * 2.45, q = add(p, polar(.26 - j * .012, a, .13));
          stalk(p, mix(p, q, .16), .004); leaf(mix(p, q, .12), q, .12 - j * .007, j % 2, 'lance');
          bud(p, .014, .011, .014, 3);
        }
      } else {
        for (let j = 0; j < 2; j++) {
          const p = s.at(.23 + j * .24), a = s.a + j * 2.7, q = add(p, polar(.34 - j * .035, a, .16));
          compound(p, q, cress ? 3 : 2, cress ? .109 : .105, !cress);
        }
      }
      if (milkweed) {
        const head = add(s.tip, [0, .01, 0]);
        for (let j = 0; j < 7; j++) {
          const a = phase + j * 2.399963, r = .12 * Math.sqrt(j / 7), c = add(head, polar(r, a, .08 * (1 - r / .12)));
          if (j % 2 === 0) stalk(s.at(.88), c, .003);
          flower(c, .047, j % 3 === 0 ? 5 : 4, 5, [0, 1, .25]);
          bud(add(c, [0, .014, .002]), .013, .014, .013, 8);
        }
      } else if (knotweed) {
        for (let j = 0; j < 4; j++) for (let k = 0; k < 3; k++) {
          const a = k / 3 * TAU + j * .8, r = .036 * Math.sin((j + 1) / 5 * Math.PI);
          const c = add(s.tip, polar(r, a, -.03 + j * .052));
          bud(c, .027, .037, .027, (j + k) % 4 === 0 ? 5 : 4, 6, 4);
        }
        bud(add(s.tip, [0, .177, 0]), .019, .034, .019, 5, 6, 4);
      } else if (cress) {
        for (let j = 0; j < 4; j++) {
          const c = add(s.tip, polar(.068, phase + j * 2.399963, .025 * (j % 2)));
          stalk(s.at(.88), c, .0035); flower(c, .043, 4, 4, [.15, 1, .3]);
          bud(add(c, [0, .009, .002]), .009, .008, .009, 6);
        }
      } else if (meadow) {
        for (let j = 0; j < 6; j++) {
          const r = j === 0 ? 0 : .13 + rand() * .035, c = add(s.tip, polar(r, phase + j * 2.399963, .055 + rand() * .10));
          stalk(s.at(.86), c, .004);
          for (let k = 0; k < 2; k++) bud(add(c, polar(.026, k / 2 * TAU, k === 0 ? .022 : 0)), .044, .037, .040, j % 3 === 0 ? 5 : 4, 6, 4);
        }
      } else {
        for (let j = 0; j < 7; j++) {
          const c = add(s.tip, polar(j === 0 ? 0 : .17, phase + j / 6 * TAU, j === 0 ? .08 : .035));
          stalk(s.at(.91), c, .004);
          flower(c, .044, 4, 5, [0, 1, .1]);
          if (j % 2 === 0) bud(add(c, [0, .010, 0]), .012, .008, .012, 6);
        }
      }
    }
  }

  const parts = allParts().slice(start);
  fit(parts, row);
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`nat053 point budget: ${row.short}: ${points}`);
  return { materials, textures: await textures(), bake: { rays: 32, far: Math.min(row.w, row.d, row.h) * .28, strength: .31 } };
}
