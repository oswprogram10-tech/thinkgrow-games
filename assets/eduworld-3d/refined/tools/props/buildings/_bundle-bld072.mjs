import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, concreteTexture, drawing, roofTexture } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => (v * k) / 255), 1];
const hex = c => `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const FONT = 'WenQuanYi Zen Hei';

function shopArt(kind) {
  const kids = kind === 'kids';
  const garment = (x, y, c, scale = 1, number = '') =>
    `<g transform="translate(${x} ${y}) scale(${scale})"><path d="M-10 0 -22 10 -17 21 -10 17 -10 47 10 47 10 17 17 21 22 10 10 0 5 5 -5 5Z" fill="${hex(c)}" stroke="#45616b" stroke-width="1.5"/><path d="M-5 5Q0 14 5 5M-8 40H8" fill="none" stroke="#fff8e9" stroke-width="2"/>${number ? `<text x="0" y="31" text-anchor="middle" font-family="${FONT}" font-size="12" font-weight="bold" fill="#fff8e9">${number}</text>` : ''}</g>`;
  const panel = (x, y, content) => `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="#c5e1e8"/><rect x="5" y="5" width="118" height="116" fill="#bbd9e2" stroke="#7e9da4" stroke-width="3"/><path d="M12 15H116M15 20V112M113 20V112" fill="none" stroke="#eaf3ec" stroke-width="2" opacity=".8"/><path d="M13 13 42 13 18 72 12 72Z" fill="#fff" opacity=".25"/>${content}<rect x="7" y="102" width="114" height="14" fill="#d8c7a7"/><path d="M7 100H121" stroke="#806e5a" stroke-width="3"/></g>`;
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

function faceDecal(mat, face, u, y, offset, w, h, plane, rect = null) {
  const [x, z] = facePoint(face, u, offset, plane);
  return rect ? atlasDecal(mat, x, y, z, w, h, face, rect) : decal(mat, x, y, z, w, h, face);
}

function windowOnFace(M, face, plane, u, y, w, h, cell, { sill = true, shutter = true, mullion = true } = {}) {
  faceBox(M.dark, face, u, y, 0.025, w + 0.12, h + 0.12, 0.045, plane);
  faceDecal(M.glass, face, u, y, 0.052, w, h, plane, [(cell % 2) * 128, Math.floor(cell / 2) * 128, 128, 128]);
  for (const s of [-1, 1]) faceBox(M.trim, face, u + s * (w / 2 + 0.035), y, 0.088, 0.07, h + 0.14, 0.06, plane);
  for (const s of [-1, 1]) faceBox(M.trim, face, u, y + s * (h / 2 + 0.035), 0.088, w + 0.14, 0.07, 0.06, plane);
  if (mullion) faceBox(M.trim, face, u, y, 0.092, 0.038, h, 0.04, plane);
  faceBox(M.trim, face, u, y + h * 0.06, 0.093, w, 0.035, 0.04, plane);
  if (sill) faceBox(M.stone, face, u, y - h / 2 - 0.085, 0.085, w + 0.24, 0.11, 0.22, plane);
  if (shutter) {
    faceBox(M.metal, face, u, y + h / 2 + 0.13, 0.065, w + 0.20, 0.15, 0.13, plane);
    for (let i = 0; i < 3; i++) faceBox(M.dark, face, u, y + h / 2 + 0.09 + i * 0.035, 0.137, w + 0.12, 0.014, 0.014, plane);
  }
}

function frontDoor(M, x, y, z, w = 0.88, h = 2.03, facing = '+z') {
  const dir = facing === '+z' ? 1 : -1, face = facing;
  box(M.trim, x, y + h / 2, z - dir * 0.032, w + 0.14, h + 0.13, 0.075);
  box(M.door, x, y + h / 2, z - dir * 0.008, w, h, 0.06);
  decal(M.glass, x, y + h * 0.69, z + dir * 0.031, w * 0.72, h * 0.38, face);
  box(M.trim, x, y + h * 0.69, z + dir * 0.052, 0.035, h * 0.39, 0.025);
  box(M.trim, x, y + h * 0.50, z + dir * 0.052, w * 0.72, 0.035, 0.025);
  box(M.doorDark, x, y + 0.23, z + dir * 0.032, w * 0.82, 0.26, 0.025);
  box(M.brass, x + w * 0.31, y + h * 0.47, z + dir * 0.06, 0.035, 0.22, 0.035);
  cylinder(M.brass, x + w * 0.31, y + h * 0.47, z + dir * 0.086, 0.034, 0.028, { axis: 'z', seg: 8, res: 5 });
  box(M.ivory, x, y + h + 0.075, z - dir * 0.032, w + 0.16, 0.10, 0.075);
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
    cylinder(M.metal, x + s * 0.51, 0.74, z, 0.022, 1.38, { seg: 8, res: 5 });
  }
  cylinder(M.metal, x, railY, z, 0.026, 1.12, { axis: 'x', seg: 8, res: 5 });
  const clothes = sporty ? [P.sky, P.blush, P.butter, P.mint] : [P.blush, P.butter, P.sky, P.lilac];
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
  box(M.brand, x, y, boardZ - 0.005, w + 0.13, h + 0.12, 0.08);
  box(M.ivory, x, y, boardZ + 0.039, w + 0.04, h + 0.045, 0.012);
  atlasDecal(image, x, y, boardZ + 0.048, w, h, '+z', [0, 0, 512, 116], 512, 256);
}

function entranceExtras(M, row, front, entrance, signMat, big) {
  const { w: W, d: D } = row, x = entrance.x, z = entrance.z;
  const porchDepth = Math.max(0.28, z - front), porchMid = front + porchDepth / 2;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * 0.53, 1.10, porchMid, 0.10, 2.12, porchDepth);
    box(M.trim, x + s * 0.59, 1.10, porchMid, 0.045, 2.15, porchDepth + 0.02);
  }
  box(M.awningA, x, 2.20, porchMid, 1.20, 0.12, porchDepth + 0.18);
  frontDoor(M, x, 0.07, z, 0.90, 2.02, '+z');
  const stepMax = D / 2 - 0.025;
  const stepFront = Math.min(stepMax, z + 0.20);
  box(M.stone, x, 0.055, (z + stepFront) / 2, 1.22, 0.11, Math.max(0.12, stepFront - z + 0.04));
  box(M.ivory, x, 0.13, z + 0.015, 1.04, 0.06, 0.22);
  // The little operating placard and house number sit on the entry return wall.
  const plateX = x - 0.70;
  box(M.ivory, plateX, 1.78, front + 0.05, 0.33, 0.20, 0.07);
  atlasDecal(signMat, plateX, 1.78, front + 0.091, 0.29, 0.15, '+z', [136, 124, 120, 124], 512, 256);
  box(M.dark, x + 0.68, 2.02, front + 0.09, 0.18, 0.29, 0.09);
  box(M.butter, x + 0.68, 1.99, front + 0.143, 0.12, 0.19, 0.025);
  box(M.ivory, x + 0.68, 1.70, front + 0.09, 0.31, 0.17, 0.09);
  atlasDecal(signMat, x + 0.68, 1.70, front + 0.14, 0.27, 0.13, '+z', [136, 124, 120, 124], 512, 256);
  // Wall mounted number plate, screwed to the front wall beside the porch.
  box(M.dark, x - 0.75, 1.91, front + 0.045, 0.34, 0.22, 0.08);
  atlasDecal(signMat, x - 0.75, 1.91, front + 0.09, 0.30, 0.18, '+z', [136, 124, 120, 124], 512, 256);
  if (big) {
    for (const s of [-1, 1]) box(M.ivory, x + s * 0.56, 1.18, z - 0.025, 0.08, 2.12, 0.09);
  }
}

function addAC(M, right, back) {
  const z = back + 0.68;
  box(M.metal, right + 0.07, 1.57, z, 0.12, 0.08, 0.86);
  box(M.ivory, right + 0.15, 1.94, z, 0.38, 0.66, 0.78);
  cylinder(M.dark, right + 0.354, 1.94, z, 0.225, 0.035, { axis: 'x', seg: 12, res: 5 });
  cylinder(M.metal, right + 0.378, 1.94, z, 0.183, 0.025, { axis: 'x', seg: 12, res: 5 });
  for (let i = -2; i <= 2; i++) box(M.dark, right + 0.394, 1.94 + i * 0.055, z, 0.018, 0.022, 0.31);
  for (const dz of [-0.30, 0.30]) box(M.metal, right + 0.10, 1.57, z + dz, 0.28, 0.05, 0.07);
}

function addDrain(M, x, z, height, side = 1) {
  cylinder(M.metal, x + side * 0.035, height / 2, z, 0.034, height, { seg: 8, res: 5 });
  for (const y of [0.55, height * 0.52, height - 0.24]) box(M.dark, x + side * 0.03, y, z, 0.10, 0.045, 0.08);
  cylinder(M.metal, x + side * 0.035, 0.12, z + 0.055, 0.034, 0.18, { axis: 'z', seg: 8, res: 5 });
}

async function makeCommon(row, kind) {
  const { w: W, d: D, h: H } = row, entry = row.entrance || { x: 0, z: D / 2, nx: 0, nz: 1 };
  const tall = H > 4, kids = kind === 'kids';
  const wallC = kids ? (tall ? [240, 226, 198] : [242, 232, 207]) : (tall ? [230, 233, 211] : [235, 239, 216]);
  const awningC = kids ? (tall ? P.clay : P.sage) : (tall ? [194, 99, 76] : [111, 174, 205]);
  const accentC = kids ? [65, 125, 117] : [52, 102, 146];
  const doorC = kids ? [65, 119, 115] : [53, 91, 130];
  const displayTexture = await drawing(shopArt(kind), 256, 256);
  const signTexture = await drawing(signArt(kind), 512, 256);
  const textures = [await roofTexture(P.navy, { rows: 7, seed: 101, size: 128 }), await concreteTexture(P.sand, { joint: 0, seed: 121, size: 128 }), displayTexture, signTexture];
  const materials = [];
  const color = (name, c, k = 1) => materials.push({ name, color: rgb(c, k) }) - 1;
  const tex = (name, i) => materials.push({ name, texture: i }) - 1;
  const M = {
    wall: color('Warm pastel shop plaster', wallC),
    roof: tex('Blue slate roof tiles', 0),
    stone: tex('Sand stone sill and threshold', 1),
    glass: tex(kids ? 'Children clothing shop windows' : 'Sportswear window displays', 2),
    sign: tex(kids ? 'Korean children clothing sign atlas' : 'Korean sportswear sign atlas', 3),
    trim: color('Ivory window and door trim', P.ivory),
    ivory: color('Warm ivory painted details', [246, 240, 222]),
    dark: color('Deep blue grey recesses', [67, 84, 96]),
    flatRoof: color('Blue grey flat rooftop', [91, 111, 122]),
    roofEdge: color('Slate roof edging', [69, 87, 99]),
    awningA: color('Shop awning fabric', awningC),
    awningB: color('Cream awning stripe', kids ? [244, 228, 190] : [245, 222, 165]),
    brand: color('Painted shop sign surround', accentC),
    door: color('Painted shop door', doorC),
    doorDark: color('Door kick plate', kids ? [75, 100, 100] : [57, 76, 96]),
    brass: color('Brass handles and fittings', [190, 151, 83]),
    metal: color('Muted blue grey metal', [132, 151, 158]),
    wood: color('Warm oak street furniture', [194, 155, 111]),
    pot: color('Terracotta plant pots', [184, 116, 85]),
    soil: color('Dark potting soil', [104, 82, 62]),
    leaf: color('Fresh sage leaves', [119, 169, 105]),
    leaf2: color('Mint leaves', [157, 195, 128]),
    leafStem: color('Green plant stems', [88, 127, 78]),
    flower: color('Blush flowers', kids ? [226, 145, 164] : [230, 160, 112]),
    butter: color('Warm shop lamps', [243, 207, 104]),
    bin: color('Recycling bin teal', kids ? [83, 138, 130] : [69, 123, 157]),
    sportStripe: color('Sports shirt stripes', [245, 240, 221]),
    clothes: [P.blush, P.butter, P.sky, P.mint].map((c, i) => color(`Hanging garment ${i + 1}`, kids ? c : [P.sky, P.blush, P.butter, P.teal][i])),
  };
  return { W, D, H, entry, tall, kids, wallC, awningC, accentC, doorC, textures, materials, M, signTexture };
}

async function makeShop(row, kind) {
  const S = await makeCommon(row, kind), { W, D, H, entry, tall, kids, M, signTexture } = S;
  const { x: ex, z: ez } = entry;
  if (tall) makeTallShop(S, row);
  else makeLowShop(S, row);
  streetDetails(S, row, M.sign);
  // All base materials stay bright; keep the bake gentle around the many touching shop details.
  return { materials: S.materials, textures: S.textures, bake: { rays: 48, far: 1.0, strength: 0.18 } };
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
  const { W, D, H, entry, M, kids, signTexture } = S, ex = entry.x, ez = entry.z;
  const bodyW = W * 0.82, bodyD = D * 0.76, front = ez - 0.72, back = front - bodyD, centerZ = (front + back) / 2;
  const eaveY = H - 0.70;
  box(M.stone, 0, 0.09, centerZ, bodyW + 0.12, 0.18, bodyD + 0.12);
  shopShell(M, 0, bodyW, bodyD, front, back, eaveY, ex);
  box(M.ivory, 0, 0.30, centerZ, bodyW + 0.08, 0.10, bodyD + 0.08);
  hipRoof(M.roof, 0, 0, W, D, eaveY, H, W * 0.20);
  for (const z of [-D / 2 + 0.035, D / 2 - 0.035]) box(M.roofEdge, 0, eaveY - 0.015, z, W, 0.10, 0.07);
  for (const x of [-W / 2 + 0.035, W / 2 - 0.035]) box(M.roofEdge, x, eaveY - 0.015, 0, 0.07, 0.10, D - 0.07);
  // A continuous front rain gutter and its downpipe follow the original low hipped eaves.
  box(M.roofEdge, 0, eaveY - 0.055, D / 2 - 0.055, W - 0.08, 0.095, 0.11);
  const right = bodyW / 2, left = -right;
  const lowerY = 1.42;
  windowOnFace(M, '+z', front, -1.25, lowerY, 1.18, 1.22, 0, { shutter: true });
  windowOnFace(M, '+z', front, 1.27, lowerY, 1.42, 1.27, 1, { shutter: true });
  windowOnFace(M, '+x', right, 0.10, 1.40, 0.96, 1.05, 2, { shutter: false });
  windowOnFace(M, '+x', right, 1.30, 1.40, 0.92, 1.05, 3, { shutter: false });
  windowOnFace(M, '-x', left, -0.42, 1.42, 1.08, 1.08, 2, { shutter: false });
  windowOnFace(M, '-z', back, 1.40, 1.43, 0.85, 0.76, 3, { shutter: false });
  entranceExtras(M, row, front, entry, M.sign, false);
  makeCanopy(S, row, front, bodyW, false);
  makeSign(M, ex, 2.78, front + 0.035, Math.min(2.70, W * 0.56), 0.55, M.sign);
  // A small sage air vent remains on the back roof slope, below the original ridge.
  const vx = 0.72, vz = -D * 0.40, slopeY = eaveY + (H - eaveY) * (1 - Math.abs(vz) / (D / 2));
  box(M.roofEdge, vx, slopeY + 0.018, vz, 0.32, 0.045, 0.30);
  cylinder(M.metal, vx, slopeY + 0.12, vz, 0.085, 0.20, { seg: 8, res: 5 });
  box(M.roofEdge, vx, slopeY + 0.235, vz, 0.21, 0.035, 0.20);
  addAC(M, right, back);
  addDrain(M, right - 0.08, back + 0.09, eaveY - 0.12, 1);
  // A compact side notice for hemming and new arrivals.
  faceBox(M.ivory, '+x', 0.10, 2.18, 0.07, 0.64, 0.24, 0.065, right);
  faceDecal(M.sign, '+x', 0.10, 2.18, 0.109, 0.58, 0.19, right, [264, 124, 120, 124]);
}

function makeTallShop(S, row) {
  const { W, D, H, entry, M, signTexture } = S, ex = entry.x, ez = entry.z;
  const bodyW = W * 0.86, bodyD = D * 0.72, front = ez - 0.78, back = front - bodyD, centerZ = (front + back) / 2;
  const right = ex + bodyW / 2, left = ex - bodyW / 2, wallTop = 4.20, deckY = 4.23;
  box(M.stone, ex, 0.09, centerZ, bodyW + 0.10, 0.18, bodyD + 0.10);
  box(M.wall, ex, (0.18 + wallTop) / 2, centerZ, bodyW, wallTop - 0.18, bodyD);
  box(M.ivory, ex, 0.32, centerZ, bodyW + 0.08, 0.10, bodyD + 0.08);
  // The broad original flat roof and its cream parapet remain the B form's landmark.
  box(M.flatRoof, 0, deckY, 0, W, 0.12, D);
  for (const z of [-D / 2 + 0.06, D / 2 - 0.06]) box(M.ivory, 0, 4.40, z, W, 0.24, 0.12);
  for (const x of [-W / 2 + 0.06, W / 2 - 0.06]) box(M.ivory, x, 4.40, 0, 0.12, 0.24, D - 0.24);
  // The original offset rooftop room keeps its low hipped cap and short ridge.
  const towerX = -0.67, towerZ = -0.58, towerW = 1.88, towerD = 1.96;
  box(M.stone, towerX, 4.33, towerZ, towerW + 0.12, 0.10, towerD + 0.12);
  box(M.wall, towerX, 4.65, towerZ, towerW, 0.64, towerD);
  box(M.ivory, towerX, 4.99, towerZ + towerD / 2 - 0.02, towerW + 0.04, 0.08, 0.09);
  hipRoof(M.roof, towerX, towerZ, towerW + 0.18, towerD + 0.18, 5.00, H, 0.55);
  for (let i = 0; i < 4; i++) box(M.roofEdge, towerX - 0.29 + i * 0.19, 4.56 + i * 0.065, towerZ + towerD / 2 + 0.078, 0.10, 0.025, 0.025);

  // Two shop windows and a recessed porch retain the ground floor layout.
  windowOnFace(M, '+z', front, ex - 1.50, 1.42, 1.18, 1.20, 0, { shutter: true });
  windowOnFace(M, '+z', front, ex + 1.52, 1.42, 1.24, 1.20, 1, { shutter: true });
  // Three smaller upper windows read clearly above the street sign fascia.
  for (const [i, dx] of [-1.55, 0, 1.55].entries()) windowOnFace(M, '+z', front, ex + dx, 3.48, 0.92, 0.78, i % 4, { sill: true, shutter: false });
  for (const u of [0.0, 1.30]) windowOnFace(M, '+x', right, u, 1.45, 0.92, 1.06, u === 0 ? 2 : 3, { shutter: false });
  for (const u of [0.05, 1.28]) windowOnFace(M, '-x', left, u, 1.45, 0.92, 1.06, u === 0.05 ? 3 : 2, { shutter: false });
  windowOnFace(M, '-z', back, -ex - 1.20, 1.47, 0.88, 0.78, 2, { shutter: false });
  windowOnFace(M, '-z', back, -ex + 0.60, 3.48, 0.90, 0.76, 1, { sill: true, shutter: false });
  entranceExtras(M, row, front, entry, signTexture, true);
  makeCanopy(S, row, front, bodyW, true);
  makeSign(M, ex, 2.78, D / 2 - 0.14, Math.min(2.88, W * 0.54), 0.59, signTexture);
  addAC(M, right, back);
  addDrain(M, right - 0.08, back + 0.09, wallTop - 0.10, 1);
  addDrain(M, left + 0.08, back + 0.09, wallTop - 0.10, -1);
  // A modest rooftop tank and paired vents sit on the flat terrace, below the raised hip roof.
  box(M.metal, 1.48, 4.34, -0.55, 0.74, 0.12, 0.72);
  for (const dx of [-0.25, 0.25]) for (const dz of [-0.23, 0.23]) cylinder(M.metal, 1.48 + dx, 4.40, -0.55 + dz, 0.025, 0.12, { seg: 8, res: 5 });
  cylinder(M.ivory, 1.48, 4.70, -0.55, 0.31, 0.56, { seg: 12, res: 5 });
  cylinder(M.awningA, 1.48, 4.99, -0.55, 0.33, 0.06, { seg: 12, res: 5 });
  cylinder(M.metal, 1.48, 5.08, -0.55, 0.055, 0.13, { seg: 8, res: 5 });
  for (const x of [-2.05, 2.10]) {
    cylinder(M.dark, x, 4.48, 1.05, 0.11, 0.10, { seg: 8, res: 5 });
    cylinder(M.metal, x, 4.70, 1.05, 0.065, 0.36, { seg: 8, res: 5 });
    box(M.dark, x, 4.90, 1.05, 0.21, 0.035, 0.18);
  }
}

function makeCanopy(S, row, bodyFront, bodyW, big) {
  const { W, D, entry, M } = S, ex = entry.x;
  const outerZ = D / 2 - 0.14, backZ = bodyFront - 0.10, depth = outerZ - backZ, centerZ = (outerZ + backZ) / 2;
  const aw = W * (big ? 0.90 : 0.92), y = big ? 2.27 : 2.21;
  box(M.awningA, ex, y, centerZ, aw, 0.12, depth);
  const count = 12, sw = aw / count;
  for (let i = 0; i < count; i++) {
    const x = ex - aw / 2 + (i + 0.5) * sw;
    box(i % 2 ? M.awningB : M.awningA, x, y + 0.066, centerZ, sw + 0.003, 0.022, depth - 0.03);
    box(i % 2 ? M.awningB : M.awningA, x, y - 0.012, outerZ - 0.035, sw + 0.003, 0.13, 0.07);
  }
  for (const x of [ex - aw * 0.34, ex, ex + aw * 0.34]) rod(M.brand, [x, y - 0.02, backZ + 0.03], [x, y - 0.03, outerZ - 0.06], 0.018);
  if (big) {
    // The broad second-storey porch returns around the original right side and stands on square timber posts.
    const retW = 0.72, retD = bodyFront - (bodyFront - (D * 0.72)) + 0.10;
    const bodyBack = bodyFront - D * 0.72, rx = ex + bodyW / 2 + 0.10, rz = (bodyFront + bodyBack) / 2;
    box(M.awningA, rx, y, rz, retW, 0.12, retD);
    for (const z of [outerZ - 0.08, bodyBack + 0.12]) {
      const px = ex + aw / 2 - 0.12;
      box(M.wood, px, 1.17, z, 0.11, 2.20, 0.11);
      box(M.stone, px, 0.065, z, 0.18, 0.13, 0.18);
      box(M.wood, rx + retW / 2 - 0.08, 1.17, z, 0.11, 2.20, 0.11);
      box(M.stone, rx + retW / 2 - 0.08, 0.065, z, 0.18, 0.13, 0.18);
    }
    for (const x of [ex - aw / 2 + 0.12, ex + aw / 2 - 0.12]) box(M.wood, x, 2.21, centerZ, 0.11, 0.09, depth);
  }
}

function streetDetails(S, row, signTexture) {
  const { W, D, entry, M, kids, tall } = S, ex = entry.x;
  const lineZ = D / 2 - 0.49;
  garmentRack(M, ex - 1.48, lineZ, !kids);
  bench(M, ex + 0.95, lineZ - 0.03);
  recyclingBin(M, ex + 1.83, lineZ - 0.01);
  plant(M, ex - W * 0.41, lineZ - 0.02, 0.92);
  plant(M, ex + W * 0.41, lineZ - 0.02, 0.88);
  // A small wall-mounted sale card sits beside the door, clear of the glass and the canopy sign.
  const front = entry.z - (tall ? 0.78 : 0.72);
  box(M.brand, ex + 1.93, 1.72, front + 0.04, 0.48, 0.40, 0.07);
  atlasDecal(signTexture, ex + 1.93, 1.72, front + 0.079, 0.42, 0.34, '+z', [264, 124, 120, 124], 512, 256);
}

export async function makeKids(row) { return makeShop(row, 'kids'); }
export async function makeSports(row) { return makeShop(row, 'sports'); }
