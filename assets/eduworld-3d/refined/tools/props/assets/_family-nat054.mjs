// Shade groundcovers: solid, softly curved leaves and flowers, never alpha cards.
// All ten species share the same two opaque atlases. Geometry is species-seeded.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';

const TAU = Math.PI * 2;
const mul = (c, k) => c.map((v, i) => v * (Array.isArray(k) ? k[i] : k));
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const scale = (a, s) => a.map(v => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => scale(a, 1 / (Math.hypot(...a) || 1));
const tint = (c, factors) => mul(c, factors);

// Natural pigment shades derived exclusively from the shared style palette.
const LEAF = [
  tint(P.sage, [.35, .57, .28]),       // ajuga: olive green, bronze at the veins
  tint(P.sage, [.21, .47, .27]),       // dwarf mondo: rich evergreen
  tint(P.sage, [.30, .43, .35]),       // black mondo: deep green-black with a plum cast
  tint(P.sage, [.32, .59, .23]),       // liriope: grassy green
  tint(P.sage, [.43, .64, .25]),       // spreading liriope: yellow-green
  tint(P.sage, [.23, .49, .24]),       // pachysandra: deep green
  tint(P.sage, [.43, .65, .31]),       // epimedium: fresh green
  tint(P.sage, [.46, .62, .25]),       // yellow epimedium: warm green
  tint(P.sage, [.28, .54, .31]),       // spotted dead-nettle: green with silver-green marks
  tint(P.sage, [.25, .50, .24]),       // yellow archangel: deeper toothed foliage
];
const FLOWER = [
  tint(P.sky, [.37, .48, .88]),        // ajuga blue
  tint(P.lilac, [.68, .48, .84]),      // mondo lilac
  tint(P.lilac, [.53, .27, .76]),      // liriope violet
  tint(P.blush, [.91, .36, .65]),      // lamium rose pink
  tint(P.butter, [1, 1, .91]),         // original grandiflorum has cream-yellow flowers
  tint(P.butter, [1, .77, .22]),       // clear golden yellow
  P.ivory,                           // white pachysandra
  tint(P.brass, [1.10, .83, .29]),    // pollen and unopened golden centres
];

let atlases;
async function sharedTextures() {
  atlases ??= Promise.all([
    texture(128, (u, v) => {
      const col = Math.floor(u * 4), row = Math.floor(v * 4), cell = row * 4 + col;
      const x = u * 4 - col, t = v * 4 - row, s = Math.min(cell, LEAF.length - 1);
      let c = LEAF[s];
      const edge = Math.abs(x - .5) * 2;
      const central = Math.exp(-Math.abs(x - .5) * 110);
      const veinPhase = Math.abs(((t * 5.2 - Math.abs(x - .5) * 2.3 + 30) % 1) - .5);
      const veins = Math.max(0, 1 - veinPhase / .035) * Math.sin(Math.PI * t);
      c = mul(c, .90 + .12 * (1 - edge) + .065 * t + (noise(x, t, 24, 54) - .5) * .055);
      if (s === 2) c = mix(c, mul(P.lilac, [.26, .18, .29]), edge * .18);
      if (s === 6 || s === 7) c = mix(c, mul(P.clay, [.70, .50, .40]), Math.pow(edge, 9) * .34);
      if (s === 8 || s === 9) {
        const patch = Math.abs(x - .5) < .14 + .055 * Math.sin(t * 29) && t > .13 && t < .88;
        if (patch) c = mix(c, mul(P.sage, [.73, .86, .66]), s === 8 ? .74 : .62);
      }
      return mul(c, 1 + central * .19 + veins * .13);
    }, { png: true }),
    texture(128, (u, v) => {
      const col = Math.floor(u * 4), row = Math.floor(v * 2), cell = row * 4 + col;
      const x = u * 4 - col, y = v * 2 - row, r = Math.hypot(x - .5, y - .5);
      let c = FLOWER[cell];
      c = mul(c, .92 + .12 * y + (noise(x, y, 18, 541) - .5) * .045);
      const fineRibs = Math.pow(.5 + .5 * Math.cos(Math.atan2(y - .5, x - .5) * 10), 12);
      c = mul(c, 1 - fineRibs * .065 * Math.min(1, r * 3));
      if (r < .12 && cell !== 7) c = mix(c, cell === 6 ? FLOWER[7] : mul(c, .68), .55);
      if (r < .29 && r > .13 && noise(x, y, 19, cell + 4) > .88) c = mul(c, .79);
      return c;
    }, { png: true }),
  ]);
  return atlases;
}

const uv = (cell, u, v, flower = false) => [
  ((cell % 4) + .05 + .90 * u) / 4,
  (Math.floor(cell / 4) + .05 + .90 * v) / (flower ? 2 : 4),
];

function mesh(material, positions, uvs, indices, suppliedNormals) {
  const normals = suppliedNormals || positions.map(() => 0);
  if (!suppliedNormals) {
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
      const n = cross(sub(positions.slice(b, b + 3), positions.slice(a, a + 3)), sub(positions.slice(c, c + 3), positions.slice(a, a + 3)));
      for (const j of [a, b, c]) for (let k = 0; k < 3; k++) normals[j + k] += n[k];
    }
    for (let i = 0; i < normals.length; i += 3) normals.splice(i, 3, ...unit(normals.slice(i, i + 3)));
  }
  const part = { material, positions, uvs, indices, normals };
  part.box = bounds(positions);
  allParts().push(part);
  return part;
}

