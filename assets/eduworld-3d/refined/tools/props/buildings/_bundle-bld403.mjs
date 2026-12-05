import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const soft = { seg: 1, res: .16 };
let atlas;

function face(material, points) {
  const a = points[1].map((v, k) => v - points[0][k]);
  const b = points[2].map((v, k) => v - points[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n) || 1, indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: points.flat(), normals: points.flatMap(() => n.map(v => v / length)),
    uvs: points.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function coords(r) {
  const p = decal(r.mat, r.x, r.y, r.z, r.w, r.h, r.facing || '+z');
  const [x, y, w, h] = r.rect, tw = 512, th = 512;
  p.uvs = [x / tw, (y + h) / th, (x + w) / tw, (y + h) / th,
    (x + w) / tw, y / th, x / tw, y / th];
  return p;
}

async function signAtlas() {
  if (atlas) return atlas;
  const names = ['경사지 단차 주택', '계단식 경사지 주택', '경사지 긴기둥 주택', '절벽 돌출 주택'];
  const subtitles = ['산길을 따라 이어진 집', '높낮이를 살린 우리 집', '나무 기둥 위 산마을', '벼랑 끝 전망 주택'];
  const greens = ['#2f5a4a', '#31585b', '#4a5034', '#46564e'];
  let labels = '';
  for (let i = 0; i < 4; i++) {
    const y = i * 96;
    labels += `<rect x="4" y="${y + 4}" width="504" height="88" rx="8" fill="${greens[i]}" stroke="#e9d7a4" stroke-width="5"/>`;
    labels += `<text x="256" y="${y + 43}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="35" font-weight="bold" fill="#fff4d6">${names[i]}</text>`;
    labels += `<text x="256" y="${y + 73}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#ead8ae">${subtitles[i]}</text>`;
  }
  for (let i = 0; i < 4; i++) {
    const x = i * 128;
    labels += `<rect x="${x + 4}" y="394" width="120" height="112" rx="7" fill="#e9dfc3" stroke="#7c6947" stroke-width="4"/>`;
    labels += `<text x="${x + 64}" y="442" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" font-weight="bold" fill="#294c42">12-${i + 3}</text>`;
    labels += `<text x="${x + 64}" y="476" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#6a563a">우리 동네</text>`;
  }
  atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#f4ecd9"/>${labels}</svg>`, 512, 512);
  return atlas;
}

function gableX(M, cx, cz, w, d, eave, peak, capTop, wall = M.wall) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  // Slate gable-end triangles, as in the original (its gable ends are roof material; main review), and two slopes.
  face(M.roof, [[x0, eave, z0], [x0, eave, z1], [x0, peak, cz]]);
  face(M.roof, [[x1, eave, z1], [x1, eave, z0], [x1, peak, cz]]);
  const slope = (top) => {
    const under = top.map(([x, y, z]) => [x, y - .075, z]);
    face(M.roof, top); face(M.roof, [...under].reverse());
    for (let i = 0; i < top.length; i++) {
      const j = (i + 1) % top.length;
      face(M.roof, [top[i], top[j], under[j], under[i]]);
    }
  };
  slope([[x0, eave, z1], [x1, eave, z1], [x1, peak, cz], [x0, peak, cz]]);
  slope([[x1, eave, z0], [x0, eave, z0], [x0, peak, cz], [x1, peak, cz]]);
  // Narrow slate fascia and a low ridge cap, both kept inside the roof envelope.
  box(M.roofEdge, cx, eave - .035, z0 + .0325, w, .07, .065);
  box(M.roofEdge, cx, eave - .035, z1 - .0325, w, .07, .065);
  cylinder(M.roof, cx, capTop - .06, cz, .06, w - .12, { axis: 'x', seg: 8, res: 8 });
}

function window(M, x, y, z, w, h, angle = 0, scene = 0) {
  local(x, y, z, angle, () => {
    // Flat jade panes sit slightly behind their projecting ivory frames.
    box(M.glass, 0, 0, .022, w - .12, h - .12, .025);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .033), 0, .055, .066, h, .075);
      box(M.trim, 0, s * (h / 2 - .033), .055, w - .12, .066, .075);
    }
    box(M.trim, 0, 0, .095, .034, h - .12, .024);
    box(M.trim, 0, -.045, .097, w - .12, .034, .024);
    box(M.trim, 0, -h / 2 - .045, .045, w + .12, .075, .16);
    // Quiet indoor silhouettes behind the glass keep the panes clean and readable.
    box(M.curtain, -w * .34, .015, .044, .075, h - .19, .012);
    box(M.curtain, w * .34, .015, .044, .075, h - .19, .012);
    box(M.wood, 0, -h * .28, .048, w - .22, .035, .022);
    if (scene % 2 === 0) {
      box(M.book, -.16, -h * .04, .052, .11, .20, .025);
      box(M.pot, .17, -h * .22, .051, .12, .14, .05);
      box(M.leaf, .17, -h * .02, .055, .13, .22, .07);
    } else {
      box(M.lamp, -.14, -.02, .052, .11, .15, .035);
      box(M.book, .06, -.12, .052, .22, .10, .03);
    }
  });
}

