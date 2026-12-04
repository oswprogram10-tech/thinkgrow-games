import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];

// Both wrappers use the same drawings and oak texture, including both nameboards.
async function bundleTextures() {
  const sign = (expanded) => {
    const ink = expanded ? '#355c7f' : '#386f5e';
    return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
      <rect width="512" height="128" rx="8" fill="${ink}"/>
      <rect x="5" y="5" width="502" height="118" rx="5" fill="none" stroke="#eedaa8" stroke-width="4"/>
      <circle cx="58" cy="64" r="39" fill="#f7f0dc"/>
      <ellipse cx="59" cy="56" rx="16" ry="23" transform="rotate(28 59 56)" fill="none" stroke="${ink}" stroke-width="4"/>
      <path d="M48 77 38 98M46 47l24 13M43 56l24 13M48 65l15-24M56 70l15-24" stroke="${ink}" stroke-width="3"/>
      <circle cx="81" cy="86" r="8" fill="#e2cf69"/>
      <text x="304" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="50" fill="#fff9e9">테니스센터 본관</text>
      <text x="304" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#f4dfad">${expanded ? '클럽하우스 · 코트예약' : '레슨 · 대여 · 코트예약'}</text>
    </svg>`;
  };
  const cells = [
    ['12-3', '#456f61'], ['운영중', '#ac634c'], ['코트 안내', '#456f61'], ['레슨 접수', '#456f61'],
    ['12-7', '#355c7f'], ['운영중', '#ac634c'], ['코트 예약', '#355c7f'], ['분리수거', '#456f61'],
  ].map(([text, color], i) => {
    const x = i % 4 * 64, y = Math.floor(i / 4) * 64;
    return `<rect x="${x + 2}" y="${y + 2}" width="60" height="60" rx="4" fill="#fff9ed" stroke="${color}" stroke-width="3"/>
      <text x="${x + 32}" y="${y + 39}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${text.length > 3 ? 15 : 22}" fill="${color}">${text}</text>`;
  }).join('');
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f6f0df"/>${cells}
    <rect x="3" y="131" width="122" height="122" rx="5" fill="#386f5e"/>
    <text x="64" y="153" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff6dd">코트 안내</text>
    <rect x="29" y="163" width="70" height="72" fill="#89aa85" stroke="#fff6dd" stroke-width="2"/>
    <path d="M29 199h70M36 163v72M92 163v72M36 181h56M36 217h56M64 181v36" fill="none" stroke="#fff6dd" stroke-width="2"/>
    <rect x="131" y="131" width="122" height="122" rx="5" fill="#355c7f"/>
    <text x="192" y="157" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff6dd">테니스 레슨</text>
    <text x="192" y="183" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#fff6dd">주니어 · 성인</text>
    <path d="M146 195h92" stroke="#d8c296" stroke-width="2"/>
    <text x="192" y="218" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#fff6dd">09:00 – 21:00</text>
    <text x="192" y="239" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="#fff6dd">안내데스크 접수</text>
  </svg>`;
  return [
    await drawing(sign(false), 512, 128), await drawing(sign(true), 512, 128),
    await drawing(atlas, 256, 256), await woodTexture('oak', { size: 128, marks: false }),
  ];
}

function materials(expanded) {
  const list = [], M = {};
  const add = (key, material) => { M[key] = list.push({ name: key, ...material }) - 1; };
  const paint = (key, color) => add(key, { color: linear(color) });
  paint('wall', expanded ? mix(P.cream, P.peach, 0.38) : mix(P.cream, P.sand, 0.2));
  paint('entry', expanded ? mix(P.ivory, P.peach, 0.2) : mix(P.ivory, P.butter, 0.14));
  paint('trim', mix(P.ivory, P.butter, 0.12));
  paint('inside', P.ivory);
  paint('base', mix(P.sand, P.warmGrey, 0.3));
  paint('roof', expanded ? mix(P.navy, P.teal, 0.22) : mix(P.teal, P.charcoal, 0.6));
  paint('roofRib', expanded ? mix(P.navy, P.sky, 0.28) : mix(P.teal, P.steel, 0.12));
  paint('gutter', mix(P.charcoal, expanded ? P.navy : P.teal, 0.3));
  // These are the original flat opaque glazing, green canopy, and green door colours.
  add('glass', { color: [0.3467, 0.6240, 0.5583, 1] });
  add('canopy', { color: [0.2831, 0.3663, 0.1812, 1] });
  add('door', { color: [0.1384, 0.2623, 0.2270, 1] });
  add('wood', { texture: 3, color: expanded ? [1, 0.95, 0.9, 1] : [1, 1, 1, 1] });
  paint('metal', mix(P.steel, P.charcoal, 0.22));
  paint('dark', P.charcoal);
  paint('light', P.butter);
  paint('plantPot', expanded ? P.clay : mix(P.clay, P.peach, 0.25));
  paint('leaf', mix(P.sage, P.teal, 0.50));
  paint('leafLight', P.sage);
  paint('flower', expanded ? P.butter : P.blush);
  paint('ball', mix(P.butter, P.sage, 0.16));
  paint('accent', expanded ? P.navy : P.teal);
  add('signA', { texture: 0 });
  add('signB', { texture: 1 });
  add('labels', { texture: 2 });
  return { list, M };
}

function mesh(material, vertices, indices, normals) {
  const part = {
    material, positions: vertices.flat(), normals: normals.flat(), indices,
    uvs: vertices.flatMap(([x, y, z]) => [x + z, y]),
    box: {
      min: [0, 1, 2].map((k) => Math.min(...vertices.map((v) => v[k]))),
      max: [0, 1, 2].map((k) => Math.max(...vertices.map((v) => v[k]))),
    },
  };
  allParts().push(part);
  return part;
}

function quad(material, vertices, normal, reverse = false) {
  return mesh(material, vertices, reverse ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], vertices.map(() => normal));
}

