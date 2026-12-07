// Measured reconstructions of four open logistics buildings. The front remains
// entirely open, with the original narrow rear roof, lantern and equipment.
import { allParts, box, roundedBox, cylinder as kitCylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, concreteTexture, woodTexture, drawing } from '../../style.mjs';

const SOFT = { seg: 1, res: 10 };
const CYL = { seg: 8, res: 10 };
const LOOKS = {
  medicine: { index: 0, cx: 0.102575, back: -2.445, rise: 0, wallHeight: 4.10, accent: P.teal, trim: P.mint },
  hazardous: { index: 1, cx: 0.10385, back: -2.445, rise: 0, wallHeight: 3.00, accent: P.clay, trim: P.butter },
  battery: { index: 2, cx: 0.004245, back: -2.94345, rise: 0.01312538, wallHeight: 3.00, accent: P.navy, trim: P.peach },
  samples: { index: 3, cx: 0.102575, back: -2.445, rise: 0, wallHeight: 2.65, accent: P.teal, trim: P.sky },
};
const css = c => `rgb(${c.join(',')})`;
const rgb = c => [...c.map(v => v / 255), 1];
const linear = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];

function cylinder(material, x, y, z, radius, length, options = {}) {
  const part = kitCylinder(material, x, y, z, radius, length, { ...CYL, ...options });
  // Correct the kit's z-axis coordinate swap locally.
  if (options.axis === 'z') for (let i = 0; i < part.indices.length; i += 3) {
    [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  }
  return part;
}

function pipe(material, a, b, radius = 0.026) {
  const v = b.map((n, k) => n - a[k]), length = Math.hypot(...v);
  const part = cylinder(material, 0, 0, 0, radius, length);
  const tilt = Math.atan2(Math.hypot(v[0], v[2]), v[1]) * 180 / Math.PI;
  transform(part, { rotZ: -tilt });
  transform(part, { rotY: -Math.atan2(v[2], v[0]) * 180 / Math.PI });
  transform(part, { move: a.map((n, k) => (n + b[k]) / 2) });
  return part;
}

function atlas(material, x, y, z, w, h, facing, index, cols = 4, rows = 4) {
  const part = decal(material, x, y, z, w, h, facing);
  const u0 = (index % cols + 0.02) / cols, u1 = (index % cols + 0.98) / cols;
  const v0 = (Math.floor(index / cols) + 0.02) / rows, v1 = (Math.floor(index / cols) + 0.98) / rows;
  part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return part;
}

let textureCache;
async function sharedTextures() {
  if (textureCache) return textureCache;
  const names = ['의약품 저온 물류센터', '위험물 전용 물류창고', '리튬배터리 전용 물류창고', '생체시료 운송 집하소'];
  const subtitles = ['저온 보관 · 안심 배송', '안전 보관 · 꼼꼼한 관리', '배터리 보관 · 상태 확인', '시료 접수 · 신속 운송'];
  const inks = [P.teal, P.clay, P.navy, P.teal];
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${names.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${css(inks[i])}"/><rect x="3" y="3" width="506" height="58" rx="5" fill="none" stroke="${css(P.ivory)}" stroke-width="2"/><text x="256" y="34" font-family="WenQuanYi Zen Hei" font-size="33" text-anchor="middle" fill="${css(P.ivory)}">${name}</text><text x="256" y="54" font-family="WenQuanYi Zen Hei" font-size="12" text-anchor="middle" fill="${css(P.ivory)}">${subtitles[i]}</text></g>`).join('')}</svg>`, 512, 256);
  const text = ['47-1', '47-2', '47-3', '47-4', '운영중', '재활용', '2~8°C', '취급주의'];
  const icon = i => {
    if (i < 8) return `<rect x="3" y="5" width="58" height="54" rx="4" fill="${css(i < 4 ? P.navy : P.ivory)}" stroke="${css(P.teal)}" stroke-width="2"/><text x="32" y="37" font-family="WenQuanYi Zen Hei" font-size="${i === 7 ? 12 : 16}" text-anchor="middle" fill="${css(i < 4 ? P.ivory : P.navy)}">${text[i]}</text>`;
    if (i < 12) return `<rect x="2" y="2" width="60" height="60" rx="3" fill="${css(P.navy)}"/><path d="M8 14 H56 M8 49 H56" stroke="${css(P.sky)}" stroke-width="2"/><path d="M9 41 H18 L23 26 30 38 37 20 42 29 H55" fill="none" stroke="${css(i === 9 ? P.butter : P.mint)}" stroke-width="3"/><text x="32" y="59" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="8" fill="${css(P.ivory)}">${['저온 보관', '상태 확인', '충전 상태', '시료 접수'][i - 8]}</text><circle cx="51" cy="8" r="2" fill="${css(P.butter)}"/>`;
    if (i === 12) return `<rect x="3" y="3" width="58" height="58" rx="5" fill="${css(P.ivory)}"/><path d="M32 8 V56 M11 20 L53 44 M11 44 L53 20 M25 12 L32 19 39 12 M25 52 L32 45 39 52 M13 28 L21 26 20 18 M44 46 L43 38 51 36 M12 36 L21 38 20 46 M44 18 L43 26 51 28" fill="none" stroke="${css(P.teal)}" stroke-width="3"/>`;
    if (i === 13) return `<rect x="11" y="11" width="42" height="42" transform="rotate(45 32 32)" fill="${css(P.butter)}" stroke="${css(P.clay)}" stroke-width="3"/><path d="M33 13 C40 27 48 30 43 43 C39 53 22 53 19 42 C16 32 26 25 26 25 C25 34 30 36 31 29Z" fill="${css(P.clay)}"/>`;
    if (i === 14) return `<rect x="3" y="3" width="58" height="58" rx="5" fill="${css(P.ivory)}"/><rect x="15" y="17" width="37" height="30" rx="3" fill="none" stroke="${css(P.navy)}" stroke-width="4"/><path d="M9 26 V38 M37 20 L27 33 H37 L28 45" fill="none" stroke="${css(P.clay)}" stroke-width="4"/>`;
    return `<rect x="3" y="3" width="58" height="58" rx="5" fill="${css(P.ivory)}"/><path d="M18 13 V42 A7 7 0 0 0 32 42 V13 M15 13 H35 M39 21 V46 A5 5 0 0 0 49 46 V21 M36 21 H52" fill="none" stroke="${css(P.teal)}" stroke-width="3"/><path d="M20 33 H30 V43 A5 5 0 0 1 20 43Z M41 38 H47 V46 A3 3 0 0 1 41 46Z" fill="${css(P.sky)}"/>`;
  };
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${css(P.ivory)}"/>${Array.from({ length: 16 }, (_, i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})">${icon(i)}</g>`).join('')}</svg>`, 256, 256);
  textureCache = [signs, labels, await concreteTexture(P.sand, { size: 128, seed: 147 }), await woodTexture('oak', { size: 128, marks: false })];
  return textureCache;
}

function registry(look) {
  const materials = [], m = { materials };
  const add = (key, color, convert = rgb) => { m[key] = materials.push({ name: key, color: convert(color) }) - 1; };
  // Keep the source's actual linear colours on large surfaces and every pane.
  m.wall = materials.push({ name: 'Original warm plaster', color: [0.863157, 0.775822, 0.603827, 1] }) - 1;
  m.roof = materials.push({ name: 'Original blue teal roof and structural steel', color: [0.144128, 0.287441, 0.341914, 1] }) - 1;
  m.glass = materials.push({ name: 'Original clean opaque green glazing', color: [0.34670, 0.62396, 0.55834, 1] }) - 1;
  m.carton = materials.push({ name: 'Original ochre cartons', color: [0.61721, 0.40198, 0.16513, 1] }) - 1;
  m.ivory = materials.push({ name: 'Original ivory frames and shelves', color: [0.94731, 0.87137, 0.70838, 1] }) - 1;
  add('inside', P.cream); add('accent', look.accent, linear); add('trim', look.trim, linear);
  add('navy', P.navy, linear); add('mint', P.mint, linear); add('butter', P.butter, linear);
  add('clay', P.clay, linear); add('steel', P.steel, linear); add('charcoal', P.charcoal, linear);
  add('sage', P.sage, linear); add('sky', P.sky, linear); add('white', P.white);
  for (const [key, texture] of [['sign', 0], ['labels', 1], ['floor', 2], ['wood', 3]]) m[key] = materials.push({ name: key, texture }) - 1;
  return m;
}

function shell(look, m) {
  const { cx, back, rise, wallHeight } = look, top = rise + 0.12 + wallHeight;
  const front = back + 4.6, roofZ = back + 1.104;
  box(m.floor, cx, rise + 0.06, back + 2.3, 7.2, 0.12, 4.6, { uv: 2.0 });
  // Three walls only. Lower colour bands are separate volumes, not overlays.
  for (const [mat, y, h] of [[m.trim, rise + 0.285, 0.33], [m.wall, rise + 0.45 + (wallHeight - 0.33) / 2, wallHeight - 0.33]]) {
    box(mat, cx, y, back + 0.09, 7.2, h, 0.18, { res: mat === m.wall ? 1.2 : 0 });
    for (const s of [-1, 1]) box(mat, cx + s * 3.51, y, back + 2.3, 0.18, h, 4.6, { res: mat === m.wall ? 1.2 : 0 });
  }
  decal(m.inside, cx, rise + 0.12 + wallHeight / 2, back + 0.184, 6.84, wallHeight - 0.008, '+z');
  for (const s of [-1, 1]) {
    decal(m.inside, cx + s * 3.416, rise + 0.12 + wallHeight / 2, back + 2.39, 4.40, wallHeight - 0.008, s < 0 ? '+x' : '-x');
    decal(m.trim, cx + s * 3.412, rise + 0.285, back + 2.39, 4.40, 0.33, s < 0 ? '+x' : '-x');
  }
  decal(m.trim, cx, rise + 0.285, back + 0.188, 6.83, 0.33, '+z');
  box(m.roof, cx, top + 0.075, roofZ, 7.38, 0.15, 2.208);
  box(m.glass, cx, top + 0.375, roofZ, 3.24, 0.45, 1.656);
  box(m.ivory, cx, top + 0.66, roofZ, 3.60, 0.12, 1.8768);
  // Lantern muntins sit in front of the original clean panes.
  for (const s of [-1, 1]) for (const dx of [-1.59, -0.53, 0.53, 1.59]) {
    box(m.ivory, cx + dx, top + 0.375, roofZ + s * 0.842, 0.034, 0.45, 0.024);
  }
  const signZ = back + 2.255, signY = top - 0.11;
  roundedBox(m.ivory, cx, signY, signZ, 4.87, 0.60, 0.09, 0.022, SOFT);
  atlas(m.sign, cx, signY, signZ + 0.049, 4.74, 0.52, '+z', look.index, 1, 4);
  for (const dx of [-2.20, 2.20]) {
    box(m.roof, cx + dx, top + 0.03, signZ - 0.07, 0.07, 0.31, 0.13);
    box(m.navy, cx + dx, top + 0.18, signZ, 0.26, 0.065, 0.15);
    box(m.white, cx + dx, top + 0.142, signZ + 0.037, 0.22, 0.012, 0.06);
  }
  for (const dx of [-2.55, 2.55]) {
    box(m.roof, cx + dx, top - 0.038, back + 0.88, 0.94, 0.065, 0.20);
    box(m.white, cx + dx, top - 0.075, back + 0.88, 0.86, 0.012, 0.15);
    cylinder(m.steel, cx + dx, top + 0.24, back + 0.70, 0.105, 0.18);
    cylinder(m.ivory, cx + dx, top + 0.36, back + 0.70, 0.16, 0.06);
  }
  return { front, top };
}

function windows(look, m) {
  const { cx, back, rise, wallHeight } = look;
  const y = rise + 0.12 + wallHeight * 0.55 + 0.245;
  for (const dx of [-1.656, 0, 1.656]) {
    const x = cx + dx, z = back - 0.117;
    box(m.glass, x, y, z, 0.70, 0.60, 0.036);
    for (const s of [-1, 1]) {
      box(m.ivory, x + s * 0.3825, y, back - 0.07, 0.065, 0.73, 0.075);
      box(m.ivory, x, y + s * 0.3325, back - 0.07, 0.70, 0.065, 0.075);
    }
    box(m.ivory, x, y, back - 0.143, 0.035, 0.60, 0.024);
    box(m.ivory, x, y - 0.0475, back - 0.143, 0.70, 0.035, 0.024);
    box(m.ivory, x, y - 0.37, back - 0.13, 0.92, 0.07, 0.19);
    // Room-side panes and sills, with plant pots and files behind the glass.
    box(m.glass, x, y, back + 0.195, 0.70, 0.60, 0.012);
    for (const s of [-1, 1]) {
      box(m.ivory, x + s * 0.3825, y, back + 0.207, 0.065, 0.73, 0.042);
      box(m.ivory, x, y + s * 0.3325, back + 0.207, 0.70, 0.065, 0.042);
    }
    box(m.ivory, x, y, back + 0.222, 0.035, 0.60, 0.018);
    box(m.ivory, x, y - 0.37, back + 0.25, 0.92, 0.07, 0.17);
    box(m.clay, x + 0.20, y - 0.28, back + 0.26, 0.17, 0.11, 0.12);
    box(m.sage, x + 0.20, y - 0.17, back + 0.26, 0.12, 0.13, 0.08);
    for (const [i, mat] of [[0, m.trim], [1, m.mint]]) box(mat, x - 0.22 + i * 0.09, y - 0.24, back + 0.26, 0.065, 0.19, 0.10);
  }
}

function entrance(row, look, m) {
  const x = row.entrance.x;
  const z = Math.min(row.entrance.z, row.d / 2 - 0.045);
  const thresholdZ = look.index === 2 ? z - 0.10 : row.d / 2 - 0.275;
  box(m.floor, x, 0.0225, thresholdZ, 1.50, 0.045, 0.55, { uv: 1 });
  // The doorway occupies the source's local opening without adding a facade.
  box(m.ivory, x, 0.855, z - 0.08, 1.01, 1.62, 0.08);
  roundedBox(m.accent, x, 0.845, z - 0.018, 0.85, 1.50, 0.042, 0.015, SOFT);
  box(m.glass, x, 1.125, z + 0.010, 0.61, 0.55, 0.008);
  for (const s of [-1, 1]) {
    box(m.ivory, x + s * 0.32, 1.125, z + 0.020, 0.026, 0.59, 0.014);
    box(m.ivory, x, 1.125 + s * 0.283, z + 0.020, 0.61, 0.026, 0.014);
  }
  for (const dx of [-0.255, 0, 0.255]) box(m.butter, x + dx, 0.40, z + 0.010, 0.018, 0.57, 0.012);
  box(m.steel, x + 0.26, 0.83, z + 0.030, 0.038, 0.24, 0.026);
  for (const y of [0.73, 0.93]) box(m.steel, x + 0.26, y, z + 0.018, 0.026, 0.025, 0.026);
  const canopyZ = Math.min(z - 0.18, row.d / 2 - 0.25);
  roundedBox(m.roof, x, 1.795, canopyZ, 1.35, 0.10, 0.50, 0.018, SOFT);
  for (const dx of [-0.48, 0, 0.48]) box(m.trim, x + dx, 1.849, canopyZ, 0.20, 0.007, 0.45);
  // Canopy brackets meet both the doorway frame and the underside of the canopy.
  for (const dx of [-0.45, 0.45]) {
    box(m.navy, x + dx, 1.697, z - 0.085, 0.045, 0.096, 0.12);
    box(m.navy, x + dx, 1.733, canopyZ, 0.045, 0.027, 0.29);
  }
  box(m.navy, x - 0.28, 1.60, z - 0.012, 0.16, 0.075, 0.11);
  box(m.butter, x - 0.28, 1.557, z + 0.019, 0.12, 0.012, 0.042);
  atlas(m.labels, x - 0.30, 1.46, z + 0.028, 0.20, 0.13, '+z', look.index);
  atlas(m.labels, x, 1.12, z + 0.028, 0.25, 0.15, '+z', 4);
}

function rack(look, m, medicine = false) {
  const right = look.index === 1;
  const x = look.cx + (right ? 2.4552 : -2.6784);
  const z = look.back + (right ? 2.2865 : 2.4725), y0 = look.rise;
  const width = right ? 2.17 : 2.325, tall = right ? 2.5575 : 2.79;
  for (const s of [-1, 1]) box(m.roof, x + s * width / 2, y0 + tall / 2, z, 0.1085, tall, 0.93);
  for (let level = 0; level < 3; level++) {
    // Lift the lowest hazardous-goods shelf clear of its original raised bund.
    const shelfY = y0 + 0.28675 + level * 0.93 + (right && level === 0 ? 0.15 : 0);
    box(m.ivory, x, shelfY, z, width, 0.1085, 0.93);
    box(m.trim, x, shelfY - 0.025, z + 0.472, width - 0.05, 0.045, 0.014);
    for (let col = 0; col < 3; col++) {
      const px = x + (col - 1) * (right ? 0.6076 : 0.651);
      if (medicine) {
        for (let depth = 0; depth < 3; depth++) {
          const pz = z + (depth - 1) * 0.217, py = shelfY + 0.05425 + 0.279;
          box(m.glass, px, py, pz, 0.5115, 0.558, 0.05425);
          box(m.ivory, px, py + 0.244, pz + 0.031, 0.475, 0.035, 0.008);
          if (depth === 2) atlas(m.labels, px, py - 0.025, pz + 0.032, 0.27, 0.20, '+z', 12);
        }
      } else {
        const py = shelfY + 0.05425 + 0.2635;
        box(m.carton, px, py, z, 0.5425, 0.527, 0.651);
        box(m.ivory, px, py + 0.268, z, 0.055, 0.009, 0.647);
        box(m.ivory, px, py, z + 0.331, 0.055, 0.526, 0.009);
        atlas(m.labels, px + 0.12, py - 0.015, z + 0.337, 0.19, 0.19, '+z', 12 + look.index);
      }
    }
  }
  if (right) {
    box(m.floor, x, 0.19375, look.back + 2.829, 2.48, 0.3875, 2.015, { uv: 1 });
    box(m.roof, x, 0.50375, look.back + 3.759, 1.705, 0.2325, 0.62);
    for (let i = 0; i < 6; i++) box(i % 2 ? m.charcoal : m.butter, x - 0.71 + i * 0.28, 0.625, look.back + 3.759, 0.14, 0.008, 0.57);
  }
}

function workstation(look, m) {
  const x = look.index === 0 ? look.cx + 2.4552 : look.index === 1 ? look.cx - 2.6784 : look.cx;
  const z = look.index === 0 ? look.back + 2.829 : look.index === 1 ? look.back + 2.4725 : look.back + 5.1819;
  const y = look.rise;
  box(m.roof, x, y + 0.062, z, 2.325, 0.124, 1.86);
  box(m.trim, x - 1.1625, y + 1.054, z, 0.124, 1.86, 1.86);
  box(m.wall, x, y + 1.054, z - 0.93, 2.325, 1.86, 0.124);
  roundedBox(m.ivory, x, y + 1.18575, z, 1.395, 0.1395, 1.054, 0.018, SOFT);
  for (const s of [-1, 1]) box(m.roof, x + s * 0.558, y + 0.620, z, 0.1085, 0.992, 0.837);
  box(m.roof, x, y + 1.61975, z - 0.279, 1.1625, 0.6975, 0.124);
  box(m.roof, x, y + 1.26325, z - 0.279, 0.28, 0.0155, 0.124);
  box(m.glass, x, y + 1.581, z - 0.186, 0.93, 0.465, 0.03875);
  atlas(m.labels, x, y + 1.581, z - 0.163, 0.84, 0.42, '+z', 8 + look.index);
  box(m.steel, x, y + 1.2665, z + 0.27, 0.56, 0.022, 0.19);
  for (const dx of [-0.18, -0.06, 0.06, 0.18]) box(m.navy, x + dx, y + 1.2815, z + 0.27, 0.09, 0.008, 0.12);
  box(m.ivory, x + 0.51, y + 1.30, z + 0.15, 0.18, 0.09, 0.20);
  box(m.navy, x + 0.51, y + 1.348, z + 0.15, 0.12, 0.008, 0.13);
  // A low rolling stool fits under the front of the source desk.
  roundedBox(m.trim, x + 0.15, y + 0.614, z + 0.62, 0.43, 0.10, 0.37, 0.025, SOFT);
  box(m.navy, x + 0.15, y + 0.344, z + 0.62, 0.055, 0.44, 0.055);
  box(m.navy, x + 0.15, y + 0.144, z + 0.62, 0.42, 0.04, 0.33);
}

function batteryMast(look, m) {
  const { rise } = look, x = 2.459445, z = -0.11445;
  box(m.roof, x, rise + 2.17, z, 0.186, 4.34, 0.186);
  box(m.ivory, x, rise + 3.29375, z, 1.085, 0.0775, 0.0775);
  for (const sx of [-1, 1]) pipe(m.roof, [x + sx * 1.395, rise, z], [x, rise + 3.875, z], 0.03875);
  // Status box and cable are fixed to the retained full-height mast.
  box(m.ivory, x, 1.47, z + 0.126, 0.42, 0.56, 0.12);
  atlas(m.labels, x, 1.50, z + 0.190, 0.33, 0.33, '+z', 14);
  box(m.navy, x + 0.13, 2.27, z + 0.102, 0.19, 0.30, 0.09);
  for (const [dy, mat] of [[0, m.mint], [0.09, m.butter], [0.18, m.clay]]) cylinder(mat, x + 0.17, 2.18 + dy, z + 0.154, 0.032, 0.018, { axis: 'z' });
  pipe(m.navy, [x + 0.08, 0.14, z + 0.115], [x + 0.08, 1.19, z + 0.115], 0.016);
}

function plant(m, x, z, ground, size = 0.27) {
  cylinder(m.clay, x, ground + size * 0.4, z, size * 0.46, size * 0.8);
  cylinder(m.ivory, x, ground + size * 0.80, z, size * 0.48, 0.035);
  box(m.charcoal, x, ground + size * 0.81, z, size * 0.55, 0.015, size * 0.55);
  for (const [dx, dz, h] of [[0, 0, 1.0], [-0.07, 0, 0.73], [0.07, 0.03, 0.8]]) {
    const leaf = roundedBox(m.sage, x + dx, ground + size * (0.8 + h / 2), z + dz, size * 0.33, size * h, size * 0.30, 0.03, SOFT);
    transform(leaf, { rotZ: -dx * 100, about: [x, ground + size * 0.8, z] });
  }
}

function services(look, m, top) {
  const { cx, back, rise } = look;
  // AC and its fan stay inside the original rear-window-sill depth envelope.
  box(m.ivory, cx + 2.70, rise + 1.00, back - 0.100, 0.68, 0.49, 0.20);
  cylinder(m.navy, cx + 2.72, rise + 1.00, back - 0.204, 0.17, 0.010, { axis: 'z', seg: 12 });
  for (let i = -2; i <= 2; i++) box(m.steel, cx + 2.72, rise + 1.00 + i * 0.052, back - 0.212, 0.29, 0.012, 0.008);
  for (const dx of [-0.24, 0.24]) box(m.navy, cx + 2.70 + dx, rise + 0.72, back - 0.085, 0.045, 0.075, 0.17);
  pipe(m.ivory, [cx + 3.06, rise + 0.92, back - 0.10], [cx + 3.06, rise + 0.18, back - 0.10], 0.020);
  box(m.roof, cx, top + 0.04, back - 0.03, 7.10, 0.075, 0.09);
  for (const s of [-1, 1]) {
    const x = cx + s * 3.22;
    pipe(m.accent, [x, rise + 0.16, back - 0.07], [x, top + 0.04, back - 0.07], 0.032);
    for (const y of [0.50, 1.35, 2.25]) if (rise + y < top) box(m.steel, x, rise + y, back - 0.034, 0.10, 0.03, 0.080);
    pipe(m.accent, [x, top + 0.04, back - 0.07], [x, top + 0.04, back + 0.04], 0.032);
  }
  // A bench, planted corners and two labelled bins on the existing room floor.
  const bx = look.index === 2 ? cx - 1.76 : cx + 2.18, bz = back + 3.99;
  for (const s of [-1, 1]) {
    box(m.navy, bx + s * 0.44, rise + 0.30, bz, 0.055, 0.36, 0.31);
    box(m.navy, bx + s * 0.44, rise + 0.64, bz - 0.15, 0.04, 0.43, 0.04);
  }
  for (const dz of [-0.10, 0, 0.10]) box(m.wood, bx, rise + 0.49, bz + dz, 1.05, 0.055, 0.085);
  for (const y of [0.65, 0.80]) box(m.wood, bx, rise + y, bz - 0.16, 1.05, 0.10, 0.04);
  for (const [dx, mat] of [[0, m.trim], [0.40, m.mint]]) {
    const x = cx + 2.55 + dx, z = back + 0.56;
    roundedBox(mat, x, rise + 0.42, z, 0.30, 0.60, 0.30, 0.02, SOFT);
    box(m.navy, x, rise + 0.74, z, 0.33, 0.05, 0.33);
    box(m.charcoal, x, rise + 0.65, z + 0.158, 0.18, 0.045, 0.010);
    atlas(m.labels, x, rise + 0.40, z + 0.156, 0.18, 0.18, '+z', 5);
  }
  plant(m, cx + 3.12, back + 4.22, rise + 0.12, 0.25);
  plant(m, cx - 3.00, back + 3.74, rise + 0.12, 0.23);
  // Interior notice and conduit stay on the actual back wall.
  box(m.ivory, cx - 2.67, rise + 1.50, back + 0.216, 0.64, 0.53, 0.06);
  atlas(m.labels, cx - 2.67, rise + 1.50, back + 0.250, 0.47, 0.42, '+z', 12 + look.index);
  pipe(m.ivory, [cx + 3.22, rise + 0.44, back + 0.21], [cx + 3.22, top - 0.25, back + 0.21], 0.023);
  // A small exterior role plaque adds a readable detail to the long side wall.
  box(m.ivory, cx + 3.625, rise + 1.75, back + 3.62, 0.05, 0.68, 0.68);
  atlas(m.labels, cx + 3.654, rise + 1.75, back + 3.62, 0.57, 0.57, '+x', 12 + look.index);
  for (let i = 0; i < 4; i++) box(m.ivory, cx - 0.12, rise + 0.125, back + 1.55 + i * 0.57, 0.055, 0.008, 0.23);
}

function coldEquipment(look, m) {
  const { cx, back, rise } = look;
  // Small refrigerated dispatch cabinet below the preserved rear roof.
  const x = cx + 0.42, z = back + 0.70;
  roundedBox(m.ivory, x, rise + 0.76, z, 1.02, 1.28, 0.62, 0.025, SOFT);
  for (const s of [-1, 1]) {
    box(m.trim, x + s * 0.245, rise + 0.80, z + 0.32, 0.465, 1.15, 0.025);
    box(m.steel, x + s * 0.065, rise + 0.82, z + 0.344, 0.026, 0.32, 0.025);
  }
  atlas(m.labels, x, rise + 1.15, z + 0.342, 0.34, 0.17, '+z', 6);
  for (let i = 0; i < 4; i++) box(m.navy, x, rise + 0.25 + i * 0.04, z + 0.338, 0.70, 0.012, 0.012);
}

function dispatchTrolley(look, m) {
  const x = look.cx + 0.60, z = look.back + 3.65;
  // Four small wheels touch the existing floor, with a fixed cold-chain box.
  for (const dx of [-0.25, 0.25]) for (const dz of [-0.22, 0.22]) {
    cylinder(m.charcoal, x + dx, 0.19, z + dz, 0.07, 0.07, { axis: 'x' });
  }
  box(m.roof, x, 0.29, z, 0.66, 0.08, 0.60);
  roundedBox(m.sky, x, 0.55, z, 0.56, 0.44, 0.48, 0.023, SOFT);
  box(m.ivory, x, 0.795, z, 0.60, 0.05, 0.52);
  box(m.steel, x, 0.75, z + 0.252, 0.11, 0.11, 0.025);
  atlas(m.labels, x, 0.52, z + 0.246, 0.27, 0.24, '+z', 12);
  for (const dx of [-0.25, 0.25]) box(m.steel, x + dx, 0.55, z - 0.265, 0.03, 0.50, 0.03);
  box(m.navy, x, 0.81, z - 0.265, 0.55, 0.04, 0.04);
}

function hazardEquipment(look, m) {
  const { cx, back } = look;
  // Bunded fire cabinet and extinguisher beside the loading aisle.
  const x = cx + 0.43, z = back + 0.53;
  box(m.clay, x, 0.68, z, 0.78, 1.12, 0.44);
  box(m.butter, x, 0.69, z + 0.232, 0.66, 0.98, 0.025);
  atlas(m.labels, x, 0.81, z + 0.249, 0.34, 0.34, '+z', 13);
  box(m.navy, x + 0.22, 0.56, z + 0.257, 0.026, 0.19, 0.025);
  for (let i = 0; i < 3; i++) box(m.clay, x, 0.32 + i * 0.047, z + 0.250, 0.45, 0.016, 0.009);
  cylinder(m.clay, cx + 1.14, 0.43, back + 0.44, 0.105, 0.62);
  cylinder(m.steel, cx + 1.14, 0.755, back + 0.44, 0.026, 0.030);
  box(m.navy, cx + 1.14, 0.78, back + 0.44, 0.14, 0.06, 0.07);
  pipe(m.navy, [cx + 1.20, 0.78, back + 0.44], [cx + 1.27, 0.35, back + 0.44], 0.018);
}

function sampleEquipment(look, m) {
  const { cx, back } = look, x = cx + 1.52, z = back + 2.37;
  // Compact sample packing bench supplements the original carton rack.
  for (const dx of [-0.69, 0.69]) for (const dz of [-0.31, 0.31]) box(m.roof, x + dx, 0.58, z + dz, 0.065, 0.92, 0.065);
  roundedBox(m.ivory, x, 1.08, z, 1.62, 0.10, 0.84, 0.018, SOFT);
  box(m.trim, x, 0.38, z, 1.45, 0.065, 0.65);
  for (const [dx, mat] of [[-0.39, m.sky], [0.39, m.mint]]) {
    roundedBox(mat, x + dx, 0.6125, z, 0.56, 0.40, 0.48, 0.023, SOFT);
    box(m.ivory, x + dx, 0.835, z, 0.59, 0.045, 0.50);
    box(m.steel, x + dx, 0.79, z + 0.249, 0.10, 0.12, 0.020);
    atlas(m.labels, x + dx, 0.6125, z + 0.246, 0.25, 0.23, '+z', 15);
  }
  box(m.navy, x - 0.36, 1.18, z + 0.08, 0.61, 0.10, 0.28);
  for (let i = 0; i < 5; i++) {
    cylinder(m.ivory, x - 0.59 + i * 0.115, 1.32, z + 0.08, 0.032, 0.24);
    cylinder(i % 2 ? m.clay : m.sky, x - 0.59 + i * 0.115, 1.45, z + 0.08, 0.036, 0.045);
  }
  box(m.roof, x + 0.46, 1.17, z - 0.10, 0.08, 0.08, 0.22);
  box(m.navy, x + 0.46, 1.43, z - 0.15, 0.52, 0.45, 0.06);
  atlas(m.labels, x + 0.46, 1.43, z - 0.116, 0.45, 0.37, '+z', 11);
  coldEquipment(look, m);
}

// Snap source rounding to exact catalog extents; reject any actual enlargement.
function fitCatalog(row) {
  const parts = allParts();
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const part of parts) for (let i = 0; i < part.positions.length; i++) {
    const k = i % 3; min[k] = Math.min(min[k], part.positions[i]); max[k] = Math.max(max[k], part.positions[i]);
  }
  const target = [row.w, row.h, row.d], scale = target.map((n, k) => n / (max[k] - min[k]));
  if (scale.some(n => Math.abs(n - 1) > 0.001)) throw new Error(`Source bounds changed: ${max.map((n, k) => n - min[k])}`);
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i++) {
      const k = i % 3;
      part.positions[i] = (part.positions[i] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * scale[k];
    }
    part.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < part.positions.length; i++) {
      const k = i % 3;
      part.box.min[k] = Math.min(part.box.min[k], part.positions[i]); part.box.max[k] = Math.max(part.box.max[k], part.positions[i]);
    }
  }
}

export async function makeLogistics(row, type) {
  const look = LOOKS[type], m = registry(look), textures = await sharedTextures();
  const { top } = shell(look, m);
  windows(look, m);
  entrance(row, look, m);
  rack(look, m, type === 'medicine');
  if (type !== 'samples') workstation(look, m);
  if (type === 'battery') batteryMast(look, m);
  if (type === 'medicine') { coldEquipment(look, m); dispatchTrolley(look, m); }
  if (type === 'hazardous') hazardEquipment(look, m);
  if (type === 'samples') sampleEquipment(look, m);
  if (type === 'medicine' || type === 'hazardous') {
    box(m.floor, look.cx + 2.016, 0.15, look.back + 4.60, 1.8, 0.30, 0.70, { uv: 1 });
    for (const dx of [-0.57, 0, 0.57]) box(m.butter, look.cx + 2.016 + dx, 0.305, look.back + 4.935, 0.25, 0.008, 0.025);
  }
  services(look, m, top);
  fitCatalog(row);
  return { materials: m.materials, textures, bake: { strength: 0.15 } };
}
