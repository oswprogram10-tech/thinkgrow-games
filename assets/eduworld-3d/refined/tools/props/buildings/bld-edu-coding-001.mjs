// 어린이 코딩 & 로봇 소프트웨어 학원.
// Preserve the original one-storey cream block, mint belt, flat roof, oversized
// code monitor and keyboard, three stacked blocks, and the mouse on its pad.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, concreteTexture,
  glassTexture, labelTexture, drawing,
} from '../../style.mjs';

// Palette entries are sRGB; glTF baseColorFactor is linear, unlike a texture.
const rgb = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const ink = (c) => `rgb(${c.join(',')})`;
const soft = { seg: 1, res: 8 };
const tube = { seg: 8, res: 8 };

// A cropped, opaque part of the shared 256px neighbourhood/classroom drawing.
function picture(mat, x, y, z, w, h, crop, face = '+z') {
  const p = decal(mat, x, y, z, w, h, face);
  const [u, v, cw, ch] = crop.map((n) => n / 256);
  p.uvs = [u, v + ch, u + cw, v + ch, u + cw, v, u, v];
  return p;
}

function detailDrawing() {
  const c = Object.fromEntries(Object.entries(P).map(([key, value]) => [key, ink(value)]));
  const wood = ink(WOODS.oak.base);
  const text = (x, y, s, value, fill = c.navy) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" text-anchor="middle" fill="${fill}">${value}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${c.ivory}"/>
    <g>
      <rect width="128" height="128" fill="${c.sky}"/>
      <path d="M0 19H128V82H0Z" fill="${c.cream}"/>
      <rect x="9" y="24" width="27" height="36" rx="2" fill="${c.sage}"/>
      <path d="M14 35H31M14 43H27M14 51H30" stroke="${c.ivory}" stroke-width="3"/>
      <rect x="13" y="68" width="104" height="9" rx="2" fill="${wood}"/>
      <path d="M20 77V113M110 77V113" stroke="${c.navy}" stroke-width="5"/>
      <rect x="39" y="37" width="36" height="30" rx="3" fill="${c.navy}"/>
      <rect x="43" y="41" width="28" height="21" rx="2" fill="${c.teal}"/>
      <path d="M48 46H61M51 51H66M48 56H58" stroke="${c.butter}" stroke-width="3"/>
      <path d="M55 66V70H64" stroke="${c.navy}" stroke-width="4"/>
      <rect x="87" y="45" width="22" height="22" rx="3" fill="${c.navy}"/>
      <rect x="90" y="48" width="16" height="15" fill="${c.mint}"/>
      <rect x="43" y="83" width="28" height="22" rx="6" fill="${c.lilac}"/>
      <path d="M49 104V119M67 104V119" stroke="${c.navy}" stroke-width="4"/>
      <rect x="8" y="5" width="8" height="112" fill="${c.ivory}"/>
      <path d="M2 10L123 53" stroke="${c.white}" stroke-width="4" opacity=".55"/>
    </g>
    <g transform="translate(128 0)">
      <rect width="128" height="128" fill="${c.sky}"/>
      <rect x="0" y="18" width="128" height="76" fill="${c.cream}"/>
      <rect x="10" y="25" width="108" height="42" rx="3" fill="${c.sand}"/>
      <path d="M19 32H111M19 41H111M19 50H111M19 59H111" stroke="${c.ivory}" stroke-dasharray="2 8" stroke-width="2"/>
      <path d="M60 34V26" stroke="${c.navy}" stroke-width="3"/>
      <circle cx="60" cy="24" r="4" fill="${c.peach}"/>
      <rect x="41" y="35" width="39" height="29" rx="7" fill="${c.mint}"/>
      <rect x="47" y="42" width="27" height="13" rx="5" fill="${c.navy}"/>
      <circle cx="54" cy="48" r="3" fill="${c.ivory}"/><circle cx="67" cy="48" r="3" fill="${c.ivory}"/>
      <path d="M48 66L42 78M72 66L79 78" stroke="${c.teal}" stroke-width="8"/>
      <rect x="8" y="78" width="112" height="10" rx="2" fill="${wood}"/>
      <path d="M17 88V120M112 88V120" stroke="${c.navy}" stroke-width="5"/>
      <rect x="16" y="61" width="17" height="16" fill="${c.butter}"/>
      <rect x="88" y="67" width="22" height="10" fill="${c.lilac}"/>
      <path d="M7 13L119 57" stroke="${c.white}" stroke-width="4" opacity=".55"/>
      <rect x="113" y="4" width="9" height="120" fill="${c.ivory}"/>
    </g>
    <rect x="2" y="130" width="124" height="44" rx="5" fill="${c.butter}"/>
    ${text(64, 151, 17, '체험 수업')}${text(64, 168, 11, '코딩 · 로봇 만들기')}
    <rect x="130" y="130" width="124" height="44" rx="6" fill="${c.navy}"/>
    ${text(192, 159, 27, '24-3', c.ivory)}
    <rect x="2" y="178" width="124" height="36" rx="4" fill="${c.ivory}"/>
    ${text(64, 201, 20, '수업중')}
    <rect x="130" y="178" width="124" height="36" rx="4" fill="${c.mint}"/>
    ${text(192, 201, 17, '로봇 연구실')}
    <rect x="2" y="218" width="60" height="36" rx="5" fill="${c.lilac}"/>
    ${text(32, 244, 26, '&lt;/&gt;')}
    <rect x="66" y="218" width="60" height="36" rx="5" fill="${c.sage}"/>
    ${text(96, 242, 18, '분리수거')}
    <rect x="130" y="218" width="124" height="36" rx="4" fill="${c.ivory}"/>
    ${text(192, 232, 11, '방과후 코딩 교실')}${text(192, 248, 13, '14:00 ~ 19:00')}
  </svg>`;
}

export default async function make(row) {
  const materials = [], textures = [];
  const paint = (name, color) => materials.push({ name, color: rgb(color) }) - 1;
  const tex = async (name, recipe) => {
    const texture = textures.push(await recipe) - 1;
    return materials.push({ name, texture }) - 1;
  };
  const wall = await tex('Warm cream plaster', plasterTexture(P.cream, { size: 256, seed: 91 }));
  const brick = await tex('Sand brick plinth', brickTexture(P.sand, { rows: 8, mortar: P.ivory, size: 256 }));
  const stone = await tex('Fine concrete paving', concreteTexture(P.warmGrey, { joint: 0.5, size: 256 }));
  const glass = await tex('Opaque sky glass and curtains', glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 }));
  const sign = await tex('Korean academy sign', labelTexture([
    { text: '어린이 코딩 &amp; 로봇', size: 43, color: ink(P.navy) },
    { text: '소프트웨어 학원', size: 30, color: ink(P.teal) },
  ], { width: 512, height: 128, paper: ink(P.ivory), border: ink(P.mint), radius: 9, out: [512, 128] }));
  const art = await tex('Classroom scenes and neighbourhood labels', drawing(detailDrawing(), 256, 256));
  const mint = paint('Mint painted trim', P.mint), teal = paint('Teal window edges', P.teal);
  const navy = paint('Matte navy roof and frames', P.navy), ivory = paint('Ivory enamel', P.ivory);
  const butter = paint('Butter canopy and keys', P.butter), lilac = paint('Lilac coding blocks', P.lilac);
  const peach = paint('Peach code blocks', P.peach), clay = paint('Terracotta pots', P.clay);
  const sage = paint('Sage leaves', P.sage), steel = paint('Brushed steel fittings', P.steel);
  const dark = paint('Charcoal gaskets and soil', P.charcoal), sky = paint('Pastel monitor screen', P.sky);
  const oak = paint('Natural oak bench slats', WOODS.oak.base), brass = paint('Warm brass hardware', P.brass);

  const cropped = (x, y, z, w, h, crop, face) => picture(art, x, y, z, w, h, crop, face);
  const locally = (at, angle, make) => {
    const first = allParts().length;
    make();
    for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: at });
  };

  function window(at, w, h, angle, scene) {
    locally(at, angle, () => {
      box(navy, 0, 0, 0.025, w + 0.13, h + 0.13, 0.06);
      decal(glass, 0, 0, 0.058, w, h, '+z');
      if (scene !== undefined) cropped(0, -h * 0.075, 0.062, w - 0.07, h * 0.78,
        [scene * 128, 0, 128, 128]);
      for (const x of [-w / 2, w / 2]) box(ivory, x, 0, 0.075, 0.065, h + 0.08, 0.07);
      for (const y of [-h / 2, h / 2]) box(ivory, 0, y, 0.075, w + 0.09, 0.065, 0.07);
      box(teal, 0.10, 0, 0.09, 0.035, h, 0.045);
      box(ivory, 0, h * 0.25, 0.094, w, 0.03, 0.04);
      box(stone, 0, -h / 2 - 0.065, 0.08, w + 0.23, 0.09, 0.26);
    });
  }

  // The catalog footprint is the original paved plot, not just the little shop.
  box(stone, 0, 0.06, 0, row.w, 0.12, row.d, { uv: 1, res: 1 });
  box(stone, 0, 0.15, -0.035, row.w - 0.18, 0.06, row.d - 0.17, { uv: 1, res: 1 });
  for (const x of [-2.56, 2.56]) box(ivory, x, 0.185, 0, 0.055, 0.015, 4.58);
  for (const z of [-2.35, 2.35]) box(ivory, 0, 0.185, z, 5.10, 0.015, 0.055);

  const bx = -0.87, bz = -0.30, front = 1.20, back = -1.80;
  box(brick, bx, 0.425, bz, 2.90, 0.49, 3.00, { uv: 1.1, res: 0.85 });
  box(wall, bx, 1.735, bz, 2.90, 2.13, 3.00, { uv: 1.3, res: 0.85 });
  // Wraparound belt and a small drip line retain the distinctive original trim.
  box(mint, bx, 2.025, bz, 3.01, 0.105, 3.11);
  box(teal, bx, 1.965, bz, 2.96, 0.025, 3.06);
  roundedBox(navy, bx, 2.89, bz, 3.08, 0.18, 3.18, 0.025, soft);
  for (const x of [bx - 1.505, bx + 1.505]) box(steel, x, 2.988, bz, 0.055, 0.016, 3.11);
  for (const z of [bz - 1.53, bz + 1.53]) box(steel, bx, 2.988, z, 3.01, 0.016, 0.055);

  // Framed, sill-edged classroom windows: computers, child-size chairs, robot kits.
  window([-1.55, 1.28, front], 1.20, 1.18, 0, 0);
  for (const [z, scene] of [[-1.04, 0], [0.43, 1]]) {
    window([0.58, 1.30, z], 0.92, 1.10, 90, scene);
    window([-2.32, 1.30, z], 0.92, 1.10, -90, scene);
  }
  for (const [x, scene] of [[-1.66, 0], [-0.32, 1]]) window([x, 1.31, back], 0.84, 1.08, 180, scene);

  roundedBox(teal, bx, 2.47, 1.255, 2.76, 0.59, 0.12, 0.035, soft);
  decal(sign, bx, 2.47, 1.317, 2.66, 0.53, '+z');
  // Three coloured tabs echo the original block-shaped facade lettering.
  for (const [i, mat] of [lilac, butter, peach].entries()) box(mat, -1.93 + i * 0.27, 2.78, 1.245, 0.22, 0.065, 0.07);

  // Shallow glazed entrance reaches the catalog entrance (0, +2.45).
  // The front of its outer frame is exactly z = row.entrance.z.
  const dz = row.entrance?.z ?? row.d / 2;
  box(stone, 0, 0.16, 1.84, 1.28, 0.08, 1.22);
  box(brick, 0, 0.35, 1.80, 1.12, 0.34, 1.28);
  for (const x of [-0.55, 0.55]) {
    box(teal, x, 1.24, 1.82, 0.065, 1.80, 1.20);
    decal(glass, x + (x < 0 ? -0.035 : 0.035), 1.32, 1.83, 1.08, 1.49, x < 0 ? '-x' : '+x');
    for (const z of [1.25, 1.85, 2.40]) box(ivory, x + (x < 0 ? -0.04 : 0.04), 1.30, z, 0.05, 1.62, 0.045);
    box(ivory, x, 2.10, 1.83, 0.11, 0.07, 1.22);
  }
  box(navy, 0, 1.20, dz - 0.085, 1.13, 2.02, 0.035);
  decal(glass, 0, 1.24, dz - 0.043, 0.96, 1.78, '+z');
  for (const x of [-0.52, 0.52]) box(teal, x, 1.20, dz - 0.025, 0.075, 2.02, 0.05);
  for (const y of [0.225, 2.175]) box(teal, 0, y, dz - 0.025, 1.10, 0.075, 0.05);
  box(steel, 0, 0.41, dz - 0.028, 0.96, 0.22, 0.03);
  box(steel, 0, 1.06, dz - 0.022, 0.73, 0.045, 0.038);
  for (const x of [-0.32, 0.32]) box(steel, x, 1.06, dz - 0.035, 0.035, 0.075, 0.02);
  cropped(0, 1.51, dz - 0.039, 0.43, 0.125, [0, 176, 128, 40]);
  // Low two-level entrance sill, with a brass anti-slip edge.
  box(stone, 0, 0.12, 2.35, 1.24, 0.24, 0.20);
  box(brass, 0, 0.243, 2.422, 1.10, 0.006, 0.05);
  roundedBox(butter, 0, 2.235, 1.86, 1.30, 0.13, 1.18, 0.035, soft);
  for (const x of [-0.50, -0.25, 0, 0.25, 0.50]) {
    box(ivory, x, 2.303, 1.86, 0.085, 0.006, 1.12);
    box(ivory, x, 2.235, 2.447, 0.085, 0.09, 0.006);
  }
  box(ivory, 0, 2.16, 2.40, 1.25, 0.08, 0.055);
  cropped(0.33, 2.165, 2.431, 0.24, 0.085, [128, 128, 128, 48]);
  locally([0.603, 1.89, 2.04], 90, () => {
    box(navy, 0, 0, 0.012, 0.44, 0.19, 0.025);
    cropped(0, 0, 0.027, 0.41, 0.16, [128, 128, 128, 48]);
  });
  box(navy, 0.64, 1.96, 2.32, 0.12, 0.07, 0.08);
  roundedBox(ivory, 0.66, 2.045, 2.34, 0.18, 0.20, 0.12, 0.025, soft);
  box(butter, 0.66, 2.045, 2.408, 0.11, 0.13, 0.018);

  // The iconic rooftop code-board, braced down to real footplates.
  for (const x of [bx - 0.48, bx + 0.48]) {
    box(steel, x, 3.0125, -0.70, 0.31, 0.065, 1.00);
    box(navy, x, 3.3375, -0.62, 0.095, 0.72, 0.10);
    const brace = box(steel, x, 3.2875, -0.92, 0.045, 0.74, 0.045);
    transform(brace, { rotX: 37, about: [x, 3.2875, -0.92] });
  }
  roundedBox(navy, bx, 4.53, -0.62, 2.10, 2.14, 0.19, 0.035, soft);
  roundedBox(sky, bx, 4.53, -0.515, 1.88, 1.92, 0.035, 0.02, soft);
  const code = [
    [-0.53, 5.20, 0.46, clay], [-0.26, 4.94, 0.68, brass],
    [0.06, 4.67, 0.96, navy], [-0.18, 4.40, 0.69, lilac],
    [-0.38, 4.13, 0.57, teal],
  ];
  for (const [x, y, w, mat] of code) roundedBox(mat, bx + x, y, -0.485, w, 0.135, 0.045, 0.015, soft);
  cropped(bx, 3.76, -0.484, 1.55, 0.22, [128, 176, 128, 40]);
  // Back panel: reinforcement rails, a small maker's plaque and screw caps.
  for (const y of [3.72, 5.32]) box(steel, bx, y, -0.728, 1.89, 0.04, 0.035);
  for (const x of [bx - 0.82, bx + 0.82]) box(teal, x, 4.53, -0.73, 0.045, 1.69, 0.035);
  cropped(bx, 4.49, -0.731, 0.90, 0.28, [128, 176, 128, 40], '-z');
  box(navy, bx, 5.62, -0.62, 0.19, 0.04, 0.15);
  cylinder(butter, bx, row.h - 0.07, -0.62, 0.066, 0.14, { ...tube, seg: 10 });

  // Low oversize keyboard on the roof, retaining the original playful identity.
  roundedBox(navy, bx, 3.035, 0.27, 1.88, 0.11, 0.71, 0.035, soft);
  for (let r = 0; r < 2; r++) for (let k = 0; k < 6; k++) {
    const mat = [peach, ivory, mint, sky, lilac, butter][(k + r) % 6];
    box(mat, bx - 0.73 + k * 0.29, 3.12, 0.08 + r * 0.24, 0.24, 0.085, 0.19);
  }
  box(butter, bx, 3.125, 0.56, 1.15, 0.09, 0.13);

  // Three original stacked coding blocks become a friendly unbranded robot.
  const rx = 1.66, rz = -0.62;
  roundedBox(lilac, rx, 0.49, rz, 0.86, 0.62, 0.83, 0.045, soft);
  roundedBox(mint, rx, 1.075, rz, 0.70, 0.55, 0.70, 0.04, soft);
  roundedBox(butter, rx, 1.58, rz, 0.52, 0.46, 0.53, 0.04, soft);
  cropped(rx, 0.51, rz + 0.419, 0.56, 0.31, [0, 216, 64, 40]);
  roundedBox(navy, rx, 1.60, rz + 0.274, 0.37, 0.20, 0.035, 0.04, soft);
  for (const x of [rx - 0.09, rx + 0.09]) box(ivory, x, 1.62, rz + 0.295, 0.055, 0.065, 0.018);
  box(teal, rx, 1.86, rz, 0.03, 0.10, 0.03);
  roundedBox(peach, rx, 1.925, rz, 0.11, 0.09, 0.10, 0.03, soft);
  for (const s of [-1, 1]) box(peach, rx + s * 0.40, 1.04, rz, 0.12, 0.20, 0.24);

  // Original giant mouse and pad, with a top seam and warm-coloured scroll wheel.
  roundedBox(navy, 1.59, 0.205, 1.22, 1.20, 0.05, 1.29, 0.025, soft);
  roundedBox(ivory, 1.59, 0.51, 1.22, 0.73, 0.57, 0.94, 0.265, { seg: 3, res: 8 });
  box(steel, 1.59, 0.789, 1.38, 0.016, 0.01, 0.23);
  cylinder(clay, 1.59, 0.80, 1.06, 0.070, 0.13, { ...tube, axis: 'x', seg: 10 });

  // A grounded wooden waiting bench on the original forecourt.
  for (const x of [-2.13, -1.27]) {
    box(navy, x, 0.36, 2.04, 0.065, 0.36, 0.39);
    box(navy, x, 0.69, 1.88, 0.05, 0.61, 0.05);
  }
  for (const z of [1.92, 2.06, 2.20]) box(oak, -1.70, 0.56, z, 1.22, 0.065, 0.115);
  for (const y of [0.77, 0.93]) box(oak, -1.70, y, 1.88, 1.22, 0.125, 0.055);

  function plant(x, z, scale = 1) {
    const y = 0.18, h = 0.28 * scale, r = 0.16 * scale;
    cylinder(clay, x, y + h / 2, z, r, h, { ...tube, seg: 10 });
    cylinder(clay, x, y + h - 0.025, z, r + 0.025, 0.065, { ...tube, seg: 10 });
    cylinder(dark, x, y + h + 0.01, z, r * 0.88, 0.02, tube);
    box(sage, x, y + h + 0.13, z, 0.035, 0.25, 0.035);
    for (const [dx, dy, dz, mat] of [[-0.08, 0.12, 0, sage], [0.08, 0.17, -0.02, mint], [0, 0.27, 0.02, sage]]) {
      roundedBox(mat, x + dx * scale, y + h + dy * scale, z + dz * scale,
        0.20 * scale, 0.22 * scale, 0.20 * scale, 0.08 * scale, soft);
    }
  }
  plant(-2.34, 1.35, 0.9);
  plant(0.78, 2.12, 0.85);

  // Small A-frame, clear of the entrance and mouse pad, advertising trial lessons.
  const noticeStart = allParts().length;
  box(oak, 1.76, 0.65, 2.12, 0.65, 0.66, 0.045);
  box(navy, 1.76, 0.65, 2.149, 0.57, 0.57, 0.018);
  cropped(1.76, 0.765, 2.160, 0.54, 0.205, [0, 128, 128, 48]);
  cropped(1.76, 0.515, 2.160, 0.54, 0.165, [128, 216, 128, 40]);
  for (const x of [1.49, 2.03]) box(oak, x, 0.56, 2.12, 0.05, 0.76, 0.05);
  for (const part of allParts().slice(noticeStart)) transform(part, { rotX: -12, about: [1.76, 0.65, 2.12] });
  for (const x of [1.49, 2.03]) {
    const leg = box(oak, x, 0.54, 1.98, 0.05, 0.74, 0.045);
    transform(leg, { rotX: 14, about: [x, 0.54, 1.98] });
  }
  box(brass, 1.76, 0.91, 2.068, 0.67, 0.035, 0.07);

  locally([0.58, 2.47, 0.30], 90, () => {
    roundedBox(teal, 0, 0, 0.04, 0.85, 0.28, 0.08, 0.02, soft);
    cropped(0, 0, 0.082, 0.78, 0.23, [128, 176, 128, 40]);
  });

  // Service details sit on the back and right wall rather than hovering nearby.
  box(ivory, 0.78, 2.39, -1.02, 0.39, 0.48, 0.76);
  for (const z of [-1.28, -0.77]) box(steel, 0.75, 2.12, z, 0.40, 0.06, 0.06);
  cylinder(dark, 0.984, 2.39, -1.05, 0.175, 0.018, { ...tube, axis: 'x', seg: 12 });
  cylinder(steel, 0.997, 2.39, -1.05, 0.145, 0.02, { ...tube, axis: 'x', seg: 12 });
  for (let i = 0; i < 5; i++) box(ivory, 1.014, 2.27 + i * 0.06, -1.05, 0.024, 0.017, 0.28);
  box(steel, 0.675, 1.19, -1.43, 0.035, 1.98, 0.035);
  box(steel, 0.675, 2.18, -1.39, 0.035, 0.035, 0.12);
  for (const y of [0.60, 1.50]) box(steel, 0.625, y, -1.43, 0.13, 0.035, 0.07);
  box(dark, 0.675, 0.187, -1.43, 0.16, 0.014, 0.16);
  box(steel, bx, 2.78, -1.875, 2.98, 0.085, 0.09);
  cylinder(steel, -2.30, 1.48, -1.89, 0.035, 2.60, tube);
  for (const y of [0.40, 1.43, 2.55]) box(navy, -2.30, y, -1.87, 0.12, 0.04, 0.07);
  box(steel, -2.25, 2.80, -1.89, 0.16, 0.07, 0.07);
  box(steel, -2.30, 0.22, -1.97, 0.07, 0.07, 0.21);
  for (const [x, z, h] of [[-2.03, -1.42, 0.29], [0.24, -1.42, 0.23]]) {
    box(steel, x, 3.005, z, 0.30, 0.05, 0.30);
    cylinder(steel, x, 3.01 + h / 2, z, 0.095, h, { ...tube, seg: 10 });
    roundedBox(navy, x, 3.02 + h, z, 0.28, 0.06, 0.28, 0.025, soft);
  }
  box(navy, bx, 0.48, -1.815, 0.48, 0.19, 0.035);
  for (const y of [0.42, 0.48, 0.54]) box(steel, bx, y, -1.84, 0.40, 0.025, 0.025);
  box(teal, 1.55, 0.43, -1.88, 0.43, 0.50, 0.41);
  roundedBox(navy, 1.55, 0.70, -1.88, 0.47, 0.065, 0.45, 0.025, soft);
  cropped(1.55, 0.47, -1.668, 0.32, 0.16, [64, 216, 64, 40]);
  cropped(1.55, 0.47, -2.092, 0.32, 0.16, [64, 216, 64, 40], '-z');
  box(steel, 1.55, 0.75, -1.88, 0.18, 0.035, 0.055);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.48 } };
}
