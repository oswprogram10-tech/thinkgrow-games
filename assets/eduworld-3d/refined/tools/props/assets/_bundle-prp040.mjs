// prp040: the original single / double / triple wardrobes and bedding cabinets.
// All five texture recipes (including the Korean label atlas) are shared by the bundle.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, woodTexture, paintTexture, fabricTexture, metalTexture, drawing } from '../../style.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const small = { seg: 1, res: 4, uv: .55 };
const panel = { seg: 1, res: .42, uv: .75 };
const MAT = { wood: 0, edge: 1, paint: 2, metal: 3, rubber: 4, cream: 5, ink: 6, atlas: 7, fabric: 8, fabric2: 9, thread: 10, clothPrint: 11, scarf: 12 };

function uprightGrain(part) {
  for (let i = 0; i < part.uvs.length; i += 2) [part.uvs[i], part.uvs[i + 1]] = [part.uvs[i + 1], part.uvs[i]];
  return part;
}

async function labelAtlas() {
  const ink = hex(P.navy), paper = hex(P.ivory), teal = hex(P.teal), gold = hex(P.brass);
  const words = [
    '옷장', '겉옷', '옷걸이', '차곡차곡',
    '01  외투', '02  준비', '03  정리', '우리 반 옷장',
    '이불장', '포근한 이불', '깨끗이 보관', '우리 반 이불',
    '01  이불', '02  베개', '03  담요', '사용 후 정리',
  ];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">`;
  words.forEach((text, i) => {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 64;
    svg += `<g transform="translate(${x},${y})"><rect width="128" height="64" fill="${paper}"/><rect x="4" y="4" width="120" height="56" rx="8" fill="none" stroke="${i < 8 ? teal : gold}" stroke-width="3"/><text x="64" y="39" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${text.length > 6 ? 17 : 21}" fill="${ink}">${text}</text></g>`;
  });
  // A proper little ventilation grille, used on the closed doors.
  svg += `<g transform="translate(0,256)"><rect width="128" height="64" fill="${paper}"/><rect x="3" y="3" width="122" height="58" rx="9" fill="none" stroke="${gold}" stroke-width="2"/>`;
  for (let y = 18; y <= 46; y += 14) svg += `<rect x="22" y="${y}" width="84" height="5" rx="2.5" fill="${ink}"/>`;
  svg += `</g>`;
  // Steel screw face, with a dark cross. Opaque decal fits within the metal head.
  svg += `<g transform="translate(128,256)"><rect width="128" height="64" fill="${hex(P.steel)}"/><path d="M54 32h20M64 22v20" stroke="${hex(P.charcoal)}" stroke-width="5"/></g>`;
  // Woven cardigan front: placket, top stitching, tiny buttons and patch pockets.
  svg += `<g transform="translate(256,256)"><rect width="128" height="64" fill="${hex(P.white)}"/><path d="M64 0v64M7 60h114M10 32v20h28V32M90 32v20h28V32" fill="none" stroke="${hex(P.cream)}" stroke-width="2"/>`;
  for (const y of [10, 24, 38, 52]) svg += `<circle cx="68" cy="${y}" r="2" fill="${ink}"/>`;
  svg += '</g>';
  // Folded linen / tote patch, rear service label, and a small key escutcheon.
  svg += `<g transform="translate(384,256)"><rect width="128" height="64" fill="${paper}"/><path d="M16 45V17h95v29H16l9 9h86v-9M24 25h79M24 34h79" fill="none" stroke="${teal}" stroke-width="3"/><text x="64" y="45" font-family="sans-serif" text-anchor="middle" font-size="12" fill="${ink}">COTTON</text></g>`;
  svg += `<g transform="translate(0,320)"><rect width="128" height="64" fill="${paper}"/><text x="64" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="17" fill="${ink}">안전 고정</text><path d="M16 36h96M16 42h96M16 48h63" stroke="${teal}" stroke-width="3"/></g>`;
  svg += `<g transform="translate(128,320)"><rect width="128" height="64" fill="${hex(P.steel)}"/><circle cx="64" cy="28" r="10" fill="${ink}"/><path d="M60 31h8l4 17H56z" fill="${ink}"/></g>`;
  svg += `<g transform="translate(256,320)"><rect width="128" height="64" fill="${paper}"/><rect x="34" y="7" width="60" height="17" rx="7" fill="none" stroke="${teal}" stroke-width="3"/><rect x="17" y="24" width="94" height="25" rx="6" fill="none" stroke="${teal}" stroke-width="3"/><path d="M23 39h82M30 29l8 6 9-6 9 6 9-6 9 6 9-6 9 6 9-6" fill="none" stroke="${teal}" stroke-width="2"/><text x="64" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="12" fill="${ink}">포근하게</text></g>`;
  svg += '</svg>';
  return drawing(svg, 512, 512);
}

