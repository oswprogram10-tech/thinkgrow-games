import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, labelTexture } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

function face(material, input, axis, sign = 1) {
  let vertices = input.map(p => [...p]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  let n = cross(sub(vertices[1], vertices[0]), sub(vertices[2], vertices[0]));
  if (n[axis] * sign < 0) { vertices.reverse(); n = n.map(v => -v); }
  const len = Math.hypot(...n) || 1;
  n = n.map(v => v / len);
  const uvAxes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const P = vertices.flat(), min = [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k])));
  const part = { material, positions: P, normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[uvAxes[0]], p[uvAxes[1]]]), indices,
    box: { min, max } };
  allParts().push(part);
  return part;
}

function addFrontWall(M, f, openings) {
  const left = -f.bw / 2, right = f.bw / 2, top = f.wallTop, z = f.front;
  let cursor = left;
  for (const o of openings) {
    if (o.x - o.w / 2 > cursor) box(M.wall, (cursor + o.x - o.w / 2) / 2, top / 2, z,
      o.x - o.w / 2 - cursor, top, .16);
    if (o.kind === 'window' && o.bottom > 0) box(M.wall, o.x, o.bottom / 2, z, o.w, o.bottom, .16);
    if (o.top < top) box(M.wall, o.x, (o.top + top) / 2, z, o.w, top - o.top, .16);
    cursor = Math.max(cursor, o.x + o.w / 2);
  }
  if (cursor < right) box(M.wall, (cursor + right) / 2, top / 2, z, right - cursor, top, .16);
}

function frontWindow(M, x, y, z, w, h, B, display = 0) {
  const frame = B ? M.frameB : M.frameA, glass = M.glass;
  const paneW = w - .14, paneH = h - .14;
  // The glass pane is a clean flat tint; the small edit suite is placed behind it.
  box(glass, x, y, z + .012, paneW, paneH, .026);
  for (const s of [-1, 1]) box(frame, x + s * (w / 2 - .04), y, z + .015, .08, h, .085);
  for (const s of [-1, 1]) box(frame, x, y + s * (h / 2 - .04), z + .015, paneW, .08, .085);
  box(frame, x, y, z + .066, .042, paneH, .025);
  box(frame, x, y - .08, z + .066, paneW, .035, .025);
  box(M.trim, x, y - h / 2 - .045, z + .045, w + .14, .085, .18);
  // A console, screen and mixing panel sit in the studio immediately behind the window.
  const back = z - .24, col = B ? M.accentB : M.accentA;
  box(M.wood, x, .77, back, w * .82, .075, .34);
  box(M.dark, x, y - .10, back + .08, w * .37, .37, .055);
  box(col, x, y - .085, back + .111, w * .31, .27, .012);
  box(M.metal, x + w * .29, y - .17, back + .08, w * .17, .25, .12);
  for (let i = 0; i < 3; i++) box(M.light, x + (i - 1) * w * .11, .83, back + .19, .035, .028, .018);
  box(M.wallLight, x, y + h * .48, back - .03, w * .88, .035, .055);
}

function sideWindow(M, x, y, z, w, h, B) {
  const frame = B ? M.frameB : M.frameA;
  box(M.glass, x + .015, y, z, .026, h - .13, w - .13);
  for (const s of [-1, 1]) box(frame, x + .018, y, z + s * (w / 2 - .04), .085, h, .08);
  for (const s of [-1, 1]) box(frame, x + .018, y + s * (h / 2 - .04), z, .085, .08, w - .13);
  box(frame, x + .066, y, z, .025, h - .13, .04);
  box(frame, x + .066, y - .08, z, .025, .035, w - .13);
  box(M.trim, x + .04, y - h / 2 - .045, z, .18, .085, w + .12);
  // Low console and monitor behind the side glazing.
  box(M.wood, x - .20, .72, z, .36, .08, w * .72);
  box(M.dark, x - .19, y - .12, z, .055, .31, w * .38);
  box(B ? M.accentB : M.accentA, x - .157, y - .11, z, .012, .23, w * .31);
}

