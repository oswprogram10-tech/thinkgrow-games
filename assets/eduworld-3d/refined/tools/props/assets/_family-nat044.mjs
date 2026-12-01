// 양지·암석 지피: ten species / nineteen forms, each with its own seeded habit.
// No ground pads or alpha planes. Every leaf, bud and corolla has real volume.
import { allParts, texture } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { TAU, add, mul, mix, unit, seeded, stem, leaf, oval, flower, fit, stretchY } from './_family-nat044-geometry.mjs';

const M = { stem: 0, leaf: 1, fresh: 2, dark: 3, flower: 4, alternate: 5, eye: 6, pollen: 7 };

// Palette-derived natural pigments, expressed as linear material factors. A
// stronger pigment saturation keeps greens and flowers clear in the room light.
function pigment(base, saturation = 1, value = 1) {
  const grey = base.reduce((n, v) => n + v, 0) / 3;
  const rgb = base.map(v => Math.max(0, grey + (v - grey) * saturation));
  const peak = Math.max(255, ...rgb);
  return rgb.map(v => (Math.min(1, v / peak * value)) ** 2.2).concat(1);
}

const SPECIES = [
  { key: 'phlox-stolonifera', habit: 'phlox', green: mix(P.teal, P.sage, .80), gs: 4.2, gv: .73, bloom: mix(P.lilac, P.blush, .40), bs: 3.0, bv: .96 },
  { key: 'iberis-sempervirens', habit: 'iberis', green: mix(P.teal, P.sage, .55), gs: 4.0, gv: .65, bloom: P.ivory, bs: 1, bv: 1 },
  { key: 'dianthus-deltoides', habit: 'dianthus', green: mix(P.teal, P.sage, .92), gs: 4.0, gv: .70, bloom: mix(P.blush, P.lilac, .48), bs: 4.0, bv: .97 },
  { key: 'armeria-maritima', habit: 'armeria', green: mix(P.teal, P.sage, .64), gs: 4.5, gv: .71, bloom: mix(P.blush, P.lilac, .52), bs: 3.0, bv: .96 },
  { key: 'thymus-serpyllum', habit: 'thyme', green: mix(P.sage, P.butter, .06), gs: 4.0, gv: .69, bloom: mix(P.lilac, P.blush, .24), bs: 3.8, bv: .94 },
  { key: 'thymus-praecox', habit: 'cushion', green: mix(P.teal, P.sage, .70), gs: 4.7, gv: .67, bloom: mix(P.lilac, P.blush, .28), bs: 3.8, bv: .94 },
  { key: 'saponaria-ocymoides', habit: 'saponaria', green: mix(P.teal, P.sage, .75), gs: 4.2, gv: .74, bloom: mix(P.blush, P.lilac, .48), bs: 2.9, bv: .98 },
  { key: 'sedum-oryzifolium', habit: 'rice', green: mix(P.teal, P.sage, .80), gs: 4.3, gv: .75, bloom: P.butter, bs: 3.5, bv: 1 },
  { key: 'sedum-spp', habit: 'sedum', green: mix(P.sage, P.butter, .18), gs: 4.2, gv: .78, bloom: mix(P.butter, P.brass, .12), bs: 3.7, bv: 1 },
  { key: 'sedum-acre', habit: 'acre', green: mix(P.sage, P.butter, .28), gs: 4.0, gv: .80, bloom: P.butter, bs: 4.0, bv: 1 },
];

let sharedTextures;
function maps() {
  sharedTextures ??= Promise.all([
    texture(128, (u, v) => {
      const rib = Math.exp(-(((u - .5) / .024) ** 2));
      const veins = Math.max(0, Math.cos((v * 6 - Math.abs(u - .5) * 2.8) * TAU)) ** 24;
      const grain = Math.sin(u * 173 + v * 139) * Math.sin(v * 123) * 1.2;
      const value = 235 + rib * 16 + veins * 5 + grain - Math.abs(u - .5) * 7;
      return [value, value, value];
    }, { png: true }),
    texture(128, (u, v) => {
      const x = u - .5, y = v - .5, radius = Math.hypot(x, y), a = Math.atan2(y, x);
      const vein = Math.max(0, Math.cos(a * 22 + radius * 9)) ** 20;
      const dot = Math.max(0, Math.sin(u * 127 + v * 91) * Math.cos(v * 151 - u * 79)) ** 12;
      const value = 245 + Math.min(1, radius * 2) * 8 - vein * 9 - dot * 8;
      return [value, value, value];
    }, { png: true }),
  ]);
  return sharedTextures;
}

