import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, woodTexture, drawing } from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => {
  const s = v * k / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const hex = c => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;

function signArt(title, subtitle, colors) {
  const [board, ink, edge, paper] = colors.map(hex);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${paper}"/>
    <rect x="3" y="3" width="506" height="122" rx="8" fill="${board}"/>
    <rect x="9" y="9" width="494" height="110" rx="5" fill="none" stroke="${edge}" stroke-width="4"/>
    <text x="256" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="43" fill="${ink}">${title}</text>
    <text x="256" y="101" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${paper}">${subtitle}</text>
    <rect x="4" y="132" width="247" height="119" rx="7" fill="${board}"/>
    <rect x="261" y="132" width="247" height="119" rx="7" fill="${edge}"/>
    <text x="128" y="183" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="32" fill="${ink}">12-3</text>
    <text x="128" y="220" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="${paper}">객실 · 예약</text>
    <text x="384" y="183" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="${ink}">영업중</text>
    <text x="384" y="220" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${paper}">어서 오세요</text>
  </svg>`;
}

function splitWall(axis, fixed, a0, a1, y0, y1, thickness, openings, material) {
  const cutsA = [a0, a1], cutsY = [y0, y1];
  for (const o of openings) {
    cutsA.push(Math.max(a0, o.a - o.w / 2), Math.min(a1, o.a + o.w / 2));
    cutsY.push(Math.max(y0, o.y0), Math.min(y1, o.y1));
  }
  const sorted = xs => [...new Set(xs.filter(Number.isFinite))];
  const A = sorted(cutsA).sort((a, b) => a - b), Y = sorted(cutsY).sort((a, b) => a - b);
  for (let i = 0; i < A.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) {
    const a = (A[i] + A[i + 1]) / 2, y = (Y[j] + Y[j + 1]) / 2;
    if (A[i + 1] - A[i] < .025 || Y[j + 1] - Y[j] < .025) continue;
    if (openings.some(o => Math.abs(a - o.a) < o.w / 2 - .001 && y > o.y0 + .001 && y < o.y1 - .001)) continue;
    if (axis === 'z') box(material, (A[i] + A[i + 1]) / 2, y, fixed, A[i + 1] - A[i], Y[j + 1] - Y[j], thickness);
    else box(material, fixed, y, (A[i] + A[i + 1]) / 2, thickness, Y[j + 1] - Y[j], A[i + 1] - A[i]);
  }
}

export default async function makeC17(row) {
  const isB = /-b-v1$/.test(row.short || row.id);
  const traditional = /c17-11/.test(row.short || row.id);
  const { w, d, h } = row;
  const pal = traditional
    ? (isB
      ? { wall: [220, 232, 213], roof: [68, 88, 104], door: P.teal, awning: [161, 142, 91], trim: P.ivory, wood: 'walnut' }
      : { wall: P.cream, roof: [103, 126, 132], door: [112, 83, 61], awning: [139, 160, 111], trim: P.ivory, wood: 'walnut' })
    : (isB
      ? { wall: P.peach, roof: [74, 94, 113], door: [118, 91, 113], awning: [94, 145, 132], trim: P.ivory, wood: 'oak' }
      : { wall: P.cream, roof: [105, 128, 134], door: P.teal, awning: [143, 162, 111], trim: P.ivory, wood: 'oak' });

  const titles = traditional
    ? (isB ? ['마루 한옥 스테이', '온돌방 · 조식 안내'] : ['전통가옥 숙박동', '한옥 객실 · 예약'])
    : (isB ? ['솔바람 펜션', '산과 물이 쉬어가는 곳'] : ['동네 펜션', '편안한 객실 · 예약 안내']);
  const signColors = [pal.awning, P.cream, P.brass, pal.door];
  const textures = [
    await plasterTexture(pal.wall, { seed: traditional ? (isB ? 611 : 601) : (isB ? 411 : 401), size: 128 }),
    await woodTexture(pal.wood, { seed: traditional ? 631 : 431, size: 128, marks: false }),
    await drawing(signArt(titles[0], titles[1], signColors), 512, 256),
  ];
  const materials = [
    { name: 'smooth pastel plaster', texture: 0 },
    { name: traditional ? 'dark corrugated metal gable' : 'muted slate gable', color: rgba(pal.roof) },
    { name: traditional ? 'traditional timber' : 'warm oak', texture: 1 },
    { name: 'flat clean jade glazing', color: rgba([173, 224, 216]) },
    { name: 'warm ivory window frames', color: rgba(pal.trim) },
    { name: 'painted Korean entrance door', color: rgba(pal.door) },
    { name: 'sage full-width porch canopy', color: rgba(pal.awning) },
    { name: 'stone steps and sills', color: rgba(P.sand, .94) },
    { name: 'dark metal fittings', color: rgba([91, 105, 111]) },
    { name: 'aged brass', color: rgba(P.brass) },
    { name: 'warm entry lamps', color: rgba(P.butter) },
    { name: 'garden leaves', color: rgba(P.sage) },
    { name: 'terracotta planters', color: rgba(P.clay) },
    { name: 'Korean guest-house sign atlas', texture: 3 },
    { name: 'garden bench timber', color: rgba(P.wood || WOODS.oak.base) },
    { name: 'service blue-grey', color: rgba([133, 148, 150]) },
    { name: 'dark raised metal roof seams', color: rgba([76, 93, 100]) },
  ];
  const M = { wall: 0, roof: 1, wood: 2, glass: 3, trim: 4, door: 5, awning: 6, stone: 7, metal: 8, brass: 9, lamp: 10, leaf: 11, pot: 12, sign: 13, bench: 14, service: 15, rib: 16 };
  const B = (m, x, y, z, a, b, c) => box(m, x, y, z, a, b, c);
  const C = (m, x, y, z, r, len, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, len, { axis, seg, res: 12 });
  const orient = (face, x, y, z, width, height, depth, mat, offset = 0) => {
    if (face === '+x' || face === '-x') {
      const s = face === '+x' ? 1 : -1;
      return box(mat, x + s * offset, y, z, depth, height, width);
    }
    const s = face === '+z' ? 1 : -1;
    return box(mat, x, y, z + s * offset, width, height, depth);
  };
  const atlas = (x, y, z, width, height, rect, face = '+z') => {
    const p = decal(M.sign, x, y, z, width, height, face);
    const [u, v, rw, rh] = rect;
    p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / 256 : (u + n * rw) / 512);
    return p;
  };

  const floors = isB ? 3 : 2;
  const eave = isB ? (traditional ? 4.34 : 4.25) : (traditional ? 3.40 : 3.28);
  const wallT = .22, bodyHalfX = w / 2 - .12;
  const zBack = -d / 2 + .28, zFront = d / 2 - .30;
  const levels = isB ? (traditional ? [.82, 2.72, 3.82] : [.82, 2.66, 3.72]) : [traditional ? .88 : .84, traditional ? 2.72 : 2.68];
  const wh = isB ? (traditional ? .72 : .70) : .80;
  const frontX = [-bodyHalfX * .59, bodyHalfX * .59];
  const backX = [-bodyHalfX * .55, bodyHalfX * .55];
  const sideZ = [zBack + (zFront - zBack) * .29, zBack + (zFront - zBack) * .71];
  const opening = (a, y, width, height) => ({ a, y0: y - height / 2, y1: y + height / 2, w: width });
  const frontOpen = [], backOpen = [], sideOpen = [];
  for (let i = 0; i < floors; i++) {
    const winW = traditional ? (isB ? .82 : .79) : (isB ? .90 : .86);
    for (const x of frontX) frontOpen.push(opening(x, levels[i], winW + .20, wh + .20));
    for (const x of backX) backOpen.push(opening(x, levels[i], .83, wh + .20));
    for (const z of sideZ) sideOpen.push(opening(z, levels[i], .82, wh + .20));
  }
  const { x: ex, z: entranceZ } = row.entrance;
  // The catalog approach marker is 0.20 m beyond each centered footprint; keep the leaf at the front edge.
  const ez = Math.min(entranceZ, d / 2);
  frontOpen.push({ a: ex, w: .98, y0: .08, y1: 2.00 });

  // Compact closed walls retain the original mass; the opaque glass is layered over clean openings visually.
  const wallLeft = -bodyHalfX, wallRight = bodyHalfX;
  const doorOpening = frontOpen.find(o => Math.abs(o.a - ex) < .001 && o.y1 === 2.00);
  splitWall('z', zFront - wallT / 2, wallLeft + wallT, wallRight - wallT, 0, eave, wallT, [doorOpening], M.wall);
  B(M.wall, 0, eave / 2, zBack + wallT / 2, wallRight - wallLeft - 2 * wallT, eave, wallT);
  for (const s of [-1, 1]) {
    B(M.wall, s * (bodyHalfX - wallT / 2), eave / 2, 0, wallT, eave, zFront - zBack - 2 * wallT);
  }

  // Low foundation courses are attached to the walls, with no surrounding plaza slab.
  B(M.stone, 0, .105, zBack + wallT / 2, w - .24, .21, .15);
  B(M.stone, 0, .105, zFront - wallT / 2, w - .24, .21, .15);
  for (const s of [-1, 1]) B(M.stone, s * (bodyHalfX - wallT / 2), .105, 0, .15, .21, zFront - zBack - 2 * wallT);

  function window(face, x, y, z, width, height) {
    const normal = face === '+x' || face === '-x' ? wallT / 2 : wallT / 2;
    // The clean pane is visible in the opening; a four-piece frame keeps every front surface distinct.
    orient(face, x, y, z, width, height, .014, M.glass, normal + .005);
    for (const s of [-1, 1]) {
      orient(face, x + (face.includes('z') ? s * (width / 2 + .035) : 0), y, z + (face.includes('x') ? s * (width / 2 + .035) : 0), .05, height + .12, .07, M.trim, normal + .045);
      orient(face, x, y + s * (height / 2 + .035), z, width + .12, .05, .07, M.trim, normal + .045);
    }
    if (traditional) {
      for (const u of [-width / 4, width / 4]) orient(face, x + (face.includes('z') ? u : 0), y, z + (face.includes('x') ? u : 0), .027, height, .028, M.wood, normal + .066);
      orient(face, x, y, z, width, .026, .028, M.wood, normal + .066);
    } else {
      orient(face, x, y, z, .035, height, .027, M.trim, normal + .065);
      orient(face, x, y, z, width, .032, .027, M.trim, normal + .065);
    }
    if (face === '+z' || face === '+x') orient(face, x, y - height / 2 - .075, z, width + .22, .09, .14, M.stone, normal + .03);
  }
  for (let i = 0; i < floors; i++) {
    const winW = traditional ? (isB ? .82 : .79) : (isB ? .90 : .86);
    for (const x of frontX) window('+z', x, levels[i], zFront - wallT / 2, winW, wh);
    for (const x of backX) window('-z', x, levels[i], zBack + wallT / 2, .63, wh * .88);
    for (const s of [-1, 1]) for (const z of sideZ) window(s > 0 ? '+x' : '-x', s * (bodyHalfX - wallT / 2), levels[i], z, .65, wh * .88);
    if (i === 0 || (isB && i === floors - 1)) {
      for (const x of frontX) {
        const facing = '+z', y = levels[i] - wh / 2 - .20;
        B(M.wood, x, y, zFront + .015, .70, .10, .24);
        for (let k = -1; k <= 1; k++) B(M.leaf, x + k * .19, y + .14, zFront + .015, .12, .22, .12);
      }
    }
  }

  // Traditional rooms get subtle floor rails rather than extra massing.
  if (isB) for (let i = 1; i < floors; i++) {
    const y = (levels[i - 1] + levels[i]) / 2;
    B(M.trim, 0, y, zFront + wallT / 2 + .018, w - .82, .045, .035);
    B(M.wood, 0, y, zBack - wallT / 2 - .018, w - .82, .045, .035);
    for (const s of [-1, 1]) B(M.trim, s * (bodyHalfX + .025), y, 0, .035, .045, zFront - zBack - .62);
  }

  // Original low-pitched gable, unchanged in form; the corrugation belongs only to the traditional-roof pair.
  const slab = .08, targetRoofTop = traditional ? h - .035 : h;
  let rise = h - eave - slab / 2;
  let roofD = d - .04;
  for (let i = 0; i < 8; i++) {
    const angle = Math.atan2(rise, roofD / 2);
    roofD = d - slab * Math.sin(angle);
    rise = targetRoofTop - eave - slab * Math.cos(angle) / 2;
  }
  const angle = Math.atan2(rise, roofD / 2), run = roofD / 2;
  const roofParts = prism(M.roof, M.wall, 0, eave, 0, w, roofD, rise, { ridge: 'x', slab, uv: 1.2, res: .9 });
  // Gable triangles are zero-thickness in x; keep their bounds exact rather than using the kit's safe 1 mm padding.
  for (const [i, x] of [ -w / 2, w / 2 ].entries()) {
    roofParts[i + 2].box.min[0] = x;
    roofParts[i + 2].box.max[0] = x;
  }
  // A restrained ridge cap fits within the catalog roof height.
  B(M.roof, 0, h - .022, 0, w - .10, .044, .13);
  if (traditional) {
    const length = Math.hypot(run, rise) - .13;
    for (const s of [-1, 1]) for (let x = -w / 2 + .16; x <= w / 2 - .15; x += .32) {
      const p = box(M.roof, 0, 0, 0, .025, .014, length);
      transform(p, { rotX: s * angle * 180 / Math.PI, move: [x, eave + rise / 2 + .052 * Math.cos(angle), s * (run / 2 + .052 * Math.sin(angle))] });
      p.material = M.rib;
    }
  }
  // Continuous narrow gutters remain inside the roof eaves; the rain leaders touch the side walls.
  for (const s of [-1, 1]) {
    B(M.metal, 0, eave - .025, s * (d / 2 - .06), w - .16, .075, .075);
    for (const xSide of [-1, 1]) {
      const px = xSide * (bodyHalfX + .01), pz = s * (d / 2 - .23);
      C(M.metal, px, (eave + .12) / 2, pz, .035, eave - .12, 'y', 8);
      B(M.metal, px, .42, pz, .085, .045, .10);
    }
  }
  // Low roof exhaust touches the rear slope and stays well below the preserved ridge.
  const ventZ = -.58, ventY = eave + rise * (1 - Math.abs(ventZ) / run);
  B(M.stone, -.82, ventY + .025, ventZ, .38, .06, .31);
  C(M.metal, -.82, ventY + .12, ventZ, .075, .22, 'y', 8);
  B(M.metal, -.82, ventY + .245, ventZ, .19, .03, .19);
  for (let k = 0; k < 3; k++) B(M.service, -.82, ventY + .07 + k * .045, ventZ + .083, .12, .014, .012);

  // Front door is fixed to the catalog entrance and opens toward +z.
  const doorW = .82, doorCenterZ = ez - .075;
  B(M.trim, ex - doorW / 2 - .075, 1.04, ez - .12, .07, 1.96, .10);
  B(M.trim, ex + doorW / 2 + .075, 1.04, ez - .12, .07, 1.96, .10);
  B(M.trim, ex, 2.015, ez - .12, doorW + .22, .075, .10);
  B(M.door, ex, 1.04, doorCenterZ, doorW, 1.82, .055);
  B(M.glass, ex, 1.48, ez - .036, .56, .58, .012);
  for (const x of [ex - .30, ex + .30]) B(M.trim, x, 1.48, ez - .025, .035, .62, .022);
  B(M.trim, ex, 1.18, ez - .025, .62, .035, .022);
  B(M.trim, ex, 1.79, ez - .025, .62, .035, .022);
  B(M.wood, ex, .53, ez - .026, .63, .58, .025);
  B(M.brass, ex + .265, 1.03, ez - .024, .035, .16, .026);
  B(M.brass, ex + .265, 1.13, ez - .026, .075, .035, .03);
  B(M.stone, ex, .10, ez - .29, 1.27, .20, .48);
  B(M.stone, ex, .055, ez - .55, 1.45, .11, .30);

  // Full-width supported porch canopy, striped fascia, Korean sign and visitor details.
  const canopyW = w * (isB ? .82 : .79), canopyZ = ez - .50, canopyY = 2.15;
  B(M.awning, ex, canopyY, canopyZ, canopyW, .14, .96);
  B(M.trim, ex, canopyY - .092, ez - .028, canopyW, .055, .055);
  for (let i = 0; i < 11; i++) {
    const x = ex - canopyW / 2 + canopyW * (i + .5) / 11;
    B(i % 2 ? M.trim : M.awning, x, canopyY + .077, canopyZ, canopyW / 11 - .018, .014, .90);
  }
  for (const x of [ex - canopyW / 2 + .12, ex + canopyW / 2 - .12]) {
    B(M.wood, x, 1.095, ez - .13, .09, 2.11, .09);
    B(M.stone, x, .055, ez - .13, .20, .11, .20);
    B(M.wood, x, 1.92, ez - .30, .055, .055, .36);
  }
  const signW = Math.min(isB ? 2.48 : 2.34, w * .44), signY = 2.47, signZ = zFront + wallT / 2 + .05;
  B(M.wood, ex, signY, signZ, signW + .12, .52, .10);
  atlas(ex, signY, signZ + .054, signW, .40, [0, 0, 512, 128]);
  for (const x of [ex - signW * .37, ex + signW * .37]) B(M.metal, x, 2.22, signZ - .02, .045, .18, .11);

  // Number plate, warm wall lamp, doorbell and a small reservation notice.
  const faceZ = zFront + wallT / 2 + .035;
  B(M.wood, ex + .69, 1.90, faceZ, .33, .31, .065);
  atlas(ex + .69, 1.90, faceZ + .036, .29, .27, [4, 132, 247, 119]);
  B(M.metal, ex - .70, 1.92, faceZ, .22, .32, .08);
  B(M.lamp, ex - .70, 1.94, faceZ + .052, .12, .19, .025);
  B(M.metal, ex + .59, .97, ez - .03, .12, .19, .035);
  B(M.lamp, ex + .59, .98, ez - .012, .07, .10, .012);

  // A welcoming bench, planted pots, and tidy recycling bins fill the remaining front setback.
  const benchX = ex - w * .30, benchZ = ez - .52;
  for (const x of [benchX - .43, benchX + .43]) {
    B(M.metal, x, .25, benchZ, .055, .42, .27);
    B(M.metal, x, .63, benchZ - .10, .04, .62, .04);
  }
  for (const z of [benchZ - .08, benchZ + .02, benchZ + .12]) B(M.bench, benchX, .47, z, .98, .055, .07);
  for (const z of [benchZ - .12, benchZ + .10]) B(M.bench, benchX, .76, z, .98, .09, .045);
  function plant(x, z, tall = false) {
    C(M.pot, x, .15, z, .16, .30, 'y', 8);
    C(M.trim, x, .325, z, .17, .045, 'y', 8);
    B(M.metal, x, .35, z, .25, .025, .25);
    for (const [dx, dy, dz] of [[0, .53, 0], [-.11, .47, .035], [.11, .48, -.03]]) {
      if (tall) B(M.wood, x + dx, .62, z + dz, .035, .55, .035);
      B(M.leaf, x + dx, dy + (tall ? .22 : 0), z + dz, .22, .28, .20);
    }
  }
  plant(ex + w * .34, ez - .42, isB);
  plant(ex - w * .37, ez - .43);
  for (let i = 0; i < 2; i++) {
    const x = ex + w * .31 + i * .34, z = ez - .86;
    B(i ? M.awning : M.service, x, .24, z, .30, .46, .30);
    B(M.metal, x, .49, z, .32, .045, .32);
    B(M.trim, x, .28, z + .156, .13, .08, .012);
  }

  // Side-mounted condenser on brackets, with fan grille and connected drain.
  const acX = bodyHalfX - wallT / 2, acY = 1.46, acZ = 0;
  for (const z of [acZ - .27, acZ + .27]) B(M.metal, acX + .015, 1.13, z, .20, .06, .055);
  B(M.service, acX + .055, acY, acZ, .13, .52, .62);
  C(M.metal, acX + .13, acY, acZ - .10, .12, .018, 'x', 10);
  C(M.trim, acX + .145, acY, acZ - .10, .078, .012, 'x', 8);
  for (let i = 0; i < 4; i++) B(M.metal, acX + .15, acY - .15 + i * .10, acZ + .19, .025, .018, .22);
  C(M.service, acX + .08, .61, acZ + .30, .018, 1.18, 'y', 6);

  // Fine louver, mail slot and traditional shoe shelf are attached to the rear service wall.
  if (traditional) {
    B(M.wood, ex + .90, .34, ez - .33, .48, .48, .34);
    B(M.trim, ex + .90, .58, ez - .33, .50, .045, .36);
    for (let i = 0; i < 3; i++) B(M.wood, ex + .90, .23 + i * .10, ez - .156, .38, .018, .012);
  }

  return { materials, textures, bake: { strength: .15 } };
}
