// Original-derived performance halls: A has an x ridge; B has a front-to-back barrel vault.
import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE, brickTexture, drawing, woodTexture } from '../../style.mjs';

const linear = c => [...c.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const darken = (a, t) => a.map(v => v * t);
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
 <text x="128" y="292" font-size="30">12-3</text>
 <text x="128" y="321" font-size="15">동네 문화시설</text>
</g>
<rect x="36" y="335" width="184" height="35" rx="5" fill="#356c66"/>
<text x="128" y="360" fill="#fff3d7" font-size="23" text-anchor="middle" font-family="WenQuanYi Zen Hei">공연중</text>
<g transform="translate(256 256)">
 <rect x="5" y="5" width="118" height="118" rx="6" fill="#fff0cc" stroke="#ce966f" stroke-width="3"/>
 <text x="64" y="25" fill="#315c61" text-anchor="middle" font-size="14" font-family="WenQuanYi Zen Hei">오늘의 무대</text>
 <rect x="17" y="34" width="94" height="65" fill="#315c61"/>
 <path d="M17 34H48L37 67L17 91ZM111 34H80L91 67L111 91Z" fill="#cf826e"/>
 <path d="M21 96H107M25 100H103" stroke="#ceae70" stroke-width="3"/>
 <circle cx="64" cy="52" r="8" fill="#f0dea0"/><path d="M64 61V85M64 67L48 77M64 67L80 77M64 84L55 94M64 84L73 94" stroke="#f0dea0" stroke-width="4"/>
 <text x="64" y="116" fill="#315c61" text-anchor="middle" font-size="13" font-family="WenQuanYi Zen Hei">우리 동네 소극장</text>
</g>
<g transform="translate(384 256)">
 <rect x="5" y="5" width="118" height="118" rx="6" fill="#fff0cc" stroke="#ce966f" stroke-width="3"/>
 <text x="64" y="25" fill="#405f75" text-anchor="middle" font-size="15" font-family="WenQuanYi Zen Hei">풍류마당</text>
 <circle cx="64" cy="66" r="33" fill="#b2decd"/>
 <path d="M30 43L59 55L97 43V89L59 77L30 89Z" fill="#ce9678" stroke="#725547" stroke-width="3"/>
 <path d="M32 48L94 84M32 84L94 48M32 59L94 73M32 73L94 59" stroke="#f0dea0" stroke-width="2"/>
 <ellipse cx="30" cy="66" rx="7" ry="23" fill="#f2ead6" stroke="#725547" stroke-width="2"/>
 <ellipse cx="97" cy="66" rx="7" ry="23" fill="#f2ead6" stroke="#725547" stroke-width="2"/>
 <path d="M30 35L95 28M34 29L90 38" stroke="#725547" stroke-width="3"/>
 <text x="64" y="116" fill="#405f75" text-anchor="middle" font-size="13" font-family="WenQuanYi Zen Hei">우리 가락 국악공연</text>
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
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  if (cross.reduce((s, v, i) => s + v * normal[i], 0) < 0) [b, c, uvB, uvC] = [c, b, uvC, uvB];
  const parts = allParts();
  let part = parts[parts.length - 1];
  if (!part || part.material !== material || !part._custom) {
    part = { material, positions: [], normals: [], uvs: [], indices: [], _custom: true };
    parts.push(part);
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

// Closed convex profile in (z,y), extruded along x. Normals face out of a clockwise profile.
function extrudeYZ(material, x0, x1, points) {
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const [z0, y0] = points[i], [z1, y1] = points[(i + 1) % n];
    const v = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z1], [x0, y1, z1]];
    const dy = y1 - y0, dz = z1 - z0, len = Math.hypot(dy, dz) || 1;
    const normal = [0, dz / len, -dy / len];
    const uv = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    addTriangle(material, v[0], v[1], v[2], normal, uv[0], uv[1], uv[2]);
    addTriangle(material, v[0], v[2], v[3], normal, uv[0], uv[2], uv[3]);
  }
  for (const [x, nx] of [[x0, -1], [x1, 1]]) for (let i = 1; i < n - 1; i++) {
    const v = [points[0], points[i], points[i + 1]];
    addTriangle(material, ...v.map(([z, y]) => [x, y, z]), [nx, 0, 0], ...v.map(([z, y]) => [z, y]));
  }
}

