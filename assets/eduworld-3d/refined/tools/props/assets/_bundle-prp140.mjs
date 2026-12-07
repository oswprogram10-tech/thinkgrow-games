// Mailboxes and mobile filing cupboards. Front +z; all extents stay at catalog size.
// Every look was sampled independently from the original GLB's COLOR_0 data.
import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const SOURCE = {
  'interior-200-mailboxes-001-v1': { columns: 4, shelves: 3, door: [0.47353, 0.59720, 0.63760], wood: [0.63076, 0.45641, 0.27468], ivory: [0.83880, 0.78354, 0.66539], metal: [0.36131, 0.46208, 0.48515] },
  'interior-200-mailboxes-003-v1': { columns: 6, shelves: 3, door: [0.67244, 0.50289, 0.57112], wood: [0.63076, 0.45641, 0.27468], ivory: [0.83880, 0.78354, 0.66539], metal: [0.36131, 0.46208, 0.48515] },
  'interior-200-mailboxes-002-v1': { columns: 5, shelves: 3, door: [0.53328, 0.59720, 0.39157], wood: [0.63076, 0.45641, 0.27468], ivory: [0.83880, 0.78354, 0.66539], metal: [0.36131, 0.46208, 0.48515] },
  'interior-200-rolling-file-cabinet-001-v1': { shelves: 2, number: 1, door: [0.47353, 0.59720, 0.63760], wood: [0.63076, 0.45641, 0.27468], ivory: [0.83880, 0.78354, 0.66539], metal: [0.36131, 0.46208, 0.48515], rubber: [0.22323, 0.31399, 0.32778] },
  'interior-200-rolling-file-cabinet-003-v1': { shelves: 4, number: 3, door: [0.67244, 0.50289, 0.57112], wood: [0.63076, 0.45641, 0.27468], ivory: [0.83880, 0.78354, 0.66539], metal: [0.36131, 0.46208, 0.48515], rubber: [0.22323, 0.31399, 0.32778] },
  'interior-200-rolling-file-cabinet-002-v1': { shelves: 3, number: 2, door: [0.53328, 0.59720, 0.39157], wood: [0.63076, 0.45641, 0.27468], ivory: [0.83880, 0.78354, 0.66539], metal: [0.36131, 0.46208, 0.48515], rubber: [0.22323, 0.31399, 0.32778] },
};

const WOOD = 0, IVORY = 1, DOOR = 2, METAL = 3, RUBBER = 4, PRINT = 5;
const linearToSrgb = values => values.map(v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const rgb = values => `rgb(${values.map(Math.round).join(',')})`;
const C = Object.fromEntries(Object.entries(PALETTE).map(([k, v]) => [k, rgb(v)]));
const small = { seg: 1, res: 10, uv: 0.6 };
const shell = { seg: 1, res: 0.45, uv: 0.8 };

function plate(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(PRINT, x, y, z, w, h, facing);
  const [u, v, width, height] = cell;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + p.uvs[i] * width) / 512;
    p.uvs[i + 1] = (v + p.uvs[i + 1] * height) / 512;
  }
  return p;
}

const CELLS = {
  screw: [8, 200, 32, 32], lock: [48, 200, 40, 40], slot: [104, 200, 144, 24],
  vent: [264, 198, 120, 36], letter: [400, 196, 96, 56],
  archive: [8, 270, 240, 88], rear: [264, 270, 232, 88],
  caution: [8, 376, 240, 64], edge: [264, 376, 232, 48],
  id: [8, 456, 144, 40], hanger: [168, 456, 96, 40],
};

