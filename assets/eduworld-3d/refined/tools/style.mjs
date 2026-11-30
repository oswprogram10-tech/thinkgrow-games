// The refined props' look, shared by every prop script: a soft pastel palette and texture recipes (all procedural,
// tileable, sized for the game's loader: base colour only, 512 px at most). Use these rather than new colours, so a
// room of refined props reads as one set.
import { texture, svgTexture, fbm, noise } from './kit.mjs';

/** Muted pastels and naturals (sRGB 0-255). Paint, fabric and plastic come from here. */
export const PALETTE = {
  mint: [178, 222, 205], sky: [176, 208, 224], butter: [240, 222, 160], peach: [242, 196, 170], blush: [236, 190, 196],
  lilac: [204, 192, 226], sage: [186, 204, 168], cream: [242, 234, 214], ivory: [248, 244, 232], sand: [222, 204, 172],
  clay: [206, 150, 120], teal: [120, 178, 176], navy: [92, 112, 140], charcoal: [86, 88, 92], warmGrey: [176, 170, 162],
  steel: [190, 194, 198], brass: [206, 176, 112], white: [246, 246, 242],
};
/** Woods: base colour and grain darkness (0..1). */
export const WOODS = { birch: { base: [238, 224, 196], grain: 0.035 }, oak: { base: [214, 184, 144], grain: 0.04 }, walnut: { base: [150, 108, 78], grain: 0.08 }, pine: { base: [234, 210, 166], grain: 0.035 } };

const mul = (c, k) => c.map((v) => v * k);

