import { allParts, box, cylinder, decal, prism, roundedBox, transform } from '../../kit.mjs';
import { PALETTE as P, concreteTexture, drawing, roofTexture, woodTexture } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => {
  const s = v / 255;
  return (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4) * k;
}), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const hex = c => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const FONT = 'WenQuanYi Zen Hei';

function shopArt(kind) {
  const kids = kind === 'kids';
  const garment = (x, y, c, scale = 1, number = '') =>
    `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-10 0 -22 10 -17 21 -10 17 -10 47 10 47 10 17 17 21 22 10 10 0 5 5 -5 5Z" fill="${hex(c)}" stroke="#45616b" stroke-width="1.5"/><path d="M-5 5Q0 14 5 5M-8 40H8" fill="none" stroke="#fff8e9" stroke-width="2"/>${number ? `<text x="0" y="31" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="bold" fill="#fff8e9">${number}</text>` : ''}</g>`;
  // Keep the original flat mint glass; the small drawings read as stock behind it.
  const panel = (x, y, content) => `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="#9fcfc5"/>${content}<rect x="7" y="110" width="114" height="8" fill="#d8c7a7"/><path d="M7 109H121" stroke="#806e5a" stroke-width="2"/></g>`;
  let cells;
  if (kids) {
    const shirts = [P.blush, P.sky, P.butter, P.mint];
    cells = [
      `<path d="M18 27H110" stroke="#8a755e" stroke-width="4"/>${[0, 1, 2].map(i => `<path d="M${36 + i * 27} 27v8l-7 6h14l-7-6" fill="none" stroke="#a9825d" stroke-width="2"/>${garment(36 + i * 27, 42, shirts[i], .72)}`).join('')}`,
      `<path d="M64 20v13M51 33H77L84 40H44Z" fill="#a9825d"/><circle cx="64" cy="48" r="8" fill="#f4d5bc"/><path d="M55 58 45 69 51 77 56 72V96Q64 101 72 96V72L77 77 83 69 73 58 68 63H60Z" fill="#f1a7a8" stroke="#875d65" stroke-width="2"/><path d="M55 78H73M54 96l-5 14M74 96l5 14" stroke="#6e8795" stroke-width="3"/>`,
      `<rect x="15" y="25" width="98" height="70" fill="#71888a"/>${[0,1,2].map(i => `<rect x="22" y="${34+i*19}" width="38" height="12" rx="2" fill="${hex(shirts[i])}"/><rect x="68" y="${34+i*19}" width="38" height="12" rx="2" fill="${hex(shirts[i+1])}"/>`).join('')}<path d="M18 58H110M18 80H110" stroke="#e7d6b8" stroke-width="3"/>`,
      `<path d="M20 28H108" stroke="#94775b" stroke-width="4"/>${garment(43, 41, P.butter, .62)}${garment(82, 41, P.lilac, .62)}<path d="M20 87h36v10H20zM68 87h39v10H68z" fill="#f4eee0" stroke="#9c8263" stroke-width="2"/><path d="M21 87l7-10h16l12 10M69 87l7-10h19l12 10" fill="#e9aaa0" stroke="#8b6c60" stroke-width="2"/>`,
    ];
  } else {
    cells = [
      `<path d="M18 27H110" stroke="#8a755e" stroke-width="4"/>${[0, 1, 2].map((i) => `<path d="M${36 + i * 27} 27v8l-7 6h14l-7-6" fill="none" stroke="#a9825d" stroke-width="2"/>${garment(36 + i * 27, 42, [P.sky, P.blush, P.butter][i], .72, `${i + 7}`)}`).join('')}`,
      `<circle cx="64" cy="48" r="8" fill="#f1d1b5"/><path d="M55 58 45 69 51 77 56 72V95H72V72L77 77 83 69 73 58 68 63H60Z" fill="#3977a4" stroke="#234e72" stroke-width="2"/><path d="M55 79H73M59 90H69" stroke="#f6f0df" stroke-width="3"/><path d="M53 101l-4 10M75 101l4 10" stroke="#334b5e" stroke-width="4"/>`,
      `<path d="M19 25H109" stroke="#8a755e" stroke-width="4"/><path d="M31 30v9l-6 6h13l-7-6M64 30v9l-6 6h13l-7-6M96 30v9l-6 6h13l-7-6" fill="none" stroke="#a9825d" stroke-width="2"/>${garment(31, 43, P.teal, .55, '8')}${garment(64, 43, P.sky, .55, '10')}${garment(96, 43, P.peach, .55, '3')}<path d="M20 95H108" stroke="#ad8a62" stroke-width="4"/>`,
      `<circle cx="45" cy="60" r="25" fill="#f4eee0" stroke="#587282" stroke-width="4"/><path d="M45 35 53 47 67 48 62 62 69 73 55 76 45 86 36 75 22 72 28 59 22 47 37 46Z" fill="#294f70"/><path d="M79 86h28v12H79z" fill="#dfaa72" stroke="#6b5949" stroke-width="2"/><path d="M83 86l6-12h12l7 12" fill="#477ea4" stroke="#6b5949" stroke-width="2"/>`,
    ];
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${cells.map((c, i) => panel((i % 2) * 128, Math.floor(i / 2) * 128, c)).join('')}</svg>`;
}

function signArt(kind) {
  const kids = kind === 'kids';
  const brand = kids ? '#477f78' : '#356e98';
  const title = kids ? '아동복점' : '스포츠의류점';
  const tagline = kids ? '우리 아이 새옷 · 편하게 골라요' : '가볍게 움직이는 스포츠웨어';
  const icon = kids
    ? '<path d="M42 35 22 50 32 67 43 60V94H78V60L89 67 99 50 78 35 68 43H52Z" fill="#fff7e6"/><path d="M51 45Q60 57 69 45" fill="none" stroke="#477f78" stroke-width="3"/>'
    : '<path d="M42 35 22 50 32 67 43 60V94H78V60L89 67 99 50 78 35 68 43H52Z" fill="#fff7e6"/><path d="M48 59H73M48 68H73M48 77H73" stroke="#356e98" stroke-width="4"/>';
  const text = (x, y, value, size, color = '#fff8e9') => `<text x="${x}" y="${y}" text-anchor="middle" font-family="${FONT}" font-size="${size}" font-weight="bold" fill="${color}">${value}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f5efdf"/><rect x="0" y="0" width="512" height="116" rx="9" fill="${brand}"/><rect x="5" y="5" width="502" height="106" rx="7" fill="none" stroke="#f5e2b6" stroke-width="4"/>${icon}${text(312,65,title,kids?54:47)}${text(312,96,tagline,20,'#f8eac7')}<rect x="0" y="124" width="128" height="124" rx="6" fill="#fffaf0" stroke="${brand}" stroke-width="5"/>${text(64,174,'영업중',27,brand)}${text(64,211,'10:00–20:00',16,'#665b4e')}<rect x="136" y="124" width="120" height="124" rx="6" fill="#344e66"/>${text(196,172,'12-3',34)}${text(196,207,kids?'키즈 · 유아':'운동복',19,'#f3d88e')}<rect x="264" y="124" width="120" height="124" rx="6" fill="#f0d89c"/>${text(324,166,kids?'새봄 신상':'신상 입고',20,'#4a5b64')}${text(324,205,kids?'면 100%':'가볍고 편하게',17,'#4a5b64')}<rect x="392" y="124" width="120" height="124" rx="6" fill="${brand}"/>${text(452,169,kids?'포근한':'오늘도',20)}${text(452,205,kids?'우리 아이':'즐겁게 운동',18)}</svg>`;
}

function pushPoly(material, points) {
  const a = points[0], b = points[1], c = points[2];
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  const normal = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const len = Math.hypot(...normal) || 1;
  for (let i = 0; i < 3; i++) normal[i] /= len;
  const positions = points.flat(), normals = points.flatMap(() => normal), uvs = points.flatMap(([x, , z]) => [x, z]);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } });
}