async function printTexture() {
  const labels = [];
  for (let row = 0; row < 3; row++) for (let col = 0; col < 6; col++) {
    const x = col * 84 + 3, y = row * 60 + 3;
    labels.push(`<g transform="translate(${x},${y})"><rect width="78" height="52" rx="4" fill="${C.steel}"/><rect x="3" y="3" width="72" height="46" rx="2" fill="${C.ivory}"/><text x="39" y="19" font-size="11" fill="${C.navy}" text-anchor="middle">우편함</text><text x="39" y="42" font-size="23" font-weight="bold" fill="${C.charcoal}" text-anchor="middle">${row + 1}0${col + 1}</text></g>`);
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/><g font-family="WenQuanYi Zen Hei, sans-serif">${labels.join('')}
    <circle cx="24" cy="216" r="14" fill="${C.warmGrey}"/><circle cx="24" cy="216" r="10" fill="${C.steel}"/><path d="M17 216h14M24 209v14" stroke="${C.charcoal}" stroke-width="2.5"/>
    <circle cx="68" cy="220" r="19" fill="${C.charcoal}"/><circle cx="68" cy="220" r="16" fill="${C.steel}"/><circle cx="68" cy="218" r="4" fill="${C.charcoal}"/><path d="M66 219h4l2 9h-8z" fill="${C.charcoal}"/>
    <rect x="104" y="200" width="144" height="24" rx="7" fill="${C.steel}"/><rect x="109" y="205" width="134" height="12" rx="4" fill="${C.charcoal}"/><path d="M113 220h126" stroke="${C.ivory}" stroke-width="2"/>
    <rect x="264" y="198" width="120" height="36" rx="7" fill="${C.steel}"/><g stroke="${C.charcoal}" stroke-width="3.5" stroke-linecap="round"><path d="M280 207h88M280 216h88M280 225h88"/></g>
    <rect x="400" y="196" width="96" height="56" rx="2" fill="${C.cream}"/><path d="M402 199l46 27 46-27M402 249l32-22M494 249l-32-22" fill="none" stroke="${C.sand}" stroke-width="2"/><rect x="478" y="203" width="12" height="13" fill="${C.blush}"/>
    <rect x="8" y="270" width="240" height="88" rx="8" fill="${C.ivory}" stroke="${C.steel}" stroke-width="4"/><text x="128" y="308" font-size="29" text-anchor="middle" fill="${C.charcoal}">문서 보관</text><text x="128" y="339" font-size="18" text-anchor="middle" fill="${C.navy}">행정실 · 공용</text>
    <rect x="264" y="270" width="232" height="88" rx="6" fill="${C.ivory}"/><text x="380" y="299" font-size="21" text-anchor="middle" fill="${C.charcoal}">가구 관리표</text><text x="380" y="324" font-size="14" text-anchor="middle" fill="${C.navy}">정기 점검 · 안전 확인</text><path d="M280 339h50m6 0h48m6 0h90" stroke="${C.warmGrey}" stroke-width="2"/>
    <rect x="8" y="376" width="240" height="64" rx="6" fill="${C.cream}"/><text x="128" y="402" font-size="19" text-anchor="middle" fill="${C.charcoal}">이동 후 바퀴 고정</text><text x="128" y="425" font-size="14" text-anchor="middle" fill="${C.navy}">천천히 밀어 주세요</text>
    <rect x="264" y="376" width="232" height="48" rx="5" fill="${C.ivory}"/><text x="380" y="408" font-size="24" text-anchor="middle" fill="${C.navy}">우편 · 매일 확인</text>
    <rect x="8" y="456" width="144" height="40" rx="5" fill="${C.ivory}"/><text x="80" y="483" font-size="22" text-anchor="middle" fill="${C.navy}">A4 · 공용</text>
    <rect x="168" y="456" width="96" height="40" rx="5" fill="${C.steel}"/><path d="M171 458h90" stroke="${C.ivory}" stroke-width="2"/><circle cx="183" cy="477" r="5" fill="${C.charcoal}"/><circle cx="249" cy="477" r="5" fill="${C.charcoal}"/><path d="M214 469h5v17h-5z" fill="${C.charcoal}"/>
    ${[1, 2, 3].map((number, i) => `<rect x="${280 + i * 72}" y="456" width="64" height="40" rx="4" fill="${C.ivory}" stroke="${C.steel}" stroke-width="2"/><text x="${312 + i * 72}" y="485" font-size="26" font-weight="bold" text-anchor="middle" fill="${C.navy}">0${number}</text>`).join('')}
  </g></svg>`, 512, 512);
}

// One continuous, low-poly rounded U-pull rather than three disconnected bars.
function pull(x, y, face, front, length, radius, vertical = false) {
  const start = allParts().length, half = length / 2;
  const p0 = [-half, 0, face + 0.002], p1 = [-half, 0, front - radius * 2];
  const p2 = [-half + radius * 2, 0, front - radius], p3 = [half - radius * 2, 0, front - radius];
  const p4 = [half, 0, front - radius * 2], p5 = [half, 0, face + 0.002];
  const path = [p0, p1, p2, [0, 0, front - radius], p3, p4, p5], P = [], N = [], U = [], I = [], sides = 8;
  for (let i = 0; i < path.length; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    const tx = b[0] - a[0], tz = b[2] - a[2], mag = Math.hypot(tx, tz);
    for (let s = 0; s < sides; s++) {
      const angle = s * Math.PI * 2 / sides, c = Math.cos(angle), sn = Math.sin(angle);
      let nx = -tz / mag * c, ny = sn, nz = tx / mag * c;
      let px = path[i][0] + radius * nx, py = radius * ny, pz = path[i][2] + radius * nz;
      if (vertical) { [px, py] = [-py, px]; [nx, ny] = [-ny, nx]; }
      P.push(x + px, y + py, pz); N.push(nx, ny, nz); U.push(s / sides, i / 3);
    }
  }
  for (let i = 0; i < path.length - 1; i++) for (let s = 0; s < sides; s++) {
    const a = i * sides + s, b = i * sides + (s + 1) % sides, c = b + sides, d = a + sides;
    I.push(a, c, b, a, d, c);
  }
  // Register via a kit part, then replace only that part's data.
  const part = cylinder(METAL, x, y, face, radius, 0.001, { axis: 'z', seg: 3 });
  part.positions = P; part.normals = N; part.uvs = U; part.indices = I;
  part.box = { min: [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k))) };
  if (allParts().length !== start + 1) throw Error('Pull registration');
}

function screw(x, y, z, size = 0.009, facing = '+z') { return plate(CELLS.screw, x, y, z, size, size, facing); }

function carcass(W, D, H, bottom, shelves, columns) {
  const back = -D / 2, front = D * (columns > 1 ? 0.086 / 0.308 : 0.216 / 0.568), depth = front - back;
  const thickness = 0.045, side = W * (0.045 / (columns > 1 ? 1.3 : 0.52));
  const mid = (front + back) / 2, height = H - bottom;
  for (const sign of [-1, 1]) roundedBox(WOOD, sign * (W / 2 - side / 2), bottom + height / 2, mid, side - 0.001, height, depth, 0.006, shell);
  roundedBox(WOOD, 0, bottom + height / 2, back + thickness / 2 + 0.003, W - 0.001, height, thickness, 0.005, shell);
  for (let col = 1; col < columns; col++) roundedBox(WOOD, -W / 2 + W * col / columns, bottom + height / 2, mid + thickness / 2, side, height, depth - thickness, 0.004, shell);
  for (let shelf = 0; shelf <= shelves; shelf++) {
    const cy = bottom + thickness / 2 + (height - thickness) * shelf / shelves;
    roundedBox(IVORY, 0, cy, mid, W, thickness, depth, 0.006, shell);
    // Discreet shelf assembly fasteners, flush on the timber sides.
    for (const sign of [-1, 1]) screw(sign * (W / 2 - 0.0003), cy + (shelf === shelves ? -0.035 : 0.035), front - depth * 0.16, 0.009, sign === 1 ? '+x' : '-x');
  }
  // Warm timber joinery and inset back-panel seams; no colour transfers to the sides.
  for (const sign of [-1, 1]) roundedBox(WOOD, sign * (W / 2 - 0.032), bottom + height / 2, back + 0.0015, 0.018, height - 0.08, 0.003, 0.001, small);
  plate(CELLS.rear, W * 0.22, bottom + height * 0.16, back + 0.0028, Math.min(0.17, W * 0.32), 0.061, '-z');
  return { back, front, depth, mid };
}

function mailbox(row, look) {
  const { w: W, d: D, h: H } = row, columns = look.columns;
  const frame = carcass(W, D, H, 0, 3, columns);
  const cw = W / columns, ch = H / 3, gap = W / 1.3 * 0.025;
  const face = D * 0.375, thickness = D * (0.035 / 0.308);
  for (let r = 0; r < 3; r++) for (let c = 0; c < columns; c++) {
    const x = -W / 2 + cw * (c + 0.5), y = H - ch * (r + 0.5), dw = cw - gap;
    roundedBox(DOOR, x, y, face - thickness / 2, dw, ch - 0.025, thickness, 0.006, small);
    pull(x, y, face, D / 2, dw * 0.47, 0.006);
    plate([c * 84 + 3, r * 60 + 3, 78, 52], x, y + 0.064, face + 0.001, 0.072, 0.048);
    plate(CELLS.slot, x, y + 0.139, face + 0.0012, dw * 0.64, 0.019);
    plate(CELLS.lock, x + dw * 0.30, y - 0.063, face + 0.001, 0.019, 0.019);
    plate(CELLS.vent, x, y - 0.134, face + 0.001, dw * 0.42, 0.023);
    // Two lightly used slots; papers remain inside the original envelope of the model.
    if ((r === 0 && c === 0) || (r === 1 && c === columns - 2)) {
      const pw = Math.min(0.079, dw * 0.38), px = x + dw * 0.07, py = y + 0.151;
      roundedBox(IVORY, px, py, face + 0.0018, pw, 0.023, 0.0016, 0.0006, small);
      plate(CELLS.letter, px, py, face + 0.0027, pw - 0.001, 0.022);
    }
    for (const dy of [-0.115, 0.115]) {
      cylinder(METAL, x - dw / 2 + 0.004, y + dy, face - 0.002, 0.005, 0.035, { axis: 'y', seg: 6, caps: false, res: 10, uv: 0.2 });
      screw(x - dw / 2 + 0.017, y + dy, face + 0.001, 0.007);
    }
  }
  // Keep the original uninterrupted door grid; place the daily-check label on the side.
  plate(CELLS.edge, W / 2 - 0.0003, H - 0.086, frame.mid, 0.17, 0.035, '+x');
  for (const sign of [-1, 1]) plate(CELLS.hanger, sign * W * 0.34, H - 0.084, frame.back + 0.0027, 0.093, 0.039, '-z');
}

function castor(x, z, bottom, brake) {
  const radius = 0.043, y = radius, width = 0.036;
  cylinder(RUBBER, x, y, z, radius, width, { axis: 'x', seg: 12, bevel: 0.003, res: 10, uv: 0.15 });
  for (const sign of [-1, 1]) {
    cylinder(METAL, x + sign * (width / 2 + 0.0008), y, z, 0.019, 0.002, { axis: 'x', seg: 8, res: 10, uv: 0.15 });
    screw(x + sign * (width / 2 + 0.002), y, z, 0.012, sign === 1 ? '+x' : '-x');
    roundedBox(METAL, x + sign * 0.023, 0.075, z, 0.009, 0.062, 0.026, 0.004, small);
  }
  cylinder(METAL, x, bottom - 0.018, z, 0.015, 0.041, { seg: 8, res: 10, uv: 0.15 });
  if (brake) {
    roundedBox(METAL, x, 0.083, z + 0.027, 0.032, 0.009, 0.034, 0.004, small);
    roundedBox(RUBBER, x, 0.0885, z + 0.030, 0.026, 0.004, 0.021, 0.0015, small);
  }
}

function filingCabinet(row, look) {
  const { w: W, d: D, h: H } = row, bottom = H - 0.52;
  const frame = carcass(W, D, H, bottom, look.shelves, 1);
  const dw = W - W / 0.52 * 0.025, dh = H - bottom - 0.025;
  const face = D * (0.2455 / 0.568), thickness = D * (0.035 / 0.568), cy = bottom + 0.26;
  roundedBox(DOOR, 0, cy, face - thickness / 2, dw, dh, thickness, 0.009, { seg: 2, res: 0.3, uv: 0.6 });
  const hx = W * (0.13865 / 0.52);
  pull(hx, cy, face, D / 2, 0.15, 0.0075, true);
  for (const dy of [-0.15, 0.15]) {
    cylinder(METAL, -dw / 2 + 0.003, cy + dy, face - 0.004, 0.006, 0.041, { axis: 'y', seg: 8, caps: false, res: 10, uv: 0.2 });
    screw(-dw / 2 + 0.018, cy + dy, face + 0.001, 0.009);
  }
  plate(CELLS.archive, -0.032, H - 0.115, face + 0.001, Math.min(0.19, W * 0.38), 0.070);
  plate(CELLS.lock, hx, cy + 0.119, face + 0.0012, 0.024, 0.024);
  plate(CELLS.vent, -0.02, bottom + 0.074, face + 0.001, 0.108, 0.026);
  plate(CELLS.id, -0.04, cy - 0.06, face + 0.001, 0.092, 0.0255);
  plate([280 + (look.number - 1) * 72, 456, 64, 40], W * 0.32, H - 0.070, face + 0.001, 0.040, 0.025);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) castor(sx * W * (0.18 / 0.52), frame.mid + sz * D * (0.17 / 0.568), bottom, sz > 0);
  plate(CELLS.caution, W / 2 - 0.0003, bottom + 0.115, -D * 0.10, 0.14, 0.037, '+x');
}

export default async function make(row) {
  const look = SOURCE[row.short];
  if (!look) throw Error(`Unknown prp140 model ${row.short}`);
  const textures = [
    await woodTexture({ ...WOODS.oak, base: linearToSrgb(look.wood), grain: 0.028 }, { size: 128, seed: 140, marks: true }),
    await paintTexture(linearToSrgb(look.ivory), { size: 128, seed: 141, chips: 1 }),
    await paintTexture(linearToSrgb(look.door), { size: 128, seed: 142, chips: 1 }),
    await metalTexture(linearToSrgb(look.metal), { size: 64, seed: 143 }),
    await printTexture(),
  ];
  if (look.columns) mailbox(row, look); else filingCabinet(row, look);
  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 6000 || textures.length > 6) throw Error(`prp140 hard budget exceeded: ${points} points, ${textures.length} textures`);
  return {
    materials: [
      { name: 'Original warm tan timber', texture: 0 },
      { name: 'Original ivory shelf edges and top', texture: 1 },
      { name: 'Original variant colour — doors only', texture: 2 },
      { name: 'Original blue-grey pulls and hardware', texture: 3 },
      { name: 'Original blue-grey caster tread', color: [...(look.rubber || [0.22323, 0.31399, 0.32778]), 1] },
      { name: 'Shared Korean labels, locks and fasteners', texture: 4 },
    ],
    textures,
    bake: { strength: 0.34, far: 0.18 },
  };
}
