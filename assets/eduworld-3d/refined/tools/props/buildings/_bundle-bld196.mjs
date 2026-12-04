import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { drawing, labelTexture } from '../../style.mjs';

const rgba = (c) => [...c.map((v) => v / 255), 1];

const schemes = {
  storage: {
    name: '수납용품점', sub: '생활 수납 · HOUSEHOLD',
    a: { wall: [218, 198, 145], canopy: [139, 164, 95], door: [35, 82, 76], sign: [37, 78, 70], glass: [145, 198, 204] },
    b: { wall: [221, 170, 119], canopy: [198, 101, 70], door: [32, 71, 76], sign: [44, 67, 78], glass: [139, 190, 207] },
  },
  flooring: {
    name: '벽지·바닥재', sub: '벽지 · 마루 · 타일',
    a: { wall: [190, 210, 171], canopy: [99, 151, 132], door: [40, 76, 88], sign: [39, 78, 76], glass: [143, 197, 207] },
    b: { wall: [221, 169, 154], canopy: [206, 111, 82], door: [83, 46, 57], sign: [79, 54, 60], glass: [157, 193, 207] },
  },
};

function displayArt(kind, expanded) {
  const tint = expanded ? '#f4d5b5' : '#f0e4c2';
  const glass = kind === 'storage' ? '#aed5d9' : '#afd9df';
  const shelf = kind === 'storage' ? '#d3bb91' : '#b89c78';
  let goods;
  if (kind === 'storage') {
    goods = `<rect x="16" y="69" width="224" height="7" fill="${shelf}"/><rect x="16" y="126" width="224" height="7" fill="${shelf}"/>
      <g stroke="#f9efdc" stroke-width="3"><rect x="26" y="34" width="42" height="32" rx="5" fill="#e89f70"/><rect x="78" y="24" width="48" height="42" rx="6" fill="#87b8b5"/><rect x="136" y="38" width="39" height="28" rx="4" fill="#d9bf70"/><rect x="185" y="30" width="42" height="36" rx="5" fill="#ad9fca"/>
      <rect x="29" y="88" width="54" height="34" rx="6" fill="#8bb5c4"/><rect x="91" y="82" width="42" height="40" rx="5" fill="#d8a06f"/><rect x="142" y="91" width="39" height="31" rx="4" fill="#9eb97a"/><rect x="189" y="84" width="42" height="38" rx="5" fill="#c8a5b4"/></g>
      <g fill="#fff4dd"><path d="M37 47h20v4H37zM90 38h22v4H90zM39 102h33v4H39zM102 96h20v4h-20z"/></g>`;
  } else {
    goods = `<rect x="15" y="71" width="226" height="7" fill="${shelf}"/><rect x="15" y="127" width="226" height="7" fill="${shelf}"/>
      <g stroke="#f8f0df" stroke-width="3"><rect x="24" y="24" width="31" height="44" rx="15" fill="#d88d77"/><ellipse cx="39.5" cy="31" rx="8" ry="5" fill="#f5d9bb"/><rect x="66" y="31" width="32" height="37" rx="15" fill="#8fb7ac"/><ellipse cx="82" cy="37" rx="8" ry="5" fill="#e9d8ba"/><rect x="109" y="21" width="33" height="47" rx="15" fill="#c3a6c8"/><ellipse cx="125.5" cy="29" rx="8" ry="5" fill="#f3e5cd"/><rect x="153" y="29" width="31" height="39" rx="15" fill="#d5b36c"/><ellipse cx="168.5" cy="36" rx="8" ry="5" fill="#f6ebd4"/><rect x="195" y="25" width="32" height="43" rx="15" fill="#83aebd"/><ellipse cx="211" cy="33" rx="8" ry="5" fill="#f5e6cf"/>
      <rect x="24" y="87" width="53" height="34" fill="#b7c89e"/><rect x="84" y="87" width="52" height="34" fill="#d7a28c"/><rect x="143" y="87" width="42" height="34" fill="#dfc681"/><rect x="192" y="87" width="37" height="34" fill="#93b7c1"/></g>
      <path d="M34 95h31v17H34zM94 95h32v17H94zM151 95h25v17h-25zM199 95h23v17h-23z" fill="${tint}" opacity=".75"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="176"><rect width="256" height="176" fill="${glass}"/><path d="M0 0h256v33H0z" fill="#edf0df" opacity=".52"/><path d="M18 2h18L4 174h-18z" fill="#fff" opacity=".17"/><rect x="8" y="12" width="240" height="151" rx="4" fill="none" stroke="#f6eedc" stroke-width="5"/>${goods}<rect x="0" y="151" width="256" height="25" fill="#e2d3b7"/><text x="128" y="169" font-family="WenQuanYi Zen Hei" font-size="13" text-anchor="middle" fill="#665d4e">${kind === 'storage' ? '정리함 · 생활용품' : '벽지 샘플 · 바닥재'}</text></svg>`;
}

function addPolygon(material, vertices) {
  const P = [], N = [], U = [], I = [];
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  let n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const len = Math.hypot(...n) || 1;
  n = n.map((v) => v / len);
  if (n[1] < 0) n = n.map((v) => -v);
  for (const p of vertices) { P.push(...p); N.push(...n); U.push(p[0], p[2]); }
  for (let i = 1; i < vertices.length - 1; i++) I.push(0, i, i + 1);
  const min = [0, 1, 2].map((k) => Math.min(...vertices.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...vertices.map((p) => p[k])));
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, box: { min, max } });
}

