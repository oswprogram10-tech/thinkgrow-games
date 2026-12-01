// 구근·덩이뿌리: ten species, nineteen catalog forms, one deterministic maker.
// Geometry stays opaque and matte; two identical 128px maps serve the family.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { TAU, add, mul, mix, unit, seeded, frame, oval, stem, blade, petal, starlet, bell, stretch, fitToCatalog } from './_family-nat040-geometry.mjs';

const M = { stem: 0, leaf: 1, fresh: 2, flower: 3, alternate: 4, pollen: 5, throat: 6, ivory: 7 };
// Keep the shared palette's hue, restoring natural pigment chroma before
// converting sRGB pigments to the linear factors expected by the game loader.
function pigment(c, saturation = 1, value = 1) {
  const grey = (c[0] + c[1] + c[2]) / 3;
  const rgb = c.map(v => Math.max(0, grey + (v - grey) * saturation));
  const top = Math.max(255, ...rgb);
  return rgb.map(v => Math.min(1, v / top * value) ** 2.2).concat(1);
}

const SPECIES = [
  { key: 'tulip', match: '튤립', green: mix(P.teal, P.sage, .72), gs: 3.5, gv: .80, flower: P.blush, fs: 2.5, fv: .95 },
  { key: 'narcissus', match: '수선화', green: mix(P.teal, P.sage, .88), gs: 3.4, gv: .75, flower: P.ivory, fs: 1.15, fv: 1 },
  { key: 'hyacinth', match: '히아신스', green: mix(P.teal, P.sage, .63), gs: 3.8, gv: .74, flower: P.lilac, fs: 2.8, fv: .96 },
  { key: 'crocus', match: '크로커스', green: P.sage, gs: 4.0, gv: .73, flower: mix(P.lilac, P.sky, .25), fs: 4.0, fv: .97 },
  { key: 'muscari', match: '무스카리', green: mix(P.teal, P.sage, .48), gs: 3.7, gv: .77, flower: mix(P.navy, P.lilac, .35), fs: 3.5, fv: .96 },
  { key: 'allium', match: '알리움', green: mix(P.teal, P.sage, .84), gs: 3.4, gv: .77, flower: mix(P.lilac, P.blush, .18), fs: 3.9, fv: .96 },
  { key: 'snowdrop', match: '스노드롭', green: mix(P.teal, P.sage, .52), gs: 3.7, gv: .71, flower: P.ivory, fs: 1.0, fv: 1 },
  { key: 'scilla', match: '시베리아무릇', green: mix(P.teal, P.sage, .92), gs: 3.6, gv: .75, flower: mix(P.sky, P.lilac, .25), fs: 4.1, fv: .94 },
  { key: 'chionodoxa', match: '키오노독사', green: mix(P.teal, P.sage, .69), gs: 3.8, gv: .76, flower: mix(P.sky, P.lilac, .4), fs: 4.4, fv: .98 },
  { key: 'fritillaria', match: '왕관패모', green: mix(P.teal, P.sage, .93), gs: 3.2, gv: .81, flower: mix(P.peach, P.butter, .15), fs: 2.8, fv: .98 },
];

let cachedMaps;
function maps() {
  cachedMaps ??= Promise.all([
    texture(128, (u, v) => {
      const midrib = Math.exp(-(((u - .5) / .019) ** 2));
      const veins = Math.exp(-((Math.sin((v * 6 - Math.abs(u - .5) * 2.5) * Math.PI) / .15) ** 2));
      const grain = Math.sin(u * 187 + v * 233) * Math.sin(v * 159) * 1.3;
      const value = 235 + midrib * 13 + veins * 4 - Math.abs(u - .5) * 8 + grain;
      return [value, value, value];
    }),
    texture(128, (u, v) => {
      const striae = Math.sin((u - .5) * (25 + 16 * v)) ** 12;
      const dots = Math.max(0, Math.sin(u * 113 + v * 69) * Math.sin(v * 121 - u * 93)) ** 12;
      const value = 239 + Math.sin(v * Math.PI) * 10 - striae * 6 - dots * 4;
      return [value, value, value];
    }),
  ]);
  return cachedMaps;
}