// Atlas cells are 128 x 64; retaining one material merges their geometry.
function tag(cell, x, y, z, w, h, face = '+z', material = MAT.atlas) {
  const part = decal(material, x, y, z, w, h, face);
  const col = cell % 4, row = Math.floor(cell / 4);
  part.uvs = part.uvs.map((v, i) => i % 2 ? (row + .025 + v * .95) / 8 : (col + .0125 + v * .975) / 4);
  return part;
}

function pin(x, y, z, face = '+z') {
  // Flat countersunk head, rather than a floating dark dot.
  if (face === '+z' || face === '-z') cylinder(MAT.metal, x, y, z, .005, .0024, { axis: 'z', seg: 6, res: 4 });
  else cylinder(MAT.metal, x, y, z, .005, .0024, { axis: 'x', seg: 6, res: 4 });
  tag(17, x, y, z + (face === '+z' ? .0013 : face === '-z' ? -.0013 : 0), .008, .008, face);
}

function wire(material, a, b, radius = .004) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  const part = cylinder(material, 0, 0, 0, radius, len, { seg: 6, caps: false, res: 4 });
  // All these wires lie in the xy plane.
  transform(part, { rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, move: a.map((v, i) => (v + b[i]) / 2) });
  return part;
}

function hanger(x, w, occupied = false) {
  const z = .018, y = 1.405;
  for (const [a, b] of [
    [[x - w / 2, y - .056, z], [x, y + .008, z]],
    [[x, y + .008, z], [x + w / 2, y - .056, z]],
    [[x - w / 2, y - .056, z], [x + w / 2, y - .056, z]],
    [[x, y + .008, z], [x, y + .052, z]],
    [[x, y + .052, z], [x + .011, y + .075, z]],
    [[x + .011, y + .075, z], [x + .027, y + .071, z]],
    [[x + .027, y + .071, z], [x + .029, y + .056, z]],
  ]) wire(occupied ? MAT.metal : MAT.edge, a, b, .0035);
}

function cardigan(x, width, second = false) {
  const m = second ? MAT.fabric2 : MAT.fabric;
  const torso = width * .67, cy = 1.111, height = .46;
  roundedBox(m, x, cy, .035, torso, height, .048, .021, { ...small, seg: 2 });
  for (const side of [-1, 1]) {
    const sx = x + side * width * .36;
    const sleeve = roundedBox(m, sx, 1.238, .026, width * .26, .23, .045, .017, small);
    transform(sleeve, { rotZ: side * 19, about: [sx, 1.238, .026] });
    roundedBox(MAT.cream, sx + side * .028, 1.139, .028, width * .23, .026, .047, .01, small);
  }
  tag(18, x, cy, .0601, torso * .92, height * .94, '+z', second ? MAT.thread : MAT.clothPrint);
  // A pair of soft collar tips, tucked under the wooden hanger.
  for (const side of [-1, 1]) {
    const collar = roundedBox(MAT.cream, x + side * .026, 1.328, .060, .053, .038, .009, .004, small);
    transform(collar, { rotZ: side * 28, about: [x + side * .026, 1.328, .060] });
  }
}

