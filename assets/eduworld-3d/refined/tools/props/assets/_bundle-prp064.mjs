import { allParts, box, cylinder, decal, roundedBox } from '../../kit.mjs';
import { PALETTE, drawing, labelTexture, metalTexture, paintTexture, woodTexture } from '../../style.mjs';

const WOOD_LIGHT = [0.839, 0.784, 0.665];
const WOOD_DARK = [0.631, 0.456, 0.275];
const HANDLE_COLOUR = [0.361, 0.462, 0.485];

const sourceRgb = (colour) => colour.map((v) => Math.round((v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) * 255));

async function commonTextures(faceColour) {
  // The cabinets use the source's warm tan carcass; rack shelves retain the source ivory.
  const woodBase = faceColour ? WOOD_DARK : WOOD_LIGHT;
  const wood = await woodTexture({ base: sourceRgb(woodBase), grain: faceColour ? 0.006 : 0.012 }, { seed: 84, size: 128, marks: false });
  const darkWood = await woodTexture({ base: sourceRgb(WOOD_DARK), grain: 0.008 }, { seed: 89, size: 128, marks: false });
  const paint = faceColour ? await paintTexture(sourceRgb(faceColour), { seed: 94, size: 128, chips: 1.1 }) : null;
  const metal = await metalTexture(sourceRgb(HANDLE_COLOUR), { seed: 97, size: 128 });
  const label = await labelTexture([{ text: '미술·음악 자료', size: 39 }, { text: '분류 보관', size: 32, color: '#746653' }], {
    width: 320, height: 140, paper: '#fffaf0', border: '#b69c70', out: [128, 64],
  });
  const art = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="160" height="100"><rect width="160" height="100" fill="#c9e7ee"/><circle cx="125" cy="22" r="13" fill="#f3c961"/><path d="M0 74 Q35 45 68 75 T160 65 V100 H0Z" fill="#8cbf8a"/><path d="M50 74V49L76 30 103 49V75Z" fill="#e99d83"/><path d="M69 75V57H84V75Z" fill="#f5e7bb"/><path d="M18 18h32M22 25h24" stroke="#f8f4e8" stroke-width="3" stroke-linecap="round"/></svg>', 160, 100);
  return { wood, darkWood, paint, metal, label, art };
}

const material = (name, texture) => ({ name, texture });

function pullBracket(material, cx, cy, faceZ, frontZ, width, height) {
  const stem = 0.009;
  const left = cx - width / 2;
  const right = cx + width / 2;
  const back = frontZ - 0.008;
  const outline = [
    [left, faceZ], [left + stem, faceZ], [left + stem, back], [right - stem, back],
    [right - stem, faceZ], [right, faceZ], [right, frontZ], [left, frontZ],
  ];
  const P = [], N = [], U = [], I = [];
  const bottom = cy - height / 2, top = cy + height / 2;
  for (const [x, z] of outline) { P.push(x, top, z); N.push(0, 1, 0); U.push(x / 0.2, z / 0.2); }
  for (const [x, z] of outline) { P.push(x, bottom, z); N.push(0, -1, 0); U.push(x / 0.2, z / 0.2); }
  for (let i = 1; i < outline.length - 1; i++) I.push(0, i + 1, i, 8, 8 + i, 8 + i + 1);
  for (let i = 0; i < outline.length; i++) {
    const j = (i + 1) % outline.length;
    const dx = outline[j][0] - outline[i][0], dz = outline[j][1] - outline[i][1];
    const length = Math.hypot(dx, dz) || 1;
    const normal = [dz / length, 0, -dx / length];
    const base = P.length / 3;
    P.push(outline[i][0], bottom, outline[i][1], outline[i][0], top, outline[i][1], outline[j][0], top, outline[j][1], outline[j][0], bottom, outline[j][1]);
    for (let v = 0; v < 4; v++) { N.push(...normal); U.push(v === 0 || v === 1 ? outline[i][0] / 0.2 : outline[j][0] / 0.2, v < 2 ? bottom / 0.2 : top / 0.2); }
    I.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const xs = outline.map(([x]) => x), zs = outline.map(([, z]) => z);
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: {
    min: [Math.min(...xs), bottom, Math.min(...zs)], max: [Math.max(...xs), top, Math.max(...zs)],
  } });
}

