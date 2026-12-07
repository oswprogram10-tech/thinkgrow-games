// 중국요리점 B: retain the compact two-storey cream shop, wraparound red canopy,
// and rooftop stair penthouse, while giving the frontage a lived-in noodle-house identity.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgba = (c) => [...c.map((v) => v / 255), 1];
const fmt = (c) => `rgb(${c.join(',')})`;

function print(mat, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  const [sx, sy, sw, sh] = rect;
  const u0 = sx / 512, u1 = (sx + sw) / 512, v0 = sy / 512, v1 = (sy + sh) / 512;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function triangle(mat, points, normal) {
  const positions = points.flat();
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  const part = {
    material: mat, positions, normals: [...normal, ...normal, ...normal],
    uvs: points.flatMap((p) => [p[0], p[1]]), indices: [0, 1, 2],
    box: { min, max },
  };
  allParts().push(part);
}

function interiorDrawing(glass) {
  const bg = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256">
    <image xlink:href="${bg}" width="256" height="256"/>
    <rect x="14" y="34" width="228" height="105" rx="5" fill="#f5e8ce" stroke="#d2c29f" stroke-width="5"/>
    <path d="M18 61H238M18 91H238M18 121H238" stroke="#cbbd9f" stroke-width="3"/>
    <rect x="26" y="43" width="40" height="78" rx="5" fill="#ba7c54"/><rect x="31" y="49" width="30" height="13" rx="3" fill="#e4bd77"/>
    <rect x="77" y="50" width="35" height="70" rx="5" fill="#829d83"/><rect x="82" y="57" width="25" height="12" rx="3" fill="#e8c77d"/>
    <rect x="125" y="39" width="42" height="82" rx="5" fill="#b76454"/><rect x="130" y="47" width="32" height="15" rx="3" fill="#f0d28e"/>
    <path d="M174 115 Q190 74 224 115Z" fill="#a75b43"/><ellipse cx="199" cy="111" rx="27" ry="9" fill="#f7e9cb"/><path d="M181 108q10-24 17 0m3 0q10-22 17 0" fill="none" stroke="#769276" stroke-width="5"/>
    <rect x="0" y="151" width="256" height="29" fill="#8a6248"/><rect x="0" y="147" width="256" height="8" fill="#d2aa72"/>
    <ellipse cx="64" cy="143" rx="31" ry="9" fill="#f7eedc" stroke="#ad7657" stroke-width="4"/><path d="M34 143Q64 177 94 143Z" fill="#d27b55"/>
    <ellipse cx="193" cy="142" rx="32" ry="9" fill="#f7eedc" stroke="#ad7657" stroke-width="4"/><path d="M164 142Q193 176 222 142Z" fill="#d99a59"/>
    <path d="M177 136q8-15 14 0m4 0q8-18 16 0m-45-1 35-25" fill="none" stroke="#668666" stroke-width="5"/>
    <path d="M11 28L67 0M184 0L255 50" stroke="#fff" stroke-width="10" opacity=".23"/>
    <path d="M0 0H10V256H0ZM246 0H256V256H246Z" fill="#f5ead5" opacity=".58"/>
  </svg>`, 256, 256);
}

function signAtlas() {
  const red = '#bd6654', cream = '#fff5df', teal = '#557b78', ink = '#554d43';
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#f4ead6"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="4" y="4" width="504" height="120" rx="12" fill="${teal}" stroke="#e8d2a0" stroke-width="7"/>
      <circle cx="54" cy="64" r="32" fill="${red}"/><path d="M35 65q19-28 38 0q-19 28-38 0M54 43v43" fill="none" stroke="${cream}" stroke-width="5"/>
      <text x="294" y="67" font-size="50" fill="${cream}">중국요리점</text><text x="294" y="104" font-size="21" fill="#f4d99b">짜장면 · 짬뽕 · 군만두</text>
      <rect x="8" y="136" width="248" height="128" rx="8" fill="#48594f" stroke="#d7b77c" stroke-width="5"/>
      <text x="132" y="163" font-size="23" fill="#fff0cb">오늘의 메뉴</text><text x="132" y="194" font-size="20" fill="#f4d492">짜장면  6,500</text><text x="132" y="222" font-size="20" fill="#f4d492">짬뽕    7,500</text><text x="132" y="249" font-size="18" fill="#fff0cb">군만두  4,500</text>
      <rect x="264" y="136" width="112" height="128" rx="8" fill="#f9f0df" stroke="#829b88" stroke-width="5"/><text x="320" y="185" font-size="32" fill="${ink}">12-7</text><text x="320" y="228" font-size="19" fill="${teal}">우리 동네</text>
      <rect x="384" y="136" width="120" height="128" rx="24" fill="#fff9ea" stroke="${red}" stroke-width="7"/><text x="444" y="194" font-size="29" fill="${red}">영업중</text><text x="444" y="229" font-size="18" fill="${ink}">11시 - 22시</text>
      <rect x="8" y="272" width="248" height="120" rx="7" fill="#f7e4bd" stroke="#b27858" stroke-width="5"/>
      <circle cx="66" cy="330" r="34" fill="#d78155"/><ellipse cx="66" cy="335" rx="26" ry="9" fill="#fff4dc"/><path d="M42 331q24 43 48 0" fill="#d5a752"/><path d="M53 327q7-21 12 0m5 0q8-18 14 0" fill="none" stroke="#71916d" stroke-width="4"/>
      <text x="168" y="324" font-size="24" fill="${ink}">따끈한 한 그릇</text><text x="168" y="359" font-size="20" fill="${teal}">매일 직접 만듭니다</text>
      <rect x="264" y="272" width="240" height="120" rx="7" fill="#e4eddf" stroke="#84977e" stroke-width="5"/><text x="384" y="321" font-size="23" fill="${teal}">포장 · 배달</text><text x="384" y="358" font-size="19" fill="${ink}">편하게 전화 주세요</text>
      <rect x="8" y="400" width="496" height="104" rx="8" fill="#f8f0dc" stroke="#c8aa76" stroke-width="4"/><path d="M31 452h450" stroke="#d6c49e" stroke-width="3"/><text x="256" y="439" font-size="29" fill="${teal}">동네 중국집, 정성 한 그릇</text><text x="256" y="479" font-size="20" fill="${ink}">11:00 – 22:00  ·  월요일 휴무</text>
    </g></svg>`, 512, 512);
}