function tote(x, y, z, w, h) {
  roundedBox(MAT.fabric2, x, y + h / 2, z, w, h, .16, .022, { ...small, seg: 2 });
  box(MAT.cream, x, y + h - .014, z + .081, w - .02, .013, .003);
  tag(19, x, y + h * .49, z + .0815, w * .58, .066);
  // Two textile handles stay below the hanging garments.
  for (const xx of [-1, 1]) {
    const ax = x + xx * w * .26;
    roundedBox(MAT.fabric2, ax, y + h + .028, z + .052, .014, .08, .016, .006, small);
  }
  roundedBox(MAT.fabric2, x, y + h + .061, z + .052, w * .56, .014, .016, .006, small);
}

function foldedScarf(x) {
  // Folded over an existing hanger, with two uneven ends and stitched hems.
  roundedBox(MAT.scarf, x - .007, 1.211, .019, .064, .28, .014, .006, small);
  roundedBox(MAT.scarf, x + .007, 1.242, .037, .064, .218, .014, .006, small);
  box(MAT.cream, x - .007, 1.083, .0264, .054, .006, .001);
  box(MAT.cream, x + .007, 1.145, .0444, .054, .006, .001);
}

function carcass(row, closed, bays) {
  const { w: W, d: D, h: H } = row;
  const t = .028, front = D / 2 - (closed ? .044 : .001), back = -D / 2;
  const depth = front - back, cz = (front + back) / 2;
  // The pads establish y=0; cap and outside panels establish the exact catalog bounds.
  for (const sx of [-1, 1]) {
    uprightGrain(roundedBox(MAT.wood, sx * (W / 2 - t / 2 - .0005), (H + .012) / 2, cz, t - .001, H - .012, depth, .006, panel));
    for (const sz of [-1, 1]) roundedBox(MAT.rubber, sx * (W / 2 - t / 2), .006, cz + sz * (depth / 2 - .035), .026, .012, .05, .004, small);
  }
  roundedBox(MAT.wood, 0, H - .017, cz, W, .034, depth, .009, panel);
  roundedBox(MAT.wood, 0, .033, cz, W - t * 2, .032, depth - .003, .006, panel);
  uprightGrain(roundedBox(MAT.wood, 0, (H + .035) / 2, back + .013, W - t * 2, H - .035, .022, .003, panel));
  box(MAT.edge, 0, H - .017, front - .001, W - .014, .016, .004);
  box(MAT.edge, 0, .044, front - .002, W - t * 2, .011, .004);
  for (const side of [-1, 1]) box(MAT.edge, side * (W / 2 - t / 2), H / 2, front - .001, .013, H - .065, .004);
  for (let i = 1; i < bays; i++) uprightGrain(roundedBox(MAT.wood, -W / 2 + W * i / bays, (H + .035) / 2, cz, .024, H - .07, depth - .018, .004, panel));
  // Dowel plugs and paired rear screws are actual small fittings.
  for (const side of [-1, 1]) for (const y of [.09, H - .09]) {
    pin(side * (W / 2 - .056), y, back + .0014, '-z');
    tag(17, side * (W / 2 - .0002), y, front - .06, .009, .009, side > 0 ? '+x' : '-x');
  }
  tag(20, W / 2 - .16, .17, back + .0001, .16, .08, '-z');
  return { front, back, cz, depth, t };
}

