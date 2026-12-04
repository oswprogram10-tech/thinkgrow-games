// Shared dance- and puppet-theatre family.  A keeps the left-right gable; B keeps
// the deeper front-to-back barrel vault and its solid arched end walls.
import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { drawing, plasterTexture, brickTexture, roofTexture, glassTexture } from '../../style.mjs';

const linear = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];

const SIGN_ART = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<rect width="512" height="512" fill="#efe5cf"/>
<g stroke="#f7e9c9" stroke-width="7">
 <rect x="5" y="5" width="246" height="118" rx="12" fill="#38675f"/><rect x="261" y="5" width="246" height="118" rx="12" fill="#426c83"/>
 <rect x="5" y="133" width="246" height="118" rx="12" fill="#76534d"/><rect x="261" y="133" width="246" height="118" rx="12" fill="#744a59"/>
 <rect x="5" y="261" width="246" height="112" rx="12" fill="#f8f0df"/><rect x="261" y="261" width="246" height="112" rx="12" fill="#f8f0df"/>
 <rect x="5" y="389" width="246" height="112" rx="12" fill="#f8f0df"/><rect x="261" y="389" width="246" height="112" rx="12" fill="#f8f0df"/>
</g>
<g fill="#fff6df" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-weight="bold">
 <text x="128" y="62" font-size="35">무용전용극장</text><text x="128" y="99" font-size="18">춤과 몸짓 · 공연중</text>
 <text x="384" y="62" font-size="35">무용전용극장</text><text x="384" y="99" font-size="18">마을 춤무대 · 제2관</text>
 <text x="128" y="190" font-size="39">인형극장</text><text x="128" y="227" font-size="18">인형들이 사는 무대</text>
 <text x="384" y="190" font-size="39">인형극장</text><text x="384" y="227" font-size="18">오늘의 인형극</text>
</g>
<g fill="#51473d" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-weight="bold">
 <text x="128" y="318" font-size="43">12-3</text><text x="384" y="318" font-size="43">12-3</text>
 <text x="128" y="446" font-size="43">공연중</text><text x="384" y="446" font-size="43">공연중</text>
 <text x="128" y="350" font-size="15">동네 문화시설</text><text x="384" y="350" font-size="15">동네 문화시설</text>
 <text x="128" y="478" font-size="15">어서 오세요</text><text x="384" y="478" font-size="15">어서 오세요</text>
