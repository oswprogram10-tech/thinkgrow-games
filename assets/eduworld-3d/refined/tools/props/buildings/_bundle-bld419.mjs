import { box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const shortIds = [
  'bld-res-urban-senior-care-001-v1',
  'bld-res-urban-senior-care-002-v1',
  'bld-res-urban-senior-care-003-v1',
];

let art;
function bundleTextures() {
  art ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="240">
      ${[
        ['늘봄 돌봄주거', '함께 사는 시니어 하우스', '#285c50'],
        ['안심 중정주거', '안전한 뜰 · 돌봄 공동부', '#3e654b'],
        ['온기 생활주거', '가까운 돌봄 · 짧은 동선', '#315c68'],
      ].map(([title, subtitle, color], i) => `<g transform="translate(0 ${i * 80})">
        <rect width="512" height="80" rx="6" fill="${color}"/>
        <rect x="4" y="4" width="504" height="72" rx="4" fill="none" stroke="#ead6a3" stroke-width="3"/>
        <path d="M24 39 L48 18 L72 39 V63 H29 V39 M39 63 V45 H56 V63" fill="none" stroke="#fff2cf" stroke-width="5" stroke-linejoin="round"/>
        <text x="296" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="38" fill="#fff5dc">${title}</text>
        <text x="296" y="66" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#e5dfc5">${subtitle}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="192">
      ${[
        ['늘봄 12-1', '돌봄 주거'],
        ['안심 12-2', '중정 공동부'],
        ['온기 12-3', '생활 주거'],
        ['안심 호출', '직원 연결'],
      ].map(([a, b], i) => `<g transform="translate(0 ${i * 48})">
        <rect x="3" y="3" width="250" height="42" rx="5" fill="#f6e9c9" stroke="#315c50" stroke-width="3"/>
        <text x="128" y="23" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" font-weight="bold" fill="#294e48">${a}</text>
        <text x="128" y="40" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#58645a">${b}</text>
      </g>`).join('')}
    </svg>`, 256, 192),
  ]);
  return art;
}

const rgb = (c, k = 1) => [...c.map(v => v * k), 1];
const soft = { seg: 1, res: 8 };

function local(x, y, z, angle, build) {
  const start = allParts().length;
  build();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function printed(mat, index, x, y, z, w, h, textureW, textureH, rowH, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), v = index * rowH;
  p.uvs = [0, (v + rowH) / textureH, textureW / textureW, (v + rowH) / textureH,
    1, v / textureH, 0, v / textureH];
  return p;
}

function materialsFor(kind) {
  const colors = [
    { wall: [.94, .86, .68, 1], trim: [.98, .92, .77, 1], accent: [.37, .55, .42, 1], door: [.055, .17, .21, 1], canopy: [.20, .36, .36, 1] },
    { wall: [.92, .85, .67, 1], trim: [.98, .91, .75, 1], accent: [.39, .55, .39, 1], door: [.06, .18, .19, 1], canopy: [.30, .40, .23, 1] },
    { wall: [.93, .84, .68, 1], trim: [.99, .91, .76, 1], accent: [.35, .51, .49, 1], door: [.07, .14, .25, 1], canopy: [.23, .37, .41, 1] },
  ][kind];
  const list = [], M = {};
  const add = (name, color, extra = {}) => { M[name] = list.push({ name, color, ...extra }) - 1; };
  add('warm plaster', colors.wall);
  add('sunlit trim', colors.trim);
  add('sage accent', colors.accent);
  add('deep entrance door', colors.door);
  add('covered entry', colors.canopy);
  add('smooth blue slate', [.13, .19, .22, 1]);
  add('jade window glass', [.34, .64, .57, 1]);
  add('window ivory', [.99, .94, .79, 1]);
  add('foundation stone', [.57, .51, .39, 1]);
  add('warm brass', [.68, .44, .15, 1]);
  add('dark metal', [.19, .23, .23, 1]);
  add('light metal', [.43, .49, .47, 1]);
  add('lamp glow', [.99, .78, .33, 1]);
  add('planter clay', kind === 1 ? [.58, .31, .21, 1] : [.63, .36, .26, 1]);
  add('leaf green', [.20, .40, .20, 1]);
  add('leaf light', [.34, .54, .25, 1]);
  add('interior linen', [.87, .79, .62, 1]);
  add('interior blue', [.36, .56, .63, 1]);
  add('sign artwork', [1, 1, 1, 1], { texture: 0 });
  add('address artwork', [1, 1, 1, 1], { texture: 1 });
  return { M, list };
}