function hipRoof(material, edgeMaterial, cx, cz, w, d, eaveY, peakY) {
  const hx = w / 2, hz = d / 2, ridgeHalf = Math.abs(w - d) / 2;
  const A = [cx - hx, eaveY, cz - hz], B = [cx + hx, eaveY, cz - hz];
  const C = [cx + hx, eaveY, cz + hz], D = [cx - hx, eaveY, cz + hz];
  const R1 = [cx - ridgeHalf, peakY, cz], R2 = [cx + ridgeHalf, peakY, cz];
  if (w >= d) {
    addPolygon(material, [D, C, R2, R1]);
    addPolygon(material, [B, A, R1, R2]);
    addPolygon(material, [C, B, R2]);
    addPolygon(material, [A, D, R1]);
  } else {
    addPolygon(material, [D, C, R2]);
    addPolygon(material, [B, A, R1]);
    addPolygon(material, [C, B, R1, R2]);
    addPolygon(material, [A, D, R2, R1]);
  }
  const fasciaY = eaveY - 0.045;
  box(edgeMaterial, cx, fasciaY, cz + hz - 0.035, w, 0.09, 0.07);
  box(edgeMaterial, cx, fasciaY, cz - hz + 0.035, w, 0.09, 0.07);
  box(edgeMaterial, cx + hx - 0.035, fasciaY, cz, 0.07, 0.09, d);
  box(edgeMaterial, cx - hx + 0.035, fasciaY, cz, 0.07, 0.09, d);
}

function materialsFor(scheme) {
  const materials = [], M = {};
  const color = (key, name, c) => { M[key] = materials.length; materials.push({ name, color: rgba(c) }); };
  color('wall', 'sun-warmed plaster', scheme.wall);
  color('trim', 'ivory window trim', [247, 230, 196]);
  color('base', 'sandstone plinth', [196, 175, 135]);
  color('roof', 'dark slate roof', [38, 54, 60]);
  color('roofEdge', 'slate roof fascia', [62, 80, 87]);
  color('awning', 'shop awning', scheme.canopy);
  color('awningEdge', 'awning edge', [239, 206, 157]);
  color('door', 'deep painted door', scheme.door);
  color('glass', 'flat blue glass', scheme.glass);
  color('wood', 'warm wood', [160, 116, 76]);
  color('metal', 'dark metal', [72, 91, 97]);
  color('lamp', 'lamp glow', [255, 222, 132]);
  color('pot', 'terracotta pot', [183, 116, 82]);
  color('leaf', 'leaf green', [86, 140, 82]);
  color('leaf2', 'leaf light', [144, 175, 91]);
  color('bench', 'bench wood', [151, 111, 76]);
  color('recycle', 'recycling blue', [88, 145, 160]);
  color('waste', 'waste green', [122, 153, 93]);
  color('sign', 'sign board', scheme.sign);
  return { materials, M };
}

