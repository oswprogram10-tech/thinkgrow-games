// The original two-storey cafe: cream block, wraparound clay veranda, three upper
// front windows, and an offset gabled roof room. All dimensions remain in metres.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, plasterTexture, brickTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const P = PALETTE;
const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const deepTeal = mix(P.teal, P.charcoal, 0.47);
const css = c => `rgb(${c.join(',')})`;
const rgba = c => [...c.map(v => v / 255), 1];
const M = { plaster: 0, brick: 1, roof: 2, wood: 3, glass: 4, atlas: 5, ivory: 6, teal: 7,
  clay: 8, sage: 9, dark: 10, brass: 11, steel: 12, sand: 13, leaf: 14, peach: 15 };
const crops = { sign: [0, 0, 256, 64], bakery: [0, 64, 128, 112], room: [128, 64, 128, 112],
  menu: [0, 176, 100, 80], open: [100, 176, 80, 32], address: [180, 176, 76, 32], cup: [100, 208, 80, 48], recycle: [180, 208, 76, 48] };

function picture(crop, x, y, z, w, h, facing = '+z') {
  const part = decal(M.atlas, x, y, z, w, h, facing), [u, v, cw, ch] = crops[crop];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (u + part.uvs[i] * cw) / 256;
    part.uvs[i + 1] = (v + part.uvs[i + 1] * ch) / 256;
  }
  return part;
}

