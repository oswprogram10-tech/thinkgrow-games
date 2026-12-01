// Shared engine for the civic buildings (library, centres, gym, pool, playground, visitor centre).
// run(row, cfg) builds body + roof (hip | barrel | flat | gable) + the lived-in street details.
import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import { PALETTE, brickTexture, plasterTexture, sidingTexture, roofTexture, glassTexture, concreteTexture, labelTexture, drawing } from '../../style.mjs';

export const lin = (c, k = 1) => [...c.map((v) => Math.pow(Math.min(1, (v / 255) * k), 2.2)), 1];
export const hex = (c, k = 1) => '#' + c.map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
const F = 'WenQuanYi Zen Hei';
export const txt = (x, y, s, size, fill, extra = '') => `<text x="${x}" y="${y}" font-family="${F}" font-size="${size}" fill="${fill}" text-anchor="middle" ${extra}>${s}</text>`;

export async function run(row, cfg) {
  const { w: W, d: D, h: H } = row, kind0 = cfg.body || 'hip', ex = row.entrance?.x ?? 0;
  const materials = [], textures = [];
  const col = (name, c, k) => (materials.push({ name, color: lin(c, k) }), materials.length - 1);
  const tex = (name, t) => (textures.push(t), materials.push({ name, texture: textures.length - 1 }), materials.length - 1);
  const P = PALETTE, wallC = cfg.wall || P.cream, trimC = cfg.trim || P.ivory, acc = cfg.accent || P.sage;
  const wallKind = cfg.wallKind || 'plaster';
  const WALL = tex('Wall', await (wallKind === 'brick' ? brickTexture(wallC, { rows: 12 }) : wallKind === 'siding' ? sidingTexture(wallC, { boards: 7 }) : plasterTexture(wallC)));
  const ROOF = tex('Roof', await roofTexture(cfg.roof || [150, 166, 186], { rows: 8 }));
  const GLASS = tex('Glass', await glassTexture({ tint: cfg.glass || [182, 208, 220] }));
  const stripes = (a, b) => { let s = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="64"><rect width="256" height="64" fill="${hex(b)}"/>`; for (let i = 0; i < 8; i += 2) s += `<rect x="${i * 32}" width="32" height="64" fill="${hex(a)}"/>`; return s + '</svg>'; };
  const AWN = tex('Awning', await drawing(stripes(cfg.awning?.[0] || acc, cfg.awning?.[1] || P.white), 256, 64));
  const SH = 0.5, SWm = Math.min(cfg.signW ?? 4.2, (kind0 === 'barrel' ? W - 0.5 : W - 0.6) * 0.62), SPX = 150, spw = Math.round(SWm * SPX), sph = Math.round(SH * SPX);
  const SIGN = tex('Sign', await labelTexture(cfg.sign.lines.map((l) => ({ ...l, size: (l.size || 36) * (sph / 128) * 1.05 })), { width: spw, height: sph, paper: cfg.sign.paper || '#fffaf0', border: cfg.sign.border || '#9bb8a4', radius: 14, out: [512, Math.max(32, Math.round(512 * sph / spw))] }));
  // atlas: 0 open sign, 1 A-frame board, 2 poster, 3 poster
  const cell = (i, inner, bg) => `<g transform="translate(${(i % 2) * 256},${Math.floor(i / 2) * 256})"><rect width="256" height="256" fill="${bg}"/>${inner}</g>`;
  const at = cfg.atlas || [];
  const ATLAS = tex('Atlas', await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">` +
    cell(0, `<rect x="14" y="70" width="228" height="116" rx="16" fill="#fff" stroke="${hex(acc, 0.85)}" stroke-width="7"/>` + txt(128, 142, '운영중', 62, hex(acc, 0.65)), hex(P.cream)) +
    cell(1, at[1] || (txt(128, 70, '오늘의 안내', 36, '#6a5a4e') + `<rect x="30" y="92" width="196" height="6" fill="${hex(acc)}"/>` + txt(128, 140, '운영 09:00~18:00', 26, '#7a6a5e') + txt(128, 186, '무료 · 누구나 환영', 26, '#7a6a5e')), '#3f4a46') +
    cell(2, at[2] || (txt(128, 100, '이번 달', 40, '#5a6a8a') + txt(128, 160, '프로그램', 40, '#5a6a8a')), hex(P.butter)) +
    cell(3, at[3] || (txt(128, 100, '함께해요', 40, '#a05a5a') + txt(128, 160, '동네 행사', 36, '#a05a5a')), hex(P.blush)) + '</svg>', 512, 512));
  const atlas = (p, i) => { const u0 = (i % 2) * 0.5, v0 = Math.floor(i / 2) * 0.5; p.uvs = [u0, v0 + 0.5, u0 + 0.5, v0 + 0.5, u0 + 0.5, v0, u0, v0]; return p; };
  const WALLM = col('WallPlain', wallC), TRIM = col('Trim', trimC), ACC = col('Accent', acc), ACC2 = col('Accent2', cfg.accent2 || P.blush), PLINTH = col('Plinth', P.warmGrey, 0.92);
  const DOOR = col('Door', cfg.door || P.teal, 0.95), DARK = col('Dark', [84, 80, 78]), METAL = col('Metal', P.steel, 0.9), CHAR = col('Charcoal', P.charcoal), WOOD = col('Wood', [190, 150, 110]);
  const WOODL = col('WoodLight', P.sand, 0.95), GREEN = col('Green', P.sage, 0.8), GREEN2 = col('Green2', P.teal, 0.95), POT = col('Pot', P.clay), FLOWER = col('Flower', P.blush, 1.0);
  const FLOWER2 = col('Flower2', P.butter, 1.0), WHITE = col('White', P.white), CONC = col('Conc', P.warmGrey, 1.02), SKY = col('Sky', P.sky), RED = col('Red', [226, 130, 124]);
  const M = { WALL, ROOF, GLASS, AWN, SIGN, ATLAS, WALLM, TRIM, ACC, ACC2, PLINTH, DOOR, DARK, METAL, CHAR, WOOD, WOODL, GREEN, GREEN2, POT, FLOWER, FLOWER2, WHITE, CONC, SKY, RED, col, tex };
  const bx = (m, cx, cy, cz, w, h, d, o) => box(m, cx, cy, cz, w, h, d, o);
  const rng = (a, b, c, d, e, f, m) => box(m, (a + b) / 2, (c + d) / 2, (e + f) / 2, Math.abs(b - a), Math.abs(d - c), Math.abs(f - e));
  const cyl = (m, x, y, z, r, len, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, len, { axis, seg, uv: 0.5, res: 5 });

  const kind = cfg.body || 'hip', OV = cfg.ov ?? 0.3;
  const wx = kind === 'barrel' ? W - 0.5 : W - 2 * OV, wz = D - 2 * OV, zf = wz / 2, xr = wx / 2, wallH = cfg.wallH ?? (H * 0.7);
  // wall-plane helpers: face -> place box/decal at (u along wall, y, n out of wall)
  const fz = { '+z': zf, '-z': -zf }, fx = { '+x': xr, '-x': -xr };
  const wb = (face, m, u, y, n, du, dy, dn, o) => (face in fz ? bx(m, u, y, Math.sign(fz[face]) * (Math.abs(fz[face]) + n), du, dy, dn, o) : bx(m, Math.sign(fx[face]) * (Math.abs(fx[face]) + n), y, u, dn, dy, du, o));
  const wd = (face, m, u, y, n, du, dy) => (face in fz ? decal(m, u, y, Math.sign(fz[face]) * (Math.abs(fz[face]) + n), du, dy, face) : decal(m, Math.sign(fx[face]) * (Math.abs(fx[face]) + n), y, u, du, dy, face));
  const L = { M, col, tex, bx, rng, cyl, wb, wd, atlas, W, D, H, ex, wx, wz, zf, xr, wallH, cfg, kind, allParts, hex, txt, drawing, labelTexture, roundedBox, decal, box, transform, cylinder };

  // ---- body
  if (kind === 'barrel') {
    const rise = H - wallH, N = 14, half = W / 2, arch = (x) => wallH + rise * (1 - Math.pow(x / half, 2));
    bx(PLINTH, 0, 0.13, 0, W - 0.5 + 0.12, 0.26, D - 0.12);
    for (let i = 0; i < N; i++) {
      const x0 = -xr + (wx * i) / N, x1 = x0 + wx / N, xc = (x0 + x1) / 2, top = arch(xc) - 0.2;
      bx(WALL, xc, top / 2 + 0.13, 0, x1 - x0, top - 0.26 + 0.0, wz, { uv: 2, res: 1.2 });
    }
    const segs = 18;
    for (let i = 0; i < segs; i++) {
      const xa = -half + (W * i) / segs, xb = xa + W / segs, ya = arch(xa), yb = arch(xb), xc = (xa + xb) / 2, yc = (ya + yb) / 2, len = Math.hypot(xb - xa, yb - ya) + 0.06;
      const p = bx(ROOF, 0, 0, 0, len, 0.22, D, { uv: 1.6, res: 1.4 }); transform(p, { rotZ: (Math.atan2(yb - ya, xb - xa) * 180) / Math.PI }); transform(p, { move: [xc, yc - 0.11, 0] });
    }
    bx(WALL, 0, 0.05, 0, 0.01, 0.01, 0.01); // (no-op anchor)
    cfg.archY = arch;
  } else if (kind === 'flat') {
    bx(PLINTH, 0, 0.13, 0, wx + 0.1, 0.26, wz + 0.1);
    bx(WALL, 0, wallH / 2 + 0.13, 0, wx, wallH - 0.0, wz, { uv: 2, res: 0.9 });
    // parapet with a rolled top and the roof
    const pa = 0.3;
    bx(ROOF, 0, wallH + 0.14, 0, wx - 0.1, 0.06, wz - 0.1, { uv: 1.6 });
    for (const s of [-1, 1]) { bx(TRIM, 0, wallH + 0.13 + pa / 2, s * (wz / 2 - 0.05), wx + 0.16, pa, 0.16); bx(TRIM, s * (wx / 2 - 0.05), wallH + 0.13 + pa / 2, 0, 0.16, pa, wz - 0.1); }
    bx(ACC, 0, wallH + 0.2, wz / 2 + 0.04, wx + 0.2, 0.1, 0.06); // coloured band under the parapet
  } else if (kind === 'gable') {
    bx(PLINTH, 0, 0.13, 0, wx + 0.12, 0.26, wz + 0.12);
    bx(WALL, 0, wallH / 2 + 0.13, 0, wx, wallH, wz, { uv: 1.6, res: 0.9 });
    prism(ROOF, WALL, 0, wallH + 0.13, 0, W, D, H - wallH - 0.13, { ridge: 'x', slab: 0.1, uv: 1.6, res: 0.7 });
  } else { // hip
    bx(PLINTH, 0, 0.13, 0, wx + 0.12, 0.26, wz + 0.12);
    bx(WALL, 0, wallH / 2 + 0.13, 0, wx, wallH, wz, { uv: 2, res: 0.8 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) bx(TRIM, sx * (xr - 0.02), wallH / 2 + 0.13, sz * (zf - 0.02), 0.14, wallH, 0.14);
    hipRoof(ROOF, TRIM, W, D, wallH + 0.13, H);
  }
  function hipRoof(m, trim, w, d, ye, top) {
    const xe = w / 2, ze = d / 2, rr = (w - d) / 2, h = top - ye, out = [];
    const quad = (a, b, c, e, uvs) => { // a,b bottom edge, c,e top edge; subdivided grid 4 x 3
      const Pp = [], U = [], N = [], I = [], nu = 4, nv = 3;
      const lerp = (p, q, t) => p.map((v, k) => v + (q[k] - v) * t);
      const n0 = (() => { const u = b.map((v, k) => v - a[k]), v = e.map((q, k) => q - a[k]); const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n) || 1; return n.map((q) => q / l); })();
      for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const lo = lerp(a, b, i / nu), hi = lerp(e, c, i / nu), p = lerp(lo, hi, j / nv); Pp.push(...p); N.push(...n0); U.push(uvs[0] + (uvs[2] - uvs[0]) * (i / nu), uvs[1] + (uvs[3] - uvs[1]) * (j / nv)); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = j * (nu + 1) + i; I.push(k, k + 1, k + nu + 2, k, k + nu + 2, k + nu + 1); }
      const bnds = { min: [Math.min(...Pp.filter((_, i) => i % 3 == 0)), Math.min(...Pp.filter((_, i) => i % 3 == 1)), Math.min(...Pp.filter((_, i) => i % 3 == 2))], max: [Math.max(...Pp.filter((_, i) => i % 3 == 0)), Math.max(...Pp.filter((_, i) => i % 3 == 1)), Math.max(...Pp.filter((_, i) => i % 3 == 2))] };
      const part = { material: m, positions: Pp, normals: N, uvs: U, indices: I, box: bnds }; allParts().push(part); return part;
    };
    const s = 1.6, A = (x, y, z) => [x, y, z], sl = Math.hypot(ze, h);
    // front (+z) and back (-z): trapezoids; normals point up/out. Winding set so the normal faces out.
    quad(A(-xe, ye, ze), A(xe, ye, ze), A(rr, top, 0), A(-rr, top, 0), [0, 0, w / s, sl / s]);
    quad(A(xe, ye, -ze), A(-xe, ye, -ze), A(-rr, top, 0), A(rr, top, 0), [0, 0, w / s, sl / s]);
    // sides as quads with the ridge end collapsed (a triangle)
    quad(A(xe, ye, ze), A(xe, ye, -ze), A(rr, top, 0), A(rr, top, 0), [0, 0, d / s, sl / s]);
    quad(A(-xe, ye, -ze), A(-xe, ye, ze), A(-rr, top, 0), A(-rr, top, 0), [0, 0, d / s, sl / s]);
    // fascia, soffit, ridge cap
    for (const sz of [-1, 1]) bx(trim, 0, ye - 0.05, sz * (ze - 0.04), w, 0.14, 0.08);
    for (const sx of [-1, 1]) bx(trim, sx * (xe - 0.04), ye - 0.05, 0, 0.08, 0.14, d);
    bx(trim, 0, ye - 0.1, 0, w - 0.1, 0.04, d - 0.1);
    bx(cfgRidge(), 0, top - 0.02, 0, Math.max(0.3, w - d) + 0.25, 0.1, 0.22);
  }
  function cfgRidge() { return TRIM; }

  // ---- the front
  const doorW = 1.2, doorH = 1.95;
  // steps and path
  bx(CONC, ex, 0.05, zf + 0.22, 2.0, 0.1, 0.44, { uv: 1 }); bx(CONC, ex, 0.12, zf + 0.12, 1.7, 0.08, 0.26);

  // door
  const dBase = 0.26;
  wb('+z', TRIM, ex, dBase + doorH / 2, 0.02, doorW + 0.24, doorH + 0.12, 0.06);
  wb('+z', DOOR, ex, dBase + doorH / 2 - 0.03, 0.06, doorW, doorH - 0.06, 0.05);
  for (const s of [-1, 1]) wd('+z', GLASS, ex + s * 0.27, dBase + 1.35, 0.09, 0.38, 1.0);
  wb('+z', TRIM, ex, dBase + 1.35, 0.088, 0.03, 1.04, 0.02);
  wb('+z', METAL, ex, dBase + 0.2, 0.095, doorW - 0.1, 0.22, 0.02); // kick plate
  for (const s of [-1, 1]) cyl(METAL, ex + s * 0.1, dBase + 1.0, zf + 0.14, 0.014, 0.5, 'y', 6); // push bars
  rng(ex - 0.3, ex + 0.3, 0.27, 0.3, zf + 0.1, zf + 0.44, CHAR); // doormat
  // canopy over the door with the sign above it
  const cw = Math.min(2.4, wx * 0.34), cy = cfg.canopyY ?? (dBase + doorH + 0.1);
  if (cfg.canopy !== false) { const p = bx(AWN, 0, 0, 0, cw, 0.07, 0.5, { uv: 1.2 }); transform(p, { rotX: 10 }); transform(p, { move: [ex, cy, zf + 0.25] }); }
  if (cfg.canopy !== false) { bx(AWN, ex, cy - 0.12, zf + 0.47, cw, 0.2, 0.05, { uv: 1.2 }); for (const s of [-1, 1]) bx(METAL, ex + s * (cw / 2 - 0.08), cy - 0.2, zf + 0.12, 0.03, 0.03, 0.4); }
  // door light and number plate and mailbox
  bx(WHITE, ex + doorW / 2 + 0.3, dBase + 1.85, zf + 0.06, 0.12, 0.2, 0.1); bx(col('Lamp', P.butter, 1.05), ex + doorW / 2 + 0.3, dBase + 1.85, zf + 0.12, 0.08, 0.14, 0.03);
  const np = bx(WHITE, ex - doorW / 2 - 0.3, dBase + 1.5, zf + 0.03, 0.2, 0.12, 0.03);
  // signboard on the wall above
  const sw = SWm, sy = cfg.signY ?? Math.min(cy + 0.32, wallH - 0.4);
  wb('+z', WOOD, ex, sy, 0.03, sw + 0.1, SH + 0.08, 0.06);
  wd('+z', SIGN, ex, sy, 0.065, sw, SH);
  for (const s of [-1, 1]) wb('+z', METAL, ex + s * (sw / 2 + 0.02), sy + 0.34, 0.04, 0.03, 0.08, 0.04);
  // shutter box + hanging sign
  atlas(wd('+z', ATLAS, ex + doorW / 2 + 0.75, dBase + 1.35, 0.03, 0.32, 0.32), 0);
  // front windows
  const winX = Math.min(2.2, wx / 2 - 1.25), winW = cfg.winW || 1.6, winH = cfg.winH || 1.15, winY = cfg.winY || 1.3;
  const sides = [-1, 1].map((s) => s * winX);
  function win(face, u, y, ww, hh, o = {}) {
    wb(face, TRIM, u, y, 0.03, ww + 0.16, hh + 0.16, 0.06);
    wd(face, GLASS, u, y, 0.065, ww, hh);
    wb(face, TRIM, u, y, 0.085, 0.045, hh, 0.03); wb(face, TRIM, u, y, 0.085, ww, 0.045, 0.03);
    wb(face, WHITE, u, y - hh / 2 - 0.1, 0.1, ww + 0.28, 0.06, 0.2);
    wb(face, TRIM, u, y + hh / 2 + 0.13, 0.06, ww + 0.3, 0.07, 0.1);
    if (o.box) { wb(face, POT, u, y - hh / 2 - 0.27, 0.15, ww, 0.15, 0.17); for (let i = 0; i < 4; i++) { const du = -ww / 2 + 0.2 + (i * (ww - 0.4)) / 3; wb(face, i % 2 ? FLOWER : FLOWER2, u + du, y - hh / 2 - 0.12, 0.16, 0.13, 0.13, 0.13); wb(face, GREEN, u + du + 0.07, y - hh / 2 - 0.15, 0.15, 0.1, 0.1, 0.1); } }
    if (o.shutters) for (const s of [-1, 1]) wb(face, o.shutters, u + s * (ww / 2 + 0.2), y, 0.04, 0.3, hh + 0.1, 0.05);
    if (o.grille) for (let i = 1; i < 4; i++) wb(face, METAL, u - ww / 2 + (ww * i) / 4, y, 0.1, 0.02, hh, 0.02);
  }
  L.win = win;
  sides.forEach((u, i) => win('+z', u, winY, winW, winH, { box: cfg.flowerBoxes !== false, shutters: cfg.shutters === false ? null : (i ? ACC : ACC) }));
  // posters in the left window? an A-frame board and the bench / bike / plants are added below
  // wall banner posters
  atlas(wd('+z', ATLAS, sides[0] + winW / 2 + 0.55, winY + 0.1, 0.03, 0.45, 0.6), 2);
  atlas(wd('+z', ATLAS, sides[1] - winW / 2 - 0.55, winY + 0.1, 0.03, 0.45, 0.6), 3);
  // A-frame board
  { const bz = zf + 0.3, bxp = ex + 1.5; for (const s of [-1, 1]) { const p = bx(WOODL, 0, 0, 0, 0.5, 0.7, 0.03); transform(p, { rotX: s * 9 }); transform(p, { move: [bxp, 0.38, bz + s * 0.1] }); } atlas(decal(ATLAS, bxp, 0.4, bz + 0.1 + 0.07, 0.42, 0.55, '+z'), 1); }
  // plants by the door (pots)
  for (const s of [-1, 1]) { const px = ex + s * 1.25, pz = zf + 0.28; cyl(POT, px, 0.2, pz, 0.15, 0.3, 'y', 10); cyl(WHITE, px, 0.37, pz, 0.16, 0.04, 'y', 10); bx(GREEN, px, 0.6, pz, 0.3, 0.32, 0.3); bx(GREEN2, px, 0.82, pz, 0.2, 0.2, 0.2); bx(s > 0 ? FLOWER : FLOWER2, px + 0.05, 0.9, pz + 0.1, 0.1, 0.1, 0.1); }
  // side and back walls
  const sideZ = Math.min(1.6, wz / 4);
  for (const f of ['+x', '-x']) { [-sideZ, sideZ].forEach((u, i) => win(f, u, winY + 0.1, 0.9, 1.05, { grille: true, box: i === 0 && f === '+x' })); }
  [-1, 1].forEach((s) => win('-z', s * winX, winY + 0.1, 1.2, 1.0, { grille: true }));
  // back door with a canopy
  wb('-z', DOOR, 0, 1.1, 0.04, 1.0, 1.9, 0.06); wb('-z', TRIM, 0, 1.1, 0.02, 1.14, 2.0, 0.04); bx(AWN, 0, 2.28, -zf - 0.15, 1.4, 0.07, 0.3, { uv: 1.2 });
  rng(-0.5, 0.5, 0.0, 0.26, -zf - 0.3, -zf, CONC);
  // AC outdoor units on brackets (east wall, back wall)
  const ac = (face, u, y) => { wb(face, METAL, u, y - 0.32, 0.14, 0.62, 0.04, 0.26); wb(face, WHITE, u, y, 0.14, 0.7, 0.5, 0.26); wb(face, METAL, u, y, 0.275, 0.5, 0.36, 0.02); wb(face, CHAR, u, y, 0.29, 0.1, 0.1, 0.02); wb(face, METAL, u + 0.4, y - 0.4, 0.05, 0.03, 0.8, 0.03); };
  ac('+x', 0.1, 2.2 - (cfg.acLow ? 0.9 : 0)); ac('-z', winX, 2.3);
  // drainpipes
  for (const s of [-1, 1]) { const px = s * (xr + 0.05), pz = zf + 0.05; cyl(WHITE, px, wallH / 2 + 0.15, pz, 0.04, wallH - 0.1, 'y', 6); cyl(WHITE, px, wallH + 0.1, pz, 0.05, 0.1, 'y', 6); for (const y of [0.6, 1.6, 2.5]) bx(METAL, px, y, pz, 0.1, 0.03, 0.1); }
  cyl(WHITE, xr + 0.05, wallH / 2 + 0.15, -zf - 0.05, 0.04, wallH - 0.1, 'y', 6);
  // bench, bicycle, bin
  const bnx = ex - 2.7, bnz = zf + 0.28;
  rng(bnx - 0.5, bnx + 0.5, 0.42, 0.47, bnz - 0.18, bnz + 0.18, WOODL); rng(bnx - 0.5, bnx + 0.5, 0.58, 0.9, bnz - 0.2, bnz - 0.17, WOODL);
  for (const s of [-1, 1]) { rng(bnx + s * 0.45 - 0.02, bnx + s * 0.45 + 0.02, 0.0, 0.42, bnz - 0.18, bnz + 0.18, METAL); rng(bnx + s * 0.45 - 0.02, bnx + s * 0.45 + 0.02, 0.42, 0.9, bnz - 0.21, bnz - 0.17, METAL); }
  { const bxp = xr - 1.0, bzp = zf + 0.3; for (const s of [-1, 1]) cylinder(CHAR, bxp + s * 0.42, 0.26, bzp, 0.26, 0.04, { axis: 'z', seg: 12, res: 5 }); rng(bxp - 0.4, bxp + 0.4, 0.3, 0.34, bzp - 0.02, bzp + 0.02, ACC2); rng(bxp - 0.19, bxp - 0.15, 0.3, 0.62, bzp - 0.02, bzp + 0.02, ACC2); rng(bxp - 0.3, bxp - 0.1, 0.62, 0.66, bzp - 0.05, bzp + 0.05, CHAR); rng(bxp + 0.38, bxp + 0.42, 0.78, 0.8, bzp - 0.2, bzp + 0.2, CHAR); rng(bxp + 0.38, bxp + 0.42, 0.3, 0.78, bzp - 0.02, bzp + 0.02, ACC2); }
  // roof extras for non-flat bodies: vents; flat gets a water tank
  if (kind === 'flat') {
    if (!cfg.noTank) { const tx = -xr + 1.0, tz = -zf + 1.0, ty = wallH + 0.14; for (const a of [-1, 1]) for (const b of [-1, 1]) bx(METAL, tx + a * 0.35, ty + 0.25, tz + b * 0.35, 0.05, 0.5, 0.05);
    cyl(col('Tank', P.sky, 0.9), tx, ty + 0.9, tz, 0.5, 0.8, 'y', 12); cyl(METAL, tx, ty + 1.34, tz, 0.52, 0.06, 'y', 12); cyl(METAL, tx, ty + 1.5, tz, 0.06, 0.26, 'y', 8); }
    const ty = wallH + 0.14;
    cyl(WHITE, xr - 1, ty + 0.2, zf - 1.2, 0.12, 0.4, 'y', 8); cyl(WHITE, xr - 1.4, ty + 0.2, zf - 1.2, 0.12, 0.4, 'y', 8);
  } else if (kind === 'hip' || kind === 'gable') {
    cyl(WHITE, xr - 1.0, H - 0.35, -0.6, 0.1, 0.5, 'y', 8); cyl(METAL, xr - 1.0, H - 0.07, -0.6, 0.15, 0.05, 'y', 8);
    bx(col('Brick', P.clay, 0.95), -xr + 1.1, H - 0.4, -0.5, 0.42, 0.7, 0.42); bx(METAL, -xr + 1.1, H - 0.1, -0.5, 0.5, 0.06, 0.5);
  }
  if (cfg.extras) await cfg.extras(L);
  return { materials, textures };
}
