// PRP042: original open-front study booths and 3/5/4-tier indoor seating.
// All variants retain the catalog envelope; +z is the entrance / lowest tier.
import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, paintTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const M = { paint: 0, wood: 1, fabric: 2, metal: 3, rubber: 4, ivory: 5, atlas: 6, navy: 7, trim: 8, paper: 9, brass: 10 };
const fine = { seg: 1, res: 4, uv: 0.4 };
const soft = (m, x, y, z, w, h, d, r = 0.005, opts = {}) => roundedBox(m, x, y, z, w, h, d, r, { ...fine, ...opts });
const plain = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.5 });

function sticker(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  const col = tile % 4, row = Math.floor(tile / 4);
  // A two-pixel inset prevents atlas neighbours bleeding through the mipmaps.
  p.uvs = p.uvs.map((v, i) => (i % 2 ? (row * 64 + 2 + v * 60) / 512 : (col * 128 + 2 + v * 124) / 512));
  return p;
}

function line(m, x, y, z, w, h, facing = '+z') {
  return decal(m, x, y, z, w, h, facing);
}

function screw(x, y, z, facing = '+z', size = 0.018) {
  sticker(7, x, y, z, size, size, facing);
}

function atlasSvg() {
  const text = (s, y, size = 22, color = C.navy) => `<text x="64" y="${y}" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" text-anchor="middle" fill="${color}">${s}</text>`;
  const card = (a, b) => `<rect x="4" y="4" width="120" height="56" rx="7" fill="${C.ivory}" stroke="${C.brass}" stroke-width="2"/>${text(a, 30, 23)}${text(b, 49, 11)}`;
  const art = [
    card('집중 공간', '나의 작은 서재'),
    card('조용히', '책과 함께'),
    card('함께 관람', '차례차례 앉아요'),
    card('천천히', '안전하게'),
    `<rect width="128" height="64" fill="${C.ivory}"/>${text('오늘의 생각', 17, 12)}<path d="M14 28H114M14 38H114M14 48H94" stroke="${C.sky}" stroke-width="2"/><path d="M8 5V59" stroke="${C.blush}"/>`,
    `<rect width="128" height="64" rx="5" fill="${C.peach}"/><rect x="6" y="4" width="4" height="56" fill="${C.clay}"/>${text('작은 이야기', 27, 19)}<path d="M51 50Q65 30 78 46Q64 60 51 50ZM64 51V39" fill="${C.sage}" stroke="${C.teal}" stroke-width="2"/>`,
    `<rect width="128" height="64" rx="8" fill="${C.ivory}"/><circle cx="30" cy="28" r="15" fill="${C.sand}"/><circle cx="25" cy="28" r="2.5" fill="${C.charcoal}"/><circle cx="35" cy="28" r="2.5" fill="${C.charcoal}"/><rect x="70" y="15" width="31" height="10" rx="3" fill="${C.navy}"/><rect x="70" y="34" width="31" height="7" rx="3" fill="${C.navy}"/>${text('USB', 58, 10)}`,
    `<rect width="128" height="64" fill="${hex(WOODS.oak.base)}"/><ellipse cx="64" cy="32" rx="46" ry="23" fill="${C.steel}" stroke="${C.warmGrey}" stroke-width="3"/><path d="M38 32H90M64 19V45" stroke="${C.charcoal}" stroke-width="4"/>`,
    ...['01', '02', '03', '04'].map(s => `<rect x="2" y="2" width="124" height="60" rx="12" fill="${C.ivory}" stroke="${C.brass}" stroke-width="3"/>${text(s, 47, 43)}`),
    `<rect width="128" height="64" fill="${C.butter}"/>${text('쉿!', 44, 38)}`,
    `<rect width="128" height="64" fill="${C.peach}"/>${text('독서', 43, 32)}`,
    `<rect width="128" height="64" fill="${C.mint}"/>${text('생각', 43, 32)}`,
    `<rect width="128" height="64" fill="${C.ivory}"/><path d="M19 43V22L48 15V36M48 19L85 13V34" fill="none" stroke="${C.navy}" stroke-width="5"/><ellipse cx="12" cy="44" rx="10" ry="7" fill="${C.navy}"/><ellipse cx="41" cy="37" rx="10" ry="7" fill="${C.navy}"/><ellipse cx="78" cy="35" rx="10" ry="7" fill="${C.navy}"/>`,
    card('TG · 194', '흡음 패널 · 실내 전용'),
    card('TG · 197', '실내 관람석 · 모서리 보호'),
    card('한 칸씩', '나란히 앉아요'),
    `<rect width="128" height="64" fill="${C.ivory}"/><path d="M12 12H116M12 22H116M12 32H116M12 42H116M12 52H116" stroke="${C.warmGrey}" stroke-width="4"/>`,
    `<rect width="128" height="64" fill="${C.ivory}"/>${text('이야기', 42, 32)}<path d="M8 8V56M120 8V56" stroke="${C.brass}" stroke-width="4"/>`,
    `<rect width="128" height="64" fill="${C.ivory}"/><path d="M0 9H128M0 18H128M0 27H128M0 36H128M0 45H128M0 54H128" stroke="${C.sand}"/>`,
    card('정리해요', '다음 친구를 위해'),
    `<rect width="128" height="64" fill="${C.ivory}"/><circle cx="43" cy="32" r="20" fill="${C.sand}"/><circle cx="36" cy="32" r="3" fill="${C.navy}"/><circle cx="50" cy="32" r="3" fill="${C.navy}"/><rect x="82" y="17" width="24" height="8" rx="3" fill="${C.navy}"/><rect x="82" y="37" width="24" height="8" rx="3" fill="${C.navy}"/>`,
    `<rect width="128" height="64" fill="${C.ivory}"/><ellipse cx="64" cy="32" rx="54" ry="27" fill="${C.butter}" stroke="${C.navy}" stroke-width="3"/><path d="M64 10V32L96 40" stroke="${C.navy}" stroke-width="4" fill="none"/>`,
    ...['A', 'B', 'C', 'D', 'E'].map(s => `<rect width="128" height="64" fill="${C.ivory}"/>${text(s, 48, 44)}`),
    card('집중 중', '잠시 기다려 주세요'),
    card('읽고, 생각하고', '작은 발견을 모아요'),
  ];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C.ivory}"/>${art.map((a, i) => `<g transform="translate(${i % 4 * 128},${Math.floor(i / 4) * 64})">${a}</g>`).join('')}</svg>`;
}