// Original component measurements: the hall roof stops behind the projecting entry.
function dimensions(row, expanded) {
  const cx = expanded ? -0.06 : row.entrance.x;
  const mainW = expanded ? 11.1224 : 10.52;
  const back = expanded ? -5.03345 : -5.0525;
  const front = expanded ? 3.52845 : 3.7775;
  const roofBack = expanded ? -5.18345 : -5.2025;
  const roofFront = expanded ? 3.67845 : 3.9275;
  const entryW = expanded ? 6.67344 : 4.734;
  const entryD = expanded ? 1.5 : 0.95;
  const entryFront = row.entrance.z - 0.2;
  return {
    cx, mainW, back, front, eave: expanded ? 3.98 : 3.53,
    roofBack, roofFront, roofW: mainW + 0.3 - (expanded ? 0.2 : 0),
    entryW, entryD, entryFront, entryBack: entryFront - entryD,
    entryRoofW: entryW + 0.4, entryRoofD: entryD + 0.4,
    entryCZ: entryFront - entryD / 2,
  };
}

function roofShell(M, row, expanded, D) {
  const alongX = expanded, count = expanded ? 12 : 24;
  const half = alongX ? (D.roofFront - D.roofBack) / 2 : D.roofW / 2;
  const center = alongX ? (D.roofFront + D.roofBack) / 2 : D.cx;
  const rise = expanded ? 0.85 : row.h - D.eave;
  const topAt = (q) => D.eave + rise * (expanded ? 1 - Math.abs(q - center) / half : 1 - ((q - center) / half) ** 2);
  const derivative = (q) => expanded ? (q < center ? rise / half : -rise / half) : -2 * rise * (q - center) / half ** 2;
  const place = (q, y, a) => alongX ? [a, y, q] : [q, y, a];
  const a0 = alongX ? D.cx - D.roofW / 2 : D.roofBack;
  const a1 = alongX ? D.cx + D.roofW / 2 : D.roofFront;
  const slab = expanded ? 0.10 : 0.085;

  for (let i = 0; i < count; i++) {
    const q0 = center - half + 2 * half * i / count, q1 = center - half + 2 * half * (i + 1) / count;
    const slope = derivative((q0 + q1) / 2), length = Math.hypot(slope, 1);
    const n = alongX ? [0, 1 / length, -slope / length] : [-slope / length, 1 / length, 0];
    const verts = [place(q0, topAt(q0), a0), place(q0, topAt(q0), a1), place(q1, topAt(q1), a1), place(q1, topAt(q1), a0)];
    quad(M.roof, verts, n, alongX);
    quad(M.roof, verts.map(([x, y, z]) => [x, y - slab, z]), n.map((v) => -v), !alongX);
    for (const [a, end] of [[a0, -1], [a1, 1]]) {
      const side = [place(q0, topAt(q0), a), place(q1, topAt(q1), a), place(q1, topAt(q1) - slab, a), place(q0, topAt(q0) - slab, a)];
      const normal = alongX ? [end, 0, 0] : [0, 0, end];
      quad(M.roof, side, normal, alongX ? end < 0 : end > 0);
    }
  }

  for (const end of [-1, 1]) {
    const q = center + end * half;
    const edge = [place(q, D.eave, a0), place(q, D.eave - slab, a0), place(q, D.eave - slab, a1), place(q, D.eave, a1)];
    quad(M.roof, edge, alongX ? [0, 0, end] : [end, 0, 0], alongX ? end < 0 : end > 0);
  }

  // The original cream arched ends remain on A; B's gable ends face left/right.
  for (const [a, end] of [[a0, -1], [a1, 1]]) {
    for (let i = 0; i < count; i++) {
      const q0 = center - half + 2 * half * i / count, q1 = center - half + 2 * half * (i + 1) / count;
      const vertices = [place(q0, D.eave - slab, a), place(q1, D.eave - slab, a), place(q1, topAt(q1) - slab, a), place(q0, topAt(q0) - slab, a)];
      quad(M.entry, vertices, alongX ? [end, 0, 0] : [0, 0, end], alongX ? end > 0 : end < 0);
    }
  }

  if (expanded) {
    roundedBox(M.roof, D.cx, row.h - 0.0433, center, D.roofW, 0.0866, 0.10, 0.018, { seg: 1, res: 20 });
    for (const z of [D.roofBack, D.roofFront]) {
      box(M.gutter, D.cx, D.eave - 0.055, z, D.roofW, 0.12, 0.09);
    }
  } else {
    for (const s of [-1, 1]) box(M.gutter, D.cx + s * (D.roofW / 2 - 0.045), D.eave - 0.04, (D.roofBack + D.roofFront) / 2, 0.09, 0.09, D.roofFront - D.roofBack);
  }

  // Fine seams lie above the sheet; they do not share the sheet's plane.
  if (expanded) {
    for (const offset of [-3.7, -1.85, 0, 1.85, 3.7]) {
      const x = D.cx + offset;
      for (const end of [-1, 1]) {
        const z = center + end * half;
        const n = [0, 1, end * rise / half], length = Math.hypot(...n);
        quad(M.roofRib, [[x - 0.009, D.eave + 0.006, z], [x + 0.009, D.eave + 0.006, z], [x + 0.009, D.eave + rise + 0.006, center], [x - 0.009, D.eave + rise + 0.006, center]], n.map((v) => v / length), end < 0);
      }
    }
  } else {
    for (const offset of [-4.05, -2.7, -1.35, 1.35, 2.7, 4.05]) {
      const x = D.cx + offset, slope = derivative(x), length = Math.hypot(slope, 1);
      quad(M.roofRib, [[x - 0.009, topAt(x - 0.009) + 0.006, a0 + 0.025], [x - 0.009, topAt(x - 0.009) + 0.006, a1 - 0.025], [x + 0.009, topAt(x + 0.009) + 0.006, a1 - 0.025], [x + 0.009, topAt(x + 0.009) + 0.006, a0 + 0.025]], [-slope / length, 1 / length, 0]);
    }
  }
  return { topAt, derivative, alongX, center };
}