function bounds(p) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], p[i + k]); max[k] = Math.max(max[k], p[i + k]);
  }
  return { min, max };
}

function rng(seed) {
  let s = 2166136261;
  for (const c of seed) s = Math.imul(s ^ c.charCodeAt(0), 16777619);
  return () => { s += 0x6d2b79f5; let t = Math.imul(s ^ s >>> 15, s | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

function tube(a, b, radius, cell, topRadius = radius * .68) {
  const axis = unit(sub(b, a)), side = unit(cross(axis, Math.abs(axis[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), up = cross(axis, side);
  const p = [], n = [], u = [], ix = [], seg = 5;
  for (let j = 0; j < 2; j++) for (let i = 0; i < seg; i++) {
    const angle = TAU * i / seg, normal = add(scale(side, Math.cos(angle)), scale(up, Math.sin(angle)));
    p.push(...add(j ? b : a, scale(normal, j ? topRadius : radius)));
    n.push(...normal); u.push(...uv(cell, .35 + i * .05, .2 + j * .6));
  }
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; ix.push(i, j, seg + j, i, seg + j, seg + i); }
  ix.push(0, 2, 1, 0, 3, 2, 0, 4, 3, 5, 6, 7, 5, 7, 8, 5, 8, 9);
  mesh(0, p, u, ix, n);
}

// A closed lenticular leaf: a domed, veined top and softly curved underside.
// Curvature belongs to the whole blade, not a rectangular billboard.
function leaf(base, dir, length, width, rise, droop, cell, shape = 'oval', twist = 0) {
  const f = unit([dir[0], 0, dir[2]]), side = [f[2], 0, -f[0]];
  const serrate = shape === 'toothed';
  const ts = serrate ? [0, .16, .31, .46, .61, .78, 1] : [0, .14, .30, .48, .66, .84, 1];
  const widths = serrate ? [0, .63, .91, .83, 1, .73, 0]
    : shape === 'heart' ? [0, .91, 1, .89, .69, .39, 0]
    : shape === 'spoon' ? [0, .39, .74, .97, 1, .75, 0]
    : shape === 'blade' ? [0, .94, 1, .89, .70, .40, 0] : [0, .55, .85, 1, .90, .58, 0];
  const p = [], u = [], ix = [], n = [], rows = [], rimL = [], rimR = [];
  const at = (t, lateral, ridge) => add(base, add(scale(f, length * t), add(scale(side, lateral + Math.sin(t * Math.PI) * twist), [0, rise * t - droop * t * t + ridge, 0])));
  for (let j = 0; j < ts.length; j++) {
    const t = ts[j], row = [];
    for (const s of (j === 0 || j === ts.length - 1 ? [0] : [-1, 0, 1])) {
      row.push(p.length / 3);
      p.push(...at(t, s * widths[j] * width / 2, s === 0 ? Math.sin(t * Math.PI) * width * .14 : 0));
      u.push(...uv(cell, .5 + s * .46, t));
      const slope = (rise - 2 * droop * t) / Math.max(length, .0001);
      n.push(...unit(add(scale(side, s * .44), [-f[0] * slope, 1, -f[2] * slope])));
    }
    rows.push(row); rimL.push(row[0]); rimR.unshift(row[row.length - 1]);
  }
  for (let j = 0; j < rows.length - 1; j++) {
    const a = rows[j], b = rows[j + 1];
    if (a.length === 1) ix.push(a[0], b[0], b[1], a[0], b[1], b[2]);
    else if (b.length === 1) ix.push(a[0], b[0], a[1], a[1], b[0], a[2]);
    else for (let k = 0; k < 2; k++) ix.push(a[k], b[k], b[k + 1], a[k], b[k + 1], a[k + 1]);
  }
  const underside = p.length / 3;
  p.push(...at(.5, 0, -width * .07)); u.push(...uv(cell, .5, .5)); n.push(0, -1, 0);
  const rim = [...rimL, ...rimR.slice(1, -1)];
  for (let i = 0; i < rim.length; i++) ix.push(underside, rim[(i + 1) % rim.length], rim[i]);
  return mesh(0, p, u, ix, n);
}

function puff(c, r, cell, stretch = [1, 1, 1], flower = true) {
  const p = [], n = [], u = [], ix = [], seg = 6;
  p.push(c[0], c[1] + r * stretch[1], c[2]); n.push(0, 1, 0); u.push(...uv(cell, .5, .95, flower));
  for (let j = 0; j < 2; j++) for (let i = 0; i < seg; i++) {
    const a = TAU * i / seg, y = j ? -.48 : .48, rad = Math.sqrt(1 - y * y);
    p.push(c[0] + Math.cos(a) * rad * r * stretch[0], c[1] + y * r * stretch[1], c[2] + Math.sin(a) * rad * r * stretch[2]);
    n.push(...unit([Math.cos(a) * rad / stretch[0], y / stretch[1], Math.sin(a) * rad / stretch[2]]));
    u.push(...uv(cell, .5 + Math.cos(a) * .43, j ? .2 : .8, flower));
  }
  p.push(c[0], c[1] - r * stretch[1], c[2]); n.push(0, -1, 0); u.push(...uv(cell, .5, .05, flower));
  for (let i = 0; i < seg; i++) {
    const a = 1 + i, b = 1 + (i + 1) % seg, d = 7 + i, e = 7 + (i + 1) % seg;
    ix.push(0, b, a, a, b, e, a, e, d, 13, d, e);
  }
  return mesh(flower ? 1 : 0, p, u, ix, n);
}

// Rounded lobed trumpet with a recessed opaque throat, not a transparent petal card.
function bell(base, dir, r, cell) {
  const axis = unit(dir), side = unit(cross([0, 1, 0], axis)), up = cross(axis, side), p = [...base], u = [...uv(cell, .5, .08, true)], ix = [];
  const seg = 10;
  for (let j = 0; j < 2; j++) for (let i = 0; i < seg; i++) {
    const a = TAU * i / seg, vertical = Math.sin(a), lip = vertical < -.5 ? 1.27 : 1;
    const radial = (j ? 1 : .58) * r * lip;
    const point = add(base, add(scale(axis, r * (j ? 1.15 + (vertical < -.5 ? .18 : 0) : .55)), add(scale(side, Math.cos(a) * radial), scale(up, vertical * radial))));
    p.push(...point); u.push(...uv(cell, .5 + Math.cos(a) * .44, j ? .86 : .23, true));
  }
  const throat = p.length / 3;
  p.push(...add(base, scale(axis, r * .56))); u.push(...uv(cell, .5, .5, true));
  for (let i = 0; i < seg; i++) {
    const a = 1 + i, b = 1 + (i + 1) % seg, c = 1 + seg + i, d = 1 + seg + (i + 1) % seg;
    ix.push(0, a, b, a, c, d, a, d, b, throat, d, c);
  }
  for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
  return mesh(1, p, u, ix);
}

function blossom(c, axis, r, cell, lobes = 4, rotation = 0, rounded = false) {
  const f = unit(axis), side = unit(cross(Math.abs(f[1]) > .95 ? [1, 0, 0] : [0, 1, 0], f)), up = cross(f, side);
  const p = [...add(c, scale(f, -r * .12)), ...add(c, scale(f, -r * .34))];
  const u = [...uv(cell, .5, .5, true), ...uv(cell, .5, .12, true)], ix = [], steps = rounded ? 5 : 3, n = lobes * steps;
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + rotation, radius = r * (rounded ? [.43, .84, 1, 1, .84][i % steps] : i % 3 === 0 ? .46 : 1);
    const curl = rounded ? r * (.06 + .12 * Math.sin(i / steps * TAU)) : 0;
    p.push(...add(c, add(scale(f, curl), add(scale(side, Math.cos(a) * radius), scale(up, Math.sin(a) * radius)))));
    u.push(...uv(cell, .5 + .44 * Math.cos(a), .5 + .44 * Math.sin(a), true));
  }
  for (let i = 0; i < n; i++) { const a = 2 + i, b = 2 + (i + 1) % n; ix.push(0, a, b, 1, b, a); }
  mesh(1, p, u, ix);
}

const SPECIES = [
  { key: 'ajuga', match: '아주가', leaf: 0, flower: 0, kind: 'ajuga' },
  { key: 'black-mondo', match: '검은맥문동', leaf: 2, flower: 1, kind: 'grass', blades: 13, bladeWidth: .034, arch: .72, tiers: 6 },
  { key: 'dwarf-mondo', match: '왜성맥문동', leaf: 1, flower: 1, kind: 'grass', blades: 15, bladeWidth: .027, arch: .67, tiers: 6 },
  { key: 'spreading-liriope', match: '좀맥문동', leaf: 4, flower: 1, kind: 'grass', blades: 12, bladeWidth: .038, arch: .82, tiers: 7 },
  { key: 'liriope', match: '맥문동', leaf: 3, flower: 2, kind: 'grass', blades: 13, bladeWidth: .047, arch: .91, tiers: 8 },
  { key: 'pachysandra', match: '일본수호초', leaf: 5, flower: 6, kind: 'pachy' },
  { key: 'yellow-epimedium', match: '노란에피메디움', leaf: 7, flower: 5, kind: 'epimedium' },
  { key: 'epimedium', match: '에피메디움', leaf: 6, flower: 4, kind: 'epimedium' },
  { key: 'lamium', match: '라미움', leaf: 8, flower: 3, kind: 'lamium' },
  { key: 'yellow-archangel', match: '노랑꽃무늬광대나물', leaf: 9, flower: 5, kind: 'lamium' },
];

function fitToCatalog(parts, row) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], p.box.min[k]); max[k] = Math.max(max[k], p.box.max[k]); }
  const size = [row.w, row.h, row.d], s = size.map((v, k) => v / (max[k] - min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - min[k]) * s[k] - (k === 1 ? 0 : size[k] / 2);
      const normal = unit(p.normals.slice(i, i + 3).map((v, k) => v / s[k]));
      for (let k = 0; k < 3; k++) p.normals[i + k] = normal[k];
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const species = SPECIES.find(s => row.name.includes(s.match));
  if (!species) throw Error(`Unrecognised nat054 species: ${row.name}`);
  const spread = row.name.includes('비대칭') || row.name.includes('넓게');
  const random = rng(`${species.key}:${row.short}:${spread ? 'spreading' : 'basic'}`);
  const first = allParts().length, H = row.h, W = row.w, D = row.d, S = Math.min(H, W, D);
  const { leaf: lc, flower: fc, kind } = species;
  const pos = (x, y, z) => [x * W, y * H, z * D];
  const count = spread ? 4 : 3;
  const phase = random() * TAU;
  const centres = Array.from({ length: count }, (_, i) => {
    const a = phase + i / count * TAU + (random() - .5) * .34;
    const radial = spread ? .20 + random() * .12 : .13 + random() * .07;
    return pos(Math.cos(a) * radial, 0, Math.sin(a) * radial);
  });
  const stemR = S * .009;
  for (let ci = 0; ci < centres.length; ci++) {
    const root = centres[ci], angle = phase + ci * 2.39996 + random() * .35;
    const height = H * (ci === 0 ? .98 : .76 + random() * .18);
    const lean = pos((random() - .5) * .12, 0, (random() - .5) * .12);
    const stemPoint = t => add(root, [lean[0] * t, height * t, lean[2] * t]);

    if (kind === 'grass') {
      // Individual arching straps keep a substantial, recognizable tuft silhouette.
      for (let j = 0; j < species.blades; j++) {
        const a = angle + j * 2.39996 + (random() - .5) * .25;
        const length = (j < 3 ? .17 : .27 + random() * .15) * Math.sqrt(W * D);
        leaf(add(root, pos(Math.cos(a) * .018, .008, Math.sin(a) * .018)), [Math.cos(a), 0, Math.sin(a)], length,
          S * species.bladeWidth * (.92 + random() * .5), H * species.arch * (1.05 + random() * .34), H * (.43 + random() * .22), lc, 'blade', S * (random() - .5) * .025);
      }
      const bottom = stemPoint(.05), top = stemPoint(.96);
      tube(bottom, top, stemR * .72, lc);
      for (let j = 0; j < species.tiers; j++) {
        const t = .48 + j / species.tiers * .44, a = angle + j * 2.39996;
        const here = stemPoint(t), r = S * (.031 + .009 * Math.sin(j / species.tiers * Math.PI));
        const flower = add(here, [Math.cos(a) * S * .040, 0, Math.sin(a) * S * .040]);
        tube(here, flower, stemR * .36, lc);
        puff(flower, r, fc, [.79, 1.08, .79]);
        if (kind === 'grass' && species.key === 'liriope' && j % 2 === 0) {
          const opposite = add(here, [-Math.cos(a) * S * .036, S * .015, -Math.sin(a) * S * .036]);
          puff(opposite, r * .83, fc, [.8, 1.05, .8]);
        }
      }
      puff(stemPoint(.99), S * .018, fc, [.7, 1.35, .7]);
    } else if (kind === 'ajuga') {
      for (let j = 0; j < 7; j++) {
        const a = angle + j / 7 * TAU;
        leaf(add(root, [0, H * .025, 0]), [Math.cos(a), 0, Math.sin(a)], Math.sqrt(W * D) * (.19 + random() * .08),
          S * (.18 + random() * .045), H * (.17 + random() * .10), H * .16, lc, 'spoon');
      }
      tube(root, stemPoint(.98), stemR, lc);
      for (let j = 0; j < 4; j++) {
        const t = .38 + j * .16;
        for (let k = 0; k < 2; k++) {
          const a = angle + j * 1.9 + k * Math.PI, here = stemPoint(t);
          const base = add(here, [Math.cos(a) * S * .025, 0, Math.sin(a) * S * .025]);
          tube(here, base, stemR * .42, lc);
          bell(base, [Math.cos(a), .40, Math.sin(a)], S * (.060 - j * .003), fc);
        }
        if (j < 3) leaf(stemPoint(t - .045), [Math.cos(angle + j * 2), 0, Math.sin(angle + j * 2)], S * .13, S * .07, H * .045, H * .02, lc, 'spoon');
      }
      puff(stemPoint(1), S * .025, fc, [.76, 1.32, .76]);
    } else if (kind === 'pachy') {
      tube(root, stemPoint(.94), stemR * 1.4, lc);
      for (let tier = 0; tier < 3; tier++) for (let j = 0; j < 4; j++) {
        const a = angle + j / 4 * TAU + tier * .63;
        const anchor = stemPoint(.08 + tier * .17);
        leaf(anchor, [Math.cos(a), 0, Math.sin(a)], Math.sqrt(W * D) * (.18 + random() * .05), S * .16,
          H * .12, H * .055, lc, 'toothed');
      }
      for (let j = 0; j < 5; j++) for (let k = 0; k < 3; k++) {
        const a = angle + k / 3 * TAU + j * .7, centre = add(stemPoint(.64 + j * .068), [Math.cos(a) * S * .031, 0, Math.sin(a) * S * .031]);
        blossom(centre, [Math.cos(a), .5, Math.sin(a)], S * .029, fc, 4, a);
      }
      puff(stemPoint(.99), S * .017, fc, [.8, 1.5, .8]);
    } else if (kind === 'epimedium') {
      tube(root, stemPoint(.9), stemR * .8, lc);
      // Trifoliate heart-shaped foliage, with a fine bronze edge in the shared atlas.
      for (let j = 0; j < 3; j++) {
        const a = angle + j / 3 * TAU, joint = add(root, pos(Math.cos(a) * .065, .18 + j * .06, Math.sin(a) * .065));
        tube(root, joint, stemR * .65, lc);
        for (let k = 0; k < 3; k++) {
          const b = a + (k - 1) * .80;
          leaf(joint, [Math.cos(b), 0, Math.sin(b)], Math.sqrt(W * D) * (.18 + random() * .045), S * .31,
            H * (.14 + random() * .05), H * .10, lc, 'heart');
        }
      }
      for (let j = 0; j < 3; j++) for (let k = 0; k < 2; k++) {
        const a = angle + j * 2.39996 + k * Math.PI, t = .56 + j * .19;
        const joint = stemPoint(t), tip = add(joint, pos(Math.cos(a) * (.08 + random() * .055), .02, Math.sin(a) * (.08 + random() * .055)));
        tube(joint, tip, stemR * .45, lc);
        blossom(tip, [Math.cos(a) * .4, 1, Math.sin(a) * .4], S * .140, fc, 4, a, true);
        puff(add(tip, [0, S * .004, 0]), S * .014, 7, [1, .55, 1]);
      }
    } else {
      // Opposite toothed leaves and little hooded flowers on the branching stems.
      for (let j = 0; j < 3; j++) {
        const a = angle + j * 2.39996, tip = add(root, pos(Math.cos(a) * .14, .64 + random() * .27, Math.sin(a) * .14));
        tube(root, tip, stemR, lc);
        for (let tier = 0; tier < 2; tier++) {
          const joint = add(root, scale(sub(tip, root), .20 + tier * .29));
          for (let k = 0; k < 2; k++) {
            const b = a + k * Math.PI + .4;
            leaf(joint, [Math.cos(b), 0, Math.sin(b)], Math.sqrt(W * D) * (.18 + random() * .06), S * .23,
              H * .13, H * .09, lc, 'toothed');
          }
        }
        for (let k = 0; k < 2; k++) {
          const base = add(root, scale(sub(tip, root), .77 + k * .20)), b = a + k * 2.8;
          bell(base, [Math.cos(b) * .58, 1, Math.sin(b) * .58], S * (.083 + random() * .014), fc);
        }
      }
    }
  }
  if (kind === 'ajuga') {
    for (let i = 1; i < centres.length; i++) {
      const a = add(centres[i - 1], [0, H * .012, 0]), b = add(centres[i], [0, H * .012, 0]);
      const joint = add(scale(add(a, b), .5), pos((random() - .5) * .04, .009, (random() - .5) * .04));
      tube(a, joint, stemR * .70, lc); tube(joint, b, stemR * .70, lc);
    }
  }
  const made = allParts().slice(first);
  fitToCatalog(made, row);
  const points = made.reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 2500) throw Error(`nat054 geometry budget: ${points} points for ${row.short}`);
  return {
    materials: [{ name: 'Opaque veined natural foliage', texture: 0 }, { name: 'Opaque softly shaded petals and pollen', texture: 1 }],
    textures: await sharedTextures(),
    bake: { strength: .26, far: H * .16 },
  };
}
