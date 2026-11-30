import { registry, base, ctx, barrel, svgText, signCell, stripes, css, P, rng, box, cylinder, decal, transform } from './_gH.mjs';
import { drawing } from '../../style.mjs';

// 상설 공설시장동: butter render, sage barrel roof, striped stall awnings, produce crates, big sign, loading dock behind.
export default async function make(row) {
  const { w: W, d: D, h: H } = row, R = registry();
  await base(R, { wall: [242, 228, 178], roof: [210, 228, 210], seed: 19 });
  const cells = [
    [0, 0, signCell('상설 공설시장', '#6f9d8c', '#fff6dc', 384, 96, 52)],
    [0, 100, stripes(256, 40, '#e29a92', '#fff6e8')], [0, 144, stripes(256, 40, '#8fc4b0', '#fff6e8')], [0, 188, stripes(256, 40, '#eed48f', '#fff6e8')],
    [388, 0, signCell('영업중', '#e08f88', '#fff', 100, 48, 24)],
    [0, 236, `<rect width="128" height="176" rx="8" fill="#2f3a46"/><rect x="6" y="6" width="116" height="164" rx="6" fill="none" stroke="#f3e3a0" stroke-width="3"/>${svgText('오늘의 특가', 64, 40, 20, '#f3e3a0')}${svgText('대파 1단', 64, 80, 20, '#fff')}${svgText('1,500원', 64, 108, 20, '#f2b8b0')}${svgText('사과 5알', 64, 142, 18, '#fff')}${svgText('4,000원', 64, 164, 15, '#f2b8b0')}`],
    [140, 236, `<rect width="180" height="100" rx="6" fill="#3a4a44"/>${svgText('사과 3,000', 90, 32, 22, '#fff')}${svgText('배 4,500', 90, 62, 22, '#f3e3a0')}${svgText('귤 한 봉 2,500', 90, 90, 20, '#f2b8b0')}`],
    [140, 340, signCell('하역장', '#c9b98e', '#5d5144', 120, 50, 24)],
    [270, 340, signCell('비상구', '#7fb99a', '#f6fff6', 110, 44, 24)],
    [400, 340, signCell('정육', '#d98f88', '#fff', 100, 44, 24)],
  ];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">` + cells.map(([x, y, c]) => `<g transform="translate(${x},${y})">${c}</g>`).join('') + '</svg>';
  await R.tex('atlas', drawing(svg, 512, 512));
  const G = ctx(R, W, D, H, row.entrance, { inset: 0.35, insetX: 0.3 }), M = R.id, B = G.B, ex = row.entrance.x, rnd = rng(5);
  const eave = 3.0, at = (f, u, y, off, w, h, r) => G.px(M.atlas, f, u, y, off, w, h, r);
  box(M.conc, 0, 0.05, 0, W, 0.1, D, { uv: 1.5, res: 1 });
  G.body(M.wall, eave, 0.8);
  box(M.sand, (B.xl + B.xr) / 2, 0.26, (B.zb + B.zf) / 2, B.xr - B.xl + 0.06, 0.32, B.zf - B.zb + 0.06, { uv: 1, res: 1 });
  barrel(M.roof, M.wall, 0, eave, (B.zb + B.zf) / 2 + 0.0, B.xr * 2, B.zf - B.zb + 0.0, H - eave, { n: 10, uv: 1.4 });
  box(M.trim, 0, eave - 0.04, B.zf + 0.02, B.xr * 2 + 0.1, 0.12, 0.07); box(M.trim, 0, eave - 0.04, B.zb - 0.02, B.xr * 2 + 0.1, 0.12, 0.07);
  // ---- front: double door, sign, stalls
  G.door('z+', ex, 1.7, 2.1, 'door');
  G.fb(M.trim, 'z+', ex, 2.28, 0, 2.0, 0.1, 0.1);
  G.fb(M.sage, 'z+', ex, 2.72, 0, 3.6, 0.62, 0.1); at('z+', ex, 2.72, 0.104, 3.5, 0.52, [0, 0, 384, 96]);
  box(M.dark, ex + 0.0, 2.38, B.zf + 0.04, 0.03, 0.2, 0.03);
  G.fb(M.trim, 'z+', ex, 1.25, 0.07, 0.04, 1.9, 0.03); // centre mullion in the double door
  at('z+', ex + 1.3, 1.5, 0.114, 0.5, 0.24, [388, 0, 100, 48]);
  const bays = [[-3.7, 0, 2], [-2.4, 1, 1], [2.4, 2, 1], [3.7, 0, 2]];
  bays.forEach(([u, k, fr], i) => {
    G.win('z+', u, 1.35, 1.0, 1.0, { frame: 'trim' });
    G.awning('z+', u, 2.45, 1.2, 0.4, ['blush', 'mint', 'butter'][k], M.atlas, [[0, 100, 256, 40], [0, 144, 256, 40], [0, 188, 256, 40]][k]);
  });
  // produce crates under each bay
  const col = ['red', 'butter', 'sage', 'peach', 'leaf', 'blush'];
  [-3.7, -2.4, 2.4, 3.7].forEach((u, i) => { for (const dx of [-0.28, 0.28]) { const z = B.zf + 0.2; box(M.wood, u + dx, 0.25, z, 0.5, 0.3, 0.36, { uv: 0.5 }); box(M[col[(i * 2 + (dx > 0 ? 1 : 0)) % 6]], u + dx, 0.42, z, 0.44, 0.08, 0.3); for (let k = 0; k < 3; k++) box(M[col[(i + k) % 6]], u + dx - 0.12 + k * 0.12, 0.49, z, 0.1, 0.06, 0.1); } });
  G.aframe(1.6, B.zf + 0.2, M.atlas, [0, 236, 128, 176]);
  G.fb(M.dark, 'z+', -1.5, 1.2, 0.02, 0.07, 0.6, 0.07); at('z+', -1.5, 1.45, 0.095, 0.9, 0.45, [140, 236, 180, 100]);
  G.pot(-1.35, B.zf + 0.2, 1, 'butter'); G.pot(1.1, B.zf + 0.2, 0.8, 'blush');
  for (const u of [-1.2, 1.2]) G.lamp('z+', u, 2.35);
  // ---- sides
  for (const f of ['x+', 'x-']) { for (const z of [-2.4, 0, 2.4]) G.win(f, z, 1.8, 1.0, 1.0, { shutters: 'sage' }); G.pipe(f, 3.35, 0.1, eave - 0.1); }
  G.ac('x+', -3.3, 2.4); G.bench(B.xr + 0.18, 1.0, 90);
  // ---- back: loading dock
  G.fb(M.steel, 'z-', -1.0, 1.25, 0, 2.6, 2.3, 0.06); for (let k = 0; k < 9; k++) G.fb(M.warmGrey, 'z-', -1.0, 0.4 + k * 0.25, 0.06, 2.6, 0.03, 0.02);
  G.fb(M.trim, 'z-', -1.0, 2.5, 0, 2.8, 0.1, 0.1); at('z-', -1.0, 2.8, 0.004, 0.9, 0.38, [140, 340, 120, 50]);
  G.door('z-', 1.8, 1.0, 2.0, 'sage'); at('z-', 1.8, 2.35, 0.004, 0.6, 0.24, [270, 340, 110, 44]);
  G.win('z-', 3.4, 1.7, 0.9, 0.8); G.win('z-', -3.4, 1.7, 0.9, 0.8);
  G.ac('z-', 0.4, 1.6); G.pipe('z-', -4.3, 0.1, eave - 0.1); G.pipe('z-', 4.3, 0.1, eave - 0.1);
  G.crate(-2.6, B.zb - 0.2, 'wood', 3, 8); G.crate(2.8, B.zb - 0.2, 'wood', 2, -10); G.bike(0.2, B.zb - 0.18, 0, 'peach');
  // hand cart
  box(M.dark, 3.7, 0.4, B.zb - 0.2, 0.7, 0.05, 0.4); cylinder(M.ink, 3.5, 0.26, B.zb - 0.2, 0.12, 0.04, { axis: 'z', seg: 8, res: 9 }); box(M.dark, 4.0, 0.7, B.zb - 0.2, 0.04, 0.6, 0.4);
  return R.out();
}