function addWindow(M, x, y, z, w, h, angle = 0, plantBox = false) {
  local(x, y, z, angle, () => {
    // Clean jade panes with shallow curtains and a sill; each frame lies forward of its glass.
    box(M.glass, 0, 0, .035, w - .14, h - .14, .024);
    box(M.interior, -w * .27, 0, .054, .11, h - .20, .012);
    box(M.interior, w * .27, 0, .054, .11, h - .20, .012);
    for (const side of [-1, 1]) box(M.frame, side * (w / 2 - .032), 0, .075, .064, h, .075);
    for (const side of [-1, 1]) box(M.frame, 0, side * (h / 2 - .032), .075, w, .064, .075);
    box(M.frame, 0, 0, .096, .032, h - .12, .025);
    box(M.frame, 0, 0, .096, w - .12, .032, .025);
    box(M.trim, 0, -h / 2 - .045, .09, w + .12, .075, .17);
    if (plantBox) {
      box(M.accent, 0, -h / 2 - .13, .18, w * .72, .11, .22);
      box(M.leaf, -w * .2, -h / 2 - .07, .18, .07, .16, .08);
      box(M.leafLight, w * .14, -h / 2 - .07, .18, .08, .18, .08);
    }
  });
}

function facadeWindowRows(M, row, floorCount, floorTop, opts = {}) {
  const { front = [], back = [], sides = [] } = opts;
  const frontZ = row.d / 2 - .09, backZ = -row.d / 2 + .09;
  const sideX = row.w / 2 - .09;
  for (let floor = 0; floor < floorCount; floor++) {
    const y = .14 + (floorTop - .14) * (floor + .5) / floorCount;
    const wh = Math.min(.83, (floorTop - .14) / floorCount * .51);
    for (const x of front[floor] || []) addWindow(M, x, y, frontZ, .76, wh, 0, floor === 0 && Math.abs(x) > row.w * .34);
    for (const x of back[floor] || []) addWindow(M, x, y, backZ, .76, wh, 180);
    for (const z of sides[floor] || []) {
      addWindow(M, sideX, y, z, .72, wh, 90);
      addWindow(M, -sideX, y, z, .72, wh, -90);
    }
  }
}

function doorFrame(M, row, doorZ, { width = .94, height = 2.08, x = row.entrance.x } = {}) {
  const top = .14 + height, faceZ = doorZ;
  box(M.door, x, .14 + height / 2, faceZ, width, height, .065);
  for (const s of [-1, 1]) box(M.trim, x + s * (width / 2 + .045), .14 + height / 2, faceZ - .015, .09, height + .08, .16);
  box(M.trim, x, top + .045, faceZ - .015, width + .18, .09, .16);
  // A small clean glazed transom and dark lower leaf keep the door legible at street distance.
  box(M.glass, x, .14 + height * .73, faceZ + .039, width * .55, .35, .012);
  box(M.frame, x, .14 + height * .73, faceZ + .049, .035, .35, .015);
  box(M.brass, x + width * .29, .14 + height * .47, faceZ + .051, .025, .16, .02);
  box(M.brass, x + width * .29, .14 + height * .47, faceZ + .067, .075, .024, .025);
  box(M.stone, x, .085, faceZ - .04, width + .18, .17, .35);
  box(M.trim, x, .19, faceZ - .12, width + .1, .09, .28);
  // Low handrail extensions make the original threshold usable for residents.
  for (const s of [-1, 1]) {
    const hx = x + s * (width / 2 + .22);
    box(M.metal, hx, .40, faceZ - .24, .035, .42, .035);
    box(M.metal, hx, .61, faceZ - .24, .035, .035, .42);
  }
}