export async function makeMusicCabinet(row) {
  const variants = {
    'interior-200-sheet-music-cabinet-001-v1': { columns: 2, rows: 5, face: [0.474, 0.597, 0.638] },
    'interior-200-sheet-music-cabinet-002-v1': { columns: 3, rows: 7, face: [0.533, 0.597, 0.392] },
    'interior-200-sheet-music-cabinet-003-v1': { columns: 4, rows: 8, face: [0.672, 0.503, 0.571] },
  };
  const look = variants[row.short];
  if (!look) throw new Error(`Unknown sheet-music cabinet: ${row.short}`);

  const { w: W, d: D, h: H } = row;
  const { columns, rows } = look;
  const t = 0.04;
  const bodyFront = D / 2 - 0.068;
  const bodyDepth = D - 0.068;
  const bodyZ = -0.034;
  const drawerDepth = 0.036;
  const drawerZ = D / 2 - 0.056;
  const wood = 0, dark = 1, face = 2, metal = 3, label = 4;

  for (const sx of [-1, 1]) {
    box(wood, sx * (W / 2 - t / 2), H / 2, bodyZ, t, H, bodyDepth, { uv: 0.8 });
  }
  box(wood, 0, H - t / 2, bodyZ, W - 2 * t, t, bodyDepth, { uv: 0.8 });
  box(wood, 0, t / 2, bodyZ, W - 2 * t, t, bodyDepth, { uv: 0.8 });
  box(dark, 0, H / 2, -D / 2 + t / 2, W - 2 * t, H - 2 * t, t, { uv: 0.8 });

  const innerBack = -D / 2 + t;
  const innerFront = bodyFront - 0.012;
  const cavityDepth = innerFront - innerBack;
  const cavityZ = (innerFront + innerBack) / 2;
  for (let c = 1; c < columns; c++) {
    const x = -W / 2 + t + (W - 2 * t) * c / columns;
    box(wood, x, H / 2, cavityZ, 0.016, H - 2 * t, cavityDepth, { uv: 0.7 });
  }

  const gapY = Math.max(0.022, H * 0.018);
  const marginY = 0.013;
  const drawerH = (H - 2 * marginY - gapY * (rows - 1)) / rows;
  for (let r = 1; r < rows; r++) {
    const y = marginY + r * drawerH + (r - 0.5) * gapY;
    box(wood, 0, y, cavityZ, W - 2 * t, 0.018, cavityDepth, { uv: 0.8 });
    decal(wood, 0, y, -D / 2, W - 2 * t, 0.014, '-z');
    for (const sx of [-1, 1]) {
      decal(wood, sx * W / 2, y, bodyZ, bodyDepth - 0.04, 0.014, sx > 0 ? '+x' : '-x');
    }
  }

  const gapX = Math.max(0.014, W * 0.015);
  const marginX = 0.013;
  const drawerW = (W - 2 * marginX - gapX * (columns - 1)) / columns;
  for (let r = 0; r < rows; r++) {
    const y = marginY + r * (drawerH + gapY) + drawerH / 2;
    for (let c = 0; c < columns; c++) {
      const x = -W / 2 + marginX + c * (drawerW + gapX) + drawerW / 2;
      roundedBox(face, x, y, drawerZ, drawerW, drawerH, drawerDepth, 0.0045, { seg: 1, res: 1, uv: 0.7 });

      const pullW = Math.min(0.17, drawerW * 0.48);
      const faceZ = D / 2 - 0.056 + drawerDepth / 2;
      pullBracket(metal, x, y, faceZ, D / 2, pullW, 0.01);
      for (const side of [-1, 1]) {
        decal(metal, x + side * pullW * 0.39, y, faceZ + 0.0002, 0.01, 0.014, '+z');
      }
    }
  }

  // Low rubber glides sit within the original footprint.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(dark, sx * (W / 2 - 0.055), 0.008, sz * (D / 2 - 0.052), 0.06, 0.016, 0.055, 0.004, { seg: 1, res: 1 });
  }

  // One category plate on the visible right end and tiny service fasteners on the top rail.
  box(metal, W / 2 - 0.002, H - 0.095, 0, 0.004, 0.078, 0.15, { uv: 0.2 });
  decal(label, W / 2 + 0.0002, H - 0.095, 0, 0.13, 0.064, '+x');
  for (const sx of [-1, 1]) {
    box(metal, sx * (W / 2 - 0.026), H - 0.022, bodyFront - 0.001, 0.008, 0.008, 0.002, { uv: 0.2 });
  }
  cylinder(metal, W / 2 - 0.0015, 0.075, 0, 0.009, 0.003, { axis: 'x', seg: 8, res: 1 });

  const textures = await commonTextures(look.face);
  return {
    materials: [material('Birch carcass', 0), material('Warm wood rails', 1), material('Original painted drawer faces', 2), material('Original cool metal pulls', 3), material('Korean category label', 4)],
    textures: [textures.wood, textures.darkWood, textures.paint, textures.metal, textures.label],
    bake: { strength: 0.22, far: 0.16 },
  };
}

