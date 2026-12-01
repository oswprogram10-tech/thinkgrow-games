// Bathroom wall cabinets and umbrella stands, retaining each original's proportions and +z front.
import { allParts, roundedBox, box as flatBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const M = { face: 0, case: 1, wood: 2, metal: 3, rubber: 4, print: 5, dark: 6, accent: 7 };
const rgba = c => [...c.map(v => v / 255), 1];
// Original GLB COLOR_0 values are linear; woodTexture produces sRGB image texels.
const textureColor = linear => linear.map(v => {
  const c = v / 255;
  return Math.round((c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055) * 255);
});
const warmWood = textureColor([161, 116, 70]);
const lightWarmWood = textureColor([214, 200, 170]);
const box = (m, x, y, z, w, h, d, r = .006, res = .55) => {
  if (Math.min(w, h, d) < .035 || Math.max(w, h, d) < .075)
    return flatBox(m, x, y, z, w, h, d, { uv: .65 });
  return roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: Math.max(res, .5), uv: .65 });
};
const cyl = (m, x, y, z, radius, length, axis = 'y', seg = 10) =>
  cylinder(m, x, y, z, radius, length, { axis, seg, res: .28, uv: .45 });

const LABELS = [
  ['욕실 수납', '수건 · 세면도구'], ['깨끗이', '정리해요'], ['세면용품', '차곡차곡'], ['수건', '여기에'],
  ['우산꽂이', '빗물은 아래로'], ['우산', '안전하게'], ['어서 오세요', '우산을 넣어요'], ['물받이', '비운 뒤 말려요'],
];

function fitCatalog(row) {
  const solids = allParts().filter(p => !p.decal), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of solids) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; lo[k] = Math.min(lo[k], p.positions[i]); hi[k] = Math.max(hi[k], p.positions[i]);
  }
  const scale = [row.w, row.h, row.d].map((n, k) => n / (hi[k] - lo[k]));
  const offset = [-(lo[0] + hi[0]) / 2, -lo[1], -(lo[2] + hi[2]) / 2];
  for (const p of allParts()) {
    p.box = { min: [Infinity, Infinity, Infinity], max: [-Infinity, -Infinity, -Infinity] };
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] + offset[k]) * scale[k];
        p.normals[i + k] /= scale[k];
        p.box.min[k] = Math.min(p.box.min[k], p.positions[i + k]);
        p.box.max[k] = Math.max(p.box.max[k], p.positions[i + k]);
      }
      const n = Math.hypot(...p.normals.slice(i, i + 3)) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] /= n;
    }
  }
}

async function printAtlas() {
  const ink = '#5c708c', teal = '#78b2b0', ivory = '#f8f4e8', sand = '#deccac';
  const cells = LABELS.map(([a, b], i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    return `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="122" height="122" rx="15" fill="${ivory}" stroke="${teal}" stroke-width="4"/><path d="M16 20v88" stroke="${sand}" stroke-width="5"/><text x="72" y="59" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${ink}">${a}</text><text x="72" y="86" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="14" fill="${ink}">${b}</text><circle cx="107" cy="105" r="5" fill="${teal}"/></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${cells}</svg>`, 512, 256);
}

function label(cell, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), col = cell % 4, row = Math.floor(cell / 4);
  p.uvs = p.uvs.map((v, i) => i % 2 === 0
    ? (col * 128 + 2 + v * 124) / 512
    : (row * 128 + 2 + v * 124) / 256);
  return p;
}

function screw(x, y, z, face = '+z', size = .006) {
  const axis = face.includes('x') ? 'x' : face.includes('y') || face === 'up' ? 'y' : 'z';
  cyl(M.metal, x, y, z, size, .003, axis, 8);
  if (face === '+z') box(M.dark, x, y, z + .0017, size * 1.15, .0014, .0007, .0003, .02);
  else if (face === '-z') box(M.dark, x, y, z - .0017, size * 1.15, .0014, .0007, .0003, .02);
}

