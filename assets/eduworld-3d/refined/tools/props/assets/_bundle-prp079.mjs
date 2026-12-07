import { roundedBox, box, cylinder, decal, transform, texture, fbm, noise } from '../../kit.mjs';
import { PALETTE, labelTexture, drawing } from '../../style.mjs';

// These are the original vertex colours, sampled separately from each source GLB.
const TOP_TONE = [214, 200, 170];
const FRAME_TONE = [92, 118, 124];
const WOOD_TONE = [161, 116, 70];

async function softFinish(base, seed, grain = false) {
  // Source vertex colours are linear; PNG/JPEG base-colour texels are sRGB encoded.
  const encoded = base.map((c) => {
    const linear = c / 255;
    return 255 * (linear <= 0.0031308 ? linear * 12.92 : 1.055 * Math.pow(linear, 1 / 2.4) - 0.055);
  });
  return texture(256, (u, v) => {
    const grainLine = grain ? Math.sin((v + fbm(u, v, 5, seed) * 0.025) * Math.PI * 2 * 20) * 0.012 : 0;
    const mottling = (fbm(u, v, 7, seed + 3) - 0.5) * 0.022 + (noise(u, v, 96, seed + 11) - 0.5) * 0.012;
    const k = 1 + grainLine + mottling;
    return encoded.map((c) => c * k);
  }, { quality: 88 });
}

function ellipseTop(material, cx, y0, cz, rx, rz, height, segments = 32) {
  const positions = [], normals = [], uvs = [], indices = [];
  const y1 = y0 + height, bevel = Math.min(0.009, height * 0.2);
  const profile = [[0.965, y0], [1, y0 + bevel], [1, y1 - bevel], [0.965, y1]];
  const sideBase = 0;
  for (const [scale, y] of profile) for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    positions.push(cx + rx * scale * c, y, cz + rz * scale * s);
    const nx = c / rx, nz = s / rz, n = Math.hypot(nx, nz) || 1;
    normals.push(nx / n, 0, nz / n);
    uvs.push((c * scale + 1) / 2, (s * scale + 1) / 2);
  }
  const ring = segments + 1;
  for (let r = 0; r < profile.length - 1; r++) for (let i = 0; i < segments; i++) {
    const a = sideBase + r * ring + i, b = a + 1, c = b + ring, d = a + ring;
    indices.push(a, d, c, a, c, b);
  }
  const bottomCenter = positions.length / 3;
  positions.push(cx, y0, cz); normals.push(0, -1, 0); uvs.push(0.5, 0.5);
  const bottomRing = positions.length / 3;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    positions.push(cx + rx * 0.965 * c, y0, cz + rz * 0.965 * s);
    normals.push(0, -1, 0); uvs.push((c * 0.965 + 1) / 2, (s * 0.965 + 1) / 2);
  }
  const topCenter = positions.length / 3;
  positions.push(cx, y1, cz); normals.push(0, 1, 0); uvs.push(0.5, 0.5);
  const topRing = positions.length / 3;
  for (let i = 0; i <= segments; i++) {
    const a = (i / segments) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    positions.push(cx + rx * 0.965 * c, y1, cz + rz * 0.965 * s);
    normals.push(0, 1, 0); uvs.push((c * 0.965 + 1) / 2, (s * 0.965 + 1) / 2);
  }
  for (let i = 0; i < segments; i++) {
    indices.push(bottomCenter, bottomRing + i, bottomRing + i + 1);
    indices.push(topCenter, topRing + i + 1, topRing + i);
  }
  const xs = positions.filter((_, i) => i % 3 === 0), ys = positions.filter((_, i) => i % 3 === 1), zs = positions.filter((_, i) => i % 3 === 2);
  const part = {
    material, positions, normals, uvs, indices,
    box: { min: [Math.min(...xs), Math.min(...ys), Math.min(...zs)], max: [Math.max(...xs), Math.max(...ys), Math.max(...zs)] },
  };
  return part;
}

function createEllipseTop(material, cx, y0, cz, rx, rz, height, segments = 32) {
  // A matching kit box gives this mesh a registered home, then the rounded box is replaced with the ellipse.
  const p = roundedBox(material, cx, y0 + height / 2, cz, rx * 2, height, rz * 2, Math.min(height / 3, 0.012), { seg: 1, res: 1 });
  const e = ellipseTop(material, cx, y0, cz, rx, rz, height, segments);
  Object.assign(p, e);
  return p;
}