export default async function make(row) {
  const mats = [], textures = [], M = {};
  const tex = async (name, task) => { textures.push(await task); M[name] = mats.push({ name, texture: textures.length - 1 }) - 1; };
  const solid = (name, c) => { M[name] = mats.push({ name, color: rgba(c) }) - 1; };

  const glass = await glassTexture({ tint: [166, 198, 211], curtain: [241, 232, 210], seed: 204, size: 128 });
  await tex('Warm ivory plaster', plasterTexture([233, 222, 197], { seed: 204, size: 256 }));
  await tex('Deep blue-grey roof tile', roofTexture([78, 101, 108], { seed: 204, rows: 8, size: 256 }));
  await tex('Opaque blue window glass', glass);
  await tex('Kitchen window displays', interiorDrawing(glass));
  await tex('Korean shop sign and street notices', signAtlas());

  solid('Cream stone', P.ivory); solid('Warm sill stone', P.sand); solid('Dark teal joinery', [78, 113, 111]);
  solid('Door green', [68, 117, 108]); solid('Terracotta canopy', [190, 112, 86]); solid('Canopy stripe cream', [239, 214, 185]);
  solid('Muted brass', P.brass); solid('Painted metal', P.steel); solid('Charcoal', P.charcoal);
  solid('Wood', [164, 123, 83]); solid('Plant clay', [190, 127, 100]); solid('Leaf', [117, 155, 103]);
  solid('Leaf light', [151, 178, 119]); solid('Warm lamp', [248, 215, 142]); solid('Service red', [178, 87, 68]);
  solid('Stone base', [194, 183, 160]); solid('Pale tile', [223, 216, 197]); solid('Window shadow', [55, 76, 78]);

  const WALL = M['Warm ivory plaster'], ROOF = M['Deep blue-grey roof tile'], GLASS = M['Opaque blue window glass'];
  const DISPLAY = M['Kitchen window displays'], INK = M['Korean shop sign and street notices'];
  const TRIM = M['Cream stone'], SILL = M['Warm sill stone'], FRAME = M['Dark teal joinery'];
  const DOOR = M['Door green'], CANOPY = M['Terracotta canopy'], STRIPE = M['Canopy stripe cream'];
  const BRASS = M['Muted brass'], METAL = M['Painted metal'], CHAR = M.Charcoal ?? M['Charcoal'];
  const WOOD = M.Wood ?? M['Wood'], POT = M['Plant clay'], LEAF = M.Leaf ?? M['Leaf'];
  const LEAF2 = M['Leaf light'], LIGHT = M['Warm lamp'], RED = M['Service red'];
  const BASE = M['Stone base'], TILE = M['Pale tile'], SHADOW = M['Window shadow'];

  const W = row.w, D = row.d, H = row.h, front = row.entrance.z, back = -D / 2 + 0.18, doorX = row.entrance.x;
  const bodyW = W - 0.46, bodyFront = front, bodyBack = back, bodyD = bodyFront - bodyBack;
  const bodyZ = (bodyFront + bodyBack) / 2, wallTop = 4.67;

  // Original massing: broad two-storey cream block, low front awning and a flat roof
  // with a small, slate-gabled rooftop room.
  box(BASE, 0, 0.09, bodyZ, bodyW + 0.10, 0.18, bodyD + 0.12);
  box(WALL, 0, (0.18 + wallTop) / 2, bodyZ, bodyW, wallTop - 0.18, bodyD, { uv: 1.3, res: 1.1 });
  box(TILE, 0, 0.24, bodyZ, bodyW + 0.04, 0.12, bodyD + 0.05);
  box(TRIM, 0, wallTop - 0.03, bodyZ, bodyW + 0.16, 0.14, bodyD + 0.16);
  box(ROOF, 0, wallTop + 0.025, bodyZ, bodyW - 0.04, 0.07, bodyD - 0.06);
  // Low parapet lip at the roof perimeter.
  box(TRIM, 0, 4.76, bodyFront - 0.08, bodyW + 0.10, 0.16, 0.12);
  box(TRIM, 0, 4.76, bodyBack + 0.08, bodyW + 0.10, 0.16, 0.12);
  for (const s of [-1, 1]) box(TRIM, s * (bodyW / 2 + 0.04), 4.76, bodyZ, 0.12, 0.16, bodyD - 0.15);

  // The familiar deep terracotta canopy wraps the front and side elevations.
  const canopyY = 2.72, canopyH = 0.12, canopyFront = D / 2;
  box(CANOPY, 0, canopyY, (canopyFront + front - 0.08) / 2, W, canopyH, canopyFront - front + 0.08);
  for (const s of [-1, 1]) box(CANOPY, s * (W / 2 - 0.22), canopyY, 0, 0.44, canopyH, D);
  // Slim fascia and restrained cream accents make the old red-brown awning legible.
  box(CANOPY, 0, 2.60, canopyFront - 0.045, W - 0.08, 0.15, 0.075);
  for (let i = 0; i < 9; i++) {
    const x = -W / 2 + 0.20 + i * ((W - 0.40) / 8);
    box(STRIPE, x, 2.603, canopyFront - 0.086, 0.036, 0.12, 0.012);
  }
  for (const x of [-3.18, 3.18]) {
    box(WOOD, x, 1.34, canopyFront - 0.21, 0.09, 2.68, 0.09);
    box(BRASS, x, 2.64, canopyFront - 0.20, 0.13, 0.07, 0.13);
  }
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - 0.22);
    box(WOOD, x, 1.30, -2.22, 0.075, 2.60, 0.075);
  }

  // Two-storey storefront windows: opaque panes with detailed noodle-house interiors,
  // deep teal frames, muntins and broad stone sills.
  function frontWindow(x, y, w, h, illustrated = false) {
    const z = front + 0.045, paneMat = illustrated ? DISPLAY : GLASS;
    box(SHADOW, x, y, z, w + 0.12, h + 0.12, 0.065);
    decal(paneMat, x, y, z + 0.043, w, h, '+z');
    for (const s of [-1, 1]) box(FRAME, x + s * (w / 2 + 0.035), y, z + 0.075, 0.075, h + 0.16, 0.11);
    for (const s of [-1, 1]) box(FRAME, x, y + s * (h / 2 + 0.035), z + 0.075, w + 0.15, 0.075, 0.11);
    box(TRIM, x, y - h / 2 - 0.105, z + 0.09, w + 0.22, 0.12, 0.22);
    box(FRAME, x, y, z + 0.095, 0.045, h, 0.045);
    box(FRAME, x, y, z + 0.098, w, 0.04, 0.045);
    box(FRAME, x, y + h / 2 + 0.105, z + 0.055, w + 0.18, 0.075, 0.16); // compact shutter box
    for (let i = 0; i < 3; i++) box(METAL, x, y + h / 2 + 0.075 - i * 0.027, z + 0.14, w + 0.10, 0.008, 0.012);
  }

  frontWindow(-2.06, 1.36, 1.48, 1.14, true);
  frontWindow(1.63, 1.36, 1.83, 1.14, true);
  frontWindow(-2.12, 3.98, 1.06, 0.74, false);
  frontWindow(-0.12, 3.98, 1.06, 0.74, false);
  frontWindow(1.88, 3.98, 1.06, 0.74, false);

  // The entrance is placed on the catalog's front door coordinate, under the canopy.
  const doorZ = front + 0.035, doorW = 0.91, doorH = 2.03;
  box(FRAME, doorX - doorW / 2 - 0.055, 1.12, doorZ, 0.10, doorH + 0.20, 0.12);
  box(FRAME, doorX + doorW / 2 + 0.055, 1.12, doorZ, 0.10, doorH + 0.20, 0.12);
  box(TRIM, doorX, 2.20, doorZ, doorW + 0.21, 0.12, 0.13);
  box(DOOR, doorX, 1.09, doorZ + 0.04, doorW, doorH, 0.09);
  decal(GLASS, doorX, 1.49, doorZ + 0.091, 0.57, 0.84, '+z');
  box(FRAME, doorX, 1.49, doorZ + 0.12, 0.04, 0.88, 0.035);
  box(FRAME, doorX, 1.49, doorZ + 0.12, 0.59, 0.04, 0.035);
  box(BRASS, doorX + 0.25, 0.98, doorZ + 0.13, 0.36, 0.045, 0.035);
  box(BRASS, doorX + 0.28, 1.03, doorZ + 0.15, 0.035, 0.14, 0.035);
  box(BASE, doorX, 0.055, front + 0.18, 1.30, 0.11, 0.42);
  box(SILL, doorX, 0.15, front + 0.18, 1.17, 0.08, 0.30);
  for (const x of [doorX - 0.66, doorX + 0.66]) box(METAL, x, 0.12, front + 0.18, 0.035, 0.05, 0.24);
  print(INK, [384, 136, 120, 128], doorX - 0.22, 1.68, doorZ + 0.14, 0.27, 0.29);

  // A broad, readable Korean sign sits between the upper windows and awning.
  roundedBox(FRAME, -0.10, 3.10, front + 0.07, 3.38, 0.61, 0.15, 0.025, { seg: 1, res: 0.28 });
  box(TRIM, -0.10, 3.10, front + 0.15, 3.30, 0.53, 0.055);
  print(INK, [0, 0, 512, 128], -0.10, 3.10, front + 0.185, 3.22, 0.48);
  // A little projecting lantern-style blade plaque and warm doorway light.
  box(METAL, -2.75, 3.24, front + 0.16, 0.035, 0.38, 0.34);
  box(RED, -2.75, 3.03, front + 0.18, 0.12, 0.48, 0.26);
  print(INK, [272, 272, 232, 120], -2.75, 3.03, front + 0.315, 0.11, 0.43);
  box(METAL, doorX + 0.72, 2.25, front + 0.13, 0.08, 0.16, 0.09);
  box(LIGHT, doorX + 0.72, 2.23, front + 0.19, 0.11, 0.095, 0.06);
  box(METAL, doorX + 0.58, 2.30, front + 0.11, 0.20, 0.035, 0.12);
  print(INK, [264, 136, 112, 128], 0.78, 2.22, front + 0.16, 0.32, 0.28);

  // Side and rear fenestration, with an air conditioner, conduits and rainwater pipe.
  const sideX = bodyW / 2 + 0.035;
  function sideWindow(side, zc, yc, w = 1.12, h = 0.88) {
    const x = side * (sideX + 0.015);
    decal(GLASS, x + side * 0.018, yc, zc, w, h, side > 0 ? '+x' : '-x');
    for (const s of [-1, 1]) box(FRAME, x + side * 0.055, yc, zc + s * (w / 2 + 0.035), 0.10, h + 0.14, 0.075);
    for (const s of [-1, 1]) box(FRAME, x + side * 0.055, yc + s * (h / 2 + 0.035), zc, 0.10, 0.075, w + 0.14);
    box(FRAME, x + side * 0.07, yc, zc, 0.045, h, 0.045);
    box(SILL, x + side * 0.10, yc - h / 2 - 0.09, zc, 0.16, 0.10, w + 0.20);
  }
  sideWindow(1, 0.45, 3.75, 1.20, 0.76);
  sideWindow(1, -1.00, 1.35, 1.10, 0.84);
  sideWindow(-1, -0.20, 3.60, 1.20, 0.78);
  // Bracketed outdoor condenser and its circular fan grille on the sunlit right wall.
  box(METAL, sideX + 0.055, 2.22, -1.16, 0.07, 0.07, 0.90);
  box(TRIM, sideX + 0.09, 2.50, -1.16, 0.15, 0.58, 0.82);
  box(METAL, sideX + 0.173, 2.50, -1.16, 0.025, 0.48, 0.70);
  cylinder(SHADOW, sideX + 0.155, 2.50, -1.16, 0.18, 0.022, { axis: 'x', seg: 10, res: 0.2 });
  cylinder(METAL, sideX + 0.17, 2.50, -1.16, 0.13, 0.018, { axis: 'x', seg: 10, res: 0.2 });
  cylinder(SHADOW, sideX + 0.18, 2.50, -1.16, 0.035, 0.02, { axis: 'x', seg: 8, res: 0.2 });
  for (const z of [-1.41, -0.91]) box(METAL, sideX + 0.06, 2.18, z, 0.04, 0.12, 0.05);
  // A tidy side-wall bicycle: thin wheels and a vermilion step-through frame.
  const bikeX = 3.23, wheelY = 0.22, rearWheel = -0.28, frontWheel = 0.59;
  for (const z of [rearWheel, frontWheel]) {
    cylinder(CHAR, bikeX, wheelY, z, 0.22, 0.035, { axis: 'x', seg: 12, res: 0.12 });
    cylinder(METAL, bikeX + 0.025, wheelY, z, 0.045, 0.02, { axis: 'x', seg: 8, res: 0.12 });
  }
  const frameX = bikeX + 0.055;
  const frameBar = (a, b) => {
    const dy = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dy, dz);
    const cy = (a[0] + b[0]) / 2, cz = (a[1] + b[1]) / 2;
    const p = box(RED, frameX, cy, cz, 0.035, len, 0.035);
    transform(p, { rotX: Math.atan2(dz, dy) * 180 / Math.PI, about: [frameX, cy, cz] });
  };
  const rear = [wheelY, rearWheel], crank = [0.25, -0.02], seat = [0.59, 0.06], steering = [0.61, 0.40], frontHub = [wheelY, frontWheel];
  frameBar(rear, crank); frameBar(crank, seat); frameBar(seat, rear);
  frameBar(seat, steering); frameBar(steering, frontHub); frameBar(frontHub, crank);
  box(CHAR, frameX, 0.70, 0.06, 0.20, 0.055, 0.09);
  box(METAL, frameX, 0.65, 0.40, 0.22, 0.035, 0.035);
  cylinder(METAL, frameX + 0.025, crank[0], crank[1], 0.055, 0.025, { axis: 'x', seg: 8, res: 0.1 });
  box(CHAR, frameX, 0.25, 0.16, 0.16, 0.025, 0.035);
  // Downpipe hugs the front-right corner, with three visible wall clips.
  cylinder(METAL, sideX + 0.02, 2.29, front - 0.03, 0.035, 4.50, { seg: 8, res: 0.4 });
  for (const y of [0.45, 2.66, 4.45]) box(METAL, sideX + 0.015, y, front - 0.035, 0.11, 0.045, 0.10);
  box(METAL, sideX + 0.025, 0.12, front - 0.20, 0.08, 0.08, 0.34);
  // Small exhaust louver and a quiet staff notice on the back elevation.
  const rearZ = bodyBack - 0.045;
  box(FRAME, -1.40, 2.57, rearZ, 0.82, 0.56, 0.08);
  box(SHADOW, -1.40, 2.57, rearZ - 0.05, 0.66, 0.37, 0.035);
  for (let i = 0; i < 5; i++) box(METAL, -1.40, 2.43 + i * 0.07, rearZ - 0.075, 0.59, 0.025, 0.025);
  print(INK, [8, 400, 496, 104], -0.62, 2.57, rearZ - 0.06, 1.10, 0.48, '-z');
  box(FRAME, 1.65, 1.09, rearZ, 0.96, 2.08, 0.10);
  box(DOOR, 1.65, 1.07, rearZ - 0.065, 0.82, 1.91, 0.08);
  box(BRASS, 1.39, 1.03, rearZ - 0.11, 0.035, 0.20, 0.04);
  box(BASE, 1.65, 0.08, rearZ - 0.095, 1.12, 0.16, 0.08);
  sideWindow(-1, 1.15, 1.55, 1.05, 0.78);

  // The rooftop room is a compact continuation of the original raised roof housing.
  const px = 0.48, pz = -0.12, pw = 2.08, pd = 1.54, eave = 5.22, roofThickness = 0.07;
  box(WALL, px, 5.00, pz, pw, 0.50, pd, { uv: 1.0 });
  box(TRIM, px, 4.77, pz, pw + 0.10, 0.09, pd + 0.10);
  // Small front-facing service window in the stair headroom.
  box(FRAME, px, 5.03, pz + pd / 2 + 0.025, 0.68, 0.27, 0.08);
  decal(GLASS, px, 5.03, pz + pd / 2 + 0.071, 0.55, 0.16, '+z');
  box(FRAME, px, 5.03, pz + pd / 2 + 0.093, 0.035, 0.16, 0.03);
  let rise = H - eave - roofThickness / 2;
  for (let i = 0; i < 5; i++) rise = H - eave - roofThickness * 0.5 * Math.cos(Math.atan2(rise, pd / 2));
  const run = pd / 2, slope = Math.hypot(run, rise), angle = Math.atan2(rise, run) * 180 / Math.PI;
  for (const side of [-1, 1]) {
    const slab = box(ROOF, 0, 0, 0, pw + 0.18, roofThickness, slope, { uv: 0.8 });
    transform(slab, { rotX: side * angle, move: [px, eave + rise / 2, pz + side * run / 2] });
  }
  triangle(WALL, [[px - pw / 2, eave, pz + pd / 2], [px + pw / 2, eave, pz + pd / 2], [px, eave + rise, pz + pd / 2]], [0, 0, 1]);
  triangle(WALL, [[px + pw / 2, eave, pz - pd / 2], [px - pw / 2, eave, pz - pd / 2], [px, eave + rise, pz - pd / 2]], [0, 0, -1]);
  box(ROOF, px, H - 0.022, pz, pw + 0.25, 0.044, 0.10);
  // Roof tank, exhaust stacks and ductwork stay low against the flat deck.
  cylinder(DOOR, -1.73, 4.97, -0.78, 0.17, 0.40, { seg: 10, bevel: 0.015, res: 0.25 });
  box(METAL, -1.73, 4.95, -0.78, 0.38, 0.025, 0.025);
  box(METAL, -1.73, 5.10, -0.78, 0.38, 0.025, 0.025);
  cylinder(METAL, 2.18, 4.97, -0.70, 0.075, 0.38, { seg: 8, res: 0.25 });
  cylinder(CHAR, 2.18, 5.17, -0.70, 0.13, 0.06, { seg: 8, res: 0.25 });
  cylinder(METAL, 2.28, 4.94, 0.65, 0.055, 0.28, { seg: 8, res: 0.25 });
  box(METAL, 2.28, 5.09, 0.65, 0.18, 0.03, 0.18);

  // Street details: freestanding menu, little bowls crate, plants and a two-hoop cycle stand.
  const menuX = -2.53, menuZ = front + 0.17;
  box(WOOD, menuX, 0.45, menuZ, 0.54, 0.70, 0.10);
  box(FRAME, menuX, 0.45, menuZ + 0.066, 0.48, 0.62, 0.035);
  print(INK, [8, 136, 248, 128], menuX, 0.45, menuZ + 0.088, 0.45, 0.58);
  for (const s of [-1, 1]) box(WOOD, menuX + s * 0.23, 0.18, menuZ + 0.05, 0.045, 0.36, 0.05);
  box(WOOD, 2.46, 0.20, front + 0.17, 0.50, 0.34, 0.32);
  for (let i = 0; i < 3; i++) box(SILL, 2.46, 0.30 + i * 0.11, front + 0.17, 0.43, 0.035, 0.25);
  for (const [x, top] of [[2.25, RED], [2.47, M['Warm sill stone']], [2.69, LEAF]]) {
    cylinder(TRIM, x, 0.48, front + 0.17, 0.09, 0.13, { seg: 8, res: 0.15 });
    cylinder(top, x, 0.56, front + 0.17, 0.065, 0.05, { seg: 8, res: 0.15 });
  }
  // A compact lidded waste bin fits beside the door without hiding the display glass.
  roundedBox(CHAR, -0.97, 0.21, front + 0.16, 0.30, 0.42, 0.28, 0.025, { seg: 1, res: 0.12 });
  box(METAL, -0.97, 0.445, front + 0.16, 0.34, 0.035, 0.31);
  box(FRAME, -0.97, 0.30, front + 0.305, 0.13, 0.075, 0.018);
  function potPlant(x, z, height = 0.78) {
    cylinder(POT, x, 0.15, z, 0.15, 0.30, { seg: 8, res: 0.2 });
    cylinder(SILL, x, 0.30, z, 0.17, 0.045, { seg: 8, res: 0.2 });
    cylinder(WOOD, x, 0.40, z, 0.025, 0.22, { seg: 6, res: 0.2 });
    box(LEAF, x - 0.10, height - 0.07, z - 0.03, 0.19, 0.25, 0.18);
    box(LEAF2, x + 0.08, height + 0.01, z + 0.025, 0.18, 0.23, 0.17);
    box(LEAF, x, height + 0.14, z - 0.015, 0.15, 0.22, 0.15);
  }
  potPlant(2.92, front + 0.16, 0.75);
  potPlant(-1.35, front + 0.16, 0.72);

  return { materials: mats, textures, bake: { rays: 48, far: 1.2, strength: 0.48 } };
}