// Closed counterclockwise profile in (x,y), extruded from back to front along z.
function extrudeXYAlongZ(material, z0, z1, points) {
  const n = points.length;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = points[i], [x1, y1] = points[(i + 1) % n];
    const v = [[x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0]];
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
    const normal = [dy / len, -dx / len, 0];
    const uv = [[x0, z0], [x0, z1], [x1, z1], [x1, z0]];
    addTriangle(material, v[0], v[1], v[2], normal, uv[0], uv[1], uv[2]);
    addTriangle(material, v[0], v[2], v[3], normal, uv[0], uv[2], uv[3]);
  }
  for (const [z, nz] of [[z0, -1], [z1, 1]]) for (let i = 1; i < n - 1; i++) {
    const v = [points[0], points[i], points[i + 1]];
    addTriangle(material, ...v.map(([x, y]) => [x, y, z]), [0, 0, nz], ...v);
  }
}

function block(m, x, y, z, w, h, d, uv = 1) {
  return box(m, x, y, z, w, h, d, { uv, res: 0 });
}

function softBlock(m, x, y, z, w, h, d, radius) {
  return roundedBox(m, x, y, z, w, h, d, radius, { seg: 1, res: 3, uv: 1 });
}

export default async function makeVenue(row, venue) {
  const { w: W, d: D, h: H, entrance: e } = row;
  const isB = row.short.includes('-b-v1'), gugak = venue === 'gugak';
  const wallColor = gugak
    ? (isB ? PALETTE.sky : mix(PALETTE.butter, PALETTE.sand, 0.25))
    : (isB ? mix(PALETTE.peach, PALETTE.clay, 0.2) : mix(PALETTE.butter, PALETTE.cream, 0.45));
  const doorColor = gugak && isB ? darken(mix(PALETTE.clay, PALETTE.blush, 0.5), 0.47)
    : isB ? darken(PALETTE.navy, 0.74) : darken(PALETTE.teal, 0.65);
  const B = {
    wall: 0, roof: 1, edge: 2, trim: 3, stone: 4, glass: 5, curtain: 6, door: 7, metal: 8, wood: 9,
    canopy: 10, art: 11, accent: 12, dark: 13, plant: 14, pot: 15, equip: 16, brick: 17, top: 18, cream: 19,
  };
  const materials = [
    { name: 'Clear flat pastel hall render', color: linear(wallColor) },
    { name: 'Original blue slate roof', color: [0.12214, 0.17789, 0.20156, 1] },
    { name: 'Standing seams and gutter edges', color: linear(mix(PALETTE.navy, PALETTE.teal, 0.36)) },
    { name: 'Original-thickness cream sashes and coping', color: linear(mix(PALETTE.cream, PALETTE.butter, 0.24)) },
    { name: 'Warm sandstone plinths and steps', color: linear(PALETTE.sand) },
    { name: 'Original flat opaque green glass', color: [0.3467, 0.62396, 0.55834, 1] },
    { name: 'Warm curtain edges', color: linear(PALETTE.butter) },
    { name: 'Saturated double entrance door', color: linear(doorColor) },
    { name: 'Matte steel brackets and downpipes', color: linear(darken(PALETTE.teal, 0.68)) },
    { name: 'Oak bench and traditional lattice', texture: 2 },
    { name: 'Preserved full-width green canopy', color: [0.28315, 0.36625, 0.18116, 1] },
    { name: 'Shared Korean signage atlas', texture: 0 },
    { name: 'Brass handles and warm lights', color: linear(PALETTE.brass) },
    { name: 'Grilles and door centre seam', color: linear(PALETTE.charcoal) },
    { name: 'Potted green leaves', color: linear(darken(PALETTE.sage, 0.72)) },
    { name: 'Clay plant pots', color: linear(PALETTE.clay) },
    { name: 'Vent and AC powder coat', color: linear(PALETTE.steel) },
    { name: 'Warm brick fly tower', texture: 1 },
    { name: 'Inset flat roofs', color: [0.12214, 0.17789, 0.20156, 1] },
    { name: 'Cream entrance block and solid roof end walls', color: linear(mix(PALETTE.cream, PALETTE.butter, 0.42)) },
  ];

  // Source proportions include the original asymmetry about the catalog centre.
  const cx = isB ? -0.0225 : -0.06, ex = e.x, ez = e.z;
  const mainW = W - (isB ? 0.345 : 0.27), mainD = D - (isB ? 1.85 : 1.62);
  const backZ = -D / 2 + (isB ? 0.15 : 0.195), frontZ = ez - (isB ? 1.25 : 0.975);
  const cz = (backZ + frontZ) / 2, leftX = cx - mainW / 2, rightX = cx + mainW / 2;
  const eave = isB ? 3.98 : 3.53, wallT = 0.20;
  const roofW = W - (isB ? 0.045 : 0.17), roofBack = -D / 2, roofFront = ez - (isB ? 1.10 : 0.78);
  const roofCZ = (roofBack + roofFront) / 2;
  block(B.stone, cx, 0.10, cz, mainW + 0.15, 0.16, mainD + 0.15);
  block(B.cream, cx, 0.20, cz, mainW - 0.10, 0.04, mainD - 0.10);
  for (const x of [leftX + wallT / 2, rightX - wallT / 2]) {
    block(B.wall, x, (eave + 0.18) / 2, cz, wallT, eave - 0.18, mainD);
  }
  const rearDoorX = cx - mainW * 0.27, rearDoorTop = 1.98;
  for (const [a, b] of [[leftX + wallT, rearDoorX - 0.48], [rearDoorX + 0.48, rightX - wallT]]) {
    block(B.wall, (a + b) / 2, (eave + 0.18) / 2, backZ + wallT / 2, b - a, eave - 0.18, wallT);
  }
  block(B.wall, rearDoorX, (eave + rearDoorTop) / 2, backZ + wallT / 2, 0.96, eave - rearDoorTop, wallT);
  // Main wall joins the vestibule, with a connecting doorway behind its outer door.
  const innerL = leftX + wallT, innerR = rightX - wallT;
  for (const [a, b] of [[innerL, ex - 0.46], [ex + 0.46, innerR]]) {
    block(B.wall, (a + b) / 2, 1.005, frontZ - wallT / 2, b - a, 1.65, wallT);
  }
  block(B.wall, cx, (eave + 1.83) / 2, frontZ - wallT / 2, mainW - 2 * wallT, eave - 1.83, wallT);

  if (!isB) {
    // Original low gable: 0.70 m rise, left-right ridge, and two slopes only.
    const ridgeY = 4.23, thick = 0.11;
    const roofProfile = [[roofBack, eave], [roofCZ, ridgeY], [roofFront, eave],
      [roofFront, eave - thick], [roofCZ, ridgeY - thick], [roofBack, eave - thick]];
    // Use two convex strips rather than a concave triangle fan over the roof thickness.
    extrudeYZ(B.roof, cx - roofW / 2, cx + roofW / 2, [roofProfile[0], roofProfile[1], roofProfile[4], roofProfile[5]]);
    extrudeYZ(B.roof, cx - roofW / 2, cx + roofW / 2, [roofProfile[1], roofProfile[2], roofProfile[3], roofProfile[4]]);
    const endProfile = [[backZ, eave - thick], [frontZ, eave - thick],
      [frontZ, ridgeY - thick - (frontZ - roofCZ) / (roofFront - roofCZ) * 0.70],
      [roofCZ, ridgeY - thick],
      [backZ, ridgeY - thick - (roofCZ - backZ) / (roofCZ - roofBack) * 0.70]];
    // extrudeYZ expects clockwise points, unlike the counterclockwise cap profile above.
    for (const x of [leftX, rightX - wallT]) extrudeYZ(B.cream, x, x + wallT, [...endProfile].reverse());
    block(B.edge, cx, 4.264, roofCZ, roofW, 0.068, 0.10);
    const roofDepth = roofFront - roofBack, slopeAngle = Math.atan2(0.70, roofDepth / 2) * 180 / Math.PI;
    for (const side of [-1, 1]) {
      const z = roofCZ + side * roofDepth / 4, y = eave + 0.35;
      for (let i = 1; i < 8; i++) {
        const x = cx - roofW / 2 + i * roofW / 8;
        const seam = block(B.edge, x, y + 0.008, z, 0.018, 0.016, Math.hypot(roofDepth / 2, 0.70) - 0.025);
        transform(seam, { rotX: side * slopeAngle, about: [x, y + 0.008, z] });
      }
    }
  } else {
    // Original barrel: 16 segments, radius roofW/2, full 1.50 m rise, carried along z.
    const arch = Array.from({ length: 17 }, (_, i) => {
      const angle = Math.PI * i / 16;
      return [cx + Math.cos(angle) * roofW / 2, eave + Math.sin(angle) * 1.50];
    });
    // Individual closed strips avoid triangulating a concave thin arch as a triangle fan.
    for (let i = 0; i < arch.length - 1; i++) {
      const a = arch[i], b = arch[i + 1];
      extrudeXYAlongZ(B.roof, roofBack, roofFront, [a, b, [b[0], b[1] - 0.10], [a[0], a[1] - 0.10]]);
    }
    const endProfile = [[cx - roofW / 2, eave - 0.12], [cx + roofW / 2, eave - 0.12],
      ...arch.map(([x, y]) => [x, y - 0.105])];
    for (const [z0, z1] of [[roofBack + 0.012, backZ + 0.18], [frontZ - 0.18, roofFront - 0.012]]) {
      extrudeXYAlongZ(B.cream, z0, z1, endProfile);
    }
    // Longitudinal seams follow the barrel without changing its silhouette.
    for (const i of [2, 4, 6, 8, 10, 12, 14]) {
      const [x, y] = arch[i];
      block(B.edge, x, y + 0.009, roofCZ, 0.022, 0.018, roofFront - roofBack - 0.04);
    }
  }

  // Original fly tower: 2.60 m walls, rear position, and 0.28 m cream parapet.
  const towerW = mainW * 0.65, towerD = mainD * 0.38, towerZ = cz - mainD * 0.25;
  const towerBase = H - 2.88, towerTop = H - 0.28;
  block(B.stone, cx, towerBase - 0.08, towerZ, towerW + 0.15, 0.16, towerD + 0.15);
  block(B.brick, cx, (towerBase + towerTop) / 2, towerZ, towerW, 2.60, towerD, 1.80);
  block(B.top, cx, towerTop + 0.065, towerZ, towerW + 0.40, 0.13, towerD + 0.40);
  for (const sx of [-1, 1]) block(B.trim, cx + sx * (towerW / 2 + 0.20), H - 0.14, towerZ, 0.10, 0.28, towerD + 0.40);
  for (const sz of [-1, 1]) block(B.trim, cx, H - 0.14, towerZ + sz * (towerD / 2 + 0.20), towerW + 0.40, 0.28, 0.10);
  // A shallow ventilation box rests on the inset roof, below the original parapet height.
  const ventX = cx + towerW * 0.19, ventZ = towerZ - towerD * 0.17;
  block(B.equip, ventX, H - 0.10, ventZ, 1.45, 0.10, 0.60);
  softBlock(B.top, ventX, H - 0.043, ventZ, 1.50, 0.034, 0.63, 0.009);
  for (let i = 0; i < 6; i++) block(B.dark, ventX - 0.51 + i * 0.20, H - 0.10, ventZ + 0.306, 0.025, 0.06, 0.012);

  // Original projecting entrance, wider and left-offset in B, with its own flat roof.
  const vestibuleW = mainW * (isB ? 0.60 : 0.45), vestibuleD = isB ? 1.60 : 0.95;
  const vestibuleFront = ez - (isB ? 0.10 : 0.20), vestibuleBack = vestibuleFront - vestibuleD;
  const vestibuleZ = (vestibuleFront + vestibuleBack) / 2, vl = ex - vestibuleW / 2, vr = ex + vestibuleW / 2;
  block(B.stone, ex, 0.10, vestibuleZ, vestibuleW + 0.15, 0.16, vestibuleD + 0.15);
  for (const x of [vl + 0.08, vr - 0.08]) block(B.cream, x, 1.23, vestibuleZ, 0.16, 2.10, vestibuleD);
  const winW = vestibuleW * 0.23, winH = 1.10, winY = 1.165;
  const winXs = [ex - vestibuleW * 0.30, ex + vestibuleW * 0.30];
  const openings = [[ex - 0.44, ex + 0.44, 0.18, 1.91], ...winXs.map(x => [x - winW / 2, x + winW / 2, 0.615, 1.715])].sort((a, b) => a[0] - b[0]);
  let cursor = vl + 0.16;
  for (const [a, b, bottom, top] of openings) {
    if (a > cursor) block(B.cream, (cursor + a) / 2, 1.23, vestibuleFront - 0.08, a - cursor, 2.10, 0.16);
    if (bottom > 0.18) block(B.cream, (a + b) / 2, (bottom + 0.18) / 2, vestibuleFront - 0.08, b - a, bottom - 0.18, 0.16);
    block(B.cream, (a + b) / 2, (top + 2.28) / 2, vestibuleFront - 0.08, b - a, 2.28 - top, 0.16);
    cursor = b;
  }
  if (cursor < vr - 0.16) block(B.cream, (cursor + vr - 0.16) / 2, 1.23, vestibuleFront - 0.08, vr - 0.16 - cursor, 2.10, 0.16);
  const flatD = isB ? 1.90 : 1.35, flatZ = ez - flatD / 2;
  block(B.top, ex, 2.345, flatZ, vestibuleW + 0.40, 0.13, flatD);
  for (const sx of [-1, 1]) block(B.trim, ex + sx * (vestibuleW / 2 + 0.20), 2.42, flatZ, 0.10, 0.28, flatD);
  for (const sz of [-1, 1]) block(B.trim, ex, 2.42, flatZ + sz * flatD / 2, vestibuleW + 0.40, 0.28, 0.10);

  // Clean flat source-colour glass; small interior silhouettes sit inside the sash recess.
  function windowFront(x, y, w, h, z) {
    if (!isB) {
      for (const sx of [-1, 1]) block(B.cream, x + sx * (w / 2 + 0.0325), y, vestibuleFront + 0.035, 0.065, h + 0.13, 0.09);
      for (const sy of [-1, 1]) block(B.cream, x, y + sy * (h / 2 + 0.0325), vestibuleFront + 0.035, w, 0.065, 0.09);
    }
    block(B.glass, x, y, z + 0.018, w, h, 0.020);
    for (const sx of [-1, 1]) block(B.trim, x + sx * (w / 2 + 0.0325), y, z + 0.025, 0.065, h + 0.13, 0.075);
    for (const sy of [-1, 1]) block(B.trim, x, y + sy * (h / 2 + 0.0325), z + 0.025, w, 0.065, 0.075);
    for (const sx of [-1, 1]) block(B.curtain, x + sx * (w / 2 - 0.06), y, z + 0.038, 0.09, h - 0.02, 0.012);
    block(B.wood, x, y - h / 2 + 0.09, z + 0.043, w * 0.54, 0.06, 0.025);
    for (let i = 0; i < 3; i++) block(i === 1 ? B.door : B.accent, x + (i - 1) * w * 0.16, y - h / 2 + 0.22, z + 0.043, 0.075, 0.20, 0.025);
    block(B.trim, x, y, z + 0.061, 0.035, h, 0.024);
    block(B.trim, x, y - 0.05, z + 0.063, w, 0.035, 0.024);
    block(B.trim, x, y - h / 2 - 0.07, z + 0.045, w + 0.22, 0.07, 0.19);
    if (gugak) {
      for (const dx of [-w * 0.25, w * 0.25]) block(B.wood, x + dx, y + h * 0.30, z + 0.067, 0.025, h * 0.40, 0.020);
      block(B.wood, x, y + h * 0.30, z + 0.068, w, 0.025, 0.020);
    }
  }
  for (const x of winXs) windowFront(x, winY, winW, winH, vestibuleFront + (isB ? -0.023 : 0.080));

  function windowSide(z) {
    const w = mainD * 0.17, h = 0.65, y = 2.39, x = rightX + 0.0325;
    block(B.glass, rightX + 0.052, y, z, 0.02, h, w);
    for (const sz of [-1, 1]) block(B.trim, x, y, z + sz * (w / 2 + 0.0325), 0.075, h + 0.13, 0.065);
    for (const sy of [-1, 1]) block(B.trim, x, y + sy * (h / 2 + 0.0325), z, 0.075, 0.065, w);
    for (const sz of [-1, 1]) block(B.curtain, rightX + 0.073, y, z + sz * (w / 2 - 0.055), 0.012, h - 0.02, 0.085);
    block(B.trim, rightX + 0.087, y, z, 0.024, h, 0.035);
    block(B.trim, rightX + 0.089, y - 0.05, z, 0.024, 0.035, w);
    block(B.wood, rightX + 0.073, y - 0.23, z, 0.022, 0.055, w * 0.50);
    block(B.accent, rightX + 0.076, y - 0.15, z - 0.13, 0.025, 0.11, 0.075);
    // Outer sill edge is the catalog +x bound, as in the original.
    block(B.trim, rightX + 0.10, 1.995, z, 0.19, 0.07, w + 0.22);
  }
  for (const t of [0.20, 0.50, 0.80]) windowSide(backZ + mainD * t);

  // Two dark leaves face +z at the exact catalog entrance plane, with deep jambs and brass pulls.
  const doorH = 1.65, doorY = 0.18 + doorH / 2;
  block(B.dark, ex, doorY, ez - 0.06, 0.74, doorH, 0.04);
  for (const sx of [-1, 1]) {
    block(B.door, ex + sx * 0.185, doorY, ez - 0.035, 0.35, doorH, 0.07);
    if (!isB) block(B.cream, ex + sx * 0.40, (1.91 + 0.18) / 2, ez - 0.145, 0.08, 1.73, 0.11);
    block(B.trim, ex + sx * 0.40, (1.91 + 0.18) / 2, ez - 0.040, 0.08, 1.73, 0.12);
    block(B.accent, ex + sx * 0.065, 1.02, ez + 0.027, 0.022, 0.39, 0.025);
    block(B.accent, ex + sx * 0.19, 0.54, ez + 0.008, 0.23, 0.025, 0.016);
  }
  block(B.trim, ex, 1.87, ez - 0.040, 0.72, 0.08, 0.12);
  if (!isB) block(B.cream, ex, 1.87, ez - 0.145, 0.72, 0.08, 0.11);
  // Small performance notice mounts on the left leaf, above its handle.
  block(B.trim, ex - 0.185, 1.46, ez + 0.010, 0.28, 0.13, 0.020);
  artStamp(B.art, ex - 0.185, 1.46, ez + 0.025, 0.25, 0.10, '+z', [34, 333, 188, 39]);
  block(B.stone, ex, 0.07, ez + 0.08, 0.94, 0.14, 0.24);
  block(B.stone, ex, 0.04, ez + 0.22, 1.04, 0.08, 0.24);
  block(B.trim, ex, 0.16, ez - 0.025, 0.88, 0.04, 0.29);
  // Full original canopy: same height, depth, green colour, and entrance-relative width.
  block(B.canopy, ex, 2.115, ez + 0.10, vestibuleW + 0.25, 0.13, 0.70);
  block(B.trim, ex, 2.073, D / 2 - 0.012, vestibuleW + 0.25, 0.032, 0.024);
  for (const x of [vl + 0.18, vr - 0.18]) {
    block(B.metal, x, 1.98, vestibuleFront + 0.04, 0.045, 0.18, 0.08);
    block(B.metal, x, 2.025, ez + 0.08, 0.045, 0.05, 0.35);
  }
  if (!gugak) for (let i = -2; i <= 2; i++) block(B.accent, ex + i * 0.31, 2.033, ez + 0.34, 0.05, 0.032, 0.05);

  // Sign attaches to the vestibule parapet; its print is offset 5 mm from the backing.
  const signW = gugak ? 2.60 : 2.40, signY = 2.71, signZ = ez - 0.075;
  block(B.door, ex, signY, signZ, signW + 0.10, 0.72, 0.09);
  const tile = gugak ? [isB ? 256 : 0, 128, 256, 120] : [isB ? 256 : 0, 0, 256, 120];
  artStamp(B.art, ex, signY, signZ + 0.050, signW, 0.64, '+z', tile);
  for (const sx of [-1, 1]) {
    block(B.accent, ex + sx * (signW / 2 + 0.035), signY, signZ + 0.01, 0.04, 0.72, 0.07);
    block(B.metal, ex + sx * 0.60, 2.48, ez - 0.04, 0.07, 0.18, 0.11);
    block(B.metal, ex + sx * 0.58, 1.88, vestibuleFront + 0.02, 0.08, 0.16, 0.06);
    block(B.accent, ex + sx * 0.58, 1.88, vestibuleFront + 0.065, 0.11, 0.12, 0.04);
  }
  block(B.trim, ex - 0.84, 1.89, vestibuleFront + 0.035, 0.36, 0.22, 0.06);
  artStamp(B.art, ex - 0.84, 1.89, vestibuleFront + 0.070, 0.32, 0.17, '+z', [24, 264, 208, 62]);

  const posterX = isB ? (vr + rightX) / 2 : rightX - 0.86;
  block(B.wood, posterX, 1.79, frontZ + 0.035, 0.74, 0.94, 0.07);
  artStamp(B.art, posterX, 1.79, frontZ + 0.075, 0.64, 0.82, '+z', [gugak ? 384 : 256, 256, 128, 128]);

  // Real rear service doorway: aperture, frame, separate leaf, kick plate, handle, lamp, and a grounded step.
  block(B.door, rearDoorX, 1.06, backZ + 0.012, 0.80, 1.76, 0.065);
  for (const sx of [-1, 1]) block(B.trim, rearDoorX + sx * 0.44, 1.08, backZ - 0.012, 0.08, 1.80, 0.10);
  block(B.trim, rearDoorX, 1.94, backZ - 0.012, 0.80, 0.08, 0.10);
  block(B.metal, rearDoorX, 0.39, backZ - 0.027, 0.70, 0.22, 0.014);
  block(B.accent, rearDoorX - 0.26, 1.03, backZ - 0.043, 0.035, 0.25, 0.025);
  block(B.stone, rearDoorX, 0.09, backZ - 0.025, 1.02, 0.18, 0.23);
  block(B.metal, rearDoorX, 2.19, backZ - 0.015, 0.24, 0.11, 0.05);
  block(B.curtain, rearDoorX, 2.19, backZ - 0.048, 0.19, 0.065, 0.025);
  for (const dx of [0.02, 0.28]) {
    const vx = cx + mainW * dx;
    block(B.equip, vx, eave - 0.50, backZ - 0.021, 0.70, 0.29, 0.042);
    for (let i = 0; i < 4; i++) block(B.dark, vx, eave - 0.59 + i * 0.06, backZ - 0.047, 0.57, 0.018, 0.010);
  }

  // Bracket-mounted side AC below the first high window, all inside the original sills' extent.
  const acZ = backZ + 0.61, acY = 1.20;
  for (const dz of [-0.27, 0.27]) block(B.metal, rightX + 0.09, acY - 0.31, acZ + dz, 0.18, 0.05, 0.045);
  softBlock(B.equip, rightX + 0.085, acY, acZ, 0.17, 0.56, 0.82, 0.025);
  block(B.dark, rightX + 0.177, acY, acZ - 0.12, 0.014, 0.38, 0.38);
  cylinder(B.metal, rightX + 0.184, acY, acZ - 0.12, 0.16, 0.012, { axis: 'x', seg: 12, res: 3 });
  for (const angle of [0, 90]) {
    const blade = block(B.dark, rightX + 0.191, acY, acZ - 0.12, 0.008, 0.25, 0.027);
    transform(blade, { rotX: angle + 25, about: [rightX + 0.191, acY, acZ - 0.12] });
  }
  for (let i = 0; i < 5; i++) block(B.metal, rightX + 0.181, acY - 0.16 + i * 0.08, acZ + 0.25, 0.015, 0.022, 0.22);
  cylinder(B.metal, rightX + 0.04, 0.58, acZ + 0.45, 0.016, 0.86, { seg: 8, res: 3 });
  for (const sx of [-1, 1]) {
    const x = sx < 0 ? leftX - 0.027 : rightX + 0.027;
    const z = frontZ - 0.045, top = eave - 0.06;
    cylinder(B.metal, x, (top + 0.18) / 2, z, 0.024, top - 0.18, { seg: 8, res: 4 });
    for (const y of [0.38, 1.45, top - 0.16]) block(B.metal, x, y, z, 0.06, 0.032, 0.09);
    block(B.edge, x, top, (z + roofFront) / 2, 0.05, 0.05, roofFront - z + 0.045);
  }

  // Street furniture stays inside the source footprint, with no surrounding paving plate.
  const benchX = isB ? vr + 1.04 : leftX + 0.88, benchZ = ez + 0.13;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) block(B.metal, benchX + sx * 0.49, 0.23, benchZ + sz * 0.11, 0.055, 0.46, 0.055);
  for (const dz of [-0.11, 0, 0.11]) block(B.wood, benchX, 0.47, benchZ + dz, 1.18, 0.06, 0.085);
  for (const sx of [-1, 1]) block(B.metal, benchX + sx * 0.49, 0.68, benchZ - 0.14, 0.05, 0.44, 0.055);
  for (const y of [0.65, 0.80]) block(B.wood, benchX, y, benchZ - 0.14, 1.18, 0.10, 0.055);
  for (let i = 0; i < 2; i++) {
    const x = rightX - 0.30 - i * 0.47, z = ez + 0.15;
    block(i ? B.canopy : B.door, x, 0.33, z, 0.36, 0.66, 0.36);
    softBlock(B.equip, x, 0.69, z, 0.38, 0.06, 0.38, 0.016);
    block(B.dark, x, 0.726, z, 0.21, 0.012, 0.18);
    block(B.trim, x, 0.43, z + 0.187, 0.17, 0.08, 0.014);
  }
  function plant(x, z, scale) {
    cylinder(B.pot, x, 0.16 * scale, z, 0.16 * scale, 0.32 * scale, { seg: 10, res: 3 });
    cylinder(B.accent, x, 0.32 * scale, z, 0.175 * scale, 0.045 * scale, { seg: 10, res: 3 });
    cylinder(B.dark, x, 0.347 * scale, z, 0.135 * scale, 0.01 * scale, { seg: 10, res: 3 });
    for (let i = 0; i < 3; i++) {
      const dx = (i - 1) * 0.09 * scale, high = (i === 1 ? 0.80 : 0.68) * scale;
      cylinder(B.plant, x + dx, (high + 0.34 * scale) / 2, z, 0.013 * scale, high - 0.34 * scale, { seg: 6, res: 2 });
      const leaf = block(B.plant, x + dx, high, z, 0.22 * scale, 0.15 * scale, 0.18 * scale);
      transform(leaf, { rotZ: (i - 1) * 20, about: [x + dx, high, z] });
    }
  }
  plant(vl - 0.27, ez + 0.10, 0.78);
  plant(vr + 0.27, ez + 0.10, isB ? 0.68 : 0.82);

  finishCustomBounds();
  // Exact bounds, stronger than the build tool's percentage tolerance.
  const parts = allParts().filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const expectedMin = [-W / 2, 0, -D / 2], expectedMax = [W / 2, H, D / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - expectedMin[k]) > 1e-7 || Math.abs(max[k] - expectedMax[k]) > 1e-7) {
    throw Error(`Bundle bld176 bounds axis ${k}: ${min[k]}..${max[k]}, expected ${expectedMin[k]}..${expectedMax[k]}`);
  }
  const textures = [await drawing(BUNDLE_ART, 512, 384),
    await brickTexture(PALETTE.clay, { size: 128, rows: 10, mortar: PALETTE.sand }),
    await woodTexture('oak', { size: 128, marks: false })];
  return { materials, textures, bake: { strength: 0.15 } };
}