function frontWindow(M, x, y, w, h, wallZ, picture = false, upper = false) {
  const glassZ = wallZ + 0.028;
  if (picture) decal(M.display, x, y, glassZ, w - 0.1, h - 0.1, '+z');
  else box(M.glass, x, y, glassZ, w - 0.1, h - 0.1, 0.018);
  const z = wallZ + 0.06;
  for (const side of [-1, 1]) box(M.trim, x + side * (w / 2), y, z, 0.075, h + 0.12, 0.07);
  box(M.trim, x, y + h / 2, z, w + 0.08, 0.075, 0.07);
  box(M.trim, x, y - h / 2, z, w + 0.08, 0.075, 0.07);
  box(M.trim, x, y, z - 0.008, 0.04, h, 0.04);
  if (!picture) {
    box(M.trim, x, y + 0.03, z + 0.008, w - 0.08, 0.035, 0.03);
    for (const side of [-1, 1]) box(M.trim, x + side * (w * 0.36), y, z + 0.016, 0.055, h - 0.06, 0.028);
  }
  box(M.base, x, y - h / 2 - 0.085, wallZ + 0.075, w + 0.18, 0.07, 0.14);
  if (upper) {
    for (const side of [-1, 1]) box(M.awningEdge, x + side * (w / 2 - 0.1), y, z + 0.02, 0.09, h - 0.12, 0.028);
  }
}

function sideWindow(M, xFace, y, z, w, h, sign = 1) {
  const glassX = xFace + sign * 0.025, frameX = xFace + sign * 0.06;
  box(M.glass, glassX, y, z, 0.018, h - 0.1, w - 0.1);
  for (const side of [-1, 1]) box(M.trim, frameX, y, z + side * w / 2, 0.07, h + 0.12, 0.075);
  box(M.trim, frameX, y + h / 2, z, 0.07, 0.075, w + 0.08);
  box(M.trim, frameX, y - h / 2, z, 0.07, 0.075, w + 0.08);
  box(M.trim, frameX + sign * 0.008, y, z, 0.04, h, 0.04);
  box(M.base, xFace + sign * 0.045, y - h / 2 - 0.085, z, 0.08, 0.07, w + 0.18);
}

function frontDoor(M, ex, ez, wallZ, gap, rowD, expanded) {
  const doorW = 0.88, doorH = 1.98, frameZ = wallZ + 0.055;
  const returnDepth = Math.max(0.1, ez - wallZ + 0.09);
  for (const side of [-1, 1]) {
    box(M.wall, ex + side * (doorW / 2 + 0.052), 1.075, (wallZ + ez) / 2, 0.105, 2.05, returnDepth);
    box(M.trim, ex + side * (doorW / 2 + 0.045), 1.075, frameZ, 0.09, 2.05, 0.10);
  }
  box(M.trim, ex, 2.13, frameZ, doorW + 0.18, 0.12, 0.1);
  box(M.door, ex, doorH / 2 + 0.015, ez + 0.025, doorW, doorH, 0.075);
  box(M.wood, ex, 1.42, ez + 0.067, doorW - 0.16, 0.76, 0.014);
  box(M.wood, ex, 0.54, ez + 0.068, doorW - 0.16, 0.36, 0.014);
  box(M.trim, ex, 1.15, ez + 0.078, doorW - 0.1, 0.035, 0.018);
  box(M.metal, ex + 0.27, 1.02, ez + 0.092, 0.034, 0.23, 0.035);
  box(M.metal, ex + 0.27, 1.15, ez + 0.1, 0.055, 0.04, 0.06);
  box(M.metal, ex, 0.38, ez + 0.083, doorW - 0.08, 0.16, 0.025);
  const frontSpace = rowD / 2 - ez;
  const stepDepth = Math.max(0.10, Math.min(0.36, frontSpace - 0.025));
  box(M.base, ex, 0.065, ez + stepDepth / 2 + 0.015, 1.14, 0.13, stepDepth);
  box(M.trim, ex, 0.145, ez + 0.025, 1.05, 0.05, 0.18);

  const plaqueX = ex - 0.64, plaqueY = 1.67, plaqueZ = wallZ + 0.047;
  box(M.metal, plaqueX, plaqueY, plaqueZ, 0.36, 0.22, 0.05);
  decal(M.plate, plaqueX, plaqueY, plaqueZ + 0.027, 0.31, 0.17, '+z');
  const lampX = ex + 0.68;
  box(M.metal, lampX, 2.02, wallZ + 0.055, 0.13, 0.22, 0.09);
  box(M.lamp, lampX, 2.02, wallZ + 0.11, 0.082, 0.13, 0.02);
  box(M.metal, lampX, 2.15, wallZ + 0.085, 0.17, 0.04, 0.14);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, 0.14 * scale, z, 0.14 * scale, 0.28 * scale, { seg: 8, res: 0.25 });
  cylinder(M.base, x, 0.29 * scale, z, 0.115 * scale, 0.025 * scale, { seg: 8, res: 0.25 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, dx = Math.cos(a) * 0.13 * scale, dz = Math.sin(a) * 0.1 * scale;
    box(i % 2 ? M.leaf : M.leaf2, x + dx, 0.46 * scale + (i % 2) * 0.03, z + dz, 0.15 * scale, 0.27 * scale, 0.13 * scale);
  }
}

