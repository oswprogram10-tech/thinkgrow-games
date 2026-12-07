// Three columns, two open rows, and the original three blue lower tray lips.
// All small parts stay simple; rounded carcass edges carry the soft silhouette.
import { box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, fabricTexture, drawing } from '../../style.mjs';

const C = PALETTE;
const css = (color) => `rgb(${color.join(',')})`;
const tint = (color) => [...color.map((n) => n / 255), 1];
const small = { seg: 1, res: 1, uv: 0.32 };

async function labelAtlas() {
  const labels = ['01  모양', '02  수놀이', '03  쌓기', '우리 교구'];
  const colors = [C.mint, C.sky, C.peach, C.butter];
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${css(C.ivory)}"/>
    ${labels.map((text, i) => `<g transform="translate(0 ${64 * i})">
      <rect x="3" y="4" width="250" height="56" rx="11" fill="${css(C.ivory)}" stroke="${css(colors[i])}" stroke-width="5"/>
      <text x="128" y="43" font-family="WenQuanYi Zen Hei" font-size="33" fill="${css(C.charcoal)}" text-anchor="middle">${text}</text>
    </g>`).join('')}
  </svg>`, 256, 256);
}

async function activityAtlas() {
  const paper = css(C.ivory), ink = css(C.navy);
  const frame = (x, y, color, title, art) => `<g transform="translate(${x} ${y})">
    <rect width="128" height="128" fill="${paper}"/>
    <rect x="5" y="5" width="118" height="118" rx="9" fill="${paper}" stroke="${css(color)}" stroke-width="4"/>
    ${art}
    <text x="64" y="108" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${ink}">${title}</text>
  </g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    ${frame(0, 0, C.mint, '모양 찾기', `
      <circle cx="36" cy="36" r="16" fill="${css(C.mint)}"/>
      <rect x="70" y="20" width="31" height="31" rx="4" fill="${css(C.peach)}"/>
      <path d="M64 55 L83 82 L45 82 Z" fill="${css(C.sky)}"/>
    `)}
    ${frame(128, 0, C.sky, '하나 둘 셋', `
      <g fill="${ink}" font-family="sans-serif" font-size="29" text-anchor="middle">
        <text x="29" y="43">1</text><text x="64" y="43">2</text><text x="99" y="43">3</text>
      </g>
      <g fill="${css(C.peach)}"><circle cx="29" cy="72" r="7"/></g>
      <g fill="${css(C.mint)}"><circle cx="64" cy="63" r="7"/><circle cx="64" cy="80" r="7"/></g>
      <g fill="${css(C.sky)}"><circle cx="99" cy="55" r="7"/><circle cx="99" cy="72" r="7"/><circle cx="99" cy="89" r="7"/></g>
    `)}
    ${frame(0, 128, C.peach, '차곡차곡', `
      <rect x="29" y="66" width="70" height="20" rx="4" fill="${css(C.mint)}"/>
      <rect x="39" y="43" width="50" height="21" rx="4" fill="${css(C.butter)}"/>
      <rect x="49" y="21" width="30" height="20" rx="4" fill="${css(C.peach)}"/>
    `)}
    ${frame(128, 128, C.butter, '교구 선반', `
      <path d="M32 32 H96 V79 H32 Z M53 32 V79 M75 32 V79 M32 56 H96" fill="none" stroke="${css(C.teal)}" stroke-width="5" stroke-linejoin="round"/>
      <text x="64" y="22" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${ink}">우리 교실</text>
    `)}
  </svg>`, 256, 256);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const WOOD = 0, CREAM = 1, BLUE = 2, MINT = 3, PEACH = 4, BUTTER = 5;
  const NAVY = 6, RUBBER = 7, STEEL = 8, LABEL = 9, LINEN = 10, CARD = 11;
  const t = 0.045, back = -D / 2, front = D / 2 - 0.0125;
  const mid = H / 2, bottomTop = 0.045, middleTop = mid + t / 2;
  const centers = [-W / 3, 0, W / 3];
  const rb = (m, x, y, z, w, h, d, r = 0.004, opts = small) => roundedBox(m, x, y, z, w, h, d, r, opts);
  const uprightGrain = (part) => {
    for (let i = 0; i < part.uvs.length; i += 2) {
      [part.uvs[i], part.uvs[i + 1]] = [part.uvs[i + 1], part.uvs[i]];
    }
    return part;
  };
  const label = (x, y, z, width, height, tile, facing = '+z') => {
    const p = decal(LABEL, x, y, z, width, height, facing);
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = 0.008 + p.uvs[i] * 0.984;
      p.uvs[i + 1] = tile / 4 + 0.008 + p.uvs[i + 1] * 0.234;
    }
    return p;
  };
  const picture = (x, y, z, width, height, tile, facing = '+z') => {
    const p = decal(CARD, x, y, z, width, height, facing);
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = (tile % 2) / 2 + 0.008 + p.uvs[i] * 0.484;
      p.uvs[i + 1] = Math.floor(tile / 2) / 2 + 0.008 + p.uvs[i + 1] * 0.484;
    }
    return p;
  };

  // Low pads meet the floor; full-height side boards retain the original outline.
  for (const sx of [-1, 1]) for (const z of [back + 0.060, front - 0.060]) {
    box(RUBBER, sx * (W / 2 - 0.026), 0.004, z, 0.041, 0.008, 0.050);
  }
  for (const sx of [-1, 1]) {
    uprightGrain(rb(WOOD, sx * (W / 2 - t / 2 - 0.001), (H + 0.008) / 2, (back + front) / 2,
      t, H - 0.008, front - back, 0.007, { seg: 2, res: 0.30, uv: 0.8 }));
  }
  for (const x of [-W / 6, W / 6]) {
    uprightGrain(rb(WOOD, x, (H + bottomTop) / 2, (back + front) / 2,
      t, H - bottomTop, front - back, 0.005, { seg: 1, res: 0.24, uv: 0.8 }));
  }

  // Closed birch back, with a pale horizontal joint matching the shelf level.
  for (const [lo, hi] of [[0.008, mid - 0.015], [mid + 0.015, H]]) {
    uprightGrain(rb(WOOD, 0, (lo + hi) / 2, back + (t + 0.0006) / 2, W - 0.006, hi - lo, t - 0.0006, 0.004,
      { seg: 1, res: 0.24, uv: 0.8 }));
  }
  box(CREAM, 0, mid, back + t / 2, W - 0.008, 0.030, t);

  // Original bottom, middle and top slab heights; a slim birch edge on each.
  for (const [lo, hi] of [[0.008, bottomTop], [mid - t / 2, middleTop], [H - t, H]]) {
    rb(CREAM, 0, (lo + hi) / 2, (back + front) / 2, W, hi - lo, front - back,
      0.006, hi === H ? { seg: 2, res: 0.26, uv: 0.5 } : { seg: 1, res: 0.18, uv: 0.5 });
    box(WOOD, 0, (lo + hi) / 2, front - 0.0015, W - 0.015, hi - lo - 0.012, 0.003);
  }

  // Assembly screws sit just proud of the side boards, within the exact width.
  for (const sx of [-1, 1]) for (const y of [0.068, mid, H - 0.030]) {
    for (const z of [back + 0.055, front - 0.047]) {
      cylinder(STEEL, sx * (W / 2 - 0.00115), y, z, 0.005, 0.0022,
        { axis: 'x', seg: 6, res: 1 });
      decal(NAVY, sx * W / 2, y, z, 0.0055, 0.0012, sx > 0 ? '+x' : '-x');
    }
  }

  // Three removable, shallow blue trays; a real notch breaks each front lip.
  for (const [i, x] of centers.entries()) {
    const tw = W / 3 - 0.065, trayBack = back + 0.067;
    const lipFace = D / 2 - 0.0008;
    box(BLUE, x, bottomTop + 0.004, (trayBack + front) / 2, tw - 0.014,
      0.008, front - trayBack);
    for (const sx of [-1, 1]) {
      box(BLUE, x + sx * (tw / 2 - 0.012), 0.075, (trayBack + front) / 2,
        0.010, 0.044, front - trayBack);
    }
    box(BLUE, x, 0.073, trayBack + 0.005, tw - 0.014, 0.040, 0.010);
    rb(BLUE, x, 0.0715, lipFace - 0.0125, tw, 0.038, 0.025, 0.005);
    for (const sx of [-1, 1]) {
      box(BLUE, x + sx * (tw / 4 + 0.021), 0.099, D / 2 - 0.0125,
        tw / 2 - 0.042, 0.017, 0.025);
    }
    // Pale, slightly textured non-slip liner, visible around the teaching pieces.
    box(LINEN, x, 0.054, 0.025, tw - 0.042, 0.002, 0.235, { uv: 0.22 });
    label(x, 0.0715, D / 2 - 0.0004, 0.142, 0.027, i);
    label(x, mid, front + 0.0002, 0.154, 0.029, i);
  }
  label(0, H - t / 2, front + 0.0002, 0.182, 0.031, 3);

  // Guide cards attach to the back and inner side, clear of all loose pieces.
  for (const [i, x] of centers.entries()) {
    if (i === 0) {
      const innerSide = -W / 2 + t + 0.001;
      picture(innerSide + 0.0006, middleTop + 0.228, -0.020, 0.132, 0.114, i, '+x');
      box(STEEL, innerSide + 0.002, middleTop + 0.284, -0.020, 0.003, 0.011, 0.023);
    } else {
      const cardX = x - 0.077;
      picture(cardX, middleTop + 0.228, back + t + 0.0006, 0.112, 0.114, i);
      box(STEEL, cardX, middleTop + 0.284, back + t + 0.002, 0.023, 0.011, 0.003);
    }
  }
  picture(W * 0.285, H * 0.79, back + 0.0002, 0.120, 0.110, 3, '-z');
  box(STEEL, W * 0.285, H * 0.79 + 0.054, back + 0.001, 0.024, 0.010, 0.002);

  // The shelf stays open: a few self-contained Montessori activities sit low.
  // Shape sorting, with two inset sockets and oversized graspable blocks.
  const left = centers[0], activityY = middleTop + 0.010;
  rb(WOOD, left, activityY, 0.016, 0.245, 0.020, 0.238, 0.007);
  box(LINEN, left, activityY + 0.0105, 0.016, 0.220, 0.001, 0.208, { uv: 0.24 });
  rb(PEACH, left - 0.057, activityY + 0.034, 0.060, 0.067, 0.047, 0.066, 0.005);
  cylinder(MINT, left + 0.060, activityY + 0.033, 0.060, 0.034, 0.045,
    { seg: 8, res: 1 });
  for (const dx of [-0.057, 0.060]) {
    cylinder(WOOD, left + dx, activityY + 0.067, 0.060, 0.010, 0.022,
      { seg: 6, res: 1 });
  }
  cylinder(BLUE, left, activityY + 0.028, -0.052, 0.038, 0.034,
    { seg: 3, res: 1 });
  cylinder(WOOD, left, activityY + 0.055, -0.052, 0.010, 0.020,
    { seg: 6, res: 1 });

  // Counting board with one, two and three beads, rather than a bulky drawer.
  rb(WOOD, 0, activityY, 0.010, 0.245, 0.020, 0.220, 0.007);
  for (const [i, dx] of [-0.070, 0, 0.070].entries()) {
    cylinder(WOOD, dx, activityY + 0.060, 0.026, 0.006, 0.100, { seg: 6, res: 1 });
    for (let n = 0; n <= i; n++) {
      cylinder([PEACH, MINT, BLUE][i], dx, activityY + 0.0195 + n * 0.019,
        0.026, 0.024, 0.019, { seg: 8, res: 1 });
    }
  }

  // Stacking blocks: rounded, varied proportions, always resting on one another.
  const right = centers[2];
  rb(WOOD, right, middleTop + 0.008, 0.022, 0.244, 0.016, 0.224, 0.006);
  let towerY = middleTop + 0.016;
  for (const [mat, width, height] of [[MINT, 0.125, 0.047], [BUTTER, 0.095, 0.043], [PEACH, 0.065, 0.044]]) {
    rb(mat, right + 0.027, towerY + height / 2, 0.024, width, height, 0.074, 0.005);
    towerY += height;
  }
  rb(BLUE, right - 0.076, middleTop + 0.044, 0.068, 0.046, 0.056, 0.052, 0.004);

  // Spare shapes and counting pieces belong in the original lower trays.
  const lower = 0.055;
  for (const [i, dx] of [-0.075, 0, 0.075].entries()) {
    if (i === 1) {
      cylinder(BLUE, left + dx, lower + 0.024, 0.030, 0.035, 0.048,
        { seg: 3, res: 1 });
    } else {
      rb([MINT, BUTTER, PEACH][i], left + dx, lower + 0.024, 0.030,
        0.052, 0.048, 0.058, 0.004);
    }
  }
  for (const [i, dx] of [-0.072, 0, 0.072].entries()) {
    cylinder([BUTTER, PEACH, MINT][i], dx, lower + 0.012 + i * 0.002, 0.035,
      0.027, 0.024 + i * 0.004, { seg: 8, res: 1 });
  }
  for (const [i, dx] of [-0.070, 0.025].entries()) {
    rb([PEACH, MINT][i], right + dx, lower + 0.022, 0.035, 0.070, 0.044, 0.076, 0.004);
  }

  return {
    materials: [
      { name: 'Soft birch grain', texture: 0 },
      { name: 'Ivory shelf enamel', texture: 1, color: tint(C.cream) },
      { name: 'Blue removable trays', texture: 1, color: tint(C.sky) },
      { name: 'Mint learning pieces', texture: 1, color: tint(C.mint) },
      { name: 'Peach learning pieces', texture: 1, color: tint(C.peach) },
      { name: 'Butter learning pieces', texture: 1, color: tint(C.butter) },
      { name: 'Screw slots', color: tint(C.navy) },
      { name: 'Soft rubber pads', color: tint(C.warmGrey) },
      { name: 'Satin assembly screws', color: tint(C.steel) },
      { name: 'Korean activity labels', texture: 2 },
      { name: 'Woven tray liners', texture: 3 },
      { name: 'Illustrated activity cards', texture: 4 },
    ],
    textures: [
      await woodTexture({ ...WOODS.birch, grain: WOODS.birch.grain * 0.55 },
        { seed: 178, size: 256, marks: false }),
      await paintTexture(C.white, { seed: 38, size: 256, chips: 1 }),
      await labelAtlas(),
      await fabricTexture(C.cream, { seed: 178, size: 256 }),
      await activityAtlas(),
    ],
  };
}