/** Wood grain along u, one repeat = `metres` (pass the same as the shape's uv). Soft wear, rare pencil marks. */
export function woodTexture(kind = 'birch', { seed = 3, size = 512, marks = true } = {}) {
  const { base, grain } = WOODS[kind] || kind;
  return texture(size, (u, v) => {
    const warp = fbm(u, v, 4, seed) * 0.06, g = Math.sin((v + warp) * 2 * Math.PI * 22 + fbm(u, v, 12, seed + 2) * 2.5) * 0.5 + 0.5;
    const k = 1 - Math.pow(g, 8) * grain + (fbm(u, v, 3, seed + 6) - 0.5) * 0.035;
    let c = mul(base, k);
    if (marks && noise(u, v, 64, seed + 18) > 0.988 && Math.abs(Math.sin((u * 9 + v * 3) * 40)) < 0.12) c = mul(c, 0.9);
    return c;
  });
}
/** Powder-coated or painted surface: a little mottling and a few chips showing the metal or wood under it. */
export function paintTexture(color, { seed = 31, size = 256, chips = 0.93, under = [226, 230, 226] } = {}) {
  return texture(size, (u, v) => {
    const m = (fbm(u, v, 8, seed) - 0.5) * 0.05;
    return noise(u, v, 48, seed + 10) > chips && noise(u, v, 96, seed + 12) > 0.6 ? under : mul(color, 1 + m);
  });
}
/** Woven fabric (sofas, seats, curtains): a fine weave and soft pilling. */
export function fabricTexture(color, { seed = 51, size = 256 } = {}) {
  return texture(size, (u, v) => {
    const weave = (Math.sin(u * Math.PI * 2 * 64) * Math.sin(v * Math.PI * 2 * 64)) * 0.03, m = (fbm(u, v, 6, seed) - 0.5) * 0.06;
    return mul(color, 1 + weave + m);
  });
}
/** Brushed metal (handles, taps, frames). */
export function metalTexture(color = PALETTE.steel, { seed = 61, size = 128 } = {}) {
  return texture(size, (u, v) => mul(color, 1 + (noise(u * 0.05, v, 128, seed) - 0.5) * 0.12 + (fbm(u, v, 4, seed + 1) - 0.5) * 0.05));
}
/** Square tiles with grout (counters, lab benches, splash backs): `count` tiles per repeat. */
export function tileTexture(color, { count = 4, grout = [214, 210, 200], seed = 71, size = 256 } = {}) {
  return texture(size, (u, v) => {
    const fu = (u * count) % 1, fv = (v * count) % 1, line = 0.045;
    if (fu < line || fv < line) return grout;
    const ti = Math.floor(u * count), tj = Math.floor(v * count), k = 1 + (noise(ti / count, tj / count, count, seed) - 0.5) * 0.06;
    return mul(color, k * (1 - 0.04 * (1 - Math.min(fu, fv, 1 - fu, 1 - fv) * 6)));
  });
}
/** A paper label, sign or sticker with Korean text (WenQuanYi Zen Hei). lines: [{text, size, color}], centred. */
export function labelTexture(lines, { width = 320, height = 140, paper = '#fffaf0', border = '#e7a3a3', radius = 14, out = [256, 112] } = {}) {
  const step = height / (lines.length + 1);
  const text = lines.map((l, i) => `<text x="${width / 2}" y="${step * (i + 1) + (l.size || 36) * 0.35}" font-family="WenQuanYi Zen Hei" font-size="${l.size || 36}" fill="${l.color || '#5d5144'}" text-anchor="middle">${l.text}</text>`).join('');
  return svgTexture(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="${paper}"/>` +
    (border ? `<rect x="5" y="5" width="${width - 10}" height="${height - 10}" rx="${radius}" fill="none" stroke="${border}" stroke-width="5"/>` : '') + text + '</svg>', out[0], out[1]);
}
/** Any SVG drawing as a texture (book spines, a chalkboard's chalk, a poster); w x h px. */
export const drawing = (svg, w, h) => svgTexture(svg, w, h);
export { PALETTE as palette };

// ---- buildings (one repeat = `metres`: pass the same as the shape's uv)
/** Brick in running bond, `rows` courses per repeat, soft mortar, a little variation per brick. */
export function brickTexture(color = [196, 132, 110], { rows = 12, mortar = [226, 218, 204], seed = 81, size = 256 } = {}) {
  return texture(size, (u, v) => {
    const row = Math.floor(v * rows), fv = (v * rows) % 1, cols = rows / 2.2, shift = row % 2 ? 0.5 : 0, fu = (u * cols + shift) % 1;
    if (fv < 0.12 || fu < 0.05) return mortar;
    const k = 1 + (noise((Math.floor(u * cols + shift) + 0.5) / cols, (row + 0.5) / rows, rows * 2, seed) - 0.5) * 0.16 + (fbm(u, v, 16, seed + 3) - 0.5) * 0.05;
    return mul(color, k);
  });
}
/** Smooth painted render or plaster, faint trowel marks and weathering toward the bottom (v near 1). */
export function plasterTexture(color = PALETTE.cream, { seed = 91, size = 256 } = {}) {
  return texture(size, (u, v) => mul(color, 1 + (fbm(u, v, 6, seed) - 0.5) * 0.06 + (fbm(u * 0.3, v, 3, seed + 4) - 0.5) * 0.03));
}
/** Horizontal lap siding, `boards` per repeat. */
export function sidingTexture(color = PALETTE.sky, { boards = 10, seed = 95, size = 256 } = {}) {
  return texture(size, (u, v) => { const f = (v * boards) % 1; return mul(color, (f > 0.88 ? 0.78 : 1 - f * 0.06) * (1 + (fbm(u, v, 8, seed) - 0.5) * 0.04)); });
}
/** Roof tiles or shingles in rows (`rows` per repeat), staggered, edges darker: clay, slate or asphalt colours. */
export function roofTexture(color = PALETTE.clay, { rows = 8, seed = 101, size = 256 } = {}) {
  return texture(size, (u, v) => {
    const row = Math.floor(v * rows), fv = (v * rows) % 1, cols = rows * 0.9, fu = (u * cols + (row % 2) * 0.5) % 1;
    const edge = Math.min(fu, 1 - fu) < 0.04 ? 0.82 : 1, shade = 1 - fv * 0.18, k = 1 + (noise((Math.floor(u * cols + (row % 2) * 0.5) + 0.5) / cols, (row + 0.5) / rows, rows * 2, seed) - 0.5) * 0.12;
    return mul(color, edge * shade * k);
  });
}
/** Window glass seen from outside: sky reflected at the top, a soft diagonal streak, a curtain edge at the sides.
 * Opaque (an alpha texture does not show in the game): map one pane per 0..1. */
export function glassTexture({ tint = [182, 208, 220], curtain = PALETTE.ivory, seed = 111, size = 128 } = {}) {
  return texture(size, (u, v) => {
    const streak = Math.abs(((u + v) * 1.4) % 1 - 0.35) < 0.05 ? 1.14 : 1, sky = 1.06 - v * 0.16;
    if (u < 0.1 || u > 0.9) return mul(curtain, 0.94);
    return mul(tint, sky * streak * (1 + (fbm(u, v, 4, seed) - 0.5) * 0.04));
  });
}
/** Concrete, stone or paving: speckle and faint joints every `joint` of a repeat (0: none). */
export function concreteTexture(color = PALETTE.warmGrey, { joint = 0, seed = 121, size = 256 } = {}) {
  return texture(size, (u, v) => {
    if (joint && (((u / joint) % 1) < 0.015 || ((v / joint) % 1) < 0.015)) return mul(color, 0.85);
    return mul(color, 1 + (fbm(u, v, 12, seed) - 0.5) * 0.08 + (noise(u, v, 128, seed + 2) > 0.9 ? -0.05 : 0));
  });
}
