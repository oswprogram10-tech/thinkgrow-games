import { allParts, box, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

function face(material, vertices) {
  const a = vertices[1].map((v, i) => v - vertices[0][i]);
  const b = vertices[2].map((v, i) => v - vertices[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(v => v / length)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, fn) {
  const start = allParts().length;
  fn();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function frontWindow(M, x, y, z, w, h, face = '+z', compact = false, scene = false) {
  const angle = face === '+x' ? 90 : face === '-x' ? -90 : face === '-z' ? 180 : 0;
  local(x, y, z, angle, () => {
    // A single clean flat pane sits behind the independently modelled frame.
    const railZ = compact ? .028 : .048, railD = compact ? .045 : .075;
    box(M.glass, 0, 0, compact ? .010 : .018, w - .11, h - .11, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .028), 0, railZ, .056, h, railD);
      box(M.trim, 0, s * (h / 2 - .028), railZ, w - .056, .056, railD);
    }
    box(M.trim, 0, 0, compact ? .046 : .072, .034, h - .11, compact ? .018 : .026);
    box(M.trim, 0, -.045, compact ? .047 : .073, w - .11, .032, compact ? .018 : .026);
    box(M.trim, 0, -h / 2 - .018, compact ? .018 : .09, w + .12, .065, compact ? .09 : .18);
    // A few selected panes show control-room equipment behind the flat opaque glazing.
    if (scene) {
      box(M.wood, 0, -h * .24, .035, w - .18, .025, .025);
      box(M.dark, 0, -.03, .04, .27, .21, .035);
      box(M.glass, 0, -.02, .063, .22, .15, .012);
      box(M.steel, 0, -.17, .045, .035, .08, .03);
      for (let i = 0; i < 2; i++) {
        const xx = (i - .5) * w * .35;
        box(i ? M.butter : M.sage, xx, -h * .24 + .10, .042, .075, .13 + i * .025, .016);
      }
    }
  });
}

function sign(M, x, y, z, w, h, labelMat, frameMat = M.panel) {
  box(frameMat, x, y, z, w + .10, h + .08, .075);
  decal(labelMat, x, y, z + .042, w, h, '+z');
  for (const sx of [-1, 1]) box(M.brass, x + sx * (w * .43), y + h * .65, z + .045, .025, .035, .018);
}

function door(M, x, y, z, width, height, front = z) {
  // Jamb returns connect the leaf at the catalog interaction point to the facade plane.
  const reveal = Math.max(0, front - z);
  const rz = z + reveal / 2;
  for (const s of [-1, 1]) {
    box(M.trim, x + s * (width / 2 + .055), y, rz, .075, height + .14, reveal + .09);
    box(M.trim, x + s * (width / 2 - .012), y, z + .025, .055, height, .09);
  }
  box(M.trim, x, y + height / 2 + .07, rz, width + .18, .08, reveal + .10);
  box(M.door, x, y, z + .045, width, height, .065);
  box(M.glass, x - width * .22, y + height * .25, z + .083, width * .28, height * .30, .018);
  box(M.trim, x + width * .24, y, z + .087, .024, height * .82, .022);
  box(M.brass, x + width * .31, y, z + .105, .025, .13, .025);
  box(M.brass, x + width * .31, y + .16, z + .088, .055, .022, .035);
  box(M.stone, x, .055, z + .10, width + .32, .11, .40);
  box(M.trim, x, .13, z + .04, width + .22, .06, .27);
  box(M.dark, x, .165, z + .08, width * .73, .012, .13);
}

function lamp(M, x, y, z) {
  box(M.dark, x, y, z, .15, .22, .12);
  box(M.lamp, x, y - .015, z + .068, .095, .14, .022);
  box(M.dark, x, y + .12, z, .20, .035, .16);
}

function drain(M, x, yTop, z, side = 1) {
  cylinder(M.pipe, x, yTop / 2, z, .035, yTop, { seg: 8, res: 5 });
  for (let y = .42; y < yTop; y += 1.12) box(M.dark, x, y, z + side * .02, .09, .035, .075);
  box(M.pipe, x, .11, z + side * .06, .07, .08, .17);
}

function bench(M, x, z, w = 1.05) {
  for (const sx of [-1, 1]) {
    box(M.dark, x + sx * w * .36, .22, z, .06, .40, .29);
    box(M.dark, x + sx * w * .36, .53, z - .11, .04, .42, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .42, z - .10 + i * .095, w, .055, .08);
  for (const y of [.60, .70]) box(M.wood, x, y, z - .12, w, .07, .035);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .15 * scale, .26 * scale, { seg: 8, res: 5 });
  cylinder(M.trim, x, .265 * scale, z, .165 * scale, .035 * scale, { seg: 8, res: 5 });
  box(M.wood, x, .42 * scale, z, .024, .28 * scale, .024);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57;
    box(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .10 * scale, .48 * scale, z + Math.sin(a) * .07 * scale,
      .20 * scale, .18 * scale, .14 * scale);
  }
}

function bin(M, x, z, mainMat = M.sage) {
  box(mainMat, x, .25, z, .30, .48, .24);
  box(M.dark, x, .505, z, .33, .045, .27);
  box(M.trim, x, .30, z + .126, .18, .09, .016);
  box(M.brass, x, .11, z + .13, .12, .018, .018);
}

function airConditioner(M, x, y, z, side = -1) {
  // Brackets touch the wall; the casing and fan face outward but stay inside the footprint.
  box(M.dark, x + side * .07, y - .20, z - .20, .19, .045, .07);
  box(M.dark, x + side * .07, y - .20, z + .20, .19, .045, .07);
  box(M.trim, x + side * .10, y, z, .22, .40, .60);
  cylinder(M.dark, x + side * .218, y, z - .11, .135, .018, { axis: 'x', seg: 10, res: 5 });
  cylinder(M.steel, x + side * .23, y, z - .11, .045, .014, { axis: 'x', seg: 8, res: 5 });
  for (let i = -2; i <= 2; i++) box(M.steel, x + side * .224, y + i * .045, z + .20, .014, .018, .26);
}

function materialsFor(kind, B) {
  const materials = [], M = {};
  const add = (name, color) => M[name] = materials.push({ name: `bld321-${kind}-${name}`, color }) - 1;
  if (kind === 'tower') {
    add('wall', B ? [.92, .80, .58, 1] : [.94, .86, .68, 1]);
    add('trim', [.947, .871, .708, 1]); add('stone', [.59, .53, .42, 1]);
    add('roof', B ? [.095, .13, .155, 1] : [.122, .178, .202, 1]);
    add('glass', B ? [.28, .55, .51, 1] : [.347, .624, .558, 1]);
    add('door', B ? [.075, .14, .25, 1] : [.09, .22, .21, 1]);
    add('panel', B ? [.11, .22, .30, 1] : [.16, .30, .22, 1]);
    add('dark', [.17, .19, .19, 1]); add('brass', [.50, .34, .12, 1]);
    add('steel', [.43, .47, .48, 1]); add('pipe', [.22, .34, .32, 1]);
    add('lamp', [.94, .77, .36, 1]); add('curtain', B ? [.76, .70, .51, 1] : [.84, .77, .61, 1]);
    add('wood', [.48, .31, .20, 1]); add('pot', [.53, .24, .17, 1]);
    add('sage', [.31, .42, .25, 1]); add('leaf', [.27, .48, .27, 1]); add('leafLight', [.42, .62, .32, 1]);
  } else {
    add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
    add('trim', [.947, .871, .708, 1]); add('stone', [.59, .53, .42, 1]);
    add('roof', B ? [.105, .145, .165, 1] : [.122, .178, .202, 1]);
    add('glass', [.347, .624, .558, 1]); add('door', B ? [.075, .13, .24, 1] : [.09, .21, .20, 1]);
    add('canopy', B ? [.22, .30, .15, 1] : [.27, .35, .17, 1]);
    add('panel', B ? [.15, .25, .29, 1] : [.16, .30, .22, 1]);
    add('dark', [.17, .19, .19, 1]); add('brass', [.50, .34, .12, 1]);
    add('steel', [.43, .47, .48, 1]); add('pipe', [.22, .34, .32, 1]);
    add('lamp', [.94, .77, .36, 1]); add('curtain', B ? [.78, .68, .59, 1] : [.84, .77, .61, 1]);
    add('wood', [.48, .31, .20, 1]); add('pot', [.53, .24, .17, 1]);
    add('sage', [.31, .42, .25, 1]); add('leaf', [.27, .48, .27, 1]); add('leafLight', [.42, .62, .32, 1]);
  }
  return { materials, M };
}

function hipRoof(M, w, d, eaveY, ridgeY) {
  const hw = w / 2, hd = d / 2, ridgeHalf = w * .28;
  const fl = [-hw, eaveY, hd], fr = [hw, eaveY, hd], bl = [-hw, eaveY, -hd], br = [hw, eaveY, -hd];
  const rl = [-ridgeHalf, ridgeY, 0], rr = [ridgeHalf, ridgeY, 0];
  face(M.roof, [fl, fr, rr, rl]);
  face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]);
  face(M.roof, [fr, br, rr]);
  box(M.roof, 0, ridgeY, 0, ridgeHalf * 2, .085, .13);
  // Slim eave fascia follows the original roof outline without changing its footprint.
  for (const s of [-1, 1]) {
    box(M.roof, 0, eaveY - .025, s * (hd - .025), w, .08, .05);
    box(M.roof, s * (hw - .025), eaveY - .025, 0, .05, .08, d);
  }
}