function bench(M, x, z) {
  for (const side of [-1, 1]) {
    box(M.metal, x + side * 0.34, 0.22, z - 0.02, 0.045, 0.42, 0.055);
    box(M.metal, x + side * 0.34, 0.51, z - 0.17, 0.045, 0.72, 0.045);
  }
  for (let i = 0; i < 3; i++) box(M.bench, x, 0.43, z - 0.13 + i * 0.13, 0.82, 0.055, 0.105);
  for (let i = 0; i < 3; i++) box(M.bench, x, 0.66, z - 0.3 + i * 0.13, 0.82, 0.06, 0.095);
}

function bins(M, x, z) {
  for (let i = 0; i < 2; i++) {
    const bx = x + i * 0.35, mat = i ? M.waste : M.recycle;
    box(mat, bx, 0.28, z, 0.3, 0.55, 0.28);
    box(M.metal, bx, 0.57, z, 0.33, 0.055, 0.31);
    box(M.trim, bx, 0.44, z + 0.146, 0.19, 0.12, 0.018);
  }
}

function drainpipes(M, wallLeft, wallRight, wallBack, wallTop) {
  for (const x of [wallLeft - 0.035, wallRight + 0.035]) {
    const z = wallBack + 0.035, length = wallTop - 0.08;
    cylinder(M.roofEdge, x, length / 2 + 0.035, z, 0.028, length, { seg: 8, res: 0.3 });
    for (const y of [0.4, wallTop * 0.52, wallTop - 0.45]) box(M.metal, x, y, z + 0.02, 0.08, 0.035, 0.035);
  }
  box(M.roofEdge, (wallLeft + wallRight) / 2, wallTop - 0.06, wallBack - 0.035, wallRight - wallLeft - 0.08, 0.1, 0.07);
}

function acUnit(M, wallRight, wallBack, expanded, width) {
  const x = Math.min(width / 2 - 0.18, wallRight + 0.02);
  const z = wallBack + 1.05, y = expanded ? 3.15 : 1.95;
  box(M.trim, x - 0.04, y, z, 0.32, 0.45, 0.78);
  box(M.metal, x + 0.124, y, z, 0.025, 0.35, 0.65);
  cylinder(M.roofEdge, x + 0.145, y, z - 0.08, 0.135, 0.025, { axis: 'x', seg: 10, res: 0.25 });
  cylinder(M.metal, x + 0.165, y, z - 0.08, 0.044, 0.025, { axis: 'x', seg: 8, res: 0.25 });
  for (const dz of [-0.30, 0.30]) box(M.metal, x + 0.04, y - 0.25, z + dz, 0.18, 0.035, 0.045);
}

function backDoor(M, x, wallBack, expanded) {
  const w = 0.86, h = 1.95, face = wallBack - 0.035;
  box(M.trim, x, 1.04, face, w + 0.16, h + 0.12, 0.09);
  box(M.door, x, h / 2 + 0.025, wallBack - 0.065, w, h, 0.07);
  box(M.wood, x, 1.38, wallBack - 0.105, w - 0.14, 0.78, 0.018);
  box(M.metal, x + 0.27, 1.0, wallBack - 0.095, 0.035, 0.23, 0.035);
  const stepDepth = 0.16;
  box(M.base, x, 0.065, wallBack - stepDepth / 2 + 0.04, 1.12, 0.13, stepDepth);
  box(M.metal, x + 0.61, 2.04, wallBack - 0.035, 0.12, 0.18, 0.08);
  box(M.lamp, x + 0.61, 2.04, wallBack - 0.09, 0.075, 0.11, 0.02);
}

