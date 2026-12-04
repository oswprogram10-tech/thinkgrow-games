// Shared A/B performance-hall refinement: retain the shallow shed roof and the expanded barrel roof.
import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const linear = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const BUNDLE_ART = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384" viewBox="0 0 512 384">
<rect width="512" height="384" fill="#f6e8ce"/>
<g stroke="#f4dfb7" stroke-width="7">
 <rect x="5" y="5" width="246" height="118" rx="14" fill="#315c61"/><rect x="261" y="5" width="246" height="118" rx="14" fill="#7b493d"/>
 <rect x="5" y="133" width="246" height="118" rx="14" fill="#356c66"/><rect x="261" y="133" width="246" height="118" rx="14" fill="#405f75"/>
 <rect x="5" y="261" width="246" height="118" rx="14" fill="#fff4dc"/><rect x="261" y="261" width="246" height="118" rx="14" fill="#fff4dc"/>
</g>
<g fill="#fff3d7" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold">
 <text x="128" y="65" font-size="39">소극장</text><text x="384" y="65" font-size="39">소극장</text>
 <text x="128" y="193" font-size="35">국악 공연장</text><text x="384" y="193" font-size="35">국악 공연장</text>
 <text x="128" y="103" font-size="17" font-weight="normal">마을 예술 무대</text><text x="384" y="103" font-size="17" font-weight="normal">소극장 · 2관</text>
 <text x="128" y="231" font-size="17" font-weight="normal">풍류와 전통음악</text><text x="384" y="231" font-size="17" font-weight="normal">풍류마당 · 공연중</text>
</g>
<g fill="#51453b" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold">
 <text x="128" y="306" font-size="34">12-3</text><text x="384" y="306" font-size="28">공연중</text>
 <text x="128" y="349" font-size="16">동네 문화시설</text><text x="384" y="349" font-size="16">오늘의 무대</text>