function door(M, x, floor, faceZ, width, height, signId, boardY, signOffset = 0) {
  const frame = box(M.trim, x, floor + height / 2, faceZ - .012, width + .15, height + .12, .075);
  box(M.door, x, floor + height / 2, faceZ + .03, width, height, .055);
  for (const s of [-1, 1]) box(M.doorInset, x + s * width * .24, floor + height / 2, faceZ + .062,
    width * .34, height * .68, .018);
  for (const y of [floor + .30, floor + height - .32]) box(M.brass, x + width * .34, y, faceZ + .082, .035, .035, .025);
  box(M.brass, x + width * .36, floor + height * .52, faceZ + .095, .035, .21, .026);
  box(M.stone, x, floor + .055, faceZ + .04, width + .32, .11, .22);
  box(M.dark, x, floor + .119, faceZ + .04, width + .12, .012, .16);
  // Wall-mounted hood with visible brackets, no separate porch or over-sized roof.
  const hoodY = Math.min(boardY - .17, floor + height + .18);
  box(M.awning, x, hoodY, faceZ + .055, width + .34, .085, .20);
  for (const s of [-1, 1]) {
    const brace = box(M.dark, x + s * (width * .42), hoodY - .095, faceZ + .03, .035, .22, .035);
    transform(brace, { rotX: -28, about: [x + s * (width * .42), hoodY - .095, faceZ + .03] });
  }
  // The nameboard has its own backing; the printed face is offset to avoid z-fighting.
  const boardW = Math.min(2.10, Math.max(1.65, width + .75)), boardZ = faceZ + .025 + signOffset;
  box(M.board, x, boardY, boardZ, boardW, .40, .085);
  coords({ mat: M.sign, rect: [0, signId * 96, 512, 96], x, y: boardY, z: boardZ + .046, w: boardW - .08, h: .34 });
  const lightX = x + width * .72;
  box(M.dark, lightX, floor + height - .12, faceZ + .07, .13, .19, .10);
  box(M.lamp, lightX, floor + height - .15, faceZ + .128, .075, .12, .016);
  const plateX = x - width * .72;
  box(M.board, plateX, floor + height - .16, faceZ + .054, .31, .20, .04);
  coords({ mat: M.sign, rect: [signId * 128, 416, 128, 96], x: plateX, y: floor + height - .16, z: faceZ + .078, w: .285, h: .175 });
  return frame;
}

function plant(M, x, z, y = 0, scale = 1) {
  cylinder(M.pot, x, y + .12 * scale, z, .14 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.trim, x, y + .245 * scale, z, .155 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, y + .266 * scale, z, .125 * scale, .012 * scale, { seg: 8, res: 8 });
  for (const [dx, dy, dz, m] of [[-.07, .39, 0, M.leaf], [.06, .45, .025, M.leafLight], [0, .53, -.02, M.leaf]]) {
    const leaf = roundedBox(m, x + dx * scale, y + dy * scale, z + dz * scale,
      .16 * scale, .22 * scale, .13 * scale, .035 * scale, soft);
    transform(leaf, { rotZ: dx < 0 ? -18 : 18, about: [x + dx * scale, y + dy * scale, z + dz * scale] });
  }
}

function bench(M, x, z, y = 0, width = .86) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .34, y + .19, z, .055, .38, .24);
    box(M.dark, x + s * width * .34, y + .48, z - .09, .035, .34, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, y + .39, z - .08 + i * .075, width, .05, .065);
  for (const yy of [.53, .63]) box(M.wood, x, y + yy, z - .09, width, .065, .035);
}

