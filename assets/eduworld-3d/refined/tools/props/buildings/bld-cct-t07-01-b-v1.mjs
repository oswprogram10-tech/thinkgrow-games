// Expanded highway rest-stop hall. Retain the original long slate gable, cream
// rectangular mass, two window rows and full-width sage porch. Front is +z.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, concreteTexture, roofTexture,
  glassTexture, woodTexture, drawing,
} from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const css = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const C = Object.fromEntries(Object.entries(P).map(([name, c]) => [name, css(c)]));
const soft = { seg: 1, res: 20 };

function patch(mat, x, y, z, w, h, facing, rect, tw, th) {
  const part = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  part.uvs = [(u + .5) / tw, (v + rh - .5) / th, (u + rw - .5) / tw, (v + rh - .5) / th,
    (u + rw - .5) / tw, (v + .5) / th, (u + .5) / tw, (v + .5) / th];
  return part;
}

function rod(mat, from, to, radius = .018) {
  const d = to.map((v, i) => v - from[i]);
  const p = cylinder(mat, 0, 0, 0, radius, Math.hypot(...d), { seg: 8, res: 20 });
  return transform(p, {
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    move: from.map((v, i) => (v + to[i]) / 2),
  });
}

async function signAtlas() {
  const text = (x, y, size, words, fill = C.navy, weight = 600) =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="${weight}" fill="${fill}">${words}</text>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${C.ivory}"/>`;
  svg += `<rect x="3" y="3" width="506" height="90" rx="10" fill="${css(P.teal, .76)}"/>
    <rect x="10" y="10" width="492" height="76" rx="7" fill="none" stroke="${C.butter}" stroke-width="2"/>
    <path d="M26 58 39 27H56L69 58H58L49 36 39 58Z" fill="${C.sage}"/>
    <path d="M48 40V44M48 49V54" stroke="${C.ivory}" stroke-width="3"/>`;
  svg += text(286, 52, 43, '고속도로 휴게소', C.ivory, 700);
  svg += text(286, 77, 17, '본관  ·  식당  ·  매점', C.butter);
  const labels = ['식당', '매점', '영업중', '휴게 12-3'];
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    svg += `<rect x="${x + 3}" y="104" width="122" height="53" rx="6" fill="${i === 2 ? C.teal : C.cream}" stroke="${C.sand}" stroke-width="2"/>`;
    svg += text(x + 64, 140, i === 3 ? 22 : 29, labels[i], i === 2 ? C.ivory : C.navy);
  }
  svg += `<rect x="3" y="166" width="122" height="87" rx="5" fill="${css(P.navy, .83)}"/>`;
  svg += text(64, 190, 18, '오늘의 메뉴', C.butter);
  svg += text(64, 219, 22, '국밥 · 우동', C.ivory);
  svg += text(64, 242, 16, '따뜻한 한 끼', C.ivory);
  svg += `<rect x="131" y="166" width="122" height="87" rx="5" fill="${C.sky}"/>`;
  svg += text(192, 187, 20, '시원한 음료');
  for (let i = 0; i < 5; i++) {
    const x = 141 + i * 22;
    svg += `<rect x="${x}" y="203" width="14" height="33" rx="3" fill="${[C.mint, C.peach, C.butter, C.lilac, C.ivory][i]}" stroke="${C.ivory}" stroke-width="1"/>
      <rect x="${x + 4}" y="198" width="6" height="6" fill="${C.navy}"/>
      <rect x="${x + 2}" y="216" width="10" height="9" fill="${C.ivory}"/>`;
  }
  svg += `<path d="M138 241H246" stroke="${C.teal}" stroke-width="5"/>`;
  svg += `<rect x="259" y="166" width="122" height="87" rx="5" fill="${C.mint}"/>`;
  svg += text(320, 199, 25, '화장실');
  svg += text(320, 231, 24, '안내 →');
  svg += `<rect x="387" y="166" width="122" height="87" rx="5" fill="${C.ivory}" stroke="${C.teal}" stroke-width="2"/>`;
  svg += text(448, 199, 23, '분리수거');
  svg += `<path d="M420 225 432 208 441 225 433 222 429 233ZM447 218 466 219 458 235 456 228 445 228Z" fill="${C.teal}"/>`;
  return drawing(svg + '</svg>', 512, 256);
}

