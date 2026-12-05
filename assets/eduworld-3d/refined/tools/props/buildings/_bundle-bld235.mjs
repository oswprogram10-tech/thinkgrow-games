import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, roofTexture, brickTexture, tileTexture } from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);

// Four little shop signs share the same two bundle atlases and material palette.
let artPromise;
function bundleArt() {
  return artPromise ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect width="256" height="128" fill="#426e50"/><rect x="5" y="5" width="246" height="118" rx="8" fill="none" stroke="#f0d88f" stroke-width="5"/><circle cx="34" cy="64" r="20" fill="#d9583c" stroke="#fff0c8" stroke-width="4"/><circle cx="34" cy="64" r="9" fill="#fff0c8"/><text x="150" y="67" font-size="42" font-weight="bold" fill="#fff4d4">다트장</text><text x="150" y="101" font-size="19" fill="#f3d68b">오늘도 한판!</text>
        <rect x="256" width="256" height="128" fill="#315f55"/><rect x="261" y="5" width="246" height="118" rx="8" fill="none" stroke="#e9c77c" stroke-width="5"/><circle cx="290" cy="64" r="20" fill="#d9583c" stroke="#fff0c8" stroke-width="4"/><circle cx="290" cy="64" r="9" fill="#fff0c8"/><text x="410" y="67" font-size="42" font-weight="bold" fill="#fff4d4">다트장</text><text x="410" y="101" font-size="19" fill="#f3d68b">친구와 즐기는 한판</text>
        <rect y="128" width="256" height="128" fill="#34596c"/><rect x="5" y="133" width="246" height="118" rx="8" fill="none" stroke="#f1d58d" stroke-width="5"/><path d="M21 223L49 166L77 223Z" fill="#dc7650" stroke="#fff2d2" stroke-width="4"/><text x="164" y="190" font-size="34" font-weight="bold" fill="#fff4d4">보드게임</text><text x="164" y="225" font-size="20" fill="#f4d48b">함께 놀아요</text>
        <rect x="256" y="128" width="256" height="128" fill="#754c42"/><rect x="261" y="133" width="246" height="118" rx="8" fill="none" stroke="#f0d08b" stroke-width="5"/><path d="M277 222V163H315V222M285 176H307M285 188H307M285 200H307" fill="#edc26e" stroke="#fff2d2" stroke-width="3"/><text x="414" y="190" font-size="36" font-weight="bold" fill="#fff4d4">만화카페</text><text x="414" y="225" font-size="20" fill="#f5d68d">만화와 쉼</text>
      </g></svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f4ead4"/>
      <g font-family="WenQuanYi Zen Hei" font-size="27" text-anchor="middle" fill="#fff5da">
        <rect x="3" y="3" width="122" height="58" rx="6" fill="#315f55"/><text x="64" y="42">영업중</text>
        <rect x="131" y="3" width="122" height="58" rx="6" fill="#354b65"/><text x="192" y="42">12-3</text>
        <rect x="3" y="67" width="122" height="58" rx="6" fill="#426e50"/><text x="64" y="106">다트 대여</text>
        <rect x="131" y="67" width="122" height="58" rx="6" fill="#754c42"/><text x="192" y="106">신작 입고</text>
      </g>
      <path d="M14 151H242M14 174H242M14 197H242M14 220H242M14 243H242" stroke="#b8a57b" stroke-width="4"/>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 235, marks: false }),
    roofTexture([67, 84, 89], { size: 128, rows: 5, seed: 235 }),
    brickTexture([169, 116, 66], { size: 128, rows: 6, seed: 235 }),
    tileTexture([221, 211, 186], { size: 128, count: 4, grout: [190, 178, 151], seed: 235 }),
  ]);
}