function link(a, b, radius, mat = M.metal) {
  const v = b.map((n, i) => n - a[i]), length = Math.hypot(...v);
  const part = cyl(mat, 0, 0, 0, radius, length, 'y', 8);
  transform(part, {
    rotX: Math.asin(v[2] / length) * 180 / Math.PI,
    rotZ: Math.atan2(-v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + b[i]) / 2),
  });
}

function cabinet(row) {
  const { w: W, d: D, h: H } = row;
  const variant = Number(row.short.match(/-(00[123])-v1$/)?.[1] || 1);
  const count = variant === 1 ? 2 : variant === 2 ? 3 : 4;
  const faceColors = { 1: P.sky, 2: P.sage, 3: P.blush };
  const faceColor = faceColors[variant];
  const fz = D / 2 - .018;

  // Closed carcass, full-height end panels, and a shallow rear service back.
  box(M.wood, 0, H / 2, -D / 2 + .019, W - .035, H - .025, .036, .009, .20);
  for (const sx of [-1, 1]) {
    box(M.wood, sx * (W / 2 - .018), H / 2, 0, .036, H, D, .009, .22);
    box(M.case, sx * (W / 2 - .042), H / 2, fz - .015, .014, H - .03, .035, .004, .12);
  }
  box(M.wood, 0, H - .018, 0, W - .036, .036, D - .025, .009, .2);
  box(M.wood, 0, .018, 0, W - .036, .036, D - .025, .009, .2);

  const gap = Math.min(.012, W * .016), margin = Math.min(.026, W * .035);
  const doorW = (W - 2 * margin - (count - 1) * gap) / count;
  const doorH = H - .074, doorY = H / 2;
  for (let i = 0; i < count; i++) {
    const x = -W / 2 + margin + doorW / 2 + i * (doorW + gap);
    box(M.face, x, doorY, fz, doorW, doorH, .034, .010, .14);
    // Fine raised edge strips and a shallow lower inset create a finished molded door face.
    for (const sx of [-1, 1]) box(M.accent, x + sx * (doorW / 2 - .008), doorY, fz + .017, .004, doorH - .034, .003, .0015, .06);
    box(M.case, x, .082, fz + .017, doorW - .038, .0025, .002, .001, .03);

    const hx = x + doorW * .28, hy = H * .50, hz = D / 2 - .006;
    for (const dy of [-.040, .040]) {
      cyl(M.metal, hx, hy + dy, hz - .008, .008, .017, 'z', 8);
      screw(hx, hy + dy, D / 2 - .0018, '+z', .005);
    }
    cyl(M.metal, hx, hy, hz, .008, .104, 'y', 10);
    label(1 + ((i + variant) % 3), x - doorW * .13, H - .108, D / 2 + .018, Math.min(.12, doorW * .48), .034);
    // Paired hinges with little pin heads at each door's outer edge.
    const hingeX = x + doorW * .43;
    for (const sy of [-1, 1]) {
      const y = doorY + sy * (doorH * .34);
      box(M.metal, hingeX, y, D / 2 - .007, .025, .040, .008, .003, .08);
      screw(hingeX, y, D / 2 - .002, '+z', .0045);
    }
  }
  // A small, friendly central inventory badge and restrained rear mounting hardware.
  box(M.wood, 0, H - .103, D / 2 - .004, Math.min(.18, W * .27), .043, .007, .006, .05);
  label(0, 0, H - .103, D / 2 - .0004, Math.min(.16, W * .24), .032);
  for (const x of [-W * .28, W * .28]) {
    box(M.metal, x, H - .10, -D / 2 + .002, .044, .045, .004, .008, .025);
    cyl(M.dark, x, H - .10, -D / 2 + .004, .010, .002, 'z', 8);
    screw(x, H * .22, -D / 2, '-z', .006);
  }
  // Rear ventilation slots and two visible wall-mount keyholes keep the reverse useful too.
  for (let i = 0; i < 4; i++) {
    const y = H * (.27 + i * .12);
    box(M.dark, 0, y, -D / 2 + .003, W * .28, .006, .003, .002, .03);
  }
  for (const x of [-W * .32, W * .32]) {
    box(M.metal, x, H * .66, -D / 2 + .004, .052, .028, .003, .006, .03);
    cyl(M.dark, x, H * .66, -D / 2 + .006, .008, .002, 'z', 8);
  }
  label(variant === 1 ? 1 : variant === 2 ? 2 : 3, 0, .12, -D / 2, .19, .06, '-z');
}

