import { box, roundedBox, cylinder, transform, decal } from '../../kit.mjs';
import { PALETTE, plasterTexture, roofTexture, labelTexture } from '../../style.mjs';

const rgb = (values) => [...values.map((value) => value / 255), 1];
const put = (mat, x, y, z, w, h, d) => box(mat, x, y, z, w, h, d);
const soft = (mat, x, y, z, w, h, d, radius = 0.05) => roundedBox(mat, x, y, z, w, h, d, radius, { seg: 1, res: 0.9, uv: 1.5 });

const THEMES = {
  '02': {
    a: { wall: [241, 222, 166], roof: [74, 120, 132], tower: [197, 137, 112], canopy: [133, 174, 118], door: [30, 104, 102], accent: [210, 157, 74], sign: '#f4e7bd', subtitle: '시민예술과 함께' },
    b: { wall: [165, 211, 214], roof: [70, 103, 133], tower: [211, 139, 137], canopy: [213, 143, 91], door: [91, 57, 112], accent: [202, 166, 91], sign: '#f6dfc7', subtitle: '별빛 공연마당' },
    title: '종합공연예술센터',
  },
  '03': {
    a: { wall: [239, 224, 180], roof: [69, 119, 128], tower: [191, 132, 108], canopy: [79, 154, 148], door: [131, 51, 64], accent: [211, 164, 73], sign: '#f8e8c0', subtitle: '음악이 흐르는 곳' },
    b: { wall: [178, 207, 226], roof: [78, 105, 136], tower: [205, 153, 102], canopy: [202, 167, 87], door: [38, 87, 119], accent: [199, 115, 91], sign: '#e6edfa', subtitle: '우리 동네 음악회' },
    title: '콘서트홀',
  },
};

