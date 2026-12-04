// bld022: retain the source shells, curved/flat roofs and scientific landmarks; enrich their open rooms.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, tileTexture, labelTexture, drawing } from '../../style.mjs';
import { originalParts, bounds } from './_bundle-bld022-source.mjs';

const linear = color => [...color.map(c => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const LOOKS = {
  545: { accent: 'teal', soft: 'mint', number: '22-45', mark: 'SLR', subtitle: '위성 궤도 관측 · 레이저 연구' },
  546: { accent: 'clay', soft: 'peach', number: '22-46', mark: 'FIB', subtitle: '나노 시료 제작 · 정밀 분석' },
  547: { accent: 'navy', soft: 'sky', number: '22-47', mark: 'NMR', signLines: ['핵자기공명', '분광 연구동'] },
  548: { accent: 'teal', soft: 'sage', number: '22-48', mark: 'GRAV', signLines: ['절대중력계', '교정실'] },
};

// These three textures are identical across all four models. Glass and large walls remain flat colors.
let sharedTextures;
async function texturesFor(row, look) {
  sharedTextures ??= Promise.all([
    tileTexture(PALETTE.ivory, { size: 128, count: 3, grout: PALETTE.sand, seed: 221 }),
    woodTexture('oak', { size: 128, marks: false, seed: 222 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="128" rx="5" fill="#345c70"/>
      <g stroke="#568899" stroke-width="1"><path d="M16 28H240M16 50H240M16 72H240M16 94H240M32 22V110M72 22V110M112 22V110M152 22V110M192 22V110M232 22V110"/></g>
      <path d="M16 98L40 96 60 89 80 91 98 47 110 96 130 93 148 80 165 35 178 88 198 83 220 76 240 79" fill="none" stroke="#b2decd" stroke-width="4"/>
      <g fill="#f0dea0"><circle cx="22" cy="13" r="3"/><rect x="32" y="10" width="62" height="6"/><rect x="180" y="112" width="58" height="5"/></g>
      <rect y="128" width="128" height="64" fill="#f8f4e8"/><path d="M14 167L31 136 48 167Z" fill="#f0dea0" stroke="#ce9678" stroke-width="2"/>
      <text x="31" y="161" text-anchor="middle" font-family="sans-serif" font-size="21" fill="#5c708c">!</text>
      <g font-family="WenQuanYi Zen Hei" fill="#445f65"><text x="84" y="152" text-anchor="middle" font-size="16">실험실 안전</text><text x="66" y="181" text-anchor="middle" font-size="11">관계자 외 출입금지</text></g>
      <rect x="128" y="128" width="128" height="64" fill="#b2decd"/>
      <g fill="none" stroke="#5c708c" stroke-width="3"><ellipse cx="192" cy="159" rx="36" ry="13"/><ellipse cx="192" cy="159" rx="36" ry="13" transform="rotate(60 192 159)"/><ellipse cx="192" cy="159" rx="36" ry="13" transform="rotate(120 192 159)"/></g><circle cx="192" cy="159" r="5" fill="#ce9678"/>
      ${[45, 46, 47, 48].map((n, i) => `<rect x="${i * 64}" y="192" width="64" height="64" fill="#5c708c"/><rect x="${i * 64 + 3}" y="195" width="58" height="58" rx="4" fill="none" stroke="#b2decd"/><text x="${i * 64 + 32}" y="216" font-family="WenQuanYi Zen Hei" font-size="10" text-anchor="middle" fill="#f8f4e8">과학마을</text><text x="${i * 64 + 32}" y="240" font-family="sans-serif" font-size="18" text-anchor="middle" fill="#f8f4e8">22-${n}</text>`).join('')}
    </svg>`, 256, 256),
  ]);
  const common = await sharedTextures;
  const sign = await labelTexture((look.signLines || [row.name]).map(text => ({ text, size: look.signLines ? 44 : 46, color: '#f8f4e8' })), {
    width: look.signLines ? 400 : 720, height: look.signLines ? 128 : 82,
    paper: '#456c78', border: '#b2decd', radius: 8, out: look.signLines ? [512, 164] : [512, 64],
  });
  return [...common, sign];
}

function atlas(material, x, y, z, w, h, region, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, sw, sh] = region;
  p.uvs = p.uvs.map((value, i) => (i % 2 ? v + value * sh : u + value * sw) / 256);
  return p;
}

const cyl = (m, x, y, z, r, h, opts = {}) => cylinder(m, x, y, z, r, h, { seg: 8, res: 10, ...opts });
const soft = (m, x, y, z, w, h, d, r = 0.018) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });

function sourceMaterial(p, M) {
  const r = p.color[0];
  if (p.sourceMaterial === 2) return M.glass;
  if (Math.abs(r - 0.8631572) < 0.001) return M.wall;
  if (Math.abs(r - 0.9473065) < 0.001) return M.ivory;
  if (Math.abs(r - 0.5775804) < 0.001) return M.stone;
  if (Math.abs(r - 0.1441285) < 0.001) return M.teal;
  if (Math.abs(r - 0.3467041) < 0.001) return M.glass;
  if (Math.abs(r - 0.1384316) < 0.001) return M.door;
  return M.brass;
}

function roofY(parts, x, z, underside = false) {
  let answer = underside ? Infinity : -Infinity;
  for (const p of parts) {
    if (p.box.max[0] - p.box.min[0] < 4 || p.box.min[1] < 2.1 || p.box.max[2] > 0) continue;
    for (let i = 0; i < p.indices.length; i += 3) {
      const a = p.positions.slice(p.indices[i] * 3, p.indices[i] * 3 + 3);
      const b = p.positions.slice(p.indices[i + 1] * 3, p.indices[i + 1] * 3 + 3);
      const c = p.positions.slice(p.indices[i + 2] * 3, p.indices[i + 2] * 3 + 3);
      const den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(den) < 1e-8) continue;
      const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / den;
      const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / den;
      if (Math.min(u, v, 1 - u - v) >= -1e-5) {
        const height = u * a[1] + v * b[1] + (1 - u - v) * c[1];
        answer = underside ? Math.min(answer, height) : Math.max(answer, height);
      }
    }
  }
  if (!Number.isFinite(answer)) throw Error('Could not locate the retained roof surface');
  return answer;
}

function plant(M, x, floor, z, size = 1) {
  cyl(M.clay, x, floor + 0.11 * size, z, 0.145 * size, 0.22 * size);
  cyl(M.stone, x, floor + 0.205 * size, z, 0.128 * size, 0.025 * size);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    const leaf = soft(i % 2 ? M.sage : M.mint, 0, 0, 0, 0.09 * size, 0.26 * size, 0.065 * size, 0.025 * size);
    transform(leaf, { rotZ: 28, rotY: i * 72, move: [x + Math.sin(a) * 0.07 * size, floor + 0.32 * size, z + Math.cos(a) * 0.07 * size] });
  }
}

function bench(M, x, floor, z) {
  const start = allParts().length;
  for (const sx of [-1, 1]) {
    box(M.teal, sx * 0.43, floor + 0.2225, 0, 0.065, 0.445, 0.43);
    box(M.teal, sx * 0.43, floor + 0.46, -0.17, 0.055, 0.64, 0.055);
  }
  for (let i = 0; i < 3; i++) box(M.wood, 0, floor + 0.47, (i - 1) * 0.13, 1.08, 0.055, 0.105, { uv: 1.2 });
  for (let i = 0; i < 2; i++) box(M.wood, 0, floor + 0.65 + i * 0.13, -0.19, 1.08, 0.095, 0.045, { uv: 1.2 });
  for (const p of allParts().slice(start)) transform(p, { rotY: 90, move: [x, 0, z] });
}

function stool(M, x, floor, z) {
  for (const a of [-1, 1]) for (const b of [-1, 1]) box(M.teal, x + a * 0.15, floor + 0.22, z + b * 0.14, 0.035, 0.44, 0.035);
  soft(M.soft, x, floor + 0.46, z, 0.43, 0.07, 0.4, 0.04);
  box(M.teal, x, floor + 0.69, z + 0.17, 0.038, 0.43, 0.038);
  soft(M.soft, x, floor + 0.86, z + 0.17, 0.4, 0.19, 0.045, 0.025);
}

function keyboard(M, x, y, z, width = 0.62) {
  soft(M.steel, x, y, z, width, 0.035, 0.2, 0.015);
  for (let i = 0; i < 3; i++) box(M.ivory, x, y + 0.02, z + (i - 1) * 0.049, width - 0.065, 0.009, 0.029);
  box(M.ivory, x, y + 0.022, z + 0.075, width * 0.42, 0.008, 0.02);
}

function shellDetails(row, n, source, M) {
  const small = n < 547, wide = small ? 6 : 7.4;
  const front = small ? (n === 545 ? 2.089 : 2.155) : 2.355;
  const rear = front - (small ? 4.6 : 5), top = n === 545 ? 3.33 : n === 546 ? 2.67 : 2.32;
  const floor = n === 545 ? 0.43 : 0.12;
  const inside = wide / 2 - 0.18;
  if (n === 545) box(M.stone, 0, 0.155, (rear + front) / 2, wide - 0.015, 0.31, 4.59);
  box(M.floor, 0, floor + 0.006, (rear + front) / 2, wide - 0.38, 0.012, front - rear - 0.2, { uv: 1.5 });
  // Light inner wall liners follow the existing three walls. The front stays completely open.
  box(M.ivory, 0, (top + floor) / 2, rear + 0.186, wide - 0.38, top - floor - 0.035, 0.012);
  for (const s of [-1, 1]) {
    box(M.ivory, s * (inside - 0.006), (top + floor) / 2, (rear + front) / 2, 0.012, top - floor - 0.035, front - rear - 0.2);
    box(M.soft, s * (inside - 0.015), floor + 0.105, (rear + front) / 2, 0.012, 0.18, front - rear - 0.2);
    box(M.accent, s * (inside - 0.02), top - 0.07, front - 0.06, 0.04, 0.07, 0.12);
  }
  // Roof fascia sign, mounted against the retained roof's front cut edge.
  const sy = small ? top + 0.07 : 2.6, sz = small ? front - 2.392 : -0.217;
  const sx = small ? 0 : 1.84, sw = small ? 4.65 : 3.1, sh = small ? 0.48 : 0.55;
  soft(M.accent, sx, sy, sz, sw, sh, 0.065, 0.025);
  decal(M.sign, sx, sy, sz + 0.0345, sw - 0.12, sh - 0.032, '+z');
  if (!small) for (const x of [0.6, 3.1]) {
    const anchor = roofY(source, x, -0.27) - 0.08;
    box(M.accent, x, (anchor + sy) / 2, -0.256, 0.045, Math.abs(anchor - sy) + 0.08, 0.05);
  }
  // Mounted tube lights under the roof; their housings touch its underside.
  for (const x of [-1.9, 1.9]) {
    const ceiling = roofY(source, x, -1.1, true);
    const lightTop = small ? ceiling : Math.min(roofY(source, x - 0.425, -1.1, true), roofY(source, x + 0.425, -1.1, true)) - 0.01;
    if (!small) box(M.teal, x, (ceiling + lightTop) / 2, -1.1, 0.03, ceiling - lightTop, 0.03);
    box(M.teal, x, lightTop - 0.025, -1.1, 0.85, 0.05, 0.13);
    box(M.ivory, x, lightTop - 0.057, -1.1, 0.75, 0.014, 0.09);
  }
  // Recessed source doorway, canopy and threshold are retained at the original approach.
  const dx = row.entrance.x, dy = n === 545 ? 0.31 : 0, dz = front + 0.135;
  for (const sign of [-1, 1]) {
    box(M.glass, dx + sign * 0.1275, dy + 1.04, dz + 0.004, 0.19, 0.64, 0.008);
    box(M.ivory, dx + sign * 0.44, dy + 1.66, front + 0.075, 0.05, 0.08, 0.04);
  }
  cyl(M.brass, dx + 0.2465, dy + 0.7675, front + 0.16, 0.012, 0.05, { axis: 'z' });
  box(M.teal, dx - 0.445, dy + 1.34, front + 0.102, 0.105, 0.19, 0.075);
  box(M.ivory, dx - 0.445, dy + 1.34, front + 0.142, 0.075, 0.125, 0.012);
  box(M.accent, dx, dy + 1.565, front + 0.086, 0.45, 0.09, 0.018);
  atlas(M.atlas, dx + 0.43, dy + 1.46, front + 0.088, 0.13, 0.13, [(n - 545) * 64, 192, 64, 64]);
  // Cloth stripes sit on the existing canopy rather than replacing it.
  for (let i = 0; i < 6; i++) box(i % 2 ? M.ivory : M.soft, dx - 0.55 + i * 0.22, dy + 1.808, front + 0.19, 0.205, 0.014, 0.455);
  box(M.accent, dx, dy + 1.69, front + 0.437, 1.35, 0.12, 0.034);
  if (n === 545) {
    box(M.stone, dx, 0.155, front + 0.13, 1.48, 0.31, 0.49);
    box(M.stone, dx, 0.075, front + 0.49, 1.48, 0.15, 0.24);
  }
  // Address and lab rules attach to the existing right-hand wall, facing the open room.
  box(M.accent, inside - 0.0295, floor + 1.25, 0.03, 0.035, 0.56, 0.43);
  atlas(M.atlas, inside - 0.05, floor + 1.25, 0.03, 0.4, 0.5, [0, 128, 128, 64], '-x');
  bench(M, -inside + 0.26, floor + 0.012, -0.05);
  plant(M, inside - 0.25, floor + 0.012, front - 0.25, 1.05);
  // A small sorted-waste bin and lid, on the floor beside the open entrance.
  soft(M.soft, -inside + 0.24, floor + 0.235, front - 0.45, 0.28, 0.43, 0.3, 0.025);
  box(M.accent, -inside + 0.24, floor + 0.455, front - 0.45, 0.31, 0.035, 0.33);
  box(M.charcoal, -inside + 0.24, floor + 0.478, front - 0.45, 0.15, 0.012, 0.055);
  // Timber shelves and colored field notebooks on the visible interior rear wall.
  for (const y of [floor + 0.9, floor + 1.38]) {
    box(M.wood, -1.65, y, rear + 0.36, 1.5, 0.055, 0.33, { uv: 1.1 });
    for (const x of [-2.18, -1.13]) box(M.teal, x, y - 0.075, rear + 0.24, 0.035, 0.15, 0.1);
    for (let i = 0; i < 6; i++) box([M.mint, M.clay, M.soft, M.ivory][i % 4], -2.22 + i * 0.19, y + 0.145, rear + 0.36, 0.13, 0.24 + (i % 2) * 0.04, 0.19);
  }
  // Back-wall service equipment stays inside the original narrow overhang margin.
  const ax = wide * 0.3, ay = n === 545 ? 1.27 : 0.77;
  soft(M.ivory, ax, ay, rear - 0.093, 0.91, 0.45, 0.175, 0.025);
  for (const x of [ax - 0.26, ax + 0.27]) box(M.teal, x, ay - 0.27, rear - 0.065, 0.05, 0.12, 0.13);
  cyl(M.steel, ax - 0.15, ay, rear - 0.1865, 0.17, 0.012, { axis: 'z', seg: 12 });
  cyl(M.charcoal, ax - 0.15, ay, rear - 0.197, 0.132, 0.012, { axis: 'z', seg: 12 });
  for (let i = -2; i <= 2; i++) box(M.ivory, ax - 0.15, ay + i * 0.046, rear - 0.207, 0.25, 0.014, 0.011);
  for (let i = 0; i < 5; i++) box(M.steel, ax + 0.27, ay - 0.115 + i * 0.055, rear - 0.185, 0.21, 0.016, 0.012);
  // Shallow hoods and flower boxes fit within the source window sills' exact rear envelope.
  const windowY = n === 545 ? 2.27 : n === 546 ? 1.7675 : 1.575;
  const windowStep = small ? 1.38 : 1.702;
  for (const wx of [-windowStep, 0, windowStep]) {
    box(M.ivory, wx, windowY, rear - 0.0175, 0.83, 0.73, 0.035);
    box(M.teal, wx, windowY + 0.425, rear - 0.098, 1.0, 0.045, 0.2);
    for (let i = 0; i < 5; i++) box(i % 2 ? M.ivory : M.soft, wx + (i - 2) * 0.19, windowY + 0.451, rear - 0.098, 0.18, 0.008, 0.185);
    box(M.soft, wx, windowY - 0.48, rear - 0.128, 0.72, 0.17, 0.175);
    box(M.stone, wx, windowY - 0.392, rear - 0.13, 0.66, 0.012, 0.14);
    for (let i = 0; i < 5; i++) {
      box(i % 2 ? M.sage : M.mint, wx + (i - 2) * 0.125, windowY - 0.34 + (i % 2) * 0.015, rear - 0.125, 0.09, 0.115, 0.11);
      if (i % 2) box(M.clay, wx + (i - 2) * 0.125, windowY - 0.271, rear - 0.15, 0.065, 0.055, 0.055);
    }
  }
  // AC conduit is fixed against the rear wall, between the case and the window band.
  box(M.ivory, ax + 0.4, ay + 0.4, rear - 0.018, 0.045, 0.46, 0.036);
  const px = wide / 2 - 0.23;
  cyl(M.teal, px, top / 2, rear - 0.07, 0.028, top - 0.18);
  for (const y of [0.3, top - 0.3]) box(M.brass, px, y, rear - 0.037, 0.085, 0.036, 0.08);
  cyl(M.teal, px, 0.1, rear - 0.105, 0.028, 0.075, { axis: 'z' });
  const vx = small ? 2.15 : 2.8, vz = -1.4, vy = roofY(source, vx, vz);
  box(M.steel, vx, vy + 0.014, vz, 0.36, 0.04, 0.36);
  cyl(M.teal, vx, vy + 0.14, vz, 0.11, 0.24);
  box(M.ivory, vx, vy + 0.272, vz, 0.31, 0.045, 0.31);
  return { floor: floor + 0.012, front, rear, inside };
}

function consoleDetails(M, x, screenZ, floor) {
  atlas(M.atlas, x, 1.581, screenZ + 0.004, 0.846, 0.392, [0, 0, 256, 128]);
  keyboard(M, x, 1.273, screenZ + 0.44);
  box(M.soft, x + 0.38, 1.2805, screenZ + 0.43, 0.08, 0.05, 0.12);
  stool(M, x, floor, screenZ + 1.04);
  // A grounded computer tower, with vent slots and power indicator.
  soft(M.soft, x + 0.22, floor + 0.28, screenZ + 0.13, 0.31, 0.56, 0.43, 0.025);
  for (let i = 0; i < 4; i++) box(M.teal, x + 0.22, floor + 0.16 + i * 0.045, screenZ + 0.35, 0.22, 0.014, 0.012);
  box(M.mint, x + 0.22, floor + 0.48, screenZ + 0.35, 0.045, 0.025, 0.012);
}

function trackingStation(M, floor) {
  // The original large dome, projecting slit and inclined tracking tube all remain untouched.
  const plaque = soft(M.accent, 0, 0, 0, 0.62, 0.32, 0.035, 0.02);
  transform(plaque, { rotY: 32, move: [0.93, 1.02, 2.46] });
  const emblem = atlas(M.atlas, 0, 0, 0.021, 0.56, 0.27, [128, 128, 128, 64]);
  transform(emblem, { rotY: 32, move: [0.93, 1.02, 2.46] });
  // Slit guide rails stay on the source slit housing, clear of the dome's clean panels.
  for (const s of [-1, 1]) box(M.brass, s * 0.355, 2.63, 2.59, 0.025, 0.82, 0.022);
  box(M.mint, 0, 2.23, 2.586, 0.36, 0.065, 0.016);
  // A compact observing console in the right aisle.
  box(M.teal, 2.21, floor + 0.5, 0.16, 0.06, 1, 0.55);
  box(M.teal, 2.71, floor + 0.5, 0.16, 0.06, 1, 0.55);
  box(M.wood, 2.46, floor + 1.02, 0.16, 0.72, 0.06, 0.64, { uv: 1.2 });
  box(M.teal, 2.46, floor + 1.22, -0.03, 0.045, 0.4, 0.05);
  soft(M.accent, 2.46, floor + 1.46, -0.03, 0.66, 0.44, 0.055, 0.02);
  atlas(M.atlas, 2.46, floor + 1.46, 0.001, 0.59, 0.36, [0, 0, 256, 128]);
  keyboard(M, 2.46, floor + 1.0675, 0.32, 0.58);
  stool(M, 2.4, floor, 0.99);
}

function ionBeam(M, floor) {
  box(M.steel, 0, 0.139, 1.097, 1.9, 0.032, 1.55);
  for (const y of [0.44, 0.82]) {
    soft(M.soft, 0, y, 1.965, 1.77, 0.29, 0.025, 0.014);
    box(M.brass, 0, y + 0.05, 1.984, 0.5, 0.025, 0.025);
  }
  for (const y of [1.51, 2.73, 3.04]) cyl(M.steel, 0, y, 1.097, 0.278, 0.045, { seg: 12 });
  box(M.accent, 0, 1.13, 1.973, 0.49, 0.12, 0.03);
  atlas(M.atlas, -0.59, 1.11, 1.992, 0.3, 0.17, [0, 128, 128, 64]);
  for (let i = 0; i < 6; i++) box(M.teal, 1.019, 0.46 + i * 0.075, 1.13, 0.018, 0.025, 0.54);
  consoleDetails(M, 1.86, 0.9304, floor);
}

function nmr(M, floor) {
  cyl(M.steel, 0, 0.14, 1.205, 1.13, 0.03, { seg: 24 });
  for (const y of [0.35, 2.18]) cyl(M.soft, 0, y, 1.205, 1.174, 0.055, { seg: 24 });
  soft(M.accent, 0, 1.28, 2.374, 0.59, 0.51, 0.055, 0.025);
  atlas(M.atlas, 0, 1.3, 2.405, 0.51, 0.4, [0, 0, 256, 128]);
  for (const x of [-0.3, 0, 0.3]) box(x ? M.brass : M.mint, x, 1.76, 1.205 + Math.sqrt(1.1625 ** 2 - x ** 2) - 0.008, 0.095, 0.06, 0.035);
  for (const x of [-0.77, 0.77]) box(M.teal, x, 1.31, 2.09, 0.055, 0.36, 0.07);
  consoleDetails(M, 2.015, 1.0384, floor);
  // A small sample tray rests on the existing bench.
  box(M.steel, 2.01, 1.273, 1.63, 0.48, 0.035, 0.18);
  for (let i = 0; i < 4; i++) cyl(M.ivory, 1.85 + i * 0.105, 1.3755, 1.63, 0.026, 0.17, { seg: 6 });
}

function gravimeter(M, floor) {
  // Source uprights keep their 18.6 cm sections, and the central free-fall tube stays exposed.
  for (const x of [-0.775, 0.775]) {
    box(M.steel, x, 0.139, 1.205, 0.27, 0.032, 0.3);
    for (const y of [0.56, 2.97]) box(M.brass, x, y, 1.306, 0.13, 0.07, 0.018);
  }
  for (const y of [0.65, 2.7]) cyl(M.steel, 0, y, 1.205, 0.294, 0.045, { seg: 12 });
  soft(M.accent, 0, 3.517, 1.839, 0.69, 0.105, 0.018, 0.007);
  soft(M.soft, -1.08, 0.7, 0.88, 0.39, 0.47, 0.49, 0.025);
  atlas(M.atlas, -1.08, 0.72, 1.129, 0.32, 0.27, [0, 0, 256, 128]);
  // Secondary calibration desk, clear of the gantry and its isolation pedestal.
  for (const x of [1.92, 2.84]) box(M.teal, x, floor + 0.47, 0.67, 0.065, 0.94, 0.61);
  box(M.wood, 2.38, floor + 0.97, 0.67, 1.13, 0.075, 0.76, { uv: 1.2 });
  box(M.teal, 2.38, floor + 1.13, 0.48, 0.06, 0.32, 0.06);
  soft(M.accent, 2.38, floor + 1.39, 0.48, 0.85, 0.51, 0.055, 0.025);
  atlas(M.atlas, 2.38, floor + 1.39, 0.512, 0.77, 0.42, [0, 0, 256, 128]);
  keyboard(M, 2.38, floor + 1.025, 0.82);
  stool(M, 2.38, floor, 1.55);
  box(M.steel, 1.34, 0.5, 1.65, 0.49, 0.07, 0.33);
  for (let i = 0; i < 3; i++) {
    cyl(M.brass, 1.19 + i * 0.15, 0.59 + i * 0.025, 1.65, 0.052, 0.11 + i * 0.05);
    cyl(M.brass, 1.19 + i * 0.15, 0.665 + i * 0.05, 1.65, 0.022, 0.04);
  }
}

export default async function make(row) {
  const n = Number(row.short?.match(/mf-(\d+)/)?.[1] || row.id?.match(/mf-(\d+)/)?.[1]);
  const look = LOOKS[n];
  if (!look) throw Error('This shared script belongs only to bld022');
  const materials = [], M = {};
  const add = (key, material) => { M[key] = materials.length; materials.push({ name: key, ...material }); };
  for (const [key, color] of Object.entries({ wall: 'cream', ivory: 'ivory', stone: 'sand', teal: 'teal', brass: 'brass', steel: 'steel', charcoal: 'charcoal', mint: 'mint', sage: 'sage', clay: 'clay', accent: look.accent, soft: look.soft })) add(key, { color: linear(PALETTE[color]) });
  add('door', { color: linear(PALETTE.teal).map((c, i) => i < 3 ? c * 0.78 : c) });
  // This is the source's untextured opaque teal, not a substituted reflection texture.
  add('glass', { color: [0.3467040658, 0.6239603758, 0.5583403707, 1] });
  add('floor', { texture: 0 }); add('wood', { texture: 1 }); add('atlas', { texture: 2 }); add('sign', { texture: 3 });
  const source = originalParts(row.short || `fac-mf-${n}-v1`);
  for (const part of source) {
    part.material = sourceMaterial(part, M);
    allParts().push(part);
  }
  const { floor } = shellDetails(row, n, source, M);
  if (n === 545) trackingStation(M, floor);
  else if (n === 546) ionBeam(M, floor);
  else if (n === 547) nmr(M, floor);
  else gravimeter(M, floor);
  // Assert the additions fit, then remove only floating-point error from the exact catalog bounds.
  const nonDecals = allParts().filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...nonDecals.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...nonDecals.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d];
  for (let k = 0; k < 3; k++) if (Math.abs(max[k] - min[k] - target[k]) > 0.0001) throw Error(`Detail exceeded catalog axis ${k}: ${max[k] - min[k]} vs ${target[k]}`);
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i++) {
      const k = i % 3;
      p.positions[i] = (p.positions[i] - (k === 1 ? min[k] : (min[k] + max[k]) / 2)) * target[k] / (max[k] - min[k]);
    }
    p.box = bounds(p.positions);
  }
  return { materials, textures: await texturesFor(row, look), bake: { strength: 0.15 } };
}
