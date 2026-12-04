import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, roofTexture, drawing } from '../../style.mjs';
import { originalParts, appendOriginal, roofSurface } from './_bundle-bld094-original.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const small = { seg: 1, res: 10 };
const tube = { seg: 8, res: 10 };
const near = (a, b) => Math.abs(a - b) < 0.006;

// Identical atlases and material textures are reused by all four models.
async function atlases() {
  const cream = hex(P.ivory), gold = hex(P.butter), navy = hex(P.navy);
  const looks = [
    { name: '건어물가게', line: '국산 멸치 · 황태 · 다시마', bg: mix(P.teal, P.navy, 0.34), fish: true },
    { name: '건어물가게', line: '바다의 맛을 담은 동네 가게', bg: mix(P.clay, WOODS.walnut.base, 0.25), fish: true },
    { name: '견과·말린과일가게', line: '매일 고소하게 · 조금씩 담아요', bg: WOODS.walnut.base },
    { name: '견과·말린과일가게', line: '견과 한 줌 · 과일 한 봉지', bg: mix(P.teal, P.navy, 0.4) },
  ];
  const signs = looks.map((look, i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 84;
    const emblem = look.fish
      ? `<path d="M14 25 Q29 11 44 25 Q29 39 14 25 M43 25 L52 16 V34 Z" fill="${gold}"/><circle cx="22" cy="23" r="2" fill="${navy}"/>`
      : `<ellipse cx="30" cy="26" rx="16" ry="13" fill="${gold}"/><path d="M30 14 Q21 24 30 38 M30 14 Q39 25 30 38" fill="none" stroke="${hex(P.clay)}" stroke-width="2"/>`;
    return `<g transform="translate(${x} ${y})"><rect width="256" height="84" fill="${hex(look.bg)}"/><rect x="4" y="4" width="248" height="76" rx="5" fill="none" stroke="${gold}" stroke-width="2"/>${emblem}<text x="150" y="34" text-anchor="middle" font-size="${look.fish ? 31 : 22}" font-weight="bold" fill="${cream}">${look.name}</text><path d="M16 48 H240" stroke="${gold}" stroke-width="1"/><text x="128" y="69" text-anchor="middle" font-size="13" fill="${cream}">${look.line}</text></g>`;
  }).join('');
  const mini = [
    [0, 168, 96, 40, '12-10', P.navy, P.ivory], [96, 168, 96, 40, '12-11', P.navy, P.ivory],
    [192, 168, 104, 40, '영업중', P.ivory, mix(P.teal, P.navy, 0.3)],
    [296, 168, 104, 40, '준비실', P.ivory, P.navy], [400, 168, 112, 40, '주문 · 포장', P.ivory, P.clay],
    [0, 208, 128, 48, '국산 멸치 · 황태', P.navy, P.butter],
    [128, 208, 128, 48, '고소한 견과 한 줌', P.navy, P.butter],
    [256, 208, 128, 48, '오늘도 반가워요', P.navy, P.ivory],
    [384, 208, 128, 48, '분리수거', P.ivory, P.teal],
  ].map(([x, y, w, h, text, color, bg]) => `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="${hex(bg)}"/><rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="4" fill="none" stroke="${hex(color)}"/><text x="${w / 2}" y="${h * 0.66}" text-anchor="middle" font-size="${w === 128 ? 13 : 21}" font-weight="bold" fill="${hex(color)}">${text}</text></g>`).join('');
  const label = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${signs}${mini}</g></svg>`, 512, 256);

  const glass = '#9fcfc5';
  const productRows = [false, true].map((nuts, row) => {
    let goods = '';
    for (let i = 0; i < 8; i++) {
      const x = 7 + i * 31, color = hex([P.butter, P.clay, P.sage, P.peach][i % 4]);
      goods += `<rect x="${x}" y="21" width="23" height="52" rx="3" fill="${color}" stroke="${hex(P.navy)}" stroke-width="1.5"/><rect x="${x - 1}" y="16" width="25" height="8" rx="2" fill="${hex(P.ivory)}"/><rect x="${x + 3}" y="42" width="17" height="17" rx="1" fill="${hex(P.ivory)}"/>`;
      if (nuts) goods += `<ellipse cx="${x + 8}" cy="35" rx="3" ry="4" fill="${hex(WOODS.walnut.base)}"/><ellipse cx="${x + 16}" cy="32" rx="3" ry="4" fill="${hex(WOODS.oak.base)}"/><path d="M${x + 6} 65 l5 -4 l6 5" fill="none" stroke="${hex(WOODS.walnut.base)}" stroke-width="3"/>`;
      else goods += `<path d="M${x + 4} 34 Q${x + 11} 25 ${x + 18} 34 Q${x + 11} 41 ${x + 4} 34 M${x + 17} 34 l4 -4 v8 Z" fill="${hex(P.navy)}"/>`;
      goods += `<text x="${x + 11}" y="54" text-anchor="middle" font-size="7" fill="${hex(P.navy)}">${nuts ? ['호두', '대추', '아몬드', '살구'][i % 4] : ['멸치', '새우', '다시마', '황태'][i % 4]}</text>`;
    }
    return `<g transform="translate(0 ${row * 96})"><rect width="256" height="96" fill="${glass}"/>${goods}<rect x="0" y="74" width="256" height="9" fill="${hex(WOODS.oak.base)}"/><rect x="0" y="84" width="256" height="12" fill="${hex(P.cream)}"/><text x="128" y="93" text-anchor="middle" font-size="8" fill="${hex(P.navy)}">${nuts ? '정성껏 고른 견과와 말린 과일' : '바다에서 온 건강한 먹거리'}</text></g>`;
  }).join('');
  const menus = [false, true].map((nuts, i) => `<g transform="translate(${i * 128} 192)"><rect width="128" height="64" fill="${hex(P.navy)}"/><rect x="3" y="3" width="122" height="58" rx="3" fill="none" stroke="${cream}"/><text x="64" y="19" text-anchor="middle" font-size="13" fill="${gold}">${nuts ? '오늘의 한 줌' : '오늘의 바다'}</text><text x="64" y="37" text-anchor="middle" font-size="11" fill="${cream}">${nuts ? '호두 · 아몬드' : '멸치 · 황태'}</text><text x="64" y="53" text-anchor="middle" font-size="9" fill="${cream}">${nuts ? '말린 과일도 있어요' : '국산 건어물 있어요'}</text></g>`).join('');
  const merchandise = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${productRows}${menus}</g></svg>`, 256, 256);
  return [label, merchandise, await woodTexture('oak', { size: 128, marks: false }), await roofTexture(P.navy, { size: 256, rows: 6 })];
}

