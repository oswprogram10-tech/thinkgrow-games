// Korean wildflowers: eleven botanical habits, two opaque atlases, no ground meshes.
// All colours are botanical tints of the shared style palette. Geometry is closed,
// including the undersides of leaves and petals, so the planting reads from both sides.
import { allParts, texture, noise } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';

const TAU = Math.PI * 2;
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, s) => a.map(v => v * s);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => mul(a, 1 / (Math.hypot(...a) || 1));
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const tint = (c, r, g, b) => c.map((v, i) => v * [r, g, b][i]);
const at = (a, b, t) => mix(a, b, t);
const radial = (a, r, y = 0) => [Math.cos(a) * r, y, Math.sin(a) * r];

const LEAVES = [
  tint(PALETTE.sage, .51, .74, .37), // 기린초: warm, fleshy green
  tint(PALETTE.sage, .32, .63, .39), // 섬기린초: deeper evergreen rosettes
  tint(PALETTE.teal, .40, .65, .36), // 바위취: forest green, silver venation
  tint(PALETTE.sage, .38, .73, .30), // 동의나물: fresh kidney leaves
  tint(PALETTE.sage, .40, .67, .39), // 터리풀
  tint(PALETTE.teal, .49, .70, .39), // 오이풀
  tint(PALETTE.sage, .37, .71, .34), // 숫잔대
  tint(PALETTE.sage, .48, .72, .37), // 금꿩의다리
  tint(PALETTE.teal, .42, .66, .37), // 투구꽃
  tint(PALETTE.sage, .58, .70, .48), // 왜솜다리: warm green beneath woolly bracts
  tint(PALETTE.sage, .37, .68, .34), // 제비동자꽃
  tint(PALETTE.sage, .55, .77, .40),
  tint(PALETTE.sage, .41, .64, .36),
  tint(PALETTE.sage, .46, .70, .37),
  tint(PALETTE.clay, .63, .42, .44), // creeping saxifrage stolons
  tint(PALETTE.sage, .43, .63, .35), // stems
];
const PETALS = [
  tint(PALETTE.butter, 1.065, .97, .27),
  tint(PALETTE.butter, 1.065, 1.02, .42),
  PALETTE.ivory,
  tint(PALETTE.blush, 1.04, .79, .99),
  tint(PALETTE.blush, 1.02, .68, .91),
  tint(PALETTE.blush, .53, .25, .39),
  tint(PALETTE.lilac, .53, .52, .96),
  tint(PALETTE.lilac, .68, .65, 1.04),
  tint(PALETTE.lilac, .80, .53, .86),
  tint(PALETTE.sky, .43, .38, .83),
  tint(PALETTE.sky, .53, .48, .96),
  mix(PALETTE.ivory, PALETTE.butter, .16),
  tint(PALETTE.blush, 1.02, .67, .83),
  tint(PALETTE.blush, 1.04, .76, .91),
  tint(PALETTE.brass, 1.05, .80, .36),
  tint(PALETTE.butter, 1.05, .86, .27),
];

// The same two 128px images are embedded in every member of the family.
// Geometry supplies the silhouette; the atlases contain RGB only, never cutouts.
let sharedTextures;
async function atlases() {
  sharedTextures ??= Promise.all([0, 1].map(material => texture(128, (u, v) => {
    const x = u * 4, y = v * 4, tile = Math.floor(y) * 4 + Math.floor(x);
    const a = x % 1, b = y % 1, base = (material ? PETALS : LEAVES)[tile];
    const grain = noise(a, b, 16, 35 + tile) - .5;
    if (!material) {
      const midrib = Math.exp(-Math.pow((a - .5) / .023, 2));
      const side = Math.abs(a - .5), slope = (b * 5.5 - side * 3.7) % 1;
      const vein = side > .06 && side < .45 && Math.abs(slope - .5) < .035 ? 1 : 0;
      const silver = tile === 2 ? .32 : .075;
      const k = .89 + .10 * Math.sin(b * Math.PI) + grain * .045;
      return base.map((c, i) => c * k + (midrib + vein * .7) * silver * PALETTE.sage[i]);
    }
    const rib = Math.cos((a - .5) * 24 + b * 3) * .018;
    const dot = noise(a, b, 13, 91) > .79 && b < .55 ? -.13 : 0;
    const white = tile === 2 || tile === 11;
    const k = white ? 1.08 + rib + grain * .02 : .89 + .10 * b + rib + grain * .035 + dot;
    return base.map(c => c * k);
  }, { png: true })));
  return sharedTextures;
}