function hipRoof(mat, cx, cz, w, d, eaveY, topY, ridgeLen) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const r0 = cx - ridgeLen / 2, r1 = cx + ridgeLen / 2, zc = cz;
  const leftBack = [x0, eaveY, z0], rightBack = [x1, eaveY, z0], rightFront = [x1, eaveY, z1], leftFront = [x0, eaveY, z1];
  const ridgeL = [r0, topY, zc], ridgeR = [r1, topY, zc];
  pushPoly(mat, [leftFront, rightFront, ridgeR, ridgeL]);
  pushPoly(mat, [rightBack, leftBack, ridgeL, ridgeR]);
  pushPoly(mat, [leftBack, leftFront, ridgeL]);
  pushPoly(mat, [rightFront, rightBack, ridgeR]);
  box(mat, cx, topY - 0.015, cz, ridgeLen + 0.08, 0.03, 0.14);
}

function atlasDecal(mat, cx, cy, cz, w, h, facing, rect, atlasW = 256, atlasH = 256) {
  const p = decal(mat, cx, cy, cz, w, h, facing);
  const [x, y, rw, rh] = rect, inset = 0.75;
  const u0 = (x + inset) / atlasW, u1 = (x + rw - inset) / atlasW;
  const v0 = (y + inset) / atlasH, v1 = (y + rh - inset) / atlasH;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function rod(material, a, b, radius = 0.018) {
  const d = b.map((v, i) => v - a[i]), c = a.map((v, i) => (v + b[i]) / 2);
  const part = cylinder(material, ...c, radius, Math.hypot(...d), { seg: 8, res: 5 });
  transform(part, { about: c, rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI, rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI });
  return part;
}

function facePoint(face, u, offset, plane) {
  if (face === '+z') return [u, plane + offset];
  if (face === '-z') return [-u, plane - offset];
  if (face === '+x') return [plane + offset, -u];
  return [plane - offset, u];
}

function faceBox(mat, face, u, y, offset, w, h, t, plane) {
  const [x, z] = facePoint(face, u, offset, plane);
  return face.endsWith('z') ? box(mat, x, y, z, w, h, t) : box(mat, x, y, z, t, h, w);
}

function faceDecal(mat, face, u, y, offset, w, h, plane, rect = null, atlasW = 256) {
  const [x, z] = facePoint(face, u, offset, plane);
  return rect ? atlasDecal(mat, x, y, z, w, h, face, rect, atlasW, 256) : decal(mat, x, y, z, w, h, face);
}

function windowOnFace(M, face, plane, u, y, w, h, cell, { sill = true, shutter = true, mullion = true, display = true } = {}) {
  faceBox(M.dark, face, u, y, 0.035, w + 0.13, h + 0.13, 0.06, plane);
  faceDecal(M.glass, face, u, y, 0.072, w, h, plane);
  if (display) faceDecal(M.display, face, u, y, 0.078, w * 0.94, h * 0.94, plane,
    [(cell % 2) * 128, Math.floor(cell / 2) * 128, 128, 128]);
  else for (const s of [-1, 1]) {
    faceBox(M.ivory, face, u + s * w * 0.40, y, 0.085, w * 0.12, h * 0.96, 0.012, plane);
    faceBox(M.wood, face, u + s * w * 0.40, y - h * 0.12, 0.096, w * 0.13, 0.018, 0.009, plane);
  }
  for (const s of [-1, 1]) faceBox(M.trim, face, u + s * (w / 2 + 0.0325), y, 0.106, 0.065, h + 0.13, 0.045, plane);
  for (const s of [-1, 1]) faceBox(M.trim, face, u, y + s * (h / 2 + 0.0325), 0.106, w, 0.065, 0.045, plane);
  if (mullion) faceBox(M.trim, face, u, y, 0.109, 0.035, h, 0.024, plane);
  faceBox(M.trim, face, u, y - h * 0.044, 0.111, w, 0.035, 0.024, plane);
  if (sill) faceBox(M.stone, face, u, y - h / 2 - 0.070, 0.105, w + 0.22, 0.07, 0.19, plane);
  if (shutter) {
    faceBox(M.metal, face, u, y + h / 2 + 0.13, 0.065, w + 0.20, 0.15, 0.13, plane);
    for (let i = 0; i < 3; i++) faceBox(M.dark, face, u, y + h / 2 + 0.09 + i * 0.035, 0.137, w + 0.12, 0.014, 0.014, plane);
  }
}

function frontDoor(M, x, y, z, w = 0.88, h = 2.03, facing = '+z') {
  const dir = facing === '+z' ? 1 : -1, face = facing;
  box(M.trim, x, y + h / 2, z - dir * 0.051, w + 0.14, h + 0.13, 0.09);
  box(M.door, x, y + h / 2, z - dir * 0.030, w, h, 0.06);
  decal(M.glass, x, y + h * 0.69, z + dir * 0.006, w * 0.72, h * 0.38, face);
  box(M.trim, x, y + h * 0.69, z + dir * 0.021, 0.035, h * 0.39, 0.016);
  box(M.trim, x, y + h * 0.50, z + dir * 0.023, w * 0.72, 0.035, 0.016);
  box(M.doorDark, x, y + 0.23, z + dir * 0.016, w * 0.82, 0.26, 0.018);
  for (const dx of [-w * 0.30, w * 0.30]) box(M.brass, x + dx, y + h * 0.42, z + dir * 0.033, 0.035, 0.035, 0.055);
  box(M.brass, x, y + h * 0.42, z + dir * 0.063, w * 0.66, 0.035, 0.03);
  box(M.ivory, x, y + h + 0.035, z - dir * 0.051, w + 0.16, 0.06, 0.09);
}

function plant(M, x, z, scale = 1) {
  const h = 0.40 * scale, r = 0.20 * scale;
  cylinder(M.pot, x, h / 2, z, r, h, { seg: 10, res: 5 });
  cylinder(M.ivory, x, h - 0.018 * scale, z, r + 0.025 * scale, 0.055 * scale, { seg: 10, res: 5 });
  cylinder(M.soil, x, h + 0.012 * scale, z, r - 0.022 * scale, 0.018 * scale, { seg: 10, res: 5 });
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, lx = x + Math.cos(a) * r * 0.55, lz = z + Math.sin(a) * r * 0.55;
    rod(M.leafStem, [x, h + 0.02, z], [lx, h + 0.26 * scale, lz], 0.012 * scale);
    const leaf = box(i % 2 ? M.leaf : M.leaf2, lx, h + 0.22 * scale, lz, 0.13 * scale, 0.28 * scale, 0.08 * scale);
    transform(leaf, { rotZ: 22 * Math.cos(a), rotY: -a * 180 / Math.PI, about: [lx, h + 0.22 * scale, lz] });
  }
  for (let i = 0; i < 3; i++) cylinder(i % 2 ? M.flower : M.butter, x + (i - 1) * r * 0.62, h + 0.34 * scale, z + (i % 2 ? 0.04 : -0.03), 0.055 * scale, 0.05 * scale, { seg: 8, res: 5 });
}

