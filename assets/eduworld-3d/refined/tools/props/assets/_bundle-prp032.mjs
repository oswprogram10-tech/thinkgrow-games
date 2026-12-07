// prp032: the original adjustable examination beds and two/three/four-step stools.
// All six use the same four deterministic textures and the catalog's exact envelope.
import { roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, woodTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((n) => n / 255), 1];
const hex = (c) => '#' + c.map((n) => n.toString(16).padStart(2, '0')).join('');
const O = { seg: 1, res: 4, uv: 0.5 };
const rb = (m, x, y, z, w, h, d, r = 0.006, options = {}) => roundedBox(m, x, y, z, w, h, d, r, { ...O, ...options });
const cy = (m, x, y, z, r, len, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, len, { axis, seg, res: 4 });
const M = { frame: 0, ivory: 1, accent: 2, rubber: 3, steel: 4, wood: 5, label: 6, grip: 7, piping: 8, dark: 9, pillow: 10 };

function sticker(m, tile, x, y, z, w, h, face = '+z') {
  const p = decal(m, x, y, z, w, h, face), col = tile % 4, row = Math.floor(tile / 4);
  p.uvs = p.uvs.map((v, i) => ((i % 2 ? row : col) + 0.015 + v * 0.97) / 4);
  return p;
}

async function atlas() {
  const ink = hex(P.navy), cream = hex(P.ivory), teal = hex(P.teal);
  const text = (x, y, str, size = 22, color = ink) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${color}" text-anchor="middle">${str}</text>`;
  const tile = (i, body, color = cream) => `<g transform="translate(${i % 4 * 128},${Math.floor(i / 4) * 128})"><rect width="128" height="128" fill="${color}"/>${body}</g>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">`;
  svg += tile(0, `<rect x="6" y="6" width="116" height="116" rx="10" fill="none" stroke="${teal}" stroke-width="3"/>${text(64, 35, '돌봄 침대', 20)}${text(64, 63, '쉬어 가요', 18)}<path d="M18 80h92M18 93h69M18 106h85" stroke="${teal}" stroke-width="3"/>`);
  svg += tile(1, `${text(64, 23, '각도 조절', 18)}<rect x="19" y="34" width="90" height="36" rx="13" fill="${teal}"/><path d="M51 57l13-13 13 13" stroke="${cream}" stroke-width="5" fill="none"/><rect x="19" y="78" width="90" height="36" rx="13" fill="${ink}"/><path d="M51 91l13 13 13-13" stroke="${cream}" stroke-width="5" fill="none"/>`);
  svg += tile(2, `<path d="M14 99A88 88 0 0 1 112 17" fill="none" stroke="${ink}" stroke-width="3"/>${text(41, 107, '0°', 17)}${text(70, 69, '30°', 17)}${text(94, 32, '60°', 17)}<path d="M18 99l10-2M27 66l10 3M48 38l7 8M79 20l3 10" stroke="${teal}" stroke-width="4"/>`);
  svg += tile(3, `<rect x="5" y="5" width="118" height="118" rx="13" fill="none" stroke="${teal}" stroke-width="3"/>${text(64, 54, '천천히', 29)}${text(64, 91, '한 칸씩', 23)}`);
  for (let i = 0; i < 4; i++) svg += tile(4 + i, `${text(64, 78, String(i + 1).padStart(2, '0'), 70)}<path d="M43 105h42" stroke="${teal}" stroke-width="5"/>`);
  let ribs = '';
  for (let y = 10; y < 128; y += 17) ribs += `<path d="M7 ${y}h114" stroke="${ink}" stroke-opacity=".24" stroke-width="3"/>`;
  svg += tile(8, ribs, hex(P.white));
  svg += tile(9, `${ribs}<g fill="${ink}" fill-opacity=".33"><ellipse cx="43" cy="56" rx="10" ry="23" transform="rotate(-8 43 56)"/><ellipse cx="85" cy="56" rx="10" ry="23" transform="rotate(8 85 56)"/><rect x="34" y="83" width="18" height="11" rx="5"/><rect x="76" y="83" width="18" height="11" rx="5"/></g><path d="M33 49l18-2m-17 14 19-2m23-12 18 2m-19 10 19 2" stroke="${hex(P.white)}" stroke-width="3"/>`, hex(P.white));
  svg += tile(10, `<path d="M12 25h104M12 103h104" stroke="${teal}" stroke-width="3"/>${text(64, 72, '잠금 확인', 23)}`);
  svg += tile(11, `${text(64, 57, '안전 발판', 22)}${text(64, 87, '보건실', 20)}`);
  svg += tile(12, `<path d="M3 39h122M3 87h122" stroke="${ink}" stroke-opacity=".33" stroke-width="3" stroke-dasharray="7 6"/>`, hex(P.white));
  svg += tile(13, `${text(64, 62, '보건실', 26)}${text(64, 94, '01', 24)}`);
  svg += tile(14, `${text(64, 62, '보건실', 26)}${text(64, 94, '02', 24)}`);
  svg += tile(15, `${text(64, 62, '보건실', 26)}${text(64, 94, '03', 24)}`);
  return drawing(svg + '</svg>', 512, 512);
}