function atlasDecal(M, index, x, y, z, w, h, facing = '+z') {
  const p = decal(M.labels, x, y, z, w, h, facing);
  const u = index % 4 / 4, v = Math.floor(index / 4) / 4;
  p.uvs = [u, v + 0.25, u + 0.25, v + 0.25, u + 0.25, v, u, v];
  return p;
}

function framedWindow(M, x, y, z, w, h, facing) {
  const side = facing === '+x', frame = 0.065;
  const part = (mat, u, v, n, a, b, c) => side
    ? box(mat, x + n, y + v, z - u, c, b, a)
    : box(mat, x + u, y + v, z + n, a, b, c);
  // Separate rails surround the opening instead of a solid backing across the glass.
  for (const s of [-1, 1]) {
    part(M.trim, s * (w / 2 - frame / 2), 0, 0.045, frame, h, 0.13);
    part(M.trim, 0, s * (h / 2 - frame / 2), 0.045, w - frame * 2, frame, 0.13);
  }
  part(M.glass, 0, 0, 0.083, w - frame * 2, h - frame * 2, 0.026);
  part(M.trim, 0, 0, 0.115, 0.035, h - frame * 2, 0.024);
  const halfRail = (w - frame * 2 - 0.035) / 2;
  for (const s of [-1, 1]) part(M.trim, s * (0.035 + halfRail) / 2, -h * 0.04, 0.115, halfRail, 0.035, 0.024);
  part(M.trim, 0, -h / 2 - 0.005, 0.10, w + 0.09, 0.07, 0.19);

  // Reception shelves and ball baskets are physically behind the original opaque panes.
  part(M.wood, 0, -h / 2 + 0.13, -0.22, w * 0.7, 0.055, 0.24);
  part(M.accent, 0, -h / 2 + 0.28, -0.22, w * 0.45, 0.23, 0.19);
  for (const s of [-1, 0, 1]) part(M.ball, s * w * 0.14, -h / 2 + 0.43, -0.22, 0.095, 0.095, 0.095);
}