function umbrellaStand(row) {
  const { w: W, d: D, h: H } = row;
  const variant = Number(row.short.match(/-(00[123])-v1$/)?.[1] || 1);
  const slots = variant === 1 ? 2 : variant === 2 ? 3 : 4;
  const wall = .025, sideX = W / 2 - wall / 2;
  const topY = H - .014;
  const sideH = H - .03;
  const sideY = .015 + sideH / 2;
  const innerD = D - .04;
  const trim = { 1: P.sky, 2: P.sage, 3: P.blush }[variant];

  // Open-front, open-top wooden caddy with a continuous back and visible side cheeks.
  for (const sx of [-1, 1]) box(M.wood, sx * sideX, sideY, 0, wall, sideH, D, .008, .14);
  box(M.wood, 0, sideY, -D / 2 + wall / 2, W - .035, sideH, wall, .008, .14);
  box(M.wood, 0, .044, 0, W - .035, .052, D - .035, .008, .12);
  // Raised, rounded top rails frame the original open compartments without closing them.
  for (const z of [-D / 2 + .014, D / 2 - .014]) box(M.case, 0, topY, z, W, .028, .028, .008, .12);
  for (const sx of [-1, 1]) box(M.case, sx * sideX, topY, 0, wall, .028, D - .045, .007, .10);

  const innerW = W - 2 * wall;
  for (let i = 1; i < slots; i++) {
    const x = -innerW / 2 + innerW * i / slots;
    box(M.case, x, .085 + (H - .17) / 2, 0, .018, H - .17, innerD, .004, .10);
    box(M.case, x, topY - .022, 0, .026, .010, .10, .004, .04);
  }
  // Recessed removable drip tray, drain holes, and small rubber feet.
  box(M.metal, 0, .076, .02, W - .075, .010, D - .085, .006, .08);
  box(M.dark, 0, .082, .02, W - .105, .002, D - .115, .001, .04);
  const drains = Math.max(3, slots + 1);
  for (let i = 0; i < drains; i++) {
    const x = -W * .25 + i * (W * .5 / Math.max(1, drains - 1));
    cyl(M.metal, x, .084, D * .11, .0045, .002, 'y', 8);
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    box(M.rubber, sx * (W / 2 - .032), .009, sz * (D / 2 - .033), .045, .018, .045, .007, .06);

  // Compact folded umbrellas sit within the original silhouette: colored ferrules, shafts and crook handles.
  const umbrellaColors = [P.teal, P.clay, P.navy, P.mint];
  for (let i = 0; i < slots; i++) {
    const x = -innerW / 2 + innerW * (i + .5) / slots;
    const z = D * .11 + (i % 2 ? -D * .07 : D * .06);
    const colorMat = 8 + ((i + variant - 1) % umbrellaColors.length);
    cyl(colorMat, x, .315, z, .009, .46, 'y', 8);
    // Folded canopy sleeves make the stored umbrellas read clearly from the small bundle view.
    cyl(colorMat, x, .448, z, .022, .128, 'y', 8);
    for (const y of [.17, .28, .39, .49]) cyl(M.accent, x, y, z, .010, .012, 'y', 8);
    cyl(M.metal, x, .098, z, .009, .035, 'y', 8);
    // Color-coded short sleeve above the shaft and a softly rounded wooden crook.
    box(colorMat, x, .535, z, .027, .020, .022, .008, .06);
    const side = i % 2 ? -1 : 1;
    link([x, .535, z], [x, .592, z], .009, M.wood);
    link([x, .592, z], [x + side * .025, .618, z], .009, M.wood);
    link([x + side * .025, .618, z], [x + side * .045, .603, z], .009, M.wood);
    link([x + side * .045, .603, z], [x + side * .045, .565, z], .009, M.wood);
    // A tiny ferrule is the only deliberately individualized color on each umbrella.
    box(M.dark, x, .414, z, .010, .012, .010, .003, .04);
  }
  // Front-facing Korean use label, riveted to the upper rail; brushed caps and seams finish the reverse.
  box(M.wood, 0, H - .105, D / 2 - .004, Math.min(.22, W * .50), .054, .006, .008, .05);
  label(4 + variant - 1, 0, H - .105, D / 2, Math.min(.27, W * .58), .058);
  for (const sx of [-1, 1]) {
    screw(sx * (W / 2 - .018), H - .105, D / 2 - .001, '+z', .0045);
    for (const y of [.12, H * .47, H * .84]) screw(sx * W / 2, y, D / 2 - .01, '+z', .004);
  }
  for (let i = 0; i < slots; i++) {
    const x = -innerW / 2 + innerW * (i + .5) / slots;
    box(M.case, x, .112, D / 2 - .012, Math.min(.045, innerW / slots * .48), .018, .004, .004, .025);
  }
}

export default async function make(row) {
  const isCabinet = row.short.includes('bathroom-wall-cabinet');
  if (isCabinet) cabinet(row);
  else if (row.short.includes('umbrella-stand')) umbrellaStand(row);
  else throw new Error(`Unknown prp060 asset ${row.short}`);
  fitCatalog(row);

  const variant = Number(row.short.match(/-(00[123])-v1$/)?.[1] || 1);
  const face = isCabinet ? { 1: P.sky, 2: P.sage, 3: P.blush }[variant] : P.cream;
  const accent = isCabinet ? P.cream : { 1: P.sky, 2: P.sage, 3: P.blush }[variant];
  return {
    materials: [
      { name: isCabinet ? 'Pastel enamel doors' : 'Warm birch wood', texture: 0, ...(isCabinet ? {} : {}) },
      { name: 'Light warm-tan wood trim', texture: 1 },
      { name: 'Original warm-tan wood panels', texture: 2 },
      { name: 'Brushed steel fittings', texture: 3 },
      { name: 'Rubber feet', color: rgba(P.charcoal) },
      { name: 'Korean care labels', texture: 4 },
      { name: 'Drain recess', color: rgba(P.navy) },
      { name: 'Pastel accents', color: rgba(accent) },
      { name: 'Umbrella teal', color: rgba(P.teal) },
      { name: 'Umbrella clay', color: rgba(P.clay) },
      { name: 'Umbrella navy', color: rgba(P.navy) },
      { name: 'Umbrella mint', color: rgba(P.mint) },
    ],
    textures: isCabinet ? [
      await paintTexture(face, { size: 128, seed: 600 + variant, chips: .998, under: P.sand }),
      await woodTexture({ base: lightWarmWood, grain: .025 }, { size: 128, seed: 610, marks: true }),
      await woodTexture({ base: warmWood, grain: .035 }, { size: 128, seed: 620, marks: true }),
      await metalTexture(P.steel, { size: 64, seed: 630 }),
      await printAtlas(),
    ] : [
      await paintTexture(accent, { size: 128, seed: 600 + variant, chips: .999, under: P.sand }),
      await woodTexture({ base: lightWarmWood, grain: .025 }, { size: 128, seed: 610, marks: true }),
      await woodTexture({ base: warmWood, grain: .035 }, { size: 128, seed: 620, marks: true }),
      await metalTexture(P.steel, { size: 64, seed: 630 }),
      await printAtlas(),
    ],
  };
}