function utilities(M, x, y, backZ, sideX, eave, minY = 0) {
  // Wall-fixed condenser and brackets, deliberately below the eave.
  local(sideX, y, backZ, sideX < 0 ? -90 : 90, () => {
    for (const s of [-1, 1]) box(M.dark, s * .23, -.17, -.015, .035, .045, .11);
    roundedBox(M.ac, 0, 0, .045, .62, .39, .14, .018, soft);
    cylinder(M.dark, -.14, 0, .122, .12, .016, { axis: 'z', seg: 10, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.14, i * .043, .137, .21, .012, .012);
    for (let i = 0; i < 4; i++) box(M.steel, .19, -.12 + i * .07, .12, .17, .014, .012);
  });
  for (const s of [-1, 1]) {
    const px = sideX + s * .06;
    cylinder(M.pipe, px, (minY + eave - .15) / 2, backZ - .025, .024, eave - .15 - minY,
      { seg: 8, res: 8 });
    for (const yy of [Math.max(.30, minY + .2), eave - .28]) box(M.dark, px, yy, backZ, .065, .025, .075);
  }
  const ventY = Math.min(eave - .18, y + .54);
  cylinder(M.steel, sideX, ventY, backZ - .16, .052, .18, { seg: 8, res: 8 });
  cylinder(M.roof, sideX, ventY + .105, backZ - .16, .083, .035, { seg: 8, res: 8 });
}

function materialsFor(kind) {
  const B = kind === 2 || kind === 4;
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => { M[key] = materials.push({ name: `bld403 ${name}`, color, ...extra }) - 1; };
  add('wall', 'warm cream plaster', kind === 2 ? [.96, .875, .69, 1] : [.94, .86, .68, 1]);
  add('wallAlt', 'sunlit sand render', kind === 4 ? [.90, .82, .66, 1] : [.965, .89, .72, 1]);
  add('trim', 'ivory window and door trim', [.98, .93, .80, 1]);
  add('stone', 'warm retaining stone', [.60, .53, .41, 1]);
  add('stoneLite', 'pale stair treads', [.78, .70, .55, 1]);
  add('roof', 'deep charcoal slate', [.12, .175, .20, 1]);
  add('roofEdge', 'slate fascia', [.095, .14, .16, 1]);
  add('glass', 'clean jade window glass', [.347, .624, .558, 1]);
  add('door', 'deep saturated pine door', kind === 4 ? [.09, .20, .29, 1] : [.075, .23, .19, 1]);
  add('doorInset', 'door inset panels', kind === 2 ? [.13, .29, .26, 1] : [.12, .27, .22, 1]);
  add('awning', 'slate green door hood', [.20, .34, .28, 1]);
  add('board', 'painted sign backing', [.22, .36, .29, 1]);
  add('wood', 'honey brown timber', [.60, .36, .18, 1]);
  add('pier', 'dark structural timber piles', [.34, .18, .095, 1]);
  add('rail', 'warm timber handrails', [.55, .33, .17, 1]);
  add('brass', 'aged brass door hardware', [.69, .47, .18, 1]);
  add('dark', 'charcoal fittings', [.12, .15, .15, 1]);
  add('steel', 'painted condenser metal', [.38, .43, .42, 1]);
  add('pipe', 'rainwater downpipes', [.29, .37, .34, 1]);
  add('ac', 'cream air conditioner', [.82, .83, .77, 1]);
  add('lamp', 'warm porch lamp', [1, .77, .38, 1]);
  add('curtain', 'linen curtains', [.91, .79, .61, 1]);
  add('book', 'books and house details', [.43, .25, .15, 1]);
  add('pot', 'terracotta planters', [.62, .29, .18, 1]);
  add('soil', 'planter soil', [.20, .14, .09, 1]);
  add('leaf', 'deep garden green', [.23, .43, .20, 1]);
  add('leafLight', 'fresh garden green', [.39, .59, .27, 1]);
  add('bin', 'recycling bin', [.22, .39, .36, 1]);
  add('sign', 'shared Korean house signs', [1, 1, 1, 1], { texture: 0 });
  return { materials, M };
}

function gableHouse(M, row, small = false) {
  const edge = row.d / 2;
  const cx = small ? -.82 : .82;
  const zc = small ? -.015 : -.08;
  const bw = small ? 1.83 : 1.70;
  const bd = small ? 3.16 : 3.10;
  const base = small ? .20 : .75;
  const wallTop = small ? 2.10 : 2.65;
  const eave = small ? 1.99 : 2.55;
  const peak = small ? 3.00 : 3.55;
  const cap = small ? 3.0683 : row.h;
  const rf = zc + row.d / 2, rb = zc - row.d / 2;
  box(M.stone, cx, base / 2, zc, bw + .16, base, bd + .14);
  box(small ? M.wallAlt : M.wall, cx, (base + wallTop) / 2, zc, bw, wallTop - base, bd);
  gableX(M, cx, 0, row.w * .56 + .01, row.d, eave, peak, cap, small ? M.wallAlt : M.wall);
  // Clear foundation courses expose the original stepped ground levels.
  box(M.stoneLite, cx, base + .07, zc + bd / 2 - .025, bw + .10, .12, .10);
  if (!small) {
    window(M, cx + .42, 1.58, zc + bd / 2 + .006, .65, .88, 0, 2);
    window(M, cx + bw / 2 + .006, 1.55, zc + .58, .68, .83, 90, 1);
  } else {
    window(M, cx - .68, 1.05, zc + bd / 2 + .005, .54, .76, 0, 0);
    window(M, cx - bw / 2 - .006, 1.06, zc + .40, .60, .78, -90, 1);
  }
  for (const x of [cx - bw * .31, cx + bw * .31]) {
    if (Math.abs(x - (small ? row.entrance.x : Infinity)) > .50) {
      window(M, x, base + .94, zc - bd / 2 - .006, .60, .73, 180, x < 0 ? 0 : 1);
    }
  }
  return { cx, zc, z: zc, bw, w: bw, bd, d: bd, base, y0: base, wallTop, top: wallTop, eave,
    front: zc + bd / 2, back: zc - bd / 2, edge };
}

function tieredHouse(row, kind, M) {
  const isLarge = kind === 2;
  const edge = row.d / 2;
  const modules = isLarge
    ? [
      { cx: -1.65, w: 1.85, y0: .20, top: 2.10, eave: 1.99, peak: 3.00, cap: 3.0683, z: .14, h: 3.50, alt: true },
      { cx: 0, w: 1.75, y0: .75, top: 2.65, eave: 2.55, peak: 3.55, cap: 3.6183, z: -.01, h: 3.50 },
      { cx: 1.65, w: 1.85, y0: 1.30, top: 3.20, eave: 3.10, peak: 4.10, cap: row.h, z: -.16, h: 3.50, alt: true },
    ]
    : [
      { cx: -.82, w: 1.83, y0: .20, top: 2.10, eave: 1.99, peak: 3.00, cap: 3.0683, z: -.015, h: 3.16, alt: true },
      { cx: .82, w: 1.70, y0: .75, top: 2.65, eave: 2.55, peak: 3.55, cap: row.h, z: -.08, h: 3.10 },
    ];
  const data = [];
  for (let i = 0; i < modules.length; i++) {
    const f = modules[i], wall = f.alt ? M.wallAlt : M.wall;
    box(M.stone, f.cx, f.y0 / 2, f.z, f.w, f.y0, f.h - .16);
    box(wall, f.cx, (f.y0 + f.top) / 2, f.z, f.w - .06, f.top - f.y0, f.h - .28);
    gableX(M, f.cx, 0, f.w + .25, row.d, f.eave, f.peak, f.cap, wall);
    box(M.stoneLite, f.cx, f.y0 + .065, f.z + (f.h - .28) / 2, f.w + .04, .11, .10);
    const front = f.z + (f.h - .28) / 2;
    if (i !== 0 || !isLarge) window(M, f.cx + (i === 1 ? .31 : -.37), f.y0 + .99, front + .006, .58, .75, 0, i);
    if (i === 1 || i === 2) window(M, f.cx + f.w / 2 - .006, f.y0 + 1.0, f.z + .36, .62, .78, 90, i + 1);
    if (i === 0) window(M, f.cx - f.w / 2 + .006, f.y0 + .96, f.z + .28, .58, .73, -90, i);
    data.push({ ...f, front, back: f.z - (f.h - .28) / 2 });
  }
  return { modules: data, edge };
}

function houseDetails(M, row, kind, signId, data) {
  const e = row.entrance, edge = row.d / 2;
  const module = data.modules ? data.modules[0] : data;
  const frameY = module.y0 ?? module.base;
  const faceZ = Math.min(module.front, edge - .12);
  const y = frameY + .13;
  const boardY = Math.min(frameY + 1.88, (module.eave || 2.2) - .11);
  const entryFace = faceZ + .04;
  const signOffset = Math.max(0, edge - .005 - (entryFace + .025 + .0425));
  door(M, e.x, y, entryFace, .68, Math.min(1.46, (module.top || module.wallTop) - y - .14), signId, boardY, signOffset);
  const lowerStepZ = Math.min(entryFace + .18, edge - .09);
  box(M.stoneLite, e.x, .265, lowerStepZ, .96, .13, .18);
  // Address plaque, flowerpots, a compact bench, and labelled recycling bins.
  const side = e.x < 0 ? 1 : -1;
  const fx = Math.max(-row.w / 2 + .22, Math.min(row.w / 2 - .22, e.x + side * .75));
  plant(M, Math.max(-edge + .23, Math.min(edge - .23, fx + .40)), edge - .32, 0, .80);
  if (row.w > 4) bench(M, fx + side * .45, edge - .40, 0, .80);
  for (let i = 0; i < 2; i++) {
    const bx = Math.min(row.w / 2 - .20, Math.max(-row.w / 2 + .20, row.w / 2 - .38 - i * .34));
    const bz = Math.min(edge - .22, faceZ + .29);
    roundedBox(i ? M.bin : M.awning, bx, .20, bz, .24, .40, .24, .018, soft);
    box(M.dark, bx, .414, bz, .26, .028, .25);
    box(M.trim, bx, .23, bz + .124, .09, .055, .012);
  }
  if (data.modules) {
    for (const [i, f] of data.modules.entries()) {
      utilities(M, f.cx, Math.max(f.y0 + .67, f.top - .45), f.z, f.cx + f.w / 2 - .04, f.eave, f.y0);
      if (i > 0) window(M, f.cx - .35, f.y0 + 1.03, f.front + .006, .52, .72, 0, i + 1);
    }
  } else {
    utilities(M, module.cx, frameY + .75, module.zc, module.cx + module.bw / 2 - .04, module.eave, frameY);
    for (const x of [module.cx - module.bw * .25, module.cx + module.bw * .25]) {
      window(M, x, frameY + 1.02, module.front + .006, .55, .74, 0, x < 0 ? 1 : 2);
    }
  }
}

function beam(M, a, b, thickness, material = M.rail) {
  const dy = b[1] - a[1], dz = b[2] - a[2], len = Math.hypot(dy, dz);
  const p = box(material, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2,
    thickness, len, thickness);
  transform(p, { rotX: Math.atan2(dz, dy) * 180 / Math.PI,
    about: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] });
}

