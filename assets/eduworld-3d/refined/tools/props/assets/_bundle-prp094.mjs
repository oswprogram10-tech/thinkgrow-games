// prp094: preserve the original +z fronts, construction, divisions, and per-part colours.
import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

// Read separately from each original GLB's COLOR_0 (the named GLB materials are white).
// Values are linear; texture recipes take their exact sRGB equivalents below.
const ORIGINAL = {
  'cork-noticeboard-001': { wood: [.63076, .45641, .27468], cork: [.59720, .47932, .28315], accent: [.47353, .59720, .63760], pins: 4, loose: 1 },
  'cork-noticeboard-003': { wood: [.63076, .45641, .27468], cork: [.59720, .47932, .28315], accent: [.67244, .50289, .57112], pins: 6, loose: 3 },
  'cork-noticeboard-002': { wood: [.63076, .45641, .27468], cork: [.59720, .47932, .28315], accent: [.53328, .59720, .39157], pins: 5, loose: 2 },
  'learning-pocket-rack-001': { wood: [.63076, .45641, .27468], ivory: [.83880, .78354, .66539], accent: [.47353, .59720, .63760], columns: 2 },
  'learning-pocket-rack-003': { wood: [.63076, .45641, .27468], ivory: [.83880, .78354, .66539], accent: [.67244, .50289, .57112], columns: 4 },
  'learning-pocket-rack-002': { wood: [.63076, .45641, .27468], ivory: [.83880, .78354, .66539], accent: [.53328, .59720, .39157], columns: 3 },
};
const srgb = c => c.map(v => 255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055));
const rgba = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const cheap = { seg: 1, res: 10 };
const TILE = {
  boardTitle: [0, 0, 256, 64], rackTitle: [256, 0, 256, 64],
  note0: [0, 64, 128, 192], note1: [128, 64, 128, 192], note2: [256, 64, 128, 192], note3: [384, 64, 128, 192],
  bookSketch: [138, 112, 108, 82], plantSketch: [268, 111, 104, 96],
  label0: [0, 256, 128, 48], label1: [128, 256, 128, 48], label2: [256, 256, 128, 48], label3: [384, 256, 128, 48],
  book0: [0, 304, 128, 128], book1: [128, 304, 128, 128], book2: [256, 304, 128, 128], book3: [384, 304, 128, 128],
  service: [0, 432, 256, 80], ruler: [256, 432, 128, 80], safe: [384, 432, 128, 80],
};

