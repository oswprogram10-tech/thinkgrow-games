// The original two-storey solar shed, low planted laboratory wing, courtyard
// demonstrators and rear wind turbine, with a weather-protected street entry.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const hex = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
const colour = (c) => [...c.map((v) => v / 255), 1];
const C = Object.fromEntries(Object.entries(P).map(([key, value]) => [key, hex(value)]));
const WALL = 0, STONE = 1, GLASS = 2, LABEL = 3, SOLAR = 4, WOOD = 5;
const IVORY = 6, MINT = 7, TEAL = 8, NAVY = 9, SAGE = 10, CLAY = 11, METAL = 12, DARK = 13, BUTTER = 14;
const soft = { seg: 1, res: 10 };

function label(x, y, z, w, h, crop, facing = '+z') {
  const part = decal(LABEL, x, y, z, w, h, facing);
  const [sx, sy, sw, sh] = crop;
  part.uvs = part.uvs.map((v, i) => i % 2 ? (sy + v * sh) / 256 : (sx + v * sw) / 512);
  return part;
}

function bar(material, a, b, width = 0.035) {
  const d = b.map((n, i) => n - a[i]), length = Math.hypot(...d);
  const part = box(material, 0, 0, 0, width, length, width);
  const rz = -Math.atan2(d[0], d[1]) * 180 / Math.PI;
  const rx = Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI;
  transform(part, { rotZ: rz });
  transform(part, { rotX: rx, move: a.map((n, i) => (n + b[i]) / 2) });
  return part;
}

function window(x, y, z, w, h, facing = '+z', mullions = 1) {
  // Build in a local front plane; turn the whole assembly onto its wall.
  const parts = [];
  parts.push(box(NAVY, 0, 0, 0.015, w + 0.10, h + 0.10, 0.045));
  parts.push(decal(GLASS, 0, 0, 0.041, w, h, '+z'));
  for (const sx of [-1, 1]) parts.push(box(IVORY, sx * (w / 2 + 0.018), 0, 0.053, 0.045, h + 0.12, 0.065));
  for (const sy of [-1, 1]) parts.push(box(IVORY, 0, sy * (h / 2 + 0.018), 0.053, w + 0.08, 0.045, 0.065));
  for (let i = 1; i <= mullions; i++) parts.push(box(TEAL, -w / 2 + i * w / (mullions + 1), 0, 0.078, 0.035, h, 0.035));
  parts.push(box(STONE, 0, -h / 2 - 0.07, 0.08, w + 0.20, 0.065, 0.22));
  parts.push(box(WOOD, 0, h / 2 + 0.10, 0.05, w + 0.17, 0.06, 0.16));
  for (const part of parts) transform(part, { rotY: facing === '-z' ? 180 : facing === '+x' ? 90 : facing === '-x' ? -90 : 0, move: [x, y, z] });
}

function planter(x, y, z, w, d, flowers = false) {
  roundedBox(CLAY, x, y + 0.12, z, w, 0.24, d, 0.035, soft);
  box(STONE, x, y + 0.245, z, w + 0.04, 0.04, d + 0.04);
  box(DARK, x, y + 0.267, z, w - 0.08, 0.012, d - 0.08);
  for (let i = 0; i < 3; i++) {
    const px = x + (i - 1) * w * 0.28;
    roundedBox(SAGE, px, y + 0.33 + (i % 2) * 0.025, z, w * 0.27, 0.18, d * 0.75, 0.075, soft);
    for (const side of [-1, 1]) {
      const leaf = box(TEAL, 0, 0, 0, 0.09, 0.18, 0.035, { res: 0.09 });
      for (let p = 0; p < leaf.positions.length; p += 3) leaf.positions[p] *= Math.max(0, 1 - Math.abs(leaf.positions[p + 1] / 0.09));
      transform(leaf, { rotZ: side * 38, rotY: i * 24, move: [px + side * 0.045, y + 0.43 + (i % 2) * 0.025, z + 0.015] });
    }
    if (flowers) {
      bar(TEAL, [px, y + 0.32, z], [px + 0.025, y + 0.47, z], 0.025);
      cylinder(i === 1 ? BUTTER : CLAY, px + 0.025, y + 0.49, z, 0.045, 0.045, { seg: 6, res: 10 });
    }
  }
}