function signAndCanopy(M, row, ex, wallZ, canopyY, expanded, name, sub, scheme) {
  const canopyDepth = row.d / 2 - wallZ, canopyZ = wallZ + canopyDepth / 2;
  box(M.awning, 0, canopyY, canopyZ, row.w, 0.18, canopyDepth);
  box(M.awningEdge, 0, canopyY - 0.045, row.d / 2 - 0.023, row.w, 0.09, 0.045);
  if (expanded) {
    for (const side of [-1, 1]) {
      const px = side * (row.w / 2 - 0.12), h = canopyY - 0.09;
      box(M.wood, px, h / 2, row.d / 2 - 0.055, 0.085, h, 0.085);
      box(M.metal, px, canopyY - 0.12, row.d / 2 - 0.055, 0.12, 0.045, 0.11);
    }
  }
  const signX = ex, signY = expanded ? 2.92 : 2.77, signZ = row.d / 2 - 0.06;
  const sw = Math.min(1.62, row.w * 0.31), sh = 0.56;
  box(M.sign, signX, signY, signZ, sw, sh, 0.11);
  decal(M.signPrint, signX, signY, signZ + 0.058, sw - 0.08, sh - 0.075, '+z');
  for (const side of [-1, 1]) {
    box(M.metal, signX + side * sw * 0.34, (signY - sh / 2 + canopyY + 0.09) / 2,
      signZ - 0.035, 0.035, Math.max(0.08, signY - sh / 2 - canopyY - 0.01), 0.045);
    box(M.metal, signX + side * sw * 0.34, canopyY + 0.09, canopyZ + canopyDepth * 0.08,
      0.035, 0.04, Math.max(0.04, canopyDepth * 0.82));
  }
}

