// C07 shoe and bag shops. Measurements retain the original hip roofs, upper
// terraces, gabled rooftop rooms, canopy spans, 10 cm posts and 35 mm mullions.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, woodTexture, roofTexture, brickTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = (rgb) => [...rgb.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), 1];
const hex = (rgb) => '#' + rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const SHOE = '<path d="M29 36 L39 16 L57 21 L64 35 L91 43 Q100 48 94 57 L23 57 Q16 50 29 36Z" fill="IVORY"/><path d="M22 56 H95 M45 32 L58 35 M42 38 L57 41" fill="none" stroke="ACCENT" stroke-width="4"/>';
const BAG = '<rect x="26" y="27" width="64" height="42" rx="8" fill="IVORY"/><path d="M42 29 V20 Q58 1 74 20 V29" fill="none" stroke="IVORY" stroke-width="7"/><path d="M43 40 H74 M56 41 V48" fill="none" stroke="ACCENT" stroke-width="3"/>';

// Every model embeds the same five small images; all variant artwork shares one
// sign atlas, including Korean names. Glass and large rendered walls are flat.
async function sharedTextures() {
  const signs = [
    ['신발가게', '편한 한 켤레', P.teal, SHOE],
    ['신발가게', '맞춤 · 수선 · 신상품', P.navy, SHOE],
    ['가방가게', '매일 함께하는 가방', P.clay, BAG],
    ['가방가게', '가방 · 여행 · 작은 공방', P.navy, BAG],
  ];
  const main = signs.map(([name, subtitle, bg, icon], i) => {
    const accent = hex(bg), cream = hex(P.ivory);
    return `<g transform="translate(${(i % 2) * 256},${Math.floor(i / 2) * 128})"><rect width="256" height="128" fill="${accent}"/><rect x="5" y="5" width="246" height="118" rx="5" fill="none" stroke="${cream}" stroke-width="2"/><g transform="translate(0,20) scale(.63)">${icon.replaceAll('IVORY', cream).replaceAll('ACCENT', accent)}</g><text x="165" y="62" text-anchor="middle" font-size="36" font-weight="bold" fill="${cream}">${name}</text><text x="162" y="91" text-anchor="middle" font-size="12" fill="${cream}">${subtitle}</text></g>`;
  }).join('');
  const labels = ['07-08', '07-09', '영업중', '어서오세요', '수선 · 상담', '신상품', '분리수거', '2F 작은 공방'];
  const small = labels.map((text, i) => `<g transform="translate(${(i % 2) * 128},${Math.floor(i / 2) * 64})"><rect width="128" height="64" rx="5" fill="${hex(i === 2 ? P.teal : P.ivory)}"/><rect x="4" y="4" width="120" height="56" rx="3" fill="none" stroke="${hex(P.brass)}" stroke-width="2"/><text x="64" y="39" text-anchor="middle" font-size="${text.length > 6 ? 16 : 23}" font-weight="bold" fill="${hex(i === 2 ? P.ivory : P.navy)}">${text}</text></g>`).join('');
  return [
    await woodTexture('oak', { size: 128, seed: 75, marks: false }),
    await roofTexture(P.navy, { size: 128, seed: 75, rows: 6 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${main}</g></svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${small}</g></svg>`, 256, 256),
    await brickTexture(P.clay, { size: 128, rows: 6, seed: 75, mortar: P.sand }),
  ];
}

function atlas(part, column, row, columns, rows) {
  part.uvs = part.uvs.map((v, i) => i % 2 ? (v + row) / rows : (v + column) / columns);
  return part;
}

function roofFace(material, corners) {
  let pts = corners;
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
  if (n[1] < 0) { pts = [...pts].reverse(); n = n.map((v) => -v); }
  const len = Math.hypot(...n); n = n.map((v) => v / len);
  const indices = [];
  for (let i = 1; i < pts.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: pts.flat(), normals: pts.flatMap(() => n), uvs: pts.flatMap(([x, y, z]) => [x / 1.2, (z + y * .35) / 1.2]), indices,
    box: { min: [0, 1, 2].map((k) => Math.min(...pts.map((v) => v[k]))), max: [0, 1, 2].map((k) => Math.max(...pts.map((v) => v[k]))) } };
  allParts().push(p);
}

export default async function make(row) {
  const shoe = row.name.startsWith('신발'), tall = row.h > 4;
  const look = shoe
    ? (tall ? { wall: P.peach, trim: P.ivory, awning: P.clay, paint: P.navy, goods: P.sky } : { wall: P.cream, trim: P.ivory, awning: P.sage, paint: P.teal, goods: P.clay })
    : (tall ? { wall: P.mint, trim: P.ivory, awning: P.teal, paint: P.navy, goods: P.butter } : { wall: P.butter, trim: P.ivory, awning: P.sage, paint: P.clay, goods: P.teal });
  const materials = [];
  const solid = (name, rgb) => { materials.push({ name, color: linear(rgb) }); return materials.length - 1; };
  const WALL = solid('Flat painted render', look.wall);
  const TRIM = solid('Ivory window surrounds', look.trim);
  const PAINT = solid('Shop painted joinery', look.paint);
  const CANVAS = solid('Canopy original slab and stripe', look.awning);
  const BRASS = solid('Brass door furniture', P.brass);
  const DARK = solid('Fan grilles and lamp brackets', P.charcoal);
  const STEEL = solid('Drainpipes and utility metal', P.warmGrey);
  const GREEN = solid('Leaf green', mix(P.sage, P.teal, .38).map((v) => v * .72));
  const POT = solid('Terracotta flower pots', P.clay);
  const GOODS = solid('Shop display colour', look.goods);
  const OTHER = solid('Second display colour', tall ? P.blush : P.sky);
  const LIGHT = solid('Warm door and window lights', P.butter);
  const GLASS = materials.push({ name: 'Original clean green opaque glass', color: [.347, .624, .558, 1] }) - 1;
  const WOOD = materials.push({ name: 'Oak benches and shelves', texture: 0 }) - 1;
  const ROOF = materials.push({ name: 'Blue slate roof finish', texture: 1 }) - 1;
  const SIGN = materials.push({ name: 'Shared Korean shop signs', texture: 2 }) - 1;
  const LABEL = materials.push({ name: 'Shared neighbourhood labels', texture: 3 }) - 1;
  const BRICK = materials.push({ name: 'Brick foundation facing', texture: 4 }) - 1;
  const soft = (m, x, y, z, w, h, d, r = .012) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10, uv: 1.2 });
  const cyl = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 10 });
  const label = (cell, x, y, z, w, h, facing = '+z') => atlas(decal(LABEL, x, y, z, w, h, facing), cell % 2, Math.floor(cell / 2), 2, 4);
  const cx = tall ? -.1375 : 0, wallW = row.w - (tall ? .775 : .5);
  const back = tall ? -row.d / 2 + .25 : -1.95;
  const front = tall ? row.d / 2 - 1.325 : 1.32;
  const wallD = front - back, cz = (front + back) / 2;
  const left = cx - wallW / 2, right = cx + wallW / 2;
  const top = tall ? 4.13 : 2.63, canopyBottom = tall ? 2.15 : 1.95;
  const ex = row.entrance.x, ez = row.entrance.z;

  // Original wall block and foundation, with a warm brick skirt, never a plaza.
  box(BRICK, cx, .1, cz, wallW + .15, .16, wallD + .15);
  box(WALL, cx, (.18 + top) / 2, cz, wallW, top - .18, wallD);
  box(TRIM, cx, .225, front + .014, wallW, .09, .028);
  box(TRIM, cx, .225, back - .014, wallW, .09, .028);
  for (const x of [left + .048, right - .048]) {
    box(TRIM, x, (top + .18) / 2, front + .021, .075, top - .18, .042);
    box(TRIM, x, (top + .18) / 2, back - .021, .075, top - .18, .042);
  }

  if (!tall) {
    // The low original hipped roof: a half-width ridge, four flat slopes.
    const rx = row.w / 2 - .05, rz0 = -2.15, rz1 = 1.52, ridge = rx / 2;
    const a = [-rx, 2.63, rz0], b = [rx, 2.63, rz0], c = [rx, 2.63, rz1], d = [-rx, 2.63, rz1];
    const l = [-ridge, row.h, -.315], r = [ridge, row.h, -.315];
    roofFace(ROOF, [a, b, r, l]); roofFace(ROOF, [d, l, r, c]);
    roofFace(ROOF, [a, l, d]); roofFace(ROOF, [b, c, r]);
    for (const z of [rz0, rz1]) box(PAINT, 0, 2.63, z, row.w - .1, .12, .1);
    for (const x of [-rx, rx]) box(PAINT, x, 2.63, -.315, .1, .12, 3.67);
    box(CANVAS, 0, 2.015, 1.75, row.w - .3, .13, .9);
    for (const x of [left + .22, right - .22]) {
      box(PAINT, x, 1.855, front + .025, .045, .21, .065);
      const bz = front + .3225;
      transform(box(PAINT, x, 1.85, bz, .04, .045, Math.hypot(.615, .2)), {
        rotX: -Math.atan2(.2, .615) * 180 / Math.PI, about: [x, 1.85, bz],
      });
    }
    // Short flashed vent follows the rear roof slope and stays below its ridge.
    const vx = wallW * .31, vz = -1.55;
    const vy = 2.63 + .7 * Math.min(1 - Math.abs(vz + .315) / 1.835, (rx - Math.abs(vx)) / (rx / 2));
    cyl(STEEL, vx, vy + .025, vz, .13, .07);
    cyl(STEEL, vx, vy + .13, vz, .07, .23);
    cyl(PAINT, vx, vy + .25, vz, .12, .035);
  } else {
    // Original terrace deck, low parapets and the off-centre gabled roof room.
    box(ROOF, cx, 4.195, cz, wallW + .4, .13, wallD + .4);
    for (const x of [left - .2, right + .2]) box(WALL, x, 4.27, cz, .1, .28, wallD + .4);
    for (const z of [back - .2, front + .2]) box(WALL, cx, 4.27, z, wallW + .4, .28, .1);
    for (const x of [left - .2, right + .2]) box(TRIM, x, 4.403, cz, .1, .014, wallD + .4);
    const px = cx - wallW * .25, pz = back + wallD * .3, pw = wallW * .36, pd = wallD * .55;
    box(BRICK, px, 4.28, pz, pw + .15, .04, pd + .15);
    box(WALL, px, 4.625, pz, pw, .65, pd);
    prism(ROOF, PAINT, px, 4.95, pz, pw + .4, pd + .4, .7, { ridge: 'x', slab: .08, res: 0, uv: 1.2 });
    for (const z of [pz - (pd + .4) / 2, pz + (pd + .4) / 2]) box(PAINT, px, 4.9, z, pw + .4, .12, .09);
    cyl(PAINT, px, row.h - .05, pz, .05, pw + .4, 'x');
    // A small framed window on the roof room, safely below its original eave.
    box(TRIM, px, 4.61, pz + pd / 2 + .025, .48, .36, .05);
    box(GLASS, px, 4.61, pz + pd / 2 + .055, .38, .26, .018);
    box(PAINT, px, 4.61, pz + pd / 2 + .071, .024, .26, .018);
    const tx = cx + wallW * .3, tz = back + .68;
    for (const dx of [-.17, .17]) box(STEEL, tx + dx, 4.34, tz, .045, .16, .32);
    cyl(STEEL, tx, 4.65, tz, .25, .48, 'y', 10);
    cyl(TRIM, tx, 4.9, tz, .27, .045, 'y', 10);
    for (const y of [4.5, 4.78]) cyl(TRIM, tx, y, tz, .255, .026, 'y', 10);
    box(CANVAS, cx, 2.215, front + .65, wallW + .45, .13, 1.35);
    // Three adjoining rectangles reproduce the original L footprint without
    // doubled faces at the corner of the original two intersecting slabs.
    const sideBack = back - .125, sideFront = front - .025;
    box(CANVAS, right + .2, 2.215, (sideBack + sideFront) / 2, .65, .13, sideFront - sideBack);
    box(CANVAS, right + .375, 2.215, front + .05, .3, .13, .15);
    const sideCount = Math.floor((sideFront - sideBack) / .34);
    for (let i = 0; i < sideCount; i++) {
      const z = sideBack + (i + .5) * (sideFront - sideBack) / sideCount;
      box(TRIM, right + .2, 2.283, z, .65, .006, .13);
      box(TRIM, right + .512, 2.116, z, .024, .07, .13);
    }
    box(CANVAS, right + .4965, 2.118, (sideBack + sideFront) / 2, .05, .064, sideFront - sideBack);
    for (const x of [left - .125, right + .125]) {
      box(WOOD, x, 1.075, row.d / 2 - .1, .1, 2.15, .1);
      box(PAINT, x, .09, row.d / 2 - .1, .108, .18, .108);
      box(PAINT, x, 2.11, row.d / 2 - .1, .22, .08, .13);
    }
    box(WOOD, cx, 2.11, row.d / 2 - .1, wallW + .25, .08, .065);
    box(TRIM, cx, 2.92, front + .021, wallW, .065, .042);
    label(7, cx + wallW * .42, 2.72, front + .031, .58, .26);
  }

  // Fabric stripes on the existing canopy, with a slender hanging valance.
  const canopyW = tall ? wallW + .45 : row.w - .3;
  const canopyFront = row.d / 2;
  const stripeCount = Math.floor(canopyW / .34);
  for (let i = 0; i < stripeCount; i++) {
    const x = cx - canopyW / 2 + (i + .5) * canopyW / stripeCount;
    box(TRIM, x, canopyBottom + .133, tall ? front + .65 : 1.75, .13, .006, tall ? 1.35 : .9);
    box(TRIM, x, canopyBottom - .034, canopyFront - .012, .13, .07, .024);
  }
  box(CANVAS, cx, canopyBottom - .032, canopyFront - .0285, canopyW, .064, .05);

  // The main sign is in the original place; brackets connect it to the wall.
  const signY = tall ? 2.705 : 2.545, signZ = front + .395;
  soft(PAINT, cx, signY, signZ, 1.65, .75, .09, .016);
  const signIndex = (shoe ? 0 : 2) + (tall ? 1 : 0);
  atlas(decal(SIGN, cx, signY, signZ + .049, 1.58, .68, '+z'), signIndex % 2, Math.floor(signIndex / 2), 2, 2);
  for (const dx of [-.54, .54]) {
    box(PAINT, cx + dx, signY - .24, front + .18, .045, .045, .36);
    box(PAINT, cx + dx, canopyBottom + .17, signZ, .045, .23, .045);
  }

  function merchandise(x, y, z, material, alternate = false) {
    if (shoe) {
      box(TRIM, x, y + .022, z, .29, .044, .115);
      box(material, x + .012, y + .077, z - .007, .235, .09, .105);
      box(material, x - .065, y + .13, z - .01, .085, .06, .105);
      for (const dx of [-.015, .032]) box(TRIM, x + dx, y + .125, z + .018, .013, .011, .06);
    } else {
      soft(material, x, y + .13, z, .215, .25, .09, .015);
      for (const dx of [-.056, .056]) box(BRASS, x + dx, y + .285, z, .018, .095, .022);
      box(BRASS, x, y + .331, z, .13, .018, .022);
      box(BRASS, x, y + .2, z + .05, .14, .012, .012);
      if (alternate) box(OTHER, x, y + .09, z + .051, .14, .07, .014);
    }
  }

  // Local +z window; rotation also carries its miniature display and shelf.
  function windowAt(x, y, z, gw, gh, facing = '+z', showGoods = true, upper = false) {
    const start = allParts().length;
    const t = .065, bottom = y - gh / 2;
    for (const sx of [-1, 1]) box(TRIM, sx * (gw / 2 + t / 2), y, .045, t, gh + 2 * t, .075);
    for (const sy of [-1, 1]) box(TRIM, 0, y + sy * (gh / 2 + t / 2), .045, gw, t, .075);
    box(GLASS, 0, y, .092, gw, gh, .036);
    box(TRIM, 0, y, .126, .035, gh, .024);
    box(TRIM, 0, y - gh * .045, .126, gw, .035, .024);
    box(TRIM, 0, bottom - .07, .105, gw + .22, .07, .19);
    if (showGoods) {
      box(WOOD, 0, bottom + .07, .146, gw - .035, .045, .11);
      const count = gw > .8 ? 2 : 1;
      for (let i = 0; i < count; i++) merchandise((i - (count - 1) / 2) * .43, bottom + .095, .168, i % 2 ? OTHER : GOODS, tall);
    } else if (upper) {
      // Interior curtains sit just inside the surround; the original green
      // glass remains a complete, clean flat pane.
      for (const sx of [-1, 1]) box(TRIM, sx * (gw / 2 - .045), y, .116, .065, gh, .014);
      box(LIGHT, 0, y + gh / 2 - .04, .118, gw * .45, .025, .014);
    }
    const rotY = facing === '+x' ? 90 : facing === '-z' ? 180 : 0;
    for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, 0, z] });
  }
  for (const x of [cx - wallW * .31, cx + wallW * .3]) windowAt(x, 1.155, front, wallW * .24, 1.08);
  for (const z of [back + wallD * .23, back + wallD * .72]) windowAt(right, 1.14, z, .65, .85, '+x');
  if (tall) {
    for (const x of [cx - wallW * .31, cx, cx + wallW * .3]) windowAt(x, 3.555, front, wallW * .2, .62, '+z', false, true);
    for (const x of [cx - wallW * .31, cx + wallW * .3]) {
      for (const dx of [-.24, .24]) box(PAINT, x + dx, 3, front + .08, .04, .06, .2);
      box(WOOD, x, 3.07, front + .13, .72, .11, .16);
      box(TRIM, x, 3.126, front + .13, .75, .018, .18);
      for (const dx of [-.23, 0, .23]) {
        box(GREEN, x + dx, 3.18, front + .13, .12, .13, .095);
        cyl(OTHER, x + dx, 3.26, front + .15, .039, .035, 'y', 6);
      }
    }
  }

  // The given entrance is the outer face of the door. A shallow vestibule joins
  // the measured original wall to that location beneath its existing canopy.
  const porchD = ez - front;
  box(BRICK, ex, .08, front + porchD / 2, .88, .16, porchD);
  for (const side of [-1, 1]) {
    const x = ex + side * .4075;
    box(GLASS, x, .985, front + porchD / 2, .025, 1.43, porchD - .09);
    box(PAINT, x, .205, front + porchD / 2, .065, .09, porchD);
    box(PAINT, x, 1.735, front + porchD / 2, .065, .065, porchD);
    for (const z of [front + .035, ez - .04]) box(TRIM, x, .97, z, .065, 1.58, .065);
  }
  box(TRIM, ex, 1.78, front + porchD / 2, .88, .08, porchD);
  for (const side of [-1, 1]) box(TRIM, ex + side * .4075, .99, ez - .04, .065, 1.62, .08);
  box(TRIM, ex, 1.78, ez - .04, .88, .08, .08);
  box(PAINT, ex, .97, ez - .03, .72, 1.58, .06);
  box(GLASS, ex, 1.3, ez + .006, .56, .54, .012);
  for (const dx of [-.216, 0, .216]) box(BRASS, ex + dx, .59, ez + .009, .018, .63, .012);
  for (const dx of [-.19, .19]) box(BRASS, ex + dx, .96, ez + .035, .025, .095, .07);
  box(BRASS, ex, .98, ez + .071, .41, .025, .025);
  label(2, ex, 1.34, ez + .02, .29, .14);
  const stepEnd = row.d / 2 - .025;
  box(TRIM, ex, .04, (ez + stepEnd) / 2, 1.04, .08, stepEnd - ez);
  box(TRIM, ex, .105, ez + .018, .9, .07, .1);
  // Door light, number, and small letter box are all attached to the jambs.
  box(DARK, ex + .455, 1.66, ez - .045, .13, .065, .065);
  box(DARK, ex + .53, 1.66, ez - .045, .12, .21, .08);
  soft(LIGHT, ex + .53, 1.66, ez + .013, .09, .13, .045, .008);
  box(PAINT, ex + .53, 1.765, ez, .17, .035, .15);
  box(TRIM, ex - .54, 1.47, ez - .035, .26, .15, .06);
  label(shoe ? 0 : 1, ex - .54, 1.47, ez, .245, .135);
  box(PAINT, ex - .54, 1.08, ez - .06, .21, .26, .14);
  box(DARK, ex - .54, 1.16, ez + .013, .15, .018, .008);

  // Keep the original three hanging articles and rail beside the left window.
  const railX = cx - wallW * .32, railZ = front + .58;
  cyl(WOOD, railX, 1.45, railZ, .03, 1, 'x', 8);
  for (const dx of [-.43, .43]) box(PAINT, railX + dx, 1.45, front + .29, .035, .035, .58);
  for (const [i, dx] of [-.3, 0, .3].entries()) {
    box(BRASS, railX + dx, 1.375, railZ, .028, .15, .025);
    soft(i === 1 ? GOODS : TRIM, railX + dx, .97, railZ, .2, .7, .1, .014);
    box(PAINT, railX + dx, 1.18, railZ + .056, .11, .016, .012);
  }

  // Plants, a service bench, and bins occupy the original footprint margin.
  function plant(x, z, small = false) {
    const r = small ? .115 : .15, h = small ? .22 : .29;
    cyl(POT, x, h / 2, z, r, h);
    cyl(TRIM, x, h - .025, z, r + .012, .035);
    box(GREEN, x, h + .14, z, .025, .3, .025);
    for (const [dx, angle] of [[-.075, -30], [0, 8], [.075, 32]]) {
      transform(box(GREEN, x + dx, h + .16, z, .11, .23, .075), { rotZ: angle, about: [x + dx, h + .16, z] });
    }
  }
  plant(left + .23, front + .58, true);
  plant(right - .24, front + .55);
  const benchX = cx + wallW * .13, benchZ = back - .11;
  for (const dx of [-.39, .39]) box(PAINT, benchX + dx, .2, benchZ, .055, .4, .19);
  for (const dz of [-.06, .06]) box(WOOD, benchX, .415, benchZ + dz, 1.04, .055, .09);
  for (const dx of [-.44, .44]) box(PAINT, benchX + dx, .52, benchZ - .075, .035, .36, .035);
  for (const y of [.57, .68]) box(WOOD, benchX, y, benchZ - .075, 1.04, .075, .035);
  const binX = cx + wallW * .43, binZ = back - .11;
  box(PAINT, binX, .205, binZ, .26, .41, .2);
  box(TRIM, binX, .42, binZ, .28, .045, .22);
  label(6, binX, .25, binZ - .105, .21, .13, '-z');

  // Retain the original back service door and its little parcels.
  const rearX = cx - wallW * .29;
  box(TRIM, rearX, .965, back - .04, .81, 1.57, .08);
  box(PAINT, rearX, .905, back - .105, .65, 1.45, .06);
  for (const dx of [-.195, 0, .195]) box(BRASS, rearX + dx, .905, back - .144, .018, 1.25, .012);
  cyl(BRASS, rearX - .18, .92, back - .18, .025, .04, 'z', 8);
  label(4, rearX, 1.47, back - .141, .43, .19, '-z');
  for (const [i, dx] of [-.27, -.03].entries()) {
    box(WOOD, rearX + dx, .16 + i * .0175, back + .12, .16, .32 + i * .035, .2);
  }
  // Rear AC compressor has a fan, fins, wall brackets and a connected conduit.
  const acX = cx + wallW * .32, acY = tall ? 2.08 : 1.48;
  box(TRIM, acX, acY, back - .09, .64, .43, .18);
  cyl(DARK, acX - .12, acY, back - .188, .145, .018, 'z', 10);
  cyl(STEEL, acX - .12, acY, back - .202, .119, .018, 'z', 10);
  cyl(DARK, acX - .12, acY, back - .216, .035, .014, 'z', 8);
  for (const dx of [-.072, 0, .072]) box(TRIM, acX - .12 + dx, acY, back - .219, .013, .255, .012);
  for (const y of [-.12, -.04, .04, .12]) box(STEEL, acX + .19, acY + y, back - .186, .16, .022, .012);
  for (const dx of [-.23, .23]) box(STEEL, acX + dx, acY - .25, back - .08, .045, .07, .18);
  cyl(TRIM, acX + .35, acY - .3, back - .055, .022, .6);
  cyl(TRIM, acX + .22, acY - .57, back - .055, .022, .26, 'x');
  // Downpipes are linked to the retained roof gutter or terrace edge.
  const pipeX = left + .11, pipeZ = back - .07;
  cyl(STEEL, pipeX, (top + .1) / 2, pipeZ, .032, top - .1);
  for (const y of [.35, 1.4, top - .25]) box(PAINT, pipeX, y, back - .04, .09, .045, .08);
  cyl(STEEL, pipeX, top - .08, pipeZ + .055, .032, .17, 'z');
  cyl(STEEL, pipeX, .12, pipeZ - .015, .032, .1, 'z');

  return { materials, textures: await sharedTextures(), bake: { strength: .15 } };
}