function sideWallWithWindows(M, f, B) {
  const x = f.sideX, sign = 1, winW = B ? 1.0 : .92, sill = .78, head = B ? 2.42 : 2.02;
  const centers = B ? [-2.15, -.15, 1.85] : [-2.15, -.05, 2.05];
  const front = f.front, back = f.back, wallX = x - .075;
  box(M.wall, wallX, sill / 2, (front + back) / 2, .15, sill, front - back);
  box(M.wall, wallX, (head + f.wallTop) / 2, (front + back) / 2, .15, f.wallTop - head, front - back);
  let cursor = back;
  for (const z of centers) {
    const a = z - winW / 2, b = z + winW / 2;
    if (a > cursor) box(M.wall, wallX, (sill + head) / 2, (a + cursor) / 2, .15, head - sill, a - cursor);
    sideWindow(M, x + .003, (sill + head) / 2, z, winW, head - sill, B);
    cursor = b;
  }
  if (cursor < front) box(M.wall, wallX, (sill + head) / 2, (cursor + front) / 2, .15, head - sill, front - cursor);
  // Interior liner and a recessed lower skirting board.
  box(M.wallLight, x - .16, f.wallTop * .50, (front + back) / 2, .055, f.wallTop * .96, front - back - .1);
}

function hipRoof(M, f, row) {
  const hw = row.w / 2, hd = row.d / 2, eave = f.wallTop, ridge = 3.53;
  const ridgeHalf = hw * .57, z0 = -.12;
  const fl = [-hw, eave, hd], fr = [hw, eave, hd], bl = [-hw, eave, -hd], br = [hw, eave, -hd];
  const rl = [-ridgeHalf, ridge, z0], rr = [ridgeHalf, ridge, z0];
  face(M.roof, [fl, fr, rr, rl], 1, 1);
  face(M.roof, [br, bl, rl, rr], 1, 1);
  face(M.roof, [bl, fl, rl], 1, 1);
  face(M.roof, [fr, br, rr], 1, 1);
  // Narrow dark fascia stays inside the roof's exact footprint.
  for (const s of [-1, 1]) {
    box(M.roofEdge, 0, eave - .018, s * (hd - .035), row.w, .105, .07);
    box(M.roofEdge, s * (hw - .035), eave - .018, 0, .07, .105, row.d - .07);
  }
  box(M.roofEdge, 0, ridge - .025, z0, ridgeHalf * 2, .05, .075);
}

function barrelRoof(M, f, row) {
  const eave = f.wallTop, rise = 1.5, radius = row.w / 2, steps = 18;
  const profile = x => eave + rise * Math.sqrt(Math.max(0, 1 - (x / radius) ** 2));
  for (let i = 0; i < steps; i++) {
    const x0 = -radius + row.w * i / steps, x1 = -radius + row.w * (i + 1) / steps;
    const y0 = profile(x0), y1 = profile(x1);
    face(M.roof, [[x0, y0, -row.d / 2], [x0, y0, row.d / 2], [x1, y1, row.d / 2], [x1, y1, -row.d / 2]], 1, 1);
  }
  // A curved cream front end preserves B's distinctive round-ended roof profile.
  const arch = [[-f.bw / 2, eave, f.front + .012]];
  for (let i = 1; i <= 18; i++) {
    const x = -f.bw / 2 + f.bw * i / 18;
    const rel = x / (f.bw / 2);
    arch.push([x, eave + rise * Math.sqrt(Math.max(0, 1 - rel * rel)), f.front + .012]);
  }
  // Fan the curved gable cap from a point just above its eaves; the lower facade stays open for doors/windows.
  const center = [0, eave + .36, f.front + .012];
  for (let i = 0; i < arch.length - 1; i++) face(M.wall, [center, arch[i], arch[i + 1]], 2, 1);
}

