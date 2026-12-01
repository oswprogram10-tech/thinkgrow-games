import { registry, base, ctx, svgText, signCell, stripes, css, P, rng, box, cylinder, decal, transform } from './_gH.mjs';
import { drawing } from '../../style.mjs';

// 대형 할인마트: cream render box with parapet, long glass storefront with sale stickers, sage entrance canopy,
// big sign, shopping carts, vending machines, rooftop AC units and skylight dome, loading door behind.
export default async function make(row) {
  const { w: W, d: D, h: H } = row, R = registry();
  await base(R, { wall: [240, 230, 205], roof: [150, 156, 160], roofRows: 6, seed: 18 });
  const cells = [
    [0, 0, signCell('대형 할인마트', '#6aa296', '#fffaf0', 400, 100, 58)],
    [0, 104, stripes(256, 40, '#8fc4b0', '#fff6e8')],
    [270, 104, signCell('특가 세일', '#e08f88', '#fff', 130, 60, 28)],
    [410, 104, signCell('1+1', '#eed48f', '#b9564f', 90, 60, 34)],
    [410, 0, signCell('영업중', '#e08f88', '#fff', 100, 50, 24)],
    [0, 152, `<rect width="140" height="190" rx="8" fill="#fffaf0"/><rect x="6" y="6" width="128" height="178" rx="6" fill="none" stroke="#6aa296" stroke-width="4"/>${svgText('오늘의 행사', 70, 40, 22, '#6aa296')}${svgText('계란 30구', 70, 80, 20)}${svgText('5,990원', 70, 108, 24, '#c0605a')}${svgText('우유 2개', 70, 146, 20)}${svgText('3,500원', 70, 172, 20, '#c0605a')}`],
    [150, 152, signCell('택배 · 하역', '#c9b98e', '#5d5144', 150, 50, 22)],
    [310, 176, signCell('비상구', '#7fb99a', '#f6fff6', 110, 44, 24)],
    [150, 210, `<rect width="150" height="120" rx="6" fill="#eef3ee"/><rect x="0" y="0" width="150" height="26" fill="#6aa296"/>${svgText('카트 반납', 75, 20, 18, '#fff')}${svgText('100원 동전', 75, 62, 18)}${svgText('넣고 사용', 75, 88, 18)}`],
    [320, 230, `<rect width="160" height="100" fill="#f3e3a0"/><circle cx="40" cy="50" r="24" fill="#e58f88"/><circle cx="90" cy="50" r="22" fill="#9fc88a"/><circle cx="132" cy="50" r="20" fill="#f2b87a"/>${svgText('과일 · 채소', 80, 92, 15)}`],
  ];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">` + cells.map(([x, y, c]) => `<g transform="translate(${x},${y})">${c}</g>`).join('') + '</svg>';
  await R.tex('atlas', drawing(svg, 512, 512));
  const G = ctx(R, W, D, H, row.entrance, { inset: 0.3, insetX: 0.3 }), M = R.id, B = G.B, ex = row.entrance.x, rnd = rng(9);
  const top = 4.25, at = (f, u, y, off, w, h, r) => G.px(M.atlas, f, u, y, off, w, h, r), cx = (B.xl + B.xr) / 2, cz = (B.zb + B.zf) / 2, bw = B.xr - B.xl, bd = B.zf - B.zb;
  box(M.conc, 0, 0.05, 0, W, 0.1, D, { uv: 1.5, res: 1 });
  G.body(M.wall, top, 0.8);
  box(M.sand, cx, 0.26, cz, bw + 0.06, 0.32, bd + 0.06, { uv: 1, res: 1 });
  // parapet ring + roof deck
  const pt = 0.16, py = (top + H) / 2, ph = H - top;
  box(M.trim, cx, py, B.zf + 0.02, bw + 0.1, ph, pt); box(M.trim, cx, py, B.zb - 0.02, bw + 0.1, ph, pt);
  box(M.trim, B.xl - 0.02, py, cz, pt, ph, bd + 0.1); box(M.trim, B.xr + 0.02, py, cz, pt, ph, bd + 0.1);
  box(M.roof, cx, top + 0.03, cz, bw - 0.1, 0.06, bd - 0.1, { uv: 1.5, res: 1 });
  // ---- front: glass storefront
  G.door('z+', ex, 2.3, 2.3, 'sky', { noStep: false }); G.fb(M.trim, 'z+', ex, 2.55, 0, 2.6, 0.1, 0.1);
  G.fb(M.steel, 'z+', ex, 1.3, 0.12, 0.05, 2.2, 0.03);
  [[-2.55, 1.5], [2.55, 1.5], [-4.1, 1.3], [4.1, 1.3]].forEach(([u, w]) => { G.win('z+', u, 1.5, w, 1.9, { single: false }); });
  at('z+', -2.55, 1.2, 0.066, 0.7, 0.34, [270, 104, 130, 60]); at('z+', 4.1, 1.0, 0.066, 0.62, 0.42, [410, 104, 90, 60]);
  at('z+', 2.55, 1.0, 0.066, 0.9, 0.4, [320, 230, 160, 100]);
  // canopy
  G.fb(M.sage, 'z+', ex, 2.92, 0, 4.2, 0.14, D / 2 - B.zf); G.px(M.atlas, 'z+', ex, 2.85, D / 2 - B.zf + 0.004, 4.2, 0.2, [0, 104, 256, 40]);
  for (const s of [-1, 1]) G.fb(M.steel, 'z+', ex + s * 2.0, 1.5, D / 2 - B.zf - 0.05, 0.06, 2.8, 0.06);
  // big sign on the parapet wall
  G.fb(M.sage, 'z+', ex, 3.6, 0, 5.2, 0.9, 0.08); at('z+', ex, 3.6, 0.084, 5.1, 0.8, [0, 0, 400, 100]);
  at('z+', ex + 3.0, 3.55, 0.004, 1.0, 0.5, [410, 0, 100, 50]);
  for (const u of [-3.4, 3.4]) G.lamp('z+', u, 3.3);
  // banner poster stand, vending machines, cart bay
  G.aframe(-0.8 - 1.4, B.zf + 0.2, M.atlas, [0, 152, 140, 190]);
  G.vend('z+', -3.8, 'mint'); G.vend('z+', -3.0, 'peach'); G.vend('z+', 3.2, 'sky');
  // shopping carts, nested pair
  for (const [u, z0] of [[3.9, 0.15], [4.35, 0.15]]) { const z = B.zf + 0.2; box(M.steel, u, 0.1 + 0.36, z, 0.5, 0.04, 0.36); box(M.steel, u, 0.1 + 0.55, z, 0.52, 0.34, 0.38, { uv: 0.5 }); box(M.red, u, 0.1 + 0.75, z, 0.52, 0.04, 0.38); box(M.steel, u - 0.28, 0.1 + 0.8, z, 0.03, 0.04, 0.34); for (const dx of [-0.2, 0.2]) cylinder(M.ink, u + dx, 0.1 + 0.07, z, 0.07, 0.04, { axis: 'z', seg: 6, res: 9 }); }
  G.crate(1.9, B.zf + 0.2, 'wood', 1); G.pot(2.2 + 0.0, B.zf + 0.2, 0.9, 'butter'); G.pot(-1.5 - 0.5, B.zf + 0.2, 0.9, 'blush');
  for (const u of [-4.4, 4.5]) cylinder(M.red, u, 0.1 + 0.3, D / 2 - 0.1, 0.07, 0.6, { seg: 6, res: 9 });
  // ---- sides + back
  for (const f of ['x+', 'x-']) { for (const z of [-2.4, 0.2, 2.6]) G.win(f, z, 2.6, 1.1, 0.9); G.pipe(f, -3.4, 0.1, top - 0.1); }
  G.door('x+', 1.2, 1.0, 2.0, 'sage'); G.px(M.atlas, 'x+', 1.2, 2.35, 0.004, 0.7, 0.28, [310, 176, 110, 44]);
  G.fb(M.steel, 'z-', 1.5, 1.3, 0, 3.0, 2.4, 0.06); for (let k = 0; k < 9; k++) G.fb(M.warmGrey, 'z-', 1.5, 0.35 + k * 0.26, 0.06, 3.0, 0.03, 0.02);
  G.fb(M.trim, 'z-', 1.5, 2.6, 0, 3.2, 0.1, 0.1); at('z-', 1.5, 3.0, 0.004, 1.2, 0.4, [150, 152, 150, 50]);
  G.ac('z-', -2.6, 1.6); G.ac('z-', -1.2, 1.6); G.ac('z-', -3.9, 1.6); G.crate(3.7, B.zb - 0.2, 'wood', 3, 6); G.pipe('z-', 4.7, 0.1, top - 0.1);
  at('z-', -0.5, 1.3, 0.004, 1.0, 0.75, [150, 210, 150, 120]);
  // ---- rooftop: skylight domes, AC units, vent stacks, hatch
  cylinder(M.mint, -2.4, top + 0.18, -0.6, 0.9, 0.3, { seg: 12, res: 9, bevel: 0.14 }); cylinder(M.mint, 1.2, top + 0.18, -0.6, 0.9, 0.3, { seg: 12, res: 9, bevel: 0.14 });
  for (const [x, z] of [[3.4, -1.2], [3.4, 0.2], [-3.9, 1.6]]) { box(M.white, x, top + 0.31, z, 1.0, 0.5, 0.7); cylinder(M.steel, x, top + 0.57, z, 0.28, 0.04, { seg: 10, res: 9 }); box(M.steel, x, top + 0.07, z, 1.1, 0.06, 0.8); }
  for (const [x, z] of [[-1.0, 1.5], [0.4, 1.6]]) { cylinder(M.steel, x, top + 0.25, z, 0.09, 0.5, { seg: 8, res: 9 }); cylinder(M.dark, x, top + 0.52, z, 0.14, 0.05, { seg: 8, res: 9 }); }
  box(M.sand, 2.0, top + 0.17, 1.4, 0.8, 0.3, 0.8);
  return R.out();
}
