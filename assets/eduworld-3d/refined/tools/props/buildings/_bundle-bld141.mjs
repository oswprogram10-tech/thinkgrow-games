// L20 cultural halls: retain the low hipped-roof A silhouette, the raised
// rooftop pavilion on B, and the traditional arts hall's rounded entry porch.
import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const linear = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const mix = (a, b, t) => a.map((v, i) => Math.round(v * (1 - t) + b[i] * t));
const css = (c) => `rgb(${c.join(',')})`;
const font = 'WenQuanYi Zen Hei,Noto Sans CJK KR,sans-serif';

function mesh(material, points, indices) {
  const positions = points.flat();
  const a = points[1].map((v, k) => v - points[0][k]);
  const b = points[2].map((v, k) => v - points[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1;
  n = n.map((v) => v / len);
  const normals = points.flatMap(() => n);
  const min = [0, 1, 2].map((k) => Math.min(...points.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((p) => p[k])));
  allParts().push({ material, positions, normals, indices, uvs: points.flatMap((p) => [p[0] / 2.5, (p[2] + p[1] * 0.25) / 2.5]), box: { min, max } });
}

function upwardFace(material, points) {
  const a = points[1].map((v, k) => v - points[0][k]);
  const b = points[2].map((v, k) => v - points[0][k]);
  const y = a[2] * b[0] - a[0] * b[2];
  if (y < 0) points = [...points].reverse();
  mesh(material, points, points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3]);
}

let sharedTexture;
async function signAtlas() {
  if (sharedTexture) return sharedTexture;
  const entries = [
    { name: '문화유산 해설관', sub: '마을의 역사와 문화 이야기', bg: [47, 112, 105], number: '21-01', tag: '해설관 · 관람중' },
    { name: '문화유산 해설관', sub: '기록을 잇는 작은 전시관', bg: [160, 100, 67], number: '21-02', tag: '문화유산 · 전시중' },
    { name: '전통예술 전수관', sub: '풍물 · 탈춤 · 사물놀이', bg: [134, 71, 71], number: '21-03', tag: '전수관 · 수업중' },
    { name: '전통예술 전수관', sub: '우리 가락을 배우는 곳', bg: [61, 103, 128], number: '21-04', tag: '전통예술 · 연습중' },
  ];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#f4ead5"/>`;
  entries.forEach((e, i) => {
    const y = i * 96;
    svg += `<g transform="translate(0 ${y})"><rect x="3" y="3" width="506" height="90" rx="9" fill="${css(e.bg)}" stroke="#d6b779" stroke-width="5"/><rect x="13" y="12" width="56" height="68" rx="6" fill="#f4ead5"/><path d="M25 62 Q40 28 56 62 M28 51 Q40 38 53 51" fill="none" stroke="${css(e.bg)}" stroke-width="5"/><text x="296" y="47" font-family="${font}" font-size="31" font-weight="700" text-anchor="middle" fill="#fff6dc">${e.name}</text><text x="296" y="73" font-family="${font}" font-size="15" text-anchor="middle" fill="#f5d99a">${e.sub}</text></g>`;
    const x = (i % 4) * 128;
    svg += `<g transform="translate(${x} 384)"><rect x="4" y="5" width="120" height="54" rx="7" fill="${css(e.bg)}" stroke="#d6b779" stroke-width="3"/><text x="64" y="29" font-family="${font}" font-size="17" font-weight="700" text-anchor="middle" fill="#fff6dc">${e.number}</text><text x="64" y="48" font-family="${font}" font-size="10" text-anchor="middle" fill="#f5d99a">${e.tag}</text></g>`;
    svg += `<g transform="translate(${x} 448)"><rect x="4" y="5" width="120" height="54" rx="7" fill="#f7efd9" stroke="${css(e.bg)}" stroke-width="3"/><text x="64" y="38" font-family="${font}" font-size="17" font-weight="700" text-anchor="middle" fill="${css(e.bg)}">어서오세요</text></g>`;
  });
  svg += '</svg>';
  sharedTexture = await drawing(svg, 512, 512);
  return sharedTexture;
}

function palette(family, expanded) {
  const arts = family === 'arts';
  let wall, roof, door, accent, canopy;
  if (!arts && !expanded) {
    wall = [238, 221, 174]; roof = [91, 119, 126]; door = [55, 126, 119]; accent = [157, 108, 69]; canopy = [242, 230, 196];
  } else if (!arts) {
    wall = [190, 209, 177]; roof = [78, 106, 111]; door = [55, 102, 105]; accent = [177, 112, 69]; canopy = [220, 188, 139];
  } else if (!expanded) {
    wall = [238, 204, 180]; roof = [94, 109, 123]; door = [130, 70, 72]; accent = [171, 103, 78]; canopy = [247, 222, 181];
  } else {
    wall = [181, 211, 201]; roof = [71, 97, 114]; door = [57, 91, 118]; accent = [134, 91, 121]; canopy = [213, 198, 222];
  }
  const materials = [], M = {};
  const add = (key, color) => { M[key] = materials.push({ name: key, color: linear(color) }) - 1; };
  add('wall', wall); add('innerTrim', mix(wall, P.ivory, 0.56)); add('trim', P.ivory);
  add('stone', mix(P.sand, wall, 0.24)); add('roof', roof); add('roofEdge', mix(roof, P.charcoal, 0.32));
  add('door', door); add('doorInset', mix(door, P.charcoal, 0.16)); add('wood', arts ? [148, 100, 76] : [161, 120, 76]);
  add('accent', accent); add('canopy', canopy); add('stripe', arts ? P.ivory : P.butter);
  add('metal', [102, 112, 116]); add('brass', P.brass); add('glass', [137, 196, 184]);
  add('lamp', [255, 221, 133]); add('pot', arts ? P.clay : [178, 112, 77]);
  add('leaf', P.sage); add('leafLight', P.mint); add('soil', [96, 82, 64]); add('curtain', arts ? [231, 171, 151] : [220, 191, 139]);
  M.sign = materials.push({ name: 'Korean hall signs and number plates', texture: 0 }) - 1;
  return { materials, M };
}

function faceAt(x, z, facing = '+z') {
  const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  const put = (part) => transform(part, { rotY: angle, move: [x, 0, z] });
  return {
    box: (m, u, y, n, w, h, d) => put(box(m, u, y, n, w, h, d)),
    cylinder: (m, u, y, n, r, h, axis = 'y', seg = 8) => put(cylinder(m, u, y, n, r, h, { axis, seg, res: 8 })),
  };
}

function plaque(M, x, y, z, w, h, slot, row = 0, facing = '+z') {
  const p = decal(M.sign, x, y, z, w, h, facing);
  const px = (slot % 4) * 128, py = row ? 448 : 384;
  p.uvs = [px / 512, (py + 64) / 512, (px + 128) / 512, (py + 64) / 512, (px + 128) / 512, py / 512, px / 512, py / 512];
  return p;
}

function signboard(M, x, y, z, w, h, slot) {
  box(M.roofEdge, x, y, z, w + 0.10, h + 0.09, 0.10);
  box(M.accent, x, y, z + 0.054, w + 0.02, h + 0.02, 0.018);
  const p = decal(M.sign, x, y, z + 0.065, w, h, '+z');
  const py = slot * 96;
  p.uvs = [0, (py + 96) / 512, 1, (py + 96) / 512, 1, py / 512, 0, py / 512];
}

function windowOn(M, x, y, z, width, height, facing = '+z', flowers = true, compact = false) {
  const F = faceAt(x, z, facing), t = compact ? 0.055 : 0.075;
  const frameN = compact ? 0.025 : 0.062, frameD = compact ? 0.035 : 0.08;
  const sillN = compact ? 0.02 : 0.06, sillD = compact ? 0.04 : 0.14;
  // Recessed clean panes and raised timber-like frames are separate surfaces.
  F.box(M.glass, 0, y, compact ? 0.01 : 0.018, width - 2 * t, height - 2 * t, compact ? 0.012 : 0.018);
  F.box(M.curtain, -width * 0.30, y, 0, width * 0.12, height - 0.20, 0.006);
  for (const s of [-1, 1]) F.box(M.trim, s * (width - t) / 2, y, frameN, t, height, frameD);
  for (const s of [-1, 1]) F.box(M.trim, 0, y + s * (height - t) / 2, frameN, width, t, frameD);
  F.box(M.innerTrim, 0, y, compact ? 0.034 : 0.067, 0.045, height - 2 * t, compact ? 0.02 : 0.025);
  F.box(M.innerTrim, 0, y - 0.06, compact ? 0.034 : 0.067, width - 2 * t, 0.035, compact ? 0.02 : 0.025);
  F.box(M.stone, 0, y - height / 2 - 0.085, sillN, width + 0.16, 0.10, sillD);
  if (flowers) {
    const fy = y - height / 2 - 0.025;
    F.box(M.pot, 0, fy, 0.08, width * 0.72, 0.12, 0.12);
    F.box(M.soil, 0, fy + 0.064, 0.09, width * 0.66, 0.014, 0.10);
    for (let i = -1; i <= 1; i++) {
      const px = i * width * 0.22;
      F.box(i ? M.leaf : M.leafLight, px, fy + 0.18, 0.08, 0.065, 0.19 + (i === 0 ? 0.08 : 0), 0.06);
    }
  }
}

function entryDoor(M, row, front, height = 2.12) {
  const x = row.entrance?.x ?? 0;
  // A's navigation point is on the outside threshold; the door remains just
  // behind it and within the measured roof edge. B entrances are recessed.
  const half = row.d / 2;
  const z = front > half - 0.30 ? front + 0.035 : Math.max(front + 0.025, Math.min(row.entrance?.z ?? front + 0.04, half - 0.10));
  const base = 0.10, top = base + height;
  box(M.trim, x, base + height / 2, z, 1.22, height + 0.13, 0.15);
  box(M.door, x, base + height / 2, z + 0.085, 1.00, height, 0.055);
  box(M.doorInset, x, base + 0.48, z + 0.12, 0.76, 0.49, 0.025);
  box(M.glass, x, base + height - 0.52, z + 0.124, 0.70, 0.79, 0.018);
  box(M.innerTrim, x, base + height - 0.52, z + 0.142, 0.036, 0.80, 0.022);
  box(M.innerTrim, x, base + height - 0.52, z + 0.142, 0.70, 0.036, 0.022);
  box(M.brass, x + 0.31, 1.13, z + 0.15, 0.035, 0.27, 0.05);
  box(M.brass, x + 0.31, 1.29, z + 0.15, 0.11, 0.035, 0.05);
  box(M.brass, x, base + 1.09, z + 0.148, 0.86, 0.035, 0.025);
  box(M.stone, x, 0.07, Math.min(half - 0.12, Math.max(z + 0.08, row.entrance?.z ?? z + 0.12)), 1.38, 0.14, 0.24);
  return { x, z, top };
}

function frontLight(M, x, y, z) {
  box(M.roofEdge, x, y + 0.09, z, 0.16, 0.20, 0.09);
  box(M.brass, x, y + 0.12, z + 0.058, 0.12, 0.11, 0.03);
  box(M.lamp, x, y + 0.015, z + 0.065, 0.10, 0.09, 0.035);
}

function aCanopy(M, row, front) {
  const width = row.w - 0.72, z = front + 0.07;
  box(M.canopy, 0, 2.83, z, width, 0.13, 0.25);
  box(M.roofEdge, 0, 2.755, z + 0.12, width, 0.055, 0.045);
  for (let i = 0; i < 9; i++) {
    const x = -width / 2 + width * i / 8;
    box(M.stripe, x, 2.901, z, 0.065, 0.012, 0.245);
  }
  for (const x of [-width * 0.42, -width * 0.15, width * 0.15, width * 0.42]) {
    box(M.innerTrim, x, 1.40, front + 0.16, 0.13, 2.80, 0.15);
    box(M.stone, x, 0.09, front + 0.16, 0.23, 0.18, 0.16);
  }
}

function hipRoof(M, cx, cz, width, depth, eaveY, topY) {
  const x = width / 2, z = depth / 2, ix = width * 0.34, iz = depth * 0.28;
  const p = {
    fl: [-x + cx, eaveY, cz + z], fr: [x + cx, eaveY, cz + z],
    br: [x + cx, eaveY, cz - z], bl: [-x + cx, eaveY, cz - z],
    ifl: [-ix + cx, topY, cz + iz], ifr: [ix + cx, topY, cz + iz],
    ibr: [ix + cx, topY, cz - iz], ibl: [-ix + cx, topY, cz - iz],
  };
  upwardFace(M.roof, [p.fl, p.fr, p.ifr, p.ifl]);
  upwardFace(M.roof, [p.br, p.bl, p.ibl, p.ibr]);
  upwardFace(M.roof, [p.fr, p.br, p.ibr, p.ifr]);
  upwardFace(M.roof, [p.bl, p.fl, p.ifl, p.ibl]);
  upwardFace(M.roof, [p.fl, p.ifl, p.ibl]);
  upwardFace(M.roof, [p.fr, p.ifr, p.ifl]);
  upwardFace(M.roof, [p.br, p.ibr, p.ifr]);
  upwardFace(M.roof, [p.bl, p.ibl, p.ibr]);
  upwardFace(M.roof, [[-ix + cx, topY, cz + iz], [ix + cx, topY, cz + iz], [ix + cx, topY, cz - iz], [-ix + cx, topY, cz - iz]]);
  // Eave beams hold the original shallow hip silhouette without enlarging it.
  for (const s of [-1, 1]) {
    box(M.roofEdge, cx, eaveY - 0.035, cz + s * (z - 0.0325), width, 0.07, 0.065);
    box(M.roofEdge, cx + s * (x - 0.0325), eaveY - 0.035, cz, 0.065, 0.07, depth);
  }
}

function aBuilding(M, row, family, slot) {
  const W = row.w, D = row.d, bodyW = W - 0.42, bodyD = D - 0.48;
  const front = bodyD / 2, back = -bodyD / 2, eave = row.h - 0.68;
  box(M.stone, 0, 0.10, 0, W - 0.20, 0.20, D - 0.25);
  box(M.wall, 0, (0.16 + eave - 0.10) / 2, 0, bodyW, eave - 0.26, bodyD, { res: 1.1 });
  hipRoof(M, 0, 0, W, D, eave, row.h);
  aCanopy(M, row, front);
  const door = entryDoor(M, row, front - 0.02);
  signboard(M, 0, 3.12, front + 0.13, 2.85, 0.43, slot);
  if (family === 'arts') artDrums(M, row, front, false);
  else heritagePlaque(M, door.x - 1.62, 1.55, front + 0.035);
  frontLight(M, door.x - 0.86, 2.08, front + 0.07);
  box(M.roofEdge, door.x + 0.84, 2.13, front + 0.06, 0.30, 0.24, 0.055);
  plaque(M.sign, door.x + 0.84, 2.13, front + 0.095, 0.25, 0.16, slot);

  for (const x of [-bodyW * 0.29, bodyW * 0.29]) windowOn(M, x, 1.88, back - 0.003, 1.24, 1.18, '-z');
  windowOn(M, -bodyW / 2 + 0.003, 1.82, -0.55, 1.12, 1.18, '-x');
  windowOn(M, bodyW / 2 - 0.003, 1.82, 0.52, 1.12, 1.18, '+x');
  // Real staff door at the rear with a separate leaf, glazing, handle and step.
  const rear = faceAt(0, back - 0.004, '-z');
  rear.box(M.trim, 0, 1.10, 0.04, 1.02, 2.04, 0.11);
  rear.box(M.door, 0, 1.07, 0.105, 0.82, 1.90, 0.05);
  rear.box(M.glass, 0, 1.55, 0.14, 0.48, 0.54, 0.018);
  rear.box(M.brass, 0.27, 1.02, 0.16, 0.03, 0.22, 0.035);
  rear.box(M.stone, 0, 0.07, 0.025, 1.08, 0.14, 0.05);
  plaque(M.sign, 0, 1.87, back - 0.045, 0.44, 0.22, slot, 1, '-z');
  serviceUnit(M, -bodyW * 0.29, back + 0.195, 1.65, '-z');
  sidePipe(M, bodyW / 2 - 0.08, -bodyD * 0.34, eave - 0.08, '+x');
  wallVent(M, bodyW / 2 - 0.01, -0.85, 2.82, '+x');
  wallVent(M, -bodyW / 2 + 0.01, 0.70, 2.82, '-x');
  streetLife(M, row, front, family === 'arts');
}

function serviceUnit(M, x, z, y, facing) {
  const F = faceAt(x, z, facing);
  F.box(M.innerTrim, 0, y, 0.09, 0.88, 0.50, 0.21);
  F.cylinder(M.roofEdge, -0.20, y, 0.205, 0.17, 0.02, 'z', 10);
  for (let i = -2; i <= 2; i++) F.box(M.metal, -0.20 + i * 0.05, y, 0.22, 0.012, 0.31, 0.014);
  for (const s of [-1, 1]) F.box(M.metal, s * 0.30, y - 0.31, 0.06, 0.04, 0.08, 0.16);
}

function sidePipe(M, x, z, height, facing) {
  const F = faceAt(x, z, facing);
  F.cylinder(M.roofEdge, 0, height / 2, 0.03, 0.027, height, 'y', 8);
  for (const y of [0.45, height * 0.55, height - 0.25]) F.box(M.metal, 0, y, 0.06, 0.075, 0.035, 0.035);
}

function lowRoofVent(M, x, z, y) {
  cylinder(M.metal, x, y + 0.12, z, 0.085, 0.24, { seg: 8, res: 8 });
  box(M.roofEdge, x, y + 0.255, z, 0.22, 0.035, 0.22);
}

function wallVent(M, x, z, y, facing) {
  const F = faceAt(x, z, facing);
  F.box(M.roofEdge, 0, y, 0.045, 0.72, 0.48, 0.12);
  F.box(M.trim, 0, y, 0.111, 0.63, 0.39, 0.025);
  for (let i = -2; i <= 2; i++) F.box(M.metal, 0, y + i * 0.061, 0.13, 0.60, 0.022, 0.022);
}

function pot(M, x, z, scale = 1) {
  const r = 0.17 * scale, h = 0.34 * scale;
  cylinder(M.pot, x, h / 2, z, r, h, { seg: 8, res: 6 });
  cylinder(M.brass, x, h - 0.035 * scale, z, r + 0.025 * scale, 0.055 * scale, { seg: 8, res: 6 });
  cylinder(M.soil, x, h + 0.004, z, r * 0.78, 0.018, { seg: 8, res: 6 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, lx = x + Math.cos(a) * r * 0.52, lz = z + Math.sin(a) * r * 0.52;
    box(i % 2 ? M.leaf : M.leafLight, lx, h + 0.18 * scale, lz, 0.085 * scale, 0.32 * scale, 0.075 * scale);
  }
  box(M.accent, x, h + 0.38 * scale, z, 0.075 * scale, 0.07 * scale, 0.075 * scale);
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.roofEdge, x + s * 0.52, 0.23, z, 0.07, 0.44, 0.29);
    box(M.roofEdge, x + s * 0.52, 0.58, z - 0.12, 0.045, 0.36, 0.05);
  }
  for (let i = -1; i <= 1; i++) box(M.wood, x, 0.45, z + i * 0.085, 1.20, 0.055, 0.075);
  for (const y of [0.63, 0.77]) box(M.wood, x, y, z - 0.12, 1.20, 0.09, 0.045);
}

