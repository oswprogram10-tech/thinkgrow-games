import { registry, base, ctx, hip, svgText, signCell, css, P, rng, box, cylinder, decal, transform } from './_gH.mjs';
import { drawing } from '../../style.mjs';

/** A small town museum: hip roof, columned portico, frieze sign, banners, windows, hours board. cfg: wall, roof, title, hours, banners [svg, svg], accent, seed, extra(G, M, B, at, H). */
export async function museum(row, cfg) {
  const { w: W, d: D, h: H } = row, R = registry();
  await base(R, { wall: cfg.wall, roof: cfg.roof, seed: cfg.seed });
  const bannerBase = (bg, inner) => `<rect width="80" height="200" rx="4" fill="${bg}"/><rect x="0" y="0" width="80" height="14" fill="rgba(255,255,255,0.35)"/>${inner}<polygon points="0,200 40,176 80,200" fill="#fffaf0"/>`;
  const cells = [
    [0, 0, `<rect width="320" height="80" rx="8" fill="${cfg.signBg}"/><rect x="6" y="6" width="308" height="68" rx="6" fill="none" stroke="#fff6dc" stroke-width="3"/>${svgText(cfg.title, 160, 56, 46, '#fff6dc')}`],
    [330, 0, bannerBase(cfg.banners[0][0], cfg.banners[0][1])], [420, 0, bannerBase(cfg.banners[1][0], cfg.banners[1][1])],
    [0, 90, `<rect width="200" height="50" rx="6" fill="#eef0e8"/>${svgText(cfg.subtitle, 100, 34, 24, '#5d5144')}`],
    [0, 150, `<rect width="200" height="110" rx="6" fill="#fffaf0"/><rect x="5" y="5" width="190" height="100" rx="5" fill="none" stroke="${cfg.signBg}" stroke-width="4"/>${svgText('관람 안내', 100, 34, 22, cfg.signBg)}${svgText('09:00 ~ 18:00', 100, 64, 20)}${svgText('월요일 휴관', 100, 92, 18, '#c0605a')}`],
    [210, 90, signCell('비상구', '#7fb99a', '#f6fff6', 110, 44, 24)],
    [320, 210, `<rect width="150" height="120" rx="6" fill="#fffaf0"/><rect x="4" y="4" width="142" height="112" rx="5" fill="none" stroke="${cfg.signBg}" stroke-width="3"/>${cfg.poster}`],
    [210, 150, signCell('어린이 환영', '#f2c9a0', '#5d5144', 160, 50, 22)],
  ];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">` + cells.map(([x, y, c]) => `<g transform="translate(${x},${y})">${c}</g>`).join('') + '</svg>';
  await R.tex('atlas', drawing(svg, 512, 512));
  const G = ctx(R, W, D, H, row.entrance, { inset: 0.3, insetX: 0.3 }), M = R.id, B = G.B, ex = row.entrance.x, eave = 2.85;
  const at = (f, u, y, off, w, h, r) => G.px(M.atlas, f, u, y, off, w, h, r), cx = (B.xl + B.xr) / 2, cz = (B.zb + B.zf) / 2, bw = B.xr - B.xl, bd = B.zf - B.zb, pt = D / 2 - B.zf;
  box(M.conc, 0, 0.05, 0, W, 0.1, D, { uv: 1.5, res: 1 });
  G.body(M.wall, eave, 0.8);
  box(M.sand, cx, 0.26, cz, bw + 0.06, 0.32, bd + 0.06, { uv: 1, res: 1 });
  hip(M.roof, M.trim, 0, eave, 0, W, D, H - eave, { uv: 1.4 });
  // front: door, portico slab + sign, columns, banners, windows
  G.door('z+', ex, 1.5, 2.0, cfg.door || 'door', { noStep: true });
  G.fb(M[cfg.accent], 'z+', ex, 2.51, 0, bw + 0.1, 0.52, pt); G.fb(M.trim, 'z+', ex, 2.2, 0, bw + 0.2, 0.06, pt + 0.02);
  at('z+', ex, 2.51, pt + 0.004, 3.7, 0.42, [0, 0, 320, 80]);
  for (const s of [-1, 1]) for (const u of [2.0, 3.55]) { const x = ex + s * u, z = B.zf + 0.24; cylinder(M.trim, x, 0.1 + 1.0 + 0.0, z, 0.11, 2.0, { seg: 10, res: 9, bevel: 0.01 }); box(M.trim, x, 0.14, z, 0.3, 0.08, 0.3); box(M.trim, x, 2.17, z, 0.28, 0.07, 0.28); }
  box(M.conc, ex, 0.07, B.zf + pt * 0.55, 2.6, 0.1, 0.22); // a step before the door
  for (const s of [-1, 1]) { at('z+', ex + s * 1.2, 1.55, 0.004, 0.42, 1.05, [s < 0 ? 330 : 420, 0, 80, 200]); G.fb(M.dark, 'z+', ex + s * 1.2, 2.1, 0.0, 0.5, 0.04, 0.03); }
  for (const s of [-1, 1]) G.win('z+', ex + s * 2.75, 1.5, 0.9, 1.25, { shutters: cfg.shutter });
  at('z+', ex + 3.2, 0.9, 0.0, 0.0001, 0.0001, [0, 90, 10, 10]);
  at('z+', ex - 3.05, 0.5, 0.0, 0.0001, 0.0001, [0, 90, 10, 10]);
  G.lamp('z+', ex - 0.95, 1.85); G.lamp('z+', ex + 0.95, 1.85);
  // hours board and sign on the wall, pots and bench
  G.fb(M.dark, 'z+', ex + 3.5, 0.75, 0.0, 0.04, 1.3, 0.05); at('z+', ex + 3.5, 1.1, 0.054, 0.7, 0.4, [0, 150, 200, 110]);
  G.pot(ex - 1.3, B.zf + 0.2, 1, 'butter'); G.pot(ex + 1.3, B.zf + 0.2, 1, 'blush'); G.bike(ex - 3.1, B.zf + 0.2, 0, 'mint');
  G.fb(M.ink, 'z+', ex - 3.05, 0.55, 0.0, 0.04, 0.5, 0.03);
  // sides and back
  for (const f of ['x+', 'x-']) { for (const z of [-1.4, 1.0]) G.win(f, z, 1.5, 0.9, 1.25, { shutters: cfg.shutter }); G.pipe(f, -(D / 2 - 0.4), 0.1, eave - 0.1); G.lamp(f, -0.2, 2.2); }
  for (const u of [-2.4, 0.0, 2.4]) G.win('z-', u, 1.5, 0.9, 1.25, { flower: u === 0 });
  G.door('z-', -3.2, 0.9, 1.9, 'sage'); at('z-', -3.2, 2.3, 0.004, 0.6, 0.25, [210, 90, 110, 44]);
  G.ac('z-', 3.2, 1.7); G.pipe('z-', 3.9, 0.1, eave - 0.1); G.crate(1.4 + 0.0, B.zb - 0.2, 'wood', 2, 10);
  G.shrub(B.xr + 0.12, 0.0, 0.2); G.shrub(B.xl - 0.12, -1.0, 0.2);
  cfg.extra?.(G, M, B, at, H, ex);
  return R.out();
}