async function storefront(row, kind) {
  const schemePair = schemes[kind];
  const expanded = /-b-v1$/.test(row.short || row.id || '') || row.h > 4;
  const scheme = expanded ? schemePair.b : schemePair.a;
  const { materials, M } = materialsFor(scheme);
  const textures = [];
  const sign = await awaitableLabel(schemePair.name, schemePair.sub, scheme.sign);
  const display = await drawing(displayArt(kind, expanded), 256, 176);
  const plate = await labelTexture([{ text: '12-3', size: 54, color: '#364b4d' }], {
    paper: '#f4e8c8', border: '#bd9660', radius: 7, width: 180, height: 82, out: [128, 64],
  });
  textures.push(sign, display, plate);
  M.signPrint = materials.length; materials.push({ name: 'Korean shop sign', texture: 0 });
  M.display = materials.length; materials.push({ name: 'shop window display', texture: 1 });
  M.plate = materials.length; materials.push({ name: 'house number plate', texture: 2 });

  const { w, d, h } = row, ex = row.entrance?.x ?? 0, ez = row.entrance?.z ?? d / 2 - 0.23;
  if (row.entrance && (row.entrance.nx !== 0 || row.entrance.nz !== 1)) throw new Error('Expected a +z shop entrance');
  const wallW = w - (expanded ? 0.47 : 0.35);
  const wallX = expanded ? ex : 0.06;
  const wallLeft = wallX - wallW / 2, wallRight = wallX + wallW / 2;
  const wallFront = d / 2 - (expanded ? 0.855 : 0.41);
  const wallBack = -d / 2 + (expanded ? 0.12 : 0.17);
  const wallD = wallFront - wallBack, wallZ = (wallFront + wallBack) / 2;
  const wallTop = expanded ? 4.40 : 2.63;
  const canopyY = expanded ? 2.48 : 2.35;

  // Solid plaster shop shell, with a restrained plinth and matching end walls.
  box(M.wall, wallX, wallTop / 2, wallZ, wallW, wallTop, wallD);
  box(M.base, wallX, 0.115, wallZ, wallW, 0.23, wallD);
  box(M.trim, wallX, 0.29, wallFront + 0.012, wallW - 0.04, 0.045, 0.028);

  if (expanded) {
    // Broad flat roof terrace and low parapet retain the original two-storey mass.
    box(M.roof, 0, 4.46, 0, w, 0.12, d);
    const parapetY = 4.70, parapetH = 0.34, inset = 0.07;
    box(M.trim, 0, parapetY, d / 2 - inset, w - 0.10, parapetH, 0.12);
    box(M.trim, 0, parapetY, -d / 2 + inset, w - 0.10, parapetH, 0.12);
    box(M.trim, w / 2 - inset, parapetY, 0, 0.12, parapetH, d - 0.24);
    box(M.trim, -w / 2 + inset, parapetY, 0, 0.12, parapetH, d - 0.24);

    const hutX = ex, hutZ = -0.32, hutW = 2.35, hutD = 1.82, hutBase = 4.52, hutEave = 5.04;
    box(M.wall, hutX, (hutBase + hutEave) / 2, hutZ, hutW, hutEave - hutBase, hutD);
    box(M.trim, hutX, hutEave - 0.045, hutZ, hutW + 0.08, 0.09, hutD + 0.08);
    hipRoof(M.roof, M.roofEdge, hutX, hutZ, hutW + 0.1, hutD + 0.1, hutEave, h);
    frontWindow(M, hutX, 4.79, 0.68, 0.39, hutZ + hutD / 2, false, true);
    for (const side of [-1, 1]) {
      const ventX = side * (w / 2 - 0.62), ventZ = -d / 2 + 0.62;
      box(M.metal, ventX, 4.72, ventZ, 0.62, 0.34, 0.48);
      box(M.trim, ventX, 4.90, ventZ, 0.68, 0.045, 0.52);
      for (let i = 0; i < 3; i++) box(M.roofEdge, ventX, 4.64 + i * 0.08, ventZ + 0.12, 0.4, 0.025, 0.025);
    }
  } else {
    const eaveY = 2.63;
    box(M.trim, wallX, eaveY - 0.055, wallZ, wallW, 0.11, wallD);
    hipRoof(M.roof, M.roofEdge, 0, 0, w, d, eaveY, h);
    const ventZ = -d * 0.27, roofY = eaveY + (h - eaveY) * (1 - Math.abs(ventZ) / (d / 2));
    box(M.metal, -0.66, roofY + 0.13, ventZ, 0.53, 0.24, 0.36);
    box(M.roofEdge, -0.66, roofY + 0.27, ventZ, 0.59, 0.04, 0.42);
    for (let i = 0; i < 3; i++) box(M.roofEdge, -0.66, roofY + 0.045 + i * 0.06, ventZ + 0.1, 0.36, 0.018, 0.02);
  }

  // Street-facing glazing: actual frames, projecting sills, and illustrated merchandise behind it.
  const displayW = Math.min(1.5, w * 0.285), lowerY = 1.30;
  const lowerOffset = expanded ? 1.63 : 1.3;
  for (const side of [-1, 1]) frontWindow(M, ex + side * lowerOffset, lowerY, displayW, 1.06, wallFront, true);
  if (expanded) {
    const upperY = 3.62, upperW = 1.05;
    const upperOffset = Math.min(2.25, w / 2 - upperW / 2 - 0.09 - Math.abs(ex));
    for (const u of [-upperOffset, 0, upperOffset]) frontWindow(M, ex + u, upperY, upperW, 1.0, wallFront, false, true);
  }
  for (const side of [-1, 1]) {
    const face = side > 0 ? wallRight : wallLeft;
    const sgn = side;
    sideWindow(M, face, expanded ? 1.31 : 1.35, -1.10, 0.90, 1.04, sgn);
    sideWindow(M, face, expanded ? 3.35 : 1.35, 0.35, 0.82, expanded ? 0.92 : 1.04, sgn);
  }

  frontDoor(M, ex, ez, wallFront, d / 2 - wallFront, d, expanded);
  signAndCanopy(M, row, ex, wallFront, canopyY, expanded, schemePair.name, schemePair.sub, scheme);
  backDoor(M, ex + 0.48, wallBack, expanded);
  drainpipes(M, wallLeft, wallRight, wallBack, wallTop);
  acUnit(M, wallRight, wallBack, expanded, w);

  // Small street furniture stays within the shop's original roof and canopy outline.
  const gap = d / 2 - wallFront, streetZ = wallFront + gap * 0.69;
  bench(M, ex - Math.min(1.38, w * 0.25), wallFront + gap * 0.43);
  plant(M, ex + Math.min(1.48, w * 0.28), streetZ - 0.03, 0.88);
  bins(M, ex - Math.min(2.22, w * 0.37), wallFront + gap * 0.57);
  if (expanded) {
    plant(M, ex + Math.min(2.35, w * 0.34), wallFront + gap * 0.42, 0.78);
  }

  return { materials, textures, bake: { strength: 0.15 } };
}

function awaitableLabel(name, sub, signColor) {
  // labelTexture is async; this wrapper is awaited by the caller before assembly.
  return labelTexture([
    { text: name, size: 48, color: '#fff5d9' },
    { text: sub, size: 22, color: '#e9d9b8' },
  ], {
    paper: `rgb(${signColor.join(',')})`, border: '#d7bd81', radius: 8,
    width: 520, height: 150, out: [384, 112],
  });
}

export async function makeStorageShop(row) { return storefront(row, 'storage'); }
export async function makeFlooringShop(row) { return storefront(row, 'flooring'); }
