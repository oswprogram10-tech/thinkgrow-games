import { box, cylinder, decal, transform, S, P, registry, commonColors, draw, face, cellDecal, frustum, lathe, gable, soft, win, acUnit, pipe, lamp, pottedPlant, tree, bush } from './lm.mjs';

export default async function make(row) {
  const R = registry(); commonColors(R); const M = R.id;
  await R.tex('plaster', S.plasterTexture([240, 230, 206])); await R.tex('roof', S.roofTexture([206, 138, 112], { rows: 8 }));
  await R.tex('glass', S.glassTexture({ tint: [176, 204, 222] })); await R.tex('brick', S.brickTexture([204, 150, 130], { rows: 12 }));
  const book = (x, w, c) => `<rect x="${x}" y="${60 - w * 0.4}" width="${w}" height="${w * 0.4 + 36}" fill="${c}"/>`;
  await R.tex('sign', draw(`<rect width="512" height="256" fill="#fff"/>
   <g><rect width="512" height="128" fill="#56786c"/><rect x="6" y="6" width="500" height="116" rx="12" fill="none" stroke="#f3e6c4" stroke-width="5"/><text x="300" y="82" font-size="60" text-anchor="middle" fill="#fdf3d6">동네 도서관</text>
     <g transform="translate(64 28)"><path d="M0 70 L0 10 Q40 0 64 12 Q88 0 128 10 L128 70 Q88 60 64 72 Q40 60 0 70Z" fill="#fdf3d6"/><path d="M64 12 L64 72" stroke="#56786c" stroke-width="4"/><path d="M12 28 q22 -6 40 2 M12 42 q22 -6 40 2 M76 30 q22 -8 40 -2 M76 44 q22 -8 40 -2" stroke="#b9a37a" stroke-width="3" fill="none"/></g></g>
   <g transform="translate(0 128)"><rect width="256" height="128" fill="#f6ecd2"/>
     <rect y="40" width="256" height="5" fill="#b08b62"/><rect y="86" width="256" height="5" fill="#b08b62"/>
     ${[['#d98c86',8],['#8fb4c9',10],['#e6c776',8],['#9cc2a3',12],['#b9a4d8',9],['#e2a77a',10],['#7da1b9',8],['#d98c86',11],['#e6c776',9],['#9cc2a3',10],['#b9a4d8',8],['#e2a77a',11]].reduce((a, [c, w]) => { a.s += `<rect x="${a.x}" y="${a.t}" width="${w}" height="38" fill="${c}"/>`; a.x += w + 2; return a; }, { s: '', x: 10, t: 4 }).s}
     ${[['#8fb4c9',9],['#d98c86',11],['#9cc2a3',8],['#e6c776',10],['#b9a4d8',12],['#e2a77a',9],['#7da1b9',10],['#d98c86',8],['#9cc2a3',11],['#e6c776',9]].reduce((a, [c, w]) => { a.s += `<rect x="${a.x}" y="50" width="${w}" height="36" fill="${c}"/>`; a.x += w + 2; return a; }, { s: '', x: 14 }).s}
     <path d="M0 128 L70 0 L92 0 L22 128Z" fill="#fff" opacity=".2"/></g>
   <g transform="translate(256 128)"><rect width="256" height="128" fill="#7fa6c9"/><rect x="10" y="10" width="236" height="108" rx="10" fill="none" stroke="#f6ecd2" stroke-width="5"/><text x="128" y="62" font-size="34" text-anchor="middle" fill="#fff">책 반납함</text><text x="128" y="98" font-size="20" text-anchor="middle" fill="#e8f0f8">BOOK RETURN</text></g>`, 512, 256));
  // plinth, body
  box(M.stone, 0, 0.06, 0, 5.0, 0.12, 4.8); box(M.stoneD, 0, 0.3, -0.2, 4.7, 0.36, 4.05);
  box(M.plaster, 0, 1.95, -0.2, 4.6, 3.2, 3.8, { uv: 1.2, res: 0.7 });
  box(M.brick, 0, 0.6, -0.2, 4.64, 0.5, 3.84, { uv: 1, res: 0.8 }); box(M.trim, 0, 0.88, -0.2, 4.7, 0.06, 3.9);
  box(M.trim, 0, 3.58, -0.2, 4.8, 0.14, 4.0); box(M.trim, 0, 3.5, -0.2, 4.72, 0.06, 3.92);
  // hip-gable roof: ridge along x; lantern row on the ridge
  gable(M.roof, M.plaster, 0, 3.62, -0.2, 4.9, 4.0, 1.1, { ridge: 'x', slab: 0.1, uv: 1.1 });
  box(M.trim, 0, 4.78, -0.2, 4.9, 0.06, 0.12); box(M.trim, 0, 4.7, -0.2, 4.9, 0.05, 0.05);
  box(M.plaster, 0, 4.95, -0.2, 3.0, 0.5, 0.9, { uv: 1 }); box(M.trim, 0, 5.22, -0.2, 3.2, 0.07, 1.04); frustum(M.roof, 0, 5.2, -0.2, 3.3, 1.14, 3.1, 0.9, 0.0001 + 0.02);
  for (const s of [-1, 1]) for (let i = -1; i <= 1; i++) { const g = face(s > 0 ? '+z' : '-z', s > 0 ? 0.2 : -0.7); win(g, M, i * 0.9, 4.95, 0.4, 0.34, { mullV: 1, sill: false, frameW: 0.03 }); }
  box(M.brick, -1.7, 4.4, -1.0, 0.45, 1.3, 0.45, { uv: 0.8 }); box(M.stone, -1.7, 5.05, -1.0, 0.56, 0.08, 0.56); box(M.black, -1.7, 5.095, -1.0, 0.3, 0.02, 0.3);
  // portico: pediment on 2 columns, front plane F at z=1.85
  const F = face('+z', 1.7), B = face('-z', -2.1), L = face('-x', -2.3), Rr = face('+x', 2.3);
  box(M.stone, 0, 0.12, 2.1, 2.2, 0.12, 0.6); box(M.stone, 0, 0.06, 2.22, 2.4, 0.12, 0.3); // top and lower step
  box(M.trim, 0, 3.32, 2.12, 2.5, 0.16, 0.58); // entablature
  for (const x of [-1.0, 1.0]) { cylinder(M.trimW, x, 1.7, 2.2, 0.13, 3.0, { seg: 10, bevel: 0 }); box(M.trim, x, 0.26, 2.2, 0.36, 0.12, 0.36); box(M.trim, x, 3.14, 2.2, 0.36, 0.1, 0.36); }
  for (const x of [-1.15, 1.15]) box(M.trim, x, 1.8, 1.9, 0.2, 3.1, 0.1);
  gable(M.roof, M.plaster, 0, 3.4, 2.05, 2.6, 0.66, 0.62, { ridge: 'z', slab: 0.08, uv: 1 });
  box(M.plaster, 0, 3.4, 1.9, 2.5, 0.03, 0.04); decal(M.sign, 0, 3.7, 2.4, 0, 0, '+z');
  // pediment face: the library sign, readable from the front
  box(M.woodD, 0, 3.6, 2.37, 1.2, 0.3, 0.04); cellDecal(M.sign, F, 0, 3.6, 0.69, 1.14, 0.26, 0, 1, 2); cellDecal(M.sign, F, 0, 3.84, 0.69, 0.001, 0.001, 0, 1, 2);
  // front sign above door and doors
  box(M.woodD, 0, 2.95, 2.3, 1.7, 0.36, 0.06); cellDecal(M.sign, F, 0, 2.95, 0.63, 1.64, 0.32, 0, 1, 2);
  F.box(M.trim, 0, 1.2, 0.06, 1.3, 2.4, 0.1); F.box(M.doorD, 0, 1.16, 0.09, 1.14, 2.3, 0.06);
  for (const s of [-1, 1]) { F.dec(M.glass, s * 0.28, 1.5, 0.125, 0.4, 0.9, 0); F.box(M.door, s * 0.28, 0.45, 0.125, 0.46, 0.7, 0.02); F.box(M.brass, s * 0.1, 1.0, 0.15, 0.025, 0.4, 0.03); }
  F.box(M.trim, 0, 1.16, 0.13, 0.03, 2.3, 0.03); F.box(M.trimW, 0, 2.5, 0.2, 1.5, 0.06, 0.3);
  lamp(F, M, -1.45, 2.4, 0); lamp(F, M, 1.45, 2.4, 0);
  // wings: tall windows each side + upper
  for (const s of [-1, 1]) {
    win(F, M, s * 1.75, 1.7, 0.7, 1.5, { mullV: 1, mullH: 1, lintel: true, flowerBox: true, shutters: true });
    win(F, M, s * 1.75, 3.0, 0.5, 0.45, { mullV: 1, sill: true, frameW: 0.035 });
  }
  // book return box + bench + bike rack + plants at the front right
  box(M.sky, 1.85, 0.6, 2.05, 0.46, 0.8, 0.3); box(M.sky, 1.85, 1.05, 2.05, 0.5, 0.1, 0.34); box(M.charcoal, 1.85, 0.72, 2.21, 0.3, 0.07, 0.02); cellDecal(M.sign, face('+z', 1.85), 1.85, 0.4, 0.21, 0.4, 0.2, 3, 2, 2);
  box(M.woodD, -1.9, 0.38, 2.15, 0.9, 0.06, 0.3); box(M.iron, -2.2, 0.17, 2.15, 0.06, 0.34, 0.26); box(M.iron, -1.6, 0.17, 2.15, 0.06, 0.34, 0.26); box(M.woodD, -1.9, 0.62, 2.28, 0.9, 0.3, 0.04);
  pottedPlant(M, -1.15, 2.2, 1.2, 0.12, M.pink); pottedPlant(M, 1.3, 2.2, 1.2, 0.12, M.yellow);
  // sides
  for (const g of [L, Rr]) { for (const a of [-1.3, 0, 1.3]) win(g, M, a, 1.8, 0.7, 1.7, { mullV: 1, mullH: 1, lintel: true, shutters: a === 0 }); for (const a of [-1.3, 0, 1.3]) win(g, M, a, 3.05, 0.45, 0.4, { mullV: 1, frameW: 0.03 }); }
  acUnit(Rr, M, 2.0, 0.9, 0); pipe(L, M, 1.95, 0.1, 3.5); pipe(Rr, M, -1.95, 0.1, 3.5);
  for (const a of [-1.4, 0, 1.4]) { win(B, M, a, 1.8, 0.7, 1.7, { mullV: 1, mullH: 1, lintel: true }); win(B, M, a, 3.05, 0.45, 0.4, { mullV: 1, frameW: 0.03 }); }
  B.box(M.trim, 1.8, 0.8, 0.04, 0.8, 1.6, 0.08); B.box(M.doorD, 1.8, 0.78, 0.08, 0.68, 1.5, 0.05); B.box(M.stone, 1.8, 0.05, 0.1, 1.0, 0.1, 0.2);
  tree(M, -2.0, -2.0, 2.6, 0.55, 0.1);
  return R.out();
}