async function glassAtlas() {
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 7071 });
  const image = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  const base = `<image href="${image}" width="128" height="128"/>`;
  const gleam = `<path d="M9 5H29L89 123H70Z M81 4H90L123 64V84Z" fill="${C.white}" opacity=".19"/>`;
  let shop = `<rect x="12" y="12" width="104" height="104" rx="2" fill="${css(P.navy, .81)}"/>`;
  for (let row = 0; row < 3; row++) {
    const y = 41 + row * 31;
    shop += `<rect x="15" y="${y}" width="98" height="5" fill="${css(WOODS.oak.base)}"/>`;
    for (let i = 0; i < 6; i++) {
      const x = 18 + i * 16, color = [C.butter, C.mint, C.blush, C.peach, C.sky, C.lilac][(row + i) % 6];
      shop += `<rect x="${x}" y="${y - 21}" width="11" height="19" rx="2" fill="${color}"/>
        <rect x="${x + 2}" y="${y - 15}" width="7" height="6" fill="${C.ivory}"/>`;
    }
  }
  let diner = `<rect x="12" y="10" width="104" height="106" fill="${C.cream}"/>
    <rect x="19" y="22" width="32" height="37" rx="2" fill="${C.navy}"/>
    <text x="35" y="39" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="${C.ivory}">국밥</text>
    <path d="M24 47H45M24 52H42" stroke="${C.butter}" stroke-width="2"/>
    <path d="M74 10V32M102 10V32" stroke="${css(WOODS.walnut.base)}" stroke-width="2"/>
    <path d="M65 32H83L80 40H68Z M93 32H111L108 40H96Z" fill="${C.butter}"/>
    <rect x="14" y="83" width="100" height="29" fill="${css(WOODS.oak.base)}"/>
    <rect x="14" y="79" width="100" height="7" fill="${C.ivory}"/>`;
  for (let i = 0; i < 3; i++) {
    const x = 38 + i * 28;
    diner += `<ellipse cx="${x}" cy="72" rx="11" ry="5" fill="${C.ivory}" stroke="${C.sand}" stroke-width="2"/>
      <path d="M${x - 9} 73Q${x} 88 ${x + 9} 73" fill="${C.ivory}"/>
      <ellipse cx="${x}" cy="72" rx="7" ry="3" fill="${[C.clay, C.sage, C.peach][i]}"/>`;
  }
  const room = `<rect x="15" y="18" width="98" height="94" fill="${C.cream}" opacity=".7"/>
    <rect x="18" y="75" width="94" height="10" fill="${css(WOODS.oak.base)}"/>
    <rect x="26" y="84" width="5" height="27" fill="${css(WOODS.walnut.base)}"/>
    <rect x="98" y="84" width="5" height="27" fill="${css(WOODS.walnut.base)}"/>
    <rect x="22" y="45" width="29" height="28" rx="3" fill="${C.sage}"/>
    <rect x="67" y="50" width="35" height="23" rx="3" fill="${C.peach}"/>
    <circle cx="83" cy="60" r="6" fill="${C.ivory}"/>`;
  const cell = (x, y, art) => `<g transform="translate(${x} ${y})">${base}${art}${gleam}</g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">` +
    cell(0, 0, '') + cell(128, 0, shop) + cell(0, 128, diner) + cell(128, 128, room) + '</svg>', 256, 256);
}

