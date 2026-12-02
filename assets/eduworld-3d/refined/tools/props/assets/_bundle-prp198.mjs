// Learner characters, measured independently from each source model's COLOR_0 data.
// The white GLB material factors are only a carrier: these are the original linear vertex colours.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, fabricTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import makeMeasuredBody from './_bundle-prp198-body.mjs';

const ORIGINAL = {
  'c132-middle-school-learner-001-v1': {
    skin: [0.491021, 0.262251, 0.165132], shirt: [0.462077, 0.597202, 0.651406], hair: [0.165132, 0.149960, 0.127438],
    pupil: [0.098, 0.150, 0.195], trouser: [0.098, 0.150, 0.195], ivory: [0.855, 0.799, 0.687], frame: [0.332, 0.429, 0.462], girl: false, helper: false,
  },
  'c132-middle-school-learner-002-v1': {
    skin: [0.584078, 0.300544, 0.171441], shirt: [0.672443, 0.491021, 0.577580], hair: [0.258183, 0.144128, 0.080220],
    pupil: [0.098, 0.150, 0.195], trouser: [0.098, 0.150, 0.195], ivory: [0.855, 0.799, 0.687], frame: [0.332, 0.429, 0.462], girl: true, helper: true,
  },
  'c132-upper-primary-learner-001-v1': {
    skin: [0.830770, 0.610496, 0.434154], shirt: [0.462077, 0.597202, 0.651406], hair: [0.376262, 0.258183, 0.162029],
    pupil: [0.098, 0.150, 0.195], trouser: [0.098, 0.150, 0.195], ivory: [0.855, 0.799, 0.687], frame: [0.332, 0.429, 0.462], girl: false, helper: false,
  },
  'c132-upper-primary-learner-002-v1': {
    skin: [0.799103, 0.502886, 0.318547], shirt: [0.672443, 0.491021, 0.577580], hair: [0.119538, 0.086500, 0.072272],
    pupil: [0.098, 0.150, 0.195], trouser: [0.098, 0.150, 0.195], ivory: [0.855, 0.799, 0.687], frame: [0.332, 0.429, 0.462], girl: true, helper: true,
  },
  'c132-early-primary-learner-001-v1': {
    skin: [0.396755, 0.187821, 0.109462], shirt: [0.462077, 0.597202, 0.651406], hair: [0.076185, 0.070360, 0.064803],
    pupil: [0.098, 0.150, 0.195], trouser: [0.098, 0.150, 0.195], ivory: [0.855, 0.799, 0.687], frame: [0.332, 0.429, 0.462], girl: false, helper: false,
  },
  'c132-early-primary-learner-002-v1': {
    skin: [0.686685, 0.412543, 0.262251], shirt: [0.672443, 0.491021, 0.577580], hair: [0.165132, 0.149960, 0.127438],
    pupil: [0.098, 0.150, 0.195], trouser: [0.098, 0.150, 0.195], ivory: [0.855, 0.799, 0.687], frame: [0.332, 0.429, 0.462], girl: true, helper: true,
  },
};

const M = { SKIN: 0, SHIRT: 1, TROUSER: 2, HAIR: 3, IVORY: 4, FRAME: 5, PUPIL: 6, PRINT: 7, TASKSAGE: 8, TASKPINK: 9 };
const color = (rgb) => [...rgb, 1];
const rb = (mat, x, y, z, w, h, d, r) => roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 2, uv: 0.25 });
const bx = (mat, x, y, z, w, h, d) => box(mat, x, y, z, w, h, d, { uv: 0.25 });

function link(mat, a, b, radius, seg = 8) {
  const v = b.map((n, k) => n - a[k]), length = Math.hypot(...v);
  const part = cylinder(mat, 0, 0, 0, radius, length, { axis: 'y', seg, bevel: radius * 0.12, res: 1, uv: 0.2 });
  return transform(part, {
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, k) => (n + b[k]) / 2),
  });
}

const linearHex = (rgb) => '#' + rgb.map((v) => {
  const s = v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055;
  return Math.max(0, Math.min(255, Math.round(s * 255))).toString(16).padStart(2, '0');
}).join('');

