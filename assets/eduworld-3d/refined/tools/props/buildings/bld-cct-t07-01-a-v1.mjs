// Highway rest stop: a wide one-storey hall, low hipped roof, and the original
// full-width sage canopy are retained, with a restaurant/shop front and forecourt.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, concreteTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const hex = (c, k = 1) => `#${c.map(v => Math.max(0, Math.min(255, Math.round(v * k))).toString(16).padStart(2, '0')).join('')}`;
const soft = { seg: 1, res: 5 };

function atlas(mat, x, y, z, w, h, facing, rect, tw, th) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [sx, sy, sw, sh] = rect;
  p.uvs = [(sx + 0.5) / tw, (sy + sh - 0.5) / th, (sx + sw - 0.5) / tw, (sy + sh - 0.5) / th,
    (sx + sw - 0.5) / tw, (sy + 0.5) / th, (sx + 0.5) / tw, (sy + 0.5) / th];
  return p;
}

function rod(mat, a, b, radius = 0.018) {
  const d = b.map((v, i) => v - a[i]), c = a.map((v, i) => (v + a[i]) / 2);
  const part = cylinder(mat, ...c, radius, Math.hypot(...d), { seg: 8, res: 5 });
  transform(part, { about: c, rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI });
  return part;
}

function roofTriangle(mat, a, b, c, desired) {
  const sub = (u, v) => a.map((p, i) => p + (b[i] - p) * u + (c[i] - p) * v);
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  if (n.reduce((s, v, i) => s + v * desired[i], 0) < 0) n = n.map(v => -v);
  const length = Math.hypot(...n) || 1; n = n.map(v => v / length);
  const Pts = [], Ns = [], U = [], I = [], steps = 4;
  const tri = ps => { const k = Pts.length / 3; for (const p of ps) { Pts.push(...p); Ns.push(...n); U.push(p[0] / 1.25, p[2] / 1.25); } I.push(k, k + 1, k + 2); };
  for (let i = 0; i < steps; i++) for (let j = 0; j < steps - i; j++) {
    tri([sub(i / steps, j / steps), sub((i + 1) / steps, j / steps), sub(i / steps, (j + 1) / steps)]);
    if (i + j < steps - 1) tri([sub((i + 1) / steps, j / steps), sub((i + 1) / steps, (j + 1) / steps), sub(i / steps, (j + 1) / steps)]);
  }
  const min = [0, 1, 2].map(i => Math.min(...Pts.filter((_, k) => k % 3 === i)));
  const max = [0, 1, 2].map(i => Math.max(...Pts.filter((_, k) => k % 3 === i)));
  allParts().push({ material: mat, positions: Pts, normals: Ns, uvs: U, indices: I, box: { min, max } });
}

function hipRoof(mat) {
  const eaveY = 2.70, ridgeY = 3.48;
  const nw = [-4.59, eaveY, -3.175], ne = [4.59, eaveY, -3.175];
  const sw = [-4.59, eaveY, 3.175], se = [4.59, eaveY, 3.175];
  const l = [-2.18, ridgeY, 0], r = [2.18, ridgeY, 0];
  // Keep the broad hip-roof planes and low eaves of the source building.
  for (const t of [[sw, se, r], [sw, r, l]]) roofTriangle(mat, ...t, [0, 0.35, 1]);
  for (const t of [[ne, nw, l], [ne, l, r]]) roofTriangle(mat, ...t, [0, 0.35, -1]);
  roofTriangle(mat, nw, sw, l, [-1, 0.35, 0]);
  roofTriangle(mat, se, ne, r, [1, 0.35, 0]);
}