// A common print sheet is reused byte-for-byte across every board and rack.
async function printSheet() {
  const p = PALETTE;
  const rect = (x, y, w, h, fill, rx = 0, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" ${extra}/>`;
  const text = (x, y, s, size = 14, fill = hex(p.navy), extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${s}</text>`;
  let s = rect(0, 0, 512, 512, hex(p.ivory));
  for (const [x, title, subtitle] of [[0, '우리 반 소식', '함께 배우고 서로 도와요'], [256, '스스로 배워요', '읽고 · 쓰고 · 생각하고']]) {
    s += rect(x + 3, 3, 250, 58, hex(p.cream), 9) + text(x + 128, 30, title, 24, hex(p.navy), 'text-anchor="middle"') + text(x + 128, 50, subtitle, 11, hex(p.charcoal), 'text-anchor="middle"');
  }
  const titles = ['이 주의 약속', '도서 나눔', '우리 반 정원', '탐구하는 날'];
  const lines = [['차례를 지켜요', '친구 말을 들어요', '함께 정리해요'], ['읽은 책을 나눠요', '마음에 든 한 문장', '친구에게 소개해요'], ['씨앗을 심어요', '햇빛과 물을 줘요', '매일 관찰해요'], ['어떤 모양일까요?', '자세히 살펴봐요', '생각을 그려봐요']];
  const fills = [p.butter, p.sky, p.sage, p.blush];
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    s += rect(x, 64, 128, 192, hex(p.ivory)) + rect(x + 8, 76, 112, 30, hex(fills[i]), 5) + text(x + 64, 97, titles[i], 15, hex(p.navy), 'text-anchor="middle"');
    if (i === 0) {
      for (let k = 0; k < 3; k++) s += rect(x + 19, 121 + k * 24, 9, 9, 'none', 2, `stroke="${hex(p.navy)}" stroke-width="2"`) + text(x + 36, 129 + k * 24, ['01', '02', '03'][k], 12);
      s += `<path d="M${x + 63} 187l12 10 30-35" fill="none" stroke="${hex(p.sage)}" stroke-width="6" stroke-linecap="round"/>`;
    } else if (i === 1) {
      s += `<path d="M${x + 25} 127q18-9 39 0q21-9 39 0v53q-18-9-39 0q-21-9-39 0z" fill="${hex(p.sky)}" stroke="${hex(p.navy)}" stroke-width="2"/><path d="M${x + 64} 128v50" stroke="${hex(p.navy)}" stroke-width="2"/>`;
    } else if (i === 2) {
      s += `<path d="M${x + 64} 190v-63M${x + 64} 155q-40-5-30-27q29-4 30 27M${x + 64} 144q37-5 28-26q-28-2-28 26" fill="${hex(p.sage)}" stroke="${hex(p.navy)}" stroke-width="2"/>` + rect(x + 40, 180, 48, 21, hex(p.clay), 3);
    } else {
      s += `<circle cx="${x + 57}" cy="148" r="25" fill="none" stroke="${hex(p.navy)}" stroke-width="5"/><path d="M${x + 76} 168l22 24" stroke="${hex(p.navy)}" stroke-width="8" stroke-linecap="round"/>`;
    }
    lines[i].forEach((t, k) => { s += text(x + 64, 218 + k * 13, t, 10, hex(p.charcoal), 'text-anchor="middle"'); });
    s += rect(x, 256, 128, 48, hex(p.ivory)) + rect(x + 5, 261, 118, 38, 'none', 5, `stroke="${hex(fills[i])}" stroke-width="3"`) + text(x + 14, 285, '0' + (i + 1), 10) + text(x + 74, 286, ['읽기 자료', '쓰기 활동', '탐구 놀이', '함께 약속'][i], 17, hex(p.navy), 'text-anchor="middle"');
    s += rect(x, 304, 128, 128, hex(fills[i])) + rect(x + 7, 304, 7, 128, hex(p.cream)) + text(x + 70, 338, ['국어', '수학', '과학', '그림책'][i], 25, hex(p.navy), 'text-anchor="middle"') + text(x + 70, 415, '우리들의 배움', 10, hex(p.navy), 'text-anchor="middle"');
    s += `<circle cx="${x + 69}" cy="375" r="21" fill="${hex(p.ivory)}"/><path d="M${x + 57} 375h24m-12-12v24" stroke="${hex(p.navy)}" stroke-width="3"/>`;
  }
  s += rect(0, 432, 256, 80, hex(p.cream)) + text(128, 459, '교실 비품 · 점검 완료', 21, hex(p.navy), 'text-anchor="middle"') + text(128, 484, '안전하게 사용하고 함께 정리해요', 13, hex(p.charcoal), 'text-anchor="middle"') + text(128, 503, 'THINK · LEARN · SHARE', 10, hex(p.charcoal), 'text-anchor="middle"');
  s += rect(256, 432, 128, 80, hex(p.sand));
  for (let i = 0; i < 21; i++) s += `<path d="M${260 + i * 6} 437v${i % 5 === 0 ? 20 : 10}" stroke="${hex(p.navy)}" stroke-width="1"/>`;
  s += text(320, 492, '0   5   10   15   20', 11, hex(p.navy), 'text-anchor="middle"') + rect(384, 432, 128, 80, hex(p.cream)) + text(448, 464, '제자리에', 18, hex(p.navy), 'text-anchor="middle"') + text(448, 490, '쏙!', 22, hex(p.navy), 'text-anchor="middle"');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei, sans-serif">${s}</g></svg>`, 512, 512);
}

async function corkTexture(color) {
  const base = srgb(color); let s = `<rect width="256" height="256" fill="${hex(base)}"/>`;
  // Fine, deterministic cork granules, using the source colour without a hue shift.
  let seed = 94075;
  const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 1600; i++) {
    const x = random() * 256, y = random() * 256, k = .83 + random() * .32;
    s += `<ellipse cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" rx="${(.25 + random() * 1.05).toFixed(2)}" ry="${(.3 + random() * 1.5).toFixed(2)}" fill="${hex(base.map(v => Math.min(255, v * k)))}"/>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${s}</svg>`, 256, 256);
}

