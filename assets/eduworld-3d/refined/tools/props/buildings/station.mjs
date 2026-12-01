import { P, box, cyl, registry, common, atlas, sign, txt, face, win, pot, pipe, transform, bicycle } from './_rb.mjs';
import { plasterTexture, glassTexture, concreteTexture, roofTexture } from '../../style.mjs';
import { prism } from '../../kit.mjs';

export default async function make(row) {
  const W = row.w, D = row.d, R = registry(), hw = 2.2, zf = 0.8, zb = -2.3, cz = (zf + zb) / 2, bd = zf - zb, hb = 3.0, pz = 2.0;
  const tt = [['서울', '09:10'], ['대전', '09:40'], ['대구', '10:15'], ['부산', '10:50'], ['광주', '11:20']];
  const A = atlas(512, [
    { k: 'name', x: 0, y: 0, w: 256, h: 64, svg: sign(256, 64, '마을 기차역', { bg: '#cfe3d8', fg: '#365f4e', border: '#fffaf0', size: 38 }) },
    { k: 'clock', x: 264, y: 0, w: 80, h: 80, svg: `<circle cx="40" cy="40" r="38" fill="#fffaf0" stroke="#b79a64" stroke-width="5"/>` + Array.from({ length: 12 }, (_, i) => { const a = i * Math.PI / 6; return `<line x1="${40 + Math.sin(a) * 30}" y1="${40 - Math.cos(a) * 30}" x2="${40 + Math.sin(a) * 34}" y2="${40 - Math.cos(a) * 34}" stroke="#7a6a50" stroke-width="2.5"/>`; }).join('') + `<line x1="40" y1="40" x2="40" y2="16" stroke="#4a4036" stroke-width="3.5" stroke-linecap="round"/><line x1="40" y1="40" x2="56" y2="48" stroke="#4a4036" stroke-width="3" stroke-linecap="round"/><circle cx="40" cy="40" r="3" fill="#c0605a"/>` },
    { k: 'tt', x: 352, y: 0, w: 120, h: 150, svg: `<rect width="120" height="150" rx="6" fill="#4f6a5c"/><rect x="5" y="5" width="110" height="140" rx="4" fill="#fffaf0"/>${txt(60, 24, '열차 시간표', 15, '#365f4e')}` + tt.map((t, i) => txt(32, 48 + i * 20, t[0], 13) + txt(88, 48 + i * 20, t[1], 13, '#c0605a')).join('') },
    { k: 'ticket', x: 0, y: 72, w: 128, h: 40, svg: sign(128, 40, '매표소', { bg: '#f4e2c0', fg: '#8a5a2c', border: '#e0c48a', size: 24 }) },
    { k: 'door', x: 140, y: 72, w: 96, h: 128, svg: `<rect width="96" height="128" fill="#a8c8b4"/>` + [0, 1].map((i) => `<rect x="${6 + i * 45}" y="6" width="39" height="116" rx="3" fill="none" stroke="#fffaf0" stroke-width="3"/><rect x="${12 + i * 45}" y="14" width="27" height="62" rx="3" fill="#bcd4de"/><polygon points="${24 + i * 45},14 ${34 + i * 45},14 ${18 + i * 45},76 ${12 + i * 45},76" fill="#fff" opacity="0.3"/><rect x="${i ? 14 : 36}" y="84" width="4" height="24" rx="2" fill="#c9cbcc"/>`).join('') },
    { k: 'plat', x: 0, y: 120, w: 100, h: 30, svg: sign(100, 30, '1번 승강장', { bg: '#365f4e', fg: '#fffaf0', size: 18, rx: 6 }) },
    { k: 'vend', x: 244, y: 90, w: 100, h: 60, svg: `<rect width="100" height="60" fill="#9cc3d6"/>` + Array.from({ length: 12 }, (_, i) => `<rect x="${6 + (i % 6) * 15}" y="${6 + Math.floor(i / 6) * 22}" width="11" height="18" rx="2" fill="${['#f2a9b4', '#f0d27a', '#9ccdb9', '#fffaf0', '#d6b8e6', '#e48f86'][i % 6]}"/>`).join('') },
    { k: 'line', x: 0, y: 160, w: 128, h: 16, svg: `<rect width="128" height="16" fill="#f0d27a"/><rect y="6" width="128" height="4" fill="#d9b24a" opacity="0.5"/>` },
    { k: 'plate', x: 140, y: 208, w: 64, h: 32, svg: sign(64, 32, '역 1', { bg: '#dfeee8', fg: '#4a6a5c', border: '#7fae9a', size: 20, rx: 4 }) },
    { k: 'sig', x: 244, y: 160, w: 40, h: 60, svg: `<rect width="40" height="60" rx="6" fill="#4a4e52"/><circle cx="20" cy="16" r="9" fill="#e48f86"/><circle cx="20" cy="42" r="9" fill="#9ccdb9"/>` },
    { k: 'bag', x: 300, y: 160, w: 60, h: 40, svg: `<rect width="60" height="40" rx="4" fill="#d9b88c"/><rect x="26" y="0" width="8" height="40" fill="#b8956a"/><rect x="0" y="18" width="60" height="4" fill="#b8956a"/>` },
  ]);
  const r = A.r;
  await R.tex('wall', plasterTexture([246, 232, 208], { seed: 14 }));
  await R.tex('roof', roofTexture([164, 190, 174], { rows: 8 }));
  await R.tex('conc', concreteTexture(P.warmGrey, { joint: 0.5 }));
  await R.tex('glass', glassTexture({ tint: [182, 208, 224] }));
  await R.tex('atlas', A.tex);
  common(R); R.color('wood2', [196, 150, 112]); R.color('green', [138, 178, 154]); R.color('ballast', [190, 184, 176]);
  const Rr = R.id, M = { ...Rr, sill: Rr.ivory, pot: Rr.walnut }, F = face('+z', zf), FR = face('+x', hw), FL = face('-x', -hw), B = face('-z', zb);
  // ground: ballast strip with sleepers and two rails (front), the platform behind it
  box(Rr.ballast, 0, 0.03, 2.15, W, 0.06, 0.5, { uv: 0.6 });
  for (let i = 0; i < 13; i++) box(Rr.walnut, -2.4 + i * 0.4, 0.085, 2.15, 0.1, 0.05, 0.42);
  for (const z of [2.02, 2.28]) box(Rr.steel, 0, 0.14, z, W, 0.05, 0.05);
  box(Rr.conc, 0, 0.1, -0.2 + 0.0, W, 0.2, 4.4 - 0.0 + 0.0, { uv: 1, res: 1.3 });
  box(Rr.conc, 0, 0.2, (zf + pz) / 2 + 0.0, W - 0.2, 0.06, pz - zf, { uv: 1, res: 1.3 }); F.at(Rr.atlas, r.line, 0, 0.235, pz - zf - 0.15, W - 0.5, 0.11).uvs;
  // main building
  box(Rr.wall, 0, hb / 2 + 0.15, cz, hw * 2, hb - 0.0, bd, { uv: 1.4, res: 1.2 }); box(Rr.wood2, 0, 0.55, cz, hw * 2 + 0.04, 0.8, bd + 0.04, { uv: 0.6 });
  box(Rr.ivory, 0, hb + 0.18, cz, hw * 2 + 0.1, 0.08, bd + 0.1);
  prism(Rr.roof, Rr.wall, 0, hb + 0.2, cz, hw * 2 + 0.5, bd + 0.5, 1.0, { ridge: 'x', slab: 0.1, uv: 1.2 });
  box(Rr.green, 0, hb + 0.22, cz + (bd + 0.5) / 2, hw * 2 + 0.5, 0.05, 0.05);
  // front: double door, name board, clock-side windows, ticket window, timetable, notice
  F.box(Rr.frame, 0, 1.2, 0.03, 1.5, 2.1, 0.06); F.at(Rr.atlas, r.door, 0, 1.2, 0.065, 1.36, 1.84 * 1.0); F.box(Rr.frame, 0, 2.34, 0.05, 1.7, 0.14, 0.1);
  F.box(Rr.green, 0, 2.6, 0.09, 2.4, 0.46, 0.1); F.at(Rr.atlas, r.name, 0, 2.6, 0.145, 2.2, 0.38);
  for (const x of [-1.5, 1.55]) win(F, M, x, 1.65, 0.8, 1.0, { flower: x < 0 ? 3 : 5, lintel: true });
  F.box(Rr.wood2, -1.55, 0.85, 0.05, 0.9, 0.5, 0.08); F.at(Rr.atlas, r.ticket, -1.55, 2.12, 0.04, 0.7, 0.2);
  F.box(Rr.walnut, 0.95, 1.2, 0.05, 0.5, 0.7, 0.06); F.at(Rr.atlas, r.tt, 0.95, 1.2, 0.085, 0.42, 0.55); F.at(Rr.atlas, r.plate, -0.95, 1.65, 0.02, 0.2, 0.1);
  cyl(Rr.yellow, -0.95, 2.1, zf + 0.05, 0.05, 0.1, 8); cyl(Rr.yellow, 0.95, 2.1, zf + 0.05, 0.05, 0.1, 8);
  // platform canopy: slab roof, fascia, four posts, hanging lamps and a platform sign
  const cd = 1.2; box(Rr.roof, 0, 2.95, zf + cd / 2, 4.4, 0.08, cd, { uv: 0.8 }); box(Rr.green, 0, 2.83, zf + cd, 4.4, 0.18, 0.06); box(Rr.ivory, 0, 2.95, zf + cd - 0.02, 4.5, 0.05, 0.05);
  for (const x of [-2.0, -0.7, 0.7, 2.0]) { cyl(Rr.steel, x, 1.55, zf + cd - 0.1, 0.04, 2.7, 8); box(Rr.green, x, 0.3, zf + cd - 0.1, 0.14, 0.2, 0.14); }
  F.at(Rr.atlas, r.plat, 1.3, 2.4, cd - 0.07, 0.8, 0.24); for (const x of [-1.3, 0, 1.3]) cyl(Rr.yellow, x, 2.75, zf + cd / 2, 0.06, 0.1, 8);
  // platform furniture: bench, vending machine, trash bin, luggage, bike, signal post
  F.box(Rr.walnut, -1.4, 0.55, 0.9, 0.8, 0.05, 0.28); for (const dz of [0.0]) F.box(Rr.walnut, -1.4, 0.8, 0.78, 0.8, 0.3, 0.04); for (const s of [-1, 1]) F.box(Rr.steel, -1.4 + s * 0.34, 0.4, 0.9, 0.04, 0.3, 0.26);
  F.box(Rr.mint, 2.0, 0.95, 0.25, 0.6, 1.4, 0.4); F.at(Rr.atlas, r.vend, 2.0, 1.1, 0.452, 0.5, 0.5); F.box(Rr.dark, 2.0, 0.45, 0.452, 0.25, 0.1, 0.01);
  cyl(Rr.sage, 0.1, 0.5, zf + 0.7, 0.14, 0.5, 8); cyl(Rr.steel, 0.1, 0.78, zf + 0.7, 0.15, 0.04, 8);
  box(Rr.sand, 1.2, 0.35, zf + 0.5, 0.4, 0.28, 0.25); F.at(Rr.atlas, r.bag, 1.2, 0.35, 0.63, 0.38, 0.26).uvs; box(Rr.blush, 1.2, 0.54, zf + 0.5, 0.3, 0.1, 0.2);
  cyl(Rr.steel, 2.55, 1.6, 1.75, 0.04, 3.0, 8); F.at(Rr.atlas, r.sig, 2.55, 2.8, 0.97, 0.18, 0.27);
  // clock cupola on the ridge
  const rz = cz; box(Rr.wall, 0, hb + 1.55, rz, 0.9, 0.8, 0.9); box(Rr.ivory, 0, hb + 1.12, rz, 1.0, 0.08, 1.0);
  for (const [fc, u0] of [[face('+z', rz + 0.45), 0], [face('-z', rz - 0.45), 0], [face('+x', 0.45), -rz], [face('-x', -0.45), rz]]) { fc.box(Rr.frame, u0, hb + 1.55, 0.015, 0.68, 0.68, 0.03); fc.at(Rr.atlas, r.clock, u0, hb + 1.55, 0.034, 0.62, 0.62); }
  prism(Rr.roof, Rr.wall, 0, hb + 1.95, rz, 1.1, 1.1, 0.35, { ridge: 'x', slab: 0.06 }); box(Rr.brass, 0, hb + 2.4, rz, 0.015, 0.22, 0.015); box(Rr.brass, 0, hb + 2.42, rz, 0.2, 0.015, 0.015);
  // sides and back
  for (const [S, sg] of [[FR, 1], [FL, -1]]) for (const z of [-1.5, -0.4]) win(S, M, z * -sg, 1.65, 0.7, 0.95, { cheap: true });
  for (const x of [-1.5, 0, 1.5]) win(B, M, x, 1.65, 0.8, 0.95, { cheap: true }); box(Rr.green, 1.2, 0.0 + 1.0, zb - 0.03, 0.9, 2.0, 0.06).uvs;
  pipe(M, hw, zf - 0.03, 0.2, hb, 0.03); pipe(M, -hw, zb + 0.05, 0.2, hb, 0.03);
  // chimney and a dormer window on the front slope
  box(Rr.wall, 1.4, hb + 0.9, cz - 0.7, 0.34, 1.0, 0.34); box(Rr.ivory, 1.4, hb + 1.42, cz - 0.7, 0.44, 0.05, 0.44);
  return R.out();
}