function notebook(x, y, z, open) {
  soft(M.trim, x, y + 0.009, z, 0.235, 0.018, 0.16, 0.006);
  sticker(open ? 4 : 5, x, y + 0.0186, z, 0.222, 0.146, 'up');
  sticker(21, x, y + 0.009, z + 0.0805, 0.207, 0.009, '+z');
  if (open) for (let i = 0; i < 5; i++) line(M.metal, x - 0.099, y + 0.019, z - 0.055 + i * 0.025, 0.008, 0.003, 'up');
}

function booth(row, variant) {
  const { w: W, d: D, h: H } = row;
  const wall = 0.052, roof = 0.036, front = D / 2, back = -D / 2;
  const innerBack = back + wall + 0.002;
  // Three full-height panels, a pale wooden roof, and the original low desk.
  for (const s of [-1, 1]) soft(M.paint, s * (W / 2 - wall / 2 - 0.001), (H - roof) / 2, 0, wall, H - roof, D - 0.004, 0.009, { res: 0.5 });
  soft(M.paint, 0, (H - roof) / 2, back + wall / 2 + 0.002, W - wall * 2, H - roof, wall, 0.009, { res: 0.45 });
  soft(M.wood, 0, H - roof / 2, 0, W, roof, D, 0.011, { seg: 2, res: 0.4, uv: 1.1 });
  // Front edge binding and small glides protect the fabric shell.
  for (const s of [-1, 1]) {
    soft(M.trim, s * (W / 2 - wall / 2 - 0.001), (H - roof) / 2, front - 0.008, wall - 0.011, H - roof - 0.012, 0.014, 0.005, { res: 0.8 });
    for (const z of [back + 0.065, front - 0.065]) plain(M.rubber, s * (W / 2 - wall / 2), 0.006, z, wall - 0.005, 0.012, 0.065);
    for (const y of [0.16, 1.99]) screw(s * (W / 2 - wall / 2 - 0.001), y, front - 0.0004, '+z', 0.014);
  }
  // Inset acoustic felt keeps the original enclosure, with a split in variant 002.
  const linerW = W - wall * 2 - 0.045, linerH = 1.23, linerY = 1.375;
  const splits = variant === 2 ? 2 : 1;
  for (let i = 0; i < splits; i++) {
    const pw = linerW / splits - (splits > 1 ? 0.007 : 0);
    soft(M.fabric, (i - (splits - 1) / 2) * linerW / splits, linerY, innerBack + 0.011, pw, linerH, 0.022, 0.009, { res: 0.4, uv: 0.42 });
  }
  for (const s of [-1, 1]) soft(M.fabric, s * (W / 2 - wall - 0.006), linerY, -0.025, 0.012, linerH, D - 0.17, 0.005, { res: 0.5, uv: 0.42 });
  // Tailored perimeter seams and a readable central sign leave the original note count intact.
  for (const s of [-1, 1]) line(M.trim, s * (linerW / 2 - 0.014), linerY, innerBack + 0.0227, 0.0025, linerH - 0.04);
  for (const y of [linerY - linerH / 2 + 0.015, linerY + linerH / 2 - 0.015]) line(M.trim, 0, y, innerBack + 0.0227, linerW - 0.04, 0.0025);
  sticker(0, 0, 1.49, innerBack + 0.023, 0.33, 0.125);
  sticker(24, -W * 0.27, 1.23, innerBack + 0.023, 0.10, 0.10);
  sticker(30, W / 2 - 0.0004, 1.38, front - 0.17, 0.17, 0.082, '+x');
  const notes = variant === 1 ? 3 : variant === 2 ? 2 : 1;
  for (let i = 0; i < notes; i++) {
    const nx = (i - (notes - 1) / 2) * 0.151;
    sticker(12 + i, nx, 1.765, innerBack + 0.0231, 0.106, 0.102);
    line(M.brass, nx, 1.813, innerBack + 0.0238, 0.029, 0.009);
  }
  // Under-roof task light and front name badge.
  soft(M.metal, 0, H - roof - 0.014, -0.035, W * 0.55, 0.025, 0.043, 0.007);
  plain(M.ivory, 0, H - roof - 0.027, -0.035, W * 0.49, 0.002, 0.031);
  const deskW = W - 0.15, deskD = D * 0.70, deskY = 0.71, deskZ = 0.003;
  soft(M.wood, 0, deskY - 0.02, deskZ, deskW, 0.04, deskD, 0.013, { seg: 2, res: 0.35, uv: 1.1 });
  line(M.trim, 0, deskY - 0.011, deskZ + deskD / 2 + 0.0006, deskW - 0.035, 0.007);
  const lx = deskW / 2 - 0.028, lz = deskD / 2 - 0.029;
  if (variant === 1) {
    // The modular original uses slab supports rather than four tube legs.
    for (const s of [-1, 1]) {
      soft(M.metal, s * lx, 0.34, deskZ, 0.032, 0.66, deskD - 0.03, 0.006, { res: 0.5 });
      plain(M.rubber, s * lx, 0.008, deskZ, 0.035, 0.016, deskD - 0.045);
    }
  } else {
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      soft(M.metal, sx * lx, 0.34, deskZ + sz * lz, 0.026, 0.66, 0.026, 0.005, { res: 0.8 });
      plain(M.rubber, sx * lx, 0.009, deskZ + sz * lz, 0.033, 0.018, 0.033);
    }
    if (variant === 2) for (const s of [-1, 1]) soft(M.metal, s * lx, 0.15, deskZ, 0.026, 0.026, lz * 2, 0.004);
    soft(M.metal, 0, 0.27, deskZ - lz, lx * 2, 0.026, 0.025, 0.005);
  }
  soft(M.metal, 0, 0.642, deskZ - lz, lx * 2, 0.05, 0.025, 0.005);
  for (const s of [-1, 1]) {
    soft(M.metal, s * lx, 0.642, deskZ, 0.025, 0.05, lz * 2, 0.005);
    screw(s * lx, 0.649, deskZ + lz + 0.014, '+z', 0.013);
  }
  // Cable route, grommet, and socket plate; these sit within the shell envelope.
  cylinder(M.navy, deskW * 0.32, deskY + 0.002, -deskD * 0.30, 0.032, 0.004, { seg: 12, res: 1 });
  line(M.metal, deskW * 0.32, deskY + 0.0042, -deskD * 0.30, 0.042, 0.006, 'up');
  soft(M.ivory, -deskW * 0.20, 1.06, innerBack + 0.037, 0.18, 0.075, 0.026, 0.008);
  sticker(6, -deskW * 0.20, 1.06, innerBack + 0.0506, 0.167, 0.063);
  soft(M.metal, deskW * 0.25, 0.608, -deskD * 0.29, 0.25, 0.026, 0.07, 0.005);
  // A little writing kit, and a bag hook on the inner left side.
  notebook(-deskW * 0.13, deskY, deskD * 0.07, variant !== 1);
  // A small open pencil cup rests on the top; its dark interior is fully opaque.
  const cupX = -deskW * 0.34, cupZ = -deskD * 0.28, cupH = 0.085;
  cylinder(M.trim, cupX, deskY + cupH / 2, cupZ, 0.032, cupH, { seg: 12, bevel: 0.003, caps: false, res: 1, uv: 0.4 });
  cylinder(M.navy, cupX, deskY + cupH - 0.007, cupZ, 0.029, 0.001, { seg: 12, res: 1 });
  for (const s of [-1, 1]) {
    const pen = cylinder(s < 0 ? M.brass : M.ivory, cupX + s * 0.010, deskY + 0.091, cupZ, 0.003, 0.135, { seg: 6, res: 1 });
    transform(pen, { rotZ: s * 6, about: [cupX + s * 0.010, deskY + 0.04, cupZ] });
  }
  const pencil = cylinder(M.trim, deskW * 0.14, deskY + 0.006, deskD * 0.12, 0.0048, 0.17, { axis: 'z', seg: 6, res: 1 });
  transform(pencil, { rotY: -15, about: [deskW * 0.14, deskY + 0.006, deskD * 0.12] });
  plain(M.navy, deskW * 0.14 - 0.022, deskY + 0.005, deskD * 0.12 + 0.080, 0.004, 0.006, 0.012);
  const hx = -W / 2 + wall + 0.03, hz = front - 0.14;
  plain(M.metal, hx - 0.015, 0.94, hz, 0.03, 0.07, 0.035);
  soft(M.metal, hx + 0.009, 0.916, hz, 0.06, 0.014, 0.028, 0.005);
  soft(M.trim, hx + 0.035, 0.932, hz, 0.014, 0.04, 0.03, 0.005);
  sticker(16, 0, 0.19, back + 0.0012, 0.19, 0.080, '-z');
  sticker(19, 0, H - 0.18, back + 0.0012, 0.30, 0.042, '-z');
  for (const s of [-1, 1]) line(M.navy, s * (W / 2 - wall - 0.018), 1.38, back + 0.0012, 0.002, 1.12, '-z');
}

