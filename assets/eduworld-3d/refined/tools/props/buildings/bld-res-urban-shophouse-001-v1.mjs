import { P, box, cyl, registry, common, atlas, sign, txt, goods, awningTex, face, win, awning, tank, ac, bicycle, pot, pipe, flowerBox, transform } from './_rb.mjs';
import { plasterTexture, glassTexture, concreteTexture } from '../../style.mjs';

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, DX = row.entrance.x, R = registry();
  const A = atlas(512, [
    { k: 'sign', x: 0, y: 0, w: 256, h: 64, svg: sign(256, 64, '꽃집 · 은서네', { bg: '#f7d9dc', fg: '#9a4b5b', border: '#fffaf0', size: 36 }) },
    { k: 'goods', x: 0, y: 70, w: 240, h: 130, svg: goods(240, 130, 'flowers', 5) },
    { k: 'open', x: 260, y: 0, w: 96, h: 40, svg: sign(96, 40, '영업중', { bg: '#fffaf0', fg: '#c0605a', border: '#e7a3a3', size: 24 }) },
    { k: 'num', x: 260, y: 48, w: 64, h: 32, svg: sign(64, 32, '12-3', { bg: '#dfeee8', fg: '#4a6a5c', border: '#7fae9a', size: 20, rx: 4 }) },
    { k: 'menu', x: 340, y: 90, w: 100, h: 130, svg: `<rect width="100" height="130" rx="6" fill="#4f5a52"/><rect x="5" y="5" width="90" height="120" rx="4" fill="#3f4a44"/>${txt(50, 30, '오늘의 꽃', 20, '#f7d9dc')}<circle cx="30" cy="62" r="9" fill="#f2a9b4"/><circle cx="55" cy="55" r="9" fill="#f0d27a"/><circle cx="74" cy="66" r="8" fill="#d6b8e6"/>${txt(50, 100, '장미 3,000원', 13, '#fffaf0')}${txt(50, 118, '안개 2,000원', 13, '#fffaf0')}` },
    { k: 'push', x: 260, y: 90, w: 70, h: 50, svg: `<rect width="70" height="50" fill="#e9e1cf"/>${txt(35, 30, 'PUSH', 22, '#8a7f6c')}` },
    { k: 'fan', x: 260, y: 150, w: 64, h: 64, svg: `<rect width="64" height="64" fill="#e6e8ea"/><circle cx="32" cy="32" r="26" fill="#cfd3d6"/><circle cx="32" cy="32" r="22" fill="none" stroke="#a8adb2" stroke-width="2"/><circle cx="32" cy="32" r="14" fill="none" stroke="#a8adb2" stroke-width="2"/><circle cx="32" cy="32" r="5" fill="#a8adb2"/>` },
    { k: 'tile', x: 0, y: 220, w: 128, h: 64, svg: Array.from({ length: 8 }, (_, i) => `<rect x="${(i % 4) * 32 + 1}" y="${Math.floor(i / 4) * 32 + 1}" width="30" height="30" fill="${i % 3 ? '#e8cfc4' : '#dcc0b4'}"/>`).join('') },
    { k: 'mail', x: 340, y: 0, w: 60, h: 60, svg: `<rect width="60" height="60" rx="5" fill="#d98a82"/><rect x="8" y="22" width="44" height="6" rx="2" fill="#7a3f3a"/>${txt(30, 48, '우편', 13, '#fffaf0')}` },
  ]);
  await R.tex('wall', plasterTexture([246, 222, 208], { seed: 5 }));
  await R.tex('glass', glassTexture({ tint: [182, 208, 224] }));
  await R.tex('conc', concreteTexture(P.warmGrey, { joint: 0.5 }));
  await R.tex('atlas', A.tex);
  await R.tex('stripe', awningTex('#bfe3d2', '#fffaf0'));
  common(R); R.color('roof', [150, 168, 176]); R.color('boardc', [247, 217, 220]);
  const M = { ...R.id, sill: R.id.ivory, pot: R.id.walnut }, r = A.r;
  const zf = 2.0, bw = 1.6, F = face('+z', zf), hb = 4.85;
  // body
  box(R.id.conc, 0, 0.1, -0.25, 3.2, 0.2, 4.7, { uv: 1 });
  box(R.id.wall, 0, hb / 2 + 0.1, (zf - 2.4) / 2, 3.0, hb - 0.1, 4.4, { uv: 1.2, res: 0.9 });
  { const cz = (zf - 2.4) / 2; for (const sz of [-1, 1]) box(R.id.ivory, 0, hb + 0.06, cz + sz * 2.24, 3.24, 0.14, 0.12); for (const sx of [-1, 1]) box(R.id.ivory, sx * 1.56, hb + 0.06, cz, 0.12, 0.14, 4.4); }
  box(R.id.ivory, 0, hb - 0.12, (zf - 2.4) / 2, 3.2, 0.06, 4.55);   // cornice band
  box(R.id.wall, 0, hb - 0.06, (zf - 2.4) / 2, 3.0, 0.1, 4.4);
  box(R.id.roof, 0, hb + 0.01, (zf - 2.4) / 2 - 0.02, 2.8, 0.04, 4.2);
  for (const y of [2.5, 3.75]) box(R.id.ivory, 0, y, (zf - 2.4) / 2, 3.1, 0.07, 4.42);   // floor bands
  // storefront: stall riser, window with flowers, shutter box, sign, awning
  box(R.id.conc, -0.62, 0.34, zf + 0.025, 1.7, 0.5, 0.05, { uv: 0.5 });
  F.at(R.id.atlas, r.tile, -0.62, 0.32, 0.054, 1.6, 0.45);
  const sx = -0.62, sw = 1.6, sy = 1.2, sh = 1.15;
  F.at(R.id.atlas, r.goods, sx, sy, 0.012, sw, sh);
  for (const [x, y, w, h] of [[sx, sy + sh / 2 + 0.03, sw + 0.12, 0.06], [sx, sy - sh / 2 - 0.03, sw + 0.12, 0.06]]) F.box(R.id.frame, x, y, 0.04, w, h, 0.07);
  for (const s of [-1, 1]) F.box(R.id.frame, sx + s * (sw / 2 + 0.03), sy, 0.04, 0.06, sh + 0.1, 0.07);
  F.box(R.id.frame, sx, sy, 0.035, 0.04, sh, 0.05);
  F.box(R.id.steel, sx, 1.93, 0.07, sw + 0.2, 0.2, 0.14);   // shutter box
  for (let k = 0; k < 4; k++) F.box(R.id.grey, sx, 1.87 + k * 0.045, 0.145, sw + 0.16, 0.012, 0.01);
  // signboard above awning
  F.box(R.id.boardc, sx, 2.3, 0.09, 1.8, 0.4, 0.1); F.at(R.id.atlas, r.sign, sx, 2.3, 0.145, 1.7, 0.33);
  awning(M, -1.44, 0.2, 1.78, zf, 0.56, 0.26);
  // door (entrance x = DX)
  const dw = 0.95; F.box(R.id.frame, DX, 1.02, 0.03, dw + 0.12, 2.04, 0.06); F.box(R.id.mint, DX, 1.0, 0.045, dw, 1.98, 0.05);
  F.at(R.id.glass, r.glass ?? { u0: 0, v0: 0, u1: 1, v1: 1 }, DX, 1.28, 0.075, dw * 0.7, 1.15);
  F.box(R.id.mint, DX, 0.28, 0.075, dw * 0.8, 0.45, 0.012);
  F.at(R.id.atlas, r.push, DX + 0.3 - 0.0, 1.02, 0.078, 0.2, 0.12); F.box(R.id.steel, DX - 0.33, 1.0, 0.1, 0.03, 0.5, 0.03);
  F.at(R.id.atlas, r.open, DX, 1.82, 0.078, 0.34, 0.14);
  F.box(R.id.mint, DX, 2.14, 0.05, dw + 0.2, 0.12, 0.1);    // transom beam
  // door canopy, step, light, number plate, mailbox
  box(R.id.mint, DX, 2.25, zf + 0.275, 1.3, 0.06, 0.55); box(R.id.ivory, DX, 2.2, zf + 0.55, 1.3, 0.08, 0.03);
  for (const s of [-1, 1]) box(R.id.steel, DX + s * 0.6, 2.1, zf + 0.5, 0.02, 0.2, 0.02);
  box(R.id.conc, DX, 0.07, zf + 0.2, 1.3, 0.14, 0.4, { uv: 0.5 }); box(R.id.conc, DX, 0.03, zf + 0.4, 1.4, 0.06, 0.4, { uv: 0.5 });
  cyl(R.id.yellow, DX - 0.62, 2.05, zf + 0.05, 0.05, 0.1, 8);
  F.at(R.id.atlas, r.num, DX + 0.68, 1.55, 0.02, 0.2, 0.1); F.at(R.id.atlas, r.mail, DX + 0.7, 1.25, 0.04, 0.12, 0.12); F.box(R.id.red, DX + 0.7, 1.25, 0.03, 0.14, 0.14, 0.05);
  // street dressing: A-frame menu board, flower buckets, crates, bicycle
  { const a = box(R.id.dark, 0.0, 0.4, zf + 0.5, 0.45, 0.78, 0.04); transform(a, { rotX: 8, about: [0, 0, zf + 0.5] }); const d = F.at(R.id.atlas, r.menu, 0, 0.42, 0.53, 0.4, 0.52); transform(d, { rotX: 8, about: [0, 0, zf + 0.53] }); }
  for (let i = 0; i < 4; i++) { const x = -1.25 + i * 0.38; cyl(i % 2 ? R.id.sky : R.id.peach, x, 0.18, zf + 0.3, 0.13, 0.34, 8);
    for (let k = 0; k < 3; k++) box([R.id.pink, R.id.yellow, R.id.lilac, R.id.white][(i + k) % 4], x + (k - 1) * 0.07, 0.43 + (k % 2) * 0.05, zf + 0.3, 0.09, 0.14, 0.09); }
  box(R.id.wood, -1.2, 0.1, zf + 0.45, 0.4, 0.2, 0.28); box(R.id.wood, -1.2, 0.28, zf + 0.45, 0.34, 0.16, 0.24); box(R.id.leaf, -1.2, 0.4, zf + 0.45, 0.28, 0.08, 0.2);
  bicycle(M, 0.9, zf + 0.5, 0);
  pot(M, 0.55, zf + 0.25, 0.11, 0.2);
  // upper windows
  for (const [fy, i] of [[3.12, 0], [4.4, 1]]) [-0.85, 0.85].forEach((x, k) => {
    win(F, M, x, fy, 0.8, 0.85, { shut: R.id.mint, flower: i * 2 + k + 1 });
  });
  ac(F, M, 0.85, 3.05 - 0.0, 0.6); F.at(R.id.atlas, r.fan, 0.85, 3.05, 0.262, 0.34, 0.34);
  // side walls windows
  for (const [dir, base] of [['+x', 1.5], ['-x', -1.5]]) { const S = face(dir, base); for (const fy of [3.1, 4.4]) for (const z of [-1.2, 0.6]) win(S, M, z * (dir === '+x' ? -1 : 1), fy, 0.6, 0.8, { cheap: true }); }
  // roof: tank, stairs hatch, vent, parapet coping, antenna
  tank(M, 0.8, hb, -1.3, 0.3, 0.3); box(R.id.wall, -0.8, hb + 0.18, -1.4, 0.6, 0.36, 0.5); box(R.id.mint, -0.8, hb + 0.37, -1.4, 0.7, 0.04, 0.6);
  box(R.id.ivory, -0.8, hb + 0.18, -1.14, 0.3, 0.3, 0.03);
  cyl(R.id.steel, -0.2, hb + 0.15, -0.6, 0.06, 0.3, 8); cyl(R.id.steel, -0.2, hb + 0.32, -0.6, 0.1, 0.04, 8);
  box(R.id.steel, 1.2, hb + 0.25, 0.4, 0.015, 0.5, 0.015); box(R.id.steel, 1.2, hb + 0.4, 0.4, 0.3, 0.015, 0.015);
  // pipes / back
  pipe(M, -1.47, zf + 0.04, 0.2, hb, 0.03); pipe(M, 1.47, -2.4 + 0.0, 0.2, hb, 0.03);
  const B = face('-z', -2.4); win(B, M, -0.8, 3.1, 0.7, 0.8, { cheap: true }); win(B, M, 0.8, 4.4, 0.7, 0.8, { cheap: true }); win(B, M, 0.8, 3.1, 0.7, 0.8, { cheap: true }); win(B, M, -0.8, 4.4, 0.7, 0.8, { cheap: true });
  box(R.id.mint, -0.0, 1.0, -2.43, 0.9, 2.0, 0.06);
  return { ...R.out() };
}