function heritagePlaque(M, x, y, z) {
  // A small framed exhibit tablet reads as a local-history marker beside the door.
  box(M.roofEdge, x, y, z, 0.68, 0.92, 0.12);
  box(M.accent, x, y, z + 0.067, 0.58, 0.82, 0.025);
  box(M.stone, x, y + 0.07, z + 0.083, 0.48, 0.62, 0.012);
  box(M.brass, x, y + 0.38, z + 0.095, 0.34, 0.035, 0.02);
  box(M.roofEdge, x, y + 0.18, z + 0.10, 0.28, 0.16, 0.018);
  for (let i = -1; i <= 1; i++) box(M.accent, x + i * 0.085, y - 0.06, z + 0.101, 0.035, 0.12, 0.018);
  box(M.brass, x, y - 0.32, z + 0.10, 0.30, 0.025, 0.018);
}

function artDrums(M, row, front, expanded) {
  const x = 2.02, z = expanded ? row.entrance.z - 0.45 : front + 0.058;
  box(M.roofEdge, x, 0.12, z, 0.78, 0.12, 0.30);
  for (let i = 0; i < 2; i++) {
    const px = x + (i - 0.5) * 0.40, pz = z + (i ? 0.04 : -0.04);
    cylinder(M.wood, px, 0.43, pz, 0.13, 0.46, { seg: 10, res: 8 });
    for (const y of [0.22, 0.64]) cylinder(M.brass, px, y, pz, 0.148, 0.035, { seg: 10, res: 8 });
    cylinder(M.stone, px, 0.667, pz, 0.12, 0.014, { seg: 10, res: 8 });
    for (const s of [-1, 1]) box(M.trim, px + s * 0.075, 0.43, pz + 0.11, 0.018, 0.32, 0.018);
  }
}

