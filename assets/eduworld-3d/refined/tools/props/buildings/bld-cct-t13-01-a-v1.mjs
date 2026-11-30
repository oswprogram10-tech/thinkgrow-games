// Harbor control tower: preserve the slim shaft, overhanging cab, hip roof and mast.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, plasterTexture, concreteTexture, metalTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const P = PALETTE;
const hex = color => '#' + color.map(v => v.toString(16).padStart(2, '0')).join('');
const rgba = color => [...color.map(v => v / 255), 1];
const soft = { seg: 1, res: 10 };
const WALL = 0, STONE = 1, ROOF = 2, GLASS = 3, ATLAS = 4, WOOD = 5;
const IVORY = 6, TEAL = 7, NAVY = 8, STEEL = 9, BRASS = 10, LEAF = 11, CLAY = 12, LIGHT = 13, SKY = 14;

function patch(x, y, z, w, h, facing, region) {
  const part = decal(ATLAS, x, y, z, w, h, facing);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (region[0] + part.uvs[i] * region[2]) / 512;
    part.uvs[i + 1] = (region[1] + part.uvs[i + 1] * region[3]) / 512;
  }
  return part;
}

function beam(material, a, b, thickness) {
  const d = b.map((v, i) => v - a[i]), length = Math.hypot(...d);
  const centre = a.map((v, i) => (v + b[i]) / 2);
  const part = box(material, ...centre, thickness, length, thickness);
  transform(part, { rotX: Math.asin(d[2] / length) * 180 / Math.PI, rotZ: Math.atan2(-d[0], d[1]) * 180 / Math.PI, about: centre });
  return part;
}

function roofFace(vertices) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  if (n[1] < 0) { vertices.reverse(); n = n.map(q => -q); }
  const length = Math.hypot(...n); n = n.map(q => q / length);
  const positions = vertices.flat();
  allParts().push({
    material: ROOF, positions, normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] / 1.5, p[2] / 1.5]),
    indices: vertices.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) },
  });
}

function plant(x, z, ground = 0) {
  cylinder(CLAY, x, ground + 0.15, z, 0.18, 0.30, { seg: 10, res: 1 });
  cylinder(IVORY, x, ground + 0.29, z, 0.193, 0.055, { seg: 10, res: 1 });
  cylinder(NAVY, x, ground + 0.318, z, 0.157, 0.015, { seg: 10, res: 1 });
  cylinder(TEAL, x, ground + 0.46, z, 0.025, 0.30, { seg: 6, res: 1 });
  roundedBox(LEAF, x, ground + 0.59, z, 0.34, 0.34, 0.33, 0.12, soft);
  for (const side of [-1, 1]) {
    const p = box(LEAF, x + side * 0.14, ground + 0.48, z + side * 0.035, 0.21, 0.08, 0.13);
    transform(p, { rotZ: side * 30, about: [x + side * 0.14, ground + 0.48, z + side * 0.035] });
  }
}

function smallWindow(x, y, z, facing, width = 0.55, height = 0.84) {
  const side = facing.endsWith('x');
  box(NAVY, x, y, z, side ? 0.075 : width + 0.12, height + 0.12, side ? width + 0.12 : 0.075);
  const offset = facing.startsWith('-') ? -0.045 : 0.045;
  decal(GLASS, x + (side ? offset : 0), y, z + (side ? 0 : offset), width, height, facing);
  box(IVORY, x, y - height / 2 - 0.055, z, side ? 0.16 : width + 0.18, 0.09, side ? width + 0.18 : 0.16);
  for (const s of [-1, 1]) box(IVORY, x + (side ? offset : s * width / 2), y, z + (side ? s * width / 2 : offset), side ? 0.05 : 0.045, height + 0.03, side ? 0.045 : 0.05);
  box(IVORY, x + (side ? offset : 0), y, z + (side ? 0 : offset), side ? 0.05 : width, 0.045, side ? width : 0.05);
}

