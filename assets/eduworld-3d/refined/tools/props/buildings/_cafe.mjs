import { registry, base, ctx, svgText, signCell, stripes, css, P, rng, box, cylinder, decal, transform } from './_gH.mjs';
import { drawing } from '../../style.mjs';

/** A one-floor cafe with parapet sign band, striped awning, shop window with goods drawn behind the glass, blade sign.
 * cfg: wall, roof, accent (colour key), awning (colour key), seed, sign, hours, goods [svg, svg], posters [svg, svg], valance [bg a, bg b], menu [lines], extra(G,M,B,at,H,top,ex). */
export async function cafe(row, cfg) {
  const { w: W, d: D, h: H } = row, R = registry();
  await base(R, { wall: cfg.wall, roof: cfg.roof, roofRows: 6, seed: cfg.seed });
  const chk = (a, b) => Array.from({ length: 32 }, (_, i) => `<rect x="${(i % 16) * 16}" y="${Math.floor(i / 16) * 20}" width="16" height="20" fill="${(i % 16 + Math.floor(i / 16)) % 2 ? b : a}"/>`).join('') + `<rect y="32" width="256" height="8" fill="rgba(0,0,0,0.12)"/>`;
  const cells = [
    [0, 0, `<rect width="360" height="80" rx="10" fill="${cfg.signBg}"/><rect x="6" y="6" width="348" height="68" rx="7" fill="none" stroke="#fff6dc" stroke-width="3"/>${svgText(cfg.sign, 180, 56, 46, '#fff6dc')}`],
    [0, 90, cfg.goods[0]], [120, 90, cfg.goods[1]],
    [240, 90, `<rect width="128" height="176" rx="8" fill="#2f3a46"/><rect x="6" y="6" width="116" height="164" rx="6" fill="none" stroke="#f3e3a0" stroke-width="3"/>${cfg.menu.map((t, i) => svgText(t, 64, 38 + i * 32, i === 0 ? 24 : 19, i === 0 ? '#f3e3a0' : i % 2 ? '#fff' : '#f2b8b0')).join('')}`],
    [380, 0, signCell('영업중', '#e08f88', '#fff', 100, 40, 22)],
    [0, 230, cfg.posters[0]], [110, 230, cfg.posters[1]],
    [220, 280, `<rect width="180" height="60" rx="8" fill="#2f3a46"/>${svgText(cfg.hours, 90, 38, 22, '#f3e3a0')}`],
    [380, 90, `<rect width="100" height="100" rx="12" fill="${cfg.signBg}"/><rect x="6" y="6" width="88" height="88" rx="8" fill="none" stroke="#fff6dc" stroke-width="3"/>${cfg.blade}`],
    [380, 200, signCell('비상구', '#7fb99a', '#f6fff6', 110, 44, 24)],
    [0, 380, chk(cfg.valance[0], '#fff6e8')], [0, 424, chk(cfg.valance[1], '#fff6e8')],
  ];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">` + cells.map(([x, y, c]) => `<g transform="translate(${x},${y})">${c}</g>`).join('') + '</svg>';
  await R.tex('atlas', drawing(svg, 512, 512));
  const G = ctx(R, W, D, H, row.entrance, { inset: 0.3, insetX: 0.3 }), M = R.id, B = G.B, ex = row.entrance.x, top = 3.15, hw = (B.xr - B.xl) / 2;
  const at = (f, u, y, off, w, h, r) => G.px(M.atlas, f, u, y, off, w, h, r), cx = (B.xl + B.xr) / 2, cz = (B.zb + B.zf) / 2, bw = B.xr - B.xl, bd = B.zf - B.zb, pt = D / 2 - B.zf;
  box(M.conc, 0, 0.05, 0, W, 0.1, D, { uv: 1.5, res: 1 });
  G.body(M.wall, top, 0.7);
  box(M.sand, cx, 0.26, cz, bw + 0.06, 0.32, bd + 0.06, { uv: 1, res: 1 });
  // parapet band, roof deck, coping
  const ph = H - top, py = (top + H) / 2, t = 0.16;
  box(M.trim, cx, py, B.zf + 0.02, bw + 0.1, ph, t); box(M.trim, cx, py, B.zb - 0.02, bw + 0.1, ph, t); box(M.trim, B.xl - 0.02, py, cz, t, ph, bd + 0.1); box(M.trim, B.xr + 0.02, py, cz, t, ph, bd + 0.1);
  box(M.roof, cx, top + 0.03, cz, bw - 0.1, 0.06, bd - 0.1, { uv: 1.5, res: 1 });
  box(M.cream, cx, H + 0.01, B.zf + 0.02, bw + 0.2, 0.05, t + 0.08); box(M.cream, cx, H + 0.01, B.zb - 0.02, bw + 0.2, 0.05, t + 0.08);
  // front: sign band, awning, door, windows with goods
  G.fb(M[cfg.accent], 'z+', ex, top + ph / 2 - 0.0, 0.0, 3.9, ph - 0.06, 0.1); at('z+', ex, top + ph / 2, 0.104, 3.7, 0.54, [0, 0, 360, 80]);
  G.door('z+', ex, 1.0, 2.0, cfg.door || 'door');
  G.awning('z+', ex, 2.62, bw - 0.3, pt, cfg.awning, M.atlas, [0, 380, 256, 40].map((v, i) => (cfg.altValance ? [0, 424, 256, 40][i] : v)), 1, 1, 0.36);
  [[-1.85, 0], [1.85, 1]].forEach(([u, k]) => { G.win('z+', u, 1.4, 1.15, 1.3); G.px(M.atlas, 'z+', u, 1.4, 0.056, 1.1, 1.25, [k * 120, 90, 110, 130]); });
  G.fb(M.dark, 'z+', ex, 2.32, 0.0, 1.3, 0.05, 0.1); G.lamp('z+', ex + 0.85, 2.05); G.lamp('z+', ex - 0.85, 2.05);
  at('z+', ex + 0.0, 1.5, 0.114, 0.0001, 0.0001, [380, 0, 10, 10]);
  at('z+', ex, 1.55, 0.112 + 0.0, 0.0001, 0.0001, [0, 0, 10, 10]);
  G.px(M.atlas, 'z+', ex + 0.28, 1.72, 0.116, 0.34, 0.14, [380, 0, 100, 40]); // 영업중 on the door glass
  G.aframe(-hw + 0.45, B.zf + 0.2, M.atlas, [240, 90, 128, 176]);
  G.px(M.atlas, 'z+', ex - 2.35, 0.95, 0.0, 0.0001, 0.0001, [0, 0, 10, 10]);
  G.fb(M.dark, 'z+', hw - 0.4, 0.6, 0.0, 0.04, 0.6, 0.03);
  G.pot(hw - 0.4, B.zf + 0.2, 0.9, 'blush'); G.pot(-0.95, B.zf + 0.2, 0.9, 'butter');
  // blade sign on the left side wall near the front
  G.fb(M.dark, 'x-', B.zf - 0.35, 2.45, 0, 0.04, 0.04, 0.28); G.fb(M[cfg.accent], 'x-', B.zf - 0.35, 2.15, 0.2, 0.5, 0.5, 0.05);
  G.px(M.atlas, 'x-', B.zf - 0.35, 2.15, 0.254, 0.46, 0.46, [380, 90, 100, 100]); G.px(M.atlas, 'x-', B.zf - 0.35, 2.15, 0.2 - 0.004, 0.46, 0.46, [380, 90, 100, 100]);
  // hours board next to door
  at('z+', ex + 1.7, 0.0, 0.0, 0.0001, 0.0001, [0, 0, 10, 10]);
  G.fb(M.dark, 'z+', ex - 1.0 - 0.0, 0.0, 0.0, 0.0, 0.0, 0.0001);
  // sides and back
  for (const f of ['x+', 'x-']) { for (const z of [-1.2, 0.5]) G.win(f, z, 1.5, 0.9, 1.1, { flower: true }); G.pipe(f, -(D / 2 - 0.4), 0.1, top - 0.1); }
  G.door('z-', -1.5, 0.9, 1.9, 'sage'); at('z-', -1.5, 2.3, 0.004, 0.6, 0.25, [380, 200, 110, 44]);
  G.win('z-', 1.1, 1.5, 1.0, 1.0); G.ac('z-', 2.3, 1.7); G.pipe('z-', hw - 0.3, 0.1, top - 0.1); G.crate(-0.2, B.zb - 0.2, 'wood', 2, 7); G.bike(0.5, B.zb - 0.17, 0, cfg.bike || 'mint');
  // rooftop: small water tank, AC unit, vent
  G.tank(-1.5, top, -0.8, 0.36, 0.3);
  box(M.white, 1.5, top + 0.22, -1.0, 0.8, 0.32, 0.55); cylinder(M.steel, 1.5, top + 0.4, -1.0, 0.2, 0.03, { seg: 8, res: 9 });
  cylinder(M.steel, 0.2, top + 0.23, 0.0, 0.07, 0.35, { seg: 8, res: 9 }); cylinder(M.dark, 0.2, top + 0.42, 0.0, 0.11, 0.04, { seg: 8, res: 9 });
  cfg.extra?.(G, M, B, at, H, top, ex);
  return R.out();
}