function cabin(M, cx, bottom, top, w, d, B) {
  const zf = d / 2, zb = -d / 2, frame = .10;
  box(M.trim, cx, bottom + .055, 0, w + .05, .11, d + .05);
  box(M.trim, cx, top - .045, 0, w + .05, .09, d + .05);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(M.trim, cx + sx * (w / 2 - frame / 2), (bottom + top) / 2, sz * (d / 2 - .02), frame, top - bottom - .10, .10);
  }
  // Continuous clean green glazing at front, rear and sides; ivory posts and mullions remain separate.
  for (const y of [bottom + .07, top - .07]) {
    box(M.trim, cx, y, zf, w - .12, .08, .075);
    box(M.trim, cx, y, zb, w - .12, .08, .075);
    box(M.trim, cx - w / 2, y, 0, .075, .08, d - .12);
    box(M.trim, cx + w / 2, y, 0, .075, .08, d - .12);
  }
  box(M.glass, cx, (bottom + top) / 2, zf - .012, w - .20, top - bottom - .20, .024);
  box(M.glass, cx, (bottom + top) / 2, zb + .012, w - .20, top - bottom - .20, .024);
  box(M.glass, cx - w / 2 + .012, (bottom + top) / 2, 0, .024, top - bottom - .20, d - .20);
  box(M.glass, cx + w / 2 - .012, (bottom + top) / 2, 0, .024, top - bottom - .20, d - .20);
  const dividers = B ? 3 : 2;
  for (let i = 1; i < dividers; i++) {
    const x = cx - w / 2 + w * i / dividers;
    box(M.trim, x, (bottom + top) / 2, zf + .016, .055, top - bottom - .12, .065);
    box(M.trim, x, (bottom + top) / 2, zb - .016, .055, top - bottom - .12, .065);
  }
  box(M.trim, cx - w / 2 - .015, (bottom + top) / 2, 0, .055, top - bottom - .12, d - .18);
  box(M.trim, cx + w / 2 + .015, (bottom + top) / 2, 0, .055, top - bottom - .12, d - .18);
}

