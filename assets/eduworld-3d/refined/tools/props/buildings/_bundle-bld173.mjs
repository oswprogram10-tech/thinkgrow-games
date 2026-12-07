// 사진박물관: retain A's hip and colonnade, and B's parapet, offset hip pavilion,
// and unusually long, narrow gabled entrance roof. All measurements are metres.
import { allParts, box, cylinder, decal, roundedBox, prism, transform } from '../../kit.mjs';
import { PALETTE, drawing, roofTexture, woodTexture } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const P = Object.fromEntries(Object.entries(PALETTE).map(([k, c]) => [k, hex(c)]));
const turns = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 };

function wallBox(mat, u, y, n, w, h, d, facing = '+z') {
  return transform(box(mat, u, y, n, w, h, d), { rotY: turns[facing] });
}

function wallDecal(mat, u, y, n, w, h, facing = '+z', rect) {
  const p = transform(decal(mat, u, y, n, w, h, '+z'), { rotY: turns[facing] });
  if (rect) {
    const [x, yy, rw, rh, tw = 512, th = 256] = rect;
    p.uvs = [x / tw, (yy + rh) / th, (x + rw) / tw, (yy + rh) / th,
      (x + rw) / tw, yy / th, x / tw, yy / th];
  }
  return p;
}

function surface(mat, vertices, uvScale = 1) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const face of vertices) {
    const a = face[0], b = face[1], c = face[2];
    const ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
    let normal = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
    const len = Math.hypot(...normal);
    normal = normal.map(v => v / len);
    const base = positions.length / 3;
    for (const p of face) {
      positions.push(...p); normals.push(...normal);
      uvs.push((Math.abs(normal[0]) > 0.7 ? p[2] : p[0]) / uvScale,
        (Math.abs(normal[1]) > 0.7 ? p[2] : p[1]) / uvScale);
    }
    for (let i = 1; i < face.length - 1; i++) indices.push(base, base + i, base + i + 1);
  }
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const p = { material: mat, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(p);
  return p;
}

function hip(mat, cx, cz, w, d, eave, top) {
  const a = [cx - w / 2, eave, cz + d / 2], b = [cx + w / 2, eave, cz + d / 2];
  const c = [cx + w / 2, eave, cz - d / 2], e = [cx - w / 2, eave, cz - d / 2];
  const r = [cx + w / 4, top, cz], l = [cx - w / 4, top, cz];
  surface(mat, [[a, b, r, l], [b, c, r], [c, e, l, r], [e, a, l]], 1.7);
  for (const s of [-1, 1]) {
    box(mat, cx, eave, cz + s * d / 2, w, 0.12, 0.1);
    box(mat, cx + s * w / 2, eave, cz, 0.1, 0.12, d);
  }
}

function crown(mat, x, y, z, rx, ry, rz) {
  const t = [x, y + ry, z], b = [x, y - ry, z];
  const ring = [[x - rx, y, z], [x, y, z + rz], [x + rx, y, z], [x, y, z - rz]];
  surface(mat, ring.flatMap((p, i) => [[t, p, ring[(i + 1) % 4]], [b, ring[(i + 1) % 4], p]]));
}

