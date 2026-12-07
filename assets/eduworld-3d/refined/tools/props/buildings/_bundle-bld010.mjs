// Shared parts for the environment-science bundle bld010 (fac-mf-327 .. 330): cream open-front stations with a teal
// flat roof over the back strip (some with a raised clerestory), a door at the front left under a teal canopy, and
// each one's own equipment. The originals are open-front cut-aways (floor slab, back and side walls, the roof over the
// back strip only), and so are these: you look straight into the rooms, with their floor, lighter inner walls,
// ceiling lights and equipment. (Started from the approved bld002 helpers; this is this bundle's own copy.)
import sharp from 'sharp';
import { box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, glassTexture, tileTexture, drawing } from '../../style.mjs';

export { P };
const font = 'WenQuanYi Zen Hei';
export const css = (c) => `rgb(${c.map((v) => Math.round(v)).join(',')})`;
export const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const dark = (c, k) => c.map((v) => v * k);
// colour factors: the loader multiplies them in linear light, so pass the palette colour decoded from sRGB, then
// eased a little toward the raw value (soft, but never paler than the originals' cream and teal)
const toLin = (v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
export const fac = (c, ease = 0.18) => [...c.map((v) => toLin(v) * (1 - ease) + (v / 255) * ease), 1];

/** Materials and textures for one building. theme: { wall, accent, accent2, roof, sign: {name, sub, icon}, atlas (svg body 256x256) } */
export async function setup(theme) {
  const materials = [], textures = [], M = {};
  const color = (name, c) => (M[name] = materials.push({ name, color: fac(c) }) - 1);
  const texmat = (name, ti, c = [255, 255, 255]) => (M[name] = materials.push({ name, texture: ti, color: fac(c, 0) }) - 1);
  const addTex = async (t) => textures.push(await t) - 1;
  const neutral = [236, 236, 232];
  const tPlaster = await addTex(plasterTexture(neutral, { size: 128 }));
  const tConc = await addTex(concreteTexture(neutral, { size: 128, joint: 0.5 }));
  const tPanel = await addTex(tileTexture([244, 244, 240], { count: 2, grout: [196, 196, 192], size: 128 }));
  const tGlass = await addTex(glassTexture({ size: 128, tint: [176, 210, 222] }));
  // the sign sheet (512 x 512): the signboard in the top 96 rows, a big board drawing (display, process chart) below
  const sheet = async (svg) => ({ mime: 'image/png', data: await sharp(Buffer.from(svg)).resize(512, 512).png({ palette: true, colours: 64 }).toBuffer() });
  const tSign = await addTex(sheet(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${css(P.ivory)}"/>` +
    signSvg(theme).replace(/^\s*<svg[^>]*>/, '<g>').replace(/<\/svg>\s*$/, '</g>') + `<g transform="translate(0 96)">${theme.board || ''}</g></svg>`));
  const tAtlas = await addTex(drawing(theme.atlas, 256, 256));
  const k = (c) => c.map((v) => v / 236 * 255).map((v) => Math.min(255, v));
  texmat('wall', tPlaster, k(theme.wall));
  texmat('wall2', tPlaster, k(theme.wall2 || theme.wall));
  texmat('panel', tPanel, theme.accent);
  texmat('roof', tConc, k(theme.roof || dark(mix(P.teal, P.navy, 0.18), 0.9)));
  texmat('deck', tConc, k(theme.deck || mix(P.warmGrey, P.sand, 0.5)));
  texmat('paving', tConc, k(mix(P.steel, P.warmGrey, 0.5)));
  texmat('glass', tGlass);
  texmat('mint glass', tGlass, mix(P.mint, P.teal, 0.25).map((v) => Math.min(255, v * 1.15)));
  texmat('sign', tSign);
  texmat('atlas', tAtlas);
  color('frame', P.white);
  color('trim', theme.trim || P.navy);
  color('accent', theme.accent);
  color('accent2', theme.accent2 || P.butter);
  color('teal', mix(P.teal, P.navy, 0.15));
  color('cream', P.ivory);
  color('steel', P.steel);
  color('charcoal', P.charcoal);
  color('green', dark(mix(P.sage, P.teal, 0.3), 0.72));
  color('green2', dark(P.sage, 0.82));
  color('pot', P.clay);
  color('tank', theme.tank || P.sky);
  color('brass', P.brass);
  color('red', dark(P.clay, 0.92));
  color('blush', P.blush);
  color('wood', mix(P.sand, P.clay, 0.35));
  color('lamp', [255, 236, 170]);
  // the open rooms: a lighter inner wall, a tiled floor, the dark of a screen, mint flasks
  texmat('inner', tPlaster, k(theme.inner || mix(theme.wall2 || P.ivory, P.white, 0.4)));
  texmat('floor', tPanel, theme.floor || mix(P.mint, P.ivory, 0.45));
  color('mint', P.mint);
  color('screen', dark(P.navy, 0.6));
  color('lilac', P.lilac);
  color('peach', P.peach);
  // each building's own extra colours (soil, drums, water ...)
  for (const [n, c] of Object.entries(theme.colors || {})) color(n, c);
  return { materials, textures, M };
}

function signSvg({ sign, accent, trim = P.navy }) {
  const c = css;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="96">
    <rect width="512" height="96" rx="10" fill="${c(P.ivory)}"/>
    <rect x="0" y="0" width="92" height="96" rx="10" fill="${c(accent)}"/>
    <rect x="4" y="4" width="504" height="88" rx="8" fill="none" stroke="${c(trim)}" stroke-width="4"/>
    <g transform="translate(46 48)">${sign.icon}</g>
    <text x="300" y="${sign.sub ? 54 : 63}" font-family="${font}" font-size="${sign.size || 44}" font-weight="bold" text-anchor="middle" fill="${c(trim)}">${sign.name}</text>
    ${sign.sub ? `<text x="300" y="82" font-family="${font}" font-size="17" text-anchor="middle" fill="${c(dark(accent, 0.7))}">${sign.sub}</text>` : ''}
  </svg>`;
}

/** Shapes, in extents (x0..x1, y0..y1, z0..z1) rather than centre and size. */
export function kit(M) {
  const B = (mat, x0, x1, y0, y1, z0, z1, o = {}) => box(M[mat] ?? mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), o);
  /** an atlas patch (px rect in the 256 atlas) as a decal */
  const patch = (mat, x, y, z, w, h, face, rect, size = 256) => {
    const p = decal(M[mat] ?? mat, x, y, z, w, h, face);
    const [u, v, a, b] = rect.map((n) => n / size);
    p.uvs = [u, v + b, u + a, v + b, u + a, v, u, v];
    return p;
  };
  /** A face of the building: plane coordinate and outward direction. u runs left to right as you face it. */
  const face = (f, plane) => {
    const s = f[0] === '+' ? 1 : -1, ax = f[1];
    // lateral axis: x for z faces (left->right: +x for +z, -x for -z), z for x faces (+x: -z..., -x: +z)
    const at = (u, t) => (ax === 'z' ? [u, plane + s * t] : [plane + s * t, u]);
    const slab = (mat, u0, u1, y0, y1, t0, t1, o) => {
      const [a0, b0] = at(u0, t0), [a1, b1] = at(u1, t1);
      return B(mat, a0, a1, y0, y1, b0, b1, o);
    };
    const pic = (mat, u, y, w, h, t, rect, size) => {
      const [a, b] = at(u, t);
      return rect ? patch(mat, ax === 'z' ? a : a, y, b, w, h, f, rect, size) : decal(M[mat] ?? mat, a, y, b, w, h, f);
    };
    return { f, plane, s, ax, at, slab, pic };
  };
  /** A framed window: picture (atlas rect) or plain glass, white frame, sill, optional mullions and a shade. */
  const win = (F, u, y, w, h, { rect, mat = rect ? 'atlas' : 'glass', frame = 'frame', fw = 0.06, sill = true, mull = 0, trans = false, awning } = {}) => {
    // (one frame plate with the glass laid on it: the frame shows as the border; cheap)
    F.slab(frame, u - w / 2 - fw, u + w / 2 + fw, y - h / 2 - fw, y + h / 2 + fw, 0, 0.05);
    F.pic(mat, u, y, w, h, 0.052, rect);
    for (let i = 1; i <= mull; i++) { const m = u - w / 2 + (w * i) / (mull + 1); F.slab(frame, m - 0.025, m + 0.025, y - h / 2, y + h / 2, 0.05, 0.07); }
    if (trans) F.slab(frame, u - w / 2, u + w / 2, y + h / 2 - trans - 0.02, y + h / 2 - trans + 0.02, 0.05, 0.07);
    if (sill) F.slab('cream', u - w / 2 - 0.1, u + w / 2 + 0.1, y - h / 2 - fw - 0.05, y - h / 2 - fw, 0, 0.13);
    if (awning) shade(F, u, y + h / 2 + fw, w + 0.3, awning);
  };
  /** A slanted shade over a window (a striped awning: alternating colours). */
  const shade = (F, u, y, w, { mats = ['accent', 'cream'], n = 6, out = 0.45, drop = 0.28 } = {}) => {
    const len = Math.hypot(out, drop), ang = (Math.atan2(drop, out) * 180) / Math.PI;
    for (let i = 0; i < n; i++) {
      const u0 = u - w / 2 + (w * i) / n, u1 = u0 + w / n;
      const m = mats[i % mats.length];
      const p = F.ax === 'z' ? B(m, u0, u1, -0.015, 0.015, 0, F.s * len) : B(m, 0, F.s * len, -0.015, 0.015, u0, u1);
      // tilt down away from the wall, then place at the wall
      if (F.ax === 'z') transform(p, { rotX: F.s * ang, about: [0, 0, 0] }); else transform(p, { rotZ: -F.s * ang, about: [0, 0, 0] });
      const [a, b] = F.at(0, 0.02);
      transform(p, { move: F.ax === 'z' ? [0, y + 0.02, b] : [a, y + 0.02, 0] });
    }
    // the valance at the front edge
    F.slab(mats[0], u - w / 2, u + w / 2, y - drop - 0.07, y - drop + 0.02, out - 0.02, out + 0.01);
  };
  /** the signboard (top strip of the sign sheet) and the big board (the rest) as decals */
  const signPic = (x, y, z, w, h, f = '+z') => patch('sign', x, y, z, w, h, f, SIGN, 512);
  const boardPic = (x, y, z, w, h, f = '+z') => patch('sign', x, y, z, w, h, f, BOARD, 512);
  /** a straight rod (box section r) from point a to point b */
  const rod = (mat, a, b, r = 0.03) => {
    const d = [0, 1, 2].map((k) => b[k] - a[k]), L = Math.hypot(...d), hz = Math.hypot(d[0], d[2]);
    const p = box(M[mat] ?? mat, 0, 0, 0, r, L, r);
    transform(p, { rotZ: (-Math.atan2(hz, d[1]) * 180) / Math.PI });
    transform(p, { rotY: (Math.atan2(-d[2], d[0]) * 180) / Math.PI, move: [0, 1, 2].map((k) => (a[k] + b[k]) / 2) });
    return p;
  };
  return { B, patch, face, win, shade, signPic, boardPic, rod };
}
export const SIGN = [0, 0, 512, 96], BOARD = [0, 96, 512, 416];

/** Street furniture and services (all boxes and a few low cylinders). */
export function furniture(M, K) {
  const { B, face } = K;
  const cyl = (mat, x, y, z, r, len, o = {}) => cylinder(M[mat] ?? mat, x, y, z, r, len, { seg: 10, res: 2, ...o });
  return {
    cyl,
    /** a drainpipe down a wall corner (F face, u along the wall), with a hopper at the top and a shoe at the foot */
    pipe(F, u, top, mat = 'steel') {
      F.slab(mat, u - 0.045, u + 0.045, 0.06, top - 0.12, 0.03, 0.12);
      F.slab(mat, u - 0.08, u + 0.08, top - 0.18, top - 0.02, 0.02, 0.18);
      F.slab(mat, u - 0.06, u + 0.06, 0, 0.08, 0.03, 0.2);
    },
    /** an AC outdoor unit on a wall bracket, with its fan grille and a pipe up the wall */
    ac(F, u, y, rect, out = 0.36) {
      F.slab('frame', u - 0.36, u + 0.36, y, y + 0.5, out - 0.28, out);
      F.pic('atlas', u - 0.05, y + 0.25, 0.42, 0.42, out + 0.005, rect);
      F.slab('charcoal', u - 0.34, u - 0.3, y - 0.12, y, 0, out);
      F.slab('charcoal', u + 0.3, u + 0.34, y - 0.12, y, 0, out);
      F.slab('steel', u + 0.22, u + 0.27, y + 0.5, y + 1.0, 0.02, 0.07);
    },
    /** a potted shrub: pot and two leafy cylinders */
    plant(x, z, s = 1, mat = 'pot') {
      B(mat, x - 0.17 * s, x + 0.17 * s, 0, 0.32 * s, z - 0.17 * s, z + 0.17 * s);
      cyl('green', x, 0.52 * s, z, 0.2 * s, 0.42 * s, { seg: 8, bevel: 0.08 * s });
      cyl('green2', x + 0.05 * s, 0.8 * s, z - 0.02 * s, 0.13 * s, 0.24 * s, { seg: 8, bevel: 0.06 * s });
    },
    /** a long planter box with a row of low shrubs */
    planter(x0, x1, z0, z1, h = 0.35) {
      B('wood', x0, x1, 0, h, z0, z1);
      const n = Math.max(2, Math.round((x1 - x0) / 0.35));
      for (let i = 0; i < n; i++) cyl(i % 2 ? 'green2' : 'green', x0 + ((i + 0.5) * (x1 - x0)) / n, h + 0.1, (z0 + z1) / 2, Math.min(0.16, (z1 - z0) / 2), 0.28, { seg: 8, bevel: 0.08 });
    },
    /** a wheelie bin pair: general waste and recycling */
    bins(x, z, rotY = 0) {
      [['tank', -0.22], ['green2', 0.22]].forEach(([m, dx]) => {
        B(m, x + dx - 0.18, x + dx + 0.18, 0.04, 0.66, z - 0.2, z + 0.2);
        B(m, x + dx - 0.2, x + dx + 0.2, 0.66, 0.71, z - 0.22, z + 0.22);
        B('charcoal', x + dx - 0.16, x + dx + 0.16, 0, 0.06, z - 0.16, z + 0.16);
      });
    },
    /** a slatted bench facing +z (or -z) */
    bench(x, z, w = 1.2, facing = 1) {
      for (const dx of [-w / 2 + 0.1, w / 2 - 0.1]) B('charcoal', x + dx - 0.03, x + dx + 0.03, 0, 0.42, z - 0.17, z + 0.17);
      for (let i = 0; i < 3; i++) B('wood', x - w / 2, x + w / 2, 0.42, 0.46, z - 0.17 + i * 0.12, z - 0.07 + i * 0.12);
      B('wood', x - w / 2, x + w / 2, 0.55, 0.75, z - facing * 0.19, z - facing * 0.15);
    },
    /** a bicycle rack (two hoops) with one bicycle along z; rack: false for a bicycle alone; turn: rotY degrees */
    bikes(x, z, { rack = true, turn = 0 } = {}) {
      const first = allParts().length;
      if (rack) for (const dx of [-0.25, 0.25]) {
        B('steel', x + dx - 0.02, x + dx + 0.02, 0, 0.75, z - 0.25, z - 0.21);
        B('steel', x + dx - 0.02, x + dx + 0.02, 0, 0.75, z + 0.21, z + 0.25);
        B('steel', x + dx - 0.02, x + dx + 0.02, 0.71, 0.75, z - 0.25, z + 0.25);
      }
      // a bicycle leaning in the first hoop: wheels along z
      const bx = x - 0.12;
      for (const dz of [-0.36, 0.36]) cyl('charcoal', bx, 0.3, z + dz, 0.3, 0.05, { axis: 'x', seg: 12 });
      B('accent', bx - 0.02, bx + 0.02, 0.32, 0.36, z - 0.36, z + 0.3);
      B('accent', bx - 0.02, bx + 0.02, 0.3, 0.62, z - 0.05, z - 0.01);
      B('charcoal', bx - 0.05, bx + 0.05, 0.62, 0.66, z - 0.12, z + 0.04);
      B('accent', bx - 0.02, bx + 0.02, 0.3, 0.7, z + 0.27, z + 0.31);
      B('steel', bx - 0.22, bx + 0.22, 0.7, 0.73, z + 0.27, z + 0.31);
      if (turn) for (const p of allParts().slice(first)) transform(p, { rotY: turn, about: [x, 0, z] });
    },
    /** a rooftop water tank (Korean classic) on a steel stand, with a ladder rung and a pipe */
    tank(x, y, z, r = 0.32, h = 0.55) {
      for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B('steel', x + dx * r * 0.6 - 0.03, x + dx * r * 0.6 + 0.03, y, y + 0.14, z + dz * r * 0.6 - 0.03, z + dz * r * 0.6 + 0.03);
      B('steel', x - r * 0.75, x + r * 0.75, y + 0.12, y + 0.16, z - r * 0.75, z + r * 0.75);
      cyl('tank', x, y + 0.16 + h / 2, z, r, h, { seg: 14, bevel: 0.06, res: 0.2 });
      cyl('frame', x, y + 0.16 + h + 0.025, z, r * 0.35, 0.06, { seg: 10 });
      for (const yy of [0.3, 0.55]) B('charcoal', x - r - 0.01, x + r + 0.01, y + 0.16 + h * yy, y + 0.16 + h * yy + 0.025, z - 0.02, z + 0.02);
      B('steel', x + r - 0.04, x + r + 0.04, y, y + 0.3, z - 0.03, z + 0.03);
    },
    /** a rooftop air handler: a cream box with louvres and a fan disc on top */
    unit(x0, x1, y0, y1, z0, z1, rect) {
      B('cream', x0, x1, y0, y1, z0, z1);
      B('steel', x0 + 0.04, x1 - 0.04, y0 - 0.0, y0 + 0.05, z0 + 0.04, z1 - 0.04);
      if (rect) K.patch('atlas', (x0 + x1) / 2, (y0 + y1) / 2, z1 + 0.005, Math.min(0.8, x1 - x0 - 0.1), (y1 - y0) * 0.7, '+z', rect);
      if (rect) K.patch('atlas', (x0 + x1) / 2, (y0 + y1) / 2, z0 - 0.005, Math.min(0.8, x1 - x0 - 0.1), (y1 - y0) * 0.7, '-z', rect);
      cyl('steel', (x0 + x1) / 2, y1 + 0.015, (z0 + z1) / 2, Math.min(x1 - x0, z1 - z0) * 0.32, 0.03, { seg: 12 });
    },
    /** the front door: atlas door picture, frame, a door light, steps and a canopy on brackets */
    door(F, u, { w = 0.95, h = 1.62, rect, canopy = [-0.78, 0.75], cy = 1.72, steps = 0.52, stepsW = 1.5, plate, plateU = -0.75 } = {}) {
      const s0 = 0.16;
      F.pic('atlas', u, s0 + h / 2, w, h, 0.012, rect);
      F.slab('trim', u - w / 2 - 0.07, u + w / 2 + 0.07, s0 + h, s0 + h + 0.07, 0, 0.08);
      F.slab('trim', u - w / 2 - 0.07, u - w / 2, s0, s0 + h, 0, 0.08);
      F.slab('trim', u + w / 2, u + w / 2 + 0.07, s0, s0 + h, 0, 0.08);
      // two steps
      F.slab('deck', u - stepsW / 2, u + stepsW / 2, 0, 0.08, 0, steps);
      F.slab('deck', u - stepsW / 2 + 0.1, u + stepsW / 2 - 0.1, 0.08, s0, 0, steps * 0.55);
      // canopy slab with brackets and a lamp under it
      F.slab('teal', u + canopy[0], u + canopy[1], cy, cy + 0.1, -0.02, steps - 0.04);
      F.slab('frame', u + canopy[0], u + canopy[1], cy - 0.02, cy, steps - 0.08, steps - 0.04);
      for (const e of [canopy[0] + 0.1, canopy[1] - 0.1]) {
        const p = F.slab('charcoal', u + e - 0.02, u + e + 0.02, cy - 0.03, cy, 0, steps - 0.1);
        F.slab('charcoal', u + e - 0.02, u + e + 0.02, cy - 0.35, cy, 0, 0.04);
        void p;
      }
      F.slab('lamp', u - 0.09, u + 0.09, cy - 0.07, cy, 0.18, 0.3);
      if (plate) F.pic('atlas', u + plateU, 1.4, 0.32, 0.16, 0.01, plate);
    },
    // ---- lab life inside the open rooms
    /** a high lab bench (top at y), teal end panels, a drawer unit and a low shelf */
    bench2(x0, x1, z0, z1, y = 1.12, { drawers = 'right' } = {}) {
      B('cream', x0, x1, y, y + 0.1, z0, z1);
      B('trim', x0 + 0.02, x1 - 0.02, y - 0.04, y, z0 + 0.02, z1 - 0.02);
      for (const e of [x0 + 0.04, x1 - 0.14]) B('teal', e, e + 0.1, 0.12, y - 0.04, z0 + 0.06, z1 - 0.06);
      B('cream', x0 + 0.14, x1 - 0.14, 0.32, 0.36, z0 + 0.1, z1 - 0.1);
      if (drawers) {
        const a = drawers === 'right' ? x1 - 0.62 : x0 + 0.14, b = a + 0.48;
        B('accent', a, b, 0.36, y - 0.06, z0 + 0.08, z1 - 0.08);
        for (const yy of [0.6, 0.85]) B('frame', a + 0.04, b - 0.04, yy, yy + 0.02, z1 - 0.08, z1 - 0.06);
      }
    },
    /** a monitor on a stand, screen facing +z (atlas rect) */
    monitor(x, y, z, w = 0.6, h = 0.4, rect, facing = 1) {
      B('charcoal', x - 0.12, x + 0.12, y, y + 0.03, z - 0.1, z + 0.1);
      B('charcoal', x - 0.03, x + 0.03, y, y + h * 0.5, z - 0.02, z + 0.02);
      B('charcoal', x - w / 2, x + w / 2, y + 0.12, y + 0.12 + h, z - 0.025, z + 0.025);
      const p = rect ? K.patch('atlas', x, y + 0.12 + h / 2, z + facing * 0.027, w - 0.05, h - 0.05, facing > 0 ? '+z' : '-z', rect) : null;
      return p;
    },
    /** three flasks / sample bottles on a surface */
    flasks(x, y, z, mats = ['mint', 'tank', 'accent2']) {
      mats.forEach((m, i) => {
        const xx = x + (i - 1) * 0.24, r = 0.06 + (i % 2) * 0.02;
        cyl(m, xx, y + 0.12, z, r, 0.24, { seg: 8 });
        cyl('frame', xx, y + 0.27, z, r * 0.45, 0.06, { seg: 6 });
      });
    },
    /** a stool: base, post, round seat */
    stool(x, z, seat = 'accent') {
      cyl('charcoal', x, 0.15, z, 0.2, 0.04, { seg: 8 });
      B('steel', x - 0.025, x + 0.025, 0.15, 0.62, z - 0.025, z + 0.025);
      cyl(seat, x, 0.66, z, 0.19, 0.08, { seg: 10 });
    },
    /** wall shelves on an inner face F: two boards with boxes and binders */
    shelves(F, u, y, w, mats = ['accent', 'accent2', 'tank', 'frame', 'peach']) {
      for (const yy of [y, y + 0.42]) {
        F.slab('wood', u - w / 2, u + w / 2, yy - 0.03, yy, 0, 0.28);
        let a = u - w / 2 + 0.05, i = 0;
        while (a < u + w / 2 - 0.12) {
          const bw = 0.08 + ((i * 37) % 5) * 0.03, bh = 0.18 + ((i * 13) % 4) * 0.05;
          F.slab(mats[(i + (yy > y ? 2 : 0)) % mats.length], a, Math.min(a + bw, u + w / 2 - 0.04), yy, yy + bh, 0.03, 0.24);
          a += bw + 0.03; i++;
        }
      }
      for (const e of [u - w / 2 + 0.05, u + w / 2 - 0.05]) F.slab('charcoal', e - 0.015, e + 0.015, y - 0.12, y + 0.45, 0, 0.27);
    },
    /** a tall storage cabinet against an inner face, with two doors */
    cabinet(F, u, w = 0.7, h = 1.8, mat = 'frame') {
      F.slab(mat, u - w / 2, u + w / 2, 0.12, h, 0, 0.45);
      F.slab('steel', u - 0.005, u + 0.005, 0.2, h - 0.08, 0.45, 0.46);
      for (const s of [-1, 1]) F.slab('charcoal', u + s * 0.05 - 0.012, u + s * 0.05 + 0.012, h * 0.45, h * 0.6, 0.45, 0.48);
    },
    /** a ceiling light panel under a slab (y = its underside) */
    light(x, y, z, w = 0.8, d = 0.24) {
      B('frame', x - w / 2 - 0.03, x + w / 2 + 0.03, y - 0.04, y, z - d / 2 - 0.03, z + d / 2 + 0.03);
      B('lamp', x - w / 2, x + w / 2, y - 0.05, y - 0.04, z - d / 2, z + d / 2);
    },
    /** a framed picture (atlas rect) on a face */
    poster(F, u, y, w, h, rect, frame = 'trim') {
      F.slab(frame, u - w / 2 - 0.04, u + w / 2 + 0.04, y - h / 2 - 0.04, y + h / 2 + 0.04, 0, 0.03);
      F.pic('atlas', u, y, w, h, 0.033, rect);
    },
    /** a ring of boxes standing on a face (the beam ring landmark), centre (u, y), radii r0..r1, depth t */
    ring(F, u, y, r0, r1, t, mat = 'accent', n = 16) {
      const rm = (r0 + r1) / 2, len = (2 * Math.PI * r1) / n * 1.02;
      for (let i = 0; i < n; i++) {
        const a = (360 * i) / n;
        const p = F.ax === 'z' ? B(mat, -len / 2, len / 2, rm - (r1 - r0) / 2, rm + (r1 - r0) / 2, 0, F.s * t) : null;
        transform(p, { rotZ: a, about: [0, 0, 0] });
        transform(p, { move: [u, y, F.plane] });
      }
    },
  };
}

/** Atlas cells (px in the 256 atlas). */
export const CELL = {
  scene1: [0, 0, 128, 96], scene2: [128, 0, 128, 96], big: [0, 96, 128, 128], door: [128, 96, 64, 128],
  plate: [192, 96, 64, 32], notice: [192, 128, 64, 32], fan: [192, 160, 64, 64], band: [0, 224, 128, 32],
  louvre: [128, 224, 64, 32], extra: [192, 224, 64, 32],
};

/** The shared 256 atlas: building scenes come in as svg groups drawn in their cell's own pixels. */
export function atlasSvg({ accent, accent2 = P.butter, scene1, big, plate, notice, band, extra, wallBg = P.cream }) {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  const A = css(accent), A2 = css(accent2), Ad = css(dark(accent, 0.7));
  const glare = (w, h) => `<path d="M4 3L${w * 0.42} 3L4 ${h * 0.62}Z M${w * 0.7} 3L${w - 3} 3L${w - 3} ${h * 0.2}L${w * 0.52} ${h * 0.75}Z" fill="#fff" opacity=".2"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  <rect width="256" height="256" fill="${css(wallBg)}"/>
  <g>${scene1}${glare(128, 96)}</g>
  <g transform="translate(128 0)">
    <rect width="128" height="96" fill="${c.ivory}"/>
    <rect y="0" width="128" height="10" fill="${c.sky}"/>
    <rect x="6" y="14" width="40" height="34" fill="${c.white}" stroke="${c.steel}" stroke-width="2"/>
    <path d="M10 22H42M10 30H42M10 38H34" stroke="${A}" stroke-width="3"/>
    <rect x="56" y="16" width="62" height="8" fill="${Ad}"/>
    ${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${58 + i * 10}" y="${i % 2 ? 4 : 6}" width="7" height="${i % 2 ? 12 : 10}" fill="${[A, A2, c.mint, c.peach, c.lilac, c.sky][i]}"/>`).join('')}
    <rect x="56" y="34" width="62" height="7" fill="${Ad}"/>
    ${[0, 1, 2, 3].map((i) => `<rect x="${60 + i * 14}" y="${22 + (i % 2) * 2}" width="9" height="${10 - (i % 2) * 2}" rx="2" fill="${[c.white, A, c.mint, A2][i]}"/>`).join('')}
    <rect x="0" y="62" width="128" height="9" fill="${c.charcoal}"/>
    <rect x="4" y="71" width="120" height="25" fill="${css(mix(P.steel, P.ivory, 0.4))}"/>
    <path d="M18 62L14 48H26L22 62Z" fill="${c.mint}" stroke="${c.white}" stroke-width="1.5"/>
    <circle cx="34" cy="56" r="6" fill="${c.peach}" stroke="${c.white}" stroke-width="1.5"/><rect x="32" y="44" width="4" height="8" fill="${c.white}"/>
    <rect x="44" y="50" width="6" height="12" fill="${A2}"/><rect x="52" y="46" width="6" height="16" fill="${c.sky}"/>
    <rect x="70" y="40" width="34" height="22" rx="2" fill="${c.charcoal}"/><rect x="73" y="43" width="28" height="16" fill="${A}"/>
    <path d="M75 54L81 48L87 52L95 45" stroke="${c.white}" stroke-width="2" fill="none"/>
    <rect x="84" y="62" width="6" height="0" fill="${c.charcoal}"/>
    <circle cx="112" cy="80" r="7" fill="${c.navy}"/><rect x="106" y="60" width="12" height="14" rx="3" fill="${c.white}"/>
    ${glare(128, 96)}
  </g>
  <g transform="translate(0 96)">${big}</g>
  <g transform="translate(128 96)">
    <rect width="64" height="128" fill="${css(dark(accent, 0.62))}"/>
    <rect x="5" y="5" width="54" height="118" fill="${css(mix(P.sky, P.ivory, 0.25))}"/>
    <rect x="5" y="70" width="54" height="53" fill="${css(mix(P.sky, P.navy, 0.2))}"/>
    <rect x="31" y="5" width="2" height="118" fill="${css(dark(accent, 0.62))}"/>
    <rect x="10" y="62" width="17" height="4" rx="2" fill="${c.steel}"/><rect x="37" y="62" width="17" height="4" rx="2" fill="${c.steel}"/>
    <rect x="10" y="24" width="44" height="10" rx="2" fill="${c.white}"/><text x="32" y="32" font-family="${font}" font-size="8" text-anchor="middle" fill="${c.navy}">어서 오세요</text>
    <path d="M8 8L28 8L8 40Z" fill="#fff" opacity=".25"/>
  </g>
  <g transform="translate(192 96)">
    <rect width="64" height="32" rx="4" fill="${c.navy}"/><rect x="2" y="2" width="60" height="28" rx="3" fill="none" stroke="${c.white}" stroke-width="1.5"/>
    <text x="32" y="14" font-family="${font}" font-size="9" text-anchor="middle" fill="${c.white}">${plate[0]}</text>
    <text x="32" y="27" font-family="${font}" font-size="12" font-weight="bold" text-anchor="middle" fill="${c.white}">${plate[1]}</text>
  </g>
  <g transform="translate(192 128)">${notice}</g>
  <g transform="translate(192 160)">
    <rect width="64" height="64" fill="${c.white}"/><circle cx="32" cy="32" r="27" fill="${c.charcoal}"/><circle cx="32" cy="32" r="24" fill="${css(mix(P.steel, P.charcoal, 0.5))}"/>
    ${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<path d="M8 ${8 + i * 6.8}H56" stroke="${c.steel}" stroke-width="2"/>`).join('')}
    <circle cx="32" cy="32" r="6" fill="${c.steel}"/>
  </g>
  <g transform="translate(0 224)">${band}</g>
  <g transform="translate(128 224)"><rect width="64" height="32" fill="${c.ivory}"/>${[0, 1, 2, 3, 4].map((i) => `<rect x="3" y="${3 + i * 6}" width="58" height="3.5" fill="${c.warmGrey}"/>`).join('')}</g>
  <g transform="translate(192 224)">${extra}</g>
</svg>`;
}

/** The hall: plinth, rendered walls, a cladding band under the roof with a white string course, the flat roof. */
export function hall(K, { x0, x1, z0, z1, h, band = 0.5, over = 0.09, roof = true }) {
  const { B } = K;
  B('wall', x0, x1, 0.3, h - band, z0, z1, { res: 1.2, uv: 2 });
  B('deck', x0 - 0.03, x1 + 0.03, 0, 0.3, z0 - 0.03, z1 + 0.03);
  B('panel', x0 - 0.015, x1 + 0.015, h - band, h, z0 - 0.015, z1 + 0.015, { uv: 1 });
  B('frame', x0 - 0.035, x1 + 0.035, h - band - 0.06, h - band, z0 - 0.035, z1 + 0.035);
  if (roof) {
    B('roof', x0 - over, x1 + over, h, h + 0.15, z0 - over, z1 + over, { uv: 2 });
    // a low cream coping around the roof edge
    for (const [a0, a1, b0, b1] of [[x0 - over, x1 + over, z0 - over, z0 - over + 0.1], [x0 - over, x1 + over, z1 + over - 0.1, z1 + over], [x0 - over, x0 - over + 0.1, z0 - over + 0.1, z1 + over - 0.1], [x1 + over - 0.1, x1 + over, z0 - over + 0.1, z1 + over - 0.1]])
      B('cream', a0, a1, h + 0.15, h + 0.22, b0, b1);
  }
}

/** A raised clerestory on the roof: a box with a glass band front and back, mullions, a wider cream cap. */
export function clerestory(K, { x0, x1, z0, z1, y0, y1, cap = 0.12, capOver = 0.15, mat = 'wall2', glass = 'mint glass' }) {
  const { B, face, win } = K;
  B(mat, x0, x1, y0, y1, z0, z1);
  const gh = (y1 - y0) * 0.62, gy = y0 + (y1 - y0) * 0.5;
  for (const F of [face('+z', z1), face('-z', z0)]) {
    F.slab(glass, x0 + 0.12, x1 - 0.12, gy - gh / 2, gy + gh / 2, 0, 0.015);
    const n = Math.max(2, Math.round((x1 - x0) / 0.6));
    for (let i = 0; i <= n; i++) { const u = x0 + 0.12 + ((x1 - x0 - 0.24) * i) / n; F.slab('frame', u - 0.025, u + 0.025, gy - gh / 2, gy + gh / 2, 0, 0.04); }
    F.slab('frame', x0 + 0.1, x1 - 0.1, gy - gh / 2 - 0.04, gy - gh / 2, 0, 0.05);
  }
  void win;
  B('cream', x0 - capOver, x1 + capOver, y1, y1 + cap, z0 - capOver * 0.7, z1 + capOver * 0.7);
}

/**
 * The open hall of the originals: floor slab, back wall and two full-depth side walls (rendered outside with a plinth
 * and a cladding band, a lighter plaster inside), the flat roof over the back strip only (z0 .. roofZ), and the
 * front left open. The cut wall ends show their thickness under a cream edge. Returns the faces.
 */
export function openHall(K, { x0, x1, z0, z1, h, t = 0.18, band = 0.5, over = 0.09, roofZ = -0.24, beam = 0.5 }) {
  const { B, face } = K;
  // floor slab, the tiled floor inside, a nosing at the open front
  B('deck', x0 - 0.03, x1 + 0.03, 0, 0.12, z0 - 0.03, z1 + 0.03, { uv: 2 });
  B('floor', x0 + t, x1 - t, 0.12, 0.13, z0 + t, z1 - 0.03, { uv: 1.2, res: 1.0 });
  B('frame', x0 + t, x1 - t, 0.1, 0.135, z1 - 0.03, z1 + 0.035);
  // walls: plinth, render, cladding band, string course (outside only)
  const walls = [[x0, x1, z0, z0 + t], [x0, x0 + t, z0 + t, z1], [x1 - t, x1, z0 + t, z1]];
  for (const [a0, a1, b0, b1] of walls) B('wall', a0, a1, 0.3, h - band, b0, b1, { res: 1.2, uv: 2 });
  B('deck', x0 - 0.03, x1 + 0.03, 0.12, 0.3, z0 - 0.03, z0 + t);
  B('panel', x0 - 0.015, x1 + 0.015, h - band, h, z0 - 0.015, z0 + t, { uv: 1 });
  B('frame', x0 - 0.035, x1 + 0.035, h - band - 0.06, h - band, z0 - 0.035, z0 + t);
  for (const [a0, a1] of [[x0 - 0.03, x0 + t], [x1 - t, x1 + 0.03]]) {
    const o0 = a0 < x0 ? a0 : a0, o1 = a1;
    B('deck', o0, o1, 0.12, 0.3, z0 + t, z1 + 0.03);
    B('panel', a0 < x0 ? x0 - 0.015 : a0, a1 > x1 ? x1 + 0.015 : a1, h - band, h, z0 + t, z1, { uv: 1 });
    B('frame', a0 < x0 ? x0 - 0.035 : a0, a1 > x1 ? x1 + 0.035 : a1, h - band - 0.06, h - band, z0 + t, z1);
    // the cut end: a cream edge with the wall's thickness, a cap along the wall top in front of the roof
    B('cream', a0 < x0 ? x0 - 0.035 : a0, a1 > x1 ? x1 + 0.035 : a1, 0.12, h + 0.07, z1, z1 + 0.04);
    B('cream', (a0 < x0 ? x0 : a0) - 0.02, (a1 > x1 ? x1 : a1) + 0.02, h, h + 0.07, roofZ, z1 + 0.04);
  }
  // inner linings (lighter plaster) and a skirting
  B('inner', x0 + t, x1 - t, 0.13, h, z0 + t, z0 + t + 0.01, { uv: 2, res: 0.9 });
  B('inner', x0 + t, x0 + t + 0.01, 0.13, h, z0 + t, z1, { uv: 2, res: 0.9 });
  B('inner', x1 - t - 0.01, x1 - t, 0.13, h, z0 + t, z1, { uv: 2, res: 0.9 });
  B('teal', x0 + t, x1 - t, 0.13, 0.22, z0 + t, z0 + t + 0.025);
  B('teal', x0 + t, x0 + t + 0.025, 0.13, 0.22, z0 + t, z1);
  B('teal', x1 - t - 0.025, x1 - t, 0.13, 0.22, z0 + t, z1);
  // the roof over the back strip, with its coping, and the beam under its open edge
  B('roof', x0 - over, x1 + over, h, h + 0.15, z0 - over, roofZ, { uv: 2 });
  for (const [a0, a1, b0, b1] of [[x0 - over, x1 + over, z0 - over, z0 - over + 0.1], [x0 - over, x1 + over, roofZ - 0.1, roofZ], [x0 - over, x0 - over + 0.1, z0 - over + 0.1, roofZ - 0.1], [x1 + over - 0.1, x1 + over, z0 - over + 0.1, roofZ - 0.1]])
    B('cream', a0, a1, h + 0.15, h + 0.22, b0, b1);
  if (beam) B('panel', x0 + t, x1 - t, h - beam, h, roofZ - 0.2, roofZ, { uv: 1 });
  return {
    back: face('-z', z0), left: face('-x', x0), right: face('+x', x1),
    inBack: face('+z', z0 + t + 0.01), inLeft: face('+x', x0 + t + 0.01), inRight: face('-x', x1 - t - 0.01),
    roofTop: h + 0.15, beamFront: face('+z', roofZ),
  };
}

/** A window through a wall: framed glass outside (win) and its inner face (plain glass, frame, sill). */
export function winThrough(K, Fo, Fi, u, y, w, h, o = {}) {
  K.win(Fo, u, y, w, h, o);
  K.win(Fi, u, y, w, h, { sill: false });
}

/** The door of the open front: a frame standing at z with the leaf, a canopy on brackets, a lamp, steps. */
export function openDoor(K, Fu, x, z, { w = 0.95, h = 1.62, rect, canopy = [-0.68, 0.67], cy = 1.72, steps = 0.52, stepsW = 1.5, notice } = {}) {
  const { B, patch } = K, s0 = 0.16;
  B('trim', x - w / 2 - 0.08, x - w / 2, 0.12, s0 + h + 0.08, z - 0.1, z + 0.04);
  B('trim', x + w / 2, x + w / 2 + 0.08, 0.12, s0 + h + 0.08, z - 0.1, z + 0.04);
  B('trim', x - w / 2 - 0.08, x + w / 2 + 0.08, s0 + h, s0 + h + 0.08, z - 0.1, z + 0.04);
  B('deck', x - w / 2, x + w / 2, 0.12, s0, z - 0.1, z + 0.04);
  B('accent', x - w / 2, x + w / 2, s0, s0 + h, z - 0.07, z - 0.02);
  patch('atlas', x, s0 + h / 2, z - 0.015, w, h, '+z', rect);
  patch('atlas', x, s0 + h / 2, z - 0.075, w, h, '-z', rect);
  // a little transom panel from the frame up to the canopy
  if (cy - (s0 + h + 0.08) > 0.04) B('accent2', x - w / 2 - 0.08, x + w / 2 + 0.08, s0 + h + 0.08, cy, z - 0.08, z + 0.02);
  // steps out to the pavement
  B('deck', x - stepsW / 2, x + stepsW / 2, 0, 0.08, z, z + steps);
  B('deck', x - stepsW / 2 + 0.1, x + stepsW / 2 - 0.1, 0.08, 0.12, z, z + steps * 0.55);
  // canopy slab with a white edge, two hangers back to the frame, a lamp under it
  B('teal', x + canopy[0], x + canopy[1], cy, cy + 0.1, z - 0.12, z + steps - 0.04);
  B('frame', x + canopy[0], x + canopy[1], cy - 0.02, cy, z + steps - 0.08, z + steps - 0.04);
  // brackets under the canopy, back to the door frame
  for (const e of [-w / 2 - 0.04, w / 2 + 0.04]) {
    const len = Math.hypot(steps - 0.1, 0.32), p = B('charcoal', -0.015, 0.015, -0.015, 0.015, -len / 2, len / 2);
    transform(p, { rotX: (Math.atan2(0.32, steps - 0.1) * 180) / Math.PI, about: [0, 0, 0], move: [x + e, cy - 0.16, z + (steps - 0.1) / 2] });
  }
  B('lamp', x - 0.09, x + 0.09, cy - 0.07, cy, z + 0.12, z + 0.26);
  void Fu; void notice;
}

/** A low sill wall along the open front (x0..x1 at z1) with a cream coping and a flower box on it. */
export function sill(K, Fu, x0, x1, z1, { y = 0.45, flowers = true } = {}) {
  const { B } = K;
  B('wall', x0, x1, 0.12, y, z1 - 0.16, z1, { uv: 2 });
  B('deck', x0, x1, 0.12, 0.22, z1 - 0.16, z1 + 0.02);
  B('cream', x0 - 0.02, x1 + 0.02, y, y + 0.05, z1 - 0.18, z1 + 0.03);
  if (flowers) {
    const a = x0 + 0.2, b = Math.min(x1 - 0.2, a + 1.3);
    B('wood', a, b, y + 0.05, y + 0.2, z1 - 0.14, z1 - 0.01);
    const n = Math.max(2, Math.round((b - a) / 0.3));
    for (let i = 0; i < n; i++) Fu.cyl(i % 3 === 1 ? 'blush' : i % 2 ? 'green2' : 'green', a + ((i + 0.5) * (b - a)) / n, y + 0.28, z1 - 0.075, 0.11, 0.18, { seg: 7 });
  }
}

/** The bake for the bundle: a little softer than the default so the lower walls stay clear, not muddy. */
export const BAKE = { rays: 48, far: 1.0, strength: 0.42 };