function screw(material, x, y, z, radius = 0.006, length = 0.004) {
  cylinder(material, x, y, z, radius, length, { axis: 'z', seg: 8, bevel: 0.001, res: 0.2 });
}

function tableProps(row, w, d, h, kind) {
  const TOP = 0, FRAME = 1, RUBBER = 2, METAL = 3, LABEL = 4, ICON = 5;
  const plate = 0.06, columnBottom = kind === 'pedestal' ? 0.10 : 0.11;
  const baseTop = h - plate;
  if (kind === 'round') createEllipseTop(TOP, 0, baseTop, 0, w / 2, d / 2, plate, 36);
  else roundedBox(TOP, 0, h - plate / 2, 0, w, plate, d, 0.024, { seg: 2, res: 0.16, uv: 0.7 });

  // A flush inset menu mark on the top and a small identification plaque on the post.
  decal(LABEL, -w * 0.25, h, d * 0.22, 0.19, 0.065, 'up');
  decal(ICON, w * 0.24, h, -d * 0.22, 0.09, 0.09, 'up');
  for (const sx of [-1, 1]) screw(METAL, sx * Math.min(w * 0.34, 0.27), h - 0.031, d / 2 - 0.0015, 0.005, 0.003);

  if (kind === 'pedestal') {
    cylinder(FRAME, 0, 0.052, 0, 0.116, 0.104, { axis: 'y', seg: 24, bevel: 0.012, res: 0.18 });
    cylinder(RUBBER, 0, 0.006, 0, 0.098, 0.012, { axis: 'y', seg: 24, bevel: 0.003, res: 0.2 });
    roundedBox(FRAME, 0, (columnBottom + baseTop) / 2, 0, 0.074, baseTop - columnBottom, 0.078, 0.012, { seg: 2, res: 0.18, uv: 0.45 });
    for (const y of [0.12, h - 0.14]) roundedBox(FRAME, 0, y, 0, 0.087, 0.014, 0.091, 0.004, { seg: 1, res: 0.2 });
    for (let i = 0; i < 4; i++) screw(METAL, (i % 2 ? 1 : -1) * 0.031, 0.082, (i < 2 ? 1 : -1) * 0.031, 0.004, 0.003);
  } else {
    const armLength = kind === 'radial-square' ? 0.29 : 0.285;
    const armWidth = 0.038;
    cylinder(FRAME, 0, 0.062, 0, 0.092, 0.086, { axis: 'y', seg: 20, bevel: 0.01, res: 0.2 });
    for (const a of [0, 90, 180, 270]) {
      const arm = roundedBox(FRAME, armLength / 2, 0.047, 0, armLength, 0.042, armWidth, 0.011, { seg: 2, res: 0.16 });
      transform(arm, { rotY: -a, about: [0, 0, 0] });
      const radians = (a * Math.PI) / 180, x = Math.cos(radians) * armLength * 0.83, z = Math.sin(radians) * armLength * 0.83;
      roundedBox(RUBBER, x, 0.013, z, 0.065, 0.026, 0.052, 0.009, { seg: 1, res: 0.2 });
      screw(METAL, x * 0.74, 0.07, z * 0.74, 0.005, 0.003);
    }
    roundedBox(FRAME, 0, (columnBottom + baseTop) / 2, 0, 0.073, baseTop - columnBottom, 0.078, 0.012, { seg: 2, res: 0.18, uv: 0.45 });
    for (const y of [0.13, h - 0.14]) roundedBox(FRAME, 0, y, 0, 0.087, 0.014, 0.091, 0.004, { seg: 1, res: 0.2 });
  }
  // Tiny service tag on the front side of the post; its texture matches the café menu sticker.
  decal(LABEL, 0, h - 0.20, kind === 'pedestal' ? 0.040 : 0.040, 0.055, 0.032, '+z');
  return { TOP, FRAME, RUBBER, METAL, LABEL };
}