function materials(s) {
  const yellow = pigment(P.butter, 3.9, 1);
  return [
    { name: `${s.key}: living stalks`, color: pigment(s.green, s.gs, s.gv * .86), texture: 0 },
    { name: `${s.key}: ribbed mature leaves`, color: pigment(s.green, s.gs, s.gv), texture: 0 },
    { name: `${s.key}: fresh leaf folds`, color: pigment(s.green, s.gs * .95, s.gv * 1.10), texture: 0 },
    { name: `${s.key}: coloured tepals`, color: pigment(s.flower, s.fs, s.fv), texture: 1 },
    { name: `${s.key}: petal variation`, color: pigment(s.flower, s.fs * .85, Math.min(1, s.fv * 1.045)), texture: 1 },
    { name: `${s.key}: golden pollen`, color: yellow, texture: 1 },
    { name: `${s.key}: flower throat`, color: s.key === 'narcissus' ? pigment(P.butter, 4.2, .81) : pigment(s.flower, s.fs * 1.10, s.fv * .76), texture: 1 },
    { name: `${s.key}: ivory markings`, color: pigment(P.ivory, 1.0, 1), texture: 1 },
  ];
}

function layout(random, wide, count, kind) {
  const phase = random() * TAU;
  return Array.from({ length: count + (wide ? 1 : 0) }, (_, i) => {
    const a = phase + i * 2.399963 + (random() - .5) * .24;
    const spread = kind === 'spire' ? .20 : kind === 'low' ? .25 : .29;
    const r = spread * (.82 + random() * .28), lean = wide ? .10 : .045;
    const root = [(random() - .5) * .11 + (wide && i % 2 ? .10 : -.025), 0, (random() - .5) * .12];
    const top = [Math.cos(a) * r + root[0] * .4, i === 0 ? .84 : .63 + random() * .16, Math.sin(a) * r];
    if (wide) { top[0] += i % 2 ? lean : -lean * .5; top[2] *= .86 + random() * .3; }
    return { root, top, angle: a, index: i };
  });
}

function foliage(random, count, { kind = 'strap', width = .085, reach = .48, rise = .36, arch = .16, centre = [0, .012, 0], phase = 0, stripe = false } = {}) {
  for (let i = 0; i < count; i++) {
    const a = phase + i * 2.399963 + (random() - .5) * .25;
    const r = reach * (.78 + random() * .25), lift = rise * (.69 + random() * .38);
    const root = add(centre, [Math.cos(a) * .027, .002 * (i % 3), Math.sin(a) * .027]);
    const tip = add(centre, [Math.cos(a) * r, lift, Math.sin(a) * r]);
    const leaf = blade(i % 4 ? M.leaf : M.fresh, root, tip, width * (.82 + random() * .27), { kind, arch: arch + (i % 3) * .015 });
    if (stripe) {
      const ridge = [root, ...[2, 6, 10, 14].map(v => leaf.positions.slice(v * 3, v * 3 + 3)), tip].map(p => add(p, [0, .0015, 0]));
      stem(ridge, .00145, M.ivory, 3);
    }
  }
}

function pollen(c, normal, radius, count = 3) {
  const { n, x, z } = frame(normal);
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count, offset = add(mul(x, Math.cos(a) * radius * .34), mul(z, Math.sin(a) * radius * .34));
    const b = add(c, add(offset, mul(n, radius * .42)));
    stem([add(c, offset), b], radius * .055, M.pollen, 4);
    oval(M.pollen, b, [radius * .11, radius * .16, radius * .095], 5, 2, n);
  }
}

function cup(c, normal, radius, height, { crocus = false, phase = 0 } = {}) {
  const { n, x, z } = frame(normal);
  oval(M.fresh, add(c, mul(n, -.012)), [radius * .30, .025, radius * .30], 6);
  for (let i = 0; i < 6; i++) {
    const a = phase + TAU * i / 6, radial = add(mul(x, Math.cos(a)), mul(z, Math.sin(a)));
    const outer = i % 2 === 0, r = radius * (outer ? 1 : .88), h = height * (outer ? .88 : 1);
    const base = add(c, mul(radial, radius * .10));
    const tip = add(c, add(mul(radial, r), mul(n, h)));
    petal(outer ? M.flower : M.alternate, base, tip, radius * (crocus ? 1.10 : 1.16), { normal: add(mul(radial, -.6), mul(n, .65)), arch: .055 });
  }
  oval(M.throat, add(c, mul(n, .026)), [radius * .25, .018, radius * .25], 6);
  pollen(add(c, mul(n, crocus ? height * .38 : .025)), n, radius * .75, crocus ? 3 : 4);
}

