import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');

// A small atlas keeps the street-facing notices crisp without adding a texture for every sticker.
function atlasCell(mat, cx, cy, cz, w, h, facing, index, cols = 4, rows = 2) {
  const p = decal(mat, cx, cy, cz, w, h, facing);
  const col = index % cols, row = Math.floor(index / cols), u0 = col / cols, u1 = (col + 1) / cols;
  const v0 = row / rows, v1 = (row + 1) / rows;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function frontBox(mat, x, y, z, w, h, d) { return box(mat, x, y, z, w, h, d); }
function frontDecal(mat, x, y, z, w, h) { return decal(mat, x, y, z, w, h, '+z'); }

function hipRoof(mat, cx, eaveY, cz, w, d, rise) {
  const hx = w / 2, hz = d / 2, ridgeHalf = (w - d) / 2;
  const faces = [
    [[-hx, 0, -hz], [hx, 0, -hz], [ridgeHalf, rise, 0], [-ridgeHalf, rise, 0]],
    [[hx, 0, hz], [-hx, 0, hz], [-ridgeHalf, rise, 0], [ridgeHalf, rise, 0]],
    [[hx, 0, -hz], [hx, 0, hz], [ridgeHalf, rise, 0]],
    [[-hx, 0, hz], [-hx, 0, -hz], [-ridgeHalf, rise, 0]],
  ];
  for (const face of faces) {
    let top = face.map(([x, y, z]) => [cx + x, eaveY + y, cz + z]);
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const subtract = (a, b) => a.map((v, k) => v - b[k]);
    let n = cross(subtract(top[1], top[0]), subtract(top[2], top[0]));
    if (n[1] < 0) { top = top.reverse(); n = n.map((v) => -v); }
    const nl = Math.hypot(...n); n = n.map((v) => v / nl);
    const thickness = 0.085, bottom = top.map((p) => p.map((v, k) => v - n[k] * thickness));
    const positions = [...top, ...bottom].flat(), normals = [
      ...top.flatMap(() => n), ...bottom.flatMap(() => n.map((v) => -v)),
    ];
    const uvs = [...top, ...bottom].flatMap(([x, , z]) => [x, z]);
    const tri = top.length === 4 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2];
    const indices = [...tri, ...tri.map((v) => v + top.length).reduce((out, v, i, a) => {
      if (i % 3 === 0) out.push(a[i], a[i + 2], a[i + 1]);
      return out;
    }, [])];
    for (let i = 0; i < top.length; i++) {
      const j = (i + 1) % top.length, edge = subtract(top[j], top[i]);
      const sideN = cross(edge, subtract(bottom[i], top[i])), sl = Math.hypot(...sideN);
      const sn = sideN.map((v) => v / sl), base = positions.length / 3;
      positions.push(...top[i], ...top[j], ...bottom[j], ...bottom[i]);
      normals.push(...sn, ...sn, ...sn, ...sn);
      const len = Math.hypot(...edge);
      uvs.push(0, 0, len, 0, len, thickness, 0, thickness);
      indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    const part = { material: mat, positions, normals, uvs, indices };
    part.box = { min: [cx - hx, eaveY - thickness, cz - hz], max: [cx + hx, eaveY + rise, cz + hz] };
    allParts().push(part);
  }
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  const wallFront = row.entrance.z; // the original has a modest roof/step overhang beyond this face
  const wallBack = -wallFront;
  const wallDepth = wallFront - wallBack;
  const wallX = W - 0.20;
  const wallTop = 2.98;
  const doorX = row.entrance.x;

  const goodsSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="#e9f1ee"/><stop offset="1" stop-color="#b9d4d5"/></linearGradient></defs>
    <rect width="256" height="128" fill="url(#g)"/><path d="M0 18L40 0L8 128H0Z" fill="#fff" opacity=".25"/>
    <rect y="98" width="256" height="30" fill="#ead9bd"/><rect y="94" width="256" height="7" fill="#bca681"/>
    <ellipse cx="58" cy="82" rx="38" ry="10" fill="#c97965"/><path d="M21 80Q58 122 95 80Z" fill="#d88c75"/><ellipse cx="58" cy="79" rx="30" ry="6" fill="#f4e5c8"/>
    <path d="M35 74q8-20 17 0M55 74q8-26 16 0M74 74q8-18 15 0" fill="none" stroke="#6c9c86" stroke-width="5"/>
    <rect x="128" y="32" width="86" height="8" rx="4" fill="#f7e6b0"/><rect x="136" y="41" width="7" height="48" fill="#ad8d68"/><rect x="199" y="41" width="7" height="48" fill="#ad8d68"/>
    <rect x="145" y="48" width="48" height="36" rx="4" fill="#f3c76f"/><path d="M151 54h36M151 62h30M151 70h37" stroke="#c0605a" stroke-width="4"/>
    <circle cx="222" cy="22" r="12" fill="#dd8c78"/><path d="M222 8v28M208 22h28" stroke="#fff1c9" stroke-width="3"/>
    <text x="128" y="116" font-family="WenQuanYi Zen Hei" font-size="18" fill="#5b6d6c">면 · 만두 · 따뜻한 식탁</text>
  </svg>`;
  const signSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="10" fill="#426f70"/><rect x="7" y="7" width="498" height="114" rx="8" fill="none" stroke="#f8f1df" stroke-width="5" opacity=".9"/>
    <circle cx="54" cy="64" r="29" fill="#d88972"/><path d="M34 64h40M54 44v40" stroke="#fff1c8" stroke-width="5"/><text x="286" y="73" font-family="WenQuanYi Zen Hei" font-size="50" fill="#fff7e8" text-anchor="middle">중국요리점</text>
    <text x="286" y="105" font-family="WenQuanYi Zen Hei" font-size="20" fill="#f6dfaa" text-anchor="middle">짜장면 · 짬뽕 · 만두</text>
  </svg>`;
  const atlasSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f4eee0"/>
    <g transform="translate(0 0)"><rect x="7" y="7" width="114" height="114" rx="7" fill="#4b5a52"/><rect x="13" y="13" width="102" height="102" fill="#596b5e" stroke="#e4c985" stroke-width="3"/>
      <text x="64" y="35" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff4dc" text-anchor="middle">오늘의 메뉴</text><text x="64" y="59" font-family="WenQuanYi Zen Hei" font-size="14" fill="#f4d48c" text-anchor="middle">짜장면 6,000</text><text x="64" y="79" font-family="WenQuanYi Zen Hei" font-size="14" fill="#f4d48c" text-anchor="middle">짬뽕 7,000</text><text x="64" y="99" font-family="WenQuanYi Zen Hei" font-size="14" fill="#fff4dc" text-anchor="middle">군만두 4,000</text></g>
    <g transform="translate(128 0)"><rect x="9" y="28" width="110" height="72" rx="5" fill="#f8f1de" stroke="#688b91" stroke-width="5"/><text x="64" y="76" font-family="WenQuanYi Zen Hei" font-size="33" fill="#435d67" text-anchor="middle">17-4</text></g>
    <g transform="translate(256 0)"><rect x="7" y="28" width="114" height="72" rx="18" fill="#fff8e8" stroke="#d88978" stroke-width="5"/><text x="64" y="75" font-family="WenQuanYi Zen Hei" font-size="27" fill="#c05d58" text-anchor="middle">영업중</text></g>
    <g transform="translate(384 0)"><rect x="10" y="8" width="108" height="112" fill="#f0ddbc" stroke="#a36c58" stroke-width="4"/><circle cx="64" cy="45" r="22" fill="#d88972"/><path d="M48 45h32M64 29v32" stroke="#fff1c8" stroke-width="4"/><text x="64" y="91" font-family="WenQuanYi Zen Hei" font-size="18" fill="#6b554c" text-anchor="middle">수제 만두</text></g>
    <g transform="translate(0 128)"><rect width="512" height="128" fill="#e8eee9"/><path d="M0 25h512M0 55h512M0 85h512" stroke="#c3d8d0" stroke-width="3"/><text x="256" y="116" font-family="WenQuanYi Zen Hei" font-size="22" fill="#52706d" text-anchor="middle">동네의 따뜻한 한 그릇</text></g>
  </svg>`;
  const textures = [
    await plasterTexture([239, 224, 195], { seed: 104 }),
    await roofTexture([88, 108, 113], { rows: 8, seed: 108 }),
    await glassTexture({ tint: [177, 207, 216], curtain: P.ivory, seed: 112 }),
    await drawing(goodsSvg, 256, 128),
    await drawing(signSvg, 512, 128),
    await drawing(atlasSvg, 512, 256),
  ];

  const WALL = 0, ROOF = 1, GLASS = 2, GOODS = 3, SIGN = 4, ATLAS = 5;
  const materials = [
    { name: 'Warm plaster', texture: 0 }, { name: 'Slate roof', texture: 1 }, { name: 'Opaque glass', texture: 2 },
    { name: 'Window dishes', texture: 3 }, { name: 'Shop sign', texture: 4 }, { name: 'Street notices', texture: 5 },
    { name: 'Ivory trim', color: rgb(P.ivory) }, { name: 'Teal door', color: rgb(P.teal) },
    { name: 'Deep teal', color: rgb(P.navy) }, { name: 'Sage awning', color: rgb(P.sage) }, { name: 'Ivory awning', color: rgb(P.ivory) },
    { name: 'Concrete', color: rgb(P.warmGrey) }, { name: 'Brushed metal', color: rgb(P.steel) }, { name: 'Charcoal', color: rgb(P.charcoal) },
    { name: 'Lantern red', color: rgb([198, 112, 98]) }, { name: 'Wood', color: rgb(P.sand) }, { name: 'Leaf green', color: rgb([145, 184, 126]) },
    { name: 'Pot clay', color: rgb(P.clay) }, { name: 'Butter light', color: rgb(P.butter) }, { name: 'White', color: rgb(P.white) },
  ];
  const TRIM = 6, DOOR = 7, DARK = 8, AWN_A = 9, AWN_B = 10, CONC = 11, METAL = 12, CHAR = 13;
  const RED = 14, WOOD = 15, LEAF = 16, POT = 17, LIGHT = 18, WHITE = 19;

  // Massing: a recessed, single-storey shop under the original broad overhanging roof.
  box(CONC, 0, 0.06, 0, W, 0.12, D, { uv: 0.8 });
  box(WALL, 0, (0.06 + wallTop) / 2, 0, wallX, wallTop - 0.06, wallDepth, { uv: 1.1, res: 0.7 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(TRIM, sx * (wallX / 2 - 0.035), 1.47, sz * (wallDepth / 2 - 0.035), 0.07, 2.82, 0.07);
  box(CONC, 0, 2.96, 0, wallX - 0.02, 0.08, wallDepth - 0.02, { uv: 0.7 });
  box(CONC, 0, 0.18, 0, W - 0.12, 0.08, D - 0.12, { uv: 0.6 });

  // Four tiled, thick hip planes meet at a short ridge, with eaves overhanging the walls.
  hipRoof(ROOF, 0, 3.02, 0, W, D, 0.42);
  box(ROOF, 0, 3.455, 0, 1.16, 0.06, 0.14, { uv: 0.35 });

  // Face helpers use the catalogue entrance plane: all frontage detail stays inside the footprint.
  const F = (u, y, off = 0) => [u, y, wallFront + off];
  const sideFace = (side, u, y, off = 0) => [side * (wallX / 2 + off), y, -u];
  const windowFront = (x, w, pic = true) => {
    if (pic) frontDecal(GOODS, x, 1.27, wallFront + 0.038, w, 1.18);
    else frontDecal(GLASS, x, 1.27, wallFront + 0.038, w, 1.18);
    frontBox(TRIM, x - w / 2 - 0.035, 1.27, wallFront + 0.07, 0.07, 1.30, 0.08);
    frontBox(TRIM, x + w / 2 + 0.035, 1.27, wallFront + 0.07, 0.07, 1.30, 0.08);
    frontBox(TRIM, x, 1.27 + 1.18 / 2 + 0.06, wallFront + 0.07, w + 0.14, 0.08, 0.08);
    frontBox(TRIM, x, 1.27 - 1.18 / 2 - 0.06, wallFront + 0.08, w + 0.18, 0.10, 0.14);
    frontBox(TRIM, x, 1.27, wallFront + 0.075, 0.045, 1.18, 0.045);
    frontBox(TRIM, x, 1.27 + 0.05, wallFront + 0.077, w, 0.035, 0.045);
    frontBox(DARK, x, 1.96, wallFront + 0.10, w + 0.16, 0.16, 0.13); // shutter box
    for (let i = 0; i < 4; i++) frontBox(METAL, x, 1.92 + i * 0.035, wallFront + 0.17, w + 0.10, 0.012, 0.012);
  };
  windowFront(-1.62, 1.65, true);
  windowFront(1.42, 1.72, true);
  for (const x of [-1.62, 1.42]) frontBox(CONC, x, 0.38, wallFront + 0.06, 1.88, 0.34, 0.12);

  // Teal glazed entrance, push bar, open sign, house number and a pair of warm lanterns.
  const doorZ = wallFront + 0.075, dw = 0.92, dh = 2.0;
  frontBox(TRIM, doorX - dw / 2 - 0.06, dh / 2 + 0.12, doorZ, 0.10, dh + 0.14, 0.10);
  frontBox(TRIM, doorX + dw / 2 + 0.06, dh / 2 + 0.12, doorZ, 0.10, dh + 0.14, 0.10);
  frontBox(TRIM, doorX, dh + 0.21, doorZ, dw + 0.22, 0.10, 0.10);
  frontBox(DOOR, doorX, dh / 2 + 0.08, doorZ + 0.02, dw, dh, 0.07);
  frontDecal(GLASS, doorX, 1.50, doorZ + 0.064, 0.62, 0.98);
  frontBox(TRIM, doorX, 1.50, doorZ + 0.085, 0.04, 1.02, 0.035);
  frontBox(TRIM, doorX, 1.50, doorZ + 0.085, 0.66, 0.04, 0.035);
  frontBox(METAL, doorX, 0.35, doorZ + 0.09, 0.74, 0.16, 0.025);
  cylinder(METAL, doorX + 0.25, 1.02, doorZ + 0.13, 0.014, 0.40, { axis: 'x', seg: 8, res: 1 });
  frontBox(METAL, doorX + 0.05, 1.02, doorZ + 0.10, 0.02, 0.03, 0.06);
  frontBox(METAL, doorX + 0.45, 1.02, doorZ + 0.10, 0.02, 0.03, 0.06);
  frontBox(CONC, doorX, 0.04, wallFront + 0.14, 1.34, 0.08, 0.22);
  frontBox(CONC, doorX, 0.11, wallFront + 0.20, 1.22, 0.08, 0.10);
  atlasCell(ATLAS, doorX - 0.19, 1.65, doorZ + 0.11, 0.30, 0.19, '+z', 2);
  atlasCell(ATLAS, doorX - 0.65, 1.67, doorZ + 0.075, 0.18, 0.11, '+z', 1);
  frontBox(LIGHT, doorX + 0.65, 1.72, doorZ + 0.13, 0.08, 0.12, 0.07);
  frontBox(METAL, doorX + 0.65, 1.80, doorZ + 0.11, 0.04, 0.04, 0.04);
  for (const x of [doorX - 0.58, doorX + 0.58]) {
    cylinder(RED, x, 1.98, wallFront + 0.10, 0.085, 0.20, { seg: 10, bevel: 0.01, res: 1 });
    frontBox(LIGHT, x, 2.105, wallFront + 0.10, 0.06, 0.025, 0.06);
  }

  // Long striped shop awning and a signboard with a non-branded Chinese restaurant name.
  const awnW = 5.60, segW = awnW / 7, awnZ = wallFront;
  for (let i = 0; i < 7; i++) {
    const p = box(i % 2 ? AWN_B : AWN_A, 0, 0, 0, segW + 0.012, 0.05, 0.44, { uv: 0.7 });
    transform(p, { rotX: 18, move: [-awnW / 2 + segW * (i + 0.5), 2.18, awnZ] });
  }
  frontBox(AWN_A, 0, 2.03, wallFront + 0.20, awnW, 0.12, 0.035);
  frontBox(TRIM, 0, 2.64, wallFront + 0.05, 2.92, 0.54, 0.10);
  frontDecal(SIGN, 0, 2.64, wallFront + 0.108, 2.78, 0.42);
  for (const x of [-1.12, 1.12]) { frontBox(METAL, x, 2.31, wallFront + 0.01, 0.04, 0.44, 0.04); frontBox(METAL, x, 2.43, wallFront + 0.02, 0.18, 0.035, 0.04); }

  // Side windows with contrasting shutters and sills; the visible right wall also gets a compact AC unit.
  const sideWindow = (side, z, shutters = false) => {
    const x = side * (wallX / 2 + 0.02), w = 1.12, y = 1.34, h = 1.02;
    decal(GLASS, x + side * 0.012, y, z, w, h, side > 0 ? '+x' : '-x');
    for (const sz of [-1, 1]) box(TRIM, x + side * 0.04, y, z + sz * (w / 2 + 0.035), 0.08, h + 0.12, 0.07);
    box(TRIM, x + side * 0.04, y + h / 2 + 0.05, z, 0.08, 0.08, w + 0.14);
    box(CONC, x + side * 0.03, y - h / 2 - 0.11, z, 0.06, 0.10, w + 0.16);
    box(TRIM, x + side * 0.04, y, z, 0.04, h, 0.04);
    if (shutters) for (const sz of [-1, 1]) {
      box(AWN_A, x + side * 0.05, y, z + sz * (w / 2 + 0.19), 0.05, h + 0.12, 0.24);
      for (let i = 0; i < 4; i++) box(TRIM, x + side * 0.04, y - 0.35 + i * 0.23, z + sz * (w / 2 + 0.19), 0.04, 0.018, 0.18);
    }
  };
  sideWindow(1, 0.35, true); sideWindow(-1, -0.25, false);
  const acX = wallX / 2 + 0.02;
  box(WHITE, acX, 1.86, -1.20, 0.14, 0.40, 0.64);
  cylinder(DARK, acX + 0.075, 1.86, -1.20, 0.14, 0.018, { axis: 'x', seg: 10, res: 1 });
  box(METAL, acX + 0.03, 1.62, -1.20, 0.08, 0.04, 0.72);
  box(METAL, acX + 0.03, 1.65, -1.48, 0.08, 0.06, 0.04);
  box(METAL, acX + 0.03, 1.65, -0.92, 0.08, 0.06, 0.04);

  // Front-right drainpipe, back service door/window and a small exhaust vent make the rear read as finished too.
  cylinder(METAL, wallX / 2 + 0.015, 1.52, wallFront - 0.015, 0.028, 2.88, { seg: 8, res: 0.2 });
  box(METAL, wallX / 2 + 0.015, 0.12, wallFront - 0.12, 0.07, 0.05, 0.25);
  const backZ = wallBack - 0.06;
  box(TRIM, 0.78, 1.03, backZ, 0.96, 2.06, 0.08);
  box(DOOR, 0.78, 1.00, backZ - 0.03, 0.82, 1.94, 0.06);
  box(METAL, 0.54, 1.02, backZ - 0.08, 0.03, 0.03, 0.05);
  box(CONC, 0.78, 0.04, wallBack - 0.13, 1.18, 0.08, 0.16);
  decal(GLASS, -1.15, 1.40, backZ - 0.05, 0.92, 0.76, '-z');
  for (const x of [-1.64, -0.66]) box(TRIM, x, 1.40, backZ - 0.09, 0.08, 0.88, 0.08);
  for (const y of [0.94, 1.86]) box(TRIM, -1.15, y, backZ - 0.09, 1.06, 0.08, 0.08);
  box(TRIM, -1.15, 1.40, backZ - 0.09, 0.04, 0.76, 0.06);
  box(METAL, -0.10, 2.05, backZ - 0.08, 0.30, 0.28, 0.10);
  cylinder(DARK, -0.10, 2.05, backZ - 0.15, 0.09, 0.018, { axis: 'z', seg: 10, res: 1 });

  // Rooftop water tank and two low vents sit on the sloping roof, never above the catalogue height.
  cylinder(DOOR, -1.08, 3.36, -0.62, 0.16, 0.30, { seg: 10, bevel: 0.01, res: 0.2 });
  box(METAL, -1.08, 3.36, -0.62, 0.34, 0.025, 0.025);
  box(METAL, -1.08, 3.46, -0.62, 0.34, 0.025, 0.025);
  box(TRIM, -1.08, 3.515, -0.62, 0.22, 0.03, 0.22);
  cylinder(METAL, 0.88, 3.40, 0.44, 0.055, 0.20, { seg: 8, res: 0.2 });
  box(METAL, 0.88, 3.505, 0.44, 0.15, 0.025, 0.15);
  cylinder(METAL, 0.18, 3.43, -0.55, 0.045, 0.20, { seg: 8, res: 0.2 });

  // Street dressing: an A-frame menu, a crate of bowls, and two leafy pots, all grounded under the awning.
  const boardX = -2.12, boardZ = wallFront + 0.12;
  const board = box(CHAR, boardX, 0.43, boardZ, 0.46, 0.72, 0.045);
  transform(board, { rotX: -7, about: [boardX, 0.43, boardZ] });
  const menu = atlasCell(ATLAS, boardX, 0.43, boardZ + 0.035, 0.39, 0.53, '+z', 0);
  transform(menu, { rotX: -7, about: [boardX, 0.43, boardZ + 0.035] });
  for (const x of [2.15, 2.48]) {
    box(WOOD, x, 0.12, wallFront + 0.10, 0.28, 0.22, 0.26);
    box(WOOD, x, 0.30, wallFront + 0.10, 0.24, 0.12, 0.22);
    cylinder(POT, x, 0.47, wallFront + 0.10, 0.09, 0.20, { seg: 8, res: 1 });
    box(LEAF, x, 0.65, wallFront + 0.10, 0.22, 0.20, 0.18);
    box(LEAF, x + 0.06, 0.76, wallFront + 0.10, 0.10, 0.20, 0.10);
  }
  cylinder(POT, 1.08, 0.14, wallFront + 0.10, 0.13, 0.24, { seg: 8, res: 1 });
  box(LEAF, 1.08, 0.37, wallFront + 0.10, 0.26, 0.24, 0.22);
  box(LEAF, 1.18, 0.49, wallFront + 0.10, 0.12, 0.22, 0.12);

  return { materials, textures, bake: { rays: 48, far: 0.7, strength: 0.48 } };
}