function atlasDecal(material, x, y, z, w, h, facing, rect, textureSize = [512, 256]) {
  const part = decal(material, x, y, z, w, h, facing);
  const [rx, ry, rw, rh] = rect;
  part.uvs = part.uvs.map((v, i) => i % 2 ? (ry + v * rh) / textureSize[1] : (rx + v * rw) / textureSize[0]);
  return part;
}

export default async function make(row) {
  const expanded = row.short.includes('-b-'), nuts = row.short.includes('-11-');
  const look = (nuts ? 2 : 0) + (expanded ? 1 : 0);
  const wall = nuts ? (expanded ? mix(P.mint, P.cream, 0.35) : mix(P.butter, P.cream, 0.45)) : (expanded ? mix(P.peach, P.ivory, 0.3) : P.cream);
  const door = nuts ? (expanded ? mix(P.teal, P.navy, 0.3) : mix(P.sage, P.teal, 0.55)) : (expanded ? P.navy : mix(P.teal, P.navy, 0.27));
  const materials = [];
  const flat = (name, color, alpha) => { const id = materials.length; materials.push({ name, color: Array.isArray(color) && color.length === 4 ? color : linear(color), ...(alpha ? { alpha } : {}) }); return id; };
  const textured = (name, texture) => { const id = materials.length; materials.push({ name, texture }); return id; };
  const WALL = flat('Smooth painted shop plaster', wall), TRIM = flat('Ivory frames and stone lintels', P.ivory);
  const BASE = flat('Sandstone foundation and entrance steps', P.sand), DOOR = flat('Painted timber doors', door);
  const ROOF = flat('Original slate roof outline', mix(P.navy, P.teal, 0.16));
  // The user specifically requires the original canopy colours, including the stronger B terracotta.
  const CANOPY = flat('Original full width canopy', expanded ? [0.485, 0.159, 0.089, 1] : [0.283, 0.366, 0.181, 1]);
  const BRASS = flat('Brass handles and caps', P.brass), DARK = flat('Vent openings and soil', P.charcoal);
  const GREEN = flat('Leaf green', mix(P.sage, P.teal, 0.42)), CLAY = flat('Terracotta pots', P.clay);
  const CREAM = flat('Warm lamps and labels', P.butter), METAL = flat('Matte metal equipment', mix(P.steel, P.navy, 0.25));
  const GLASS = flat('Original clean turquoise glass', [0.347, 0.624, 0.558, 1]);
  const CLEAR = flat('Clean glass over shop window displays', [0.347, 0.624, 0.558, 0.16], 'blend');
  const SIGN = textured('Shared Korean sign and address atlas', 0), GOODS = textured('Shared shop merchandise atlas', 1);
  const WOOD = textured('Oak counters and benches', 2), TILES = textured('Slate shingles', 3);
  const parts = originalParts(row);
  const wallPart = parts.find((p) => near(p.color[0], 0.863) && p.box.min[1] < 0.2 && p.box.max[1] > 2);
  const back = wallPart.box.min[2], front = wallPart.box.max[2];
  const left = wallPart.box.min[0], right = wallPart.box.max[0];
  const e = row.entrance;
  const roofParts = [], windows = [];
  let counter, signPart;
  const center = (p, k) => (p.box.min[k] + p.box.max[k]) / 2;
  const span = (p, k) => p.box.max[k] - p.box.min[k];

  for (const p of parts) {
    const c = p.color, b = p.box;
    const frontDoor = b.min[2] > front - 0.01 && center(p, 0) > e.x - 0.52 && center(p, 0) < e.x + 0.52 && b.max[1] < 1.8;
    // Replace the original entrance as a shallow glazed vestibule at the catalog entrance.
    if (frontDoor) continue;
    // Replace the pictogram in place with a legible Korean signboard.
    if (p.originalMaterial === 2 && near(c[0], 0.947)) continue;
    if (near(c[0], 0.138) && b.min[1] > 2) { signPart = p; continue; }
    if (near(c[0], 0.617) && b.min[1] < 0.11 && b.max[2] > front && span(p, 0) > 0.8 && span(p, 1) < 0.8) { counter = p; continue; }
    // The original rear-door foot block sat inside the wall; give that door a real exterior step.
    if (near(c[0], 0.578) && b.min[1] < 0.01 && b.max[1] > 0.3 && b.max[1] < 0.4) continue;
    let material = TRIM;
    if (near(c[0], 0.863)) material = WALL;
    else if (near(c[0], 0.578)) material = BASE;
    else if (near(c[0], 0.138)) material = DOOR;
    else if (near(c[0], 0.617)) material = WOOD;
    else if (near(c[0], 0.658)) material = BRASS;
    else if (near(c[0], 0.283)) material = CANOPY;
    else if (near(c[0], 0.485)) material = CANOPY;
    else if (c[0] > 0.11 && c[0] < 0.13) { material = ROOF; roofParts.push(p); }
    else if (near(c[0], 0.347)) { material = GLASS; windows.push(p); }
    appendOriginal(p, material);
  }

  // The roof's historic mesh is retained. UV shingles add material without changing its form.
  for (const p of roofParts) {
    // Only the sloping roof surfaces receive shingles; fascia and the flat B roof remain plain.
    if (p.box.max[1] - p.box.min[1] > 0.18) p.material = TILES;
  }

  // Main sign stays at the original sign position, supported by the canopy and wall.
  const signY = center(signPart, 1), signZ = signPart.box.max[2];
  const signW = nuts ? 2.72 : 2.35, signH = 0.70;
  roundedBox(DOOR, e.x, signY, signZ - 0.044, signW, signH, 0.088, 0.025, small);
  atlasDecal(SIGN, e.x, signY, signZ + 0.004, signW - 0.08, signH - 0.065, '+z', [(look % 2) * 256, Math.floor(look / 2) * 84, 256, 84]);
  const canopyTop = expanded ? 2.28 : 2.08;
  for (const sx of [-1, 1]) {
    box(METAL, e.x + sx * signW * 0.36, (canopyTop + signY - signH / 2) / 2, signZ - 0.065, 0.035, signY - signH / 2 - canopyTop + 0.02, 0.04);
    box(METAL, e.x + sx * signW * 0.36, signY - 0.2, (front + signZ) / 2, 0.03, 0.03, signZ - front);
  }

  // Keep the original canopy's depth, colour and posts. A slim striped valance follows its front edge.
  const canopy = parts.find((p) => (near(p.color[0], 0.283) || near(p.color[0], 0.485)) && span(p, 0) > row.w * 0.7);
  const canopyFront = canopy.box.max[2], canopyWidth = span(canopy, 0), canopyX = center(canopy, 0);
  const canopyBottom = canopy.box.min[1];
  box(CANOPY, canopyX, canopyBottom - 0.045, canopyFront - 0.020, canopyWidth, 0.09, 0.028);
  const stripes = Math.floor(canopyWidth / 0.32);
  for (let i = 0; i < stripes; i += 2) box(TRIM, canopyX - canopyWidth / 2 + (i + 0.5) * canopyWidth / stripes, canopyBottom - 0.045, canopyFront - 0.017, canopyWidth / stripes * 0.62, 0.072, 0.03);

  // Door leaf's outward surface is exactly row.entrance.z; the original canopy shelters it.
  const dz = e.z, dw = 0.76, doorTop = 1.79, sill = 0.14, depth = dz - front;
  box(BASE, e.x, 0.045, dz - 0.045, 1.03, 0.09, 0.42);
  box(TRIM, e.x, 0.115, dz - 0.15, 0.94, 0.05, 0.3);
  box(BASE, e.x, 0.10, (front + dz - 0.18) / 2, 0.9, 0.08, depth - 0.18);
  for (const sx of [-1, 1]) {
    box(TRIM, e.x + sx * (dw / 2 + 0.035), (sill + doorTop) / 2, dz - 0.03, 0.07, doorTop - sill, 0.07);
    box(DOOR, e.x + sx * (dw / 2 + 0.01), 0.36, (front + dz) / 2, 0.035, 0.44, depth);
    box(CLEAR, e.x + sx * (dw / 2 + 0.01), 1.12, (front + dz) / 2, 0.012, 1.08, depth);
    box(TRIM, e.x + sx * (dw / 2 + 0.01), 1.75, (front + dz) / 2, 0.04, 0.08, depth);
  }
  box(TRIM, e.x, doorTop + 0.035, dz - 0.03, dw + 0.14, 0.07, 0.07);
  box(DOOR, e.x, 0.37, dz - 0.025, dw, 0.46, 0.05);
  box(GLASS, e.x, 1.18, dz - 0.013, dw - 0.09, 1.12, 0.026);
  for (const sx of [-1, 1]) box(DOOR, e.x + sx * (dw / 2 - 0.025), 1.18, dz - 0.024, 0.05, 1.17, 0.048);
  box(DOOR, e.x, 0.61, dz - 0.02, dw, 0.055, 0.04);
  box(DOOR, e.x, 1.745, dz - 0.02, dw, 0.055, 0.04);
  box(BRASS, e.x + 0.22, 0.94, dz + 0.018, 0.025, 0.27, 0.036);
  atlasDecal(SIGN, e.x - 0.06, 1.30, dz + 0.004, 0.36, 0.14, '+z', [192, 168, 104, 40]);
  atlasDecal(SIGN, e.x, 0.37, dz + 0.004, 0.48, 0.18, '+z', [256, 208, 128, 48]);
  // Porch lights are attached to the existing wall, beside the vestibule.
  for (const sx of [-1, 1]) {
    const x = e.x + sx * 0.61;
    box(DOOR, x, 1.79, front + 0.035, 0.12, 0.19, 0.07);
    roundedBox(CREAM, x, 1.79, front + 0.085, 0.085, 0.13, 0.06, 0.012, small);
  }
  box(DOOR, e.x + 0.65, 1.43, front + 0.035, 0.28, 0.14, 0.07);
  atlasDecal(SIGN, e.x + 0.65, 1.43, front + 0.074, 0.26, 0.11, '+z', [nuts ? 96 : 0, 168, 96, 40]);

  // Retain clean original panes. The low displays sit in shallow glazed cases behind a second clear pane.
  for (const p of windows) {
    const b = p.box, x = center(p, 0), y = center(p, 1), z = center(p, 2);
    const isFront = span(p, 2) < 0.05 && z > 0;
    if (isFront && y < 2) {
      atlasDecal(GOODS, x, b.min[1] + 0.235, b.max[2] + 0.003, span(p, 0) - 0.04, 0.43, '+z', [0, nuts ? 96 : 0, 256, 96], [256, 256]);
      decal(CLEAR, x, y, b.max[2] + 0.009, span(p, 0) - 0.008, span(p, 1) - 0.01, '+z');
    } else if (isFront) {
      for (const sx of [-1, 1]) box(TRIM, x + sx * (span(p, 0) / 2 - 0.052), y + 0.01, b.max[2] + 0.004, 0.075, span(p, 1) - 0.03, 0.006);
      box(WOOD, x, b.min[1] + 0.075, b.max[2] + 0.008, span(p, 0) * 0.7, 0.055, 0.014);
      for (let i = 0; i < 3; i++) box([CANOPY, DOOR, CREAM][i], x - 0.15 + i * 0.12, b.min[1] + 0.16, b.max[2] + 0.013, 0.07, 0.12, 0.015);
    } else if (span(p, 0) < 0.05) {
      box(TRIM, b.max[0] + 0.005, y + 0.02, b.min[2] + 0.07, 0.008, span(p, 1) - 0.04, 0.075);
      box(CREAM, b.max[0] + 0.006, b.min[1] + 0.10, z, 0.009, 0.12, span(p, 2) * 0.5);
    }
  }

  // Refine the original outdoor counter, keeping the four separate containers on top.
  const cb = counter.box, counterX = center(counter, 0), counterZ = center(counter, 2);
  roundedBox(WOOD, counterX, center(counter, 1), counterZ, span(counter, 0), span(counter, 1), span(counter, 2), 0.025, small);
  box(TRIM, counterX, cb.max[1] + 0.012, counterZ, span(counter, 0) + 0.025, 0.024, span(counter, 2) + 0.025);
  atlasDecal(SIGN, counterX, 0.39, cb.max[2] + 0.004, 0.89, 0.22, '+z', [nuts ? 128 : 0, 208, 128, 48]);
  for (let i = 0; i < 4; i++) {
    const x = cb.min[0] + 0.145 + i * 0.25;
    cylinder(TRIM, x, 0.781, counterZ, 0.083, 0.022, tube);
    box(CREAM, x, 0.715, counterZ + 0.079, 0.09, 0.055, 0.008);
  }

  // A small menu and a wall-facing, slatted bench fill the existing sheltered shop frontage.
  const menuX = e.x - 0.77, menuZ = Math.min(canopyFront - 0.17, dz + 0.02);
  for (const sx of [-1, 1]) {
    const leg = box(WOOD, menuX + sx * 0.17, 0.35, menuZ, 0.035, 0.7, 0.035);
    transform(leg, { rotX: -9, about: [menuX, 0.35, menuZ] });
    transform(leg, { move: [0, -leg.box.min[1], 0] });
  }
  roundedBox(WOOD, menuX, 0.49, menuZ + 0.02, 0.43, 0.46, 0.035, 0.014, small);
  atlasDecal(GOODS, menuX, 0.49, menuZ + 0.041, 0.38, 0.39, '+z', [nuts ? 128 : 0, 192, 128, 64], [256, 256]);
  const benchX = Math.min(right - 0.7, e.x + 1.48), benchZ = Math.min(canopyFront - 0.28, dz - 0.03);
  for (const sx of [-1, 1]) box(DOOR, benchX + sx * 0.35, 0.21, benchZ, 0.055, 0.42, 0.25);
  for (let i = 0; i < 3; i++) box(WOOD, benchX, 0.43, benchZ - 0.1 + i * 0.1, 0.96, 0.04, 0.075);
  for (const sx of [-1, 1]) box(DOOR, benchX + sx * 0.35, 0.61, benchZ - 0.13, 0.04, 0.39, 0.04);
  for (let i = 0; i < 2; i++) box(WOOD, benchX, 0.66 + i * 0.11, benchZ - 0.13, 0.96, 0.075, 0.035);

  function plant(x, z, baseY = 0, scale = 1) {
    cylinder(CLAY, x, baseY + 0.13 * scale, z, 0.13 * scale, 0.26 * scale, tube);
    cylinder(DARK, x, baseY + 0.262 * scale, z, 0.114 * scale, 0.008, tube);
    for (let i = 0; i < 3; i++) {
      const leaf = roundedBox(GREEN, x + (i - 1) * 0.065 * scale, baseY + (0.36 + (i % 2) * 0.07) * scale, z, 0.11 * scale, 0.26 * scale, 0.055 * scale, 0.022 * scale, small);
      transform(leaf, { rotZ: (i - 1) * -26, rotY: i * 54, about: [x, baseY + 0.27 * scale, z] });
    }
  }
  plant(right - 0.15, Math.min(canopyFront - 0.19, dz - 0.02), 0, 0.85);
  plant(left + 0.21, Math.min(canopyFront - 0.2, dz - 0.03), 0, expanded ? 1.05 : 0.8);

  if (nuts) {
    // Bulk nuts in two open sacks beside the unchanged display counter.
    for (let i = 0; i < 2; i++) {
      const x = cb.min[0] - 0.18, z = counterZ - 0.13 + i * 0.29;
      cylinder(BASE, x, 0.21, z, 0.13, 0.42, tube);
      cylinder(WOOD, x, 0.422, z, 0.116, 0.012, tube);
      for (let j = 0; j < 3; j++) box(i ? CLAY : BRASS, x - 0.055 + j * 0.05, 0.438, z + (j % 2) * 0.04 - 0.02, 0.035, 0.022, 0.045);
    }
  } else {
    // A hanging dried-fish rail is fastened to the existing canopy, beside the entry.
    const rx = e.x + 1.45, rz = front + 0.35;
    box(WOOD, rx, canopyBottom - 0.09, rz, 0.88, 0.035, 0.035);
    for (const sx of [-1, 1]) box(BRASS, rx + sx * 0.37, canopyBottom - 0.045, rz, 0.018, 0.09, 0.018);
    for (let i = 0; i < 3; i++) {
      const x = rx - 0.26 + i * 0.26;
      box(BRASS, x, canopyBottom - 0.17, rz, 0.009, 0.14, 0.009);
      const body = roundedBox(BASE, x, canopyBottom - 0.36, rz, 0.095, 0.26, 0.045, 0.022, small);
      transform(body, { rotZ: i % 2 ? 6 : -5, about: [x, canopyBottom - 0.24, rz] });
      box(BRASS, x, canopyBottom - 0.49, rz, 0.13, 0.035, 0.04);
    }
  }

  // Rear door remains a framed, handled timber door, now with a step and service label.
  const rearDoor = parts.find((p) => near(p.color[0], 0.138) && p.box.max[2] < back && p.box.max[1] < 2);
  const rearX = center(rearDoor, 0), rearZ = rearDoor.box.min[2];
  box(BASE, rearX, 0.055, back - 0.07, 0.92, 0.11, 0.30);
  atlasDecal(SIGN, rearX, 1.33, rearZ - 0.004, 0.35, 0.135, '-z', [296, 168, 104, 40]);
  box(DOOR, rearX, 1.79, back - 0.024, 0.15, 0.18, 0.048);
  roundedBox(CREAM, rearX, 1.79, back - 0.07, 0.09, 0.12, 0.06, 0.013, small);
  const acX = right - 1.04, acY = expanded ? 2.87 : 1.63, acZ = back - 0.095;
  roundedBox(TRIM, acX, acY, acZ, 0.78, 0.46, 0.19, 0.026, small);
  cylinder(DARK, acX - 0.15, acY, back - 0.198, 0.154, 0.014, { ...tube, axis: 'z', seg: 12 });
  cylinder(METAL, acX - 0.15, acY, back - 0.208, 0.115, 0.009, { ...tube, axis: 'z', seg: 12 });
  for (let i = 0; i < 4; i++) box(TRIM, acX - 0.15, acY - 0.095 + i * 0.063, back - 0.219, 0.27, 0.015, 0.009);
  for (let i = 0; i < 4; i++) box(METAL, acX + 0.19, acY - 0.10 + i * 0.065, back - 0.194, 0.21, 0.018, 0.008);
  for (const sx of [-1, 1]) box(METAL, acX + sx * 0.28, acY - 0.27, back - 0.085, 0.035, 0.10, 0.17);
  box(TRIM, acX + 0.46, acY - 0.35, back - 0.04, 0.035, 0.66, 0.05);

  // Rainwater hardware stays inside the original eave bounds.
  const pipeTop = expanded ? 4.13 : 2.57;
  for (const px of [left + 0.13, right - 0.13]) {
    cylinder(METAL, px, (pipeTop + 0.16) / 2, back - 0.038, 0.029, pipeTop - 0.16, tube);
    for (const py of [0.48, pipeTop - 0.23]) box(DOOR, px, py, back - 0.036, 0.085, 0.026, 0.075);
    cylinder(METAL, px, 0.16, back - 0.081, 0.029, 0.11, { ...tube, axis: 'z' });
    if (expanded) {
      box(METAL, px, pipeTop - 0.045, back - 0.025, 0.13, 0.14, 0.09);
    } else {
      const gutterZ = -row.d / 2 + 0.022;
      cylinder(METAL, px, pipeTop + 0.028, (gutterZ + back - 0.038) / 2, 0.021, back - 0.038 - gutterZ, { ...tube, axis: 'z' });
    }
  }
  if (!expanded) {
    cylinder(METAL, 0, pipeTop + 0.028, -row.d / 2 + 0.022, 0.021, row.w - 0.14, { ...tube, axis: 'x' });
  }
  // Waste bin has a real lid and front label, placed beside the back door.
  const binX = left + 0.45, binZ = back - 0.06;
  roundedBox(DOOR, binX, 0.25, binZ, 0.31, 0.50, 0.28, 0.025, small);
  box(METAL, binX, 0.514, binZ, 0.34, 0.028, 0.30);
  atlasDecal(SIGN, binX, 0.30, binZ - 0.144, 0.25, 0.095, '-z', [384, 208, 128, 48]);

  // A compact packing station gives the back of each shop a useful, readable detail.
  const packingX = (left + right) / 2 + 0.12, packingZ = back - 0.09;
  roundedBox(DOOR, packingX, 1.22, back - 0.019, 0.64, 0.28, 0.038, 0.012, small);
  atlasDecal(SIGN, packingX, 1.22, back - 0.042, 0.58, 0.21, '-z', [400, 168, 112, 40]);
  box(WOOD, packingX, 0.125, packingZ, 0.48, 0.25, 0.23);
  for (const dy of [0.08, 0.17]) box(BASE, packingX, dy, packingZ - 0.119, 0.44, 0.012, 0.008);
  for (let i = 0; i < 3; i++) {
    box([CREAM, CANOPY, CLAY][i], packingX - 0.14 + i * 0.14, 0.31, packingZ, 0.11, 0.12, 0.12);
    box(TRIM, packingX - 0.14 + i * 0.14, 0.31, packingZ - 0.065, 0.065, 0.045, 0.01);
  }

  if (expanded) {
    // The gabled rooftop room and its original ridge height are preserved, with a separate water tank.
    const tankX = right - 0.9, tankZ = back + 1.08, roofY = 4.26;
    for (const sx of [-1, 1]) box(METAL, tankX + sx * 0.21, roofY + 0.07, tankZ, 0.055, 0.14, 0.48);
    cylinder(METAL, tankX, roofY + 0.42, tankZ, 0.30, 0.56, { ...tube, seg: 12 });
    for (const dy of [0.18, 0.64]) cylinder(TRIM, tankX, roofY + dy, tankZ, 0.308, 0.03, { ...tube, seg: 12 });
    cylinder(DOOR, tankX, roofY + 0.72, tankZ, 0.085, 0.05, tube);
    const room = parts.find((p) => near(p.color[0], 0.863) && p.box.min[1] > 4.2 && p.box.max[1] > 4.9);
    const roomX = center(room, 0), roomFront = room.box.max[2];
    box(TRIM, roomX, 4.61, roomFront + 0.015, 0.58, 0.36, 0.03);
    box(GLASS, roomX, 4.61, roomFront + 0.037, 0.49, 0.27, 0.014);
    box(TRIM, roomX, 4.61, roomFront + 0.049, 0.025, 0.27, 0.014);
    plant(right - 0.48, front - 0.38, 4.26, 0.75);
  } else {
    // Small roof vents sit on the original hip slopes without exceeding the original ridge.
    for (const x of [left + 0.72, right - 0.72]) {
      const z = back + 0.36, y = roofSurface(roofParts, x, z);
      box(ROOF, x, y - 0.018, z, 0.29, 0.09, 0.28);
      cylinder(METAL, x, y + 0.095, z, 0.075, 0.20, tube);
      cylinder(ROOF, x, y + 0.20, z, 0.12, 0.045, tube);
    }
  }

  return { materials, textures: await atlases(), bake: { strength: 0.15 } };
}