function openFlower(c, normal, radius, { pointed = false, eye = false, phase = 0, daffodil = false } = {}) {
  const { n, x, z } = frame(normal);
  oval(M.fresh, add(c, mul(n, -.014)), [radius * .27, radius * .13, radius * .27], 5, 2, n);
  for (let i = 0; i < 6; i++) {
    const a = phase + TAU * i / 6, radial = add(mul(x, Math.cos(a)), mul(z, Math.sin(a)));
    petal(i % 3 ? M.flower : M.alternate, add(c, mul(radial, radius * .05)), add(c, add(mul(radial, radius), mul(n, radius * (pointed ? .18 : .09)))), radius * (pointed ? .61 : .79), { normal: n, arch: .055, pointed });
  }
  if (daffodil) {
    // A proper projecting trumpet: cream perianth, golden corona and recess.
    bell(M.pollen, M.throat, add(c, mul(n, -.006)), n, radius * .31, radius * .59, { sides: 8, flare: .35 });
    pollen(add(c, mul(n, radius * .46)), n, radius * .15, 3);
  } else {
    if (eye) starlet(M.ivory, add(c, mul(n, .025)), radius * .37, n, 6, .53, phase);
    oval(M.pollen, add(c, mul(n, eye ? .037 : .013)), [radius * .14, radius * .10, radius * .14], 6, 2, n);
    if (pointed) pollen(add(c, mul(n, .012)), n, radius * .25, 3);
  }
}

function tulips(random, wide) {
  foliage(random, wide ? 15 : 12, { width: .125, rise: .48, reach: .49, arch: .15 });
  for (const s of layout(random, wide, 4, 'cup')) {
    const c = [s.top[0], s.top[1] - .15, s.top[2]], n = unit([Math.cos(s.angle) * .17, 1, Math.sin(s.angle) * .17]);
    stem([s.root, mix(s.root, c, .50), c], .010);
    cup(c, n, .16 * (.90 + random() * .16), .24, { phase: s.angle });
  }
}

function narcissus(random, wide) {
  foliage(random, wide ? 17 : 13, { kind: 'strap', width: .055, rise: .55, reach: .46, arch: .14 });
  for (const s of layout(random, wide, 4, 'open')) {
    const c = s.top, elbow = add(c, [-Math.cos(s.angle) * .045, .015, -Math.sin(s.angle) * .045]);
    const n = unit([Math.cos(s.angle) * .62, .60, Math.sin(s.angle) * .62]);
    stem([s.root, mix(s.root, elbow, .6), elbow, c], .009);
    blade(M.fresh, add(elbow, [0, -.09, 0]), add(elbow, [.035, .045, -.01]), .026, { kind: 'lance', arch: .02 });
    openFlower(c, n, .17, { daffodil: true, phase: s.angle });
  }
}

function hyacinths(random, wide) {
  foliage(random, wide ? 13 : 10, { width: .10, rise: .37, reach: .43, arch: .23 });
  for (const s of layout(random, wide, 3, 'spire')) {
    const height = s.top[1] + .13, top = [s.top[0], height, s.top[2]], base = s.root;
    stem([base, mix(base, top, .55), top], .014);
    const levels = wide ? 5 : 6;
    for (let j = 0; j < levels; j++) for (let k = 0; k < 3; k++) {
      const t = .48 + j * .43 / (levels - 1), a = s.angle + j * .78 + k * TAU / 3;
      const centre = mix(base, top, t), radius = .062 * (1 - .36 * j / levels);
      const offset = [Math.cos(a) * .045, -.01, Math.sin(a) * .045];
      const at = add(centre, offset), n = unit([Math.cos(a), -.35, Math.sin(a)]);
      bell((j + k) % 4 ? M.flower : M.alternate, M.throat, add(at, mul(n, -.035)), n, radius, .110, { small: true, sides: 6 });
    }
    oval(M.alternate, add(top, [0, -.025, 0]), [.035, .046, .035], 6);
  }
}

function crocuses(random, wide) {
  foliage(random, wide ? 17 : 14, { kind: 'grass', width: .025, rise: .35, reach: .43, arch: .12, stripe: true });
  for (const s of layout(random, wide, 4, 'low')) {
    const c = [s.top[0], .11 + s.top[1] * .15, s.top[2]], n = unit([Math.cos(s.angle) * .18, 1, Math.sin(s.angle) * .18]);
    stem([s.root, c], .011, M.fresh);
    cup(c, n, .24, .25, { crocus: true, phase: s.angle });
  }
}

