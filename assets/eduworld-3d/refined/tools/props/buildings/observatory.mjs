import { box, cylinder, decal, transform, S, P, registry, commonColors, draw, face, cellDecal, frustum, lathe, win, acUnit, pipe, lamp, pottedPlant, tree, bush } from './lm.mjs';

export default async function make(row) {
  const R = registry(); commonColors(R); const M = R.id;
  R.color('night', [60, 72, 104]).color('slate', [86, 104, 132]);
  await R.tex('plaster', S.plasterTexture([196, 206, 218])); await R.tex('dome', S.paintTexture([226, 230, 238], { chips: 0.97 })); await R.tex('glass', S.glassTexture({ tint: [168, 196, 220] }));
  await R.tex('conc', S.concreteTexture([212, 206, 196], { joint: 0.25 }));
  await R.tex('sign', draw(`<rect width="512" height="256" fill="#fff"/>
   <g><rect width="512" height="128" fill="#3f4f78"/><rect x="6" y="6" width="500" height="116" rx="12" fill="none" stroke="#f1d9a8" stroke-width="5"/><text x="290" y="84" font-size="62" text-anchor="middle" fill="#fdf0c8">언덕 천문대</text><g fill="#fdf0c8"><path d="M60 30 l7 17 18 2 -14 12 4 18 -15 -10 -15 10 4 -18 -14 -12 18 -2z"/><circle cx="440" cy="70" r="26"/></g><circle cx="452" cy="62" r="24" fill="#3f4f78"/></g>
   <g transform="translate(0 128)"><rect width="128" height="128" fill="#fff6e6"/><rect x="6" y="6" width="116" height="116" rx="12" fill="none" stroke="#6f86b8" stroke-width="6"/><text x="64" y="62" font-size="34" text-anchor="middle" fill="#4e6aa8">영업중</text><text x="64" y="96" font-size="20" text-anchor="middle" fill="#8f7a66">OPEN</text></g>
   <g transform="translate(128 128)"><rect width="128" height="128" fill="#2c3658"/><g fill="#fdf0c8"><circle cx="30" cy="30" r="3"/><circle cx="90" cy="24" r="2"/><circle cx="64" cy="64" r="4"/><circle cx="104" cy="88" r="3"/><circle cx="24" cy="94" r="2"/></g><text x="64" y="112" font-size="16" text-anchor="middle" fill="#f6ecd2">별자리 안내</text></g>
   <g transform="translate(256 128)"><rect width="256" height="128" fill="#f6ecd2"/><rect x="8" y="8" width="240" height="112" rx="8" fill="none" stroke="#b9a37a" stroke-width="4"/><text x="128" y="52" font-size="26" text-anchor="middle" fill="#4a5a80">별 보는 날 · 금 토 저녁</text><text x="128" y="92" font-size="20" text-anchor="middle" fill="#8f7a66">망원경 체험 · 무료</text></g>`, 512, 256));
  const tx = -0.75, tz = -0.85, tr = 1.4, F = face('+z', 2.0);
  box(M.conc, 0, 0.06, 0, 5.1, 0.12, 4.8, { uv: 1 }); box(M.grass, -1.55, 0.135, -0.8, 1.5, 0.03, 3.0); box(M.grass, 2.25, 0.135, -1.0, 0.5, 0.03, 2.6); box(M.grass, 0.2, 0.135, -2.15, 4.0, 0.03, 0.5);
  // drum tower
  lathe(M.plaster, tx, 0.12, tz, [[tr + 0.06, 0], [tr + 0.06, 0.5], [tr, 0.5], [tr, 3.0]], { seg: 16, uv: 1.2 });
  for (const y of [0.52, 1.9, 3.1]) cylinder(M.trim, tx, y, tz, tr + 0.07, 0.08, { seg: 16 }); cylinder(M.trimW, tx, 3.22, tz, tr + 0.14, 0.16, { seg: 16 });
  const tw = (deg, y, rr, w, h) => {
    const g = decal(M.glass, 0, 0, 0, w, h, '+z'), fr = box(M.trimW, 0, 0, -0.02, w + 0.1, h + 0.1, 0.04), mu = box(M.trimW, 0, 0, 0.003, 0.03, h, 0.02), sl = box(M.trimW, 0, -h / 2 - 0.08, 0.04, w + 0.2, 0.04, 0.1);
    for (const p of [fr, g, mu, sl]) { transform(p, { rotY: 90 - deg }); transform(p, { move: [tx + Math.cos(deg * Math.PI / 180) * rr, y, tz + Math.sin(deg * Math.PI / 180) * rr] }); }
  };
  for (const d of [180, 215, 250, 290, 325, 0, 35]) tw(d, 1.35, tr + 0.02, 0.4, 0.8);
  for (const d of [270, 300, 240, 330, 210]) tw(d, 2.55, tr + 0.02, 0.3, 0.4);
  // iron ring railing at the dome base
  for (let k = 0; k < 16; k++) { const a = (k * 22.5) * Math.PI / 180, a2 = a + Math.PI / 8, r0 = tr + 0.12; box(M.iron, tx + Math.cos(a) * r0, 3.55, tz + Math.sin(a) * r0, 0.03, 0.4, 0.03); const mx = tx + (Math.cos(a) + Math.cos(a2)) * r0 / 2, mz = tz + (Math.sin(a) + Math.sin(a2)) * r0 / 2, len = 2 * r0 * Math.sin(Math.PI / 16); for (const y of [3.72, 3.5]) { const b = box(M.iron, mx, y, mz, len, 0.025, 0.025); transform(b, { rotY: -((a + a2) / 2 + Math.PI / 2) * 180 / Math.PI + 90 - 90, about: [mx, y, mz] }); } }
  // dome with a slit (front, +z = 90 deg) and a dark inner dome
  const prof = [[1.38, 0], [1.38, 0.12], [1.34, 0.5], [1.22, 0.9], [1.0, 1.25], [0.7, 1.5], [0.35, 1.65], [0.001, 1.7]], dy = 3.6;
  lathe(M.night, tx, dy, tz, prof.map(([r, y]) => [r * 0.96, y]), { seg: 16, flat: false });
  lathe(M.dome, tx, dy, tz, prof, { seg: 16, a0: 90 + 13, a1: 90 + 360 - 13, uv: 1.4 });
  cylinder(M.trimW, tx, dy + 0.06, tz, 1.45, 0.14, { seg: 16 });
  for (const s of [-1, 1]) { const a = (90 + s * 13) * Math.PI / 180; box(M.trimW, tx + Math.cos(a) * 1.36, dy + 0.3, tz + Math.sin(a) * 1.36, 0.06, 0.04, 0.06); }
  cylinder(M.brass, tx, 5.38, tz, 0.05, 0.14, { seg: 6 }); box(M.brass, tx, 5.44, tz, 0.3, 0.03, 0.03); cylinder(M.trimW, tx, 5.3, tz, 0.15, 0.08, { seg: 8 });
  // telescope in the slit
  const tb = cylinder(M.brass, 0, 0, 0, 0.12, 1.2, { seg: 10 }); transform(tb, { rotX: -50 }); transform(tb, { move: [tx, 4.6, tz + 0.55] }); tb.decal = true;
  const tb2 = cylinder(M.charcoal, 0, 0, 0, 0.15, 0.3, { seg: 10 }); transform(tb2, { rotX: -50 }); transform(tb2, { move: [tx, 5.05, tz + 0.98] }); tb2.decal = true;
  // ---- annex with flat roof, railing, porch, door at x = 0
  const ax = 0.65, aw = 3.3, az = 1.2, ad = 1.6, ah = 2.5;
  box(M.stoneD, ax, 0.22, az, aw + 0.1, 0.2, ad + 0.1); box(M.plaster, ax, 1.35, az, aw, 2.3, ad, { uv: 1.2, res: 0.7 });
  box(M.trim, ax, 2.5, az, aw + 0.16, 0.16, ad + 0.16); box(M.trimW, ax, 2.6, az + ad / 2 + 0.06, aw + 0.2, 0.06, 0.12);
  for (let i = 0; i <= 12; i++) { const x = ax - aw / 2 - 0.05 + (i * (aw + 0.1)) / 12; box(M.iron, x, 2.85, az + ad / 2 + 0.05, 0.03, 0.55, 0.03); if (i < 12) { } }
  for (const y of [3.05, 2.8]) box(M.iron, ax, y, az + ad / 2 + 0.05, aw + 0.1, 0.03, 0.03);
  for (const x of [ax - aw / 2 - 0.05, ax + aw / 2 + 0.05]) for (let i = 0; i <= 4; i++) box(M.iron, x, 2.85, az - ad / 2 + (i * ad) / 4, 0.03, 0.55, 0.03);
  box(M.iron, ax - aw / 2 - 0.05, 3.05, az, 0.03, 0.03, ad); box(M.iron, ax + aw / 2 + 0.05, 3.05, az, 0.03, 0.03, ad); box(M.iron, ax, 2.9, az - ad / 2 - 0.0, aw, 0.03, 0.03);
  box(M.stone, 1.6, 2.7, 0.9, 0.5, 0.2, 0.5); box(M.black, 1.6, 2.81, 0.9, 0.3, 0.02, 0.3); box(M.steel, 0.2, 2.8, 0.7, 0.3, 0.35, 0.3); cylinder(M.steel, 0.2, 3.0, 0.7, 0.14, 0.05, { seg: 8 });
  // porch: canopy on two slim columns, steps
  for (const x of [-0.7, 0.7]) { cylinder(M.trimW, x, 1.2, 2.2, 0.07, 2.2, { seg: 8 }); box(M.trim, x, 0.2, 2.2, 0.2, 0.1, 0.2); }
  frustum(M.slate, 0, 2.3, 2.1, 1.9, 0.8, 1.7, 0.6, 0.1, { uv: 1 }); box(M.slate, 0, 2.32, 2.2, 1.7, 0.08, 0.38); box(M.trimW, 0, 2.25, 2.2, 1.8, 0.05, 0.46);
  F.box(M.stone, 0, 0.08, 0.2, 1.7, 0.16, 0.4); F.box(M.stone, 0, 0.04, 0.35, 1.7, 0.08, 0.1);
  F.box(M.trim, 0, 1.12, 0.05, 1.08, 2.24, 0.1); F.box(M.doorD, 0, 1.1, 0.075, 0.92, 2.1, 0.05); F.dec(M.glass, 0, 1.45, 0.103, 0.52, 1.0, 0); F.box(M.door, 0, 0.42, 0.1, 0.7, 0.6, 0.02); F.box(M.brass, 0.34, 1.0, 0.12, 0.03, 0.35, 0.03);
  F.box(M.woodD, 0, 2.15, 0.03, 1.2, 0.2, 0.04); cellDecal(M.sign, F, 0, 2.15, 0.055, 1.14, 0.17, 0, 1, 2);
  box(M.woodD, 1.55, 1.8, 2.04, 1.1, 0.4, 0.05); cellDecal(M.sign, F, 1.55, 1.8, 0.07, 1.05, 0.36, 0, 1, 2);
  cellDecal(M.sign, F, -0.85, 1.55, 0.04, 0.3, 0.3, 1, 2, 2); lamp(F, M, 0.95, 1.9, 0);
  win(F, M, 1.55, 1.0, 0.6, 0.7, { mullV: 1, mullH: 1, flowerBox: true, lintel: true });
  win(face('+x', ax + aw / 2), M, 0.0, 1.3, 0.55, 0.9, { mullV: 1, mullH: 1, lintel: true });
  win(face('-x', ax - aw / 2), M, 0.0, 1.3, 0.0001 + 0.55, 0.9, { mullV: 1, mullH: 1, lintel: true }); acUnit(face('+x', ax + aw / 2), M, 0.55, 0.8, 0); pipe(face('+x', ax + aw / 2), M, -0.7, 0.12, 2.5);
  // front yard: star telescope on a tripod, sign board, bench, plants, rocks
  const g = [2.0, 0.25, 2.1]; for (const [dx, dz] of [[-0.18, 0.1], [0.18, 0.1], [0, -0.18]]) { const l = box(M.woodD, g[0] + dx * 0.5, 0.45, g[2] + dz * 0.5, 0.04, 0.9, 0.04); transform(l, { rotX: dz * 40, rotZ: -dx * 40, about: [g[0] + dx * 0.5, 0.45, g[2] + dz * 0.5] }); l.decal = true; }
  const tl = cylinder(M.brass, 0, 0, 0, 0.07, 0.8, { seg: 8 }); transform(tl, { rotX: 50 }); transform(tl, { move: [2.0, 1.0, 2.05] }); tl.decal = true; box(M.charcoal, 2.0, 0.9, 2.1, 0.18, 0.12, 0.18);
  box(M.woodD, -1.9, 0.38, 2.1, 0.8, 0.06, 0.3); box(M.iron, -2.2, 0.18, 2.1, 0.06, 0.36, 0.26); box(M.iron, -1.6, 0.18, 2.1, 0.06, 0.36, 0.26); box(M.woodD, -1.9, 0.62, 2.22, 0.8, 0.3, 0.04);
  cylinder(M.stone, -1.2, 0.35, 2.15, 0.14, 0.5, { seg: 8 }); lathe(M.brass, -1.2, 0.6, 2.15, [[0.1, 0], [0.18, 0.18], [0.1, 0.36], [0.001, 0.36]], { seg: 8 }); 
  pottedPlant(M, -0.95, 2.2, 1.2, 0.12, M.lilac); pottedPlant(M, 1.0, 2.2, 1.2, 0.12, M.yellow);
  bush(M.leafD, -2.2, 1.6, 0.4, 0.14); bush(M.leaf, 2.3, -2.1, 0.4, 0.14); tree(M, 2.2, -0.8, 2.5, 0.55, 0.14);
  box(M.stone, -2.3, 0.3, 0.9, 0.5, 0.3, 0.4); box(M.stoneD, -2.35, 0.2, 1.3, 0.35, 0.2, 0.3);
  return R.out();
}