export default async function make(row) {
  const materials = [], textures = [];
  const solid = (name, c, k = 1) => materials.push({ name, color: rgba(c, k) }) - 1;
  const texture = async (name, image) => {
    textures.push(await image);
    return materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  const wall = await texture('Warm cream plaster', plasterTexture(P.cream, { size: 256, seed: 707 }));
  const stone = await texture('Sand concrete with joints', concreteTexture(P.sand, { size: 128, joint: .5, seed: 708 }));
  const roof = await texture('Slate blue shingles', roofTexture(P.navy, { size: 256, rows: 7, seed: 709 }));
  const glass = await texture('Opaque reflected glass and occupied rooms', glassAtlas());
  const signs = await texture('Korean rest-stop signboard and service labels', signAtlas());
  const wood = await texture('Oak porch seating and brackets', woodTexture('oak', { size: 128, marks: false, seed: 710 }));
  const ivory = solid('Ivory painted joinery', P.ivory);
  const sage = solid('Original sage canopy', P.sage, .82);
  const teal = solid('Teal enamel', P.teal, .80);
  const dark = solid('Slate recesses and ironwork', P.navy, .64);
  const steel = solid('Aluminium fittings', P.steel, .87);
  const brass = solid('Brass handles', P.brass);
  const light = solid('Warm shielded lamps', P.butter);
  const clay = solid('Clay flower pots', P.clay);
  const leaf = solid('Sage foliage', P.sage, .76);
  const leaf2 = solid('Teal foliage', P.teal, .76);
  const soil = solid('Potting soil', WOODS.walnut.base, .52);
  const peach = solid('Peach flowers', P.peach);
  const mint = solid('Recycling mint enamel', P.mint, .85);

  const sign = (x, y, z, w, h, rect, facing = '+z') => patch(signs, x, y, z, w, h, facing, rect, 512, 256);
  const pane = (x, y, z, w, h, cell = 0, facing = '+z') =>
    patch(glass, x, y, z, w, h, facing, [(cell % 2) * 128, Math.floor(cell / 2) * 128, 128, 128], 256, 256);
  const W = row.w, D = row.d, H = row.h;
  const bodyW = W - .94, side = bodyW / 2, front = 1.72, back = -2.82;
  const bodyD = front - back, cz = (front + back) / 2, roofZ = -.5775, eave = 2.68;
  const edge = D / 2;

  // Catalog-centred massing: the shallow porch canopy sets width and front depth.
  box(stone, 0, .09, cz, bodyW + .15, .18, bodyD + .14, { uv: 1, res: 1 });
  box(wall, 0, 1.43, cz, bodyW, 2.50, bodyD, { uv: 1.8, res: 1 });
  box(stone, 0, .31, cz, bodyW + .035, .24, bodyD + .035, { uv: 1 });
  box(ivory, 0, .445, cz, bodyW + .06, .045, bodyD + .06);
  box(ivory, 0, 2.655, cz, bodyW + .10, .09, bodyD + .10);
  const rise = H - .045 - eave;
  prism(roof, wall, 0, eave, roofZ, W - .60, 4.90, rise, { ridge: 'x', slab: .06, uv: 2.3, res: 1 });
  roundedBox(dark, 0, H - .04, roofZ, W - .60, .08, .12, .022, soft);
  for (const z of [roofZ + 2.45, -edge + .05]) box(dark, 0, eave - .012, z, W - .59, .10, .10);
  for (const sx of [-1, 1]) box(ivory, sx * (W / 2 - .30), eave - .065, roofZ, .055, .055, 4.9);

  // Continuous covered walkway, shallow fascia, timber columns and knee braces.
  roundedBox(sage, 0, 2.495, (1.65 + edge) / 2, W, .13, edge - 1.65, .025, soft);
  box(ivory, 0, 2.422, edge - .035, W - .10, .075, .07);
  box(teal, 0, 2.47, edge - .02, W - .10, .045, .04);
  for (const x of [-4.2, -3, -1.8, -.6, .6, 1.8, 3, 4.2]) {
    box(steel, x, 2.566, 2.35, .012, .012, 1.30);
  }
  for (const x of [-W / 2 + .18, -1.60, 1.60, W / 2 - .18]) {
    box(wood, x, 1.235, edge - .14, .085, 2.43, .085);
    box(teal, x, .13, edge - .14, .13, .26, .13);
    box(stone, x, .025, edge - .14, .19, .05, .19);
    box(wood, x, 2.405, 2.35, .065, .07, 1.10);
    const brace = box(wood, x, 2.25, edge - .30, .055, .055, .43);
    transform(brace, { rotX: 42, about: [x, 2.25, edge - .30] });
  }
  for (const x of [-1.28, 1.28]) box(dark, x, 2.595, edge - .11, .065, .17, .07);
  roundedBox(teal, 0, 2.88, edge - .06, 3.90, .54, .10, .025, soft);
  sign(0, 2.88, edge - .008, 3.79, .49, [0, 0, 512, 96]);
  sign(0, 2.88, edge - .112, 3.79, .49, [0, 0, 512, 96], '-z');
  for (const [x, u] of [[-3.25, 0], [3.25, 128]]) {
    roundedBox(ivory, x, 2.615, edge - .035, 1.16, .30, .06, .018, soft);
    sign(x, 2.615, edge - .003, 1.10, .25, [u, 104, 128, 56]);
    sign(x, 2.615, edge - .067, 1.10, .25, [u, 104, 128, 56], '-z');
  }

  // The two front window bays remain at their original centres.
  function frontWindow(x, y, w, h, cell, faceZ = front) {
    box(dark, x, y, faceZ + .025, w + .15, h + .15, .075);
    pane(x, y, faceZ + .068, w, h, cell);
    for (const s of [-1, 1]) {
      box(ivory, x + s * (w / 2 + .035), y, faceZ + .09, .065, h + .13, .08);
      box(ivory, x, y + s * (h / 2 + .035), faceZ + .09, w + .14, .065, .08);
    }
    box(ivory, x, y, faceZ + .10, .035, h, .04);
    box(stone, x, y - h / 2 - .10, faceZ + .09, w + .25, .09, .23, { uv: .6 });
  }
  frontWindow(-2.4644, 1.20, 1.62, 1.02, 2);
  frontWindow(2.4644, 1.20, 1.62, 1.02, 1);
  for (const x of [-2.4644, 2.4644]) frontWindow(x, 2.34, .90, .48, 0);

  // A modest enclosed central vestibule reaches the front of the original porch.
  // The catalog entrance is the exterior approach marker, 20 cm beyond this edge.
  const doorZ = edge - .145, doorW = 1.22, doorBottom = .16, doorTop = 2.18;
  const entryCZ = (front + doorZ - .03) / 2, entryD = doorZ - .03 - front;
  for (const sx of [-1, 1]) {
    box(wall, sx * .72, 1.15, entryCZ, .14, 2.10, entryD, { uv: 1.2 });
    pane(sx * .794, 1.34, entryCZ, .68, 1.35, 0, sx > 0 ? '+x' : '-x');
    for (const z of [front + .13, doorZ - .15]) box(ivory, sx * .80, 1.34, z, .045, 1.43, .045);
    for (const y of [.64, 2.04]) box(ivory, sx * .80, y, entryCZ, .045, .045, .80);
    box(teal, sx * .72, 1.17, doorZ, .11, 2.08, .105);
  }
  box(wall, 0, 2.27, entryCZ, 1.58, .22, entryD);
  box(dark, 0, (doorBottom + doorTop) / 2, doorZ, 1.40, doorTop - doorBottom + .07, .10);
  pane(0, 1.24, doorZ + .057, doorW, 1.85, 0);
  for (const sx of [-1, 1]) box(ivory, sx * .66, 1.18, doorZ + .075, .065, 2.07, .07);
  box(ivory, 0, 2.205, doorZ + .075, 1.40, .065, .07);
  box(teal, 0, .315, doorZ + .074, doorW, .27, .035);
  box(ivory, 0, 1.17, doorZ + .083, .04, 1.98, .045);
  for (const sx of [-1, 1]) {
    box(brass, sx * .12, 1.04, doorZ + .115, .028, .34, .032);
    for (const y of [.91, 1.17]) box(brass, sx * .12, y, doorZ + .09, .045, .027, .06);
  }
  sign(0, 1.73, doorZ + .06, .42, .19, [256, 104, 128, 56]);
  box(stone, 0, .065, edge - .15, 1.66, .13, .30, { uv: .6 });
  box(stone, 0, .145, edge - .245, 1.48, .03, .20, { uv: .6 });
  box(dark, 0, .018, edge - .63, 1.05, .036, .31);
  for (const sx of [-1, 1]) {
    box(dark, sx * .82, 1.94, doorZ - .04, .15, .26, .14);
    roundedBox(light, sx * .82, 1.94, doorZ + .043, .10, .17, .04, .016, soft);
    box(dark, sx * .82, 2.075, doorZ + .02, .17, .035, .13);
  }
  box(teal, 1.60, 1.68, edge - .083, .49, .24, .035);
  sign(1.60, 1.68, edge - .0635, .46, .21, [384, 104, 128, 56]);

  // Side/rear windows retain both original rows; deep trim and sills read at 12 m.
  function sideWindow(sx, z, y, w = .76, h = .57) {
    box(dark, sx * (side + .025), y, z, .07, h + .15, w + .15);
    pane(sx * (side + .066), y, z, w, h, y > 2 ? 0 : 3, sx > 0 ? '+x' : '-x');
    for (const s of [-1, 1]) {
      box(ivory, sx * (side + .095), y, z + s * (w / 2 + .035), .08, h + .12, .065);
      box(ivory, sx * (side + .095), y + s * (h / 2 + .035), z, .08, .065, w + .14);
    }
    box(ivory, sx * (side + .105), y, z, .04, h, .035);
    box(stone, sx * (side + .11), y - h / 2 - .10, z, .23, .085, w + .24, { uv: .6 });
  }
  for (const sx of [-1, 1]) for (const z of [-1.786, .631]) for (const y of [1.11, 2.35]) sideWindow(sx, z, y);
  for (const x of [-2.20, 2.20]) {
    const y = 1.25, w = .85, h = .78;
    box(dark, x, y, back - .025, w + .15, h + .15, .065);
    pane(x, y, back - .064, w, h, 3, '-z');
    for (const s of [-1, 1]) {
      box(ivory, x + s * (w / 2 + .035), y, back - .08, .065, h + .12, .075);
      box(ivory, x, y + s * (h / 2 + .035), back - .08, w + .14, .065, .075);
    }
    box(ivory, x, y, back - .095, .035, h, .035);
    box(stone, x, .76, back - .10, 1.08, .09, .22, { uv: .6 });
  }

  // Rear staff door, simple wall vent and bracketed air conditioner on the return.
  box(ivory, -.05, 1.12, back - .05, 1.00, 1.98, .075);
  box(teal, -.05, 1.12, back - .093, .86, 1.85, .025);
  pane(-.05, 1.57, back - .11, .61, .61, 0, '-z');
  box(brass, -.35, 1.07, back - .13, .026, .22, .025);
  box(stone, -.05, .07, back - .095, 1.12, .14, .23, { uv: .6 });
  box(dark, 3.45, 2.22, back - .045, .66, .32, .055);
  for (let i = 0; i < 4; i++) box(steel, 3.45, 2.12 + i * .066, back - .08, .60, .025, .035);
  const acX = -side - .16;
  roundedBox(ivory, acX, 1.22, -.57, .28, .59, .89, .025, soft);
  cylinder(dark, acX - .145, 1.22, -.42, .205, .018, { axis: 'x', seg: 12, res: 20 });
  cylinder(steel, acX - .16, 1.22, -.42, .055, .025, { axis: 'x', seg: 10, res: 20 });
  for (const y of [1.08, 1.17, 1.26, 1.35]) box(steel, acX - .17, y, -.42, .018, .016, .36);
  for (const z of [-.89, -.25]) {
    box(steel, acX + .01, .92, z, .36, .055, .045);
    box(steel, -side - .018, .98, z, .045, .26, .055);
  }
  rod(steel, [-side - .04, .46, -.99], [-side - .04, 1.23, -.99], .017);
  rod(steel, [-side - .04, 1.23, -.99], [acX, 1.23, -.99], .017);

  // Gutters terminate in supported rain leaders. Kitchen exhausts pierce the roof.
  for (const x of [-side + .18, side - .18]) {
    cylinder(dark, x, 1.40, back - .11, .033, 2.43, { seg: 8, res: 20 });
    rod(dark, [x, 2.615, back - .11], [x, 2.615, -edge + .05], .033);
    for (const y of [.43, 1.39, 2.34]) box(steel, x, y, back - .065, .09, .035, .13);
    box(dark, x, .18, back - .15, .075, .06, .16);
  }
  const roofAngle = Math.atan2(rise, 2.45) * 180 / Math.PI;
  for (const x of [-1.55, 1.55]) {
    const z = -1.50, surfaceY = eave + rise * (1 - Math.abs(z - roofZ) / 2.45);
    const flashing = box(dark, x, surfaceY + .027, z, .34, .025, .32);
    transform(flashing, { rotX: -roofAngle, about: [x, surfaceY + .027, z] });
    cylinder(steel, x, surfaceY + .11, z, .085, .25, { seg: 8, res: 20 });
    cylinder(dark, x, surfaceY + .255, z, .14, .05, { seg: 8, res: 20 });
  }

  // A wood-slat bench, menu board, vending machine and two sorting bins.
  const bx = 3.23, bz = 2.54;
  for (const dx of [-.50, .50]) for (const dz of [-.13, .13]) box(dark, bx + dx, .225, bz + dz, .045, .45, .045);
  for (let i = 0; i < 3; i++) box(wood, bx, .475, bz - .13 + i * .12, 1.35, .055, .095);
  for (const dx of [-.50, .50]) box(dark, bx + dx, .72, bz - .20, .045, .55, .045);
  for (const y of [.73, .91]) box(wood, bx, y, bz - .20, 1.35, .12, .055);
  // Two anchored cycle hoops fit between the entry planter and the bench.
  for (const x of [2.02, 2.28]) {
    for (const z of [2.33, 2.74]) {
      cylinder(steel, x, .315, z, .023, .53, { seg: 8, res: 20 });
      box(steel, x, .035, z, .13, .07, .13);
    }
    cylinder(steel, x, .58, 2.535, .023, .41, { axis: 'z', seg: 8, res: 20 });
  }
  roundedBox(ivory, -3.91, .77, 2.40, .69, 1.54, .46, .035, soft);
  box(teal, -3.91, .79, 2.645, .59, 1.41, .045);
  sign(-3.91, .96, 2.672, .51, .94, [128, 164, 128, 92]);
  box(dark, -3.91, .245, 2.676, .37, .13, .025);
  box(steel, -3.65, .65, 2.68, .055, .24, .025);
  for (const [x, mat] of [[-2.92, mint], [-2.40, teal]]) {
    box(mat, x, .33, 2.48, .39, .66, .36);
    roundedBox(ivory, x, .67, 2.48, .42, .07, .39, .02, soft);
    box(dark, x, .66, 2.48, .25, .025, .13);
    sign(x, .38, 2.665, .31, .22, [384, 164, 128, 92]);
  }
  const menuX = -1.09;
  for (const dx of [-.25, .25]) {
    const leg = box(wood, menuX + dx, .42901, 2.61, .045, .86, .055);
    transform(leg, { rotX: -9, about: [menuX + dx, .42901, 2.61] });
    const backLeg = box(wood, menuX + dx, .4225, 2.42, .045, .86, .055);
    transform(backLeg, { rotX: 15, about: [menuX + dx, .4225, 2.42] });
  }
  box(wood, menuX, .84, 2.54, .58, .055, .12);
  box(wood, menuX, .62, 2.63, .61, .68, .075);
  sign(menuX, .62, 2.673, .55, .61, [0, 164, 128, 92]);

  function planter(x, z, flowers = false) {
    cylinder(clay, x, .14, z, .18, .28, { seg: 8, res: 20 });
    cylinder(clay, x, .274, z, .202, .055, { seg: 8, res: 20 });
    cylinder(soil, x, .302, z, .167, .012, { seg: 8, res: 20 });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, px = x + Math.cos(a) * .095, pz = z + Math.sin(a) * .095;
      const p = box(i % 2 ? leaf : leaf2, px, .43, pz, .15, .25, .055);
      transform(p, { rotY: -a * 180 / Math.PI, rotZ: i % 2 ? 22 : -22, about: [px, .43, pz] });
      if (flowers && i % 2 === 0) box(peach, px, .58, pz, .08, .065, .08);
    }
  }
  planter(1.14, 2.64, true);
  planter(4.27, 2.61, true);

  const points = allParts().reduce((sum, part) => sum + part.positions.length / 3, 0);
  if (points > 10000) throw Error(`Town point budget exceeded: ${points}`);
  return { materials, textures, bake: { rays: 48, far: .90, strength: .47 } };
}