function bench(M, x, z) {
  for (const xx of [-0.36, 0.36]) {
    box(M.metal, x + xx, 0.23, z, 0.07, 0.46, 0.42);
    box(M.metal, x + xx, 0.69, z - 0.15, 0.07, 0.58, 0.07);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, 0.48, z - 0.12 + i * 0.12, 0.92, 0.065, 0.095);
  for (let i = 0; i < 3; i++) box(M.wood, x, 0.73 + i * 0.14, z - 0.17, 0.92, 0.08, 0.055);
}

function recyclingBin(M, x, z) {
  box(M.bin, x, 0.31, z, 0.34, 0.62, 0.34);
  box(M.dark, x, 0.64, z, 0.39, 0.07, 0.39);
  box(M.ivory, x, 0.43, z + 0.176, 0.24, 0.15, 0.018);
  box(M.dark, x, 0.56, z + 0.184, 0.17, 0.025, 0.014);
}

function garmentRack(M, x, z, sporty) {
  const railY = 1.50;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * 0.58, 0.035, z, 0.15, 0.07, 0.34);
    cylinder(M.metal, x + s * 0.51, 0.775, z, 0.022, 1.45, { seg: 8, res: 5 });
  }
  cylinder(M.metal, x, railY, z, 0.026, 1.12, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 4; i++) {
    const cx = x - 0.38 + i * 0.255, m = M.clothes[i];
    rod(M.wood, [cx, railY - 0.02, z], [cx - 0.075, 1.35, z], 0.012);
    rod(M.wood, [cx, railY - 0.02, z], [cx + 0.075, 1.35, z], 0.012);
    box(m, cx, 1.12, z, 0.18, 0.45, 0.055);
    for (const s of [-1, 1]) {
      const sleeve = box(m, cx + s * 0.115, 1.30, z, 0.10, 0.15, 0.055);
      transform(sleeve, { rotZ: s * 26, about: [cx + s * 0.115, 1.30, z] });
    }
    box(M.ivory, cx, 1.35, z + 0.031, 0.065, 0.025, 0.008);
    if (sporty) for (const yy of [1.07, 1.15]) box(M.sportStripe, cx, yy, z + 0.032, 0.115, 0.018, 0.008);
  }
}