function rod(m, a, b, r = 0.012) {
  const v = b.map((n, i) => n - a[i]), len = Math.hypot(...v);
  const p = cy(m, 0, 0, 0, r, len);
  transform(p, { rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI, rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI, move: a.map((n, i) => (n + b[i]) / 2) });
  return p;
}

function bed(row, variant) {
  const { w: W, d: D, h: H } = row;
  const original = {
    1: { hinge: -0.18107, headZ: -0.98528, headY: 0.78278, baseBack: -0.93107, foot: 0.96893 },
    2: { hinge: -0.226475, headZ: -0.96528, headY: 0.98129, baseBack: -1.01397, foot: 0.98103 },
    3: { hinge: -0.21825, headZ: -0.75668, headY: 1.147, baseBack: -0.94575, foot: 0.89725 },
  }[variant];
  const angle = { 1: 15, 2: 28.8, 3: 45.87 }[variant];
  const rad = angle * Math.PI / 180, thick = 0.13;
  const length = (H - 0.5 - Math.cos(rad) * thick / 2) / Math.sin(rad);
  const backZ = original.hinge, flatEnd = original.foot;
  const frameFront = D / 2, frameBack = original.baseBack;
  rb(M.frame, 0, 0.39, (frameFront + frameBack) / 2, W, 0.08, frameFront - frameBack, 0.016, { res: 0.45 });
  // Four slim original legs, now with braked hospital castors.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * (W / 2 - 0.065), z = sz > 0 ? frameFront - 0.09 : frameBack + 0.09;
    rb(M.frame, x, 0.225, z, 0.031, 0.25, 0.034, 0.006);
    cy(M.rubber, x, 0.044, z, 0.044, 0.044, 'x', 12);
    cy(M.steel, x + sx * 0.024, 0.044, z, 0.018, 0.005, 'x');
    rb(M.steel, x, 0.104, z, 0.036, 0.06, 0.028, 0.004);
    rb(M.accent, x, 0.076, z + 0.036, 0.029, 0.009, 0.033, 0.003);
  }
  // Original long flat mattress, with the same raised section toward -z.
  const bedWidth = W - 0.04;
  rb(M.ivory, 0, 0.5, (flatEnd + backZ) / 2, bedWidth, thick, flatEnd - backZ, 0.018, { seg: 2, res: 0.5, uv: 0.3 });
  const backStart = allParts().length;
  const back = rb(M.ivory, 0, 0.5, backZ - length / 2, bedWidth, thick, length, 0.018, { seg: 2, res: 0.5, uv: 0.3 });
  transform(back, { rotX: angle, about: [0, 0.5, backZ] });
  const onBack = (m, x, y, s, w, h, d, radius, options) => {
    const p = rb(m, x, y, backZ - s, w, h, d, radius, options);
    return transform(p, { rotX: angle, about: [0, 0.5, backZ] });
  };
  // A plump pillow and a stitched edge. Its position never raises the catalog envelope.
  onBack(M.pillow, 0, 0.595, length * 0.53, bedWidth * 0.75, 0.09, length * 0.24, 0.035, { seg: 2, uv: 0.22 });
  for (const sx of [-1, 1]) onBack(M.piping, sx * bedWidth * 0.357, 0.599, length * 0.53, 0.006, 0.008, length * 0.2, 0.002);
  onBack(M.piping, 0, 0.598, length * 0.411, bedWidth * 0.65, 0.004, 0.004, 0.001);
  onBack(M.accent, bedWidth * 0.375 + 0.009, 0.593, length * 0.53, 0.025, 0.005, 0.037, 0.001);
  for (const sx of [-1, 1]) onBack(M.piping, sx * (bedWidth / 2 - 0.002), 0.51, length / 2, 0.004, 0.006, length - 0.05, 0.001);
  const backGroup = allParts().slice(backStart), headMax = Math.max(...back.positions.filter((_, i) => i % 3 === 1));
  const headMinZ = Math.min(...back.positions.filter((_, i) => i % 3 === 2));
  for (const p of backGroup) transform(p, { move: [0, H - headMax, variant === 3 ? 0 : -D / 2 - headMinZ] });
  // Piping on both long mattress faces and an actual folded cotton cover at the foot.
  for (const sx of [-1, 1]) rb(M.piping, sx * (bedWidth / 2 - 0.002), 0.51, (flatEnd + backZ) / 2, 0.004, 0.006, flatEnd - backZ - 0.05, 0.001);
  const coverZ = flatEnd - 0.29;
  rb(M.accent, 0, 0.584, coverZ, bedWidth - 0.055, 0.038, 0.47, 0.014, { uv: 0.22 });
  rb(M.accent, 0, 0.614, coverZ - 0.15, bedWidth - 0.055, 0.024, 0.15, 0.01, { uv: 0.22 });
  rb(M.piping, 0, 0.6265, coverZ - 0.08, bedWidth - 0.095, 0.003, 0.006, 0.001);
  sticker(M.grip, 12, 0, 0.6033, coverZ + 0.15, bedWidth - 0.1, 0.025, 'up');
  // Low folding side rails leave the open foot and original adjustable silhouette visible.
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - 0.016), railZ = backZ + 0.27;
    rb(M.ivory, x, 0.68, railZ, 0.024, 0.026, 0.49, 0.011);
    for (const dz of [-0.2, 0.2]) {
      rb(M.steel, x, 0.555, railZ + dz, 0.018, 0.23, 0.022, 0.006);
      cy(M.steel, x + sx * 0.011, 0.43, railZ + dz, 0.017, 0.006, 'x');
    }
  }
  // Visible pivot hubs, lift struts, angle scale and bedside pendant.
  for (const sx of [-1, 1]) {
    const x = sx * (W / 2 - 0.061);
    cy(M.steel, x, 0.48, backZ, 0.036, 0.026, 'x', 10);
    cy(M.dark, x + sx * 0.015, 0.48, backZ, 0.012, 0.005, 'x');
    rod(M.steel, [x, 0.365, backZ - 0.48], [x, 0.49 + Math.sin(rad) * length * 0.58, backZ - Math.cos(rad) * length * 0.58], 0.013);
  }
  sticker(M.label, 2, W / 2 - 0.003, 0.4, backZ + 0.035, 0.11, 0.06, '+x');
  rb(M.ivory, W / 2 - 0.013, 0.57, backZ + 0.42, 0.022, 0.105, 0.055, 0.009);
  sticker(M.label, 1, W / 2 - 0.0005, 0.57, backZ + 0.42, 0.047, 0.092, '+x');
  // Foot chart holder hangs in front of the frame, inside its original depth.
  const chartZ = frameFront - 0.014;
  rb(M.steel, -0.12, 0.445, chartZ, 0.205, 0.135, 0.012, 0.008);
  sticker(M.label, 0, -0.12, 0.445, chartZ + 0.0065, 0.19, 0.12);
  rb(M.dark, -0.12, 0.509, chartZ + 0.008, 0.058, 0.012, 0.005, 0.003);
  rb(M.ivory, 0.2, 0.44, frameFront - 0.01, 0.105, 0.065, 0.008, 0.005);
  sticker(M.label, 12 + variant, 0.2, 0.44, frameFront - 0.0058, 0.1, 0.057);
}

