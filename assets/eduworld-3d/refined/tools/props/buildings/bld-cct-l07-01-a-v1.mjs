import { registry, base, ctx, hip, gables, svgText, signCell, css, P, rng, box, cylinder, decal, transform } from './_gH.mjs';
import { prism } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

// 단관 영화관: peach render, slate gable roof, marquee over the door with bulbs, rooftop sign, poster cases, ticket window.
const poster = (x, y, bg, title, art) => `<rect x="${x}" y="${y}" width="96" height="140" rx="4" fill="${bg}"/>${art(x, y)}<rect x="${x + 6}" y="${y + 104}" width="84" height="26" rx="3" fill="rgba(255,250,240,0.85)"/>${svgText(title, x + 48, y + 124, 17)}`;
export default async function make(row) {
  const { w: W, d: D, h: H } = row, R = registry();
  await base(R, { wall: [244, 214, 196], roof: [104, 120, 138], seed: 7 });
  const bulbs = (w, h, n) => Array.from({ length: n }, (_, i) => `<circle cx="${10 + (i * (w - 20)) / (n - 1)}" cy="8" r="4" fill="#fff3b0"/><circle cx="${10 + (i * (w - 20)) / (n - 1)}" cy="${h - 8}" r="4" fill="#fff3b0"/>`).join('');
  const cells = [
    [0, 0, `<rect width="320" height="80" rx="8" fill="#b9564f"/>${bulbs(320, 80, 14)}${svgText('단관극장 · 상영중', 160, 50, 34, '#fff6dc')}`],
    [0, 80, `<rect width="320" height="100" rx="12" fill="#5f7a8c"/><rect x="6" y="6" width="308" height="88" rx="9" fill="none" stroke="#f3e3c2" stroke-width="4"/>${svgText('영화관', 160, 64, 54, '#fff1d0')}`],
    [320, 0, signCell('매표소', '#9fc4b8', '#46605a', 128, 64, 30)],
    [320, 64, signCell('비상구', '#7fb99a', '#f6fff6', 128, 48, 26)],
    [448, 0, signCell('상영중', '#e08f88', '#fff', 64, 64, 18)],
    [0, 190, poster(0, 0, '#a7c7e0', '우주 탐험', (x, y) => `<circle cx="${x + 48}" cy="${y + 45}" r="26" fill="#f3e3a0"/><circle cx="${x + 58}" cy="${y + 38}" r="7" fill="#a7c7e0"/>`)],
    [100, 190, poster(0, 0, '#f2c0b0', '바다 친구', (x, y) => `<ellipse cx="${x + 46}" cy="${y + 52}" rx="30" ry="18" fill="#7fb7c4"/><polygon points="${x + 76},${y + 52} ${x + 92},${y + 38} ${x + 92},${y + 66}" fill="#7fb7c4"/>`)],
    [200, 190, poster(0, 0, '#cfe0b8', '숲속 모험', (x, y) => `<polygon points="${x + 48},${y + 14} ${x + 76},${y + 80} ${x + 20},${y + 80}" fill="#7aa97a"/><rect x="${x + 44}" y="${y + 80}" width="8" height="14" fill="#9a7658"/>`)],
    [300, 190, poster(0, 0, '#d7c6ea', '별빛 소녀', (x, y) => `<polygon points="${x + 48},${y + 18} ${x + 56},${y + 42} ${x + 80},${y + 42} ${x + 60},${y + 58} ${x + 68},${y + 84} ${x + 48},${y + 68} ${x + 28},${y + 84} ${x + 36},${y + 58} ${x + 16},${y + 42} ${x + 40},${y + 42}" fill="#f3e3a0"/>`)],
    [0, 350, `<rect width="128" height="160" rx="8" fill="#f3e3c2"/><rect x="6" y="6" width="116" height="148" rx="6" fill="none" stroke="#b9564f" stroke-width="4"/>${svgText('팝콘', 64, 50, 34, '#b9564f')}${svgText('3,000원', 64, 92, 24)}${svgText('오늘 상영', 64, 128, 18)}`],
    [140, 350, `<rect width="160" height="80" rx="6" fill="#2f3a46"/>${svgText('오늘의 상영표', 80, 28, 17, '#f3e3a0')}${svgText('10:30  13:00', 80, 52, 17, '#fff')}${svgText('15:30  18:00', 80, 72, 17, '#fff')}`],
  ];
  const AW = 512, AH = 512, svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${AW}" height="${AH}">` + cells.map(([x, y, c]) => `<g transform="translate(${x},${y})">${c}</g>`).join('') + '</svg>';
  await R.tex('atlas', drawing(svg, AW, AH));
  const G = ctx(R, W, D, H, row.entrance, { inset: 0.3, insetX: 0.3 }), M = R.id, B = G.B, ex = row.entrance.x, T = (r) => [r[0], r[1], r[2], r[3]];
  const eave = 3.15, at = (f, u, y, off, w, h, r) => G.px(M.atlas, f, u, y, off, w, h, r);
  // pad (the footprint), plinth, body
  box(M.conc, 0, 0.05, 0, W, 0.1, D, { uv: 1.5, res: 1 });
  G.body(M.wall, eave, 0.8);
  box(M.sand, (B.xl + B.xr) / 2, 0.26, (B.zb + B.zf) / 2, B.xr - B.xl + 0.06, 0.32, B.zf - B.zb + 0.06, { uv: 1, res: 1 });
  // roof (open gable ends are closed by the wall-coloured triangles) + verge boards + ridge cap + gutter
  prism(M.roof, null, 0, eave, 0, W, D, H - eave, { ridge: 'x', slab: 0.1, uv: 1.4, res: 0.7 });
  gables(M.wall, B.xr, eave, D, H - eave);
  box(M.roofedge, 0, H - 0.02, 0, W + 0.04, 0.07, 0.22);
  box(M.trim, 0, eave - 0.04, D / 2 - 0.02, W, 0.1, 0.07); box(M.trim, 0, eave - 0.04, -D / 2 + 0.02, W, 0.1, 0.07);
  // ---- front
  G.door('z+', ex, 1.5, 2.1, 'door');
  G.fb(M.trim, 'z+', ex, 0.1 + 2.1, 0, 1.9, 0.1, 0.1);
  // marquee canopy: reaches the footprint edge; bulb sign on its face
  G.fb(M.red, 'z+', ex, 2.55, 0, 3.2, 0.5, D / 2 - B.zf);
  at('z+', ex, 2.55, D / 2 - B.zf + 0.004, 3.1, 0.42, [0, 0, 320, 80]);
  G.fb(M.trim, 'z+', ex, 2.27, 0, 3.3, 0.05, D / 2 - B.zf);
  for (const s of [-1, 1]) G.fb(M.steel, 'z+', ex + s * 1.5, 1.2, D / 2 - B.zf - 0.05, 0.05, 2.2, 0.05);
  // rooftop sign standing on the front eave
  box(M.dark, ex - 1.4, eave + 0.3, B.zf + 0.1, 0.07, 0.6, 0.07); box(M.dark, ex + 1.4, eave + 0.3, B.zf + 0.1, 0.07, 0.6, 0.07);
  G.fb(M.dark, 'z+', ex, eave + 0.6, 0.06, 3.3, 0.78, 0.1);
  at('z+', ex, eave + 0.6, 0.164, 3.2, 0.7, [0, 80, 320, 100]);
  // poster cases either side
  [[-3.0, 5], [-1.8, 6], [1.8, 7], [3.0, 8]].forEach(([u, k], i) => {
    G.fb(M.ink, 'z+', u, 1.45, 0, 0.9, 1.3, 0.06); G.fb(M.trim, 'z+', u, 0.1 + 0.2, 0, 0.9, 0.06, 0.1);
    at('z+', u, 1.45, 0.064, 0.8, 1.15, [(k - 5) * 100, 190, 96, 140]);
    G.fb(M.glow, 'z+', u, 2.18, 0.0, 0.5, 0.04, 0.12);
  });
  // ticket window, lamps, today's board
  at('z+', 3.0, 2.3, 0.004, 0.85, 0.26, [320, 0, 128, 64]);
  for (const u of [-3.4, 3.4]) G.lamp('z+', u, 2.5);
  G.fb(M.red, 'z+', 2.4, 0.1 + 0.55, 0, 0.5, 1.1, 0.07);
  // a-frame, crates, plants, vending machine (the pad is 0.45 deep)
  G.aframe(-1.0, B.zf + 0.2, M.atlas, [0, 350, 128, 160]);
  G.pot(0.95, B.zf + 0.2, 1, 'blush'); G.pot(-0.95 - 0.5, B.zf + 0.2, 0.9, 'butter');
  G.vend('z+', -3.2, 'mint', null);
  G.crate(3.4, B.zf + 0.2, 'wood', 2);
  G.shrub(-3.9, B.zf + 0.15, 0.22);
  // ---- sides: exit door, high windows, AC, pipes
  for (const f of ['x+', 'x-']) {
    G.win(f, 2.6, 1.9, 1.0, 0.8, { flower: false }); G.win(f, -2.6, 1.9, 1.0, 0.8);
    G.pipe(f, 3.7, 0.1, eave - 0.1); G.lamp(f, 0.0, 2.3);
  }
  G.door('x+', 0.4, 1.0, 2.0, 'sage', { noStep: false }); G.px(M.atlas, 'x+', 0.4, 2.35, 0.004, 0.7, 0.26, [320, 64, 128, 48]);
  G.ac('x-', -1.2, 1.5); G.ac('x-', 0.4, 1.5);
  // ---- back
  G.door('z-', 1.8, 1.0, 2.0, 'sage'); G.px(M.atlas, 'z-', 1.8, 2.35, 0.004, 0.7, 0.26, [320, 64, 128, 48]);
  G.win('z-', -2.0, 1.9, 1.0, 0.8); G.win('z-', -0.2, 1.9, 1.0, 0.8);
  G.ac('z-', 3.0, 1.5); G.pipe('z-', -3.6, 0.1, eave - 0.1); G.pipe('z-', 3.6, 0.1, eave - 0.1);
  G.crate(-3.0, B.zb - 0.2, 'wood', 2, 12);
  G.bike(0.8, B.zb - 0.15, 0, 'sky');
  // roof vents on the back slope
  for (const x of [-2.2, 1.6]) { cylinder(M.steel, x, 3.85, -2.5, 0.12, 0.6, { seg: 8, res: 9 }); cylinder(M.dark, x, 4.17, -2.5, 0.17, 0.05, { seg: 8, res: 9 }); }
  return R.out();
}
