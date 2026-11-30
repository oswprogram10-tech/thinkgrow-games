// 미술 아틀리에 갤러리: retain the compact white studio, blue-green side gallery,
// flat front block, north-light sawtooth roof and rooftop painter's palette, while making the street face
// read as a lived-in Korean neighbourhood art workshop.
import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, woodTexture,
  glassTexture, roofTexture, drawing,
} from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => {
  const s = (v * k) / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const hex = (c, k = 1) => `#${c.map((v) => Math.round(v * k).toString(16).padStart(2, '0')).join('')}`;
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const soft = { seg: 1, res: 5 };
const tube = { seg: 8, res: 6 };

const M = {
  wall: 0, paving: 1, wood: 2, glass: 3, roof: 4, atlas: 5,
  trim: 6, dark: 7, teal: 8, mint: 9, butter: 10, clay: 11,
  blush: 12, lilac: 13, sage: 14, brass: 15, steel: 16, charcoal: 17,
  cream: 18, ivory: 19, red: 20, blue: 21, canvas: 22, soil: 23,
};
const COLORS = { ...P, red: P.clay, blue: P.navy };

const PANELS = {
  sign: [0, 0, 512, 105],
  gallery: [0, 118, 252, 196],
  studio: [260, 118, 252, 196],
  open: [0, 330, 118, 62],
  number: [126, 330, 118, 62],
  poster: [258, 330, 254, 112],
  small: [0, 404, 244, 108],
};

function atlasSvg() {
  const c = (name, k = 1) => hex(COLORS[name], k);
  const walnut = hex(WOODS.walnut.base);
  const ink = c('charcoal');
  const text = (x, y, value, size, fill = ink, extra = '') =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}" ${extra}>${value}</text>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${c('ivory')}"/>`;

  // Large sign: deliberately simple lettering, with a brush and palette motif rather than a logo.
  svg += `<rect x="3" y="3" width="506" height="99" rx="10" fill="${c('teal')}"/><rect x="9" y="9" width="494" height="87" rx="7" fill="none" stroke="${c('butter')}" stroke-width="5"/>`;
  svg += `<path d="M34 76q19-44 39-50 9-3 14 5-6 21-38 48Z" fill="${c('butter')}"/><path d="M43 73 80 31" stroke="${c('clay')}" stroke-width="7"/><circle cx="82" cy="28" r="7" fill="${c('red')}"/>`;
  svg += text(300, 54, '미술 아틀리에', 48, c('ivory'), 'text-anchor="middle" font-weight="bold"');
  svg += text(303, 84, '갤러리 · 창작교실', 25, c('butter'), 'text-anchor="middle"');

  // Gallery window: framed paintings, a leaning canvas and a little plant are visible behind opaque glass.
  svg += `<g transform="translate(0 118)"><rect width="252" height="196" fill="${c('sky')}"/><rect x="10" y="10" width="232" height="178" fill="${c('cream')}"/>`;
  svg += `<rect x="18" y="22" width="92" height="108" fill="${c('blush')}"/><path d="M18 112 52 69l24 25 20-31 14 49Z" fill="${c('teal')}"/><circle cx="70" cy="56" r="17" fill="${c('butter')}"/>`;
  svg += `<rect x="122" y="23" width="99" height="107" fill="${c('lilac')}"/><path d="M137 101 161 48l16 27 15-17 19 43Z" fill="${c('sage')}"/><circle cx="180" cy="52" r="13" fill="${c('peach')}"/>`;
  svg += `<rect x="16" y="138" width="220" height="11" rx="2" fill="${walnut}"/><path d="M38 176h34l-6-30H44Z" fill="${c('clay')}"/><path d="M55 146v-30m0 17q-18-16-20-3m20-4q19-15 21-3" fill="none" stroke="${c('sage')}" stroke-width="6"/><path d="M158 182V137l42 17v28Z" fill="${c('butter')}" stroke="${c('navy', .7)}" stroke-width="3"/>`;
  svg += `<path d="M12 12h30L9 160v-65Zm199 0h31v176h-16Z" fill="${c('white')}" opacity=".27"/></g>`;

  // Studio window: shelf, jars of paint and a standing easel.
  svg += `<g transform="translate(260 118)"><rect width="252" height="196" fill="${c('sky')}"/><rect x="10" y="10" width="232" height="178" fill="${c('ivory')}"/>`;
  svg += `<rect x="18" y="22" width="216" height="12" fill="${c('mint')}"/><rect x="18" y="92" width="216" height="10" fill="${walnut}"/><rect x="18" y="148" width="216" height="10" fill="${walnut}"/>`;
  for (const [x, y, color, h] of [[30, 87, 'red', 37], [53, 85, 'butter', 40], [77, 88, 'teal', 34], [101, 82, 'lilac', 43], [127, 87, 'clay', 38], [153, 84, 'blue', 41], [181, 89, 'sage', 36], [207, 84, 'blush', 42]]) {
    svg += `<rect x="${x}" y="${y - h}" width="16" height="${h}" rx="2" fill="${c(color)}"/><path d="M${x + 4} ${y - h + 5}v${h - 10}" stroke="${c('ivory')}" stroke-width="2" opacity=".7"/>`;
  }
  svg += `<path d="M65 181 94 73l43 15-29 98Z" fill="${c('peach')}" stroke="${c('charcoal')}" stroke-width="3"/><path d="M77 166 101 91l24 8-24 77Z" fill="${c('butter')}"/><path d="M67 181h76M91 182l-17 14m50-14 17 14" stroke="${c('charcoal')}" stroke-width="4"/><circle cx="188" cy="173" r="17" fill="${c('clay')}"/><path d="M188 156v-35m0 16q-20-14-23-2m23-6q19-17 24-4" fill="none" stroke="${c('sage')}" stroke-width="6"/><path d="M12 12h28L9 169v-74Zm203 0h21v176h-13Z" fill="${c('white')}" opacity=".24"/></g>`;

  svg += `<rect x="0" y="330" width="118" height="62" rx="8" fill="${c('butter')}"/>` + text(59, 370, '영업중', 27, c('teal'), 'text-anchor="middle" font-weight="bold"');
  svg += `<rect x="126" y="330" width="118" height="62" rx="8" fill="${c('navy')}"/>` + text(185, 370, '12-3', 29, c('ivory'), 'text-anchor="middle"');
  svg += `<g transform="translate(258 330)"><rect width="254" height="112" rx="8" fill="${c('cream')}"/><rect x="5" y="5" width="244" height="102" rx="6" fill="none" stroke="${c('teal')}" stroke-width="3"/>`;
  svg += text(127, 31, '오늘의 전시', 25, c('charcoal'), 'text-anchor="middle" font-weight="bold"');
  svg += `<rect x="20" y="43" width="54" height="46" fill="${c('blush')}"/><circle cx="47" cy="61" r="12" fill="${c('butter')}"/><path d="M25 84 42 68l13 10 11-15 8 21Z" fill="${c('teal')}"/><rect x="91" y="43" width="54" height="46" fill="${c('lilac')}"/><path d="M97 82 117 53l9 15 12-9 13 23Z" fill="${c('sage')}"/><rect x="163" y="43" width="70" height="46" fill="${c('sky')}"/><text x="198" y="71" font-family="WenQuanYi Zen Hei" font-size="18" text-anchor="middle" fill="${c('navy')}">작품전</text></g>`;
  svg += `<g transform="translate(0 404)"><rect width="244" height="108" rx="8" fill="${c('teal')}"/><text x="122" y="34" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="${c('ivory')}">작품 전시중</text><path d="M48 92 75 32l27 60M71 69h37M146 91V35l43 13v43Z" fill="none" stroke="${c('butter')}" stroke-width="5"/><circle cx="168" cy="62" r="11" fill="${c('blush')}"/></g>`;
  return `${svg}</svg>`;
}

function image(name, x, y, z, w, h, facing = '+z') {
  const [u, v, uw, vh] = PANELS[name];
  const p = decal(M.atlas, x, y, z, w, h, facing);
  p.uvs = p.uvs.map((value, i) => i % 2 === 0 ? u / 512 + value * uw / 512 : v / 512 + value * vh / 512);
  return p;
}

function frontWindow(x, y, w, h, scene = 'gallery', z = 1.79) {
  box(M.dark, x, y, z, w + .14, h + .14, .12);
  box(M.wood, x, y, z + .055, w + .07, h + .07, .075);
  image(scene, x, y, z + .098, w - .07, h - .07);
  for (const side of [-1, 1]) box(M.trim, x + side * (w / 2 + .018), y, z + .13, .06, h + .08, .055);
  box(M.trim, x, y + h / 2 + .018, z + .13, w + .10, .06, .055);
  box(M.wood, x, y - h / 2 - .055, z + .13, w + .20, .13, .22);
  box(M.trim, x, y - h / 2 - .12, z + .14, w + .24, .045, .23);
  box(M.wood, x, y, z + .145, .035, h - .07, .045);
  box(M.wood, x, y - .03, z + .145, w - .07, .035, .045);
}

function sideWindow(side, z, y, w, h, scene = false) {
  const x = side * 2.535;
  const facing = side > 0 ? '+x' : '-x';
  box(M.dark, x, y, z, .12, h + .14, w + .14);
  box(M.wood, x - side * .055, y, z, .075, h + .07, w + .07);
  if (scene) image('studio', x + side * .05, y, z, h - .08, w - .08, facing);
  else decal(M.glass, x + side * .05, y, z, h - .08, w - .08, facing);
  box(M.trim, x + side * .015, y, z - w / 2 - .018, .055, h + .08, .06);
  box(M.trim, x + side * .015, y, z + w / 2 + .018, .055, h + .08, .06);
  box(M.wood, x + side * .015, y - h / 2 - .055, z, .10, .13, w + .20);
  box(M.trim, x + side * .015, y - h / 2 - .12, z, .07, .045, w + .24);
  box(M.wood, x + side * .015, y, z, .045, .035, w - .08);
}

function rearWindow(x, y, w, h, scene = false) {
  box(M.dark, x, y, -2.265, w + .14, h + .14, .12);
  box(M.wood, x, y, -2.32, w + .07, h + .07, .075);
  if (scene) image('gallery', x, y, -2.365, w - .07, h - .07, '-z');
  else decal(M.glass, x, y, -2.365, w - .07, h - .07, '-z');
  for (const side of [-1, 1]) box(M.trim, x + side * (w / 2 + .018), y, -2.40, .06, h + .08, .055);
  box(M.trim, x, y + h / 2 + .018, -2.40, w + .10, .06, .055);
  box(M.wood, x, y - h / 2 - .055, -2.36, w + .20, .12, .12);
  box(M.trim, x, y - h / 2 - .12, -2.405, w + .24, .07, .045);
  box(M.wood, x, y, -2.415, .035, h - .07, .045);
}

function stripedAwning(cx, y, z, width = 1.52) {
  for (let i = 0; i < 8; i++) {
    const x = cx - width / 2 + (i + .5) * width / 8;
    const p = box(i % 2 ? M.ivory : M.mint, x, y, z, width / 8 + .006, .07, .34);
    transform(p, { rotX: -12, about: [x, y, z] });
    box(i % 2 ? M.ivory : M.mint, x, y - .065, z + .15, width / 8 + .006, .10, .045);
  }
  for (const x of [cx - width * .43, cx + width * .43]) {
    const stay = box(M.brass, x, y - .12, z - .01, .035, .29, .035);
    transform(stay, { rotX: 20, about: [x, y - .12, z - .01] });
  }
}

function plant(x, z, flower = false) {
  box(M.paving, x, .23, z, .40, .08, .29);
  roundedBox(M.clay, x, .42, z, .31, .30, .24, .035, soft);
  box(M.cream, x, .58, z, .33, .04, .25);
  box(M.soil, x, .605, z, .25, .012, .17);
  cylinder(M.wood, x, .78, z, .022, .34, { seg: 6, res: 5 });
  for (const [dx, yy, ww, hh] of [[-.08, .86, .23, .19], [.08, .94, .25, .22], [0, 1.10, .28, .24]]) {
    roundedBox(M.sage, x + dx, yy, z, ww, hh, .17, .045, soft);
  }
  if (flower) for (const dx of [-.075, .075]) {
    cylinder(M.blush, x + dx, 1.25, z, .052, .05, { seg: 6, res: 5 });
    cylinder(M.butter, x + dx, 1.285, z, .018, .02, { seg: 6, res: 5 });
  }
}

function pipe(x, z, top = 3.35) {
  cylinder(M.teal, x, (top + .23) / 2, z, .035, top - .23, { seg: 8, res: 5 });
  for (const y of [.55, 1.72, 2.92]) box(M.brass, x + (x < 0 ? .04 : -.04), y, z, .07, .035, .07);
  box(M.teal, x + (x < 0 ? .10 : -.10), .25, z, .20, .07, .07);
}

function easel(x, z) {
  for (const dx of [-.20, .20]) {
    const leg = box(M.wood, x + dx, .59, z + .05, .055, .95, .055);
    transform(leg, { rotZ: dx < 0 ? -12 : 12, about: [x + dx, .59, z + .05] });
  }
  const canvas = box(M.canvas, x, 1.08, z, .56, .72, .055);
  transform(canvas, { rotX: -3, about: [x, 1.08, z] });
  image('small', x, 1.08, z + .034, .48, .58);
  box(M.wood, x, .66, z, .70, .055, .08);
}

function bench(x, z) {
  roundedBox(M.wood, x, .55, z, 1.05, .10, .32, .025, soft);
  for (const dx of [-.40, .40]) {
    box(M.dark, x + dx, .34, z, .065, .38, .08);
    box(M.dark, x + dx, .72, z - .10, .055, .72, .055);
  }
  box(M.wood, x, .79, z - .10, 1.04, .10, .055);
}

export default async function make(row) {
  const wallTone = mix(P.cream, P.ivory, .38);
  const roofTone = mix(P.navy, P.charcoal, .18);

  // Six shared images stay within the town texture budget: wall, paving, wood, glass, roof and one sign/window atlas.
  const textures = [
    await plasterTexture(wallTone, { size: 256, seed: 4101 }),
    await concreteTexture(mix(P.sand, P.ivory, .42), { size: 128, joint: .65, seed: 4102 }),
    await woodTexture('oak', { size: 128, seed: 4103, marks: false }),
    await glassTexture({ tint: mix(P.sky, P.teal, .22), curtain: P.ivory, size: 128, seed: 4104 }),
    await roofTexture(roofTone, { size: 128, rows: 9, seed: 4105 }),
    await drawing(atlasSvg(), 512, 512),
  ];
  const materials = [
    { name: 'Warm plaster', texture: 0 },
    { name: 'Paving and stone', texture: 1 },
    { name: 'Oak frames and benches', texture: 2 },
    { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Muted charcoal roof tiles', texture: 4 },
    { name: 'Korean art studio signs and displays', texture: 5 },
    { name: 'Ivory trim', color: rgb(P.ivory) },
    { name: 'Deep window reveals', color: rgb(P.charcoal) },
    { name: 'Gallery teal', color: rgb(P.teal) },
    { name: 'Mint accent', color: rgb(P.mint) },
    { name: 'Butter light', color: rgb(P.butter) },
    { name: 'Terracotta', color: rgb(P.clay) },
    { name: 'Blush flowers', color: rgb(P.blush) },
    { name: 'Lilac canvas', color: rgb(P.lilac) },
    { name: 'Sage foliage', color: rgb(P.sage) },
    { name: 'Brass fittings', color: rgb(P.brass) },
    { name: 'Galvanized steel', color: rgb(P.steel) },
    { name: 'Charcoal hardware', color: rgb(P.charcoal, .88) },
    { name: 'Cream paint', color: rgb(P.cream) },
    { name: 'Ivory paint', color: rgb(P.ivory) },
    { name: 'Red pencil paint', color: rgb(P.blush, .85) },
    { name: 'Blue artwork', color: rgb(P.navy) },
    { name: 'Canvas white', color: rgb(P.ivory, .96) },
    { name: 'Potting soil', color: rgb(WOODS.walnut.base, .62) },
  ];

  // The exact catalog slab establishes the centred 5.2 x 4.9 footprint and floor at y=0.
  box(M.paving, 0, .06, 0, row.w, .12, row.d, { uv: 1.25, res: 1.0 });
  box(M.ivory, 0, .135, 0, row.w - .16, .03, row.d - .16);
  box(M.paving, 0, .17, 0, row.w - .30, .04, row.d - .30, { uv: 1.2 });

  // Original massing: tall pale front studio block, lower aqua side gallery, and
  // three glazed north-light teeth rising across the rear half of the roof.
  box(M.wall, -.35, 1.85, -.30, 4.35, 3.00, 4.05, { uv: 1.35, res: .9 });
  box(M.dark, -.35, .52, -.30, 4.40, .25, 4.10);
  box(M.trim, -.35, .69, -.30, 4.30, .045, 4.00);
  box(M.teal, 2.05, 1.45, -.35, 1.10, 2.30, 2.15, { uv: 1.1 });
  box(M.trim, 2.05, 2.64, -.35, 1.10, .12, 2.25);
  box(M.ivory, 2.05, 2.72, -.35, 1.02, .035, 2.16);
  box(M.teal, 2.05, .63, -.35, 1.10, .16, 2.20);
  // A flat street-facing cap leads into three repeated sawtooth skylights at the rear.
  box(M.dark, -.35, 3.41, 1.12, 4.50, .14, 2.08);
  box(M.wall, -.35, 3.60, 2.12, 4.48, .38, .14);
  box(M.trim, -.35, 3.80, 2.13, 4.50, .045, .18);
  const toothPitch = .94, toothStart = .57, toothRise = .72;
  const roofSlope = Math.hypot(toothPitch, toothRise), roofAngle = Math.atan2(toothRise, toothPitch) * 180 / Math.PI;
  for (let i = 0; i < 3; i++) {
    const front = toothStart - i * toothPitch, back = front - toothPitch;
    const midZ = (front + back) / 2, midY = 3.40 + toothRise / 2;
    const slope = box(M.roof, -.35, midY, midZ, 4.48, .10, roofSlope, { uv: 1, res: .7 });
    transform(slope, { rotX: -roofAngle, about: [-.35, midY, midZ] });
    // Face the clerestory panes toward the street (+z), as on the original roof.
    box(M.dark, -.35, 3.78, front - .02, 4.39, .76, .075);
    box(M.glass, -.35, 3.78, front + .025, 4.27, .64, .025);
    for (const x of [-2.35, -1.35, -.35, .65, 1.65]) box(M.trim, x, 3.78, front + .043, .035, .68, .035);
    box(M.trim, -.35, 3.44, front + .043, 4.30, .035, .035);
    box(M.trim, -.35, 4.12, front + .043, 4.30, .035, .035);
  }
  box(M.dark, -.35, 3.69, toothStart - 3 * toothPitch - .02, 4.40, .60, .075);
  box(M.glass, -.35, 3.69, toothStart - 3 * toothPitch - .065, 4.27, .48, .025);
  box(M.dark, -.35, 3.42, .62, 4.50, .08, .10);
  box(M.dark, -.35, 3.42, -2.28, 4.50, .08, .10);

  // Front glazing: a tall gallery window, a practical door, and three small canvases on the wall.
  frontWindow(-1.30, 1.54, 1.34, 1.88, 'gallery');
  stripedAwning(-1.30, 2.62, 1.94, 1.54);
  const ex = row.entrance.x, ez = row.entrance.z;
  box(M.paving, ex, .225, 2.30, 1.28, .10, .30);
  box(M.ivory, ex, .29, 2.36, 1.12, .04, .18);
  box(M.dark, ex, 1.28, 2.39, .96, 2.12, .08);
  box(M.teal, ex, 1.28, 2.42, .84, 1.98, .045);
  decal(M.glass, ex, 1.60, 2.448, .56, .94, '+z');
  image('open', ex, 1.92, 2.449, .34, .18);
  box(M.trim, ex, 2.26, 2.425, .92, .07, .05);
  box(M.trim, ex - .42, 1.28, 2.425, .06, 2.03, .05);
  box(M.trim, ex + .42, 1.28, 2.425, .06, 2.03, .05);
  box(M.brass, ex + .18, 1.17, 2.438, .36, .035, .02);
  box(M.brass, ex + .25, 1.17, 2.425, .025, .18, .025);
  box(M.dark, ex, 2.43, 2.33, 1.08, .12, .24);
  box(M.ivory, ex, 2.49, 2.34, .96, .045, .20);
  box(M.butter, ex, 2.50, 2.43, .16, .045, .035);
  image('number', ex + .48, 2.02, 2.445, .28, .15);
  box(M.trim, ex + .48, 2.02, 2.43, .34, .20, .035);

  // A narrow art rail and framed colour studies give the otherwise simple front a gallery identity.
  box(M.wood, 1.37, 2.37, 1.81, .95, .07, .06);
  for (const [x, y, mat] of [[1.08, 1.70, M.blush], [1.37, 1.72, M.butter], [1.66, 1.70, M.lilac]]) {
    box(M.wood, x, y, 1.805, .22, .33, .035);
    box(mat, x, y, 1.827, .17, .27, .012);
  }
  box(M.wood, 0, 2.97, 1.79, 3.58, .08, .08);
  box(M.teal, 0, 3.07, 1.80, 3.50, .58, .10);
  image('sign', 0, 3.07, 1.858, 3.38, .50);
  for (const x of [-1.74, 1.74]) {
    box(M.wood, x, 2.74, 1.82, .055, .58, .06);
    box(M.brass, x, 2.95, 1.87, .12, .05, .03);
  }

  // Side gallery display and windows keep the back and sides useful from the street camera.
  frontWindow(2.05, 1.52, .72, 1.30, 'studio', .755);
  sideWindow(-1, -.96, 2.30, .86, .82, false);
  sideWindow(-1, .30, 1.45, 1.05, 1.12, true);
  sideWindow(1, -.72, 1.55, 1.02, 1.12, false);
  sideWindow(1, .38, 1.55, .70, .90, true);

  // Rear paired glazing, framed sills and the small service door echo the working studio.
  rearWindow(-1.15, 1.50, 1.25, 1.34, true);
  rearWindow(1.15, 1.50, 1.25, 1.34, false);
  box(M.dark, 0, 1.22, -2.30, .78, 1.92, .10);
  box(M.teal, 0, 1.22, -2.36, .66, 1.78, .04);
  decal(M.glass, 0, 1.60, -2.385, .40, .68, '-z');
  box(M.brass, .22, 1.12, -2.405, .025, .22, .025);
  box(M.wood, 0, 2.38, -2.34, 4.12, .09, .08);
  image('small', 0, 2.76, -2.39, 1.15, .27, '-z');

  // Grounded street furniture: easel, bench, planted pots, and recycling bins.
  easel(-2.00, 2.06);
  bench(1.66, 2.00);
  plant(-2.30, 2.18, true);
  plant(2.30, 2.12, false);
  for (const [x, color] of [[-2.30, M.mint], [2.28, M.sage]]) {
    box(M.paving, x, .24, -.15, .38, .08, .42);
    roundedBox(color, x, .57, -.15, .34, .58, .36, .035, soft);
    box(M.dark, x, .88, -.15, .37, .05, .39);
    box(M.ivory, x, .53, .07, .18, .14, .016);
  }
  // Small bicycle rack by the side gallery, firmly planted on the slab.
  for (const x of [1.72, 2.12]) {
    cylinder(M.steel, x, .29, 1.45, .025, .32, { seg: 8, res: 5 });
    const hoop = cylinder(M.steel, x, .47, 1.45, .18, .035, { axis: 'x', seg: 8, res: 5, caps: false });
    transform(hoop, { rotZ: 90, about: [x, .47, 1.45] });
  }

  // A small supported tank sits on the low wing; a vent, gutters and AC condenser
  // remain clear of the skylights and read as working-building equipment.
  for (const x of [1.87, 2.23]) box(M.steel, x, 2.83, -.35, .08, .25, .22);
  cylinder(M.steel, 2.05, 3.13, -.35, .25, .46, { seg: 10, res: 5 });
  cylinder(M.cream, 2.05, 2.89, -.35, .26, .035, { seg: 10, res: 5 });
  cylinder(M.cream, 2.05, 3.37, -.35, .26, .035, { seg: 10, res: 5 });
  box(M.teal, 2.05, 3.13, -.605, .16, .20, .02);
  cylinder(M.steel, 1.57, 3.60, .98, .10, .38, { seg: 8, res: 5 });
  cylinder(M.dark, 1.57, 3.81, .98, .15, .05, { seg: 8, res: 5 });
  for (const z of [-2.15, 2.04]) box(M.teal, -.35, 3.38, z, 4.45, .07, .09);
  pipe(-2.52, 1.95, 3.38);
  pipe(2.54, -1.95, 3.38);
  for (const z of [-1.18, -.50]) box(M.steel, 2.48, 2.24, z, .14, .08, .18);
  roundedBox(M.ivory, 2.50, 2.53, -.84, .18, .52, .72, .025, soft);
  box(M.steel, 2.575, 2.53, -.84, .025, .40, .64);
  cylinder(M.dark, 2.585, 2.53, -.84, .15, .015, { axis: 'x', seg: 10, res: 5 });
  cylinder(M.steel, 2.592, 2.53, -.84, .11, .015, { axis: 'x', seg: 10, res: 5 });
  for (const z of [-1.07, -.94, -.74, -.61]) box(M.dark, 2.59, 2.53, z, .012, .32, .022);

  // The original palette sign remains the visual landmark, now with paint dabs and a red brush.
  roundedBox(M.butter, -.35, 4.55, .05, 1.46, 1.18, .24, .18, { seg: 2, res: 5 });
  box(M.wood, -.35, 4.55, -.045, 1.22, .94, .03);
  cylinder(M.charcoal, .03, 4.30, .195, .065, .05, { axis: 'z', seg: 10, res: 5 });
  for (const [x, y, mat] of [[-.82, 4.77, M.red], [-.43, 4.91, M.teal], [-.07, 4.70, M.blush], [-.62, 4.42, M.blue], [-.18, 4.38, M.lilac]]) {
    roundedBox(mat, x, y, .19, .20, .17, .055, .028, { seg: 1, res: 5 });
  }
  // Raised, high-contrast paint daubs keep the palette legible from the street camera.
  cylinder(M.red, .27, 5.15, .04, .065, .50, { seg: 8, res: 5 });
  cylinder(M.butter, .27, 5.405, .04, .052, .03, { seg: 8, res: 5 });

  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw new Error(`Art studio exceeds town budget: ${points} points`);
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .40 } };
}
