// C20 corporate headquarters / coworking offices. The tower setbacks, thin frame
// sections, olive canopy, and B's small hipped penthouse follow the source models.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture } from '../../style.mjs';

const linear = (rgb) => [...rgb.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const P = PALETTE;
const GLAZING = [0.346704, 0.624014, 0.55834, 1];
const DOOR_GLASS = [0.1384316, 0.2622507, 0.2269659, 1];
const ORIGINAL_CANOPY = [0.2831487, 0.3662526, 0.1811643, 1];
const ORIGINAL_ROOF = [0.1221388, 0.1778884, 0.2015563, 1];
const SOFT = { seg: 1, res: 10 };

// One identical sign atlas and one identical wood texture are reused by all four
// GLBs. Glazing and the broad render walls deliberately have no noisy textures.
async function signAtlas() {
  const font = 'WenQuanYi Zen Hei, sans-serif';
  const text = (x, y, value, size, fill, anchor = 'middle') =>
    `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="600" fill="${fill}" text-anchor="${anchor}">${value}</text>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${hex(P.ivory)}"/>`;
  const signs = [
    ['기업 본사', '한빛 · HEAD OFFICE', P.navy],
    ['기업 본사', '새봄 · BUSINESS CENTER', P.teal],
    ['공유오피스', '모두의 업무공간 · WORK LOUNGE', P.teal],
    ['공유오피스', '함께 일하는 곳 · COWORK STUDIO', P.navy],
  ];
  signs.forEach(([title, sub, color], i) => {
    const y = i * 72;
    svg += `<rect x="0" y="${y}" width="512" height="72" fill="${hex(color)}"/>`;
    svg += `<path d="M20 ${y + 60}H492" stroke="${hex(P.brass)}" stroke-width="2"/>`;
    svg += text(256, y + 38, title, 33, hex(P.ivory));
    svg += text(256, y + 56, sub, 11, hex(P.ivory));
  });
  ['24-1', '24-2', '25-1', '25-2'].forEach((n, i) => {
    const x = i * 128;
    svg += `<rect x="${x + 2}" y="290" width="124" height="48" rx="5" fill="${hex(P.navy)}"/>`;
    svg += text(x + 64, 323, n, 27, hex(P.ivory));
  });
  const cards = [
    ['방문 안내', '안내데스크 1F', '09:00 — 18:00'],
    ['공유 라운지', '회의실 · 업무공간', '예약 / 이용 안내'],
    ['출입구', '방문을 환영합니다', 'PUSH'],
    ['분리배출', '종이 · 플라스틱', 'RECYCLE'],
  ];
  cards.forEach((lines, i) => {
    const x = i * 128;
    svg += `<rect x="${x + 3}" y="343" width="122" height="91" rx="4" fill="${hex(P.cream)}" stroke="${hex(P.teal)}" stroke-width="3"/>`;
    svg += text(x + 64, 369, lines[0], 19, hex(P.navy));
    svg += text(x + 64, 393, lines[1], 10, hex(P.charcoal));
    svg += text(x + 64, 415, lines[2], 11, hex(P.charcoal));
  });
  // Preserve the original's little classical-building emblem beside the door.
  svg += `<rect x="0" y="440" width="128" height="72" fill="${hex(P.teal)}"/><path d="M18 459L64 446L110 459Z M21 500H107V505H21Z M27 464H37V496H27Z M59 464H69V496H59Z M91 464H101V496H91Z" fill="${hex(P.ivory)}"/>`;
  svg += `<rect x="128" y="440" width="128" height="72" fill="${hex(P.navy)}"/>`;
  svg += text(192, 470, '입주 안내', 21, hex(P.ivory));
  svg += text(192, 494, '1F 로비', 15, hex(P.butter));
  svg += `<rect x="256" y="440" width="256" height="72" fill="${hex(P.cream)}"/>`;
  svg += text(384, 466, '함께 만드는 내일', 23, hex(P.navy));
  svg += text(384, 494, 'WORK · MEET · GROW', 16, hex(P.teal));
  return drawing(svg + '</svg>', 512, 512);
}

// A decal using a rectangular piece of the shared atlas, with a small inset to
// prevent neighbouring labels leaking into its mip levels.
function atlasFace(mat, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + 1 + p.uvs[i] * (rw - 2)) / 512;
    p.uvs[i + 1] = (v + 1 + p.uvs[i + 1] * (rh - 2)) / 512;
  }
  return p;
}