function bleachers(row, variant) {
  const { w: W, d: D, h: H } = row;
  const count = variant === 1 ? 5 : variant === 2 ? 4 : 3;
  const rise = (H - 0.028) / count, tread = D / count, cushion = 0.028, padH = cushion - 0.0016;
  const seatW = W - 0.026;
  for (let i = 0; i < count; i++) {
    const z = D / 2 - (i + 0.5) * tread, top = (i + 1) * rise;
    // Individual adjoining timber modules preserve the original solid stair sides.
    soft(M.wood, 0, top / 2, z, W - 0.004, top, tread - 0.003, 0.006, { res: 0.60, uv: 1.15 });
    soft(M.fabric, 0, top + padH / 2, z - 0.002, seatW, padH, tread - 0.016, 0.011, { seg: 2, res: 0.55, uv: 0.48 });
    // Sewn front welt and a short run of visible stitches at each seat division.
    const padFront = z + (tread - 0.016) / 2 - 0.002;
    soft(M.trim, 0, top + cushion - 0.003, padFront, seatW - 0.015, 0.006, 0.005, 0.002);
    for (const sx of [-1, 1]) soft(M.trim, sx * (seatW / 2 - 0.006), top + cushion - 0.003, z - 0.002, 0.005, 0.006, tread - 0.04, 0.002);
    // The tops remain one cushion, with believable sewn divisions for three seats.
    for (const sx of [-1, 1]) {
      line(M.trim, sx * seatW / 6, top + padH + 0.0006, z - 0.002, 0.0022, tread - 0.047, 'up');
      for (let k = 0; k < 5; k++) line(M.ivory, sx * seatW / 6 + 0.007, top + padH + 0.0008, z - 0.045 + k * 0.018, 0.002, 0.008, 'up');
    }
    for (let seat = 0; seat < 3; seat++) for (let k = 0; k < 5; k++) {
      line(M.ivory, (seat - 1) * seatW / 3 + (k - 2) * 0.024, top + padH + 0.0007, padFront - 0.017, 0.010, 0.0018, 'up');
    }
    // Recessed toe strip, row letter, seat tags, and four visible assembly heads.
    const riserZ = z + tread / 2 - 0.0008;
    line(M.navy, 0, top - 0.028, riserZ, W - 0.045, 0.011);
    sticker(25 + i, -W / 2 + 0.105, top - rise * 0.51, riserZ + 0.0001, 0.065, 0.054);
    for (let seat = 0; seat < 3; seat++) sticker(8 + seat, (seat - 1) * seatW / 3, top + padH + 0.0007, z + tread * 0.29, 0.065, 0.038, 'up');
    for (const sx of [-1, 1]) for (const y of [top - 0.055, top - rise + 0.052]) screw(sx * (W / 2 - 0.045), y, riserZ + 0.0001, '+z', 0.017);
  }
  // Wood plugs, inset seams and lifting grips on the end cheeks.
  for (const s of [-1, 1]) {
    const facing = s > 0 ? '+x' : '-x';
    for (let i = 0; i < count; i++) {
      const z = D / 2 - (i + 0.5) * tread, top = (i + 1) * rise;
      for (const y of [0.065, top - 0.052]) screw(s * (W / 2 - 0.0010), y, z, facing, 0.020);
    }
    const gripZ = -D / 2 + tread * 0.47, gripY = H * 0.48;
    line(M.navy, s * (W / 2 - 0.0010), gripY, gripZ, 0.17, 0.047, facing);
    cylinder(M.metal, s * (W / 2 - 0.0032), gripY - 0.011, gripZ, 0.003, 0.12, { axis: 'z', seg: 8, res: 1 });
    for (const dz of [-0.071, 0.071]) screw(s * (W / 2 - 0.0007), gripY, gripZ + dz, facing, 0.015);
    if (variant === 2) for (let i = 0; i < count; i++) {
      const zz = D / 2 - i * tread - 0.045;
      line(M.metal, s * (W / 2 - 0.0008), 0.055, zz, 0.055, 0.013, facing);
      line(M.metal, s * (W / 2 - 0.0008), 0.075, zz + 0.021, 0.013, 0.047, facing);
    }
    for (const z of [D / 2 - 0.06, -D / 2 + 0.06]) plain(M.rubber, s * (W / 2 - 0.07), 0.008, z, 0.14, 0.016, 0.12);
  }
  sticker(2, 0, rise * 0.45, D / 2 - 0.0005, 0.29, 0.105);
  sticker(3, W / 2 - 0.32, rise * 0.45, D / 2 - 0.0005, 0.16, 0.075);
  sticker(17, 0, 0.17, -D / 2 + 0.0006, 0.22, 0.085, '-z');
  // Rear cabinet joinery and a darker base band keep the back finished too.
  line(M.navy, 0, 0.032, -D / 2 + 0.0008, W - 0.035, 0.018, '-z');
  for (const x of [-W / 6, W / 6]) line(M.trim, x, (H - cushion) / 2, -D / 2 + 0.0008, 0.003, H - cushion - 0.07, '-z');
  for (const sx of [-1, 1]) for (const y of [0.07, H - 0.085]) screw(sx * (W / 2 - 0.05), y, -D / 2 + 0.0006, '-z', 0.019);
}

