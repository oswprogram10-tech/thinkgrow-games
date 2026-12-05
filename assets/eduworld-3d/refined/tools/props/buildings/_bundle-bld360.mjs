import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => v * k), 1];
const soft = { seg: 1, res: 8 };

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n0 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n0), n = n0.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function hipRoof(M, x, z, w, d, eaveY, ridgeY, ridgeFraction = .5) {
  const hx = w / 2, hz = d / 2, rh = hx * ridgeFraction;
  const front = z + hz, back = z - hz;
  face(M.roof, [[x - hx, eaveY, front], [x + hx, eaveY, front], [x + rh, ridgeY, z], [x - rh, ridgeY, z]]);
  face(M.roof, [[x + hx, eaveY, back], [x - hx, eaveY, back], [x - rh, ridgeY, z], [x + rh, ridgeY, z]]);
  face(M.roof, [[x - hx, eaveY, back], [x - hx, eaveY, front], [x - rh, ridgeY, z]]);
  face(M.roof, [[x + hx, eaveY, front], [x + hx, eaveY, back], [x + rh, ridgeY, z]]);
  // Narrow eave boards make the roof read as a solid, finished slab without altering its silhouette.
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, eaveY - .045, z + s * (hz - .04), w, .09, .08);
    box(M.roofEdge, x + s * (hx - .04), eaveY - .045, z, .08, .09, d - .08);
  }
}

function wallBox(M, x, y, z, w, h, d, mat = M.wall) {
  if (w > .01 && h > .01 && d > .01) box(mat, x, y, z, w, h, d);
}

function frontWall(M, f, top, B) {
  const { bw, front, thick } = f, edge = bw / 2, z = front - thick / 2;
  const openings = [
    { x: -2.2, w: 1.52, bottom: .90, top: 2.08, kind: 'window' },
    { x: 0, w: 1.02, bottom: .14, top: 2.08, kind: 'door' },
    { x: 2.12, w: 1.68, bottom: .90, top: 2.08, kind: 'window' },
  ];
  // A real segmented front shell leaves the original windows and doorway open in the masonry.
  const door = openings[1], low = .90, lintel = 2.08;
  wallBox(M, (-edge + door.x - door.w / 2) / 2, (low + .14) / 2, z,
    edge + door.x - door.w / 2, low - .14, thick);
  wallBox(M, (door.x + door.w / 2 + edge) / 2, (low + .14) / 2, z,
    edge - door.x - door.w / 2, low - .14, thick);
  const slots = openings.map(o => [o.x - o.w / 2, o.x + o.w / 2]).sort((a, b) => a[0] - b[0]);
  let cursor = -edge;
  for (const [left, right] of slots) {
    if (left > cursor) wallBox(M, (cursor + left) / 2, (lintel + low) / 2, z, left - cursor, lintel - low, thick);
    cursor = right;
  }
  if (cursor < edge) wallBox(M, (cursor + edge) / 2, (lintel + low) / 2, z, edge - cursor, lintel - low, thick);
  wallBox(M, 0, (top + lintel) / 2, z, bw, top - lintel, thick);

  // Flat, opaque jade panes match the originals; separated cream frames and display silhouettes add depth.
  for (const [i, o] of openings.entries()) {
    if (o.kind !== 'window') continue;
    const x = o.x, y = (o.bottom + o.top) / 2, w = o.w, h = o.top - o.bottom;
    box(M.glass, x, y, front - .235, w - .13, h - .13, .035);
    for (const s of [-1, 1]) {
      box(M.frame, x + s * (w / 2 - .032), y, front - .195, .064, h + .02, .09);
      box(M.frame, x, y + s * (h / 2 - .032), front - .195, w, .064, .09);
    }
    box(M.frame, x, y, front - .16, .034, h - .12, .025);
    box(M.frame, x, y - .08, front - .16, w - .12, .034, .025);
    box(M.stone, x, o.bottom - .045, front - .245, w + .12, .08, .18);
    // Small art and pottery shapes sit just inside the pane as a street-readable gallery display.
    const displayZ = front - .19;
    box(M.wood, x, o.bottom + .18, displayZ, w - .20, .035, .08);
    if (i === 0) {
      for (let j = 0; j < 3; j++) {
        const px = x + (j - 1) * .35;
        box([M.clay, M.yellow, M.blue][j], px, o.bottom + .49 + (j % 2) * .08, displayZ + .015, .27, .42, .035);
        box(M.paper, px, o.bottom + .63 + (j % 2) * .08, displayZ + .04, .17, .17, .012);
      }
    } else if (B) {
      // The larger variant presents small contemporary sculptures on separate plinths.
      for (let j = 0; j < 3; j++) {
        const px = x + (j - 1) * .42, tint = [M.blue, M.clay, M.green][j];
        box(M.stone, px, o.bottom + .25, displayZ, .31, .12, .16);
        const sculpture = roundedBox(tint, px, o.bottom + .51 + (j === 1 ? .06 : 0), displayZ + .02,
          .20 + (j % 2) * .035, .38 + (j === 1 ? .12 : 0), .14, .045, soft);
        transform(sculpture, { rotY: (j - 1) * 16, about: [px, o.bottom + .51, displayZ + .02] });
        box(M.paper, px, o.bottom + .76, displayZ + .04, .18, .025, .012);
      }
    } else {
      for (let j = 0; j < 3; j++) {
        const px = x + (j - 1) * .37;
        cylinder([M.clay, M.blue, M.yellow][j], px, o.bottom + .43, displayZ + .02, .12, .24, { seg: 8, res: 8 });
        cylinder(M.paper, px, o.bottom + .57, displayZ + .02, .10, .035, { seg: 8, res: 8 });
      }
    }
  }
  return openings[1];
}