async function sharedTextures() {
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${P.teal}"/>
    <rect x="5" y="5" width="502" height="166" rx="4" fill="${P.charcoal}" stroke="${P.brass}" stroke-width="5"/>
    <g fill="${P.ivory}" stroke="${P.ivory}" stroke-width="4">
      <rect x="29" y="51" width="85" height="59" rx="6" fill="none"/>
      <path d="M42 51V38H67L76 51" fill="none"/><circle cx="73" cy="81" r="20" fill="none"/>
      <circle cx="73" cy="81" r="12" fill="${P.teal}"/><rect x="94" y="60" width="10" height="7"/>
    </g>
    <text x="315" y="84" font-family="WenQuanYi Zen Hei" font-size="66" text-anchor="middle" fill="${P.ivory}">사진박물관</text>
    <text x="314" y="126" font-family="sans-serif" font-size="25" letter-spacing="3" text-anchor="middle" fill="${P.butter}">PHOTO MUSEUM</text>
    <path d="M145 144H478" stroke="${P.brass}" stroke-width="2"/>
    <rect y="176" width="512" height="32" fill="${P.ivory}"/>
    <text x="256" y="203" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="30" letter-spacing="9" text-anchor="middle" fill="${P.charcoal}">사진박물관</text>
    <rect y="208" width="96" height="48" fill="${P.navy}"/>
    <text x="48" y="241" text-anchor="middle" font-family="sans-serif" font-size="29" fill="${P.ivory}">12-4</text>
    <rect x="96" y="208" width="128" height="48" fill="${P.ivory}"/>
    <text x="160" y="228" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${P.charcoal}">관람 안내</text>
    <text x="160" y="248" text-anchor="middle" font-family="sans-serif" font-size="16" fill="${P.charcoal}">10:00–18:00</text>
    <rect x="224" y="208" width="144" height="48" fill="${P.teal}"/>
    <text x="296" y="239" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${P.ivory}">관계자 출입</text>
    <rect x="368" y="208" width="144" height="48" fill="${P.navy}"/>
    <text x="440" y="239" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="${P.ivory}">기록의 순간</text>
  </svg>`;
  const photos = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${P.ivory}"/>
    <rect x="6" y="6" width="116" height="180" fill="${P.sky}"/>
    <circle cx="93" cy="38" r="16" fill="${P.butter}"/>
    <path d="M6 115L45 64L77 110L101 86L122 115V186H6Z" fill="${P.navy}"/>
    <path d="M6 146Q40 119 74 140T122 138V186H6Z" fill="${P.teal}"/>
    <path d="M23 150L59 129L99 150L97 155H25Z" fill="${P.charcoal}"/>
    <path d="M32 154H88V177H32Z" fill="${P.sand}"/>
    <path d="M47 156V175M61 156V175M75 156V175" stroke="${P.charcoal}" stroke-width="3"/>
    <rect x="134" y="6" width="116" height="180" fill="${P.cream}"/>
    <path d="M134 160V103H147V70H168V105H179V47H204V94H222V76H239V127H250V186H134Z" fill="${P.warmGrey}"/>
    <path d="M139 186L186 127L228 186" fill="${P.charcoal}"/>
    <path d="M160 185L190 143L214 185" fill="${P.ivory}"/>
    <path d="M154 79V97M159 79V97M185 57V84M195 57V84M228 85V110M235 85V110" stroke="${P.ivory}" stroke-width="3"/>
    <g fill="${P.charcoal}" font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="64" y="212" font-size="18">동네의 풍경</text><text x="192" y="212" font-size="18">서울의 기억</text>
      <text x="64" y="237" font-size="14">사진 소장전</text><text x="192" y="237" font-size="14">기록의 순간</text>
    </g>
  </svg>`;
  return [await drawing(atlas, 512, 256), await drawing(photos, 256, 256),
    await woodTexture('oak', { size: 128, marks: false }),
    await roofTexture(PALETTE.white, { size: 256, rows: 6, seed: 173 })];
}