const M = { wood: 0, accent: 1, surface: 2, print: 3, metal: 4, ink: 5, paper: 6, book0: 7, book1: 8, book2: 9, book3: 10 };
function patch(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [a, b, c, d] = TILE[tile];
  p.uvs = [a / 512, (b + d) / 512, (a + c) / 512, (b + d) / 512, (a + c) / 512, b / 512, a / 512, b / 512];
  return p;
}
function screw(x, y, z, facing = 1, radius = .0045) {
  cylinder(M.metal, x, y, z, radius, .002, { axis: 'z', seg: 8, res: 10 });
  decal(M.ink, x, y, z + facing * .0011, radius * 1.2, .001, facing === 1 ? '+z' : '-z');
}
function rearMounts(W, D, H, n = 2) {
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - .5) * W * .69, z = -D / 2 + .004;
    roundedBox(M.metal, x, H - .085, z, .037, .058, .004, .001, cheap);
    cylinder(M.ink, x, H - .079, -D / 2 + .0015, .006, .003, { axis: 'z', seg: 8, res: 10 });
    screw(x, H - .105, -D / 2 + .0015, -1, .004);
  }
  patch('service', 0, H * .23, -D / 2 + .0052, W * .24, W * .075, '-z');
}

function board({ w: W, d: D, h: H }, look) {
  const sx = W / 1.83, sz = D / .1625;
  const z = v => v * sz;
  // Original full wooden backing, cork inset, and low projecting pin tray.
  roundedBox(M.wood, 0, (H + .0025) / 2, z(-.05375) + .00275, W, H - .0025, .055 * sz - .0055, .005, { seg: 2, res: .3, uv: 1.05 });
  roundedBox(M.surface, 0, .5425, z(-.02175), W - .08 * sx, 1, .018 * sz, .005, { seg: 1, res: .17, uv: .35 });
  for (const sign of [-1, 1]) {
    roundedBox(M.wood, sign * (W / 2 - .019 * sx), .5425, z(-.020), .038 * sx, H - .0025, .025 * sz, .006, { ...cheap, uv: 1.05 });
    roundedBox(M.wood, 0, sign < 0 ? .0225 : H - .0175, z(-.020), W - .072 * sx, .035, .025 * sz, .005, { ...cheap, uv: 1.05 });
  }
  roundedBox(M.wood, 0, .0175, z(.01125), W - .08 * sx, .035, .14 * sz, .008, { seg: 2, res: .3, uv: 1.05 });
  roundedBox(M.wood, 0, .029, z(.07425), W - .086 * sx, .012, .014 * sz, .004, cheap);
  for (const sign of [-1, 1]) for (const y of [.087, H - .075]) screw(sign * (W / 2 - .02 * sx), y, z(-.0058), 1, .004);
  patch('boardTitle', W * .235, .962, z(-.0119), .40 * sx, .10);
  // Keep every original pin location and variant count; small notices hang from the pins.
  for (let i = 0; i < look.pins; i++) {
    const x = (-.599225 + .26 * i) * sx;
    const note = i !== 1 || look.pins === 4;
    if (note) {
      const width = .209 * sx, height = i % 2 ? .25 : .30, cy = .818 - height / 2;
      const p = roundedBox(M.paper, x, cy, z(-.009), width, height, .0022, .0008, cheap);
      const d = patch('note' + (i % 4), x, cy, z(-.0075), width - .009, height - .009);
      const angle = [1.2, -2.0, 1.4, -1.1, .8, -1.4][i];
      transform(p, { rotZ: angle, about: [x, .819, z(-.009)] });
      transform(d, { rotZ: angle, about: [x, .819, z(-.009)] });
    }
    cylinder(M.metal, x, .8225, z(-.002), .002, .019 * sz, { axis: 'z', seg: 6, res: 10 });
    cylinder(M.accent, x, .8225, z(.01325), .015, .022 * sz, { axis: 'z', seg: 10, res: 10 });
  }
  // Spare pin blocks remain in the same lower-left tray area as the original.
  for (let i = 0; i < look.loose; i++) {
    roundedBox(M.accent, (-.6125 + .07 * i) * sx, .044, z(.00625), .045 * sx, .018, .012 * sz, .004, cheap);
    cylinder(M.metal, (-.6125 + .07 * i) * sx, .0535, z(.00625), .002, .007, { seg: 6, res: 10 });
  }
  // Children's observation sketches, attached with two small pieces of masking tape.
  const sketches = look.loose === 3 ? 2 : 1;
  for (let i = 0; i < sketches; i++) {
    const x = (sketches === 2 ? -.20 + .43 * i : look.loose === 1 ? .23 : -.17) * W;
    const y = .31 + .025 * i, width = .29 * sx, height = .215;
    const pieces = [
      roundedBox(M.paper, x, y, z(-.009), width, height, .0022, .0008, cheap),
      patch(i === 0 && look.loose !== 2 ? 'plantSketch' : 'bookSketch', x, y, z(-.0075), width - .018, height - .016),
    ];
    for (const sign of [-1, 1]) pieces.push(roundedBox(M.book0, x + sign * width * .28, y + height / 2, z(-.0058), .062, .022, .0012, .0004, cheap));
    for (const p of pieces) transform(p, { rotZ: i % 2 ? 3 : -2.5, about: [x, y, z(-.009)] });
  }
  patch('ruler', .17 * sx, .0354, z(.025), .30 * sx, .037, 'up');
  // A small tray lip label and understated rear mounting hardware finish both views.
  patch('safe', .60 * sx, .0353, z(.045), .11 * sx, .024, 'up');
  rearMounts(W, D, H);
}