function step(row, variant) {
  const { w: W, d: D, h: H } = row, n = variant + 1, treadD = D / n, rise = (H - 0.028) / n;
  // Solid oak closed sides, just as on the catalog steps; low rubber pads touch y=0.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rb(M.rubber, sx * (W / 2 - 0.058), 0.004, sz * (D / 2 - 0.051), 0.082, 0.008, 0.07, 0.003);
  for (let i = 0; i < n; i++) {
    const z = D / 2 - (i + 0.5) * treadD, woodTop = (i + 1) * rise, y = woodTop + 0.028;
    rb(M.wood, 0, (woodTop + 0.008) / 2, z, W - 0.008, woodTop - 0.008, treadD - 0.008, 0.005, { uv: 0.7, res: 0.4 });
    const tread = rb(M.grip, 0, woodTop + 0.014, z, W, 0.028, treadD, 0.012);
    // Project the shared rib/sole tile onto the real upper surface; no floating top decal.
    const tile = i === n - 1 ? 9 : 8, tx = tile % 4, ty = Math.floor(tile / 4);
    for (let v = 0; v < tread.positions.length / 3; v++) {
      const top = tread.normals[v * 3 + 1] > 0.2;
      tread.uvs[v * 2] = (tx + (top ? 0.02 + 0.96 * (tread.positions[v * 3] / W + 0.5) : 0.02)) / 4;
      tread.uvs[v * 2 + 1] = (ty + (top ? 0.02 + 0.96 * ((tread.positions[v * 3 + 2] - z) / treadD + 0.5) : 0.02)) / 4;
    }
    rb(M.piping, 0, y - 0.002, z + treadD / 2 - 0.018, W - 0.035, 0.003, 0.009, 0.001);
    sticker(M.label, 4 + i, -W * 0.29, woodTop - rise * 0.4, z + treadD / 2 - 0.0038, 0.067, rise * 0.61);
    for (const sx of [-1, 1]) {
      cy(M.steel, sx * (W / 2 - 0.003), woodTop - 0.046, z + treadD * 0.22, 0.009, 0.003, 'x');
      rb(M.dark, sx * (W / 2 - 0.0008), woodTop - 0.046, z + treadD * 0.22, 0.001, 0.002, 0.009, 0.0002);
    }
  }
  const highZ = -D / 2 + treadD / 2;
  // Recessed carrying grips and a small asset plate on the rear make both views useful.
  for (const sx of [-1, 1]) {
    rb(M.dark, sx * (W / 2 - 0.003), H * 0.64, highZ, 0.003, 0.027, treadD * 0.54, 0.009);
    rb(M.steel, sx * (W / 2 - 0.003), 0.062, -D / 2 + 0.04, 0.003, 0.075, 0.045, 0.005);
    cy(M.dark, sx * (W / 2 - 0.0018), 0.072, -D / 2 + 0.04, 0.004, 0.0025, 'x');
    rb(M.rubber, sx * (W / 2 - 0.037), 0.015, D / 2 - 0.018, 0.066, 0.022, 0.028, 0.006);
  }
  sticker(M.label, 3, 0.055, rise * 0.55, D / 2 - 0.0038, 0.22, rise * 0.67);
  sticker(M.label, 11, 0, H * 0.58, -D / 2 + 0.0038, 0.17, 0.09, '-z');
}

