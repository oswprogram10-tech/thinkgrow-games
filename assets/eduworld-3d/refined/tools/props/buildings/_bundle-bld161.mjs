// Shared freight-terminal refinement for the shallow-gable A and barrel-roof B.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, brickTexture, drawing,
} from '../../style.mjs';

const rgba = (color, scale = 1) => [...color.map((v) => (v * scale) / 255), 1];
const linearRgba = (color) => [...color.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const css = (color) => `rgb(${color.join(',')})`;
const FONT = 'WenQuanYi Zen Hei';

function facePart(material, points, normal, uvPoints) {
  let pts = points, uvsIn = uvPoints;
  const a = pts[1].map((v, k) => v - pts[0][k]);
  const b = pts[2].map((v, k) => v - pts[0][k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (cross[0] * normal[0] + cross[1] * normal[1] + cross[2] * normal[2] < 0) {
    pts = [...pts].reverse();
    if (uvsIn) uvsIn = [...uvsIn].reverse();
  }
  const positions = pts.flat();
  const normals = pts.flatMap(() => normal);
  const uvs = uvsIn ? uvsIn.flat() : pts.map((p) => [p[0], p[2]]).flat();
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function quad(material, points, normal, uvPoints) {
  let pts = points, uvs = uvPoints;
  const a = pts[1].map((v, k) => v - pts[0][k]);
  const b = pts[2].map((v, k) => v - pts[0][k]);
  const cross = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (cross[0] * normal[0] + cross[1] * normal[1] + cross[2] * normal[2] < 0) {
    pts = [...pts].reverse();
    if (uvs) uvs = [...uvs].reverse();
  }
  const positions = pts.flat(), normals = pts.flatMap(() => normal);
  const texcoords = uvs ? uvs.flat() : pts.map((p) => [p[0], p[2]]).flat();
  const part = { material, positions, normals, uvs: texcoords, indices: [0, 1, 2, 0, 2, 3] };
  const min = [0, 1, 2].map((k) => Math.min(...pts.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...pts.map((p) => p[k])));
  part.box = { min, max };
  allParts().push(part);
  return part;
}

function roofGable(material, width, backZ, frontZ, ridgeZ, eaveY, peakY, thickness) {
  const x0 = -width / 2, x1 = width / 2;
  const backRun = ridgeZ - backZ, frontRun = frontZ - ridgeZ;
  const yAt = (z) => z <= ridgeZ
    ? eaveY + ((peakY - eaveY) * (z - backZ)) / backRun
    : peakY - ((peakY - eaveY) * (z - ridgeZ)) / frontRun;
  const zRows = [];
  for (let i = 0; i <= 12; i++) zRows.push(backZ + (ridgeZ - backZ) * i / 12);
  for (let i = 1; i <= 12; i++) zRows.push(ridgeZ + (frontZ - ridgeZ) * i / 12);
  for (let i = 0; i < zRows.length - 1; i++) {
    const za = zRows[i], zb = zRows[i + 1], mid = (za + zb) / 2;
    const slope = mid < ridgeZ ? (peakY - eaveY) / backRun : -(peakY - eaveY) / frontRun;
    const len = Math.hypot(1, slope), nTop = [0, 1 / len, -slope / len];
    for (const [xa, xb] of [[x0, 0], [0, x1]]) {
      const top = [[xa, yAt(za), za], [xb, yAt(za), za], [xb, yAt(zb), zb], [xa, yAt(zb), zb]];
      quad(material, top, nTop, [[xa, za], [xb, za], [xb, zb], [xa, zb]]);
      const lower = top.map(([x, y, z]) => [x, y - thickness, z]);
      quad(material, lower, [0, -nTop[1], -nTop[2]], [[xa, za], [xb, za], [xb, zb], [xa, zb]]);
    }
    for (const x of [x0, x1]) {
      const topA = [x, yAt(za), za], topB = [x, yAt(zb), zb];
      const lowB = [x, yAt(zb) - thickness, zb], lowA = [x, yAt(za) - thickness, za];
      quad(material, [topA, topB, lowB, lowA], [x === x1 ? 1 : -1, 0, 0]);
    }
  }
  for (const [z, nz] of [[backZ, -1], [frontZ, 1]]) {
    const topY = yAt(z);
    quad(material, [[x0, topY, z], [x1, topY, z], [x1, topY - thickness, z], [x0, topY - thickness, z]], [0, 0, nz]);
  }
  return yAt;
}

function archY(x, halfWidth, baseY, peakY) {
  const rise = peakY - baseY;
  const radius = (halfWidth * halfWidth + rise * rise) / (2 * rise);
  return peakY - radius + Math.sqrt(Math.max(0, radius * radius - x * x));
}

function roofBarrel(material, width, backZ, frontZ, baseY, peakY, thickness) {
  const half = width / 2, steps = 32, xs = Array.from({ length: steps + 1 }, (_, i) => -half + width * i / steps);
  const zRows = [backZ, (backZ + frontZ) / 2, frontZ];
  const topY = (x) => archY(x, half, baseY, peakY);
  const rise = peakY - baseY, radius = (half * half + rise * rise) / (2 * rise);
  const normalAt = (x) => {
    const slope = -x / Math.sqrt(Math.max(0.0001, radius * radius - x * x));
    const length = Math.hypot(slope, 1);
    return [-slope / length, 1 / length, 0];
  };
  for (let ix = 0; ix < steps; ix++) for (let iz = 0; iz < zRows.length - 1; iz++) {
    const xa = xs[ix], xb = xs[ix + 1], za = zRows[iz], zb = zRows[iz + 1], n = normalAt((xa + xb) / 2);
    const top = [[xa, topY(xa), za], [xb, topY(xb), za], [xb, topY(xb), zb], [xa, topY(xa), zb]];
    quad(material, top, n, [[xa, za], [xb, za], [xb, zb], [xa, zb]]);
    quad(material, top.map(([x, y, z]) => [x, y - thickness, z]), [-n[0], -n[1], 0], [[xa, za], [xb, za], [xb, zb], [xa, zb]]);
  }
  for (const [x, nx] of [[-half, -1], [half, 1]]) {
    for (let iz = 0; iz < zRows.length - 1; iz++) {
      const za = zRows[iz], zb = zRows[iz + 1], y = topY(x);
      quad(material, [[x, y, za], [x, y, zb], [x, y - thickness, zb], [x, y - thickness, za]], [nx, 0, 0]);
    }
  }
  for (const [z, nz] of [[backZ, -1], [frontZ, 1]]) for (let ix = 0; ix < steps; ix++) {
    const xa = xs[ix], xb = xs[ix + 1];
    quad(material, [[xa, topY(xa), z], [xb, topY(xb), z], [xb, topY(xb) - thickness, z], [xa, topY(xa) - thickness, z]], [0, 0, nz]);
  }
  return topY;
}

function archGable(material, width, zCenter, depth, baseY, topAtX) {
  const half = width / 2, steps = 32, xs = Array.from({ length: steps + 1 }, (_, i) => -half + width * i / steps);
  const frontZ = zCenter + depth / 2, backZ = zCenter - depth / 2;
  for (let i = 0; i < steps; i++) {
    const xa = xs[i], xb = xs[i + 1], ya = topAtX(xa), yb = topAtX(xb);
    quad(material, [[xa, baseY, frontZ], [xb, baseY, frontZ], [xb, yb, frontZ], [xa, ya, frontZ]], [0, 0, 1]);
    quad(material, [[xa, baseY, backZ], [xb, baseY, backZ], [xb, yb, backZ], [xa, ya, backZ]], [0, 0, -1]);
    quad(material, [[xa, ya, backZ], [xb, yb, backZ], [xb, yb, frontZ], [xa, ya, frontZ]], [0, 1, 0]);
  }
  for (const [x, nx] of [[-half, -1], [half, 1]]) {
    const y = topAtX(x);
    quad(material, [[x, baseY, backZ], [x, baseY, frontZ], [x, y, frontZ], [x, y, backZ]], [nx, 0, 0]);
  }
}

function stamp(material, x, y, z, width, height, facing, tile, atlasW = 512, atlasH = 256) {
  const part = decal(material, x, y, z, width, height, facing);
  const [tx, ty, tw, th] = tile;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (tx + part.uvs[i] * tw) / atlasW;
    part.uvs[i + 1] = (ty + part.uvs[i + 1] * th) / atlasH;
  }
  return part;
}

export async function makeTerminal(row, variant) {
  const A = variant === 'A';
  const { w: W, d: D, h: H } = row;
  const e = row.entrance;
  const wallColor = A ? P.butter : P.peach;
  const signColor = A ? P.teal : P.navy;
  const accentColor = A ? P.clay : P.butter;
  const doorColor = A ? P.teal : P.navy;
  const windowColor = A ? P.sky : P.mint;
  const eaveY = A ? 3.63 : 4.23;
  const roofPeak = A ? 4.1983 : H;
  const roofT = A ? 0.10 : 0.13;
  const wallTop = eaveY - roofT;
  const shellT = 0.18;
  const frontFace = e.z - 0.28;
  const frontCenter = frontFace - shellT / 2;
  const backFace = -D / 2 + 0.16;
  const backCenter = backFace + shellT / 2;
  const sideX = W / 2 - 0.15;
  const roofBack = -D / 2;
  const roofFront = e.z - (A ? 0.085 : 0.13);

  const M = {
    wall: 0, brick: 1, roof: 2, trim: 3, concrete: 4, glass: 5, dark: 6,
    door: 7, shutter: 8, steel: 9, wood: 10, leaves: 11, light: 12,
    sign: 13, art: 14, crate: 15, rooftop: 16, rib: 17,
  };
  const materials = [
    { name: 'Clean flat warm terminal render', color: rgba(wallColor) },
    { name: 'Fired-clay brick splash course', texture: 0 },
    { name: A ? 'Shallow blue-slate gable roof' : 'Teal barrel-sheet roof', color: linearRgba((A ? P.navy : P.teal).map((v) => v * (A ? 0.91 : 0.72))) },
    { name: A ? 'Ivory painted steel trim' : 'Butter-yellow steel trim', color: rgba(A ? P.ivory : P.butter) },
    { name: 'Warm sandstone plinth and loading docks', color: rgba(P.sand, 0.90) },
    { name: 'Flat sky-colour industrial glazing', color: rgba(windowColor, 0.96) },
    { name: 'Deep recesses and rubber', color: rgba(P.charcoal, 0.88) },
    { name: A ? 'Saturated deep-teal staff doors' : 'Saturated indigo staff doors', color: linearRgba(doorColor.map((v) => v * (A ? 0.78 : 0.90))) },
    { name: 'Dark slate ribbed roller shutters', color: linearRgba(P.navy.map((v) => v * 0.85)) },
    { name: 'Brushed steel hardware', color: rgba(P.steel, 0.86) },
    { name: 'Oak loading pallets and bench', color: rgba(WOODS.oak.base, 0.98) },
    { name: 'Sage and mint terminal planters', color: rgba(P.sage, 0.92) },
    { name: 'Warm safety lamps', color: rgba(P.butter) },
    { name: 'Korean terminal fascia board', color: rgba(signColor, 0.96) },
    { name: 'Korean terminal and bay-number artwork', texture: 1 },
    { name: 'Painted cargo crates', color: rgba(A ? P.clay : P.mint, 0.94) },
    { name: 'Cream rooftop equipment and hatches', color: rgba(P.cream) },
    { name: 'Slate shutter ribs and roof joints', color: linearRgba(P.navy) },
  ];
  const b = (m, x, y, z, w, h, d, options) => box(M[m], x, y, z, w, h, d, options);
  const soft = (m, x, y, z, w, h, d, radius = 0.025) =>
    roundedBox(M[m], x, y, z, w, h, d, radius, { seg: 1, res: 1.2 });
  const tube = (m, x, y, z, radius, length, axis = 'y', seg = 8) =>
    cylinder(M[m], x, y, z, radius, length, { axis, seg, res: 2 });

  const atlasColor = css(signColor), accentCss = css(accentColor), lightCss = css(A ? P.ivory : P.butter);
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${css(P.ivory)}"/>
    <rect x="3" y="3" width="506" height="122" rx="12" fill="${atlasColor}" stroke="${accentCss}" stroke-width="7"/>
    <path d="M18 103h476" stroke="${accentCss}" stroke-width="3" opacity=".9"/>
    <g font-family="${FONT}" text-anchor="middle" fill="${lightCss}">
      <text x="278" y="58" font-size="43" font-weight="bold">화물자동차터미널</text>
      <text x="274" y="94" font-size="20">${A ? '동네 물류 · 배차 안내' : '확장 물류동 · 화물 접수'}</text>
    </g>
    <circle cx="61" cy="61" r="34" fill="${lightCss}"/>
    <path d="M34 71h51l-8-19H48z" fill="${accentCss}"/><path d="M44 53v-13h25v13m-19-8h13" fill="none" stroke="${atlasColor}" stroke-width="5"/>
    <g font-family="${FONT}" text-anchor="middle" fill="${atlasColor}">
      <rect x="4" y="132" width="120" height="120" rx="9" fill="${lightCss}" stroke="${accentCss}" stroke-width="5"/>
      <text x="64" y="183" font-size="23">출하</text><text x="64" y="226" font-size="41" font-weight="bold">01</text>
      <rect x="132" y="132" width="120" height="120" rx="9" fill="${lightCss}" stroke="${accentCss}" stroke-width="5"/>
      <text x="192" y="183" font-size="23">출하</text><text x="192" y="226" font-size="41" font-weight="bold">02</text>
      <rect x="260" y="132" width="120" height="120" rx="9" fill="${lightCss}" stroke="${accentCss}" stroke-width="5"/>
      <text x="320" y="183" font-size="23">출하</text><text x="320" y="226" font-size="41" font-weight="bold">03</text>
      <rect x="388" y="132" width="120" height="120" rx="9" fill="${atlasColor}" stroke="${accentCss}" stroke-width="5"/>
      <text x="448" y="182" font-size="23" fill="${lightCss}">터미널</text><text x="448" y="226" font-size="35" font-weight="bold" fill="${lightCss}">12-7</text>
    </g>
  </svg>`, 512, 256);

  // Slab is deliberately narrow and flush to the warehouse walls, not a street plaza.
  const slabBack = -D / 2;
  const slabFront = frontFace - 0.02;
  b('concrete', 0, 0.09, (slabBack + slabFront) / 2, W - 0.16, 0.18, slabFront - slabBack, { uv: 2 });
  b('wall', 0, wallTop / 2 + 0.09, frontCenter, W - 0.30, wallTop - 0.18, shellT);
  b('wall', 0, wallTop / 2 + 0.09, backCenter, W - 0.30, wallTop - 0.18, shellT);

  // Three clerestory windows are real openings in each side wall; shelves and cartons sit just inside.
  const windowZs = [-2.65, -0.45, 1.72];
  const winW = 0.92, winBottom = 2.14, winTop = 2.83, winH = winTop - winBottom;
  function sideWall(s) {
    const centers = windowZs.filter((z) => z - winW / 2 > backFace + 0.30 && z + winW / 2 < frontFace - 0.20);
    const sideLen = frontFace - backFace;
    const zLo = backFace, zHi = frontFace;
    const wallBox = (z0, z1, y0, y1) => {
      if (z1 - z0 < 0.015 || y1 - y0 < 0.015) return;
      b('wall', s * sideX, (y0 + y1) / 2, (z0 + z1) / 2, shellT, y1 - y0, z1 - z0);
    };
    let cursor = zLo;
    for (const z of centers) {
      const z0 = z - winW / 2, z1 = z + winW / 2;
      wallBox(cursor, z0, 0.18, wallTop);
      wallBox(z0, z1, 0.18, winBottom);
      wallBox(z0, z1, winTop, wallTop);
      cursor = z1;
    }
    wallBox(cursor, zHi, 0.18, wallTop);
    for (const z of centers) {
      const glassX = s * (sideX - 0.085);
      const frameX = s * (sideX + 0.112);
      decal(M.glass, glassX, (winBottom + winTop) / 2, z, winW, winH, s > 0 ? '+x' : '-x');
      for (const zz of [z - winW / 2, z + winW / 2]) b('trim', frameX, (winBottom + winTop) / 2, zz, 0.045, winH + 0.08, 0.06);
      for (const yy of [winBottom - 0.035, winTop + 0.035]) b('trim', frameX, yy, z, 0.045, 0.07, winW + 0.08);
      b('steel', s * (sideX + 0.09), winBottom - 0.10, z, 0.08, 0.07, winW + 0.22);
      b('trim', s * (sideX + 0.10), (winBottom + winTop) / 2, z, 0.035, winH + 0.02, 0.035);
      // Recessed opaque glass backs the miniature stock display inside the frame.
      const insideX = s * (sideX - 0.005);
      b('wood', insideX, 2.205, z, 0.11, 0.045, 0.70);
      b(A ? 'crate' : 'leaves', insideX, 2.37, z - 0.20, 0.10, 0.28, 0.20);
      b('crate', insideX, 2.34, z + 0.16, 0.10, 0.22, 0.22);
      b('trim', s * (sideX + 0.049), 2.37, z - 0.20, 0.012, 0.15, 0.024);
    }
    // The lower fired-brick band is a distinct material, with its trim kept flush to the wall.
    b('brick', s * (sideX + 0.097), 0.40, (zLo + zHi) / 2, 0.025, 0.44, sideLen - 0.08, { uv: 1.2 });
    b('trim', s * (sideX + 0.112), 0.64, (zLo + zHi) / 2, 0.04, 0.055, sideLen - 0.05);
  }
  sideWall(-1); sideWall(1);

  const wallFrontZ = frontFace + 0.018;
  b('brick', 0, 0.40, wallFrontZ, W - 0.34, 0.44, 0.025, { uv: 1.2 });
  b('trim', 0, 0.64, wallFrontZ + 0.022, W - 0.29, 0.055, 0.035);
  b('trim', 0, wallTop - 0.13, wallFrontZ + 0.018, W - 0.30, 0.09, 0.035);

  // Retain the A gable silhouette; B instead has the original broad barrel arch.
  let roofSurface;
  if (A) {
    const ridgeZ = (roofBack + roofFront) / 2;
    roofSurface = roofGable(M.roof, W, roofBack, roofFront, ridgeZ, eaveY, roofPeak, roofT);
    for (const s of [-1, 1]) {
      const x = s * (W / 2 - 0.16);
      facePart(M.wall, [[x, wallTop, roofBack + 0.10], [x, roofPeak - roofT - 0.008, ridgeZ], [x, wallTop, roofFront - 0.02]], [s, 0, 0]);
    }
  } else {
    roofSurface = roofBarrel(M.roof, W, roofBack, roofFront, eaveY, roofPeak, roofT);
    const underRoof = (x) => roofSurface(x) - roofT - 0.008;
    archGable(M.wall, W - 0.30, frontCenter, shellT, wallTop, underRoof);
    archGable(M.wall, W - 0.30, backCenter, shellT, wallTop, underRoof);
  }

  // Low roof-edge gutter and restrained seam lines retain the compact depot roof profile.
  for (const z of [roofBack + 0.04, roofFront - 0.04]) {
    if (A) tube('steel', 0, eaveY - 0.025, z, 0.035, W - 0.22, 'x', 8);
  }
  if (!A) {
    const ribCount = 12;
    for (let i = 0; i < ribCount; i++) {
      const x = -W * 0.42 + (W * 0.84 * i) / (ribCount - 1);
      if (Math.abs(x) < 0.48) continue;
      const y = roofSurface(x) + 0.012;
      const rise = roofPeak - eaveY, radius = ((W / 2) ** 2 + rise ** 2) / (2 * rise);
      const slope = -x / Math.sqrt(radius * radius - x * x);
      const angle = Math.atan(slope) * 180 / Math.PI;
      const rib = b('steel', x, y, (roofBack + roofFront) / 2, 0.028, 0.016, roofFront - roofBack - 0.025);
      // Each rib follows the barrel tangent, remaining well below the ridge envelope.
      transform(rib, { rotZ: angle, about: [x, y, (roofBack + roofFront) / 2] });
    }
  }

  // Full-width loading facade: three independently framed horizontal-slat shutters.
  const bayOffset = A ? 2.8864 : 3.07917;
  const bayXs = [-bayOffset, 0, bayOffset];
  const bayW = 1.40, bayBottom = 0.55, bayTop = 2.35;
  for (let i = 0; i < bayXs.length; i++) {
    const x = bayXs[i], h = bayTop - bayBottom, centerY = (bayBottom + bayTop) / 2;
    b('dark', x, centerY, frontFace + 0.047, bayW + 0.18, h + 0.17, 0.11);
    b('steel', x, centerY, frontFace + 0.10, bayW + 0.06, h + 0.08, 0.05);
    b('shutter', x, centerY, frontFace + 0.137, bayW - 0.04, h - 0.05, 0.034);
    for (const dx of [-bayW / 2 - 0.03, bayW / 2 + 0.03]) {
      b('trim', x + dx, centerY, frontFace + 0.145, 0.055, h + 0.12, 0.05);
    }
    for (let j = 1; j <= 7; j++) {
      const y = bayBottom + (h * j) / 8;
      b('rib', x, y, frontFace + 0.168, bayW - 0.10, 0.028, 0.025);
    }
    b('dark', x, bayTop + 0.055, frontFace + 0.13, bayW + 0.22, 0.13, 0.12);
    b('light', x, bayTop + 0.18, frontFace + 0.13, 0.18, 0.075, 0.08);
    b('sign', x, bayTop + 0.31, frontFace + 0.13, 0.46, 0.30, 0.09);
    b('steel', x, bayTop + 0.31, frontFace + 0.045, 0.20, 0.26, 0.10);
    stamp(M.art, x, bayTop + 0.31, frontFace + 0.179, 0.40, 0.25, '+z', [i * 128 + 4, 132, 120, 116]);
    // Original loading platforms project 0.90 m and define the front footprint.
    b('concrete', x, 0.54, D / 2 - 0.45, 1.65, 0.18, 0.90);
    for (const dx of [-0.62, 0.62]) b('concrete', x + dx, 0.225, D / 2 - 0.37, 0.18, 0.45, 0.55);
    for (const dx of [-0.70, 0.70]) b('dark', x + dx, 0.35, frontFace + 0.19, 0.10, 0.38, 0.12);
    b('trim', x, 0.636, D / 2 - 0.065, 1.43, 0.012, 0.055);
  }

  // Matched personnel doors, with the catalog entrance leaf exactly at the supplied front point.
  const secondDoorX = 0;
  function pedestrianDoor(x, faceZ, width, main = false) {
    const doorH = main ? 1.94 : 1.65, bottom = main ? 0.18 : 0.63, y = bottom + doorH / 2;
    const frameDepth = faceZ - frontFace + 0.035;
    const frameZ = frontFace + frameDepth / 2 - 0.008;
    b('dark', x, y, faceZ - 0.075, width + 0.17, doorH + 0.12, 0.11);
    for (const dx of [-1, 1]) b('trim', x + dx * (width / 2 + 0.022), y, frameZ, 0.065, doorH + 0.08, frameDepth);
    b('trim', x, bottom + doorH + 0.022, frameZ, width + 0.11, 0.065, frameDepth);
    b('door', x, y, faceZ - 0.034, width - 0.035, doorH - 0.035, 0.068);
    // Solid saturated leaf, a small clean glazed vision pane, and a substantial push handle.
    b('door', x, main ? 0.78 : 1.17, faceZ + 0.010, width - 0.17, main ? 0.60 : 0.46, 0.016);
    b('door', x, main ? 1.74 : 2.06, faceZ + 0.010, width - 0.17, 0.27, 0.016);
    b('glass', x - width * 0.18, main ? 1.57 : 1.88, faceZ + 0.022, width * 0.29, 0.38, 0.018);
    b('steel', x + width * 0.26, main ? 1.03 : 1.46, faceZ + 0.024, 0.035, 0.23, 0.035);
    b('concrete', x, bottom + 0.025, faceZ + 0.025, width + 0.08, 0.05, 0.14);
    const lampY = bottom + doorH + 0.12;
    b('steel', x, lampY, (frontFace + faceZ + 0.04) / 2, 0.045, 0.045, faceZ - frontFace + 0.06);
    b('dark', x, lampY, faceZ + 0.04, 0.13, 0.18, 0.09);
    b('light', x, lampY, faceZ + 0.091, 0.075, 0.11, 0.018);
    if (main) {
      soft('roof', x, 2.43, (frontFace + faceZ + 0.40) / 2, width + 0.40, 0.12, faceZ - frontFace + 0.43, 0.025);
      for (const dx of [-1, 1]) {
        const bracketX = x + dx * (width * 0.39);
        b('steel', bracketX, 2.27, faceZ + 0.09, 0.035, 0.23, 0.045);
        b('steel', bracketX, 2.17, (frontFace + faceZ + 0.11) / 2, 0.035, 0.035, faceZ - frontFace + 0.13);
      }
      b('concrete', x, 0.105, faceZ + 0.245, width + 0.35, 0.15, 0.31);
      b('concrete', x, 0.045, faceZ + 0.51, width + 0.48, 0.09, 0.32);
    }
  }
  pedestrianDoor(e.x, e.z, 0.65, true);
  pedestrianDoor(secondDoorX, frontFace + 0.19, 0.66, false);

  // Korean nameboard hangs from the front eave; B's taller brackets follow the barrel arch.
  const signY = A ? wallTop - 0.47 : wallTop + 0.36;
  const signW = W * 0.57;
  const signZ = frontFace + 0.12;
  b('sign', 0, signY, signZ, signW, 0.64, 0.12);
  stamp(M.art, 0, signY, signZ + 0.065, signW - 0.13, 0.53, '+z', [0, 0, 512, 128]);
  for (const side of [-1, 1]) {
    const x = side * signW * 0.42;
    b('steel', x, signY, frontFace + 0.06, 0.10, 0.14, 0.13);
    const lowerY = signY + 0.32;
    const upperY = A ? wallTop - 0.07 : roofSurface(x) - 0.16;
    const hangerH = Math.max(0.035, upperY - lowerY);
    b('steel', x, lowerY + hangerH / 2, frontFace + 0.10, 0.04, hangerH, 0.10);
  }
  const plateX = e.x + 0.76, plateY = 2.30, plateZ = frontFace + 0.06;
  b('sign', plateX, plateY, plateZ, 0.62, 0.37, 0.12);
  stamp(M.art, plateX, plateY, plateZ + 0.065, 0.55, 0.30, '+z', [390, 135, 116, 112]);

  // The complete AC enclosure projects from the front wall, clear of the last bay.
  const acX = W / 2 - 0.55, acZ = frontFace + 0.17;
  soft('rooftop', acX, 1.55, acZ, 0.78, 0.60, 0.36, 0.035);
  tube('dark', acX, 1.55, frontFace + 0.364, 0.19, 0.028, 'z', 12);
  tube('steel', acX, 1.55, frontFace + 0.384, 0.125, 0.018, 'z', 10);
  for (const y of [1.40, 1.47, 1.54, 1.61, 1.68]) b('steel', acX, y, frontFace + 0.397, 0.31, 0.018, 0.018);
  for (const x of [acX - 0.28, acX + 0.28]) b('steel', x, 1.235, frontFace + 0.17, 0.05, 0.04, 0.36);
  for (const s of [-1, 1]) {
    const x = s * (W / 2 - 0.029);
    const z = s < 0 ? roofBack + 0.34 : frontFace - 0.12;
    tube('steel', x, (wallTop + 0.105) / 2, z, 0.028, wallTop - 0.105, 'y', 8);
    tube('steel', x, 0.105, z + (s < 0 ? -0.08 : 0.08), 0.025, 0.16, 'z', 8);
    for (const y of [0.48, wallTop * 0.52, wallTop - 0.35]) b('trim', s * (W / 2 - 0.041), y, z, 0.078, 0.035, 0.10);
  }
  b('steel', W / 2 - 0.035, 1.15, -2.72, 0.05, 0.46, 0.30);
  b('light', W / 2 - 0.007, 1.15, -2.72, 0.012, 0.24, 0.16);

  // Preserve the two original cream rooftop landmarks and their original locations.
  if (A) {
    const z = -1.5535, z0 = z - 0.2925, z1 = z + 0.2925;
    for (const x of [-3.4276, 3.4276]) {
      const lowerY = Math.max(roofSurface(z0), roofSurface(z1)) + 0.008;
      b('rooftop', x, (lowerY + H) / 2, z, 0.90, H - lowerY, 0.585);
      for (const [xa, xb] of [[x - 0.45, x + 0.45]]) {
        for (const [zz, nz] of [[z0, -1], [z1, 1]]) {
          quad(M.rooftop, [[xa, roofSurface(zz) - 0.012, zz], [xb, roofSurface(zz) - 0.012, zz], [xb, lowerY, zz], [xa, lowerY, zz]], [0, 0, nz]);
        }
        for (const [xx, nx] of [[xa, -1], [xb, 1]]) {
          quad(M.rooftop, [[xx, roofSurface(z0) - 0.012, z0], [xx, roofSurface(z1) - 0.012, z1], [xx, lowerY, z1], [xx, lowerY, z0]], [nx, 0, 0]);
        }
      }
      for (let j = 0; j < 3; j++) b('shutter', x, lowerY + 0.045 + j * 0.065, z1 + 0.009, 0.72, 0.025, 0.018);
    }
  } else {
    for (const x of [-3.65651, 3.65651]) {
      const y = roofSurface(x);
      const rise = roofPeak - eaveY, radius = ((W / 2) ** 2 + rise ** 2) / (2 * rise);
      const angle = Math.atan(-x / Math.sqrt(radius * radius - x * x)) * 180 / Math.PI;
      const hatch = b('rooftop', x, y + 0.025, -1.53358, 0.42, 0.06, 0.27);
      transform(hatch, { rotZ: angle, about: [x, y, -1.53358] });
    }
  }

  // Small street furniture and cargo handling: clear of the entry and inside the catalog footprint.
  const rackX = W * 0.20, rackZ = e.z + 0.38;
  for (const x of [rackX - 0.18, rackX + 0.18]) {
    tube('steel', x, 0.25, rackZ, 0.022, 0.50);
    b('steel', x, 0.018, rackZ, 0.09, 0.035, 0.12);
  }
  tube('steel', rackX, 0.49, rackZ, 0.022, 0.36, 'x');
  const crateX = W / 2 - 0.40, crateZ = e.z + 0.25;
  b('wood', crateX, 0.07, crateZ - 0.04, 0.62, 0.14, 0.42);
  for (let i = 0; i < 2; i++) {
    const x = crateX + (i - 0.5) * 0.30;
    soft('crate', x, 0.38, crateZ, 0.28, 0.48, 0.34, 0.025);
    for (const y of [0.23, 0.38, 0.53]) b('wood', x, y, crateZ + 0.176, 0.28, 0.025, 0.025);
  }
  for (const [i, x] of [-1.65, -1.16].entries()) {
    soft('crate', x, 0.23, e.z + 0.28, 0.34, 0.46, 0.34, 0.025);
    b(i ? 'trim' : 'steel', x, 0.48, e.z + 0.28, 0.36, 0.045, 0.36);
    b('dark', x, 0.34, e.z + 0.458, 0.17, 0.04, 0.018);
  }
  for (const potZ of [frontFace + 0.23, D / 2 - 0.22]) {
    const x = 1.18;
    tube('brick', x, 0.16, potZ, 0.19, 0.32, 'y', 10);
    tube('dark', x, 0.325, potZ, 0.17, 0.025, 'y', 10);
    tube('leaves', x, 0.52, potZ, 0.035, 0.40, 'y', 8);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const leaf = b(i % 2 ? 'leaves' : 'trim', x + Math.cos(a) * 0.085, 0.59 + (i % 3) * 0.055, potZ + Math.sin(a) * 0.085, 0.20, 0.055, 0.09);
      // A slight splay makes the foliage read as a plant without a costly mesh.
      transform(leaf, { rotZ: i % 2 ? 22 : -22, rotY: i * 72, about: [x, 0.55, potZ] });
    }
  }

  return {
    materials,
    textures: [
      await brickTexture(P.clay, { size: 256, rows: 9, mortar: P.sand, seed: 53 }),
      atlas,
    ],
    bake: { rays: 48, far: 0.8, strength: 0.15 },
  };
}