function raisedStiltHouse(M, row) {
  const cx = 0, cz = -1.49, bw = 4.30, bd = 3.30, floor = 2.10, front = .16, back = -3.14;
  // The original rear retaining shelf and its four open timber piles remain distinct.
  box(M.stone, 0, .70, -2.93, 4.40, 1.40, .65);
  for (const x of [-1.76, 1.76]) for (const z of [-2.80, -.21]) {
    box(M.pier, x, 1.05, z, .18, 2.00, .18);
    box(M.stone, x, .08, z, .27, .16, .26);
  }
  for (const s of [-1, 1]) {
    beam(M, [s * 1.72, .18, -2.75], [s * .48, 1.96, 1.00], .10, M.pier);
  }
  box(M.stone, cx, floor - .07, (back + front) / 2, bw + .12, .14, front - back + .06);
  box(M.wall, cx, (floor + 3.90) / 2, cz, bw, 1.80, bd);
  gableX(M, 0, cz, row.w, 3.7855, 3.80, 4.75, row.h, M.wall);

  // Original front deck, its honey timber rim, and the open balustrade.
  box(M.wood, 0, 2.04, .61, 3.82, .14, .90);
  for (let i = 0; i < 14; i++) box(M.wood, -1.80 + i * .27, 2.116, .61, .255, .018, .86);
  for (const s of [-1, 1]) {
    const x = s * 1.78;
    for (const z of [.23, 1.00]) box(M.rail, x, 2.43, z, .065, .70, .065);
    box(M.rail, x, 2.78, .61, .07, .07, .88);
    for (let i = 0; i < 5; i++) box(M.rail, x, 2.43, .29 + i * .16, .038, .62, .038);
  }
  // Broad central stair ascends to the deck, with separate treads and continuous handrails.
  const steps = 12, zBottom = row.d / 2 - .11, zTop = 1.03, yTop = 1.98;
  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1), yTopStep = .19 + t * (yTop - .19), z = zBottom - t * (zBottom - zTop);
    const rise = (yTop - .19) / steps, run = (zBottom - zTop) / steps;
    box(M.stoneLite, 0, yTopStep - rise / 2, z - run / 2, 1.00, rise, run + .035);
    box(M.trim, 0, yTopStep - .005, z - run / 2 + .01, .94, .012, .035);
  }
  box(M.stone, 0, .04, row.d / 2 - .05, 1.02, .08, .10);
  for (const s of [-1, 1]) {
    beam(M, [s * .57, 2.02, zTop + .03], [s * .57, .22, zBottom - .08], .075, M.rail);
    beam(M, [s * .73, .12, zBottom - .10], [s * .73, 1.98, zTop + .08], .075, M.pier);
    for (const t of [.18, .42, .66, .90]) {
      const y = 2.02 + (.22 - 2.02) * t, z = zTop + (zBottom - zTop) * t;
      box(M.rail, s * .57, y - .04, z, .045, .48, .045);
    }
  }
  // Facade door sits at the head of the original stair run; the catalog marker is its foot.
  for (const x of [-1.22, 1.22]) window(M, x, 3.10, front + .008, .79, .91, 0, x < 0 ? 1 : 2);
  for (const z of [-2.40, -.62]) {
    for (const s of [-1, 1]) window(M, s * (bw / 2 + .006), 3.08, z, .76, .83, s * 90, z > -1 ? 1 : 2);
  }
  for (const x of [-1.30, 1.30]) window(M, x, 3.02, back - .006, .68, .76, 180, 1);
  door(M, 0, floor + .07, front + .04, .82, 1.58, 2, 3.79, .18);
  box(M.stoneLite, 0, floor + .035, front + .25, 1.00, .07, .34);
  // Timber veranda bench and planters sit clear of the stairs.
  bench(M, 1.24, .54, 2.13, .88);
  plant(M, -1.48, .62, 2.12, .72);
  plant(M, 1.62, .71, 2.12, .62);
  // Back-side utility box, gutters and low roof air vents remain attached to the house.
  utilities(M, 0, 3.00, -1.40, 2.08, 3.75, 2.10);
  return { front, back, floor };
}