export default async function make(row) {
  const variant = row.short.includes('-003-') ? 1 : row.short.includes('-002-') ? 2 : 0;
  const color = [P.sky, P.blush, P.sage][variant];
  const boothModel = row.short.includes('focus-booth');
  const textures = [
    await paintTexture(color, { seed: 420, size: 128, chips: 0.996, under: P.cream }),
    await woodTexture(boothModel ? 'birch' : 'oak', { seed: 42, size: 256 }),
    await fabricTexture(color, { seed: 421, size: 128 }),
    await metalTexture(P.teal, { seed: 422, size: 64 }),
    await drawing(atlasSvg(), 512, 512),
  ];
  const materials = [
    { name: 'Saturated matte shell', texture: 0, color: rgb(color) },
    { name: boothModel ? 'Birch worktop and roof' : 'Oak stair carcass', texture: 1, ...(boothModel ? {} : { color: rgb(WOODS.oak.base) }) },
    { name: 'Woven acoustic felt / cushion', texture: 2, color: rgb(color) },
    { name: 'Powder coated teal fittings', texture: 3 },
    { name: 'Soft rubber glides', color: rgb(P.charcoal) },
    { name: 'Ivory stitch and diffuser', color: rgb(P.ivory) },
    { name: 'Shared Korean details atlas', texture: 4 },
    { name: 'Recesses and shadow lines', color: rgb(P.navy) },
    { name: 'Piping and protective binding', color: rgb(color) },
    { name: 'Stationery paper', color: rgb(P.cream) },
    { name: 'Brass tape tabs', color: rgb(P.brass) },
  ];
  if (boothModel) booth(row, variant); else bleachers(row, variant);
  return { materials, textures, bake: { rays: 40, far: boothModel ? 0.24 : 0.17, strength: 0.40 } };
}
