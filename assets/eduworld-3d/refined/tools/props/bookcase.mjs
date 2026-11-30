// Bookcase (책장): a wooden carcass with a recessed plinth, back panel, adjustable shelves (pins in the sides), coloured edge
// banding, shelf-edge label holders, rows of books with drawn spines (standing, leaning, lying), bookends, a plant, a storage
// box, wall-tip bracket, adjustable feet. Opens toward +z.
// Variants: 0 birch + mint, 3 open levels; 1 oak + sky, 3x3 cubbies with fabric bins; 2 pine + peach, 2 columns with lower doors.
import { allParts, roundedBox, cylinder, decal, transform } from '../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, fabricTexture, labelTexture, drawing } from '../style.mjs';

const LOOKS = [
  { wood: 'birch', band: PALETTE.mint, cols: 1, rows: 3, kind: 'open' },
  { wood: 'oak', band: PALETTE.sky, cols: 3, rows: 3, kind: 'cubby' },
  { wood: 'pine', band: PALETTE.peach, cols: 2, rows: 3, kind: 'doors' },
];
const rgb = (c) => `rgb(${c.join(',')})`;
function rngOf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// a plain box (24 vertices) for small parts; `at` points every vertex at one texture spot (flat colour from an atlas)
function plain(mat, cx, cy, cz, w, h, d, { uv = 1, at = null } = {}) {
  const P = [], N = [], U = [], I = [], c = [cx, cy, cz], s = [w / 2, h / 2, d / 2];
  for (const [ax, sg, a, b] of [[0, 1, 1, 2], [0, -1, 2, 1], [1, 1, 2, 0], [1, -1, 0, 2], [2, 1, 0, 1], [2, -1, 1, 0]]) {
    const base = P.length / 3;
    for (const [ua, ub] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const p = [0, 0, 0]; p[ax] = sg * s[ax]; p[a] = ua * s[a]; p[b] = ub * s[b];
      P.push(c[0] + p[0], c[1] + p[1], c[2] + p[2]); const n = [0, 0, 0]; n[ax] = sg; N.push(...n);
      U.push(...(at || [(c[a] + p[a]) / uv, (c[b] + p[b]) / uv]));
    }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const part = { material: mat, positions: P, normals: N, uvs: U, indices: I, box: { min: [cx - s[0], cy - s[1], cz - s[2]], max: [cx + s[0], cy + s[1], cz + s[2]] } };
  allParts().push(part); return part;
}
// a decal showing one tile (tx, ty, tw, th: 0..1) of an atlas; rot turns the tile a quarter (text for a lying book)
function tile(mat, cx, cy, cz, w, h, facing, [tx, ty, tw, th], rot = false) {
  const p = decal(mat, cx, cy, cz, w, h, facing), x0 = tx, x1 = tx + tw, y0 = ty, y1 = ty + th;
  p.uvs = rot ? [x1, y1, x1, y0, x0, y0, x0, y1] : [x0, y1, x1, y1, x1, y0, x0, y0]; return p;
}

const TITLES = ['동화', '과학', '수학', '역사', '미술', '음악', '사회', '동물'];
const SPINE = [[168, 206, 224], [178, 222, 205], [240, 190, 190], [240, 222, 160], [204, 192, 226], [242, 196, 170], [186, 204, 168], [120, 178, 176]];
function spineAtlas() { // 8 spines, each 64 x 256 px in a 512 x 256 image: a plain border strip, bands, a title turned upright
  let s = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">';
  SPINE.forEach((c, i) => {
    const x = i * 64, dark = c.map((v) => Math.round(v * 0.72));
    s += `<rect x="${x}" y="0" width="64" height="256" fill="${rgb(c)}"/><rect x="${x}" y="0" width="7" height="256" fill="${rgb(c)}"/>`
      + `<rect x="${x + 7}" y="14" width="50" height="8" fill="#fffaf0"/><rect x="${x + 7}" y="26" width="50" height="3" fill="#fffaf0"/>`
      + `<rect x="${x + 7}" y="228" width="50" height="8" fill="#fffaf0"/>`
      + `<text transform="translate(${x + 40},128) rotate(-90)" font-family="WenQuanYi Zen Hei" font-size="${i % 3 === 0 ? 30 : 26}" fill="${rgb(dark)}" text-anchor="middle">${TITLES[i]}${i % 2 ? ' 이야기' : ''}</text>`
      + `<circle cx="${x + 32}" cy="${i % 2 ? 56 : 62}" r="6" fill="${rgb(dark)}" opacity="0.5"/>`;
  });
  return drawing(s + '</svg>', 512, 256);
}
const LABELS = ['동화책', '과학', '수학', '역사', '미술', '음악', '사회', '동물', '국어', '영어', '사전', '만화', '새 책', '추천', '책장 1', '책장 2'];
function labelAtlas(band) { // 16 labels, 2 columns x 8 rows of 128 x 32 px
  let s = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#fffaf0"/>';
  LABELS.forEach((t, i) => {
    const x = (i % 2) * 128, y = Math.floor(i / 2) * 32;
    s += `<rect x="${x + 2}" y="${y + 2}" width="124" height="28" rx="6" fill="#fffaf0" stroke="${rgb(band.map((v) => v * 0.8))}" stroke-width="3"/><text x="${x + 64}" y="${y + 23}" font-family="WenQuanYi Zen Hei" font-size="20" fill="#5d5144" text-anchor="middle">${t}</text>`;
  });
  return drawing(s + '</svg>', 256, 256);
}
const labelRect = (i) => [(i % 2) * 0.5, Math.floor(i / 2) / 8, 0.5, 1 / 8];
const spineRect = (i) => [i / 8, 0, 1 / 8, 1];

export default async function make({ w: W, d: D, h: Htot, variant }) {
  const H = Htot - 0.165; // the carcass; the things on top fill the rest
  const look = LOOKS[variant % LOOKS.length], rng = rngOf(7 + variant * 31);
  const WOOD = 0, PAINT = 1, BACK = 2, BOOK = 3, LABEL = 4, STEEL = 5, RUBBER = 6, LEAF = 7, FABRIC = 8, BRASS = 9, CREAM = 10;
  const t = 0.022, ov = 0.012, ph = 0.075, foot = 0.012, fz = D / 2 - 0.02; // fz: front of the carcass
  const sideD = D - 0.02, sideZ = -0.01, ix = W / 2 - ov - t, innerW = 2 * ix, o = { uv: 0.6, res: 0.3, seg: 1 };
  // carcass
  for (const sx of [-1, 1]) roundedBox(WOOD, sx * (ix + t / 2), (H + foot) / 2, sideZ, t, H - foot, sideD, 0.006, o);
  roundedBox(WOOD, 0, H - t / 2, 0, W, t, D, 0.01, { uv: 0.6, res: 0.3, seg: 2 });
  roundedBox(BACK, 0, (H + foot + ph) / 2, -D / 2 + 0.014, innerW + 0.01, H - foot - ph - t, 0.008, 0.002, { uv: 0.6, res: 0.4, seg: 1 });
  roundedBox(WOOD, 0, foot + ph / 2, fz - 0.05, innerW, ph, 0.018, 0.004, o); // recessed kickboard
  roundedBox(PAINT, 0, foot + ph - 0.004, fz - 0.04, innerW, 0.008, 0.04, 0.003, o);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    cylinder(RUBBER, sx * (ix + t / 2), foot / 2, sz * (D / 2 - 0.045), 0.02, foot, { seg: 10, bevel: 0.004, res: 1 });
  }
  // rows and columns
  const R = look.rows, C = look.cols, yBase = foot + ph, yTop = H - t, cellH = (yTop - yBase - t - (R - 1) * t) / R, cellW = (innerW - (C - 1) * t) / C;
  const rowY0 = (r) => yBase + t + r * (cellH + t), colX0 = (c) => -ix + c * (cellW + t);
  const bd = D - 0.075, shelfZ = -D / 2 + 0.02 + bd / 2; // shelf depth, set a little back from the front edge
  roundedBox(WOOD, 0, yBase + t / 2, shelfZ + 0.005, innerW, t, bd + 0.01, 0.004, o); // bottom board
  for (let r = 1; r < R; r++) {
    const y = rowY0(r) - t / 2;
    roundedBox(WOOD, 0, y, shelfZ + 0.005, innerW, t, bd + 0.01, 0.004, o);
    roundedBox(PAINT, 0, y, fz - 0.002, innerW, t - 0.004, 0.006, 0.0025, { res: 0.3, seg: 1 }); // edge banding
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) cylinder(STEEL, sx * (ix - 0.003), y - t / 2 - 0.004, sz * (D / 2 - 0.09), 0.0045, 0.008, { axis: 'x', seg: 6, res: 1 }); // shelf pins
  }
  roundedBox(PAINT, 0, yBase + t / 2, fz - 0.002, innerW, t - 0.004, 0.006, 0.0025, { res: 0.3, seg: 1 });
  roundedBox(PAINT, 0, yTop - 0.003, fz - 0.003, innerW, 0.006, 0.006, 0.0025, { res: 0.3, seg: 1 });
  for (let c = 1; c < C; c++) for (let r = 0; r < R; r++) roundedBox(WOOD, colX0(c) - t / 2, rowY0(r) + cellH / 2, shelfZ + 0.005, t, cellH, bd + 0.01, 0.004, o);
  // wall-tip bracket at the back of the top, number plate on the right side
  roundedBox(STEEL, 0.25 * W, H - t - 0.004, -D / 2 + 0.03, 0.05, 0.008, 0.05, 0.003, { res: 1, seg: 1 });
  roundedBox(STEEL, 0.25 * W, H - t + 0.012, -D / 2 + 0.006, 0.05, 0.05, 0.008, 0.003, { res: 1, seg: 1 });
  cylinder(STEEL, 0.25 * W, H - t + 0.018, -D / 2 + 0.012, 0.005, 0.004, { axis: 'z', seg: 8, res: 1 });
  tile(LABEL, W / 2 - ov - 0.001, H * 0.66, D * 0.12, 0.09, 0.0225, '+x', labelRect(14 + (variant % 2)));
  // contents
  const book = (x, y0, w, h, z0, dep, ti, ang = 0, pivotX = x) => {
    const b = plain(BOOK, x + w / 2, y0 + h / 2, z0 - dep / 2, w, h, dep, { at: [(ti * 64 + 3.5) / 512, 0.5] });
    const sp = tile(BOOK, x + w / 2, y0 + h / 2, z0 + 0.0008, w, h, '+z', spineRect(ti));
    if (ang) for (const p of [b, sp]) transform(p, { rotZ: ang, about: [pivotX, y0, z0] });
  };
  const items = {
    plant(x, y0, z0) {
      cylinder(PAINT, x, y0 + 0.03, z0, 0.04, 0.06, { seg: 14, bevel: 0.006, res: 1 }); cylinder(RUBBER, x, y0 + 0.059, z0, 0.036, 0.004, { seg: 14, res: 1 });
      for (let i = 0; i < 6; i++) { const lf = roundedBox(LEAF, x, y0 + 0.095, z0, 0.036, 0.09, 0.004, 0.0015, { res: 1, seg: 1 }); transform(lf, { rotZ: -24 - (i % 2) * 8, about: [x, y0 + 0.06, z0] }); transform(lf, { rotY: i * 60 + 17, about: [x, y0, z0] }); }
    },
    box(x, y0, z0, w, h) { // a storage box with a lid and a label
      roundedBox(CREAM, x + w / 2, y0 + h / 2, z0 - 0.09, w, h, 0.18, 0.006, { res: 0.4, seg: 1 }); roundedBox(PAINT, x + w / 2, y0 + h - 0.008, z0 - 0.09, w + 0.008, 0.016, 0.188, 0.005, { res: 0.4, seg: 1 });
      tile(LABEL, x + w / 2, y0 + h * 0.42, z0 + 0.0008 - 0.0, w * 0.6, w * 0.6 / 4, '+z', labelRect(12));
    },
    trophy(x, y0, z0) { cylinder(BRASS, x, y0 + 0.01, z0, 0.03, 0.02, { seg: 12, bevel: 0.004, res: 1 }); cylinder(BRASS, x, y0 + 0.04, z0, 0.007, 0.04, { seg: 8, res: 1 }); cylinder(BRASS, x, y0 + 0.083, z0, 0.026, 0.05, { seg: 12, bevel: 0.01, res: 1 }); },
    blocks(x, y0, z0) { const cs = [PAINT, CREAM, BRASS]; [[0, 0], [0.04, 0], [0.02, 0.04]].forEach(([dx, dy], i) => roundedBox(cs[i], x + dx, y0 + 0.02 + dy, z0 - 0.04, 0.038, 0.038, 0.038, 0.006, { res: 1, seg: 1 })); },
  };
  const fillBooks = (x0, x1, y0, h, z0, dep) => {
    let x = x0 + 0.008; const lean = rng() < 0.75;
    while (x < x1 - (lean ? 0.12 : 0.05)) {
      const bw = 0.017 + rng() * 0.024, bh = Math.min(h - 0.03, h * (0.6 + rng() * 0.33));
      if (x + bw > x1 - 0.01) break;
      book(x, y0, bw, bh, z0, dep - rng() * 0.03, Math.floor(rng() * 8)); x += bw + 0.0008;
    }
    if (lean && x1 - x > 0.1) { // two leaning books and a bookend
      const bh = Math.min(h - 0.03, h * 0.82), a = 11, px = x + bh * Math.sin((a * Math.PI) / 180) + 0.004;
      book(px, y0, 0.03, bh, z0, dep, Math.floor(rng() * 8), a, px);
      const px2 = px + 0.033; book(px2, y0, 0.022, bh * 0.9, z0, dep, Math.floor(rng() * 8), a, px2);
      const ex = px2 + 0.045 + 0.02; if (ex < x1 - 0.01) { roundedBox(PAINT, ex, y0 + 0.055, z0 - dep / 2, 0.005, 0.11, dep - 0.04, 0.002, { res: 1, seg: 1 }); roundedBox(PAINT, ex - 0.03, y0 + 0.002, z0 - dep / 2, 0.065, 0.004, dep - 0.04, 0.0015, { res: 1, seg: 1 }); }
    }
  };
  const lying = (cx, y0, z0, w, n, topItem) => { // a pile of flat books, spines to the front, one a little turned
    let y = y0;
    for (let i = 0; i < n; i++) {
      const bh = 0.022 + rng() * 0.014, bw = w - rng() * 0.05, ti = Math.floor(rng() * 8), x = cx + (rng() - 0.5) * 0.02;
      plain(BOOK, x, y + bh / 2, z0 - 0.095, bw, bh, 0.19, { at: [(ti * 64 + 3.5) / 512, 0.5] });
      tile(BOOK, x, y + bh / 2, z0 + 0.0008, bw, bh, '+z', spineRect(ti), true); y += bh;
    }
    return y;
  };
  const cellContent = (c, r) => {
    const x0 = colX0(c), x1 = x0 + cellW, y0 = rowY0(r), z0 = fz - 0.02 - 0.04 + 0.0, dep = bd - 0.03;
    const label = (i) => { const lx = x0 + Math.min(0.09, cellW / 2); roundedBox(BRASS, lx, y0 - t / 2 + 0.002, fz + 0.0005, 0.1, 0.02, 0.003, 0.0012, { res: 1, seg: 1 }); tile(LABEL, lx, y0 - t / 2 + 0.002, fz + 0.0025, 0.092, 0.023, '+z', labelRect(i % 16)); };
    if (r > 0 || look.kind !== 'doors') label((r * 5 + c * 3 + variant * 7) % 12);
    if (look.kind === 'cubby') {
      const pick = (r + c * 2) % 4;
      if (pick === 1 || (r === 0 && c === 1)) { // a fabric bin with a hand hole
        const bw = cellW - 0.05, bh = cellH - 0.06;
        const bdep = dep - 0.02; roundedBox(FABRIC, (x0 + x1) / 2, y0 + bh / 2 + 0.001, z0 - bdep / 2, bw, bh, bdep, 0.012, { uv: 0.3, res: 0.2, seg: 2 });
        roundedBox(RUBBER, (x0 + x1) / 2, y0 + bh * 0.62, z0 + 0.001, 0.08, 0.026, 0.004, 0.012, { res: 1, seg: 1 });
        tile(LABEL, (x0 + x1) / 2, y0 + bh * 0.28, z0 + 0.0008 + 0.0, 0.1, 0.025, '+z', labelRect(8 + c));
        roundedBox(FABRIC, (x0 + x1) / 2, y0 + bh + 0.004, z0 - bdep / 2, bw - 0.02, 0.008, bdep - 0.02, 0.003, { uv: 0.3, res: 0.2, seg: 1 });
        return;
      }
      if (pick === 2) { const top = lying((x0 + x1) / 2, y0, z0, Math.min(0.2, cellW - 0.06), 3 + (c % 2)); items.plant((x0 + x1) / 2 + 0.0, top, z0 - 0.1); return; }
    }
    if (look.kind === 'doors' && r === 0) { // lower row: two doors with pulls, hinges and a key lock
      const dw = cellW / 2 - 0.004, dh = cellH - 0.008;
      for (const s of [-1, 1]) {
        const dx = (x0 + x1) / 2 + s * (cellW / 4);
        roundedBox(PAINT, dx, y0 + dh / 2 + 0.002, fz - 0.002, dw, dh, 0.016, 0.006, { uv: 0.4, res: 0.3, seg: 1 });
        roundedBox(WOOD, dx, y0 + dh / 2 + 0.002, fz + 0.007, dw - 0.05, dh - 0.05, 0.004, 0.003, { uv: 0.4, res: 0.3, seg: 1 }); // raised panel
        cylinder(STEEL, dx - s * (dw / 2 - 0.03), y0 + dh * 0.62, fz + 0.016, 0.009, 0.012, { axis: 'z', seg: 10, bevel: 0.003, res: 1 });
        for (const hy of [0.12, dh - 0.12]) roundedBox(STEEL, dx + s * (dw / 2 - 0.004), y0 + hy, fz + 0.008, 0.012, 0.045, 0.004, 0.0015, { res: 1, seg: 1 });
      }
      cylinder(BRASS, (x0 + x1) / 2 - 0.02 * 0 + cellW / 4 * 0 + 0.0, y0 + cellH * 0.55, fz + 0.012, 0.007, 0.006, { axis: 'z', seg: 10, res: 1 }); // key lock at the seam
      for (const s of [-1, 1]) for (const sc of [0.2, 0.8]) roundedBox(RUBBER, (x0 + x1) / 2 + s * (cellW / 4), y0 + cellH * sc, -fz + 0.1, 0.003, 0.003, 0.003, 0.001, { res: 1, seg: 1 });
      return;
    }
    const kind = (r * 3 + c * 5 + variant) % 4;
    if (kind === 0) fillBooks(x0, x1, y0, cellH, z0, dep);
    else if (kind === 1) { const m = x0 + cellW * 0.58; fillBooks(x0, m, y0, cellH, z0, dep); items.blocks(m + 0.06, y0, z0); if (cellW > 0.3) items.trophy(x1 - 0.06, y0, z0 - 0.08); }
    else if (kind === 2) { const top = lying(x0 + cellW * 0.32, y0, z0, Math.min(0.22, cellW * 0.5), 4); items.plant(x0 + cellW * 0.32, top, z0 - 0.1); fillBooks(x0 + cellW * 0.6, x1, y0, cellH, z0, dep); }
    else { fillBooks(x0, x1 - 0.12, y0, cellH, z0, dep); items.box(x1 - 0.12, y0, z0, 0.1, Math.min(0.14, cellH - 0.05)); }
  };
  for (let r = 0; r < R; r++) for (let c = 0; c < C; c++) cellContent(c, r);
  // on top: a plant, a stack of flat books and a pencil cup
  const topy = H, cx0 = -W * 0.3;
  items.plant(cx0, topy, -0.02);
  { let y = topy; for (let i = 0; i < 3; i++) { const bh = 0.026 + i * 0.004, ti = (i * 3 + variant) % 8; plain(BOOK, W * 0.12, y + bh / 2, -0.02, 0.2 - i * 0.015, bh, 0.15, { at: [(ti * 64 + 3.5) / 512, 0.5] }); tile(BOOK, W * 0.12, y + bh / 2, -0.02 + 0.075 + 0.0008, 0.2 - i * 0.015, bh, '+z', spineRect(ti), true); y += bh; } }
  cylinder(PAINT, W * 0.34, topy + 0.04, -0.03, 0.032, 0.08, { seg: 12, bevel: 0.005, res: 1 });
  for (let i = 0; i < 3; i++) { const p = cylinder(BRASS, W * 0.34 + (i - 1) * 0.012, topy + 0.1, -0.03, 0.004, 0.1, { seg: 6, res: 1 }); transform(p, { rotZ: (i - 1) * 9, about: [W * 0.34, topy + 0.05, -0.03] }); }
  const pap = await paintTexture(PALETTE.sand, { seed: 5 });
  return {
    materials: [
      { name: 'Wood', texture: 0 }, { name: 'Band', texture: 1 }, { name: 'Back', texture: 2 }, { name: 'Books', texture: 3 }, { name: 'Labels', texture: 4 },
      { name: 'Steel', color: [0.74, 0.75, 0.77, 1] }, { name: 'Rubber', color: [0.34, 0.33, 0.32, 1] }, { name: 'Leaf', color: [0.58, 0.72, 0.52, 1] },
      { name: 'Fabric', texture: 5 }, { name: 'Brass', color: [0.84, 0.72, 0.46, 1] }, { name: 'Cream', color: [0.95, 0.91, 0.82, 1] },
    ],
    textures: [await woodTexture(look.wood, { size: 256 }), await paintTexture(look.band), pap, await spineAtlas(), await labelAtlas(look.band), await fabricTexture(look.band)],
  };
}
