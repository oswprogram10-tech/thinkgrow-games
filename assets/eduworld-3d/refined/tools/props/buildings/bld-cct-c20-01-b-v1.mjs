// 한결 사무소: the original low entrance pavilion, offset five-level glazed
// addition, and little hipped rooftop room; dimensions remain in catalog metres.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, glassTexture, roofTexture, woodTexture, drawing } from '../../style.mjs';

const C = { render: 0, stone: 1, glass: 2, signs: 3, roof: 4, wood: 5,
  ivory: 6, teal: 7, sage: 8, navy: 9, steel: 10, brass: 11, clay: 12,
  leaf: 13, soil: 14, dark: 15, light: 16, mint: 17, peach: 18 };
const rgba = (color) => [...color.map((v) => v / 255), 1];
const css = (color) => `rgb(${color.join(',')})`;
const soft = { seg: 1, res: 20 };

function sign(x, y, z, w, h, crop, facing = '+z') {
  const p = decal(C.signs, x, y, z, w, h, facing);
  const [a, b, cw, ch] = crop, u0 = a / 512, u1 = (a + cw) / 512, v0 = b / 256, v1 = (b + ch) / 256;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
}

function plant(x, z, base, size = 1) {
  const h = 0.3 * size, r = 0.17 * size;
  cylinder(C.clay, x, base + h / 2, z, r, h, { seg: 8, res: 2 });
  cylinder(C.clay, x, base + h - 0.025 * size, z, r + 0.027 * size, 0.065 * size, { seg: 8, res: 2 });
  cylinder(C.soil, x, base + h + 0.009, z, r * 0.85, 0.018, { seg: 8, res: 2 });
  cylinder(C.leaf, x, base + h + 0.19 * size, z, 0.027 * size, 0.37 * size, { seg: 6, res: 2 });
  for (const [dx, dy, dz, a] of [[-0.10, 0.15, 0.01, -36], [0.10, 0.24, 0.01, 38], [-0.055, 0.35, -0.015, -22]]) {
    const p = box(C.leaf, x + dx * size, base + h + dy * size, z + dz * size, 0.19 * size, 0.085 * size, 0.14 * size);
    transform(p, { rotZ: a, about: [x + dx * size, base + h + dy * size, z] });
  }
}

function facade(angle, ox, oz, width, cols, occupied = false) {
  const place = (part) => transform(part, { rotY: angle, move: [ox, 0, oz] });
  const fb = (m, x, y, z, w, h, d) => place(box(m, x, y, z, w, h, d));
  const cell = width / cols, bottom = 2.62, pitch = 1.45;
  for (let row = 0; row < 5; row++) for (let col = 0; col < cols; col++) {
    const x = -width / 2 + cell * (col + 0.5), y0 = bottom + row * pitch;
    place(decal(C.glass, x, y0 + pitch / 2, 0.019, cell - 0.064, pitch - 0.12, '+z'));
    // Opaque office vignettes sit inside the proud frames and in front of the
    // glass backing; no alpha blending is needed by the town's game loader.
    if (occupied && (row + col * 2) % 4 === 0) {
      fb(C.wood, x, y0 + 0.32, 0.04, cell * 0.76, 0.055, 0.023);
      fb(C.navy, x + 0.08, y0 + 0.49, 0.044, 0.30, 0.24, 0.026);
      place(decal(C.mint, x + 0.08, y0 + 0.50, 0.060, 0.24, 0.16, '+z'));
      fb(C.steel, x + 0.08, y0 + 0.355, 0.046, 0.06, 0.07, 0.025);
      fb(C.peach, x - cell * 0.25, y0 + 0.42, 0.041, 0.12, 0.16, 0.023);
      fb(C.ivory, x - cell * 0.12, y0 + 0.42, 0.042, 0.07, 0.16, 0.023);
    }
    if ((row + col) % 3 === 1) {
      fb(C.ivory, x, y0 + 1.17, 0.036, cell - 0.17, 0.14, 0.024);
    }
  }
  for (let i = 0; i <= cols; i++) fb(C.ivory, -width / 2 + cell * i, 6.245, 0.074, 0.062, 7.25, 0.10);
  for (let row = 0; row <= 5; row++) {
    const y = bottom + pitch * row;
    fb(C.ivory, 0, y, 0.064, width + 0.10, 0.083, 0.10);
    if (row > 0 && row < 5) fb(C.stone, 0, y - 0.047, 0.096, width + 0.11, 0.04, 0.16);
  }
}

