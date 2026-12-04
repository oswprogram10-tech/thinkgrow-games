import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const linear = (c, k = 1) => [...c.map((v) => {
  const s = (v * k) / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}), 1];
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

async function bundleTextures() {
  const signA = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" rx="9" fill="#386f5e"/><rect x="6" y="6" width="500" height="116" rx="7" fill="none" stroke="#eedaa8" stroke-width="5"/><circle cx="63" cy="64" r="39" fill="#f7f0dc"/><circle cx="63" cy="64" r="28" fill="none" stroke="#65a084" stroke-width="4"/><path d="M50 89 77 39M72 42l10 6M43 83l14 7" stroke="#386f5e" stroke-width="5" fill="none" stroke-linecap="round"/><text x="307" y="67" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="55" fill="#fff9e9">테니스센터</text><text x="307" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#f4dfad">레슨 · 대여 · 코트예약</text></svg>`;
  const signB = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" rx="9" fill="#335c86"/><rect x="6" y="6" width="500" height="116" rx="7" fill="none" stroke="#f1d09b" stroke-width="5"/><circle cx="63" cy="64" r="39" fill="#fff3dd"/><circle cx="63" cy="64" r="28" fill="none" stroke="#dd9670" stroke-width="4"/><path d="M50 89 77 39M72 42l10 6M43 83l14 7" stroke="#335c86" stroke-width="5" fill="none" stroke-linecap="round"/><text x="307" y="67" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="55" fill="#fff9e9">테니스센터</text><text x="307" y="105" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#f5d6a5">확장관 · 클럽하우스</text></svg>`;
  const label = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" fill="#f6f0df"/>` +
    [
      ['12-3', '#456f61'], ['영업중', '#b45f4a'], ['코트 안내', '#456f61'], ['레슨 접수', '#456f61'],
      ['12-7', '#335c86'], ['OPEN', '#b45f4a'], ['예약 안내', '#335c86'], ['클럽 회원', '#335c86'],
    ].map(([txt, color], i) => {
      const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
      return `<rect x="${x + 2}" y="${y + 2}" width="60" height="60" rx="5" fill="#fff9ed" stroke="${color}" stroke-width="3"/><text x="${x + 32}" y="${y + 39}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${txt.length > 4 ? 16 : 22}" fill="${color}">${txt}</text>`;
    }).join('') + '</svg>';
  return [await drawing(signA, 512, 128), await drawing(signB, 512, 128), await drawing(label, 256, 128)];
}

function materials(expanded) {
  const list = [], M = {};
  const add = (key, mat) => { M[key] = list.push({ name: key, ...mat }) - 1; };
  const wall = expanded ? [183, 216, 194] : [231, 211, 159];
  const roof = expanded ? [72, 111, 147] : [75, 119, 113];
  const canopy = expanded ? [114, 171, 204] : [143, 181, 109];
  const door = expanded ? [176, 99, 72] : [49, 117, 99];
  add('wall', { color: linear(wall) });
  add('inside', { color: linear(expanded ? [230, 240, 224] : [249, 237, 204]) });
  add('trim', { color: linear([248, 239, 215]) });
  add('base', { color: linear(expanded ? [157, 168, 150] : [184, 160, 120]) });
  add('roof', { color: linear(roof) });
  add('roofRib', { color: linear(expanded ? [109, 153, 181] : [112, 153, 133]) });
  add('gutter', { color: linear(expanded ? [79, 108, 126] : [83, 111, 101]) });
  add('canopy', { color: linear(canopy) });
  add('canopyTrim', { color: linear(expanded ? [242, 219, 179] : [245, 230, 190]) });
  add('door', { color: linear(door) });
  add('glass', { color: linear(expanded ? [129, 185, 209] : [137, 194, 178]) });
  add('glassDetail', { color: linear(expanded ? [82, 132, 157] : [80, 143, 122]) });
  add('wood', { color: linear(expanded ? [190, 139, 99] : [174, 134, 86]) });
  add('metal', { color: linear(expanded ? [139, 158, 168] : [152, 158, 133]) });
  add('dark', { color: linear([61, 72, 72]) });
  add('light', { color: linear([248, 214, 128]) });
  add('plantPot', { color: linear(expanded ? [194, 128, 99] : [194, 139, 94]) });
  add('leaf', { color: linear(expanded ? [108, 157, 105] : [102, 155, 88]) });
  add('leafLight', { color: linear(expanded ? [150, 186, 111] : [165, 185, 101]) });
  add('flower', { color: linear(expanded ? [235, 166, 125] : [231, 156, 138]) });
  add('ball', { color: linear(expanded ? [226, 207, 105] : [220, 209, 98]) });
  add('signA', { texture: 0 });
  add('signB', { texture: 1 });
  add('labels', { texture: 2 });
  return { list, M };
}