async function printAtlas(look) {
  const bg = linearHex(look.ivory), ink = linearHex([0.17, 0.24, 0.28]);
  const line = linearHex(look.frame), accent = linearHex(look.shirt);
  const tile = (x, y, title, sub, helper = false) => `
    <g transform="translate(${x},${y})">
      <rect x="4" y="4" width="248" height="248" rx="20" fill="${bg}" stroke="${line}" stroke-width="5"/>
      <rect x="17" y="17" width="222" height="41" rx="11" fill="${accent}" opacity="0.95"/>
      <text x="128" y="45" font-family="WenQuanYi Zen Hei" font-size="25" font-weight="bold" text-anchor="middle" fill="${ink}">${title}</text>
      <text x="128" y="83" font-family="WenQuanYi Zen Hei" font-size="18" text-anchor="middle" fill="${ink}">${sub}</text>
      ${helper ? `<path d="M204 73l5 10 11 2-8 7 2 11-10-5-10 5 2-11-8-7 11-2z" fill="${line}"/>` : ''}
      <path d="M31 111h194M31 148h194M31 185h194" stroke="${line}" stroke-width="5" stroke-linecap="round" opacity="0.9"/>
      <path d="M31 214h118" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
    </g>`;
  const bagTag = (x, y, title, sub) => `
    <g transform="translate(${x},${y})">
      <rect x="4" y="4" width="248" height="248" rx="22" fill="${bg}" stroke="${line}" stroke-width="6"/>
      <circle cx="128" cy="79" r="35" fill="${accent}"/>
      <path d="M112 79h32m-16-16v32" stroke="${bg}" stroke-width="8" stroke-linecap="round"/>
      <text x="128" y="158" font-family="WenQuanYi Zen Hei" font-size="31" font-weight="bold" text-anchor="middle" fill="${ink}">${title}</text>
      <text x="128" y="197" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="${ink}">${sub}</text>
    </g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    ${tile(0, 0, '학습 기록', '오늘도 한 걸음씩', false)}
    ${tile(256, 0, '안내 도우미', '함께 찾아요!', true)}
    ${bagTag(0, 256, '책가방', '내 소중한 책')}
    ${bagTag(256, 256, '도움 친구', '반갑게 인사해요')}
  </svg>`;
  return drawing(svg, 512, 512);
}

function sticker(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.PRINT, x, y, z, w, h, facing);
  const ox = tile % 2, oy = Math.floor(tile / 2), gutter = 2;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (ox * 256 + gutter + p.uvs[i] * (256 - gutter * 2)) / 512;
    p.uvs[i + 1] = (oy * 256 + gutter + p.uvs[i + 1] * (256 - gutter * 2)) / 512;
  }
  return p;
}