function controlConsole(M, x, floor) {
  const deskY = floor + .34, screenY = floor + .69;
  box(M.wood, x, deskY, .04, 1.30, .075, .48);
  for (const sx of [-1, 1]) box(M.dark, x + sx * .49, floor + .18, .04, .055, .30, .38);
  for (let i = 0; i < 2; i++) {
    const mx = x + (i ? .31 : -.31);
    box(M.dark, mx, screenY, .24, .45, .31, .045);
    box(M.glass, mx, screenY + .01, .267, .39, .24, .012);
    box(M.steel, mx, screenY - .19, .22, .055, .08, .055);
  }
  box(M.dark, x, floor + .38, .30, .36, .035, .17);
  box(M.brass, x, floor + .405, .30, .15, .012, .08);
}

export async function makeTower(row, B = false) {
  const { materials, M } = materialsFor('tower', B), ex = row.entrance.x, ez = row.entrance.z;
  const textures = [await labelTexture([{ text: B ? '교통 관제' : '도로 관제', size: 38 }, { text: '통합 운영센터', size: 25 }],
    { paper: B ? '#f4e7cc' : '#f6edd9', border: B ? '#315b69' : '#37604a', out: [256, 112] })];
  const numberTexture = await labelTexture([{ text: B ? '관제동 04-B' : '관제동 04-A', size: 31 }],
    { paper: '#f6edd9', border: B ? '#315b69' : '#37604a', out: [256, 96] });
  textures.push(numberTexture);
  const labelMat = materials.push({ name: 'tower-korean-sign', color: [1, 1, 1, 1], texture: 0 }) - 1;
  const numberMat = materials.push({ name: 'tower-number-plate', color: [1, 1, 1, 1], texture: 1 }) - 1;
  const shaftW = B ? 1.60 : 1.50, shaftD = ez * 2, cabinBottom = row.h - 2.05, cabinTop = row.h - .70;
  const cabinW = Math.min(B ? 4.85 : 4.42, row.w - .38), cabinD = Math.min(2.92, row.d - .50);
  const eaveY = row.h - .55, ridgeY = row.h - .22;
  box(M.stone, ex, .09, 0, shaftW + .25, .18, shaftD + .18);
  box(M.wall, ex, (cabinBottom + .18) / 2, 0, shaftW, cabinBottom - .18, shaftD);
  box(M.trim, ex, .24, ez + .006, shaftW + .05, .12, .055);
  for (const sx of [-1, 1]) box(M.trim, ex + sx * (shaftW / 2 - .035), cabinBottom * .52, ez + .012, .07, cabinBottom * .92, .055);

  // Original glazed control cabin and broad shallow hip cap stay high above the narrow shaft.
  cabin(M, ex, cabinBottom, cabinTop, cabinW, cabinD, B);
  controlConsole(M, ex, cabinBottom);
  hipRoof(M, row.w, row.d, eaveY, ridgeY);
  cylinder(M.steel, 0, (ridgeY + row.h) / 2, -.18, .026, row.h - ridgeY, { seg: 8, res: 5 });
  cylinder(M.dark, 0, row.h - .02, -.18, .045, .035, { seg: 8, res: 5 });

  door(M, ex, .99, ez, .78, 1.82, ez);
  sign(M, ex, 2.18, ez + .02, 1.26, .36, labelMat);
  box(M.panel, ex, 2.53, ez + .17, 1.48, .10, .36);
  for (const sx of [-1, 1]) box(M.steel, ex + sx * .48, 2.42, ez + .12, .035, .15, .24);
  lamp(M, ex + .61, 1.65, ez + .08);
  box(M.panel, ex - .61, 1.61, ez + .025, .31, .20, .05);
  decal(numberMat, ex - .61, 1.61, ez + .055, .26, .15, '+z');
  drain(M, ex - shaftW / 2 + .10, Math.max(2.3, cabinBottom - .15), -shaftD / 2 + .06, -1);
  airConditioner(M, ex - shaftW / 2 + .015, Math.min(cabinBottom - .95, 3.2), .18, -1);
  bin(M, ex - .55, ez - .27, M.sage);
  plant(M, ex + .61, ez - .24, .8);

  if (B) {
    // The expanded variant keeps its distinctive low side operations wing and parapeted flat roof.
    const left = ex + shaftW / 2 - .025, wingW = Math.min(row.w * .43, row.w / 2 + .12), wingD = 2.08;
    const wx = left + wingW / 2, wz = -.10, wingH = 1.68;
    box(M.stone, wx, .08, wz, wingW + .08, .16, wingD + .08);
    box(M.wall, wx, wingH / 2 + .15, wz, wingW, wingH - .15, wingD);
    box(M.roof, wx, wingH + .10, wz, wingW + .08, .12, wingD + .08);
    for (const sx of [-1, 1]) box(M.trim, wx + sx * (wingW / 2 - .04), wingH + .22, wz, .08, .16, wingD + .08);
    box(M.trim, wx, wingH + .22, wz + wingD / 2 - .04, wingW + .08, .16, .08);
    for (const xx of [wx - wingW * .28, wx + wingW * .25]) frontWindow(M, xx, .96, wz + wingD / 2, .56, .62);
    box(M.door, wx + wingW * .16, .85, wz + wingD / 2 + .045, .48, 1.30, .08);
    for (const s of [-1, 1]) box(M.trim, wx + wingW * .16 + s * .27, .85, wz + wingD / 2 + .06, .045, 1.42, .09);
    box(M.stone, wx + wingW * .16, .05, wz + wingD / 2 + .10, .70, .10, .35);
    for (let i = 0; i < 4; i++) box(M.steel, wx + wingW * .16 - .14 + i * .09, 1.45, wz, .045, .035, .20);
    sign(M, wx, 1.91, wz + wingD / 2 + .015, 1.36, .24, labelMat);
    bench(M, wx + .10, 1.21, 1.0);
    bin(M, wx + wingW * .36, -wingD / 2 + .15, M.dark);
  }
  return { materials, textures, bake: { strength: .15 } };
}

