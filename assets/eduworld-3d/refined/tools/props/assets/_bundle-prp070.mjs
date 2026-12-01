// Shared library-shelf refinements for prp070. The furniture colours below were read
// from each original GLB's vertex colours and encoded for matching sRGB textures.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, metalTexture, drawing } from '../../style.mjs';

const ORIGINAL = {
  shelf: [212, 200, 168],
  oak: [160, 116, 72],
  frame: [92, 116, 124],
};
const rgb = (c) => [...c.map((v) => v / 255), 1];
const toSrgb = (c) => c.map((v) => {
  const linear = v / 255;
  return Math.round(255 * (linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055));
});
const BOX = { res: 1.2, seg: 1, uv: 0.75 };
const DETAIL = { res: 1, seg: 1, uv: 0.4 };
const BOOK_NAMES = ['동화', '과학', '수학', '역사', '미술', '음악', '동물', '그림'];
const LABELS = ['동화책', '과학', '그림책', '추천', '역사', '수학', '미술', '새 책'];
const BOOK_COLOURS = [PALETTE.sky, PALETTE.mint, PALETTE.blush, PALETTE.butter, PALETTE.lilac, PALETTE.peach, PALETTE.sage, PALETTE.teal];

function hex(c) { return `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`; }

async function bookAtlas() {
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">';
  BOOK_COLOURS.forEach((colour, i) => {
    const x = i * 64, dark = colour.map((v) => Math.round(v * 0.62));
    svg += `<rect x="${x}" width="64" height="256" fill="${hex(colour)}"/>`;
    svg += `<rect x="${x + 6}" y="13" width="52" height="8" rx="3" fill="#fff9ed"/>`;
    svg += `<rect x="${x + 6}" y="229" width="52" height="9" rx="3" fill="#fff9ed"/>`;
    svg += `<rect x="${x + 7}" y="28" width="3" height="194" fill="${hex(dark)}" opacity=".28"/>`;
    svg += `<text transform="translate(${x + 34},128) rotate(-90)" font-family="WenQuanYi Zen Hei" font-size="25" fill="${hex(dark)}" text-anchor="middle">${BOOK_NAMES[i]}${i % 2 ? ' 이야기' : ''}</text>`;
    svg += `<circle cx="${x + 48}" cy="51" r="4" fill="#fff9ed" opacity=".8"/>`;
  });
  return drawing(svg + '</svg>', 512, 256);
}

async function labelAtlas() {
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">';
  LABELS.forEach((text, i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 64;
    const edge = ['#90b7b5', '#8eb1c3', '#d3a67b', '#7fa69b'][i % 4];
    svg += `<rect x="${x + 4}" y="${y + 5}" width="120" height="54" rx="9" fill="#fff8e9" stroke="${edge}" stroke-width="4"/>`;
    svg += `<text x="${x + 64}" y="${y + 39}" font-family="WenQuanYi Zen Hei" font-size="25" fill="#574b3e" text-anchor="middle">${text}</text>`;
  });
  return drawing(svg + '</svg>', 512, 128);
}