function makeSign(M, x, y, frontZ, w, h, image) {
  const boardZ = frontZ - 0.035;
  roundedBox(M.brand, x, y, boardZ - 0.005, w + 0.13, h + 0.12, 0.08, 0.018, { seg: 1, res: 10 });
  box(M.ivory, x, y, boardZ + 0.039, w + 0.04, h + 0.045, 0.012);
  atlasDecal(image, x, y, boardZ + 0.048, w, h, '+z', [0, 0, 512, 116], 512, 256);
}

function entranceExtras(M, row, front, entrance, signMat, big) {
  const { d: D } = row, x = entrance.x, z = entrance.z;
  const porchDepth = z - front, porchMid = (front + z) / 2;
  const doorH = big ? 1.94 : 1.74, porchTop = big ? 2.15 : 1.95;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * 0.54, (porchTop + 0.18) / 2, porchMid, 0.10, porchTop - 0.18, porchDepth);
    box(M.trim, x + s * 0.58, (porchTop + 0.18) / 2, porchMid, 0.04, porchTop - 0.18, porchDepth);
  }
  box(M.ivory, x, 0.09, porchMid, 1.16, 0.18, porchDepth + 0.10);
  frontDoor(M, x, 0.14, z, 0.88, doorH, '+z');
  const stepMax = D / 2 - 0.025;
  const stepFront = Math.min(stepMax, z + 0.20);
  roundedBox(M.stone, x, 0.045, (z + stepFront) / 2, 1.20, 0.09, stepFront - z + 0.04, 0.012, { seg: 1, res: 10 });
  box(M.stone, x, 0.11, z - 0.005, 1.02, 0.06, 0.18);
  box(M.ivory, x, 0.14 + doorH * 0.61, z + 0.022, 0.34, 0.23, 0.018);
  atlasDecal(signMat, x, 0.14 + doorH * 0.61, z + 0.036, 0.30, 0.19, '+z', [0, 124, 128, 124], 512, 256);
  box(M.dark, x + 0.69, 1.70, front + 0.04, 0.14, 0.24, 0.08);
  box(M.butter, x + 0.69, 1.70, front + 0.092, 0.09, 0.16, 0.024);
  box(M.brand, x - 0.68, 1.73, front + 0.035, 0.25, 0.20, 0.07);
  atlasDecal(signMat, x - 0.68, 1.73, front + 0.076, 0.22, 0.16, '+z', [136, 124, 120, 124], 512, 256);
}