function makeBody(row, look) {
  const { w, d, h: H, short } = row, halfW = w / 2;
  const early = short.includes('early-primary'), upper = short.includes('upper-primary');
  const headH = (early ? 0.20 : upper ? 0.18 : 0.17) * H;
  const headW = (early ? 0.15 : 0.14) * H, headD = 0.135 * H;
  const headTop = 0.95 * H, headBottom = headTop - headH, headY = (headTop + headBottom) / 2;
  const faceZ = 0.018 * H, faceFront = faceZ + headD / 2;
  const boardW = 0.60 * w, boardH = 0.21 * H, boardD = 0.018 * H, boardY = 0.66 * H;
  const boardFront = d / 2 - 0.002 * H, boardBack = boardFront - boardD;
  const boardZ = (boardFront + boardBack) / 2;
  const helper = look.helper;

  // Back-carried bookbag, with its pocket on the rear-facing side (-z).
  const bagW = 0.54 * w, bagH = 0.28 * H, bagD = 0.22 * d, bagBack = -d / 2 + 0.018 * H;
  const bagY = 0.66 * H, bagZ = bagBack + bagD / 2;
  rb(M.IVORY, 0, bagY, bagZ, bagW, bagH, bagD, 0.025 * H);
  const pocketW = 0.43 * w, pocketH = 0.105 * H, pocketD = 0.014 * H;
  const pocketBack = -d / 2 + 0.003 * H;
  rb(M.IVORY, 0, 0.65 * H, pocketBack + pocketD / 2, pocketW, pocketH, pocketD, 0.012 * H);
  // Pocket welt, zipper, pull and the softly printed school bag tag.
  bx(M.FRAME, 0, 0.65 * H + pocketH * 0.30, -d / 2 + 0.0015 * H, pocketW * 0.78, 0.004 * H, 0.001 * H);
  bx(M.FRAME, -pocketW * 0.39, 0.65 * H - pocketH * 0.22, -d / 2 + 0.0015 * H, 0.004 * H, pocketH * 0.40, 0.001 * H);
  bx(M.FRAME, pocketW * 0.39, 0.65 * H - pocketH * 0.22, -d / 2 + 0.0015 * H, 0.004 * H, pocketH * 0.40, 0.001 * H);
  // The tiny rounded end of the zip tab defines the original backpack's rearmost depth.
  rb(M.FRAME, pocketW * 0.34, 0.65 * H + pocketH * 0.30, -d / 2 + 0.004 * H, 0.014 * H, 0.018 * H, 0.008 * H, 0.003 * H);
  sticker(helper ? 3 : 2, 0, 0.65 * H - pocketH * 0.03, -d / 2 + 0.0024 * H, pocketW * 0.66, pocketH * 0.72, '-z');
  // A padded top loop and a pair of stitched side gussets.
  link(M.FRAME, [-0.055 * H, 0.81 * H, bagZ], [-0.055 * H, 0.85 * H, bagZ], 0.012 * H);
  link(M.FRAME, [0.055 * H, 0.81 * H, bagZ], [0.055 * H, 0.85 * H, bagZ], 0.012 * H);
  bx(M.FRAME, -bagW / 2 + 0.006 * H, bagY, bagZ + bagD * 0.36, 0.003 * H, bagH * 0.64, 0.003 * H);
  bx(M.FRAME, bagW / 2 - 0.006 * H, bagY, bagZ + bagD * 0.36, 0.003 * H, bagH * 0.64, 0.003 * H);

  // Original navy uniform trousers, straight legs, double-stitched seams and small knee darts.
  for (const s of [-1, 1]) {
    rb(M.TROUSER, s * 0.055 * H, 0.315 * H, 0.008 * H, 0.064 * H, 0.405 * H, 0.072 * H, 0.014 * H);
    bx(M.FRAME, s * 0.055 * H, 0.31 * H, 0.045 * H, 0.0025 * H, 0.31 * H, 0.0015 * H);
    bx(M.FRAME, s * 0.055 * H, 0.285 * H, 0.047 * H, 0.037 * H, 0.002 * H, 0.0015 * H);
    // A low rounded shoe with a visible navy outsole and a slate toe seam.
    bx(M.TROUSER, s * 0.074 * H, 0.007 * H, 0.022 * H, 0.090 * H, 0.014 * H, 0.132 * H);
    rb(M.FRAME, s * 0.074 * H, 0.055 * H, 0.026 * H, 0.082 * H, 0.080 * H, 0.125 * H, 0.024 * H);
    bx(M.TROUSER, s * 0.074 * H, 0.044 * H, 0.090 * H, 0.060 * H, 0.003 * H, 0.0025 * H);
    bx(M.FRAME, s * 0.074 * H, 0.065 * H, 0.032 * H, 0.034 * H, 0.0025 * H, 0.002 * H);
  }

  // Shirt body, shoulder panels and a neat collar with two small buttons.
  rb(M.SHIRT, 0, 0.665 * H, 0, 0.45 * w, 0.275 * H, 0.19 * H, 0.035 * H);
  bx(M.SHIRT, -0.045 * H, 0.797 * H, 0.096 * H, 0.055 * H, 0.018 * H, 0.008 * H);
  bx(M.SHIRT, 0.045 * H, 0.797 * H, 0.096 * H, 0.055 * H, 0.018 * H, 0.008 * H);
  bx(M.FRAME, 0, 0.777 * H, 0.099 * H, 0.008 * H, 0.008 * H, 0.004 * H);
  bx(M.FRAME, 0, 0.748 * H, 0.101 * H, 0.008 * H, 0.008 * H, 0.004 * H);

  // Shoulder straps wrap from the ivory bag, over both shoulders and down the front.
  for (const s of [-1, 1]) {
    const back = [s * 0.115 * H, 0.795 * H, bagBack + bagD * 0.86];
    const shoulderBack = [s * 0.12 * H, 0.86 * H, -0.045 * H];
    const shoulderFront = [s * 0.12 * H, 0.84 * H, 0.060 * H];
    const strapEnd = [s * 0.145 * H, 0.755 * H, 0.102 * H];
    link(M.FRAME, back, shoulderBack, 0.014 * H);
    link(M.FRAME, shoulderBack, shoulderFront, 0.014 * H);
    link(M.FRAME, shoulderFront, strapEnd, 0.014 * H);
    // Strap slider and a visible bartack at the shoulder.
    rb(M.IVORY, s * 0.12 * H, 0.80 * H, 0.092 * H, 0.023 * H, 0.025 * H, 0.008 * H, 0.004 * H);
    bx(M.FRAME, s * 0.12 * H, 0.853 * H, 0.063 * H, 0.024 * H, 0.003 * H, 0.004 * H);
  }

  // Head and neck, kept at the source age proportions and facing +z.
  rb(M.SKIN, 0, headBottom + 0.024 * H, 0.012 * H, 0.060 * H, 0.075 * H, 0.060 * H, 0.012 * H);
  rb(M.SKIN, 0, headY, faceZ, headW, headH, headD, 0.47 * Math.min(headW, headH, headD));
  for (const s of [-1, 1]) rb(M.SKIN, s * headW * 0.49, headY, faceZ, 0.025 * H, 0.045 * H, 0.040 * H, 0.009 * H);

  // Distinct short schoolboy cuts and shoulder-length ponytail styles follow their own originals.
  cylinder(M.HAIR, 0, H - 0.050 * H, faceZ - 0.002 * H, headW * 0.54, 0.100 * H,
    { axis: 'y', seg: 10, bevel: 0.028 * H, res: 1, uv: 0.2 });
  rb(M.HAIR, 0, headTop - 0.018 * H, faceFront - 0.006 * H, headW * 0.96, 0.035 * H, 0.020 * H, 0.008 * H);
  if (look.girl) {
    rb(M.HAIR, 0, headBottom + 0.075 * H, faceZ - headD * 0.68, headW * 0.98, 0.205 * H, 0.075 * H, 0.026 * H);
    rb(M.HAIR, 0.065 * H, headBottom + 0.045 * H, faceZ - headD * 0.76, 0.060 * H, 0.115 * H, 0.072 * H, 0.022 * H);
    for (const s of [-1, 1]) rb(M.HAIR, s * headW * 0.49, headBottom + 0.075 * H, faceZ + headD * 0.08,
      0.042 * H, 0.195 * H, 0.045 * H, 0.016 * H);
    bx(M.FRAME, -0.038 * H, headTop - 0.040 * H, faceFront + 0.002 * H, 0.034 * H, 0.009 * H, 0.004 * H);
  } else {
    for (const s of [-1, 1]) rb(M.HAIR, s * headW * 0.43, headTop - 0.085 * H, faceZ + 0.004 * H, 0.028 * H, 0.072 * H, 0.045 * H, 0.009 * H);
  }

  // Warm pale eye whites, the original dark pupils, brow strokes, a nose and a friendly smile.
  const eyeY = headY + 0.012 * H, eyeX = headW * 0.235;
  for (const s of [-1, 1]) {
    rb(M.IVORY, s * eyeX, eyeY, faceFront + 0.001 * H, 0.020 * H, 0.016 * H, 0.004 * H, 0.004 * H);
    rb(M.PUPIL, s * eyeX, eyeY, faceFront + 0.0035 * H, 0.008 * H, 0.011 * H, 0.003 * H, 0.002 * H);
    bx(M.HAIR, s * eyeX, eyeY + 0.024 * H, faceFront + 0.002 * H, 0.023 * H, 0.0035 * H, 0.003 * H);
  }
  rb(M.SKIN, 0, headY - 0.014 * H, faceFront + 0.004 * H, 0.012 * H, 0.018 * H, 0.012 * H, 0.004 * H);
  link(M.HAIR, [-0.012 * H, headY - 0.040 * H, faceFront + 0.003 * H], [0, headY - 0.044 * H, faceFront + 0.003 * H], 0.002 * H, 6);
  link(M.HAIR, [0, headY - 0.044 * H, faceFront + 0.003 * H], [0.012 * H, headY - 0.040 * H, faceFront + 0.003 * H], 0.002 * H, 6);

  // Bent sleeves and forearms reach naturally around the front clipboard.
  for (const s of [-1, 1]) {
    const shoulder = [s * 0.29 * w, 0.748 * H, 0.010 * H];
    const elbow = [s * 0.39 * w, 0.625 * H, 0.080 * H];
    const palmX = s * (boardW / 2 + 0.018 * H);
    const hand = [palmX, boardY, boardFront - 0.025 * H];
    // The rounded shoulder cap reaches the original full width without enlarging the silhouette.
    const capW = 0.040 * H, capX = s * (halfW - capW / 2);
    rb(M.SHIRT, capX, 0.758 * H, 0.012 * H, capW, 0.072 * H, 0.095 * H, 0.019 * H);
    link(M.SHIRT, shoulder, elbow, 0.041 * H);
    link(M.SKIN, elbow, hand, 0.030 * H);
    rb(M.SKIN, hand[0], hand[1], hand[2], 0.050 * H, 0.054 * H, 0.038 * H, 0.013 * H);
    rb(M.SKIN, s * (boardW / 2 + 0.002 * H), boardY - 0.014 * H, boardFront - 0.005 * H, 0.018 * H, 0.027 * H, 0.012 * H, 0.006 * H);
    // Slim wrist binding and two trouser-side stitches keep the forms legible.
    rb(M.FRAME, palmX, boardY, boardFront - 0.055 * H, 0.014 * H, 0.056 * H, 0.008 * H, 0.003 * H);
  }

  // Ivory hand-held clipboard with its original forward-facing layout, metal clip and drawn ruled study card.
  rb(M.IVORY, 0, boardY, boardZ, boardW, boardH, boardD, 0.010 * H);
  sticker(helper ? 1 : 0, 0, boardY, boardFront + 0.0002 * H, boardW - 0.022 * H, boardH - 0.020 * H);
  rb(M.FRAME, 0, boardY + boardH * 0.435, d / 2 - 0.0025 * H, 0.105 * H, 0.022 * H, 0.005 * H, 0.004 * H);
  for (const s of [-1, 1]) rb(M.PUPIL, s * 0.040 * H, boardY + boardH * 0.435, d / 2 - 0.003 * H, 0.006 * H, 0.006 * H, 0.003 * H, 0.002 * H);
  // A coloured pencil and its clip sit along the right edge of the paper.
  link(M.SHIRT, [boardW * 0.405, boardY - boardH * 0.31, boardFront - 0.005 * H],
    [boardW * 0.405, boardY + boardH * 0.30, boardFront - 0.005 * H], 0.0045 * H, 6);
  bx(M.FRAME, boardW * 0.405, boardY + boardH * 0.17, boardFront - 0.002 * H, 0.012 * H, 0.003 * H, 0.003 * H);
}