function streetLife(M, row, front, arts) {
  const half = row.d / 2, entryZ = Math.min(half - 0.24, Math.max(front + 0.28, row.entrance?.z ?? half - 0.3));
  const left = -row.w * 0.37, right = row.w * 0.37;
  pot(M, left, Math.min(half - 0.36, front + 0.23), 0.86);
  pot(M, right, Math.min(half - 0.36, front + 0.23), 0.86);
  bench(M, arts ? row.w * 0.30 : -row.w * 0.30, Math.min(half - 0.48, front + 0.27));
  // A lidded recycling bin and low visitor information stand stay inside the footprint.
  const bx = arts ? -row.w * 0.37 : row.w * 0.37;
  box(M.roofEdge, bx, 0.34, Math.min(half - 0.25, front + 0.30), 0.42, 0.62, 0.38);
  box(M.trim, bx, 0.67, Math.min(half - 0.25, front + 0.30), 0.46, 0.06, 0.42);
  box(M.accent, bx, 0.43, Math.min(half - 0.045, front + 0.30), 0.22, 0.12, 0.025);
  const ix = arts ? row.w * 0.40 : -row.w * 0.40, iz = entryZ - 0.28;
  box(M.roofEdge, ix, 0.56, iz, 0.62, 1.10, 0.10);
  box(M.canopy, ix, 0.56, iz + 0.06, 0.52, 0.98, 0.025);
  plaque(M.sign, ix, 0.56, iz + 0.079, 0.48, 0.43, arts ? 2 : 0, 1);
}