</g></svg>`;

function artStamp(material, x, y, z, w, h, facing, tile) {
  const p = decal(material, x, y, z, w, h, facing);
  const [tx, ty, tw, th] = tile;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (tx + p.uvs[i] * tw) / 512;
    p.uvs[i + 1] = (ty + p.uvs[i + 1] * th) / 384;
  }
  return p;
}

function addTriangle(material, a, b, c, normal, uvA, uvB, uvC) {
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]), cr = cross(ab, ac);
  if (cr.reduce((s, v, i) => s + v * normal[i], 0) < 0) [b, c, uvB, uvC] = [c, b, uvC, uvB];
  const p = allParts();
  let part = p[p.length - 1];
  if (!part || part.material !== material || !part._custom) {
    part = { material, positions: [], normals: [], uvs: [], indices: [], _custom: true };
    p.push(part);
  }
  const base = part.positions.length / 3;
  part.positions.push(...a, ...b, ...c);
  part.normals.push(...normal, ...normal, ...normal);
  part.uvs.push(...uvA, ...uvB, ...uvC);
  part.indices.push(base, base + 1, base + 2);
}

function finishCustomBounds() {
  for (const p of allParts()) if (p._custom) {
    const min = [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k)));
    const max = [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k)));
    p.box = { min, max };
    delete p._custom;
  }
}

// Solid extrusion of a polygon in the (z,y) plane along x.  Used for the preserved roof profiles and their infill.
function extrudeYZ(material, x0, x1, points) {
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const [z0, y0] = points[i], [z1, y1] = points[(i + 1) % n];
    const verts = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]];
    const dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dy, dz) || 1;
    const normal = [0, dz / len, -dy / len];
    const uv = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    addTriangle(material, verts[0], verts[1], verts[2], normal, uv[0], uv[1], uv[2]);
    addTriangle(material, verts[0], verts[2], verts[3], normal, uv[0], uv[2], uv[3]);
  }
  for (const [x, nx] of [[x0, -1], [x1, 1]]) {
    const normal = [nx, 0, 0], origin = [x, points[0][1], points[0][0]];
    for (let i = 1; i < n - 1; i++) {
      const v = [origin, [x, points[i][1], points[i][0]], [x, points[i + 1][1], points[i + 1][0]]];
      addTriangle(material, v[0], v[1], v[2], normal, [points[0][0], points[0][1]], [points[i][0], points[i][1]], [points[i + 1][0], points[i + 1][1]]);
    }
  }
}

// Same closed-profile extrusion for an arch across x, carried from front to back along z.
function extrudeXYAlongZ(material, z0, z1, points) {
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = points[i], [x1, y1] = points[(i + 1) % n];
    const verts = [[x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0]];
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const normal = [-dy / len, dx / len, 0];
    const uv = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
    addTriangle(material, verts[0], verts[1], verts[2], normal, uv[0], uv[1], uv[2]);
    addTriangle(material, verts[0], verts[2], verts[3], normal, uv[0], uv[2], uv[3]);
  }
  for (const [z, nz] of [[z0, -1], [z1, 1]]) {
    const normal = [0, 0, nz], origin = [points[0][0], points[0][1], z];
    for (let i = 1; i < n - 1; i++) {
      const v = [origin, [points[i][0], points[i][1], z], [points[i + 1][0], points[i + 1][1], z]];
      addTriangle(material, v[0], v[1], v[2], normal, [points[0][0], points[0][1]], [points[i][0], points[i][1]], [points[i + 1][0], points[i + 1][1]]);
    }
  }
}

function block(m, x, y, z, w, h, d) { box(m, x, y, z, w, h, d, { uv: 1, res: 0 }); }

export default async function makeVenue(row, venue) {
  const W = row.w, D = row.d, H = row.h, e = row.entrance;
  const isB = row.short.includes('-b-v1');
  const colors = venue === 'gugak'
    ? (isB
      ? { wall: [178, 207, 219], roof: [62, 88, 101], edge: [104, 133, 142], canopy: [179, 105, 69], door: [90, 48, 58], booth: [194, 139, 107], accent: [231, 190, 121] }
      : { wall: [222, 204, 160], roof: [72, 101, 107], edge: [117, 142, 139], canopy: [91, 132, 93], door: [35, 104, 99], booth: [185, 127, 105], accent: [209, 166, 101] })
    : (isB
      ? { wall: [218, 160, 137], roof: [53, 84, 94], edge: [97, 125, 132], canopy: [177, 100, 72], door: [43, 75, 89], booth: [184, 126, 102], accent: [230, 188, 119] }
      : { wall: [240, 225, 187], roof: [71, 100, 108], edge: [117, 142, 140], canopy: [112, 145, 91], door: [35, 91, 94], booth: [187, 132, 109], accent: [211, 170, 103] });
  const C = {
    wall: 0, roof: 1, edge: 2, trim: 3, stone: 4, glass: 5, curtain: 6, door: 7, metal: 8, wood: 9,
    canopy: 10, stripe: 11, art: 12, accent: 13, dark: 14, plant: 15, pot: 16, equip: 17, booth: 18, top: 19, speaker: 20,
  };
  const materials = [
    { name: 'Pastel hall render', color: linear(colors.wall) },
    { name: 'Blue-grey slate roof', color: linear(colors.roof) },
    { name: 'Slate fascia and roof coping', color: linear(colors.edge) },
    { name: 'Warm ivory architectural trim', color: linear([246, 232, 199]) },
    { name: 'Sandstone steps and plinth', color: linear([192, 169, 132]) },
    { name: 'Flat clear turquoise glazing', color: linear([121, 184, 191]) },
    { name: 'Curtain and warm interior silhouettes', color: linear([229, 203, 151]) },
    { name: 'Dark saturated entrance doors', color: linear(colors.door) },
    { name: 'Powder-coated steel and handles', color: linear([112, 126, 127]) },
    { name: 'Painted timber bench', color: linear([151, 111, 76]) },
    { name: 'Original-scale entrance canopy', color: linear(colors.canopy) },
    { name: 'Canopy pinstripe', color: linear(colors.accent) },
    { name: 'Korean venue sign and number plate', texture: 0 },
    { name: 'Brass hardware and warm wall lights', color: linear(colors.accent) },
    { name: 'Deep shadow and grille interiors', color: linear([57, 65, 66]) },
    { name: 'Leafy green planters', color: linear([92, 139, 87]) },
    { name: 'Terracotta planters', color: linear([190, 119, 83]) },
    { name: 'AC cabinets and ventilation housings', color: linear([178, 184, 177]) },
    { name: 'Distinctive rooftop monitor masonry', color: linear(colors.booth) },
    { name: 'Rooftop inset and low vent caps', color: linear([63, 79, 83]) },
    { name: 'Performance hall wall speakers', color: linear([65, 72, 74]) },
  ];
  const B = C;
  const wallX = W / 2 - 0.42, wallZ = D / 2 - 0.32, wallT = 0.24;
  const baseTop = isB ? 4.12 : 3.52;
  const frontZ = wallZ, backZ = -wallZ;
  const innerX = wallX - wallT;
  const lowDoorTop = 2.12;
  const frontLowerY = (0.12 + lowDoorTop) / 2;
  const frontLowerH = lowDoorTop - 0.12;
  const portalHalf = 0.57;

  // Low plinth, floor and four solid facade planes; the front wall remains genuinely open at the entrance.
  block(B.stone, 0, 0.14, 0, 2 * wallX, 0.28, 2 * wallZ);
  block(B.wall, 0, 0.23, 0, 2 * (wallX - wallT), 0.18, 2 * (wallZ - wallT));
  for (const sx of [-1, 1]) block(B.wall, sx * (wallX - wallT / 2), (baseTop + 0.24) / 2, 0, wallT, baseTop - 0.24, 2 * wallZ);
  block(B.wall, 0, (baseTop + 0.24) / 2, backZ + wallT / 2, 2 * innerX, baseTop - 0.24, wallT);
  const leftLimit = -innerX, rightLimit = innerX;
  const doorLeft = e.x - portalHalf, doorRight = e.x + portalHalf;
  if (doorLeft > leftLimit) block(B.wall, (leftLimit + doorLeft) / 2, frontLowerY, frontZ - wallT / 2, doorLeft - leftLimit, frontLowerH, wallT);
  if (doorRight < rightLimit) block(B.wall, (doorRight + rightLimit) / 2, frontLowerY, frontZ - wallT / 2, rightLimit - doorRight, frontLowerH, wallT);
  block(B.wall, 0, (baseTop + lowDoorTop) / 2, frontZ - wallT / 2, 2 * innerX, baseTop - lowDoorTop, wallT);

  // A's tilted rear-high roof; B keeps its original barrel-like arch, faceted gently across the depth.
  let roofTop, roofBottom, capTop;
  if (!isB) {
    const frontY = 3.66, rearY = 4.26, thick = 0.17;
    roofTop = [[-D / 2, rearY], [D / 2, frontY]];
    roofBottom = [[D / 2, frontY - thick], [-D / 2, rearY - thick]];
    const interiorFill = [[backZ, baseTop], [frontZ, baseTop], [frontZ, frontY - thick], [backZ, rearY - thick]];
    extrudeYZ(B.wall, -innerX, innerX, interiorFill);
    extrudeYZ(B.roof, -W / 2, W / 2, [...roofTop, ...roofBottom]);
    capTop = rearY;
  } else {
    const half = W / 2;
    const xs = [-half, -half * 0.68, -half * 0.34, 0, half * 0.34, half * 0.68, half];
    const top = xs.map(x => [x, 4.31 + 0.82 * (1 - (x / half) ** 2)]);
    const thick = 0.16;
    const bottom = [...top].reverse().map(([z, y]) => [z, y - thick]);
    roofTop = top;
    roofBottom = bottom;
    const capXs = [-wallX, ...xs.filter(x => x > -wallX && x < wallX), wallX];
    const fill = [[-wallX, baseTop], [wallX, baseTop], ...capXs.reverse().map(x => [x, 4.31 + 0.82 * (1 - (x / half) ** 2) - thick])];
    extrudeXYAlongZ(B.wall, backZ, frontZ, fill);
    extrudeXYAlongZ(B.roof, -D / 2, D / 2, [...top, ...bottom]);
    capTop = Math.max(...top.map(p => p[1]));
  }
  // Eaves and restrained fascia bands follow the original roof silhouette, without a wider replacement roof.
  block(B.edge, 0, roofTop[0][1] - 0.04, -D / 2 + 0.06, W - 0.12, 0.12, 0.12);
  block(B.edge, 0, roofTop[roofTop.length - 1][1] - 0.04, D / 2 - 0.06, W - 0.12, 0.12, 0.12);
  // Three shallow raised slate courses catch the light; B's courses follow the original curved barrel profile.
  if (!isB) {
    for (const z of [-D * 0.30, 0, D * 0.30]) {
      const y = 3.66 + (D / 2 - z) / D * 0.60;
      block(B.edge, 0, y + 0.012, z, W - 0.42, 0.024, 0.052);
    }
  } else {
    const half = W / 2, xs = [-half, -half * 0.68, -half * 0.34, 0, half * 0.34, half * 0.68, half];
    for (const z of [-D * 0.30, 0, D * 0.30]) {
      const topLine = xs.map(x => [x, 4.31 + 0.82 * (1 - (x / half) ** 2) + 0.018]);
      const underLine = [...xs].reverse().map(x => [x, 4.31 + 0.82 * (1 - (x / half) ** 2)]);
      extrudeXYAlongZ(B.edge, z - 0.026, z + 0.026, [...topLine, ...underLine]);
    }
  }

  // A square rooftop monitor remains the dominant landmark, with the source's raised cream rim and dark inset top.
  const towerW = W * 0.56, towerD = D * 0.43, towerZ = -0.58;
  const towerBase = isB ? 4.52 : 4.18, towerTop = H - 0.16;
  block(B.booth, 0, (towerBase + towerTop) / 2, towerZ, towerW, towerTop - towerBase, towerD);
  const rimY = H - 0.075, rimH = 0.15, rimT = 0.15;
  for (const sx of [-1, 1]) block(B.trim, sx * (towerW / 2 - rimT / 2), rimY, towerZ, rimT, rimH, towerD);
  for (const sz of [-1, 1]) block(B.trim, 0, rimY, towerZ + sz * (towerD / 2 - rimT / 2), towerW - 2 * rimT, rimH, rimT);
  block(B.top, 0, H - 0.17, towerZ, towerW - 2 * rimT, 0.025, towerD - 2 * rimT);
  // Two low-wide ventilation boxes stay below the monitor's top and use restrained service detailing.
  const ventZ = -D * 0.34, ventX = W * 0.31;
  const ventY = isB ? 4.31 + 0.82 * (1 - (ventX / (W / 2)) ** 2) + 0.13 : 3.66 + (D / 2 - ventZ) / D * 0.6 + 0.13;
  block(B.equip, ventX, ventY, ventZ, 1.05, 0.26, 0.72);
  block(B.top, ventX, ventY + 0.137, ventZ, 1.08, 0.025, 0.74);
  for (let i = 0; i < 5; i++) block(B.dark, ventX - 0.34 + i * 0.17, ventY - 0.01, ventZ + 0.371, 0.035, 0.17, 0.012);

  // Windows: clean flat glass behind substantial sashes, shallow curtains and warm interior silhouettes.
  function windowFront(x, y, w, h, z = frontZ + 0.015) {
    const frame = 0.075, depth = 0.065, face = z + 0.032;
    block(B.glass, x, y, face - 0.023, w - 2 * frame, h - 2 * frame, 0.018);
    for (const sx of [-1, 1]) block(B.trim, x + sx * (w / 2 - frame / 2), y, z + 0.01, frame, h + frame, depth);
    for (const sy of [-1, 1]) block(B.trim, x, y + sy * (h / 2 - frame / 2), z + 0.01, w, frame, depth);
    block(B.trim, x, y, face + 0.009, 0.045, h - 0.12, 0.028);
    block(B.trim, x, y - 0.10, face + 0.01, w - 0.12, 0.045, 0.028);
    // Curtains and a low display/sill read as warm objects behind the opaque glazing.
    for (const sx of [-1, 1]) block(B.curtain, x + sx * (w * 0.35), y, face - 0.014, w * 0.16, h - 0.20, 0.014);
    block(B.wood, x, y - h * 0.26, face + 0.016, w * 0.54, 0.09, 0.028);
    for (let i = 0; i < 3; i++) block(B.accent, x + (i - 1) * w * 0.15, y - h * 0.12, face + 0.036, 0.085, 0.19, 0.025);
    block(B.trim, x, y - h / 2 - 0.09, z + 0.055, w + 0.16, 0.10, 0.20);
  }
  function windowSide(xSide, y, z, w, h) {
    const sign = Math.sign(xSide), frame = 0.07, depth = 0.065, face = xSide + sign * 0.032;
    block(B.glass, face - sign * 0.023, y, z, 0.018, h - 2 * frame, w - 2 * frame);
    for (const sz of [-1, 1]) block(B.trim, xSide + sign * 0.01, y, z + sz * (w / 2 - frame / 2), depth, h + frame, frame);
    for (const sy of [-1, 1]) block(B.trim, xSide + sign * 0.01, y + sy * (h / 2 - frame / 2), z, depth, frame, w);
    block(B.trim, face + sign * 0.009, y, z, 0.028, h - 0.12, 0.045);
    block(B.trim, face + sign * 0.01, y - 0.10, z, 0.028, 0.045, w - 0.12);
    for (const sz of [-1, 1]) block(B.curtain, face - sign * 0.014, y, z + sz * w * 0.34, 0.014, h - 0.2, w * 0.16);
    block(B.wood, face + sign * 0.016, y - h * 0.26, z, 0.028, 0.09, w * 0.54);
    for (let i = 0; i < 3; i++) block(B.accent, face + sign * 0.036, y - h * 0.12, z + (i - 1) * w * 0.15, 0.025, 0.19, 0.085);
    block(B.trim, xSide + sign * 0.055, y - h / 2 - 0.085, z, 0.20, 0.095, w + 0.16);
  }
  const frontXs = isB ? [-W * 0.38, 0.28, W * 0.37] : [-W * 0.285, W * 0.285];
  for (const x of frontXs) windowFront(x, 1.63, isB ? 1.25 : 1.58, 1.18);
  for (const sx of [-1, 1]) for (const z of [-2.65, -0.20, 2.15]) windowSide(sx * (wallX + 0.002), 1.95, z, 1.22, 1.12);
  for (const x of [-1.85, 1.85]) windowFront(x, 3.02, 0.82, 0.53, frontZ + 0.014);

  // Recessed entrance is placed at the exact catalog (x,z), with real jambs, a dark leaf, light and two broad steps.
  const ex = e.x, ez = e.z, doorW = 0.91, doorH = 1.94, doorY = 0.12 + doorH / 2;
  const reveal = frontZ - ez;
  for (const sx of [-1, 1]) block(B.trim, ex + sx * (portalHalf - 0.045), 1.10, frontZ - 0.045, 0.09, 2.16, 0.14);
  block(B.trim, ex, 2.19, frontZ - 0.045, 1.22, 0.12, 0.14);
  if (reveal > 0.02) {
    for (const sx of [-1, 1]) block(B.wall, ex + sx * (portalHalf - 0.04), 1.08, (ez + frontZ) / 2, 0.10, 1.9, reveal);
    block(B.wall, ex, 2.06, (ez + frontZ) / 2, 1.08, 0.14, reveal);
  }
  block(B.door, ex, doorY, ez - 0.015, doorW, doorH, 0.085);
  for (const sx of [-1, 1]) block(B.accent, ex + sx * 0.21, doorY, ez + 0.033, 0.022, 1.62, 0.012);
  block(B.accent, ex, 1.10, ez + 0.04, 0.50, 0.045, 0.015);
  block(B.metal, ex + 0.29, 1.06, ez + 0.065, 0.045, 0.10, 0.025);
  block(B.accent, ex + 0.29, 1.06, ez + 0.084, 0.018, 0.045, 0.012);
  block(B.stone, ex, 0.10, ez + 0.05, 1.18, 0.20, 0.43);
  block(B.stone, ex, 0.055, ez + 0.26, 1.30, 0.11, 0.25);
  block(B.trim, ex, 0.37, ez + 0.32, 1.34, 0.10, 0.15);

  // Full-sign canopy above the entry, retained as a shallow wall-mounted awning with its own supports.
  const canopyW = isB ? 5.15 : 5.45, canopyD = 0.52, canopyY = 2.73, canopyZ = frontZ + 0.04;
  block(B.canopy, ex, canopyY, canopyZ, canopyW, 0.22, canopyD);
  block(B.stripe, ex, canopyY - 0.135, canopyZ + canopyD / 2 - 0.04, canopyW, 0.07, 0.08);
  for (const sx of [-1, 1]) {
    const bx = ex + sx * (canopyW * 0.39);
    block(B.metal, bx, canopyY - 0.21, frontZ + 0.11, 0.085, 0.35, 0.11);
    block(B.trim, bx, canopyY - 0.34, frontZ + 0.17, 0.055, 0.05, 0.26);
  }
  // Korean name sign sits just above the canopy; the same atlas image is reused by all four models.
  const signW = venue === 'gugak' ? 3.0 : 2.72, signY = 3.34, signZ = frontZ + 0.24;
  block(B.booth, ex, signY, signZ, signW + 0.12, 0.68, 0.15);
  artStamp(B.art, ex, signY, signZ + 0.08, signW, 0.60, '+z', venue === 'gugak' ? (isB ? [256, 128, 256, 120] : [0, 128, 256, 120]) : (isB ? [256, 0, 256, 120] : [0, 0, 256, 120]));
  for (const sx of [-1, 1]) block(B.accent, ex + sx * (signW / 2 + 0.04), signY, signZ + 0.04, 0.06, 0.70, 0.08);

  // Twin hall speakers and warm entrance lamps add a readable performance-venue identity.
  for (const sx of [-1, 1]) {
    const x = ex + sx * 1.93;
    block(B.speaker, x, 3.12, frontZ + 0.09, 0.28, 0.44, 0.20);
    cylinder(B.dark, x, 3.12, frontZ + 0.198, 0.073, 0.014, { axis: 'z', seg: 10, res: 2 });
    block(B.metal, x, 2.36, frontZ + 0.05, 0.09, 0.16, 0.09);
    block(B.accent, x, 2.36, frontZ + 0.11, 0.11, 0.13, 0.05);
  }
  artStamp(B.art, ex - 0.83, 1.58, frontZ + 0.085, 0.34, 0.25, '+z', [0, 256, 256, 120]);

  // Number plaque beside the entry and a small front poster mounted flush to the right return.
  block(B.trim, ex - 0.86, 2.22, frontZ + 0.045, 0.56, 0.27, 0.06);
  artStamp(B.art, ex - 0.86, 2.22, frontZ + 0.079, 0.49, 0.20, '+z', [0, 256, 256, 120]);
  block(B.trim, wallX - 0.12, 2.76, 0, 0.08, 0.78, 0.94);
  // Flat side poster panel, split offset from its backing so the print cannot z-fight.
  block(B.booth, wallX + 0.055, 2.76, 0, 0.11, 0.72, 0.85);
  artStamp(B.art, wallX + 0.114, 2.76, 0, 0.63, 0.69, '+x', [256, 256, 256, 120]);

  // Bracket-mounted side AC cabinet, grille/fan, drain hose and metal downpipes, all contained by the roof eaves.
  const acX = wallX + 0.215, acZ = -1.80, acY = 2.52;
  block(B.metal, wallX + 0.09, acY - 0.34, acZ, 0.08, 0.08, 0.68);
  block(B.equip, acX, acY, acZ, 0.35, 0.58, 0.96);
  block(B.dark, wallX + 0.397, acY, acZ, 0.018, 0.40, 0.58);
  cylinder(B.metal, wallX + 0.36, acY, acZ - 0.15, 0.17, 0.02, { axis: 'x', seg: 12, res: 3 });
  for (let i = 0; i < 5; i++) block(B.metal, wallX + 0.37, acY - 0.18 + i * 0.09, acZ + 0.31, 0.018, 0.022, 0.25);
  cylinder(B.metal, wallX + 0.09, (acY - 0.50 + 0.16) / 2, acZ + 0.53, 0.018, acY - 0.66, { axis: 'y', seg: 8, res: 3 });
  for (const sx of [-1, 1]) {
    const x = sx * (wallX + 0.055), z = frontZ - 0.10;
    cylinder(B.metal, x, (3.36 + 0.16) / 2, z, 0.026, 3.20, { axis: 'y', seg: 8, res: 3 });
    for (const y of [0.42, 1.65, 3.12]) block(B.metal, x, y, z, 0.09, 0.035, 0.10);
    block(B.edge, x, 3.40, z - 0.12, 0.055, 0.055, 0.26);
  }

  // Street life: a two-person timber bench, paired rubbish bins and leafy pots beside the door.
  const benchX = ex + (ex < 0 ? 3.55 : -3.45), benchZ = D / 2 - 0.16;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) block(B.metal, benchX + sx * 0.49, 0.23, benchZ + sz * 0.095, 0.055, 0.42, 0.055);
  for (const dz of [-0.095, 0, 0.095]) block(B.wood, benchX, 0.46, benchZ + dz, 1.16, 0.07, 0.078);
  for (const sx of [-1, 1]) block(B.wood, benchX + sx * 0.49, 0.68, benchZ - 0.105, 0.07, 0.43, 0.075);
  block(B.wood, benchX, 0.69, benchZ - 0.105, 1.16, 0.10, 0.055);
  for (const sx of [-1, 1]) {
    const x = ex + sx * 2.83, z = D / 2 - 0.30;
    block(B.dark, x, 0.39, z, 0.43, 0.68, 0.42);
    block(B.equip, x, 0.75, z, 0.45, 0.08, 0.44);
    block(B.trim, x, 0.80, z, 0.26, 0.025, 0.28);
  }
  function plant(x, z, scale = 1) {
    cylinder(B.pot, x, 0.18 * scale, z, 0.17 * scale, 0.34 * scale, { axis: 'y', seg: 10, res: 3 });
    cylinder(B.accent, x, 0.35 * scale, z, 0.19 * scale, 0.06 * scale, { axis: 'y', seg: 10, res: 3 });
    cylinder(B.dark, x, 0.385 * scale, z, 0.145 * scale, 0.012 * scale, { axis: 'y', seg: 10, res: 3 });
    for (let i = 0; i < 3; i++) {
      const dx = (i - 1) * 0.11 * scale;
      cylinder(B.plant, x + dx, 0.56 * scale, z, 0.015 * scale, 0.36 * scale, { axis: 'y', seg: 6, res: 2 });
      block(B.plant, x + dx, (i === 1 ? 0.82 : 0.72) * scale, z, 0.22 * scale, 0.18 * scale, 0.20 * scale);
    }
  }
  plant(ex - 1.72, D / 2 - 0.28, 0.84);
  plant(ex + 1.72, D / 2 - 0.28, 0.76);

  finishCustomBounds();
  return { materials, textures: [await drawing(BUNDLE_ART, 512, 384)], bake: { strength: 0.15 } };
}