function face(material, vertices, uv = 1) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  const cross = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...cross) || 1, n = cross.map(q => q / len);
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const positions = vertices.flat();
  allParts().push({ material, positions, normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[axes[0]] / uv, p[axes[1]] / uv]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 512, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function wallWithHoles(mat, axis, fixed, lo, hi, y0, y1, holes, thickness = .16) {
  const cuts = [...new Set([y0, y1, ...holes.flatMap(h => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const ya = cuts[i - 1], yb = cuts[i], mid = (ya + yb) / 2;
    if (yb - ya < .002 || ya < y0 - .001 || yb > y1 + .001) continue;
    const active = holes.filter(h => h.y0 < mid && h.y1 > mid).sort((a, b) => a.lo - b.lo);
    let cursor = lo;
    for (const hole of [...active, { lo: hi, hi }]) {
      if (hole.lo > cursor + .002) {
        const start = Math.max(cursor, lo), end = Math.min(hole.lo, hi);
        if (end > start + .002) {
          const span = end - start, center = (start + end) / 2;
          if (axis === 'z') box(mat, center, (ya + yb) / 2, fixed, span, yb - ya, thickness);
          else box(mat, fixed, (ya + yb) / 2, center, thickness, yb - ya, span);
        }
      }
      cursor = Math.max(cursor, hole.hi);
      if (cursor >= hi) break;
    }
  }
}

function geometry(row) {
  const B = /-b-v1$/.test(row.short), short = row.short || '';
  const type = short.includes('04-') ? 'board' : short.includes('05-') ? 'comic' : 'dart';
  const cx = B ? -.1375 : 0, cz = B ? -.5375 : -.315;
  const bw = row.w - (B ? .775 : .5), bd = row.d - (B ? 1.575 : 1.13);
  const left = cx - bw / 2, right = cx + bw / 2, front = cz + bd / 2, back = cz - bd / 2;
  const eave = B ? 3.88 : 3.50;
  const entrance = row.entrance || { x: cx, z: row.d / 2 - .25, nx: 0, nz: 1 };
  const doorW = .84, doorLo = entrance.x - doorW / 2, doorHi = entrance.x + doorW / 2;
  const sideL = doorLo - left - .3, sideR = right - doorHi - .3;
  const windows = [];
  for (const [side, span] of [['left', sideL], ['right', sideR]]) {
    if (span < .74) continue;
    const w = Math.min(1.38, span - .08), x = side === 'left' ? (left + doorLo - .3) / 2 : (doorHi + .3 + right) / 2;
    windows.push({ x, y: 1.36, z: front, w, h: 1.18, side: false });
  }
  const sideWindows = [-.31, .02, .34].map(t => ({ x: right, y: 1.58, z: cz + t * bd, w: .78, h: .96, side: true }));
  return { row, B, type, cx, cz, bw, bd, left, right, front, back, eave, entrance, doorW, doorLo, doorHi, windows, sideWindows };
}

function createMaterials(g) {
  const { B, type } = g;
  const wallColors = {
    dart: B ? [177, 111, 38] : [192, 135, 48],
    board: [183, 128, 48], comic: [176, 113, 43],
  };
  const canopyColors = { dart: B ? [74, 116, 70] : [105, 133, 73], board: [55, 104, 93], comic: [109, 87, 75] };
  const doorColors = { dart: B ? [52, 91, 68] : [43, 94, 74], board: [61, 65, 104], comic: [100, 54, 64] };
  const mats = [
    { name: 'Saturated warm ochre shop walls', color: rgba(wallColors[type]) },
    { name: 'Cream rendered window surrounds', color: rgba([244, 225, 177]) },
    { name: 'Warm brick plinth band', texture: 4 },
    { name: 'Dark slate roof tiles', texture: 3 },
    { name: 'Slate roof edges and gutter', color: [.155, .205, .22, 1] },
    { name: 'Neighbourhood awning', color: rgba(canopyColors[type]) },
    { name: 'Ivory awning stripes and lettering', color: rgba([250, 226, 174]) },
    { name: 'Flat translucent mint shop glass', color: [.347, .624, .558, .48], alpha: 'blend' },
    { name: 'Warm interior light', color: rgba([250, 230, 182]) },
    { name: 'Saturated dark shop door', color: rgba(doorColors[type]) },
    { name: 'Oak shelves and street furniture', texture: 2 },
    { name: 'Brass handles and fittings', color: [.68, .45, .16, 1] },
    { name: 'Original turquoise bollards', color: [.22, .59, .55, 1] },
    { name: 'Matte condenser and duct steel', color: [.32, .37, .39, 1] },
    { name: 'Deep shadow details', color: [.12, .16, .17, 1] },
    { name: 'Door lantern and warm glow', color: rgba([250, 215, 121]) },
    { name: 'Korean shop sign atlas', texture: 0 },
    { name: 'Small street labels atlas', texture: 1 },
    { name: 'Sage leaves and planters', color: rgba([135, 174, 99]) },
    { name: 'Terracotta pots and accents', color: rgba([184, 101, 64]) },
    { name: 'Ceramic threshold tile', texture: 5 },
    { name: 'Game boxes and comic spines', color: rgba([226, 162, 74]) },
    { name: 'Indigo and teal products', color: rgba([87, 143, 158]) },
    { name: 'Coral display products', color: rgba([209, 105, 78]) },
    { name: 'Cream display products', color: rgba([244, 221, 167]) },
    { name: 'Dartboard dark ring', color: [.16, .22, .22, 1] },
    { name: 'Dartboard red and gold', color: [.78, .22, .13, 1] },
    { name: 'Ceramic floor tile', texture: 5 },
  ];
  return mats;
}

function buildRoof(g, M) {
  const { row, B, cx, cz, eave, front, back } = g;
  if (!B) {
    const H = row.h, halfW = row.w / 2, halfD = row.d / 2;
    box(M.roof, 0, H - .185, 0, row.w - .16, .15, row.d - .16);
    // The original A roof is flat with a pale raised edge; the edge dimensions meet the catalog envelope exactly.
    for (const s of [-1, 1]) {
      box(M.trim, s * (halfW - .055), H - .075, 0, .11, .15, row.d);
      box(M.trim, 0, H - .075, s * (halfD - .055), row.w, .15, .11);
    }
    // Low roof vents are kept beneath the parapet top.
    for (const x of [-.8, .8]) {
      box(M.steel, x, H - .105, cz - .72, .42, .07, .34);
      for (let i = 0; i < 3; i++) box(M.trim, x - .13 + i * .13, H - .066, cz - .72, .025, .01, .26);
    }
    return;
  }

  // A shallow asymmetric gable: the ridge and both roof slopes retain the source's rearward ridge position.
  const halfW = row.w / 2, halfD = row.d / 2, zF = halfD - .02, zB = -halfD + .02;
  const ridgeZ = -.752, peak = row.h, e = 3.87;
  face(M.roof, [[-halfW, e, zF], [halfW, e, zF], [halfW, peak, ridgeZ], [-halfW, peak, ridgeZ]], 1.4);
  face(M.roof, [[halfW, e, zB], [-halfW, e, zB], [-halfW, peak, ridgeZ], [halfW, peak, ridgeZ]], 1.4);
  for (const x of [-halfW, halfW]) face(M.wall, [[x, e, zB], [x, e, zF], [x, peak, ridgeZ]]);
  // Narrow slate fascia follows the original eaves; the ridge cap finishes at, never above, catalog height.
  box(M.roofEdge, 0, e - .035, zF, row.w, .07, .04);
  box(M.roofEdge, 0, e - .035, zB, row.w, .07, .04);
  box(M.roofEdge, 0, peak - .022, ridgeZ, row.w, .044, .055);

  const roofY = z => e + (peak - e) * (1 - Math.abs(z - ridgeZ) / Math.max(zF - ridgeZ, ridgeZ - zB));
  const ux = cx + .9, uz = back + .95, uy = roofY(uz);
  // Low, wide service box rests on the rear roof slope, as in the source model.
  box(M.trim, ux, uy + .055, uz, .66, .11, .44);
  box(M.steel, ux, uy + .14, uz, .56, .12, .36);
  for (let i = 0; i < 4; i++) box(M.roofEdge, ux - .19 + i * .125, uy + .203, uz, .025, .012, .3);
}

function plinthAndShell(g, M) {
  const { cx, cz, bw, bd, left, right, front, back, eave, entrance, doorLo, doorHi, windows, sideWindows } = g;
  const floorY = .13;
  box(M.floor, cx, floorY, cz, bw - .12, .26, bd - .12);
  // A narrow masonry skirt, not an added ground plate.
  for (const z of [front - .035, back + .035]) box(M.brick, cx, .22, z, bw + .1, .2, .12);
  for (const x of [left + .035, right - .035]) box(M.brick, x, .22, cz, .12, .2, bd - .04);

  const frontHoles = [
    ...windows.map(w => ({ lo: w.x - w.w / 2, hi: w.x + w.w / 2, y0: w.y - w.h / 2, y1: w.y + w.h / 2 })),
    { lo: doorLo, hi: doorHi, y0: .18, y1: 2.18 },
  ];
  const sideHoles = sideWindows.map(w => ({ lo: w.z - w.w / 2, hi: w.z + w.w / 2, y0: w.y - w.h / 2, y1: w.y + w.h / 2 }));
  wallWithHoles(M.wall, 'z', front - .08, left, right, .18, eave, frontHoles);
  wallWithHoles(M.wall, 'z', back + .08, left, right, .18, eave, []);
  wallWithHoles(M.wall, 'x', right - .08, back, front, .18, eave, sideHoles);
  wallWithHoles(M.wall, 'x', left + .08, back, front, .18, eave, []);

  // Inner reveal is a warm pale plaster edge around each opening.
  for (const w of windows) {
    const z = front - .01;
    for (const s of [-1, 1]) box(M.trim, w.x + s * w.w / 2, w.y, z, .075, w.h, .12);
    for (const s of [-1, 1]) box(M.trim, w.x, w.y + s * w.h / 2, z, w.w, .075, .12);
  }
}

function windowFront(g, M, w, index) {
  const { front, type } = g, paneZ = front + .014, railZ = front + .075;
  box(M.glass, w.x, w.y, paneZ, w.w - .14, w.h - .14, .022);
  for (const s of [-1, 1]) box(M.trim, w.x + s * (w.w / 2 - .035), w.y, railZ, .07, w.h, .105);
  for (const s of [-1, 1]) box(M.trim, w.x, w.y + s * (w.h / 2 - .035), railZ, w.w, .07, .105);
  box(M.trim, w.x, w.y, railZ + .012, .035, w.h - .14, .025);
  box(M.trim, w.x, w.y - .02, railZ + .013, w.w - .14, .035, .025);
  box(M.trim, w.x, w.y - w.h / 2 - .085, front + .11, w.w + .16, .075, .23);

  // Shelves and goods are physically behind the single translucent pane.
  const innerZ = front - .25;
  box(M.wood, w.x, .93, innerZ, w.w - .22, .055, .28);
  box(M.wood, w.x, 1.59, innerZ, w.w - .22, .055, .28);
  const n = Math.max(3, Math.floor(w.w / .28));
  for (let i = 0; i < n; i++) {
    const x = w.x - (n - 1) * .13 + i * .26;
    if (type === 'dart' && index === 0 && i === Math.floor(n / 2)) {
      cylinder(M.dark, x, 1.33, innerZ - .16, .22, .045, { axis: 'z', seg: 12, res: 10 });
      cylinder(M.darts, x, 1.33, innerZ - .188, .16, .018, { axis: 'z', seg: 12, res: 10 });
      cylinder(M.creamProducts, x, 1.33, innerZ - .202, .06, .015, { axis: 'z', seg: 10, res: 10 });
      for (let k = 0; k < 3; k++) {
        const d = box(M.brass, x + (k - 1) * .07, 1.35 + (k % 2) * .05, innerZ - .22, .012, .20, .012);
        transform(d, { rotZ: (k - 1) * 23, about: [x + (k - 1) * .07, 1.35 + (k % 2) * .05, innerZ - .22] });
      }
    } else if (type === 'comic') {
      const bh = .32 + (i % 2) * .09;
      box([M.products, M.coral, M.creamProducts, M.indigo][i % 4], x, 1.12 + bh / 2, innerZ, .105, bh, .16);
      box(M.trim, x, 1.12 + bh / 2, innerZ + .085, .072, .035, .012);
      box([M.indigo, M.products, M.coral][i % 3], x, 1.63, innerZ, .12, .29, .16);
    } else {
      box([M.products, M.indigo, M.coral, M.creamProducts][(i + index) % 4], x, 1.18, innerZ, .20, .39, .18);
      box(M.trim, x, 1.18, innerZ + .097, .13, .035, .012);
      box([M.coral, M.creamProducts, M.products][i % 3], x, 1.78, innerZ, .19, .31, .17);
      box(M.brass, x, 1.79, innerZ + .09, .10, .02, .012);
    }
  }
}

function windowSide(g, M, w, index) {
  const x = w.x + .014, frameX = w.x + .075, innerX = g.right - .26;
  box(M.glass, x, w.y, w.z, .022, w.h - .14, w.w - .14);
  for (const s of [-1, 1]) box(M.trim, frameX, w.y, w.z + s * (w.w / 2 - .035), .105, w.h, .07);
  for (const s of [-1, 1]) box(M.trim, frameX, w.y + s * (w.h / 2 - .035), w.z, .105, .07, w.w);
  box(M.trim, frameX + .012, w.y, w.z, .025, w.h - .14, .035);
  box(M.trim, w.x + .11, w.y - w.h / 2 - .075, w.z, .22, .07, w.w + .12);
  // A folded curtain and a small interior plant make the side panes read as lived-in rooms.
  box(index % 2 ? M.sage : M.coral, innerX, w.y, w.z - w.w * .28, .025, w.h - .22, .14);
  box(M.wood, innerX, w.y - .22, w.z, .18, .045, w.w - .2);
}

function entrance(g, M) {
  const { front, entrance: e, doorW } = g;
  const h = 1.98, leafY = .18 + h / 2, doorZ = e.z - .035;
  // Alcove returns connect the catalog entrance point to the original recessed facade.
  const reach = e.z - front;
  if (reach > .08) {
    for (const s of [-1, 1]) box(M.wall, e.x + s * (doorW / 2 + .045), 1.12, front + reach / 2, .09, 2.0, reach);
    box(M.trim, e.x, 2.17, front + reach / 2, doorW + .17, .09, reach + .1);
  }
  box(M.door, e.x, leafY, doorZ, doorW, h, .07);
  for (const s of [-1, 1]) box(M.trim, e.x + s * (doorW / 2 + .06), 1.11, e.z + .022, .09, 2.18, .13);
  box(M.trim, e.x, 2.22, e.z + .022, doorW + .21, .1, .13);
  // Two inset panes are offset from the leaf face, with a strong dark stile and brass hardware.
  for (const s of [-1, 1]) {
    box(M.glass, e.x + s * .205, 1.66, e.z + .003, .18, .48, .018);
    box(M.brass, e.x + s * .205, 1.66, e.z + .018, .018, .48, .018);
  }
  cylinder(M.brass, e.x + .27, 1.0, e.z + .055, .035, .028, { axis: 'z', seg: 8, res: 8 });
  box(M.brass, e.x + .25, .97, e.z + .063, .12, .026, .025);
  box(M.tile, e.x, .055, e.z + .18, 1.06, .11, .36);
  box(M.trim, e.x, .12, e.z + .045, .96, .06, .20);
  box(M.dark, e.x, .145, e.z + .16, .62, .015, .13);

  // A warm wall lantern, number plate, and compact 영업중 label sit beside the frame.
  const signX = e.x + .66, wallZ = front + .025;
  box(M.dark, signX, 1.94, wallZ, .19, .27, .12);
  box(M.lamp, signX, 1.93, wallZ + .075, .12, .17, .035);
  box(M.trim, signX, 2.09, wallZ, .23, .045, .16);
  box(M.trim, e.x - .66, 1.67, wallZ + .014, .45, .25, .045);
  atlas(M.labels, e.x - .66, 1.67, wallZ + .04, .41, .20, '+z', [131, 3, 122, 58], 256, 256);
  atlas(M.labels, signX, 1.58, e.z + .013, .35, .14, '+z', [3, 67, 122, 58], 256, 256);
}

function signAndCanopy(g, M) {
  const { B, cx, front, bw, entrance: e, row, type } = g;
  const depth = B ? 1.28 : .88, cy = B ? 2.42 : 2.20;
  const cz = front + (e.z - front) * .56, width = Math.min(bw + .34, row.w - .18);
  const edge = cz + depth / 2;
  box(M.canopy, cx, cy, cz, width, .15, depth);
  // A full-width green/earthy awning keeps the source's broad entrance canopy and crisp striped valance.
  box(M.canopy, cx, cy - .095, edge - .014, width, .10, .055);
  const n = Math.ceil(width / .55);
  for (let i = 0; i < n; i += 2) {
    const x = cx - width / 2 + (i + .5) * width / n;
    box(M.awningStripe, x, cy - .095, edge + .018, width / n, .075, .012);
  }

  // Sign panel is mounted on the wall above the canopy, with a front face kept off the board plane.
  const sw = type === 'dart' ? 2.10 : 2.38, sh = .49, sy = cy + .52, sz = front + .032;
  box(M.trim, cx, sy, sz, sw + .12, sh + .12, .10);
  box(M.dark, cx, sy, sz + .057, sw, sh, .025);
  const cell = type === 'dart' ? (B ? [256, 0, 256, 128] : [0, 0, 256, 128]) : type === 'board' ? [0, 128, 256, 128] : [256, 128, 256, 128];
  atlas(M.sign, cx, sy, sz + .074, sw - .06, sh - .045, '+z', cell);
  for (const s of [-1, 1]) {
    box(M.brass, cx + s * (sw / 2 - .03), sy, sz + .078, .035, sh + .02, .018);
    box(M.brass, cx, sy + s * (sh / 2 - .02), sz + .078, sw, .035, .018);
  }
  // The original turquoise front pylons are retained as street-side landmarks.
  for (const s of [-1, 1]) {
    const x = cx + s * (width / 2 - .13), z = Math.min(e.z + .15, row.d / 2 - .27);
    cylinder(M.bollard, x, .82, z, .19, 1.48, { seg: 10, res: 10 });
    cylinder(M.trim, x, .18, z, .198, .08, { seg: 10, res: 8 });
    cylinder(M.trim, x, 1.56, z, .198, .07, { seg: 10, res: 8 });
  }
}

function interior(g, M) {
  const { cx, cz, front, back, eave, type } = g;
  // Ceiling light and warm central floor insert stay within the existing enclosure.
  box(M.dark, cx, eave - .14, cz, .86, .09, .52);
  box(M.lamp, cx, eave - .19, cz, .68, .045, .37);
  box(M.floorTile, cx, .266, cz, g.bw - .35, .018, g.bd - .35);

  if (type === 'dart') {
    const x = cx + .55, z = back + .16;
    cylinder(M.dark, x, 2.04, z + .05, .42, .12, { axis: 'z', seg: 16, res: 12 });
    cylinder(M.darts, x, 2.04, z + .118, .32, .025, { axis: 'z', seg: 16, res: 12 });
    cylinder(M.creamProducts, x, 2.04, z + .138, .10, .022, { axis: 'z', seg: 12, res: 10 });
    for (let i = 0; i < 4; i++) box(M.wood, cx - 1.0 + i * .24, .78, cz - .25, .20, .045, .78);
    for (const s of [-1, 1]) box(M.dark, cx + s * .42, .39, cz - .25, .045, .76, .055);
  } else {
    // A low oak table and two stools make the games/café room legible through the storefront.
    box(M.wood, cx, .79, cz - .22, 1.25, .09, .82);
    for (const dx of [-.48, .48]) for (const dz of [-.49, .05]) box(M.dark, cx + dx, .41, cz - .22 + dz, .055, .68, .055);
    if (type === 'board') {
      box(M.indigo, cx, .85, cz - .20, .76, .035, .48);
      for (let i = 0; i < 5; i++) {
        const x = cx - .30 + i * .15;
        cylinder(i % 2 ? M.coral : M.creamProducts, x, .91, cz - .2, .045, .035, { seg: 8, res: 8 });
      }
      for (let i = 0; i < 3; i++) box(M.products, cx - .72 + i * .25, 1.23, cz - .88, .20, .30, .14);
    } else {
      for (let i = 0; i < 7; i++) box([M.coral, M.products, M.indigo, M.creamProducts][i % 4], cx - .8 + i * .25, 1.24, back + .18, .16, .38, .24);
      box(M.wood, cx - .05, .87, cz - .20, .56, .025, .42);
    }
    for (const s of [-1, 1]) {
      box(M.wood, cx + s * .91, .45, cz - .20, .37, .08, .37);
      for (const dx of [-.12, .12]) box(M.dark, cx + s * .91 + dx, .24, cz - .20, .035, .42, .035);
    }
  }
}

function utilityDetails(g, M) {
  const { B, left, right, front, back, cz, eave, row } = g;
  // Drainpipes follow the rear corners, with collars touching the render.
  for (const x of [left + .11, right - .11]) {
    cylinder(M.roofEdge, x, (eave + .22) / 2, back + .025, .035, eave - .22, { seg: 8, res: 10 });
    for (const y of [.48, 1.45, 2.42]) box(M.trim, x, y, back + .052, .09, .035, .07);
  }
  // Side-mounted AC condenser with wall-touching mounting arms and a readable fan grille.
  const acX = right + .10, acY = B ? 2.42 : 1.92;
  const acZ = (g.sideWindows[0].z + g.sideWindows[1].z) / 2;
  for (const dz of [-.24, .24]) box(M.steel, right + .09, acY - .22, acZ + dz, .18, .055, .06);
  roundedBox(M.steel, acX, acY, acZ, .20, .48, .68, .025, { seg: 1, res: 4 });
  cylinder(M.dark, acX + .11, acY, acZ - .11, .17, .025, { axis: 'x', seg: 12, res: 8 });
  cylinder(M.steel, acX + .13, acY, acZ - .11, .07, .015, { axis: 'x', seg: 8, res: 8 });
  for (let i = 0; i < 5; i++) box(M.trim, acX + .105, acY - .16 + i * .08, acZ + .22, .018, .025, .24);
  box(M.roofEdge, right + .13, acY - .39, acZ + .31, .05, .43, .035);

  // A compact service alcove: two sorted bins fit beside the rear wall, never on a plaza slab.
  const bx = left + .58, bz = back - .10;
  for (let i = 0; i < 2; i++) {
    const x = bx + i * .38;
    box(i ? M.sage : M.indigo, x, .23, bz, .30, .46, .18);
    box(M.dark, x, .475, bz, .33, .04, .20);
    box(M.trim, x, .28, bz + .096, .12, .075, .012);
  }

  // A short street bench sits in the sheltered front walkway, clear of the shop windows.
  const benchX = right - .55, benchZ = front + .75;
  for (const s of [-1, 1]) {
    box(M.dark, benchX + s * .37, .22, benchZ, .055, .44, .25);
    box(M.dark, benchX + s * .37, .52, benchZ - .10, .055, .06, .055);
  }
  for (let i = 0; i < 3; i++) box(M.wood, benchX - .12 + i * .12, .40, benchZ, .095, .055, .24);
  for (let i = 0; i < 2; i++) box(M.wood, benchX + .37, .63 + i * .12, benchZ - .10, .055, .07, .24);

  // Small planter at the front garden edge; pot and leaves stay within the footprint.
  const px = left + .45, pz = front + .60;
  cylinder(M.pot, px, .17, pz, .15, .30, { seg: 8, res: 8 });
  cylinder(M.trim, px, .325, pz, .16, .04, { seg: 8, res: 8 });
  box(M.leaves, px, .58, pz, .045, .43, .045);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * .4, x = px + Math.cos(a) * .10, z = pz + Math.sin(a) * .08;
    const leaf = box(M.leaves, x, .63 + (i % 2) * .08, z, .18, .065, .08);
    transform(leaf, { rotZ: (i % 2 ? 1 : -1) * 24, about: [x, .63 + (i % 2) * .08, z] });
  }

  // The low-profile roof hardware fits below the source's roof ridge.
  if (!B) {
    box(M.steel, -.08, row.h - .15, back + .55, .58, .10, .38);
    for (let i = 0; i < 4; i++) box(M.roofEdge, -.28 + i * .13, row.h - .093, back + .55, .025, .014, .3);
  }
}

function signIndex(g) { return g.type === 'dart' ? (g.B ? 1 : 0) : g.type === 'board' ? 2 : 3; }

export default async function make(row) {
  const g = geometry(row), materials = createMaterials(g), textures = await bundleArt();
  const M = { wall: 0, trim: 1, brick: 2, roof: 3, roofEdge: 4, canopy: 5, awningStripe: 6,
    glass: 7, inside: 8, door: 9, wood: 10, brass: 11, bollard: 12, steel: 13, dark: 14,
    lamp: 15, sign: 16, labels: 17, leaves: 18, pot: 19, tile: 20, products: 21,
    indigo: 22, coral: 23, creamProducts: 24, dartRing: 25, darts: 26, floor: 27, floorTile: 27, sage: 18 };
  plinthAndShell(g, M);
  buildRoof(g, M);
  g.windows.forEach((w, i) => windowFront(g, M, w, i));
  g.sideWindows.forEach((w, i) => windowSide(g, M, w, i));
  entrance(g, M);
  signAndCanopy(g, M);
  interior(g, M);
  utilityDetails(g, M);
  return { materials, textures, bake: { strength: .15 } };
}