export default async function make(row) {
  const look = ORIGINAL[row.short];
  if (!look) throw new Error('Unknown prp198 learner: ' + row.short);

  const materials = [
    { name: 'Original skin tone', color: color(look.skin) },
    { name: 'Original shirt colour', color: color(look.shirt), texture: 0 },
    { name: 'Original navy trousers', color: color(look.trouser), texture: 0 },
    { name: 'Original hair colour', color: color(look.hair), texture: 1 },
    { name: 'Original warm ivory bag and clipboard', color: color(look.ivory), texture: 1 },
    { name: 'Original blue-gray straps and shoes', color: color(look.frame), texture: 2 },
    { name: 'Original dark eyes', color: color(look.pupil) },
    { name: 'Korean student labels', texture: 3 },
    { name: 'Original early-primary sage task square', color: [0.533276, 0.603827, 0.396755, 1], texture: 1 },
    { name: 'Original early-primary pink task square', color: [0.672443, 0.491021, 0.577580, 1], texture: 1 },
  ];
  const textures = [
    await fabricTexture(PALETTE.white, { seed: 198, size: 128 }),
    await paintTexture(PALETTE.white, { seed: 198, size: 128, chips: 1 }),
    await metalTexture(PALETTE.white, { seed: 198, size: 128 }),
    await printAtlas(look),
  ];
  makeMeasuredBody(row, look, M, sticker, link);
  return { materials, textures, bake: { strength: 0.26, far: 0.20, rays: 32 } };
}