function roofRoom(M, row, cx, cz, width, depth, deckY = 4.26) {
  const eave = 4.86, wallBottom = deckY + 0.02, wallTop = eave - 0.04;
  box(M.stone, cx, deckY + 0.055, cz, width + 0.16, 0.11, depth + 0.16);
  box(M.wall, cx, (wallBottom + wallTop) / 2, cz, width, wallTop - wallBottom, depth);
  hipRoof(M, cx, cz, width + 0.34, depth + 0.34, eave, row.h);
  const front = cz + depth / 2;
  windowOn(M, cx - width * 0.25, 4.53, front + 0.008, 0.68, 0.48, '+z', false);
  windowOn(M, cx + width * 0.25, 4.53, front + 0.008, 0.68, 0.48, '+z', false);
}

function rooftopUnit(M, x, z, y) {
  box(M.innerTrim, x, y + 0.35, z, 0.72, 0.70, 0.52);
  box(M.roofEdge, x, y + 0.72, z, 0.82, 0.08, 0.60);
  for (const s of [-1, 1]) box(M.metal, x + s * 0.28, y + 0.10, z, 0.06, 0.20, 0.46);
  box(M.accent, x, y + 0.35, z + 0.27, 0.16, 0.12, 0.025);
}

function bHeritage(M, row, slot) {
  const W = row.w, D = row.d, halfD = D / 2;
  const back = -halfD + 0.05, front = 1.7258;
  const depth = front - back, centerZ = (front + back) / 2;
  const bodyW = W - 0.16, top = 4.18, deckY = 4.26;
  box(M.stone, 0, 0.10, centerZ, bodyW, 0.20, depth);
  box(M.wall, 0, (0.16 + top) / 2, centerZ, bodyW, top - 0.16, depth, { res: 1.1 });
  box(M.roof, 0, deckY, centerZ, W - 0.08, 0.16, depth + 0.10);
  // The broad low terrace parapet and recessed rooftop room retain the B landmark.
  const parapetY = 4.43;
  for (const s of [-1, 1]) {
    box(M.wall, s * (W / 2 - 0.04), parapetY, centerZ, 0.08, 0.44, depth + 0.10);
    box(M.wall, 0, parapetY, back + 0.05, W - 0.08, 0.44, 0.08);
  }
  box(M.wall, 0, parapetY, front - 0.03, W - 0.08, 0.44, 0.08);
  for (const s of [-1, 1]) {
    box(M.trim, s * (W / 2 - 0.04), 4.66, centerZ, 0.08, 0.035, depth + 0.10);
    box(M.trim, 0, 4.66, back + 0.05, W - 0.08, 0.035, 0.11);
  }
  box(M.trim, 0, 4.66, front - 0.03, W - 0.08, 0.035, 0.11);
  const roomX = -1.15, roomZ = back + 1.95;
  roofRoom(M, row, roomX, roomZ, 3.25, 2.85, deckY);
  // The long left-hand mono-pitch canopy is the original B front projection.
  const x0 = -3.62, x1 = -1.20, z0 = front + 0.08, z1 = halfD;
  upwardFace(M.roof, [[x0, 3.44, z0], [x1, 3.44, z0], [x1, 2.92, z1], [x0, 2.92, z1]]);
  box(M.roofEdge, (x0 + x1) / 2, 2.90, z1 - 0.06, x1 - x0, 0.10, 0.12);
  for (const x of [x0 + 0.12, x1 - 0.12]) box(M.innerTrim, x, 1.45, z1 - 0.22, 0.14, 2.90, 0.16);
  // Smaller entry hood directly above the catalog entrance.
  box(M.canopy, 0, 3.29, front + 0.55, 2.60, 0.14, 1.10);
  for (const x of [-1.12, 1.12]) box(M.innerTrim, x, 1.63, front + 0.96, 0.12, 3.18, 0.13);

  const door = entryDoor(M, row, front - 0.015, 2.16);
  signboard(M, 0, 3.74, front + 0.13, 3.15, 0.52, slot);
  heritagePlaque(M, door.x - 1.67, 1.62, front + 0.045);
  frontLight(M, door.x - 0.83, 2.10, front + 0.09);
  box(M.roofEdge, door.x + 0.83, 2.14, front + 0.07, 0.31, 0.25, 0.05);
  plaque(M.sign, door.x + 0.83, 2.14, front + 0.105, 0.26, 0.17, slot);
  for (const x of [-3.0, 3.0]) windowOn(M, x, 1.92, front + 0.008, 1.16, 1.30, '+z');
  for (const x of [-2.8, 2.8]) windowOn(M, x, 1.96, back, 1.20, 1.25, '-z', false, true);
  windowOn(M, bodyW / 2 - 0.10, 1.95, centerZ + 0.95, 1.18, 1.22, '+x');
  windowOn(M, -bodyW / 2 + 0.10, 1.95, centerZ - 0.90, 1.18, 1.22, '-x');
  const rearDoor = faceAt(0.2, back + 0.08, '-z');
  rearDoor.box(M.trim, 0, 1.10, 0.035, 1.02, 2.04, 0.10);
  rearDoor.box(M.door, 0, 1.07, 0.095, 0.82, 1.90, 0.05);
  rearDoor.box(M.glass, 0, 1.53, 0.09, 0.48, 0.50, 0.018);
  rearDoor.box(M.brass, 0.27, 1.02, 0.08, 0.03, 0.22, 0.03);
  rearDoor.box(M.stone, 0, 0.07, 0.055, 1.08, 0.14, 0.05);
  serviceUnit(M, -bodyW * 0.27, back + 0.195, 2.16, '-z');
  sidePipe(M, bodyW / 2 - 0.08, centerZ - depth * 0.36, 4.05, '+x');
  rooftopUnit(M, 2.75, centerZ + 0.2, 4.34);
  lowRoofVent(M, 3.55, centerZ + 0.25, 4.34);
  streetLife(M, row, front, false);
}

