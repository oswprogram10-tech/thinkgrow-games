import { box, cylinder, decal, transform, S, P, registry, commonColors, draw, face, cellDecal, frustum, lathe, gable, win, acUnit, pipe, lamp, pottedPlant, tree, bush } from './lm.mjs';

export default async function make(row) {
  const R = registry(); commonColors(R); const M = R.id;
  await R.tex('plaster', S.plasterTexture([226, 220, 228])); await R.tex('stone', S.concreteTexture([232, 226, 214], { joint: 0.25 }));
  await R.tex('dome', S.roofTexture([128, 178, 166], { rows: 10 })); await R.tex('glass', S.glassTexture({ tint: [176, 204, 222] }));
  await R.tex('sign', draw(`<rect width="512" height="256" fill="#fff"/>
   <g><rect width="512" height="128" fill="#44607a"/><rect x="6" y="6" width="500" height="116" rx="10" fill="none" stroke="#e6c987" stroke-width="5"/><text x="256" y="84" font-size="62" text-anchor="middle" fill="#f6ecd2">동네 박물관</text></g>
   <g transform="translate(0 128)"><rect width="128" height="128" fill="#c9776f"/><rect x="8" y="8" width="112" height="112" fill="none" stroke="#f6e3b8" stroke-width="4"/><path d="M64 22 l10 22 24 3 -18 16 5 24 -21 -12 -21 12 5 -24 -18 -16 24 -3z" fill="#f6e3b8"/><text x="64" y="112" font-size="20" text-anchor="middle" fill="#fff6e6">특별전</text></g>
   <g transform="translate(128 128)"><rect width="128" height="128" fill="#6f98b8"/><rect x="8" y="8" width="112" height="112" fill="none" stroke="#f6e3b8" stroke-width="4"/><path d="M34 90 q0 -50 30 -50 q30 0 30 50z M52 50 l24 0" fill="#f6e3b8"/><text x="64" y="112" font-size="20" text-anchor="middle" fill="#fff6e6">유물</text></g>
   <g transform="translate(256 128)"><rect width="256" height="128" fill="#f6ecd2"/><rect x="8" y="8" width="240" height="112" rx="8" fill="none" stroke="#b9a37a" stroke-width="4"/><text x="128" y="52" font-size="26" text-anchor="middle" fill="#6b5a48">입장 무료</text><text x="128" y="92" font-size="20" text-anchor="middle" fill="#8f7a66">10:00 ~ 17:00 · 월요일 휴관</text></g>`, 512, 256));
  const FW = 1.9;
  box(M.stone, 0, 0.06, 0, 5.2, 0.12, 4.9, { uv: 1 }); box(M.stone, 0, 0.3, -0.225, 4.9, 0.36, 4.4, { uv: 1 });
  box(M.plaster, 0, 1.95, -0.225, 4.7, 3.2, 4.2, { uv: 1.2, res: 0.7 }); box(M.stone, 0, 0.62, -0.225, 4.76, 0.5, 4.26, { uv: 1 });
  box(M.stone, 0, 3.6, -0.225, 4.9, 0.2, 4.4, { uv: 1 }); box(M.trim, 0, 3.47, -0.225, 4.78, 0.08, 4.28);
  for (const [x, z, w, d] of [[0, 1.95, 4.9, 0.12], [0, -2.3, 4.9, 0.12], [2.38, -0.225, 0.12, 4.4], [-2.38, -0.225, 0.12, 4.4]]) box(M.stone, x, 3.78, z, w, 0.2, d);
  // corner pilasters
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.stone, sx * 2.3, 1.95, sz > 0 ? 1.85 : -2.3, 0.2, 3.2, 0.2);
  // dome: drum with windows, copper-teal dome, lantern, finial
  cylinder(M.stone, 0, 3.95, -0.3, 1.05, 0.3, { seg: 12 }); cylinder(M.plaster, 0, 4.4, -0.3, 0.92, 0.6, { seg: 12, uv: 1 });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; const p = decal(M.glass, Math.cos(a) * 0.93, 4.4, -0.3 + Math.sin(a) * 0.93, 0.26, 0.4, '+z'); const q = box(M.trimW, Math.cos(a) * 0.925, 4.4, -0.3 + Math.sin(a) * 0.925, 0.34, 0.48, 0.03); transform(q, { rotY: 90 - (a * 180 / Math.PI), about: [Math.cos(a) * 0.925, 4.4, -0.3 + Math.sin(a) * 0.925] }); }
  cylinder(M.trimW, 0, 4.72, -0.3, 0.99, 0.08, { seg: 12 });
  lathe(M.dome, 0, 4.74, -0.3, [[0.98, 0], [0.96, 0.12], [0.84, 0.3], [0.62, 0.45], [0.36, 0.55], [0.16, 0.6]], { seg: 12, uv: 1 });
  cylinder(M.trimW, 0, 5.4 - 0.16, -0.3, 0.12, 0.2, { seg: 8 }); cylinder(M.brass, 0, 5.38, -0.3, 0.03, 0.04, { seg: 6 }); cylinder(M.brass, 0, 5.2, -0.3, 0.03, 0.04, { seg: 6 });
  for (const s of [-1, 1]) { cylinder(M.trimW, s * 1.7, 3.95, 0.8, 0.12, 0.3, { seg: 8 }); }
  // portico: 4 columns, entablature, pediment, steps
  const F = face('+z', FW), B = face('-z', -2.33), L = face('-x', -2.35), Rr = face('+x', 2.35);
  box(M.stone, 0, 0.1, 2.15, 3.8, 0.2, 0.6, { uv: 1 }); box(M.stone, 0, 0.05, 2.35, 4.1, 0.1, 0.2, { uv: 1 });
  box(M.stone, 0, 3.3, 2.18, 3.9, 0.22, 0.5, { uv: 1 }); box(M.trim, 0, 3.15, 2.18, 3.8, 0.08, 0.44);
  for (const x of [-1.7, -0.6, 0.6, 1.7]) { cylinder(M.trimW, x, 1.7, 2.18, 0.14, 2.9, { seg: 10 }); box(M.stone, x, 0.3, 2.18, 0.38, 0.2, 0.38); box(M.stone, x, 3.1, 2.18, 0.38, 0.1, 0.38); }
  gable(M.dome, M.plaster, 0, 3.42, 2.15, 4.0, 0.5, 0.6, { ridge: 'x', slab: 0.1, uv: 1 }); box(M.stone, 0, 3.8, 1.9, 4.0, 0.04, 0.04);
  gable(M.stone, null, 0, 3.4, 2.18, 4.0, 0.52, 0.5, { ridge: 'x', slab: 0.08, uv: 1 }); 
  box(M.woodD, 0, 2.92, 2.4, 1.5, 0.34, 0.05); cellDecal(M.sign, F, 0, 2.92, 0.53, 1.44, 0.3, 0, 1, 2);
  // door
  F.box(M.trim, 0, 1.15, 0.05, 1.3, 2.3, 0.1); F.box(M.doorD, 0, 1.1, 0.08, 1.14, 2.2, 0.06);
  for (const s of [-1, 1]) { F.dec(M.glass, s * 0.28, 1.5, 0.115, 0.42, 1.0, 0); F.box(M.door, s * 0.28, 0.42, 0.115, 0.46, 0.64, 0.02); F.box(M.brass, s * 0.09, 1.0, 0.14, 0.025, 0.4, 0.03); }
  F.box(M.brass, 0, 2.3, 0.14, 1.0, 0.03, 0.03);
  // banners between columns and on wings
  for (const x of [-1.15, 1.15]) { F.box(M.iron, x, 2.65, 0.3, 0.4, 0.03, 0.06); }
  for (const [x, i] of [[-1.15, 1], [1.15, 2]]) { F.box(M.red, x, 1.85, 0.32, 0.4, 1.4, 0.02); cellDecal(M.sign, F, x, 1.85, 0.335, 0.36, 1.2, i === 1 ? 2 : 3, 4, 2); }
  F.box(M.woodD, 1.75, 1.4, 0.22, 0.5, 0.32, 0.03);
  for (const s of [-1, 1]) { win(F, M, s * 2.05 * 0.99 * 0 + s * 2.1 * 0.9, 1.8, 0.0001 + 0.55, 1.5, { mullV: 1, mullH: 2, lintel: true, frameW: 0.04 }); }
  cellDecal(M.sign, face('+z', FW), 0, 0.9, 0.5, 0, 0, 3, 2, 2);
  lamp(F, M, -2.15, 2.3, 0); lamp(F, M, 2.15, 2.3, 0);
  // urns, bench, plants
  for (const s of [-1, 1]) { box(M.stone, s * 2.3, 0.3, 2.35, 0.32, 0.5, 0.32, { uv: 1 }); lathe(M.leaf, s * 2.3, 0.55, 2.35, [[0.001, 0], [0.12, 0.05], [0.15, 0.2], [0.001, 0.3]], { seg: 8 }); }
  box(M.woodD, -1.5, 0.4, 2.3, 0.9, 0.06, 0.3); box(M.iron, -1.8, 0.18, 2.3, 0.06, 0.36, 0.26); box(M.iron, -1.2, 0.18, 2.3, 0.06, 0.36, 0.26); box(M.woodD, -1.5, 0.65, 2.42, 0.9, 0.3, 0.04);
  // flank windows
  for (const g of [L, Rr]) { for (const a of [-1.3, 0, 1.3]) win(g, M, a, 1.9, 0.7, 1.5, { mullV: 1, mullH: 1, lintel: true, shutters: false }); acUnit(g, M, 1.9, 3.1, 0); }
  pipe(L, M, 2.0, 0.1, 3.5); pipe(Rr, M, -2.0, 0.1, 3.5);
  for (const a of [-1.3, 0, 1.3]) win(B, M, a, 1.9, 0.7, 1.5, { mullV: 1, mullH: 1, lintel: true });
  B.box(M.trim, 1.9, 0.8, 0.03, 0.7, 1.6, 0.06); B.box(M.doorD, 1.9, 0.78, 0.06, 0.6, 1.5, 0.04); B.box(M.stone, 1.9, 0.05, 0.05, 0.9, 0.1, 0.1);
  bush(M.leafD, -2.3, 1.3, 0.35, 0.12); bush(M.leafD, 2.3, 1.3, 0.35, 0.12); tree(M, -2.0, -2.1, 2.6, 0.5, 0.1);
  return R.out();
}