function smallCanopy(M, x, y, z, w, d, posts = true) {
  box(M.canopy, x, y, z, w, .14, d);
  if (posts) for (const side of [-1, 1]) {
    const px = x + side * (w / 2 - .12);
    box(M.frame, px, y / 2, z + d * .28, .085, y - .12, .085);
    box(M.brass, px, .19, z + d * .28, .19, .06, .19);
    box(M.frame, px, y - .12, z + d * .28, .15, .07, .15);
  }
}

function signboard(M, kind, x, y, z, w, h, backing = true) {
  if (backing) box(M.accent, x, y, z - .018, w + .1, h + .09, .08);
  printed(M.sign, kind, x, y, z + .032, w, h, 512, 256, 80);
}

function plaque(M, kind, x, y, z, w = .48, h = .20, facing = '+z') {
  printed(M.labels, kind, x, y, z, w, h, 256, 192, 48, facing);
}

function bench(M, x, z, width = 1.0, facing = 0) {
  local(x, .19, z, facing, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * width * .34, .03, 0, .055, .36, .28);
      box(M.metal, s * width * .34, .29, -.11, .035, .44, .035);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .23, -.10 + i * .095, width, .045, .075);
    for (let i = 0; i < 2; i++) box(M.wood, 0, .39 + i * .11, -.115, width, .07, .035);
  });
}

function potPlant(M, x, z, s = 1) {
  cylinder(M.pot, x, .12 * s, z, .14 * s, .24 * s, { seg: 8, res: 8 });
  cylinder(M.trim, x, .24 * s, z, .15 * s, .035 * s, { seg: 8, res: 8 });
  box(M.wood, x, .37 * s, z, .025, .25 * s, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    box(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .055 * s, .48 * s + (i % 2) * .05, z + Math.sin(a) * .05 * s,
      .12 * s, .22 * s, .105 * s);
  }
}

function bins(M, x, z) {
  for (let i = 0; i < 2; i++) {
    const xx = x + i * .34;
    box(i ? M.accent : M.door, xx, .29, z, .28, .55, .30);
    box(M.metal, xx, .58, z, .31, .045, .33);
    box(M.trim, xx, .36, z + .154, .20, .13, .012);
  }
}

function bicycleRack(M, x, z) {
  // Two compact inverted-U hoops beside the entrance, built from low metal rails.
  for (const dx of [-.26, .26]) {
    box(M.metal, x + dx, .30, z, .035, .50, .035);
    box(M.metal, x + dx, .54, z, .035, .035, .26);
    box(M.metal, x + dx, .30, z - .11, .035, .50, .035);
  }
  box(M.metal, x, .08, z, .62, .06, .08);
}

function airConditioner(M, row, floorY) {
  const x = row.w / 2 - .20, z = -row.d * .10;
  for (const dz of [-.27, .27]) box(M.metal, x - .13, floorY - .25, z + dz, .25, .045, .05);
  box(M.trim, x - .17, floorY, z, .34, .48, .64);
  cylinder(M.dark, x + .008, floorY, z, .16, .018, { axis: 'x', seg: 10, res: 8 });
  cylinder(M.lightMetal, x + .02, floorY, z, .055, .02, { axis: 'x', seg: 8, res: 8 });
  for (let i = -2; i <= 2; i++) box(M.metal, x + .022, floorY + i * .045, z + .22, .025, .014, .22);
}