function mesh(material, vertices, indices, normals = null) {
  const positions = vertices.flat();
  const mins = [Infinity, Infinity, Infinity], maxs = [-Infinity, -Infinity, -Infinity];
  for (const p of vertices) for (let k = 0; k < 3; k++) { mins[k] = Math.min(mins[k], p[k]); maxs[k] = Math.max(maxs[k], p[k]); }
  const ns = normals || vertices.map(() => [0, 1, 0]);
  const part = {
    material, positions, normals: ns.flat(), uvs: vertices.map(([x, y, z]) => [x, z]).flat(), indices,
    box: { min: mins, max: maxs },
  };
  allParts().push(part);
  return part;
}

function gridSurface(material, x0, x1, z0, z1, nx, nz, yAt, normalAt, upward = true, thickness = 0) {
  const verts = [], ns = [], idx = [], row = nx + 1;
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz;
    const n = normalAt(x), y = yAt(x) - (upward ? 0 : thickness);
    verts.push([x, y, z]); ns.push(upward ? n : n.map((v) => -v));
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * row + i, b = a + 1, d = a + row, c = d + 1;
    idx.push(...(upward ? [a, d, c, a, c, b] : [a, b, c, a, c, d]));
  }
  return mesh(material, verts, idx, ns);
}

function roofShell(M, row, expanded, eaveY) {
  const hx = row.w / 2, hz = row.d / 2, top = row.h, slab = 0.12, rise = top - eaveY;
  const roofY = expanded
    ? (x) => eaveY + rise * (1 - Math.abs(x) / hx)
    : (x) => eaveY + rise * (1 - (x / hx) ** 2);
  const slope = expanded ? rise / hx : 2 * rise / hx;
  const normal = (x) => {
    const derivative = expanded ? (x < 0 ? slope : -slope) : -slope * x;
    const v = [-derivative, 1, 0], l = Math.hypot(...v);
    return v.map((q) => q / l);
  };

  gridSurface(M.roof, -hx, hx, -hz, hz, 24, 2, roofY, normal, true);
  gridSurface(M.roof, -hx, hx, -hz, hz, 24, 2, roofY, normal, false, slab);

  // The thin roof perimeter closes the sheet without changing its catalog envelope.
  for (const s of [-1, 1]) {
    const verts = [], ns = [], ids = [];
    for (let i = 0; i <= 24; i++) {
      const x = -hx + 2 * hx * i / 24, y = roofY(x), z = s * hz;
      verts.push([x, y, z], [x, y - slab, z]); ns.push([0, 0, s], [0, 0, s]);
    }
    for (let i = 0; i < 24; i++) {
      const a = i * 2, b = a + 2, c = b + 1, d = a + 1;
      ids.push(...(s > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
    }
    mesh(M.roof, verts, ids, ns);
  }
  for (const s of [-1, 1]) {
    const verts = [], ns = [], ids = [];
    for (let j = 0; j <= 2; j++) {
      const z = -hz + hz * j;
      verts.push([s * hx, roofY(s * hx), z], [s * hx, roofY(s * hx) - slab, z]);
      ns.push([s, 0, 0], [s, 0, 0]);
    }
    for (let j = 0; j < 2; j++) {
      const a = j * 2, b = a + 2, c = b + 1, d = a + 1;
      ids.push(...(s > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
    }
    mesh(M.roof, verts, ids, ns);
  }

  // Narrow standing seams follow the original metal roof form.
  for (const x of [-4.1, -2.65, -1.25, 1.25, 2.65, 4.1]) {
    if (Math.abs(x) >= hx - 0.25) continue;
    const a = x - 0.018, b = x + 0.018, z0 = -hz + 0.035, z1 = hz - 0.035;
    const y0 = roofY(a) + 0.008, y1 = roofY(b) + 0.008;
    const n = normal(x);
    mesh(M.roofRib, [[a, y0, z0], [a, y0, z1], [b, y1, z1], [b, y1, z0]], [0, 1, 2, 0, 2, 3], [n, n, n, n]);
  }
  for (const s of [-1, 1]) {
    box(M.gutter, s * (hx - 0.075), eaveY - 0.06, 0, 0.15, 0.11, row.d - 0.08);
  }
  return roofY;
}

function archEnd(M, hx, wallTop, roofY, slabBottom, z, facing) {
  const verts = [], ns = [], ids = [], n = 24;
  for (let i = 0; i <= n; i++) {
    const x = -hx + 2 * hx * i / n, topY = roofY(x) - slabBottom;
    verts.push([x, wallTop, z], [x, topY, z]);
    ns.push([0, 0, facing], [0, 0, facing]);
  }
  for (let i = 0; i < n; i++) {
    const a = i * 2, b = a + 2, c = b + 1, d = a + 1;
    ids.push(...(facing > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  }
  mesh(M.wall, verts, ids, ns);
}

function gableEnd(M, hx, eaveY, topY, z, facing) {
  const v = [[-hx, eaveY, z], [hx, eaveY, z], [0, topY, z]];
  mesh(M.wall, v, facing > 0 ? [0, 1, 2] : [0, 2, 1], v.map(() => [0, 0, facing]));
}

function sideWall(M, row, sign, frontZ, backZ, eaveY, expanded) {
  const hx = row.w / 2, thickness = 0.18, x = sign * (hx - thickness / 2);
  const winW = 1.26, winH = 0.84, winY = 1.87, bottom = winY - winH / 2, top = winY + winH / 2;
  const centers = [-2.55, 0.0, 2.42];
  const wall = (z1, z2, y1, y2) => {
    if (z2 - z1 < 0.03 || y2 - y1 < 0.03) return;
    box(M.wall, x, (y1 + y2) / 2, (z1 + z2) / 2, thickness, y2 - y1, z2 - z1, { res: 1.4 });
  };
  const az = -4.05, ay = 1.84, acW = 0.76, acBottom = ay - 0.24, acTop = ay + 0.24;
  const openings = [
    ...centers.map((z) => ({ z, w: winW, low: bottom, high: top, service: false })),
    { z: az, w: acW, low: acBottom, high: acTop, service: true },
  ].sort((a, b) => a.z - b.z);
  const bands = [[0.16, bottom], [bottom, acBottom], [acBottom, acTop], [acTop, top], [top, eaveY]];
  for (const [y1, y2] of bands) {
    const cuts = openings.filter((o) => o.low < y2 && o.high > y1).sort((a, b) => a.z - b.z);
    let cursor = backZ;
    for (const o of cuts) {
      const l = o.z - o.w / 2, r = o.z + o.w / 2;
      wall(cursor, l, y1, y2);
      cursor = r;
    }
    wall(cursor, frontZ, y1, y2);
  }

  const paneX = sign * (hx - 0.027), frameX = sign * (hx - 0.045), frameW = 0.07;
  for (const z of centers) {
    box(M.glass, paneX, winY, z, 0.024, winH - 0.13, winW - 0.13);
    for (const q of [-1, 1]) box(M.trim, frameX, winY, z + q * (winW / 2 - 0.015), frameW, winH + 0.08, 0.07);
    for (const q of [-1, 1]) box(M.trim, frameX, winY + q * (winH / 2 + 0.015), z, frameW, 0.07, winW + 0.08);
    box(M.trim, sign * (hx - 0.04), winY, z, 0.06, winH - 0.08, 0.035);
    box(M.base, sign * (hx - 0.05), bottom - 0.075, z, 0.08, 0.045, winW + 0.15);
    // A low indoor equipment shelf and a bright ball basket sit behind the clean original-colour panes.
    box(M.wood, sign * (hx - 0.43), 1.30, z, 0.13, 0.08, 0.82);
    box(M.glassDetail, sign * (hx - 0.43), 1.49, z, 0.14, 0.29, 0.56);
    for (let i = -1; i <= 1; i++) box(M.ball, sign * (hx - 0.40), 1.67, z + i * 0.18, 0.11, 0.11, 0.11);
  }

  // A wall recess exposes the outdoor AC grille while keeping the unit inside the exact footprint.
  box(M.trim, sign * (hx - 0.02), ay, az - acW / 2 - 0.035, 0.04, 0.55, 0.07);
  box(M.trim, sign * (hx - 0.02), ay, az + acW / 2 + 0.035, 0.04, 0.55, 0.07);
  box(M.trim, sign * (hx - 0.02), acBottom - 0.035, az, 0.04, 0.07, acW + 0.14);
  box(M.trim, sign * (hx - 0.02), acTop + 0.035, az, 0.04, 0.07, acW + 0.14);
  box(M.trim, sign * (hx - 0.13), ay, az, 0.23, 0.46, acW);
  cylinder(M.dark, sign * (hx - 0.008), ay, az - 0.08, 0.16, 0.014, { axis: 'x', seg: 10, res: 0.25 });
  cylinder(M.metal, sign * (hx - 0.025), ay, az - 0.08, 0.12, 0.02, { axis: 'x', seg: 10, res: 0.25 });
  for (let i = 0; i < 3; i++) box(M.metal, sign * (hx - 0.008), ay - 0.15 + i * 0.14, az + 0.21, 0.014, 0.022, 0.26);
  for (const z of [backZ + 0.22, frontZ - 0.20]) {
    cylinder(M.gutter, sign * (hx - 0.035), (eaveY + 0.22) / 2, z, 0.028, eaveY - 0.22, { seg: 8, res: 0.25 });
    for (const y of [0.52, eaveY - 0.40]) box(M.gutter, sign * (hx - 0.045), y, z, 0.07, 0.035, 0.08);
  }
  // A small racket-and-ball rack is set just inside the rear window bay.
  const rackZ = -2.55, rackX = sign * (hx - 0.48);
  box(M.wood, rackX, 0.40, rackZ, 0.30, 0.08, 0.82);
  for (let i = -1; i <= 1; i++) {
    box(M.metal, rackX, 0.81, rackZ + i * 0.2, 0.035, 0.74, 0.035);
    box(M.glassDetail, rackX, 1.17, rackZ + i * 0.2, 0.15, 0.045, 0.12);
  }
}

function frontFacade(M, row, expanded, frontFace, eaveY, wallY) {
  const hx = row.w / 2, thickness = 0.18, zc = frontFace - thickness / 2;
  const ex = row.entrance.x, doorW = 0.98, doorH = 2.05;
  const winW = expanded ? 1.44 : 1.55, winH = 1.18, winY = 1.57, winOffset = expanded ? 2.05 : 2.14;
  const windows = [ex - winOffset, ex + winOffset];
  const xmin = -hx + thickness, xmax = hx - thickness;
  const wall = (x1, x2, y1, y2) => {
    if (x2 - x1 < 0.03 || y2 - y1 < 0.03) return;
    box(M.wall, (x1 + x2) / 2, (y1 + y2) / 2, zc, x2 - x1, y2 - y1, thickness, { res: 1.4 });
  };
  const doorL = ex - doorW / 2, doorR = ex + doorW / 2;
  wall(xmin, doorL, 0.16, 0.94);
  wall(doorR, xmax, 0.16, 0.94);
  const opening = [
    [windows[0] - winW / 2, windows[0] + winW / 2],
    [doorL, doorR],
    [windows[1] - winW / 2, windows[1] + winW / 2],
  ].sort((a, b) => a[0] - b[0]);
  let cursor = xmin;
  for (const [l, r] of opening) { wall(cursor, l, 0.94, 2.16); cursor = r; }
  wall(cursor, xmax, 0.94, 2.16);
  wall(xmin, xmax, 2.16, wallY);

  // Recessed doorway, jamb returns and an actual hinged leaf at the catalog entrance point.
  const entryZ = row.entrance.z;
  const leafZ = entryZ;
  const faceZ = frontFace + 0.025;
  for (const s of [-1, 1]) {
    box(M.trim, ex + s * (doorW / 2 + 0.045), 1.16, faceZ, 0.09, 2.18, 0.075);
    box(M.wall, ex + s * (doorW / 2 + 0.055), 1.10, (frontFace + entryZ) / 2, 0.10, 2.02, Math.abs(frontFace - entryZ));
  }
  box(M.trim, ex, 2.27, faceZ, doorW + 0.18, 0.10, 0.075);
  box(M.door, ex, doorH / 2 + 0.12, leafZ, doorW, doorH, 0.075);
  box(M.glass, ex, 1.55, leafZ + 0.047, 0.60, 0.75, 0.018);
  box(M.trim, ex, 1.55, leafZ + 0.060, 0.045, 0.80, 0.025);
  box(M.trim, ex, 1.55, leafZ + 0.060, 0.64, 0.045, 0.025);
  box(M.metal, ex + 0.29, 1.03, leafZ + 0.055, 0.035, 0.20, 0.035);
  box(M.metal, ex + 0.27, 1.03, leafZ + 0.078, 0.10, 0.035, 0.035);
  box(M.dark, ex, 0.23, leafZ + 0.045, doorW - 0.10, 0.16, 0.025);

  // The entrance coordinate is honored by the door leaf; the shallow steps lead out toward +z.
  box(M.base, ex, 0.075, entryZ + 0.23, 1.30, 0.15, 0.34);
  box(M.trim, ex, 0.145, entryZ + 0.08, 1.08, 0.10, 0.22);

  const frameZ = frontFace + 0.035, paneZ = frontFace + 0.022;
  for (const x of windows) {
    box(M.glass, x, winY, paneZ, winW - 0.13, winH - 0.13, 0.022);
    for (const s of [-1, 1]) box(M.trim, x + s * (winW / 2 + 0.015), winY, frameZ, 0.075, winH + 0.09, 0.075);
    for (const s of [-1, 1]) box(M.trim, x, winY + s * (winH / 2 + 0.015), frameZ, winW + 0.10, 0.075, 0.075);
    box(M.trim, x, winY, frontFace + 0.058, 0.035, winH - 0.07, 0.035);
    box(M.base, x, winY - winH / 2 - 0.10, frontFace + 0.07, winW + 0.19, 0.045, 0.15);
    // Display ledge and tennis-ball basket are placed behind the glass plane.
    box(M.wood, x, 1.01, frontFace - 0.32, winW - 0.15, 0.09, 0.28);
    for (let i = -1; i <= 1; i++) box(M.ball, x + i * 0.28, 1.14, frontFace - 0.27, 0.14, 0.13, 0.14);
  }

  // A Korean nameboard sits just above the original entry canopy, with a small address plate and door lamp.
  const signMat = expanded ? M.signB : M.signA;
  const signY = 3.06, signW = expanded ? 3.75 : 3.55, signH = 0.48;
  box(M.canopyTrim, ex, signY, frontFace + 0.045, signW + 0.16, signH + 0.10, 0.085);
  decal(signMat, ex, signY, frontFace + 0.092, signW, signH, '+z');
  const labelIndex = expanded ? 4 : 0;
  const plateX = ex - 0.88;
  box(M.trim, plateX, 2.43, frontFace + 0.043, 0.66, 0.30, 0.08);
  const p = decal(M.labels, plateX, 2.43, frontFace + 0.09, 0.56, 0.22, '+z');
  const col = labelIndex % 4, r = Math.floor(labelIndex / 4), u0 = col / 4, v0 = r / 2;
  p.uvs = [u0, v0 + 0.5, u0 + 0.25, v0 + 0.5, u0 + 0.25, v0, u0, v0];
  box(M.metal, ex + 0.77, 2.43, frontFace + 0.035, 0.06, 0.18, 0.07);
  box(M.light, ex + 0.77, 2.34, frontFace + 0.08, 0.16, 0.14, 0.10);
  box(M.dark, ex - 1.24, 1.78, frontFace + 0.055, 0.38, 0.26, 0.045);
  const status = decal(M.labels, ex - 1.24, 1.78, frontFace + 0.082, 0.32, 0.19, '+z');
  const statusCell = expanded ? 5 : 1, sc = statusCell % 4, sr = Math.floor(statusCell / 4), su = sc / 4, sv = sr / 2;
  status.uvs = [su, sv + 0.5, su + 0.25, sv + 0.5, su + 0.25, sv, su, sv];

  const halfD = row.d / 2;
  const canopyW = expanded ? 6.15 : 5.45;
  const canopyD = halfD - 0.055 - frontFace;
  const canopyZ = frontFace + canopyD / 2;
  box(M.canopy, ex, 2.72, canopyZ, canopyW, 0.15, canopyD);
  box(M.canopyTrim, ex, 2.62, halfD - 0.12, canopyW, 0.16, 0.07);
  for (const s of [-1, 1]) {
    const x = ex + s * (canopyW / 2 - 0.10);
    box(M.trim, x, 1.39, canopyZ, 0.11, 2.48, 0.11);
    box(M.base, x, 0.10, canopyZ, 0.24, 0.10, 0.22);
  }

  // Small original-style emblem and a sheltered court-entry light above the board.
  cylinder(M.trim, ex, 3.38, frontFace + 0.07, 0.14, 0.035, { axis: 'z', seg: 12, res: 0.2 });
  cylinder(M.canopy, ex, 3.38, frontFace + 0.095, 0.075, 0.025, { axis: 'z', seg: 10, res: 0.2 });
  return { windows, winW, winH, winY, signY, canopyW, canopyZ };
}

function backWall(M, row, eaveY, backFace, expanded) {
  const t = 0.18, z = backFace + t / 2;
  box(M.wall, 0, (0.16 + eaveY) / 2, z, row.w - 2 * t, eaveY - 0.16, t, { res: 1.5 });
  // Keep the plain rear elevation recognisable, adding only a service grille, light, and number strip.
  box(M.base, 0, 0.16, backFace + 0.015, row.w - 0.38, 0.16, 0.12);
  box(M.metal, 0, 2.08, backFace + 0.105, 0.72, 0.32, 0.035);
  for (let i = -2; i <= 2; i++) box(M.dark, i * 0.105, 2.08, backFace + 0.127, 0.025, 0.22, 0.02);
  box(M.dark, expanded ? 1.25 : -1.25, 2.45, backFace + 0.105, 0.07, 0.22, 0.06);
  box(M.light, expanded ? 1.25 : -1.25, 2.34, backFace + 0.14, 0.15, 0.14, 0.08);
}

function smallPlant(M, x, z, expanded, scale = 1) {
  const potH = 0.27 * scale, r = 0.15 * scale;
  cylinder(M.plantPot, x, potH / 2, z, r, potH, { seg: 8, res: 0.2 });
  cylinder(M.trim, x, potH - 0.012, z, r + 0.018 * scale, 0.035 * scale, { seg: 8, res: 0.2 });
  box(M.dark, x, potH + 0.02, z, r * 1.35, 0.035 * scale, r * 1.35);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, lx = x + Math.cos(a) * 0.095 * scale, lz = z + Math.sin(a) * 0.095 * scale;
    const leaf = roundedBox(M.leaf, lx, potH + 0.20 * scale, lz, 0.12 * scale, 0.30 * scale, 0.075 * scale, 0.025 * scale, { seg: 1, res: 0.3 });
    if (i % 2) leaf.material = M.leafLight;
  }
  if (expanded) cylinder(M.flower, x, potH + 0.38 * scale, z, 0.045 * scale, 0.04 * scale, { seg: 8, res: 0.2 });
}

function streetDetails(M, row, expanded, frontFace) {
  const hx = row.w / 2, hz = row.d / 2, ex = row.entrance.x;
  for (const s of [-1, 1]) {
    const x = clamp(ex + s * 1.22, -hx + 0.28, hx - 0.28);
    smallPlant(M, x, hz - 0.24, expanded, 0.86);
  }
  // A compact lidded recycling bin and a two-seat bench fit inside the frontage.
  const binX = clamp(ex + (expanded ? 1.65 : 1.55), -hx + 0.23, hx - 0.23), binZ = hz - 0.23;
  roundedBox(M.canopy, binX, 0.28, binZ, 0.34, 0.54, 0.36, 0.035, { seg: 1, res: 0.4 });
  box(M.trim, binX, 0.57, binZ, 0.38, 0.055, 0.39);
  box(M.dark, binX, 0.38, binZ + 0.184, 0.19, 0.07, 0.02);
  const benchX = hx - 0.47, benchZ = -0.95;
  for (const s of [-1, 1]) {
    box(M.metal, benchX, 0.24, benchZ + s * 0.42, 0.36, 0.38, 0.06);
    box(M.metal, benchX, 0.57, benchZ + s * 0.42, 0.36, 0.66, 0.06);
  }
  for (let i = 0; i < 3; i++) box(M.wood, benchX, 0.45, benchZ + (i - 1) * 0.14, 0.48, 0.045, 1.25);
  for (let i = 0; i < 2; i++) box(M.wood, benchX, 0.67 + i * 0.13, benchZ + 0.42, 0.48, 0.10, 0.045);
  // A short indoor entry mat, fully within the covered footprint.
  box(M.glassDetail, ex, 0.025, row.entrance.z + 0.09, 0.90, 0.025, 0.22);
  // A simple bike hoop is fixed beside the entrance canopy.
  const rackX = clamp(ex - (expanded ? 1.62 : 1.55), -hx + 0.44, hx - 0.44), rackZ = hz - 0.31;
  box(M.metal, rackX, 0.47, rackZ, 0.055, 0.72, 0.055);
  box(M.metal, rackX, 0.81, rackZ - 0.13, 0.055, 0.055, 0.28);
  box(M.metal, rackX, 0.81, rackZ + 0.13, 0.055, 0.055, 0.28);
  box(M.dark, rackX, 0.89, rackZ, 0.27, 0.035, 0.27);
}

function roofVents(M, row, expanded, roofY) {
  const xs = expanded ? [-3.2, 3.2] : [-3.3];
  for (const x of xs) {
    const base = roofY(x) + 0.006, height = Math.min(expanded ? 0.30 : 0.27, row.h - base - 0.20), z = -1.55;
    if (height < 0.11) continue;
    cylinder(M.gutter, x, base + height / 2, z, 0.145, height, { seg: 8, res: 0.2 });
    box(M.roof, x, base + height - 0.025, z, 0.34, 0.05, 0.34);
    cylinder(M.dark, x, base + height - 0.045, z, 0.072, 0.025, { seg: 8, res: 0.2 });
  }
  // A low rooftop water tank sits on the actual roof surface and remains well below the old ridge.
  const x = expanded ? 3.85 : 4.10, base = roofY(x) + 0.008, z = -3.15;
  const tankH = Math.min(0.34, row.h - base - 0.15);
  if (tankH > 0.12) {
    cylinder(M.metal, x, base + tankH / 2, z, 0.26, tankH, { seg: 10, res: 0.2 });
    cylinder(M.trim, x, base + tankH - 0.018, z, 0.278, 0.036, { seg: 10, res: 0.2 });
    cylinder(M.dark, x, base + tankH - 0.042, z, 0.11, 0.025, { seg: 8, res: 0.2 });
    box(M.dark, x, base + tankH * 0.47, z + 0.257, 0.16, 0.09, 0.016);
    box(M.light, x, base + tankH * 0.47, z + 0.267, 0.10, 0.035, 0.01);
  }
}

export default async function make(row) {
  const expanded = /(?:^|\s)B\s*·/.test(row.name || '') || /-b-v1$/.test(row.short || '');
  const { list: materialsList, M } = materials(expanded);
  const { w, d, h } = row, hx = w / 2, hz = d / 2;
  const eaveY = expanded ? 3.43 : 3.50;
  const backFace = -hz + 0.18, frontFace = hz - 0.22, wallY = eaveY - 0.12;

  // A continuous indoor floor and the unchanged one-storey hall mass.
  box(M.inside, 0, 0.09, (backFace + frontFace) / 2, w - 0.34, 0.18, frontFace - backFace, { res: 1.6 });
  sideWall(M, row, -1, frontFace, backFace, wallY, expanded);
  sideWall(M, row, 1, frontFace, backFace, wallY, expanded);
  backWall(M, row, wallY, backFace, expanded);
  frontFacade(M, row, expanded, frontFace, eaveY, wallY);

  // The roof distinction is intentional: A keeps its original shallow barrel vault; B keeps its gable ridge.
  const roofY = roofShell(M, row, expanded, eaveY);
  if (expanded) {
    gableEnd(M, hx - 0.09, wallY, h - 0.12, frontFace, 1);
    gableEnd(M, hx - 0.09, wallY, h - 0.12, backFace, -1);
  } else {
    archEnd(M, hx - 0.09, wallY, roofY, 0.12, frontFace, 1);
    archEnd(M, hx - 0.09, wallY, roofY, 0.12, backFace, -1);
  }

  // Fine plinths preserve the simple wall colour while sharpening the original perimeter.
  for (const s of [-1, 1]) {
    box(M.base, s * (hx - 0.10), 0.20, (backFace + frontFace) / 2, 0.20, 0.16, frontFace - backFace);
  }
  box(M.base, 0, 0.20, backFace + 0.09, w - 0.28, 0.16, 0.18);
  streetDetails(M, row, expanded, frontFace);
  roofVents(M, row, expanded, roofY);

  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw new Error(`bld137 point budget exceeded: ${points}`);
  return { materials: materialsList, textures: await bundleTextures(), bake: { strength: 0.15 } };
}