function materials(s) {
  return [
    { name: `${s.key}: living runners and scapes`, texture: 0, color: pigment(s.green, s.gs, s.gv * .80) },
    { name: `${s.key}: veined foliage`, texture: 0, color: pigment(s.green, s.gs, s.gv) },
    { name: `${s.key}: fresh leaf tips`, texture: 0, color: pigment(s.green, s.gs * .92, Math.min(.93, s.gv * 1.10)) },
    { name: `${s.key}: shaded inner foliage`, texture: 0, color: pigment(s.green, s.gs, s.gv * .81) },
    { name: `${s.key}: petal pigment`, texture: 1, color: pigment(s.bloom, s.bs, s.bv) },
    { name: `${s.key}: petal variation`, texture: 1, color: pigment(s.bloom, s.bs * .90, s.bv) },
    { name: `${s.key}: flower eyes`, texture: 1, color: s.habit === 'iberis' || ['rice', 'sedum', 'acre'].includes(s.habit) ? pigment(P.butter, 3.1, .81) : pigment(s.bloom, s.bs * 1.10, s.bv * .59) },
    { name: `${s.key}: golden anthers`, texture: 1, color: pigment(P.butter, 3.7, .99) },
  ];
}

function clumps(random, count, wide, radius = .29) {
  const phase = random() * TAU;
  return Array.from({ length: count }, (_, i) => {
    const a = phase + i * 2.399963 + (random() - .5) * .38;
    const r = i === 0 ? .055 : radius * (.72 + random() * .35);
    const c = [Math.cos(a) * r, .008, Math.sin(a) * r];
    if (wide) { c[0] += i % 3 === 0 ? .14 : -.035; c[2] *= i % 2 ? 1.18 : .85; }
    return { c, a, i };
  });
}

function pairedLeaves(at, angle, length, width, rise, opts = {}, material = M.leaf) {
  for (const side of [-1, 1]) leaf(side < 0 && opts.fresh ? M.fresh : material, at, angle + (side < 0 ? Math.PI : 0), length, width, rise, opts);
}

function bloom(c, radius, normal, options, index = 0) {
  const n = unit(normal);
  flower(index % 5 === 0 ? M.alternate : M.flower, c, radius, n, options);
  oval(M.fresh, add(c, mul(n, -radius * .12)), [radius * .22, radius * .13, radius * .22], { sides: 5, rings: 2, normal: n });
  oval(M.eye, add(c, mul(n, radius * .15)), [radius * .16, radius * .052, radius * .16], { sides: 6, rings: 2, normal: n });
  if (options.kind !== 'iberis') oval(M.pollen, add(c, mul(n, radius * .21)), [radius * .062, radius * .045, radius * .062], { sides: 4, rings: 2, normal: n });
}

function phlox(random, wide) {
  for (const { c, a, i } of clumps(random, wide ? 7 : 6, wide, .28)) {
    for (let j = 0; j < 3; j++) leaf(j ? M.leaf : M.dark, c, a + j * TAU / 3, .19, .074, .095, { kind: 'oval', thickness: .17 });
    const end = add(c, [Math.cos(a) * .18, .07, Math.sin(a) * .18]);
    stem(M.stem, [c, mix(c, end, .5), end], .010);
    for (let j = 0; j < 3; j++) pairedLeaves(mix(c, end, .12 + j * .30), a + .95, .115 - j * .012, .055, .045, { kind: 'oval', fresh: j === 2 });
    const head = add(mix(c, end, .61), [0, .20 + random() * .055, 0]);
    stem(M.stem, [c, mix(c, head, .50), head], .007);
    pairedLeaves(mix(c, head, .48), a + .95, .105, .051, .028, { kind: 'oval' });
    for (let j = 0; j < 3; j++) {
      const b = a + j * TAU / 3, at = add(head, [Math.cos(b) * .065, j === 0 ? .03 : -.015, Math.sin(b) * .065]);
      stem(M.stem, [mix(c, head, .8), at], .004);
      bloom(at, .098 * (.94 + random() * .14), [Math.cos(b) * .20, 1, Math.sin(b) * .20], { kind: 'notch', phase: a }, i + j);
    }
  }
}