async function signAtlas() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const stations = [0, 170, 340].map((x, i) => `
    <g transform="translate(${x},128)">
      <rect width="172" height="160" fill="${c.teal}"/>
      <path d="M8 4 L60 4 L13 98 H0 V62Z" fill="${c.mint}" opacity=".55"/>
      <path d="M0 50H172 M84 0V80" stroke="${c.sky}" stroke-width="2" opacity=".5"/>
      <rect x="17" y="57" width="62" height="49" rx="4" fill="${c.navy}"/>
      <rect x="22" y="62" width="52" height="37" fill="${c.sage}"/>
      <circle cx="48" cy="81" r="14" fill="none" stroke="${c.teal}" stroke-width="2"/>
      <path d="M48 66V96 M33 81H63 M48 81L60 69" stroke="${c.navy}" stroke-width="2"/>
      <rect x="91" y="62" width="58" height="42" rx="3" fill="${c.navy}"/>
      <rect x="96" y="67" width="48" height="30" fill="${c.sky}"/>
      <path d="M99 89L109 77L119 85L130 73L141 80" fill="none" stroke="${c.ivory}" stroke-width="3"/>
      <path d="M48 105V115 M120 104V115" stroke="${c.ivory}" stroke-width="4"/>
      <rect x="7" y="115" width="158" height="10" rx="3" fill="${c.cream}"/>
      <path d="M18 125V160 M154 125V160" stroke="${c.warmGrey}" stroke-width="5"/>
      <rect x="${i === 1 ? 66 : 76}" y="132" width="34" height="26" rx="9" fill="${c.navy}"/>
    </g>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${c.ivory}"/>
    <rect width="512" height="128" rx="10" fill="${c.navy}"/>
    <rect x="7" y="7" width="498" height="114" rx="7" fill="none" stroke="${c.mint}" stroke-width="3"/>
    <g stroke="${c.ivory}" stroke-width="4" fill="none"><rect x="25" y="28" width="60" height="41" rx="3"/><path d="M55 69V81 M39 82H72 M32 100Q44 89 56 100T80 100"/></g>
    <text x="299" y="66" font-family="WenQuanYi Zen Hei" font-size="60" text-anchor="middle" fill="${c.ivory}">항만관제센터</text>
    <text x="297" y="101" font-family="sans-serif" font-size="21" letter-spacing="3" text-anchor="middle" fill="${c.mint}">HARBOR CONTROL · A</text>
    ${stations}
    <rect x="0" y="288" width="128" height="88" rx="7" fill="${c.navy}"/>
    <text x="64" y="316" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="${c.mint}">항만로</text>
    <text x="64" y="356" font-family="sans-serif" font-size="36" font-weight="bold" text-anchor="middle" fill="${c.ivory}">13-01</text>
    <rect x="128" y="288" width="160" height="88" fill="${c.cream}"/>
    <text x="208" y="319" font-family="WenQuanYi Zen Hei" font-size="23" text-anchor="middle" fill="${c.navy}">관제동 입구</text>
    <text x="208" y="352" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="${c.navy}">관계자 외 출입제한</text>
    <rect x="288" y="288" width="224" height="88" fill="${c.teal}"/>
    <text x="400" y="321" font-family="sans-serif" font-size="27" text-anchor="middle" fill="${c.ivory}">VHF 12 · 24H</text>
    <text x="400" y="354" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="${c.ivory}">안전한 바다, 함께</text>
    <rect x="0" y="376" width="256" height="136" fill="${c.cream}"/>
    <text x="128" y="404" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="${c.navy}">항로 안내</text>
    <rect x="13" y="416" width="230" height="82" fill="${c.sky}"/>
    <path d="M13 421H80V449H46V498 M243 430H190V470H213V498" fill="${c.sand}" stroke="${c.ivory}" stroke-width="4"/>
    <path d="M128 492L128 454L155 426" fill="none" stroke="${c.navy}" stroke-width="3" stroke-dasharray="6 4"/>
    <path d="M112 469H142L135 479H120Z" fill="${c.ivory}"/>
    <rect x="256" y="376" width="128" height="136" fill="${c.mint}"/>
    <text x="320" y="424" font-family="WenQuanYi Zen Hei" font-size="24" text-anchor="middle" fill="${c.navy}">분리수거</text>
    <path d="M300 458L320 441L340 458 M340 458L333 481H307L300 458" stroke="${c.navy}" stroke-width="4" fill="none"/>
    <rect x="384" y="376" width="128" height="136" fill="${c.cream}"/>
    <text x="448" y="422" font-family="sans-serif" font-size="26" text-anchor="middle" fill="${c.navy}">VTS</text>
    <text x="448" y="460" font-family="WenQuanYi Zen Hei" font-size="24" text-anchor="middle" fill="${c.navy}">관제중</text>
    <path d="M410 483H486" stroke="${c.teal}" stroke-width="6"/>
  </svg>`, 512, 512);
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h;
  const ex = row.entrance.x, ez = row.entrance.z;
  const coreW = 2.5248, coreD = 1.845, front = coreD / 2;

  // The original 5 m shaft and small footing, rather than a new wide podium.
  roundedBox(STONE, 0, 0.09, 0, 2.6748, 0.18, 1.995, 0.035, soft);
  box(WALL, 0, 2.68, 0, coreW, 5.0, coreD, { uv: 1.5, res: 0.85 });
  box(STONE, 0, 0.30, 0, 2.56, 0.24, 1.88, { uv: 1 });
  for (const s of [-1, 1]) {
    box(IVORY, s * 1.218, 2.79, front + 0.014, 0.075, 4.78, 0.035);
    box(IVORY, s * 1.218, 2.79, -front - 0.014, 0.075, 4.78, 0.035);
  }

  // Door is on the supplied entrance plane, facing +z.
  roundedBox(STONE, ex, 0.035, 1.47, 2.98, 0.07, 0.88, 0.035, soft);
  box(STONE, ex, 0.10, 1.30, 1.18, 0.14, 0.58);
  box(STONE, ex, 0.16, 1.17, 1.03, 0.14, 0.37);
  for (const s of [-1, 1]) {
    box(STEEL, s * 0.64, 0.495, 1.51, 0.045, 0.85, 0.045);
    box(TEAL, s * 0.64, 0.089, 1.51, 0.12, 0.038, 0.12);
    beam(TEAL, [s * 0.64, 0.92, 1.51], [s * 0.64, 1.04, 0.94], 0.045);
  }
  box(LIGHT, 0, 0.078, 1.735, 0.73, 0.016, 0.25);
  for (const x of [-0.25, -0.125, 0, 0.125, 0.25]) box(BRASS, x, 0.089, 1.735, 0.025, 0.006, 0.18);
  box(NAVY, ex, 1.19, 0.984, 1.04, 2.08, 0.12);
  box(TEAL, ex, 1.18, ez - 0.035, 0.90, 1.94, 0.065);
  decal(GLASS, ex, 1.42, ez, 0.71, 1.31, '+z');
  for (const s of [-1, 1]) box(IVORY, ex + s * 0.49, 1.23, ez + 0.005, 0.065, 2.08, 0.075);
  box(IVORY, ex, 2.24, ez + 0.005, 1.045, 0.08, 0.075);
  box(IVORY, ex, 0.73, ez + 0.007, 0.88, 0.055, 0.045);
  box(BRASS, ex + 0.29, 1.10, ez + 0.056, 0.035, 0.30, 0.04);
  box(BRASS, ex, 1.15, ez + 0.034, 0.61, 0.033, 0.035);
  patch(ex, 1.70, ez + 0.008, 0.33, 0.35, '+z', [384, 376, 128, 136]);
  roundedBox(TEAL, ex, 2.40, 1.23, 1.65, 0.13, 0.76, 0.045, soft);
  box(IVORY, ex, 2.328, 1.48, 1.34, 0.025, 0.12);
  for (const s of [-1, 1]) {
    const brace = box(STEEL, s * 0.61, 2.19, 1.12, 0.035, 0.39, 0.035);
    transform(brace, { rotX: 38, about: [s * 0.61, 2.19, 1.12] });
  }
  box(NAVY, -0.83, 2.04, 0.97, 0.25, 0.30, 0.11);
  box(LIGHT, -0.83, 2.04, 1.037, 0.17, 0.19, 0.055);
  box(TEAL, 0.83, 1.44, 0.972, 0.16, 0.26, 0.10);
  box(BRASS, 0.83, 1.49, 1.031, 0.067, 0.036, 0.028);
  patch(0.84, 2.09, 0.974, 0.38, 0.26, '+z', [0, 288, 128, 88]);

  roundedBox(IVORY, 0, 3.05, front + 0.073, 2.46, 0.75, 0.11, 0.045, soft);
  patch(0, 3.05, front + 0.131, 2.36, 0.65, '+z', [0, 0, 512, 128]);
  box(IVORY, 1.296, 3.26, -0.04, 0.065, 0.37, 0.99);
  patch(1.333, 3.26, -0.04, 0.91, 0.30, '+x', [288, 288, 224, 88]);
  smallWindow(0, 4.19, front + 0.032, '+z', 0.62, 0.91);
  smallWindow(-1.288, 2.95, 0.10, '-x', 0.55, 0.90);
  smallWindow(-1.288, 4.20, -0.13, '-x', 0.55, 0.84);
  smallWindow(0.17, 3.12, -0.956, '-z', 0.64, 0.82);
  smallWindow(0.17, 4.30, -0.956, '-z', 0.64, 0.82);

  // Cantilever deck and visible support brackets keep the distinctive top-heavy mass.
  roundedBox(IVORY, 0, 5.28, 0, 4.734, 0.20, 3.5055, 0.035, soft);
  box(TEAL, 0, 5.193, 0, 4.62, 0.055, 3.40);
  for (const s of [-1, 1]) for (const x of [-0.94, 0.94]) {
    const brace = box(IVORY, x, 4.83, s * 1.225, 0.11, 0.98, 0.11);
    transform(brace, { rotX: s * 38, about: [x, 4.83, s * 1.225] });
  }

  // Opaque reflected glass plus illustrated consoles, desks and chairs.
  const cabW = 4.46, cabD = 3.30, glassY = 5.995, glassH = 1.23;
  box(TEAL, 0, glassY, 0, cabW, glassH, cabD);
  for (const sign of [-1, 1]) {
    const facing = sign > 0 ? '+z' : '-z';
    for (let i = 0; i < 3; i++) {
      const x = -cabW / 2 + (i + 0.5) * cabW / 3;
      decal(GLASS, x, glassY, sign * (cabD / 2 + 0.004), cabW / 3 - 0.065, glassH - 0.04, facing);
      patch(x, 5.72, sign * (cabD / 2 + 0.007), cabW / 3 - 0.08, 0.62, facing, [i * 170, 128, 170, 160]);
    }
    for (let i = 0; i <= 3; i++) box(IVORY, -cabW / 2 + i * cabW / 3, glassY, sign * (cabD / 2 + 0.018), 0.065, glassH + 0.04, 0.075);
    box(IVORY, 0, 5.42, sign * (cabD / 2 + 0.055), cabW + 0.13, 0.08, 0.17);
    box(IVORY, 0, 6.12, sign * (cabD / 2 + 0.019), cabW, 0.037, 0.055);
  }
  for (const sign of [-1, 1]) {
    const facing = sign > 0 ? '+x' : '-x';
    for (let i = 0; i < 2; i++) {
      const z = -cabD / 2 + (i + 0.5) * cabD / 2;
      decal(GLASS, sign * (cabW / 2 + 0.004), glassY, z, cabD / 2 - 0.065, glassH - 0.04, facing);
      patch(sign * (cabW / 2 + 0.007), 5.72, z, cabD / 2 - 0.08, 0.62, facing, [i * 170, 128, 170, 160]);
    }
    for (let i = 0; i <= 2; i++) box(IVORY, sign * (cabW / 2 + 0.018), glassY, -cabD / 2 + i * cabD / 2, 0.075, glassH + 0.04, 0.065);
    box(IVORY, sign * (cabW / 2 + 0.055), 5.42, 0, 0.17, 0.08, cabD + 0.13);
    box(IVORY, sign * (cabW / 2 + 0.019), 6.12, 0, 0.055, 0.037, cabD);
  }
  // Working harbor details: front rain wipers, under-cab lights and an eave camera.
  for (const x of [-cabW / 3, 0, cabW / 3]) {
    cylinder(STEEL, x, 5.53, 1.714, 0.043, 0.033, { axis: 'z', seg: 6, res: 1 });
    beam(NAVY, [x, 5.53, 1.736], [x + 0.21, 6.02, 1.736], 0.022);
    beam(NAVY, [x + 0.13, 5.89, 1.743], [x + 0.30, 6.32, 1.743], 0.034);
  }
  for (const x of [-1.67, 1.67]) {
    box(STEEL, x, 5.17, 1.45, 0.06, 0.15, 0.06);
    roundedBox(NAVY, x, 5.09, 1.47, 0.21, 0.12, 0.18, 0.025, soft);
    box(LIGHT, x, 5.075, 1.567, 0.15, 0.075, 0.025);
  }
  box(STEEL, 2.09, 6.55, 1.71, 0.055, 0.17, 0.065);
  roundedBox(IVORY, 2.09, 6.46, 1.77, 0.22, 0.14, 0.28, 0.035, soft);
  box(NAVY, 2.09, 6.46, 1.917, 0.14, 0.085, 0.02);
  box(SKY, 2.09, 6.46, 1.929, 0.06, 0.05, 0.008);
  roundedBox(IVORY, 0, 6.61, 0, 4.66, 0.11, 3.50, 0.028, soft);

  // The original shallow four-sided hip roof, full catalog width and depth.
  const rx = W / 2, rz = D / 2, ridge = (W - D) / 2;
  const a = [-rx, 6.67, -rz], b = [rx, 6.67, -rz], c = [rx, 6.67, rz], d = [-rx, 6.67, rz];
  const left = [-ridge, 7.18, 0], right = [ridge, 7.18, 0];
  roofFace([a, b, right, left]); roofFace([d, left, right, c]);
  roofFace([a, left, d]); roofFace([b, c, right]);
  const slope = (7.18 - 6.67) / rz;
  for (const s of [-1, 1]) {
    for (const x of [-2.2, -1.65, -1.1, -0.55, 0, 0.55, 1.1, 1.65, 2.2]) {
      const start = Math.max(0.035, Math.abs(x) - ridge + 0.025);
      beam(NAVY, [x, 7.18 - slope * start + 0.012, s * start], [x, 6.687, s * (rz - 0.025)], 0.018);
    }
    for (const z of [-1.36, -0.68, 0, 0.68, 1.36]) {
      const start = ridge + Math.abs(z) + 0.03;
      beam(NAVY, [s * start, 7.18 - slope * (start - ridge) + 0.012, z], [s * (rx - 0.025), 6.687, z], 0.018);
    }
    for (const t of [-1, 1]) beam(NAVY, [s * (rx - 0.025), 6.687, t * (rz - 0.025)], [s * ridge, 7.19, 0], 0.037);
  }
  for (const s of [-1, 1]) {
    roundedBox(ROOF, 0, 6.635, s * (rz - 0.035), W, 0.105, 0.07, 0.025, soft);
    roundedBox(ROOF, s * (rx - 0.035), 6.635, 0, 0.07, 0.105, D - 0.10, 0.025, soft);
  }
  roundedBox(ROOF, 0, 7.18, 0, ridge * 2 + 0.12, 0.065, 0.12, 0.025, soft);
  cylinder(STEEL, 0, 7.22, 0, 0.11, 0.12, { seg: 10, res: 1 });
  cylinder(NAVY, 0, (7.18 + H) / 2, 0, 0.033, H - 7.18, { seg: 8, res: 1 });
  box(IVORY, 0, 7.54, 0, 1.10, 0.13, 0.15);
  box(TEAL, 0, 7.54, 0.081, 0.88, 0.036, 0.014);

  // Rear rainwater pipes, service cupboard, equipment and a small roof exhaust.
  for (const x of [-1.22, 1.22]) {
    cylinder(TEAL, x, 2.68, -0.986, 0.034, 5.0, { seg: 8, res: 6 });
    for (const y of [0.62, 2.75, 4.73]) box(STEEL, x, y, -0.982, 0.10, 0.045, 0.09);
    cylinder(TEAL, x, 0.205, -1.057, 0.034, 0.18, { axis: 'z', seg: 8, res: 1 });
  }
  box(TEAL, -0.37, 1.11, -0.968, 0.65, 1.26, 0.10);
  box(IVORY, -0.37, 1.11, -1.028, 0.56, 1.16, 0.035);
  for (let i = 0; i < 5; i++) box(STEEL, -0.37, 1.29 + i * 0.075, -1.052, 0.42, 0.025, 0.025);
  box(BRASS, -0.16, 0.98, -1.057, 0.025, 0.11, 0.028);
  patch(0.57, 1.37, -0.958, 0.54, 0.42, '-z', [288, 288, 224, 88]);

  const acX = 1.48, acY = 2.10, acZ = -0.22;
  for (const z of [-0.55, 0.12]) {
    box(STEEL, 1.42, acY - 0.34, z, 0.42, 0.055, 0.055);
    box(STEEL, 1.30, acY - 0.17, z, 0.055, 0.34, 0.055);
  }
  roundedBox(IVORY, acX, acY, acZ, 0.37, 0.60, 0.88, 0.04, soft);
  cylinder(NAVY, 1.677, acY, -0.31, 0.23, 0.025, { axis: 'x', seg: 12, res: 1 });
  cylinder(STEEL, 1.696, acY, -0.31, 0.075, 0.035, { axis: 'x', seg: 8, res: 1 });
  for (const angle of [0, 60, 120]) {
    const grille = box(STEEL, 1.701, acY, -0.31, 0.023, 0.42, 0.022);
    transform(grille, { rotX: angle, about: [1.701, acY, -0.31] });
  }
  for (let i = 0; i < 4; i++) box(TEAL, 1.676, acY - 0.18 + i * 0.12, 0.10, 0.018, 0.033, 0.12);
  cylinder(IVORY, 1.32, 1.08, -0.72, 0.026, 1.92, { seg: 6, res: 3 });
  box(IVORY, 1.39, 2.01, -0.72, 0.17, 0.05, 0.05);

  box(TEAL, 1.15, 6.99, -0.83, 0.31, 0.32, 0.30);
  box(IVORY, 1.15, 7.16, -0.83, 0.43, 0.06, 0.41);
  for (let i = 0; i < 3; i++) box(NAVY, 1.15, 6.91 + i * 0.07, -0.669, 0.22, 0.025, 0.025);

  // Street-level details stay under the original roof's footprint.
  plant(-1.15, 1.55, 0.07); plant(1.15, 1.55, 0.07);
  for (const z of [-0.38, 0.48]) {
    box(TEAL, 1.89, 0.24, z, 0.34, 0.48, 0.065);
    box(NAVY, 1.89, 0.035, z, 0.42, 0.07, 0.13);
  }
  for (const x of [1.75, 1.87, 1.99]) box(WOOD, x, 0.49, 0.05, 0.10, 0.065, 1.16, { uv: 1 });
  for (const y of [0.70, 0.85]) box(WOOD, 1.64, y, 0.05, 0.065, 0.11, 1.16, { uv: 1 });
  for (const z of [-0.39, 0.49]) {
    box(TEAL, 1.64, 0.66, z, 0.045, 0.47, 0.045);
    box(TEAL, 2.045, 0.59, z, 0.04, 0.21, 0.04);
    roundedBox(WOOD, 1.85, 0.70, z, 0.46, 0.055, 0.07, 0.018, { ...soft, uv: 1 });
  }

  roundedBox(TEAL, -1.74, 0.31, -0.42, 0.40, 0.62, 0.43, 0.045, soft);
  roundedBox(IVORY, -1.74, 0.64, -0.42, 0.45, 0.07, 0.47, 0.025, soft);
  patch(-1.74, 0.36, -0.199, 0.28, 0.29, '+z', [256, 376, 128, 136]);
  patch(-1.74, 0.36, -0.642, 0.28, 0.29, '-z', [256, 376, 128, 136]);
  box(NAVY, -1.74, 0.57, -0.192, 0.23, 0.06, 0.018);
  box(TEAL, -1.57, 0.79, 0.48, 0.065, 1.58, 0.065);
  roundedBox(IVORY, -1.57, 1.45, 0.48, 0.62, 0.43, 0.10, 0.025, soft);
  patch(-1.57, 1.45, 0.537, 0.55, 0.35, '+z', [0, 376, 256, 136]);
  patch(-1.57, 1.45, 0.423, 0.55, 0.30, '-z', [288, 288, 224, 88]);

  return {
    materials: [
      { name: 'Warm cream rendered tower', texture: 0 },
      { name: 'Concrete footing and entrance steps', texture: 1 },
      { name: 'Muted blue standing metal roof', texture: 2 },
      { name: 'Opaque reflected cab glazing', texture: 3 },
      { name: 'Korean civic signs and control-room illustration', texture: 4 },
      { name: 'Oak waiting bench', texture: 5 },
      ...[['Ivory window frames', P.ivory], ['Harbor teal equipment', P.teal], ['Navy recesses', P.navy], ['Aluminium fittings', P.steel], ['Brass handles', P.brass], ['Sage foliage', P.sage], ['Terracotta pots', P.clay], ['Warm entrance light', P.butter], ['Sky trim', P.sky]].map(([name, color]) => ({ name, color: rgba(color) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256 }),
      await concreteTexture(P.sand, { size: 128, joint: 0.5 }),
      await metalTexture(P.navy, { size: 128 }),
      await glassTexture({ tint: P.teal, curtain: P.ivory, size: 128 }),
      await signAtlas(),
      await woodTexture('oak', { size: 128, marks: false }),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.43 },
  };
}