function addAC(M, right, back) {
  const x = right - 0.63, z = back - 0.105;
  for (const dx of [-0.25, 0.25]) box(M.metal, x + dx, 1.62, back - 0.10, 0.055, 0.06, 0.20);
  box(M.ivory, x, 1.91, z, 0.70, 0.52, 0.21);
  cylinder(M.dark, x - 0.10, 1.91, back - 0.217, 0.185, 0.02, { axis: 'z', seg: 12, res: 5 });
  cylinder(M.metal, x - 0.10, 1.91, back - 0.231, 0.154, 0.012, { axis: 'z', seg: 12, res: 5 });
  for (let i = -2; i <= 2; i++) box(M.dark, x - 0.10, 1.91 + i * 0.048, back - 0.241, 0.25, 0.015, 0.008);
  for (let i = 0; i < 4; i++) box(M.metal, x + 0.23, 1.80 + i * 0.07, back - 0.216, 0.12, 0.015, 0.008);
  rod(M.ivory, [x + 0.31, 1.70, back - 0.10], [x + 0.31, 0.45, back - 0.10], 0.018);
}

function addDrain(M, x, z, height, side = 1) {
  cylinder(M.metal, x + side * 0.035, height / 2, z, 0.034, height, { seg: 8, res: 5 });
  for (const y of [0.55, height * 0.52, height - 0.24]) box(M.dark, x + side * 0.03, y, z + 0.025, 0.10, 0.045, 0.10);
  // The upper elbow meets the original roof gutter; the lower shoe drains away from the wall.
  cylinder(M.metal, x + side * 0.035, height, z - 0.095, 0.034, 0.19, { axis: 'z', seg: 8, res: 5 });
  cylinder(M.metal, x + side * 0.035, 0.12, z - 0.055, 0.034, 0.18, { axis: 'z', seg: 8, res: 5 });
}

async function makeCommon(row, kind) {
  const { w: W, d: D, h: H } = row, entry = row.entrance || { x: 0, z: D / 2, nx: 0, nz: 1 };
  const tall = H > 4, kids = kind === 'kids';
  const wallC = tall ? mix(P.butter, P.cream, kids ? 0.65 : 0.50) : P.cream;
  const accentC = kids ? P.teal : P.navy;
  const doorC = kids ? P.teal : P.navy;
  const displayTexture = await drawing(shopArt(kind), 256, 256);
  const signTexture = await drawing(signArt(kind), 512, 256);
  const textures = [await roofTexture(mix(P.navy, P.teal, 0.25), { rows: 7, seed: 101, size: 128 }),
    await concreteTexture(P.sand, { joint: 0, seed: 121, size: 128 }), displayTexture, signTexture,
    await woodTexture('oak', { size: 128, seed: 3, marks: false })];
  const materials = [];
  const color = (name, c, k = 1) => materials.push({ name, color: rgb(c, k) }) - 1;
  const tex = (name, i) => materials.push({ name, texture: i }) - 1;
  const M = {
    wall: color('Warm pastel shop plaster', wallC),
    roof: tex('Blue slate roof tiles', 0),
    stone: tex('Sand stone sill and threshold', 1),
    glass: materials.push({ name: 'Original clean opaque mint glass', color: [0.347, 0.624, 0.558, 1] }) - 1,
    display: tex(kids ? 'Children clothing behind the glass' : 'Sportswear behind the glass', 2),
    sign: tex(kids ? 'Korean children clothing sign atlas' : 'Korean sportswear sign atlas', 3),
    trim: color('Ivory window and door trim', P.ivory),
    ivory: color('Warm ivory painted details', P.ivory),
    dark: color('Deep blue grey recesses', P.charcoal),
    flatRoof: color('Blue grey flat rooftop', mix(P.navy, P.teal, 0.25)),
    roofEdge: color('Slate roof edging', mix(P.navy, P.charcoal, 0.25)),
    awningA: materials.push({ name: tall ? 'Original terracotta canopy' : 'Original green canopy',
      color: tall ? [0.485, 0.159, 0.089, 1] : [0.283, 0.366, 0.181, 1] }) - 1,
    awningB: color('Cream awning stripe', P.cream),
    brand: color('Painted shop sign surround', accentC),
    door: color('Painted shop door', doorC),
    doorDark: color('Door kick plate', doorC, 0.70),
    brass: color('Brass handles and fittings', P.brass),
    metal: color('Muted blue grey metal', P.steel, 0.65),
    wood: tex('Shared oak street furniture', 4),
    pot: color('Terracotta plant pots', P.clay),
    soil: color('Dark potting soil', P.charcoal),
    leaf: color('Fresh sage leaves', P.sage, 0.70),
    leaf2: color('Mint leaves', P.mint, 0.65),
    leafStem: color('Green plant stems', P.teal, 0.45),
    flower: color('Blush flowers', kids ? P.blush : P.peach),
    butter: color('Warm shop lamps', P.butter),
    bin: color('Recycling bin teal', accentC),
    sportStripe: color('Sports shirt stripes', P.ivory),
    clothes: [P.blush, P.butter, P.sky, P.mint].map((c, i) => color(`Hanging garment ${i + 1}`, kids ? c : [P.sky, P.blush, P.butter, P.teal][i])),
  };
  return { W, D, H, entry, tall, kids, textures, materials, M };
}