function titleDecal(material, x, y, z, w, h, facing, index) {
  const p = decal(material, x, y, z, w, h, facing);
  const col = index % 4, row = Math.floor(index / 4), u0 = col / 4, u1 = (col + 1) / 4;
  const v0 = row / 2, v1 = (row + 1) / 2;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

// A low-cost book block with its +z spine sampled from the shared illustrated atlas.
function atlasBook(material, cx, cy, cz, w, h, d, colour) {
  const p = box(material, cx, cy, cz, w, h, d, { uv: 1 });
  const u0 = colour / 8, u1 = (colour + 1) / 8, bodyU = u0 + (u1 - u0) * 0.12;
  // box() emits six four-vertex faces; the fifth face is +z.
  for (let i = 0; i < 24; i++) p.uvs.splice(i * 2, 2, bodyU, 0.5);
  p.uvs.splice(8 * 2, 8, u0, 1, u1, 1, u1, 0, u0, 0);
  return p;
}

function addBook(material, cx, baseY, cz, w, h, d, colour, facesRight = false) {
  const cy = baseY + h / 2;
  const block = atlasBook(material, cx, cy, cz, w, h, d, colour);
  if (facesRight) {
    const about = [cx, cy, cz];
    transform(block, { rotY: 90, about });
  }
  return block;
}

function leafCluster(leafMat, x, baseY, z, scale = 1) {
  const parts = [];
  for (let i = 0; i < 4; i++) {
    const p = box(leafMat, x, baseY + 0.105 * scale, z, 0.014 * scale, 0.105 * scale, 0.024 * scale, { uv: 0.3 });
    transform(p, { rotZ: -42 + i * 21, rotY: i * 72, about: [x, baseY + 0.055 * scale, z] });
    parts.push(p);
  }
  return parts;
}

function addPlant(potMat, leafMat, x, baseY, z, scale = 1) {
  const h = 0.065 * scale, r = 0.036 * scale;
  cylinder(potMat, x, baseY + h / 2, z, r, h, { seg: 10, bevel: 0.004 * scale, res: 1 });
  cylinder(potMat, x, baseY + h - 0.003 * scale, z, r * 1.08, 0.008 * scale, { seg: 10, res: 1 });
  leafCluster(leafMat, x, baseY + h - 0.004 * scale, z, scale);
}

function addBookend(material, x, baseY, z, depth, height = 0.115) {
  box(material, x, baseY + height / 2, z, 0.012, height, depth, { uv: 0.4 });
  box(material, x + 0.018, baseY + 0.003, z, 0.05, 0.006, depth, { uv: 0.4 });
}

function parseModel(short = '') {
  const match = short.match(/-(\d{3})-v\d+$/);
  return match ? Number(match[1]) : 1;
}

async function makeSuspended(row) {
  const { w: W, d: D, h: H } = row, model = parseModel(row.short);
  const boards = model === 1 ? 2 : model === 3 ? 4 : 3;
  const labelStart = model === 1 ? 0 : model === 2 ? 4 : 2;
  const PLANK = 0, METAL = 1, BOOK = 2, LABEL = 3, LEAF = 4, POT = 5;
  const thickness = 0.05, spacing = 0.36;
  const levels = Array.from({ length: boards }, (_, i) => i * spacing);

  for (const y of levels) {
    roundedBox(PLANK, 0, y + thickness / 2, 0, W, thickness, D, 0.008, { ...BOX, res: 0.75, uv: 0.72 });
    // Subtle front edge band and flush printed shelf tag, both staying within the board's outline.
    roundedBox(PLANK, 0, y + thickness / 2, D / 2 - 0.004, W * 0.98, thickness * 0.25, 0.008, 0.003, DETAIL);
    titleDecal(LABEL, -W * 0.235, y + thickness / 2, D / 2, W * 0.22, 0.036, '+z', labelStart + levels.indexOf(y));

    for (const sx of [-1, 1]) {
      const x = sx * W * 0.4194;
      // Small collars meet the board and rods; they do not change the original frame silhouette.
      cylinder(METAL, x, y + thickness + 0.003, 0, 0.017, 0.006, { seg: 10, bevel: 0.001, res: 1 });
      cylinder(METAL, x, y + 0.002, 0, 0.014, 0.004, { seg: 10, res: 1 });
      cylinder(METAL, x, y + thickness / 2, D / 2 - 0.015, 0.004, 0.006, { axis: 'z', seg: 8, res: 1 });
      cylinder(METAL, x, y + thickness / 2, -D / 2 + 0.015, 0.004, 0.006, { axis: 'z', seg: 8, res: 1 });
    }
  }

  // The two continuous suspension rods retain the original mounting positions and height.
  const rodLength = H - 0.03;
  for (const sx of [-1, 1]) {
    const x = sx * W * 0.4194;
    cylinder(METAL, x, (H + 0.03) / 2, 0, 0.012, rodLength, { seg: 12, bevel: 0.002, res: 1 });
    roundedBox(METAL, x, H - 0.014, 0, 0.078, 0.028, 0.044, 0.006, DETAIL);
    for (const dx of [-0.024, 0.024]) cylinder(METAL, x + dx, H - 0.014, 0.022, 0.0045, 0.004, { axis: 'z', seg: 8, res: 1 });
  }

  // Book spines, a small bookend and a potted leafy plant make the shallow display useful.
  levels.forEach((y, rowIndex) => {
    const top = y + thickness, next = levels[rowIndex + 1] ?? Math.min(H - 0.06, top + 0.34);
    const clear = Math.max(0.19, next - top - 0.035), bh = Math.min(0.245, clear * 0.79);
    const count = 7, widths = [];
    for (let i = 0; i < count; i++) widths.push(0.039 + ((i * 7 + rowIndex * 3 + model) % 4) * 0.0045);
    const total = widths.reduce((a, b) => a + b, 0) + (count - 1) * 0.006;
    let x = -total / 2;
    const depth = Math.min(0.14, D * 0.52), z = -0.005;
    for (let i = 0; i < count; i++) {
      const h = bh * (0.72 + ((i * 5 + rowIndex + model) % 5) * 0.055);
      addBook(BOOK, x + widths[i] / 2, top, z, widths[i], h, depth, (i + rowIndex + model) % 8);
      x += widths[i] + 0.006;
    }
    addBookend(METAL, -W * 0.34, top, z, depth * 0.85, Math.min(0.12, clear * 0.55));
    if (rowIndex === boards - 1 || (boards > 2 && rowIndex === 1)) {
      const px = W * 0.30, pz = 0.012;
      addPlant(POT, LEAF, px, top, pz, 0.78);
    } else {
      // A compact horizontal storybook stack beside the standing titles.
      for (let i = 0; i < 2; i++) addBook(BOOK, W * 0.30, top + 0.023 * i + 0.012, 0.0, 0.12 - i * 0.012, 0.024, depth * 0.86, (rowIndex + i + 3) % 8);
    }
  });

  const textures = [
    await woodTexture({ base: toSrgb(ORIGINAL.shelf), grain: 0.018 }, { seed: 19, size: 256, marks: false }),
    await metalTexture(toSrgb(ORIGINAL.frame), { seed: 27, size: 128 }),
    await bookAtlas(),
    await labelAtlas(),
  ];
  return {
    materials: [
      { name: 'Original warm shelf boards', texture: 0 },
      { name: 'Original blue-grey suspension frame', texture: 1 },
      { name: 'Picture-book spines', texture: 2 },
      { name: 'Korean shelf tags', texture: 3 },
      { name: 'Plant leaves', color: rgb(PALETTE.sage) },
      { name: 'Clay planter', color: rgb(PALETTE.peach) },
    ],
    textures,
  };
}

async function makeCorner(row) {
  const { w: W, d: D, h: H } = row, model = parseModel(row.short);
  const shelfLevels = model === 1 ? 3 : model === 3 ? 5 : 4;
  const WOOD = 0, SHELF = 1, METAL = 2, BOOK = 3, LABEL = 4, LEAF = 5, POT = 6;
  const t = 0.045, xSplit = W * 0.198, zSplit = D * 0.36, zBack = D * 0.134;
  const x0 = -W / 2, xA1 = xSplit + t / 2, zB0 = -D / 2, zA1 = D / 2;
  const yLevels = Array.from({ length: shelfLevels }, (_, i) => i * (H - t) / (shelfLevels - 1));

  // Two perpendicular open cases meet at the inner corner: a +z book bay and a +x return bay.
  roundedBox(WOOD, x0 + t / 2, H / 2, (zBack + zA1) / 2, t, H, zA1 - zBack, 0.006, { ...BOX, uv: 0.62 });
  roundedBox(WOOD, xSplit + t / 2, H / 2, (zBack + zA1) / 2, t, H, zA1 - zBack, 0.006, { ...BOX, uv: 0.62 });
  roundedBox(WOOD, (x0 + xA1) / 2, H / 2, zBack + t / 2, xA1 - x0, H, t, 0.006, { ...BOX, uv: 0.62 });

  const xB0 = xSplit, xB1 = W / 2, zB1 = zSplit;
  roundedBox(WOOD, (xB0 + xB1) / 2, H / 2, zB0 + t / 2, xB1 - xB0, H, t, 0.006, { ...BOX, uv: 0.62 });
  roundedBox(WOOD, (xB0 + xB1) / 2, H / 2, zB1 - t / 2, xB1 - xB0, H, t, 0.006, { ...BOX, uv: 0.62 });
  roundedBox(WOOD, xB0 + t / 2, H / 2, (zB0 + zB1) / 2, t, H, zB1 - zB0, 0.006, { ...BOX, uv: 0.62 });

  // The original tan shelf faces remain on the horizontal boards in both wings.
  const boardA = { x: (x0 + xA1) / 2, w: xA1 - x0, z: (zBack + zA1) / 2, d: zA1 - zBack };
  const boardB = { x: (xB0 + xB1) / 2, w: xB1 - xB0, z: (zB0 + zB1) / 2, d: zB1 - zB0 };
  for (const y of yLevels) {
    roundedBox(SHELF, boardA.x, y + t / 2, boardA.z, boardA.w, t, boardA.d, 0.007, { ...BOX, uv: 0.72 });
    roundedBox(SHELF, boardB.x, y + t / 2, boardB.z, boardB.w, t, boardB.d, 0.007, { ...BOX, uv: 0.72 });
    // Labels sit flush on the original cream shelf edges; the board bevel itself supplies the edge band.
    titleDecal(LABEL, x0 + boardA.w * 0.27, y + t / 2, zA1, 0.18, 0.036, '+z', (model + yLevels.indexOf(y)) % 8);
    titleDecal(LABEL, xB1, y + t / 2, zB0 + boardB.d * 0.30, 0.18, 0.036, '+x', (model + yLevels.indexOf(y) + 3) % 8);
  }

  // Visible shelf pins, small connector plates and fasteners follow the warm brown carcass.
  for (let li = 1; li < yLevels.length; li++) {
    const y = yLevels[li] - 0.008;
    for (const z of [zBack + 0.065, zA1 - 0.075]) {
      cylinder(METAL, x0 + t + 0.003, y, z, 0.005, 0.006, { axis: 'x', seg: 8, res: 1 });
      cylinder(METAL, xSplit - 0.003, y, z, 0.005, 0.006, { axis: 'x', seg: 8, res: 1 });
    }
    for (const x of [xB0 + 0.07, xB1 - 0.07]) {
      cylinder(METAL, x, y, zB0 + t + 0.003, 0.005, 0.006, { axis: 'z', seg: 8, res: 1 });
      cylinder(METAL, x, y, zB1 - t - 0.003, 0.005, 0.006, { axis: 'z', seg: 8, res: 1 });
    }
  }
  for (const y of [H * 0.13, H * 0.87]) {
    roundedBox(METAL, xSplit + t / 2, y, zBack + 0.018, 0.026, 0.075, 0.006, 0.003, DETAIL);
    cylinder(METAL, xSplit + t / 2, y, zBack + 0.022, 0.005, 0.004, { axis: 'z', seg: 8, res: 1 });
    cylinder(METAL, xSplit + t / 2, y, zBack + 0.014, 0.005, 0.004, { axis: 'z', seg: 8, res: 1 });
  }

  // Each lower bay gets a varied row of books. Alternate stacks and a leafy pot leave room to browse.
  const bays = yLevels.slice(0, -1);
  bays.forEach((y, rowIndex) => {
    const top = y + t, clear = yLevels[rowIndex + 1] - top - 0.025;
    const maxBook = Math.min(0.31, clear * 0.82);
    const depthA = boardA.d * 0.53, zA = zA1 - depthA / 2 - 0.025;
    const countA = 7, bwA = 0.043, gapA = 0.008;
    const totalA = countA * bwA + (countA - 1) * gapA;
    let ax = boardA.x - totalA / 2;
    for (let i = 0; i < countA; i++) {
      const h = maxBook * (0.67 + ((i * 3 + rowIndex + model) % 5) * 0.065);
      addBook(BOOK, ax + bwA / 2, top, zA, bwA, h, depthA, (i + rowIndex + model) % 8);
      ax += bwA + gapA;
    }
    addBookend(METAL, x0 + 0.075, top, zA, depthA * 0.82, Math.min(0.13, clear * 0.53));

    const depthB = boardB.w * 0.53, xB = xB1 - depthB / 2 - 0.025;
    const countB = 5, bwB = 0.048, gapB = 0.009;
    const totalB = countB * bwB + (countB - 1) * gapB;
    let bz = boardB.z - totalB / 2;
    for (let i = 0; i < countB; i++) {
      const h = maxBook * (0.70 + ((i * 4 + rowIndex + 2) % 4) * 0.065);
      addBook(BOOK, xB, top, bz + bwB / 2, depthB, h, bwB, (i + 3 * rowIndex + 2) % 8, true);
      bz += bwB + gapB;
    }
    addBookend(METAL, xB, top, zB1 - 0.065, depthB * 0.8, Math.min(0.12, clear * 0.5));

    if (rowIndex % 2 === 0) {
      addPlant(POT, LEAF, boardA.x + boardA.w * 0.30, top, boardA.z - 0.02, 0.86);
    } else {
      for (let i = 0; i < 2; i++) addBook(BOOK, boardA.x + boardA.w * 0.32, top + 0.022 * i + 0.011, zA1 - 0.14, 0.14 - i * 0.018, 0.022, 0.12, (rowIndex + i + 5) % 8);
    }
  });

  const textures = [
    await woodTexture({ base: ORIGINAL.oak, grain: 0.035 }, { seed: 31, size: 256, marks: false }),
    await woodTexture({ base: ORIGINAL.shelf, grain: 0.018 }, { seed: 19, size: 256, marks: false }),
    await metalTexture(ORIGINAL.frame, { seed: 27, size: 128 }),
    await bookAtlas(),
    await labelAtlas(),
  ];
  return {
    materials: [
      { name: 'Original warm oak side panels', texture: 0 },
      { name: 'Original ivory shelf boards', texture: 1 },
      { name: 'Blue-grey library fittings', texture: 2 },
      { name: 'Picture-book spines', texture: 3 },
      { name: 'Korean shelf tags', texture: 4 },
      { name: 'Plant leaves', color: rgb(PALETTE.sage) },
      { name: 'Clay planter', color: rgb(PALETTE.peach) },
    ],
    textures: [
      await woodTexture({ base: toSrgb(ORIGINAL.oak), grain: 0.035 }, { seed: 31, size: 256, marks: false }),
      await woodTexture({ base: toSrgb(ORIGINAL.shelf), grain: 0.018 }, { seed: 19, size: 256, marks: false }),
      await metalTexture(toSrgb(ORIGINAL.frame), { seed: 27, size: 128 }),
      await bookAtlas(),
      await labelAtlas(),
    ],
  };
}

export default async function make(row) {
  const short = row.short || row.id || '';
  return short.includes('suspended-shelf') ? makeSuspended(row) : makeCorner(row);
}