function mainHall(M, row, expanded, D) {
  const t = 0.16, left = D.cx - D.mainW / 2, right = D.cx + D.mainW / 2;
  const height = D.eave - 0.18;
  box(M.base, D.cx, 0.10, (D.front + D.back) / 2, D.mainW + 0.15, 0.16, D.front - D.back + 0.15);
  box(M.inside, D.cx, 0.16, (D.front + D.back) / 2, D.mainW - 0.2, 0.04, D.front - D.back - 0.2);
  box(M.wall, left + t / 2, 0.18 + height / 2, (D.front + D.back) / 2, t, height, D.front - D.back);
  box(M.wall, D.cx, 0.18 + height / 2, D.back + t / 2, D.mainW - t * 2, height, t);
  box(M.wall, D.cx, 0.18 + height / 2, D.front - t / 2, D.mainW - t * 2, height, t);

  const winW = expanded ? 1.58552 : 1.63110, winH = 0.78;
  const centers = expanded ? [-3.32107, -0.75250, 1.81607] : [-3.28650, -0.63750, 2.01150];
  const wall = (z0, z1, y0, y1) => box(M.wall, right - t / 2, (y0 + y1) / 2, (z0 + z1) / 2, t, y1 - y0, z1 - z0);
  wall(D.back, D.front, 0.18, 2.0);
  wall(D.back, D.front, 2.78, D.eave);
  let cursor = D.back;
  for (const z of centers) {
    wall(cursor, z - winW / 2, 2.0, 2.78);
    framedWindow(M, right, 2.39, z, winW, winH, '+x');
    cursor = z + winW / 2;
  }
  wall(cursor, D.front, 2.0, 2.78);

  // Low plinths belong to the building footprint, not a surrounding paved base.
  for (const x of [left + 0.02, right - 0.02]) box(M.base, x, 0.23, (D.front + D.back) / 2, 0.10, 0.10, D.front - D.back);
  box(M.base, D.cx, 0.23, D.back - 0.025, D.mainW, 0.10, 0.05);

  // The small inner hall door remains a real framed leaf behind the projecting reception.
  box(M.trim, D.cx, 0.94, D.front + 0.035, 0.88, 1.52, 0.08);
  box(M.door, D.cx, 0.90, D.front + 0.082, 0.72, 1.4, 0.035);
  box(M.metal, D.cx + 0.22, 0.88, D.front + 0.115, 0.035, 0.15, 0.045);
}