async function windowAtlas() {
  const base = await glassTexture({ tint: [178, 205, 216], curtain: P.ivory, seed: 707, size: 128 });
  const uri = `data:${base.mime};base64,${base.data.toString('base64')}`;
  const ink = hex, cells = [];
  const cell = (x, y, body) => `<g transform="translate(${x} ${y})"><image href="${uri}" x="0" y="0" width="128" height="128"/>${body}<path d="M8 8 49 8 12 76Z" fill="${ink(P.white)}" opacity=".24"/><path d="M107 10 118 10 67 116 57 116Z" fill="${ink(P.ivory)}" opacity=".17"/></g>`;
  // Restaurant counter, menu and warm pendant lights behind the left shopfront.
  let food = `<rect x="10" y="18" width="108" height="94" fill="${ink(P.cream)}" opacity=".78"/><rect x="13" y="66" width="102" height="31" rx="3" fill="${ink(P.wood, .9)}"/><rect x="9" y="97" width="110" height="17" fill="${ink(P.sand)}"/>`;
  food += `<rect x="16" y="27" width="34" height="31" rx="3" fill="${ink(P.ivory)}" stroke="${ink(P.teal)}" stroke-width="3"/><text x="33" y="41" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="8" fill="${ink(P.navy)}">오늘의</text><text x="33" y="52" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="8" fill="${ink(P.navy)}">국밥</text>`;
  for (let i = 0; i < 3; i++) {
    const x = 62 + i * 18;
    food += `<circle cx="${x}" cy="80" r="8" fill="${ink(P.ivory)}" stroke="${ink(P.brass)}" stroke-width="2"/><ellipse cx="${x}" cy="78" rx="5" ry="3" fill="${ink([P.clay, P.sage, P.peach][i])}"/><path d="M${x - 5} 85Q${x} 90 ${x + 5} 85" fill="none" stroke="${ink(P.warmGrey)}" stroke-width="1.4"/>`;
  }
  food += `<path d="M72 18v14M100 18v14" stroke="${ink(P.walnut.base)}" stroke-width="2"/><path d="M65 32h14l-3 5h-8ZM93 32h14l-3 5h-8Z" fill="${ink(P.butter)}"/>`;
  // Convenience shop: low shelves, snacks and bottles in a bright window.
  let shop = `<rect x="9" y="15" width="110" height="100" fill="${ink(P.ivory)}" opacity=".74"/>`;
  for (const y of [42, 70, 98]) {
    shop += `<rect x="14" y="${y}" width="100" height="4" rx="1" fill="${ink(WOODS.oak.base)}"/>`;
    for (let i = 0; i < 7; i++) {
      const x = 18 + i * 13.3, c = [P.blush, P.butter, P.mint, P.sky, P.peach, P.lilac, P.sage][(i + Math.floor(y / 28)) % 7];
      shop += y === 70 ? `<rect x="${x}" y="${y - 20}" width="8" height="17" rx="2" fill="${ink(c)}" stroke="${ink(P.ivory)}" stroke-width="1"/><rect x="${x + 2}" y="${y - 23}" width="4" height="3" fill="${ink(P.teal)}"/>` : `<rect x="${x}" y="${y - 17}" width="9" height="14" rx="2" fill="${ink(c)}"/><path d="M${x + 2} ${y - 13}h5" stroke="${ink(P.white)}" stroke-width="1.5"/>`;
    }
  }
  let door = `<rect x="14" y="8" width="100" height="112" rx="3" fill="${ink(P.teal, .72)}"/><rect x="20" y="14" width="42" height="71" rx="2" fill="${ink(P.sky)}"/><rect x="66" y="14" width="42" height="71" rx="2" fill="${ink(P.sky)}"/><path d="M63 12v102" stroke="${ink(P.ivory)}" stroke-width="3"/><path d="M24 20 56 20 28 78Z" fill="${ink(P.white)}" opacity=".32"/><path d="M71 20 102 20 75 77Z" fill="${ink(P.white)}" opacity=".28"/><rect x="20" y="89" width="42" height="26" fill="${ink(P.teal)}"/><rect x="66" y="89" width="42" height="26" fill="${ink(P.teal)}"/><circle cx="57" cy="75" r="2.5" fill="${ink(P.brass)}"/><circle cx="71" cy="75" r="2.5" fill="${ink(P.brass)}"/><text x="64" y="107" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="9" fill="${ink(P.ivory)}">어서오세요</text>`;
  let side = `<rect x="13" y="17" width="102" height="93" fill="${ink(P.cream)}" opacity=".68"/><rect x="21" y="65" width="87" height="8" fill="${ink(WOODS.oak.base)}"/><rect x="24" y="37" width="29" height="27" rx="2" fill="${ink(P.sage)}"/><rect x="61" y="43" width="39" height="21" rx="2" fill="${ink(P.peach)}"/><circle cx="37" cy="50" r="7" fill="${ink(P.ivory)}"/><path d="M69 52h23M69 57h17" stroke="${ink(P.brass)}" stroke-width="2"/><rect x="27" y="77" width="31" height="23" fill="${ink(P.sky)}"/><rect x="66" y="79" width="34" height="21" fill="${ink(P.ivory)}"/>`;
  let rear = `<rect x="13" y="15" width="102" height="98" fill="${ink(P.ivory)}" opacity=".66"/><path d="M26 22v81M102 22v81" stroke="${ink(P.sage)}" stroke-width="9"/><path d="M22 43h83M22 85h83" stroke="${ink(P.sand)}" stroke-width="3"/><rect x="43" y="50" width="42" height="30" rx="3" fill="${ink(P.cream)}"/><path d="M48 64q16-17 32 0" fill="none" stroke="${ink(P.teal)}" stroke-width="3"/>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256">`;
  svg += cell(0, 0, food) + cell(128, 0, shop) + cell(0, 128, door) + cell(128, 128, side);
  svg += `<g transform="translate(0 256)">${rear}</g></svg>`;
  return drawing(svg, 256, 256);
}

