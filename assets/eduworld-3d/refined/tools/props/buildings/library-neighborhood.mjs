import { box, cylinder, decal, transform, S, P, registry, commonColors, draw, face, cellDecal, frustum, gable, win, acUnit, pipe, lamp, pottedPlant, tree, bush } from './lm.mjs';

export default async function make(row) {
  const R = registry(); commonColors(R); const M = R.id;
  await R.tex('brick', S.brickTexture([206, 140, 120], { rows: 12 })); await R.tex('roof', S.roofTexture([150, 112, 112], { rows: 8 }));
  await R.tex('glass', S.glassTexture({ tint: [176, 204, 222] })); await R.tex('plaster', S.plasterTexture([240, 230, 206]));
  const bk = (arr, x0, y) => arr.reduce((a, [c, w]) => { a.s += `<rect x="${a.x}" y="${y}" width="${w}" height="38" fill="${c}"/>`; a.x += w + 2; return a; }, { s: '', x: x0 }).s;
  await R.tex('sign', draw(`<rect width="512" height="256" fill="#fff"/>
   <g><rect width="512" height="128" fill="#6a8f84"/><rect x="6" y="6" width="500" height="116" rx="12" fill="none" stroke="#f3e6c4" stroke-width="5"/><text x="310" y="82" font-size="56" text-anchor="middle" fill="#fdf3d6">동네 도서관</text>
   <g transform="translate(40 28)"><path d="M0 70 L0 10 Q40 0 64 12 Q88 0 128 10 L128 70 Q88 60 64 72 Q40 60 0 70Z" fill="#fdf3d6"/><path d="M64 12 L64 72" stroke="#6a8f84" stroke-width="4"/></g></g>
   <g transform="translate(0 128)"><rect width="256" height="128" fill="#f6ecd2"/><rect y="42" width="256" height="5" fill="#b08b62"/><rect y="90" width="256" height="5" fill="#b08b62"/>
   ${bk([['#d98c86', 9], ['#8fb4c9', 11], ['#e6c776', 9], ['#9cc2a3', 12], ['#b9a4d8', 9], ['#e2a77a', 11], ['#7da1b9', 9], ['#d98c86', 12], ['#e6c776', 9], ['#9cc2a3', 10]], 10, 4)}
   ${bk([['#8fb4c9', 10], ['#d98c86', 12], ['#9cc2a3', 9], ['#e6c776', 11], ['#b9a4d8', 12], ['#e2a77a', 9], ['#7da1b9', 11], ['#d98c86', 9]], 14, 52)}
   <path d="M0 128 L70 0 L92 0 L22 128Z" fill="#fff" opacity=".2"/></g>
   <g transform="translate(256 128)"><rect width="256" height="128" fill="#e9a9a0"/><rect x="10" y="10" width="236" height="108" rx="10" fill="none" stroke="#fff6e6" stroke-width="5"/><text x="128" y="62" font-size="34" text-anchor="middle" fill="#fff">책 반납함</text><text x="128" y="98" font-size="20" text-anchor="middle" fill="#fdeee9">BOOK RETURN</text></g>`, 512, 256));
  box(M.stone, 0, 0.05, 0, 5.8, 0.1, 5.8); box(M.stoneD, 0, 0.2, -0.3, 5.5, 0.2, 5.1);
  box(M.brick, 0, 1.55, -0.3, 5.4, 2.7, 5.0, { uv: 1, res: 0.7 }); box(M.trim, 0, 0.36, -0.3, 5.46, 0.08, 5.06); box(M.trim, 0, 2.95, -0.3, 5.5, 0.1, 5.1);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.stone, sx * 2.7, 1.5, sz > 0 ? 2.2 : -2.8, 0.12, 2.8, 0.12);
  // gable roof, ridge along z, brick gable ends, soft eaves
  gable(M.roof, M.brick, 0, 3.0, 0, 5.8, 5.8, 1.95, { ridge: 'z', slab: 0.12, uv: 1.2 });
  box(M.trim, 0, 4.97, 0, 0.14, 0.06, 5.8); for (const sx of [-1, 1]) box(M.trim, sx * 2.9, 3.0, 0, 0.1, 0.1, 5.8); box(M.brick, 1.5, 4.4, -1.6, 0.5, 1.2, 0.5, { uv: 0.8 }); box(M.stone, 1.5, 4.97, -1.6, 0.62, 0.06, 0.62);
  const F = face('+z', 2.2), B = face('-z', -2.8), L = face('-x', -2.7), Rr = face('+x', 2.7);
  // front porch: posts, beam, small roof, steps
  for (const x of [-1.2, 1.2]) { box(M.trimW, x, 1.55, 2.75, 0.14, 2.9, 0.14); box(M.trim, x, 0.18, 2.75, 0.24, 0.1, 0.24); }
  box(M.trimW, 0, 3.0, 2.75, 2.7, 0.18, 0.2); box(M.stone, 0, 0.1, 2.5, 2.6, 0.1, 0.8); box(M.stone, 0, 0.05, 2.8, 2.6, 0.1, 0.2);
  for (let i = 0; i < 5; i++) box(M.trimW, -0.8 + i * 0.4, 2.8, 2.75, 0.04, 0.12, 0.04);
  // door + sign
  F.box(M.trim, 0, 1.15, 0.06, 1.5, 2.3, 0.12); F.box(M.doorD, 0, 1.1, 0.09, 1.34, 2.2, 0.06);
  for (const s of [-1, 1]) { F.dec(M.glass, s * 0.32, 1.45, 0.125, 0.5, 1.2, 0); F.box(M.door, s * 0.32, 0.4, 0.125, 0.52, 0.6, 0.02); F.box(M.brass, s * 0.1, 1.0, 0.15, 0.025, 0.4, 0.03); }
  F.box(M.trim, 0, 1.1, 0.13, 0.03, 2.2, 0.03);
  box(M.woodD, 0, 3.45, 2.87, 2.2, 0.44, 0.06); cellDecal(M.sign, F, 0, 3.45, 0.7, 2.1, 0.36, 0, 1, 2); box(M.trimW, 0, 3.72, 2.88, 2.3, 0.05, 0.08);
  // gable round window and book sign
  cylinder(M.trimW, 0, 4.3, 2.87, 0.3, 0.06, { axis: 'z', seg: 12 }); decal(M.glass, 0, 4.3, 2.905, 0.44, 0.44, '+z'); for (const d of [0, 90]) { const b = box(M.trimW, 0, 4.3, 2.91, 0.46, 0.03, 0.02); if (d) transform(b, { rotZ: 90, about: [0, 4.3, 2.91] }); }
  // windows: front sides, long flanks, back
  for (const s of [-1, 1]) { win(F, M, s * 2.0, 1.5, 0.8, 1.2, { mullV: 1, mullH: 1, lintel: true, flowerBox: true }); win(F, M, s * 2.0, 3.45, 0.0001 + 0.5, 0.5, { mullV: 1, sill: true }); }
  for (const g of [L, Rr]) for (const a of [-1.5, 0, 1.5]) win(g, M, a, 1.5, 0.8, 1.2, { mullV: 1, mullH: 1, lintel: true, shutters: a === 0, flowerBox: a !== 0 && g === L });
  for (const a of [-1.6, 0, 1.6]) win(B, M, a, 1.5, 0.8, 1.2, { mullV: 1, mullH: 1, lintel: true }); win(B, M, 0, 3.7, 0.5, 0.5, { mullV: 1 });
  acUnit(Rr, M, 2.0, 2.4, 0); pipe(Rr, M, -2.65, 0.1, 3.0); pipe(L, M, 2.65, 0.1, 3.0); lamp(F, M, -0.95, 2.1, 0);
  // front yard furniture: book return box, bench, bike, flowerpots
  box(M.red, 2.1, 0.55, 2.45, 0.5, 0.8, 0.34); box(M.red, 2.1, 1.0, 2.45, 0.56, 0.1, 0.38); box(M.charcoal, 2.1, 0.7, 2.63, 0.34, 0.07, 0.02); cellDecal(M.sign, face('+z', 2.2), 2.1, 0.42, 0.45, 0.4, 0.2, 3, 2, 2);
  box(M.woodD, -2.1, 0.4, 2.45, 0.9, 0.06, 0.3); box(M.iron, -2.4, 0.18, 2.45, 0.06, 0.36, 0.26); box(M.iron, -1.8, 0.18, 2.45, 0.06, 0.36, 0.26); box(M.woodD, -2.1, 0.65, 2.58, 0.9, 0.3, 0.04);
  for (const x of [-1.55, 1.55]) pottedPlant(M, x, 2.6, 1.3, 0.1, x < 0 ? M.pink : M.yellow);
  for (const w of [-0.12, 0.12]) { cylinder(M.iron, 2.45 + w, 0.18, -2.6 + 0, 0.18, 0.02, { axis: 'z', seg: 8 }); }
  box(M.iron, 2.45, 0.2, -2.6, 0.5, 0.03, 0.03); box(M.red, 2.45, 0.42, -2.6, 0.4, 0.03, 0.03);
  tree(M, -2.3, -2.4, 2.6, 0.6, 0.1); bush(M.leafD, 2.4, 1.6, 0.35, 0.1);
  return R.out();
}
