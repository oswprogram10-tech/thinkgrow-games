import { box, cylinder, decal, transform, S, P, registry, commonColors, draw, face, cellDecal, frustum, lathe, win, acUnit, pipe, lamp, pottedPlant, tree, bush, rng } from './lm.mjs';

export default async function make(row) {
  const R = registry(); commonColors(R); const M = R.id;
  await R.tex('plaster', S.plasterTexture([242, 226, 190])); await R.tex('brick', S.brickTexture([212, 150, 128], { rows: 12 }));
  await R.tex('roof', S.roofTexture([112, 132, 146], { rows: 8 })); await R.tex('glass', S.glassTexture({ tint: [182, 208, 220] }));
  const loaf = (x, y, w, h, c) => `<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}"/><path d="M${x - w * .5} ${y - h * .4} l${w * .3} ${-h * .5} M${x} ${y - h * .5} l${w * .3} ${-h * .5}" stroke="#f3dcae" stroke-width="2" fill="none"/>`;
  await R.tex('shop', draw(`<rect width="256" height="256" fill="#fff"/>
   <g><rect width="128" height="128" fill="#f8e6c8"/><rect y="40" width="128" height="4" fill="#b98e66"/><rect y="84" width="128" height="4" fill="#b98e66"/><rect y="124" width="128" height="4" fill="#b98e66"/>
   ${loaf(24, 34, 16, 8, '#d49a5a')}${loaf(52, 35, 14, 7, '#c98a4c')}${loaf(82, 34, 16, 8, '#dca866')}${loaf(110, 35, 12, 7, '#c98a4c')}
   <rect x="14" y="62" width="30" height="20" rx="4" fill="#f6b9c0"/><circle cx="29" cy="60" r="5" fill="#d9534f"/><rect x="56" y="64" width="26" height="18" rx="4" fill="#f4ecd0"/><circle cx="69" cy="62" r="4" fill="#8a5a3c"/><rect x="92" y="66" width="24" height="16" rx="4" fill="#cdb4e6"/>
   ${loaf(24, 110, 14, 10, '#d9a066')}${loaf(60, 112, 18, 8, '#c58546')}${loaf(98, 111, 16, 9, '#dcae70')}
   <path d="M0 128 L70 0 L92 0 L22 128Z" fill="#fff" opacity=".18"/></g>
   <g transform="translate(128 0)"><rect width="128" height="128" fill="#3f5a4e"/><rect x="5" y="5" width="118" height="118" rx="6" fill="none" stroke="#d9c9a0" stroke-width="4"/><text x="64" y="38" font-size="19" text-anchor="middle" fill="#fff2cc">오늘의 빵</text><text x="14" y="66" font-size="13" fill="#f6d9d0">소보로 · 1,800</text><text x="14" y="86" font-size="13" fill="#f6d9d0">식빵 · 3,500</text><text x="14" y="106" font-size="13" fill="#f6d9d0">크루아상 · 2,800</text></g>
   <g transform="translate(0 128)"><rect width="128" height="128" fill="#fff6e6"/><rect x="6" y="6" width="116" height="116" rx="12" fill="none" stroke="#e48a86" stroke-width="6"/><text x="64" y="62" font-size="34" text-anchor="middle" fill="#d9534f">영업중</text><text x="64" y="96" font-size="20" text-anchor="middle" fill="#8f7a66">OPEN</text></g>
   <g transform="translate(128 128)"><rect width="128" height="128" fill="#b5d3e0"/><circle cx="64" cy="64" r="48" fill="#fff6e6"/>${loaf(64, 68, 30, 16, '#d49a5a')}<path d="M44 58 q20 -14 40 0" stroke="#f3dcae" stroke-width="3" fill="none"/></g>`, 256, 256));
  await R.tex('sign', draw(`<rect width="512" height="128" fill="#c9e3d6"/><rect x="6" y="6" width="500" height="116" rx="14" fill="none" stroke="#fff6e6" stroke-width="6"/><text x="256" y="82" font-size="62" text-anchor="middle" fill="#6b4a38">동네 베이커리</text>
   <g stroke="#d9a85e" stroke-width="4" fill="#e8c57a"><path d="M40 100 L40 28"/><ellipse cx="32" cy="44" rx="6" ry="11"/><ellipse cx="48" cy="52" rx="6" ry="11"/><ellipse cx="32" cy="68" rx="6" ry="11"/><ellipse cx="48" cy="76" rx="6" ry="11"/>
   <path d="M472 100 L472 28"/><ellipse cx="464" cy="44" rx="6" ry="11"/><ellipse cx="480" cy="52" rx="6" ry="11"/><ellipse cx="464" cy="68" rx="6" ry="11"/><ellipse cx="480" cy="76" rx="6" ry="11"/></g>`, 512, 128));
  const FW = 2.0, FS = 2.35; // front wall plane, footprint edge
  // plinth, walls, bands
  box(M.stone, 0, 0.05, 0, 4.8, 0.1, 4.7, { uv: 1 });
  box(M.plaster, 0, 2.05, 0.025, 4.5, 3.9, 3.95, { uv: 1.2, res: 0.7 });
  box(M.brick, 0, 0.5, 0.025, 4.54, 0.8, 3.99, { uv: 1, res: 0.8 });
  box(M.trim, 0, 0.92, 0.025, 4.58, 0.06, 4.03);
  box(M.trim, 0, 2.97, 0.025, 4.6, 0.06, 4.05); box(M.trim, 0, 3.97, 0, 4.8, 0.12, 4.7, { res: 0.8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.trim, sx * 2.25, 2.05, sz > 0 ? 2.0 : -1.95, 0.1, 3.9, 0.1);
  // mansard roof, flat top, dormer, chimney
  frustum(M.roof, 0, 4.03, 0, 4.7, 4.6, 3.1, 3.0, 0.82, { uv: 1.1 });
  box(M.roof, 0, 4.86, 0, 3.1, 0.05, 3.0, { uv: 1, res: 0.8 }); box(M.trim, 0, 4.9, 0, 3.2, 0.06, 3.1);
  for (const [x, z, w, d] of [[0, 1.52, 3.2, 0.06], [0, -1.52, 3.2, 0.06], [1.6, 0, 0.06, 3.1], [-1.6, 0, 0.06, 3.1]]) box(M.trimW, x, 4.96, z, w, 0.14, d);
  box(M.brick, 1.55, 4.55, -1.1, 0.5, 1.1, 0.5, { uv: 0.8 }); box(M.stone, 1.55, 5.0 - 0.03, -1.1, 0.6, 0.06, 0.6); box(M.black, 1.55, 4.99, -1.1, 0.34, 0.02, 0.34);
  // dormer (front)
  box(M.plaster, 0, 4.4, 1.9, 1.0, 0.7, 0.5); box(M.trim, 0, 4.78, 1.9, 1.15, 0.07, 0.62); frustum(M.roof, 0, 4.74, 1.9, 1.2, 0.6, 0.2, 0.1, 0.18);
  const F = face('+z', FW), B = face('-z', -1.95), L = face('-x', -2.25), Rr = face('+x', 2.25);
  decal(M.glass, 0, 4.4, 2.155, 0.62, 0.5, '+z'); for (const s of [-1, 1]) box(M.trim, s * 0.35, 4.4, 2.15, 0.08, 0.6, 0.04); box(M.trim, 0, 4.4, 2.152, 0.62, 0.04, 0.03); box(M.trim, 0, 4.4, 2.152, 0.03, 0.5, 0.03);
  // ---- front: shop windows, door, sign, awning
  box(M.woodD, 0, 2.7, 2.08, 4.5, 0.5, 0.16); decal(M.sign, 0, 2.7, 2.165, 3.7, 0.46, '+z'); box(M.trim, 0, 2.43, 2.1, 4.54, 0.05, 0.2); box(M.trim, 0, 2.97, 2.1, 4.54, 0.04, 0.2);
  for (const s of [-1, 1]) {
    const a = s * 1.4;
    box(M.woodD, a, 1.08, 2.04, 1.6, 0.16, 0.08); // sill board
    box(M.brick, a, 0.5, 2.03, 1.56, 0.8, 0.06, { uv: 1 });
    f_shop(F, M, a);
    // shutter box above shop window
    box(M.stoneD, a, 2.3, 2.05, 1.56, 0.14, 0.1);
    // awning slats
    for (let i = 0; i < 8; i++) { const p = box(i % 2 ? M.white : M.red, a - 0.7 + i * 0.2, 2.18, 2.18, 0.2, 0.04, 0.32); transform(p, { rotX: 28, about: [a - 0.7 + i * 0.2, 2.3, 2.02] }); }
    
    // flower bucket + crate on stoop
    box(M.wood, a + s * 0.0, 0.18, 2.2, 0.5, 0.26, 0.28); for (let k = 0; k < 4; k++) box([M.red, M.yellow, M.pink, M.peach][k], a - 0.18 + k * 0.12, 0.38, 2.2, 0.09, 0.07, 0.1);
  }
  // door
  F.box(M.trim, 0, 1.12, 0.05, 1.14, 2.24, 0.1); F.box(M.doorD, 0, 1.1, 0.07, 0.94, 2.1, 0.06); F.dec(M.glass, 0, 1.45, 0.105, 0.58, 1.1, 0);
  F.box(M.door, 0, 0.45, 0.11, 0.7, 0.58, 0.02); F.box(M.brass, 0.36, 1.05, 0.14, 0.03, 0.5, 0.03); F.box(M.brass, -0.36, 1.05, 0.14, 0.015, 0.05, 0.015);
  F.box(M.trimW, 0, 2.28, 0.17, 1.44, 0.08, 0.34); F.box(M.stoneD, 0, 2.24, 0.17, 1.3, 0.04, 0.3);
  cellDecal(M.shop, F, -0.0, 1.9, 0.115, 0.36, 0.36, 2, 2, 2);
  box(M.stone, 0, 0.06, 2.18, 1.5, 0.12, 0.3);
  lamp(F, M, 0.85, 2.0, 0.0);
  // blade sign + A-frame + vending
  box(M.iron, 2.3 - 0.02, 2.05, 2.15, 0.04, 0.04, 0.38);
  F.box(M.trimW, 2.1, 1.85, 0.03, 0.36, 0.36, 0.03); cellDecal(M.shop, F, 2.1, 1.85, 0.05, 0.32, 0.32, 3, 2, 2);
  box(M.woodD, -2.0, 0.375, 2.2, 0.04, 0.75, 0.05); box(M.woodD, -1.5, 0.375, 2.2, 0.04, 0.75, 0.05); box(M.black, -1.75, 0.37, 2.2, 0.5, 0.68, 0.035); decal(M.shop, -1.75, 0.4, 2.24, 0.44, 0.58, '+z').uvs = [0.5, 0.5, 1, 0.5, 1, 0, 0.5, 0];
  pottedPlant(M, 1.95, 2.12, 1.3, 0.1, M.pink);
  // ---- upper floor windows
  for (const a of [-1.55, 1.55, 0]) win(F, M, a, 3.5, 0.74, 0.7, { shutters: a !== 0, flowerBox: true, mullV: 1, lintel: true });
  // ---- sides and back
  for (const [g, tag] of [[L, 'L'], [Rr, 'R']]) {
    for (const a of [-1.1, 1.1]) { win(g, M, a, 3.45, 0.7, 0.72, { mullV: 1, sill: true, shutters: true }); }
    win(g, M, 0.0, 1.8, 0.8, 0.9, { mullV: 1, mullH: 1, lintel: true, flowerBox: tag === 'L' });
    win(g, M, 1.15, 1.8, 0.8, 0.9, { mullV: 1, sill: true, grille: true }); win(g, M, -1.15, 1.8, 0.8, 0.9, { mullV: 1, sill: true });
  }
  acUnit(Rr, M, 0.0, 2.9, 0.0); pipe(L, M, 1.9, 0.1, 3.9); pipe(Rr, M, -1.9, 0.1, 3.9);
  for (const a of [-1.3, 0, 1.3]) win(B, M, a, 3.45, 0.7, 0.72, { shutters: true, mullV: 1 });
  win(B, M, 1.2, 1.8, 0.8, 0.9, { mullV: 1 }); win(B, M, -1.2, 1.8, 0.8, 0.9, { mullV: 1, grille: true });
  B.box(M.trim, 0, 1.05, 0.04, 1.0, 2.1, 0.08); B.box(M.doorD, 0, 1.0, 0.08, 0.84, 1.98, 0.05); B.box(M.stone, 0, 0.05, 0.2, 1.3, 0.1, 0.4); B.box(M.brass, 0.3, 1.0, 0.12, 0.03, 0.2, 0.03); lamp(B, M, 0.75, 2.0, 0);
  box(M.wood, -1.5, 0.35, -2.15, 0.8, 0.5, 0.35); box(M.wood, -0.9, 0.25, -2.15, 0.5, 0.3, 0.35); tree(M, 1.7, -2.0, 2.4, 0.55, 0.1);
  return { ...R.out() };
}
const i2 = (M, k) => M.trimW;
function f_shop(F, M, a) {
  F.box(M.trim, a, 1.75, 0.03, 1.58, 1.26, 0.06); F.box(M.dark, a, 1.7, 0.05, 1.5, 1.18, 0.02);
  cellDecal(M.shop, F, a, 1.7, 0.065, 1.42, 1.1, 0, 2, 2);
  F.box(M.trim, a, 1.7, 0.075, 0.035, 1.18, 0.02);
}