async function makeShop(row, kind) {
  const S = await makeCommon(row, kind);
  if (S.tall) makeTallShop(S, row);
  else makeLowShop(S, row);
  streetDetails(S, row, S.M.sign);
  return { materials: S.materials, textures: S.textures, bake: { rays: 48, far: 1.0, strength: 0.15 } };
}

function shopShell(M, cx, bodyW, bodyD, front, back, top, doorX, doorW = 1.02, doorH = 2.15) {
  const bottom = 0.18, thick = 0.16, edgeL = cx - bodyW / 2, edgeR = cx + bodyW / 2;
  const centerZ = (front + back) / 2;
  // A hollow U-shaped masonry shell leaves an actual doorway through the front wall.
  box(M.wall, edgeL + thick / 2, (bottom + top) / 2, centerZ, thick, top - bottom, bodyD, { uv: 1.8, res: 1.0 });
  box(M.wall, edgeR - thick / 2, (bottom + top) / 2, centerZ, thick, top - bottom, bodyD, { uv: 1.8, res: 1.0 });
  box(M.wall, cx, (bottom + top) / 2, back + thick / 2, bodyW - 2 * thick, top - bottom, thick, { uv: 1.8, res: 1.0 });
  const leftEnd = doorX - doorW / 2, rightStart = doorX + doorW / 2;
  const leftW = leftEnd - (edgeL + thick), rightW = edgeR - thick - rightStart;
  if (leftW > 0.05) box(M.wall, (edgeL + thick + leftEnd) / 2, (bottom + top) / 2, front - thick / 2, leftW, top - bottom, thick, { uv: 1.8, res: 1.0 });
  if (rightW > 0.05) box(M.wall, (rightStart + edgeR - thick) / 2, (bottom + top) / 2, front - thick / 2, rightW, top - bottom, thick, { uv: 1.8, res: 1.0 });
  if (top > doorH) box(M.wall, doorX, (doorH + top) / 2, front - thick / 2, doorW, top - doorH, thick, { uv: 1.8, res: 1.0 });
}

function makeLowShop(S, row) {
  const { W, D, H, entry, M } = S, ex = entry.x, ez = entry.z;
  const bodyW = W - 0.50, bodyD = D - 1.13, front = ez - 0.65, back = front - bodyD, centerZ = (front + back) / 2;
  S.bodyW = bodyW; S.front = front; S.back = back;
  const eaveY = H - 0.70;
  box(M.stone, 0, 0.09, centerZ, bodyW + 0.15, 0.18, bodyD + 0.15);
  shopShell(M, 0, bodyW, bodyD, front, back, eaveY, ex);
  box(M.ivory, 0, 0.28, centerZ, bodyW + 0.04, 0.065, bodyD + 0.04);
  const roofD = bodyD + 0.50;
  hipRoof(M.roof, 0, centerZ, W, roofD, eaveY, H, W * 0.49);
  for (const z of [centerZ - roofD / 2 + 0.025, centerZ + roofD / 2 - 0.025]) box(M.roofEdge, 0, eaveY - 0.03, z, W, 0.06, 0.05);
  for (const x of [-W / 2 + 0.025, W / 2 - 0.025]) box(M.roofEdge, x, eaveY - 0.03, centerZ, 0.05, 0.06, roofD - 0.10);
  box(M.roofEdge, 0, eaveY - 0.065, front + 0.20, W - 0.12, 0.06, 0.10);
  const right = bodyW / 2, left = -right;
  windowOnFace(M, '+z', front, -bodyW * 0.31, 1.155, bodyW * 0.24, 1.08, 0);
  windowOnFace(M, '+z', front, bodyW * 0.30, 1.155, bodyW * 0.24, 1.08, 1);
  for (const [i, f] of [0.23, 0.72].entries()) windowOnFace(M, '+x', right, -(back + bodyD * f), 1.14, 0.65, 0.85, i + 2, { shutter: false });
  frontDoor(M, -bodyW * 0.29, 0.14, back - 0.055, 0.65, 1.45, '-z');
  box(M.stone, -bodyW * 0.29, 0.07, back - 0.12, 0.86, 0.14, 0.24);
  entranceExtras(M, row, front, entry, M.sign, false);
  makeCanopy(S, row, front, bodyW, false);
  makeSign(M, ex, 2.545, ez - 0.08, 1.92, 0.63, M.sign);
  for (const dx of [-0.48, 0.48]) box(M.brand, ex + dx, 2.16, ez - 0.11, 0.045, 0.24, 0.06);
  // The compact vent sits on a flashing against the back slope, below the ridge.
  const vx = 0.72, vz = centerZ - roofD * 0.36;
  const slopeY = eaveY + (H - eaveY) * 0.28;
  box(M.roofEdge, vx, slopeY, vz, 0.24, 0.10, 0.22);
  cylinder(M.metal, vx, slopeY + 0.13, vz, 0.070, 0.22, { seg: 8, res: 5 });
  box(M.roofEdge, vx, slopeY + 0.25, vz, 0.18, 0.03, 0.16);
  addAC(M, right, back);
  addDrain(M, right - 0.08, back - 0.06, eaveY - 0.04, 1);
  faceBox(M.ivory, '+x', -centerZ, 2.17, 0.03, 0.56, 0.22, 0.06, right);
  faceDecal(M.sign, '+x', -centerZ, 2.17, 0.066, 0.50, 0.18, right, [264, 124, 120, 124], 512);
}