async function signAtlas() {
  const c = hex;
  const text = (x, y, s, size, color = P.ivory, weight = 500) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="${weight}" fill="${c(color)}">${s}</text>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${c(P.ivory)}"/>`;
  svg += `<rect x="4" y="4" width="504" height="116" rx="13" fill="${c([90,126,111])}"/><rect x="11" y="11" width="490" height="102" rx="9" fill="none" stroke="${c(P.butter)}" stroke-width="3"/>`;
  svg += `<path d="M27 39 47 22 67 39 61 43 61 65 34 65 34 43Z" fill="${c(P.sage)}"/><path d="M47 27v26M37 43h20" stroke="${c(P.ivory)}" stroke-width="3"/>`;
  svg += text(290, 57, '푸른길 휴게소', 43, P.ivory, 700) + text(291, 92, '식사 · 간식 · 잠깐의 휴식', 18, P.butter);
  const small = (x, y, w, h, label, bg, fg = P.navy) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${c(bg)}" stroke="${c(P.sand)}" stroke-width="2"/>` + text(x + w / 2, y + h * .67, label, Math.min(24, h * .42), fg, 700);
  svg += small(8, 132, 116, 55, '식당', P.cream, [75, 95, 82]);
  svg += small(132, 132, 116, 55, '매점', P.cream, [72, 105, 124]);
  svg += small(256, 132, 116, 55, '영업중', [255, 246, 224], [172, 104, 72]);
  svg += small(380, 132, 124, 55, '휴 12-3', [224, 238, 229], [63, 104, 84]);
  svg += small(8, 196, 116, 52, '화장실', [225, 237, 232], [71, 105, 99]);
  svg += small(132, 196, 116, 52, '지역 특산물', [244, 226, 193], [131, 91, 54]);
  svg += small(256, 196, 116, 52, '분리수거', [225, 237, 232], [71, 105, 99]);
  svg += small(380, 196, 124, 52, '안전운전', [240, 231, 204], [111, 97, 72]);
  return drawing(svg + '</svg>', 512, 256);
}