function hipRoof(cx, cz, y, w, d, height) {
  const bottom = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]];
  const top = bottom.map(([x, z]) => [x * 0.48, z * 0.22]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const vertices = [bottom[i], bottom[j], top[j], top[i]].map(([x, z], k) => [cx + x, y + (k > 1 ? height : 0), cz + z]);
    // Winding outward, with one normal per sloped roof face.
    const a = vertices[3].map((v, k) => v - vertices[0][k]), b = vertices[1].map((v, k) => v - vertices[0][k]);
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const length = Math.hypot(...n); n = n.map((v) => v / length);
    allParts().push({ material: C.roof, positions: vertices.flat(), normals: [...n, ...n, ...n, ...n],
      uvs: [0, 1, w / 2, 1, w / 2, 0, 0, 0], indices: [0, 3, 2, 0, 2, 1],
      box: { min: [Math.min(...vertices.map((v) => v[0])), y, Math.min(...vertices.map((v) => v[2]))],
        max: [Math.max(...vertices.map((v) => v[0])), y + height, Math.max(...vertices.map((v) => v[2]))] } });
  }
  box(C.roof, cx, y + height - 0.018, cz, w * 0.48, 0.036, d * 0.22);
}

export default async function make(row) {
  const W = row.w, D = row.d, front = row.entrance.z, cx = -0.6007, cz = -0.4125;
  // Original broad low podium; the ledges and canopy establish exact bounds.
  roundedBox(C.stone, 0, 0.09, -0.2625, 6.8244, 0.18, 4.5166, 0.025, soft);
  box(C.render, 0, 1.33, -0.225, 6.6744, 2.30, 4.4416, { uv: 2.2, res: 1.0 });
  box(C.stone, 0, 0.27, -0.225, 6.70, 0.18, 4.46);
  box(C.navy, 0, 2.535, -0.2625, 7.0744, 0.15, 4.7666);
  for (const side of [-1, 1]) box(C.ivory, side * (W / 2 - 0.05), 2.62, -0.2625, 0.10, 0.28, 4.7666);
  box(C.ivory, 0, 2.62, -D / 2 + 0.05, 7.0744, 0.28, 0.10);
  box(C.ivory, 0, 2.62, 2.1208, 7.0744, 0.28, 0.10);
  // A slim green sill line remembers the old unbroken teal curtain wall.
  box(C.stone, cx, 2.54, cz, 5.1558, 0.16, 3.6432);
  box(C.teal, cx, 6.245, cz, 5.0058, 7.25, 3.4932, { res: 1.3 });
  facade(0, cx, 1.3341, 5.0058, 4, true);
  facade(90, 1.9022, cz, 3.4932, 3, true);
  facade(180, cx, -2.1591, 5.0058, 4, false);
  facade(-90, -3.1036, cz, 3.4932, 3, false);
  // Upper roof terrace and its original small hipped rooftop room.
  box(C.navy, cx, 9.96, cz, 5.4058, 0.18, 3.8932);
  for (const s of [-1, 1]) {
    box(C.ivory, cx + s * 2.7029, 10.01, cz, 0.10, 0.28, 3.8932);
    box(C.ivory, cx, 10.01, cz + s * 1.9466, 5.4058, 0.28, 0.10);
  }
  box(C.stone, -0.9007, 10.02, -0.4625, 3.0534, 0.16, 2.4206);
  box(C.render, -0.9007, 10.70, -0.4625, 2.9034, 1.20, 2.2706, { uv: 1.5 });
  box(C.teal, -1.43, 10.61, 0.6878, 0.57, 1.02, 0.055);
  box(C.brass, -1.23, 10.60, 0.728, 0.05, 0.07, 0.032);
  for (let i = 0; i < 4; i++) box(C.navy, -0.34, 10.48 + i * 0.105, 0.6978, 0.54, 0.045, 0.045);
  box(C.roof, -0.9007, 11.30, -0.4625, 3.4034, 0.12, 2.7706);
  hipRoof(-0.9007, -0.4625, 11.36, 3.4034, 2.7706, row.h - 11.36);
  // Modest stainless water tank, low enough to preserve the hipped silhouette.
  for (const x of [1.08, 1.52]) box(C.navy, x, 10.16, -0.25, 0.09, 0.22, 0.57);
  cylinder(C.steel, 1.30, 10.62, -0.25, 0.35, 0.79, { seg: 10, res: 2 });
  for (const y of [10.30, 10.91]) cylinder(C.ivory, 1.30, y, -0.25, 0.365, 0.035, { seg: 10, res: 2 });
  cylinder(C.steel, 1.30, 11.05, -0.25, 0.17, 0.10, { seg: 10, res: 2 });
  cylinder(C.steel, 1.30, 10.15, -0.88, 0.055, 0.45, { seg: 8, res: 2 });
  box(C.steel, 1.30, 10.36, -0.56, 0.11, 0.10, 0.73);
  // Entrance exactly at the catalog's front-facing entrance plane.
  const dx = row.entrance.x;
  box(C.navy, dx, 1.18, front - 0.072, 1.18, 2.08, 0.11);
  box(C.wood, dx, 1.17, front - 0.027, 1.01, 1.98, 0.055, { uv: 1.3 });
  decal(C.glass, dx, 1.33, front + 0.002, 0.80, 1.39, '+z');
  for (const x of [-0.45, 0, 0.45]) box(C.teal, dx + x, 1.17, front + 0.017, 0.045, 1.98, 0.05);
  box(C.teal, dx, 0.56, front + 0.02, 0.94, 0.08, 0.05);
  box(C.brass, dx + 0.28, 1.12, front + 0.062, 0.035, 0.33, 0.04);
  for (const y of [0.99, 1.25]) box(C.brass, dx + 0.28, y, front + 0.036, 0.035, 0.04, 0.07);
  roundedBox(C.stone, dx, 0.055, front + 0.21, 1.40, 0.11, 0.67, 0.028, soft);
  roundedBox(C.stone, dx, 0.135, front + 0.07, 1.25, 0.09, 0.42, 0.023, soft);
  box(C.navy, dx, 0.185, front + 0.04, 0.86, 0.012, 0.27);
  // Original green awning, now a broad legible Korean office fascia.
  roundedBox(C.sage, 0, 2.34, (1.9658 + D / 2) / 2 - 0.0175, 4.0046, 0.16, D / 2 - 1.9658 - 0.035, 0.035, soft);
  box(C.teal, 0, 2.39, D / 2 - 0.049, 4.0046, 0.38, 0.09);
  sign(0, 2.39, D / 2 - 0.001, 3.77, 0.32, [4, 4, 504, 80]);
  for (const x of [-1.96, 1.96]) box(C.sage, x, 2.39, D / 2 - 0.047, 0.085, 0.38, 0.094);
  for (const x of [-1.62, 1.62]) box(C.navy, x, 2.19, 2.11, 0.05, 0.26, 0.29);
  // Reception windows with sills, internal ledges, books and a desk monitor.
  for (const [x, width] of [[-2.05, 1.44], [2.40, 1.10]]) {
    box(C.teal, x, 1.35, 2.035, width + 0.13, 1.10, 0.10);
    decal(C.glass, x, 1.36, 2.092, width, 0.94, '+z');
    box(C.ivory, x, 1.36, 2.119, 0.043, 0.98, 0.055);
    box(C.ivory, x, 1.82, 2.12, width + 0.08, 0.055, 0.06);
    roundedBox(C.stone, x, 0.815, 2.12, width + 0.23, 0.09, 0.25, 0.025, soft);
    box(C.wood, x, 1.04, 2.112, width * 0.86, 0.06, 0.029);
    box(C.navy, x + 0.26, 1.25, 2.115, 0.31, 0.25, 0.03);
    box(C.steel, x + 0.26, 1.085, 2.116, 0.06, 0.10, 0.03);
    for (let i = 0; i < 3; i++) box([C.sage, C.peach, C.ivory][i], x - 0.38 + i * 0.09, 1.18, 2.114, 0.07, 0.22, 0.026);
  }
  box(C.teal, 3.365, 1.34, -0.55, 0.075, 0.92, 1.55);
  decal(C.glass, 3.407, 1.34, -0.55, 1.39, 0.76, '+x');
  box(C.ivory, 3.42, 1.34, -0.55, 0.06, 0.82, 0.045);
  box(C.ivory, 3.42, 1.70, -0.55, 0.06, 0.06, 1.43);
  box(C.stone, 3.43, 0.84, -0.55, 0.23, 0.07, 1.68);
  // Address, tenant directory, warm wall lamp and a proper wall mailbox.
  box(C.navy, 0.79, 1.87, 2.061, 0.42, 0.25, 0.06);
  sign(0.79, 1.87, 2.096, 0.40, 0.225, [258, 112, 122, 54]);
  box(C.wood, 1.15, 1.34, 2.055, 0.79, 0.69, 0.08);
  sign(1.15, 1.34, 2.102, 0.72, 0.62, [4, 112, 238, 140]);
  box(C.navy, -0.77, 1.90, 2.08, 0.20, 0.31, 0.12);
  box(C.light, -0.77, 1.90, 2.148, 0.13, 0.20, 0.045);
  box(C.teal, 1.10, 0.77, 2.10, 0.38, 0.32, 0.17);
  box(C.navy, 1.10, 0.85, 2.195, 0.28, 0.024, 0.018);
  sign(0.01, 1.65, front + 0.034, 0.29, 0.13, [388, 112, 120, 54]);
  // Bench and planted frontage; every leg and pot meets the ground.
  for (const x of [1.96, 2.84]) {
    box(C.navy, x, 0.22, 2.35, 0.09, 0.44, 0.39);
    box(C.navy, x, 0.58, 2.18, 0.06, 0.59, 0.055);
  }
  for (const z of [2.23, 2.38, 2.53]) roundedBox(C.wood, 2.40, 0.46, z, 1.30, 0.075, 0.12, 0.022, soft);
  for (const y of [0.66, 0.82]) box(C.wood, 2.40, y, 2.19, 1.30, 0.11, 0.065);
  plant(-1.04, 2.31, 0, 0.82); plant(-3.06, 2.30, 0, 1.06);
  // Ground-floor terrace: supported condenser, service rails and planters.
  box(C.steel, 2.29, 2.98, -0.22, 0.64, 0.56, 0.86);
  for (const z of [-0.48, 0.04]) box(C.navy, 2.29, 2.65, z, 0.58, 0.10, 0.08);
  cylinder(C.navy, 2.619, 2.98, -0.20, 0.20, 0.025, { axis: 'x', seg: 10, res: 2 });
  for (let i = -2; i <= 2; i++) box(C.steel, 2.64, 2.98 + i * 0.065, -0.20, 0.025, 0.02, 0.35);
  for (const y of [2.89, 3.05]) box(C.steel, 1.98, y, -0.22, 0.20, 0.04, 0.05);
  plant(2.65, 0.88, 2.61, 0.83); plant(2.65, 1.52, 2.61, 0.68);
  for (const z of [-1.67, 0.48, 1.78]) box(C.teal, 3.28, 2.99, z, 0.045, 0.76, 0.045);
  for (const y of [2.88, 3.35]) box(C.teal, 3.28, y, 0.055, 0.045, 0.04, 3.49);
  // Rainwater route: all pipes finish on a roof or at ground level.
  cylinder(C.steel, 2.00, 6.27, -2.22, 0.035, 7.32, { seg: 8, res: 20 });
  for (const y of [3.10, 5.95, 9.45]) box(C.navy, 1.958, y, -2.18, 0.15, 0.05, 0.11);
  cylinder(C.steel, 3.23, 1.36, -2.52, 0.044, 2.50, { seg: 8, res: 20 });
  for (const y of [0.50, 2.30]) box(C.navy, 3.23, y, -2.469, 0.12, 0.05, 0.12);
  box(C.steel, 2.50, 2.58, -2.52, 1.53, 0.09, 0.09);
  box(C.steel, 2.00, 2.59, -2.37, 0.09, 0.09, 0.32);
  // Back-of-house meter, grille, two recycling bins and a small service door.
  box(C.teal, 2.24, 1.16, -2.471, 0.79, 1.97, 0.055);
  box(C.brass, 2.01, 1.12, -2.512, 0.04, 0.20, 0.04);
  box(C.steel, 0.87, 1.59, -2.49, 0.38, 0.51, 0.13);
  box(C.navy, 0.87, 1.66, -2.564, 0.22, 0.15, 0.028);
  for (let i = 0; i < 5; i++) box(C.navy, -1.27, 1.24 + i * 0.10, -2.464, 1.12, 0.04, 0.055);
  for (const [x, material] of [[-2.79, C.sage], [-2.17, C.teal]]) {
    box(material, x, 0.35, -2.56, 0.48, 0.70, 0.22);
    roundedBox(C.navy, x, 0.73, -2.56, 0.52, 0.07, 0.24, 0.025, soft);
    sign(x, 0.40, -2.684, 0.28, 0.22, [258, 178, 122, 70], '-z');
  }

  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${css(P.ivory)}"/>
    <rect x="4" y="4" width="504" height="80" rx="7" fill="${css(P.teal)}"/>
    <path d="M23 60V27h19V18h17v42M34 37h4m-4 9h4m12-17h4m-4 10h4m-4 10h4" fill="none" stroke="${css(P.ivory)}" stroke-width="4"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${css(P.ivory)}">
      <text x="279" y="65" font-size="53" letter-spacing="6">한결 사무소</text>
    </g>
    <rect x="4" y="112" width="238" height="140" rx="5" fill="${css(P.cream)}" stroke="${css(P.teal)}" stroke-width="4"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${css(P.navy)}">
      <text x="123" y="142" font-size="23">한결 사무소</text>
      <path d="M20 154H225" stroke="${css(P.sand)}" stroke-width="3"/>
      <text x="123" y="181" font-size="21">기획 · 설계</text>
      <text x="123" y="216" font-size="21">상담 · 업무</text>
      <text x="123" y="241" font-size="16">평일 09:00 — 18:00</text>
    </g>
    <rect x="258" y="112" width="122" height="54" rx="6" fill="${css(P.navy)}"/>
    <text x="319" y="153" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="39" fill="${css(P.ivory)}">12-3</text>
    <rect x="388" y="112" width="120" height="54" rx="5" fill="${css(P.cream)}"/>
    <text x="448" y="149" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="32" fill="${css(P.teal)}">상담중</text>
    <rect x="258" y="178" width="122" height="70" rx="5" fill="${css(P.ivory)}"/>
    <text x="319" y="205" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="23" fill="${css(P.teal)}">분리</text>
    <text x="319" y="236" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="23" fill="${css(P.teal)}">수거</text>
  </svg>`;
  return {
    materials: [
      { name: 'Warm cream plaster', texture: 0 }, { name: 'Sand concrete sills and steps', texture: 1 },
      { name: 'Opaque teal office glass', texture: 2 }, { name: 'Korean office sign atlas', texture: 3 },
      { name: 'Slate blue hipped roof', texture: 4 }, { name: 'Birch door and bench', texture: 5 },
      ...[['Ivory window frames', P.ivory], ['Teal painted metal', P.teal], ['Sage canopy and bin', P.sage],
        ['Navy shadows', P.navy], ['Stainless steel', P.steel], ['Brass handles', P.brass],
        ['Clay flower pots', P.clay], ['Sage foliage', P.sage], ['Pot soil', P.charcoal],
        ['Dark seals', P.charcoal], ['Warm entrance light', P.butter], ['Mint office folders', P.mint],
        ['Peach office folders', P.peach]].map(([name, color]) => ({ name, color: rgba(color) })),
    ],
    textures: [await plasterTexture(P.cream, { size: 128 }), await concreteTexture(P.sand, { size: 128 }),
      await glassTexture({ tint: P.teal.map((v, i) => (v + P.mint[i]) / 2), curtain: P.ivory, size: 128 }), await drawing(atlas, 512, 256),
      await roofTexture(P.navy, { size: 128, rows: 6 }), await woodTexture('birch', { size: 128, marks: false })],
    bake: { rays: 48, far: 1.2, strength: 0.43 },
  };
}