function iberis(random, wide) {
  for (const { c, a, i } of clumps(random, wide ? 7 : 6, wide, .24)) {
    for (let j = 0; j < 3; j++) leaf(j % 2 ? M.dark : M.leaf, c, a + j * TAU / 3, .24, .085, .13, { kind: 'spoon', thickness: .23 });
    const top = add(c, [Math.cos(a) * .11, .245 + random() * .055, Math.sin(a) * .11]);
    stem(M.stem, [c, mix(c, top, .6), top], .010);
    for (let j = 0; j < 4; j++) {
      const node = mix(c, top, .06 + j * .105), angle = a + j * 2.4;
      leaf(j % 4 ? M.leaf : M.fresh, node, angle, .19 - j * .008, .065, .075, { kind: 'spoon', thickness: .18 });
    }
    for (let j = 0; j < 6; j++) {
      const b = a + j * 2.399963, r = j === 0 ? 0 : .068, at = add(top, [Math.cos(b) * r, .018 - r * .20, Math.sin(b) * r]);
      if (j) stem(M.stem, [add(top, [0, -.028, 0]), at], .0035);
      bloom(at, .080, [Math.cos(b) * .10, 1, Math.sin(b) * .10], { kind: 'iberis', petals: 4, phase: b }, i + j);
    }
  }
}

function dianthus(random, wide) {
  for (const { c, a, i } of clumps(random, wide ? 7 : 6, wide, .30)) {
    for (let j = 0; j < 8; j++) {
      const b = a + j * 2.399963;
      leaf(j % 4 ? M.leaf : M.fresh, c, b, .17 + random() * .07, .021, .09 + random() * .05, { kind: 'grass', small: true, arch: .14 });
    }
    const head = add(c, [Math.cos(a) * .05, .29 + random() * .10, Math.sin(a) * .05]);
    stem(M.stem, [c, mix(c, head, .52), head], .006);
    pairedLeaves(mix(c, head, .44), a + .8, .095, .014, .038, { kind: 'lance', small: true });
    for (let j = 0; j < 3; j++) {
      const b = a + j * TAU / 3, at = add(head, [Math.cos(b) * .075, j ? -.04 : .015, Math.sin(b) * .075]);
      stem(M.stem, [mix(c, head, .71), at], .0045);
      oval(M.fresh, add(at, [0, -.022, 0]), [.018, .027, .018], { sides: 5 });
      bloom(at, .089, [Math.cos(b) * .18, 1, Math.sin(b) * .18], { kind: 'fringe', phase: b }, i + j);
    }
    if (i % 2 === 0) {
      const bud = add(mix(c, head, .78), [-.03, .015, .028]);
      stem(M.stem, [mix(c, head, .61), bud], .004);
      oval(M.alternate, bud, [.015, .023, .015], { sides: 5 });
    }
  }
}