function cliffHouse(M, row) {
  const left = { cx: -1.25, cz: -.28, w: 2.35, d: 3.10, base: .18, top: 3.18, eave: 3.08, peak: 4.18 };
  const wing = { cx: 1.0, cz: .32, w: 2.70, d: 3.00, base: 1.25, top: 3.05 };
  // Solid uphill two-storey core and the broad cantilevered side room are both retained.
  box(M.stone, left.cx, left.base / 2, left.cz, left.w + .14, left.base, left.d + .14);
  box(M.wall, left.cx, (left.base + left.top) / 2, left.cz, left.w, left.top - left.base, left.d);
  gableX(M, left.cx, left.cz, 2.70, 3.585, left.eave, left.peak, row.h, M.wall);
  box(M.stone, wing.cx, wing.base / 2, wing.cz, wing.w + .12, wing.base, wing.d + .10);
  box(M.wallAlt, wing.cx, (wing.base + wing.top) / 2, wing.cz, wing.w, wing.top - wing.base, wing.d);
  // Cantilever underside is open below its projecting volume; only source-like support piers are added.
  for (const x of [.25, 2.20]) for (const z of [-.92, 1.56]) {
    if (x < .40 && z > 1.40) continue;
    box(M.pier, x, .62, z, .15, 1.24, .15);
  }
  const rz = .2975, roofD = 3.55, roofY = 3.115;
  box(M.roofEdge, wing.cx, roofY, rz, wing.w + .50, .13, roofD);
  // Thin pale parapet rims follow the original right-hand terrace outline.
  for (const s of [-1, 1]) box(M.trim, wing.cx + s * (wing.w / 2 + .22), 3.245, rz, .055, .13, roofD);
  for (const s of [-1, 1]) box(M.trim, wing.cx, 3.245, rz + s * (roofD / 2 - .0275), wing.w + .50, .13, .055);

  // Front and side windows remain in their two original storey bands.
  for (const x of [-1.90, -.62]) {
    window(M, x, 1.17, left.cz + left.d / 2 + .006, .57, .78, 0, x < -1 ? 1 : 2);
    window(M, x, 2.66, left.cz + left.d / 2 + .006, .57, .78, 0, x < -1 ? 2 : 1);
  }
  for (const z of [-1.12, .52]) {
    for (const s of [-1, 1]) {
      window(M, s < 0 ? left.cx - left.w / 2 - .006 : wing.cx + wing.w / 2 + .006,
        1.20, z, .58, .76, s * 90, z > 0 ? 1 : 2);
      window(M, s < 0 ? left.cx - left.w / 2 - .006 : wing.cx + wing.w / 2 + .006,
        2.63, z, .55, .74, s * 90, z > 0 ? 2 : 1);
    }
  }
  for (const x of [-1.88, -.66]) window(M, x, 1.12, left.cz - left.d / 2 - .006, .55, .74, 180, 1);
  for (const x of [.26, 1.72]) window(M, x, 1.24, wing.cz + wing.d / 2 + .006, .55, .74, 0, 2);
  window(M, .60, 2.67, wing.cz + wing.d / 2 + .006, .60, .72, 0, 1);
  const doorFace = row.entrance.z - .09;
  door(M, row.entrance.x, .24, doorFace, .74, 1.46, 3, 1.96);
  box(M.stoneLite, row.entrance.x, .06, doorFace + .25, .92, .12, .20);
  box(M.stoneLite, row.entrance.x, .18, doorFace + .13, 1.00, .12, .20);
  // Drain run, condenser, roof tank, wall light, plants and seat keep the narrow cliff lot lived in.
  utilities(M, 1.05, 2.04, wing.cz - wing.d / 2, wing.cx + wing.w / 2 - .06, 2.92, 1.25);
  box(M.stone, 1.65, 3.31, -.68, .74, .19, .62);
  box(M.ac, 1.65, 3.48, -.68, .64, .16, .50);
  box(M.roof, 1.65, 3.57, -.68, .72, .035, .58);
  bench(M, .63, row.d / 2 - .52, 1.26, .83);
  plant(M, 2.20, row.d / 2 - .45, 1.25, .66);
  plant(M, -.10, row.d / 2 - .42, 0, .78);
  return { left, wing };
}

