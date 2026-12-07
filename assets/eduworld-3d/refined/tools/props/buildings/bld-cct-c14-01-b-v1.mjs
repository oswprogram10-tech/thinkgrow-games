// 다정은행: retain the original three-storey cream block, flat parapet,
// paired windows, sage canopy, and right-hand rooftop ventilation box.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE, plasterTexture, brickTexture, glassTexture,
  woodTexture, drawing,
} from '../../style.mjs';

const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const c = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, hex(v)]));
const color = (rgb) => [...rgb.map((v) => v / 255), 1];
const font = 'WenQuanYi Zen Hei';

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  const F = row.entrance.z, B = -D / 2 + 0.12;
  const R = D / 2, wallX = W / 2 - 0.15;
  const C = (F + B) / 2, depth = F - B;
  const M = {
    wall: 0, brick: 1, frame: 2, teal: 3, sage: 4, roof: 5, stone: 6,
    glass: 7, wood: 8, sign: 9, atlas: 10, steel: 11, dark: 12,
    brass: 13, clay: 14, leaf: 15, leafLight: 16, light: 17,
  };
  const materials = [
    { name: 'Warm cream mineral render', texture: 0 },
    { name: 'Sand brick base courses', texture: 1 },
    { name: 'Ivory window joinery', color: color(PALETTE.ivory) },
    { name: 'Muted teal bank enamel', color: color(PALETTE.teal) },
    { name: 'Original sage canopy', color: color(PALETTE.sage) },
    { name: 'Slate blue roof membrane', color: color(PALETTE.navy) },
    { name: 'Warm stone steps and cappings', color: color(PALETTE.sand) },
    { name: 'Opaque reflected glass', texture: 2 },
    { name: 'Oak bench and window boxes', texture: 3 },
    { name: 'Fictional Korean bank signboard', texture: 4 },
    { name: 'Opaque bank room and service graphics', texture: 5 },
    { name: 'Powder coated service metal', color: color(PALETTE.steel) },
    { name: 'Deep equipment recesses', color: color(PALETTE.charcoal) },
    { name: 'Brass hardware', color: color(PALETTE.brass) },
    { name: 'Terracotta planters', color: color(PALETTE.clay) },
    { name: 'Teal evergreen foliage', color: color(PALETTE.teal) },
    { name: 'Sage foliage tips', color: color(PALETTE.sage) },
    { name: 'Warm lamp diffuser', color: color(PALETTE.butter) },
  ];

  const glass = await glassTexture({ tint: PALETTE.teal, curtain: PALETTE.ivory, size: 128 });
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="9" fill="${c.teal}"/>
    <path d="M22 51 L65 25 L108 51Z" fill="${c.ivory}"/>
    <path d="M30 97H100V104H30Z M36 56H47V91H36Z M59 56H70V91H59Z M82 56H93V91H82Z" fill="${c.ivory}"/>
    <text x="125" y="84" font-family="${font}" font-size="64" font-weight="bold" fill="${c.ivory}">다정은행</text>
    <text x="413" y="67" font-family="${font}" font-size="22" fill="${c.ivory}">마을</text>
    <text x="413" y="95" font-family="${font}" font-size="22" fill="${c.ivory}">지점</text>
  </svg>`, 512, 128);

  // One small atlas: a bank lobby (0..160, 0..144), ATM face, hours,
  // address and door stickers. The lobby begins with the opaque glass recipe.
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256">
    <rect width="256" height="256" fill="${c.ivory}"/>
    <image x="0" y="0" width="160" height="144" preserveAspectRatio="none" xlink:href="data:${glass.mime};base64,${glass.data.toString('base64')}"/>
    <rect x="15" y="22" width="130" height="95" fill="${c.sky}" opacity="0.52"/>
    <rect x="18" y="41" width="124" height="8" fill="${c.cream}"/>
    <rect x="20" y="87" width="121" height="40" fill="${c.sand}"/>
    <path d="M20 87H141V94H20Z M56 94V127 M102 94V127" fill="none" stroke="${c.ivory}" stroke-width="4"/>
    <rect x="31" y="69" width="22" height="16" rx="2" fill="${c.navy}"/>
    <rect x="104" y="69" width="22" height="16" rx="2" fill="${c.navy}"/>
    <path d="M38 85V89H49 M111 85V89H122" fill="none" stroke="${c.charcoal}" stroke-width="3"/>
    <rect x="65" y="51" width="30" height="20" fill="${c.ivory}"/>
    <text x="80" y="65" text-anchor="middle" font-family="${font}" font-size="11" fill="${c.teal}">상담</text>
    <path d="M7 128L111 7 M45 144L154 19" stroke="${c.ivory}" stroke-width="11" opacity="0.24"/>
    <rect x="167" y="5" width="83" height="133" rx="5" fill="${c.steel}"/>
    <rect x="172" y="10" width="73" height="22" rx="3" fill="${c.teal}"/>
    <text x="208" y="27" text-anchor="middle" font-family="${font}" font-size="18" font-weight="bold" fill="${c.ivory}">ATM</text>
    <rect x="180" y="40" width="55" height="43" rx="3" fill="${c.navy}"/>
    <rect x="185" y="45" width="45" height="32" rx="2" fill="${c.sky}"/>
    <text x="208" y="64" text-anchor="middle" font-family="${font}" font-size="11" fill="${c.charcoal}">환영합니다</text>
    <rect x="176" y="92" width="31" height="22" fill="${c.ivory}"/>
    <path d="M181 97H202 M181 103H202 M181 109H202" stroke="${c.warmGrey}" stroke-width="3"/>
    <rect x="215" y="94" width="22" height="5" fill="${c.charcoal}"/>
    <rect x="181" y="121" width="54" height="5" fill="${c.charcoal}"/>
    <rect x="4" y="151" width="151" height="61" rx="5" fill="${c.ivory}" stroke="${c.teal}" stroke-width="3"/>
    <text x="79" y="173" text-anchor="middle" font-family="${font}" font-size="17" font-weight="bold" fill="${c.teal}">영업시간</text>
    <text x="79" y="196" text-anchor="middle" font-family="${font}" font-size="19" fill="${c.charcoal}">09:00 ~ 16:00</text>
    <rect x="165" y="149" width="87" height="60" rx="6" fill="${c.navy}"/>
    <text x="208" y="171" text-anchor="middle" font-family="${font}" font-size="12" fill="${c.ivory}">다정로</text>
    <text x="208" y="198" text-anchor="middle" font-family="${font}" font-size="27" fill="${c.ivory}">14-1</text>
    <rect x="5" y="222" width="113" height="28" rx="4" fill="${c.teal}"/>
    <text x="61" y="242" text-anchor="middle" font-family="${font}" font-size="18" fill="${c.ivory}">영업중</text>
    <rect x="128" y="222" width="123" height="28" rx="4" fill="${c.ivory}" stroke="${c.teal}" stroke-width="2"/>
    <text x="190" y="242" text-anchor="middle" font-family="${font}" font-size="17" fill="${c.teal}">고객 안내</text>
  </svg>`, 256, 256);
  const textures = [
    await plasterTexture(PALETTE.cream, { size: 128 }),
    await brickTexture(PALETTE.sand, { rows: 8, mortar: PALETTE.ivory, size: 128 }),
    glass,
    await woodTexture('oak', { size: 128, marks: false }),
    sign,
    atlas,
  ];

  const soft = { seg: 1, res: 20 };
  const atlasDecal = (cx, cy, cz, w, h, rect, facing = '+z') => {
    const p = decal(M.atlas, cx, cy, cz, w, h, facing);
    const [x, y, rw, rh] = rect;
    p.uvs = [x / 256, (y + rh) / 256, (x + rw) / 256, (y + rh) / 256,
      (x + rw) / 256, y / 256, x / 256, y / 256];
    return p;
  };

  // Grounded original envelope, with cream upper walls and a low masonry skirt.
  roundedBox(M.stone, 0, 0.065, C, W - 0.09, 0.13, depth + 0.15, 0.025, soft);
  box(M.wall, 0, 2.37, C, wallX * 2, 4.48, depth, { uv: 2, res: 0.85 });
  box(M.brick, 0, 0.38, C + 0.003, wallX * 2 + 0.014, 0.5, depth + 0.014, { uv: 1.5 });
  box(M.stone, 0, 0.65, C + 0.01, wallX * 2 + 0.04, 0.07, depth + 0.04);
  // Slim architectural bands keep the three original storeys legible.
  for (const y of [1.98, 3.34]) {
    box(M.frame, 0, y, B - 0.012, wallX * 2, 0.055, 0.035);
    for (const s of [-1, 1]) box(M.frame, s * (wallX + 0.012), y, C, 0.035, 0.055, depth);
  }
  for (const s of [-1, 1]) box(M.frame, s * (wallX - 0.07), 2.37, F + 0.02, 0.11, 4.48, 0.07);

  // Flat roof, real shallow parapet, continuous coping, and restrained seams.
  box(M.roof, 0, 4.615, C, W - 0.16, 0.1, depth + 0.12);
  const roofB = -D / 2, roofF = F + 0.19;
  for (const z of [roofB + 0.06, roofF - 0.06]) {
    box(M.wall, 0, 4.72, z, W - 0.035, 0.2, 0.1);
    roundedBox(M.frame, 0, 4.825, z, W, 0.055, 0.12, 0.015, soft);
  }
  for (const s of [-1, 1]) {
    box(M.wall, s * (W / 2 - 0.065), 4.72, (roofB + roofF) / 2, 0.1, 0.2, roofF - roofB - 0.1);
    roundedBox(M.frame, s * (W / 2 - 0.06), 4.825, (roofB + roofF) / 2, 0.12, 0.055, roofF - roofB, 0.015, soft);
  }
  for (const x of [-2.5, -1.25, 0, 1.25, 2.5]) box(M.steel, x, 4.669, C, 0.014, 0.006, depth - 0.08);

  // Map each window in its own facade coordinates; opaque panes are one texture each.
  const windowAt = (cx, cy, cz, w, h, facing, lobby = false) => {
    const side = facing.endsWith('x');
    const n = facing.startsWith('-') ? -1 : 1;
    const block = (mat, u, v, out, bw, bh, bd) => {
      if (side) return box(mat, cx + n * out, cy + v, cz - n * u, bd, bh, bw);
      return box(mat, cx + n * u, cy + v, cz + n * out, bw, bh, bd);
    };
    block(M.frame, 0, 0, 0.036, w + 0.12, h + 0.12, 0.075);
    const px = cx + (side ? n * 0.076 : 0), pz = cz + (side ? 0 : n * 0.076);
    if (lobby) atlasDecal(px, cy, pz, w, h, [0, 0, 160, 144], facing);
    else decal(M.glass, px, cy, pz, w, h, facing);
    block(M.frame, 0, 0, 0.087, 0.032, h, 0.025);
    block(M.frame, 0, lobby ? -h * 0.17 : -h * 0.08, 0.087, w, 0.03, 0.025);
    block(M.stone, 0, -h / 2 - 0.064, 0.044, w + 0.23, 0.075, 0.14);
    block(M.frame, 0, h / 2 + 0.075, 0.05, w + 0.16, 0.045, 0.13);
  };
  for (const x of [-1.91, 1.91]) {
    windowAt(x, 1.24, F, 1.18, 0.96, '+z', true);
    windowAt(x, 2.79, F, 1.05, 0.88, '+z');
    windowAt(x, 4.03, F, 1.05, 0.88, '+z');
  }
  for (const s of [-1, 1]) for (const z of [F - 0.66, B + 0.75]) {
    for (const y of [1.24, 2.79, 4.03]) windowAt(s * wallX, y, z, 0.78, 0.88, s > 0 ? '+x' : '-x');
  }
  for (const x of [-1.75, 1.75]) windowAt(x, 1.24, B, 0.91, 0.88, '-z');

  // The door remains exactly at the supplied entrance, facing +z.
  box(M.teal, 0, 1.145, F + 0.005, 1.21, 2.01, 0.038);
  decal(M.glass, 0, 1.145, F + 0.026, 1.04, 1.85, '+z');
  for (const x of [-0.55, 0, 0.55]) box(M.frame, x, 1.145, F + 0.042, 0.04, 1.92, 0.04);
  for (const y of [0.205, 1.97]) box(M.frame, 0, y, F + 0.042, 1.13, 0.05, 0.04);
  for (const x of [-0.105, 0.105]) {
    box(M.brass, x, 1.06, F + 0.102, 0.027, 0.35, 0.03);
    for (const y of [0.91, 1.21]) box(M.brass, x, y, F + 0.071, 0.03, 0.035, 0.075);
  }
  atlasDecal(0.275, 1.58, F + 0.066, 0.39, 0.1, [5, 222, 113, 28]);
  box(M.stone, 0, 0.045, F + 0.36, 1.58, 0.09, 0.74);
  box(M.frame, 0, 0.115, F + 0.225, 1.34, 0.09, 0.47);
  box(M.dark, 0, 0.164, F + 0.18, 0.95, 0.008, 0.31);

  // Original projecting canopy and its attached wall brackets.
  const canopyDepth = R - F + 0.09;
  roundedBox(M.sage, 0, 2.205, R - canopyDepth / 2, 4.19, 0.13, canopyDepth, 0.025, soft);
  box(M.teal, 0, 2.158, R - 0.025, 4.19, 0.06, 0.05);
  box(M.frame, 0, 2.193, R - 0.026, 4.19, 0.016, 0.052);
  for (const x of [-2.075, 2.075]) box(M.teal, x, 2.158, R - canopyDepth / 2, 0.04, 0.06, canopyDepth);
  for (const x of [-1.57, 1.57]) {
    box(M.teal, x, 2.02, F + 0.055, 0.045, 0.33, 0.055);
    const p = box(M.teal, x, 2.04, F + 0.28, 0.045, 0.04, 0.54);
    transform(p, { rotX: -24, about: [x, 2.04, F + 0.28] });
  }
  roundedBox(M.teal, 0, 2.645, F + 0.075, 2.95, 0.67, 0.12, 0.035, soft);
  decal(M.sign, 0, 2.645, F + 0.137, 2.86, 0.6, '+z');
  for (const x of [-0.77, 0.77]) {
    box(M.dark, x, 2.31, F + 0.1, 0.03, 0.14, 0.03);
    box(M.light, x, 2.126, F + 0.43, 0.25, 0.025, 0.12);
  }
  // A two-sided enamel blade lets the fictional bank name read from along the street.
  box(M.teal, 2.91, 3.56, F + 0.035, 0.14, 0.46, 0.07);
  box(M.brass, 2.91, 3.76, F + 0.35, 0.04, 0.04, 0.65);
  for (const z of [F + 0.13, F + 0.65]) box(M.brass, 2.91, 3.7, z, 0.025, 0.1, 0.025);
  roundedBox(M.teal, 2.91, 3.48, F + 0.39, 0.13, 0.35, 0.76, 0.022, soft);
  for (const side of [-1, 1]) decal(M.sign, 2.91 + side * 0.067, 3.48, F + 0.39, 0.7, 0.3, side > 0 ? '+x' : '-x');
  // Compact downward-aimed entrance camera, fixed to the canopy soffit.
  box(M.teal, 1.24, 2.096, F + 0.47, 0.04, 0.1, 0.04);
  const camera = box(M.frame, 1.24, 2.04, F + 0.51, 0.13, 0.1, 0.23);
  transform(camera, { rotX: 12, about: [1.24, 2.04, F + 0.51] });
  cylinder(M.dark, 1.24, 2.018, F + 0.624, 0.032, 0.012, { axis: 'z', seg: 8, res: 10 });
  // Entrance light, hours and a Korean street-number plaque.
  box(M.teal, 0.81, 1.91, F + 0.085, 0.18, 0.24, 0.13);
  box(M.light, 0.81, 1.91, F + 0.157, 0.12, 0.16, 0.025);
  atlasDecal(0.84, 1.43, F + 0.052, 0.48, 0.2, [4, 151, 151, 61]);
  atlasDecal(0.84, 1.09, F + 0.052, 0.38, 0.26, [165, 149, 87, 60]);

  // Recessed ATM with a genuine projecting keypad shelf and cash slot.
  roundedBox(M.teal, -1.03, 0.82, F + 0.17, 0.58, 1.38, 0.31, 0.027, soft);
  atlasDecal(-1.03, 0.95, F + 0.328, 0.48, 1.05, [167, 5, 83, 133]);
  box(M.steel, -1.03, 0.64, F + 0.38, 0.46, 0.055, 0.17);
  box(M.dark, -1.03, 0.42, F + 0.332, 0.29, 0.045, 0.018);
  box(M.frame, -1.03, 1.56, F + 0.22, 0.67, 0.065, 0.47);

  // Low oak waiting bench, planted tubs, and a lidded litter bin.
  for (const x of [1.18, 2.16]) {
    for (const z of [F + 0.28, F + 0.55]) box(M.teal, x, 0.22, z, 0.055, 0.44, 0.055);
    box(M.teal, x, 0.63, F + 0.23, 0.05, 0.44, 0.05);
  }
  for (const z of [F + 0.25, F + 0.38, F + 0.51]) box(M.wood, 1.67, 0.45, z, 1.27, 0.065, 0.11, { uv: 0.7 });
  for (const y of [0.65, 0.79]) box(M.wood, 1.67, y, F + 0.235, 1.27, 0.11, 0.045, { uv: 0.7 });
  const plant = (x, z, tall = false) => {
    const pot = cylinder(M.clay, x, 0.19, z, 0.205, 0.38, { seg: 8, res: 10 });
    for (let i = 0; i < pot.positions.length; i += 3) {
      const t = pot.positions[i + 1] / 0.38;
      const factor = 0.78 + 0.22 * t;
      pot.positions[i] = x + (pot.positions[i] - x) * factor;
      pot.positions[i + 2] = z + (pot.positions[i + 2] - z) * factor;
      if (Math.abs(pot.normals[i + 1]) < 0.5) {
        const ny = -0.205 * 0.22 / 0.38, length = Math.hypot(1, ny);
        pot.normals[i] /= length;
        pot.normals[i + 1] = ny / length;
        pot.normals[i + 2] /= length;
      }
    }
    cylinder(M.stone, x, 0.35, z, 0.22, 0.065, { seg: 8, res: 10 });
    cylinder(M.dark, x, 0.385, z, 0.17, 0.012, { seg: 8, res: 10 });
    cylinder(M.wood, x, 0.5, z, 0.026, 0.25, { seg: 6, res: 10 });
    const clusters = [[0, 0.64, 0, 0.23], [-0.12, 0.56, 0.02, 0.15], [0.11, 0.61, 0.07, 0.17]];
    if (tall) clusters.push([0.02, 0.83, -0.01, 0.16]);
    for (const [i, [dx, y, dz, r]] of clusters.entries()) {
      cylinder(i % 2 ? M.leafLight : M.leaf, x + dx, y, z + dz, r, r * 1.35,
        { seg: 7, res: 10, bevel: r * 0.6 });
    }
  };
  plant(-2.77, F + 0.37, true);
  plant(2.77, F + 0.37);
  roundedBox(M.sage, -2.2, 0.3, F + 0.43, 0.31, 0.6, 0.31, 0.025, soft);
  box(M.teal, -2.2, 0.61, F + 0.43, 0.34, 0.045, 0.34);
  box(M.dark, -2.2, 0.5, F + 0.59, 0.2, 0.07, 0.012);

  // Rooftop HVAC stays in the original right-rear position; its top is H exactly.
  box(M.stone, 1.75, 4.73, -0.75, 1.03, 0.13, 0.76);
  roundedBox(M.frame, 1.75, (H + 4.795) / 2, -0.75, 0.94, H - 4.795, 0.66, 0.022, soft);
  box(M.dark, 1.75, 4.975, -0.414, 0.77, 0.29, 0.014);
  for (const y of [4.855, 4.925, 4.995, 5.065, 5.135]) box(M.steel, 1.75, y, -0.4, 0.79, 0.025, 0.025);
  for (const x of [-1.8, -1.15]) {
    cylinder(M.steel, x, 4.81, B + 0.68, 0.095, 0.29, { seg: 8, res: 10 });
    cylinder(M.frame, x, 4.96, B + 0.68, 0.15, 0.045, { seg: 8, res: 10 });
  }

  // Rear service equipment, pipes and wall brackets all attach to the masonry.
  for (const x of [-wallX + 0.12, wallX - 0.12]) {
    cylinder(M.teal, x, 2.39, B - 0.055, 0.035, 4.52, { seg: 8, res: 10 });
    for (const y of [0.51, 2.2, 4.3]) box(M.steel, x, y, B - 0.032, 0.105, 0.055, 0.095);
    box(M.teal, x, 0.16, B - 0.05, 0.075, 0.075, 0.12);
  }
  roundedBox(M.frame, 0.2, 2.57, B + 0.07, 0.92, 0.53, 0.3, 0.022, soft);
  cylinder(M.dark, 0.03, 2.57, B - 0.086, 0.195, 0.016, { axis: 'z', seg: 12, res: 10 });
  for (const dy of [-0.12, -0.04, 0.04, 0.12]) box(M.steel, 0.03, 2.57 + dy, B - 0.105, 0.35, 0.018, 0.016);
  for (const x of [-0.1, 0.5]) box(M.teal, x, 2.24, B + 0.005, 0.045, 0.16, 0.2);
  for (const y of [2.45, 2.53, 2.61, 2.69]) box(M.steel, 0.5, y, B - 0.088, 0.17, 0.025, 0.018);
  box(M.steel, 0.82, 1.54, B - 0.052, 0.055, 1.6, 0.06);
  box(M.steel, 0.6, 2.32, B - 0.052, 0.45, 0.055, 0.06);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.42 } };
}