function wallFront(M, w, h, d, front, back, doorX, openingW, openingH) {
  const thick = .14, totalW = w;
  const sideW = (totalW - openingW) / 2;
  box(M.wall, doorX - openingW / 2 - sideW / 2, h / 2, front - thick / 2, sideW, h, thick);
  box(M.wall, doorX + openingW / 2 + sideW / 2, h / 2, front - thick / 2, sideW, h, thick);
  if (h > openingH) box(M.wall, doorX, (h + openingH) / 2, front - thick / 2, openingW, h - openingH, thick);
  box(M.wall, -w / 2 + thick / 2, h / 2, (front + back) / 2, thick, h, front - back);
  box(M.wall, w / 2 - thick / 2, h / 2, (front + back) / 2, thick, h, front - back);
  box(M.wall, 0, h / 2, back + thick / 2, w, h, thick);
  box(M.stone, 0, .12, (front + back) / 2, w, .24, front - back);
}

function officeShell(M, row, B) {
  const top = B ? 4.62 : 2.98, front = row.entrance.z + .30, back = -row.d / 2 + .065;
  const w = row.w - .14, thick = .14, openingW = .98;
  wallFront(M, w, top, row.d, front, back, row.entrance.x, openingW, 2.06);
  box(M.stone, 0, .135, (front + back) / 2, w - .06, .035, front - back - .18);
  const floors = B ? [1.10, 2.54, 3.94] : [1.02, 2.34];
  const frontXs = B ? [-1.78, 1.78] : [-1.47, 1.47];
  for (const y of floors) for (const x of frontXs) {
    const display = y === floors[0] && x === frontXs[0];
    frontWindow(M, x, y, front, B ? .70 : .74, B ? .68 : .67, '+z', false, display);
  }
  const sideX = w / 2 - thick / 2;
  const sideZs = B ? [-1.30, -.02, 1.02] : [-1.35, .05];
  for (const side of [-1, 1]) for (const y of floors) for (const z of sideZs) {
    frontWindow(M, side * sideX, y, z, B ? .67 : .72, B ? .67 : .66, side > 0 ? '+x' : '-x', true);
  }
  // Rear windows and a service exit retain the practical operational-building feel.
  for (const x of [-w * .24, w * .24]) for (const y of floors) frontWindow(M, x, y, back, .68, B ? .67 : .64, '-z', true);
  return { top, front, back, w, thick };
}