function book(x, bottom, z, width, height, depth, kind, tilt = 0) {
  const made = [];
  const color = M.book0 + kind;
  made.push(roundedBox(color, x, bottom + height / 2, z, width, height, depth, .003, cheap));
  made.push(patch('book' + kind, x, bottom + height / 2, z + depth / 2 + .001, width - .012, height - .014));
  // Page-edge layers show on the top without adding a separate texture.
  made.push(box(M.paper, x + .001, bottom + height - .004, z, width - .007, .003, depth - .006));
  for (const dx of [-.018, .018]) made.push(decal(M.ink, x + dx, bottom + height - .0022, z, .0007, Math.max(.005, depth - .009), 'up'));
  if (kind === 1) made.push(roundedBox(M.accent, x + width * .24, bottom + height + .004, z, .033, .013, .012, .003, cheap));
  if (tilt) for (const p of made) transform(p, { rotZ: tilt, about: [x, bottom, z] });
}

function rack({ w: W, d: D, h: H }, look) {
  const sx = W / 1.1, sz = D / .2575, coreD = .20 * sz, coreZ = -.02875 * sz, post = .045 * sx;
  roundedBox(M.wood, 0, H / 2, (-.12875 + .0225) * sz + .0029, W, H, .045 * sz - .0058, .005, { ...cheap, uv: 1.05 });
  // The original upright count is 3 / 5 / 4 for balanced / modular / reinforced.
  for (let i = 0; i <= look.columns; i++) {
    const x = i === 0 ? -W / 2 + post / 2 : i === look.columns ? W / 2 - post / 2 : (i / look.columns - .5) * W;
    roundedBox(M.wood, x, H / 2, coreZ + .0029, post, H, coreD - .0058, .007, { ...cheap, uv: 1.05 });
  }
  // All four original ivory horizontal rails stay ivory, including their end grain.
  for (const y of [.0225, .4575, .8925, 1.3275]) {
    roundedBox(M.surface, 0, y, coreZ + .0026, W, .045, coreD - .0052, .007, { ...cheap, uv: .35 });
    for (const sign of [-1, 1]) screw(sign * (W / 2 - post / 2), y, .07125 * sz + .0015, 1, .0038);
  }
  for (let row = 0; row < 3; row++) {
    const bottom = .10 + .41 * row, front = D / 2 - .004, lipZ = front - .0175 * sz;
    // Original coloured full-width 24cm fronts: no colour reassignment to rails or posts.
    roundedBox(M.accent, 0, bottom + .12, lipZ, W - .05 * sx, .24, .035 * sz, .008, { seg: 2, res: 10, uv: .4 });
    roundedBox(M.accent, 0, bottom + .233, D / 2 - .0185 * sz, W - .057 * sx, .014, .037 * sz, .005, cheap);
    roundedBox(M.wood, 0, bottom + .007, .043 * sz, W - .06 * sx, .014, .137 * sz, .004, { ...cheap, uv: 1.05 });
    for (const sign of [-1, 1]) roundedBox(M.wood, sign * (W / 2 - .035 * sx), bottom + .118, .080 * sz, .017 * sx, .226, .067 * sz, .004, cheap);
    const labelW = Math.min(.245, W * .24);
    roundedBox(M.metal, 0, bottom + .124, front + .0022, labelW + .012, .058, .003, .001, cheap);
    patch('label' + row, 0, bottom + .124, front + .0039, labelW, .050);
    for (const sign of [-1, 1]) screw(sign * (W / 2 - .052 * sx), bottom + .12, front + .0016, 1, .0038);
    // A mix of books and slim work folders peeks out of the actual pocket openings.
    const contents = Math.min(look.columns, 3);
    for (let col = 0; col < contents; col++) {
      const bay = look.columns === 4 && col === 2 ? 3 : col;
      const x = ((bay + .5) / look.columns - .5) * W;
      const kind = (row + col) % 4, height = .27 + .02 * ((row + col) % 3);
      book(x, bottom + .016, .054 * sz, Math.min(.18, W / look.columns * .68), height, .026, kind, col % 2 ? -3 : 2);
    }
    if (look.columns === 4 && row === 2) {
      // The fourth-bay modular variant has one rolled activity sheet in its spare bay.
      const x = W * .125, y = bottom + .016, z = .043 * sz;
      cylinder(M.paper, x, y + .155, z, .013, .31, { axis: 'y', seg: 10, res: 10 });
      cylinder(M.ink, x, y + .3102, z, .0065, .0005, { axis: 'y', seg: 8, res: 10 });
      cylinder(M.accent, x, y + .258, z, .0135, .006, { axis: 'y', seg: 10, res: 10 });
    }
    // A short visible stitch-like seam on the coloured fronts reads as a rolled pocket edge.
    box(M.accent, 0, bottom + .014, front + .0005, W - .11 * sx, .002, .001);
  }
  patch('rackTitle', 0, 1.3275, .07125 * sz + .0005, .33 * sx, .038);
  rearMounts(W, D, H);
}