function drainpipe(M, row, x, z, height) {
  cylinder(M.accent, x, height / 2 + .12, z, .035, height - .16, { seg: 8, res: .5 });
  for (const y of [.45, height / 2, height - .30]) box(M.metal, x, y, z, .11, .035, .065);
  box(M.accent, x, height - .16, z + .12, .035, .04, .24);
}

function rooftopVent(M, row, kind) {
  const y = row.h - .19, x = row.w * .27, z = -row.d * .19;
  // Low, wide air unit and short capped vent stay below the existing parapet top.
  box(M.trim, x, y + .06, z, .90, .12, .60);
  box(M.darkMetal, x, y + .13, z + .30, .70, .035, .045);
  for (let i = 0; i < 3; i++) box(M.metal, x - .25 + i * .25, y + .06, z + .326, .035, .09, .02);
  cylinder(M.accent, -row.w * .28, y + .12, -row.d * .24, .11, .24, { seg: 8, res: 8 });
  cylinder(M.slate, -row.w * .28, y + .25, -row.d * .24, .15, .035, { seg: 8, res: 8 });
}

function roofSlabAndParapet(M, row) {
  const y = row.h - .17;
  box(M.slate, 0, y, 0, row.w - .20, .14, row.d - .20);
  for (const s of [-1, 1]) {
    box(M.trim, s * (row.w / 2 - .055), row.h - .075, 0, .11, .15, row.d);
    box(M.trim, 0, row.h - .075, s * (row.d / 2 - .055), row.w, .15, .11);
  }
}

function exactBounds(row) {
  const boxes = allParts().filter(p => !p.decal).map(p => p.box);
  const lo = [0, 1, 2].map(k => Math.min(...boxes.map(b => b.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...boxes.map(b => b.max[k])));
  const expectedLo = [-row.w / 2, 0, -row.d / 2], expectedHi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(lo[k] - expectedLo[k]) > 1e-5 || Math.abs(hi[k] - expectedHi[k]) > 1e-5) {
      throw Error(`${row.short} exact bounds axis ${k}: ${lo[k]}..${hi[k]}, expected ${expectedLo[k]}..${expectedHi[k]}`);
    }
  }
}

function closedShell(M, row, topY, doorWidth = 1.02, doorHeight = 2.20) {
  const w = row.w, d = row.d, wall = .18, bottom = .14, centerY = (bottom + topY) / 2, height = topY - bottom;
  box(M.stone, 0, .08, 0, w - .16, .16, d - .16);
  box(M.wall, -w / 2 + wall / 2, centerY, 0, wall, height, d - .24);
  box(M.wall, w / 2 - wall / 2, centerY, 0, wall, height, d - .24);
  box(M.wall, 0, centerY, -d / 2 + wall / 2, w - .24, height, wall);
  const front = d / 2 - wall / 2, sideW = (w - doorWidth) / 2;
  box(M.wall, -doorWidth / 2 - sideW / 2, centerY, front, sideW, height, wall);
  box(M.wall, doorWidth / 2 + sideW / 2, centerY, front, sideW, height, wall);
  const lintelY = bottom + doorHeight + (topY - bottom - doorHeight) / 2;
  box(M.wall, 0, lintelY, front, doorWidth, topY - bottom - doorHeight, wall);
}