export default async function make(row) {
  const materials = [], textures = [];
  const color = (name, c, k = 1) => materials.push({ name, color: rgb(c, k) }) - 1;
  const tex = async (name, image) => { const i = textures.push(await image) - 1; return materials.push({ name, texture: i }) - 1; };
  const wall = await tex('Warm cream plaster', plasterTexture(P.cream, { seed: 75, size: 256 }));
  const stone = await tex('Speckled warm stone', concreteTexture(P.sand, { joint: 0.55, size: 128 }));
  const roof = await tex('Muted slate hip roof', roofTexture([127, 151, 153], { rows: 9, seed: 717, size: 256 }));
  const glazing = await tex('Opaque glass with restaurant and shop displays', windowAtlas());
  const signs = await tex('Korean rest stop signs', signAtlas());
  const wood = await tex('Oak seating and timber trim', woodTexture('oak', { seed: 77, size: 128, marks: false }));
  const frame = color('Ivory window frames', P.ivory);
  const sage = color('Sage-green canopy', P.sage);
  const teal = color('Rest-stop teal trim', P.teal, .82);
  const dark = color('Slate recess and metal', P.navy, .78);
  const metal = color('Painted steel', P.steel, .92);
  const brass = color('Warm brass fittings', P.brass);
  const light = color('Warm entrance lamps', P.butter);
  const sand = color('Paving and steps', P.sand);
  const clay = color('Terracotta planters', P.clay);
  const leaf = color('Sage leaves', P.sage, .82);
  const leaf2 = color('Teal leaves', P.teal, .88);
  const soil = color('Dark planting soil', WOODS.walnut.base, .68);
  const bins = color('Recycling green', [126, 171, 149]);
  const stripe = color('Canopy ivory', [242, 237, 216]);
  const green = color('Notice green', [85, 126, 105]);
  const sign = (x, y, z, w, h, rect, facing = '+z') => atlas(signs, x, y, z, w, h, facing, rect, 512, 256);
  const pane = (x, y, z, w, h, cell, facing = '+z') => atlas(glazing, x, y, z, w, h, facing,
    [(cell % 2) * 128, Math.floor(cell / 2) * 128, 128, 128], 256, 256);

  const W = row.w, D = row.d, hw = W / 2, front = 2.84, back = -2.98, bodyD = front - back, centerZ = (front + back) / 2;
  // Continuous plinth and plaster hall; roof preserves the catalog's full dimensions.
  box(stone, 0, .11, centerZ, W - .16, .22, bodyD + .12, { uv: .9, res: .65 });
  box(wall, 0, 1.43, centerZ, W - .32, 2.42, bodyD, { uv: 1.4, res: 1.0 });
  box(stone, 0, .29, centerZ, W - .28, .12, bodyD + .04, { uv: .7 });
  box(frame, 0, 2.66, centerZ, W - .24, .08, bodyD + .08);
  hipRoof(roof);

  // Eaves, front and rear gutters, corner rain leaders and brackets.
  box(dark, 0, 2.665, 3.105, W - .18, .075, .12);
  box(dark, 0, 2.665, -3.105, W - .18, .075, .12);
  box(dark, 0, 2.665, 0, .12, .075, 6.12);
  for (const x of [-4.38, 4.38]) {
    cylinder(dark, x, 1.43, 3.075, .035, 2.43, { seg: 8, res: 5 });
    cylinder(dark, x, 1.43, -3.075, .035, 2.43, { seg: 8, res: 5 });
    for (const y of [.42, 1.28, 2.34]) box(metal, x, y, 3.116, .10, .035, .07);
  }
  // Four discreet vent stacks sit below the roof peak and are integrated into the roof plane.
  for (const [x, z, y] of [[1.72, -.72, 3.30], [-1.7, -.76, 3.28]]) {
    box(dark, x, y - .065, z, .34, .06, .30);
    cylinder(metal, x, y + .035, z, .065, .18, { seg: 8, res: 5 });
    cylinder(dark, x, y + .125, z, .105, .035, { seg: 8, res: 5 });
  }

  // The broad sage entry canopy is the original signature; stripes and visible brackets finish its edge.
  box(sage, 0, 2.355, 2.94, W - .28, .14, .47, { uv: .8 });
  for (let i = 0; i < 18; i++) {
    const x = -(W - .42) / 2 + (i + .5) * (W - .42) / 18;
    box(i % 2 ? stripe : sage, x, 2.434, 2.935, (W - .42) / 18 - .008, .035, .43);
    roundedBox(i % 2 ? stripe : sage, x, 2.285, 3.165, (W - .42) / 18 - .008, .11, .035, .008, soft);
  }
  box(teal, 0, 2.325, 3.152, W - .34, .07, .08);
  for (const x of [-4.18, -2.4, 2.4, 4.18]) {
    box(teal, x, 1.34, 3.105, .095, 1.95, .10);
    rod(teal, [x, 2.08, 2.83], [x, 2.33, 3.13], .025);
    box(frame, x, .36, 3.105, .17, .10, .18);
  }
  // Main service sign is centered on the canopy; smaller service labels flank it.
  roundedBox(green, 0, 2.545, 3.151, 3.28, .39, .08, .025, soft);
  sign(0, 2.545, 3.194, 3.13, .34, [0, 0, 512, 120]);
  sign(-3.13, 2.515, 3.19, 1.06, .25, [8, 132, 116, 55]);
  sign(3.13, 2.515, 3.19, 1.06, .25, [132, 132, 116, 55]);

  // Front restaurant/shop windows with deep reveals, cream joinery, mullions and stone sills.
  const frontZ = front + .035;
  function frontWindow(x, y, w, h, cell, doorSide = false) {
    box(dark, x, y, frontZ, w + .15, h + .15, .075);
    pane(x, y, frontZ + .043, w, h, cell);
    for (const s of [-1, 1]) box(frame, x + s * (w / 2 + .045), y, frontZ + .075, .075, h + .11, .085);
    for (const yy of [y - h / 2 - .045, y + h / 2 + .045]) box(frame, x, yy, frontZ + .075, w + .16, .075, .085);
    box(frame, x - w * .18, y, frontZ + .082, .045, h, .04);
    box(frame, x, y + h * .16, frontZ + .082, w - .08, .045, .04);
    roundedBox(stone, x, y - h / 2 - .105, frontZ + .095, w + .24, .10, .27, .018, soft);
    box(teal, x, .39, frontZ + .035, w * .72, .13, .05);
    if (doorSide) box(metal, x + w * .38, y, frontZ + .105, .035, h * .72, .025);
  }
  frontWindow(-2.52, 1.35, 2.25, 1.19, 0);
  frontWindow(2.52, 1.35, 2.25, 1.19, 1, true);
  // Small high windows keep the source's upper ribbon of glazing visible under the eaves.
  for (const x of [-3.65, -2.05, 2.05, 3.65]) {
    box(dark, x, 2.48, frontZ, 1.12, .39, .07);
    pane(x, 2.48, frontZ + .042, 1.00, .27, 3);
    for (const dx of [-.55, .55]) box(frame, x + dx, 2.48, frontZ + .065, .06, .40, .08);
    for (const y of [2.28, 2.68]) box(frame, x, y, frontZ + .065, 1.16, .06, .08);
    box(frame, x, 2.48, frontZ + .07, .035, .28, .035);
  }

  // Recessed little vestibule, with its double glass door at the front, just inside the footprint edge.
  const doorZ = 3.155;
  for (const x of [-.86, .86]) {
    box(wall, x, 1.14, 2.99, .13, 2.18, .34);
    box(teal, x, 1.14, doorZ - .025, .10, 2.14, .12);
    box(frame, x, 1.14, doorZ - .012, .06, 2.08, .07);
    box(frame, x * .5, 2.22, doorZ - .012, .87, .08, .07);
  }
  box(dark, 0, 1.13, doorZ - .012, 1.52, 2.08, .08);
  pane(0, 1.13, doorZ + .033, 1.38, 1.99, 2);
  box(teal, 0, .31, doorZ + .04, 1.38, .34, .07);
  box(frame, 0, 2.18, doorZ + .05, 1.46, .07, .08);
  box(frame, 0, 1.17, doorZ + .052, .045, 1.91, .04);
  for (const x of [-.08, .08]) box(brass, x, 1.08, doorZ + .065, .025, .34, .025);
  for (const x of [-.12, .12]) {
    box(brass, x, 1.20, doorZ + .066, .045, .025, .03);
    box(brass, x, .96, doorZ + .066, .045, .025, .03);
  }
  sign(0, 1.82, doorZ + .061, .43, .16, [256, 132, 116, 55]);
  // Broad two-step landing joins the door to the outer edge of the catalog footprint.
  box(stone, 0, .08, 3.045, 1.90, .16, .25, { uv: .5 });
  roundedBox(sand, 0, .16, 3.105, 1.72, .08, .14, .012, soft);
  box(stone, 0, .045, 3.135, 2.18, .09, .08, { uv: .5 });
  sign(-1.02, 1.78, 3.146, .48, .22, [380, 132, 124, 55]);
  // Shielded warm lights either side of the entry and a brass doorbell plate.
  for (const x of [-1.08, 1.08]) {
    box(dark, x, 2.04, 3.12, .15, .25, .09);
    roundedBox(light, x, 2.03, 3.169, .085, .145, .04, .012, soft);
    box(dark, x, 2.17, 3.165, .17, .035, .06);
  }
  box(metal, .96, 1.22, 3.15, .12, .22, .05);

  // Small timber benches and a route board sit under the sheltered long eave.
  for (const x of [-3.66, 3.66]) {
    for (const z of [2.59, 2.78]) box(dark, x, .25, z, .05, .43, .05);
    for (let i = 0; i < 3; i++) roundedBox(wood, x, .49, 2.58 + i * .075, .78, .06, .065, .012, soft);
    box(wood, x, .79, 2.62, .78, .43, .07);
    for (const z of [2.59, 2.77]) box(wood, x, .82, z, .045, .38, .045);
  }
  // Recessed vending machine, twin waste/recycling bins, flower pots and a bicycle rack.
  box(frame, -4.00, .91, 2.63, .68, 1.62, .40);
  box(teal, -4.00, .91, 2.855, .58, 1.51, .06);
  for (let i = 0; i < 10; i++) {
    const x = -4.23 + (i % 5) * .11, y = 1.34 - Math.floor(i / 5) * .31;
    roundedBox([color][0] === null ? frame : [frame, teal, light, green, sage][i % 5], x, y, 2.893, .078, .22, .035, .007, soft);
  }
  box(dark, -4.00, .33, 2.894, .38, .18, .045);
  box(metal, -3.66, .30, 2.48, .42, .60, .35);
  box(bins, -3.67, .62, 2.48, .38, .06, .31);
  sign(-3.67, .69, 2.662, .25, .14, [256, 196, 116, 52]);
  box(green, -3.17, .30, 2.48, .42, .60, .35);
  box(frame, -3.17, .62, 2.48, .38, .06, .31);
  sign(-3.17, .69, 2.662, .25, .14, [256, 196, 116, 52]);

  function planter(x, z, radius = .18, h = .28, flowers = false) {
    cylinder(clay, x, h / 2, z, radius, h, { seg: 10, res: 5 });
    cylinder(clay, x, h - .015, z, radius + .025, .055, { seg: 10, res: 5 });
    cylinder(soil, x, h + .012, z, radius - .018, .014, { seg: 10, res: 5 });
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5, lx = x + Math.cos(a) * radius * .5, lz = z + Math.sin(a) * radius * .5;
      rod(leaf2, [x, h, z], [lx, h + .28, lz], .009);
      const p = roundedBox(i % 2 ? leaf : leaf2, lx, h + .22, lz, radius * .75, .25, .05, .018, soft);
      transform(p, { rotY: -a * 180 / Math.PI, rotZ: 18 * Math.cos(a), about: [lx, h + .22, lz] });
      if (flowers && i % 2 === 0) roundedBox([light, teal, frame][i / 2], lx, h + .36, lz, .07, .06, .07, .02, soft);
    }
  }
  planter(-1.32, 2.91, .16, .24, true); planter(1.32, 2.91, .16, .24, true);
  planter(-4.16, 2.10, .18, .30, false); planter(4.13, 2.12, .18, .30, true);

  // A visitor bicycle stands beside the bench; wheels and frame are grounded on the paving.
  const bikeZ = 2.56, bx = 2.72, wy = .37;
  for (const x of [bx - .52, bx + .52]) {
    cylinder(dark, x, wy, bikeZ, .31, .055, { axis: 'z', seg: 10, res: 5 });
    cylinder(metal, x, wy, bikeZ + .034, .255, .018, { axis: 'z', seg: 10, res: 5 });
    cylinder(brass, x, wy, bikeZ + .05, .045, .03, { axis: 'z', seg: 8, res: 5 });
  }
  const rear = [bx - .52, wy, bikeZ + .052], frontWheel = [bx + .52, wy, bikeZ + .052], crank = [bx - .03, wy, bikeZ + .052], seat = [bx - .17, .85, bikeZ + .052], stem = [bx + .28, .83, bikeZ + .052];
  rod(teal, rear, seat, .022); rod(teal, seat, crank, .022); rod(teal, crank, rear, .022);
  rod(teal, crank, stem, .022); rod(teal, stem, frontWheel, .022); rod(teal, frontWheel, crank, .022);
  rod(wood, seat, [bx - .03, .88, bikeZ + .052], .025);
  rod(metal, stem, [bx + .31, .92, bikeZ + .052], .018);
  rod(metal, [bx + .19, .90, bikeZ + .052], [bx + .43, .90, bikeZ + .052], .018);
  rod(brass, crank, [bx - .13, .40, bikeZ + .052], .012); rod(brass, crank, [bx + .07, .34, bikeZ + .052], .012);

  // Side windows, service-door back, wall AC on brackets and side drainpipe.
  function sideWindow(xFace, z, y, w, h, cell, facing) {
    box(dark, xFace, y, z, .07, h + .14, w + .14);
    pane(xFace + (facing === '+x' ? .043 : -.043), y, z, h, w, cell, facing);
    for (const dz of [-w / 2 - .045, w / 2 + .045]) box(frame, xFace + (facing === '+x' ? .075 : -.075), y, z + dz, .08, h + .1, .075);
    for (const yy of [y - h / 2 - .045, y + h / 2 + .045]) box(frame, xFace + (facing === '+x' ? .075 : -.075), yy, z, .08, .075, w + .16);
    roundedBox(stone, xFace + (facing === '+x' ? .09 : -.09), y - h / 2 - .10, z, .25, .09, w + .24, .016, soft);
  }
  for (const z of [-1.95, -.35, 1.25]) sideWindow(4.34, z, 1.42, .83, 1.10, 3, '+x');
  for (const z of [-1.85, -.20, 1.30]) sideWindow(-4.34, z, 1.42, .80, 1.08, 3, '-x');
  for (const x of [-3.22, -1.62, 0, 1.62, 3.22]) {
    box(dark, x, 1.44, back - .035, 1.08, 1.15, .07);
    pane(x, 1.44, back - .078, .96, .99, 4, '-z');
    for (const dx of [-.54, .54]) box(frame, x + dx, 1.44, back - .105, .065, 1.21, .09);
    for (const y of [.83, 2.05]) box(frame, x, y, back - .105, 1.14, .065, .09);
    box(frame, x, 1.44, back - .11, .04, 1.0, .04);
  }
  // Discreet staff door and traditional bracketed outdoor AC condenser on the rear wall.
  box(frame, -3.68, 1.04, back - .09, .96, 2.02, .10);
  box(teal, -3.68, 1.04, back - .15, .82, 1.90, .07);
  pane(-3.68, 1.55, back - .195, .60, .57, 2, '-z');
  box(brass, -3.39, .87, back - .205, .035, .30, .025);
  box(stone, -3.68, .10, back - .16, 1.06, .16, .28);
  for (const x of [2.78, 3.57]) box(metal, x, .71, back - .15, .06, .08, .27);
  roundedBox(frame, 3.18, 1.18, back - .16, .92, .64, .18, .035, soft);
  cylinder(dark, 3.18, 1.18, back - .255, .245, .022, { axis: 'z', seg: 12, res: 5 });
  for (let i = 0; i < 4; i++) box(metal, 3.18, 1.01 + i * .11, back - .271, .48, .018, .015);
  for (const x of [2.86, 3.50]) box(metal, x, .83, back - .22, .06, .24, .12);
  box(dark, 3.18, 1.52, back - .20, .54, .055, .22);

  // Front wall number plaque and a compact restroom wayfinding marker on the left return.
  sign(4.06, 2.18, frontZ + .03, .52, .20, [380, 132, 124, 55]);
  sign(-4.33, 2.16, .22, .42, .22, [8, 196, 116, 52], '+x');

  return { materials, textures, bake: { rays: 48, far: 1.0, strength: .48 } };
}