function tunnelRoofA(M, row, eave) {
  hipRoof(M, row.w, row.d, eave, row.h - .0425);
  // A small roof vent is seated on the rear slope below the hip ridge.
  box(M.steel, row.w * .23, eave + .19, -row.d * .22, .39, .25, .32);
  box(M.roof, row.w * .23, eave + .33, -row.d * .22, .46, .04, .38);
  for (let i = 0; i < 3; i++) box(M.dark, row.w * .23, eave + .15 + i * .06, -row.d * .22 - .165, .28, .018, .015);
}

function tunnelRoofB(M, row) {
  const edge = .09, y = 4.61;
  box(M.roof, 0, y, 0, row.w, .10, row.d);
  for (const sx of [-1, 1]) box(M.trim, sx * (row.w / 2 - edge / 2), 4.80, 0, edge, .38, row.d);
  for (const sz of [-1, 1]) box(M.trim, 0, 4.80, sz * (row.d / 2 - edge / 2), row.w, .38, edge);
  // Low broad roof plant retains the original rooftop equipment silhouette.
  box(M.steel, .55, 5.005, -.43, .92, .31, .69);
  box(M.trim, .55, 5.18, -.43, 1.00, .04, .75);
  for (let i = 0; i < 5; i++) box(M.dark, .30 + i * .12, 5.015, -.075, .025, .16, .018);
  box(M.pipe, 1.08, 4.98, -.43, .12, .07, .13);
}

