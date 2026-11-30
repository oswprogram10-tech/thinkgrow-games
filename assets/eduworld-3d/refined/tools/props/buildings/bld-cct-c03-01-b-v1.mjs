// 백반집 · B · 확장·구조변형: the original two-storey diner with a wraparound awning,
// broad parapet roof and small raised roof room, refreshed as a warm, busy neighbourhood shop.
import { box, roundedBox, cylinder, prism, decal } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const font = 'WenQuanYi Zen Hei';

const foodWindows = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
  <g transform="translate(0 0)">
    <rect width="256" height="256" fill="#dce9e6"/><rect x="10" y="14" width="236" height="26" fill="#fff9ee" opacity=".9"/>
    <path d="M0 178 Q60 162 128 178 T256 178 V256 H0Z" fill="#d9c7a8"/>
    <rect x="17" y="170" width="222" height="9" rx="3" fill="#98795d"/>
    <ellipse cx="62" cy="151" rx="39" ry="24" fill="#fff8e9" stroke="#b8aa91" stroke-width="5"/><ellipse cx="62" cy="148" rx="29" ry="15" fill="#80a96e"/>
    <circle cx="50" cy="146" r="8" fill="#edc877"/><circle cx="69" cy="151" r="7" fill="#f1eee0"/><circle cx="78" cy="143" r="6" fill="#c86f59"/>
    <ellipse cx="145" cy="145" rx="36" ry="25" fill="#fff8e9" stroke="#b8aa91" stroke-width="5"/><ellipse cx="145" cy="141" rx="27" ry="16" fill="#d49a68"/>
    <path d="M125 140q20 15 41 0 M131 132q15 8 28 0" fill="none" stroke="#f4d88c" stroke-width="5"/>
    <ellipse cx="207" cy="151" rx="29" ry="21" fill="#fff8e9" stroke="#b8aa91" stroke-width="5"/><ellipse cx="207" cy="147" rx="21" ry="13" fill="#739c69"/>
    <circle cx="200" cy="145" r="6" fill="#e7b865"/><circle cx="214" cy="150" r="6" fill="#ca7861"/>
    <rect x="23" y="194" width="210" height="8" fill="#a98c68"/><rect x="28" y="204" width="5" height="34" fill="#98795d"/><rect x="223" y="204" width="5" height="34" fill="#98795d"/>
    <path d="M18 22 L42 22 L0 150 L0 112Z M156 42 L174 42 L124 166 L111 166Z" fill="#fff" opacity=".32"/>
    <text x="128" y="31" font-family="${font}" font-size="19" text-anchor="middle" fill="#526f68">오늘의 반찬</text>
  </g>
  <g transform="translate(256 0)">
    <rect width="256" height="256" fill="#e7dfcc"/><rect x="14" y="18" width="228" height="220" rx="9" fill="#f2e7cd" stroke="#a77b5d" stroke-width="8"/>
    <rect x="25" y="30" width="206" height="50" rx="5" fill="#738d78"/>
    <text x="128" y="64" font-family="${font}" font-size="28" text-anchor="middle" fill="#fff7e8">오늘의 밥상</text>
    <path d="M38 95 H218 M38 149 H218 M38 203 H218" stroke="#c8b28d" stroke-width="3"/>
    <text x="42" y="126" font-family="${font}" font-size="25" fill="#705844">제육볶음</text><text x="215" y="126" font-family="${font}" font-size="21" text-anchor="end" fill="#a0644f">8,000</text>
    <text x="42" y="180" font-family="${font}" font-size="25" fill="#705844">된장찌개</text><text x="215" y="180" font-family="${font}" font-size="21" text-anchor="end" fill="#a0644f">7,500</text>
    <text x="128" y="226" font-family="${font}" font-size="15" text-anchor="middle" fill="#8d7860">밥과 반찬은 매일 직접 만들어요</text>
  </g>
  <g transform="translate(0 256)">
    <rect width="256" height="256" fill="#e1ece8"/><rect x="18" y="24" width="220" height="208" rx="12" fill="#fffaf0" stroke="#8eac9b" stroke-width="7"/>
    <circle cx="128" cy="91" r="36" fill="#8eac9b"/><path d="M91 91 Q128 119 165 91 M103 72 Q128 59 153 72" fill="none" stroke="#fffaf0" stroke-width="7"/>
    <text x="128" y="161" font-family="${font}" font-size="27" text-anchor="middle" fill="#56736a">영업중</text>
    <text x="128" y="198" font-family="${font}" font-size="17" text-anchor="middle" fill="#806d58">11:00 - 20:30</text>
  </g>
  <g transform="translate(256 256)">
    <rect width="256" height="256" fill="#dce5e1"/><rect x="18" y="40" width="220" height="176" rx="10" fill="#faf5e8" stroke="#829b90" stroke-width="7"/>
    <text x="128" y="111" font-family="${font}" font-size="39" text-anchor="middle" fill="#526b62">03-01</text>
    <text x="128" y="159" font-family="${font}" font-size="20" text-anchor="middle" fill="#927d61">정겨운 한 끼</text>
  </g>