function entrance(M, f, row, B, titleMat, plateMat) {
  const { x, z } = row.entrance, canopyW = B ? 3.85 : 3.7;
  const canopyD = B ? .82 : .78, canopyY = B ? 2.22 : 2.04;
  const canopyZ = z + canopyD * .05;
  // Solid entrance hood and a slim contrasting fascia; the hood ends exactly inside the footprint.
  box(M.canopy, x, canopyY, canopyZ, canopyW, .15, canopyD);
  box(B ? M.canopyEdgeB : M.canopyEdgeA, x, canopyY - .105, canopyZ + canopyD / 2 - .035, canopyW, .075, .07);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (canopyW / 2 - .10), (canopyY + .10) / 2, canopyZ + canopyD / 2 - .07,
      .10, canopyY - .10, .10);
  }
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .57, canopyY - .05, canopyZ + canopyD / 2 - .12, .04, .08, .20);
    box(M.light, x + s * .57, canopyY - .13, canopyZ + canopyD / 2 - .12, .20, .035, .13);
  }

  const signY = B ? 2.57 : 2.40, signW = B ? 2.82 : 2.95, signH = .43;
  const signFront = f.front + .112;
  box(M.signBacking, x, signY, f.front + .045, signW + .12, signH + .10, .12);
  decal(titleMat, x, signY, signFront, signW, signH, '+z');
  // The exact entrance point is the centre of the dark, saturated door leaf.
  const doorH = B ? 1.90 : 1.88, doorW = .88;
  const doorY = .055 + doorH / 2, doorZ = z;
  for (const s of [-1, 1]) box(M.frameA, x + s * (doorW / 2 + .055), doorY, doorZ, .11, doorH + .10, .12);
  box(M.frameA, x, doorY + doorH / 2 + .035, doorZ, doorW + .22, .11, .12);
  box(M.door, x, doorY, doorZ, doorW, doorH, .085);
  box(B ? M.accentB : M.accentA, x, doorY + .42, doorZ + .047, doorW - .16, .50, .012);
  for (const s of [-1, 1]) box(M.trim, x + s * .23, doorY - .02, doorZ + .054, .035, doorH - .16, .018);
  box(M.metal, x + .27, doorY - .02, doorZ + .062, .035, .15, .025);
  cylinder(M.brass, x + .31, doorY - .02, doorZ + .078, .027, .015, { axis: 'z', seg: 8, res: 8 });
  // Two low, joined entrance treads; the upper one sits directly below the threshold.
  box(M.stone, x, .055, z + .19, 1.20, .11, .30);
  box(M.trim, x, .135, z + .12, 1.05, .10, .18);
  box(M.dark, x, .19, z + .11, .78, .012, .12);

  // A small Korean-style studio number plaque and door lamp attach to the jamb.
  const px = x + .64, pz = f.front + .117;
  box(M.signBacking, px, 1.52, f.front + .055, .42, .25, .11);
  decal(plateMat, px, 1.52, pz, .34, .17, '+z');
  box(M.metal, px, 1.94, f.front + .09, .15, .17, .16);
  box(M.light, px, 1.94, f.front + .18, .105, .10, .035);
  // The canopy nameplate emblem is a little round recording-lamp motif, not a lost rooftop landmark.
  cylinder(M.brass, x - .54, signY, signFront + .006, .095, .025, { axis: 'z', seg: 12, res: 10 });
}

function antenna(M, B) {
  const x = B ? .62 : .42, z = B ? -.35 : -.12, foot = B ? 5.46 : 3.48;
  cylinder(M.metal, x, (foot + 6.3) / 2, z, .027, 6.3 - foot, { seg: 8, res: 20 });
  const bars = B ? [5.72, 5.94, 6.14] : [4.02, 4.34, 4.66, 4.98, 5.30, 5.58];
  for (let i = 0; i < bars.length; i++) {
    const span = B ? .48 - i * .055 : .52 - i * .055;
    box(M.metal, x, bars[i], z, span, .025, .028);
  }
  box(M.roofEdge, x, foot + .04, z, .12, .08, .12);
}

