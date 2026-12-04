import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, woodTexture, drawing } from '../../style.mjs';
import { originalParts, bounds } from './_bundle-bld071-source.mjs';

const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const hex = c => `rgb(${c.map(v => Math.round(v)).join(',')})`;
const FONT = 'WenQuanYi Zen Hei';

async function sharedTextures() {
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="192">
    <rect width="512" height="192" rx="7" fill="${hex(P.cream)}"/>
    <rect x="7" y="7" width="498" height="178" rx="5" fill="none" stroke="${hex(P.brass)}" stroke-width="5"/>
    <g fill="none" stroke="${hex(P.teal.map(v => v * .55))}" stroke-width="10" stroke-linecap="round">
      <circle cx="48" cy="126" r="16"/><circle cx="83" cy="126" r="16"/>
      <path d="M57 111L88 48M73 111L43 48"/>
    </g>
    <text x="307" y="105" font-family="${FONT}" font-size="65" font-weight="bold" fill="${hex(P.teal.map(v => v * .5))}" text-anchor="middle">가방수선점</text>
    <text x="299" y="151" font-family="${FONT}" font-size="26" fill="${hex(P.charcoal)}" text-anchor="middle">가죽 · 지퍼 · 손잡이</text>
    </svg>`, 256, 96);
  const labels = ['영업중', '12-3', '12-5', '손잡이 · 지퍼', '수선 상담', '수선품 찾는 곳', '가죽 관리', '작업실 2F'];
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels.map((s, i) => {
    const x = i % 2 * 128, y = Math.floor(i / 2) * 64;
    return `<rect x="${x}" y="${y}" width="128" height="64" fill="${hex(i === 0 ? P.teal.map(v => v * .55) : P.ivory)}"/>
      <rect x="${x + 4}" y="${y + 5}" width="120" height="54" rx="3" fill="none" stroke="${hex(P.brass)}" stroke-width="2"/>
      <text x="${x + 64}" y="${y + 41}" font-family="${FONT}" font-size="${s.length > 5 ? 17 : 27}" text-anchor="middle" fill="${hex(i === 0 ? P.ivory : P.charcoal)}">${s}</text>`;
  }).join('')}</svg>`, 256, 256);
  // The flat mint ground matches the original opaque glass. Goods are seen as muted silhouettes.
  const display = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="256" height="128" fill="#9fcfc5"/>
    <g fill="${hex(P.ivory)}"><path d="M0 0H15L20 112H0Z"/><path d="M241 0H256V112H236Z"/></g>
    <path d="M20 104H236" stroke="#659d90" stroke-width="6"/>
    <g fill="#79a69a" stroke="#609287" stroke-width="3">
      <rect x="37" y="61" width="48" height="40" rx="5"/><path d="M49 63V50Q61 32 73 50V63" fill="none"/>
      <rect x="108" y="69" width="45" height="32" rx="4"/><path d="M118 70V58Q130 47 142 58V70" fill="none"/>
      <rect x="177" y="53" width="33" height="48" rx="5"/><path d="M183 54V46Q193 37 204 46V54" fill="none"/>
    </g>
    </svg>`, 256, 128);
  return [sign, atlas, await woodTexture('oak', { size: 256, marks: false }), display];
}

function cell(mat, x, y, z, w, h, facing, i) {
  const part = decal(mat, x, y, z, w, h, facing);
  const u = i % 2 / 2, v = Math.floor(i / 2) / 4;
  part.uvs = [u, v + .25, u + .5, v + .25, u + .5, v, u, v];
  return part;
}

export default async function make(row) {
  const expanded = row.short.includes('-12-b-'), source = originalParts(row.short);
  const materials = [], textures = await sharedTextures(), ids = {};
  const color = (name, c) => (ids[name] = materials.push({ name, color: c }) - 1);
  const tex = (name, texture) => (ids[name] = materials.push({ name, texture }) - 1);
  color('warm plaster', rgb(expanded ? P.peach : P.butter, .98));
  color('ivory joinery', rgb(P.ivory, .98)); color('stone', rgb(P.sand, .83));
  color('shop paint', rgb(expanded ? P.navy : P.teal, expanded ? .62 : .57));
  color('brass', rgb(P.brass, .93)); color('roof metal', [.122, .178, .202, 1]);
  color('canopy', expanded ? [.485, .159, .089, 1] : [.283, .366, .181, 1]);
  color('glass', [.347, .624, .558, 1]); color('steel', rgb(P.charcoal, .83));
  color('greenery', rgb(P.sage, .56)); color('leaf highlight', rgb(P.teal, .71));
  color('pot', rgb(P.clay, .9)); color('soil', rgb(P.charcoal, .42));
  color('soft light', rgb(P.butter)); color('bag leather', rgb(P.clay, .64));
  color('roof seam', [.142, .203, .226, 1]); color('petals', rgb(expanded ? P.butter : P.blush));
  tex('sign', 0); tex('labels', 1); tex('oak', 2); tex('window display', 3);
  const M = ids, trim = M['ivory joinery'], paint = M['shop paint'], stone = M.stone;
  const originalsMin = [0, 1, 2].map(k => Math.min(...source.map(p => p.box.min[k])));
  const originalsMax = [0, 1, 2].map(k => Math.max(...source.map(p => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((n, k) => n / (originalsMax[k] - originalsMin[k]));
  const offset = [-(originalsMin[0] + originalsMax[0]) / 2, -originalsMin[1], -(originalsMin[2] + originalsMax[2]) / 2];
  const front = expanded ? 1.04815 : 1.3825, back = expanded ? -2.12315 : -2.0275;
  const left = expanded ? -2.7247 : -2.31, right = expanded ? 2.4497 : 2.31;
  const cx = expanded ? -.1375 : 0, canopyY = expanded ? 2.215 : 2.015;
  const canopyFront = expanded ? 2.37315 : 2.2625, canopyLeft = expanded ? -2.9497 : -2.41;
  const canopyRight = expanded ? 2.6747 : 2.41, signY = expanded ? 2.705 : 2.545;
  const signZ = expanded ? 1.48815 : 1.8225;
  const paneParts = [];
  for (const part of source) {
    const i = part.sourceStart, sm = part.sourceMaterial;
    // Only the entrance joinery moves, to meet the catalog entrance exactly.
    if (sm === 1 && i < 240) continue;
    if (sm === 0 && (i === 72 || (expanded ? i >= 252 && i < 324 : i >= 108 && i < 180))) continue;
    if (sm === 2 && i >= 72 && i < 93) continue; // scissors are redrawn on the same signboard
    const [r, g, b] = part.color;
    let mat;
    if (sm === 2) mat = r > .8 ? trim : M.glass;
    else if (sm === 0) mat = r > .92 ? trim : r > .8 ? M['warm plaster'] : stone;
    else if (r < .15 && b > .19) mat = M['roof metal'];
    else if (r < .2 && g > .24) mat = paint;
    else if (r > .6) mat = M.brass;
    else if (r > .3 && g < .15) mat = M.oak;
    else mat = M.canopy;
    part.material = mat;
    part.positions = part.positions.map((v, k) => (v + offset[k % 3]) * scale[k % 3]);
    part.box = bounds(part.positions);
    allParts().push(part);
    if (mat === M.glass) paneParts.push(part);
  }

  // Follow the existing roof faces; these thin seams never alter the roof outline or ridge height.
  const roofTop = (x, z) => {
    let top = -Infinity;
    for (const part of source.filter(p => p.material === M['roof metal'])) {
      for (let i = 0; i < part.indices.length; i += 3) {
        const vertices = part.indices.slice(i, i + 3).map(v => part.positions.slice(v * 3, v * 3 + 3));
        const [a, b, c] = vertices;
        const den = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
        if (Math.abs(den) < 1e-8) continue;
        const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / den;
        const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / den;
        if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) top = Math.max(top, u * a[1] + v * b[1] + (1 - u - v) * c[1]);
      }
    }
    return top;
  };
  const roofXs = expanded ? [-2.32, -1.88, -1.43, -.98, -.54] : [-1.88, -1.25, -.62, 0, .62, 1.25, 1.88];
  const roofRuns = expanded ? [[-2.19, -1.4], [-.95, -.14]] : [[-2.12, -.57], [-.08, 1.46]];
  for (const x of roofXs) for (const [start, end] of roofRuns) for (let i = 0; i < 3; i++) {
    const z0 = start + (end - start) * i / 3, z1 = start + (end - start) * (i + 1) / 3;
    const y0 = roofTop(x, z0), y1 = roofTop(x, z1);
    if (!Number.isFinite(y0 + y1) || Math.max(y0, y1) > row.h - .02) continue;
    const seam = box(M['roof seam'], x, (y0 + y1) / 2 + .004, (z0 + z1) / 2, .012, .011, Math.hypot(y1 - y0, z1 - z0));
    transform(seam, { rotX: -Math.atan2(y1 - y0, z1 - z0) * 180 / Math.PI, about: [x, (y0 + y1) / 2 + .004, (z0 + z1) / 2] });
  }

  // The original two display windows keep flat, opaque mint glass and substantial ivory frames.
  for (const part of paneParts) {
    const { min, max } = part.box, w = max[0] - min[0], h = max[1] - min[1];
    if (max[2] > front && w > .5 && max[1] < 2) {
      decal(M['window display'], (min[0] + max[0]) / 2, (min[1] + max[1]) / 2,
        max[2] + .003, w - .02, h - .02, '+z');
    }
  }

  // Small projecting entry under the existing canopy. Door's outer face is the catalog plane.
  const e = row.entrance, doorBottom = .16, doorTop = 1.78, doorW = .75;
  const cheekDepth = e.z - front - .025;
  for (const s of [-1, 1]) {
    box(M['warm plaster'], e.x + s * .465, 1.005, front + cheekDepth / 2, .12, 1.69, cheekDepth);
    box(trim, e.x + s * .405, 1.005, e.z - .054, .075, 1.69, .092);
  }
  box(trim, e.x, 1.815, e.z - .054, .9, .08, .092);
  box(paint, e.x, (doorBottom + doorTop) / 2, e.z - .025, doorW, doorTop - doorBottom, .05);
  box(M.glass, e.x, 1.345, e.z + .007, .52, .55, .012);
  for (const s of [-1, 1]) box(M.brass, e.x + s * .285, .94, e.z + .012, .018, 1.37, .016);
  box(M.brass, e.x, 1.055, e.z + .017, .56, .023, .016);
  box(M.brass, e.x + .238, .9, e.z + .045, .025, .22, .025);
  for (const y of [.81, .99]) box(M.brass, e.x + .238, y, e.z + .024, .025, .026, .03);
  const stepDepth = Math.min(.23, row.d / 2 - e.z - .008);
  box(stone, e.x, .04, e.z + stepDepth / 2, 1.04, .08, stepDepth);
  box(trim, e.x, .115, e.z + .045, .91, .07, .13);
  box(M.oak, e.x, .154, e.z + .067, .6, .008, .095);
  cell(M.labels, e.x, .68, e.z + .027, .31, .145, '+z', 0);
  box(paint, e.x - .468, 1.43, e.z - .012, .2, .12, .025);
  cell(M.labels, e.x - .468, 1.43, e.z + .004, .18, .1, '+z', expanded ? 2 : 1);
  box(paint, e.x + .468, 1.64, e.z - .022, .13, .25, .045);
  roundedBox(M['soft light'], e.x + .468, 1.66, e.z + .024, .1, .17, .05, .012, { seg: 1, res: 2 });
  box(paint, e.x + .468, 1.765, e.z + .02, .15, .04, .13);

  // Keep the sign above the canopy, at the authored height; add real supporting brackets.
  decal(M.sign, cx, signY, signZ + .004, 1.58, .68, '+z');
  for (const s of [-1, 1]) {
    box(paint, cx + s * .65, (canopyY + .065 + signY - .28) / 2, signZ - .075,
      .045, signY - .28 - (canopyY + .065), .045);
    box(paint, cx + s * .65, signY, (front + signZ - .08) / 2, .04, .065, signZ - .08 - front);
  }
  // Narrow cream stripes sit above the original awning; its slab, overhangs and posts are unchanged.
  const stripeCount = expanded ? 14 : 12, stripeW = (canopyRight - canopyLeft) / stripeCount;
  for (let i = 0; i < stripeCount; i += 2) {
    box(trim, canopyLeft + (i + .5) * stripeW, canopyY + .067,
      (front + canopyFront) / 2, stripeW * .8, .004, canopyFront - front - .02);
  }
  box(paint, cx, canopyY - .066, canopyFront - .018, canopyRight - canopyLeft, .055, .036);

  // Original wooden outdoor cabinet, with inset doors, hinges, tool drawer and the scissors landmark.
  const chestX = expanded ? -1.793308 : -1.4784, chestFront = expanded ? 1.85315 : 2.1875;
  for (const s of [-1, 1]) {
    box(paint, chestX + s * .235, .405, chestFront + .005, .43, .47, .018);
    box(M.oak, chestX + s * .235, .405, chestFront + .016, .36, .39, .01);
    cylinder(M.brass, chestX + s * .057, .42, chestFront + .034, .016, .018, { axis: 'z', seg: 8, res: 2 });
  }
  box(M.oak, chestX, .785, chestFront - .217, 1.05, .05, .49);
  box(paint, chestX, .96, expanded ? 1.932 : 2.265, .025, .35, .024);
  cell(M.labels, chestX, .68, chestFront + .024, .69, .11, '+z', 4);
  const bag = (x, y, z, size, mat) => {
    roundedBox(mat, x, y + size * .32, z, size, size * .64, size * .28, size * .05, { seg: 1, res: 2 });
    for (const s of [-1, 1]) box(M.brass, x + s * size * .18, y + size * .76, z, size * .045, size * .25, size * .045);
    box(M.brass, x, y + size * .89, z, size * .4, size * .045, size * .045);
    box(M.brass, x, y + size * .47, z + size * .146, size * .27, size * .026, size * .02);
  };
  bag(chestX - .25, .81, chestFront - .2, .26, M['bag leather']);
  bag(chestX + .21, .81, chestFront - .2, .22, paint);

  const pot = (x, z, radius = .14, y = 0) => {
    cylinder(M.pot, x, y + .15, z, radius, .3, { seg: 8, res: 2 });
    cylinder(M.pot, x, y + .29, z, radius + .015, .055, { seg: 8, res: 2 });
    cylinder(M.soil, x, y + .321, z, radius - .012, .008, { seg: 8, res: 2 });
    box(M.greenery, x, y + .44, z, .035, .25, .035);
    for (let i = 0; i < 4; i++) {
      const angle = i * Math.PI / 2, xx = x + Math.cos(angle) * .07, zz = z + Math.sin(angle) * .07;
      const leaf = box(i % 2 ? M.greenery : M['leaf highlight'], xx, y + .47 + i * .025, zz, .16, .11, .1);
      transform(leaf, { rotY: i * 90 + 18, rotZ: i % 2 ? -20 : 20, about: [xx, y + .47 + i * .025, zz] });
    }
  };
  pot(right - .2, front + .39, .14);

  // Flower boxes have wall brackets, soil, stems and flowers beneath the original side panes.
  for (const part of paneParts) {
    const { min, max } = part.box;
    if (min[0] < right || max[1] > 2 || max[2] - min[2] < .3) continue;
    const z = (min[2] + max[2]) / 2, y = min[1] - .075, length = (max[2] - min[2]) * .78;
    box(paint, right + .14, y, z, .16, .13, length);
    box(M.soil, right + .14, y + .069, z, .13, .008, length - .04);
    for (const dz of [-length * .35, length * .35]) box(M.steel, right + .08, y - .08, z + dz, .16, .035, .035);
    for (let i = -1; i <= 1; i++) {
      const zz = z + i * length * .3;
      box(M.greenery, right + .15, y + .15, zz, .016, .17, .016);
      roundedBox(M['leaf highlight'], right + .15, y + .13, zz, .09, .085, .115, .025, { seg: 1, res: 2 });
      cylinder(M.petals, right + .15, y + .25, zz, .036, .035, { seg: 7, res: 2 });
      cylinder(M['soft light'], right + .15, y + .271, zz, .014, .01, { seg: 6, res: 2 });
    }
  }

  // Right wall AC: body on brackets, distinct intake and fan, with connected service conduit.
  const acZ = -.58, acY = expanded ? 2.97 : 1.98;
  box(trim, right + .11, acY, acZ, .22, .43, .69);
  for (const z of [acZ - .22, acZ + .22]) box(M.steel, right + .1, acY - .26, z, .24, .055, .035);
  cylinder(M.steel, right + .226, acY, acZ + .14, .15, .012, { axis: 'x', seg: 12, res: 2 });
  cylinder(stone, right + .236, acY, acZ + .14, .045, .014, { axis: 'x', seg: 10, res: 2 });
  for (let i = 0; i < 5; i++) box(M.steel, right + .229, acY - .15 + i * .073, acZ - .2, .012, .018, .19);
  box(trim, right + .025, acY - .51, acZ - .3, .035, .65, .035);

  // Downpipe attaches to the back corner, clear of the original service entrance.
  const pipeX = right - .13, pipeZ = back - .065, pipeTop = expanded ? 4.24 : 2.65;
  cylinder(paint, pipeX, (pipeTop + .13) / 2, pipeZ, .034, pipeTop - .13, { seg: 8, res: 3 });
  for (const y of [.34, 1.5, ...(expanded ? [2.8, 3.9] : [2.4])]) box(M.brass, pipeX, y, pipeZ + .02, .1, .035, .08);
  box(paint, pipeX, pipeTop, back - .018, .068, .068, .16);
  box(paint, pipeX, .14, pipeZ - .035, .068, .068, .13);

  // Back street: bench, planted corner, recycling bin and a small wall mailbox.
  const benchX = cx + .2, benchZ = back - .12;
  for (const x of [benchX - .46, benchX + .46]) box(M.steel, x, .22, benchZ, .055, .44, .25);
  for (const z of [benchZ - .07, benchZ + .04]) box(M.oak, benchX, .455, z, 1.12, .055, .075);
  for (const y of [.65, .79]) box(M.oak, benchX, y, back - .04, 1.12, .09, .045);
  for (const x of [benchX - .46, benchX + .46]) box(M.steel, x, .64, back - .015, .04, .43, .04);
  bag(benchX + .27, .485, back - .11, .23, M['bag leather']);
  box(paint, benchX, 1.67, back - .012, .76, .41, .026);
  cell(M.labels, benchX, 1.67, back - .029, .69, .34, '-z', 5);
  box(trim, left + .56, expanded ? 3.05 : 2.15, back - .018, .57, .29, .04);
  for (let i = 0; i < 5; i++) box(M.steel, left + .56, (expanded ? 2.95 : 2.05) + i * .05, back - .043, .47, .019, .016);
  box(paint, left + .25, .29, back - .025, .29, .58, .28);
  box(M.steel, left + .25, .6, back - .025, .32, .045, .31);
  cell(M.labels, left + .25, .34, back - .168, .22, .11, '-z', 6);
  box(paint, right - .55, 1.25, back - .063, .29, .28, .1);
  box(M.steel, right - .55, 1.31, back - .116, .2, .02, .012);

  if (expanded) {
    // The original small, off-centre gabled rooftop room remains the tallest feature.
    const roomFront = -.2996525, roomX = -1.4311;
    box(trim, roomX, 4.61, roomFront + .025, .51, .38, .05);
    box(M.glass, roomX, 4.61, roomFront + .054, .42, .29, .012);
    box(trim, roomX, 4.61, roomFront + .064, .035, .3, .02);
    cell(M.labels, cx, 2.96, front + .088, .5, .2, '+z', 7);
    // Low rooftop tank beside the room; lower than both the original gable ridge and its eaves.
    for (const x of [.86, 1.22]) box(M.steel, x, 4.33, -1.23, .07, .14, .32);
    cylinder(trim, 1.04, 4.69, -1.23, .33, .59, { seg: 12, res: 2 });
    for (const y of [4.43, 4.68, 4.94]) cylinder(stone, 1.04, y, -1.23, .341, .025, { seg: 12, res: 2 });
    cylinder(paint, 1.04, 5.0, -1.23, .17, .035, { seg: 10, res: 2 });
    box(trim, 1.36, 4.5, -1.23, .04, .48, .04);
    pot(.3, .55, .14, 4.26);
  } else {
    // A short rain hood on the back slope fits wholly below the authored hip ridge.
    box(M.steel, 1.26, 2.86, -1.63, .16, .27, .16);
    box(M['roof metal'], 1.26, 3.005, -1.63, .31, .045, .29);
  }
  return { materials, textures, bake: { strength: .15 } };
}