function muscari(random, wide) {
  foliage(random, wide ? 15 : 12, { kind: 'grass', width: .044, rise: .43, reach: .44, arch: .24 });
  for (const s of layout(random, wide, 3, 'spire')) {
    const top = [s.top[0] * .82, s.top[1] + .13, s.top[2] * .82];
    stem([s.root, mix(s.root, top, .7), top], .010);
    for (let j = 0; j < 5; j++) {
      const count = [7, 6, 5, 4, 3][j], t = .57 + j * .085, r = .061 * (1 - j * .11);
      for (let i = 0; i < count; i++) {
        const a = s.angle + i * TAU / count + j * .47, c = add(mix(s.root, top, t), [Math.cos(a) * r, 0, Math.sin(a) * r]);
        oval(j === 4 || (i + j) % 7 === 0 ? M.alternate : M.flower, c, [.034 - j * .003, .039 - j * .003, .034 - j * .003], 5);
        if (j === 0 && i % 2 === 0) starlet(M.throat, add(c, [Math.cos(a) * .014, -.025, Math.sin(a) * .014]), .012, [Math.cos(a) * .4, -1, Math.sin(a) * .4], 5, .8);
      }
    }
    oval(M.alternate, add(top, [0, -.007, 0]), [.023, .035, .023], 5);
  }
}

function alliums(random, wide) {
  foliage(random, wide ? 14 : 11, { width: .095, rise: .56, reach: .53, arch: .13 });
  for (const s of layout(random, wide, 3, 'globe')) {
    const c = [s.top[0], s.top[1], s.top[2]], radius = .126 * (.93 + random() * .13);
    stem([s.root, mix(s.root, c, .52), c], .012);
    const headStart = allParts().length;
    oval(M.alternate, c, [radius * .67, radius * .67, radius * .67], 8, 4);
    for (let i = 0; i < 34; i++) {
      const y = 1 - 2 * (i + .5) / 34, a = i * 2.399963 + s.angle, r = Math.sqrt(1 - y * y), n = [Math.cos(a) * r, y, Math.sin(a) * r];
      const p = add(c, mul(n, radius));
      starlet(i % 3 ? M.flower : M.alternate, p, radius * .34, n, 6, .64, a);
    }
    // Compensate for this catalog's exceptionally broad, low bounding box;
    // the flowers remain spherical after the final whole-plant fit.
    stretch(allParts().slice(headStart), c, [1, 1.55, 1]);
    oval(M.fresh, add(c, [0, -radius * .87 * 1.55, 0]), [.029, .020, .029], 5, 2);
  }
}

function snowdrops(random, wide) {
  foliage(random, wide ? 13 : 10, { width: .064, rise: .63, reach: .43, arch: .15 });
  for (const s of layout(random, wide, 4, 'low')) {
    const top = [s.top[0], s.top[1] + .13, s.top[2]], hook = add(top, [Math.cos(s.angle) * .073, -.025, Math.sin(s.angle) * .073]);
    const attach = add(hook, [Math.cos(s.angle) * .025, -.075, Math.sin(s.angle) * .025]);
    stem([s.root, mix(s.root, top, .65), top, hook, attach], .009);
    blade(M.fresh, add(top, [0, -.07, 0]), add(top, [-Math.cos(s.angle) * .10, .025, -Math.sin(s.angle) * .10]), .026, { kind: 'lance', arch: .03 });
    oval(M.fresh, attach, [.038, .046, .038], 6);
    const n = unit([Math.cos(s.angle) * .12, -1, Math.sin(s.angle) * .12]), { x, z } = frame(n);
    // Three long outer tepals and three shorter, green-tipped inner tepals.
    for (let i = 0; i < 3; i++) {
      const a = s.angle + i * TAU / 3, radial = add(mul(x, Math.cos(a)), mul(z, Math.sin(a)));
      const white = petal(M.flower, attach, add(attach, add(mul(n, .41), mul(radial, .16))), .19, { normal: add(mul(radial, -1), mul(n, .1)), arch: .10 });
      // A soft stylised normal keeps the downward-facing ivory petals white
      // under the room's overhead light, while retaining their curved shape.
      for (let v = 0; v < white.normals.length; v += 3) {
        const q = white.normals.slice(v, v + 3);
        q[1] = Math.max(.32, q[1] * .6 + .35);
        const soft = unit(q);
        for (let k = 0; k < 3; k++) white.normals[v + k] = soft[k];
      }
      const inner = add(attach, add(mul(n, .22), mul(radial, .048)));
      petal(M.ivory, attach, inner, .072, { normal: radial, arch: .04 });
      petal(M.leaf, mix(attach, inner, .74), inner, .035, { normal: radial, arch: .025 });
    }
  }
}