// Five shallow hip faces retain the exact original ridge and roof envelope.
function hip(mat, cx, y, cz, w, d, rise) {
  const a = [cx - w / 2, y, cz + d / 2];
  const b = [cx + w / 2, y, cz + d / 2];
  const c = [cx + w / 2, y, cz - d / 2];
  const e = [cx - w / 2, y, cz - d / 2];
  const l = [cx - w / 4, y + rise, cz];
  const r = [cx + w / 4, y + rise, cz];
  const triangles = [[a, b, r], [a, r, l], [b, c, r], [c, e, l], [c, l, r], [e, a, l]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const tri of triangles) {
    const [p, q, s] = tri, u = q.map((v, k) => v - p[k]), v = s.map((v, k) => v - p[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const len = Math.hypot(...n);
    for (const point of tri) {
      indices.push(indices.length);
      positions.push(...point); normals.push(...n.map((v) => v / len)); uvs.push(point[0], point[2]);
    }
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [cx - w / 2, y, cz - d / 2], max: [cx + w / 2, y + rise, cz + d / 2] } });
}

export async function makeOffices(row, cowork) {
  const { w: W, d: D } = row;
  const tall = /-b-v1$/.test(row.short) || row.h > 10;
  const skin = cowork ? (tall ? P.lilac : P.butter) : (tall ? P.peach : P.cream);
  const accent = cowork ? (tall ? P.navy : P.teal) : (tall ? P.teal : P.navy);
  const materials = [];
  const color = (name, rgb) => { materials.push({ name, color: linear(rgb) }); return materials.length - 1; };
  const exact = (name, rgba) => { materials.push({ name, color: rgba }); return materials.length - 1; };
  const WALL = color('Smooth coloured render', skin);
  const TRIM = color('Original thin ivory framing', P.cream);
  const STONE = color('Sandstone plinth and steps', P.sand);
  const GLASS = exact('Original clean jade office glazing', GLAZING);
  const DOOR = exact('Original deep green entrance glazing', DOOR_GLASS);
  const ROOF = exact('Original slate roof finish', ORIGINAL_ROOF);
  const CANOPY = exact('Original olive entrance canopy', ORIGINAL_CANOPY);
  const ACCENT = color('Tenant identity', accent);
  const METAL = color('Matte grey service metal', P.steel);
  const DARK = color('Graphite equipment and soil', P.charcoal);
  const BRASS = color('Brass door fittings', P.brass);
  const LIGHT = color('Warm porch light', P.butter);
  const LEAF = color('Mint and sage planting', P.sage);
  const LEAF2 = color('Deep teal foliage', P.teal);
  const POT = color('Terracotta planters', P.clay);
  const BOOK = color('Peach book spines', P.peach);
  const PAPER = color('Ivory blinds and paper', P.ivory);
  const BLUE = color('Sky blue recycling bin', P.sky);
  const MINT = color('Mint recycling bin', P.mint);
  const WOOD = materials.length; materials.push({ name: 'Birch slats and office furniture', texture: 1 });
  const SIGN = materials.length; materials.push({ name: 'Shared Korean sign atlas', texture: 0 });
  const textures = [await signAtlas(), await woodTexture('birch', { size: 256, marks: false })];
  const entry = row.entrance || { x: 0, z: D / 2 - 0.555, nx: 0, nz: 1 };
  if (entry.nx !== 0 || entry.nz !== 1) throw new Error('C20 entrance must face +z');

  const bw = W - 0.5, bd = D - 1.025, bz = -0.2625;
  const front = entry.z - 0.22, back = bz - bd / 2, side = bw / 2;
  const tw = bw * (tall ? 0.75 : 0.83), td = bd * 0.86;
  // B narrows in depth as well as stepping left, exactly as its source does.
  const towerD = tall ? bd * 0.8 : td;
  const tx = tall ? -bw * 0.09 : 0, tz = -0.4125;
  const bottom = 2.62, top = tall ? 9.87 : 6.97;
  const floors = tall ? 5 : 3, floorH = 1.45;
  const tf = tz + towerD / 2, tb = tz - towerD / 2;

  function rim(x, y, z, w, d, mat = TRIM, h = 0.28, t = 0.1) {
    for (const s of [-1, 1]) {
      box(mat, x + s * (w / 2 - t / 2), y + h / 2, z, t, h, d - t);
      box(mat, x, y + h / 2, z + s * (d / 2 - t / 2), w - t, h, t);
    }
  }

  // Original low, closed podium and overhanging flat roof. Its small plinth is
  // part of the building itself; there is no added pavement or surrounding base.
  box(STONE, 0, 0.1, bz, W - 0.35, 0.16, D - 0.875);
  box(WALL, 0, 1.33, bz, bw, 2.3, bd, { res: 1.4 });
  box(ROOF, 0, 2.545, bz, W - 0.1, 0.13, D - 0.625);
  rim(0, 2.48, bz, W, D - 0.525);
  box(STONE, tx, 2.54, tz, tw + 0.15, 0.16, towerD + 0.15);
  box(GLASS, tx, (bottom + top) / 2, tz, tw, top - bottom, towerD);
  box(ROOF, tx, top + 0.065, tz, tw + 0.4, 0.13, towerD + 0.4);
  rim(tx, top, tz, tw + 0.5, towerD + 0.5);

  // Preserve the 8 cm floor bands and 5.5 cm front mullions. New side mullions
  // are similarly slender; every frame now meets the glass and the floor bands.
  for (let f = 1; f <= floors; f++) {
    box(TRIM, tx, bottom + floorH * f + 0.04, tz, tw + 0.06, 0.08, towerD + 0.06);
  }
  for (let c = 0; c < 5; c++) {
    const x = tx - tw / 2 + 0.15 + (tw - 0.3) * c / 4;
    box(TRIM, x, (bottom + top) / 2, tf + 0.0225, 0.055, top - bottom, 0.045);
  }
  for (const s of [-1, 1]) {
    for (const n of [-1, 1]) {
      box(TRIM, tx + s * (tw / 2 + 0.018), (bottom + top) / 2,
        tz + n * towerD * 0.22, 0.036, top - bottom, 0.045);
    }
    box(TRIM, tx + s * (tw / 2 - 0.04), (bottom + top) / 2, tb - 0.018,
      0.055, top - bottom, 0.036);
  }

  // Office vignettes are recessed behind the outer frames, against the original
  // flat, opaque glazing: quiet blinds, desks, laptop screens, books and plants.
  function vignette(x, y, z, office, flip = false) {
    const made = allParts().length;
    for (const dx of [-0.25, 0.25]) box(METAL, x + dx, y + 0.215, z + 0.015, 0.025, 0.43, 0.012);
    box(WOOD, x, y + 0.45, z + 0.009, 0.63, 0.045, 0.014);
    box(DARK, x - 0.08, y + 0.61, z + 0.019, 0.25, 0.21, 0.01);
    box(office ? BLUE : LIGHT, x - 0.08, y + 0.62, z + 0.026, 0.205, 0.16, 0.004);
    box(METAL, x - 0.08, y + 0.49, z + 0.022, 0.05, 0.05, 0.012);
    box(POT, x + 0.22, y + 0.52, z + 0.018, 0.12, 0.11, 0.016);
    box(LEAF2, x + 0.22, y + 0.635, z + 0.02, 0.16, 0.14, 0.014);
    // Second review: support the desktops and give the rooms a recognizable
    // seated work area, rather than isolated screen silhouettes in the glass.
    box(ACCENT, x + 0.39, y + 0.14, z + 0.018, 0.035, 0.28, 0.018);
    box(ACCENT, x + 0.39, y + 0.305, z + 0.02, 0.21, 0.05, 0.014);
    box(office ? BOOK : BLUE, x + 0.39, y + 0.465, z + 0.018, 0.21, 0.27, 0.012);
    box(office ? ACCENT : BOOK, x + 0.075, y + 0.498, z + 0.02, 0.15, 0.05, 0.012);
    if (flip) for (const p of allParts().slice(made)) transform(p, { rotY: 180, about: [x, 0, z] });
  }
  for (let f = 0; f < floors; f++) {
    const y = bottom + f * floorH;
    const gap = (tw - 0.3) / 4;
    vignette(tx - gap * 1.5, y, tf, cowork);
    vignette(tx + gap * 0.5, y, tf, cowork);
    // Shallow, partially lowered blinds leave most of the clean glass visible.
    const blindX = tx + gap * 1.5, blindH = f % 2 ? 0.2 : 0.3;
    const blindY = y + 1.35 - blindH / 2;
    box(PAPER, blindX, blindY, tf + 0.012, gap * 0.72, blindH, 0.012);
    for (const dy of [-0.055, 0.055]) box(STONE, blindX, blindY + dy, tf + 0.022, gap * 0.72, 0.014, 0.006);
    if (f % 2 === 0) vignette(tx + gap * 0.5, y, tb, cowork, true);
  }

  // Original olive canopy: same width, 85 cm depth and 13 cm thickness.
  const cw = bw * 0.6;
  box(CANOPY, 0, 2.115, D / 2 - 0.425, cw, 0.13, 0.85);
  for (const x of [-cw / 2 + 0.22, cw / 2 - 0.22]) {
    box(ACCENT, x, 2.055, front + 0.1, 0.06, 0.1, 0.2);
  }
  // First review: the wall sign was hidden by the deep canopy in the town
  // camera. Mount it on the existing podium fascia immediately above instead.
  // Its back contacts the fascia; its face has a 3 mm clearance from the case.
  const signRow = (cowork ? 2 : 0) + (tall ? 1 : 0);
  box(ACCENT, 0, 2.6, front + 0.262, cw - 0.12, 0.3, 0.052);
  atlasFace(SIGN, 0, 2.6, front + 0.291, cw - 0.18, 0.275, [0, signRow * 72, 512, 72]);

  // The projecting doorway meets the entrance coordinates exactly, including
  // its deep jambs, real leaf, brass pulls and the original two short steps.
  const ex = entry.x, ez = entry.z;
  for (const s of [-1, 1]) box(TRIM, ex + s * 0.525, 1.09, (front + ez) / 2, 0.06, 1.82, ez - front + 0.035);
  box(TRIM, ex, 1.965, (front + ez) / 2, 1.11, 0.07, ez - front + 0.035);
  box(DOOR, ex, 1.03, ez - 0.0175, 0.95, 1.7, 0.035);
  for (const x of [-0.285, 0, 0.285]) box(BRASS, ex + x, 1.03, ez + 0.012, 0.018, 1.5, 0.012);
  for (const x of [-0.095, 0.095]) {
    box(BRASS, ex + x, 1.04, ez + 0.032, 0.018, 0.3, 0.018);
    for (const y of [0.91, 1.17]) box(BRASS, ex + x, y, ez + 0.018, 0.018, 0.018, 0.025);
  }
  box(STONE, ex, 0.04, ez - 0.04, 0.9, 0.08, 0.28);
  box(STONE, ex, 0.1, ez + 0.08, 0.9, 0.08, 0.28);
  atlasFace(SIGN, ex, 1.53, ez + 0.004, 0.32, 0.23, [256, 340, 128, 96]);
  box(ACCENT, ex + 0.79, 1.73, front + 0.035, 0.39, 0.18, 0.07);
  atlasFace(SIGN, ex + 0.79, 1.73, front + 0.073, 0.37, 0.15, [signRow * 128, 288, 128, 52]);
  box(METAL, ex + 0.77, 1.95, front + 0.06, 0.1, 0.09, 0.12);
  roundedBox(LIGHT, ex + 0.77, 1.95, front + 0.129, 0.13, 0.13, 0.045, 0.015, SOFT);

  function window(x, y, z, w, h, facing = '+z') {
    const start = allParts().length;
    box(DOOR, x, y, z + 0.012, w, h, 0.024);
    for (const s of [-1, 1]) {
      box(TRIM, x + s * (w / 2 + 0.025), y, z + 0.037, 0.05, h + 0.1, 0.074);
      box(TRIM, x, y + s * (h / 2 + 0.025), z + 0.037, w, 0.05, 0.074);
    }
    box(STONE, x, y - h / 2 - 0.07, z + 0.065, w + 0.16, 0.06, 0.13);
    if (facing === '-z') for (const p of allParts().slice(start)) transform(p, { rotY: 180, about: [x, 0, z] });
  }
  const logoX = -bw * 0.28;
  window(logoX, 1.475, front, 1.1, 0.75);
  atlasFace(SIGN, logoX, 1.485, front + 0.027, 0.72, 0.44, [0, 440, 128, 72]);
  window(bw * 0.29, 1.35, front, 1.12, 0.84);
  vignette(bw * 0.29, 0.93, front + 0.024, cowork);

  // A framed information board and the original compact front sign occupy
  // the quieter wall areas around, rather than across, the door opening.
  box(ACCENT, -0.87, 1.35, front + 0.035, 0.34, 0.49, 0.07);
  atlasFace(SIGN, -0.87, 1.35, front + 0.074, 0.3, 0.45, [cowork ? 128 : 0, 340, 128, 96]);

  function plant(x, z, scale = 1, floor = 0) {
    const r = 0.17 * scale, ph = 0.27 * scale;
    cylinder(POT, x, floor + ph / 2, z, r, ph, { seg: 8, res: 5 });
    cylinder(DARK, x, floor + ph + 0.003, z, r * 0.82, 0.012, { seg: 8, res: 5 });
    cylinder(LEAF2, x, floor + ph + 0.2 * scale, z, 0.025 * scale, 0.4 * scale, { seg: 6, res: 5 });
    for (const [dx, dy, dz, tilt] of [[-0.09, 0.18, 0, -35], [0.08, 0.29, 0.02, 32], [0, 0.38, -0.04, -12]]) {
      const leaf = box(LEAF, x + dx * scale, floor + ph + dy * scale, z + dz * scale, 0.13 * scale, 0.22 * scale, 0.09 * scale);
      transform(leaf, { rotZ: tilt, about: [x + dx * scale, floor + ph + dy * scale, z + dz * scale] });
    }
  }
  plant(-1.2, front + 0.29, 0.9);
  plant(0.94, front + 0.29, 0.78);

  // Slatted birch bench, grounded legs, and two compact sorting bins.
  const bx = bw * 0.3, benchZ = front + 0.29;
  for (const x of [bx - 0.43, bx + 0.43]) {
    box(ACCENT, x, 0.23, benchZ, 0.065, 0.46, 0.31);
    box(ACCENT, x, 0.65, benchZ - 0.16, 0.055, 0.48, 0.055);
  }
  for (let i = 0; i < 3; i++) {
    box(WOOD, bx, 0.46, benchZ - 0.12 + i * 0.12, 1.1, 0.055, 0.1, { uv: 0.6 });
    box(WOOD, bx, 0.65 + i * 0.1, benchZ - 0.16, 1.1, 0.075, 0.045, { uv: 0.6 });
  }
  for (let i = 0; i < 2; i++) {
    const x = -side + 0.35 + i * 0.36;
    roundedBox(i ? BLUE : MINT, x, 0.29, front + 0.28, 0.29, 0.58, 0.31, 0.025, SOFT);
    box(ACCENT, x, 0.6, front + 0.28, 0.31, 0.045, 0.33);
    box(DARK, x, 0.48, front + 0.439, 0.17, 0.045, 0.01);
    atlasFace(SIGN, x, 0.28, front + 0.44, 0.2, 0.15, [384, 340, 128, 96]);
  }

  if (cowork && tall) {
    // B has a freestanding tenant welcome board below its original emblem.
    const ax = logoX, az = front + 0.51;
    for (const dx of [-0.235, 0.235]) for (const s of [-1, 1]) {
      const a = Math.atan2(0.14, 0.86), length = Math.hypot(0.86, 0.14);
      const leg = box(WOOD, ax + dx, 0.45, az + s * 0.07, 0.035, length, 0.035, { uv: 0.5 });
      transform(leg, { rotX: -s * a * 180 / Math.PI, about: [ax + dx, 0.45, az + s * 0.07] });
      box(ACCENT, ax + dx, 0.01, az + s * 0.14, 0.05, 0.02, 0.065);
    }
    box(METAL, ax, 0.88, az, 0.59, 0.04, 0.06);
    box(ACCENT, ax, 0.62, az + 0.054, 0.59, 0.38, 0.04);
    atlasFace(SIGN, ax, 0.62, az + 0.078, 0.53, 0.32, [128, 440, 128, 72]);
  }

  // Back entrance is a real door with a sill, jambs, leaf, handle and lamp.
  const rearX = tall ? side * 0.52 : side * 0.4;
  box(ACCENT, rearX, 1.02, back - 0.024, 0.87, 1.8, 0.048);
  for (const s of [-1, 1]) box(TRIM, rearX + s * 0.46, 1.02, back - 0.035, 0.06, 1.92, 0.07);
  box(TRIM, rearX, 1.95, back - 0.035, 0.98, 0.06, 0.07);
  box(STONE, rearX, 0.06, back - 0.1, 1.04, 0.12, 0.3);
  box(BRASS, rearX - 0.25, 1.04, back - 0.062, 0.06, 0.025, 0.03);
  box(METAL, rearX, 2.12, back - 0.055, 0.15, 0.1, 0.11);
  box(LIGHT, rearX, 2.12, back - 0.118, 0.12, 0.07, 0.025);
  atlasFace(SIGN, rearX, 1.63, back - 0.051, 0.32, 0.2, [256, 340, 128, 96], '-z');
  window(-side * 0.34, 1.43, back, 1.25, 0.72, '-z');
  vignette(-side * 0.34, 1.07, back - 0.024, cowork, true);
  if (!cowork) {
    // Headquarters A has one letter box; the expanded B has separate tenant
    // boxes. They contact the back wall, with clearly offset slot faces.
    for (let i = 0; i < (tall ? 2 : 1); i++) {
      const x = -side + 0.52, y = 1.14 + i * 0.36;
      roundedBox(ACCENT, x, y, back - 0.06, 0.33, 0.28, 0.12, 0.015, SOFT);
      box(BRASS, x, y + 0.055, back - 0.126, 0.23, 0.025, 0.012);
    }
  }

  // Right side AC sits on two brackets, with a circular fan and a louvred half.
  const acz = -0.52, acy = 1.61;
  for (const z of [acz - 0.3, acz + 0.3]) {
    box(ACCENT, side + 0.11, acy - 0.3, z, 0.22, 0.05, 0.055);
    box(ACCENT, side + 0.025, acy - 0.19, z, 0.05, 0.25, 0.055);
  }
  box(METAL, side + 0.115, acy, acz, 0.22, 0.5, 0.8);
  cylinder(DARK, side + 0.233, acy, acz + 0.16, 0.175, 0.014, { axis: 'x', seg: 12, res: 5 });
  cylinder(METAL, side + 0.243, acy, acz + 0.16, 0.055, 0.012, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(DARK, side + 0.229, acy - 0.15 + i * 0.075, acz - 0.23, 0.01, 0.018, 0.19);
  box(METAL, side + 0.055, acy - 0.34, acz - 0.44, 0.07, 0.18, 0.07);

  // Podium gutter pipes and a tower drain are separated from their wall faces.
  for (const s of [-1, 1]) {
    const x = s * (side + 0.045), z = back + 0.18;
    cylinder(METAL, x, 1.31, z, 0.035, 2.62, { seg: 8, res: 5 });
    for (const y of [0.42, 1.58, 2.38]) box(ACCENT, x - s * 0.02, y, z, 0.065, 0.035, 0.085);
  }
  const drainX = tx + tw / 2 - 0.14;
  cylinder(METAL, drainX, (bottom + top) / 2, tb - 0.058, 0.03, top - bottom, { seg: 8, res: 12 });
  for (let f = 0; f < floors; f++) box(TRIM, drainX, bottom + f * floorH + 0.7, tb - 0.032, 0.085, 0.035, 0.064);

  // A small ribbed water tank is on the existing podium ledge so the A roof's
  // exact 7.25 m silhouette remains intact. Top vents fit inside its parapet.
  const tankX = W / 2 - 0.4, tankZ = -1.24;
  for (const dx of [-0.13, 0.13]) box(ACCENT, tankX + dx, 2.665, tankZ, 0.055, 0.11, 0.29);
  cylinder(METAL, tankX, 3.015, tankZ, 0.235, 0.59, { seg: 12, res: 5 });
  for (const y of [2.76, 2.99, 3.25]) cylinder(TRIM, tankX, y, tankZ, 0.244, 0.025, { seg: 12, res: 5 });
  cylinder(ACCENT, tankX, 3.33, tankZ, 0.085, 0.04, { seg: 8, res: 5 });
  box(METAL, tankX, 2.65, tankZ + 0.14, 0.06, 0.08, 0.06);
  const ventY = top + 0.18;
  for (const x of [tx + tw * 0.22, tx + tw * 0.35]) {
    box(METAL, x, ventY, tz - towerD * 0.27, 0.22, 0.1, 0.26);
    box(ROOF, x, ventY + 0.057, tz - towerD * 0.27, 0.26, 0.014, 0.3);
  }

  if (tall) {
    const pw = tw * 0.58, pd = towerD * 0.65, px = tx - 0.3, pz = tz - 0.05;
    box(STONE, px, 10.02, pz, pw + 0.15, 0.16, pd + 0.15);
    box(WALL, px, 10.7, pz, pw, 1.2, pd);
    // Keep the original hip (70 cm rise), its half-width ridge and narrow eave.
    hip(ROOF, px, 11.3, pz, pw + 0.4, pd + 0.4, 0.7);
    rim(px, 11.24, pz, pw + 0.5, pd + 0.5, ROOF, 0.12);
    box(ACCENT, px, 10.64, pz + pd / 2 + 0.024, 0.62, 0.98, 0.048);
    box(TRIM, px, 11.16, pz + pd / 2 + 0.033, 0.72, 0.06, 0.066);
    for (const s of [-1, 1]) box(TRIM, px + s * 0.34, 10.64, pz + pd / 2 + 0.033, 0.06, 1.04, 0.066);
    box(BRASS, px + 0.19, 10.65, pz + pd / 2 + 0.061, 0.04, 0.025, 0.035);
    box(STONE, px, 10.09, pz + pd / 2 + 0.1, 0.82, 0.08, 0.28);
    for (let i = 0; i < 4; i++) box(ACCENT, px + pw / 2 + 0.006, 10.42 + i * 0.14, pz, 0.012, 0.045, 0.65);
  }

  // The source curtain wall is bright jade. The default 0.55 bake darkened its
  // overlapping floor bands and mullions in the first comparison render.
  return { materials, textures, bake: { strength: 0.15 } };
}

export const makeHeadquarters = (row) => makeOffices(row, false);
export const makeCowork = (row) => makeOffices(row, true);