async function cafeAtlas(glass) {
  // The painted interiors are deliberately opaque; no transparency is used in game.
  const c = Object.fromEntries(Object.entries(P).map(([key, value]) => [key, css(value)]));
  const glassUrl = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><clipPath id="a"><rect x="1" y="65" width="126" height="110"/></clipPath>
      <clipPath id="b"><rect x="129" y="65" width="126" height="110"/></clipPath></defs>
    <rect width="256" height="256" fill="${c.cream}"/>
    <rect x="0" y="0" width="256" height="64" fill="${css(deepTeal)}"/>
    <rect x="4" y="4" width="248" height="56" rx="3" fill="none" stroke="${c.sand}"/>
    <g fill="none" stroke="${c.ivory}" stroke-width="2.7" stroke-linecap="round">
      <path d="M16 25h23v12q0 8-11 8t-12-8z M39 27h4q9 7-4 11 M14 49h30 M22 20q-5-4 0-8 M31 20q-5-4 0-8"/>
    </g>
    <text x="150" y="34" font-family="WenQuanYi Zen Hei" font-size="29" text-anchor="middle" fill="${c.ivory}">구름쉼 커피</text>
    <text x="150" y="51" font-family="sans-serif" font-size="9" letter-spacing="1.2" text-anchor="middle" fill="${c.sand}">COFFEE · BAKERY</text>
    <g clip-path="url(#a)">
      <rect x="0" y="64" width="128" height="112" fill="${c.sand}"/>
      <rect x="7" y="70" width="114" height="69" fill="${css(deepTeal)}"/>
      <rect x="12" y="81" width="103" height="7" fill="${css(WOODS.oak.base)}"/>
      <rect x="12" y="110" width="103" height="5" fill="${css(WOODS.oak.base)}"/>
      <g fill="${c.cream}"><rect x="17" y="73" width="10" height="8" rx="2"/><rect x="34" y="73" width="10" height="8" rx="2"/>
        <rect x="52" y="73" width="11" height="8" rx="2"/><rect x="82" y="72" width="22" height="10" rx="2"/></g>
      <path d="M42 134v-32h49v32 M47 106h29v12H47" fill="${c.steel}" stroke="${c.charcoal}" stroke-width="2"/>
      <rect x="52" y="117" width="30" height="7" fill="${c.charcoal}"/>
      <path d="M59 122v8m15-8v8" stroke="${c.brass}" stroke-width="2"/>
      <rect x="13" y="137" width="103" height="26" fill="${css(WOODS.oak.base)}"/>
      <path d="M10 137h110" stroke="${c.cream}" stroke-width="5"/>
      <path d="M15 132v-15h21v15z" fill="${c.sky}" stroke="${c.ivory}" stroke-width="2"/>
      <path d="M18 126q7-14 14 0" fill="${c.clay}"/>
      <path d="M93 133l4-12h14l4 12z" fill="${c.butter}"/>
      <path d="M87 148h14v7q0 6-7 6t-7-6z M101 149h5q5 7-5 7 M84 165h22" fill="none" stroke="${c.ivory}" stroke-width="2"/>
      <path d="M20 77L100 166 M59 65L125 134" stroke="${c.ivory}" stroke-width="5" opacity=".14"/>
      <rect x="1" y="65" width="126" height="110" fill="${c.sky}" opacity=".10"/>
    </g>
    <g clip-path="url(#b)">
      <rect x="128" y="64" width="128" height="112" fill="${c.sand}"/>
      <image href="${glassUrl}" x="137" y="72" width="110" height="65"/>
      <path d="M131 67h13v79h-13 M240 67h13v79h-13" fill="${c.ivory}"/>
      <path d="M133 70l6 73 M247 69l-2 74" stroke="${c.cream}" stroke-width="3"/>
      <path d="M145 145h88v8h-88 M151 153v22m75-22v22" stroke="${css(WOODS.walnut.base)}" stroke-width="4" fill="${css(WOODS.oak.base)}"/>
      <path d="M165 141v-10h11v10 M211 141v-10h11v10" fill="${c.ivory}"/>
      <path d="M195 136v-26 M195 125q-20-15-13-23q17 1 13 23 M195 119q18-18 23-10q-2 14-23 10" fill="${c.sage}" stroke="${css(deepTeal)}" stroke-width="2"/>
      <path d="M185 132h20l-3 14h-14z" fill="${c.clay}"/>
      <path d="M164 69L230 171 M199 66L256 143" stroke="${c.ivory}" stroke-width="5" opacity=".18"/>
      <path d="M181 65h24l-4 15h-16z" fill="${c.brass}"/><path d="M193 65v-7" stroke="${c.charcoal}"/>
    </g>
    <rect x="1" y="177" width="98" height="78" rx="2" fill="${css(deepTeal)}"/>
    <g text-anchor="middle" fill="${c.ivory}" font-family="WenQuanYi Zen Hei">
      <text x="50" y="193" font-size="12">오늘의 커피</text>
      <path d="M10 199h80" stroke="${c.sand}"/>
      <text x="50" y="213" font-size="9">아메리카노 3.5</text>
      <text x="50" y="227" font-size="9">카페라떼 4.0</text>
      <text x="50" y="244" font-size="9" fill="${c.butter}">따뜻한 빵 있어요</text>
    </g>
    <rect x="101" y="177" width="78" height="30" rx="3" fill="${c.cream}"/>
    <text x="140" y="198" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="${css(deepTeal)}">영업중</text>
    <rect x="181" y="177" width="74" height="30" rx="3" fill="${css(deepTeal)}"/>
    <text x="218" y="199" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="23" fill="${c.ivory}">12-3</text>
    <rect x="101" y="209" width="78" height="46" rx="2" fill="${css(deepTeal)}"/>
    <g stroke="${c.cream}" stroke-width="2.5" fill="none"><path d="M122 223h25v10q0 10-12 10t-13-10z M148 224h7q8 10-8 12 M118 249h36 M129 219v-6 M140 219v-6"/></g>
    <rect x="181" y="209" width="74" height="46" rx="2" fill="${c.cream}"/>
    <text x="218" y="229" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${css(deepTeal)}">분리수거</text>
    <path d="M205 240h26 M208 245h20" stroke="${css(deepTeal)}" stroke-width="2"/>
  </svg>`, 256, 256);
}

function windowAt(x, y, z, w, h, facing = '+z', scene) {
  const side = facing === '+x' || facing === '-x';
  const sign = facing === '-z' || facing === '-x' ? -1 : 1;
  const at = (u, v, out, bw, bh, depth, mat) => side
    ? box(mat, x + sign * out, y + v, z - sign * u, depth, bh, bw)
    : box(mat, x + sign * u, y + v, z + sign * out, bw, bh, depth);
  at(0, 0, 0.021, w + 0.13, h + 0.13, 0.07, M.wood);
  at(0, 0, 0.062, w + 0.025, h + 0.025, 0.022, M.teal);
  const gx = x + (side ? sign * 0.077 : 0), gz = z + (side ? 0 : sign * 0.077);
  if (scene) picture(scene, gx, y, gz, w, h, facing);
  else decal(M.glass, gx, y, gz, w, h, facing);
  for (const u of [-w / 2 - 0.025, w / 2 + 0.025]) at(u, 0, 0.096, 0.05, h + 0.1, 0.052, M.ivory);
  for (const v of [-h / 2 - 0.025, h / 2 + 0.025]) at(0, v, 0.096, w + 0.1, 0.05, 0.052, M.ivory);
  at(0, 0, 0.105, 0.038, h, 0.035, M.ivory);
  if (!scene) at(0, -h * 0.1, 0.105, w, 0.027, 0.035, M.ivory);
  at(0, -h / 2 - 0.085, 0.055, w + 0.24, 0.08, 0.23, M.sand);
}

function pot(x, z, scale = 1, floor = 0) {
  const r = 0.14 * scale, h = 0.25 * scale;
  cylinder(M.clay, x, floor + h / 2, z, r, h, { seg: 8, res: 5 });
  cylinder(M.sand, x, floor + h - 0.018 * scale, z, r + 0.018 * scale, 0.055 * scale, { seg: 8, res: 5 });
  cylinder(M.dark, x, floor + h + 0.011 * scale, z, r * 0.83, 0.012, { seg: 8, res: 5 });
  box(M.wood, x, floor + h + 0.11 * scale, z, 0.035, 0.22 * scale, 0.035);
  for (const [dx, dy, dz, angle] of [[-0.09, 0.13, 0, -28], [0.08, 0.21, 0.02, 30], [0, 0.30, -0.015, -8]]) {
    const leaf = box(M.leaf, x + dx * scale, floor + h + dy * scale, z + dz * scale, 0.15 * scale, 0.16 * scale, 0.13 * scale);
    transform(leaf, { rotZ: angle, about: [x + dx * scale, floor + h + dy * scale, z] });
  }
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  const cx = -0.1375, front = 1.1458, back = -2.2208, right = 2.3601, left = -2.6351;
  const doorX = row.entrance.x, doorZ = row.entrance.z;
  const roofX = -1.3863, roofZ = -1.2108;
  const glass = await glassTexture({ tint: P.teal, curtain: P.ivory, size: 128 });

  // Original foundation and two-storey shell, with a low running-bond brick skirt.
  roundedBox(M.sand, cx, 0.09, -0.5375, 5.1452, 0.18, 3.5166, 0.035, { seg: 1, res: 8 });
  box(M.plaster, cx, 2.155, -0.5375, 4.9952, 3.95, 3.3666, { uv: 2, res: 0.85 });
  box(M.brick, cx, 0.365, -0.5375, 5.0152, 0.37, 3.3866, { uv: 1.7 });
  box(M.sand, cx, 0.57, -0.5375, 5.0452, 0.07, 3.4166);
  box(M.sand, cx, 2.24, -0.5375, 5.0252, 0.09, 3.3966);

  // Flat roof and the four original parapet edges define the catalog envelope.
  box(M.teal, cx, 4.195, -0.5375, 5.3952, 0.13, 3.7666);
  for (const x of [-W / 2 + 0.05, 2.5601]) {
    box(M.plaster, x, 4.27, -0.5375, 0.1, 0.28, 3.7666);
    box(M.ivory, x, 4.425, -0.5375, 0.1, 0.03, 3.7666);
  }
  for (const z of [-D / 2 + 0.05, 1.3458]) {
    box(M.plaster, cx, 4.27, z, 5.3952, 0.28, 0.1);
    box(M.ivory, cx, 4.425, z, 5.3952, 0.03, 0.1);
  }
  box(M.sand, roofX, 4.30, roofZ, 1.9482, 0.16, 2.0016);
  box(M.plaster, roofX, 4.625, roofZ, 1.7982, 0.65, 1.8516, { uv: 1.8 });
  prism(M.roof, M.plaster, roofX, 4.90, roofZ, 2.1982, 2.2516, 0.74, { ridge: 'x', slab: 0.09, uv: 1.8, res: 1 });
  cylinder(M.roof, roofX, H - 0.075, roofZ, 0.075, 2.1982, { axis: 'x', seg: 8, res: 5 });
  windowAt(roofX, 4.60, -0.285, 0.64, 0.28);

  // Two store windows and the three windows retained in their original positions.
  windowAt(-1.686, 1.24, front, 1.20, 1.15, '+z', 'bakery');
  windowAt(1.361, 1.24, front, 1.20, 1.15, '+z', 'room');
  for (const x of [-1.686, cx, 1.361]) windowAt(x, 3.555, front, 1.0, 0.62);
  for (const z of [-1.4465, 0.2032]) windowAt(right, 1.21, z, 0.65, 1.06, '+x', 'room');
  for (const x of [-1.686, 1.361]) {
    box(M.wood, x, 3.17, 1.37, 1.10, 0.16, 0.25);
    box(M.sand, x, 3.255, 1.37, 1.13, 0.04, 0.28);
    for (const dx of [-0.32, 0, 0.32]) {
      roundedBox(dx === 0 ? M.leaf : M.teal, x + dx, 3.32, 1.37, 0.28, 0.19, 0.21, 0.06, { seg: 1, res: 8 });
      box(M.peach, x + dx + 0.035, 3.415, 1.40, 0.085, 0.055, 0.07);
      box(M.sage, x + dx - 0.055, 3.44, 1.36, 0.045, 0.12, 0.045);
    }
  }

  // The catalog entrance is at the front edge of a shallow glazed vestibule.
  // This connects the recessed original facade to the supplied entry coordinate.
  box(M.ivory, doorX, 0.10, (front + doorZ) / 2, 1.03, 0.20, doorZ - front + 0.12);
  for (const x of [doorX - 0.48, doorX + 0.48]) {
    box(M.teal, x, 1.13, (front + doorZ) / 2, 0.065, 1.93, doorZ - front);
    decal(M.glass, x + (x < doorX ? -0.034 : 0.034), 1.24, (front + doorZ) / 2, doorZ - front - 0.09, 1.42, x < doorX ? '-x' : '+x');
    box(M.ivory, x, 0.36, (front + doorZ) / 2, 0.075, 0.31, doorZ - front);
  }
  roundedBox(M.teal, doorX, 1.12, doorZ - 0.045, 0.98, 1.98, 0.09, 0.018, { seg: 1, res: 8 });
  decal(M.glass, doorX, 1.29, doorZ + 0.003, 0.77, 1.34, '+z');
  for (const x of [doorX - 0.43, doorX + 0.43]) box(M.ivory, x, 1.12, doorZ + 0.014, 0.055, 1.99, 0.045);
  box(M.ivory, doorX, 2.10, doorZ + 0.014, 0.98, 0.06, 0.045);
  box(M.teal, doorX, 0.40, doorZ + 0.012, 0.82, 0.36, 0.035);
  box(M.brass, doorX + 0.28, 1.00, doorZ + 0.065, 0.035, 0.34, 0.055);
  box(M.brass, doorX, 0.90, doorZ + 0.057, 0.63, 0.035, 0.035);
  picture('open', doorX, 1.50, doorZ + 0.012, 0.43, 0.172);
  roundedBox(M.sand, doorX, 0.055, 2.2458, 1.12, 0.11, 0.45, 0.026, { seg: 1, res: 8 });
  box(M.sand, doorX, 0.14, 2.112, 1.02, 0.07, 0.25);
  box(M.wood, doorX, 0.118, 2.30, 0.71, 0.012, 0.23);

  // Wraparound veranda, timber posts and warm clay-and-cream canvas stripes.
  roundedBox(M.clay, cx, 2.215, 1.7958, 5.4452, 0.13, 1.35, 0.025, { seg: 1, res: 8 });
  box(M.clay, 2.5601, 2.215, -0.5375, 0.65, 0.13, 3.6166);
  for (const x of [-2.7601, 2.4851]) {
    box(M.wood, x, 1.075, 2.3708, 0.11, 2.15, 0.11);
    box(M.sand, x, 0.07, 2.3708, 0.17, 0.14, 0.17);
    box(M.wood, x, 2.06, 2.00, 0.09, 0.12, 0.80);
  }
  for (let i = 0; i < 12; i++) {
    const x = -2.64 + i * 0.44;
    box(M.ivory, x, 2.285, 1.7958, 0.15, 0.012, 1.33);
    box(M.ivory, x, 2.215, 2.465, 0.15, 0.12, 0.0116);
  }
  for (let i = 0; i < 8; i++) {
    const z = -2.18 + i * 0.44;
    box(M.ivory, 2.5601, 2.285, z, 0.63, 0.012, 0.15);
    box(M.ivory, 2.8793, 2.215, z, 0.0116, 0.12, 0.15);
  }
  for (const z of [-1.04, 0.66]) {
    box(M.wood, right + 0.025, 1.97, z, 0.06, 0.36, 0.08);
    box(M.wood, 2.56, 2.11, z, 0.46, 0.08, 0.075);
    const brace = box(M.wood, 2.56, 1.99, z, 0.47, 0.065, 0.07);
    transform(brace, { rotZ: 30, about: [2.56, 1.99, z] });
  }

  // Main Korean sign, mounted directly to the upper wall, and the address plate.
  for (const x of [cx - 0.95, cx + 0.95]) box(M.steel, x, 2.72, 1.29, 0.055, 0.32, 0.30);
  roundedBox(M.wood, cx, 2.72, 1.43, 2.80, 0.68, 0.12, 0.035, { seg: 1, res: 8 });
  picture('sign', cx, 2.72, 1.492, 2.73, 0.625);
  for (const x of [cx - 0.75, cx + 0.75]) {
    box(M.brass, x, 3.12, 1.38, 0.027, 0.028, 0.47);
    box(M.teal, x, 3.10, 1.58, 0.17, 0.065, 0.15);
    box(M.ivory, x, 3.062, 1.58, 0.12, 0.012, 0.11);
  }
  for (const y of [2.54, 3.04]) box(M.steel, 2.52, y, 0.69, 0.32, 0.045, 0.055);
  roundedBox(M.wood, 2.68, 2.79, 0.69, 0.085, 0.60, 0.63, 0.025, { seg: 1, res: 8 });
  picture('cup', 2.725, 2.79, 0.69, 0.55, 0.49, '+x');
  box(M.teal, doorX, 1.86, doorZ + 0.008, 0.34, 0.17, 0.017);
  picture('address', doorX, 1.86, doorZ + 0.019, 0.31, 0.13);
  box(M.dark, doorX - 0.36, 2.11, 1.93, 0.14, 0.07, 0.18);
  box(M.ivory, doorX - 0.36, 2.065, 1.93, 0.10, 0.035, 0.14);

  // The original little table and two stools become useful cafe seating.
  box(M.wood, -1.736, 0.34, 1.7258, 0.18, 0.62, 0.18);
  box(M.wood, -1.736, 0.035, 1.7258, 0.44, 0.07, 0.44);
  cylinder(M.wood, -1.736, 0.69, 1.7258, 0.34, 0.08, { seg: 12, res: 5 });
  for (const x of [-2.266, -1.206]) {
    box(M.wood, x, 0.195, 1.7258, 0.13, 0.39, 0.14);
    roundedBox(M.sand, x, 0.41, 1.7258, 0.29, 0.07, 0.30, 0.025, { seg: 1, res: 8 });
  }
  cylinder(M.ivory, -1.80, 0.738, 1.75, 0.075, 0.016, { seg: 8, res: 5 });
  cylinder(M.ivory, -1.80, 0.793, 1.75, 0.050, 0.095, { seg: 8, res: 5 });
  cylinder(M.dark, -1.80, 0.842, 1.75, 0.038, 0.004, { seg: 8, res: 5 });
  pot(-2.48, 1.42, 0.85);

  // A short bench stays beneath the other shop window and clear of the doorway.
  for (const z of [1.54, 1.65, 1.76]) box(M.wood, 1.30, 0.43, z, 1.04, 0.06, 0.09);
  for (const x of [0.90, 1.70]) {
    box(M.teal, x, 0.20, 1.65, 0.065, 0.40, 0.26);
    box(M.teal, x, 0.59, 1.49, 0.05, 0.64, 0.05);
  }
  for (const y of [0.67, 0.83]) box(M.wood, 1.30, y, 1.49, 1.04, 0.11, 0.055);
  pot(2.20, 1.55, 0.80);
  const boardOrigin = [1.97, 0, 2.23];
  const board = roundedBox(M.wood, 1.97, 0.406, 2.23, 0.57, 0.80, 0.065, 0.024, { seg: 1, res: 8 });
  transform(board, { rotX: -9, about: boardOrigin });
  const menu = picture('menu', 1.97, 0.43, 2.267, 0.49, 0.664);
  transform(menu, { rotX: -9, about: boardOrigin });
  const rearLeg = box(M.wood, 1.97, 0.415, 1.847, 0.48, 0.83, 0.045);
  transform(rearLeg, { rotX: 18, about: [1.97, 0, 1.847], move: [0, 0.008, 0] });
  cylinder(M.brass, 1.97, 0.795, 2.105, 0.025, 0.59, { axis: 'x', seg: 8, res: 5 });

  // Rear service door, a mounted AC, and rainwater pipes enliven the quiet back.
  box(M.ivory, -1.5861, 1.07, back - 0.033, 0.86, 1.91, 0.06);
  box(M.teal, -1.5861, 1.07, back - 0.069, 0.72, 1.80, 0.045);
  for (const x of [-1.80, -1.5861, -1.37]) box(M.wood, x, 1.05, back - 0.095, 0.019, 1.58, 0.018);
  box(M.brass, -1.82, 1.03, back - 0.116, 0.04, 0.16, 0.035);
  box(M.sand, -1.5861, 0.06, back - 0.10, 0.98, 0.12, 0.28);
  box(M.clay, -1.5861, 2.10, back - 0.09, 1.03, 0.075, 0.27);
  box(M.dark, -1.5861, 2.34, back - 0.062, 0.18, 0.21, 0.09);
  box(M.ivory, -1.5861, 2.34, back - 0.112, 0.12, 0.15, 0.025);
  box(M.steel, -0.65, 1.46, back - 0.064, 0.29, 0.43, 0.12);
  box(M.dark, -0.65, 1.51, back - 0.13, 0.17, 0.13, 0.014);
  cylinder(M.steel, -0.65, 0.66, back - 0.055, 0.019, 1.18, { seg: 8, res: 5 });
  for (const x of [0.42, 1.10]) box(M.steel, x, 1.55, back - 0.105, 0.055, 0.10, 0.24);
  roundedBox(M.ivory, 0.76, 1.89, back - 0.105, 0.95, 0.59, 0.21, 0.035, { seg: 1, res: 8 });
  cylinder(M.dark, 0.59, 1.89, back - 0.217, 0.204, 0.012, { axis: 'z', seg: 12, res: 5 });
  for (const y of [1.77, 1.85, 1.93, 2.01]) box(M.steel, 0.59, y, back - 0.226, 0.36, 0.018, 0.012);
  for (const y of [1.75, 1.85, 1.95, 2.05]) box(M.steel, 1.01, y, back - 0.215, 0.21, 0.022, 0.01);
  cylinder(M.sand, 1.33, 1.04, back - 0.095, 0.027, 1.75, { seg: 8, res: 8 });
  for (const [x, z] of [[2.19, back - 0.075], [left - 0.07, 0.88]]) {
    cylinder(M.teal, x, 2.12, z, 0.04, 4.02, { seg: 8, res: 8 });
    for (const y of [0.55, 2.0, 3.55]) box(M.steel, x, y, z, 0.105, 0.045, 0.105);
  }
  box(M.teal, 1.72, 0.32, back - 0.10, 0.38, 0.58, 0.25);
  box(M.dark, 1.72, 0.64, back - 0.10, 0.42, 0.07, 0.28);
  picture('recycle', 1.72, 0.39, back - 0.228, 0.30, 0.19, '-z');
  box(M.steel, 0.60, 4.35, -1.20, 0.36, 0.18, 0.34);
  cylinder(M.steel, 0.60, 4.63, -1.20, 0.12, 0.40, { seg: 8, res: 5 });
  cylinder(M.sand, 0.60, 4.85, -1.20, 0.20, 0.07, { seg: 8, res: 5 });

  return {
    materials: [
      { name: 'Cream lime plaster', texture: 0 }, { name: 'Soft sand brick skirt', texture: 1 },
      { name: 'Blue-grey roof tiles', texture: 2 }, { name: 'Oak joinery', texture: 3 },
      { name: 'Opaque curtain glass', texture: 4 }, { name: 'Korean cafe sign and painted interiors', texture: 5 },
      ...[['Ivory trim', P.ivory], ['Deep teal enamel', deepTeal], ['Clay canvas', P.clay], ['Sage', P.sage],
        ['Charcoal', P.charcoal], ['Brass details', P.brass], ['Steel', P.steel], ['Sand stone', P.sand],
        ['Leaf green', mix(P.sage, P.teal, 0.35)], ['Peach', P.peach]].map(([name, color]) => ({ name, color: rgba(color) })),
    ],
    textures: [await plasterTexture(P.cream, { size: 256 }), await brickTexture(P.sand, { size: 128, rows: 12, mortar: P.cream }),
      await roofTexture(P.navy, { size: 128, rows: 7 }), await woodTexture('oak', { size: 128 }), glass, await cafeAtlas(glass)],
    bake: { rays: 48, far: 0.85, strength: 0.42 },
  };
}