function pvPanel(x, y, z, w, d, tilt) {
  const parts = [box(METAL, 0, 0, 0, w, 0.045, d), box(NAVY, 0, 0.026, 0, w - 0.055, 0.012, d - 0.055), decal(SOLAR, 0, 0.034, 0, w - 0.085, d - 0.085, 'up')];
  for (const part of parts) transform(part, { rotX: tilt, move: [x, y, z] });
}

export default async function make(row) {
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  const room = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <image href="data:${glass.mime};base64,${glass.data.toString('base64')}" width="256" height="256"/>
    <path d="M24 76H232V202H24Z" fill="${C.teal}" opacity=".53"/>
    <path d="M29 205H227V220H29ZM39 220H48V248H39ZM208 220H217V248H208Z" fill="${C.sand}"/>
    <rect x="131" y="123" width="65" height="54" rx="4" fill="${C.navy}"/><rect x="138" y="130" width="51" height="39" fill="${C.mint}"/>
    <path d="M142 157L151 146L163 151L175 136L185 140" fill="none" stroke="${C.teal}" stroke-width="4"/><path d="M160 179V201M148 202H178" stroke="${C.navy}" stroke-width="6"/>
    <path d="M55 142V168L41 196Q39 202 48 203H83Q91 202 88 195L73 168V142ZM51 140H77" fill="${C.ivory}" stroke="${C.navy}" stroke-width="3"/>
    <path d="M49 184H81L86 198H45Z" fill="${C.mint}"/><rect x="97" y="174" width="20" height="28" rx="3" fill="${C.butter}"/>
    <path d="M106 176V153M107 166Q84 158 93 147Q107 146 107 163M108 160Q125 145 129 155Q125 168 108 166" stroke="${C.sage}" fill="${C.sage}" stroke-width="3"/>
    <path d="M36 55L111 11H140L36 86ZM154 106L228 54V68L175 106Z" fill="${C.white}" opacity=".26"/>
    <path d="M25 18H231" stroke="${C.ivory}" stroke-width="4" opacity=".5"/>
  </svg>`;
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="4" y="4" width="504" height="120" rx="13" fill="${C.mint}" stroke="${C.teal}" stroke-width="5"/>
    <path d="M26 74Q18 25 66 32Q72 69 26 74ZM27 75L57 43" fill="${C.sage}" stroke="${C.teal}" stroke-width="4"/>
    <text x="287" y="79" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="38" fill="${C.navy}">친환경 에너지 연구소</text>
    <rect y="128" width="100" height="48" fill="${C.navy}"/><text x="50" y="161" text-anchor="middle" font-family="sans-serif" font-size="30" fill="${C.ivory}">12-3</text>
    <text x="202" y="160" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="${C.navy}">에너지 체험실</text>
    <rect x="304" y="128" width="96" height="48" fill="${C.mint}"/><text x="352" y="160" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="${C.navy}">연구중</text>
    <rect x="400" y="128" width="112" height="48" fill="${C.navy}"/><text x="456" y="160" text-anchor="middle" font-family="monospace" font-size="25" fill="${C.mint}">4.8 kW</text>
    <rect y="180" width="170" height="76" fill="${C.sky}"/><text x="85" y="229" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="${C.navy}">태양광</text>
    <rect x="170" y="180" width="170" height="76" fill="${C.sage}"/><text x="255" y="229" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="${C.navy}">분리수거</text>
    <rect x="340" y="180" width="172" height="76" fill="${C.cream}"/><path d="M358 212H494M358 228H494M358 244H494" stroke="${C.warmGrey}" stroke-width="5"/>
  </svg>`;
  const cells = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${C.navy}"/>${Array.from({ length: 6 }, (_, j) => Array.from({ length: 4 }, (_, i) => `<rect x="${i * 64 + 3}" y="${j * 42 + 3}" width="58" height="36" rx="5" fill="${C.navy}" stroke="${C.sky}" stroke-width="1.5"/>`).join('')).join('')}<path d="M64 0V256M192 0V256" stroke="${C.steel}" stroke-width="2"/><path d="M5 10L230 256H256V223L30 0Z" fill="${C.sky}" opacity=".09"/></svg>`;

  // Exact original plot extents; all props sit on the raised paved courtyard.
  roundedBox(STONE, 0, 0.05, 0, row.w, 0.10, row.d, 0.035, { ...soft, res: 1 });
  box(SAGE, 0, 0.115, 0, 5.0, 0.03, 4.7);
  box(STONE, 0, 0.15, 0, 4.78, 0.04, 4.48, { uv: 1, res: 0.8 });

  // Left main volume: the sloping cap is a wedge, not a new gabled roof.
  box(WALL, -0.77, 1.36, -0.64, 2.78, 2.38, 2.40, { res: 0.65, uv: 1.5 });
  const cap = box(WALL, -0.77, 3.20, -0.64, 2.78, 1.30, 2.40);
  for (let i = 0; i < cap.positions.length; i += 3) {
    const t = (cap.positions[i + 1] - 2.55) / 1.30;
    cap.positions[i + 1] = 2.55 + t * (0.56 - cap.positions[i + 2]) * (1.30 / 2.4);
    if (cap.normals[i + 1] > 0.5) { cap.normals[i + 1] = 0.879; cap.normals[i + 2] = 0.476; }
  }
  transform(cap, {});
  box(STONE, -0.77, 0.29, -0.64, 2.82, 0.24, 2.44);
  box(TEAL, -0.77, 1.55, -0.64, 2.84, 0.075, 2.45);
  for (const x of [-2.12, 0.57]) box(IVORY, x, 1.38, 0.59, 0.10, 2.40, 0.10);

  const roofAngle = Math.atan2(1.30, 2.4) * 180 / Math.PI;
  const roofLength = Math.hypot(2.64, 2.64 * 1.30 / 2.4);
  transform(box(TEAL, 0, 0, 0, 3.00, 0.105, roofLength), { rotX: roofAngle, move: [-0.77, 3.26, -0.64] });
  for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
    const localZ = (j - 1) * 0.92, radians = roofAngle * Math.PI / 180;
    pvPanel(-0.77 + (i - 1) * 0.94, 3.26 - localZ * Math.sin(radians) + 0.09, -0.64 + localZ * Math.cos(radians), 0.88, 0.85, roofAngle);
  }
  // Front gutter and the downpipe visibly return rainwater to the plot.
  box(IVORY, -0.77, 2.49, 0.73, 3.03, 0.09, 0.12);
  cylinder(TEAL, -2.23, 1.39, 0.65, 0.043, 2.40, { seg: 8, res: 10 });
  box(TEAL, -2.18, 0.28, 0.65, 0.19, 0.08, 0.09);
  window(-1.44, 1.02, 0.565, 1.12, 0.88, '+z', 2);
  window(-1.44, 2.08, 0.565, 1.12, 0.62, '+z', 2);
  window(-0.10, 2.08, 0.565, 0.94, 0.62, '+z', 2);
  window(-1.38, 2.35, -1.845, 1.08, 0.76, '-z', 1);
  window(-0.02, 2.35, -1.845, 0.82, 0.76, '-z', 1);
  // The loft exhaust and surface-mounted solar conduit explain the rear wall.
  box(IVORY, -0.88, 3.30, -1.875, 1.30, 0.43, 0.07);
  box(NAVY, -0.88, 3.30, -1.916, 1.15, 0.31, 0.025);
  for (let i = 0; i < 5; i++) box(METAL, -0.88, 3.18 + i * 0.06, -1.938, 1.16, 0.025, 0.035);
  box(STONE, -0.88, 3.54, -1.91, 1.40, 0.055, 0.19);
  cylinder(METAL, 0.555, 2.30, -1.905, 0.025, 2.90, { seg: 8, res: 10 });
  box(METAL, 0.455, 3.75, -1.905, 0.20, 0.05, 0.05);
  window(-2.165, 1.03, -0.69, 1.25, 0.86, '-x', 2);
  window(-2.165, 2.39, -0.69, 1.25, 0.62, '-x', 2);

  // Low annex, same right-hand position and planted flat roof as the source.
  box(WALL, 1.40, 1.18, 0.12, 1.56, 2.02, 1.40, { res: 0.55, uv: 1.5 });
  box(STONE, 1.4, 0.29, 0.12, 1.60, 0.24, 1.44);
  box(TEAL, 1.42, 2.18, 0.13, 1.67, 0.10, 1.55);
  box(IVORY, 1.42, 2.26, 0.13, 1.72, 0.075, 1.60);
  box(SAGE, 1.42, 2.304, 0.13, 1.50, 0.015, 1.38);
  window(1.42, 1.21, 0.825, 1.10, 1.05, '+z', 2);
  window(2.185, 1.27, 0.02, 0.87, 0.84, '+x', 1);
  planter(1.43, 2.32, 0.59, 1.24, 0.34);
  cylinder(TEAL, 1.10, 2.52, -0.14, 0.055, 0.43, { seg: 8, res: 10 });
  cylinder(MINT, 1.10, 2.76, -0.14, 0.28, 0.08, { seg: 12, res: 10 });
  cylinder(METAL, 1.10, 2.85, -0.14, 0.025, 0.15, { seg: 8, res: 10 });
  cylinder(IVORY, 1.86, 2.56, -0.27, 0.23, 0.48, { seg: 10, res: 10 });
  for (const y of [2.39, 2.72]) cylinder(METAL, 1.86, y, -0.27, 0.236, 0.035, { seg: 10, res: 10 });
  cylinder(TEAL, 1.86, 2.815, -0.27, 0.25, 0.035, { seg: 10, res: 10 });
  cylinder(TEAL, 2.20, 1.24, -0.46, 0.035, 2.12, { seg: 8, res: 10 });
  box(TEAL, 2.05, 2.315, -0.46, 0.32, 0.05, 0.06);

  // Glazed vestibule carries the real door to the catalog entrance at +z.
  box(STONE, 0, 0.205, 1.48, 1.30, 0.07, 1.94);
  for (const x of [-0.59, 0.59]) {
    box(TEAL, x, 1.17, 1.50, 0.065, 1.88, 1.84);
    box(MINT, x, 0.55, 1.50, 0.075, 0.63, 1.84);
    box(IVORY, x, 2.10, 1.50, 0.08, 0.075, 1.84);
    window(x + Math.sign(x) * 0.045, 1.43, 1.45, 1.38, 0.69, x < 0 ? '-x' : '+x', 1);
  }
  for (const x of [-0.50, 0.50]) box(IVORY, x, 1.16, 2.415, 0.08, 1.88, 0.07);
  box(IVORY, 0, 2.07, 2.415, 1.08, 0.10, 0.07);
  box(TEAL, 0, 1.15, 2.388, 0.92, 1.80, 0.045);
  decal(GLASS, 0, 1.36, 2.414, 0.80, 1.18, '+z');
  box(MINT, 0, 0.53, 2.414, 0.80, 0.33, 0.018);
  box(IVORY, 0, 1.05, 2.435, 0.76, 0.035, 0.024);
  box(METAL, 0.28, 1.20, 2.436, 0.035, 0.29, 0.028);
  box(STONE, 0, 0.24, 2.37, 1.11, 0.065, 0.16);
  roundedBox(TEAL, 0, 2.17, 1.88, 1.68, 0.105, 1.12, 0.035, soft);
  box(WOOD, 0, 2.11, 1.88, 1.54, 0.035, 1.04);
  roundedBox(IVORY, 0, 2.43, 2.407, 2.48, 0.43, 0.064, 0.035, soft);
  label(0, 2.43, 2.442, 2.40, 0.39, [0, 0, 512, 128]);
  label(-0.17, 1.73, 2.416, 0.30, 0.13, [304, 128, 96, 48]);
  box(TEAL, -0.66, 1.73, 2.33, 0.20, 0.055, 0.055);
  box(NAVY, -0.75, 1.73, 2.33, 0.23, 0.15, 0.08);
  label(-0.75, 1.73, 2.373, 0.21, 0.125, [0, 128, 100, 48]);
  box(METAL, 0.77, 1.89, 2.30, 0.18, 0.20, 0.13);
  box(TEAL, 0.67, 1.89, 2.30, 0.23, 0.05, 0.05);
  box(BUTTER, 0.77, 1.88, 2.371, 0.13, 0.13, 0.025);
  box(TEAL, 0.66, 1.15, 2.15, 0.17, 0.28, 0.08);

  // Original rear turbine, with three tapered blades and warm safety tips.
  cylinder(STONE, 1.48, 0.35, -1.36, 0.36, 0.36, { seg: 10, res: 10 });
  cylinder(IVORY, 1.48, 2.55, -1.36, 0.19, 4.04, { seg: 10, res: 1 });
  for (const y of [1.76, 3.77]) cylinder(TEAL, 1.48, y, -1.36, 0.198, 0.23, { seg: 10, res: 10 });
  roundedBox(IVORY, 1.48, 4.67, -1.31, 0.49, 0.36, 0.73, 0.04, soft);
  box(TEAL, 1.48, 4.69, -0.938, 0.32, 0.09, 0.014);
  cylinder(METAL, 1.48, 4.78, -0.85, 0.13, 0.25, { axis: 'z', seg: 12, res: 10 });
  for (const angle of [0, 120, 240]) {
    const blade = box(IVORY, 0, 0.60, 0, 0.18, 1.0, 0.06);
    for (let i = 0; i < blade.positions.length; i += 3) blade.positions[i] *= 1 - 0.42 * ((blade.positions[i + 1] - 0.10) / 1.0);
    transform(blade, { rotZ: angle, move: [1.48, 4.78, -0.69] });
    transform(box(CLAY, 0, 1.0475, 0.003, 0.107, 0.105, 0.066), { rotZ: angle, move: [1.48, 4.78, -0.69] });
  }
  cylinder(TEAL, 1.48, 4.78, -0.641, 0.15, 0.09, { axis: 'z', seg: 12, res: 10 });

  // Two courtyard energy cabinets and the original inclined solar exhibit.
  for (const x of [-1.88, -1.20]) {
    box(STONE, x, 0.24, 1.17, 0.53, 0.14, 0.47);
    roundedBox(IVORY, x, 0.66, 1.17, 0.44, 0.73, 0.37, 0.03, soft);
    box(TEAL, x, 1.05, 1.17, 0.49, 0.075, 0.42);
    box(MINT, x, 0.70, 1.364, 0.28, 0.40, 0.025);
    box(NAVY, x, 0.78, 1.38, 0.20, 0.13, 0.012);
    label(x, 0.78, 1.39, 0.185, 0.105, [400, 128, 112, 48]);
    box(METAL, x + 0.14, 0.56, 1.39, 0.025, 0.11, 0.025);
  }
  for (const x of [-1.96, -1.04]) {
    box(TEAL, x, 0.39, 1.89, 0.045, 0.44, 0.045);
    bar(TEAL, [x, 0.20, 1.70], [x, 0.58, 1.90], 0.04);
  }
  pvPanel(-1.50, 0.65, 1.88, 1.22, 0.58, 25);
  box(IVORY, -1.50, 0.45, 2.142, 0.75, 0.20, 0.035);
  label(-1.50, 0.45, 2.161, 0.71, 0.18, [0, 180, 170, 76]);

  // Bench, pocket garden, recycling and the outdoor lab's service equipment.
  for (const x of [1.18, 2.00]) box(TEAL, x, 0.38, 1.33, 0.07, 0.42, 0.34);
  for (const z of [1.20, 1.32, 1.44]) box(WOOD, 1.59, 0.60, z, 1.12, 0.07, 0.095);
  for (const x of [1.16, 2.02]) box(TEAL, x, 0.71, 1.15, 0.045, 0.68, 0.045);
  for (const y of [0.83, 0.99]) box(WOOD, 1.59, y, 1.15, 1.14, 0.12, 0.055);
  planter(1.65, 0.17, 1.97, 1.32, 0.44, true);
  for (const z of [-0.69, -1.26]) {
    roundedBox(MINT, 2.11, 0.46, z, 0.46, 0.58, 0.43, 0.025, soft);
    box(TEAL, 2.11, 0.77, z, 0.49, 0.075, 0.46);
    label(2.347, 0.51, z, 0.31, 0.17, [170, 180, 170, 76], '+x');
    box(NAVY, 2.35, 0.68, z, 0.01, 0.06, 0.21);
  }
  box(IVORY, 2.29, 1.53, -0.18, 0.29, 0.46, 0.62);
  label(2.441, 1.54, -0.18, 0.49, 0.33, [340, 180, 172, 76], '+x');
  for (const z of [-0.41, 0.05]) box(METAL, 2.28, 1.25, z, 0.30, 0.045, 0.04);
  bar(IVORY, [2.20, 1.37, -0.48], [2.20, 0.24, -0.48], 0.045);
  box(TEAL, 0.44, 0.64, -1.93, 0.38, 0.72, 0.16);
  label(0.44, 0.78, -2.015, 0.28, 0.12, [400, 128, 112, 48], '-z');
  roundedBox(IVORY, -0.20, 0.73, -1.945, 0.50, 0.80, 0.18, 0.025, soft);
  box(TEAL, -0.20, 0.76, -2.044, 0.40, 0.07, 0.025);
  label(-0.20, 1.00, -2.038, 0.34, 0.15, [0, 180, 170, 76], '-z');
  for (const x of [-0.33, -0.08]) cylinder(METAL, x, 0.275, -1.94, 0.025, 0.21, { seg: 8, res: 10 });
  box(TEAL, 0.13, 0.47, -1.94, 0.18, 0.04, 0.04);

  return {
    materials: [
      { name: 'Warm lime plaster', texture: 0 }, { name: 'Pale concrete and sills', texture: 1 },
      { name: 'Opaque glass with reflected lab rooms', texture: 2 }, { name: 'Korean ecolab sign and plates', texture: 3 },
      { name: 'Photovoltaic cells', texture: 4 }, { name: 'Oak bench and sunshades', texture: 5 },
      ...[['Ivory enamel', P.ivory], ['Mint enamel', P.mint], ['Teal frames', P.teal], ['Navy recesses', P.navy], ['Sage planting', P.sage], ['Terracotta', P.clay], ['Brushed steel', P.steel], ['Soil and seals', P.charcoal], ['Warm light', P.butter]].map(([name, c]) => ({ name, color: colour(c) })),
    ],
    textures: [await plasterTexture(P.cream, { size: 256 }), await concreteTexture(P.sand, { size: 128, joint: 0.8 }), await drawing(room, 256, 256), await drawing(signs, 512, 256), await drawing(cells, 256, 256), await woodTexture('oak', { size: 128 })],
    bake: { rays: 48, far: 1.2, strength: 0.42 },
  };
}
