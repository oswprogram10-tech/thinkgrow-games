// Office desks (교사용 책상, 양쪽 서랍 책상, 컴퓨터 책상), 3 styles each: 0 balanced, 1 modular (panel / many drawers), 2 reinforced (stretchers).
// Front (+z) is the sitting side: the drawers, the keyboard tray and the footrest face +z, the modesty panel and the
// name plate (teacher) face the students at -z. Items on the top are kept under 6 cm so the model keeps its catalog height.
import { roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, metalTexture, labelTexture, drawing } from '../style.mjs';

const LOOKS = [
  { frame: P.sky, accent: P.mint, wood: 'birch', pad: P.navy },
  { frame: P.sage, accent: P.butter, wood: 'oak', pad: P.clay },
  { frame: P.lilac, accent: P.blush, wood: 'walnut', pad: P.teal },
  { frame: P.peach, accent: P.cream, wood: 'oak', pad: P.navy },
  { frame: P.mint, accent: P.sky, wood: 'birch', pad: P.blush },
  { frame: P.blush, accent: P.lilac, wood: 'pine', pad: P.teal },
  { frame: P.teal, accent: P.butter, wood: 'birch', pad: P.charcoal },
  { frame: P.lilac, accent: P.mint, wood: 'oak', pad: P.navy },
  { frame: P.sage, accent: P.sand, wood: 'walnut', pad: P.charcoal },
];
const c = (rgb) => [...rgb.map((v) => v / 255), 1];
const FONT = 'font-family="WenQuanYi Zen Hei"';

const memoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#f6e7a1"/><rect y="0" width="128" height="14" fill="#efd987"/>
<text x="64" y="52" ${FONT} font-size="26" fill="#6b5a3a" text-anchor="middle">내일</text><text x="64" y="86" ${FONT} font-size="26" fill="#c0605a" text-anchor="middle">준비!</text>
<line x1="16" y1="104" x2="112" y2="104" stroke="#d9c777" stroke-width="3"/></svg>`;
const bookSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="176"><rect width="256" height="176" fill="#fbf7ea"/><rect x="126" width="4" height="176" fill="#d8cfb5"/>
<text x="64" y="26" ${FONT} font-size="20" fill="#5d7fa0" text-anchor="middle">출석부</text><text x="192" y="26" ${FONT} font-size="14" fill="#8a7e6a" text-anchor="middle">3학년 2반</text>
${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<line x1="10" y1="${44 + i * 16}" x2="118" y2="${44 + i * 16}" stroke="#b9cfe0" stroke-width="2"/><line x1="138" y1="${44 + i * 16}" x2="246" y2="${44 + i * 16}" stroke="#b9cfe0" stroke-width="2"/>`).join('')}
${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${30 + i * 16}" cy="${52 + (i % 3) * 16}" r="4" fill="none" stroke="#c0605a" stroke-width="2"/>`).join('')}</svg>`;
const keySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="96"><rect width="256" height="96" fill="#d9d6d0"/>
${[0, 1, 2, 3].map((r) => Array.from({ length: r === 3 ? 1 : 13 }, (_, i) => r === 3 ? `<rect x="64" y="${10 + r * 20}" width="120" height="15" rx="4" fill="#f6f3ec"/>` : `<rect x="${8 + i * 18.4}" y="${10 + r * 20}" width="16" height="15" rx="4" fill="#f6f3ec"/>`).join('')).join('')}</svg>`;
const stickerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="96"><rect width="128" height="96" fill="#e9e2d2"/><path d="M64 70 C20 40 36 14 64 34 C92 14 108 40 64 70Z" fill="#e7a3a3"/><circle cx="100" cy="22" r="8" fill="#f0de9e"/><text x="64" y="90" ${FONT} font-size="12" fill="#8a7e6a" text-anchor="middle">my laptop</text></svg>`;
const towerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="256"><rect width="128" height="256" fill="#ece6d8"/><rect x="14" y="20" width="100" height="14" rx="3" fill="#cfc8b8"/><rect x="20" y="26" width="60" height="3" fill="#8a8478"/>
<rect x="14" y="44" width="100" height="14" rx="3" fill="#cfc8b8"/><circle cx="64" cy="210" r="9" fill="#b9cfe0" stroke="#9fb4c4" stroke-width="3"/><circle cx="100" cy="212" r="3" fill="#8fd0a0"/>
${Array.from({ length: 8 }, (_, i) => `<rect x="18" y="${96 + i * 9}" width="92" height="3" rx="1.5" fill="#c9c2b2"/>`).join('')}<rect x="20" y="236" width="40" height="6" rx="3" fill="#d6cfbf"/></svg>`;
const calSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="192" height="128"><rect width="192" height="128" fill="#fbf7ea"/><rect width="192" height="22" fill="#e7a3a3"/><text x="96" y="17" ${FONT} font-size="17" fill="#fff" text-anchor="middle">12월</text>
${Array.from({ length: 28 }, (_, i) => `<text x="${16 + (i % 7) * 26}" y="${42 + Math.floor(i / 7) * 22}" font-family="sans-serif" font-size="12" fill="${i % 7 === 0 ? '#c0605a' : '#6b5d4a'}" text-anchor="middle">${i + 1}</text>`).join('')}</svg>`;
const phoneSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#ddd8cc"/><rect x="14" y="10" width="100" height="26" rx="5" fill="#b9d3c8"/>
${Array.from({ length: 12 }, (_, i) => `<rect x="${22 + (i % 3) * 32}" y="${50 + Math.floor(i / 3) * 18}" width="26" height="13" rx="4" fill="#f6f3ec"/>`).join('')}</svg>`;
const clockSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#f6f1e2"/><circle cx="64" cy="64" r="50" fill="#fffdf6" stroke="#9fb4c4" stroke-width="8"/>
${Array.from({ length: 12 }, (_, i) => `<line x1="${64 + 38 * Math.sin(i * Math.PI / 6)}" y1="${64 - 38 * Math.cos(i * Math.PI / 6)}" x2="${64 + 44 * Math.sin(i * Math.PI / 6)}" y2="${64 - 44 * Math.cos(i * Math.PI / 6)}" stroke="#7a7466" stroke-width="3"/>`).join('')}
<line x1="64" y1="64" x2="64" y2="32" stroke="#5d5144" stroke-width="5" stroke-linecap="round"/><line x1="64" y1="64" x2="86" y2="72" stroke="#5d5144" stroke-width="5" stroke-linecap="round"/><circle cx="64" cy="64" r="4" fill="#c0605a"/></svg>`;

export default async function make({ w: W, d: D, h: H, variant }) {
  const kind = variant < 3 ? 'teacher' : variant < 6 ? 'double' : 'computer', style = variant % 3, L = LOOKS[variant % LOOKS.length];
  const TOP = H - 0.035, UNDER = TOP - 0.03, T = [], M = [];
  const tx = (p) => (T.push(p), T.length - 1), mt = (o) => (M.push(o), M.length - 1);
  const WOOD = mt({ name: 'Top', texture: tx(woodTexture(L.wood, { seed: 3 + variant })) });
  const PAINT = mt({ name: 'Frame', texture: tx(paintTexture(L.frame, { seed: 31 + variant })) });
  const ACC = mt({ name: 'Drawer', texture: tx(paintTexture(L.accent, { seed: 41 + variant })) });
  const METAL = mt({ name: 'Metal', texture: tx(metalTexture()) });
  const RUB = mt({ name: 'Rubber', color: [0.32, 0.31, 0.3, 1] });
  const DARK = mt({ name: 'Dark', color: [0.2, 0.2, 0.22, 1] });
  const col = (rgb) => mt({ name: 'Item', color: c(rgb) });
  const o1 = { res: 1, seg: 1 }, oS = { uv: 0.3, res: 0.2, seg: 1 };

  // ---- top: 3 cm slab, rounded edge, cable grommet at the back
  roundedBox(WOOD, 0, TOP - 0.015, 0, W, 0.03, D, 0.012, { uv: 1.2, res: 0.1, seg: 3 });
  const gx = kind === 'computer' ? -W / 2 + 0.16 : W / 2 - 0.2;
  cylinder(DARK, gx, TOP + 0.0008, -D / 2 + 0.07, 0.03, 0.0025, { seg: 16, res: 1 });
  cylinder(METAL, gx, TOP + 0.0016, -D / 2 + 0.07, 0.034, 0.0012, { seg: 16, res: 1, caps: true });
  cylinder(DARK, gx, TOP + 0.0024, -D / 2 + 0.07, 0.027, 0.0012, { seg: 16, res: 1 });

  // ---- shared bits
  const foot = 0.025, tube = 0.04;
  const leg = (x, z, t = tube, top = UNDER) => {
    roundedBox(PAINT, x, foot + (top - foot) / 2, z, t, top - foot, t, 0.008, { uv: 0.3, res: 0.2, seg: 1 });
    roundedBox(RUB, x, foot / 2, z, t + 0.008, foot, t + 0.008, 0.007, o1);
    roundedBox(METAL, x, top - 0.004, z, t + 0.014, 0.008, t + 0.014, 0.003, o1); // top bracket plate under the slab
  };
  const bar = (axis, x, y, z, len, t = 0.024) => axis === 'x' ? roundedBox(PAINT, x, y, z, len, t, t, 0.007, oS) : roundedBox(PAINT, x, y, z, t, t, len, 0.007, oS);
  const handle = (x, y, z, wd = 0.13) => { roundedBox(METAL, x, y, z, wd, 0.011, 0.015, 0.005, o1); roundedBox(METAL, x - wd / 2 + 0.008, y, z - 0.008, 0.008, 0.011, 0.012, 0.003, o1); roundedBox(METAL, x + wd / 2 - 0.008, y, z - 0.008, 0.008, 0.011, 0.012, 0.003, o1); };
  const TAGS = { teacher: ['시험지', '교과서', '상담', '준비물'], double: ['결재', '서류', '문서', '보관'], computer: ['케이블', '문서'] }[kind];
  const tagTex = TAGS.map((t) => mt({ name: 'Tag', texture: tx(labelTexture([{ text: t, size: 44 }], { width: 200, height: 80, out: [128, 52], radius: 10 })) }));
  const tag = (x, y, z, i) => { roundedBox(METAL, x, y, z - 0.0005, 0.062, 0.03, 0.003, 0.002, o1); decal(tagTex[i % tagTex.length], x, y, z + 0.0012, 0.054, 0.022, '+z'); };
  // a drawer front proud of the body at z = fz, centred x, with a pull and a name card
  const drawerFront = (x, yTop, h, wd, fz, i, { card = true, key = false } = {}) => {
    roundedBox(ACC, x, yTop - h / 2, fz - 0.001, wd, h, 0.018, 0.005, { uv: 0.3, res: 0.2, seg: 1 });
    if (h > 0.115 && card) { handle(x, yTop - h * 0.42, fz + 0.015, Math.min(0.14, wd * 0.4)); tag(x, yTop - 0.022, fz + 0.0085, i); }
    else handle(x, yTop - h / 2, fz + 0.015, Math.min(0.12, wd * 0.4));
    if (key) { cylinder(DARK, x + wd / 2 - 0.035, yTop - h / 2, fz + 0.0086, 0.0065, 0.003, { axis: 'z', seg: 10, res: 1 }); roundedBox(DARK, x + wd / 2 - 0.035, yTop - h / 2 - 0.007, fz + 0.0086, 0.003, 0.008, 0.003, 0.001, o1); }
  };
  // a drawer pedestal: plinth, body, n fronts. returns the front plane z
  const pedestal = (cx, pw, zc, pd, n, tagStart = 0) => {
    const by0 = 0.045, by1 = UNDER, bh = by1 - by0, fz = zc + pd / 2;
    roundedBox(RUB, cx, by0 / 2, zc, pw - 0.03, by0, pd - 0.03, 0.006, o1);
    roundedBox(PAINT, cx, by0 + bh / 2, zc, pw, bh, pd, 0.01, { uv: 0.3, res: 0.2, seg: 2 });
    const ws = { 1: [1], 2: [0.4, 0.6], 3: [0.24, 0.38, 0.38], 4: [0.18, 0.27, 0.27, 0.28] }[n], gap = 0.007, avail = bh - 0.03 - gap * (n - 1);
    let y = by1 - 0.015;
    ws.forEach((wt, i) => { const h = avail * wt; drawerFront(cx, y, h, pw - 0.028, fz, tagStart + i, { key: i === 0 }); y -= h + gap; });
    return fz;
  };
  const sidePanel = (x, zc, pd) => { roundedBox(RUB, x, 0.0225, zc, 0.02, 0.045, pd - 0.03, 0.005, o1); roundedBox(PAINT, x, 0.045 + (UNDER - 0.045) / 2, zc, 0.028, UNDER - 0.045, pd, 0.008, oS); };
  const pencil = (x, y, z, rgb, rz, ry = 0) => { const p = cylinder(col(rgb), x, y, z, 0.0036, 0.06, { seg: 6, res: 1, caps: true }); transform(p, { rotZ: rz, rotY: ry, about: [x, y, z] }); };
  const cup = (x, z, rgb, pens) => {
    cylinder(col(rgb), x, TOP + 0.02, z, 0.034, 0.04, { seg: 16, bevel: 0.004, res: 1 });
    cylinder(DARK, x, TOP + 0.0395, z, 0.029, 0.002, { seg: 16, res: 1 });
    pens.forEach((rgb2, i) => pencil(x + (i - 2) * 0.007, TOP + 0.03, z + ((i % 2) - 0.5) * 0.012, rgb2, (i - 2) * 7, i * 40));
  };
  const mug = (x, z, rgb, rot = 0) => {
    cylinder(col(rgb), x, TOP + 0.0275, z, 0.031, 0.055, { seg: 16, bevel: 0.004, res: 1 });
    cylinder(col([112, 80, 60]), x, TOP + 0.054, z, 0.026, 0.002, { seg: 16, res: 1 });
    roundedBox(col(rgb), x + 0.039, TOP + 0.028, z, 0.016, 0.035, 0.008, 0.003, o1);
  };
  const stack = (x, z, items) => { let y = TOP; items.forEach(([rgb, w, d, t, rot], i) => { const pg = roundedBox(col([250, 246, 232]), x, y + t / 2, z, w - 0.006, t, d - 0.006, 0.002, o1), cv = roundedBox(col(rgb), x, y + t / 2, z, w, t * 0.7, d, 0.003, o1); transform(pg, { rotY: rot, about: [x, y, z] }); transform(cv, { rotY: rot, about: [x, y, z] }); y += t; }); };
  const plant = (x, z) => {
    cylinder(col(P.clay), x, TOP + 0.014, z, 0.03, 0.028, { seg: 14, bevel: 0.004, res: 1 }); cylinder(col([186, 204, 168].map((v) => v * 0.6)), x, TOP + 0.0285, z, 0.026, 0.002, { seg: 14, res: 1 });
    const g = col([150, 188, 140]);
    for (const [dx, dz, s, hh] of [[0, 0, 0.034, 0.03], [-0.016, 0.008, 0.024, 0.024], [0.016, -0.006, 0.022, 0.022]]) roundedBox(g, x + dx, TOP + 0.03 + hh / 2, z + dz, s, hh, s, s / 2 - 0.0005, { seg: 2, res: 1 });
  };
  const lying = (x, z, len, rgb, ry) => { const p = cylinder(col(rgb), x, TOP + 0.004, z, 0.004, len, { axis: 'x', seg: 6, res: 1 }); transform(p, { rotY: ry, about: [x, TOP, z] }); };

  if (kind === 'teacher') {
    const pw = style === 1 ? 0.44 : 0.42, pd = D - 0.1, zc = -0.015, cx = W / 2 - 0.03 - pw / 2, lx = -W / 2 + 0.05, lz = D / 2 - 0.06, nd = [2, 4, 3][style];
    pedestal(cx, pw, zc, pd, nd, style);
    const x0 = style === 1 ? -W / 2 + 0.06 : lx + tube / 2, x1 = cx - pw / 2;
    if (style === 1) sidePanel(-W / 2 + 0.045, zc, pd);
    else { leg(lx, lz); leg(lx, -lz); }
    // modesty panel at the back, front apron rail
    roundedBox(PAINT, (x0 + x1) / 2, UNDER - (style === 1 ? 0.3 : 0.2), -D / 2 + 0.06, x1 - x0, style === 1 ? 0.6 : 0.4, 0.016, 0.005, oS);
    if (style === 1) { // shallow centre drawer under the top
      const wd = x1 - x0 - 0.04, mx = (x0 + x1) / 2; roundedBox(PAINT, mx, UNDER - 0.045, lz, wd + 0.03, 0.09, 0.02, 0.005, oS);
      drawerFront(mx, UNDER - 0.005, 0.085, wd, lz + 0.01, 3, { card: false });
    } else roundedBox(PAINT, (x0 + x1) / 2, UNDER - 0.04, lz, x1 - x0, 0.07, 0.02, 0.006, oS);
    if (style === 2) { // reinforced: side stretchers, back foot bar and a round footrest bar
      bar('z', lx, 0.2, 0, 2 * lz, 0.026); bar('x', (lx + x1) / 2, 0.2, -lz, x1 - lx, 0.026);
      cylinder(METAL, (x0 + x1) / 2, 0.14, lz - 0.05, 0.012, x1 - x0 - 0.04, { axis: 'x', seg: 10, res: 1 });
      for (const sx of [x0 + 0.02, x1 - 0.02]) roundedBox(METAL, sx, 0.14, lz - 0.05, 0.012, 0.03, 0.03, 0.004, o1);
    }
    // items: mat + open attendance book, notes, pencil cup, name plate, stapler, mug, notes stack, plant, red pen
    roundedBox(col(L.pad), -W / 2 + 0.5, TOP + 0.0025, D / 2 - 0.22, 0.62, 0.005, 0.34, 0.0022, o1);
    const bk = roundedBox(col([250, 246, 232]), -W / 2 + 0.46, TOP + 0.0105, D / 2 - 0.2, 0.34, 0.011, 0.24, 0.003, o1);
    decal(mt({ name: 'Book', texture: tx(drawing(bookSvg, 256, 176)) }), -W / 2 + 0.46, TOP + 0.0171, D / 2 - 0.2, 0.328, 0.226);
    stack(-W / 2 + 0.2, -D / 2 + 0.2, [[P.blush, 0.2, 0.15, 0.014, 6], [P.mint, 0.19, 0.145, 0.012, -4], [P.butter, 0.2, 0.15, 0.012, 3]]);
    cup(-W / 2 + 0.2 + 0.2, -D / 2 + 0.1, P.sky, [[226, 120, 110], P.butter, P.mint, P.lilac, [226, 120, 110]]);
    const np = roundedBox(col(P.cream), 0.05, TOP + 0.0165, -D / 2 + 0.08, 0.22, 0.033, 0.03, 0.006, o1); const npTex = mt({ name: 'Name', texture: tx(labelTexture([{ text: '담임 선생님', size: 40, color: '#4d6a86' }], { width: 320, height: 100, out: [256, 80], border: '#9fb4c4' })) });
    decal(npTex, 0.05, TOP + 0.0165, -D / 2 + 0.0645, 0.2, 0.027, '-z');
    roundedBox(col(P.butter), 0.05, TOP + 0.004, -D / 2 + 0.085, 0.24, 0.008, 0.045, 0.003, o1);
    roundedBox(col(P.mint), 0.38, TOP + 0.012, -D / 2 + 0.16, 0.14, 0.024, 0.04, 0.008, o1); roundedBox(col(P.sage), 0.38, TOP + 0.027, -D / 2 + 0.16, 0.12, 0.008, 0.035, 0.003, o1);
    mug(0.62, -D / 2 + 0.14, P.cream);
    const memo = roundedBox(col(P.butter), 0.2, TOP + 0.012, 0.05, 0.075, 0.024, 0.075, 0.003, o1); decal(mt({ name: 'Memo', texture: tx(drawing(memoSvg, 128, 128)) }), 0.2, TOP + 0.0245, 0.05, 0.072, 0.072);
    plant(0.82 < W / 2 - 0.1 ? 0.82 : W / 2 - 0.12, -D / 2 + 0.13);
    lying(-W / 2 + 0.7, D / 2 - 0.08, 0.14, [200, 90, 88], 8); lying(-W / 2 + 0.73, D / 2 - 0.09, 0.14, [90, 120, 170], 2);
  }

  if (kind === 'double') {
    const pw = style === 1 ? 0.42 : 0.4, pd = D - 0.1, zc = -0.015, cxL = -(W / 2 - 0.03 - pw / 2), cxR = -cxL, lz = D / 2 - 0.06;
    const nl = [3, 4, 2][style], nr = [3, 3, 2][style];
    pedestal(cxL, pw, zc, pd, nl, 0); pedestal(cxR, pw, zc, pd, nr, 1);
    const x0 = cxL + pw / 2, x1 = cxR - pw / 2, mx = 0;
    roundedBox(PAINT, mx, UNDER - 0.27, -D / 2 + 0.06, x1 - x0, 0.54, 0.016, 0.005, oS);
    // centre pencil drawer
    roundedBox(PAINT, mx, UNDER - 0.045, lz, x1 - x0, 0.09, 0.02, 0.005, oS);
    drawerFront(mx, UNDER - 0.005, 0.085, Math.min(x1 - x0 - 0.04, 0.62), lz + 0.01, 3, { card: false, key: true });
    if (style === 2) { bar('x', mx, 0.2, -lz + 0.02, x1 - x0 + 0.02); cylinder(METAL, mx, 0.13, lz - 0.05, 0.012, x1 - x0 - 0.03, { axis: 'x', seg: 10, res: 1 }); for (const sx of [x0 + 0.015, x1 - 0.015]) roundedBox(METAL, sx, 0.13, lz - 0.05, 0.012, 0.03, 0.03, 0.004, o1); }
    if (style === 1) for (const sx of [cxL, cxR]) roundedBox(METAL, sx, 0.0225, zc + pd / 2 - 0.015, 0.09, 0.012, 0.004, 0.002, o1); // kick plate caps
    // items: leather-ish desk pad, desk calendar, phone, closed laptop, clock, pen cup, mug, stack of papers
    roundedBox(col(L.pad), 0.0, TOP + 0.0025, D / 2 - 0.23, 0.66, 0.005, 0.36, 0.002, o1);
    roundedBox(col(P.sand), 0.0, TOP + 0.007, D / 2 - 0.23 + 0.17, 0.5, 0.004, 0.012, 0.002, o1);
    const lap = roundedBox(col(P.warmGrey), -0.52, TOP + 0.011, 0.0, 0.32, 0.022, 0.22, 0.007, o1);
    roundedBox(col(P.steel), -0.52, TOP + 0.0235, 0.0, 0.1, 0.002, 0.07, 0.0008, o1);
    roundedBox(col(P.cream), 0.52, TOP + 0.015, D / 2 - 0.2, 0.2, 0.03, 0.14, 0.004, o1);
    decal(mt({ name: 'Calendar', texture: tx(drawing(calSvg, 192, 128)) }), 0.52, TOP + 0.0308, D / 2 - 0.2, 0.19, 0.126);
    const ph = roundedBox(col([228, 224, 214]), -0.52, TOP + 0.02, -D / 2 + 0.17, 0.16, 0.04, 0.2, 0.01, o1);
    decal(mt({ name: 'Phone', texture: tx(drawing(phoneSvg, 128, 128)) }), -0.52, TOP + 0.0405, -D / 2 + 0.17, 0.15, 0.15);
    roundedBox(col(P.steel), -0.52, TOP + 0.016, -D / 2 + 0.05, 0.12, 0.03, 0.05, 0.01, o1);
    const ck = roundedBox(col(P.mint), 0.2, TOP + 0.02, -D / 2 + 0.1, 0.1, 0.04, 0.032, 0.008, o1);
    decal(mt({ name: 'Clock', texture: tx(drawing(clockSvg, 128, 128)) }), 0.2, TOP + 0.02, -D / 2 + 0.0835, 0.082, 0.082, '-z');
    decal(M.length - 1, 0.2, TOP + 0.02, -D / 2 + 0.1 + 0.0165, 0.082, 0.082, '+z');
    cup(0.0 - 0.18, -D / 2 + 0.1, P.blush, [P.butter, [226, 120, 110], P.sky, P.mint, P.lilac]);
    mug(0.46, -D / 2 + 0.1, P.sky);
    stack(0.12, 0.0, [[P.cream, 0.21, 0.297 > D / 2 ? 0.28 : 0.297, 0.006, 2], [P.cream, 0.21, 0.297, 0.006, -3], [P.cream, 0.21, 0.297, 0.006, 4]]);
    plant(W / 2 - 0.12, -D / 2 + 0.13);
    lying(0.3, D / 2 - 0.07, 0.14, [90, 120, 170], 4);
  }

  if (kind === 'computer') {
    const lx = W / 2 - 0.05, lz = D / 2 - 0.05, trayY = UNDER - 0.055, tw = Math.min(0.66, W - 0.5), tcz = D / 2 - 0.3 + 0.12, tcx = -0.05 > -W / 2 ? -0.1 : 0;
    // keyboard tray with two slide rails
    roundedBox(ACC, tcx, trayY, D / 2 - 0.19, tw, 0.016, 0.34, 0.005, { uv: 0.3, res: 0.2, seg: 1 });
    roundedBox(ACC, tcx, trayY + 0.012, D / 2 - 0.02, tw, 0.04, 0.012, 0.004, o1); // front lip
    for (const sx of [-1, 1]) roundedBox(METAL, tcx + sx * (tw / 2 - 0.02), trayY + 0.0195, D / 2 - 0.19, 0.012, 0.022, 0.34, 0.003, o1);
    const kb = roundedBox(col(P.cream), tcx - 0.06, trayY + 0.016, D / 2 - 0.17, 0.4, 0.016, 0.13, 0.005, o1);
    decal(mt({ name: 'Keys', texture: tx(drawing(keySvg, 256, 96)) }), tcx - 0.06, trayY + 0.0248, D / 2 - 0.17, 0.385, 0.114);
    roundedBox(col(P.mint), tcx + 0.2, trayY + 0.0095, D / 2 - 0.17, 0.12, 0.003, 0.12, 0.0015, o1);
    roundedBox(col(P.cream), tcx + 0.2, trayY + 0.014, D / 2 - 0.17, 0.055, 0.016, 0.085, 0.0075, o1); roundedBox(col(P.warmGrey), tcx + 0.2, trayY + 0.0225, D / 2 - 0.185, 0.003, 0.002, 0.03, 0.001, o1);
    // frame
    const tz = -D / 2 + 0.07;
    if (style === 0) { for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(sx * lx, sz * lz, 0.036); for (const sx of [-1, 1]) bar('z', sx * lx, UNDER - 0.03, 0, 2 * lz - 0.04, 0.02); bar('x', 0, UNDER - 0.03, -lz, 2 * lx - 0.04, 0.02); bar('x', 0, 0.22, -lz, 2 * lx - 0.04, 0.022); }
    if (style === 1) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) { leg(sx * lx, sz * lz, 0.036); roundedBox(METAL, sx * lx, 0.28, sz * lz, 0.046, 0.04, 0.046, 0.008, o1); for (const k of [-1, 1]) roundedBox(DARK, sx * lx + k * 0.0235, 0.28, sz * lz, 0.003, 0.012, 0.012, 0.001, o1); }
      for (const sx of [-1, 1]) { bar('z', sx * lx, 0.2, 0, 2 * lz - 0.04); bar('z', sx * lx, UNDER - 0.03, 0, 2 * lz - 0.04, 0.02); }
      bar('x', 0, 0.2, -lz, 2 * lx - 0.04); bar('x', 0, UNDER - 0.03, -lz, 2 * lx - 0.04, 0.02);
      roundedBox(ACC, lx - 0.15, 0.09, 0, 0.26, 0.012, D - 0.14, 0.004, oS); // CPU shelf
    }
    if (style === 2) {
      for (const sx of [-1, 1]) sidePanel(sx * (W / 2 - 0.045), 0, D - 0.06);
      roundedBox(PAINT, 0, UNDER - 0.15, -D / 2 + 0.05, W - 0.13, 0.3, 0.016, 0.005, oS);
      roundedBox(PAINT, W / 2 - 0.24, UNDER - 0.06, 0, 0.32, 0.12, D - 0.1, 0.006, oS); // small drawer box under the top (right side)
      drawerFront(W / 2 - 0.24, UNDER - 0.0, 0.115, 0.31, D / 2 - 0.04, 1);
    }
    // PC tower on the floor / shelf, cable run on the back
    const tw2 = 0.19, th = 0.42, td = Math.min(0.42, D - 0.2), tcx2 = style === 1 ? lx - 0.15 : style === 2 ? W / 2 - 0.24 : W / 2 - 0.2, ty = style === 1 ? 0.096 : 0.012;
    if (style === 2) { /* tower sits on the floor under the drawer box */ }
    const th2 = style === 2 ? UNDER - 0.13 - 0.012 : th;
    roundedBox(RUB, tcx2, ty - 0.006, 0.0, tw2 - 0.04, 0.012, td - 0.04, 0.004, o1);
    roundedBox(col(P.ivory), tcx2, ty + th2 / 2, 0.0, tw2, th2, td, 0.014, { seg: 2, res: 0.3 });
    decal(mt({ name: 'Tower', texture: tx(drawing(towerSvg, 128, 256)) }), tcx2, ty + th2 / 2, td / 2 + 0.0012, tw2 - 0.02, th2 - 0.02, '+z');
    cylinder(DARK, tcx2 + 0.1, 0.3, -D / 2 + 0.035, 0.006, 0.5, { seg: 6, res: 1, bevel: 0.002 });
    cylinder(DARK, tcx2 - 0.03, ty + th2 * 0.5, -td / 2 - 0.005, 0.006, 0.01, { axis: 'z', seg: 6, res: 1 });
    // items: closed laptop with a sticker, notepad + pencil, mug, headphones, plant, mini speaker, usb stick
    const lpx = -W / 2 + 0.3;
    roundedBox(col(P.warmGrey), lpx, TOP + 0.0125, -0.02, 0.3, 0.025, 0.21, 0.008, o1);
    decal(mt({ name: 'Sticker', texture: tx(drawing(stickerSvg, 128, 96)) }), lpx, TOP + 0.0255, -0.02, 0.15, 0.112);
    roundedBox(col(P.charcoal), lpx - 0.0, TOP + 0.002, -0.02 + 0.0, 0.29, 0.003, 0.2, 0.001, o1);
    const npd = roundedBox(col(P.butter), W / 2 - 0.4, TOP + 0.012, -D / 2 + 0.2, 0.1, 0.024, 0.1, 0.003, o1);
    decal(mt({ name: 'Memo', texture: tx(drawing(memoSvg, 128, 128)) }), W / 2 - 0.4, TOP + 0.0245, -D / 2 + 0.2, 0.095, 0.095);
    pencil(W / 2 - 0.3, TOP + 0.004, -D / 2 + 0.28, [226, 120, 110], 90, 0);
    mug(0.0, -D / 2 + 0.16, P.sky);
    // headphones
    const hx = 0.28, hz = -D / 2 + 0.2;
    for (const s of [-1, 1]) cylinder(col(P.blush), hx + s * 0.06, TOP + 0.016, hz, 0.026, 0.02, { axis: 'x', seg: 14, bevel: 0.005, res: 1 });
    roundedBox(col(P.blush), hx, TOP + 0.0045, hz, 0.12, 0.007, 0.014, 0.003, o1);
    roundedBox(col(P.blush), hx, TOP + 0.0295, hz, 0.1, 0.007, 0.014, 0.003, o1);
    plant(-W / 2 + 0.13, -D / 2 + 0.13);
    cylinder(col(P.mint), W / 2 - 0.15, TOP + 0.03, 0.12, 0.03, 0.06, { seg: 14, bevel: 0.008, res: 1 }); cylinder(DARK, W / 2 - 0.15, TOP + 0.0605, 0.12, 0.016, 0.002, { seg: 10, res: 1 });
    roundedBox(col(P.sand), W / 2 - 0.25, TOP + 0.005, 0.2, 0.04, 0.01, 0.018, 0.003, o1);
  }

  const textures = await Promise.all(T);
  return { materials: M, textures };
}
