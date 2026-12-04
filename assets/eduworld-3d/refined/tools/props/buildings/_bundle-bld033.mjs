// Four open-front industrial buildings. The cutaways, roof silhouettes, door
// positions and characteristic factory equipment follow the source models.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, concreteTexture, woodTexture, drawing } from '../../style.mjs';

const M = { wall: 0, lining: 1, roof: 2, trim: 3, frame: 4, glass: 5, floor: 6,
  steel: 7, dark: 8, mint: 9, accent: 10, wood: 11, carton: 12, light: 13,
  atlas: 14, pot: 15, leaf: 16, safety: 17, rubber: 18, blue: 19, red: 20 };
const tint = (color, k = 1) => [...color.map(v => v * k / 255), 1];
const mat = (name, color) => ({ name, color: tint(color) });
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const ROOF_TEAL = P.teal.map((v, i) => v * [.35, .44, .49][i]);

const CONFIG = {
  '057': { roof: 'curve', rise: .62, wall: P.sand, roofColor: ROOF_TEAL, trim: [95, 151, 160],
    accent: P.peach, blue: P.navy, signX: 1.20, signW: 4.65, plants: [-5.50, 5.38], binX: -2.72,
    benchX: 5.05, benchZ: -1.60, windows: [-3.35, 0, 3.35], machine: 'air' },
  '058': { roof: 'curve', rise: .34, wall: [210, 220, 190], roofColor: ROOF_TEAL, trim: [92, 151, 144],
    accent: P.clay, blue: [104, 130, 151], signX: 1.28, signW: 2.95, plants: [-3.18, 3.18], binX: -.72,
    benchX: 2.72, benchZ: .78, windows: [-1.75, 0, 1.75], machine: 'pump' },
  '059': { roof: 'steps', rise: .54, wall: [225, 197, 170], roofColor: ROOF_TEAL, trim: [90, 143, 153],
    accent: P.butter, blue: [91, 121, 151], signX: 1.15, signW: 3.25, plants: [-3.42, 3.34], binX: -.55,
    benchX: 2.72, benchZ: .62, windows: [-1.92, 0, 1.92], machine: 'cnc' },
  '060': { roof: 'curve', rise: .40, wall: [205, 219, 214], roofColor: ROOF_TEAL, trim: [80, 141, 154],
    accent: P.mint, blue: [94, 128, 151], signX: 2.13, signW: 3.72, plants: [-6.34, 6.28], binX: -3.20,
    benchX: 6.02, benchZ: -.35, windows: [-4.05, 0, 4.05], machine: 'blade' },
};

const REG = {
  main: [0, 0, 512, 112], work: [0, 116, 120, 42], number: [124, 116, 122, 42],
  safety: [250, 116, 262, 42], control: [0, 164, 248, 88], recycle: [256, 164, 112, 88],
  quality: [372, 164, 140, 88],
};