export async function makeTunnelOffice(row, B = false) {
  const { materials, M } = materialsFor('office', B);
  const textures = [await labelTexture([{ text: '터널 통합관리', size: 36 }, { text: '교통 운영실', size: 24 }],
    { paper: B ? '#f3e4d4' : '#f4ecd5', border: B ? '#754737' : '#426048', out: [256, 112] })];
  const numberTexture = await labelTexture([{ text: B ? '관리동 05-B' : '관리동 05-A', size: 31 }],
    { paper: '#f5ead5', border: B ? '#754737' : '#426048', out: [256, 96] });
  textures.push(numberTexture);
  const labelMat = materials.push({ name: 'tunnel-korean-sign', color: [1, 1, 1, 1], texture: 0 }) - 1;
  const numberMat = materials.push({ name: 'tunnel-number-plate', color: [1, 1, 1, 1], texture: 1 }) - 1;
  const shell = officeShell(M, row, B), { front, back, w, top } = shell;
  if (B) tunnelRoofB(M, row); else tunnelRoofA(M, row, top);

  const canopyW = B ? 2.95 : 2.55, canopyD = B ? .50 : .52, canopyY = B ? 2.10 : 2.02;
  const canopyZ = front + canopyD / 2 - .015;
  box(M.canopy, row.entrance.x, canopyY, canopyZ, canopyW, .14, canopyD);
  box(M.canopy, row.entrance.x, canopyY - .10, front + canopyD - .04, canopyW, .08, .035);
  for (let i = 0; i < 7; i++) {
    const x = row.entrance.x - canopyW / 2 + (i + .5) * canopyW / 7;
    box(M.trim, x, canopyY - .10, front + canopyD - .02, .055, .07, .012);
  }
  // Compact wall brackets carry the original wall-mounted awning without adding a new portico.
  for (const sx of [-1, 1]) {
    const x = row.entrance.x + sx * .86;
    box(M.steel, x, canopyY - .115, front + .12, .045, .13, .24);
  }
  sign(M, row.entrance.x, canopyY + .20, front + canopyD - .08, 2.05, .27, labelMat);

  door(M, row.entrance.x, .99, row.entrance.z, .78, 1.84, front);
  lamp(M, row.entrance.x + .62, 1.63, front + .055);
  box(M.panel, row.entrance.x - .63, 1.62, front + .035, .27, .17, .05);
  decal(numberMat, row.entrance.x - .63, 1.62, front + .065, .23, .13, '+z');

  if (!B) {
    for (const sx of [-1, 1]) {
      const x = sx * (w / 2 - .16);
      drain(M, x, top - .10, back + .12, -1);
    }
    airConditioner(M, -w / 2 + .24, 1.78, -.48, -1);
  } else {
    for (const sx of [-1, 1]) drain(M, sx * (w / 2 - .14), 4.46, back + .12, -1);
    airConditioner(M, -w / 2 + .24, 3.18, -.55, -1);
    box(M.steel, -1.00, 4.54, back + .16, .45, .18, .32);
    for (let i = 0; i < 4; i++) box(M.dark, -.18 + i * .09, 4.54, back + .16, .025, .10, .24);
  }

  // Street-side life stays tucked inside the original footprint edges.
  const streetZ = row.d / 2 - .34;
  bench(M, -w * .29, streetZ, Math.min(1.18, w * .24));
  plant(M, -row.w / 2 + .25, streetZ - .02, .8);
  bin(M, row.w / 2 - .28, streetZ - .01, M.sage);
  return { materials, textures, bake: { strength: .15 } };
}