function hash(s) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return h >>> 0;
}
function random(seed) {
  let s = seed;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t ^= t + Math.imul(t ^ t >>> 7, 61 | t); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
function uv(tile, u, v) {
  return [(tile % 4 + .065 + .87 * Math.max(0, Math.min(1, u))) / 4,
    (Math.floor(tile / 4) + .065 + .87 * Math.max(0, Math.min(1, v))) / 4];
}
function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}
function mesh(material, P, U, I) {
  const N = Array(P.length).fill(0);
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, c] = I.slice(i, i + 3).map(v => v * 3);
    const n = cross(sub(P.slice(b, b + 3), P.slice(a, a + 3)), sub(P.slice(c, c + 3), P.slice(a, a + 3)));
    for (const j of [a, b, c]) for (let k = 0; k < 3; k++) N[j + k] += n[k];
  }
  for (let i = 0; i < N.length; i += 3) N.splice(i, 3, ...unit(N.slice(i, i + 3)));
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: bounds(P) });
}

function tube(points, r, { tile = 15, tip = .62, seg = 5 } = {}) {
  const P = [], U = [], I = [];
  for (let j = 0; j < points.length; j++) {
    const d = unit(sub(points[Math.min(j + 1, points.length - 1)], points[Math.max(0, j - 1)]));
    const u = unit(cross(d, Math.abs(d[2]) < .9 ? [0, 0, 1] : [1, 0, 0])), v = cross(d, u);
    const radius = r * (1 - (1 - tip) * j / (points.length - 1));
    for (let k = 0; k < seg; k++) {
      const a = TAU * k / seg;
      P.push(...add(points[j], add(mul(u, radius * Math.cos(a)), mul(v, radius * Math.sin(a)))));
      U.push(...uv(tile, k / seg, j / (points.length - 1)));
    }
  }
  for (let j = 0; j < points.length - 1; j++) for (let k = 0; k < seg; k++) {
    const a = j * seg + k, b = j * seg + (k + 1) % seg, c = b + seg, d = a + seg;
    I.push(a, b, c, a, c, d);
  }
  for (const end of [0, 1]) {
    const offset = end ? (points.length - 1) * seg : 0, center = P.length / 3;
    P.push(...points[end ? points.length - 1 : 0]); U.push(...uv(tile, .5, end));
    for (let k = 0; k < seg; k++) I.push(...(end ? [center, offset + k, offset + (k + 1) % seg] : [center, offset + (k + 1) % seg, offset + k]));
  }
  mesh(0, P, U, I);
}

const OUTLINES = {
  lance: [[0, 0], [.31, .17], [.5, .43], [.34, .72], [0, 1], [-.34, .72], [-.5, .43], [-.31, .17]],
  spoon: [[0, 0], [.27, .15], [.47, .43], [.49, .71], [.31, .94], [0, 1], [-.31, .94], [-.49, .71], [-.47, .43], [-.27, .15]],
  kidney: [[0, .13], [.25, 0], [.45, .16], [.52, .43], [.43, .72], [.22, .94], [0, 1], [-.22, .94], [-.43, .72], [-.52, .43], [-.45, .16], [-.25, 0]],
  oval: [[0, 0], [.3, .13], [.48, .34], [.46, .62], [.30, .85], [0, 1], [-.30, .85], [-.46, .62], [-.48, .34], [-.3, .13]],
  serrate: [[0, 0], [.3, .12], [.23, .22], [.49, .35], [.36, .45], [.5, .60], [.34, .68], [.31, .83], [0, 1], [-.31, .83], [-.34, .68], [-.5, .60], [-.36, .45], [-.49, .35], [-.23, .22], [-.3, .12]],
  palmate: [[0, 0], [.33, .08], [.22, .27], [.55, .42], [.28, .47], [.40, .75], [.16, .65], [0, 1], [-.16, .65], [-.40, .75], [-.28, .47], [-.55, .42], [-.22, .27], [-.33, .08]],
  fan: [[0, 0], [.35, .23], [.5, .55], [.32, .72], [.28, .93], [.1, .85], [0, 1], [-.1, .85], [-.28, .93], [-.32, .72], [-.5, .55], [-.35, .23]],
};