async function signAtlas(row, code) {
  const title = esc(row.name), size = row.name.length > 9 ? 34 : row.name.length > 7 ? 38 : 43;
  const small = `<g font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold">`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f8f4e8"/>
    <rect x="4" y="4" width="504" height="104" rx="10" fill="#fffaf0" stroke="#5f979f" stroke-width="7"/>
    ${small}<text x="256" y="55" text-anchor="middle" font-size="${size}" fill="#405566">${title}</text>
    <text x="256" y="89" text-anchor="middle" font-size="20" fill="#617889">${code} 산업단지 · 안전하고 깨끗한 일터</text>
    <rect x="2" y="118" width="116" height="38" rx="5" fill="#78b2b0"/><text x="60" y="145" text-anchor="middle" font-size="23" fill="#fffaf0">작업중</text>
    <rect x="126" y="118" width="118" height="38" rx="5" fill="#617889"/><text x="185" y="145" text-anchor="middle" font-size="22" fill="#fffaf0">산업 ${code}</text>
    <rect x="252" y="118" width="258" height="38" rx="4" fill="#f0dea0"/>
    <path d="M256 154l22-36m8 36l22-36m8 36l22-36m8 36l22-36" stroke="#56585c" stroke-width="7"/>
    <text x="410" y="145" text-anchor="middle" font-size="18" fill="#405566">보호구 착용</text>
    <rect x="4" y="168" width="244" height="80" rx="7" fill="#405566"/>
    <text x="18" y="190" font-size="15" fill="#b2decd">LINE 01  /  READY</text>
    <path d="M18 231h214M22 223v-20l34 10 32-20 31 14 33-19 35 13 38-11" fill="none" stroke="#b2decd" stroke-width="5"/>
    <rect x="260" y="168" width="108" height="80" rx="7" fill="#78b2b0"/>
    <path d="M285 190h58v36h-58zM292 197h44v21h-44z" fill="none" stroke="#fffaf0" stroke-width="4"/>
    <path d="M302 214l8-10 8 7 10-12" fill="none" stroke="#f0dea0" stroke-width="3"/>
    <rect x="374" y="168" width="134" height="80" rx="7" fill="#f2ead6" stroke="#ce9678" stroke-width="4"/>
    <circle cx="402" cy="207" r="15" fill="#78b2b0"/><path d="M394 208l6 6 11-14" fill="none" stroke="#fffaf0" stroke-width="4"/>
    <text x="462" y="202" text-anchor="middle" font-size="17" fill="#405566">품질검사</text>
    <text x="462" y="224" text-anchor="middle" font-size="14" fill="#617889">PASS · ${code}</text>
    </g></svg>`;
  return drawing(svg, 512, 256);
}

function stamp(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing), [u, v, rw, rh] = REG[key];
  p.uvs = p.uvs.map((n, i) => ((i % 2 ? v + n * rh : u + n * rw)) / 512);
  return p;
}

function rod(a, b, radius = .025, material = M.steel, seg = 8) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d);
  if (len < .001) return;
  const p = cylinder(material, 0, 0, 0, radius, len, { seg, res: .35 });
  transform(p, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2) });
}

function curvedRoof(row, eave, rise) {
  const W = row.w, D = row.d, a = W / 2, thick = .15, steps = 40;
  const P0 = [], N0 = [], U0 = [], I0 = [];
  const top = x => eave + rise * (1 - (x / a) ** 2);
  const slope = x => -2 * rise * x / (a * a);
  const add = (p, n, uv) => { P0.push(...p); N0.push(...n); U0.push(...uv); return P0.length / 3 - 1; };
  const topIds = [], botIds = [];
  for (let i = 0; i <= steps; i++) {
    const x = -a + W * i / steps, y = top(x), dy = slope(x), nl = Math.hypot(dy, 1);
    topIds.push([
      add([x, y, -D / 2], [-dy / nl, 1 / nl, 0], [i / steps, 0]),
      add([x, y, D / 2], [-dy / nl, 1 / nl, 0], [i / steps, 1]),
    ]);
    botIds.push([
      add([x, y - thick, -D / 2], [dy / nl, -1 / nl, 0], [i / steps, 0]),
      add([x, y - thick, D / 2], [dy / nl, -1 / nl, 0], [i / steps, 1]),
    ]);
  }
  for (let i = 0; i < steps; i++) {
    const [a0, a1] = topIds[i], [b0, b1] = topIds[i + 1];
    I0.push(a0, a1, b1, a0, b1, b0);
    const [c0, c1] = botIds[i], [d0, d1] = botIds[i + 1];
    I0.push(c0, d1, c1, c0, d0, d1);
    for (const end of [-1, 1]) {
      const z = end * D / 2, x0 = -a + W * i / steps, x1 = -a + W * (i + 1) / steps;
      const y0 = top(x0), y1 = top(x1), base = P0.length / 3, nz = end;
      const verts = [[x0, y0, z], [x1, y1, z], [x1, y1 - thick, z], [x0, y0 - thick, z]];
      for (const v of verts) add(v, [0, 0, nz], [(v[0] + a) / W, (v[1] - eave) / Math.max(rise, .01)]);
      if (end > 0) I0.push(base, base + 3, base + 2, base, base + 2, base + 1);
      else I0.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
  }
  for (const end of [-1, 1]) {
    const i = end < 0 ? 0 : steps, x = end * a, y = top(x), base = P0.length / 3;
    const verts = [[x, y, -D / 2], [x, y, D / 2], [x, y - thick, D / 2], [x, y - thick, -D / 2]];
    for (const v of verts) add(v, [end, 0, 0], [(v[2] + D / 2) / D, (v[1] - eave) / Math.max(rise, .01)]);
    if (end > 0) I0.push(base, base + 1, base + 2, base, base + 2, base + 3);
    else I0.push(base, base + 3, base + 2, base, base + 2, base + 1);
  }
  allParts().push({ material: M.roof, positions: P0, normals: N0, uvs: U0, indices: I0,
    box: { min: [-a, eave - thick, -D / 2], max: [a, eave + rise, D / 2] } });
}

function steppedRoof(row, wallTop) {
  const W = row.w, D = row.d, count = 3, bay = W / count;
  // Three broad roof plates retain the original descending sawtooth silhouette.
  for (let i = 0; i < count; i++) {
    const top = row.h - i * .18, x = -W / 2 + bay * (i + .5);
    box(M.roof, x, top - .07, 0, bay, .14, D);
    box(M.trim, x, top - .145, row.d / 2 - .06, bay, .045, .10);
    if (i > 0) {
      const lower = row.h - (i - 1) * .18;
      box(M.trim, -W / 2 + bay * i, (lower + top) / 2, 0, .105, lower - top, D);
    }
  }
}

function roofHeight(row, cfg, x) {
  if (cfg.roof === 'steps') {
    const bay = row.w / 3, i = Math.max(0, Math.min(2, Math.floor((x + row.w / 2) / bay)));
    return row.h - i * .18 - .14;
  }
  return row.h - cfg.rise * (x / (row.w / 2)) ** 2 - .15;
}

function rearWindow(row, x, y, topZ) {
  const wallEdge = -row.d / 2;
  const w = .84, h = .62;
  // The wall is left open behind the pane; frame and glass occupy separate planes.
  box(M.glass, x, y, wallEdge + .112, w, h, .025);
  for (const s of [-1, 1]) box(M.frame, x + s * .47, y, wallEdge + .046, .075, h + .16, .08);
  for (const s of [-1, 1]) box(M.frame, x, y + s * .39, wallEdge + .046, w + .08, .075, .08);
  box(M.trim, x, y - .43, wallEdge + .07, w + .20, .085, .14);
  box(M.frame, x, y, wallEdge + .146, .028, h, .025);
  box(M.frame, x, y + .05, wallEdge + .148, w, .025, .025);
  // A shelf and small products remain behind the clean flat glass.
  box(M.wood, x, y - .13, wallEdge + .34, .62, .035, .20);
  for (let i = 0; i < 3; i++) box([M.accent, M.mint, M.blue][i], x - .22 + i * .22, y - .025, wallEdge + .35, .13, .17, .11);
}

function rearWall(row, cfg, wallTop) {
  const W = row.w, D = row.d, z = -D / 2 + .12, thick = .24;
  const xs = cfg.windows.filter(x => Math.abs(x) < W / 2 - .65);
  const wy = Math.min(wallTop - .46, Math.max(1.52, wallTop * .60)), halfH = .37, halfW = .48;
  box(M.wall, 0, (.18 + wy - halfH) / 2, z, W, wy - halfH - .18, thick);
  box(M.wall, 0, (wy + halfH + wallTop) / 2, z, W, wallTop - wy - halfH, thick);
  let left = -W / 2;
  for (const x of xs) {
    const end = x - halfW;
    if (end > left) box(M.wall, (left + end) / 2, wy, z, end - left, halfH * 2, thick);
    left = x + halfW;
  }
  if (left < W / 2) box(M.wall, (left + W / 2) / 2, wy, z, W / 2 - left, halfH * 2, thick);
  for (const x of xs) rearWindow(row, x, wy, z);
  // Pale inner wall return makes the open room readable from the street.
  box(M.lining, 0, .24, -D / 2 + .255, W - .30, .12, .035);
}

function sideWindow(row, side, z, y, wallTop) {
  const x = side * (row.w / 2 - .105), w = .72, h = .57;
  // Small inset service windows, with no facade across the cutaway front.
  box(M.glass, x, y, z, .025, h, w);
  for (const s of [-1, 1]) box(M.frame, x - side * .058, y + s * (h / 2 + .045), z, .07, .07, w + .09);
  for (const s of [-1, 1]) box(M.frame, x - side * .058, y, z + s * (w / 2 + .045), .07, h + .09, .07);
  box(M.trim, x - side * .08, y - h / 2 - .08, z, .16, .07, w + .19);
}

function roomShell(row, cfg, wallTop) {
  const W = row.w, D = row.d;
  box(M.floor, 0, .085, 0, W, .17, D, { uv: 1.8 });
  box(M.lining, 0, .185, 0, W - .22, .025, D - .22);
  // Side walls run to the rear and terminate at the original open front edge.
  for (const side of [-1, 1]) {
    box(M.wall, side * (W / 2 - .105), (.18 + wallTop) / 2, 0, .21, wallTop - .18, D);
    box(M.trim, side * (W / 2 - .11), .31, 0, .21, .12, D - .10);
    box(M.lining, side * (W / 2 - .221), (wallTop + .32) / 2, -.12, .025, wallTop - .64, D - .36);
  }
  rearWall(row, cfg, wallTop);
  // Wall mounted AC condenser and its drain, supported against the back wall.
  const ax = -W / 2 + .88, az = -D / 2 + .42, ay = .96;
  box(M.trim, ax, ay, az, .77, .56, .39);
  box(M.dark, ax, ay, az + .207, .55, .37, .025);
  cylinder(M.steel, ax, ay, az + .226, .145, .035, { axis: 'z', seg: 10, res: .3 });
  for (let i = 0; i < 4; i++) box(M.frame, ax, ay - .13 + i * .085, az + .231, .49, .018, .018);
  for (const x of [ax - .26, ax + .26]) box(M.steel, x, .63, az, .055, .08, .45);
  rod([ax + .37, .68, az + .10], [ax + .42, .22, az + .10], .018, M.trim, 6);
  // Drainpipes are kept on the in-footprint side returns.
  for (const side of [-1, 1]) {
    const x = side * (W / 2 - .055), z = -D / 2 + .36;
    cylinder(M.trim, x, wallTop / 2, z, .033, wallTop - .25, { seg: 8, res: .3 });
    for (const y of [.42, wallTop - .25]) box(M.steel, x - side * .025, y, z, .07, .045, .08);
  }
}

function rooftopVent(row, cfg) {
  let x, base;
  if (cfg.roof === 'steps') {
    x = row.w * .29;
    base = row.h - .36 - .14;
  } else {
    x = row.w * .39;
    base = roofHeight(row, cfg, x);
  }
  const height = Math.min(.20, Math.max(.09, row.h - base - .06));
  const y = base + height / 2 - .018, z = -row.d * .27;
  box(M.steel, x, y, z, .46, height, .37);
  box(M.trim, x, base + height - .045, z, .52, .045, .43);
  for (let i = 0; i < 3; i++) box(M.dark, x, base + .045 + i * .038, z + .192, .33, .012, .014);
}

function entrance(row, cfg, wallTop, code) {
  const x = row.entrance.x, zf = Math.min(row.entrance.z, row.d / 2);
  const z = zf - .17, dw = .94, dh = 2.08;
  // The original front remains a wide cutaway; only the source door portal is filled.
  box(M.frame, x, 1.13, z - .025, 1.12, 2.26, .16);
  box(M.trim, x, 1.12, z + .058, .91, 2.10, .045);
  box(M.dark, x, 1.12, z + .086, .76, 1.91, .025);
  box(M.glass, x - .11, 1.39, z + .107, .48, .89, .024);
  box(M.trim, x + .23, 1.12, z + .12, .22, 1.91, .045);
  box(M.mint, x + .23, 1.12, z + .146, .08, .26, .026);
  box(M.steel, x - .20, .96, z + .137, .075, .035, .045);
  box(M.steel, x, .19, zf - .33, 1.32, .12, .32);
  box(M.trim, x, .265, zf - .22, 1.16, .04, .16);
  // A compact striped canopy and warm entrance lamp attach to the portal.
  box(M.trim, x, 2.34, zf - .26, 1.50, .11, .48);
  for (let i = 0; i < 7; i++) box(i % 2 ? M.frame : M.accent, x - .645 + i * .215, 2.277, zf - .03, .205, .055, .035);
  for (const side of [-1, 1]) rod([x + side * .57, 2.05, zf - .42], [x + side * .57, 2.30, zf - .05], .016, M.steel, 6);
  box(M.steel, x - .62, 2.28, zf - .18, .12, .15, .10);
  box(M.light, x - .62, 2.28, zf - .119, .075, .09, .025);
  stamp('work', x, 1.79, zf - .042, .42, .145, '+z');
  stamp('number', x + .68, 2.03, zf - .045, .40, .145, '+z');
  // Two shallow, contrasting tread bands mark the step without blocking the door.
  box(M.safety, x, .258, zf - .48, 1.18, .018, .025);
  box(M.trim, x, .205, zf - .62, 1.28, .055, .18);
}

function frontSign(row, cfg, code) {
  const w = Math.min(cfg.signW, row.w * .56), x = Math.max(-row.w / 2 + w / 2 + .16,
    Math.min(row.w / 2 - w / 2 - .16, cfg.signX));
  const y = (cfg.roof === 'steps' ? row.h - .82 : row.h - cfg.rise - .54);
  const z = row.d / 2 - .19;
  roundedBox(M.trim, x, y, z - .018, w + .12, .62, .10, .025, { seg: 1, res: .22 });
  box(M.frame, x, y, z + .039, w + .035, .53, .025);
  stamp('main', x, y, z + .054, w - .08, .49, '+z');
  const bottom = y + .30;
  for (const sx of [-1, 1]) {
    const px = x + sx * (w / 2 - .18), roofY = roofHeight(row, cfg, px) - .16;
    if (roofY > bottom + .03) rod([px, bottom, z - .015], [px, roofY, z - .015], .018, M.steel, 6);
  }
}

function plant(x, z) {
  cylinder(M.pot, x, .34, z, .19, .34, { seg: 10, res: .16 });
  cylinder(M.dark, x, .515, z, .145, .025, { seg: 10, res: .16 });
  rod([x, .52, z], [x, .96, z], .018, M.leaf, 6);
  for (const [sx, sz, angle] of [[-.14, 0, -27], [.14, .02, 24], [0, -.11, -8]]) {
    const p = box(M.leaf, x + sx, .76, z + sz, .29, .075, .15);
    transform(p, { rotZ: angle, about: [x + sx, .76, z + sz] });
  }
  box(M.leaf, x, .98, z, .13, .14, .13);
}

function wasteBin(x, z, color) {
  roundedBox(M.mint, x, .43, z, .38, .66, .38, .035, { seg: 1, res: .25 });
  box(M.trim, x, .775, z, .42, .075, .42);
  box(M.dark, x, .78, z + .215, .18, .025, .012);
  box(color, x, .53, z + .201, .23, .20, .012);
  stamp('recycle', x, .53, z + .211, .20, .16, '+z');
}

function bench(x, z) {
  for (const side of [-1, 1]) box(M.steel, x + side * .48, .31, z, .065, .43, .28);
  box(M.wood, x, .54, z, 1.18, .10, .34);
  box(M.wood, x, .83, z - .13, 1.18, .40, .065);
  for (const side of [-1, 1]) box(M.steel, x + side * .51, .82, z - .13, .045, .45, .08);
}

function serviceFurniture(row, cfg) {
  const z = row.d / 2 - .62;
  plant(cfg.plants[0], z);
  plant(cfg.plants[1], z);
  wasteBin(cfg.binX, z - .04, M.accent);
  bench(cfg.benchX, cfg.benchZ);
}

function lightAndRails(row) {
  const y = row.h - .42;
  for (const z of [-row.d * .30, row.d * .12]) {
    box(M.steel, 0, y + .07, z, .72, .055, .22);
    box(M.light, 0, y + .028, z, .60, .035, .17);
    for (const x of [-.25, .25]) rod([x, y + .12, z], [x, y + .18, z], .012, M.steel, 6);
  }
  // A painted lane guides carts from the open front into the work area.
  const markZ = Math.max(-row.d / 2 + .62, row.d / 2 - 1.05);
  box(M.safety, .86, .178, markZ, Math.min(1.5, row.w * .24), .012, .035);
  for (let i = 0; i < 3; i++) box(M.safety, .86 + i * .27, .18, markZ - .14, .12, .012, .035);
}

function cabinet(x, z, height = 1.55, color = M.blue) {
  box(M.steel, x, .28, z, .88, .12, .70);
  box(color, x, .28 + height / 2, z, .76, height, .62);
  box(M.dark, x, 1.29, z + .322, .43, .38, .025);
  stamp('control', x, 1.29, z + .341, .38, .31, '+z');
  box(M.mint, x - .22, .62, z + .333, .055, .25, .024);
  for (let i = 0; i < 3; i++) cylinder([M.red, M.safety, M.leaf][i], x + .12 + i * .12, 1.0, z + .342, .032, .025, { seg: 8, res: .2 });
}

function assemblyAirframe(row) {
  const z = -.52, cx = .28;
  // Two work cradles and roller rails preserve an uncluttered assembly bay.
  for (const x of [-1.55, 1.54]) {
    box(M.steel, x, .47, z, .18, .76, 1.08);
    box(M.trim, x, .89, z, .54, .11, 1.28);
    for (const side of [-1, 1]) cylinder(M.dark, x + side * .14, .24, z + .37, .085, .08, { axis: 'x', seg: 8, res: .2 });
  }
  // A light aircraft fuselage with wing and tail surfaces, mounted low on the jig.
  box(M.frame, cx, 1.18, z, 3.90, .40, .44);
  roundedBox(M.frame, cx + 1.45, 1.18, z, .82, .31, .34, .08, { seg: 1, res: .35 });
  box(M.blue, cx - .12, 1.06, z, 1.05, .045, 2.70);
  box(M.trim, cx - 1.55, 1.12, z, .50, .055, 1.10);
  box(M.frame, cx - 1.68, 1.40, z, .18, .50, .48);
  box(M.accent, cx - 1.38, 1.15, z, .34, .055, 1.07);
  // Inspection ladder, control cabinet, and an assembly bench echo the source props.
  for (const x of [3.20, 4.55]) {
    box(M.steel, x, .55, -.78, .11, .92, .12);
    box(M.steel, x, .55, -.18, .11, .92, .12);
  }
  for (let i = 0; i < 4; i++) box(M.trim, 3.88, .26 + i * .20, -.48, .76, .07, .72);
  box(M.wood, 3.88, 1.10, -.48, 1.55, .12, .88);
  cabinet(-2.65, 1.14, 1.52, M.blue);
  box(M.carton, -1.60, .42, -2.25, .56, .48, .58);
  box(M.safety, -1.60, .67, -2.25, .08, .012, .54);
}

function pumpUnit(x, z, variant = 0) {
  const y = .92 + variant * .02;
  box(M.steel, x, .42, z, 1.20, .14, .58);
  box(M.blue, x - .28, .73, z, .48, .50, .48);
  cylinder(M.accent, x + .18, y, z, .26, .43, { axis: 'z', seg: 12, res: .22 });
  cylinder(M.trim, x + .18, y, z + .24, .19, .07, { axis: 'z', seg: 12, res: .22 });
  cylinder(M.dark, x + .18, y, z + .282, .115, .018, { axis: 'z', seg: 10, res: .22 });
  cylinder(M.steel, x - .30, .75, z - .13, .18, .24, { axis: 'x', seg: 10, res: .22 });
  box(M.safety, x, .515, z, .10, .035, .50);
  rod([x + .18, 1.17, z], [x + .18, 1.48, z], .038, M.steel, 8);
  cylinder(M.light, x + .18, 1.50, z, .13, .045, { seg: 10, res: .2 });
}

function pumpFactory() {
  // Retain the original parts rack while making its stock readable as pump housings.
  const rx = 1.65, rz = -.74;
  for (const s of [-1, 1]) box(M.steel, rx + s * .69, 1.03, rz, .08, 1.82, .44);
  for (const y of [.34, .90, 1.46]) {
    box(M.wood, rx, y, rz, 1.48, .075, .62);
    for (let i = 0; i < 3; i++) {
      const x = rx - .48 + i * .48;
      cylinder(i % 2 ? M.blue : M.accent, x, y + .23, rz, .19, .34, { axis: 'z', seg: 10, res: .22 });
      box(M.steel, x, y + .07, rz, .35, .09, .39);
    }
  }
  box(M.wood, -.20, .59, -.26, 1.55, .12, 1.00);
  pumpUnit(-.58, -.23, 0);
  pumpUnit(.67, -.23, 1);
  cabinet(-1.53, .78, 1.32, M.blue);
  // Two test pipes rise from the bench and return through a short manifold.
  for (const x of [-.62, .68]) {
    rod([x, 1.23, -.08], [x, 1.62, -.08], .045, M.steel, 8);
    rod([x, 1.62, -.08], [x + .23, 1.62, -.08], .045, M.steel, 8);
    cylinder(M.safety, x + .23, 1.62, -.08, .10, .055, { seg: 8, res: .2 });
  }
  box(M.carton, -1.35, .42, -1.75, .48, .47, .52);
}

function machineTool() {
  const x = -.35, z = -.12;
  // The CNC enclosure, bed and tool head sit under the stepped bays.
  box(M.steel, x, .34, z, 2.40, .12, 1.55);
  box(M.blue, x, 1.16, z - .08, 1.82, 1.48, 1.23);
  box(M.trim, x, 1.90, z + .56, 1.50, .16, .11);
  box(M.glass, x - .20, 1.36, z + .555, .88, .68, .025);
  box(M.frame, x - .20, 1.36, z + .578, .96, .76, .035);
  box(M.dark, x + .53, 1.22, z + .575, .28, .42, .028);
  stamp('control', x + .53, 1.22, z + .593, .24, .34, '+z');
  box(M.safety, x, .41, z + .73, 1.86, .055, .05);
  box(M.steel, x, .91, z + .14, 1.13, .13, .62);
  cylinder(M.dark, x + .06, 1.13, z + .37, .19, .55, { axis: 'z', seg: 10, res: .2 });
  cylinder(M.accent, x + .06, 1.13, z + .67, .13, .06, { axis: 'z', seg: 10, res: .2 });
  // A little parts rack preserves the original right-hand shelving and boxes.
  const rx = 2.66, rz = -.65;
  for (const side of [-1, 1]) box(M.steel, rx + side * .48, 1.04, rz, .07, 1.78, .46);
  for (const y of [.37, .94, 1.51]) {
    box(M.wood, rx, y, rz, 1.06, .07, .62);
    for (let i = 0; i < 3; i++) box(i % 2 ? M.carton : M.accent, rx - .32 + i * .32, y + .22, rz, .27, .36, .39);
  }
  // A compact bench vise and stock bars remain clear of the entrance aisle.
  box(M.wood, -2.38, .66, -.16, .94, .12, .72);
  box(M.steel, -2.38, .82, -.16, .24, .20, .22);
  for (let i = 0; i < 3; i++) cylinder(M.steel, -2.62 + i * .23, 1.12, -.16, .045, .62, { axis: 'x', seg: 8, res: .2 });
}

function bladeFactory(row) {
  const rootX = -2.70, length = Math.min(8.25, row.w - 5.10), count = 7;
  const seg = length / count, z = -.15;
  // The blade runs on low roller stands, leaving a clear route from the door.
  for (let i = 0; i < 5; i++) {
    const x = rootX + length * (i + .5) / 5;
    box(M.steel, x, .50, z, .12, .78, .92);
    box(M.trim, x, .91, z, .40, .10, 1.08);
    cylinder(M.dark, x, .24, z - .38, .075, .08, { axis: 'x', seg: 8, res: .2 });
    cylinder(M.dark, x, .24, z + .38, .075, .08, { axis: 'x', seg: 8, res: .2 });
  }
  for (let i = 0; i < count; i++) {
    const t = (i + .5) / count, x = rootX + seg * (i + .5), depth = .98 * (1 - .78 * t) + .13;
    box(i < 2 ? M.frame : M.mint, x, 1.18, z, seg + .025, .25 * (1 - .48 * t), depth);
    if (i < 3) box(M.blue, x, 1.315, z, seg * .68, .025, depth * .88);
  }
  // Original front-left display/control rack and turbine-blade sample boards.
  const x = -3.30, zc = -.80;
  box(M.steel, x, .55, zc, .12, .92, .86);
  box(M.mint, x, 1.22, zc, .88, 1.12, .15);
  box(M.frame, x, 1.22, zc + .09, .72, .84, .025);
  for (const y of [.94, 1.22, 1.50]) box(M.trim, x, y, zc + .115, .62, .035, .025);
  stamp('quality', x, 1.22, zc + .132, .55, .27, '+z');
  cabinet(-4.20, .98, 1.47, M.blue);
  // Two labeled sample sections explain the tapered composite layup.
  for (let i = 0; i < 3; i++) {
    box([M.frame, M.mint, M.accent][i], 4.95, .65 + i * .34, -1.55, .78, .25, .34);
    box(M.steel, 4.95, .79 + i * .34, -1.35, .54, .025, .025);
  }
}

function equipment(row, cfg) {
  if (cfg.machine === 'air') assemblyAirframe(row);
  if (cfg.machine === 'pump') pumpFactory();
  if (cfg.machine === 'cnc') machineTool();
  if (cfg.machine === 'blade') bladeFactory(row);
}

function materialSet(row, cfg) {
  return {
    materials: [
      mat('Factory exterior render', cfg.wall), mat('Warm ivory interior lining', P.ivory),
      mat('Original teal roof silhouette', cfg.roofColor), mat('Roof and portal trim', cfg.trim),
      mat('Cream window and door frames', P.ivory), mat('Clean flat mint glazing', [156, 206, 198]),
      { name: 'Soft concrete floor', texture: 1 }, mat('Powder coated steel', [122, 143, 154]),
      mat('Rubber and dark recesses', [76, 86, 91]), mat('Machine mint enamel', [139, 194, 174]),
      mat('Factory accent enamel', cfg.accent), { name: 'Shared oak work timber', texture: 2 },
      mat('Kraft and packing parts', [205, 170, 121]), mat('Warm work lights', P.ivory),
      { name: 'Korean factory sign and labels', texture: 0 }, mat('Terracotta planter', P.clay),
      mat('Soft foliage', P.sage), mat('Safety yellow', [230, 187, 77]),
      mat('Machine rubber', [92, 99, 100]), mat('Factory blue enamel', cfg.blue), mat('Signal red', [205, 113, 95]),
    ],
    textures: [null, null, null],
  };
}

export default async function make(row) {
  const code = String(row.short ?? row.id).match(/fac-mf-(\d+)/)?.[1];
  const cfg = CONFIG[code];
  if (!cfg) throw new Error(`bld033: unknown model ${row.short ?? row.id}`);
  const W = row.w, D = row.d, H = row.h;
  const rise = cfg.roof === 'steps' ? cfg.rise : cfg.rise;
  const eave = cfg.roof === 'steps' ? H - rise : H - rise;
  const wallTop = cfg.roof === 'steps' ? eave + .02 : eave - .10;

  roomShell(row, cfg, wallTop);
  if (cfg.roof === 'curve') curvedRoof(row, eave, rise);
  else steppedRoof(row, wallTop);
  rooftopVent(row, cfg);
  lightAndRails(row);
  equipment(row, cfg);
  entrance(row, cfg, wallTop, code.slice(-2));
  frontSign(row, cfg, code.slice(-2));
  serviceFurniture(row, cfg);

  const set = materialSet(row, cfg);
  set.textures = [await signAtlas(row, code.slice(-2)),
    await concreteTexture(P.sand, { size: 128, joint: 1.1, seed: 330 }),
    await woodTexture('oak', { size: 128, seed: 331, marks: false })];
  // Soft occlusion preserves the light cream and teal read of the originals.
  set.bake = { strength: .15 };
  return set;
}