function doorAndSign(M, f, opening, B) {
  const x = opening.x, front = f.front, bottom = opening.bottom, h = opening.top - bottom;
  box(M.door, x, bottom + h / 2, front - .19, opening.w - .11, h - .06, .09);
  for (const s of [-1, 1]) box(M.frame, x + s * (opening.w / 2 - .035), bottom + h / 2, front - .195, .07, h + .04, .11);
  box(M.frame, x, opening.top + .015, front - .195, opening.w + .07, .07, .11);
  box(M.glass, x, 1.68, front - .11, .36, .42, .018);
  box(M.doorLine, x, .95, front - .115, .035, 1.43, .018);
  box(M.brass, x + .31, 1.12, front - .075, .028, .18, .028);
  for (const yy of [1.04, 1.20]) cylinder(M.brass, x + .31, yy, front - .075, .024, .012, { axis: 'z', seg: 8, res: 8 });
  box(M.step, x, .07, front + .18, 1.20, .14, .32);
  box(M.step, x, .15, front + .34, 1.05, .08, .18);
  box(M.mat, x, .20, front + .34, .70, .018, .12);

  const signW = B ? 1.84 : 1.64, signH = B ? .55 : .52;
  const signY = B ? 2.83 : 2.90, signZ = front + .066;
  box(M.signBoard, 0, signY, signZ, signW, signH, .12);
  decal(M.sign, 0, signY, signZ + .063, signW - .10, signH - .08, '+z');

  // Small address tile and a warm wall lantern flank the dark, saturated entrance leaf.
  box(M.noticeBoard, -.78, 2.20, front + .035, .55, .22, .07);
  decal(M.notice, -.78, 2.20, front + .073, .49, .16, '+z');
  box(M.lampHousing, .70, 2.12, front + .04, .16, .25, .12);
  box(M.lamp, .70, 2.12, front + .11, .105, .15, .02);
  box(M.lampHousing, .70, 2.265, front + .06, .22, .035, .15);
}

function canopy(M, f, B) {
  const w = B ? 5.05 : 4.60, d = .94, y = B ? 2.39 : 2.42;
  const z = f.front + .04;
  box(M.canopy, 0, y, z, w, .16, d);
  box(M.canopyEdge, 0, y - .025, z + d / 2 - .045, w, .09, .07);
  // Paired steel corbels connect the slab directly back to the masonry.
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - .34);
    box(M.metal, x, y - .16, f.front + .055, .055, .30, .08);
    const brace = box(M.metal, x, y - .18, f.front + .25, .045, .045, .43);
    transform(brace, { rotX: -27, about: [x, y - .18, f.front + .25] });
  }
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .145 * scale, .26 * scale, { seg: 8, res: 8 });
  cylinder(M.potLip, x, .265 * scale, z, .16 * scale, .045 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .291 * scale, z, .132 * scale, .012, { seg: 8, res: 8 });
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, lx = x + Math.cos(a) * .08 * scale, lz = z + Math.sin(a) * .06 * scale;
    box(M.stem, lx, .44 * scale, lz, .018, .27 * scale, .018);
    const leaf = roundedBox(i % 2 ? M.leafLight : M.leaf, lx, .54 * scale, lz,
      .16 * scale, .12 * scale, .10 * scale, .04 * scale, soft);
    transform(leaf, { rotY: i * 47, about: [lx, .54 * scale, lz] });
  }
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .39, .19, z, .05, .36, .26);
    box(M.metal, x + s * .39, .49, z - .10, .035, .32, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .39, z - .09 + i * .09, 1.05, .045, .075);
  box(M.wood, x, .51, z - .10, 1.05, .07, .035);
  box(M.wood, x, .62, z - .10, 1.05, .07, .035);
}