// A softly inflated, closed outline: one continuous rim and two convex faces.
function pillow(material, origin, u, v, outline, width, length, tile, depth = .06, bend = .03) {
  const n = unit(cross(u, v)), P = [], U = [], I = [];
  const place = (x, y, z) => add(origin, add(mul(u, x * width), add(mul(v, y * length), mul(n, z))));
  for (const [x, y] of outline) {
    P.push(...place(x, y, Math.sin(Math.PI * y) * bend * length)); U.push(...uv(tile, x + .5, y));
  }
  const count = outline.length;
  P.push(...place(0, .5, depth * width + bend * length), ...place(0, .5, -.45 * depth * width + bend * length));
  U.push(...uv(tile, .5, .5), ...uv(tile, .5, .5));
  for (let k = 0; k < count; k++) {
    // The outlines travel counterclockwise in the local u/v frame.
    I.push(count, k, (k + 1) % count, count + 1, (k + 1) % count, k);
  }
  mesh(material, P, U, I);
}
function leaf(base, direction, length, width, tile, kind = 'lance') {
  const v = unit(direction), u = unit(cross([0, 1, 0], v));
  // u x v points down for this basis; reverse u to keep the ridged face upward.
  pillow(0, base, mul(u, -1), v, OUTLINES[kind], width, length, tile, kind === 'spoon' ? .17 : .10, .035);
}

function ball(material, center, radii, tile, seg = 6, rings = 3) {
  const P = [], U = [], I = [];
  P.push(...add(center, [0, -radii[1], 0])); U.push(...uv(tile, .5, 0));
  for (let j = 0; j < rings; j++) {
    const lat = -Math.PI / 2 + Math.PI * (j + 1) / (rings + 1);
    for (let k = 0; k < seg; k++) {
      const a = TAU * k / seg;
      P.push(...add(center, [Math.cos(a) * Math.cos(lat) * radii[0], Math.sin(lat) * radii[1], Math.sin(a) * Math.cos(lat) * radii[2]]));
      U.push(...uv(tile, k / seg, (j + 1) / (rings + 1)));
    }
  }
  const top = P.length / 3; P.push(...add(center, [0, radii[1], 0])); U.push(...uv(tile, .5, 1));
  for (let k = 0; k < seg; k++) {
    I.push(0, 1 + k, 1 + (k + 1) % seg);
    I.push(top, 1 + (rings - 1) * seg + (k + 1) % seg, 1 + (rings - 1) * seg + k);
  }
  for (let j = 0; j < rings - 1; j++) for (let k = 0; k < seg; k++) {
    const a = 1 + j * seg + k, b = 1 + j * seg + (k + 1) % seg;
    I.push(a, a + seg, b + seg, a, b + seg, b);
  }
  mesh(material, P, U, I);
}

