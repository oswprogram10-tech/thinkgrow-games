// A small Korean intercity terminal: preserve the original hall, shallow gable,
// full-width front shelter and the canopy returning along the left side.
import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((n) => n / 255), 1];
const ink = (c) => `rgb(${c.join(',')})`;
const CELLS = {
  timetable: [0, 0, 112, 152], waiting: [112, 0, 144, 76], ticket: [112, 76, 144, 76],
  number: [0, 152, 64, 40], entry: [64, 152, 96, 40], exit: [160, 152, 96, 40],
  bay1: [0, 192, 64, 64], bay2: [64, 192, 64, 64], fan: [128, 192, 64, 64], clock: [192, 192, 64, 64],
};

function patch(material, cell, x, y, z, w, h, face = '+z') {
  const part = decal(material, x, y, z, w, h, face);
  const [u, v, sw, sh] = CELLS[cell];
  part.uvs = [u / 256, (v + sh) / 256, (u + sw) / 256, (v + sh) / 256,
    (u + sw) / 256, v / 256, u / 256, v / 256];
  return part;
}

function signDrawing() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="96">
    <rect width="512" height="96" rx="9" fill="${c.teal}"/>
    <rect x="4" y="4" width="504" height="88" rx="7" fill="${c.navy}" stroke="${c.cream}" stroke-width="2"/>
    <rect x="20" y="19" width="51" height="55" rx="10" fill="${c.cream}"/>
    <rect x="26" y="27" width="39" height="24" rx="4" fill="${c.teal}"/>
    <path d="M45 27v24" stroke="${c.cream}" stroke-width="3"/>
    <circle cx="31" cy="62" r="4" fill="${c.butter}"/><circle cx="60" cy="62" r="4" fill="${c.butter}"/>
    <path d="M27 74v5m37-5v5" stroke="${c.charcoal}" stroke-width="7"/>
    <text x="287" y="58" font-family="WenQuanYi Zen Hei" font-size="49" font-weight="bold" text-anchor="middle" fill="${c.ivory}">시외버스터미널</text>
    <text x="290" y="80" font-family="sans-serif" font-size="11" letter-spacing="3.1" text-anchor="middle" fill="${c.mint}">INTERCITY BUS TERMINAL</text>
  </svg>`;
}

function detailDrawing() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
  const text = (x, y, s, label, color = c.navy) => `<text x="${x}" y="${y}" font-size="${s}" text-anchor="middle" fill="${color}">${label}</text>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">
    <rect width="256" height="256" fill="${c.ivory}"/>
    <rect x="2" y="2" width="108" height="148" rx="5" fill="${c.cream}" stroke="${c.teal}" stroke-width="3"/>
    <rect x="5" y="5" width="102" height="28" rx="3" fill="${c.navy}"/>
    ${text(56, 25, 19, '운행 시간', c.ivory)}
    ${text(56, 47, 10, '행선지       출발')}`;
  [['서울', '08:30'], ['대전', '09:10'], ['전주', '10:20'], ['부산', '11:00']].forEach(([city, time], i) => {
    const y = 66 + i * 20;
    svg += `<path d="M10 ${y + 6}h92" stroke="${c.sand}" stroke-width="1"/>${text(29, y, 14, city)}${text(79, y, 14, time)}`;
  });
  svg += `${text(56, 145, 9, '매표 · 안내  06:00–22:00')}`;
  for (const [name, ticket] of [['waiting', false], ['ticket', true]]) {
    const [x, y, w, h] = CELLS[name];
    svg += `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="${c.sky}"/>
      <rect x="5" y="15" width="134" height="56" fill="${c.cream}"/>
      <rect x="5" y="58" width="134" height="13" fill="${c.sand}"/>
      <path d="M6 15h132M10 18v34m124-34v34" stroke="${c.ivory}" stroke-width="5"/>
      <rect x="53" y="20" width="39" height="15" rx="2" fill="${c.teal}"/>${text(72, 31, 10, ticket ? '매표소' : '대합실', c.ivory)}`;
    if (ticket) {
      svg += `<rect x="22" y="48" width="100" height="14" fill="${c.clay}"/>
        <rect x="28" y="32" width="24" height="17" rx="2" fill="${c.navy}"/>
        <rect x="32" y="35" width="16" height="10" fill="${c.mint}"/>
        <path d="M66 38v14m22-14v14m22-14v14" stroke="${c.ivory}" stroke-width="2"/>
        <rect x="68" y="40" width="15" height="11" fill="${c.butter}"/>
        <rect x="93" y="39" width="20" height="12" fill="${c.peach}"/>`;
    } else {
      for (const sx of [24, 55, 86, 117]) svg += `<rect x="${sx - 9}" y="42" width="19" height="16" rx="4" fill="${c.teal}"/>
        <rect x="${sx - 10}" y="56" width="21" height="5" rx="2" fill="${c.navy}"/>
        <path d="M${sx - 6} 61v7m12-7v7" stroke="${c.charcoal}" stroke-width="2"/>`;
    }
    svg += `<path d="M11 7l31 0-24 60H7zM93 6h9L77 70h-9z" fill="${c.ivory}" opacity=".23"/></g>`;
  }
  for (const [key, label] of [['number', '24-1'], ['entry', '들어오세요'], ['exit', '직원 출입']]) {
    const [x, y, w, h] = CELLS[key];
    svg += `<rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="4" fill="${c.navy}"/>${text(x + w / 2, y + 26, key === 'number' ? 23 : 16, label, c.ivory)}`;
  }
  for (const [key, label] of [['bay1', '01'], ['bay2', '02']]) {
    const [x, y] = CELLS[key];
    svg += `<rect x="${x + 2}" y="${y + 2}" width="60" height="60" rx="5" fill="${c.teal}" stroke="${c.ivory}" stroke-width="2"/>
      ${text(x + 32, y + 18, 11, '승차장', c.ivory)}${text(x + 32, y + 52, 37, label, c.ivory)}`;
  }
  svg += `<g transform="translate(128 192)"><rect width="64" height="64" fill="${c.steel}"/>
    <circle cx="32" cy="32" r="25" fill="${c.warmGrey}" stroke="${c.ivory}" stroke-width="3"/>
    <path d="M32 30C4 6 29 3 32 30M34 32C62 8 64 36 34 32M32 34C57 62 25 62 32 34M30 32C5 57 1 27 30 32" fill="${c.navy}"/>
    <g stroke="${c.steel}" stroke-width="1.5"><path d="M8 17h48M6 25h52M6 33h52M8 41h48M12 49h40"/></g><circle cx="32" cy="32" r="4" fill="${c.cream}"/></g>
    <g transform="translate(192 192)"><rect width="64" height="64" fill="${c.cream}"/><circle cx="32" cy="32" r="29" fill="${c.ivory}" stroke="${c.navy}" stroke-width="3"/>`;
  for (let i = 0; i < 12; i++) svg += `<path d="M32 7v4" stroke="${c.navy}" stroke-width="2" transform="rotate(${i * 30} 32 32)"/>`;
  svg += `<path d="M32 16v17l12 7" fill="none" stroke="${c.navy}" stroke-width="3" stroke-linecap="round"/><circle cx="32" cy="32" r="2.5" fill="${c.clay}"/></g></g></svg>`;
  return svg;
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const materials = [], textures = [];
  const color = (name, c) => materials.push({ name, color: rgb(c) }) - 1;
  const tex = async (name, texture) => {
    textures.push(await texture);
    return materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  const wall = await tex('Warm cream render', plasterTexture(P.cream, { size: 256, seed: 191 }));
  const roof = await tex('Muted slate shingles', roofTexture(P.navy, { size: 256, rows: 8, seed: 103 }));
  const brick = await tex('Sand brick plinth', brickTexture(P.sand, { size: 128, rows: 8, mortar: P.cream }));
  const glass = await tex('Opaque blue reflected glazing', glassTexture({ size: 128, tint: P.sky, curtain: P.ivory }));
  const sign = await tex('Terminal Korean name', drawing(signDrawing(), 512, 96));
  const detail = await tex('Timetable rooms and small labels', drawing(detailDrawing(), 256, 256));
  const sage = color('Sage shelter roof', P.sage), teal = color('Teal painted joinery', P.teal);
  const cream = color('Ivory frames and sills', P.ivory), navy = color('Dark blue trim', P.navy);
  const steel = color('Matte steel', P.steel), dark = color('Rubber and dark recesses', P.charcoal);
  const paving = color('Warm concrete paving', P.warmGrey), sand = color('Pale paving edges', P.sand);
  const oak = color('Oak bench slats', WOODS.oak.base), clay = color('Terracotta planters', P.clay);
  const leaf = color('Sage foliage', P.sage), mint = color('Mint foliage and bin', P.mint);
  const butter = color('Warm doorway light', P.butter), peach = color('Soft peach flowers', P.peach);
  const soft = { seg: 1, res: 20, uv: 1 };
  const cx = row.entrance?.x ?? 0.075, cz = -0.775;
  const hallW = W - 1.15, hallD = D - 2.55, front = cz + hallD / 2, back = cz - hallD / 2;
  const edge = D / 2, porchZ = (front + edge) / 2, porchD = edge - front;

  // The original offset hall and two joined shelter roofs determine the footprint.
  box(paving, cx, 0.085, cz, hallW + 0.15, 0.17, hallD + 0.15);
  box(wall, cx, 1.65, cz, hallW, 2.96, hallD, { uv: 2, res: 1.15 });
  box(brick, cx, 0.38, cz, hallW + 0.025, 0.42, hallD + 0.025, { uv: 1.45 });
  box(sand, cx, 0.605, cz, hallW + 0.065, 0.05, hallD + 0.065);
  box(sand, cx, 0.055, porchZ, W - 0.15, 0.11, porchD);
  const sideX = -W / 2 + 0.55;
  box(sand, sideX, 0.055, -0.775, 1.1, 0.11, D - 1.55);

  prism(roof, wall, cx, 3.03, cz, W - 0.65, D - 2.05, H - 3.097,
    { ridge: 'x', slab: 0.10, uv: 2, res: 1.8 });
  roundedBox(navy, cx, H - 0.04, cz, W - 0.64, 0.08, 0.16, 0.025, soft);
  for (const z of [cz - (D - 2.05) / 2, cz + (D - 2.05) / 2]) {
    box(teal, cx, 3.045, z, W - 0.61, 0.115, 0.13);
  }
  roundedBox(sage, cx, 2.565, porchZ - 0.07, W - 0.15, 0.15, porchD - 0.14, 0.035, soft);
  roundedBox(sage, sideX, 2.565, -0.775, 1.1, 0.15, D - 1.55, 0.035, soft);
  box(teal, cx, 2.48, edge - 0.195, W - 0.15, 0.12, 0.10);
  box(teal, -W / 2 + 0.055, 2.48, -0.775, 0.10, 0.12, D - 1.55);
  for (const x of [cx - (W - 0.35) / 2, cx + (W - 0.35) / 2, cx - 1.02, cx + 1.02]) {
    box(paving, x, 0.17, edge - 0.16, 0.20, 0.12, 0.23);
    box(oak, x, 1.34, edge - 0.16, 0.11, 2.28, 0.11);
    box(teal, x, 2.40, edge - 0.16, 0.19, 0.14, 0.17);
  }
  for (const z of [-3.35, 1.95]) {
    box(paving, -W / 2 + 0.15, 0.17, z, 0.23, 0.12, 0.23);
    box(oak, -W / 2 + 0.15, 1.34, z, 0.11, 2.28, 0.11);
  }

  // Model a facade piece in a +z frame, then rotate it onto the other walls.
  function onFace(x, y, z, facing, create) {
    const start = allParts().length;
    create();
    const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
    for (const part of allParts().slice(start)) transform(part, { rotY, move: [x, y, z] });
  }
  function window(x, y, z, w, h, facing, room = 'waiting') {
    onFace(x, y, z, facing, () => {
      box(teal, 0, 0, 0.025, w + 0.10, h + 0.10, 0.085);
      decal(glass, 0, 0, 0.071, w, h, '+z');
      patch(detail, room, 0, -0.09, 0.074, w - 0.10, h * 0.65);
      for (const x of [-w / 2, 0, w / 2]) box(cream, x, 0, 0.089, 0.045, h + 0.035, 0.065);
      for (const y of [-h / 2, h / 2, h * 0.25]) box(cream, 0, y, 0.09, w + 0.055, 0.045, 0.065);
      box(sand, 0, -h / 2 - 0.065, 0.075, w + 0.23, 0.09, 0.24);
      box(teal, 0, h / 2 + 0.085, 0.065, w + 0.20, 0.10, 0.15);
    });
  }
  for (const side of [-1, 1]) {
    onFace(cx + side * (W - 0.65) / 2, 3.36, cz, side > 0 ? '+x' : '-x', () => {
      box(navy, 0, 0, 0.025, 0.92, 0.32, 0.045);
      for (let i = 0; i < 4; i++) box(cream, 0, -0.105 + i * 0.07, 0.06, 0.84, 0.032, 0.045);
    });
  }
  for (const [i, x] of [-3.32, -1.622, 1.772, 3.47].entries()) {
    window(x, 1.48, front + 0.01, 1.22, 1.38, '+z', i < 2 ? 'ticket' : 'waiting');
  }
  for (const x of [-2.90, -0.65, 3.10]) window(x, 1.75, back - 0.01, 1.46, 1.15, '-z');
  for (const side of [-1, 1]) for (const z of [-1.85, 0.30]) {
    window(cx + side * hallW / 2, 1.65, z, 1.35, 1.25, side > 0 ? '+x' : '-x');
  }

  // A sheltered glazed foyer reaches the catalog's +z approach. The approach
  // itself is 0.15 m outside the footprint, so keep all geometry inside edge.
  const doorZ = edge - 0.115, foyerMid = (front + doorZ) / 2, foyerDepth = doorZ - front;
  box(paving, cx, 0.14, foyerMid, 1.76, 0.06, foyerDepth);
  for (const sx of [-1, 1]) {
    const x = cx + sx * 0.84;
    box(teal, x, 1.29, foyerMid, 0.065, 2.24, foyerDepth);
    decal(glass, x + sx * 0.037, 1.31, foyerMid, foyerDepth - 0.10, 1.96, sx > 0 ? '+x' : '-x');
    for (const y of [0.29, 1.21, 2.31]) box(cream, x + sx * 0.043, y, foyerMid, 0.045, 0.055, foyerDepth);
    for (const z of [front + 0.05, foyerMid, doorZ - 0.035]) box(cream, x + sx * 0.043, 1.31, z, 0.045, 2.04, 0.045);
  }
  roundedBox(teal, cx, 1.29, doorZ, 1.76, 2.24, 0.11, 0.025, soft);
  decal(glass, cx, 1.29, doorZ + 0.057, 1.56, 2.03, '+z');
  for (const x of [cx - 0.79, cx, cx + 0.79]) box(cream, x, 1.29, doorZ + 0.07, 0.055, 2.10, 0.045);
  for (const y of [0.27, 1.18, 2.31]) box(cream, cx, y, doorZ + 0.071, 1.64, 0.055, 0.045);
  for (const x of [cx - 0.13, cx + 0.13]) {
    box(steel, x, 1.25, doorZ + 0.093, 0.028, 0.35, 0.025);
    for (const y of [1.1, 1.4]) box(steel, x, y, doorZ + 0.079, 0.028, 0.025, 0.04);
  }
  box(teal, cx, 0.38, doorZ + 0.076, 1.52, 0.16, 0.018);
  patch(detail, 'entry', cx, 1.81, doorZ + 0.083, 0.74, 0.24);
  box(sand, cx, 0.06, edge - 0.18, 1.98, 0.12, 0.36);
  box(paving, cx, 0.145, edge - 0.145, 1.77, 0.05, 0.29);
  box(butter, cx, 0.173, edge - 0.065, 0.90, 0.006, 0.12);
  for (let i = 0; i < 7; i++) box(sand, cx - 0.36 + i * 0.12, 0.178, edge - 0.065, 0.025, 0.004, 0.09);
  for (const x of [cx - 1.17, cx + 1.17]) {
    box(navy, x, 2.10, front + 0.11, 0.20, 0.29, 0.15);
    roundedBox(butter, x, 2.10, front + 0.205, 0.13, 0.20, 0.06, 0.025, soft);
  }
  box(navy, cx, 2.50, edge - 0.085, 4.84, 0.55, 0.12);
  decal(sign, cx, 2.50, edge - 0.022, 4.70, 0.49, '+z');
  for (const x of [cx - 1.90, cx + 1.90]) box(steel, x, 2.59, edge - 0.16, 0.06, 0.25, 0.25);
  for (const x of [-3.85, 3.85]) {
    box(steel, x, 2.45, edge - 0.12, 0.055, 0.20, 0.18);
    box(teal, x, 2.20, edge - 0.08, 0.47, 0.50, 0.06);
    patch(detail, x < 0 ? 'bay1' : 'bay2', x, 2.20, edge - 0.046, 0.43, 0.46);
  }
  patch(detail, 'number', cx + 1.31, 1.77, front + 0.115, 0.40, 0.24);

  // Timetable, a clock and a pair of comfortable slatted waiting benches.
  box(teal, -2.05, 1.30, edge - 0.24, 0.77, 1.23, 0.11);
  patch(detail, 'timetable', -2.05, 1.30, edge - 0.181, 0.70, 1.16);
  for (const x of [-2.30, -1.80]) box(navy, x, 0.40, edge - 0.24, 0.045, 0.61, 0.075);
  box(paving, -2.05, 0.145, edge - 0.24, 0.87, 0.07, 0.31);
  box(steel, cx + 2.80, 2.58, edge - 0.11, 0.055, 0.20, 0.18);
  cylinder(cream, cx + 2.80, 2.39, edge - 0.070, 0.27, 0.07, { axis: 'z', seg: 12, res: 10 });
  patch(detail, 'clock', cx + 2.80, 2.39, edge - 0.032, 0.48, 0.48);
  function bench(x, z, w) {
    for (const sx of [-1, 1]) {
      box(navy, x + sx * (w / 2 - 0.18), 0.32, z, 0.065, 0.42, 0.44);
      box(navy, x + sx * (w / 2 - 0.18), 0.65, z - 0.18, 0.055, 0.76, 0.055);
    }
    for (let i = 0; i < 4; i++) box(oak, x, 0.56, z - 0.18 + i * 0.115, w, 0.055, 0.095);
    for (let i = 0; i < 3; i++) box(oak, x, 0.76 + i * 0.11, z - 0.20, w, 0.085, 0.045);
    for (const sx of [-1, 1]) box(navy, x + sx * (w / 2 - 0.13), 0.72, z + 0.015, 0.05, 0.04, 0.43);
  }
  bench(-3.45, 2.28, 1.85);
  bench(3.33, 2.24, 1.90);

  // A discreet rear staff entrance and believable services on the rear wall.
  const staffX = 1.46;
  box(teal, staffX, 1.12, back - 0.055, 0.97, 1.91, 0.10);
  box(cream, staffX, 1.12, back - 0.112, 0.83, 1.78, 0.035);
  decal(glass, staffX, 1.65, back - 0.133, 0.57, 0.53, '-z');
  patch(detail, 'exit', staffX, 1.04, back - 0.134, 0.61, 0.24, '-z');
  box(steel, staffX - 0.29, 1.0, back - 0.16, 0.035, 0.22, 0.035);
  box(paving, staffX, 0.085, back - 0.22, 1.17, 0.17, 0.46);
  box(sage, staffX, 2.18, back - 0.22, 1.27, 0.09, 0.45);
  for (const x of [3.48, -3.15]) {
    box(steel, x, 0.83, back - 0.19, 0.82, 0.57, 0.32);
    patch(detail, 'fan', x + 0.10, 0.83, back - 0.354, 0.47, 0.47, '-z');
    for (let i = 0; i < 5; i++) box(cream, x - 0.29, 0.66 + i * 0.07, back - 0.356, 0.13, 0.022, 0.025);
    for (const sx of [-1, 1]) {
      box(navy, x + sx * 0.28, 0.50, back - 0.18, 0.045, 0.08, 0.35);
      box(navy, x + sx * 0.28, 0.59, back - 0.04, 0.045, 0.22, 0.045);
    }
    box(cream, x + 0.48, 1.02, back - 0.055, 0.055, 0.75, 0.055);
  }
  // Roof vents stay below the existing ridge height and penetrate the slope.
  for (const x of [-2.8, 2.7]) {
    cylinder(steel, x, 3.64, -1.78, 0.12, 0.44, { seg: 8, res: 10 });
    cylinder(teal, x, 3.88, -1.78, 0.19, 0.07, { seg: 8, res: 10 });
  }
  for (const x of [cx - hallW / 2 + 0.10, cx + hallW / 2 - 0.10]) {
    cylinder(teal, x, 1.58, back - 0.095, 0.047, 2.84, { seg: 8, res: 10 });
    const gutterZ = cz - (D - 2.05) / 2;
    box(teal, x, 2.995, (gutterZ + back - 0.095) / 2, 0.095, 0.09, Math.abs(gutterZ - back + 0.095) + 0.10);
    for (const y of [0.70, 2.35]) box(steel, x, y, back - 0.10, 0.13, 0.055, 0.12);
    box(teal, x, 0.17, back - 0.16, 0.095, 0.08, 0.20);
  }
  for (const x of [-4.48, 4.63]) {
    cylinder(teal, x, 1.32, edge - 0.18, 0.034, 2.42, { seg: 8, res: 10 });
    box(teal, x, 0.14, edge - 0.17, 0.08, 0.065, 0.18);
  }

  function planter(x, z) {
    cylinder(clay, x, 0.28, z, 0.22, 0.34, { seg: 10, res: 10 });
    cylinder(clay, x, 0.445, z, 0.245, 0.07, { seg: 10, res: 10 });
    cylinder(dark, x, 0.484, z, 0.20, 0.018, { seg: 8, res: 10 });
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4, px = x + Math.cos(a) * 0.11, pz = z + Math.sin(a) * 0.11;
      box(leaf, px, 0.60, pz, 0.035, 0.25, 0.035);
      roundedBox(i % 2 ? mint : leaf, px, 0.72 + i * 0.025, pz, 0.24, 0.23, 0.22, 0.085, soft);
      if (i < 2) roundedBox(peach, px + 0.045, 0.85, pz, 0.105, 0.08, 0.105, 0.035, soft);
    }
  }
  planter(-4.42, 2.99);
  planter(4.41, 3.01);
  for (const [x, m] of [[2.0, mint], [2.45, sage]]) {
    roundedBox(m, x, 0.46, 2.04, 0.35, 0.70, 0.36, 0.04, soft);
    box(teal, x, 0.835, 2.04, 0.38, 0.055, 0.39);
    box(dark, x, 0.70, 2.229, 0.20, 0.09, 0.012);
    box(cream, x, 0.49, 2.226, 0.18, 0.09, 0.012);
  }

  // Paving joints give the shelter a grounded, human scale without more textures.
  for (const x of [-4.25, -3.25, -1.25, 1.25, 2.25, 3.25, 4.25]) {
    box(paving, x, 0.111, porchZ, 0.015, 0.003, porchD - 0.08);
  }
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.48 } };
}