function details(M, f, row, B) {
  const { x, z } = row.entrance, front = f.front, back = f.back;
  // Gutters down the rear corners and a tucked surface-mounted electrical meter.
  for (const s of [-1, 1]) {
    const px = s * (f.bw / 2 - .16);
    cylinder(M.pipe, px, f.wallTop / 2, back + .05, .035, f.wallTop - .12, { seg: 8, res: 30 });
    for (const yy of [.48, f.wallTop - .24]) box(M.metal, px, yy, back + .06, .09, .035, .06);
  }
  const meterX = f.sideX - .01, meterZ = back + .72, meterY = B ? 1.45 : 1.32;
  roundedBox(M.metal, meterX, meterY, meterZ, .10, .37, .29, .018, { seg: 1, res: 10 });
  box(M.dark, meterX + .06, meterY + .04, meterZ, .025, .10, .12);
  for (let i = 0; i < 3; i++) box(M.brass, meterX + .078, meterY - .06 + i * .055, meterZ - .07, .012, .018, .035);

  // Compact fan-coil unit and grille on the side wall, with two real support brackets.
  const acX = f.sideX - .16, acY = B ? 2.84 : 1.98, acZ = -.82;
  for (const s of [-1, 1]) box(M.metal, f.sideX + .07, acY - .27, acZ + s * .23, .12, .04, .045);
  roundedBox(M.wallLight, acX, acY, acZ, .22, .50, .68, .035, { seg: 1, res: 10 });
  cylinder(M.dark, acX + .116, acY, acZ - .10, .165, .025, { axis: 'x', seg: 12, res: 8 });
  cylinder(M.metal, acX + .132, acY, acZ - .10, .052, .018, { axis: 'x', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.metal, acX + .137, acY + i * .052, acZ + .24, .018, .018, .10);
  for (const x0 of [x - .86, x + .86]) {
    cylinder(M.pot, x0, .14, z + .15, .15, .28, { seg: 8, res: 8 });
    cylinder(M.trim, x0, .29, z + .15, .16, .035, { seg: 8, res: 8 });
    box(M.green, x0, .48, z + .15, .10, .38, .10);
    for (let i = 0; i < 3; i++) {
      const dx = (i - 1) * .12;
      const leaf = box(i === 1 ? M.leafB : M.green, x0 + dx, .58 + (i % 2) * .05, z + .15,
        .16, .09, .075);
      transform(leaf, { rotZ: i === 1 ? -12 : 12, about: [x0 + dx, .58 + (i % 2) * .05, z + .15] });
    }
  }
  // A small U-shaped bicycle stand tucked beside the entrance, clear of the door swing.
  const rx = x + (B ? 1.10 : 1.04), rz = z + .28;
  for (const s of [-1, 1]) cylinder(M.metal, rx + s * .25, .24, rz, .027, .48, { seg: 8, res: 8 });
  cylinder(M.metal, rx, .48, rz, .027, .50, { axis: 'x', seg: 8, res: 8 });
  // A tidy lidded recycling bin and small slatted side bench add street life.
  const bx = x - 1.05, bz = z + .23;
  box(M.accentB, bx, .34, bz, .34, .62, .34);
  box(M.metal, bx, .67, bz, .38, .055, .37);
  for (let i = -1; i <= 1; i++) box(M.light, bx + i * .085, .38, bz + .176, .025, .36, .012);
  const benchX = B ? 3.13 : 2.92, benchZ = back + 1.15;
  for (const s of [-1, 1]) {
    box(M.metal, benchX + s * .43, .24, benchZ, .055, .43, .30);
    box(M.metal, benchX + s * .43, .52, benchZ - .11, .035, .32, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, benchX, .39, benchZ - .095 + i * .09, .95, .055, .075);
  for (let i = 0; i < 2; i++) box(M.wood, benchX, .59 + i * .09, benchZ - .12, .95, .06, .035);
}

export async function makeStudio(row, B = false) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  const f = B
    ? { B, bw: row.w - .10, front: 3.72, back: -4.20, sideX: (row.w - .10) / 2, wallTop: 3.98 }
    : { B, bw: row.w - .35, front: 3.78, back: -4.16, sideX: (row.w - .35) / 2, wallTop: 2.72 };
  f.cz = (f.front + f.back) / 2;

  add('wall', B ? [.94, .85, .68, 1] : [.96, .88, .70, 1]);
  add('wallLight', B ? [.94, .88, .76, 1] : [.97, .91, .77, 1]);
  add('stone', B ? [.82, .67, .48, 1] : [.91, .83, .66, 1]);
  add('roof', B ? [.145, .205, .245, 1] : [.16, .225, .26, 1]);
  add('roofEdge', [.105, .15, .185, 1]);
  add('glass', B ? [.32, .62, .70, 1] : [.29, .64, .65, 1]);
  add('frameA', [.94, .86, .70, 1]);
  add('frameB', [.87, .69, .49, 1]);
  add('door', B ? [.28, .095, .16, 1] : [.065, .20, .22, 1]);
  add('canopy', B ? [.60, .27, .17, 1] : [.34, .47, .25, 1]);
  add('canopyEdgeA', B ? [.78, .44, .26, 1] : [.47, .58, .31, 1]);
  add('canopyEdgeB', B ? [.78, .44, .26, 1] : [.47, .58, .31, 1]);
  add('metal', rgb(P.charcoal, .52));
  add('dark', [.095, .12, .14, 1]);
  add('brass', [.65, .40, .15, 1]);
  add('wood', rgb(B ? [214, 184, 144] : [238, 224, 196], .82));
  add('accentA', B ? [.31, .49, .68, 1] : [.24, .55, .51, 1]);
  add('accentB', B ? [.62, .29, .21, 1] : [.28, .46, .25, 1]);
  add('green', rgb(P.sage, .72));
  add('leafB', rgb(P.mint, .79));
  add('pot', rgb(P.clay, .82));
  add('signBacking', B ? [.36, .18, .14, 1] : [.18, .31, .32, 1]);
  add('trim', [.83, .74, .58, 1]);
  add('light', rgb(P.butter, .98));
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('number', [1, 1, 1, 1], { texture: 1 });

  const signTexture = await labelTexture([
    { text: '공동 영상제작센터', size: 39, color: '#fff5dc' },
    { text: B ? '확장 스튜디오 · MEDIA LAB' : '지역 미디어 · MEDIA LAB', size: 18, color: '#f1d99d' },
  ], { width: 480, height: 150, paper: B ? '#85412f' : '#31565a', border: B ? '#edc58a' : '#d5c58f', out: [256, 80] });
  const numberTexture = await labelTexture([{ text: B ? '08-10B' : '08-10A', size: 46, color: '#f7eac6' }],
    { width: 220, height: 100, paper: B ? '#263e54' : '#36544a', border: '#d5bd7a', out: [128, 64] });

  const floor = box(M.stone, 0, .07, f.cz, f.bw + .12, .14, f.front - f.back + .12);
  const wallDepth = f.front - f.back;
  // Side walls are split around real window openings so the interior workstation sits behind the panes.
  box(M.wall, -f.sideX + .075, f.wallTop / 2, f.cz, .15, f.wallTop, wallDepth);
  sideWallWithWindows(M, f, B);
  box(M.wall, 0, f.wallTop / 2, f.back + .075, f.bw, f.wallTop, .15);
  box(M.wallLight, 0, .115, f.cz, f.bw - .2, .07, wallDepth - .3);

  const rowX = row.entrance.x;
  const winXs = B ? [-3.35, .55, 2.96] : [rowX - 2.00, rowX + 2.03];
  const openings = winXs.map(x => ({ x, w: B ? 1.17 : 1.42, bottom: .72, top: B ? 2.18 : 2.12, kind: 'window' }));
  openings.push({ x: rowX, w: 1.00, bottom: 0, top: B ? 1.96 : 1.94, kind: 'door' });
  openings.sort((a, b) => a.x - b.x);
  addFrontWall(M, f, openings);
  const winY = B ? 1.45 : 1.42, winH = B ? 1.34 : 1.32;
  for (let i = 0; i < winXs.length; i++) frontWindow(M, winXs[i], winY, f.front + .03,
    B ? 1.17 : 1.42, winH, B, i);

  if (B) {
    barrelRoof(M, f, row);
    // Gentle arch ribs on the exposed cream gable tie the altered roof form into the facade.
    const centerX = 0, gableY = f.wallTop + 1.5, gableZ = f.front + .035;
    cylinder(M.accentB, centerX, f.wallTop + .39, gableZ, .31, .028, { axis: 'z', seg: 16, res: 10 });
    cylinder(M.door, centerX, f.wallTop + .39, gableZ + .018, .115, .018, { axis: 'z', seg: 12, res: 10 });
    box(M.trim, 0, f.wallTop + .77, gableZ + .018, .30, .025, .025);
    box(M.trim, 0, f.wallTop + .03, f.front + .04, row.w - .18, .06, .07);
  } else {
    hipRoof(M, f, row);
    // The original A roof's shallow hipped silhouette is retained with its long low ridge.
  }

  entrance(M, f, row, B, M.sign, M.number);
  details(M, f, row, B);
  antenna(M, B);

  // A compact roof vent, kept below the original antenna tip and away from the roof silhouette.
  if (!B) {
    for (const xx of [-1.25, 1.15]) {
      box(M.roofEdge, xx, 3.43, -.85, .30, .20, .32);
      for (let i = 0; i < 3; i++) box(M.metal, xx - .10 + i * .10, 3.55, -.85, .025, .04, .24);
    }
  } else {
    const x = -1.25, y = 4.98, zz = -1.3;
    box(M.roofEdge, x, y, zz, .64, .22, .78);
    box(M.metal, x, y + .12, zz, .56, .04, .70);
    for (let i = 0; i < 4; i++) box(M.dark, x - .21 + i * .14, y + .145, zz, .035, .02, .59);
  }

  return { materials, textures: [signTexture, numberTexture] };
}