function entranceBlock(M, row, expanded, D) {
  const ex = row.entrance.x, ez = row.entrance.z;
  const left = ex - D.entryW / 2, right = ex + D.entryW / 2, t = 0.14;
  const doorW = 0.80, doorTop = 1.96;
  const winW = expanded ? 1.66489 : 1.21882, winOffset = expanded ? 2.00204 : 1.42020;
  const windows = [ex - winOffset, ex + winOffset];
  box(M.base, ex, 0.10, D.entryCZ, D.entryW + 0.15, 0.16, D.entryD + 0.15);
  box(M.inside, ex, 0.16, D.entryCZ, D.entryW - 0.2, 0.04, D.entryD - 0.1);
  for (const x of [left + t / 2, right - t / 2]) box(M.entry, x, 1.23, D.entryCZ, t, 2.1, D.entryD);
  const openings = [
    { l: windows[0] - winW / 2, r: windows[0] + winW / 2, low: 0.55, high: 1.78 },
    { l: ex - doorW / 2 - 0.06, r: ex + doorW / 2 + 0.06, low: 0.18, high: doorTop },
    { l: windows[1] - winW / 2, r: windows[1] + winW / 2, low: 0.55, high: 1.78 },
  ];
  for (const [y0, y1] of [[0.18, 0.55], [0.55, 1.78], [1.78, doorTop], [doorTop, 2.28]]) {
    let cursor = left + t;
    for (const o of openings.filter((o) => o.low < y1 && o.high > y0)) {
      if (o.l > cursor) box(M.entry, (cursor + o.l) / 2, (y0 + y1) / 2, D.entryFront - t / 2, o.l - cursor, y1 - y0, t);
      cursor = o.r;
    }
    if (cursor < right - t) box(M.entry, (cursor + right - t) / 2, (y0 + y1) / 2, D.entryFront - t / 2, right - t - cursor, y1 - y0, t);
  }
  for (const x of windows) framedWindow(M, x, 1.165, D.entryFront, winW, 1.23, '+z');

  // The dark green leaf faces +z at the exact catalog entrance, with attached jambs.
  const jambD = ez - D.entryFront + 0.03;
  for (const s of [-1, 1]) box(M.trim, ex + s * 0.445, 1.07, D.entryFront + jambD / 2 - 0.01, 0.09, 1.78, jambD);
  box(M.trim, ex, 1.985, D.entryFront + jambD / 2 - 0.01, 0.98, 0.08, jambD);
  box(M.door, ex, 1.055, ez - 0.035, doorW, 1.75, 0.07);
  box(M.glass, ex, 1.43, ez + 0.014, 0.56, 0.64, 0.018);
  box(M.trim, ex, 1.43, ez + 0.033, 0.035, 0.68, 0.02);
  for (const s of [-1, 1]) box(M.trim, ex + s * 0.15875, 1.43, ez + 0.033, 0.2825, 0.035, 0.02);
  box(M.wood, ex, 0.35, ez + 0.008, 0.64, 0.22, 0.016);
  for (const y of [0.97, 1.13]) box(M.metal, ex + 0.28, y, ez + 0.025, 0.045, 0.035, 0.05);
  box(M.metal, ex + 0.28, 1.05, ez + 0.052, 0.035, 0.20, 0.035);
  box(M.metal, ex + 0.24, 1.05, ez + 0.069, 0.11, 0.035, 0.035);
  box(M.base, ex, 0.04, ez + 0.10, 0.98, 0.08, 0.28);
  box(M.trim, ex, 0.10, ez - 0.02, 0.98, 0.08, 0.28);

  // Original flat roof, four cream parapets, and full-width green canopy. No posts.
  box(M.roof, ex, 2.345, D.entryCZ, D.entryRoofW, 0.13, D.entryRoofD);
  for (const s of [-1, 1]) {
    box(M.entry, ex + s * D.entryRoofW / 2, 2.42, D.entryCZ, 0.10, 0.28, D.entryRoofD);
    box(M.entry, ex, 2.42, D.entryCZ + s * D.entryRoofD / 2, D.entryRoofW, 0.28, 0.10);
  }
  box(M.canopy, ex, 2.115, ez + 0.10, D.entryW + 0.25, 0.13, 0.70);
  for (const x of windows) {
    box(M.dark, x, 2.041, ez + 0.05, 0.45, 0.018, 0.12);
    box(M.light, x, 2.027, ez + 0.05, 0.38, 0.012, 0.075);
  }

  const signW = expanded ? 4.35 : 3.55, signY = 2.79;
  box(M.trim, ex, signY, ez - 0.082, signW + 0.10, 0.60, 0.09);
  decal(expanded ? M.signB : M.signA, ex, signY, ez - 0.031, signW, 0.50, '+z');
  const numberX = right - 0.24;
  box(M.trim, numberX, 1.89, D.entryFront + 0.035, 0.36, 0.18, 0.07);
  atlasDecal(M, expanded ? 4 : 0, numberX, 1.89, D.entryFront + 0.077, 0.30, 0.14);
  const lampX = ex + 0.64;
  box(M.dark, lampX, 1.84, D.entryFront + 0.045, 0.06, 0.19, 0.09);
  box(M.light, lampX, 1.85, D.entryFront + 0.125, 0.14, 0.14, 0.10);
  box(M.dark, lampX, 1.94, D.entryFront + 0.125, 0.18, 0.045, 0.14);
  atlasDecal(M, expanded ? 5 : 1, ex - 0.64, 1.39, D.entryFront + 0.006, 0.22, 0.19);
  return { left, right };
}

