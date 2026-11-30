// Shared helpers for the town-house scripts (this folder only). Walls, windows, doors, roofs and the small things that
// make a Korean street feel lived in. Front is +z. Everything stays cheap: plain boxes, few-sided cylinders.
import { box as kbox, cylinder, decal, transform, allParts, prism } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

export { P, kbox, cylinder, decal, transform, allParts };
export const rgb = (c, k = 1) => [Math.min(1, (c[0] / 255) * k), Math.min(1, (c[1] / 255) * k), Math.min(1, (c[2] / 255) * k), 1];
export const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, v * k)));
export const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
export const rng = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/** Materials and textures in the order the GLB wants them; R.id.<key> is a material index. */
export function registry() {
  const materials = [], textures = [], id = {};
  return {
    id,
    color(key, c, k) { id[key] = materials.push({ name: key, color: rgb(c, k) }) - 1; return id[key]; },
    async tex(key, t) { textures.push(await t); id[key] = materials.push({ name: key, texture: textures.length - 1 }) - 1; return id[key]; },
    out: () => ({ materials, textures, bake: { rays: 48, far: 1.0, strength: 0.38 } }),
  };
}

/** The colours every house shares (flat, matte): R.id.<name>. */
export function commonColors(R, look = {}) {
  const c = { trim: P.ivory, pipe: P.warmGrey, dark: P.charcoal, metal: P.steel, leaf: [150, 182, 134], leaf2: [128, 166, 124], pot: P.clay, soil: [128, 104, 90],
    pink: [236, 170, 182], yellow: [244, 214, 120], white: P.white, lilac: P.lilac, wood: [206, 168, 128], woodDark: [158, 120, 92], gas: [236, 200, 90], red: [222, 140, 130],
    acBody: [238, 238, 234], ...look };
  for (const [k, v] of Object.entries(c)) R.color(k, v);
}

// ---- wall-attached placement. face: '+z' (front) '-z' (back) '+x' '-x'; plane = the wall's coordinate; u = along the wall.
const faceOf = (face) => ({ s: face[0] === '+' ? 1 : -1, z: face[1] === 'z' });
/** A box on a wall: n = distance of its middle off the wall, w along the wall, t thick out from it. */
export function B(face, mat, plane, u, y, n, w, h, t, opt) {
  const { s, z } = faceOf(face);
  return z ? kbox(mat, u, y, plane + s * n, w, h, t, opt) : kbox(mat, plane + s * n, y, u, t, h, w, opt);
}
export function D(face, mat, plane, u, y, n, w, h) {
  const { s, z } = faceOf(face);
  return z ? decal(mat, u, y, plane + s * n, w, h, face) : decal(mat, plane + s * n, y, u, w, h, face);
}
/** A decal showing cell `i` of a texture laid out as cols x rows cells. */
export function cellDecal(face, mat, plane, u, y, n, w, h, i, cols, rows) {
  const p = D(face, mat, plane, u, y, n, w, h), col = i % cols, row = Math.floor(i / cols);
  const u0 = col / cols, u1 = (col + 1) / cols, v0 = row / rows, v1 = (row + 1) / rows;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0]; return p;
}

