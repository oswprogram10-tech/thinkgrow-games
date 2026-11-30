import { P, box, cyl, registry, common, atlas, sign, txt, goods, awningTex, face, win, awning, tank, ac, bicycle, pot, pipe, transform } from './_rb.mjs';
import { plasterTexture, glassTexture, concreteTexture } from '../../style.mjs';

/** Generic small shophouse: shops along the front, door at row.entrance.x, floors above with windows.
 * o: {wall, shops:[{x0,x1,kind,name,bg,fg,awn:[c1,c2]}], core:bool, seed, houseNo, vend:{x}} */
export async function shophouse(row, o) {
  const W = row.w, D = row.d, DX = row.entrance.x, R = registry(), hw = (W - 0.5) / 2, zf = D / 2 - 0.55, zb = -D / 2 + 0.2, cz = (zf + zb) / 2, bd = zf - zb, hb = 4.85;
  const items = [];
  o.shops.forEach((s, i) => { items.push({ k: 'sign' + i, x: 0, y: i * 66, w: 256, h: 64, svg: sign(256, 64, s.name, { bg: s.bg, fg: s.fg, border: '#fffaf0', size: 34, sub: s.sub, subSize: 11 }) });
    items.push({ k: 'goods' + i, x: (i % 2) * 250, y: 262 + Math.floor(i / 2) * 124, w: 240, h: 120, svg: goods(240, 120, s.kind, 5 + i * 3) }); });
  items.push(
    { k: 'open', x: 260, y: 140, w: 96, h: 40, svg: sign(96, 40, '영업중', { bg: '#fffaf0', fg: '#c0605a', border: '#e7a3a3', size: 24 }) },
    { k: 'num', x: 360, y: 140, w: 64, h: 32, svg: sign(64, 32, o.houseNo || '12-3', { bg: '#dfeee8', fg: '#4a6a5c', border: '#7fae9a', size: 20, rx: 4 }) },
    { k: 'menu', x: 260, y: 0, w: 100, h: 130, svg: `<rect width="100" height="130" rx="6" fill="#4f5a52"/><rect x="5" y="5" width="90" height="120" rx="4" fill="#3f4a44"/>${txt(50, 30, o.menuTitle || '오늘의 추천', 18, '#f7d9dc')}<circle cx="30" cy="62" r="9" fill="#f2a9b4"/><circle cx="55" cy="55" r="9" fill="#f0d27a"/><circle cx="74" cy="66" r="8" fill="#d6b8e6"/>${txt(50, 100, '세일 20%', 13, '#fffaf0')}${txt(50, 118, '신선 특가', 13, '#fffaf0')}` },
    { k: 'push', x: 430, y: 140, w: 70, h: 50, svg: `<rect width="70" height="50" fill="#e9e1cf"/>${txt(35, 30, 'PUSH', 22, '#8a7f6c')}` },
    { k: 'mail', x: 370, y: 0, w: 60, h: 60, svg: `<rect width="60" height="60" rx="5" fill="#d98a82"/><rect x="8" y="22" width="44" height="6" rx="2" fill="#7a3f3a"/>${txt(30, 48, '우편', 13, '#fffaf0')}` },
    { k: 'fan', x: 440, y: 0, w: 64, h: 64, svg: `<rect width="64" height="64" fill="#e6e8ea"/><circle cx="32" cy="32" r="26" fill="#cfd3d6"/><circle cx="32" cy="32" r="22" fill="none" stroke="#a8adb2" stroke-width="2"/><circle cx="32" cy="32" r="14" fill="none" stroke="#a8adb2" stroke-width="2"/><circle cx="32" cy="32" r="5" fill="#a8adb2"/>` },
    { k: 'tile', x: 260, y: 196, w: 128, h: 60, svg: Array.from({ length: 8 }, (_, i) => `<rect x="${(i % 4) * 32 + 1}" y="${Math.floor(i / 4) * 30 + 1}" width="30" height="28" fill="${i % 3 ? '#e4d8c8' : '#d6c8b6'}"/>`).join('') },
    { k: 'vend', x: 400, y: 196, w: 100, h: 60, svg: `<rect width="100" height="60" fill="#9cc3d6"/>` + Array.from({ length: 12 }, (_, i) => `<rect x="${6 + (i % 6) * 15}" y="${6 + Math.floor(i / 6) * 22}" width="11" height="18" rx="2" fill="${['#f2a9b4', '#f0d27a', '#9ccdb9', '#fffaf0', '#d6b8e6', '#e48f86'][i % 6]}"/>`).join('') });
  const A = atlas(512, items), r = A.r;
  await R.tex('wall', plasterTexture(o.wall, { seed: 5 + (o.seed || 0) }));
  await R.tex('glass', glassTexture({ tint: [182, 208, 224] }));
  await R.tex('conc', concreteTexture(P.warmGrey, { joint: 0.5 }));
  await R.tex('atlas', A.tex);
  await R.tex('stripe0', awningTex(o.shops[0].awn[0], o.shops[0].awn[1]));
  if (o.shops[1]) await R.tex('stripe1', awningTex(o.shops[1].awn[0], o.shops[1].awn[1]));
  common(R); R.color('roof', [150, 168, 176]); R.color('trim', o.trim || P.ivory); R.color('core', o.core || P.sky);
  const M = { ...R.id, sill: R.id.ivory, pot: R.id.walnut }, F = face('+z', zf);
  // body
  box(R.id.conc, 0, 0.1, cz, W - 0.1, 0.2, bd + 0.2, { uv: 1 });
  box(R.id.wall, 0, hb / 2 + 0.1, cz, hw * 2, hb - 0.1, bd, { uv: 1.2, res: 0.9 });
  box(R.id.roof, 0, hb + 0.01, cz, hw * 2 - 0.2, 0.04, bd - 0.2);
  for (const sz of [-1, 1]) box(R.id.trim, 0, hb + 0.06, cz + sz * (bd / 2 + 0.07), hw * 2 + 0.24, 0.14, 0.12);
  for (const sx of [-1, 1]) box(R.id.trim, sx * (hw + 0.06), hb + 0.06, cz, 0.12, 0.14, bd + 0.2);
  box(R.id.trim, 0, hb - 0.12, cz, hw * 2 + 0.2, 0.06, bd + 0.15);
  for (const y of [2.5, 3.75]) box(R.id.trim, 0, y, cz, hw * 2 + 0.08, 0.07, bd + 0.08);
  // shops
  o.shops.forEach((s, i) => {
    const w = s.x1 - s.x0, c = (s.x0 + s.x1) / 2, sw = w - 0.25, sy = 1.2, sh = 1.1, st = R.id['stripe' + Math.min(i, 1)];
    box(R.id.conc, c, 0.34, zf + 0.025, w, 0.5, 0.05, { uv: 0.5 }); F.at(R.id.atlas, r.tile, c, 0.32, 0.054, w - 0.05, 0.45);
    F.at(R.id.atlas, r['goods' + i], c, sy, 0.012, sw, sh);
    F.box(R.id.frame, c, sy + sh / 2 + 0.03, 0.04, sw + 0.12, 0.06, 0.07); F.box(R.id.frame, c, sy - sh / 2 - 0.03, 0.04, sw + 0.12, 0.06, 0.07);
    for (const k of [-1, 1]) F.box(R.id.frame, c + k * (sw / 2 + 0.03), sy, 0.04, 0.06, sh + 0.1, 0.07);
    const nm = Math.max(1, Math.round(sw / 1.3)); for (let k = 1; k < nm; k++) F.box(R.id.frame, c - sw / 2 + k * sw / nm, sy, 0.035, 0.04, sh, 0.05);
    F.box(R.id.steel, c, 1.94, 0.07, sw + 0.16, 0.2, 0.14); for (let k = 0; k < 4; k++) F.box(R.id.grey, c, 1.88 + k * 0.045, 0.145, sw + 0.12, 0.012, 0.01);
    F.box(R.id.wall, c, 2.3, 0.09, w - 0.1, 0.4, 0.1); F.at(R.id.atlas, r['sign' + i], c, 2.3, 0.145, w - 0.22, Math.min(0.34, (w - 0.22) / 4));
    awning({ ...M, stripe: st }, s.x0 + 0.06, s.x1 - 0.06, 1.78, zf, 0.56, 0.26);
  });
  // door
  const dw = 0.95; F.box(R.id.frame, DX, 1.02, 0.03, dw + 0.12, 2.04, 0.06); F.box(R.id.mint, DX, 1.0, 0.045, dw, 1.98, 0.05);
  F.at(R.id.glass, { u0: 0, v0: 0, u1: 1, v1: 1 }, DX, 1.28, 0.075, dw * 0.7, 1.15); F.box(R.id.mint, DX, 0.28, 0.075, dw * 0.8, 0.45, 0.012);
  F.at(R.id.atlas, r.push, DX + 0.3, 1.02, 0.078, 0.2, 0.12); F.box(R.id.steel, DX - 0.33, 1.0, 0.1, 0.03, 0.5, 0.03);
  F.at(R.id.atlas, r.open, DX, 1.82, 0.078, 0.34, 0.14); F.box(R.id.mint, DX, 2.14, 0.05, dw + 0.2, 0.12, 0.1);
  box(R.id.mint, DX, 2.25, zf + 0.275, 1.3, 0.06, 0.55); box(R.id.ivory, DX, 2.2, zf + 0.55, 1.3, 0.08, 0.03);
  for (const s of [-1, 1]) box(R.id.steel, DX + s * 0.6, 2.1, zf + 0.45, 0.02, 0.2, 0.02);
  box(R.id.conc, DX, 0.07, zf + 0.2, 1.3, 0.14, 0.4, { uv: 0.5 }); box(R.id.conc, DX, 0.03, zf + 0.4, 1.4, 0.06, 0.4, { uv: 0.5 });
  cyl(R.id.yellow, DX - 0.62, 2.05, zf + 0.05, 0.05, 0.1, 8);
  F.at(R.id.atlas, r.num, DX + 0.7, 1.58, 0.02, 0.2, 0.1); F.box(R.id.red, DX + 0.72, 1.25, 0.03, 0.14, 0.14, 0.05); F.at(R.id.atlas, r.mail, DX + 0.72, 1.25, 0.056, 0.12, 0.12);
  // street dressing
  const s0 = o.shops[0], mx = (s0.x0 + s0.x1) / 2 + 0.3;
  { const a = box(R.id.dark, mx, 0.4, zf + 0.5, 0.45, 0.78, 0.04); transform(a, { rotX: 8, about: [mx, 0, zf + 0.5] }); const d = F.at(R.id.atlas, r.menu, mx, 0.42, 0.53, 0.4, 0.52); transform(d, { rotX: 8, about: [mx, 0, zf + 0.53] }); }
  const bx = s0.x0 + 0.3; for (let i = 0; i < 3; i++) { cyl(i % 2 ? R.id.sky : R.id.peach, bx + i * 0.34, 0.18, zf + 0.3, 0.13, 0.34, 8); for (let k = 0; k < 3; k++) box([R.id.pink, R.id.yellow, R.id.lilac][(i + k) % 3], bx + i * 0.34 + (k - 1) * 0.07, 0.43 + (k % 2) * 0.05, zf + 0.3, 0.09, 0.14, 0.09); }
  const lx = o.shops[o.shops.length - 1].x1 - 0.5; box(R.id.wood, lx, 0.1, zf + 0.4, 0.4, 0.2, 0.28); box(R.id.wood, lx, 0.28, zf + 0.4, 0.34, 0.16, 0.24); box(R.id.leaf, lx, 0.4, zf + 0.4, 0.28, 0.08, 0.2);
  if (o.vend != null) { F.box(R.id.mint, o.vend, 0.8, 0.2, 0.7, 1.6, 0.4); F.at(R.id.atlas, r.vend, o.vend, 1.0, 0.402, 0.6, 0.62); F.box(R.id.dark, o.vend, 0.35, 0.402, 0.3, 0.1, 0.01); }
  bicycle(M, DX - 0.9, zf + 0.5, 0); pot(M, DX + 0.55, zf + 0.25, 0.11, 0.2);
  // upper floors
  const gaps = o.gaps || []; const n = Math.max(2, Math.round((hw * 2) / 1.5)); let k = 0;
  for (const [fy, fi] of [[3.12, 0], [4.4, 1]]) for (let i = 0; i < n; i++) { const x = -hw + (hw * 2) * (i + 0.5) / n; if (gaps.some((g) => Math.abs(g - x) < 0.7)) continue;
    win(F, M, x, fy, 0.8, 0.85, { shut: [R.id.mint, R.id.peach, R.id.sky][(o.seed || 0) % 3], flower: ++k }); if (fi === 0 && i === n - 1) { ac(F, M, x + 0.0, 2.7, 0.55); } }
  for (const [dir, base] of [['+x', hw], ['-x', -hw]]) { const S = face(dir, base); for (const fy of [3.1, 4.4]) for (const z of [cz - 1.0, cz + 0.8]) win(S, M, z * (dir === '+x' ? -1 : 1), fy, 0.6, 0.8, { cheap: true }); pipe(M, dir === '+x' ? hw : -hw, zb + 0.05, 0.2, hb, 0.03); }
  const B = face('-z', zb); for (const fy of [3.1, 4.4]) for (let i = 0; i < n; i++) win(B, M, -hw + (hw * 2) * (i + 0.5) / n, fy, 0.7, 0.8, { cheap: true });
  box(R.id.mint, hw - 0.9, 1.0, zb - 0.03, 0.9, 2.0, 0.06); ac(B, M, -hw + 0.7, 2.7, 0.55);
  pipe(M, -hw + 0.0, zf + 0.04, 0.2, hb, 0.03);
  // roof
  tank(M, -hw + 0.9, hb, zb + 0.8, 0.3, 0.3); box(R.id.wall, hw - 1.0, hb + 0.18, zb + 0.8, 0.6, 0.36, 0.5); box(R.id.mint, hw - 1.0, hb + 0.37, zb + 0.8, 0.7, 0.04, 0.6); box(R.id.ivory, hw - 1.0, hb + 0.18, zb + 1.06, 0.3, 0.3, 0.03);
  cyl(R.id.steel, 0, hb + 0.15, cz, 0.06, 0.3, 8); cyl(R.id.steel, 0, hb + 0.32, cz, 0.1, 0.04, 8);
  box(R.id.steel, 0.4, hb + 0.25, cz + 0.8, 0.015, 0.5, 0.015); box(R.id.steel, 0.4, hb + 0.4, cz + 0.8, 0.3, 0.015, 0.015);
  if (o.core) { // stair core tower
    const cw = 1.2, cx = DX; box(R.id.core, cx, (hb + 0.5) / 2, zf + 0.09, cw, hb + 0.5, 0.18, { uv: 1 }); box(R.id.ivory, cx, hb + 0.52, zf + 0.09, cw + 0.1, 0.06, 0.28);
    for (const fy of [3.1, 4.4]) { F.box(R.id.frame, cx, fy, 0.2, 0.46, 0.9, 0.04); F.decal(R.id.glass, cx, fy, 0.226, 0.38, 0.82); F.box(R.id.frame, cx, fy - 0.5, 0.24, 0.56, 0.05, 0.1); }
  }
  return R.out();
}