function flower(center, radius, tile, petals = 5, { notch = false, normal = [0, .90, .43], core = true } = {}) {
  const n = unit(normal), u = unit(cross([0, 0, 1], n)), v = cross(n, u), outline = [];
  for (let i = 0; i < petals; i++) {
    const a = TAU * i / petals;
    const profile = notch ? [[-.5, .24], [-.33, .72], [-.21, .99], [-.08, 1], [0, .80], [.08, 1], [.21, .99], [.33, .72]]
      : [[-.5, .30], [-.28, .87], [0, 1], [.28, .87]];
    for (const [angle, r] of profile) outline.push([Math.cos(a + angle * TAU / petals) * r * .5, .5 + Math.sin(a + angle * TAU / petals) * r * .5]);
  }
  const origin = sub(center, mul(v, radius));
  pillow(1, origin, u, v, outline, radius * 2, radius * 2, tile, .065, .025);
  if (core) ball(1, add(center, mul(n, radius * .13)), [radius * .20, radius * .17, radius * .20], 15, 6, 2);
}

function roundedCorolla(center, radius, tile, count, { alpine = false, normal = [0, .90, .43] } = {}) {
  const n = unit(normal), u = unit(cross([0, 0, 1], n)), v = cross(n, u);
  for (let i = 0; i < count; i++) {
    const a = TAU * i / count, outward = add(mul(u, Math.cos(a)), mul(v, Math.sin(a)));
    const direction = unit(add(outward, mul(n, alpine ? .08 : .24)));
    const origin = add(center, mul(outward, radius * .12));
    pillow(1, origin, unit(cross(direction, n)), direction,
      alpine ? OUTLINES.lance : OUTLINES.spoon,
      radius * (alpine ? .60 : .98), radius * 1.13, tile, alpine ? .13 : .18, .07);
  }
  if (!alpine) {
    const pollen = add(center, mul(n, radius * .14));
    ball(1, pollen, [radius * .28, radius * .19, radius * .28], 15, 8, 2);
    for (let i = 0; i < 3; i++) {
      const a = TAU * i / 3;
      const p = add(pollen, add(mul(n, radius * .14), mul(add(mul(u, Math.cos(a)), mul(v, Math.sin(a))), radius * .15)));
      ball(1, p, [radius * .065, radius * .10, radius * .065], 14, 5, 1);
    }
  }
}

function rosettes(ctx, centers, count, kind, length, width, tile = ctx.spec.leaf, rise = .19) {
  for (const center of centers) for (let i = 0; i < count; i++) {
    const angle = ctx.phase + i * TAU / count + ctx.rand() * .2;
    leaf(center, radial(angle, 1, rise + ctx.rand() * .25), length * (.85 + ctx.rand() * .25), width, tile, kind);
  }
}
function stalk(ctx, root, height, lean = .10) {
  const angle = ctx.rand() * TAU;
  const top = add(root, radial(angle, ctx.S * lean, height));
  const middle = at(root, top, .52); middle[0] -= ctx.S * .024;
  tube([root, middle, top], ctx.S * .010, { tip: .58 });
  return top;
}
function stemLeaves(ctx, root, top, count, kind, length, width, start = .16, end = .60) {
  for (let i = 0; i < count; i++) {
    const p = at(root, top, start + (end - start) * i / Math.max(1, count - 1));
    const angle = ctx.phase + i * 2.399963;
    leaf(p, radial(angle, 1, .26 + ctx.rand() * .35), length * (1 - i * .045), width, ctx.spec.leaf, kind);
  }
}
function compound(ctx, base, angle, length, pairs, kind = 'oval') {
  const end = add(base, radial(angle, length, length * .34));
  tube([base, end], ctx.S * .0038, { seg: 4 });
  for (let j = 0; j < pairs; j++) for (const side of [-1, 1]) {
    const p = at(base, end, .22 + .65 * j / pairs);
    leaf(p, radial(angle + side * 1.0, 1, .12), length * (.26 - j * .018), length * .15, ctx.spec.leaf, kind);
  }
  leaf(at(base, end, .86), radial(angle, 1, .3), length * .32, length * .22, ctx.spec.leaf, kind);
}