/** The sign atlas: 2 x 4 cells of 128 x 64: 0 house number, 1 name plate, 2 parcel box, 3 dog warning, 4 mat, 5 no parking, 6 shop/open, 7 meter. */
export function atlas({ num = '12-3', name = '박씨네', shop = ['공방', '열림'], note = ['택배', '보관함'] } = {}) {
  const cell = (i, body) => `<g transform="translate(${(i % 2) * 128},${Math.floor(i / 2) * 64})">${body}</g>`;
  const t = (x, y, s, c, txt) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${c}" text-anchor="middle">${txt}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">` + [
    cell(0, `<rect x="2" y="2" width="124" height="60" rx="8" fill="#7fb0d4"/><rect x="7" y="7" width="114" height="50" rx="5" fill="none" stroke="#f4f8fa" stroke-width="3"/>${t(64, 42, 30, '#ffffff', num)}`),
    cell(1, `<rect x="2" y="2" width="124" height="60" rx="6" fill="#dcc09a"/><rect x="6" y="6" width="116" height="52" rx="4" fill="none" stroke="#a88060" stroke-width="2"/>${t(64, 41, 28, '#5d4636', name)}`),
    cell(2, `<rect x="2" y="2" width="124" height="60" rx="6" fill="#b9d9c6"/>${t(64, 29, 22, '#44705c', note[0])}${t(64, 53, 19, '#44705c', note[1])}`),
    cell(3, `<rect x="2" y="2" width="124" height="60" rx="6" fill="#f2d878"/><rect x="6" y="6" width="116" height="52" rx="4" fill="none" stroke="#c0605a" stroke-width="3"/>${t(64, 27, 20, '#b04c46', '조심!')}${t(64, 51, 22, '#5d5144', '개조심')}`),
    cell(4, `<rect x="2" y="2" width="124" height="60" rx="8" fill="#d8b68c"/><rect x="2" y="2" width="124" height="60" rx="8" fill="none" stroke="#b9936a" stroke-width="4" stroke-dasharray="6 4"/>${t(64, 40, 22, '#6f523a', '어서오세요')}`),
    cell(5, `<rect x="2" y="2" width="124" height="60" rx="6" fill="#fffaf0"/><rect x="2" y="2" width="124" height="14" fill="#e08a82"/>${t(64, 46, 25, '#c0605a', '주차금지')}`),
    cell(6, `<rect x="2" y="2" width="124" height="60" rx="8" fill="#fffaf0"/><rect x="5" y="5" width="118" height="54" rx="6" fill="none" stroke="#8cc3b4" stroke-width="4"/>${t(64, 31, 24, '#5d5144', shop[0])}${t(64, 53, 17, '#c0605a', shop[1])}`),
    cell(7, `<rect x="2" y="2" width="124" height="60" rx="6" fill="#e9eaea"/><rect x="14" y="10" width="46" height="26" rx="4" fill="#98a8b0"/><rect x="18" y="14" width="38" height="12" fill="#e8f0e0"/>${t(87, 31, 16, '#555', '전기')}${t(64, 54, 14, '#777', '계량기')}`),
  ].join('') + '</svg>';
  return drawing(svg, 256, 256);
}
export const sign = (face, mat, plane, u, y, n, w, i) => cellDecal(face, mat, plane, u, y, n, w, w / 2, i, 2, 4);

// ---- windows, doors and wall things -----------------------------------------------------------------------------
/** A window: trim frame, glass (opaque, glassTexture), mullions, a sill and lintel. opts: shutter (colour key), flowers, bars, awning */
export function win(R, face, plane, u, y, w, h, o = {}) {
  const I = R.id, fr = o.frame ?? I.trim;
  B(face, fr, plane, u, y, 0.025, w + 0.09, h + 0.09, 0.05);
  D(face, I.glass, plane, u, y, 0.053, w, h);
  B(face, fr, plane, u, y, 0.058, 0.03, h, 0.012);
  B(face, fr, plane, u, y + h * 0.1, 0.058, w, 0.025, 0.012);
  if (o.sill !== false) B(face, fr, plane, u, y - h / 2 - 0.06, 0.065, w + 0.17, 0.04, 0.13);
  if (o.lintel !== false) B(face, o.lintelMat ?? fr, plane, u, y + h / 2 + 0.07, 0.05, w + 0.15, 0.045, 0.1);
  if (o.shutter !== undefined) for (const k of [-1, 1]) {
    const sw = Math.min(0.26, w * 0.45), su = u + k * (w / 2 + 0.07 + sw / 2);
    B(face, o.shutter, plane, su, y, 0.025, sw, h + 0.06, 0.035);
    for (const f of [-0.3, 0, 0.3]) B(face, o.shutterDark ?? I.shutterDark, plane, su, y + f * h, 0.046, sw - 0.06, 0.025, 0.012);
  }
  if (o.flowers) {
    const y0 = y - h / 2 - 0.15, bw = w + 0.04;
    B(face, o.boxMat ?? I.wood, plane, u, y0, 0.11, bw, 0.12, 0.16);
    B(face, I.leaf, plane, u, y0 + 0.085, 0.11, bw - 0.02, 0.05, 0.13);
    [-0.35, -0.12, 0.12, 0.35].forEach((f, k) => B(face, [I.pink, I.yellow, I.lilac, I.pink][k], plane, u + f * bw, y0 + 0.13, 0.12 + (k % 2) * 0.02, 0.07, 0.07, 0.07));
  }
  if (o.bars) for (const f of [-0.3, 0, 0.3]) B(face, I.trim, plane, u + f * w, y, 0.075, 0.018, h, 0.018);
}

/** The front door (+z): jamb, leaf with panels and a little window, handle, light, threshold. */
export function door(R, plane, u, { w = 0.82, h = 1.5, leaf, glassTop = true, light = true, face = '+z', y0 = 0 } = {}) {
  const I = R.id, lf = leaf ?? I.door;
  B(face, I.trim, plane, u, y0 + h / 2 + 0.035, 0.03, w + 0.2, h + 0.07, 0.06);
  B(face, lf, plane, u, y0 + h / 2, 0.055, w, h - 0.02, 0.04);
  B(face, I.doorLight, plane, u, y0 + h * 0.3, 0.078, w - 0.2, 0.34, 0.012);
  if (glassTop) D(face, I.glass, plane, u, y0 + h * 0.7, 0.078, w - 0.28, y0 + h * 0.3);
  else B(face, I.doorLight, plane, u, y0 + h * 0.7, 0.078, w - 0.2, 0.34, 0.012);
  B(face, I.brass, plane, u + w / 2 - 0.1, y0 + h * 0.48, 0.09, 0.04, 0.13, 0.03);
  B(face, I.brass, plane, u + w / 2 - 0.1, y0 + h * 0.48, 0.075, 0.07, 0.03, 0.02);
  B(face, I.stone, plane, u, y0 + 0.02, 0.08, w + 0.2, 0.04, 0.16);
  if (light) { // a little wall lantern beside the door
    const lu = u - w / 2 - 0.25;
    B(face, I.dark, plane, lu, y0 + h * 0.85, 0.035, 0.05, 0.14, 0.07);
    B(face, I.glow, plane, lu, y0 + h * 0.85, 0.075, 0.09, 0.12, 0.09);
    B(face, I.dark, plane, lu, y0 + h * 0.85 + 0.08, 0.075, 0.12, 0.03, 0.12);
  }
}

/** A flat canopy over a door, on two posts or on wall brackets (posts: false). */
export function canopy(R, plane, u, w, y, depth, { posts = true, colour } = {}) {
  const I = R.id, c = colour ?? I.canopy;
  kbox(c, u, y, plane + depth / 2, w, 0.07, depth);
  kbox(I.trim, u, y - 0.045, plane + depth - 0.02, w, 0.035, 0.035);
  if (posts) for (const k of [-1, 1]) kbox(I.trim, u + k * (w / 2 - 0.07), y / 2 - 0.02, plane + depth - 0.08, 0.07, y - 0.05, 0.07);
  else for (const k of [-1, 1]) { const b = kbox(I.trim, u + k * (w / 2 - 0.1), y - 0.17, plane + depth / 2 - 0.06, 0.035, 0.035, depth * 0.9); transform(b, { rotX: -22, about: [u + k * (w / 2 - 0.1), y - 0.17, plane + depth / 2 - 0.06] }); }
}

/** A wall-mounted air conditioner outdoor unit on a bracket, with its pipe. */
export function ac(R, face, plane, u, y) {
  const I = R.id;
  B(face, I.acBody, plane, u, y, 0.17, 0.52, 0.36, 0.2);
  B(face, I.dark, plane, u, y, 0.275, 0.4, 0.26, 0.012);
  cylinder(I.dark, ...(face === '+z' ? [u, y, plane + 0.287] : face === '-z' ? [u, y, plane - 0.287] : face === '+x' ? [plane + 0.287, y, u] : [plane - 0.287, y, u]), 0.1, 0.012, { axis: face[1], seg: 8, res: 5 });
  for (const k of [-1, 1]) B(face, I.dark, plane, u + k * 0.18, y - 0.22, 0.1, 0.03, 0.04, 0.2);
  B(face, I.pipe, plane, u - 0.32, y + 0.08, 0.025, 0.03, 0.34, 0.03);
}

/** An electric meter box and a yellow gas pipe running up the wall. */
export function utilities(R, face, plane, u, topY = 1.5) {
  const I = R.id;
  B(face, I.metal, plane, u, 1.05, 0.04, 0.26, 0.34, 0.08);
  sign(face, I.atlas, plane, u, 1.08, 0.082, 0.22, 7);
  B(face, I.gas, plane, u + 0.28, topY / 2, 0.05, 0.035, topY, 0.035);
  for (const y of [0.4, 0.9, 1.35]) B(face, I.dark, plane, u + 0.28, y, 0.035, 0.07, 0.03, 0.03);
  B(face, I.gas, plane, u + 0.17, 0.52, 0.05, 0.22, 0.035, 0.035);
  B(face, I.dark, plane, u + 0.28, 0.24, 0.07, 0.06, 0.1, 0.06);
}

/** A round downpipe from the gutter to the ground. */
export const pipeDown = (R, x, z, top) => { cylinder(R.id.pipe, x, top / 2, z, 0.028, top, { seg: 8, caps: false, res: 9 }); kbox(R.id.pipe, x, top, z, 0.05, 0.05, 0.05); kbox(R.id.pipe, x, 0.12, z + 0.02, 0.07, 0.05, 0.07); };

/** Gutter: a thin box along an eave (ridge along x: z fixed). */
export const gutter = (R, cx, y, cz, len, alongX = true) => kbox(R.id.pipe, cx, y, cz, alongX ? len : 0.06, 0.055, alongX ? 0.06 : len);

/** A wall-mounted mailbox with a flap. */
export function mailbox(R, face, plane, u, y) {
  const I = R.id;
  B(face, I.red, plane, u, y, 0.06, 0.24, 0.3, 0.12);
  B(face, I.dark, plane, u, y + 0.07, 0.126, 0.17, 0.025, 0.012);
  B(face, I.redDark, plane, u, y + 0.15, 0.065, 0.26, 0.03, 0.14);
  B(face, I.white, plane, u, y - 0.07, 0.126, 0.13, 0.07, 0.012);
}
const shadeKey = (R, k) => R.id[k];

// ---- roofs -------------------------------------------------------------------------------------------------------
/** A hipped roof (four tilted faces, a ridge or flat top) over a w x d rectangle centred (cx, cz) at eaveY. inset: the top
 * rectangle's half-sizes are w/2 - ix, d/2 - iz. A fascia band runs round the eave. */
export function hipRoof(R, mat, cx, eaveY, cz, w, d, h, { ix, iz, uv = 1, fascia = true } = {}) {
  ix ??= Math.min(w, d) / 2 - 0.0; iz ??= Math.min(w, d) / 2;
  if (ix === undefined) ix = 0;
  const hx = w / 2, hz = d / 2, tx = Math.max(0.001, hx - ix), tz = Math.max(0.001, hz - iz), top = eaveY + h;
  const c = (x, y, z) => [cx + x, y, cz + z], ctr = [cx, eaveY + h / 2, cz];
  const quads = [
    [c(-hx, eaveY, hz), c(hx, eaveY, hz), c(tx, top, tz), c(-tx, top, tz)],
    [c(hx, eaveY, -hz), c(-hx, eaveY, -hz), c(-tx, top, -tz), c(tx, top, -tz)],
    [c(hx, eaveY, hz), c(hx, eaveY, -hz), c(tx, top, -tz), c(tx, top, tz)],
    [c(-hx, eaveY, -hz), c(-hx, eaveY, hz), c(-tx, top, tz), c(-tx, top, -tz)],
  ];
  const Pp = [], N = [], U = [], I = [];
  quads.forEach((q, qi) => {
    const a = q[0], b = q[1], cc = q[2], e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [q[3][0] - a[0], q[3][1] - a[1], q[3][2] - a[2]];
    let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(...n) || 1; n = n.map((v) => v / l);
    const mid = [(a[0] + cc[0]) / 2, (a[1] + cc[1]) / 2, (a[2] + cc[2]) / 2];
    const out = (mid[0] - ctr[0]) * n[0] + (mid[1] - ctr[1]) * n[1] + (mid[2] - ctr[2]) * n[2] > -1e9 ? 1 : 1;
    if (n[1] < 0) n = n.map((v) => -v);
    const base = Pp.length / 3, slope = Math.hypot(Math.hypot(q[3][0] - a[0], q[3][2] - a[2]), q[3][1] - a[1]);
    const alongLen = Math.hypot(b[0] - a[0], b[2] - a[2]);
    [[0, 0], [alongLen, 0], [alongLen, slope], [0, slope]].forEach(([uu, vv], k) => { Pp.push(...q[k]); N.push(...n); U.push(uu / uv, vv / uv); });
    // wound to face along n
    const t = [q[1], q[2], q[3]], cr = [(q[1][1] - a[1]) * (q[2][2] - a[2]) - (q[1][2] - a[2]) * (q[2][1] - a[1]), (q[1][2] - a[2]) * (q[2][0] - a[0]) - (q[1][0] - a[0]) * (q[2][2] - a[2]), (q[1][0] - a[0]) * (q[2][1] - a[1]) - (q[1][1] - a[1]) * (q[2][0] - a[0])];
    const same = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] > 0;
    I.push(...(same ? [base, base + 1, base + 2, base, base + 2, base + 3] : [base, base + 2, base + 1, base, base + 3, base + 2]));
    void out; void t;
  });
  const flat = tx > 0.01 && tz > 0.01;
  if (flat) {
    const base = Pp.length / 3;
    [[-tx, -tz], [tx, -tz], [tx, tz], [-tx, tz]].forEach(([x, z]) => { Pp.push(cx + x, top, cz + z); N.push(0, 1, 0); U.push((cx + x) / uv, (cz + z) / uv); });
    I.push(base, base + 3, base + 2, base, base + 2, base + 1);
  }
  const part = { material: mat, positions: Pp, normals: N, uvs: U, indices: I, box: { min: [cx - hx, eaveY, cz - hz], max: [cx + hx, top, cz + hz] } };
  allParts().push(part);
  if (fascia) {
    kbox(R.id.trim, cx, eaveY - 0.0, cz + hz - 0.015, w, 0.09, 0.05); kbox(R.id.trim, cx, eaveY, cz - hz + 0.015, w, 0.09, 0.05);
    kbox(R.id.trim, cx + hx - 0.015, eaveY, cz, 0.05, 0.09, d); kbox(R.id.trim, cx - hx + 0.015, eaveY, cz, 0.05, 0.09, d);
  }
  return part;
}

/** A gable roof (ridge along x or z) with a ridge cap. */
export function gable(R, roofMat, gableMat, cx, eaveY, cz, w, d, h, { ridge = 'x', uv = 1, cap = true } = {}) {
  const parts = prism(roofMat, gableMat, cx, eaveY, cz, w, d, h, { ridge, slab: 0.07, uv, res: 0.9 });
  if (cap) { if (ridge === 'x') kbox(R.id.roofCap, cx, eaveY + h + 0.03, cz, w + 0.02, 0.07, 0.13); else kbox(R.id.roofCap, cx, eaveY + h + 0.03, cz, 0.13, 0.07, d + 0.02); }
  return parts;
}

/** The roof's surface height over a gable (ridge along x): at z. */
export const roofY = (eaveY, cz, d, h, z) => eaveY + h * Math.max(0, 1 - Math.abs(z - cz) / (d / 2));

/** A chimney with a cap and a clay flue pot; base at y0. */
export function chimney(R, x, z, y0, y1, w = 0.34, d = 0.34) {
  const I = R.id;
  kbox(I.chimney, x, (y0 + y1) / 2, z, w, y1 - y0, d, { uv: 0.5 });
  kbox(I.trim, x, y1 + 0.03, z, w + 0.1, 0.06, d + 0.1);
  cylinder(I.pot, x, y1 + 0.14, z, 0.07, 0.16, { seg: 8, res: 5 });
}

/** A Korean rooftop water tank on a little frame, its legs finding the roof (a gable, ridge along x). */
export function tank(R, x, z, roof, { r = 0.3, h = 0.52, legs = 0.34 } = {}) {
  const I = R.id, yTop = Math.max(roof(z - r), roof(z + r)) + legs;
  for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const lz = z + dz * r * 0.75, base = roof(lz) - 0.03; kbox(I.metal, x + dx * r * 0.75, (base + yTop) / 2, lz, 0.045, yTop - base, 0.045); }
  kbox(I.metal, x, yTop + 0.02, z, r * 2 + 0.1, 0.04, r * 2 + 0.1);
  cylinder(I.tank, x, yTop + 0.04 + h / 2, z, r, h, { seg: 12, bevel: 0.03, res: 3 });
  for (const f of [0.28, 0.72]) cylinder(I.tankBand, x, yTop + 0.04 + h * f, z, r + 0.008, 0.035, { seg: 12, caps: false, res: 3 });
  cylinder(I.tankBand, x, yTop + 0.04 + h + 0.035, z, 0.07, 0.06, { seg: 8, res: 5 });
  kbox(I.pipe, x + r + 0.04, yTop + 0.14, z, 0.05, 0.05, 0.05);
  cylinder(I.pipe, x + r + 0.04, yTop / 2 + 0.1, z, 0.018, yTop - 0.1, { seg: 6, caps: false, res: 9 });
}

/** A small rooftop vent / cowl. */
export const vent = (R, x, y, z) => { cylinder(R.id.metal, x, y + 0.1, z, 0.045, 0.2, { seg: 8, res: 5 }); cylinder(R.id.dark, x, y + 0.23, z, 0.09, 0.03, { seg: 8, res: 5 }); };

// ---- garden things -----------------------------------------------------------------------------------------------
/** A tapered cylinder with a flat top (pots, topiary tiers, tree crowns): one material, `seg` sides. */
export function frustum(mat, cx, cy, cz, r0, r1, h, seg = 8) {
  const Pp = [], N = [], U = [], I = [], y0 = cy - h / 2, y1 = cy + h / 2, slope = (r0 - r1) / h;
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), nl = Math.hypot(1, slope);
    Pp.push(cx + r0 * c, y0, cz + r0 * s, cx + r1 * c, y1, cz + r1 * s); N.push(c / nl, slope / nl, s / nl, c / nl, slope / nl, s / nl); U.push(i / seg, 0, i / seg, 1);
  }
  for (let i = 0; i < seg; i++) { const k = i * 2; I.push(k, k + 3, k + 1, k, k + 2, k + 3); }
  const base = Pp.length / 3; Pp.push(cx, y1, cz); N.push(0, 1, 0); U.push(0.5, 0.5);
  for (let i = 0; i <= seg; i++) { const a = (i / seg) * Math.PI * 2; Pp.push(cx + r1 * Math.cos(a), y1, cz + r1 * Math.sin(a)); N.push(0, 1, 0); U.push(0.5, 0.5); }
  for (let i = 0; i < seg; i++) I.push(base, base + 2 + i, base + 1 + i);
  const part = { material: mat, positions: Pp, normals: N, uvs: U, indices: I, box: { min: [cx - r0, y0, cz - r0], max: [cx + r0, y1, cz + r0] } };
  allParts().push(part); return part;
}
/** A potted plant: a flared pot and a tiered leafy crown (colour `crown`, pot colour R.id.pot). */
export function plant(R, x, z, s = 1, crown) {
  const I = R.id;
  frustum(I.pot, x, 0.1 * s, z, 0.13 * s, 0.1 * s, 0.2 * s, 8);
  kbox(I.potRim, x, 0.2 * s, z, 0.27 * s, 0.035 * s, 0.27 * s);
  frustum(crown ?? I.leaf, x, 0.34 * s, z, 0.2 * s, 0.1 * s, 0.22 * s, 8);
  frustum(I.leaf2, x, 0.5 * s, z, 0.14 * s, 0.03 * s, 0.2 * s, 8);
}
/** A tidy shrub or small tree: trunk and two tiers. */
export function tree(R, x, z, s = 1, crown) {
  const I = R.id;
  cylinder(I.trunk, x, 0.3 * s, z, 0.05 * s, 0.6 * s, { seg: 6, caps: false, res: 9 });
  frustum(crown ?? I.leaf, x, 0.78 * s, z, 0.34 * s, 0.22 * s, 0.34 * s, 8);
  frustum(I.leaf2, x, 1.08 * s, z, 0.26 * s, 0.07 * s, 0.34 * s, 8);
}
/** A pair of street bins (음식물 / 재활용) with lids and handles, plus a stacked pair of crates; centred (x, z). Named bicycle for the callers. */
export function bicycle(R, x, z) {
  const I = R.id;
  [[-0.2, I.binGreen, 0.2], [0.2, I.binBlue, 0.2]].forEach(([dx, m, r]) => {
    frustum(m, x + dx, 0.25, z, r * 0.85, r, 0.5, 8);
    frustum(I.binLid, x + dx, 0.53, z, r * 1.08, r * 1.0, 0.06, 8);
    kbox(I.binLid, x + dx, 0.58, z + r * 0.4, 0.14, 0.04, 0.04);
    kbox(I.white, x + dx, 0.28, z + r * 0.88, 0.14, 0.1, 0.01);
  });
  kbox(I.wood, x + 0.55, 0.12, z, 0.34, 0.24, 0.3); kbox(I.woodDark, x + 0.55, 0.34, z, 0.3, 0.2, 0.26); kbox(I.trim, x + 0.55, 0.12, z + 0.152, 0.05, 0.24, 0.005);
}
/** Stepping stones and a path of flat paving from the door out to z1. */
export function path(R, x, z0, z1, w = 0.9) {
  const n = Math.max(1, Math.round(Math.abs(z1 - z0) / 0.4));
  for (let i = 0; i < n; i++) kbox(R.id.stone, x + (i % 2 ? 0.05 : -0.04), 0.012, z0 + ((i + 0.5) / n) * (z1 - z0), w * (i % 2 ? 0.9 : 1), 0.024, ((z1 - z0) / n) * 0.82, { uv: 0.6 });
}