function entryBlockA(M, row, kind) {
  const x = row.entrance.x, doorZ = row.entrance.z;
  const blockW = 2.22, blockDepth = .66, blockFront = row.d / 2 - .015, blockBack = blockFront - blockDepth;
  const yTop = row.h - .20, y0 = .14, doorW = .98, doorH = 2.08;
  // The taller central entrance projection remains distinct from the two-storey wings.
  for (const s of [-1, 1]) {
    box(M.wall, x + s * (blockW / 2 - .09), (y0 + yTop) / 2, (blockFront + blockBack) / 2,
      .18, yTop - y0, blockDepth);
    const width = (blockW - doorW) / 2;
    box(M.wall, x + s * (doorW / 2 + width / 2), (y0 + doorH) / 2, blockFront,
      width, doorH - y0, .18);
  }
  box(M.wall, x, (doorH + yTop) / 2, blockFront, doorW, yTop - doorH, .18);
  const canopyZ = row.d / 2 - .30;
  smallCanopy(M, x, 2.30, canopyZ, 1.55, .48, true);
  doorFrame(M, row, doorZ, { width: doorW, height: doorH, x });
  signboard(M, kind, x, 3.16, blockFront - .015, 1.83, .39);
  plaque(M, kind, x - .77, 1.66, blockFront + .012, .40, .16);
  box(M.darkMetal, x + .76, 1.91, blockFront - .01, .13, .20, .10);
  box(M.lamp, x + .76, 1.91, blockFront + .045, .08, .13, .012);
  box(M.trim, x + .76, 2.03, blockFront + .02, .19, .035, .13);
  rooftopVent(M, row, kind);
}

function makeFirst(M, row, kind) {
  const topY = row.h - .22;
  closedShell(M, row, topY, 1.05, 2.18);
  entryBlockA(M, row, kind);
  const front = [
    [-3.05, -1.84, 1.84, 3.05],
    [-2.86, 2.86],
  ];
  const back = [[-2.65, 0, 2.65], [-2.65, 0, 2.65]];
  const side = [[-2.12, 0, 2.12], [-2.12, 0, 2.12]];
  facadeWindowRows(M, row, 2, topY, { front, back, sides: side });
  const sideX = row.w / 2 - .09;
  airConditioner(M, row, 2.12);
  drainpipe(M, row, -sideX, -row.d / 2 + .27, topY - .15);
  bench(M, -3.0, row.d / 2 - .64, .95);
  potPlant(M, -3.72, row.d / 2 - .52, .82);
  bins(M, 3.12, row.d / 2 - .67);
  bicycleRack(M, 2.20, row.d / 2 - .73);
}

function archFrame(M, centerX, baseY, faceZ, radius = .78) {
  const spring = baseY + 1.42, depth = .16, count = 7;
  box(M.trim, centerX - radius - .08, (baseY + spring) / 2, faceZ, .16, spring - baseY, depth);
  box(M.trim, centerX + radius + .08, (baseY + spring) / 2, faceZ, .16, spring - baseY, depth);
  for (let i = 0; i < count; i++) {
    const a = Math.PI - (i + .5) * Math.PI / count;
    const x = centerX + radius * Math.cos(a), y = spring + radius * Math.sin(a);
    const tangent = Math.atan2(Math.cos(a), -Math.sin(a)) * 180 / Math.PI;
    const voussoir = box(i % 2 ? M.frame : M.trim, x, y, faceZ, .27, .19, depth);
    transform(voussoir, { rotZ: tangent, about: [x, y, faceZ] });
  }
  // The entry leaf opens along the passage wall to leave the sheltered courtyard visible.
  const leaf = box(M.door, centerX - .31, baseY + .84, faceZ - .15, .62, 1.48, .055);
  transform(leaf, { rotY: -72, about: [centerX, baseY + .84, faceZ - .15] });
  box(M.brass, centerX - .47, baseY + .83, faceZ - .15, .025, .13, .025);
}