export default async function make(row) {
  const expanded = /-b-v1$/.test(row.short || row.id || '') || /B ·/.test(row.name);
  const materials = [];
  const material = (name, color, texture, alpha) => {
    materials.push({ name, color, ...(texture !== undefined ? { texture } : {}), ...(alpha ? { alpha } : {}) });
    return materials.length - 1;
  };
  const WALL = material(expanded ? 'Peach museum render' : 'Butter museum render', rgb(expanded ? PALETTE.peach : PALETTE.butter));
  const CREAM = material('Warm limestone trim', rgb(PALETTE.cream));
  const STONE = material('Sandstone plinth and steps', rgb(PALETTE.sand, 0.8));
  const ROOF = material(expanded ? 'Blue slate' : 'Green slate', expanded ? rgb(PALETTE.navy, 0.49) : rgb(PALETTE.teal, 0.40), 3);
  const DECK = material('Plain blue roof deck', rgb(PALETTE.navy, 0.49));
  const DARK = material('Dark camera metal', rgb(PALETTE.charcoal, 0.48));
  const DOOR = material('Saturated entrance paint', expanded ? rgb(PALETTE.navy, 0.48) : [0.13843, 0.26225, 0.22697, 1]);
  const GLASS = material('Original clean green glazing', [0.3467, 0.62396, 0.55834, 1]);
  const CLEAR = material('Display case clean green glass', [0.3467, 0.62396, 0.55834, 0.20], undefined, 'blend');
  const BRASS = material('Brass handles and fixings', rgb(PALETTE.brass));
  const METAL = material('Painted service equipment', rgb(PALETTE.steel, 0.8));
  const SIGN = material('Shared Korean signage atlas', [1, 1, 1, 1], 0);
  const PHOTO = material('Shared photographic exhibition prints', [1, 1, 1, 1], 1);
  const WOOD = material('Oak bench slats', [1, 1, 1, 1], 2);
  const POT = material('Terracotta planters', rgb(PALETTE.clay));
  const LEAF = material('Sage leaves', rgb(PALETTE.sage, 0.65));
  const MINT = material('Mint details', rgb(PALETTE.mint));
  const ACCENT = material('Awning stripe', rgb(expanded ? PALETTE.navy : PALETTE.teal, 0.75));

  const w = row.w - 0.5, front = row.entrance.z - 1.05, back = -row.d / 2 + 0.25;
  const d = front - back, cz = (front + back) / 2, wallTop = expanded ? 3.68 : 3.38;
  const porchFront = front + 0.875, porchBack = front - 0.175, porchW = w * 0.78;
  const X = row.entrance.x;

  box(STONE, 0, 0.09, cz, w + 0.15, 0.18, d + 0.15);
  box(WALL, 0, (wallTop + 0.18) / 2, cz, w, wallTop - 0.18, d, { res: 1.1 });
  box(STONE, 0, 0.29, cz, w + 0.035, 0.22, d + 0.035);
  box(CREAM, 0, 0.42, cz, w + 0.045, 0.04, d + 0.045);

  // Four original 150 x 160 mm columns, with grounded bases and modest capitals.
  for (const x of [-0.3 * w, -0.1 * w, 0.1 * w, 0.3 * w]) {
    box(CREAM, x, 1.55, front + 0.55, 0.15, 2.8, 0.16);
    box(STONE, x, 0.075, front + 0.55, 0.22, 0.15, 0.23);
    box(CREAM, x, 2.91, front + 0.55, 0.21, 0.08, 0.22);
  }
  // Retain the full original portico depth. Recess the sign inside its fascia,
  // so the printed face is separated from its backing and remains in the size envelope.
  box(CREAM, 0, 3.05, (porchBack + porchFront - 0.025) / 2, porchW, 0.2, porchFront - porchBack - 0.025);
  for (const s of [-1, 1]) box(CREAM, s * (porchW / 2 - 0.06), 3.05, porchFront - 0.0125, 0.12, 0.2, 0.025);
  for (const y of [2.9625, 3.1375]) box(CREAM, 0, y, porchFront - 0.0125, porchW - 0.24, 0.025, 0.025);
  box(DOOR, 0, 3.05, porchFront - 0.017, porchW - 0.24, 0.15, 0.012);
  wallDecal(SIGN, 0, 3.05, porchFront - 0.007, porchW - 0.30, 0.145, '+z', [0, 176, 512, 32]);

  if (!expanded) {
    hip(ROOF, 0, cz, row.w - 0.1, d + 0.4, 3.38, row.h);
    // A low, wide roof vent, mounted on the original rear roof slope.
    const vz = cz - 1.22, vy = 3.38 + 0.7 * (1 - 1.22 / ((d + 0.4) / 2));
    transform(box(ROOF, 1.1, vy, vz, 0.64, 0.04, 0.38), { rotX: -12.8, about: [1.1, vy, vz] });
    box(METAL, 1.1, vy + 0.085, vz, 0.52, 0.17, 0.27);
    box(ROOF, 1.1, vy + 0.18, vz, 0.62, 0.04, 0.34);
    for (let i = 0; i < 4; i++) box(DARK, 0.93 + i * 0.11, vy + 0.09, vz + 0.141, 0.055, 0.085, 0.01);
  } else {
    box(DECK, 0, 3.745, cz, row.w - 0.1, 0.13, d + 0.4);
    for (const s of [-1, 1]) {
      box(CREAM, s * (row.w / 2 - 0.05), 3.82, cz, 0.1, 0.28, d + 0.4);
      box(CREAM, 0, 3.82, cz + s * (d / 2 + 0.2), row.w - 0.1, 0.28, 0.1);
    }
    // The original pavilion is offset towards the back-left; its hipped roof
    // has the original 0.70 m rise and a ridge half the eaves' width.
    const px = -1.859505, pz = cz - 0.659615, pw = 3.39561, pd = 3.40801;
    box(STONE, px, 3.825, pz, pw + 0.15, 0.03, pd + 0.15);
    box(WALL, px, 4.245, pz, pw, 0.81, pd);
    hip(ROOF, px, pz, pw + 0.4, pd + 0.4, 4.65, row.h);
    for (const s of [-1, 1]) {
      const xx = px + s * 0.78;
      box(DOOR, xx, 4.24, pz + pd / 2 + 0.028, 0.62, 0.40, 0.045);
      for (let j = 0; j < 4; j++) box(CREAM, xx, 4.10 + j * 0.09, pz + pd / 2 + 0.058, 0.60, 0.024, 0.02);
    }
    const start = cz - 0.185525, end = row.d / 2, length = end - start;
    const gable = prism(ROOF, ROOF, 0, 3.15, (start + end) / 2, 1.1, length, 0.55, { ridge: 'z', slab: 0.08, res: 0, uv: 1.7 });
    // prism's zero-depth gable faces get a conservative 1 mm bounds pad in the
    // kit. Use their actual planes here, including in the printed size check.
    for (const p of gable) {
      p.box = {
        min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
        max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))),
      };
    }
    for (const s of [-1, 1]) {
      box(ROOF, s * 0.55, 3.10, (start + end) / 2, 0.09, 0.12, length);
      box(CREAM, s * 0.45, 1.52, end - 0.18, 0.15, 3.04, 0.15);
      box(STONE, s * 0.45, 0.06, end - 0.18, 0.19, 0.12, 0.19);
    }
    cylinder(ROOF, 0, 3.7183, (start + end) / 2, 0.05, length, { axis: 'z', seg: 6, res: 20 });
    // Service equipment stays low and wide beside the raised pavilion.
    box(STONE, 2.35, 3.86, cz - 0.6, 1.06, 0.10, 0.72);
    box(METAL, 2.35, 4.00, cz - 0.6, 0.92, 0.20, 0.58);
    box(ROOF, 2.35, 4.115, cz - 0.6, 0.98, 0.03, 0.64);
    for (let i = 0; i < 5; i++) box(DARK, 2.01 + i * 0.17, 4.02, cz - 0.301, 0.07, 0.08, 0.015);
    box(STONE, 2.7, 3.86, cz - 1.85, 0.62, 0.10, 0.62);
    cylinder(MINT, 2.7, 4.13, cz - 1.85, 0.25, 0.44, { seg: 12, res: 1 });
    cylinder(METAL, 2.7, 4.36, cz - 1.85, 0.27, 0.035, { seg: 12, res: 1 });
  }

  function door(facing, u, n, service = false) {
    const dh = service ? 1.8 : 1.94, dw = service ? 0.78 : 0.72, yy = 0.18 + dh / 2;
    wallBox(DARK, u, yy, n + 0.016, dw + 0.13, dh + 0.13, 0.122, facing);
    wallBox(DOOR, u, yy, n + 0.091, dw, dh, 0.04, facing);
    for (const s of [-1, 1]) wallBox(CREAM, u + s * (dw / 2 + 0.0375), yy, n + 0.095, 0.055, dh + 0.13, 0.065, facing);
    wallBox(CREAM, u, yy + dh / 2 + 0.0375, n + 0.095, dw, 0.055, 0.065, facing);
    wallBox(STONE, u, 0.06, n + 0.12, dw + 0.20, 0.12, 0.24, facing);
    wallBox(STONE, u, 0.15, n + 0.075, dw + 0.10, 0.06, 0.15, facing);
    if (!service) {
      for (const s of [-1, 1]) wallBox(BRASS, u + s * 0.23, yy, n + 0.119, 0.018, dh - 0.20, 0.012, facing);
      wallBox(BRASS, u + 0.23, 1.05, n + 0.1425, 0.034, 0.23, 0.038, facing);
      wallBox(GLASS, u - 0.03, 1.57, n + 0.117, 0.29, 0.59, 0.008, facing);
      wallBox(BRASS, u - 0.03, 1.27, n + 0.128, 0.34, 0.018, 0.012, facing);
    } else {
      wallBox(BRASS, u + 0.24, 1.04, n + 0.13, 0.05, 0.11, 0.022, facing);
      wallDecal(SIGN, u, 1.58, n + 0.115, 0.62, 0.205, facing, [224, 208, 144, 48]);
    }
  }
  // Catalog entrances are approach points: both originals' leaves stand 0.895 m
  // behind that point. Preserve their aligned facade and uninterrupted approach.
  door('+z', X, front + 0.045);
  door('-z', 0, -back);

  wallBox(DOOR, X, 2.51, front + 0.067, 1.72, 0.56, 0.134);
  wallDecal(SIGN, X, 2.51, front + 0.141, 1.64, 0.50, '+z', [0, 0, 512, 176]);
  wallBox(DARK, 0.63, 2.23, front + 0.055, 0.11, 0.21, 0.11);
  wallBox(BRASS, 0.63, 2.24, front + 0.145, 0.14, 0.045, 0.16);
  wallBox(CREAM, 0.63, 2.18, front + 0.15, 0.10, 0.08, 0.09);
  wallBox(DOOR, -0.64, 1.94, front + 0.035, 0.38, 0.20, 0.07);
  wallDecal(SIGN, -0.64, 1.94, front + 0.075, 0.35, 0.175, '+z', [0, 208, 96, 48]);
  wallBox(CREAM, 0.72, 1.49, front + 0.0385, 0.42, 0.26, 0.077);
  wallDecal(SIGN, 0.72, 1.49, front + 0.083, 0.38, 0.205, '+z', [96, 208, 128, 48]);

  function window(facing, u, y, n, ww = 0.93, hh = 1.28, display = false, picture = 0) {
    const iw = ww - 0.13, ih = hh - 0.13;
    if (display) {
      wallBox(CREAM, u, y, n + 0.02525, ww, hh, 0.0505, facing);
      wallDecal(PHOTO, u, y, n + 0.056, iw, ih, facing, [picture * 128, 0, 128, 256, 256, 256]);
      wallDecal(CLEAR, u, y, n + 0.075, iw, ih, facing);
    } else {
      wallBox(GLASS, u, y, n + 0.045, iw, ih, 0.020, facing);
      wallBox(MINT, u - iw * 0.38, y, n + 0.06, iw * 0.10, ih, 0.008, facing);
    }
    for (const s of [-1, 1]) {
      wallBox(CREAM, u + s * (ww / 2 - 0.0325), y, n + 0.05225, 0.065, hh, 0.1045, facing);
      wallBox(CREAM, u, y + s * (hh / 2 - 0.0325), n + 0.05225, iw, 0.065, 0.1045, facing);
    }
    if (!display) {
      wallBox(CREAM, u, y, n + 0.092, 0.035, ih, 0.025, facing);
      wallBox(CREAM, u, y - 0.05, n + 0.092, iw, 0.035, 0.025, facing);
    }
    wallBox(STONE, u, y - hh / 2 - 0.005, n + 0.09, ww + 0.09, 0.07, 0.19, facing);
  }

  // Original back windows keep the precise size, low sill, green pane and fine mullions.
  for (const s of [-1, 1]) window('-z', s * w * 0.34, 1.34, -back);
  for (const s of [-1, 1]) window('+z', s * w * 0.405, 1.43, front, 0.80, 1.43, true, s < 0 ? 0 : 1);
  const sideU = -cz;
  for (const s of [-1, 1]) window('+x', sideU + s * 1.35, 1.62, w / 2, 1.22, 1.35, true, expanded ? (s < 0 ? 1 : 0) : (s < 0 ? 0 : 1));

  // A real shallow vitrine on the previously blank side: the cameras and
  // photographs sit behind a complete green glass pane, inside the frame.
  const gu = cz + 0.20, gn = w / 2, gy = 1.72, gw = 2.12, gh = 1.32;
  wallBox(CREAM, gu, gy, gn + 0.0215, gw, gh, 0.043, '-x');
  for (const s of [-1, 1]) {
    wallDecal(PHOTO, gu + s * 0.48, gy + 0.07, gn + 0.048, 0.72, 1.05, '-x',
      [s < 0 ? 0 : 128, 0, 128, 256, 256, 256]);
    const cu = gu + s * 0.48, cy = gy - 0.375;
    const camera = roundedBox(DARK, cu, cy, gn + 0.103, 0.34, 0.23, 0.09, 0.02, { seg: 1, res: 1 });
    transform(camera, { rotY: -90 });
    wallBox(METAL, cu, cy + 0.11, gn + 0.104, 0.34, 0.035, 0.085, '-x');
    wallBox(DARK, cu - 0.07, cy + 0.145, gn + 0.105, 0.09, 0.045, 0.06, '-x');
    const lens = cylinder(BRASS, cu + 0.025, cy, gn + 0.166, 0.078, 0.040, { axis: 'z', seg: 12, res: 1 });
    transform(lens, { rotY: -90 });
    const lensGlass = cylinder(GLASS, cu + 0.025, cy, gn + 0.190, 0.054, 0.006, { axis: 'z', seg: 12, res: 1 });
    transform(lensGlass, { rotY: -90 });
  }
  wallBox(WOOD, gu, gy - gh / 2 + 0.15, gn + 0.13, gw - 0.13, 0.045, 0.20, '-x');
  wallDecal(CLEAR, gu, gy, gn + 0.205, gw - 0.13, gh - 0.13, '-x');
  for (const s of [-1, 1]) {
    wallBox(CREAM, gu + s * (gw / 2 - 0.0325), gy, gn + 0.205, 0.065, gh, 0.06, '-x');
    wallBox(CREAM, gu, gy + s * (gh / 2 - 0.0325), gn + 0.205, gw - 0.13, 0.065, 0.06, '-x');
  }
  wallBox(CREAM, gu, gy, gn + 0.215, 0.035, gh - 0.13, 0.035, '-x');
  wallBox(STONE, gu, gy - gh / 2 - 0.025, gn + 0.14, gw + 0.09, 0.07, 0.22, '-x');
  wallBox(DOOR, gu, 2.63, gn + 0.0425, 1.27, 0.27, 0.085, '-x');
  wallDecal(SIGN, gu, 2.63, gn + 0.091, 1.18, 0.22, '-x', [368, 208, 144, 48]);
  for (const s of [-1, 1]) {
    wallBox(DARK, gu + s * 0.71, 2.48, gn + 0.06, 0.07, 0.075, 0.12, '-x');
    wallBox(BRASS, gu + s * 0.71, 2.45, gn + 0.14, 0.16, 0.035, 0.16, '-x');
  }

  // A shallow striped sun hood, attached to the right-hand gallery display.
  for (let i = 0; i < 8; i++) {
    const p = box(i % 2 ? CREAM : ACCENT, sideU - 1.35 - 0.73 + (i + 0.5) * 0.1825, 2.39, w / 2 + 0.105, 0.1825, 0.028, 0.22);
    transform(p, { rotX: 21, about: [sideU - 1.35, 2.39, w / 2 + 0.105] });
    transform(p, { rotY: 90 });
  }
  wallBox(ACCENT, sideU - 1.35, 2.34, w / 2 + 0.20, 1.46, 0.07, 0.025, '+x');

  function plant(x, z, tall = false) {
    cylinder(POT, x, 0.13, z, 0.15, 0.26, { seg: 10, res: 1 });
    cylinder(STONE, x, 0.265, z, 0.162, 0.04, { seg: 10, res: 1 });
    box(DARK, x, 0.37, z, 0.035, 0.22, 0.035);
    crown(LEAF, x, tall ? 0.72 : 0.53, z, 0.21, tall ? 0.35 : 0.22, 0.18);
    crown(MINT, x - 0.10, 0.47, z + 0.04, 0.13, 0.17, 0.13);
  }
  plant(w * 0.405, front + 0.43, true);
  plant(-w * 0.405, front + 0.40);
  plant(w / 2 - 0.34, back + 0.15);

  // Street bench fits between the original outer and inner portico columns.
  const bx = -w * 0.2, bz = front + 0.30, bw = w * 0.2 - 0.34;
  for (const s of [-1, 1]) {
    box(DARK, bx + s * (bw / 2 - 0.14), 0.23, bz, 0.05, 0.46, 0.30);
    box(DARK, bx + s * (bw / 2 - 0.14), 0.64, bz - 0.12, 0.045, 0.48, 0.045);
  }
  for (let i = 0; i < 3; i++) box(WOOD, bx, 0.47, bz - 0.11 + i * 0.11, bw, 0.045, 0.085, { uv: 0.7 });
  for (const y of [0.68, 0.84]) box(WOOD, bx, y, bz - 0.12, bw, 0.11, 0.035, { uv: 0.7 });

  // Two compact inverted-U bicycle hoops beside the entry, within the portico.
  for (const c of [w * 0.2 - 0.27, w * 0.2 + 0.27]) {
    for (const s of [-1, 1]) {
      cylinder(METAL, c + s * 0.13, 0.28, front + 0.55, 0.019, 0.56, { seg: 8, res: 1 });
      box(STONE, c + s * 0.13, 0.016, front + 0.55, 0.08, 0.032, 0.08);
    }
    cylinder(METAL, c, 0.56, front + 0.55, 0.019, 0.26, { axis: 'x', seg: 8, res: 1 });
  }

  // Rear AC: the casing, fan and brackets all meet, with room inside the eaves.
  const acU = -1.25, acN = -back;
  wallBox(METAL, acU, 2.43, acN + 0.095, 0.74, 0.46, 0.13, '-z');
  const fan = cylinder(DARK, acU - 0.13, 2.43, acN + 0.168, 0.165, 0.018, { axis: 'z', seg: 12, res: 1 });
  transform(fan, { rotY: 180 });
  for (let i = 0; i < 5; i++) wallBox(METAL, acU - 0.26 + i * 0.065, 2.43, acN + 0.182, 0.014, 0.30, 0.008, '-z');
  for (let i = 0; i < 4; i++) wallBox(DARK, acU + 0.235, 2.32 + i * 0.073, acN + 0.168, 0.16, 0.018, 0.01, '-z');
  for (const s of [-1, 1]) {
    wallBox(METAL, acU - 0.13, 2.43 + s * 0.155, acN + 0.171, 0.34, 0.026, 0.03, '-z');
    wallBox(DARK, acU + s * 0.25, 2.15, acN + 0.075, 0.04, 0.10, 0.15, '-z');
    wallBox(DARK, acU + s * 0.25, 2.23, acN + 0.0225, 0.04, 0.22, 0.045, '-z');
  }
  wallBox(CREAM, acU + 0.48, 1.45, acN + 0.0225, 0.035, 1.92, 0.045, '-z');
  wallBox(CREAM, acU + 0.40, 2.40, acN + 0.045, 0.18, 0.035, 0.045, '-z');

  for (const s of [-1, 1]) {
    const px = s * (w / 2 - 0.14), py = expanded ? 3.68 : 3.32;
    cylinder(ROOF, px, (py + 0.12) / 2, back - 0.11, 0.035, py - 0.12, { seg: 8, res: 5 });
    box(ROOF, px, py - 0.035, back - 0.15, 0.085, 0.07, 0.16);
    for (const yy of [0.65, 2.35]) box(METAL, px, yy, back - 0.0575, 0.11, 0.035, 0.115);
  }
  for (let i = 0; i < 2; i++) {
    wallBox(i ? MINT : ACCENT, 0.92 + i * 0.36, 0.23, -back + 0.105, 0.28, 0.46, 0.20, '-z');
    wallBox(DARK, 0.92 + i * 0.36, 0.475, -back + 0.105, 0.30, 0.03, 0.22, '-z');
    wallBox(CREAM, 0.92 + i * 0.36, 0.30, -back + 0.207, 0.11, 0.08, 0.006, '-z');
  }

  // An exhibition plaque and a small wall mailbox beside the main approach.
  wallBox(DOOR, w * 0.2, 1.63, front + 0.0325, 0.79, 0.34, 0.065);
  wallDecal(SIGN, w * 0.2, 1.63, front + 0.072, 0.73, 0.245, '+z', [368, 208, 144, 48]);
  wallBox(ACCENT, w * 0.2, 0.94, front + 0.0625, 0.30, 0.36, 0.125);
  wallBox(DARK, w * 0.2, 1.045, front + 0.131, 0.22, 0.023, 0.012);
  wallBox(BRASS, w * 0.2, 0.91, front + 0.132, 0.07, 0.035, 0.012);

  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
