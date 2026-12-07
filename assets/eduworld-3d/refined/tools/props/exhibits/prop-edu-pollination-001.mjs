// Pollination model (꽃가루받이 모형): a sage-green table with a lawn mat, a painted meadow backdrop with the title, a big
// teaching flower in a terracotta pot (5 petals 꽃잎 over 5 sepals 꽃받침, 8 stamens 수술 with yellow anthers and
// pollen, and in the middle the pistil 암술: ovary at the base, a style, a sticky stigma at the tip), a second smaller
// flower of another plant, and a bee on a stick between them carrying pollen on its hind legs (the flight A -> B is
// printed on the mat). Label tags on wires touch the real parts. A slanted plaque lists the four steps; an apple
// (열매) and a honey jar (꿀) stand at the front. Front +z. Thin organic parts are left out of the shade occluders.
import { roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, fabricTexture, drawing } from '../../style.mjs';
import { sphere, surf, tube, flat, atlas } from './_sci.mjs';

const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const col = (c) => [...c.map((v) => Math.pow(v / 255, 2.2)), 1];

export default async function make({ w: W, d: D, h: H }) {
  const WOOD = 0, FRAME = 1, LAWN = 2, PETAL_A = 3, LEAF = 4, SCENE = 5, PRINTS = 6, PETAL_B = 7;
  const [RUBBER, POT, SOIL, STEM, ANTHER, POLLEN, STIGMA, STYLE, BEE, BLACK, THORAX, WING, PAPER, STEEL, APPLE, AMBER, LID, BARK] = Array.from({ length: 18 }, (_, i) => 8 + i);
  const yt = 0.42, ym = 0.426; // table top, mat top
  // ---- table: sage legs and apron, pine top, lawn mat, rubber feet, screws
  const lx = W / 2 - 0.06, lz = D / 2 - 0.06;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(RUBBER, sx * lx, 0.01, sz * lz, 0.028, 0.02, { seg: 10, bevel: 0.004, res: 1 });
    roundedBox(FRAME, sx * lx, (0.02 + yt - 0.04) / 2, sz * lz, 0.05, yt - 0.04 - 0.02, 0.05, 0.01, { seg: 1, res: 0.4, uv: 0.3 });
  }
  for (const sz of [-1, 1]) roundedBox(FRAME, 0, yt - 0.085, sz * lz, 2 * lx, 0.09, 0.025, 0.007, { seg: 1, res: 0.5, uv: 0.3 });
  for (const sx of [-1, 1]) {
    roundedBox(FRAME, sx * lx, yt - 0.085, 0, 0.025, 0.09, 2 * lz, 0.007, { seg: 1, res: 0.5, uv: 0.3 });
    roundedBox(FRAME, sx * lx, 0.14, 0, 0.024, 0.026, 2 * lz, 0.007, { seg: 1, res: 0.5, uv: 0.3 });
  }
  roundedBox(WOOD, 0, yt - 0.02, 0, W, 0.04, D, 0.012, { seg: 3, res: 0.3, uv: 1.2 });
  roundedBox(LAWN, 0, yt + 0.003, 0.01, W - 0.1, 0.006, D - 0.14, 0.003, { seg: 1, res: 0.5, uv: 0.4 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(STEEL, sx * (W / 2 - 0.035), yt + 0.0015, sz * (D / 2 - 0.035), 0.006, 0.003, { seg: 8, res: 1 });

  // ---- backdrop: a painted board standing at the back (its top is the model's top)
  const pz = -D / 2 + 0.06, ph = H - yt;
  roundedBox(FRAME, 0, yt + ph / 2, pz, 0.96, ph, 0.02, 0.006, { seg: 1, res: 0.5, uv: 0.4 });
  decal(SCENE, 0, yt + ph / 2 + 0.002, pz + 0.0105, 0.92, 0.41, '+z');
  for (const sx of [-1, 1]) roundedBox(FRAME, sx * 0.42, yt + 0.13, pz - 0.035, 0.04, 0.26, 0.05, 0.008, { seg: 1, res: 0.5, uv: 0.3 });

  // ---- pieces for a flower
  const a = unit([0, 0.42, 0.91]), e1 = [1, 0, 0], e2 = unit(cross(a, e1));
  const radial = (phi) => add(mul(e1, Math.cos(phi)), mul(e2, Math.sin(phi))), tang = (phi) => add(mul(e1, -Math.sin(phi)), mul(e2, Math.cos(phi)));
  const at = (C, rho, h, phi, lat = 0) => add(add(C, add(mul(radial(phi), rho), mul(a, h))), mul(tang(phi), lat));
  const leaf = (mat, o, dirH, len, wid, up, droop, side) => { // o: origin, dirH: unit horizontal direction
    const s = cross([0, 1, 0], dirH);
    return flat(surf(mat, (t, v) => { const ww = (wid / 2) * Math.sin(Math.PI * Math.pow(t, 0.8)) * (v * 2 - 1); return add(add(o, mul(dirH, len * t)), add(mul([0, 1, 0], up * t - droop * t * t + Math.abs(ww) * 0.25), mul(s, ww * side))); }, 8, 4));
  };
  function flower(C, R, petalMat, nStamen, anchors = false) {
    const k = R / 0.14, pts = {};
    // petals: a back ring (smaller) and a front ring, each cupped
    for (const [n, L, off, hc, wf] of [[5, 0.86 * R, 36, 0.35 * R, 0.92], [5, R, 0, 0.45 * R, 1]]) for (let i = 0; i < n; i++) {
      const phi = ((i * 360) / n + 18 + off) * Math.PI / 180, hw = 0.55 * R * wf;
      flat(surf(petalMat, (t, v) => { const s = v * 2 - 1, wv = t < 0.6 ? 0.25 + 0.75 * (t / 0.6) : Math.sqrt(Math.max(0, 1 - Math.pow((t - 0.6) / 0.4, 2))); return at(C, 0.02 * k + t * L, hc * t * t - (off ? 0.012 * k : 0) - 0.03 * R * Math.pow(t, 6) * 0 + 0.3 * hw * s * s * t, phi, s * hw * wv); }, 7, 6));
      if (!off && i === 2) pts.petal = at(C, 0.02 * k + 0.78 * L, hc * 0.6, phi, 0);
    }
    // sepals under the petals, curling back
    for (let i = 0; i < 5; i++) {
      const phi = ((i * 72 + 54) * Math.PI) / 180;
      flat(surf(LEAF, (t, v) => { const s = v * 2 - 1; return at(C, 0.01 * k + 0.07 * k * t, -0.014 * k - 0.04 * k * Math.pow(t, 1.3), phi, s * 0.012 * k * Math.sin(Math.PI * Math.pow(t, 0.8))); }, 5, 3));
      if (i === 3) pts.sepal = at(C, 0.05 * k, -0.04 * k, phi);
    }
    flat(sphere(STEM, ...add(C, mul(a, -0.014 * k)), 0.022 * k, 0.018 * k, 0.022 * k, { seg: 8, rings: 5 }));
    // pistil: ovary, style, stigma with a few sticky dots
    flat(sphere(STIGMA, ...add(C, mul(a, 0.004 * k)), 0.011 * k, 0.013 * k, 0.011 * k, { seg: 8, rings: 5 }));
    const tip = add(C, mul(a, 0.076 * k));
    flat(tube(STYLE, [C, add(C, mul(a, 0.04 * k)), add(add(C, mul(a, 0.062 * k)), mul(e2, 0.002 * k)), tip], [0.0042 * k, 0.003 * k], { seg: 6 }));
    sphere(STIGMA, ...tip, 0.0095 * k, 0.0085 * k, 0.0095 * k, { seg: 8, rings: 5 });
    for (let i = 0; i < 4; i++) sphere(POLLEN, ...add(tip, add(mul(radial(i * 1.57 + 0.4), 0.007 * k), mul(a, 0.003 * k))), 0.0028 * k, 0.0028 * k, 0.0028 * k, { seg: 5, rings: 3 });
    pts.stigma = tip;
    // stamens: thin filaments curving outward and up, a yellow anther with a speck of pollen
    for (let i = 0; i < nStamen; i++) {
      const phi = ((i * 360) / nStamen + 11) * Math.PI / 180, base = at(C, 0.012 * k, 0.002 * k, phi), end = at(C, 0.04 * k, 0.046 * k, phi);
      flat(tube(STYLE, [base, at(C, 0.026 * k, 0.022 * k, phi), end], 0.0017 * k, { seg: 4, caps: false }));
      sphere(ANTHER, ...end, 0.0058 * k, 0.0038 * k, 0.0038 * k, { seg: 7, rings: 4 });
      sphere(POLLEN, ...add(end, mul(radial(phi), 0.007 * k)), 0.0026 * k, 0.0026 * k, 0.0026 * k, { seg: 5, rings: 3 });
      if (i === Math.round(nStamen / 4)) pts.anther = end;
    }
    return pts;
  }
  const pot = (cx, cz, k) => {
    const prof = [[0, 0], [0.04, 0], [0.046, 0.006], [0.062, 0.075], [0.07, 0.078], [0.07, 0.092], [0.064, 0.096], [0.058, 0.09]];
    flat(surf(POT, (u, v) => { const f = v * (prof.length - 1), i = Math.min(prof.length - 2, Math.floor(f)), q = f - i, r = (prof[i][0] + (prof[i + 1][0] - prof[i][0]) * q) * k, y = (prof[i][1] + (prof[i + 1][1] - prof[i][1]) * q) * k; return [cx + r * Math.cos(u * 6.2832), yt + 0.006 + y, cz + r * Math.sin(u * 6.2832)]; }, 14, 14));
    cylinder(SOIL, cx, yt + 0.006 + 0.088 * k, cz, 0.058 * k, 0.006, { seg: 14, res: 1 });
  };
  // ---- flower A (the teaching flower) and flower B (another plant)
  const CA = [-0.27, 0.66, 0.0], CB = [0.33, 0.615, 0.0];
  pot(-0.27, 0.04, 1); pot(0.33, 0.04, 0.8);
  const stemTo = (x, z, C, R) => {
    const p0 = [x, yt + 0.1, z], p3 = add(C, mul(a, -0.03)), pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, s = Math.sin(t * Math.PI) * 0.022; pts.push([p0[0] * (1 - t) + p3[0] * t - s, p0[1] * (1 - t) + p3[1] * t, p0[2] * (1 - t) + p3[2] * t + s * 0.5]); }
    flat(tube(STEM, pts, [0.0095, 0.0075], { seg: 6 })); return pts;
  };
  const sa = stemTo(-0.27, 0.04, CA, 0.14), sb = stemTo(0.33, 0.04, CB, 0.085);
  leaf(LEAF, sa[2], unit([-1, 0, 0.35]), 0.12, 0.05, 0.02, 0.03, 1); leaf(LEAF, sa[4], unit([1, 0, 0.5]), 0.11, 0.045, 0.03, 0.03, -1);
  leaf(LEAF, sb[2], unit([1, 0, 0.5]), 0.085, 0.036, 0.015, 0.025, -1); leaf(LEAF, sb[3], unit([-1, 0, 0.4]), 0.075, 0.034, 0.02, 0.025, 1);
  const A = flower(CA, 0.14, PETAL_A, 8), B = flower(CB, 0.085, PETAL_B, 6);
  void B;
  // ---- the bee, hovering on a stick between the flowers, heading toward flower B
  const Bp = [0.07, 0.675, 0.11], P = (x, y, z) => [Bp[0] + x, Bp[1] + y, Bp[2] + z];
  sphere(BEE, ...P(-0.016, 0, 0), 0.032, 0.019, 0.019, { seg: 14, rings: 8 });
  for (const x0 of [-0.004, -0.018, -0.031]) { const rr = 0.019 * Math.sqrt(1 - Math.pow((x0 + 0.016) / 0.032, 2)) + 0.0007; cylinder(BLACK, Bp[0] + x0, Bp[1], Bp[2], rr, 0.0065, { axis: 'x', seg: 12, res: 1, caps: false }); }
  sphere(BLACK, ...P(-0.046, -0.002, 0), 0.006, 0.005, 0.005, { seg: 6, rings: 4 });
  sphere(THORAX, ...P(0.026, 0.002, 0), 0.017, 0.017, 0.017, { seg: 10, rings: 6 });
  sphere(BLACK, ...P(0.052, 0, 0), 0.0135, 0.0135, 0.0135, { seg: 10, rings: 6 });
  for (const sz of [-1, 1]) {
    sphere(BLACK, ...P(0.056, 0.004, sz * 0.0105), 0.0062, 0.0075, 0.0045, { seg: 6, rings: 4 });
    sphere(WING, ...P(0.0585, 0.0065, sz * 0.0135), 0.0018, 0.0018, 0.0018, { seg: 4, rings: 3 });
    flat(tube(BLACK, [P(0.058, 0.01, sz * 0.005), P(0.07, 0.02, sz * 0.01), P(0.078, 0.027, sz * 0.012)], 0.0011, { seg: 4 }));
    leaf(WING, P(0.02, 0.015, sz * 0.006), unit([-0.15, 0.7, sz * 0.7]), 0.052, 0.026, 0, -0.003, 1);
    leaf(WING, P(0.012, 0.014, sz * 0.006), unit([-0.55, 0.6, sz * 0.6]), 0.036, 0.018, 0, -0.002, 1);
    for (const [x, kk] of [[0.036, 0], [0.024, 1], [0.008, 2]]) {
      const kx = x - kk * 0.002, tip = P(kx - 0.005 * kk, -0.026, sz * (0.014 + 0.004 * kk));
      flat(tube(BLACK, [P(x, -0.012, sz * 0.006), P(kx, -0.018, sz * 0.012), tip], 0.0013, { seg: 4 }));
      if (kk === 2) sphere(POLLEN, ...P(kx - 0.002, -0.02, sz * 0.0155), 0.0068, 0.0068, 0.0068, { seg: 7, rings: 5 }); // pollen basket on the hind leg
    }
  }
  cylinder(STEEL, 0.07, yt + 0.0065, 0.11, 0.022, 0.005, { seg: 14, bevel: 0.0015, res: 1 });
  flat(tube(STEEL, [[0.07, yt + 0.008, 0.11], [0.065, 0.66, 0.11]], 0.0034, { seg: 6 }));
  // ---- fruit and honey at the front
  const ap = [0.4, ym + 0.026, 0.24];
  sphere(APPLE, ...ap, 0.03, 0.027, 0.03, { seg: 14, rings: 9 });
  flat(tube(BARK, [add(ap, [0, 0.022, 0]), add(ap, [0.004, 0.04, 0])], 0.0022, { seg: 5 }));
  leaf(LEAF, add(ap, [0.004, 0.036, 0]), unit([1, 0.1, 0.3]), 0.03, 0.016, 0.004, 0.004, 1);
  cylinder(AMBER, -0.4, ym + 0.04, 0.22, 0.036, 0.08, { seg: 14, bevel: 0.006, res: 1 });
  cylinder(LID, -0.4, ym + 0.085, 0.22, 0.039, 0.016, { seg: 14, bevel: 0.004, res: 1 });
  decal(PRINTS, -0.4, ym + 0.042, 0.22 + 0.0368, 0.04, 0.0175, '+z'); atlas(parts(), 420 / 512, 0, 500 / 512, 35 / 256);
  // ---- label tags on wires to the real parts
  const tags = [[0, [-0.455, 0.70, 0.06], A.petal], [1, [-0.2, 0.845, 0.07], A.anther], [2, [-0.09, 0.6, 0.12], A.stigma], [3, [-0.45, 0.5, 0.08], A.sepal], [4, [0.4, ym + 0.105, 0.26], [0.4, ym + 0.052, 0.24]]];
  for (const [i, c, target] of tags) {
    roundedBox(PAPER, c[0], c[1], c[2], 0.082, 0.037, 0.006, 0.0025, { seg: 1, res: 1 });
    decal(PRINTS, c[0], c[1], c[2] + 0.0033, 0.076, 0.033, '+z'); atlas(parts(), (i * 84) / 512, 0, (i * 84 + 80) / 256 / 2, 35 / 256);
    flat(tube(STEEL, [[c[0], c[1] - 0.0185, c[2] - 0.003], [(c[0] + target[0]) / 2, Math.min(c[1], target[1]) - 0.01, (c[2] + target[2]) / 2], target], 0.0014, { seg: 4, caps: false }));
  }
  // ---- printed arrow on the mat (flower A -> bee -> flower B) and the slanted steps plaque
  decal(PRINTS, 0.03, ym + 0.001, 0.17, 0.5, 0.048, 'up'); atlas(parts(), 0, 170 / 256, 1, 219 / 256);
  const bz = D / 2 - 0.09, bh = 0.125, about = [0, yt, bz];
  const board = roundedBox(FRAME, 0, yt + bh / 2, bz, 0.5, bh, 0.014, 0.005, { seg: 1, res: 1, uv: 0.3 });
  const face = decal(PRINTS, 0, yt + bh / 2, bz + 0.0075, 0.48, 0.115, '+z'); atlas(face, 0, 40 / 256, 1, 163 / 256);
  flat(board); for (const p of [board, face]) transform(p, { rotX: -42, about });
  for (const sx of [-1, 1]) flat(tube(FRAME, [[sx * 0.2, yt + 0.004, bz - 0.13], [sx * 0.2, yt + 0.0696, bz - 0.0741]], 0.006, { seg: 6 }));
  // ---- textures
  const grad = (id, c) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">${c.map(([o, k]) => `<stop offset="${o}" stop-color="${k}"/>`).join('')}</linearGradient>`;
  const petalSvg = (c0, c1, vein) => `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64"><defs>${grad('p', [[0, c0], [0.55, c1], [1, c1]])}</defs><rect width="128" height="64" fill="url(#p)"/>${[0.15, 0.3, 0.5, 0.7, 0.85].map((y) => `<path d="M0 ${64 * y} Q64 ${64 * (y + (y - 0.5) * 0.3)} 124 ${64 * (0.5 + (y - 0.5) * 0.7)}" stroke="${vein}" stroke-width="1.5" fill="none" opacity="0.6"/>`).join('')}</svg>`;
  const leafSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="64"><rect width="128" height="64" fill="#8fc98a"/><rect width="128" height="64" fill="#a6d79a" opacity="0.5"/><path d="M0 32 H128" stroke="#5fa66a" stroke-width="4"/>${[16, 36, 56, 76, 96].map((x) => `<path d="M${x} 32 l16 -26 M${x} 32 l16 26" stroke="#6db878" stroke-width="2"/>`).join('')}</svg>`;
  const scene = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="228"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe0ee"/><stop offset="1" stop-color="#e6f3ee"/></linearGradient></defs>
    <rect width="512" height="228" fill="url(#s)"/><circle cx="64" cy="52" r="24" fill="#f6dc86"/><g stroke="#f6dc86" stroke-width="5" stroke-linecap="round">${Array.from({ length: 10 }, (_, i) => { const t = (i * Math.PI) / 5; return `<line x1="${64 + Math.cos(t) * 32}" y1="${52 + Math.sin(t) * 32}" x2="${64 + Math.cos(t) * 41}" y2="${52 + Math.sin(t) * 41}"/>`; }).join('')}</g>
    <g fill="#ffffff"><ellipse cx="190" cy="48" rx="34" ry="12"/><ellipse cx="214" cy="40" rx="20" ry="11"/><ellipse cx="156" cy="108" rx="30" ry="10"/><ellipse cx="176" cy="101" rx="16" ry="9"/></g>
    <path d="M0 150 Q90 112 190 144 T380 138 T512 150 V228 H0Z" fill="#c6e2b4"/><path d="M0 178 Q120 146 250 176 T512 170 V228 H0Z" fill="#a9d29a"/><path d="M0 208 Q150 188 300 206 T512 200 V228 H0Z" fill="#8fc283"/>
    <g>${[[40, 196, '#f2a8b6'], [110, 184, '#f6dc86'], [210, 200, '#b9a8dc'], [300, 186, '#f2a8b6'], [372, 204, '#f6dc86'], [452, 190, '#b9a8dc']].map(([x, y, c]) => `<path d="M${x} ${y} v14" stroke="#6fae6e" stroke-width="2"/><circle cx="${x}" cy="${y}" r="5" fill="${c}"/><circle cx="${x}" cy="${y}" r="1.8" fill="#fffaf0"/>`).join('')}</g>
    <rect x="262" y="12" width="238" height="64" rx="16" fill="#fff6e4" stroke="#f2a8b6" stroke-width="4"/><text x="381" y="50" font-family="WenQuanYi Zen Hei" font-size="36" text-anchor="middle" fill="#c4586a">꽃가루받이</text><text x="381" y="68" font-family="WenQuanYi Zen Hei" font-size="14" text-anchor="middle" fill="#7a6d5c">벌이 꽃가루를 옮겨요</text></svg>`;
  const tag = (i, t) => `<g transform="translate(${i * 84} 0)"><rect width="80" height="35" rx="6" fill="#fffaf0"/><rect x="2" y="2" width="76" height="31" rx="5" fill="none" stroke="#e7a3a3" stroke-width="2.5"/><text x="40" y="25" font-family="WenQuanYi Zen Hei" font-size="20" text-anchor="middle" fill="#5d5144">${t}</text></g>`;
  const step = (n, y, t) => `<circle cx="26" cy="${y - 7}" r="11" fill="#f2a8b6"/><text x="26" y="${y}" font-family="WenQuanYi Zen Hei" font-size="16" text-anchor="middle" fill="#fffaf0">${n}</text><text x="48" y="${y}" font-family="WenQuanYi Zen Hei" font-size="21" fill="#5d5144">${t}</text>`;
  const prints = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${['꽃잎', '수술', '암술', '꽃받침', '열매'].map((t, i) => tag(i, t)).join('')}
    <g transform="translate(420 0)"><rect width="80" height="35" rx="6" fill="#fff3d0"/><text x="40" y="26" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="#9a6a20">꿀</text></g>
    <g transform="translate(0 40)"><rect width="512" height="123" rx="14" fill="#fffaf0"/><rect x="4" y="4" width="504" height="115" rx="11" fill="none" stroke="#f2a8b6" stroke-width="4"/>${step(1, 32, '벌이 꿀을 먹으러 꽃에 와요')}${step(2, 58, '꽃가루가 벌의 몸에 묻어요')}${step(3, 84, '다른 꽃 암술머리에 옮겨져요')}${step(4, 110, '열매와 씨가 생겨요')}</g>
    <g transform="translate(0 170)"><rect width="512" height="49" rx="10" fill="#fff6e4" opacity="0.94"/><path d="M18 24 H88 M72 12 L88 24 L72 36" stroke="#e0a63a" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="300" y="32" font-family="WenQuanYi Zen Hei" font-size="24" text-anchor="middle" fill="#6b5d4c">꽃가루가 옮겨 가는 길</text></g></svg>`;
  return {
    materials: [
      { name: 'Wood', texture: 0 }, { name: 'Frame', texture: 1 }, { name: 'Lawn', texture: 2 }, { name: 'PetalA', texture: 3 }, { name: 'Leaf', texture: 4 }, { name: 'Scene', texture: 5 }, { name: 'Prints', texture: 6 }, { name: 'PetalB', texture: 7 },
      { name: 'Rubber', color: col([60, 58, 56]) }, { name: 'Pot', color: col([210, 134, 98]) }, { name: 'Soil', color: col([100, 72, 54]) }, { name: 'Stem', color: col([112, 172, 100]) }, { name: 'Anther', color: col([240, 176, 50]) },
      { name: 'Pollen', color: col([252, 226, 100]) }, { name: 'Stigma', color: col([196, 226, 140]) }, { name: 'Style', color: col([150, 200, 120]) }, { name: 'BeeYellow', color: col([246, 198, 56]) }, { name: 'Black', color: col([58, 48, 42]) },
      { name: 'Thorax', color: col([196, 142, 62]) }, { name: 'Wing', color: col([228, 240, 246]) }, { name: 'Paper', color: col([250, 244, 232]) }, { name: 'Steel', color: col([186, 192, 198]) }, { name: 'Apple', color: col([226, 106, 98]) },
      { name: 'Amber', color: col([232, 164, 62]) }, { name: 'Lid', color: col([196, 156, 112]) }, { name: 'Bark', color: col([130, 96, 70]) },
    ],
    textures: [
      await woodTexture('pine', { size: 256 }), await paintTexture(PALETTE.sage), await fabricTexture([170, 208, 150]),
      await drawing(petalSvg('#e98ea4', '#f6bccb', '#d9708a'), 128, 64), await drawing(leafSvg, 128, 64), await drawing(scene, 512, 228), await drawing(prints, 512, 256),
      await drawing(petalSvg('#f0c455', '#f8e19a', '#d9a63a'), 128, 64),
    ],
  };
}
import { allParts } from '../../kit.mjs';
const parts = () => allParts()[allParts().length - 1];