</svg>`;

export default async function make(row) {
  const { w, d, h } = row;
  const materials = [], textures = [], M = {};
  const color = (name, c) => { M[name] = materials.push({ name, color: rgb(c) }) - 1; };
  const tex = (name, image) => { textures.push(image); M[name] = materials.push({ name, texture: textures.length - 1 }) - 1; };
  const wall = [238, 229, 207], trim = P.ivory, fascia = [172, 113, 86];
  const storeyLine = [221, 211, 187];

  tex('Plaster', await plasterTexture(wall, { seed: 103, size: 256 }));
  tex('Roof tile', await roofTexture([110, 132, 137], { rows: 8, seed: 105, size: 256 }));
  tex('Window glass', await glassTexture({ tint: [173, 204, 210], curtain: [238, 231, 214], seed: 107, size: 128 }));
  const stripes = Array.from({ length: 10 }, (_, i) => `<rect x="${i * 16}" y="0" width="16" height="64" fill="${hex(i % 2 ? P.ivory : P.sage)}"/>`).join('');
  tex('Striped awning', await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="160" height="64">${stripes}</svg>`, 160, 64));
  const signSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="144"><rect width="512" height="144" rx="12" fill="${hex([84, 121, 108])}"/><rect x="7" y="7" width="498" height="130" rx="9" fill="none" stroke="${hex(P.ivory)}" stroke-width="4"/>
    <circle cx="57" cy="72" r="34" fill="${hex(P.ivory)}"/><path d="M31 72 Q57 94 83 72 M39 59 Q57 46 75 59" fill="none" stroke="${hex(P.sage)}" stroke-width="6"/>
    <text x="302" y="77" font-family="${font}" font-size="52" font-weight="bold" text-anchor="middle" fill="#fffaf0">백반집</text>
    <text x="302" y="117" font-family="${font}" font-size="22" text-anchor="middle" fill="#f2e4c9">집밥 · 제육 · 된장찌개</text></svg>`;
  tex('Diner sign', await drawing(signSvg, 512, 144));
  tex('Food and notices', await drawing(foodWindows, 512, 512));

  for (const [name, c] of Object.entries({
    Ivory: trim, WallAccent: P.sand, Roof: [111, 132, 137], Door: [78, 126, 120],
    Metal: P.steel, DarkMetal: P.charcoal, Wood: WOODS.oak.base, WoodDark: [147, 110, 78],
    AwningEdge: fascia, Awning: P.sage, Stone: [197, 190, 177], Step: [218, 211, 196],
    GlassFrame: [238, 237, 220], Gold: P.brass, Light: P.butter, Planter: [194, 139, 112],
    Leaf: P.sage, Leaf2: [144, 181, 130], Bowl: P.ivory, Soup: [199, 129, 83],
    BlueTank: P.sky, SignBack: [84, 121, 108], Bench: WOODS.oak.base, Rubber: [91, 94, 91],
  })) color(name, c);

  const b = (key, x, y, z, bw, bh, bd, options) => box(M[key], x, y, z, bw, bh, bd, options);
  const rb = (key, x, y, z, bw, bh, bd, radius = 0.04) => roundedBox(M[key], x, y, z, bw, bh, bd, radius, { seg: 2, res: 0.12 });
  const cyl = (key, x, y, z, r, length, options = {}) => cylinder(M[key], x, y, z, r, length, options);
  const picture = (key, x, y, z, pw, ph, facing = '+z', cell = null) => {
    const p = decal(M[key], x, y, z, pw, ph, facing);
    if (cell !== null) {
      const col = cell % 2, rowN = Math.floor(cell / 2), u0 = col / 2, u1 = (col + 1) / 2;
      const v0 = rowN / 2, v1 = (rowN + 1) / 2;
      p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
    }
    return p;
  };

  // The broad two-storey cream body preserves the original compact box and its street-facing front.
  const front = row.entrance?.z ?? 2.1109;
  const back = -d / 2 + 0.11;
  const bodyW = w - 0.49, bodyH = 4.48, bodyD = front - back;
  const bodyX = 0, bodyZ = (front + back) / 2;
  const wallFace = front;
  b('Plaster', bodyX, bodyH / 2, bodyZ, bodyW, bodyH, bodyD, { uv: 2.1, res: 0.78 });
  // Stone plinth and a fine floor line distinguish the restaurant's two levels.
  b('Stone', 0, 0.12, bodyZ, bodyW + 0.07, 0.24, bodyD + 0.06, { uv: 1.1 });
  b('WallAccent', 0, 2.50, wallFace + 0.035, bodyW + 0.025, 0.12, 0.08);
  b('Ivory', 0, 2.59, wallFace + 0.04, bodyW + 0.03, 0.035, 0.085);

  // Flat parapet and roof deck, with the little raised roof room and slate cap from the original silhouette.
  b('Roof', 0, 4.54, bodyZ, bodyW + 0.12, 0.12, bodyD + 0.12, { uv: 1.4 });
  const parapetY = 4.70;
  for (const z of [front + 0.03, back - 0.05]) b('Ivory', 0, parapetY, z, bodyW + 0.22, 0.30, 0.12);
  for (const x of [-bodyW / 2 - 0.05, bodyW / 2 + 0.05]) b('Ivory', x, parapetY, bodyZ, 0.12, 0.30, bodyD + 0.08);
  b('Roof', -0.10, 4.82, -0.56, 2.25, 0.46, 1.55);
  b('Plaster', -0.10, 4.86, -0.56, 2.10, 0.48, 1.42);
  // A small front dormer window on the raised roof room.
  const capFront = -0.56 + 1.42 / 2;
  decal(M.GlassFrame, -0.10, 4.86, capFront + 0.018, 0.48, 0.29, '+z');
  b('Roof', -0.10, 4.86, capFront + 0.04, 0.045, 0.30, 0.04);
  b('Roof', -0.10, 4.86, capFront + 0.04, 0.50, 0.035, 0.04);
  prism(M['Roof tile'], M.Plaster, -0.10, 4.984906206037839, -0.56, 2.48, 1.74, h - 5.02, { ridge: 'x', slab: 0.09, res: 0.7, uv: 1.1 });

  // Main front entrance: the slab's outer face falls on the catalog entrance point and faces +z.
  const ex = row.entrance?.x ?? -0.1375, doorZ = front;
  const doorW = 0.94, doorH = 2.08;
  b('Ivory', ex - doorW / 2 - 0.055, 1.12, doorZ + 0.045, 0.11, 2.20, 0.08);
  b('Ivory', ex + doorW / 2 + 0.055, 1.12, doorZ + 0.045, 0.11, 2.20, 0.08);
  b('Ivory', ex, 2.24, doorZ + 0.045, doorW + 0.22, 0.10, 0.08);
  b('Door', ex, doorH / 2 + 0.08, doorZ - 0.0125, doorW, doorH, 0.045);
  decal(M['Window glass'], ex, 1.48, doorZ + 0.014, 0.62, 0.79, '+z');
  b('Ivory', ex, 1.48, doorZ + 0.04, 0.035, 0.83, 0.035);
  b('Ivory', ex, 1.48, doorZ + 0.04, 0.66, 0.035, 0.035);
  b('Gold', ex + 0.30, 1.05, doorZ + 0.044, 0.045, 0.045, 0.045);
  b('Gold', ex - 0.02, 0.42, doorZ + 0.047, 0.78, 0.14, 0.018);
  // Welcome sticker, brass number plate, warm lamp, doormat and two shallow stone steps.
  picture('Food and notices', ex - 0.20, 1.58, doorZ + 0.05, 0.28, 0.18, '+z', 2);
  picture('Food and notices', ex - 0.67, 1.93, doorZ + 0.05, 0.33, 0.22, '+z', 3);
  b('DarkMetal', ex + 0.66, 1.89, doorZ + 0.055, 0.08, 0.30, 0.06);
  b('Light', ex + 0.66, 1.89, doorZ + 0.092, 0.065, 0.22, 0.045);
  rb('WoodDark', ex, 0.022, doorZ + 0.22, 0.82, 0.035, 0.34, 0.025);
  b('Step', ex, 0.06, doorZ + 0.17, 1.28, 0.12, 0.36);
  b('Step', ex, 0.12, doorZ + 0.03, 1.10, 0.10, 0.22);

  // Framed picture windows: opaque panes carry the display and soft reflection, with real projecting sills.
  const frontWindow = (x, y, ww, wh, atlasCell = null) => {
    const z = wallFace + 0.038, t = 0.065;
    if (atlasCell === null) decal(M['Window glass'], x, y, z, ww, wh, '+z');
    else picture('Food and notices', x, y, z, ww, wh, '+z', atlasCell);
    for (const side of [-1, 1]) b('GlassFrame', x + side * (ww / 2 + t / 2), y, z + 0.018, t, wh + 0.13, 0.075);
    b('GlassFrame', x, y + wh / 2 + t / 2, z + 0.018, ww + 2 * t, t, 0.075);
    b('GlassFrame', x, y - wh / 2 - t / 2, z + 0.018, ww + 2 * t, t, 0.075);
    b('GlassFrame', x, y, z + 0.024, 0.035, wh, 0.05);
    b('GlassFrame', x, y + wh * 0.04, z + 0.024, ww, 0.035, 0.05);
    b('Stone', x, y - wh / 2 - 0.12, z + 0.065, ww + 0.22, 0.07, 0.17);
    b('Ivory', x, y - wh / 2 - 0.08, z + 0.066, ww + 0.18, 0.025, 0.17);
    b('Stone', x, y + wh / 2 + 0.105, z + 0.035, ww + 0.12, 0.035, 0.11);
  };
  frontWindow(-1.91, 1.38, 1.34, 1.04, 0);
  frontWindow(1.73, 1.38, 1.34, 1.04, 0);
  for (const [x, width] of [[-1.94, 1.00], [-0.10, 1.00], [1.78, 1.00]]) frontWindow(x, 3.62, width, 1.04);
  // Flower boxes soften the upper facade and tuck into the outer sills, clear of the name board.
  for (const x of [-1.94, 1.78]) {
    b('WoodDark', x, 2.89, wallFace + 0.12, 0.78, 0.14, 0.20);
    b('Wood', x, 2.96, wallFace + 0.12, 0.82, 0.035, 0.22);
    for (let i = 0; i < 5; i++) {
      const px = x - 0.29 + i * 0.145;
      b(i % 2 ? 'Leaf' : 'Leaf2', px, 3.055 + (i % 2) * 0.018, wallFace + 0.13, 0.13, 0.12, 0.12);
      if (i === 1 || i === 4) cyl('Light', px, 3.13, wallFace + 0.14, 0.035, 0.035, { seg: 8, res: 0.08 });
    }
  }

  // Narrow menu frame sits between the entry and the right-hand serving window.
  b('WoodDark', 0.70, 1.38, wallFace + 0.055, 0.47, 0.75, 0.065);
  picture('Food and notices', 0.70, 1.38, wallFace + 0.093, 0.39, 0.66, '+z', 1);

  // The restaurant name is clearly visible above the street awning; metal cleats and a warm downlight finish it.
  rb('SignBack', ex, 2.77, wallFace + 0.095, 2.10, 0.60, 0.13, 0.055);
  decal(M['Diner sign'], ex, 2.77, wallFace + 0.166, 2.00, 0.52, '+z');
  for (const x of [ex - 0.75, ex + 0.75]) b('Metal', x, 2.45, wallFace + 0.08, 0.055, 0.24, 0.055);
  b('DarkMetal', ex, 3.09, wallFace + 0.10, 1.48, 0.045, 0.035);
  b('Light', ex, 3.12, wallFace + 0.16, 0.30, 0.05, 0.10);

  // Long striped storefront canopy with the original timber posts; its leading edge sets the catalog width/depth.
  const awY = 2.37, awZ = 2.3659, awD = 0.34;
  b('Striped awning', 0, awY, awZ, w, 0.075, awD, { uv: 0.75 });
  b('AwningEdge', 0, awY - 0.055, 2.513, w - 0.06, 0.13, 0.045, { uv: 0.8 });
  b('Ivory', 0, awY - 0.112, 2.5119, w - 0.12, 0.018, 0.048);
  for (const x of [-2.86, 2.86]) {
    b('Wood', x, 1.16, 2.41, 0.10, 2.30, 0.10);
    b('Gold', x, 0.11, 2.41, 0.18, 0.12, 0.18);
    b('WoodDark', x, 2.27, 2.41, 0.16, 0.10, 0.16);
  }
  // The red/sage canopy wraps down both side elevations just like the source model.
  for (const side of [-1, 1]) {
    const cx = side * (w / 2 - 0.17), cz = 0.77, sd = 2.84;
    b('Striped awning', cx, awY, cz, 0.34, 0.075, sd, { uv: 0.75 });
    b('AwningEdge', side * (w / 2 - 0.025), awY - 0.045, cz, 0.045, 0.12, sd - 0.05, { uv: 0.8 });
    for (const z of [1.94, -0.40]) {
      b('Wood', side * (w / 2 - 0.07), 1.16, z, 0.10, 2.30, 0.10);
      b('Gold', side * (w / 2 - 0.07), 0.11, z, 0.13, 0.12, 0.13);
    }
  }

  // A low seating ledge and two outdoor banchan bowls bring the frontage to life without blocking the door.
  b('Wood', 2.00, 0.40, 2.25, 0.82, 0.075, 0.30);
  for (const x of [1.70, 2.30]) b('WoodDark', x, 0.20, 2.25, 0.055, 0.36, 0.24);
  b('Bench', 2.00, 0.48, 2.25, 0.66, 0.08, 0.23);
  // A low timber display crate gives the little side-dish bowls a grounded countertop.
  b('WoodDark', -1.19, 0.125, 2.34, 0.76, 0.25, 0.30);
  b('Wood', -1.19, 0.26375, 2.34, 0.80, 0.0275, 0.34);
  for (const [x, fill] of [[-1.40, 'Leaf'], [-1.19, 'Soup'], [-0.98, 'BlueTank']]) {
    cyl('Bowl', x, 0.30, 2.34, 0.105, 0.045, { seg: 10, res: 0.08 });
    cyl(fill, x, 0.33, 2.34, 0.078, 0.025, { seg: 10, res: 0.08 });
  }
  // Potted leafy herbs at both ends, each seated on the pavement under the canopy.
  for (const x of [-2.48, 2.54]) {
    cyl('Planter', x, 0.15, 2.29, 0.18, 0.30, { seg: 10, res: 0.08 });
    cyl('WoodDark', x, 0.3175, 2.29, 0.19, 0.035, { seg: 10, res: 0.08 });
    b('Leaf', x, 0.48, 2.29, 0.28, 0.30, 0.27);
    b('Leaf2', x - 0.07, 0.62, 2.29, 0.20, 0.22, 0.18);
    b('Leaf2', x + 0.07, 0.60, 2.29, 0.19, 0.20, 0.19);
  }
  // A tiny freestanding menu easel on the right, angled only by its feet; board remains readable from the street.
  b('WoodDark', 1.04, 0.55, 2.34, 0.48, 0.67, 0.065);
  picture('Food and notices', 1.04, 0.55, 2.378, 0.39, 0.57, '+z', 1);
  for (const x of [0.86, 1.22]) b('Wood', x, 0.19, 2.37, 0.045, 0.38, 0.07);

  // Side-window helper: the glazing and sills follow the viewer-facing +/-x walls.
  const sideWindow = (side, z, y, ww, wh) => {
    const faceX = side * (bodyW / 2), out = side * 0.04, t = 0.06;
    decal(M['Window glass'], faceX + out, y, z, ww, wh, side > 0 ? '+x' : '-x');
    for (const q of [-1, 1]) b('GlassFrame', faceX + side * 0.065, y, z + q * (ww / 2 + t / 2), 0.08, wh + 0.12, t);
    b('GlassFrame', faceX + side * 0.065, y + wh / 2 + t / 2, z, 0.08, t, ww + 2 * t);
    b('GlassFrame', faceX + side * 0.065, y - wh / 2 - t / 2, z, 0.08, t, ww + 2 * t);
    b('GlassFrame', faceX + side * 0.07, y, z, 0.08, wh, 0.035);
    b('Stone', faceX + side * 0.105, y - wh / 2 - 0.12, z, 0.17, 0.07, ww + 0.20);
  };
  sideWindow(1, -0.12, 3.60, 1.05, 1.00);
  sideWindow(-1, -0.12, 3.60, 1.05, 1.00);
  sideWindow(1, 0.88, 1.42, 0.93, 0.98);
  sideWindow(-1, 0.88, 1.42, 0.93, 0.98);

  // Right-side outdoor AC with fan grille, brackets and a short drain hose.
  const sideX = bodyW / 2;
  b('Ivory', sideX + 0.13, 3.23, -1.23, 0.22, 0.48, 0.72);
  b('Metal', sideX + 0.236, 3.23, -1.23, 0.012, 0.34, 0.56);
  cyl('DarkMetal', sideX + 0.23, 3.23, -1.23, 0.16, 0.012, { axis: 'x', seg: 10, res: 0.07 });
  cyl('Metal', sideX + 0.23, 3.23, -1.23, 0.11, 0.012, { axis: 'x', seg: 10, res: 0.07 });
  b('Metal', sideX + 0.14, 2.99, -1.42, 0.20, 0.045, 0.07);
  b('Metal', sideX + 0.14, 2.99, -1.04, 0.20, 0.045, 0.07);

  // Corner gutters, drainpipes and house meters make the rear and side elevations feel inhabited.
  const pipeX = bodyW / 2 + 0.04, pipeZ = back + 0.12;
  cyl('Metal', pipeX, 2.30, pipeZ, 0.035, 4.32, { seg: 8, res: 0.08 });
  for (const y of [0.55, 1.75, 2.95, 4.16]) b('DarkMetal', pipeX - 0.035, y, pipeZ, 0.12, 0.035, 0.06);
  cyl('Metal', pipeX, 0.18, pipeZ + 0.13, 0.035, 0.30, { axis: 'z', seg: 8, res: 0.08 });
  b('Metal', -bodyW / 2 - 0.055, 1.42, 0.92, 0.10, 0.40, 0.30);
  b('Ivory', -bodyW / 2 - 0.11, 1.43, 0.92, 0.035, 0.26, 0.20);
  b('DarkMetal', -bodyW / 2 - 0.08, 1.32, 0.92, 0.06, 0.035, 0.12);

  // Back service door and a grilled kitchen window; the front remains the sole public entrance.
  const rearFace = back;
  b('Ivory', 1.35, 1.12, rearFace - 0.04, 1.03, 2.18, 0.08);
  b('Door', 1.35, 1.08, rearFace - 0.065, 0.86, 1.94, 0.035);
  decal(M['Window glass'], 1.35, 1.53, rearFace - 0.088, 0.43, 0.52, '-z');
  b('Ivory', 1.35, 1.53, rearFace - 0.075, 0.035, 0.55, 0.03);
  b('Gold', 1.08, 1.00, rearFace - 0.075, 0.025, 0.22, 0.035);
  b('Step', 1.35, 0.055, rearFace - 0.05, 1.20, 0.11, 0.10);
  // Small back service window.
  const serviceX = -1.10;
  decal(M['Window glass'], serviceX, 1.45, rearFace - 0.035, 1.00, 0.76, '-z');
  b('GlassFrame', serviceX - 0.54, 1.45, rearFace - 0.06, 0.07, 0.85, 0.06);
  b('GlassFrame', serviceX + 0.54, 1.45, rearFace - 0.06, 0.07, 0.85, 0.06);
  b('GlassFrame', serviceX, 1.86, rearFace - 0.06, 1.15, 0.07, 0.06);
  b('GlassFrame', serviceX, 1.04, rearFace - 0.06, 1.15, 0.07, 0.06);

  // Roof-top Korean water tank and two kitchen exhausts, tucked below the tiled roofline.
  for (const x of [2.12, 2.42]) for (const z of [-1.48, -1.18]) b('Metal', x, 4.74, z, 0.035, 0.28, 0.035);
  b('BlueTank', 2.27, 4.98, -1.33, 0.54, 0.36, 0.52);
  b('Ivory', 2.27, 5.1825, -1.33, 0.57, 0.045, 0.55);
  for (const x of [-1.86, 1.40]) {
    cyl('Metal', x, 4.91, -1.75, 0.065, 0.62, { seg: 8, res: 0.08 });
    b('DarkMetal', x, 5.238, -1.75, 0.20, 0.035, 0.20);
  }

  // A modest bicycle hoop beside the wraparound canopy on the right approach.
  for (const x of [2.25, 2.72]) {
    cyl('Metal', x, 0.19, 1.97, 0.018, 0.38, { seg: 8, res: 0.08 });
    cyl('Metal', x, 0.19, 2.10, 0.018, 0.38, { axis: 'z', seg: 8, res: 0.08 });
  }
  cyl('Metal', 2.485, 0.34, 2.10, 0.018, 0.47, { axis: 'x', seg: 8, res: 0.08 });

  return { materials, textures, bake: { rays: 48, far: 1.05, strength: 0.45 } };
}
