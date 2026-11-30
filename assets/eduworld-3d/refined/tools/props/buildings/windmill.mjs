import { box, cylinder, decal, transform, S, P, registry, commonColors, draw, face, cellDecal, frustum, lathe, gable, win, lamp, pottedPlant, tree, bush, rng } from './lm.mjs';

export default async function make(row) {
  const R = registry(); commonColors(R); const M = R.id;
  R.color('slate', [96, 112, 134]).color('cloth', [244, 236, 214]).color('timber', [120, 86, 66]);
  await R.tex('brick', S.brickTexture([198, 176, 156], { rows: 10 })); await R.tex('siding', S.sidingTexture([186, 138, 108], { boards: 12 }));
  await R.tex('thatch', S.roofTexture([226, 190, 120], { rows: 7 })); await R.tex('plaster', S.plasterTexture([236, 228, 210])); await R.tex('glass', S.glassTexture({ tint: [176, 204, 222] }));
  await R.tex('sign', draw(`<rect width="512" height="256" fill="#fff"/>
   <g><rect width="512" height="128" fill="#7a5a46"/><rect x="6" y="6" width="500" height="116" rx="12" fill="none" stroke="#f1d9a8" stroke-width="5"/><text x="256" y="84" font-size="62" text-anchor="middle" fill="#fbeccb">풍차 방앗간</text></g>
   <g transform="translate(0 128)"><rect width="128" height="128" fill="#fff6e6"/><rect x="6" y="6" width="116" height="116" rx="12" fill="none" stroke="#d9a85e" stroke-width="6"/><text x="64" y="62" font-size="34" text-anchor="middle" fill="#b9803a">영업중</text><text x="64" y="96" font-size="20" text-anchor="middle" fill="#8f7a66">OPEN</text></g>
   <g transform="translate(128 128)"><rect width="128" height="128" fill="#e8d6a8"/><path d="M64 20 Q40 50 50 80 Q64 100 78 80 Q88 50 64 20Z" fill="#d9a85e"/><path d="M64 28 L64 96 M50 52 L64 62 L78 52 M48 70 L64 80 L80 70" stroke="#8a6a3c" stroke-width="3" fill="none"/><text x="64" y="118" font-size="16" text-anchor="middle" fill="#6b5a48">밀가루</text></g>
   <g transform="translate(256 128)"><rect width="256" height="128" fill="#f6ecd2"/><rect x="8" y="8" width="240" height="112" rx="8" fill="none" stroke="#b9a37a" stroke-width="4"/><text x="128" y="52" font-size="26" text-anchor="middle" fill="#6b5a48">우리 밀 · 통밀가루</text><text x="128" y="92" font-size="20" text-anchor="middle" fill="#8f7a66">매일 아침 방아를 찧어요</text></g>`, 512, 256));
  const tcx = -0.95, tcz = -0.9;
  // ground
  box(M.stone, 0, 0.06, 0, 5.1, 0.12, 4.7, { uv: 1 }); box(M.grass, -0.5, 0.135, -0.35, 3.9, 0.03, 3.6); box(M.grass, 2.1, 0.135, -0.5, 0.7, 0.03, 3.6); box(M.sand, 0.9, 0.135, 2.15, 3.2, 0.03, 0.4);
  // tower: stone foot, wooden octagon, gallery, cap
  lathe(M.brick, tcx, 0.12, tcz, [[1.32, 0], [1.32, 1.0], [1.28, 1.0], [1.28, 1.15]], { seg: 8, a0: 22.5, a1: 382.5, uv: 1 });
  lathe(M.brick, tcx, 1.12, tcz, [[1.2, 0], [1.2, 0.1], [0.001, 0.1]], { seg: 8, a0: 22.5, a1: 382.5, uv: 1 });
  lathe(M.siding, tcx, 1.22, tcz, [[1.18, 0], [0.84, 3.0]], { seg: 8, a0: 22.5, a1: 382.5, uv: 1.2, flat: true });
  cylinder(M.trim, tcx, 1.25, tcz, 1.22, 0.07, { seg: 8 }); cylinder(M.timber, tcx, 4.2, tcz, 0.92, 0.12, { seg: 8 });
  lathe(M.slate, tcx, 4.25, tcz, [[0.95, 0], [0.9, 0.12], [0.7, 0.38], [0.42, 0.62], [0.12, 0.74], [0.001, 0.76]], { seg: 8, a0: 22.5, a1: 382.5 });
  cylinder(M.brass, tcx, 5.1, tcz, 0.04, 0.2, { seg: 6 }); box(M.brass, tcx, 5.16, tcz, 0.2, 0.03, 0.03);
  // gallery
  cylinder(M.woodD, tcx, 2.0, tcz, 1.45, 0.1, { seg: 8 }); cylinder(M.timber, tcx, 1.88, tcz, 1.3, 0.14, { seg: 8 });
  for (let k = 0; k < 8; k++) {
    const a = (k * 45 + 22.5) * Math.PI / 180, a2 = ((k + 1) * 45 + 22.5) * Math.PI / 180, R0 = 1.38;
    const px = tcx + Math.cos(a) * R0, pz = tcz + Math.sin(a) * R0, qx = tcx + Math.cos(a2) * R0, qz = tcz + Math.sin(a2) * R0;
    box(M.trimW, px, 2.3, pz, 0.07, 0.5, 0.07);
    const mx = (px + qx) / 2, mz = (pz + qz) / 2, len = Math.hypot(qx - px, qz - pz), rot = -Math.atan2(qz - pz, qx - px) * 180 / Math.PI;
    for (const y of [2.5, 2.25]) { const rb = box(M.trimW, mx, y, mz, len, 0.04, 0.04); transform(rb, { rotY: rot, about: [mx, y, mz] }); }
    // gallery brackets
    const bb = box(M.timber, tcx + Math.cos(a) * 1.3, 1.7, tcz + Math.sin(a) * 1.3, 0.06, 0.3, 0.06); void bb;
  }
  // tower windows and door
  const tw = (deg, y, rr, w, h) => {
    const g = decal(M.glass, 0, 0, 0, w, h, '+z'), fr = box(M.trimW, 0, 0, -0.02, w + 0.1, h + 0.1, 0.04), mu = box(M.trimW, 0, 0, 0.003, 0.03, h, 0.02);
    for (const p of [fr, g, mu]) { transform(p, { rotY: 90 - deg }); transform(p, { move: [tcx + Math.cos(deg * Math.PI / 180) * rr, y, tcz + Math.sin(deg * Math.PI / 180) * rr] }); }
  };
  const apo = (y) => (1.18 - (1.18 - 0.84) * ((y - 1.22) / 3.0)) * Math.cos(Math.PI / 8) + 0.02;
  for (const d of [0, 45, 135, 180, 225, 315]) tw(d, 3.0, apo(3.0), 0.34, 0.46);
  for (const d of [90, 180, 270, 0]) tw(d, 3.75, apo(3.75), 0.28, 0.36);
  // sails on the front of the cap: hub at (tcx, 4.55, tcz + 0.75)
  const hz = tcz + 0.82, hy = 4.5, ang0 = 50;
  cylinder(M.timber, tcx, hy, hz - 0.1, 0.12, 0.3, { axis: 'z', seg: 8 }); cylinder(M.brass, tcx, hy, hz + 0.1, 0.07, 0.06, { axis: 'z', seg: 8 });
  for (let k = 0; k < 4; k++) {
    const A = ang0 + k * 90, parts = [];
    parts.push(box(M.timber, tcx, hy + 0.95, hz + 0.1, 0.09, 1.9, 0.07)); // stock
    parts.push(box(M.timber, tcx + 0.24, hy + 1.2, hz + 0.14, 0.04, 1.3, 0.04), box(M.timber, tcx + 0.62, hy + 1.2, hz + 0.14, 0.04, 1.3, 0.04));
    parts.push(box(M.cloth, tcx + 0.43, hy + 1.2, hz + 0.12, 0.36, 1.25, 0.015));
    for (let i = 0; i < 5; i++) parts.push(box(M.timber, tcx + 0.43, hy + 0.65 + i * 0.25, hz + 0.15, 0.4, 0.035, 0.035));
    parts.push(box(M.timber, tcx + 0.43, hy + 1.82, hz + 0.14, 0.44, 0.04, 0.04));
    for (const p of parts) { transform(p, { rotZ: A, about: [tcx, hy, hz] }); if (!(k === 0 && p === parts[0])) p.decal = true; }
  }
  // tail pole and fan at the back
  box(M.timber, tcx, 4.5, tcz - 0.95, 0.07, 0.07, 0.8); box(M.timber, tcx, 4.1, tcz - 1.35, 0.05, 0.6, 0.05);
  for (let k = 0; k < 4; k++) { const b = box(M.cloth, tcx, 4.1 + 0.3, tcz - 1.38, 0.1, 0.3, 0.015); transform(b, { rotZ: k * 90, about: [tcx, 4.1, tcz - 1.38] }); b.decal = true; }
  // ---- miller's cottage in front: plaster with timber frame, thatched roof, door at the entrance
  const cx0 = 0.6, cw = 2.6, cz0 = 1.15, cd = 1.7, wh = 2.0, F = face('+z', cz0 + cd / 2);
  box(M.stoneD, cx0, 0.2, cz0, cw + 0.1, 0.16, cd + 0.1); box(M.plaster, cx0, 1.2, cz0, cw, 1.9, cd, { uv: 1.2, res: 0.7 });
  box(M.timber, cx0, 2.12, cz0, cw + 0.06, 0.1, cd + 0.06); box(M.timber, cx0, 1.2, cz0, cw + 0.06, 0.06, cd + 0.06);
  for (const x of [-1.3, -0.6, 0.6, 1.3]) box(M.timber, cx0 + x * 0.99, 1.2, cz0 + cd / 2 + 0.01, 0.1, 1.9, 0.04);
  gable(M.thatch, M.plaster, cx0, 2.15, cz0, cw + 0.4, cd + 0.5, 1.0, { ridge: 'x', slab: 0.16, uv: 1.2 });
  box(M.timber, cx0, 3.14, cz0, cw + 0.4, 0.08, 0.1); for (const sx of [-1, 1]) { box(M.timber, cx0 + sx * (cw / 2 + 0.1), 2.65, cz0, 0.05, 1.0, 0.04); }
  box(M.brick, cx0 + 0.9, 3.3, cz0 - 0.3, 0.32, 0.9, 0.32, { uv: 0.8 }); box(M.stone, cx0 + 0.9, 3.78, cz0 - 0.3, 0.4, 0.06, 0.4);
  // door at x = 0, shop sign, windows, lamp, mailbox, number plate
  F.box(M.trim, 0, 1.08, 0.04, 1.1, 2.0, 0.08); F.box(M.doorD, 0, 1.05, 0.07, 0.94, 1.9, 0.05);
  F.dec(M.glass, 0, 1.55, 0.1, 0.5, 0.6, 0); F.box(M.door, 0, 0.55, 0.1, 0.7, 0.8, 0.02); F.box(M.door, 0, 1.55, 0.095, 0.03, 0.6, 0.015); F.box(M.brass, 0.34, 1.0, 0.12, 0.03, 0.35, 0.03);
  F.box(M.woodD, 0, 2.4, 0.1, 1.9, 0.34, 0.06); cellDecal(M.sign, F, 0, 2.4, 0.135, 1.85, 0.3, 0, 1, 2);
  F.box(M.trimW, 0, 2.2, 0.18, 1.3, 0.05, 0.22); for (const x of [-0.6, 0.6]) F.box(M.timber, x, 2.1, 0.18, 0.04, 0.2, 0.04);
  F.box(M.stone, 0, 0.1, 0.2, 1.4, 0.1, 0.35); F.box(M.stone, 0, 0.04, 0.32, 1.5, 0.06, 0.15);
  win(F, M, 1.05, 1.3, 0.55, 0.7, { mullV: 1, mullH: 1, flowerBox: true, shutters: true, shutterMat: M.sage });
  win(F, M, -1.0, 1.3, 0.35, 0.7, { mullV: 1, shutters: false });
  lamp(F, M, 0.7, 1.9, 0); F.box(M.red, -0.78, 1.0, 0.08, 0.12, 0.16, 0.06); cellDecal(M.sign, F, 0.78, 1.7, 0.08, 0.16, 0.1, 3, 4, 2);
  cellDecal(M.sign, F, 0.35, 1.8, 0.115, 0.16, 0.16, 1, 4, 2);
  for (const g of [face('+x', cx0 + cw / 2), face('-x', cx0 - cw / 2)]) { win(g, M, 0, 1.3, 0.55, 0.7, { mullV: 1, mullH: 1, flowerBox: true }); g.box(M.plaster, 0, 2.9, 0.01, 0.7, 0.4, 0.02); }
  // sacks, crates, barrels, cart wheel, signs and fence in the yard
  for (const [x, z, s] of [[1.55, 2.2, 1], [1.8, 2.1, 0.9], [1.7, 1.95, 0.9]]) { cylinder(M.cloth, x, 0.15 + s * 0.17, z, 0.15 * s, 0.34 * s, { seg: 8 }); box(M.timber, x, 0.15 + s * 0.36, z, 0.1 * s, 0.03, 0.1 * s); }
  box(M.wood, 2.2, 0.3, 1.0, 0.6, 0.35, 0.5); box(M.wood, 2.2, 0.64, 1.0, 0.5, 0.3, 0.45); box(M.wood, 2.15, 0.28, 0.4, 0.5, 0.3, 0.4); for (const y of [0.3, 0.64]) box(M.timber, 2.2, y, 1.26, 0.62, 0.04, 0.02);
  cylinder(M.woodD, -1.3, 0.35, 2.05, 0.25, 0.5, { seg: 10 }); cylinder(M.iron, -1.3, 0.25, 2.05, 0.255, 0.03, { seg: 10 }); cylinder(M.iron, -1.3, 0.45, 2.05, 0.255, 0.03, { seg: 10 }); cylinder(M.brass, -1.3, 0.6, 2.05, 0.2, 0.02, { seg: 10 });
  cylinder(M.woodD, -2.0, 0.34, 1.5, 0.3, 0.04, { axis: 'z', seg: 12 }); cylinder(M.iron, -2.0, 0.34, 1.5, 0.05, 0.08, { axis: 'z', seg: 8 });
  box(M.woodD, -2.0, 0.17, 1.5, 0.06, 0.34, 0.1); box(M.cloth, -1.55, 0.2, 1.1, 0.4, 0.2, 0.3); box(M.cloth, -1.5, 0.4, 1.12, 0.35, 0.2, 0.28);
  box(M.black, -0.95, 0.48, 2.28, 0.46, 0.7, 0.04); box(M.woodD, -1.2, 0.2, 2.28, 0.04, 0.4, 0.05); box(M.woodD, -0.7, 0.2, 2.28, 0.04, 0.4, 0.05); // (menu board legs)
  cellDecal(M.sign, face('+z', 2.28), -0.95, 0.48, 0.025, 0.4, 0.58, 3, 4, 2);
  for (let i = 0; i < 5; i++) box(M.woodD, 1.15 + i * 0.25, 0.28, 2.3, 0.05, 0.4, 0.04); box(M.woodD, 1.65, 0.33, 2.3, 1.1, 0.04, 0.03); box(M.woodD, 1.65, 0.2, 2.3, 1.1, 0.04, 0.03);
  pottedPlant(M, 0.8, 2.15, 1.2, 0.12, M.yellow); bush(M.leafD, 2.35, 2.1, 0.3, 0.14); bush(M.leaf, -2.2, 0.2, 0.4, 0.14); bush(M.leaf, -2.3, -2.2, 0.45, 0.14); tree(M, 2.0, -1.8, 2.8, 0.6, 0.14);
  return R.out();
}