function armeria(random, wide) {
  for (const { c, a, i } of clumps(random, wide ? 8 : 7, wide, .30)) {
    for (let j = 0; j < 11; j++) {
      const b = a + j * 2.399963;
      leaf(j % 4 ? M.leaf : M.fresh, c, b, .17 + random() * .07, .023, .12 + random() * .08, { kind: 'grass', small: true, arch: .17 });
    }
    const head = add(c, [Math.cos(a) * .055, .51 + random() * .22, Math.sin(a) * .055]), r = .089 + random() * .010;
    stem(M.stem, [c, mix(c, head, .5), head], .007, 5);
    const headStart = allParts().length;
    oval(M.alternate, head, [r, r * .95, r], { sides: 8, rings: 4 });
    flower(M.fresh, add(head, [0, -r * .60, 0]), r * .62, [0, -1, 0], { tiny: true, petals: 5, phase: a });
    for (let j = 0; j < 13; j++) {
      const y = -.22 + j / 12 * 1.18, b = a + j * 2.399963, radial = Math.sqrt(1 - y * y), n = [Math.cos(b) * radial, y, Math.sin(b) * radial];
      const at = add(head, mul(n, r));
      flower((i + j) % 5 ? M.flower : M.alternate, at, .031, n, { petals: 5, tiny: true, phase: b });
      if (j % 3 === 0) oval(M.eye, add(at, mul(n, .004)), [.0045, .003, .0045], { normal: n, sides: 4, rings: 2 });
    }
    // Compensate for the catalog's low height before fitting the whole clump.
    // The final heads read as round thrift pompons, rather than flattened discs.
    stretchY(allParts().slice(headStart), head[1], wide ? 2.05 : 1.80);
  }
}

function thyme(random, wide, cushion) {
  for (const { c, a, i } of clumps(random, wide ? 8 : 7, wide, cushion ? .27 : .31)) {
    for (const side of [-1, 1]) leaf(M.dark, c, a + Math.PI + side * .43, .20, cushion ? .10 : .085, .065, { kind: 'oval', small: true, thickness: .19 });
    const end = add(c, [Math.cos(a) * .22, cushion ? .045 : .055, Math.sin(a) * .22]);
    const middle = mix(c, end, .50); middle[1] += cushion ? .035 : .045;
    stem(M.stem, [c, middle, end], cushion ? .012 : .008);
    for (let j = 0; j < 5; j++) {
      const node = mix(c, end, .06 + j * .19), b = a + .97 + j * .91;
      pairedLeaves(node, b, cushion ? .115 : .105, cushion ? .080 : .058, .045, { kind: cushion ? 'spoon' : 'oval', thickness: .18, small: true, fresh: j === 4 });
    }
    for (let k = 0; k < 2; k++) {
      const attach = mix(c, end, k ? .85 : .25), top = add(attach, [Math.cos(a + k * 2) * .025, cushion ? .050 : .060, Math.sin(a + k * 2) * .025]);
      stem(M.stem, [attach, top], .0045);
      for (let j = 0; j < 7; j++) {
        const b = a + j * 2.399963 + k, r = j === 0 ? 0 : .062 * (.8 + random() * .4), y = .025 - r * .30;
        const at = add(top, [Math.cos(b) * r, y, Math.sin(b) * r]);
        flower((i + j) % 4 ? M.flower : M.alternate, at, cushion ? .047 : .044, [Math.cos(b) * .24, 1, Math.sin(b) * .24], { tiny: true, petals: 5, phase: b });
        if (j % 3 === 0) oval(M.eye, add(at, [0, .006, 0]), [.0045, .003, .0045], { sides: 4, rings: 2 });
      }
    }
  }
}

function saponaria(random, wide) {
  for (const { c, a, i } of clumps(random, wide ? 7 : 6, wide, .30)) {
    for (let j = 0; j < 3; j++) leaf(j ? M.leaf : M.dark, c, a + j * TAU / 3, .18, .073, .10, { kind: 'oval', thickness: .18 });
    const end = add(c, [Math.cos(a) * .18, .15 + random() * .05, Math.sin(a) * .18]);
    stem(M.stem, [c, mix(c, end, .55), end], .009);
    for (let j = 0; j < 3; j++) pairedLeaves(mix(c, end, .12 + j * .28), a + .92, .10, .048, .043, { kind: 'oval', fresh: j === 2 });
    const head = add(end, [0, .15, 0]);
    stem(M.stem, [mix(c, end, .55), head], .006);
    for (let j = 0; j < 4; j++) {
      const b = a + j * TAU / 4, at = add(head, [Math.cos(b) * .075, j === 0 ? .025 : -.012, Math.sin(b) * .075]);
      stem(M.stem, [add(head, [0, -.055, 0]), at], .0045);
      bloom(at, .103, [Math.cos(b) * .23, 1, Math.sin(b) * .23], { kind: 'round', phase: b }, i + j);
    }
  }
}