function sedum(ctx) {
  const island = ctx.spec.key === '섬기린초', n = island ? (ctx.wide ? 6 : 5) : 5;
  for (let i = 0; i < n; i++) {
    const a = ctx.phase + i * 2.399963, r = i ? ctx.S * (.13 + ctx.rand() * .1) : 0;
    const root = radial(a, r, 0), top = stalk(ctx, root, (island ? .63 : .78) + ctx.rand() * (island ? .28 : .16), .10);
    stemLeaves(ctx, root, top, island ? 6 : 7, 'spoon', ctx.S * (island ? .24 : .29), ctx.S * .11, .12, .79);
    for (let j = 0; j < 5; j++) {
      const b = a + j * TAU / 5, head = add(top, radial(b, ctx.S * .14, -.025 + ctx.rand() * .04));
      tube([at(root, top, .77), head], ctx.S * .0042, { seg: 4 });
      flower(head, ctx.S * (island ? .073 : .094), j % 3 ? 0 : 1, 5, { normal: [Math.cos(b) * .2, 1, Math.sin(b) * .2] });
    }
  }
}
function saxifrage(ctx) {
  const centers = ctx.centers(ctx.wide ? 4 : 3, .24);
  rosettes(ctx, centers.map(c => add(c, [0, .045, 0])), 5, 'kidney', ctx.S * .29, ctx.S * .27, 2, .08);
  for (let i = 1; i < centers.length; i++) {
    const mid = at(centers[0], centers[i], .5); mid[1] = .018;
    tube([centers[0], mid, centers[i]], ctx.S * .004, { tile: 14, seg: 4 });
  }
  const count = ctx.wide ? 7 : 6;
  for (let i = 0; i < count; i++) {
    const root = centers[i % centers.length], top = stalk(ctx, root, .66 + ctx.rand() * .30, .15);
    for (let j = 0; j < 2; j++) {
      const p = add(top, radial(ctx.phase + i + j * 2, ctx.S * .047, -j * .13));
      tube([at(root, top, .73), p], ctx.S * .0026, { seg: 4 });
      const n = unit([Math.cos(i * 1.7) * .35, .35, 1]), u = unit(cross([0, 1, 0], n)), v = cross(n, u);
      for (let k = 0; k < 5; k++) {
        const a = (k < 2 ? -.78 + k * 1.56 : 2.15 + (k - 2) * .95);
        const d = add(mul(u, Math.sin(a)), mul(v, -Math.cos(a)));
        const r = ctx.S * (k < 2 ? .095 : .037);
        pillow(1, p, unit(cross(d, n)), d, OUTLINES.lance, r * .41, r, 2, .08, .015);
      }
      ball(1, p, [ctx.S * .009, ctx.S * .011, ctx.S * .009], 14, 5, 2);
    }
  }
}
function caltha(ctx) {
  const roots = ctx.centers(ctx.wide ? 5 : 4, .19);
  rosettes(ctx, roots.map(c => add(c, [0, .05, 0])), 3, 'kidney', ctx.S * .32, ctx.S * .32, 3, .10);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], top = stalk(ctx, root, .70 + ctx.rand() * .23, .12);
    const petiole = at(root, top, .36), a = ctx.phase + i * 1.9;
    const leafBase = add(petiole, radial(a, ctx.S * .075, .025));
    tube([petiole, leafBase], ctx.S * .005, { seg: 4 });
    leaf(leafBase, radial(a, 1, .28), ctx.S * .26, ctx.S * .30, 3, 'kidney');
    roundedCorolla(top, ctx.S * .205, i % 2 ? 0 : 1, 5, { normal: [Math.cos(a) * .2, .82, .5] });
  }
}
function filipendula(ctx) {
  const roots = ctx.centers(ctx.wide ? 4 : 3, .15);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], a = ctx.phase + i * 2.13;
    compound(ctx, add(root, [0, .06, 0]), a, ctx.S * .48, 3, 'serrate');
    const top = stalk(ctx, root, .88 + ctx.rand() * .08, .13);
    leaf(at(root, top, .37), radial(a + 1, 1, .3), ctx.S * .32, ctx.S * .32, 4, 'palmate');
    for (let j = 0; j < 6; j++) {
      const b = a + j * 2.399963, t = .64 + j * .048;
      const end = add(at(root, top, t), radial(b, ctx.S * (.30 - j * .030), .025));
      tube([at(root, top, t - .06), end], ctx.S * .004, { seg: 4 });
      const r = ctx.S * (.071 - j * .003);
      ball(1, end, [r, r * .78, r], j % 2 ? 3 : 4, 5, 2);
      for (const side of [-1, 1]) {
        const puff = add(end, [Math.cos(b) * r * side * .70, r * .35, Math.sin(b) * r * side * .70]);
        ball(1, puff, [r * .69, r * .69, r * .69], 3, 5, 2);
      }
      if (j % 3 === 0) flower(add(end, [0, r * .8, r * .1]), r * .54, 3, 5, { core: false });
    }
  }
}
function sanguisorba(ctx) {
  const roots = ctx.centers(ctx.wide ? 5 : 4, .15);
  for (let i = 0; i < roots.length; i++) {
    const a = ctx.phase + i * 2.399963, root = roots[i];
    compound(ctx, add(root, [0, .05, 0]), a, ctx.S * .46, 4, 'serrate');
    const top = stalk(ctx, root, .75 + ctx.rand() * .22, .16);
    compound(ctx, at(root, top, .29), a + 1.1, ctx.S * .30, 3, 'oval');
    if (i % 2 === 0) compound(ctx, at(root, top, .48), a - .8, ctx.S * .23, 2, 'oval');
    ball(1, top, [ctx.S * .080, .105, ctx.S * .076], 5, 8, 4);
    // A ring of dark sepals joins each rounded, densely textured burgundy spike.
    flower(add(top, [0, -.095, 0]), ctx.S * .051, 5, 5, { core: false, normal: [0, 1, 0] });
  }
}
function lobeliaBloom(ctx, center, angle, radius) {
  const front = radial(angle, 1, .15), u = unit(cross([0, 1, 0], front)), v = unit(cross(front, u));
  const lip = [[-.14, .85], [-.45, .59], [-.5, .20], [-.28, .04], [-.12, .25], [0, 0], [.12, .25], [.28, .04], [.5, .20], [.45, .59], [.14, .85]];
  ball(1, sub(center, mul(front, radius * .20)), [radius * .37, radius * .44, radius * .37], 6, 6, 3);
  pillow(1, sub(center, mul(v, radius)), u, v, lip, radius * 1.65, radius * 1.25, 6, .12, .03);
  for (const side of [-1, 1]) {
    const d = unit(add(mul(v, 1), mul(u, side * .35)));
    pillow(1, center, unit(cross(d, front)), d, OUTLINES.lance, radius * .37, radius * .87, 7, .11, .02);
  }
  ball(1, add(center, mul(front, radius * .08)), [radius * .13, radius * .2, radius * .13], 7, 5, 2);
}
function lobelia(ctx) {
  const roots = ctx.centers(ctx.wide ? 4 : 3, .17);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], top = stalk(ctx, root, .90 + ctx.rand() * .07, .13);
    stemLeaves(ctx, root, top, 7, 'lance', ctx.S * .36, ctx.S * .095, .11, .74);
    for (let j = 0; j < 5; j++) {
      const a = ctx.phase + i * 1.7 + j * 2.39, p = at(root, top, .53 + j * .105);
      const end = add(p, radial(a, ctx.S * .16, .024));
      tube([p, end], ctx.S * .004, { seg: 4 });
      lobeliaBloom(ctx, end, a, ctx.S * (.137 - j * .007));
    }
    ball(1, add(top, [0, -.015, 0]), [ctx.S * .025, .026, ctx.S * .025], 6, 5, 2);
  }
}
function thalictrum(ctx) {
  const roots = ctx.centers(ctx.wide ? 4 : 3, .15);
  for (let i = 0; i < roots.length; i++) {
    const a = ctx.phase + i * 2.399963, root = roots[i], top = stalk(ctx, root, .88 + ctx.rand() * .10, .13);
    for (let j = 0; j < 3; j++) {
      const base = at(root, top, .15 + j * .16), b = a + j * 2.2;
      const twig = add(base, radial(b, ctx.S * .22, .025));
      tube([base, twig], ctx.S * .004, { seg: 4 });
      for (let k = -1; k <= 1; k++) leaf(twig, radial(b + k * .8, 1, .23), ctx.S * .22, ctx.S * .18, 7, 'fan');
    }
    for (let j = 0; j < 6; j++) {
      const b = a + j * 2.399963;
      const end = add(at(root, top, .75 + j * .04), radial(b, ctx.S * (.26 - j * .024), .025));
      tube([at(root, top, .67 + j * .035), end], ctx.S * .0038, { seg: 4 });
      flower(end, ctx.S * .072, 8, 4, { core: false, normal: [Math.cos(b) * .30, .75, .6] });
      for (const side of [-1, 1]) {
        const p = add(end, [side * ctx.S * .015, -.014, ctx.S * .017]);
        ball(1, p, [ctx.S * .011, .024, ctx.S * .012], 15, 5, 2);
      }
    }
  }
}
function helmet(ctx, center, angle, radius) {
  const forward = radial(angle, 1), side = radial(angle + Math.PI / 2, 1);
  const P = [], U = [], I = [], seg = 8;
  const profile = [[-.42, .63, -.12], [.13, 1, .10], [.79, .67, -.05]];
  for (let j = 0; j < profile.length; j++) for (let k = 0; k < seg; k++) {
    const a = TAU * k / seg, [y, r, shift] = profile[j];
    const z = Math.sin(a), lift = j === 0 ? Math.max(0, z) * .40 : 0;
    P.push(...add(center, add(mul(side, Math.cos(a) * r * radius), add(mul(forward, (z * r + shift) * radius), [0, (y + lift) * radius, 0]))));
    U.push(...uv(10, k / seg, j / 3));
  }
  const bottom = P.length / 3; P.push(...add(center, [0, -.38 * radius, 0])); U.push(...uv(9, .5, 0));
  const top = P.length / 3; P.push(...add(center, add(mul(forward, -.11 * radius), [0, 1.15 * radius, 0]))); U.push(...uv(10, .5, 1));
  for (let k = 0; k < seg; k++) {
    const next = (k + 1) % seg;
    I.push(bottom, next, k, top, 2 * seg + k, 2 * seg + next);
    for (let j = 0; j < 2; j++) I.push(j * seg + k, j * seg + next, (j + 1) * seg + next, j * seg + k, (j + 1) * seg + next, (j + 1) * seg + k);
  }
  mesh(1, P, U, I);
  const mouth = add(center, add(mul(forward, radius * .65), [0, -.17 * radius, 0]));
  ball(1, mouth, [radius * .43, radius * .22, radius * .40], 9, 6, 2);
  leafLip(center, forward, side, radius);
}
function leafLip(center, forward, side, r) {
  const origin = add(center, add(mul(forward, r * .35), [0, -.47 * r, 0]));
  pillow(1, origin, side, unit(add(forward, [0, -.15, 0])), OUTLINES.spoon, r * .95, r * 1.1, 10, .14, .04);
}
function aconitum(ctx) {
  const roots = ctx.centers(ctx.wide ? 4 : 3, .17);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], top = stalk(ctx, root, .93 + ctx.rand() * .05, .12);
    stemLeaves(ctx, root, top, 5, 'palmate', ctx.S * .36, ctx.S * .36, .11, .53);
    for (let j = 0; j < 5; j++) {
      const a = ctx.phase + i * 1.9 + j * 2.399963, p = at(root, top, .53 + j * .105);
      const end = add(p, radial(a, ctx.S * .14, .024));
      tube([p, end], ctx.S * .0045, { seg: 4 });
      helmet(ctx, end, a, ctx.S * (.089 - j * .005));
    }
  }
}
function leontopodium(ctx) {
  const roots = ctx.centers(ctx.wide ? 4 : 3, .22);
  rosettes(ctx, roots.map(p => add(p, [0, .025, 0])), 5, 'lance', ctx.S * .24, ctx.S * .075, 9, .10);
  for (let i = 0; i < roots.length; i++) {
    const top = stalk(ctx, roots[i], .47 + ctx.rand() * .20, .10);
    stemLeaves(ctx, roots[i], top, 3, 'lance', ctx.S * .20, ctx.S * .055, .25, .64);
    roundedCorolla(top, ctx.S * .23, 11, 7, { alpine: true, normal: [0, .93, .36] });
    for (let j = 0; j < 3; j++) {
      const p = add(top, radial(j * TAU / 3, ctx.S * .034, ctx.S * .019));
      ball(1, p, [ctx.S * .032, ctx.S * .035, ctx.S * .032], j === 0 ? 14 : 15, 6, 2);
    }
  }
}
function lychnis(ctx) {
  const roots = ctx.centers(ctx.wide ? 5 : 4, .16);
  for (let i = 0; i < roots.length; i++) {
    const root = roots[i], top = stalk(ctx, root, .73 + ctx.rand() * .24, .16);
    stemLeaves(ctx, root, top, 6, 'lance', ctx.S * .31, ctx.S * .10, .12, .64);
    flower(top, ctx.S * .155, i % 3 ? 12 : 13, 5, { notch: true, normal: [Math.cos(i) * .23, .78, .61] });
    // A small tapered green calyx makes the bloom meet its stem convincingly.
    ball(0, add(top, [0, -.021, -.009]), [ctx.S * .025, .031, ctx.S * .025], 10, 5, 2);
  }
}

