// Helpers shared by the landmark scripts (bakery, library, library-neighborhood, museum, conservatory, windmill, observatory).
import { box, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import * as S from '../../style.mjs';
export { box, cylinder, decal, prism, transform, allParts, S };
export const P = S.PALETTE;

export const rgb = (c, k = 1) => [(c[0] / 255) * k, (c[1] / 255) * k, (c[2] / 255) * k, 1];
export const mulc = (c, k) => c.map((v) => Math.max(0, Math.min(255, v * k)));
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Materials and textures in GLB order; R.id.<key> is the material index. */
export function registry() {
  const materials = [], textures = [], id = {};
  return {
    id, materials, textures,
    color(key, c, k) { id[key] = materials.push({ name: key, color: rgb(c, k) }) - 1; return this; },
    async tex(key, t) { textures.push(await t); id[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1; return this; },
    out: () => ({ materials, textures }),
  };
}
/** The flat colours every landmark uses (trim, doors, metal, plants, flowers). */
export function commonColors(R) {
  R.color('trim', P.ivory).color('trimW', P.white).color('cream', P.cream).color('dark', [70, 76, 86]).color('door', [150, 108, 78]).color('doorD', [116, 82, 60])
    .color('brass', P.brass).color('steel', P.steel).color('iron', [92, 98, 106]).color('leaf', [150, 188, 130]).color('leafD', [112, 160, 112]).color('pot', P.clay)
    .color('soil', [120, 96, 78]).color('red', [226, 130, 126]).color('yellow', P.butter).color('pink', P.blush).color('lilac', P.lilac).color('sky', P.sky).color('mint', P.mint)
    .color('peach', P.peach).color('sage', P.sage).color('teal', P.teal).color('navy', P.navy).color('clay', P.clay).color('sand', P.sand).color('charcoal', P.charcoal)
    .color('wood', [214, 184, 144]).color('woodD', [150, 108, 78]).color('stone', [204, 198, 188]).color('stoneD', [176, 170, 162]).color('grass', [158, 196, 140]).color('white', P.white).color('black', [58, 60, 66]);
}

/** A 256 px (or given) SVG drawing as a texture, text in WenQuanYi Zen Hei. */
export const draw = (svg, w, h) => S.drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" font-family="WenQuanYi Zen Hei">${svg}</svg>`, w, h);

/** Everything placed on one wall: facing '+z' | '-z' | '+x' | '-x'; `wall` is the wall plane's signed coordinate along the
 * outward axis; a = distance to the right (as you face the wall), y = height, o = out from the wall. */
export function face(facing, wall) {
  const out = { '+z': [2, 1, 0, 1], '-z': [2, -1, 0, -1], '+x': [0, 1, 2, -1], '-x': [0, -1, 2, 1] }[facing], [oa, os, ra, rs] = out, zface = oa === 2;
  const at = (a, y, o) => { const p = [0, y, 0]; p[oa] = wall + os * o; p[ra] = rs * a; return p; };
  const f = {
    at, facing, wall,
    box: (m, a, y, o, la, h, lo, opt) => box(m, ...at(a, y, o), zface ? la : lo, h, zface ? lo : la, opt),
    dec: (m, a, y, o, w, h) => decal(m, ...at(a, y, o), w, h, facing),
    cylOut: (m, a, y, o, r, len, opt = {}) => cylinder(m, ...at(a, y, o), r, len, { axis: zface ? 'z' : 'x', seg: 8, res: 5, ...opt }),
    cylLat: (m, a, y, o, r, len, opt = {}) => cylinder(m, ...at(a, y, o), r, len, { axis: zface ? 'x' : 'z', seg: 8, res: 5, ...opt }),
    cylUp: (m, a, y, o, r, len, opt = {}) => cylinder(m, ...at(a, y, o), r, len, { axis: 'y', seg: 8, res: 5, ...opt }),
  };
  return f;
}

/** Image cell i of a cols x rows atlas on a decal. */
export function cellDecal(mat, f, a, y, o, w, h, i, cols = 1, rows = 1) {
  const p = f.dec(mat, a, y, o, w, h), col = i % cols, row = Math.floor(i / cols), u0 = col / cols, u1 = (col + 1) / cols, v0 = row / rows, v1 = (row + 1) / rows;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return p;
}
/** Turns a part into one that casts no baked shade (a roof, dome or tilted piece whose bounding box would shade what sits on it). */
export const soft = (parts) => { for (const p of [].concat(parts)) p.decal = true; return parts; };

const bounds = (P) => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); } return { min, max }; };
function fixWinding(P, N, I) {
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t], I[t + 1], I[t + 2]], pa = P.slice(a * 3, a * 3 + 3), pb = P.slice(b * 3, b * 3 + 3), pc = P.slice(c * 3, c * 3 + 3);
    const u = pb.map((v, k) => v - pa[k]), w = pc.map((v, k) => v - pa[k]), g = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    const n = [0, 1, 2].map((k) => N[a * 3 + k] + N[b * 3 + k] + N[c * 3 + k]);
    if (g[0] * n[0] + g[1] * n[1] + g[2] * n[2] < 0) { I[t + 1] = c; I[t + 2] = b; }
  }
}
function push(mat, P, N, U, I, occluder = true) {
  fixWinding(P, N, I);
  const part = { material: mat, positions: P, normals: N, uvs: U, indices: I }; part.box = bounds(P); if (!occluder) part.decal = true;
  allParts().push(part); return part;
}