export default async function makeVenue(row, type) {
  const W = row.w, D = row.d, H = row.h, E = row.entrance;
  const theme = THEMES[type];
  const variantB = /·\s*B\s*·/.test(row.name);
  const look = variantB ? theme.b : theme.a;

  const MAT = {
    wall: 0, plinth: 1, roof: 2, roofEdge: 3, trim: 4, glass: 5, frame: 6,
    dark: 7, door: 8, canopy: 9, accent: 10, sign: 11, plant: 12, leaf: 13,
    hardware: 14, interior: 15, tower: 16, number: 17,
  };

  const wall = E.z - 0.31;
  const back = -D / 2 + 0.24;
  const bodyW = W - 0.46;
  const left = -bodyW / 2, right = bodyW / 2;
  const bodyDepth = wall - back;
  const bodyZ = (wall + back) / 2;
  const floorY = 0.24, wallTop = 4.42;

  // A shallow foundation and the complete outer walls keep the original's solid hall massing.
  put(MAT.plinth, 0, 0.14, bodyZ, bodyW, 0.28, bodyDepth);
  put(MAT.wall, 0, (floorY + wallTop) / 2, back + 0.12, bodyW, wallTop - floorY, 0.24);
  put(MAT.wall, left + 0.12, (floorY + wallTop) / 2, bodyZ, 0.24, wallTop - floorY, bodyDepth);
  put(MAT.wall, right - 0.12, (floorY + wallTop) / 2, bodyZ, 0.24, wallTop - floorY, bodyDepth);

  // The front has actual window and doorway openings; the glazing sits forward of its trim.
  const frontOpen = wall - 0.12;
  const windows = [E.x - 2.13, E.x + 2.13].map((x, i) => ({ x, w: 1.62, low: 0.91, high: 2.56, id: i }));
  const door = { x: E.x, w: 1.08, low: floorY, high: 2.38 };
  const openings = [...windows, door].sort((a, b) => a.x - b.x);
  let cursor = left;
  for (const opening of openings) {
    const lo = opening.x - opening.w / 2, hi = opening.x + opening.w / 2;
    if (lo > cursor) put(MAT.wall, (cursor + lo) / 2, (floorY + wallTop) / 2, frontOpen, lo - cursor, wallTop - floorY, 0.24);
    if (opening !== door) {
      put(MAT.wall, opening.x, (floorY + opening.low) / 2, frontOpen, opening.w, opening.low - floorY, 0.24);
      put(MAT.wall, opening.x, (opening.high + wallTop) / 2, frontOpen, opening.w, wallTop - opening.high, 0.24);
    } else {
      put(MAT.wall, opening.x, (door.high + wallTop) / 2, frontOpen, opening.w, wallTop - door.high, 0.24);
    }
    cursor = hi;
  }
  if (cursor < right) put(MAT.wall, (cursor + right) / 2, (floorY + wallTop) / 2, frontOpen, right - cursor, wallTop - floorY, 0.24);

  // Base band, corner pilasters, and a belt course clarify the building's broad original facade.
  put(MAT.trim, 0, 0.35, wall + 0.012, bodyW - 0.12, 0.12, 0.045);
  put(MAT.trim, 0, 3.04, wall + 0.012, bodyW - 0.10, 0.10, 0.045);
  for (const x of [left + 0.20, right - 0.20]) put(MAT.trim, x, 2.30, wall + 0.025, 0.12, 3.65, 0.07);

  // A's quiet shed roof remains a single slope. B keeps its wide, shallow barrel curve in close roof courses.
  const roofTop = variantB ? 5.08 : 5.02;
  let lanternBase;
  if (!variantB) {
    const thickness = 0.18, angle = 2.55 * Math.PI / 180;
    const depth = (D - thickness * Math.sin(angle)) / Math.cos(angle);
    const rise = depth * Math.sin(angle) + thickness * Math.cos(angle);
    const part = box(MAT.roof, 0, 0, 0, W, thickness, depth, { uv: 1.2, res: 0.75 });
    transform(part, { rotX: 2.55, about: [0, 0, 0], move: [0, roofTop - rise / 2, 0] });
    // The fascia follows the same mild roof pitch along the two long eaves.
    for (const x of [-W / 2 + 0.035, W / 2 - 0.035]) {
      const edge = box(MAT.roofEdge, x, 0, 0, 0.07, 0.13, depth, { uv: 1.4 });
      transform(edge, { rotX: 2.55, about: [0, 0, 0], move: [0, roofTop - rise / 2 - 0.01, 0] });
    }
    lanternBase = roofTop - (depth / 2 - 0.35) * Math.sin(angle) - 0.055;
  } else {
    const courses = 27, dx = W / courses, crown = 0.58, eaveY = 4.48;
    for (let i = 0; i < courses; i++) {
      const endMargin = i === 0 ? 0.03 : i === courses - 1 ? -0.03 : 0;
      const x = -W / 2 + (i + 0.5) * dx + endMargin;
      const normalized = Math.abs(x) / (W / 2);
      const y = eaveY + crown * (1 - normalized * normalized);
      const pitch = Math.atan((-2 * crown * x) / ((W / 2) ** 2)) * 180 / Math.PI;
      const roofTile = box(MAT.roof, x, y, 0, dx + 0.012, 0.16, D, { uv: 1.2, res: 0.75 });
      transform(roofTile, { rotZ: pitch, about: [x, y, 0] });
      const fascia = box(MAT.roofEdge, x, y - 0.095, D / 2 - 0.03, dx + 0.015, 0.10, 0.06);
      transform(fascia, { rotZ: pitch, about: [x, y - 0.095, D / 2 - 0.03] });
    }
    lanternBase = eaveY + crown + 0.025;
    // Broad curved eaves are outlined in a contrasting painted fascia.
    for (const side of [-1, 1]) {
      const x = side * (W / 2 - dx / 2);
      put(MAT.roofEdge, x, eaveY - 0.035, 0, dx, 0.12, D);
      put(MAT.roofEdge, side * (W / 2 - 0.035), eaveY - 0.035, 0, 0.07, 0.12, D);
    }
  }

  // Original raised rooftop lantern: terracotta/pastel walls, framed dark cap, and small ventilation details.
  const towerW = W * 0.54, towerD = D * 0.39, towerZ = -0.30;
  const towerTop = H - 0.09, towerWallTop = H - 0.20;
  const towerBottom = lanternBase;
  const towerH = towerWallTop - towerBottom;
  put(MAT.tower, 0, (towerBottom + towerWallTop) / 2, towerZ - towerD / 2 + 0.07, towerW, towerH, 0.14);
  put(MAT.tower, 0, (towerBottom + towerWallTop) / 2, towerZ + towerD / 2 - 0.07, towerW, towerH, 0.14);
  put(MAT.tower, -towerW / 2 + 0.07, (towerBottom + towerWallTop) / 2, towerZ, 0.14, towerH, towerD);
  put(MAT.tower, towerW / 2 - 0.07, (towerBottom + towerWallTop) / 2, towerZ, 0.14, towerH, towerD);
  put(MAT.roof, 0, H - 0.14, towerZ, towerW - 0.20, 0.10, towerD - 0.20);
  put(MAT.trim, 0, H - 0.045, towerZ - towerD / 2 + 0.04, towerW, 0.09, 0.09);
  put(MAT.trim, 0, H - 0.045, towerZ + towerD / 2 - 0.04, towerW, 0.09, 0.09);
  for (const x of [-towerW / 2 + 0.04, towerW / 2 - 0.04])
    put(MAT.trim, x, H - 0.045, towerZ, 0.09, 0.09, towerD - 0.14);

  // Korean name plaque on the lantern's front, offset from its backing board to avoid z-fighting.
  const towerFront = towerZ + towerD / 2 + 0.075;
  soft(MAT.trim, 0, H - 0.56, towerFront + 0.025, Math.min(3.35, towerW - 0.65), 0.53, 0.09, 0.035);
  decal(MAT.sign, 0, H - 0.56, towerFront + 0.074, Math.min(3.24, towerW - 0.76), 0.42, '+z');
  for (let i = -2; i <= 2; i++) put(MAT.frame, i * 0.43, towerBottom + 0.34, towerFront, 0.27, 0.035, 0.04);

  // Front door: dark saturated leaf, separate frame, small glazed transom, handle, number plate and lights.
  const doorZ = E.z - 0.045;
  put(MAT.frame, E.x - 0.59, 1.28, doorZ, 0.11, 2.27, 0.18);
  put(MAT.frame, E.x + 0.59, 1.28, doorZ, 0.11, 2.27, 0.18);
  put(MAT.frame, E.x, 2.42, doorZ, 1.28, 0.11, 0.18);
  soft(MAT.door, E.x, 1.26, doorZ + 0.045, 1.01, 2.12, 0.09, 0.045);
  put(MAT.accent, E.x, 2.04, doorZ + 0.097, 0.60, 0.42, 0.016);
  put(MAT.hardware, E.x + 0.37, 1.27, doorZ + 0.105, 0.035, 0.22, 0.035);
  put(MAT.hardware, E.x + 0.31, 1.24, doorZ + 0.13, 0.11, 0.035, 0.04);
  put(MAT.trim, E.x, 2.59, doorZ + 0.05, 1.04, 0.18, 0.06);
  put(MAT.dark, E.x, 2.59, doorZ + 0.084, 0.64, 0.075, 0.014);

  // The original full-width shallow green canopy stays above the entrance and windows.
  const canopyW = bodyW * 0.84, canopyD = 0.76, canopyZ = E.z - canopyD / 2 - 0.015;
  put(MAT.canopy, 0, 3.17, canopyZ, canopyW, 0.14, canopyD);
  put(MAT.accent, 0, 3.17, canopyZ + canopyD / 2 - 0.045, canopyW, 0.12, 0.09);
  for (const x of [-canopyW / 2 + 0.15, canopyW / 2 - 0.15]) {
    put(MAT.frame, x, 1.67, E.z - 0.13, 0.07, 2.92, 0.08);
    put(MAT.trim, x, 3.04, E.z - 0.13, 0.12, 0.16, 0.12);
  }
  // A separate illuminated board is fixed to the wall just above the canopy.
  soft(MAT.trim, 0, 3.62, wall + 0.14, Math.min(4.05, bodyW * 0.54), 0.64, 0.13, 0.045);
  decal(MAT.sign, 0, 3.62, wall + 0.214, Math.min(3.92, bodyW * 0.52), 0.51, '+z');
  put(MAT.accent, 0, 3.24, wall + 0.11, Math.min(2.5, bodyW * 0.34), 0.035, 0.05);

  // Each front window has a flat, clean coloured pane, a projecting frame and visible event/display shapes.
  for (const win of windows) {
    const { x, w, low, high, id } = win;
    const midY = (low + high) / 2, height = high - low, paneZ = frontOpen + 0.025, frameZ = frontOpen + 0.09;
    put(MAT.glass, x, midY, paneZ, w - 0.12, height - 0.12, 0.025);
    put(MAT.frame, x - w / 2, midY, frameZ, 0.09, height + 0.12, 0.11);
    put(MAT.frame, x + w / 2, midY, frameZ, 0.09, height + 0.12, 0.11);
    put(MAT.frame, x, low, frameZ, w + 0.10, 0.10, 0.11);
    put(MAT.frame, x, high, frameZ, w + 0.10, 0.10, 0.11);
    put(MAT.trim, x, midY, frameZ + 0.012, 0.055, height - 0.08, 0.035);
    put(MAT.trim, x, midY, frameZ + 0.014, w - 0.10, 0.055, 0.035);
    // Small displays sit a few millimetres in front of the opaque glass, like painted interior scenery.
    if (id === 0) {
      put(MAT.interior, x - 0.39, 1.34, paneZ + 0.024, 0.38, 0.42, 0.018);
      put(MAT.accent, x - 0.39, 1.62, paneZ + 0.027, 0.27, 0.10, 0.02);
      for (let j = 0; j < 3; j++) put(MAT.accent, x - 0.43 + j * 0.14, 1.15, paneZ + 0.03, 0.10, 0.18 + (j % 2) * 0.06, 0.025);
    } else {
      put(MAT.interior, x + 0.34, 1.39, paneZ + 0.024, 0.38, 0.48, 0.018);
      put(MAT.trim, x + 0.34, 1.70, paneZ + 0.027, 0.28, 0.08, 0.02);
      for (let j = 0; j < 3; j++) put(MAT.plant, x + 0.29 + j * 0.13, 1.12, paneZ + 0.03, 0.09, 0.23 + (j % 2) * 0.08, 0.025);
    }
  }

  // Two visible side windows, three on the long wall; all retain coloured panes and individual muntins.
  const sideX = right + 0.025;
  for (let i = 0; i < 3; i++) {
    const z = back + 1.35 + i * ((bodyDepth - 2.70) / 2), y = 2.55, ww = 1.12, hh = 1.23;
    put(MAT.glass, sideX + 0.015, y, z, 0.025, hh - 0.12, ww - 0.12);
    for (const dz of [-ww / 2, ww / 2]) put(MAT.frame, sideX + 0.07, y, z + dz, 0.11, hh + 0.08, 0.09);
    for (const dy of [-hh / 2, hh / 2]) put(MAT.frame, sideX + 0.07, y + dy, z, 0.11, 0.09, ww + 0.08);
    put(MAT.trim, sideX + 0.085, y, z, 0.035, hh - 0.06, 0.045);
    put(MAT.trim, sideX + 0.085, y, z, 0.035, 0.045, ww - 0.06);
  }

  // Gutter, downpipe and a wall-mounted Korean outdoor AC condenser on the right side.
  const pipeZ = back + bodyDepth * 0.86;
  cylinder(MAT.roofEdge, sideX + 0.08, wallTop / 2 + 0.05, pipeZ, 0.045, wallTop - 0.18, { axis: 'y', seg: 8, res: 0.5 });
  for (const y of [0.48, 2.95, wallTop - 0.11]) put(MAT.hardware, sideX + 0.105, y, pipeZ, 0.16, 0.05, 0.055);
  const acZ = back + bodyDepth * 0.40;
  put(MAT.trim, sideX + 0.04, 1.43, acZ, 0.20, 0.12, 1.05);
  soft(MAT.accent, sideX + 0.08, 1.82, acZ, 0.25, 0.66, 1.02, 0.045);
  put(MAT.dark, W / 2 - 0.035, 1.82, acZ, 0.025, 0.45, 0.76);
  for (let i = -3; i <= 3; i++) put(MAT.hardware, W / 2 - 0.025, 1.82, acZ + i * 0.095, 0.022, 0.49, 0.025);
  cylinder(MAT.trim, W / 2 - 0.022, 1.82, acZ, 0.18, 0.025, { axis: 'x', seg: 12, res: 0.2 });

  // Door approach: three grounded steps, a brass lamp, and a Korean building number plate.
  for (let i = 0; i < 3; i++) {
    const stepD = 0.20, z = E.z - 0.22 - i * 0.20;
    put(MAT.trim, E.x, 0.075 + i * 0.055, z, 1.42 - i * 0.08, 0.15, stepD + 0.05);
  }
  const lampX = E.x + 0.83;
  soft(MAT.accent, lampX, 2.24, doorZ + 0.07, 0.20, 0.31, 0.13, 0.035);
  put(MAT.hardware, lampX, 2.24, doorZ + 0.15, 0.11, 0.21, 0.025);
  soft(MAT.trim, E.x - 0.87, 1.82, doorZ + 0.06, 0.45, 0.27, 0.08, 0.025);
  put(MAT.dark, E.x - 0.87, 1.82, doorZ + 0.108, 0.36, 0.17, 0.018);
  decal(MAT.number, E.x - 0.87, 1.82, doorZ + 0.13, 0.34, 0.15, '+z');

  // A-frame concert notice and two planters enliven the entrance without paving over the footprint.
  const boardX = E.x - 2.25, boardZ = E.z - 0.43;
  put(MAT.frame, boardX - 0.22, 0.48, boardZ, 0.055, 0.83, 0.06);
  put(MAT.frame, boardX + 0.22, 0.48, boardZ, 0.055, 0.83, 0.06);
  put(MAT.trim, boardX, 0.76, boardZ + 0.025, 0.47, 0.40, 0.075);
  put(MAT.sign, boardX, 0.76, boardZ + 0.067, 0.37, 0.29, 0.018);
  for (const x of [-W / 2 + 0.47, W / 2 - 0.47]) {
    soft(MAT.accent, x, 0.32, E.z - 0.53, 0.72, 0.54, 0.54, 0.055);
    put(MAT.dark, x, 0.59, E.z - 0.53, 0.58, 0.055, 0.40);
    for (let i = -2; i <= 2; i++) {
      put(MAT.plant, x + i * 0.10, 0.89 + (i % 2) * 0.07, E.z - 0.53, 0.075, 0.62 + (i % 2) * 0.10, 0.08);
      put(MAT.leaf, x + i * 0.11, 0.72, E.z - 0.53 + 0.11, 0.11, 0.28, 0.09);
    }
  }

  // Two rooftop vent cowlings and small side wall service plaques.
  for (const x of [-towerW * 0.31, towerW * 0.31]) {
    put(MAT.trim, x, H - 0.25, towerZ - towerD * 0.25, 0.42, 0.10, 0.62);
    put(MAT.dark, x, H - 0.19, towerZ - towerD * 0.25, 0.34, 0.035, 0.52);
  }
  put(MAT.trim, sideX + 0.015, 3.70, back + 1.05, 0.07, 0.42, 0.72);
  put(MAT.dark, sideX + 0.06, 3.70, back + 1.05, 0.025, 0.25, 0.51);

  return {
    bake: variantB ? { strength: 0.15 } : {},
    materials: [
      { name: 'Warm pastel render', texture: 0 },
      { name: 'Stone plinth', color: rgb(variantB ? [203, 190, 159] : [202, 184, 145]) },
      { name: 'Deep teal standing seam roof', texture: 1 },
      { name: 'Roof fascia', color: rgb(variantB ? [83, 113, 126] : [91, 137, 140]) },
      { name: 'Cream painted trim', color: rgb(variantB ? [245, 227, 189] : [249, 237, 204]) },
      { name: 'Flat aqua window glass', color: rgb([103, 185, 186]) },
      { name: 'Window frame', color: rgb(variantB ? [243, 221, 180] : [250, 240, 210]) },
      { name: 'Deep window shadow', color: rgb([46, 73, 78]) },
      { name: 'Saturated entrance door', color: rgb(look.door) },
      { name: 'Full-width colored canopy', color: rgb(look.canopy) },
      { name: 'Painted accents', color: rgb(look.accent) },
      { name: 'Korean hall signs', texture: 2 },
      { name: 'Interior display color', color: rgb(variantB ? [227, 174, 115] : [184, 95, 68]) },
      { name: 'Planter foliage', color: rgb(variantB ? [89, 151, 101] : [89, 141, 82]) },
      { name: 'Brushed warm metal', color: rgb([201, 164, 91]) },
      { name: 'Display and poster shapes', color: rgb(variantB ? [245, 194, 116] : [151, 190, 177]) },
      { name: 'Painted rooftop lantern', color: rgb(look.tower ?? (variantB ? [211, 139, 137] : [197, 137, 112])) },
      { name: 'Korean entrance number', texture: 3 },
    ],
    textures: [
      await plasterTexture(look.wall, { seed: type === '02' ? 174 : 203, size: 256 }),
      await roofTexture(look.roof, { rows: 11, seed: variantB ? 178 : 172, size: 256 }),
      await labelTexture([
        { text: theme.title, size: type === '02' ? 30 : 42, color: variantB ? '#34505e' : '#4b4937' },
        { text: look.subtitle, size: 24, color: variantB ? '#a24f48' : '#387269' },
      ], { width: 440, height: 150, paper: look.sign, border: variantB ? '#c78665' : '#b5a36f', out: [320, 112] }),
      await labelTexture([{ text: '예술 12-3', size: 42, color: '#f0d791' }], { width: 320, height: 120, paper: '#315b66', border: '#c7a55c', radius: 8, out: [160, 60] }),
    ],
  };
}