export default async function make(row) {
  const variant = +(row.short.match(/-(\d{3})-v\d+$/)?.[1] || 1), isBed = row.short.includes('adjustable-care-bed');
  const color = isBed ? ({ 1: P.mint, 2: P.sky, 3: P.blush }[variant]) : ({ 1: P.sky, 2: P.sage, 3: P.blush }[variant]);
  const materials = [
    { name: 'Teal powder-coated original frame', texture: 0, color: rgb(P.teal) },
    { name: 'Cream washable upholstery', texture: 1, color: rgb(P.cream) },
    { name: 'Colour-coded washable cotton or rubber', texture: 1, color: rgb(color) },
    { name: 'Castor tyres and non-marking feet', color: rgb(P.charcoal) },
    { name: 'Brushed hospital steel', texture: 0, color: rgb(P.steel) },
    { name: 'Satin oak with fine grain', texture: 2 },
    { name: 'Shared Korean signs and control graphics', texture: 3 },
    { name: 'Embossed tread pattern', texture: 3, color: rgb(color) },
    { name: 'Ivory safety edge and stitched piping', color: rgb(P.ivory) },
    { name: 'Recessed hardware', color: rgb(P.navy) },
    { name: 'Fresh ivory pillowcase', texture: 1, color: rgb(P.ivory) },
  ];
  if (isBed) bed(row, variant); else step(row, variant);
  return { materials, textures: [await metalTexture(P.white, { size: 128, seed: 320 }), await fabricTexture(P.white, { size: 256, seed: 321 }), await woodTexture('oak', { size: 128, marks: false, seed: 322 }), await atlas()], bake: { strength: 0.28, far: 0.17 } };
}