function blueStars(random, wide, scilla) {
  foliage(random, wide ? 14 : 11, { width: scilla ? .074 : .095, rise: scilla ? .61 : .49, reach: .46, arch: scilla ? .18 : .21 });
  for (const s of layout(random, wide, scilla ? 4 : 4, 'low')) {
    const facing = s.index % 3 === 1 ? -.55 : .7;
    const c = [s.top[0], s.top[1], s.top[2]], n = unit([Math.cos(s.angle) * .28, .68, Math.sin(s.angle) * .22 + facing]);
    const shoulder = add(c, [-Math.cos(s.angle) * .04, scilla ? .035 : -.035, -Math.sin(s.angle) * .04]);
    stem([s.root, mix(s.root, shoulder, .62), shoulder, c], .010);
    openFlower(c, n, scilla ? .215 : .225, { pointed: scilla, eye: !scilla, phase: s.angle });
    if (s.index === 1) {
      const b = mix(s.root, shoulder, .78), bud = add(b, [-.06, .09, .025]);
      stem([b, bud], .005);
      oval(M.alternate, bud, [.026, .052, .026], 6);
      oval(M.fresh, add(bud, [0, -.035, 0]), [.022, .015, .022], 5, 2);
    }
  }
}

function fritillaria(random) {
  const stalks = [{ root: [-.11, 0, .035], crown: [-.20, .75, .04] }, { root: [.11, 0, -.035], crown: [.20, .69, -.08] }];
  for (let j = 0; j < stalks.length; j++) {
    const { root, crown } = stalks[j], top = add(crown, [0, .025, 0]);
    stem([root, mix(root, top, .52), top], .017);
    for (let level = 0; level < 3; level++) {
      const at = mix(root, crown, .17 + level * .14);
      foliage(random, level === 0 ? 5 : 4, { centre: at, phase: level * .75 + j, kind: 'lance', width: .095 - level * .009, rise: .07 + level * .025, reach: .29 - level * .035, arch: .09 });
    }
    for (let i = 0; i < 5; i++) {
      const a = i * TAU / 5 + j * .65, at = add(crown, [Math.cos(a) * .096, -.014, Math.sin(a) * .096]);
      stem([crown, at], .006);
      bell(i % 3 ? M.flower : M.alternate, M.throat, at, [Math.cos(a) * .20, -1, Math.sin(a) * .20], .059, .16, { sides: 8, flare: .3 });
    }
    for (let i = 0; i < 7; i++) {
      const a = i * 2.399963 + j, at = add(crown, [0, .025, 0]);
      blade(i % 3 ? M.leaf : M.fresh, at, add(at, [Math.cos(a) * .12, .19 + random() * .06, Math.sin(a) * .12]), .047, { kind: 'lance', arch: .03 });
    }
  }
}

export default async function make(row) {
  const s = SPECIES.find(s => row.name.includes(s.match));
  if (!s) throw new Error(`nat040: unknown bulb plant ${row.name} (${row.short})`);
  const wide = row.name.includes('비대칭'), random = seeded(`${s.key}|${wide ? 'spread' : 'base'}|${row.short}`), start = allParts().length;
  switch (s.key) {
    case 'tulip': tulips(random, wide); break;
    case 'narcissus': narcissus(random, wide); break;
    case 'hyacinth': hyacinths(random, wide); break;
    case 'crocus': crocuses(random, wide); break;
    case 'muscari': muscari(random, wide); break;
    case 'allium': alliums(random, wide); break;
    case 'snowdrop': snowdrops(random, wide); break;
    case 'scilla': blueStars(random, wide, true); break;
    case 'chionodoxa': blueStars(random, wide, false); break;
    case 'fritillaria': fritillaria(random); break;
  }
  const parts = allParts().slice(start), points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 2500) throw new Error(`nat040: ${row.short} exceeds point budget (${points})`);
  fitToCatalog(parts, row);
  return { materials: materials(s), textures: await maps(), bake: { rays: 32, strength: .32, far: Math.max(.018, Math.min(.09, row.h * .14)) } };
}