function makeTallShop(S, row) {
  const { W, D, H, entry, M } = S, ex = entry.x, ez = entry.z;
  const bodyW = W - 0.775, bodyD = D - 1.575, front = ez - 0.90, back = front - bodyD, centerZ = (front + back) / 2;
  S.bodyW = bodyW; S.front = front; S.back = back;
  const right = ex + bodyW / 2, left = ex - bodyW / 2, wallTop = 4.13;
  box(M.stone, ex, 0.09, centerZ, bodyW + 0.15, 0.18, bodyD + 0.15);
  shopShell(M, ex, bodyW, bodyD, front, back, wallTop, ex);
  box(M.ivory, ex, 0.28, centerZ, bodyW + 0.04, 0.065, bodyD + 0.04);
  // Original deck: a 13 cm slab, 20 cm overhang, and separate 10 cm parapet walls.
  const deckW = bodyW + 0.40, deckD = bodyD + 0.40;
  box(M.flatRoof, ex, 4.195, centerZ, deckW, 0.13, deckD);
  for (const x of [ex - deckW / 2, ex + deckW / 2]) box(M.wall, x, 4.27, centerZ, 0.10, 0.28, deckD);
  for (const z of [centerZ - deckD / 2, centerZ + deckD / 2]) box(M.wall, ex, 4.27, z, deckW, 0.28, 0.10);

  // The penthouse stays at its original back-left position, with a true two-slope gable along x.
  const towerW = bodyW * 0.36, towerD = bodyD * 0.55;
  const towerX = ex - bodyW * 0.25, towerZ = centerZ - bodyD * 0.20;
  box(M.stone, towerX, 4.28, towerZ, towerW + 0.15, 0.04, towerD + 0.15);
  box(M.wall, towerX, 4.625, towerZ, towerW, 0.65, towerD);
  const roofW = towerW + 0.40, roofD = towerD + 0.40, roofRise = 0.70, slab = 0.11;
  const upperOffset = slab / 2 * (roofD / 2) / Math.hypot(roofD / 2, roofRise);
  const ridgeY = H - upperOffset;
  prism(M.roof, M.roofEdge, towerX, ridgeY - roofRise, towerZ, roofW, roofD, roofRise, { ridge: 'x', slab, uv: 1, res: 0 });
  box(M.roofEdge, towerX, H - 0.017, towerZ, roofW, 0.034, 0.10);
  windowOnFace(M, '+z', towerZ + towerD / 2, towerX, 4.66, 0.46, 0.29, 0, { shutter: false, sill: false, display: false });

  windowOnFace(M, '+z', front, ex - bodyW * 0.31, 1.155, bodyW * 0.24, 1.08, 0);
  windowOnFace(M, '+z', front, ex + bodyW * 0.30, 1.155, bodyW * 0.24, 1.08, 1);
  for (const [i, dx] of [-0.31, 0, 0.30].entries()) windowOnFace(M, '+z', front, ex + bodyW * dx, 3.555, bodyW * 0.20, 0.62, i, { shutter: false, display: false });
  for (const [i, f] of [0.23, 0.72].entries()) windowOnFace(M, '+x', right, -(back + bodyD * f), 1.14, 0.65, 0.85, i + 2, { shutter: false });
  frontDoor(M, ex - bodyW * 0.29, 0.14, back - 0.055, 0.65, 1.45, '-z');
  box(M.stone, ex - bodyW * 0.29, 0.07, back - 0.12, 0.86, 0.14, 0.24);
  entranceExtras(M, row, front, entry, M.sign, true);
  makeCanopy(S, row, front, bodyW, true);
  const signZ = front + 0.46;
  for (const dx of [-0.55, 0.55]) box(M.brand, ex + dx, 2.68, front + 0.22, 0.045, 0.09, 0.44);
  makeSign(M, ex, 2.705, signZ, 2.15, 0.63, M.sign);
  addAC(M, right, back);
  addDrain(M, right - 0.08, back - 0.06, wallTop + 0.14, 1);
  addDrain(M, left + 0.08, back - 0.06, wallTop + 0.14, -1);
  // Small terrace services stay well below the original gable ridge.
  const tankX = ex + 1.45, tankZ = centerZ - 0.30;
  box(M.metal, tankX, 4.31, tankZ, 0.58, 0.10, 0.58);
  cylinder(M.metal, tankX, 4.62, tankZ, 0.26, 0.52, { seg: 12, res: 5 });
  cylinder(M.awningA, tankX, 4.90, tankZ, 0.28, 0.04, { seg: 12, res: 5 });
  for (const y of [4.45, 4.69, 4.85]) cylinder(M.ivory, tankX, y, tankZ, 0.265, 0.025, { seg: 12, res: 5 });
  cylinder(M.metal, tankX, 4.98, tankZ, 0.045, 0.12, { seg: 8, res: 5 });
  for (const dx of [-bodyW * 0.36, bodyW * 0.36]) {
    const x = ex + dx, z = front - 0.16;
    cylinder(M.dark, x, 4.29, z, 0.10, 0.06, { seg: 8, res: 5 });
    cylinder(M.metal, x, 4.44, z, 0.055, 0.24, { seg: 8, res: 5 });
    box(M.dark, x, 4.575, z, 0.18, 0.03, 0.16);
  }
}