async function makeTable(row) {
  const { w, d, h, short } = row;
  const kind = short.endsWith('001-v1') ? 'pedestal' : short.endsWith('003-v1') ? 'radial-square' : 'round';
  const M = tableProps(row, w, d, h, kind);
  const materials = [
    { name: 'Warm ivory café top', texture: 0 },
    { name: 'Original blue-grey pedestal', texture: 1 },
    { name: 'Soft floor glides', color: [0.24, 0.25, 0.24, 1] },
    { name: 'Small brushed fasteners', color: [0.72, 0.67, 0.52, 1] },
    { name: 'Korean menu and service tags', texture: 2 },
    { name: 'Tea coaster emblem', texture: 3 },
  ];
  const textures = [
    await softFinish(TOP_TONE, 17, false),
    await softFinish(FRAME_TONE, 29, true),
    await labelTexture([{ text: '오늘의 차', size: 38 }, { text: '따뜻하게 준비했어요', size: 23, color: '#795d43' }], { paper: '#efe2c7', border: '#a77b54', radius: 12, out: [256, 112] }),
    await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#eee5d5"/><circle cx="64" cy="64" r="51" fill="none" stroke="#967553" stroke-width="4"/><path d="M42 58h34v20a13 13 0 0 1-13 13h-8a13 13 0 0 1-13-13zM76 64h8a8 8 0 0 1 0 16h-9" fill="none" stroke="#806344" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M52 47c-6-8 7-9 2-18m14 18c-6-8 7-9 2-18" fill="none" stroke="#a77b54" stroke-width="4" stroke-linecap="round"/></svg>', 128, 128),
  ];
  void M;
  return { materials, textures };
}

function smallTray(materials, x, y, z, w, d, accentMaterial, divisions = true) {
  const [BODY, LINER] = materials;
  roundedBox(BODY, x, y + 0.014, z, w, 0.024, d, 0.008, { seg: 1, res: 0.45, uv: 0.28 });
  box(LINER, x, y + 0.027, z, w - 0.018, 0.006, d - 0.018, { uv: 0.28 });
  for (const sx of [-1, 1]) box(BODY, x + sx * (w / 2 - 0.009), y + 0.034, z, 0.009, 0.014, d - 0.018);
  if (divisions) {
    box(accentMaterial, x, y + 0.035, z, 0.009, 0.011, d - 0.028);
  }
}

