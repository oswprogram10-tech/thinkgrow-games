import { P, box, cyl, registry, common, atlas, sign, txt, face, win, ac, pot, pipe, transform, rng } from './_rb.mjs';
import { plasterTexture, glassTexture, concreteTexture, roofTexture } from '../../style.mjs';
import { prism } from '../../kit.mjs';

export default async function make(row) {
  const W = row.w, D = row.d, R = registry(), hw = 2.35, zf = 1.55, zb = -2.3, cz = (zf + zb) / 2, bd = zf - zb, hb = 3.5, tx = -1.7, tz = -1.55;
  const roll = (c1, c2) => `<rect width="112" height="160" fill="${c1}"/>` + Array.from({ length: 9 }, (_, i) => `<rect y="${i * 17 + 12}" width="112" height="3" fill="${c2}" opacity="0.8"/>`).join('') + `<rect x="0" y="0" width="112" height="12" fill="${c2}"/>` + [0, 1, 2].map((i) => `<rect x="${8 + i * 34}" y="28" width="28" height="26" rx="3" fill="#bcd4de"/><rect x="${8 + i * 34}" y="28" width="28" height="7" fill="#e3eef2"/>`).join('') + `<rect x="30" y="130" width="52" height="5" rx="2" fill="#f4e2a0"/><rect x="10" y="150" width="92" height="6" fill="${c2}" opacity="0.7"/>`;
  const A = atlas(512, [
    { k: 'roll', x: 0, y: 0, w: 112, h: 160, svg: roll('#e8a29a', '#c9776f') },
    { k: 'name', x: 120, y: 0, w: 256, h: 64, svg: sign(256, 64, '마을 소방서', { bg: '#e8a29a', fg: '#fffaf0', border: '#fffaf0', size: 38 }) },
    { k: 'e119', x: 384, y: 0, w: 64, h: 64, svg: `<circle cx="32" cy="32" r="30" fill="#fffaf0" stroke="#d98a82" stroke-width="5"/>${txt(32, 42, '119', 24, '#c0605a')}` },
    { k: 'b1', x: 120, y: 72, w: 48, h: 48, svg: `<rect width="48" height="48" rx="8" fill="#fffaf0" stroke="#d98a82" stroke-width="4"/>${txt(24, 35, '1', 30, '#c0605a')}` },
    { k: 'b2', x: 176, y: 72, w: 48, h: 48, svg: `<rect width="48" height="48" rx="8" fill="#fffaf0" stroke="#d98a82" stroke-width="4"/>${txt(24, 35, '2', 30, '#c0605a')}` },
    { k: 'pdoor', x: 232, y: 72, w: 64, h: 128, svg: `<rect width="64" height="128" fill="#f4efe0"/><rect x="6" y="6" width="52" height="116" rx="3" fill="none" stroke="#d98a82" stroke-width="4"/><rect x="14" y="14" width="36" height="50" rx="3" fill="#bcd4de"/><polygon points="30,14 44,14 24,64 14,64" fill="#fff" opacity="0.3"/><rect x="48" y="78" width="4" height="22" rx="2" fill="#a8adb2"/>${txt(32, 100, '출입', 14, '#c0605a')}` },
    { k: 'louv', x: 304, y: 72, w: 64, h: 64, svg: `<rect width="64" height="64" fill="#fffaf0"/><rect x="8" y="6" width="48" height="52" rx="3" fill="#8a7f78"/>` + Array.from({ length: 6 }, (_, i) => `<rect x="10" y="${9 + i * 8}" width="44" height="5" fill="#f1e3cf"/>`).join('') },
    { k: 'board', x: 376, y: 72, w: 100, h: 130, svg: `<rect width="100" height="130" rx="6" fill="#8a6a4a"/><rect x="5" y="5" width="90" height="120" rx="4" fill="#f4ecd8"/>${txt(50, 30, '불조심', 22, '#c0605a')}${txt(50, 56, '꺼진 불도', 14)}${txt(50, 74, '다시 보자', 14)}<rect x="14" y="88" width="30" height="30" fill="#f2a9b4"/><rect x="52" y="88" width="34" height="30" fill="#f0d27a"/>` },
    { k: 'plate', x: 232, y: 208, w: 64, h: 32, svg: sign(64, 32, '3-1', { bg: '#dfeee8', fg: '#4a6a5c', border: '#7fae9a', size: 20, rx: 4 }) },
    { k: 'flag', x: 304, y: 144, w: 64, h: 44, svg: `<rect width="64" height="44" fill="#fffaf0"/><circle cx="32" cy="22" r="11" fill="#e48f86"/><path d="M21 22a11 11 0 0 1 22 0z" fill="#8fb4de"/>` },
    { k: 'stripe', x: 120, y: 130, w: 100, h: 16, svg: `<rect width="100" height="16" fill="#f0d27a"/>` + Array.from({ length: 6 }, (_, i) => `<polygon points="${i * 18},16 ${i * 18 + 9},16 ${i * 18 + 18},0 ${i * 18 + 9},0" fill="#6a6e72"/>`).join('') },
    { k: 'fan', x: 376, y: 210, w: 64, h: 64, svg: `<rect width="64" height="64" fill="#e6e8ea"/><circle cx="32" cy="32" r="26" fill="#cfd3d6"/><circle cx="32" cy="32" r="22" fill="none" stroke="#a8adb2" stroke-width="2"/><circle cx="32" cy="32" r="14" fill="none" stroke="#a8adb2" stroke-width="2"/><circle cx="32" cy="32" r="5" fill="#a8adb2"/>` },
  ]);
  const r = A.r;
  await R.tex('wall', plasterTexture([248, 236, 214], { seed: 12 }));
  await R.tex('roof', roofTexture([150, 156, 166], { rows: 8 }));
  await R.tex('conc', concreteTexture(P.warmGrey, { joint: 0.5 }));
  await R.tex('glass', glassTexture({ tint: [182, 208, 224] }));
  await R.tex('atlas', A.tex);
  common(R); R.color('redp', [226, 150, 142]); R.color('redd', [200, 112, 106]); R.color('slate', [124, 130, 140]);
  const Rr = R.id, M = { ...Rr, sill: Rr.ivory, pot: Rr.walnut }, F = face('+z', zf), FR = face('+x', hw), FL = face('-x', -hw), B = face('-z', zb);
  // lot, apron and kerb
  box(Rr.conc, 0, 0.05, 0, W, 0.1, D, { uv: 1, res: 1.3 }); box(Rr.grey, 0, 0.12, zf + (D / 2 - zf) / 2 + 0.0, 4.6, 0.04, D / 2 - zf - 0.1, { uv: 1 });
  F.at(Rr.atlas, r.stripe, -1.25, 0.145, 0.4, 1.6, 0.1).uvs; 
  // body and a red base
  box(Rr.wall, 0, hb / 2, cz, hw * 2, hb, bd, { uv: 1.4, res: 1.2 }); box(Rr.redp, 0, 0.3, cz, hw * 2 + 0.04, 0.4, bd + 0.04, { uv: 1 });
  box(Rr.ivory, 0, hb - 0.05, cz, hw * 2 + 0.2, 0.12, bd + 0.2);
  box(Rr.roof, 0, hb + 0.04, cz, hw * 2 + 0.1, 0.08, bd + 0.1, { uv: 1.2, res: 1.2 });
  for (const sz of [-1, 1]) box(Rr.ivory, 0, hb + 0.2, cz + sz * (bd / 2 + 0.04), hw * 2 + 0.2, 0.3, 0.1);
  for (const sx of [-1, 1]) box(Rr.ivory, sx * (hw + 0.04), hb + 0.2, cz, 0.1, 0.3, bd + 0.2);
  box(Rr.redd, 0, hb + 0.36, cz + bd / 2 + 0.04, hw * 2 + 0.24, 0.05, 0.14);
  box(Rr.wall, 0.55, hb + 0.3, cz + 0.4, 1.6, 0.4, 0.7); box(Rr.roof, 0.55, hb + 0.52, cz + 0.4, 1.7, 0.05, 0.8);   // skylight monitor
  box(Rr.redd, 0, hb + 0.01, zf + 0.12, hw * 2 + 0.3, 0.06, 0.06);   // red eave fascia
  // two bay doors, pedestrian door in the middle
  for (const [x, k] of [[-1.25, 'b1'], [1.25, 'b2']]) { F.box(Rr.frame, x, 1.22, 0.03, 1.72, 2.44, 0.06); F.at(Rr.atlas, r.roll, x, 1.2, 0.065, 1.6, 2.3); F.at(Rr.atlas, r[k], x, 2.7, 0.04, 0.4, 0.4);
    cyl(Rr.red, x, 2.98, zf + 0.06, 0.07, 0.1, 8); F.box(Rr.steel, x, 0.2, 0.08, 1.4, 0.05, 0.02); }
  F.box(Rr.frame, 0, 1.02, 0.03, 0.84, 2.04, 0.06); F.at(Rr.atlas, r.pdoor, 0, 0.99, 0.065, 0.72, 1.98); F.box(Rr.steel, 0.28, 0.98, 0.1, 0.03, 0.4, 0.03);
  box(Rr.redp, 0, 2.18, zf + 0.3, 1.0, 0.06, 0.6); F.box(Rr.redd, 0, 2.14, 0.6, 1.0, 0.1, 0.04); for (const s of [-1, 1]) box(Rr.steel, s * 0.45, 2.0, zf + 0.5, 0.02, 0.3, 0.02);
  box(Rr.conc, 0, 0.1, zf + 0.25, 1.1, 0.04, 0.5, { uv: 0.5 }); cyl(Rr.yellow, 0.62, 1.95, zf + 0.05, 0.05, 0.1, 8);
  F.at(Rr.atlas, r.plate, -0.62, 1.55, 0.02, 0.2, 0.1);
  // signboard band
  F.box(Rr.redp, 0, 3.05, 0.06, 4.6, 0.4, 0.12); F.at(Rr.atlas, r.name, 0, 3.05, 0.125, 1.95, 0.35); F.at(Rr.atlas, r.e119, -1.55, 3.05, 0.13, 0.34, 0.34); F.at(Rr.atlas, r.e119, 1.55, 3.05, 0.13, 0.34, 0.34);
  F.box(Rr.redd, 0, 2.82, 0.07, 4.6, 0.05, 0.14);
  // front dressing: hydrants, cones, flagpole, notice board, bench
  for (const x of [-2.2, 2.2]) { cyl(Rr.red, x, 0.3, zf + 0.7, 0.09, 0.4, 8); cyl(Rr.red, x, 0.52, zf + 0.7, 0.11, 0.05, 8); box(Rr.red, x + 0.12, 0.34, zf + 0.7, 0.08, 0.07, 0.07); box(Rr.red, x - 0.12, 0.34, zf + 0.7, 0.08, 0.07, 0.07); }
  for (const x of [-0.7, 0.7]) { box(Rr.dark, x, 0.13, zf + 0.75, 0.2, 0.03, 0.2); box(Rr.yellow, x, 0.32, zf + 0.75, 0.12, 0.34, 0.12); box(Rr.white, x, 0.35, zf + 0.75, 0.125, 0.06, 0.125); }
  cyl(Rr.steel, -2.1, 1.35, zf + 0.35, 0.025, 2.5, 6); { const p = F.at(Rr.atlas, r.flag, -1.88, 2.3, 0.35, 0.44, 0.3); }
  { const bx = 2.05; F.box(Rr.walnut, bx, 0.6, 0.18, 0.5, 0.75, 0.05); F.at(Rr.atlas, r.board, bx, 0.62, 0.21, 0.42, 0.55); for (const s of [-1, 1]) F.box(Rr.steel, bx + s * 0.2, 0.15, 0.18, 0.03, 0.3, 0.03); }
  // hose tower (back left) with louvres, windows, belfry, bell and weathervane
  const TF = face('+z', tz + 0.6), TL = face('-x', tx - 0.6), TR = face('+x', tx + 0.6), TB = face('-z', tz - 0.6);
  box(Rr.wall, tx, 2.6, tz, 1.2, 5.1, 1.2, { uv: 1.4, res: 1.3 }); box(Rr.redp, tx, 0.3, tz, 1.24, 0.5, 1.24);
  for (const [fc, nm, u0] of [[TF, 0, tx], [TL, 1, tz], [TR, 2, -tz], [TB, 3, -tx]]) { fc.at(Rr.atlas, r.louv, u0, 4.4, 0.04, 0.5, 0.5); fc.box(Rr.frame, u0, 4.4, 0.02, 0.58, 0.58, 0.03); if (nm === 0 || nm === 2) win(fc, M, u0, 2.7, 0.5, 0.7, { cheap: true }); }
  box(Rr.redd, tx, 3.75, tz, 1.28, 0.1, 1.28); box(Rr.ivory, tx, 5.1, tz, 1.4, 0.1, 1.4);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(Rr.redp, tx + sx * 0.6, 5.35, tz + sz * 0.6, 0.08, 0.4, 0.08);
  cyl(Rr.brass, tx, 5.3, tz, 0.12, 0.2, 8); box(Rr.dark, tx, 5.43, tz, 0.3, 0.03, 0.03);
  prism(Rr.roof, Rr.wall, tx, 5.55, tz, 1.4, 1.4, 0.2, { ridge: 'x', slab: 0.06 }); box(Rr.steel, tx, 5.68, tz, 0.015, 0.14, 0.015);
  // side walls: windows, ladder, hose reel, down pipe
  for (const [S, sg] of [[FR, 1], [FL, -1]]) for (const z of [-0.5, 0.9]) { win(S, M, z * sg * (sg > 0 ? -1 : 1) * (sg > 0 ? 1 : 1), 2.0, 0.7, 0.9, { cheap: true, flower: undefined }); }
  for (const dz of [-0.2, 0.2]) FR.box(Rr.steel, 0.0 + dz * 0, 1.4, 0.06, 0.04, 2.6, 0.03);
  for (const s of [-1, 1]) FR.box(Rr.steel, 1.9 + s * 0.17, 1.5, 0.08, 0.04, 2.6, 0.04); for (let k = 0; k < 8; k++) FR.box(Rr.steel, 1.9, 0.35 + k * 0.3, 0.08, 0.3, 0.025, 0.025);
  cyl(Rr.redp, -2.35 + 0, 0.5, 0.0, 0.01, 0.01, 6); { const hose = cyl(Rr.redd, -hw - 0.15, 0.7, 0.4, 0.22, 0.14, 12); transform(hose, { rotZ: 90, about: [-hw - 0.15, 0.7, 0.4] }); }
  pipe(M, hw, zf - 0.02, 0.2, hb, 0.03); pipe(M, -hw, zf - 0.02, 0.2, hb, 0.03);
  for (const x of [-1.6, 0.4, 1.8]) win(B, M, x, 2.0, 0.9, 0.9, { cheap: true });
  ac(B, M, -0.4, 1.0, 0.55); B.at(Rr.atlas, r.fan, -0.4, 1.0, 0.262, 0.32, 0.32); box(Rr.redp, 1.0, 0.9, zb - 0.1, 0.8, 1.8, 0.1);
  // roof: chimney, vent
  box(Rr.wall, 1.7, hb + 0.55, cz - 1.2, 0.32, 0.6, 0.32); box(Rr.ivory, 1.7, hb + 0.87, cz - 1.2, 0.4, 0.05, 0.4); box(Rr.red, -0.3, hb + 0.2, cz - 0.9, 0.5, 0.2, 0.5); cyl(Rr.steel, -0.3, hb + 0.4, cz - 0.9, 0.07, 0.2, 8);
  return R.out();
}