function sedum(random, wide, kind) {
  const count = kind === 'acre' ? 8 : kind === 'sedum' ? 7 : 6;
  for (const { c, a, i } of clumps(random, count + (wide ? 1 : 0), wide, kind === 'sedum' ? .30 : .28)) {
    if (kind === 'rice') for (const side of [-1, 1]) {
      const b = a + Math.PI + side * .7, n = [Math.cos(b), .15, Math.sin(b)], at = add(c, [Math.cos(b) * .075, .035, Math.sin(b) * .075]);
      oval(M.dark, at, [.040, .09, .040], { sides: 6, rings: 3, normal: n });
    }
    if (kind === 'sedum') for (const side of [-1, 1]) leaf(M.dark, c, a + Math.PI + side * .5, .21, .12, .075, { kind: 'spoon', thickness: .36, small: true });
    const head = add(c, [Math.cos(a) * .12, (kind === 'sedum' ? .25 : kind === 'acre' ? .125 : .18) + random() * .045, Math.sin(a) * .12]);
    stem(M.stem, [c, mix(c, head, .5), head], kind === 'acre' ? .009 : .012);
    const leaves = kind === 'acre' ? 9 : 8;
    for (let j = 0; j < leaves; j++) {
      const node = mix(c, head, .04 + j * (kind === 'acre' ? .09 : .075)), angle = a + j * 2.399963, mat = j % 4 ? M.leaf : M.fresh;
      if (kind === 'rice') {
        const direction = [Math.cos(angle) * .75, .44, Math.sin(angle) * .75];
        const at = add(node, mul(direction, .078));
        oval(mat, at, [.045, .090, .043], { sides: 6, rings: 4, normal: direction });
      } else {
        leaf(mat, node, angle, kind === 'acre' ? .115 : .20, kind === 'acre' ? .061 : .125, kind === 'acre' ? .060 : .070, { kind: kind === 'acre' ? 'oval' : 'spoon', thickness: kind === 'acre' ? .54 : .36, arch: .08 });
      }
    }
    for (let j = 0; j < 4; j++) {
      const b = a + j * 2.399963, r = j === 0 ? 0 : .055, at = add(head, [Math.cos(b) * r, j === 0 ? .025 : -.003, Math.sin(b) * r]);
      if (j) stem(M.stem, [mix(c, head, .76), at], .0045);
      bloom(at, kind === 'acre' ? .080 : .077, [Math.cos(b) * .20, 1, Math.sin(b) * .20], { kind: 'star', phase: b }, i + j);
    }
  }
}

export default async function make(row) {
  const spec = SPECIES.find(s => row.short.includes(s.key));
  if (!spec) throw Error(`nat044: unknown species ${row.name} (${row.short})`);
  const wide = /넓게|비대칭/.test(row.name), random = seeded(`${spec.key}|${wide ? 'spread' : 'compact'}|${row.short}`);
  const start = allParts().length;
  switch (spec.habit) {
    case 'phlox': phlox(random, wide); break;
    case 'iberis': iberis(random, wide); break;
    case 'dianthus': dianthus(random, wide); break;
    case 'armeria': armeria(random, wide); break;
    case 'thyme': thyme(random, wide, false); break;
    case 'cushion': thyme(random, wide, true); break;
    case 'saponaria': saponaria(random, wide); break;
    default: sedum(random, wide, spec.habit);
  }
  const parts = allParts().slice(start), points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 3000) throw Error(`nat044: ${row.short} exceeds 3000 points (${points})`);
  fit(parts, row);
  return { materials: materials(spec), textures: await maps(), bake: { rays: 24, strength: .25, far: Math.max(.012, row.h * .13) } };
}