function curvedPorch(M, row, front) {
  const zc = row.entrance.z - 1.32, radius = Math.min(1.50, row.d / 2 - zc - 0.01);
  // The porch wall is a faceted arc with its street-facing doorway left open,
  // so the curved entry remains visible instead of disappearing into the hall.
  curvedVestibule(M, zc, radius, 3.00);
  const top = 3.02, domeY = 3.36, domeR = radius;
  cylinder(M.roofEdge, 0, top, zc, domeR, 0.12, { seg: 12, res: 0.6 });
  const points = [[0, domeY, zc]];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    points.push([Math.cos(a) * domeR, top + 0.02, zc + Math.sin(a) * domeR]);
  }
  const all = points;
  const positions = all.flat(), normals = all.flatMap(() => [0, 1, 0]), indices = [];
  for (let i = 0; i < 12; i++) {
    const a = all[i + 1], b = all[(i + 1) % 12 + 1];
    indices.push(0, (i + 1) % 12 + 1, i + 1);
  }
  const min = [Math.min(...all.map((p) => p[0])), top + 0.02, Math.min(...all.map((p) => p[2]))];
  const max = [Math.max(...all.map((p) => p[0])), domeY, Math.max(...all.map((p) => p[2]))];
  allParts().push({ material: M.roof, positions, normals, indices, uvs: all.flatMap((p) => [p[0] / 2, p[2] / 2]), box: { min, max } });
  const doorZ = row.entrance.z;
  box(M.trim, 0, 1.17, doorZ - 0.025, 1.22, 2.14, 0.12);
  box(M.door, 0, 1.13, doorZ - 0.04, 1.00, 2.00, 0.06);
  box(M.doorInset, 0, 0.57, doorZ + 0.006, 0.76, 0.54, 0.025);
  box(M.glass, 0, 1.62, doorZ + 0.006, 0.70, 0.74, 0.018);
  box(M.innerTrim, 0, 1.62, doorZ + 0.025, 0.04, 0.75, 0.025);
  box(M.innerTrim, 0, 1.62, doorZ + 0.025, 0.70, 0.04, 0.025);
  box(M.brass, 0.31, 1.16, doorZ + 0.04, 0.035, 0.24, 0.04);
  box(M.stone, 0, 0.07, Math.min(row.d / 2 - 0.12, doorZ + 0.03), 1.42, 0.14, 0.22);
  signboard(M, 0, 2.52, row.entrance.z - 0.04, 1.48, 0.46, 3);
  frontLight(M, -0.92, 2.02, doorZ - 0.05);
}