function services(M, row, expanded, D) {
  const right = D.cx + D.mainW / 2, left = D.cx - D.mainW / 2;
  for (const x of [left + 0.07, right - 0.07]) {
    cylinder(M.gutter, x, (D.eave + 0.17) / 2, D.front + 0.04, 0.032, D.eave - 0.33, { seg: 8, res: 10 });
    for (const y of [0.52, 2.45]) box(M.gutter, x, y, D.front + 0.021, 0.09, 0.035, 0.045);
    box(M.gutter, x, D.eave - 0.08, D.front + 0.09, 0.064, 0.064, 0.18);
    if (!expanded) {
      const sign = x < D.cx ? -1 : 1, gutterX = D.cx + sign * (D.roofW / 2 - 0.045);
      box(M.gutter, (x + gutterX) / 2, D.eave - 0.08, D.roofFront - 0.04, Math.abs(gutterX - x) + 0.064, 0.064, 0.064);
    }
  }
  const acX = right - 0.73, acY = 2.45;
  box(M.trim, acX, acY, D.front + 0.145, 0.82, 0.51, 0.29);
  cylinder(M.dark, acX - 0.14, acY, D.front + 0.300, 0.17, 0.018, { axis: 'z', seg: 12, res: 1 });
  cylinder(M.metal, acX - 0.14, acY, D.front + 0.313, 0.137, 0.012, { axis: 'z', seg: 12, res: 1 });
  for (const angle of [0, 60, 120]) {
    const spoke = box(M.gutter, acX - 0.14, acY, D.front + 0.324, 0.25, 0.018, 0.01);
    transform(spoke, { rotZ: angle, about: [acX - 0.14, acY, D.front + 0.324] });
  }
  for (let i = -2; i <= 2; i++) box(M.dark, acX + 0.24, acY + i * 0.073, D.front + 0.298, 0.19, 0.020, 0.015);
  for (const s of [-1, 1]) box(M.metal, acX + s * 0.27, acY - 0.29, D.front + 0.14, 0.055, 0.07, 0.29);
  box(M.trim, D.cx, 2.42, D.back - 0.018, 0.72, 0.34, 0.036);
  for (let i = -2; i <= 2; i++) box(M.gutter, D.cx, 2.42 + i * 0.05, D.back - 0.044, 0.59, 0.018, 0.018);
}