async function makeReturn(row) {
  const { w: W, d: D, h: H, short } = row;
  const WOOD = 0, IVORY = 1, STEEL = 2, RUBBER = 3, LABEL = 4, DISH = 5;
  const sideT = Math.max(0.03, Math.min(0.04, W * 0.03));
  const topT = 0.09, bodyTop = H - topT, bodyBottom = 0.026, bodyHeight = bodyTop - bodyBottom;
  const insideW = W - 2 * sideT, insideD = D - 0.045;
  const boxOpt = { seg: 1, res: 0.5, uv: 0.52 };

  // Original warm wood carcass: two cheeks and a closed rear, with all working openings toward +z.
  for (const sx of [-1, 1]) roundedBox(WOOD, sx * (W / 2 - sideT / 2), (bodyBottom + bodyTop) / 2, 0, sideT, bodyHeight, D - 0.024, 0.009, boxOpt);
  roundedBox(WOOD, 0, (bodyBottom + bodyTop) / 2, -D / 2 + 0.024, insideW, bodyHeight, 0.036, 0.006, boxOpt);
  roundedBox(IVORY, 0, H - topT / 2, 0, W, topT, D, 0.024, { seg: 2, res: 0.48, uv: 0.65 });

  const shelves = [0.05, 0.405, 0.755];
  const shelfT = 0.04;
  for (const y of shelves) roundedBox(IVORY, 0, y, 0.005, insideW, shelfT, insideD, 0.008, boxOpt);

  const columns = short.endsWith('003-v1') ? 3 : short.endsWith('002-v1') ? 2 : 1;
  const floorTop = shelves[0] + shelfT / 2;
  const ceiling = bodyTop - 0.005;
  for (let i = 1; i < columns; i++) {
    const x = -insideW / 2 + (insideW * i) / columns;
    roundedBox(WOOD, x, (floorTop + ceiling) / 2, -0.003, 0.026, ceiling - floorTop, insideD, 0.006, boxOpt);
    // A little ivory edge band where the vertical module meets the shelf fronts.
    for (const y of shelves.slice(1)) roundedBox(IVORY, x, y, D / 2 - 0.031, 0.03, shelfT * 0.76, 0.018, 0.004, { seg: 1, res: 0.2 });
  }

  // Three shallow rows of sorted cafeteria trays. The model's shelves stay visible around each stack.
  const centers = Array.from({ length: columns }, (_, i) => -insideW / 2 + insideW * (i + 0.5) / columns);
  const cellWidth = insideW / columns;
  for (let level = 0; level < shelves.length; level++) {
    const shelfTop = shelves[level] + shelfT / 2 + 0.002;
    for (let c = 0; c < columns; c++) {
      const count = columns === 1 ? 2 : 1;
      for (let item = 0; item < count; item++) {
        const offset = columns === 1 ? (item === 0 ? -0.25 : 0.25) * insideW : (level % 2 ? -0.025 : 0.025) * cellWidth;
        const trayW = Math.min(columns === 1 ? 0.31 : 0.29, cellWidth * (columns === 1 ? 0.42 : 0.70));
        const trayD = Math.min(0.25, insideD * 0.54);
        const x = centers[c] + offset;
        const z = (level + c) % 2 ? -0.045 : 0.05;
        smallTray([STEEL, IVORY], x, shelfTop, z, trayW, trayD, DISH, (level + c) % 2 === 0);
        if ((level + c) % 2 === 0) {
          const cupX = x + trayW * 0.22, cupZ = z + trayD * 0.17;
          cylinder(DISH, cupX, shelfTop + 0.067, cupZ, 0.026, 0.07, { axis: 'y', seg: 10, bevel: 0.004, res: 0.2 });
          cylinder(IVORY, cupX, shelfTop + 0.104, cupZ, 0.022, 0.003, { axis: 'y', seg: 10, res: 0.2 });
        }
      }
    }
  }

  // Bolts, discreet rubber feet, shelf-pin rows, and a front-facing Korean return sign.
  for (const sx of [-1, 1]) for (const zsign of [-1, 1]) {
    roundedBox(RUBBER, sx * (W / 2 - 0.075), 0.013, zsign * (D / 2 - 0.07), 0.058, 0.026, 0.052, 0.009, { seg: 1, res: 0.2 });
    screw(STEEL, sx * (W / 2 - sideT / 2), H - topT / 2, D / 2 - 0.018, 0.006, 0.003);
  }
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 3; i++) roundedBox(STEEL, sx * (W / 2 - sideT - 0.006), 0.27 + i * 0.11, D / 2 - 0.012, 0.012, 0.012, 0.006, 0.003, { seg: 1, res: 0.2 });
  }
  decal(LABEL, 0, H - topT / 2, D / 2, Math.min(0.38, W * 0.34), 0.066, '+z');

  const sign = short.endsWith('003-v1')
    ? [{ text: '식판 · 컵 반납', size: 34 }, { text: '3단 정리', size: 23, color: '#795d43' }]
    : short.endsWith('002-v1')
      ? [{ text: '식판 반납대', size: 36 }, { text: '나눠 담아 주세요', size: 22, color: '#795d43' }]
      : [{ text: '식판 반납', size: 38 }, { text: '고맙습니다', size: 23, color: '#795d43' }];
  const materials = [
    { name: 'Original warm timber', texture: 0 },
    { name: 'Original soft ivory shelves', texture: 1 },
    { name: 'Tray rims and fasteners', color: [0.70, 0.72, 0.72, 1] },
    { name: 'Recessed rubber feet', color: [0.24, 0.25, 0.24, 1] },
    { name: 'Korean sorting label', texture: 2 },
    { name: 'School tray accents', color: [PALETTE.sky[0] / 255, PALETTE.sky[1] / 255, PALETTE.sky[2] / 255, 1] },
  ];
  const textures = [
    await softFinish(WOOD_TONE, 41, true),
    await softFinish(TOP_TONE, 53, false),
    await labelTexture(sign, { paper: '#efe2c7', border: '#a77b54', radius: 10, out: [256, 112] }),
  ];
  return { materials, textures };
}

export default async function make(row) {
  if (row.short.includes('standing-bar-table')) return makeTable(row);
  if (row.short.includes('tray-return')) return makeReturn(row);
  throw new Error(`Unsupported prop in prp079 bundle: ${row.short}`);
}