function openWardrobe(row, bays) {
  const { w: W, d: D, h: H } = row;
  const c = carcass(row, false, bays), bw = W / bays;
  for (let b = 0; b < bays; b++) {
    const x = -W / 2 + bw * (b + .5), railW = bw - .08;
    cylinder(MAT.metal, x, 1.485, 0, .012, railW, { axis: 'x', seg: 10, res: 4 });
    for (const s of [-1, 1]) {
      const xx = x + s * (railW / 2 - .005);
      cylinder(MAT.metal, xx, 1.485, 0, .024, .012, { axis: 'x', seg: 8, res: 4 });
      tag(17, xx + s * .0061, 1.485, 0, .014, .014, s > 0 ? '+x' : '-x');
    }
    const count = bays === 1 ? 3 : bays === 2 ? (b === 0 ? 1 : 2) : (b === 1 ? 2 : 1);
    for (let k = 0; k < count; k++) {
      const hx = x + (k - (count - 1) / 2) * Math.min(.27, bw * .4);
      const clothed = bays === 1 ? k === 0 : (b === 0 && k === 0 || b === bays - 1 && k === 0);
      const hw = Math.min(.245, bw * .56);
      hanger(hx, hw, clothed);
      if (clothed) cardigan(hx, Math.min(.32, bw * .71), b > 0);
      if (!clothed && (bays === 1 ? k === 1 : bays === 2 ? b === 1 : b === 1 && k === 0)) foldedScarf(hx);
    }
    // Suspended name holder is visible at the front, not lost behind the dividers.
    const plateW = Math.min(.215, bw * .55), pz = D / 2 - .017;
    roundedBox(MAT.edge, x, 1.728, pz, plateW + .012, .074, .011, .004, small);
    for (const s of [-1, 1]) box(MAT.metal, x + s * plateW * .32, 1.766, pz, .009, .035, .004);
    tag(4 + b, x, 1.728, pz + .0057, plateW, .061);
    // Visible rows of shelf support holes are shallow, unobtrusive joinery dots.
    for (const y of [.25, .43, .61]) for (const s of [-1, 1]) {
      const xx = x + s * (bw / 2 - .03);
      decal(MAT.ink, xx, y, D / 2 - .085, .004, .004, s < 0 ? '+x' : '-x');
    }
  }
  // One small fabric bag on the original floor shelf leaves the tall bays open.
  const tx = bays === 1 ? W * .23 : bays === 2 ? W / 4 : 0;
  tote(tx, .049, .03, Math.min(.26, bw * .64), .215);
  tag(0, 0, H - .017, D / 2, .17, .026);
  // Recessed side-panel seam: nothing protrudes beyond catalog width.
  for (const side of [-1, 1]) {
    box(MAT.edge, side * (W / 2 - .0008), H - .11, -.025, .0015, .008, D - .12);
    box(MAT.edge, side * (W / 2 - .0008), .11, -.025, .0015, .008, D - .12);
  }
}

