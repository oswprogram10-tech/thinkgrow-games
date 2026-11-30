import { P, box, cyl, registry, common, atlas, sign, txt, awningTex, face, win, tank, ac, bicycle, pot, pipe, transform } from './_rb.mjs';
import { plasterTexture, brickTexture, glassTexture, concreteTexture } from '../../style.mjs';

/** Apartment blocks. o: {floors, ph, brick, wall, trim, coreC, coreX, coreW, cols:[{x,w,bal:[floors]|null}], gallery, lite, name, unit, doorNums:[...], shutC, balW} */
export async function apartment(row, o) {
  const W = row.w, D = row.d, H = row.h, DX = row.entrance.x, R = registry(), hw = (W - 0.5) / 2, zb = -D / 2 + 0.2;
  const gal = !!o.gallery, zf = D / 2 - (gal ? 1.05 : 0.85), cz = (zf + zb) / 2, bd = zf - zb, hb = H - (o.topGap ?? 0.42), ph = o.ph ?? 0.25, N = o.floors, fh = (hb - ph) / N;
  const cw = o.coreW ?? 1.3, cx = o.coreX ?? DX, zc = D / 2 - 0.45, cdep = zc - zf;
  const numCell = (i, t) => ({ k: 'n' + i, x: 260 + (i % 4) * 60, y: 90 + Math.floor(i / 4) * 30, w: 56, h: 26, svg: sign(56, 26, t, { bg: '#fffaf0', fg: '#5d5144', border: '#c9b99a', size: 17, rx: 4 }) });
  const nums = o.doorNums || ['101', '102', '103', '104', '201', '202', '203', '204'];
  const A = atlas(512, [
    { k: 'sign', x: 0, y: 0, w: 256, h: 64, svg: sign(256, 64, o.name, { bg: o.signBg || '#e4efe9', fg: o.signFg || '#3f6b5a', border: '#fffaf0', size: 34, sub: o.sub, subSize: 11 }) },
    { k: 'unit', x: 0, y: 70, w: 120, h: 40, svg: sign(120, 40, o.unit, { bg: '#fffaf0', fg: '#8a6a4a', border: '#e0c9a0', size: 24 }) },
    { k: 'panel', x: 0, y: 120, w: 128, h: 48, svg: `<rect width="128" height="48" fill="${o.panelC || '#bfe0d2'}"/>` + Array.from({ length: 16 }, (_, i) => `<rect x="${i * 8 + 1}" y="6" width="5" height="36" rx="2" fill="#fffaf0" opacity="0.9"/>`).join('') + `<rect y="0" width="128" height="6" fill="#fffaf0"/><rect y="42" width="128" height="6" fill="#fffaf0" opacity="0.8"/>` },
    { k: 'door', x: 140, y: 70, w: 64, h: 128, svg: `<rect width="64" height="128" fill="${o.doorC || '#a6c9b8'}"/><rect x="6" y="6" width="52" height="116" rx="3" fill="none" stroke="#fffaf0" stroke-width="3" opacity="0.8"/><circle cx="32" cy="42" r="3.5" fill="#6a6f72"/><rect x="48" y="60" width="4" height="22" rx="2" fill="#c9cbcc"/><rect x="20" y="20" width="24" height="10" rx="2" fill="#fffaf0"/>` },
    { k: 'mail', x: 0, y: 176, w: 128, h: 60, svg: `<rect width="128" height="60" rx="5" fill="#cfd6da"/>` + Array.from({ length: 8 }, (_, i) => `<rect x="${6 + (i % 4) * 30}" y="${6 + Math.floor(i / 4) * 26}" width="26" height="22" rx="2" fill="${i % 2 ? '#e8b4a6' : '#a8c6dc'}"/><rect x="${10 + (i % 4) * 30}" y="${12 + Math.floor(i / 4) * 26}" width="18" height="4" fill="#4a4e52"/>`).join('') },
    { k: 'fan', x: 212, y: 70, w: 64, h: 64, svg: `<rect width="64" height="64" fill="#e6e8ea"/><circle cx="32" cy="32" r="26" fill="#cfd3d6"/><circle cx="32" cy="32" r="22" fill="none" stroke="#a8adb2" stroke-width="2"/><circle cx="32" cy="32" r="14" fill="none" stroke="#a8adb2" stroke-width="2"/><circle cx="32" cy="32" r="5" fill="#a8adb2"/>` },
    { k: 'plate', x: 140, y: 205, w: 64, h: 32, svg: sign(64, 32, o.house || '12-3', { bg: '#dfeee8', fg: '#4a6a5c', border: '#7fae9a', size: 20, rx: 4 }) },
    { k: 'slit', x: 212, y: 140, w: 40, h: 100, svg: `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9dde6"/><stop offset="1" stop-color="#9fb9c8"/></linearGradient></defs><rect width="40" height="100" fill="url(#g)"/>` + Array.from({ length: 5 }, (_, i) => `<rect y="${i * 20}" width="40" height="3" fill="#fff" opacity="0.55"/>`).join('') + `<polygon points="22,0 34,0 12,100 0,100" fill="#fff" opacity="0.15"/>` },
    ...nums.map((t, i) => numCell(i, t)),
  ]);
  const r = A.r;
  await R.tex('wall', o.brick ? brickTexture(o.wall, { rows: 12, seed: 7 }) : plasterTexture(o.wall, { seed: 9 }));
  await R.tex('glass', glassTexture({ tint: [182, 208, 224] }));
  await R.tex('conc', concreteTexture(P.warmGrey, { joint: 0.5 }));
  await R.tex('atlas', A.tex);
  common(R); R.color('roof', [150, 168, 176]); R.color('trim', o.trim || P.ivory); R.color('core', o.coreC || P.sky); R.color('door', o.doorC2 || P.mint);
  const M = { ...R.id, sill: R.id.ivory, pot: R.id.walnut }, F = face('+z', zf), FZ = face('+z', zc), wuv = o.brick ? 1.2 : 1.5;
  const wy = (f) => ph + f * fh + fh * 0.55, wh = Math.min(0.9, fh * 0.55), nW = o.lite || o.cheapWin ? { cheap: true } : {};
  // body
  box(R.id.conc, 0, ph / 2, cz, hw * 2 + 0.3, ph, bd + 0.35, { uv: 1 });
  box(R.id.wall, 0, ph + (hb - ph) / 2, cz, hw * 2, hb - ph, bd, { uv: wuv, res: 1.6 });
  box(R.id.roof, 0, hb + 0.01, cz, hw * 2 - 0.2, 0.04, bd - 0.2);
  for (const sz of [-1, 1]) box(R.id.trim, 0, hb + 0.06, cz + sz * (bd / 2 + 0.07), hw * 2 + 0.24, 0.14, 0.12);
  for (const sx of [-1, 1]) box(R.id.trim, sx * (hw + 0.06), hb + 0.06, cz, 0.12, 0.14, bd + 0.2);
  box(R.id.trim, 0, hb - 0.12, cz, hw * 2 + 0.16, 0.06, bd + 0.12);
  for (let f = 1; f < N; f++) box(R.id.trim, 0, ph + f * fh, cz, hw * 2 + 0.08, 0.06, bd + 0.08);
  // core (stair tower)
  box(R.id.core, cx, (H - 0.1) / 2 + 0.05, zf + cdep / 2, cw, H - 0.1, cdep, { uv: 1.2, res: 2 }); box(R.id.trim, cx, H - 0.06, zf + cdep / 2, cw + 0.12, 0.08, cdep + 0.12);
  for (let f = 1; f < N; f++) { const y = ph + f * fh + 0.2 - fh * 0.0; FZ.box(R.id.frame, cx, y + 0.35, 0.02, 0.5, 0.9, 0.03); FZ.at(R.id.atlas, r.slit, cx, y + 0.35, 0.037, 0.42, 0.82); FZ.box(R.id.trim, cx, y - 0.12, 0.06, 0.62, 0.05, 0.1); }
  // entrance
  FZ.box(R.id.frame, DX, ph + 1.02, 0.03, 1.1, 2.04, 0.06); FZ.box(R.id.door, DX, ph + 1.0, 0.05, 0.96, 2.0, 0.04); FZ.at(R.id.glass, { u0: 0, v0: 0, u1: 1, v1: 1 }, DX, ph + 1.25, 0.075, 0.7, 1.1); FZ.box(R.id.steel, DX + 0.36, ph + 1.0, 0.1, 0.03, 0.5, 0.03);
  const cd = D / 2 - zc - 0.03; box(R.id.mint, DX, ph + 2.28, zc + cd / 2, 1.5, 0.06, cd); box(R.id.trim, DX, ph + 2.22, zc + cd, 1.5, 0.08, 0.03);
  for (const s of [-1, 1]) box(R.id.steel, DX + s * 0.68, ph + 2.1, zc + cd - 0.04, 0.02, 0.2, 0.02);
  box(R.id.conc, DX, 0.07, zc + 0.2, 1.4, 0.14, 0.4, { uv: 0.5 }); box(R.id.conc, DX, 0.03, zc + 0.33, 1.6, 0.06, 0.26, { uv: 0.5 });
  cyl(R.id.yellow, DX - 0.7, ph + 2.05, zc + 0.05, 0.05, 0.1, 8);
  FZ.at(R.id.atlas, r.sign, cx, ph + 2.75, 0.02, Math.min(cw - 0.1, 1.2), 0.3); if (o.unit) FZ.at(R.id.atlas, r.unit, cx - 0.0, ph + 2.45, 0.02, 0.4, 0.13);
  FZ.at(R.id.atlas, r.mail, DX - 0.72, ph + 1.1, 0.025, 0.28, 0.14); FZ.at(R.id.atlas, r.plate, DX + 0.72, ph + 1.55, 0.025, 0.2, 0.1);
  // windows and balconies per column
  const bal = (x, f, w) => {
    const y = ph + f * fh, bz = gal ? 0 : zf + 0.3;
    box(R.id.conc, x, y + 0.04, zf + 0.3, w, 0.08, 0.6, { uv: 0.5 });
    F.box(R.id.sage, x, y + 0.36, 0.6, w, 0.5, 0.05); F.at(R.id.atlas, r.panel, x, y + 0.36, 0.626, w - 0.05, 0.46);
    if (!o.lite) for (const s of [-1, 1]) F.box(R.id.sage, x + s * (w / 2 - 0.025), y + 0.36, 0.3, 0.05, 0.5, 0.6);
    F.box(R.id.trim, x, y + 0.63, 0.6, w + 0.04, 0.04, 0.07);
    if (!o.lite) { F.box(R.id.steel, x, y + 1.18, 0.5, w - 0.1, 0.02, 0.02); for (let k = 0; k < 2; k++) F.box([R.id.pink, R.id.white, R.id.sky][(k + f) % 3], x - 0.15 + k * 0.3, y + 1.0, 0.5, 0.22, 0.3, 0.02); }
  };
  const colsF = o.cols;
  for (let f = 0; f < N; f++) for (const c of colsF) {
    const x = c.x, balc = c.bal && c.bal.includes(f);
    if (balc) { win(F, M, x, ph + f * fh + 0.72, c.w * 0.62, 1.15, { ...nW, noBar: true }); bal(x, f, c.w + 0.1); }
    else win(F, M, x, wy(f), c.w, wh, { ...nW, shut: !o.lite && c.shut ? R.id[c.shut] : undefined, flower: !o.lite && c.fl && f > 0 ? f * 3 + x * 7 : undefined, grille: !o.lite && f === 0 && c.grille });
  }
  if (!o.lite) for (const c of colsF) if (c.ac != null) ac(F, M, c.x + c.ac, ph + c.acF * fh + 0.3, 0.55), F.at(R.id.atlas, r.fan, c.x + c.ac, ph + c.acF * fh + 0.3, 0.262, 0.32, 0.32);
  // sides, back
  for (const [dir, base, sg] of [['+x', hw, 1], ['-x', -hw, -1]]) { const S = face(dir, base); for (let f = 0; f < N; f++) for (const z of (o.sideOne ? [cz - bd * 0.05] : [cz - bd * 0.25, cz + bd * 0.2])) win(S, M, z * sg, wy(f), 0.6, wh, { cheap: true }); pipe(M, sg * hw, zb + 0.05, 0.2, hb, 0.03); }
  const B = face('-z', zb), nb = o.nbBack ?? Math.max(3, Math.round(hw * 2 / 1.5));
  for (let f = 0; f < N; f++) for (let i = 0; i < nb; i++) win(B, M, -hw + (hw * 2) * (i + 0.5) / nb, wy(f), 0.7, wh, { cheap: true });
  box(R.id.door, hw - 0.9, ph + 1.0, zb - 0.03, 0.9, 2.0, 0.06); ac(B, M, -hw + 0.7, ph + 0.3 + fh, 0.55);
  // ground dressing
  bicycle(M, DX - 1.3 > -hw ? DX - 1.3 : DX + 1.3, zc + 0.35, 0); pot(M, DX + 0.95, zc + 0.2, 0.11, 0.22); pot(M, DX - 0.95, zc + 0.2, 0.11, 0.22);
  // roof
  tank(M, -hw + 0.9, hb, zb + 0.8, 0.32, 0.3); box(R.id.wall, hw - 1.0, hb + 0.17, zb + 0.9, 0.6, 0.34, 0.5); box(R.id.mint, hw - 1.0, hb + 0.35, zb + 0.9, 0.7, 0.04, 0.6);
  cyl(R.id.steel, 0.6, hb + 0.15, cz, 0.06, 0.3, 8); cyl(R.id.steel, 0.6, hb + 0.32, cz, 0.1, 0.04, 8);
  return { M, R, A, r, F, FZ, o, ph, fh, hb, hw, zf, zb, zc, cz, bd, cx, cw, N, H, D, W, DX };
}