function courtyardShell(M, row) {
  const bottom = .14, wall = .18, topY = row.h - .30, wallH = topY - bottom;
  const front = row.d / 2 - wall / 2, back = -row.d / 2 + wall / 2;
  const innerW = 3.35, innerD = 2.75, courtFront = innerD / 2, courtBack = -innerD / 2;
  const floorLine = 2.10, doorW = 1.56;
  box(M.stone, 0, .08, 0, row.w - .16, .16, row.d - .16);
  // Enclosed outer envelope, with a real central passage through the front wall.
  box(M.wall, -row.w / 2 + wall / 2, (bottom + topY) / 2, 0, wall, wallH, row.d - .24);
  box(M.wall, row.w / 2 - wall / 2, (bottom + topY) / 2, 0, wall, wallH, row.d - .24);
  box(M.wall, 0, (bottom + topY) / 2, back, row.w - .24, wallH, wall);
  const wing = (row.w - doorW) / 2;
  box(M.wall, -doorW / 2 - wing / 2, (bottom + floorLine) / 2, front, wing, floorLine - bottom, wall);
  box(M.wall, doorW / 2 + wing / 2, (bottom + floorLine) / 2, front, wing, floorLine - bottom, wall);
  box(M.wall, 0, (floorLine + topY) / 2, front, row.w - .24, topY - floorLine, wall);
  // A second, inward-facing boundary makes the central garden a genuine open-to-sky court.
  const ix = innerW / 2, innerFront = courtFront, innerBack = courtBack;
  box(M.wall, -ix - wall / 2, (bottom + topY) / 2, 0, wall, wallH, innerD);
  box(M.wall, ix + wall / 2, (bottom + topY) / 2, 0, wall, wallH, innerD);
  box(M.wall, 0, (bottom + topY) / 2, innerBack - wall / 2, innerW, wallH, wall);
  box(M.wall, -doorW / 2 - (innerW - doorW) / 4, (bottom + floorLine) / 2, innerFront, (innerW - doorW) / 2, floorLine - bottom, wall);
  box(M.wall, doorW / 2 + (innerW - doorW) / 4, (bottom + floorLine) / 2, innerFront, (innerW - doorW) / 2, floorLine - bottom, wall);
  box(M.wall, 0, (floorLine + topY) / 2, innerFront, innerW, topY - floorLine, wall);
  box(M.stone, 0, .18, 0, innerW - .08, .045, innerD - .08);
  // Four low roof wings preserve a continuous flat roof around the original open courtyard.
  const roofY = row.h - .17, stripZ = (row.d - innerD) / 2;
  box(M.slate, 0, roofY, (row.d / 2 + innerFront) / 2, row.w - .2, .14, stripZ);
  box(M.slate, 0, roofY, (-row.d / 2 + innerBack) / 2, row.w - .2, .14, stripZ);
  const sideW = (row.w - innerW) / 2;
  for (const s of [-1, 1]) box(M.slate, s * (innerW / 2 + sideW / 2), roofY, 0, sideW, .14, innerD);
  // Outer and inner parapets leave the center open; their tops meet the catalog height.
  for (const s of [-1, 1]) {
    box(M.trim, s * (row.w / 2 - .055), row.h - .075, 0, .11, .15, row.d);
    box(M.trim, 0, row.h - .075, s * (row.d / 2 - .055), row.w, .15, .11);
    box(M.trim, s * (innerW / 2), row.h - .075, 0, .09, .15, innerD);
    box(M.trim, 0, row.h - .075, s * (innerD / 2), innerW, .15, .09);
  }
  const outerFace = row.d / 2 - .09;
  archFrame(M, 0, .15, outerFace + .025, .78);
  const innerFace = innerFront + .09;
  // A matching inner arch is a portal, not a wall across the courtyard path.
  archFrame(M, 0, .15, innerFace, .78);
  // Roofed entry-free passage remains open; its glazed door leafs are folded to the side.
  return { topY, innerW, innerD, innerFront, innerBack, outerFace };
}