function beddingCabinet(row, bays) {
  const { w: W, d: D, h: H } = row;
  const c = carcass(row, true, bays), bw = W / bays;
  const shelves = bays === 1 ? [.9265] : bays === 2 ? [.634, 1.219] : [.48775, .9265, 1.36525];
  for (const y of shelves) {
    roundedBox(MAT.wood, 0, y - .0125, c.cz, W - .056, .025, c.depth - .04, .004, panel);
    // The original cross rails still read on the ends and on the back.
    for (const s of [-1, 1]) box(MAT.edge, s * (W / 2 - .0008), y - .006, c.cz, .0015, .012, c.depth - .045);
    box(MAT.edge, 0, y - .006, c.back + .0006, W - .06, .009, .001);
  }
  const doorFront = D / 2 - .038, doorW = bw - .012;
  for (let b = 0; b < bays; b++) {
    const x = -W / 2 + bw * (b + .5), left = x - doorW / 2;
    roundedBox(MAT.paint, x, H / 2, doorFront - .014, doorW, H - .047, .028, .009, { seg: 2, res: .45, uv: .6 });
    // Applied centre panel and a slim wood reveal keep the doors substantial.
    roundedBox(MAT.paint, x, H / 2 + .01, doorFront + .001, doorW - .052, H - .132, .008, .003, panel);
    const labelW = Math.min(.22, doorW * .68);
    box(MAT.edge, x, 1.493, doorFront + .006, labelW + .013, .085, .003);
    tag(12 + b, x, 1.493, doorFront + .0077, labelW, .073);
    for (const s of [-1, 1]) tag(17, x + s * (labelW / 2 + .003), 1.493, doorFront + .0078, .006, .006);
    tag(22, x, 1.31, doorFront + .0053, .137, .071);
    tag(16, x, .224, doorFront + .0052, Math.min(.152, doorW * .5), .063);
    // Original handles sit to the right of each leaf, centred at 0.90 m.
    const hx = x + doorW * .285, hy = .9;
    for (const sy of [-1, 1]) cylinder(MAT.metal, hx, hy + sy * .065, doorFront + .018, .008, .028, { axis: 'z', seg: 8, res: 4 });
    cylinder(MAT.metal, hx, hy, D / 2 - .009, .009, .147, { seg: 12, res: 4 });
    cylinder(MAT.metal, hx, hy + .152, doorFront + .008, .015, .008, { axis: 'z', seg: 10, res: 4 });
    tag(21, hx, hy + .152, doorFront + .0122, .021, .021);
    for (const y of [.24, 1.55]) {
      roundedBox(MAT.metal, left + .007, y, doorFront + .003, .016, .047, .012, .004, small);
      for (const sy of [-1, 1]) tag(17, left + .007, y + sy * .014, doorFront + .0092, .008, .008);
    }
    // Lower kick pad and discreet small corner bumpers.
    roundedBox(MAT.edge, x, .077, doorFront + .005, doorW - .055, .024, .006, .002, small);
    for (const s of [-1, 1]) box(MAT.rubber, x + s * (doorW / 2 - .019), .052, doorFront - .021, .01, .012, .008);
  }
}

export default async function make(row) {
  const variant = Number(row.short.match(/-(\d{3})-v1$/)?.[1] || 1);
  const bays = variant === 3 ? 3 : variant === 2 ? 2 : 1;
  const bedding = row.short.includes('bedding-cabinet');
  const doorColor = variant === 3 ? P.blush : variant === 2 ? P.sage : P.sky;
  // Counter the game's bright sRGB lighting so pink, sage and blue stay distinct.
  const doorTint = doorColor.map(v => 255 * .96 * (v / 255) ** 3);
  const clothColor = variant === 3 ? P.teal : variant === 2 ? P.clay : P.navy;
  const materials = [
    { name: 'Warm oak / soft grain', texture: 0 },
    { name: 'Honey edge banding', color: rgb(P.sand) },
    { name: 'Matte painted doors', texture: 1, color: rgb(doorTint) },
    { name: 'Brushed steel fittings', texture: 3 },
    { name: 'Rubber contact pads', color: rgb(P.charcoal) },
    { name: 'Natural cotton trim', texture: 2, color: rgb(P.cream) },
    { name: 'Dark joinery', color: rgb(P.navy) },
    { name: 'Korean labels and small hardware atlas', texture: 4 },
    { name: 'Cardigan woven cotton', texture: 2, color: rgb(clothColor) },
    { name: 'Tote and spare clothing', texture: 2, color: rgb(P.butter) },
    { name: 'Spare cardigan stitching', texture: 4, color: rgb(P.butter) },
    { name: 'Cardigan stitching and pockets', texture: 4, color: rgb(clothColor) },
    { name: 'Folded scarf woven cotton', texture: 2, color: rgb(variant === 3 ? P.lilac : variant === 2 ? P.teal : P.blush) },
  ];
  if (bedding) beddingCabinet(row, bays); else openWardrobe(row, bays);
  const textures = [
    await woodTexture('oak', { size: 256, seed: 40, marks: true }),
    await paintTexture(P.white, { size: 128, seed: 40, chips: .997, under: P.cream }),
    await fabricTexture(P.white, { size: 128, seed: 40 }),
    await metalTexture(P.steel, { size: 128, seed: 40 }),
    await labelAtlas(),
  ];
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`prp040 point budget exceeded: ${points}`);
  return { materials, textures };
}