function sideUtilities(M, f, B) {
  const x = f.right + (B ? .05 : .04), y = B ? 2.05 : 1.95, z = -.25;
  for (const s of [-1, 1]) box(M.metal, f.right + .035, y - .22, z + s * .29, .11, .045, .08);
  box(M.ac, x, y, z, B ? .22 : .20, .48, .72);
  const faceX = x + (B ? .10 : .105);
  for (let i = 0; i < 5; i++) box(M.vent, faceX, y - .14 + i * .07, z + .02, .015, .025, .49);
  box(M.vent, faceX, y, z - .19, .02, .27, .035);
  // A slim drainpipe hugs the side wall, with visible elbows and ground shoe.
  const px = f.right + .13, pz = f.back + .55;
  cylinder(M.pipe, px, (f.bodyTop + .12) / 2, pz, .035, f.bodyTop - .12, { seg: 8, res: 8 });
  cylinder(M.pipe, px, .12, pz + .09, .035, .18, { axis: 'z', seg: 8, res: 8 });
  for (const yy of [.55, 1.55, f.bodyTop - .24]) box(M.metal, f.right + .06, yy, pz, .17, .035, .045);
}

function sideWindow(M, f) {
  // One small high side light is restrained, retaining the broad blank masonry planes of the original.
  const x = f.right + .018, z = f.cz + .90, y = 2.35;
  box(M.glass, x, y, z, .035, .46, .72);
  for (const s of [-1, 1]) {
    box(M.frame, x + .03, y + s * .24, z, .08, .055, .79);
    box(M.frame, x + .03, y, z + s * .38, .08, .51, .055);
  }
  box(M.frame, x + .07, y, z, .035, .45, .025);
  box(M.stone, x + .045, y - .27, z, .14, .055, .83);
}

function rearService(M, f) {
  const back = f.back;
  for (const [i, x] of [-1.8, -1.35].entries()) {
    box(i ? M.green : M.blue, x, .28, back + .12, .32, .56, .24);
    box(M.vent, x, .58, back + .12, .35, .04, .27);
    box(M.paper, x, .34, back + .245, .22, .13, .01);
  }
  box(M.noticeBoard, .18, 1.98, back - .025, .52, .20, .045);
  decal(M.notice, .18, 1.98, back - .049, .45, .14, '-z');
}

function artMedallion(M, x, y, z) {
  cylinder(M.brass, x, y, z, .12, .028, { axis: 'z', seg: 12, res: 8 });
  cylinder(M.door, x, y, z + .018, .085, .012, { axis: 'z', seg: 12, res: 8 });
  for (let i = 0; i < 3; i++) {
    const petal = roundedBox(i % 2 ? M.yellow : M.leafLight,
      x + (i - 1) * .035, y + (i === 1 ? .025 : 0), z + .029, .045, .09, .015, .015, soft);
    transform(petal, { rotZ: (i - 1) * 27, about: [x, y, z + .029] });
  }
}