function curvedVestibule(M, zc, radius, height) {
  const segments = 18;
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2, b = ((i + 1) / segments) * Math.PI * 2;
    const mid = (a + b) / 2;
    if (Math.abs(mid - Math.PI / 2) < 0.55) continue;
    const p0 = [Math.cos(a) * radius, 0, zc + Math.sin(a) * radius];
    const p1 = [Math.cos(b) * radius, 0, zc + Math.sin(b) * radius];
    const points = [p0, [p0[0], height, p0[2]], [p1[0], height, p1[2]], p1];
    mesh(M.wall, points, [0, 1, 2, 0, 2, 3]);
  }
}

function bArts(M, row, slot) {
  const W = row.w, D = row.d, halfW = W / 2, halfD = D / 2;
  const bodyW = W - 0.18, back = -halfD + 0.14, front = row.entrance.z - 1.15, bodyD = front - back;
  const centerZ = (front + back) / 2, wallTop = 4.12, deckY = 4.23;
  box(M.stone, 0, 0.10, centerZ, bodyW, 0.20, bodyD);
  box(M.wall, 0, (0.16 + wallTop) / 2, centerZ, bodyW, wallTop - 0.16, bodyD, { res: 1.1 });
  box(M.roof, 0, deckY, 0, W, 0.18, D);
  const parapetY = 4.43;
  for (const s of [-1, 1]) {
    box(M.wall, s * (halfW - 0.04), parapetY, 0, 0.08, 0.42, D);
    box(M.wall, 0, parapetY, s * (halfD - 0.04), W, 0.42, 0.08);
    box(M.trim, s * (halfW - 0.04), 4.65, 0, 0.08, 0.04, D);
    box(M.trim, 0, 4.65, s * (halfD - 0.04), W, 0.04, 0.08);
  }
  roofRoom(M, row, -1.05, back + 1.95, 3.55, 2.80, deckY);
  curvedPorch(M, row, front);
  artDrums(M, row, front, true);
  // Main elevation and eaves stay legible around the round entry pavilion.
  for (const x of [-3.15, 3.15]) windowOn(M, x, 1.91, front, 1.18, 1.26, '+z', false, true);
  for (const x of [-2.95, 2.95]) windowOn(M, x, 1.94, back, 1.20, 1.24, '-z', false, true);
  windowOn(M, bodyW / 2 - 0.10, 1.92, -0.82, 1.18, 1.22, '+x');
  windowOn(M, -bodyW / 2 + 0.10, 1.92, 0.72, 1.18, 1.22, '-x');
  const rearDoor = faceAt(0, back + 0.08, '-z');
  rearDoor.box(M.trim, 0, 1.08, 0.035, 1.02, 2.00, 0.10);
  rearDoor.box(M.door, 0, 1.05, 0.095, 0.82, 1.86, 0.05);
  rearDoor.box(M.glass, 0, 1.52, 0.09, 0.48, 0.50, 0.018);
  rearDoor.box(M.brass, 0.27, 1.0, 0.08, 0.03, 0.22, 0.03);
  rearDoor.box(M.stone, 0, 0.07, 0.055, 1.08, 0.14, 0.05);
  serviceUnit(M, -bodyW * 0.27, back + 0.195, 2.10, '-z');
  sidePipe(M, bodyW / 2 - 0.08, -bodyD * 0.36, 4.00, '+x');
  rooftopUnit(M, 2.72, -0.10, 4.32);
  lowRoofVent(M, 1.0, -1.0, 4.32);
  streetLife(M, row, front, true);
}

async function make(row, family) {
  const expanded = /-b-v1$/.test(row.short || '') || /·\s*B\s*·/.test(row.name || '');
  const slot = family === 'arts' ? (expanded ? 3 : 2) : (expanded ? 1 : 0);
  const { materials, M } = palette(family, expanded);
  const textures = [await signAtlas()];
  if (family === 'arts' && expanded) bArts(M, row, slot);
  else if (expanded) bHeritage(M, row, slot);
  else aBuilding(M, row, family, slot);
  return { materials, textures, bake: { strength: 0.15 } };
}

export async function makeHeritage(row) { return make(row, 'heritage'); }
export async function makeArts(row) { return make(row, 'arts'); }