function boundsCheck(row, kind) {
  const parts = allParts().filter(p => !p.decal);
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    if (parts.some(p => !p.box || !Number.isFinite(p.box.min[k]) || !Number.isFinite(p.box.max[k]))) {
      throw new Error(`bld403-${kind} non-finite geometry on axis ${k}`);
    }
    const low = Math.min(...parts.map(p => p.box.min[k])), high = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(low - lo[k]) > .002 || Math.abs(high - hi[k]) > .002) {
      throw new Error(`bld403-${kind} axis ${k} bounds ${low.toFixed(4)}..${high.toFixed(4)} expected ${lo[k]}..${hi[k]}`);
    }
  }
  const count = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (count > 10000) throw new Error(`bld403-${kind} position budget ${count}`);
}

export default async function make(row, kind) {
  const { materials, M } = materialsFor(kind);
  const textures = [await signAtlas()];
  if (kind === 1) {
    const f = gableHouse(M, row, true), g = gableHouse(M, row, false);
    const data = { modules: [
      { ...f, y0: f.base, top: f.wallTop, back: f.back, front: f.front },
      { ...g, y0: g.base, top: g.wallTop, back: g.back, front: g.front },
    ] };
    houseDetails(M, row, kind, 0, data);
  } else if (kind === 2) {
    const data = tieredHouse(row, kind, M);
    houseDetails(M, row, kind, 1, data);
  } else if (kind === 3) {
    raisedStiltHouse(M, row);
  } else {
    cliffHouse(M, row);
  }
  boundsCheck(row, kind);
  return { materials, textures, bake: { strength: .15 } };
}