async function make(row) {
  const B = row.short.includes('-b-') || row.name.includes('B ·'), materials = [], M = {};
  const house = row.short.includes('-03-');
  const materialKeys = ['wall', 'upper', 'stone', 'roof', 'roofEdge', 'glass', 'frame', 'canopy', 'canopyEdge',
    'door', 'doorLine', 'hardware', 'step', 'mat', 'brass', 'lamp', 'lampHousing', 'ac', 'vent', 'pipe', 'leaf',
    'leafLight', 'stem', 'pot', 'potLip', 'soil', 'wood', 'metal', 'blue', 'clay', 'yellow', 'paper', 'green',
    'terrace', 'signBoard', 'sign', 'noticeBoard', 'notice'];
  let nextMaterial = 0;
  const add = (name, color, extra = {}) => {
    const index = materials.push({ name, color, ...extra }) - 1;
    M[materialKeys[nextMaterial++]] = index;
    return index;
  };
  add('warm ivory plaster', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('upper room cream', [.96, .89, .73, 1]);
  add('footing stone', [.64, .57, .43, 1]);
  add('deep slate roof', [.12, .18, .20, 1]);
  add('slate eaves', [.105, .16, .18, 1]);
  add('flat jade glass', [.347, .624, .558, 1]);
  add('window cream frames', [.98, .94, .78, 1]);
  add('green entrance canopy', B ? [.29, .40, .17, 1] : [.31, .43, .19, 1]);
  add('canopy front trim', B ? [.36, .47, .21, 1] : [.39, .51, .23, 1]);
  add('dark saturated door', B ? [.075, .17, .27, 1] : [.085, .25, .22, 1]);
  add('door brass lines', [.68, .43, .15, 1]);
  add('dark bronze hardware', [.22, .23, .21, 1]);
  add('stone treads', [.73, .67, .54, 1]);
  add('dark entry mat', [.20, .25, .23, 1]);
  add('soft brass detail', [.74, .52, .22, 1]);
  add('warm lantern', [1, .72, .30, 1]);
  add('lantern housing', [.25, .27, .24, 1]);
  add('wall mounted AC', [.55, .63, .62, 1]);
  add('vent slots', [.22, .29, .29, 1]);
  add('drain pipe', [.35, .46, .42, 1]);
  add('planter green', [.17, .34, .20, 1]);
  add('planter light green', [.31, .52, .25, 1]);
  add('plant stems', [.24, .35, .18, 1]);
  add('ceramic planter', B ? [.50, .26, .18, 1] : [.72, .36, .22, 1]);
  add('planter lip', B ? [.64, .38, .25, 1] : [.82, .48, .27, 1]);
  add('potting soil', [.22, .15, .09, 1]);
  add('warm wood bench', [.48, .29, .16, 1]);
  add('bench metal', [.29, .33, .31, 1]);
  add('blue gallery accent', [.18, .39, .62, 1]);
  add('clay gallery accent', [.70, .31, .19, 1]);
  add('sunny gallery accent', [.88, .65, .22, 1]);
  add('paper display', [.95, .87, .70, 1]);
  add('small greenery', [.19, .39, .24, 1]);
  add('terrace slate', [.16, .21, .22, 1]);
  add('name board backing', B ? [.08, .23, .19, 1] : [.12, .28, .27, 1]);
  add('Korean name board print', [1, 1, 1, 1], { texture: 0 });
  add('wayfinding board stock', [.82, .71, .49, 1]);
  add('wayfinding print', [1, 1, 1, 1], { texture: 1 });

  const bw = row.w - .35, bd = row.d - (B ? .56 : .685), cz = B ? -.23 : -.1675;
  const front = cz + bd / 2, back = cz - bd / 2, bodyTop = B ? 3.15 : 3.28, thick = .18;
  const f = { bw, bd, cz, front, back, bodyTop, thick, right: bw / 2, left: -bw / 2 };

  // A narrow footing, an interior floor, and four continuous walls keep both originals fully enclosed.
  box(M.stone, 0, .08, cz, bw + .10, .16, bd + .08);
  box(M.wall, -bw / 2 + thick / 2, (bodyTop + .16) / 2, cz, thick, bodyTop - .16, bd);
  box(M.wall, bw / 2 - thick / 2, (bodyTop + .16) / 2, cz, thick, bodyTop - .16, bd);
  box(M.wall, 0, (bodyTop + .16) / 2, back + thick / 2, bw - thick, bodyTop - .16, thick);
  box(M.frame, 0, .17, cz, bw - .36, .045, bd - .36);
  const opening = frontWall(M, f, bodyTop, B);

  if (!B) {
    hipRoof(M, 0, 0, row.w, row.d, 3.45, row.h, .54);
    const ventZ = -1.35, roofY = 3.45 + (row.h - 3.45) * (1 - Math.abs(ventZ) / (row.d / 2));
    box(M.ac, 1.36, roofY + .11, ventZ, .42, .22, .42);
    box(M.vent, 1.36, roofY + .235, ventZ, .46, .035, .46);
    for (let i = 0; i < 4; i++) box(M.vent, 1.36, roofY + .05 + i * .035, ventZ + .215, .30, .016, .018);
  } else {
    // B keeps the source's low slate terrace, fine cream coping, and complete hipped rooftop room.
    box(M.terrace, 0, 3.18, 0, row.w, .12, row.d);
    for (const s of [-1, 1]) {
      box(M.upper, s * (row.w / 2 - .05), 3.33, 0, .10, .18, row.d - .10);
      box(M.upper, 0, 3.33, s * (row.d / 2 - .05), row.w - .10, .18, .10);
    }
    const roomW = 4.48, roomD = 2.72, roomZ = -.34, eave = 4.34, roomBase = 3.24;
    box(M.upper, 0, (eave + roomBase) / 2, roomZ, roomW, eave - roomBase, roomD);
    hipRoof(M, 0, roomZ, roomW + .20, roomD + .20, eave, row.h, .50);
    // A framed art-room window and discreet louvres keep the added rooftop box active, not blank.
    const wz = roomZ + roomD / 2 + .01;
    box(M.glass, 0, 3.82, wz, 1.54, .63, .028);
    for (const s of [-1, 1]) {
      box(M.frame, s * .80, 3.82, wz + .035, .06, .72, .08);
      box(M.frame, 0, 3.82 + s * .35, wz + .035, 1.64, .06, .08);
    }
    box(M.frame, 0, 3.82, wz + .07, .035, .63, .025);
    artMedallion(M, 0, 3.83, wz + .09);
    // Low rooftop ventilation box stands behind the room and below its roofline.
    box(M.ac, 3.05, 3.43, -1.72, .58, .38, .50);
    box(M.vent, 3.05, 3.65, -1.72, .62, .04, .54);
    for (let i = 0; i < 4; i++) box(M.vent, 3.05, 3.34 + i * .045, -1.46, .40, .018, .02);
  }

  canopy(M, f, B);
  doorAndSign(M, f, opening, B);
  sideWindow(M, f);
  sideUtilities(M, f, B);
  rearService(M, f);
  plant(M, -3.15, front + .32, B ? 1 : .88);
  if (B) {
    // The larger civic hall gets an accessible bicycle hoop beside its broad entry.
    const x = 3.05, z = front + .34;
    for (const dx of [-.24, .24]) box(M.metal, x + dx, .32, z, .045, .64, .045);
    box(M.metal, x, .62, z, .52, .045, .045);
    box(M.metal, x, .10, z, .72, .10, .32);
    plant(M, 3.56, front + .30, .68);
  } else bench(M, 2.93, front + .29);

  // Poster panels are mounted with a small stand-off so their printed face never shares the wall plane.
  const signSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="160"><rect width="512" height="160" rx="20" fill="#225854"/><rect x="9" y="9" width="494" height="142" rx="15" fill="none" stroke="#e8d9ae" stroke-width="5"/><circle cx="67" cy="80" r="39" fill="#d29b56"/><path d="M44 83q23-38 46 0q-23 36-46 0" fill="#f8edce"/><text x="294" y="76" font-family="WenQuanYi Zen Hei,sans-serif" font-size="42" font-weight="bold" fill="#fff4d9" text-anchor="middle">${house ? '문화의집' : '지역문화원'}</text><text x="294" y="120" font-family="WenQuanYi Zen Hei,sans-serif" font-size="22" fill="#dbe8d1" text-anchor="middle">${house ? '동네 사랑방 · 동아리' : '지역 문화 · 강좌 · 행사'}</text></svg>`;
  const noticeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="90"><rect width="256" height="90" rx="10" fill="#f4e9c9"/><rect x="4" y="4" width="248" height="82" rx="8" fill="none" stroke="#9c7544" stroke-width="4"/><text x="128" y="39" font-family="WenQuanYi Zen Hei,sans-serif" font-size="24" font-weight="bold" fill="#31534a" text-anchor="middle">${house ? '7-5 · 동아리방' : '4-1 · 문화강좌'}</text><text x="128" y="68" font-family="WenQuanYi Zen Hei,sans-serif" font-size="17" fill="#6e5540" text-anchor="middle">오늘도 열려 있습니다</text></svg>`;
  const textures = [await drawing(signSvg, 512, 160), await drawing(noticeSvg, 256, 90)];
  return { materials, textures, bake: { strength: .15 } };
}

export default make;