const SPECIES = [
  { key: '섬기린초', leaf: 1, make: sedum },
  { key: '기린초', leaf: 0, make: sedum },
  { key: '바위취', leaf: 2, make: saxifrage },
  { key: '동의나물', leaf: 3, make: caltha },
  { key: '터리풀', leaf: 4, make: filipendula },
  { key: '오이풀', leaf: 5, make: sanguisorba },
  { key: '숫잔대', leaf: 6, make: lobelia },
  { key: '금꿩의다리', leaf: 7, make: thalictrum },
  { key: '투구꽃', leaf: 8, make: aconitum },
  { key: '왜솜다리', leaf: 9, make: leontopodium },
  { key: '제비동자꽃', leaf: 10, make: lychnis },
];

function fit(row, start) {
  const parts = allParts().slice(start), raw = bounds(parts.flatMap(p => p.positions));
  const target = [Number(row.w), Number(row.h), Number(row.d)];
  const scale = target.map((v, k) => v / (raw.max[k] - raw.min[k]));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - raw.min[k]) * scale[k] - (k === 1 ? 0 : target[k] / 2);
      const n = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...n);
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 2500) throw Error(`${row.short}: ${points} points exceeds the family budget`);
}

export default async function make(row) {
  const spec = SPECIES.find(s => row.name.startsWith(s.key));
  if (!spec) throw Error(`Unknown nat035 species: ${row.name}`);
  const start = allParts().length, wide = row.name.includes('비대칭');
  const rand = random(hash(spec.key + ':' + row.short));
  const ctx = { spec, wide, rand, phase: random(hash(spec.key))() * TAU,
    S: Math.min(Number(row.w), Number(row.d)) / Number(row.h) };
  ctx.centers = (count, radius) => Array.from({ length: count }, (_, i) => {
    const a = ctx.phase + i * 2.399963;
    const r = i ? ctx.S * radius * (.80 + rand() * .35) : ctx.S * .025;
    const p = radial(a, r, 0);
    if (wide) { p[0] += ctx.S * .06 * i / count; p[2] *= .83 + .13 * i; }
    return p;
  });
  spec.make(ctx);
  fit(row, start);
  return {
    materials: [{ name: 'Living green · leaf veins and stems', texture: 0 }, { name: 'Opaque petals · pollen and seed heads', texture: 1 }],
    textures: await atlases(),
    bake: { rays: 32, far: Math.min(.055, Number(row.h) * .17), strength: .30 },
  };
}