/** A roof or tower frustum: base w0 x d0 at y0, top w1 x d1 h higher (w1/d1 near 0: a pyramid; d1 near 0: a hipped roof with a ridge).
 * Slopes take `mat` (uv: metres per repeat along the slope). `cap` closes the top flat. Casts no baked shade unless `occ`. */
export function frustum(mat, cx, y0, cz, w0, d0, w1, d1, h, { uv = 1, cap = true, occ = false, bottom = false } = {}) {
  const Pp = [], N = [], U = [], I = [], y1 = y0 + h;
  const sides = [[w0, d0 / 2, w1, d1 / 2, (a, b) => [a, b]], [w0, d0 / 2, w1, d1 / 2, (a, b) => [-a, -b]], [d0, w0 / 2, d1, w1 / 2, (a, b) => [b, -a]], [d0, w0 / 2, d1, w1 / 2, (a, b) => [-b, a]]];
  for (const [W0, B0, W1, B1, map] of sides) {
    const base = Pp.length / 3, run = Math.hypot(B0 - B1, h);
    const v = [[-W0 / 2, B0, y0, 0], [W0 / 2, B0, y0, 0], [W1 / 2, B1, y1, run], [-W1 / 2, B1, y1, run]];
    const u = [v[1][0] - v[0][0], 0, 0], w = [(v[3][0] - v[0][0]), h, v[0][1] - v[3][1]]; // (only the outward-ish normal matters; it is fixed below)
    const n0 = [0, B0 - B1, h], l = Math.hypot(...n0) || 1;
    for (const [a, b, y, s] of v) { const [x, z] = map(a, b); Pp.push(cx + x, y, cz + z); const nn = map(0, n0[1] / l); N.push(nn[0], n0[2] / l, nn[1]); U.push(a / uv, s / uv); }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  if (cap && w1 * d1 > 1e-4) { const base = Pp.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { Pp.push(cx + a * w1 / 2, y1, cz + b * d1 / 2); N.push(0, 1, 0); U.push(a * w1 / 2 / uv, b * d1 / 2 / uv); } I.push(base, base + 1, base + 2, base, base + 2, base + 3); }
  if (bottom) { const base = Pp.length / 3; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { Pp.push(cx + a * w0 / 2, y0, cz + b * d0 / 2); N.push(0, -1, 0); U.push(a * w0 / 2 / uv, b * d0 / 2 / uv); } I.push(base, base + 1, base + 2, base, base + 2, base + 3); }
  return push(mat, Pp, N, U, I, occ);
}

/** A surface of revolution about the vertical axis through (cx, y0, cz). profile: [[radius, height], ...] bottom to top, outward on the
 * right of travel; a repeated point makes a crease. seg sides; a0..a1 (degrees, 0 = +x, turning toward +z) for a partial turn. */
export function lathe(mat, cx, y0, cz, profile, { seg = 12, a0 = 0, a1 = 360, uv = 1, occ = false, flat = false } = {}) {
  const Pp = [], N = [], U = [], I = [], n = profile.length, ring = seg + 1;
  const segN = (i) => { const [r0, h0] = profile[i], [r1, h1] = profile[i + 1], dr = r1 - r0, dh = h1 - h0, l = Math.hypot(dr, dh); return l < 1e-6 ? null : [dh / l, -dr / l]; };
  const lens = [0]; for (let i = 1; i < n; i++) lens.push(lens[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  for (let i = 0; i < n; i++) {
    const a = i > 0 ? segN(i - 1) : null, b = i < n - 1 ? segN(i) : null; let nn = [0, 1];
    if (a && b && !flat) { const s = [a[0] + b[0], a[1] + b[1]], l = Math.hypot(...s) || 1; nn = [s[0] / l, s[1] / l]; } else nn = a || b || [1, 0];
    const rr = profile[i][0];
    for (let s = 0; s <= seg; s++) {
      const ang = ((a0 + ((a1 - a0) * s) / seg) * Math.PI) / 180, c = Math.cos(ang), sn = Math.sin(ang);
      Pp.push(cx + rr * c, y0 + profile[i][1], cz + rr * sn); N.push(nn[0] * c, nn[1], nn[0] * sn); U.push((s / seg) * (((a1 - a0) / 360) * 2 * Math.PI * Math.max(rr, 0.2)) / uv, lens[i] / uv);
    }
  }
  for (let i = 0; i < n - 1; i++) { if (!segN(i)) continue; for (let s = 0; s < seg; s++) { const k = i * ring + s; I.push(k, k + 1, k + ring + 1, k, k + ring + 1, k + ring); } }
  return push(mat, Pp, N, U, I, occ);
}

/** A gable roof (kit prism) whose two slopes cast no baked shade. Returns the parts. */
export function gable(roofMat, gableMat, cx, eaveY, cz, w, d, h, opt = {}) {
  const made = prism(roofMat, gableMat, cx, eaveY, cz, w, d, h, opt);
  made.slice(0, 2).forEach((p) => { p.decal = true; }); return made;
}

// ---- windows, doors and small things (all on a `face`) ------------------------------------------------------------
/** A window on a wall: a frame, glass, mullions, a sill and (opt) lintel, shutters, a flower box, a grille.
 * M: {frame, glass, sill, shutter, ...} material ids. a: across, y: centre, w x h the glass. */
export function win(f, M, a, y, w, h, { mullV = 1, mullH = 0, sill = true, lintel = false, shutters = false, flowerBox = false, grille = false, frameW = 0.045, wall0 = 0, arch = false, shutterMat = null, curtain = true, glass = null } = {}) {
  const o = wall0, fm = M.frame, T = frameW;
  f.box(fm, a, y, o + 0.025, w + 2 * T, h + 2 * T, 0.05);
  f.dec(glass ?? M.glass, a, y, o + 0.054, w, h);
  for (let i = 1; i <= mullV; i++) f.box(fm, a - w / 2 + (w * i) / (mullV + 1), y, o + 0.066, 0.03, h, 0.024);
  for (let i = 1; i <= mullH; i++) f.box(fm, a, y - h / 2 + (h * i) / (mullH + 1), o + 0.066, w, 0.03, 0.024);
  if (sill) f.box(M.sill ?? fm, a, y - h / 2 - T - 0.025, o + 0.06, w + 0.2, 0.05, 0.12);
  if (lintel) f.box(M.sill ?? fm, a, y + h / 2 + T + 0.03, o + 0.05, w + 0.22, 0.06, 0.1);
  if (shutters) for (const s of [-1, 1]) { f.box(shutterMat ?? M.shutter, a + s * (w / 2 + T + 0.12), y, o + 0.025, 0.22, h + 2 * T, 0.04); for (let i = 0; i < 5; i++) f.box(M.frame, a + s * (w / 2 + T + 0.12), y - h / 2 + (h * (i + 0.5)) / 5, o + 0.05, 0.19, 0.012, 0.012); }
  if (flowerBox) { f.box(M.pot, a, y - h / 2 - T - 0.11, o + 0.1, w + 0.12, 0.13, 0.15); f.box(M.leaf, a, y - h / 2 - T - 0.02, o + 0.1, w + 0.1, 0.08, 0.13); for (let i = 0; i < 4; i++) f.box([M.red, M.yellow, M.pink, M.lilac][i % 4], a - w / 2 + (w * (i + 0.5)) / 4, y - h / 2 - T + 0.04, o + 0.1, 0.07, 0.07, 0.07); }
  if (grille) for (let i = 0; i < 5; i++) f.box(M.iron, a - w / 2 + (w * (i + 0.5)) / 5, y, o + 0.085, 0.014, h, 0.014);
}
/** A rooftop/wall AC outdoor unit on a bracket. */
export function acUnit(f, M, a, y, o = 0) { f.box(M.stone, a, y, o + 0.15, 0.5, 0.34, 0.2); f.cylOut(M.charcoal, a - 0.1, y, o + 0.255, 0.1, 0.02, { seg: 10 }); f.box(M.steel, a + 0.17, y, o + 0.255, 0.1, 0.24, 0.014); f.box(M.iron, a, y - 0.2, o + 0.1, 0.46, 0.025, 0.2); }
/** A downpipe with a clip or two. */
export function pipe(f, M, a, y0, y1, o = 0.04, r = 0.03) { f.cylUp(M.steel, a, (y0 + y1) / 2, o + r, r, y1 - y0, { seg: 8 }); for (let y = y0 + 0.4; y < y1; y += 1.1) f.box(M.iron, a, y, o + 0.02, 0.07, 0.03, 0.04); }
/** A wall lamp. */
export function lamp(f, M, a, y, o = 0) { f.box(M.iron, a, y, o + 0.03, 0.06, 0.12, 0.05); f.box(M.yellow, a, y - 0.02, o + 0.1, 0.08, 0.14, 0.08); f.box(M.iron, a, y + 0.1, o + 0.1, 0.1, 0.025, 0.1); }
/** A potted shrub: a pot and a round bush of 8-gon lathes. */
export function pottedPlant(M, x, z, s = 1, y0 = 0, bloom = null) {
  cylinder(M.pot, x, y0 + 0.13 * s, z, 0.13 * s, 0.26 * s, { seg: 8, res: 5, caps: true });
  cylinder(M.soil, x, y0 + 0.265 * s, z, 0.11 * s, 0.01, { seg: 8, res: 5 });
  lathe(M.leaf, x, y0 + 0.26 * s, z, [[0.02, 0], [0.15 * s, 0.05 * s], [0.2 * s, 0.2 * s], [0.14 * s, 0.38 * s], [0.02, 0.45 * s]], { seg: 8 });
  if (bloom) for (let i = 0; i < 4; i++) { const a = i * 1.7; box(bloom, x + Math.cos(a) * 0.13 * s, y0 + (0.34 + (i % 2) * 0.08) * s, z + Math.sin(a) * 0.13 * s, 0.05 * s, 0.05 * s, 0.05 * s); }
}
/** A round bush or tree crown, on the ground. */
export function bush(mat, x, z, r, y0 = 0, h = r * 1.5, seg = 8) {
  return lathe(mat, x, y0, z, [[0.01, 0], [r * 0.8, h * 0.08], [r, h * 0.35], [r * 0.8, h * 0.72], [r * 0.4, h * 0.95], [0.01, h]], { seg });
}
/** A tree: a trunk and two stacked crowns. */
export function tree(M, x, z, h = 2.4, r = 0.7, y0 = 0) {
  cylinder(M.woodD, x, y0 + h * 0.3, z, 0.08, h * 0.6, { seg: 8, res: 5 });
  bush(M.leaf, x, z, r, y0 + h * 0.35, h * 0.45); bush(M.leafD, x + r * 0.15, z - r * 0.1, r * 0.7, y0 + h * 0.62, h * 0.38);
}
/** A round-top/flat A-frame menu board standing on the floor. */
export function aFrame(M, x, y0, z, w, h, mat, cellI = 0, cols = 1, rows = 1, facing = '+z') {
  const f = face(facing === '+z' ? '+z' : facing, 0);
  box(M.woodD, x - w / 2, y0 + h / 2, z, 0.04, h, 0.06); box(M.woodD, x + w / 2, y0 + h / 2, z, 0.04, h, 0.06);
  box(M.black, x, y0 + h / 2, z + 0.005, w, h * 0.92, 0.035);
  const d = decal(mat, x, y0 + h / 2 + 0.01, z + 0.025, w - 0.04, h * 0.84, '+z');
  const u0 = cellI % cols / cols, u1 = (cellI % cols + 1) / cols, v0 = Math.floor(cellI / cols) / rows, v1 = (Math.floor(cellI / cols) + 1) / rows; d.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
}
/** Steps in front of a door on a wall: n treads of given width, each `run` deep and `rise` high. */
export function steps(f, M, a, w, n, run, rise, mat = null, y0 = 0) { for (let i = 0; i < n; i++) f.box(mat ?? M.stone, a, y0 + (rise * (n - i)) / 2, run * (n - i) / 2 - run * 0 + 0, w, rise * (n - i), run * (n - i)); }
