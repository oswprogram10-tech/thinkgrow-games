// 철도박물관 · A · 기본형
// A low, broad neighbourhood museum: keep the original single rectangular body,
// its one long hipped roof, and the shallow columned porch on the +z front.
import { registry, base, hip, box, cylinder, decal, transform } from './_gH.mjs';
import { roundedBox } from '../../kit.mjs';
import { woodTexture, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];

function pixel(mat, x, y, z, w, h, facing, rect, aw = 512, ah = 512) {
  const p = decal(mat, x, y, z, w, h, facing);
  p.uvs = [rect[0] / aw, (rect[1] + rect[3]) / ah, (rect[0] + rect[2]) / aw, (rect[1] + rect[3]) / ah,
    (rect[0] + rect[2]) / aw, rect[1] / ah, rect[0] / aw, rect[1] / ah];
  return p;
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const R = registry();
  await base(R, { wall: [231, 225, 205], roof: [105, 125, 132], seed: 46 });
  await R.tex('oak joinery', woodTexture('oak', { size: 128, marks: false, seed: 46 }));

  const P = {
    ink: [70, 72, 78], dark: [77, 91, 96], doorDeep: [75, 117, 121],
    trim: [250, 246, 236], wood: [190, 150, 112], leaf: [146, 190, 138],
    leaf2: [120, 168, 120], glow: [255, 240, 190], brass: [206, 176, 112],
  };
  for (const [k, c] of Object.entries(P)) R.color(k, c);
  const M = R.id;

  // One compact atlas keeps the museum name, opaque exhibit scenes, posters and
  // small wayfinding marks readable without adding extra textures.
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#f3ead3"/>
    <rect x="4" y="4" width="504" height="92" rx="10" fill="#527b7d" stroke="#f5e5b8" stroke-width="4"/>
    <circle cx="54" cy="50" r="30" fill="#e8d6a5"/><circle cx="54" cy="50" r="21" fill="#527b7d"/><circle cx="54" cy="50" r="12" fill="#e8d6a5"/>
    <path d="M26 50h56M54 22v56" stroke="#fff7df" stroke-width="4"/>
    <text x="294" y="62" font-family="WenQuanYi Zen Hei" font-size="47" font-weight="bold" fill="#fff7df" text-anchor="middle">철도박물관</text>
    <g transform="translate(0 112)"><rect width="178" height="160" rx="7" fill="#d6e7e8"/><path d="M0 0h178v20H0z" fill="#79979a"/>
      <rect x="14" y="35" width="150" height="86" fill="#f7efd9" stroke="#b29466" stroke-width="5"/>
      <path d="M25 101h128M32 83h94v13H32z" fill="#b66f4e"/><path d="M45 56h38v25H45z" fill="#668d91"/>
      <circle cx="51" cy="103" r="13" fill="#485d63"/><circle cx="108" cy="103" r="13" fill="#485d63"/><circle cx="51" cy="103" r="6" fill="#d6c79f"/><circle cx="108" cy="103" r="6" fill="#d6c79f"/>
      <path d="M127 43v38M140 43v38" stroke="#9c7651" stroke-width="5"/><circle cx="133" cy="36" r="9" fill="#f0d27e"/>
      <text x="89" y="146" font-family="WenQuanYi Zen Hei" font-size="15" fill="#52696a" text-anchor="middle">옛 기차 모형</text></g>
    <g transform="translate(186 112)"><rect width="178" height="160" rx="7" fill="#dbe9e8"/><path d="M0 0h178v20H0z" fill="#79979a"/>
      <rect x="14" y="35" width="150" height="86" rx="4" fill="#f4eedc" stroke="#a18460" stroke-width="5"/>
      <path d="M27 91h111v16H27z" fill="#426b70"/><path d="M38 67h42v24H38zM80 75h20l12 16H80z" fill="#557d83"/>
      <circle cx="49" cy="108" r="11" fill="#554f49"/><circle cx="104" cy="108" r="11" fill="#554f49"/><circle cx="49" cy="108" r="5" fill="#dfcfaa"/><circle cx="104" cy="108" r="5" fill="#dfcfaa"/>
      <path d="M53 60v-9h13v9" fill="#a9684f"/><text x="89" y="146" font-family="WenQuanYi Zen Hei" font-size="15" fill="#52696a" text-anchor="middle">증기기관차 전시</text></g>
    <g transform="translate(372 112)"><rect width="136" height="160" rx="6" fill="#fff7e7" stroke="#9c8260" stroke-width="4"/><rect x="10" y="10" width="116" height="78" fill="#c9dfe2"/>
      <path d="M17 72h101v10H17zM27 51h54v20H27z" fill="#a85f4e"/><circle cx="41" cy="76" r="8" fill="#4e5a5c"/><circle cx="88" cy="76" r="8" fill="#4e5a5c"/>
      <text x="68" y="113" font-family="WenQuanYi Zen Hei" font-size="18" fill="#5c5142" text-anchor="middle">기차의 역사</text><text x="68" y="138" font-family="WenQuanYi Zen Hei" font-size="14" fill="#7a6b56" text-anchor="middle">작은 전시실</text></g>
    <g transform="translate(0 288)"><rect width="238" height="102" rx="7" fill="#91b6ad" stroke="#f7efd9" stroke-width="4"/><text x="119" y="39" font-family="WenQuanYi Zen Hei" font-size="20" fill="#fff7df" text-anchor="middle">기차의 역사</text><text x="119" y="70" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff7df" text-anchor="middle">철길 따라 추억 여행</text><path d="M33 84h172" stroke="#f5e8c5" stroke-width="5"/></g>
    <g transform="translate(250 288)"><rect width="124" height="102" rx="7" fill="#f6f1e5" stroke="#809798" stroke-width="4"/><text x="62" y="40" font-family="WenQuanYi Zen Hei" font-size="17" fill="#526f74" text-anchor="middle">번호판</text><text x="62" y="78" font-family="WenQuanYi Zen Hei" font-size="27" fill="#665c4c" text-anchor="middle">12-3</text></g>
    <g transform="translate(386 288)"><rect width="122" height="102" rx="7" fill="#53676b" stroke="#e7d6a9" stroke-width="4"/><text x="61" y="36" font-family="WenQuanYi Zen Hei" font-size="16" fill="#f5e7c4" text-anchor="middle">관람 안내</text><text x="61" y="63" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff6dd" text-anchor="middle">09:00 - 18:00</text><text x="61" y="87" font-family="WenQuanYi Zen Hei" font-size="13" fill="#e8d79f" text-anchor="middle">월요일 휴관</text></g>
    <g transform="translate(0 404)"><rect width="168" height="92" rx="7" fill="#e4c98e"/><text x="84" y="34" font-family="WenQuanYi Zen Hei" font-size="16" fill="#4e625f" text-anchor="middle">어린이 전시관</text><path d="M24 72h120M84 42v43" stroke="#557579" stroke-width="6"/><circle cx="84" cy="47" r="18" fill="none" stroke="#557579" stroke-width="5"/></g>
    <g transform="translate(178 404)"><rect width="160" height="92" rx="7" fill="#f7f0df" stroke="#68868a" stroke-width="4"/><text x="80" y="37" font-family="WenQuanYi Zen Hei" font-size="17" fill="#547579" text-anchor="middle">철도 유물 소장</text><text x="80" y="67" font-family="WenQuanYi Zen Hei" font-size="15" fill="#775c43" text-anchor="middle">기증 · 보존 · 전시</text></g>
    <g transform="translate(348 404)"><rect width="160" height="92" rx="7" fill="#dbe9e8" stroke="#809798" stroke-width="4"/><text x="80" y="39" font-family="WenQuanYi Zen Hei" font-size="18" fill="#526f74" text-anchor="middle">관람중</text><text x="80" y="70" font-family="WenQuanYi Zen Hei" font-size="15" fill="#665c4c" text-anchor="middle">가족 환영</text></g>
  </svg>`;
  await R.tex('museum atlas', drawing(atlas, 512, 512));

  const eave = 2.90;
  const frontWall = 2.78;
  const backWall = -2.86;
  const frontEdge = row.entrance.z;

  // Pad, low stone plinth and the original broad single volume.
  box(M.conc, 0, 0.06, 0, W, 0.12, D, { uv: 1.6, res: 0.9 });
  box(M.sand, 0, 0.19, 0, W - 0.18, 0.18, D - 0.18, { uv: 1.0 });
  box(M.wall, 0, (0.27 + frontWall) / 2, (backWall + frontWall) / 2, W - 0.40, frontWall - 0.27, frontWall - backWall, { uv: 2, res: 1.1 });
  box(M.trim, 0, frontWall + 0.04, 0, W - 0.26, 0.12, D - 0.28);
  for (const x of [-W / 2 + 0.24, W / 2 - 0.24]) box(M.trim, x, 1.52, frontWall + 0.02, 0.14, 2.42, 0.08);

  // The reviewer specifically asked for one long hipped roof. The ridge runs
  // along x over the whole rectangular body, with no valley in the middle.
  hip(M.roof, M.roofedge, 0, eave, 0, W, D, H - eave, { uv: 1.55, rl: W * 0.54 });
  box(M.roofedge, 0, H - 0.035, 0, W * 0.54 + 0.10, 0.07, 0.12);

  // Front shallow portico: slim columns, flat canopy, and the entrance exactly
  // on the supplied +z approach. Everything stays within the source envelope
  // except for this same modest porch projection.
  const postZ = 3.10;
  for (const x of [-3.42, -1.15, 1.15, 3.42]) {
    box(M.trim, x, 1.43, postZ, 0.14, 2.52, 0.14);
    box(M.sand, x, 0.18, postZ, 0.28, 0.16, 0.28);
    box(M.trim, x, 2.68, postZ, 0.26, 0.14, 0.25);
  }
  box(M.sage, 0, 2.80, 3.30, 7.28, 0.16, 0.425);
  box(M.trim, 0, 2.72, 3.49, 7.30, 0.10, 0.045);
  for (const x of [-3.0, -2.0, -1.0, 0, 1.0, 2.0, 3.0]) box(x % 2 ? M.cream : M.ivory, x, 2.885, 3.46, 0.46, 0.018, 0.035);
  box(M.teal, 0, 2.91, 3.4875, 3.35, 0.42, 0.05);
  pixel(M.atlas, 0, 2.91, 3.514, 3.20, 0.37, '+z', [0, 0, 512, 100]);

  // Main glass entry, with a bright lamp, brass push bar, and two low steps.
  const doorZ = frontEdge - 0.025;
  box(M.dark, 0, 1.20, doorZ - 0.04, 1.28, 2.28, 0.10);
  box(M.doorDeep, 0, 1.15, doorZ - 0.005, 1.08, 2.10, 0.055);
  pixel(M.glass, 0, 1.64, doorZ + 0.032, 0.70, 0.90, '+z', [186, 114, 178, 158]);
  box(M.trim, 0, 1.64, doorZ + 0.01, 0.035, 0.92, 0.025);
  box(M.trim, 0, 1.64, doorZ + 0.01, 0.72, 0.035, 0.025);
  box(M.brass, 0, 1.03, doorZ - 0.015, 0.80, 0.035, 0.035);
  cylinder(M.brass, 0.36, 0.97, doorZ - 0.02, 0.035, 0.08, { axis: 'z', seg: 8, res: 1 });
  box(M.teal, 0, 0.68, doorZ - 0.01, 0.78, 0.58, 0.03);
  box(M.sand, 0, 0.14, doorZ - 0.12, 1.36, 0.16, 0.28);
  box(M.sand, 0, 0.06, frontEdge - 0.10, 1.62, 0.12, 0.20);
  box(M.dark, 0.88, 2.43, frontEdge - 0.04, 0.13, 0.07, 0.08);
  box(M.glow, 0.88, 2.34, frontEdge - 0.03, 0.12, 0.12, 0.06);
  box(M.trim, 0.82, 1.87, frontEdge - 0.02, 0.42, 0.24, 0.035);
  pixel(M.atlas, 0.82, 1.87, frontEdge + 0.002, 0.36, 0.19, '+z', [250, 288, 124, 102]);

  function frontWindow(x, rect) {
    const y = 1.47, w = 1.72, h = 1.34;
    box(M.dark, x, y, frontWall + 0.035, w + 0.16, h + 0.16, 0.08);
    decal(M.glass, x, y, frontWall + 0.09, w, h, '+z');
    pixel(M.atlas, x, y - 0.08, frontWall + 0.14, w * 0.80, h * 0.70, '+z', rect);
    for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 + 0.03), y, frontWall + 0.115, 0.07, h + 0.18, 0.07);
    for (const s of [-1, 1]) box(M.trim, x, y + s * (h / 2 + 0.03), frontWall + 0.115, w + 0.13, 0.07, 0.07);
    box(M.trim, x, y, frontWall + 0.14, 0.045, h, 0.04);
    box(M.trim, x, y - 0.04, frontWall + 0.145, w, 0.035, 0.04);
    box(M.sand, x, 0.70, frontWall + 0.13, w + 0.24, 0.10, 0.26);
    // Little fabric awnings make the exhibit windows feel inhabited.
    box(M.sage, x, 2.28, frontWall + 0.22, w + 0.20, 0.06, 0.36);
    box(M.trim, x, 2.18, frontWall + 0.39, w + 0.20, 0.15, 0.035);
    for (let i = -2; i <= 2; i++) box(i % 2 ? M.cream : M.ivory, x + i * 0.30, 2.18, frontWall + 0.415, 0.22, 0.11, 0.018);
  }
  frontWindow(-2.45, [0, 112, 178, 160]);
  frontWindow(2.45, [186, 112, 178, 160]);

  // The opaque glazing still gets a readable little rail exhibit: a shelf,
  // carriage body, two wheels and a warm brass chimney sit just behind each
  // illustrated pane at street distance.
  function trainDisplay(x, accent) {
    box(M.wood, x, 0.86, frontWall + 0.17, 1.30, 0.06, 0.05);
    box(accent, x, 1.22, frontWall + 0.18, 1.05, 0.24, 0.035);
    box(M.brass, x + 0.28, 1.40, frontWall + 0.20, 0.30, 0.08, 0.04);
    box(M.dark, x - 0.24, 1.42, frontWall + 0.20, 0.16, 0.18, 0.04);
    for (const dx of [-0.30, 0.30]) cylinder(M.ink, x + dx, 1.03, frontWall + 0.21, 0.10, 0.035, { axis: 'z', seg: 8, res: 0.1 });
    cylinder(M.brass, x - 0.38, 1.53, frontWall + 0.20, 0.055, 0.15, { axis: 'y', seg: 8, res: 0.1 });
    box(M.brass, x - 0.38, 1.61, frontWall + 0.20, 0.15, 0.035, 0.07);
  }
  trainDisplay(-2.45, M.teal); trainDisplay(2.45, M.sage);

  // Posters and a hanging banner give the plain porch a clear museum identity.
  box(M.wood, -3.55, 1.62, frontWall + 0.12, 0.62, 0.88, 0.08);
  pixel(M.atlas, -3.55, 1.62, frontWall + 0.17, 0.54, 0.78, '+z', [0, 288, 238, 102]);
  box(M.wood, 3.55, 1.62, frontWall + 0.12, 0.62, 0.88, 0.08);
  pixel(M.atlas, 3.55, 1.62, frontWall + 0.17, 0.54, 0.78, '+z', [372, 112, 136, 160]);

  // Side windows with deep trim and display sills.
  function sideWindow(side, z, rect) {
    const x = side * 4.26, y = 1.55, w = 1.14, h = 1.08;
    box(M.dark, x, y, z, 0.09, h + 0.16, w + 0.16);
    const face = side > 0 ? '+x' : '-x';
    decal(M.glass, side * 4.315, y, z, w, h, face);
    pixel(M.atlas, side * 4.365, y - 0.06, z, w * 0.78, h * 0.68, face, rect);
    for (const s of [-1, 1]) box(M.trim, side * 4.315, y, z + s * (w / 2 + 0.03), 0.07, h + 0.16, 0.07);
    for (const s of [-1, 1]) box(M.trim, side * 4.315, y + s * (h / 2 + 0.03), z, 0.07, 0.07, w + 0.12);
    box(M.trim, side * 4.34, y, z, 0.04, h, 0.045);
    box(M.sand, side * 4.33, 0.88, z, 0.18, 0.10, w + 0.22);
  }
  sideWindow(1, 1.05, [372, 112, 136, 160]);
  sideWindow(1, -1.35, [186, 112, 178, 160]);
  sideWindow(-1, 1.15, [0, 112, 178, 160]);
  sideWindow(-1, -1.30, [186, 112, 178, 160]);

  // Back service face: two framed rooms, a staff door, and number plaque.
  function backWindow(x) {
    const y = 1.55, w = 1.18, h = 1.06;
    box(M.dark, x, y, backWall - 0.035, w + 0.16, h + 0.16, 0.08);
    decal(M.glass, x, y, backWall - 0.09, w, h, '-z');
    pixel(M.atlas, x, y - 0.06, backWall - 0.145, w * 0.78, h * 0.68, '-z', [0, 112, 178, 160]);
    for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 + 0.03), y, backWall - 0.12, 0.07, h + 0.16, 0.07);
    for (const s of [-1, 1]) box(M.trim, x, y + s * (h / 2 + 0.03), backWall - 0.12, w + 0.12, 0.07, 0.07);
    box(M.trim, x, y, backWall - 0.15, 0.04, h, 0.04);
    box(M.sand, x, 0.86, backWall - 0.17, w + 0.22, 0.10, 0.25);
  }
  backWindow(-1.45); backWindow(0.15);
  const staffX = 2.15;
  box(M.dark, staffX, 1.18, backWall - 0.08, 1.02, 2.18, 0.10);
  box(M.doorDeep, staffX, 1.16, backWall - 0.135, 0.84, 2.02, 0.05);
  box(M.trim, staffX, 1.62, backWall - 0.17, 0.06, 0.80, 0.03);
  box(M.steel, staffX + 0.28, 1.03, backWall - 0.18, 0.035, 0.22, 0.03);
  box(M.sand, staffX, 0.08, backWall - 0.22, 1.28, 0.12, 0.18);
  box(M.trim, staffX - 0.72, 2.05, backWall - 0.15, 0.42, 0.24, 0.04);
  pixel(M.atlas, staffX - 0.72, 2.05, backWall - 0.18, 0.36, 0.18, '-z', [250, 288, 124, 102]);

  // Downpipes are attached to the corners; the left wall also carries a small
  // condenser on a proper bracket instead of floating in the alley.
  function drain(x, z) {
    cylinder(M.steel, x, 1.47, z, 0.045, 2.62, { seg: 8, res: 0.25 });
    for (const y of [0.55, 1.72, 2.62]) box(M.dark, x, y, z, 0.13, 0.05, 0.12);
    box(M.steel, x, 0.18, z + (z > 0 ? 0.08 : -0.08), 0.12, 0.12, 0.24);
  }
  drain(4.31, 2.45); drain(-4.31, -2.48); drain(4.31, -2.48);
  box(M.steel, -4.30, 1.03, -0.05, 0.22, 0.62, 0.92);
  box(M.trim, -4.405, 1.03, -0.05, 0.025, 0.48, 0.74);
  cylinder(M.dark, -4.42, 1.03, -0.05, 0.19, 0.025, { axis: 'x', seg: 10, res: 0.3 });
  for (const z of [-0.19, -0.05, 0.09]) box(M.dark, -4.435, 1.03, z, 0.025, 0.025, 0.07);
  box(M.steel, -4.30, 0.67, -0.05, 0.16, 0.06, 0.16);

  // Roof equipment: a low water tank and two capped vents, all planted into
  // the rear slope and below the catalog roof peak.
  cylinder(M.sky, 2.35, 3.54, -1.05, 0.27, 0.36, { seg: 10, bevel: 0.025, res: 0.2 });
  cylinder(M.steel, 2.35, 3.75, -1.05, 0.24, 0.05, { seg: 10, res: 0.2 });
  for (const [x, z] of [[2.17, -1.22], [2.53, -1.22], [2.17, -0.88], [2.53, -0.88]]) box(M.steel, x, 3.34, z, 0.045, 0.27, 0.045);
  for (const x of [-1.85, -0.55]) {
    cylinder(M.steel, x, 3.48, -1.60, 0.095, 0.38, { seg: 9, res: 0.2 });
    cylinder(M.dark, x, 3.69, -1.60, 0.14, 0.05, { seg: 9, res: 0.2 });
    box(M.steel, x, 3.73, -1.60, 0.24, 0.025, 0.07);
  }

  // Street-scale finishing touches: a bench, planters, bins and a small bike
  // rack keep the public frontage from reading as an empty wall.
  function planter(x, z, scale = 1) {
    roundedBox(M.clay, x, 0.22 * scale, z, 0.38 * scale, 0.38 * scale, 0.34 * scale, 0.035, { seg: 1, res: 0.2 });
    box(M.dark, x, 0.42 * scale, z, 0.28 * scale, 0.025, 0.24 * scale);
    for (const [dx, dz, yy, mat] of [[-0.10, 0, 0.63, M.leaf], [0.08, 0.03, 0.72, M.leaf2], [0, -0.08, 0.58, M.sage]]) box(mat, x + dx * scale, yy * scale, z + dz * scale, 0.13 * scale, 0.20 * scale, 0.10 * scale);
  }
  planter(-3.90, 3.02, 0.95); planter(3.90, 3.02, 0.95);
  roundedBox(M.wood, 2.40, 0.50, 2.95, 1.25, 0.10, 0.34, 0.025, { seg: 1, res: 0.2 });
  for (const x of [1.90, 2.90]) box(M.ink, x, 0.28, 2.95, 0.07, 0.46, 0.28);
  box(M.wood, 2.40, 0.76, 2.80, 1.25, 0.42, 0.06);
  for (const [x, c, rect] of [[-2.55, M.teal, [250, 288, 124, 102]], [-2.05, M.sage, [250, 288, 124, 102]]]) {
    roundedBox(c, x, 0.38, -2.96, 0.38, 0.58, 0.30, 0.025, { seg: 1, res: 0.2 });
    box(M.dark, x, 0.69, -2.96, 0.30, 0.05, 0.32);
    pixel(M.atlas, x, 0.40, -3.125, 0.25, 0.16, '-z', rect);
  }
  // Simple painted bicycle and rack on the back service side.
  for (const z of [1.55, 2.05]) cylinder(M.ink, -3.15, 0.40, z, 0.28, 0.035, { axis: 'z', seg: 10, res: 0.15 });
  box(M.mint, -3.15, 0.58, 1.80, 0.62, 0.04, 0.04);
  box(M.mint, -2.85, 0.70, 1.95, 0.04, 0.30, 0.04);
  box(M.ink, -3.22, 0.70, 1.78, 0.20, 0.04, 0.10);
  box(M.ink, -2.85, 0.86, 2.03, 0.04, 0.04, 0.36);

  return { ...R.out(), bake: { rays: 48, far: 1.2, strength: 0.48 } };
}
