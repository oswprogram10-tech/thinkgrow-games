// Paired C23 event-rental and second-hand furniture shops. The body, entry and
// signature roof/canopy arrangement follow the original A and B footprints.
import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { WOODS, drawing, roofTexture } from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => (v / 255) * k), 1];

function face(material, vertices, outward) {
  let vs = vertices.slice();
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  let n = cross(sub(vs[1], vs[0]), sub(vs[2], vs[0]));
  if (outward && n.reduce((s, v, i) => s + v * outward[i], 0) < 0) {
    vs = [vs[0], ...vs.slice(1).reverse()];
    n = cross(sub(vs[1], vs[0]), sub(vs[2], vs[0]));
  }
  const length = Math.hypot(...n) || 1, normal = n.map(v => v / length);
  const indices = vs.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  const part = { material, positions: vs.flat(), normals: vs.flatMap(() => normal),
    uvs: vs.flatMap(p => [p[0] / 1.6, p[2] / 1.6]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vs.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vs.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function wallWithOpenings(m, axis, fixed, lo, hi, bottom, top, holes) {
  const cuts = [...new Set([bottom, top, ...holes.flatMap(h => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let j = 1; j < cuts.length; j++) {
    const y0 = Math.max(bottom, cuts[j - 1]), y1 = Math.min(top, cuts[j]);
    if (y1 - y0 < 1e-5) continue;
    const open = holes.filter(h => h.y0 < y1 && h.y1 > y0).sort((a, b) => a.lo - b.lo);
    let cursor = lo;
    for (const h of [...open, { lo: hi, hi }]) {
      if (h.lo > cursor + 1e-5) {
        const mid = (cursor + h.lo) / 2, span = h.lo - cursor;
        if (axis === 'z') box(m.wall, mid, (y0 + y1) / 2, fixed, span, y1 - y0, .16);
        else box(m.wall, fixed, (y0 + y1) / 2, mid, .16, y1 - y0, span);
      }
      cursor = Math.max(cursor, h.hi);
    }
  }
}

function atlas(material, x, y, z, w, h, facing, rect, size) {
  const p = decal(material, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = [u / size, (v + rh) / size, (u + rw) / size, (v + rh) / size,
    (u + rw) / size, v / size, u / size, v / size];
  return p;
}

function signArt() {
  const panel = (y, bg, name, sub, icon) => `<g transform="translate(0 ${y})"><rect x="4" y="4" width="504" height="120" rx="10" fill="${bg}"/><rect x="10" y="10" width="492" height="108" rx="7" fill="none" stroke="#f4e8c7" stroke-width="4"/>${icon}<text x="315" y="68" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="53" fill="#fff4da">${name}</text><text x="315" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#f2dfa0">${sub}</text></g>`;
  const eventIcon = '<path d="M38 79V52l31-23 31 23v27H84V61H54v18zM32 81h74" fill="none" stroke="#f2dfa0" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M44 84h51v15H44zM51 98v11m36-11v11" stroke="#fff4da" stroke-width="6" fill="none"/>';
  const furnitureIcon = '<path d="M39 48q0-13 13-13h28q13 0 13 13v13h9v29H31V61h8zM40 89v17m52-17v17M45 60h42" fill="none" stroke="#f2dfa0" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/><path d="M99 42v39m-9-29h18m-9 0 12 27H88" fill="none" stroke="#fff4da" stroke-width="5"/>';
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${panel(0, '#356b58', '행사용품 대여점', '의자 · 천막 · 음향기기', eventIcon)}${panel(128, '#3f6374', '중고가구점', '좋은 가구, 다시 쓰는 기쁨', furnitureIcon)}${panel(256, '#a94f36', '행사용품 대여점', '행사 준비를 편하게', eventIcon)}${panel(384, '#425b73', '중고가구점', '튼튼한 가구를 알뜰하게', furnitureIcon)}</svg>`, 512, 512);
}

function labelArt() {
  const cell = (x, y, bg, title, sub, color = '#fff5dd') => `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="122" height="122" rx="10" fill="${bg}"/><rect x="7" y="7" width="114" height="114" rx="7" fill="none" stroke="#e7d5aa" stroke-width="3"/><text x="64" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="30" fill="${color}">${title}</text><text x="64" y="91" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${color}">${sub}</text></g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${cell(0, 0, '#e9e5d5', '12-8', '우리 동네', '#385a63')}${cell(128, 0, '#fff3d8', '영업중', '09–19시', '#98563d')}${cell(0, 128, '#436e60', '반납', '대여 물품', '#fff3d8')}${cell(128, 128, '#526c78', '쇼룸', '진열 중', '#fff3d8')}</svg>`, 256, 256);
}

function windowFront(m, x, y, z, w, h, kind, index, upper = false) {
  const t = .065, glassZ = z + .102;
  box(m.glass, x, y, glassZ, w - 2 * t, h - 2 * t, .018);
  for (const s of [-1, 1]) {
    box(m.trim, x + s * (w / 2 - t / 2), y, z + .145, t, h, .075);
    box(m.trim, x, y + s * (h / 2 - t / 2), z + .145, w, t, .075);
  }
  box(m.trim, x, y, z + .166, .035, h - 2 * t, .026);
  box(m.trim, x, y - .025, z + .166, w - 2 * t, .035, .026);
  box(m.sill, x, y - h / 2 - .045, z + .07, w + .16, .075, .19);
  if (upper) {
    box(m.fabric, x, y + .18, z + .115, w - .20, .23, .025);
    for (const s of [-1, 1]) box(m.trim, x + s * (w / 2 - .11), y - .02, z + .118, .035, .34, .025);
    box(m.sill, x, y - h / 2 - .12, z + .12, w * .72, .055, .24);
    for (let i = 0; i < 3; i++) box(i % 2 ? m.leaf : m.goods3, x - w * .22 + i * w * .22, y - h / 2 - .055, z + .16, .10, .08, .07);
  } else {
    // Small stock sits inside the deep frame; the original mint glass remains a
    // single flat pane behind it rather than becoming a noisy display texture.
    const shelfY = y - .13;
    box(m.wood, x, shelfY, z + .105, w - .20, .035, .16);
    if (kind === 'event') {
      box(m.goods1, x - .28, y + .02, z + .075, .27, .35, .035);
      box(m.goods3, x - .28, y + .035, z + .097, .12, .17, .012);
      box(m.goods2, x + .20, y - .04, z + .074, .31, .20, .035);
      box(m.goods1, x + .20, y + .095, z + .078, .29, .08, .035);
      for (const s of [-1, 1]) box(m.brass, x + .08 + s * .12, y - .19, z + .076, .025, .21, .035);
      box(m.fabric, x + .20, y + .22, z + .075, .25, .07, .035);
    } else {
      box(m.goods2, x - .22, y - .05, z + .074, .43, .24, .08);
      box(m.goods1, x - .22, y + .13, z + .074, .44, .18, .08);
      box(m.fabric, x - .22, y + .115, z + .122, .30, .12, .018);
      box(m.goods3, x + .30, y - .02, z + .075, .20, .24, .045);
      box(m.brass, x + .30, y + .18, z + .075, .20, .06, .045);
      for (const s of [-1, 1]) box(m.wood, x - .36 + s * .13, y - .25, z + .09, .035, .16, .06);
    }
  }
}

function windowSide(m, x, y, z, w, h, kind, index) {
  const t = .06;
  box(m.glass, x + .102, y, z, .018, h - 2 * t, w - 2 * t);
  for (const s of [-1, 1]) {
    box(m.trim, x + .145, y, z + s * (w / 2 - t / 2), .075, h, t);
    box(m.trim, x + .145, y + s * (h / 2 - t / 2), z, .075, t, w);
  }
  box(m.trim, x + .166, y, z, .026, h - 2 * t, .035);
  box(m.sill, x + .07, y - h / 2 - .045, z, .19, .075, w + .16);
  box(m.wood, x + .11, y - .12, z, .16, .035, w - .20);
  if (kind === 'event') {
    for (let i = 0; i < 2; i++) box(i ? m.goods3 : m.goods1, x + .095, y + .05, z + (i ? .17 : -.17), .05, .27, .17);
  } else {
    box(m.goods2, x + .10, y - .04, z, .055, .23, .35);
    box(m.fabric, x + .13, y + .08, z, .025, .12, .24);
  }
}

function frontDoor(m, row, front, canopyY, isB) {
  const { x, z } = row.entrance, h = isB ? 1.88 : 1.82, bottom = .17, top = bottom + h;
  const depth = z - front;
  for (const s of [-1, 1]) {
    box(m.wall, x + s * .535, bottom + (top - bottom) / 2, front + depth / 2, .10, top - bottom, depth);
    box(m.trim, x + s * .535, bottom + (top - bottom) / 2, z + .022, .085, top - bottom + .08, .09);
  }
  box(m.trim, x, top + .035, (front + z) / 2, 1.15, .09, depth + .08);
  box(m.trim, x, top + .035, z + .02, 1.15, .09, .09);
  box(m.door, x, bottom + h / 2, z - .03, .86, h, .06);
  for (const dx of [-.25, -.09, .08]) box(m.fabric, x + dx, bottom + h / 2, z + .006, .018, h - .16, .018);
  box(m.glass, x - .18, top - .31, z + .008, .17, .25, .014);
  box(m.brass, x + .24, .92, z + .014, .035, .19, .025);
  box(m.dark, x + .24, 1.02, z + .034, .10, .025, .05);
  const zMax = row.d / 2 - .04, available = Math.max(.06, zMax - z);
  const d0 = Math.min(.34, 2 * available), d1 = Math.min(.24, d0 - .025);
  box(m.sill, x, .047, zMax - d0 / 2, 1.14, .094, d0);
  box(m.trim, x, .142, zMax - d1 / 2, 1.03, .096, d1);
  box(m.dark, x, .196, zMax - d1 / 2, .72, .012, d1 * .67);
  const lampX = x + .72, lampZ = front + .12;
  box(m.steel, lampX, 1.77, lampZ, .10, .14, .12);
  box(m.lamp, lampX, 1.77, lampZ + .07, .105, .12, .055);
  box(m.steel, lampX, 1.86, lampZ - .01, .16, .035, .14);
  const tagX = x - .70;
  box(m.labelBase, tagX, 1.69, front + .105, .34, .19, .045);
  atlas(m.labels, tagX, 1.69, front + .132, .30, .15, '+z', [128, 0, 128, 128], 256);
  box(m.labelBase, x + .66, 1.40, front + .105, .30, .17, .045);
  atlas(m.labels, x + .66, 1.40, front + .132, .26, .13, '+z', [0, 128, 128, 128], 256);
  // A short sign support meets the full-width canopy from below.
  box(m.steel, x - .62, canopyY - .05, front + .11, .035, .12, .07);
}

function rearDoor(m, x, back, depthMargin) {
  const opening = .91, h = 1.83, z = back;
  box(m.door, x, .17 + h / 2, z - .07, .69, h, .06);
  for (const s of [-1, 1]) box(m.trim, x + s * (opening / 2), 1.04, z - .095, .075, 1.98, .10);
  box(m.trim, x, 2.055, z - .095, opening, .08, .10);
  for (const dx of [-.21, 0, .21]) box(m.fabric, x + dx, 1.07, z - .108, .018, 1.53, .018);
  box(m.brass, x + .22, .96, z - .135, .03, .18, .03);
  const stepD = Math.min(.16, Math.max(.07, depthMargin - .02));
  box(m.sill, x, .05, z - stepD / 2, 1.02, .10, stepD);
  box(m.trim, x, .126, z - stepD / 2, .92, .06, stepD * .72);
  box(m.steel, x, 2.16, z - .095, .25, .09, .12);
  box(m.lamp, x, 2.16, z - .16, .17, .045, .02);
}

function hipRoof(m, W, D, H) {
  const e = 2.64, ridgeZ = -.04, ridgeHalf = W * .23;
  const xl = -W / 2, xr = W / 2, zb = -D / 2, zf = D / 2;
  face(m.roof, [[xl, e, zf], [xr, e, zf], [ridgeHalf, H, ridgeZ], [-ridgeHalf, H, ridgeZ]], [0, 1, 1]);
  face(m.roof, [[xr, e, zb], [xl, e, zb], [-ridgeHalf, H, ridgeZ], [ridgeHalf, H, ridgeZ]], [0, 1, -1]);
  face(m.roof, [[xl, e, zb], [xl, e, zf], [-ridgeHalf, H, ridgeZ]], [-1, 1, 0]);
  face(m.roof, [[xr, e, zf], [xr, e, zb], [ridgeHalf, H, ridgeZ]], [1, 1, 0]);
  for (const z of [zb + .045, zf - .045]) box(m.roofEdge, 0, e, z, W, .12, .09);
  for (const x of [xl + .045, xr - .045]) box(m.roofEdge, x, e, 0, .09, .12, D - .09);
}

function rooftopGable(m, row) {
  const cx = -.38, cz = -.55, rw = 2.48, rd = 2.12, base = 4.30, eave = 4.98, peak = row.h;
  box(m.sill, cx, base + .045, cz, rw + .12, .09, rd + .12);
  box(m.wall, cx, (base + eave) / 2, cz, rw, eave - base, rd);
  const x0 = cx - rw / 2, x1 = cx + rw / 2, z0 = cz - rd / 2, z1 = cz + rd / 2;
  face(m.wall, [[x0, eave, z0], [x0, eave, z1], [x0, peak, cz]], [-1, 0, 0]);
  face(m.wall, [[x1, eave, z1], [x1, eave, z0], [x1, peak, cz]], [1, 0, 0]);
  face(m.roof, [[x0 - .035, eave, z1 + .04], [x1 + .035, eave, z1 + .04], [x1 + .035, peak, cz], [x0 - .035, peak, cz]], [0, 1, 1]);
  face(m.roof, [[x1 + .035, eave, z0 - .04], [x0 - .035, eave, z0 - .04], [x0 - .035, peak, cz], [x1 + .035, peak, cz]], [0, 1, -1]);
  box(m.roofEdge, cx, eave, z1 + .035, rw + .09, .08, .08);
  box(m.roofEdge, cx, eave, z0 - .035, rw + .09, .08, .08);
  cylinder(m.roofEdge, cx, peak - .025, cz, .025, rw + .04, { axis: 'x', seg: 8, res: 8 });
  // A small louvred access panel makes the raised room read as a usable rooftop block.
  const hatchZ = z1 + .016;
  box(m.door, cx, 4.64, hatchZ, .52, .42, .025);
  for (let i = 0; i < 4; i++) box(m.trim, cx, 4.51 + i * .07, hatchZ + .018, .39, .025, .015);
  box(m.brass, cx + .19, 4.61, hatchZ + .03, .025, .10, .02);
}

function awning(m, row, B, body, canopyY) {
  const W = row.w, D = row.d, width = W - .18, depth = B ? 1.24 : .64;
  const frontEdge = D / 2 - .08, z = frontEdge - depth / 2;
  const material = B ? m.awningB : m.awningA;
  box(material, 0, canopyY, z, width, .16, depth);
  if (B) {
    const postZ = frontEdge - .14;
    for (const x of [-width / 2 + .11, width / 2 - .11]) {
      box(m.post, x, (canopyY - .08) / 2, postZ, .11, canopyY - .08, .11);
      box(m.trim, x, .12, postZ, .17, .08, .17);
      box(m.post, x, canopyY - .16, postZ, .17, .09, .17);
    }
    // The original B canopy turns the right corner and keeps a full slab on posts.
    const bodyRight = body.cx + body.w / 2, outerX = W / 2 - .09, innerX = bodyRight - .08;
    const sideW = outerX - innerX, sideD = body.d * .55;
    const sideZ = body.front - sideD / 2 + .12;
    box(material, (outerX + innerX) / 2, canopyY, sideZ, sideW, .16, sideD);
    const rearPostZ = sideZ - sideD / 2 + .10;
    box(m.post, outerX - .055, (canopyY - .08) / 2, rearPostZ, .11, canopyY - .08, .11);
    box(m.trim, outerX - .055, .12, rearPostZ, .17, .08, .17);
    for (let i = 0; i < 9; i += 2) {
      const x = -width / 2 + (i + .5) * width / 9;
      box(m.trim, x, canopyY - .087, frontEdge - .015, width / 18, .055, .018);
    }
  } else {
    for (let i = 0; i < 9; i += 2) {
      const x = -width / 2 + (i + .5) * width / 9;
      box(m.trim, x, canopyY - .087, frontEdge - .015, width / 18, .055, .018);
    }
  }
  return { frontEdge, z, width, depth };
}

function shopSign(m, row, kind, B, front, can) {
  const y = B ? 2.59 : 2.58, h = B ? .50 : .54, w = B ? 2.12 : 2.06;
  const z = front + .13;
  const baseMat = B ? m.signBaseB : m.signBaseA;
  box(baseMat, 0, y, z, w, h, .10);
  const rowY = B ? (kind === 'event' ? 256 : 384) : (kind === 'event' ? 0 : 128);
  atlas(m.sign, 0, y, z + .052, w - .07, h - .06, '+z', [0, rowY, 512, 128], 512);
  for (const x of [-.72, .72]) box(m.steel, x, y - h / 2 - .035, front + .10, .035, .10, .06);
  const supportBottom = can ? (B ? 2.30 : 2.25) : 2.20;
  const gap = Math.max(.02, y - h / 2 - supportBottom);
  if (gap > .02) for (const x of [-.72, .72]) box(m.steel, x, supportBottom + gap / 2, front + .10, .035, gap, .06);
}

function plant(m, x, z, scale = 1) {
  cylinder(m.pot, x, .15 * scale, z, .15 * scale, .30 * scale, { seg: 8, res: 4 });
  cylinder(m.trim, x, .30 * scale, z, .16 * scale, .035 * scale, { seg: 8, res: 4 });
  cylinder(m.soil, x, .32 * scale, z, .125 * scale, .014 * scale, { seg: 8, res: 4 });
  box(m.wood, x, .48 * scale, z, .035 * scale, .31 * scale, .035 * scale);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .3, lx = x + Math.cos(a) * .11 * scale, lz = z + Math.sin(a) * .07 * scale;
    box(i % 2 ? m.leaf : m.goods3, lx, .54 * scale + (i % 2) * .06 * scale, lz, .19 * scale, .13 * scale, .10 * scale);
  }
}

function bench(m, x, z) {
  for (const s of [-1, 1]) {
    box(m.steel, x + s * .32, .22, z, .05, .42, .28);
    box(m.steel, x + s * .32, .56, z - .11, .045, .35, .045);
  }
  for (let i = -1; i <= 1; i++) box(m.wood, x, .43, z + i * .085, .82, .06, .085);
  for (const y of [.60, .73]) box(m.wood, x, y, z - .11, .82, .08, .04);
}

function streetFurniture(m, row, body) {
  const frontZ = row.d / 2 - .04, propZ = frontZ - .18;
  const crateX = -row.w * .36;
  box(m.crate, crateX, .23, propZ, .48, .42, .34);
  for (const y of [.11, .23, .35]) box(m.wood, crateX, y, propZ + .176, .42, .024, .02);
  for (const x of [crateX - .15, crateX, crateX + .15]) box(m.wood, x, .23, propZ + .19, .025, .33, .025);
  const cartLabelX = crateX, labelZ = propZ + .195;
  box(m.labelBase, cartLabelX, .23, labelZ, .28, .16, .035);
  atlas(m.labels, cartLabelX, .23, labelZ + .019, .24, .12, '+z', [0, 128, 128, 128], 256);

  const binX = row.entrance.x + .82;
  box(m.bin, binX, .22, propZ, .28, .42, .27);
  box(m.dark, binX, .445, propZ, .30, .035, .29);
  box(m.trim, binX, .27, propZ + .141, .12, .07, .012);
  const plantX = row.w * .405;
  plant(m, plantX, frontZ - .40, .92);
  bench(m, row.w * .32, body.front - .40);
}

function utilities(m, row, body, B) {
  const top = B ? 4.16 : 2.60, back = body.back;
  // Downpipes sit on the rear wall and run from the eaves to the footing.
  for (const s of [-1, 1]) {
    const x = body.cx + s * (body.w / 2 - .11), z = back - .065;
    cylinder(m.steel, x, top / 2, z, .032, top, { seg: 8, res: .5 });
    for (const y of [.38, 1.38, top - .20]) box(m.trim, x, y, z + .03, .085, .035, .045);
  }
  // Wall-mounted condenser with a visible fan and two brackets, on the left side.
  const x = body.cx - body.w / 2 - .09, sideX = body.cx - body.w / 2;
  const y = B ? 2.45 : 1.70, z = body.cz + .42;
  for (const dz of [-.22, .22]) box(m.steel, sideX - .035, y - .22, z + dz, .13, .045, .07);
  box(m.trim, x, y, z, .24, .48, .68);
  box(m.steel, x - .11, y, z, .025, .38, .58);
  cylinder(m.dark, x - .131, y, z - .12, .15, .02, { axis: 'x', seg: 10, res: 4 });
  cylinder(m.steel, x - .146, y, z - .12, .055, .014, { axis: 'x', seg: 8, res: 4 });
  for (let i = 0; i < 5; i++) box(m.steel, x - .125, y - .14 + i * .07, z + .22, .018, .02, .34);
  box(m.steel, x, y - .28, z + .31, .055, .39, .035);

  if (B) {
    // Low, wide rooftop exhaust equipment stays below the parapet cap.
    const vx = row.w * .29, vz = -row.d * .25;
    box(m.steel, vx, 4.39, vz, .72, .14, .47);
    box(m.roofEdge, vx, 4.475, vz, .78, .035, .52);
    for (let i = -2; i <= 2; i++) box(m.dark, vx + i * .115, 4.40, vz + .242, .025, .08, .018);
  } else {
    const rx = .88, rz = -.68;
    const roofY = 2.64 + (row.h - 2.64) * (1 - Math.max(Math.abs(rx) / (row.w / 2), Math.abs(rz) / (row.d / 2)));
    box(m.roofEdge, rx, roofY + .025, rz, .40, .05, .34);
    box(m.steel, rx, roofY + .09, rz, .33, .08, .27);
    box(m.roofEdge, rx, roofY + .14, rz, .37, .02, .31);
    for (let i = -1; i <= 1; i++) box(m.dark, rx + i * .09, roofY + .108, rz, .025, .012, .24);
  }
}

export async function makeTownShop(row, kind) {
  const B = row.h > 4;
  const W = row.w, D = row.d, H = row.h, entrance = row.entrance;
  const bodyW = W - .55;
  const front = entrance.z - (B ? .46 : .22);
  const back = -D / 2 + .18;
  const bodyD = front - back, bodyZ = (front + back) / 2;
  const body = { cx: 0, cz: bodyZ, w: bodyW, d: bodyD, front, back, left: -bodyW / 2, right: bodyW / 2 };
  const materials = [], textures = [], m = {};
  const add = (key, name, color, extra = {}) => { m[key] = materials.length; materials.push({ name, color: rgba(color), ...extra }); };
  textures.push(await signArt(), await labelArt(), await roofTexture([67, 85, 91], { rows: 8, seed: 271, size: 256 }));
  const wallColor = kind === 'event'
    ? (B ? [234, 222, 193] : [241, 230, 202])
    : (B ? [231, 222, 203] : [243, 231, 207]);
  const awningA = kind === 'event' ? [142, 166, 96] : [132, 158, 103];
  const awningB = kind === 'event' ? [194, 109, 78] : [188, 112, 83];
  add('wall', 'Warm pale shop plaster', wallColor);
  add('trim', 'Cream painted window frames', [246, 239, 219]);
  add('sill', 'Warm stone sills and thresholds', [205, 192, 160]);
  m.roof = materials.length; materials.push({ name: 'Original dark slate roof', texture: 2 });
  add('roofEdge', 'Slate fascia and cap', [62, 78, 84]);
  add('awningA', 'Original olive green canopy', awningA);
  add('awningB', 'Original terracotta canopy', awningB);
  add('post', 'Warm timber canopy posts', [151, 112, 72]);
  add('door', 'Dark saturated shop doors', kind === 'furniture' && B ? [43, 67, 89] : [42, 86, 76]);
  add('brass', 'Warm brass fittings', [192, 153, 82]);
  add('glass', 'Clean flat jade shop glazing', [119, 183, 170]);
  add('dark', 'Deep recesses and floor mat', [67, 76, 70]);
  add('steel', 'Painted steel and condenser parts', [108, 119, 119]);
  add('wood', 'Oak display shelves and rails', [185, 147, 101]);
  add('crate', 'Neighbourhood return crate', kind === 'event' ? [150, 103, 72] : [130, 90, 67]);
  add('goods1', kind === 'event' ? 'Rental coral equipment' : 'Furniture sage upholstery', kind === 'event' ? [198, 105, 77] : [117, 157, 133]);
  add('goods2', kind === 'event' ? 'Rental blue equipment' : 'Furniture warm oak', kind === 'event' ? [82, 127, 151] : [187, 143, 92]);
  add('goods3', kind === 'event' ? 'Rental canvas and supplies' : 'Furniture cushion and decor', kind === 'event' ? [225, 191, 121] : [200, 145, 128]);
  add('fabric', 'Soft fabric and door accents', kind === 'event' ? [233, 217, 166] : [218, 190, 169]);
  add('bin', 'Recycling and shop bins', [91, 128, 119]);
  add('pot', 'Terracotta planter', [181, 112, 83]);
  add('leaf', 'Garden leaves', [105, 150, 92]);
  add('soil', 'Potting soil', WOODS.walnut.base.map(v => v * .58));
  m.sign = materials.length; materials.push({ name: 'Korean shop sign atlas', texture: 0 });
  m.labels = materials.length; materials.push({ name: 'Neighbourhood number and notice plates', texture: 1 });
  add('labelBase', 'Ivory plate enamel', [241, 231, 205]);
  add('signBaseA', 'Forest green A sign casing', kind === 'event' ? [53, 102, 77] : [57, 91, 100]);
  add('signBaseB', 'Blue green B sign casing', kind === 'event' ? [62, 93, 89] : [63, 81, 105]);
  add('lamp', 'Warm entry lantern', [241, 207, 126]);

  // Foundation and shell: openings are cut out of the wall geometry, not painted on.
  box(m.sill, body.cx, .09, body.cz, body.w + .15, .18, body.d + .15);
  const shellTop = B ? 4.20 : 2.64, sillY = 1.25;
  const frontWindows = [body.cx - body.w * .30, body.cx + body.w * .30].map((x, i) => ({ x, w: body.w * .25, y: sillY, h: 1.05, index: i }));
  const openings = frontWindows.map(v => ({ lo: v.x - v.w / 2, hi: v.x + v.w / 2, y0: v.y - v.h / 2, y1: v.y + v.h / 2 }));
  const doorTop = B ? 2.12 : 2.06;
  openings.push({ lo: entrance.x - .54, hi: entrance.x + .54, y0: .17, y1: doorTop + .10 });
  const upperWindows = B ? [-.30, 0, .30].map((v, i) => ({ x: body.cx + body.w * v, w: body.w * .17, y: 3.36, h: .78, index: i })) : [];
  for (const v of upperWindows) openings.push({ lo: v.x - v.w / 2, hi: v.x + v.w / 2, y0: v.y - v.h / 2, y1: v.y + v.h / 2 });
  wallWithOpenings(m, 'z', body.front, body.left, body.right, .18, shellTop, openings);
  const sideCenters = [body.cz - body.d * .24, body.cz + body.d * .20], sideW = .78, sideH = .94, sideY = 1.23;
  const sideHoles = sideCenters.map(z => ({ lo: z - sideW / 2, hi: z + sideW / 2, y0: sideY - sideH / 2, y1: sideY + sideH / 2 }));
  wallWithOpenings(m, 'x', body.right, body.back, body.front, .18, shellTop, sideHoles);
  wallWithOpenings(m, 'x', body.left, body.back, body.front, .18, shellTop, []);
  const rearX = body.cx + body.w * .25;
  wallWithOpenings(m, 'z', body.back, body.left, body.right, .18, shellTop,
    [{ lo: rearX - .46, hi: rearX + .46, y0: .17, y1: 2.08 }]);

  if (B) {
    // Dark roof deck with the source's narrow cream parapet.
    box(m.roof, 0, 4.24, 0, W, .12, D);
    const t = .11;
    for (const s of [-1, 1]) {
      box(m.wall, s * (W / 2 - t / 2), 4.425, 0, t, .25, D - .08);
      box(m.wall, 0, 4.425, s * (D / 2 - t / 2), W, .25, t);
      box(m.trim, s * (W / 2 - t / 2), 4.555, 0, t, .04, D - .08);
      box(m.trim, 0, 4.555, s * (D / 2 - t / 2), W, .04, t);
    }
    rooftopGable(m, row);
  } else hipRoof(m, W, D, H);

  for (const win of frontWindows) windowFront(m, win.x, win.y, body.front, win.w, win.h, kind, win.index);
  for (const win of upperWindows) windowFront(m, win.x, win.y, body.front, win.w, win.h, kind, win.index, true);
  sideCenters.forEach((z, i) => windowSide(m, body.right, sideY, z, sideW, sideH, kind, i));

  const canopyY = B ? 2.22 : 2.17;
  const can = awning(m, row, B, body, canopyY);
  frontDoor(m, row, body.front, canopyY, B);
  rearDoor(m, rearX, body.back, D / 2 - Math.abs(body.back));
  shopSign(m, row, kind, B, body.front, can);
  utilities(m, row, body, B);
  streetFurniture(m, row, body);

  if (!B) {
    const ventX = -.80, ventZ = -.40;
    const roofY = 2.64 + (H - 2.64) * (1 - Math.max(Math.abs(ventX) / (W / 2), Math.abs(ventZ) / (D / 2)));
    cylinder(m.roofEdge, ventX, roofY + .075, ventZ, .055, .15, { seg: 8, res: 4 });
    cylinder(m.steel, ventX, roofY + .17, ventZ, .10, .03, { seg: 8, res: 4 });
  }

  return { materials, textures, bake: { strength: .15 } };
}