function plant(M, x, z, expanded) {
  cylinder(M.plantPot, x, 0.145, z, 0.155, 0.29, { seg: 8, res: 1 });
  cylinder(M.trim, x, 0.275, z, 0.17, 0.04, { seg: 8, res: 1 });
  cylinder(M.dark, x, 0.297, z, 0.132, 0.008, { seg: 8, res: 1 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, dx = Math.cos(a) * 0.065, dz = Math.sin(a) * 0.065;
    const leaf = roundedBox(i % 2 ? M.leafLight : M.leaf, x + dx, 0.43, z + dz, 0.11, 0.30, 0.10, 0.025, { seg: 1, res: 1 });
    transform(leaf, { rotZ: -dx * 200, about: [x + dx, 0.31, z + dz] });
  }
  if (expanded) cylinder(M.flower, x, 0.64, z, 0.052, 0.04, { seg: 8, res: 1 });
}

function racket(M, x, y, z, accent) {
  const segments = 12, rx = 0.125, ry = 0.175, rim = 0.015, depth = 0.018;
  for (let i = 0; i < segments; i++) {
    const a = i * Math.PI * 2 / segments, b = (i + 1) * Math.PI * 2 / segments;
    const point = (angle, inner, front) => [x + Math.cos(angle) * (rx - inner * rim), y + Math.sin(angle) * (ry - inner * rim), z + front * depth / 2];
    for (const front of [-1, 1]) quad(accent, [point(a, 0, front), point(b, 0, front), point(b, 1, front), point(a, 1, front)], [0, 0, front], front < 0);
    quad(accent, [point(a, 0, -1), point(b, 0, -1), point(b, 0, 1), point(a, 0, 1)], [Math.cos((a + b) / 2), Math.sin((a + b) / 2), 0]);
    quad(accent, [point(a, 1, 1), point(b, 1, 1), point(b, 1, -1), point(a, 1, -1)], [-Math.cos((a + b) / 2), -Math.sin((a + b) / 2), 0]);
  }
  for (const offset of [-0.055, 0, 0.055]) {
    box(M.trim, x + offset, y, z, 0.006, 0.263, 0.005);
    box(M.trim, x, y + offset * 1.5, z + 0.005, 0.19, 0.006, 0.005);
  }
  box(accent, x, y - ry - 0.10, z, 0.028, 0.23, 0.025);
  box(M.wood, x, y - ry - 0.19, z + 0.001, 0.038, 0.12, 0.03);
}

function tennisRack(M, expanded, D, entry) {
  const x = entry.right + 0.58, z = D.front + 0.22;
  // A low ball basket stands on its feet, with rackets hung from an attached wall rail.
  for (const s of [-1, 1]) box(M.metal, x + s * 0.23, 0.22, z, 0.045, 0.44, 0.30);
  box(M.accent, x, 0.28, z, 0.57, 0.055, 0.34);
  for (const side of [-1, 1]) {
    box(M.accent, x + side * 0.265, 0.405, z, 0.04, 0.22, 0.34);
    box(M.accent, x, 0.515, z + side * 0.16, 0.57, 0.04, 0.025);
    box(M.accent, x, 0.34, z + side * 0.16, 0.57, 0.025, 0.025);
  }
  for (const dx of [-0.17, 0, 0.17]) {
    box(M.accent, x + dx, 0.43, z + 0.16, 0.018, 0.17, 0.025);
    cylinder(M.ball, x + dx, 0.505, z - 0.015, 0.069, 0.095, { seg: 8, res: 1 });
  }
  box(M.wood, x, 1.28, D.front + 0.035, 0.66, 0.09, 0.07);
  for (const s of [-1, 1]) {
    box(M.metal, x + s * 0.16, 1.25, D.front + 0.10, 0.025, 0.05, 0.13);
    racket(M, x + s * 0.16, 1.11, D.front + 0.16, s > 0 && expanded ? M.wood : M.accent);
  }
}

function streetDetails(M, row, expanded, D, entry) {
  const ez = row.entrance.z, right = D.cx + D.mainW / 2;
  plant(M, entry.left - 0.25, ez + 0.02, expanded);
  plant(M, entry.right + 0.27, ez + 0.02, expanded);

  // The bench is outside the hall, on the exposed right entrance shoulder.
  const bx = expanded ? 3.72 : 3.80, bz = D.front + 0.41;
  for (const s of [-1, 1]) {
    box(M.metal, bx + s * 0.54, 0.22, bz, 0.07, 0.44, 0.34);
    box(M.metal, bx + s * 0.54, 0.62, bz - 0.15, 0.055, 0.52, 0.055);
  }
  for (let i = -1; i <= 1; i++) box(M.wood, bx, 0.46, bz + i * 0.13, 1.46, 0.06, 0.115);
  for (let i = 0; i < 2; i++) box(M.wood, bx, 0.64 + i * 0.14, bz - 0.17, 1.46, 0.11, 0.055);

  const binX = right - 0.35, binZ = ez + 0.05;
  roundedBox(M.accent, binX, 0.29, binZ, 0.36, 0.58, 0.36, 0.035, { seg: 1, res: 1 });
  box(M.trim, binX, 0.60, binZ, 0.39, 0.055, 0.39);
  box(M.dark, binX, 0.44, binZ + 0.189, 0.22, 0.065, 0.018);
  atlasDecal(M, 7, binX, 0.28, binZ + 0.197, 0.25, 0.17);

  const infoX = entry.right + 0.80, infoZ = ez + 0.01;
  for (const s of [-1, 1]) {
    for (const lean of [-1, 1]) {
      const leg = box(M.wood, infoX + s * 0.25, 0.47, infoZ, 0.045, 0.94, 0.06);
      transform(leg, { rotX: lean * 10, about: [infoX, 0.47, infoZ] });
      box(M.metal, infoX + s * 0.25, 0.015, infoZ - lean * 0.082, 0.07, 0.03, 0.12);
    }
  }
  box(M.wood, infoX, 0.85, infoZ, 0.56, 0.045, 0.20);
  box(M.trim, infoX, 0.70, infoZ + 0.045, 0.60, 0.73, 0.06);
  const poster = decal(M.labels, infoX, 0.70, infoZ + 0.082, 0.52, 0.65, '+z');
  const u = expanded ? 0.5 : 0;
  poster.uvs = [u, 1, u + 0.5, 1, u + 0.5, 0.5, u, 0.5];
  tennisRack(M, expanded, D, entry);
}

function rooftopDetails(M, row, expanded, D, roof) {
  if (expanded) {
    // Retain the original pale roof hatch and its louvred face, at its measured position.
    const x = -3.61917, z = -2.63612, y = roof.topAt(z);
    const angle = Math.atan(roof.derivative(z)) * 180 / Math.PI;
    const hatch = box(M.trim, 0, 0.045, 0, 0.90, 0.09, 0.585);
    transform(hatch, { rotX: -angle, move: [x, y + 0.005, z] });
    const lid = box(M.entry, 0, 0.099, 0, 0.72, 0.018, 0.43);
    transform(lid, { rotX: -angle, move: [x, y + 0.005, z] });
    // A smaller front-slope access cover accompanies the original rear hatch.
    const frontZ = 2 * roof.center - z, frontY = roof.topAt(frontZ);
    const frontAngle = -Math.atan(roof.derivative(frontZ)) * 180 / Math.PI;
    const frontHatch = box(M.trim, 0, 0.035, 0, 0.68, 0.07, 0.45);
    transform(frontHatch, { rotX: frontAngle, move: [x, frontY + 0.005, frontZ] });
    for (let i = -1; i <= 1; i++) {
      const louvre = box(M.gutter, 0, 0.076, i * 0.09, 0.49, 0.012, 0.025);
      transform(louvre, { rotX: frontAngle, move: [x, frontY + 0.005, frontZ] });
    }
  }
  const x = expanded ? 3.80 : 3.85, z = -3.50;
  const q = roof.alongX ? z : x, y = roof.topAt(q);
  const slope = roof.derivative(q), angle = Math.atan(slope) * 180 / Math.PI;
  const stem = cylinder(M.gutter, 0, 0.105, 0, 0.105, 0.21, { seg: 8, res: 1 });
  const cap = box(M.roof, 0, 0.205, 0, 0.29, 0.055, 0.29);
  for (const part of [stem, cap]) transform(part, { ...(roof.alongX ? { rotX: -angle } : { rotZ: angle }), move: [x, y + 0.003, z] });
}

export default async function make(row) {
  const expanded = /(?:^|\s)B\s*·/.test(row.name || '') || /-b-v1$/.test(row.short || '');
  const { list, M } = materials(expanded), D = dimensions(row, expanded);
  mainHall(M, row, expanded, D);
  const entry = entranceBlock(M, row, expanded, D);
  const roof = roofShell(M, row, expanded, D);
  services(M, row, expanded, D);
  streetDetails(M, row, expanded, D, entry);
  rooftopDetails(M, row, expanded, D, roof);

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`bld137 point budget exceeded: ${points}`);
  return { materials: list, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
