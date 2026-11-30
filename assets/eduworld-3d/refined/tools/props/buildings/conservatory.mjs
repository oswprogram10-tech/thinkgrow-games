import { box, cylinder, decal, transform, S, P, registry, commonColors, draw, face, cellDecal, frustum, lathe, gable, win, pipe, lamp, pottedPlant, tree, bush } from './lm.mjs';

const plant = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#6f9f78" opacity=".75"><path d="M0 0 Q-30 -40 -50 -30 Q-20 -60 0 -70 Q20 -60 50 -30 Q30 -40 0 0Z"/><path d="M0 0 L0 30" stroke="#8a6a4c" stroke-width="5"/></g>`;
export default async function make(row) {
  const R = registry(); commonColors(R); const M = R.id;
  R.color('frame', [88, 128, 124]); R.color('frameL', [150, 186, 178]);
  await R.tex('brick', S.brickTexture([206, 140, 120], { rows: 12 }));
  await R.tex('pane', draw(`<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c6e4e6"/><stop offset="1" stop-color="#8fbfbd"/></linearGradient></defs><rect width="256" height="256" fill="url(#g)"/>
    ${plant(64, 230, 1.2)}${plant(196, 236, 0.9)}<path d="M20 256 L120 0 L150 0 L50 256Z" fill="#fff" opacity=".22"/><path d="M170 256 L230 110 L246 110 L186 256Z" fill="#fff" opacity=".14"/>
    <g stroke="#e8f4f2" stroke-width="3" opacity=".9"><path d="M0 0H256M0 128H256M128 0V256"/></g><rect width="256" height="256" fill="none" stroke="#6f9f98" stroke-width="6"/>`, 256, 256));
  await R.tex('sign', draw(`<rect width="512" height="256" fill="#fff"/>
   <g><rect width="512" height="128" fill="#44705f"/><rect x="6" y="6" width="500" height="116" rx="12" fill="none" stroke="#e8f0d8" stroke-width="5"/><text x="300" y="80" font-size="52" text-anchor="middle" fill="#f6f3df">유리 보타니컬 온실</text><g fill="#a8d19a" transform="translate(30 26)"><path d="M40 78 Q40 40 20 20 Q60 20 60 60 Q80 30 100 28 Q80 60 60 78Z"/></g></g>
   <g transform="translate(0 128)"><rect width="128" height="128" fill="#fff6e6"/><rect x="6" y="6" width="116" height="116" rx="12" fill="none" stroke="#7fb08c" stroke-width="6"/><text x="64" y="62" font-size="34" text-anchor="middle" fill="#4e8a62">영업중</text><text x="64" y="96" font-size="20" text-anchor="middle" fill="#8f7a66">OPEN</text></g>
   <g transform="translate(128 128)"><rect width="128" height="128" fill="#3f5a4e"/><text x="64" y="40" font-size="20" text-anchor="middle" fill="#f6ecd2">오늘의 식물</text><text x="64" y="72" font-size="16" text-anchor="middle" fill="#cfe6c8">몬스테라</text><text x="64" y="96" font-size="16" text-anchor="middle" fill="#cfe6c8">선인장 · 고무나무</text></g>
   <g transform="translate(256 128)"><rect width="256" height="128" fill="#f6ecd2"/><rect x="8" y="8" width="240" height="112" rx="8" fill="none" stroke="#b9a37a" stroke-width="4"/><text x="128" y="50" font-size="26" text-anchor="middle" fill="#6b5a48">온도 25°C · 습도 70%</text><text x="128" y="92" font-size="20" text-anchor="middle" fill="#8f7a66">문을 꼭 닫아주세요</text></g>`, 512, 256));
  const FW = 1.9, cz = -0.05, D = 3.9, W = 4.9;
  box(M.stone, 0, 0.05, 0, 5.1, 0.1, 4.8, { uv: 1 });
  box(M.brick, 0, 0.45, cz, W, 0.7, D, { uv: 1, res: 0.8 }); box(M.trim, 0, 0.82, cz, W + 0.06, 0.06, D + 0.06);
  // glass walls: one pane box per side with iron posts
  box(M.pane, 0, 1.65, cz, W - 0.1, 1.76, D - 0.1, { uv: 1.6 });
  for (let i = 0; i <= 8; i++) { const x = -W / 2 + 0.05 + (i * (W - 0.1)) / 8; for (const z of [cz + D / 2 - 0.05, cz - D / 2 + 0.05]) box(M.frame, x, 1.65, z, 0.06, 1.8, 0.07); }
  for (let i = 0; i <= 8; i++) { const z = cz - D / 2 + 0.05 + (i * (D - 0.1)) / 8; for (const x of [W / 2 - 0.05, -W / 2 + 0.05]) box(M.frame, x, 1.65, z, 0.07, 1.8, 0.06); }
  for (const y of [0.88, 2.5]) box(M.frame, 0, y, cz, W, 0.07, D); box(M.frame, 0, 1.7, cz, W + 0.01, 0.04, D + 0.01);
  // roof: glass ridge roof along x, ribs, ridge crest
  const h = 1.0, run = D / 2, ang = Math.atan2(h, run) * 180 / Math.PI, len = Math.hypot(run, h), eave = 2.55;
  gable(M.pane, M.pane, 0, eave, cz, W, D, h, { ridge: 'x', slab: 0.05, uv: 1.6 });
  for (const side of [-1, 1]) for (let i = 0; i <= 8; i++) { const x = -W / 2 + (i * W) / 8, p = box(M.frame, 0, 0, 0, 0.05, 0.06, len + 0.05); transform(p, { rotX: side * ang, about: [0, 0, 0] }); transform(p, { move: [x, eave + h / 2 + 0.04, cz + side * run / 2] }); }
  box(M.frame, 0, eave + h + 0.04, cz, W + 0.1, 0.07, 0.1); for (const sx of [-1, 1]) box(M.frame, sx * (W / 2 + 0.01), eave + 0.03, cz, 0.05, 0.06, D + 0.1);
  for (const sz of [-1, 1]) box(M.frame, 0, eave + 0.03, cz + sz * (D / 2 + 0.01), W + 0.1, 0.06, 0.05);
  // central lantern on the ridge
  box(M.frame, 0, 3.78, cz, 2.6, 0.06, 0.9); box(M.pane, 0, 4.06, cz, 2.5, 0.5, 0.8, { uv: 1.2 }); for (let i = 0; i <= 5; i++) { box(M.frame, -1.25 + i * 0.5, 4.06, cz + 0.4, 0.05, 0.52, 0.05); box(M.frame, -1.25 + i * 0.5, 4.06, cz - 0.4, 0.05, 0.52, 0.05); }
  gable(M.pane, M.pane, 0, 4.31, cz, 2.6, 0.9, 0.5, { ridge: 'x', slab: 0.04, uv: 1.2 }); box(M.frame, 0, 4.82, cz, 2.7, 0.06, 0.07);
  for (const sx of [-1, 1]) { cylinder(M.frame, sx * 1.3, 4.84, cz, 0.025, 0.1, { seg: 6 }); }
  // entrance bay at the front
  const bz = 2.15; box(M.brick, 0, 0.4, bz, 1.9, 0.6, 0.5, { uv: 1 }); box(M.pane, 0, 1.55, bz, 1.8, 1.6, 0.4, { uv: 1.4 });
  for (const x of [-0.9, 0.9]) for (const z of [1.95, 2.35]) box(M.frame, x, 1.5, z, 0.07, 2.0, 0.07);
  gable(M.pane, M.pane, 0, 2.5, bz, 1.9, 0.54, 0.75, { ridge: 'z', slab: 0.05, uv: 1.2 }); box(M.frame, 0, 3.27, bz, 0.08, 0.06, 0.58);
  box(M.frame, 0, 2.52, 2.4, 1.98, 0.06, 0.06);
  const F = face('+z', 2.4);
  F.dec(M.pane, 0, 1.2, 0.02, 0, 0, 0);
  F.box(M.frame, 0, 1.15, 0.03, 1.1, 2.3, 0.06); F.dec(M.pane, 0, 1.2, 0.065, 0.46, 1.9); F.dec(M.pane, 0, 1.2, 0.065, 0, 0);
  for (const s of [-1, 1]) { F.dec(M.pane, s * 0.26, 1.2, 0.065, 0.46, 1.9); F.box(M.frame, s * 0.26, 1.2, 0.075, 0.46, 0.04, 0.02); F.box(M.brass, s * 0.08, 1.05, 0.1, 0.025, 0.4, 0.03); }
  F.box(M.frame, 0, 1.15, 0.07, 0.04, 2.3, 0.02); F.box(M.frame, 0, 0.4, 0.07, 1.1, 0.04, 0.02);
  box(M.woodD, 0, 2.75, 2.42, 1.6, 0.34, 0.05); cellDecal(M.sign, F, 0, 2.75, 0.05, 1.54, 0.3, 0, 1, 2);
  cellDecal(M.sign, F, 0.0, 1.9, 0.08, 0.32, 0.32, 2, 4, 2);
  lamp(F, M, -0.95, 2.1, 0);
  // front planters with flowers and pots, bench, watering can, board
  for (const s of [-1, 1]) { const x = s * 1.75; box(M.brick, x, 0.28, 2.15, 0.9, 0.36, 0.34, { uv: 1 }); box(M.soil, x, 0.48, 2.15, 0.82, 0.05, 0.26); for (let i = 0; i < 5; i++) box([M.red, M.yellow, M.pink, M.lilac, M.peach][i], x - 0.34 + i * 0.17, 0.58, 2.15 + (i % 2 ? 0.05 : -0.05), 0.1, 0.14, 0.1); bush(M.leaf, x, 2.15, 0.3, 0.5, 0.4); }
  pottedPlant(M, -2.3, 2.15, 1.5, 0.1); pottedPlant(M, 0.0 + 1.1, 2.3, 1.2, 0.1, M.pink); box(M.woodD, 1.15, 0.12, 2.3, 0.01, 0.01, 0.01);
  box(M.woodD, -1.0, 0.18, 2.3, 0.5, 0.1, 0.3); for (const x of [-1.2, -0.8]) box(M.iron, x, 0.07, 2.3, 0.05, 0.14, 0.2);
  cylinder(M.teal, -0.98, 0.28, 2.3, 0.07, 0.1, { seg: 8 });
  box(M.woodD, 2.25, 0.4, 2.3, 0.04, 0.8, 0.05); box(M.woodD, 1.85, 0.4, 2.3, 0.04, 0.8, 0.05); box(M.black, 2.05, 0.4, 2.3, 0.44, 0.7, 0.03); cellDecal(M.sign, face('+z', 2.3), 2.05, 0.43, 0.035, 0.4, 0.6, 3, 4, 2);
  // sides: potted palms outside, rain barrel, pipes, back shelf of pots
  for (const sx of [-1, 1]) { pipe(face(sx > 0 ? '+x' : '-x', sx * 2.45), M, 1.9 * sx, 0.1, 2.5); }
  cylinder(M.woodD, 2.3, 0.3, -1.2, 0.2, 0.6, { seg: 10 }); cylinder(M.iron, 2.3, 0.45, -1.2, 0.205, 0.03, { seg: 10 }); cylinder(M.iron, 2.3, 0.2, -1.2, 0.205, 0.03, { seg: 10 });
  const sh = face('-z', -2.0); sh.box(M.woodD, -1.4, 0.7, 0.2, 1.6, 0.05, 0.4); sh.box(M.woodD, -1.4, 0.35, 0.2, 1.6, 0.05, 0.4); for (const x of [-2.15, -0.65]) sh.box(M.woodD, x, 0.4, 0.2, 0.05, 0.8, 0.4);
  for (let i = 0; i < 4; i++) { sh.cylUp(M.pot, -2.0 + i * 0.4, 0.8, 0.2, 0.09, 0.16, { seg: 8 }); sh.cylUp(M.leaf, -2.0 + i * 0.4, 0.95, 0.2, 0.09, 0.14, { seg: 8 }); sh.cylUp(M.pot, -2.0 + i * 0.4, 0.45, 0.2, 0.09, 0.16, { seg: 8 }); }
  sh.box(M.frame, 1.6, 0.95, 0.04, 0.8, 1.7, 0.08); sh.box(M.stone, 1.6, 0.05, 0.1, 1.0, 0.1, 0.2);
  tree(M, 2.0, -2.15, 2.5, 0.5, 0.1);
  return R.out();
}