</g></svg>`;

function stamp(mat, x, y, z, w, h, tile) {
  const p = decal(mat, x, y, z, w, h, '+z');
  const [tx, ty, tw, th] = tile;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (tx + p.uvs[i] * tw) / 512;
    p.uvs[i + 1] = (ty + p.uvs[i + 1] * th) / 512;
  }
  return p;
}

function customTri(material, a, b, c, normal, uvA = [0, 0], uvB = [1, 0], uvC = [1, 1]) {
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  if (cross(ab, ac).reduce((s, v, i) => s + v * normal[i], 0) < 0) [b, c, uvB, uvC] = [c, b, uvC, uvB];
  const ps = allParts();
  let p = ps[ps.length - 1];
  if (!p || p.material !== material || !p._custom) {
    p = { material, positions: [], normals: [], uvs: [], indices: [], _custom: true };
    ps.push(p);
  }
  const base = p.positions.length / 3;
  p.positions.push(...a, ...b, ...c); p.normals.push(...normal, ...normal, ...normal); p.uvs.push(...uvA, ...uvB, ...uvC); p.indices.push(base, base + 1, base + 2);
}

function finishCustom() {
  for (const p of allParts()) if (p._custom) {
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
    delete p._custom;
  }
}

// Solid cross-section extrusions used for the original roof silhouettes.
function extrudeYZ(material, x0, x1, points) {
  for (let i = 0; i < points.length; i++) {
    const [z0, y0] = points[i], [z1, y1] = points[(i + 1) % points.length];
    const verts = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]], dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dy, dz) || 1;
    const n = [0, dz / len, -dy / len], u = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    customTri(material, verts[0], verts[1], verts[2], n, u[0], u[1], u[2]); customTri(material, verts[0], verts[2], verts[3], n, u[0], u[2], u[3]);
  }
  for (const [x, nx] of [[x0, -1], [x1, 1]]) {
    const origin = [x, points[0][1], points[0][0]];
    for (let i = 1; i < points.length - 1; i++) customTri(material, origin, [x, points[i][1], points[i][0]], [x, points[i + 1][1], points[i + 1][0]], [nx, 0, 0], [points[0][0], points[0][1]], [points[i][0], points[i][1]], [points[i + 1][0], points[i + 1][1]]);
  }
}

function extrudeXYAlongZ(material, z0, z1, points) {
  for (let i = 0; i < points.length; i++) {
    const [x0, y0] = points[i], [x1, y1] = points[(i + 1) % points.length];
    const verts = [[x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0]], dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const n = [-dy / len, dx / len, 0], u = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
    customTri(material, verts[0], verts[1], verts[2], n, u[0], u[1], u[2]); customTri(material, verts[0], verts[2], verts[3], n, u[0], u[2], u[3]);
  }
  for (const [z, nz] of [[z0, -1], [z1, 1]]) {
    const origin = [points[0][0], points[0][1], z];
    for (let i = 1; i < points.length - 1; i++) customTri(material, origin, [points[i][0], points[i][1], z], [points[i + 1][0], points[i + 1][1], z], [0, 0, nz], [points[0][0], points[0][1]], [points[i][0], points[i][1]], [points[i + 1][0], points[i + 1][1]]);
  }
}

const block = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 1, res: 0 });

export default async function makeTheatre(row, kind) {
  const { w: W, d: D, h: H, entrance: e } = row, isB = row.short.includes('-b-v1');
  const puppet = kind === 'puppet';
  const look = puppet
    ? (isB ? { wall: [230, 190, 173], canopy: [119, 71, 91], door: [55, 45, 84], glass: [126, 190, 205], trim: [252, 230, 192], accent: [241, 182, 119] } : { wall: [242, 222, 171], canopy: [132, 91, 121], door: [76, 47, 79], glass: [121, 189, 202], trim: [255, 239, 201], accent: [228, 162, 115] })
    : (isB ? { wall: [186, 219, 228], canopy: [61, 115, 111], door: [32, 79, 90], glass: [121, 187, 205], trim: [248, 235, 204], accent: [229, 177, 110] } : { wall: [239, 225, 185], canopy: [112, 151, 93], door: [34, 103, 99], glass: [120, 190, 195], trim: [255, 241, 205], accent: [223, 173, 105] });
  const M = { wall: 0, gable: 1, roof: 2, tower: 3, trim: 4, glass: 5, frame: 6, door: 7, doorInset: 8, canopy: 9, art: 10, metal: 11, dark: 12, wood: 13, stone: 14, plant: 15, pot: 16, equip: 17, accent: 18 };
  const materials = [
    { name: 'Flat pastel theatre render', texture: 1 },
    { name: 'Warm gable and arch end walls', color: linear([250, 237, 204]) },
    { name: 'Deep blue-grey slate roof', texture: 3 },
    { name: 'Tall brick-red stage fly tower', texture: 2 },
    { name: 'Cream architectural trim and parapets', color: linear(look.trim) },
    { name: 'Clean flat turquoise window glass', texture: 4 },
    { name: 'Painted window frames', color: linear([246, 231, 197]) },
    { name: 'Dark saturated theatre doors', color: linear(look.door) },
    { name: 'Raised door panels', color: linear(look.accent) },
    { name: 'Full-width green entrance canopy', color: linear(look.canopy) },
    { name: 'Korean theatre signs and house plates', texture: 0 },
    { name: 'Powder-coated service metal', color: linear([101, 119, 119]) },
    { name: 'Vent, grille and recessed shadow', color: linear([48, 60, 63]) },
    { name: 'Warm timber details', color: linear([165, 119, 76]) },
    { name: 'Sandstone threshold and steps', color: linear([197, 174, 137]) },
    { name: 'Leafy planters', color: linear([76, 131, 78]) },
    { name: 'Terracotta pots', color: linear([190, 116, 79]) },
    { name: 'Air conditioner and roof ventilation housings', color: linear([185, 191, 180]) },
    { name: 'Warm brass accents and lamps', color: linear(look.accent) },
  ];

  // The source shell ends behind the lobby. Keeping that setback is what makes
  // the entrance read as a projecting theatre block rather than a flush door.
  const wallT = 0.18, xWall = W / 2 - 0.38, frontZ = e.z - 0.88, backZ = -D / 2 + 0.12;
  const eaveY = isB ? 3.98 : 3.53, ridgeY = isB ? 5.48 : 4.28, roofT = 0.16;
  // The entrance widths follow the original front-wall extents for each A/B shape.
  const portalW = puppet ? (isB ? 5.635 : 3.942) : (isB ? 5.366 : 3.762);
  const portalHalf = portalW / 2, portalFront = e.z - 0.125;
  const portalDepth = isB ? 1.65 : 1.10, portalBack = portalFront - portalDepth;
  const portalTop = 2.28, portalBottom = 0.18;
  const portalX0 = e.x - portalHalf, portalX1 = e.x + portalHalf;

  // Low foundation/floor, unpatterned and contained within the original roof footprint.
  block(M.stone, 0, 0.12, -0.01, W - 0.32, 0.24, D - 0.34);
  block(M.wall, 0, 0.235, -0.01, W - 0.56, 0.12, D - 0.56);
  const endMat = isB ? M.gable : M.wall;
  // Side and rear walls, with a broad low front wall cut around the projecting entry block.
  for (const sx of [-1, 1]) block(M.wall, sx * xWall, (0.24 + eaveY) / 2, (frontZ + backZ) / 2, wallT, eaveY - 0.24, frontZ - backZ);
  block(endMat, 0, (0.24 + eaveY) / 2, backZ, 2 * xWall - wallT, eaveY - 0.24, wallT);
  const insideLeft = -xWall + wallT / 2, insideRight = xWall - wallT / 2;
  const frontSideZ = frontZ - wallT / 2;
  if (portalX0 > insideLeft) block(endMat, (insideLeft + portalX0) / 2, (0.24 + eaveY) / 2, frontSideZ, portalX0 - insideLeft, eaveY - 0.24, wallT);
  if (portalX1 < insideRight) block(endMat, (portalX1 + insideRight) / 2, (0.24 + eaveY) / 2, frontSideZ, insideRight - portalX1, eaveY - 0.24, wallT);
  block(endMat, 0, (portalTop + eaveY) / 2, frontSideZ, 2 * xWall - wallT, eaveY - portalTop, wallT);

  const roofBack = backZ - 0.12, roofFront = frontZ + 0.12;
  if (!isB) {
    // A: true left-right ridge and two distinct slate slopes with triangular side gable ends.
    const roofMid = (roofBack + roofFront) / 2;
    extrudeYZ(M.roof, -W / 2, W / 2, [[roofBack, eaveY], [roofMid, ridgeY], [roofMid, ridgeY - roofT], [roofBack, eaveY - roofT]]);
    extrudeYZ(M.roof, -W / 2, W / 2, [[roofMid, ridgeY], [roofFront, eaveY], [roofFront, eaveY - roofT], [roofMid, ridgeY - roofT]]);
    for (const side of [-1, 1]) {
      const x = side * (W / 2 - 0.12);
      extrudeYZ(M.gable, x - 0.06, x + 0.06, [[roofBack + 0.10, eaveY - 0.03], [roofFront - 0.10, eaveY - 0.03], [roofMid, ridgeY - 0.10]]);
    }
    // Slim dark ridge cap follows the original ridge, without changing its profile.
    block(M.trim, 0, ridgeY - 0.005, roofMid, W - 0.08, 0.07, 0.11);
  } else {
    // B: the original barrel vault runs front-to-back and is filled by solid
    // cream arched end walls; it is not a shallow cap or a hipped roof.
    const half = W / 2, outer = [], inner = [], n = 14, archH = 1.50;
    for (let i = 0; i <= n; i++) { const x = -half + (2 * half * i) / n, y = eaveY + archH * Math.sqrt(Math.max(0, 1 - (x / half) ** 2)); outer.push([x, y]); inner.push([x, y - roofT]); }
    const shell = [...outer, ...inner.reverse()];
    extrudeXYAlongZ(M.roof, roofBack, roofFront, shell);
    // Solid cream front and rear arched end walls fill the barrel opening.
    const under = [...outer].reverse().map(([x, y]) => [x, y - roofT - 0.025]);
    const endWall = [[-half + 0.08, eaveY - 0.02], [half - 0.08, eaveY - 0.02], ...under.filter(([x]) => Math.abs(x) < half - 0.07)];
    extrudeXYAlongZ(M.gable, roofFront - 0.10, roofFront, endWall);
    extrudeXYAlongZ(M.gable, roofBack, roofBack + 0.10, endWall);
    // Three slim slate courses flow with the barrel instead of flattening the roof.
    for (const z of [roofBack + 0.18, (roofBack + roofFront) / 2, roofFront - 0.18]) {
      for (let i = 0; i < n; i++) {
        const a = outer[i], b = outer[i + 1], c = inner[i + 1], d = inner[i];
        const yoff = 0.022;
        customTri(M.roof, [a[0], a[1] + yoff, z - 0.025], [b[0], b[1] + yoff, z - 0.025], [c[0], c[1] + yoff, z - 0.025], [0, 1, 0]);
        customTri(M.roof, [a[0], a[1] + yoff, z + 0.025], [d[0], d[1] + yoff, z + 0.025], [c[0], c[1] + yoff, z + 0.025], [0, 1, 0]);
      }
    }
  }

  // Roof-edge gutters and downpipes, stopping at the eaves.
  for (const z of [-D / 2 + 0.10, D / 2 - 0.10]) {
    block(M.trim, 0, eaveY - 0.045, z, W - 0.20, 0.11, 0.12);
    for (const sx of [-1, 1]) {
      const x = sx * (xWall - 0.03);
      cylinder(M.metal, x, 2.05, z, 0.035, 3.78, { axis: 'y', seg: 8, res: 4 });
      for (const y of [0.33, 1.65, 3.35]) block(M.trim, x, y, z + (z > 0 ? 0.07 : -0.07), 0.12, 0.035, 0.035);
    }
  }

  // Tall brick-red fly tower with the source's cream parapet coping and inset flat slate top.
  // The measured width/depth and low base preserve the original landmark instead
  // of reducing it to a squat monitor.
  const tower = puppet
    ? (isB ? { w: 6.604, d: 2.923, z: -2.369, base: 4.05 } : { w: 6.194, d: 3.008, z: -2.265, base: 3.60 })
    : (isB ? { w: 6.313, d: 3.095, z: -2.548, base: 4.05 } : { w: 5.584, d: 2.951, z: -2.458, base: 3.60 });
  const towerW = tower.w, towerD = tower.d, towerZ = tower.z, towerBase = tower.base, rimH = 0.28, rimT = 0.10;
  const towerBodyTop = H - rimH;
  block(M.tower, 0, (towerBase + towerBodyTop) / 2, towerZ, towerW, towerBodyTop - towerBase, towerD);
  const rimY = H - rimH / 2;
  for (const sx of [-1, 1]) block(M.trim, sx * (towerW / 2 - rimT / 2), rimY, towerZ, rimT, rimH, towerD);
  for (const sz of [-1, 1]) block(M.trim, 0, rimY, towerZ + sz * (towerD / 2 - rimT / 2), towerW - 2 * rimT, rimH, rimT);
  block(M.roof, 0, H - 0.12, towerZ, towerW - 2 * rimT, 0.025, towerD - 2 * rimT);

  // Low wide roof ventilation boxes to the rear of the entry tower; never tall chimneys.
  for (const sx of [-1, 1]) {
    const x = sx * W * 0.34, z = -D * 0.32;
    let y;
    if (!isB) y = eaveY + Math.max(0, 1 - Math.abs(z - (roofBack + roofFront) / 2) / Math.max(0.001, (roofFront - roofBack) / 2)) * (ridgeY - eaveY) + 0.13;
    else y = eaveY + 1.50 * Math.sqrt(Math.max(0, 1 - (x / (W / 2)) ** 2)) + 0.12;
    block(M.equip, x, y, z, 0.95, 0.24, 0.76); block(M.roof, x, y + 0.13, z, 0.99, 0.025, 0.79);
    for (let i = 0; i < 4; i++) block(M.dark, x - 0.27 + i * 0.18, y, z + 0.391, 0.035, 0.16, 0.015);
  }

  // Three framed side windows on the visible long side, with ledges and small interior silhouettes.
  const sideX = xWall + wallT / 2;
  function sideWindow(z, y = 2.02) {
    const w = 1.02, h = 1.18, face = sideX + 0.018, t = 0.065;
    block(M.glass, face + 0.006, y, z, 0.024, h - 2 * t, w - 2 * t);
    for (const sz of [-1, 1]) block(M.frame, face + 0.025, y, z + sz * (w / 2 - t / 2), 0.07, h, t);
    for (const sy of [-1, 1]) block(M.frame, face + 0.025, y + sy * (h / 2 - t / 2), z, 0.07, t, w);
    block(M.frame, face + 0.052, y, z, 0.075, 0.045, h - 0.12);
    block(M.frame, face + 0.055, y - 0.12, z, 0.08, 0.045, w - 0.12);
    // A little visible theatre set and warm curtain edge in front of the opaque flat pane.
    for (const sz of [-1, 1]) block(M.accent, face + 0.07, y, z + sz * 0.32, 0.028, h - 0.18, 0.12);
    block(M.wood, face + 0.075, y - 0.28, z, 0.08, 0.10, 0.53);
    for (let i = 0; i < 3; i++) block(M.plant, face + 0.09, y - 0.13, z + (i - 1) * 0.16, 0.06, 0.20, 0.095);
    block(M.trim, face + 0.11, y - h / 2 - 0.08, z, 0.20, 0.10, w + 0.16);
  }
  for (const z of [-2.7, -0.25, 2.15]) sideWindow(z);

  // Opposite side service AC, mounted close to the wall and kept inside the exact catalog width.
  const acX = -sideX + 0.09, acZ = -1.75;
  block(M.metal, -sideX - 0.03, 2.28, acZ, 0.10, 0.09, 0.72);
  block(M.equip, acX, 2.56, acZ, 0.27, 0.56, 0.88);
  block(M.dark, acX - 0.14, 2.56, acZ, 0.015, 0.37, 0.58);
  cylinder(M.metal, acX - 0.15, 2.56, acZ - 0.13, 0.14, 0.02, { axis: 'x', seg: 10, res: 3 });
  for (let i = 0; i < 4; i++) block(M.metal, acX - 0.15, 2.41 + i * 0.10, acZ + 0.31, 0.02, 0.022, 0.23);

  // Projecting entry box: flat cream parapet roof, green full-width canopy, sign panel and window/door composition.
  const portalCenterZ = (portalBack + portalFront) / 2;
  for (const sx of [-1, 1]) block(M.wall, e.x + sx * (portalHalf - 0.07), (portalBottom + portalTop) / 2, portalCenterZ, 0.14, portalTop - portalBottom, portalDepth);
  block(M.wall, e.x, portalTop - 0.10, portalCenterZ, portalW, 0.20, portalDepth);
  const face = portalFront + 0.02, panelD = 0.10, panelZ = portalFront - panelD / 2;
  const paneY = 1.165, paneW = puppet ? (isB ? 1.296 : 1.037) : (isB ? 1.234 : 0.995), paneH = 1.10;
  const paneOffset = puppet ? (isB ? 1.691 : 1.183) : (isB ? 1.610 : 1.129);
  const paneBottom = paneY - paneH / 2, paneTop = paneY + paneH / 2;
  const doorY = 1.34, doorH = 2.16, doorW = 1.13, doorBottom = doorY - doorH / 2, doorTop = doorY + doorH / 2;
  const doorLeft = e.x - doorW / 2 - 0.05, doorRight = e.x + doorW / 2 + 0.05;
  const leftWindow = e.x - paneOffset, rightWindow = e.x + paneOffset;
  const leftWindowOuter = leftWindow - paneW / 2, leftWindowInner = leftWindow + paneW / 2;
  const rightWindowInner = rightWindow - paneW / 2, rightWindowOuter = rightWindow + paneW / 2;
  // The projecting block has a solid outer face with real window and door openings; their glass and leaves sit recessed.
  block(M.wall, e.x, (portalBottom + doorBottom) / 2, panelZ, portalW, doorBottom - portalBottom, panelD);
  block(M.wall, (portalX0 + doorLeft) / 2, (doorBottom + paneBottom) / 2, panelZ, doorLeft - portalX0, paneBottom - doorBottom, panelD);
  block(M.wall, (doorRight + portalX1) / 2, (doorBottom + paneBottom) / 2, panelZ, portalX1 - doorRight, paneBottom - doorBottom, panelD);
  for (const [x0, x1] of [[portalX0, leftWindowOuter], [leftWindowInner, doorLeft], [doorRight, rightWindowInner], [rightWindowOuter, portalX1]])
    if (x1 - x0 > 0.015) block(M.wall, (x0 + x1) / 2, (paneBottom + paneTop) / 2, panelZ, x1 - x0, paneTop - paneBottom, panelD);
  block(M.wall, e.x, (paneTop + portalTop) / 2, panelZ, portalW, portalTop - paneTop, panelD);
  for (const sx of [-1, 1]) {
     const x = e.x + sx * paneOffset;
    block(M.glass, x, paneY, face + 0.006, paneW - 0.12, paneH - 0.12, 0.025);
    for (const dx of [-1, 1]) block(M.frame, x + dx * (paneW / 2 - 0.04), paneY, face + 0.038, 0.08, paneH, 0.08);
    for (const dy of [-1, 1]) block(M.frame, x, paneY + dy * (paneH / 2 - 0.04), face + 0.038, paneW, 0.08, 0.08);
    block(M.frame, x, paneY, face + 0.062, 0.055, paneH - 0.14, 0.035);
    block(M.frame, x, paneY - 0.10, face + 0.062, paneW - 0.14, 0.045, 0.035);
    // Stage scenery and a lit display shelf sit just in front of the clean glass colour.
    block(M.wood, x, 1.13, face + 0.075, 0.86, 0.11, 0.035);
    for (let i = 0; i < 3; i++) block(M.accent, x + (i - 1) * 0.23, 1.38 + (i % 2) * 0.10, face + 0.092, 0.15, 0.24, 0.045);
    block(M.trim, x, paneY - paneH / 2 - 0.08, face + 0.07, paneW + 0.17, 0.10, 0.18);
  }
  // Two actual dark door leaves, with moulded panels, central meeting stile and a push bar.
  const doorLeafZ = e.z - 0.045;
  for (const sx of [-1, 1]) {
    const x = e.x + sx * (doorW / 4 + 0.012);
    block(M.door, x, doorY, doorLeafZ, doorW / 2, doorH, 0.09);
    for (const yy of [0.76, 1.78]) block(M.doorInset, x, yy, e.z + 0.010, doorW / 2 - 0.16, 0.65, 0.018);
    block(M.accent, x + sx * 0.17, 1.05, e.z + 0.024, 0.045, 0.16, 0.035);
  }
  block(M.trim, e.x, doorY, e.z + 0.035, 0.055, doorH + 0.12, 0.055);
  block(M.metal, e.x + 0.36, 1.06, e.z + 0.045, 0.24, 0.055, 0.035);

  // Boxed entry roof and cream parapet retain the projecting landmark; canopy spans the original doorway width.
  const entryRoofY = 2.42, canopyW = portalW + 0.40, canopyD = D / 2 - portalFront, canopyZ = portalFront + canopyD / 2;
  block(M.trim, e.x, entryRoofY - 0.06, portalCenterZ, portalW + 0.12, 0.12, portalDepth + 0.08);
  block(M.roof, e.x, entryRoofY + 0.015, portalCenterZ, portalW - 0.16, 0.025, portalDepth - 0.08);
  for (const sx of [-1, 1]) block(M.trim, e.x + sx * (portalW / 2 - 0.06), entryRoofY + 0.035, portalCenterZ, 0.12, 0.07, portalDepth + 0.06);
  block(M.canopy, e.x, 2.52, canopyZ, canopyW, 0.20, canopyD);
  block(M.accent, e.x, 2.38, D / 2 - 0.04, canopyW, 0.065, 0.08);
  for (const sx of [-1, 1]) {
    const x = e.x + sx * (canopyW * 0.42);
    block(M.metal, x, 2.28, portalFront - 0.01, 0.07, 0.40, 0.075);
    block(M.trim, x, 2.08, portalFront + 0.045, 0.055, 0.05, 0.16);
  }
  const artTile = puppet ? (isB ? [256, 128, 256, 128] : [0, 128, 256, 128]) : (isB ? [256, 0, 256, 128] : [0, 0, 256, 128]);
  const signW = puppet ? 2.95 : 3.40, signY = 2.82, signZ = portalFront + 0.145;
  block(M.canopy, e.x, signY, portalFront + 0.06, signW + 0.20, 0.44, 0.16);
  stamp(M.art, e.x, signY, signZ, signW, 0.42, artTile);
  for (const sx of [-1, 1]) block(M.accent, e.x + sx * (signW / 2 + 0.08), signY, signZ - 0.02, 0.055, 0.45, 0.08);

  // Address plaque, door lamps, a little venue motif, and discreet wall speakers.
  const numberTile = puppet ? (isB ? [256, 256, 256, 128] : [0, 256, 256, 128]) : (isB ? [256, 384, 256, 128] : [0, 384, 256, 128]);
  block(M.trim, e.x + 0.92, 0.60, portalFront + 0.06, 0.46, 0.22, 0.075);
  stamp(M.art, e.x + 0.92, 0.60, portalFront + 0.104, 0.40, 0.16, numberTile);
  for (const sx of [-1, 1]) {
    const x = e.x + sx * 2.20;
    block(M.dark, x, 2.78, portalFront + 0.07, 0.30, 0.36, 0.18);
    cylinder(M.dark, x, 2.78, portalFront + 0.171, 0.075, 0.015, { axis: 'z', seg: 10, res: 2 });
    block(M.metal, x, 2.15, portalFront + 0.07, 0.08, 0.15, 0.08);
    block(M.accent, x, 2.13, portalFront + 0.12, 0.12, 0.12, 0.04);
  }

  // Two compact steps, pots, and a timber bench stay on the entrance apron within the catalog depth.
  block(M.stone, e.x, 0.11, e.z + 0.13, 1.42, 0.22, 0.32);
  block(M.stone, e.x, 0.055, e.z + 0.32, 1.58, 0.11, 0.22);
  const plantLimit = W / 2 - 0.25;
  for (const x of [Math.max(-plantLimit, portalX0 - 0.25), Math.min(plantLimit, portalX1 + 0.25)]) {
    const z = e.z - 0.12;
    cylinder(M.pot, x, 0.17, z, 0.18, 0.32, { axis: 'y', seg: 10, res: 3 });
    cylinder(M.trim, x, 0.34, z, 0.20, 0.06, { axis: 'y', seg: 10, res: 3 });
    for (let i = 0; i < 3; i++) {
      const dx = (i - 1) * 0.12;
      cylinder(M.plant, x + dx, 0.53, z, 0.018, 0.34, { axis: 'y', seg: 6, res: 3 });
      block(M.plant, x + dx, 0.72 + (i === 1 ? 0.10 : 0), z, 0.19, 0.17, 0.18);
    }
  }
  const benchX = Math.max(-W / 2 + 0.65, Math.min(W / 2 - 0.65, portalX1 + 1.85)), benchZ = e.z + 0.25;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) block(M.metal, benchX + sx * 0.44, 0.24, benchZ + sz * 0.07, 0.045, 0.42, 0.045);
  for (const dz of [-0.07, 0, 0.07]) block(M.wood, benchX, 0.47, benchZ + dz, 1.00, 0.065, 0.06);
  block(M.wood, benchX, 0.68, benchZ - 0.075, 1.00, 0.085, 0.045);

  // Paired neighbourhood sorting bins sit beside the entrance, using the wider side of the offset B frontage.
  const binCenter = portalX0 - insideLeft > 1.0 ? portalX0 - 0.45 : portalX1 + 0.60;
  for (const dx of [-0.19, 0.19]) {
    const x = binCenter + dx, z = e.z + 0.255;
    block(M.dark, x, 0.34, z, 0.34, 0.64, 0.34);
    block(M.equip, x, 0.68, z, 0.36, 0.08, 0.36);
    block(M.trim, x, 0.735, z, 0.22, 0.025, 0.23);
    block(M.accent, x, 0.38, z + 0.176, 0.18, 0.11, 0.018);
  }

  finishCustom();
  return {
    materials,
    textures: [
      await drawing(SIGN_ART, 512, 512),
      await plasterTexture(look.wall, { size: 256, seed: puppet ? 97 : 93 }),
      await brickTexture([178, 91, 69], { size: 256, rows: 12, seed: puppet ? 89 : 87 }),
      await roofTexture([65, 86, 92], { size: 256, rows: 8, seed: isB ? 105 : 103 }),
      await glassTexture({ tint: look.glass, size: 128, seed: puppet ? 117 : 113 }),
    ],
    bake: { strength: 0.15 },
  };
}