function makeSecond(M, row, kind) {
  const f = courtyardShell(M, row), floorTop = f.topY;
  const sideX = row.w / 2 - .09;
  const front = [
    [-3.05, -1.95, 1.95, 3.05],
    [-3.05, -1.95, 1.95, 3.05],
  ];
  const back = [[-3.0, -1.0, 1.0, 3.0], [-3.0, -1.0, 1.0, 3.0]];
  const sides = [[-1.85, 1.85], [-1.85, 1.85]];
  facadeWindowRows(M, row, 2, floorTop, { front, back, sides });
  for (const s of [-1, 1]) {
    addWindow(M, s * (f.innerW / 2 + .09), 2.78, -.20, .70, .72, s > 0 ? 90 : -90);
  }
  addWindow(M, -0.92, 2.78, f.innerD / 2 + .09, .68, .72, 0);
  addWindow(M, 0.92, 2.78, f.innerD / 2 + .09, .68, .72, 0);
  signboard(M, kind, 0, 2.72, f.outerFace + .02, 2.08, .39);
  plaque(M, kind, -1.29, 1.57, f.outerFace + .015, .47, .18);
  box(M.darkMetal, 1.25, 1.95, f.outerFace + .015, .14, .21, .10);
  box(M.lamp, 1.25, 1.95, f.outerFace + .072, .08, .14, .012);
  rooftopVent(M, row, kind);
  airConditioner(M, row, 2.08);
  drainpipe(M, row, -sideX, -row.d / 2 + .25, floorTop - .12);
  bench(M, -2.35, row.d / 2 - .59, 1.0);
  potPlant(M, 3.47, row.d / 2 - .45, .78);
  bins(M, 2.72, row.d / 2 - .54);
  bicycleRack(M, -3.28, row.d / 2 - .72);
  // Courtyard furniture and a small clipped garden preserve the open centre.
  bench(M, -1.03, .32, .94);
  potPlant(M, 1.05, -.42, .83);
  box(M.trim, 0, .27, -1.05, .98, .18, .42);
  box(M.leaf, 0, .43, -1.05, .82, .18, .30);
}

function makeThird(M, row, kind) {
  const topY = row.h - .22, doorW = 1.02, doorH = 2.18;
  closedShell(M, row, topY, doorW, doorH);
  const front = [
    [-2.55, 2.55],
    [-2.76, -1.38, 0, 1.38, 2.76],
    [-2.76, -1.38, 0, 1.38, 2.76],
  ];
  const back = [
    [-2.36, 0, 2.36],
    [-2.45, -0.82, .82, 2.45],
    [-2.45, -0.82, .82, 2.45],
  ];
  const sides = [
    [-1.93, 1.93],
    [-2.05, 0, 2.05],
    [-2.05, 0, 2.05],
  ];
  facadeWindowRows(M, row, 3, topY, { front, back, sides });
  const doorZ = row.entrance.z, canopyZ = row.d / 2 - .40;
  doorFrame(M, row, doorZ, { width: doorW, height: doorH });
  smallCanopy(M, -.28, 2.25, canopyZ, 3.52, .66, true);
  signboard(M, kind, -.28, 2.25, row.d / 2 - .055, 2.72, .34, false);
  plaque(M, kind, .82, 1.70, row.d / 2 - .04, .43, .17);
  box(M.darkMetal, .79, 1.99, row.d / 2 - .06, .13, .19, .09);
  box(M.lamp, .79, 1.99, row.d / 2 - .009, .08, .12, .012);
  airConditioner(M, row, 2.54);
  drainpipe(M, row, -row.w / 2 + .20, -row.d / 2 + .28, topY - .10);
  roofSlabAndParapet(M, row);
  rooftopVent(M, row, kind);
  bench(M, 2.68, row.d / 2 - .58, .94);
  potPlant(M, -3.13, row.d / 2 - .50, .82);
  bins(M, 2.35, row.d / 2 - .94);
  bicycleRack(M, -2.30, row.d / 2 - .66);
}

export default async function make(row) {
  const kind = shortIds.indexOf(row.short);
  if (kind < 0) throw Error(`Unexpected building in bld419 bundle: ${row.short}`);
  const { M, list } = materialsFor(kind);
  if (kind === 0) makeFirst(M, row, kind);
  else if (kind === 1) makeSecond(M, row, kind);
  else makeThird(M, row, kind);
  exactBounds(row);
  return { materials: list, textures: await bundleTextures(), bake: { strength: .15 } };
}