export async function makeDryingRack(row) {
  const shelfCounts = {
    'interior-200-drying-rack-001-v1': 9,
    'interior-200-drying-rack-002-v1': 11,
    'interior-200-drying-rack-003-v1': 13,
  };
  const shelves = shelfCounts[row.short];
  if (!shelves) throw new Error(`Unknown artwork drying rack: ${row.short}`);

  const { w: W, d: D, h: H } = row;
  const thickness = 0.045;
  const sideT = 0.038;
  const backT = 0.018;
  const wood = 0, dark = 1, metal = 2, label = 3, art = 4, rubber = 8;

  box(dark, 0, H / 2, -D / 2 + backT / 2, W - 2 * sideT, H, backT, { uv: 0.9 });
  for (const sx of [-1, 1]) {
    box(dark, sx * (W / 2 - sideT / 2), H / 2, 0, sideT, H, D, { uv: 0.9 });
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    roundedBox(rubber, sx * (W / 2 - sideT / 2), 0.009, sz * (D / 2 - 0.05), sideT - 0.004, 0.018, 0.075, 0.006, { seg: 1, res: 1 });
  }

  const pitch = (H - thickness) / (shelves - 1);
  const artHeight = Math.min(0.12, pitch - thickness - 0.012);
  const artTiers = new Set([2, Math.floor(shelves / 2), shelves - 3]);
  for (let i = 0; i < shelves; i++) {
    const y = i * pitch;
    roundedBox(wood, 0, y + thickness / 2, 0, W, thickness, D, 0.004, { seg: 1, res: 1, uv: 0.8 });
    if (i > 0 && i < shelves) {
      const lineY = y + thickness / 2;
      decal(wood, 0, lineY, -D / 2, W - 2 * sideT, 0.014, '-z');
      for (const sx of [-1, 1]) {
        decal(wood, sx * W / 2, lineY, 0, D - 0.04, 0.014, sx > 0 ? '+x' : '-x');
      }
    }

    if (i > 0) {
      for (const sx of [-1, 1]) {
        const innerX = sx * (W / 2 - sideT - 0.021);
        box(metal, innerX, y - 0.012, D / 2 - 0.075, 0.012, 0.024, 0.018, { uv: 0.2 });
        box(metal, innerX - sx * 0.014, y - 0.022, D / 2 - 0.075, 0.04, 0.008, 0.018, { uv: 0.2 });
      }
    }
    if (i > 0 && i < shelves) {
      for (const sx of [-1, 1]) {
        box(metal, sx * (W / 2 - sideT / 2), y + 0.025, D / 2 - 0.003, 0.008, 0.008, 0.006, { uv: 0.2 });
      }
    }

    if (artTiers.has(i) && i < shelves - 1) {
      const top = y + thickness;
      const paperZ = -D / 2 + backT + 0.004;
      const paperW = Math.min(0.2, W * 0.2);
      for (const side of [-1, 1]) {
        const x = side * paperW * 0.56;
        const paperBottom = top + 0.004;
        box(wood, x, paperBottom + artHeight / 2, paperZ + 0.002, paperW, artHeight, 0.004, { uv: 0.3 });
        decal(art, x, paperBottom + artHeight / 2, paperZ + 0.0042, paperW * 0.94, artHeight * 0.92, '+z');
        box(metal, x - side * paperW * 0.4, paperBottom + artHeight - 0.008, paperZ + 0.009, 0.008, 0.014, 0.008, { uv: 0.2 });
      }
    }
  }

  // Three washable paint pots on a lower tray-like shelf, all kept below the next tier.
  const paintShelf = 1;
  const potBase = paintShelf * pitch + thickness;
  const potColours = [PALETTE.peach, PALETTE.sky, PALETTE.sage];
  for (let i = 0; i < potColours.length; i++) {
    const x = (i - 1) * 0.045;
    const potMat = 5 + i;
    cylinder(potMat, x, potBase + 0.02, D / 2 - 0.11, 0.018, 0.04, { axis: 'y', seg: 8, res: 0.1, bevel: 0.002 });
    cylinder(2, x, potBase + 0.042, D / 2 - 0.11, 0.019, 0.006, { axis: 'y', seg: 8, res: 0.1, bevel: 0.001 });
  }

  const textures = await commonTextures(null);
  return {
    materials: [
      material('Original ivory wood shelves', 0), material('Original warm frame', 1), material('Brackets and fasteners', 2),
      material('Korean rack label', 3), material('Children artwork samples', 4),
      ...potColours.map((colour, i) => ({ name: `Watercolour pot ${i + 1}`, color: [...colour.map((v) => v / 255), 1] })),
      { name: 'Rubber floor glides', color: [0.22, 0.23, 0.23, 1] },
    ],
    textures: [textures.wood, textures.darkWood, textures.metal, textures.label, textures.art],
    bake: { strength: 0.24, far: 0.18 },
  };
}