export default async function make(row) {
  const key = row.short.replace(/^interior-200-/, '').replace(/-v1$/, ''), look = ORIGINAL[key];
  if (!look) throw new Error('Unknown prp094 model: ' + row.short);
  const isBoard = key.startsWith('cork-');
  const textures = [
    await woodTexture({ ...WOODS.oak, grain: WOODS.oak.grain * .36, base: srgb(look.wood) }, { size: 256, seed: 940, marks: true }),
    await paintTexture(srgb(look.accent), { size: 128, seed: 944, chips: 1 }),
    isBoard ? await corkTexture(look.cork) : await paintTexture(srgb(look.ivory), { size: 128, seed: 942, chips: 1 }),
    await printSheet(),
    await metalTexture(PALETTE.steel, { size: 64, seed: 943 }),
  ];
  const materials = [
    { name: 'Original warm tan wood · fine grain', texture: 0 },
    { name: 'Original variant accent · same original parts', texture: 1 },
    { name: isBoard ? 'Original honey cork · fine granules' : 'Original warm ivory rails', texture: 2 },
    { name: 'Shared Korean classroom print atlas', texture: 3 },
    { name: 'Satin metal screws and holders', texture: 4 },
    { name: 'Fine screw slots and paper edges', color: rgba(PALETTE.charcoal) },
    { name: 'Warm paper', color: rgba(PALETTE.ivory) },
    ...[PALETTE.butter, PALETTE.sky, PALETTE.sage, PALETTE.blush].map((c, i) => ({ name: 'Learning book ' + i, color: rgba(c) })),
  ];
  if (isBoard) board(row, look); else rack(row, look);
  return { materials, textures, bake: { strength: .38, far: .17 } };
}