function makeCanopy(S, row, bodyFront, bodyW, big) {
  const { D, entry, M, back } = S, ex = entry.x;
  const outerZ = D / 2, slabFront = outerZ - 0.006, backZ = bodyFront - (big ? 0.025 : 0.020);
  const depth = slabFront - backZ, centerZ = (slabFront + backZ) / 2;
  const aw = bodyW + (big ? 0.45 : 0.20), y = big ? 2.215 : 2.015;
  box(M.awningA, ex, y, centerZ, aw, 0.13, depth);
  // Keep the full original green canopy visible on A; stripes are a narrow fabric front valance.
  const count = big ? 14 : 16, sw = aw / count;
  for (let i = 0; i < count; i++) {
    const x = ex - aw / 2 + (i + 0.5) * sw;
    if (big) box(i % 2 ? M.awningB : M.awningA, x, y + 0.072, centerZ, sw - 0.004, 0.014, depth - 0.02);
    box(i % 2 ? M.awningB : M.awningA, x, y - 0.02, outerZ - 0.012, sw - 0.004, 0.10, 0.024);
  }
  if (big) {
    const right = ex + bodyW / 2, retBack = back - 0.125, retFront = bodyFront + 0.125;
    const inner = right - 0.125, corner = ex + aw / 2, outer = right + 0.525;
    // Butt the return into the front canopy, retaining the original outline without overlapping top faces.
    box(M.awningA, (inner + corner) / 2, y, (retBack + backZ) / 2, corner - inner, 0.13, backZ - retBack);
    box(M.awningA, (corner + outer) / 2, y, (retBack + retFront) / 2, outer - corner, 0.13, retFront - retBack);
    // The original two slim square front posts remain 10 cm thick.
    for (const x of [ex - aw / 2 + 0.10, ex + aw / 2 - 0.10]) {
      box(M.wood, x, 1.075, outerZ - 0.10, 0.10, 2.15, 0.10);
      box(M.stone, x, 0.03, outerZ - 0.10, 0.13, 0.06, 0.13);
    }
  } else {
    for (const x of [ex - aw * 0.35, ex + aw * 0.35]) rod(M.brand, [x, y - 0.20, bodyFront + 0.02], [x, y - 0.067, bodyFront + 0.36], 0.017);
  }
}

function streetDetails(S, row, signMat) {
  const { D, entry, M, kids, tall, bodyW, front } = S, ex = entry.x;
  garmentRack(M, ex - bodyW * 0.32, front + 0.58, !kids);
  bench(M, ex + 1.10, D / 2 - 0.35);
  recyclingBin(M, ex + bodyW / 2 - 0.18, D / 2 - 0.25);
  plant(M, ex - bodyW / 2 + 0.12, D / 2 - 0.25, 0.76);
  plant(M, ex + bodyW / 2 - 0.23, front + 0.25, 0.68);
  const cardX = ex + bodyW * 0.37;
  box(M.brand, cardX, 1.77, front + 0.04, 0.35, 0.27, 0.07);
  atlasDecal(signMat, cardX, 1.77, front + 0.081, 0.30, 0.22, '+z', [264, 124, 120, 124], 512, 256);
  if (tall && !kids) {
    // A side rack distinguishes the larger sports shop without extending the footprint.
    const right = ex + bodyW / 2;
    for (const z of [front - 0.40, front - 0.74]) {
      box(M.metal, right + 0.26, 0.21, z, 0.07, 0.42, 0.06);
      box(M.metal, right + 0.26, 0.44, z, 0.07, 0.04, 0.06);
    }
    box(M.metal, right + 0.26, 0.46, front - 0.57, 0.07, 0.04, 0.40);
  }
}

export async function makeKids(row) { return makeShop(row, 'kids'); }
export async function makeSports(row) { return makeShop(row, 'sports'); }
