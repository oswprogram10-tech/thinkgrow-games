import { box, roundedBox, cylinder, decal, transform, allParts, svgTexture } from '../../kit.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };
let sharedTextures;

function colourHex(c) { return `#${c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')}`; }

async function bundleTextures() {
  if (sharedTextures) return sharedTextures;
  const signs = [
    { title: '벼룩시장', sub: '운영동 · 나눔 장터', bg: '#315f4a', trim: '#d5bd78' },
    { title: '벼룩시장', sub: '주말 나눔 장터', bg: '#264d3d', trim: '#e7c78a' },
    { title: '벼룩시장', sub: '확장 운영동', bg: '#8b4932', trim: '#f0cf91' },
    { title: '벼룩시장', sub: '동네 벼룩 장터', bg: '#703a31', trim: '#f0d39a' },
    { title: '수공예', sub: '판매시장동 · 손끝 공방', bg: '#285f58', trim: '#dfc47f' },
    { title: '수공예', sub: '생활 공예 · 판매관', bg: '#204b49', trim: '#e9cc90' },
    { title: '수공예', sub: '확장 판매시장동', bg: '#714643', trim: '#f1d49a' },
    { title: '수공예', sub: '동네 공예 장터', bg: '#583b4a', trim: '#f0cb92' },
  ];
  const signCells = signs.map((s, i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 128;
    return `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="250" height="122" rx="12" fill="${s.bg}"/><rect x="9" y="9" width="238" height="110" rx="8" fill="none" stroke="${s.trim}" stroke-width="4"/><text x="128" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="46" fill="#fff4d8">${s.title}</text><text x="128" y="99" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#f3ddb0">${s.sub}</text></g>`;
  }).join('');
  const labelText = ['영업중', '12-3', '시장 안내', '수공예'];
  const labelCells = labelText.map((t, i) => {
    const x = (i % 2) * 128, y = Math.floor(i / 2) * 64;
    return `<g transform="translate(${x} ${y})"><rect x="2" y="2" width="124" height="60" rx="7" fill="#f5edcf"/><rect x="5" y="5" width="118" height="54" rx="5" fill="none" stroke="#a66b36" stroke-width="2"/><text x="64" y="42" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${t.length > 4 ? 20 : 26}" fill="#394d42">${t}</text></g>`;
  }).join('');
  sharedTextures = Promise.all([
    svgTexture(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${signCells}</svg>`, 512, 512),
    svgTexture(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">${labelCells}</svg>`, 256, 128),
  ]);
  return sharedTextures;
}

function polygon(material, vertices, axis = 1, sign = 1) {
  let points = vertices.map(p => [...p]);
  const cross = (a, b, c) => {
    const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
    return [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  };
  if (cross(points[0], points[1], points[2])[axis] * sign < 0) points.reverse();
  const n0 = cross(points[0], points[1], points[2]), nlen = Math.hypot(...n0) || 1, normal = n0.map(v => v / nlen);
  const axisMax = normal.map(Math.abs).indexOf(Math.max(...normal.map(Math.abs)));
  const uvAxes = axisMax === 1 ? [0, 2] : axisMax === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = {
    material, positions: points.flat(), normals: points.flatMap(() => normal),
    uvs: points.flatMap(p => [p[uvAxes[0]], p[uvAxes[1]]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) },
  };
  allParts().push(part);
  return part;
}

function atlas(mat, x, y, z, w, h, facing, cell, signSheet = false) {
  const p = decal(mat, x, y, z, w, h, facing);
  const cols = signSheet ? 2 : 2, cellW = signSheet ? 256 : 128, cellH = signSheet ? 128 : 64;
  const sheetW = signSheet ? 512 : 256, sheetH = signSheet ? 512 : 128;
  const u = (cell % cols) * cellW, v = Math.floor(cell / cols) * cellH;
  p.uvs = [u / sheetW, (v + cellH) / sheetH, (u + cellW) / sheetW, (v + cellH) / sheetH,
    (u + cellW) / sheetW, v / sheetH, u / sheetW, v / sheetH];
  return p;
}

function form(row, B) {
  const A = !B;
  const bw = A ? row.w - .20 : row.w - .12;
  const bd = A ? row.d - 1.42 : row.d - 1.74;
  const cx = B ? -.06 : -.025;
  const cz = B ? -.75 : -.635;
  const front = cz + bd / 2, back = cz - bd / 2;
  return {
    A, B, row, cx, cz, bw, bd, left: cx - bw / 2, right: cx + bw / 2, front, back,
    eave: B ? 3.98 : 3.53,
    canopyCx: B ? -1.68 : 0,
    canopyW: B ? 6.48 : 4.69,
    canopyD: B ? 1.90 : 1.35,
    windowXs: B ? [-3.5, 1.2] : [-1.31, 1.27],
    windowW: B ? 1.50 : 1.12,
  };
}

function archY(f, x) {
  const t = Math.min(1, Math.abs(x) / (f.row.w / 2));
  return f.eave + (f.row.h - f.eave) * Math.pow(1 - t, 1.42);
}

function curvedRoof(M, f) {
  const x0 = -f.row.w / 2, x1 = f.row.w / 2, z0 = -f.row.d / 2, z1 = f.front + .07;
  const cuts = 32;
  for (let i = 0; i < cuts; i++) {
    const xa = x0 + (x1 - x0) * i / cuts, xb = x0 + (x1 - x0) * (i + 1) / cuts;
    const ya = archY(f, xa), yb = archY(f, xb);
    polygon(M.roof, [[xa, ya, z0], [xb, yb, z0], [xb, yb, z1], [xa, ya, z1]], 1, 1);
    // A narrow rolled edge gives the original arched shell a clean, solid-looking eave.
    const capH = .075, capY = (ya + yb) / 2 - capH / 2;
    box(M.roofEdge, (xa + xb) / 2, capY, z0 + .035, xb - xa, capH, .04);
    box(M.roofEdge, (xa + xb) / 2, capY, z1 - .035, xb - xa, capH, .04);
    const bottom = f.eave, z = z1 + .004;
    polygon(M.wall, [[xa, bottom, z], [xb, bottom, z], [xb, yb, z], [xa, ya, z]], 2, 1);
    polygon(M.wall, [[xb, bottom, z0], [xa, bottom, z0], [xa, ya, z0], [xb, yb, z0]], 2, -1);
  }
}

function gableRoof(M, f) {
  const row = f.row, zBack = -row.d / 2, zFront = f.front + .12, zRidge = f.cz;
  const xL = -row.w / 2, xR = row.w / 2, e = f.eave, h = row.h;
  polygon(M.roof, [[xL, e, zBack], [xR, e, zBack], [xR, h, zRidge], [xL, h, zRidge]], 1, 1);
  polygon(M.roof, [[xL, e, zFront], [xL, h, zRidge], [xR, h, zRidge], [xR, e, zFront]], 1, 1);
  polygon(M.wall, [[xL, e, zBack], [xL, e, zFront], [xL, h, zRidge]], 0, -1);
  polygon(M.wall, [[xR, e, zFront], [xR, e, zBack], [xR, h, zRidge]], 0, 1);
  // The modest ridge cap and eave fascia preserve the B gable while keeping all bounds exact.
  box(M.roofEdge, 0, h - .045, zRidge, row.w - .02, .09, .08);
  box(M.roofEdge, 0, e - .045, zBack + .05, row.w - .02, .09, .10);
  box(M.roofEdge, 0, e - .045, zFront - .05, row.w - .02, .09, .10);
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function shopWindow(M, f, x, y, width, height, facing, displayIndex, sideAt = 0) {
  const side = facing === '+x';
  const faceZ = side ? .0 : f.front + .77;
  const z = side ? sideAt : faceZ;
  local(x, y, z, side ? 90 : 0, () => {
    const paneZ = side ? .107 : .027;
    box(M.glass, 0, 0, paneZ, width - .13, height - .13, .018);
    for (const s of [-1, 1]) {
      box(M.trim, s * (width / 2 - .0325), 0, .066, .065, height, .075);
      box(M.trim, 0, s * (height / 2 - .0325), .066, width - .13, .065, .075);
    }
    box(M.trim, 0, 0, .078, .035, height - .13, .026);
    box(M.trim, 0, -.035, .078, width - .13, .035, .026);
    box(M.sill, 0, -height / 2 - .018, .083, width + .10, .075, .18);
    // Flat glass remains clean; the shop display stays behind the front-facing panes.
    const shelfY = -height * .23;
    if (!side) box(M.wood, 0, shelfY, .050, width - .16, .035, .13);
    if (!side && f.kind === 0) {
      const shades = [M.peach, M.sage, M.butter, M.clay, M.mint];
      for (let i = 0; i < 5; i++) {
        const gx = (i - 2) * (width - .25) / 5;
        box(shades[(i + displayIndex) % shades.length], gx, shelfY + .15 + (i % 2) * .04, .072,
          Math.min(.19, width * .14), .24 + (i % 2) * .06, .055);
        box(M.cream, gx, shelfY + .27 + (i % 2) * .04, .104, .10, .025, .012);
      }
      for (let i = 0; i < 3; i++) box(i % 2 ? M.wood : M.clay, (i - 1) * width * .25, .31, .07, .23, .22, .12);
    } else if (!side) {
      for (let i = 0; i < 4; i++) {
        const gx = (i - 1.5) * (width - .22) / 4;
        box([M.sky, M.blush, M.lilac, M.butter][(i + displayIndex) % 4], gx, shelfY + .15, .074, .18, .25, .07);
        box(M.cream, gx, shelfY + .28, .112, .12, .018, .012);
      }
      for (let i = 0; i < 3; i++) {
        cylinder([M.clay, M.lilac, M.sky][(i + displayIndex) % 3], (i - 1) * .27, .30, .08,
          .095, .22, { seg: 8, res: 8 });
        cylinder(M.brass, (i - 1) * .27, .425, .08, .065, .03, { seg: 8, res: 8 });
      }
    }
  });
}

function entry(M, f, row) {
  const x = row.entrance.x;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('C19 entrance must face +z');
  const z = f.front + .05, casingZ = z + .025;
  // The catalog marker sits beyond the veranda; the original door is recessed in the facade under that canopy.
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .48, .96, casingZ, .08, 1.74, .12);
    box(M.wall, x + s * .48, .94, f.front + .42, .075, 1.62, .74);
  }
  box(M.trim, x, 1.84, casingZ, 1.04, .10, .13);
  box(M.door, x, .95, z + .055, .86, 1.54, .075);
  for (const s of [-1, 1]) box(M.glass, x + s * .20, 1.38, z + .099, .19, .43, .018);
  box(M.dark, x + .30, .94, z + .104, .026, .20, .018);
  box(M.brass, x + .30, 1.04, z + .116, .034, .025, .03);
  box(M.stone, x, .055, f.front + .29, 1.08, .11, .48);
  box(M.trim, x, .135, f.front + .40, .96, .07, .22);
  box(M.dark, x, .174, f.front + .40, .68, .008, .16);
  // Warm lamp and the small operating-hours plate touch the storefront return.
  box(M.trim, x + .62, 1.72, f.front + .08, .17, .24, .10);
  box(M.lamp, x + .62, 1.72, f.front + .138, .105, .14, .018);
  box(M.signBase, x + .62, 1.96, f.front + .79, .35, .19, .055);
  atlas(M.labels, x + .62, 1.96, f.front + .822, .31, .15, '+z', 0, false);
  box(M.signBase, x - .83, 1.97, f.front + .085, .37, .20, .045);
  atlas(M.labels, x - .83, 1.97, f.front + .111, .33, .16, '+z', 1, false);
}

function frontSigns(M, f, kind, B) {
  const cells = kind * 4 + (B ? 2 : 0);
  if (B) {
    // B retains the original split landmark: a small upper wall plaque and a larger lower entry sign.
    const upperX = -3.34, upperY = 4.26, upperZ = f.front + .055;
    box(M.signBase, upperX, upperY, upperZ, .82, .40, .065);
    atlas(M.sign, upperX, upperY, upperZ + .039, .74, .32, '+z', cells, true);
    const x = -.18, y = 2.83, z = f.front + .91, w = 1.90, h = .64;
    box(M.signBase, x, y, z, w, h, .095);
    atlas(M.sign, x, y, z + .052, w - .08, h - .08, '+z', cells + 1, true);
    for (const s of [-1, 1]) box(M.post, x + s * .78, 2.49, f.front + .48, .055, .05, .87);
  } else {
    // Two compact original-style boards sit together above the doorway rather than over the display windows.
    const centers = [-.62, .20], heights = [2.77, 3.02], z = f.front + .91;
    for (let i = 0; i < 2; i++) {
      const x = centers[i], y = heights[i], w = 1.30, h = .48;
      box(M.signBase, x, y, z, w, h, .095);
      atlas(M.sign, x, y, z + .052, w - .08, h - .08, '+z', cells + i, true);
      for (const s of [-1, 1]) box(M.post, x + s * .54, 2.48, f.front + .48, .045, .045, .87);
    }
  }
}

function canopy(M, f) {
  const B = f.B, frontEdge = f.front + (B ? 1.17 : .90), rearEdge = f.front - (B ? .73 : .45);
  const depth = frontEdge - rearEdge, z = (frontEdge + rearEdge) / 2, y = 2.345;
  box(M.canopy, f.canopyCx, y, z, f.canopyW, .14, depth);
  // Cream stitch marks sit on the leading valance; the canopy itself stays a solid olive slab.
  const stripeCount = Math.floor(f.canopyW / .42);
  for (let i = 0; i < stripeCount; i += 2) {
    const x = f.canopyCx - f.canopyW / 2 + (i + .5) * f.canopyW / stripeCount;
    box(M.trim, x, y - .008, frontEdge - .012, f.canopyW / stripeCount * .44, .072, .015);
  }
  const postXs = B ? [-3.80, 3.58] : [-3.50, 3.48];
  for (const px of postXs) {
    const pz = frontEdge - .10;
    box(M.post, px, 1.15, pz, .105, 2.30, .105);
    box(M.brass, px, .055, pz, .14, .11, .14);
  }
  // The small right-hand return is present in both originals and reaches the same street-side footprint edge.
  const sideStart = f.front + (B ? .88 : .70), edge = f.row.d / 2;
  const wingDepth = edge - sideStart;
  const wingX = f.right - .63;
  box(M.canopy, wingX, y - .035, (sideStart + edge) / 2, 1.22, .13, wingDepth);
  box(M.post, f.right - .18, 1.12, edge - .12, .10, 2.24, .10);
  box(M.brass, f.right - .18, .055, edge - .12, .13, .11, .13);
  // A narrow painted fascia frames the whole front slab without thickening or changing its outline.
  box(M.canopyEdge, f.canopyCx, y - .11, frontEdge - .015, f.canopyW, .075, .045);
}

function plant(M, x, z, s = 1) {
  cylinder(M.pot, x, .13 * s, z, .14 * s, .26 * s, { seg: 8, res: 8 });
  cylinder(M.brass, x, .265 * s, z, .15 * s, .035 * s, { seg: 8, res: 8 });
  cylinder(M.dark, x, .286 * s, z, .12 * s, .01, { seg: 8, res: 8 });
  box(M.wood, x, .40 * s, z, .026, .25 * s, .026);
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, y = (.43 + (i % 2) * .09) * s;
    roundedBox(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .08 * s, y,
      z + Math.sin(a) * .055 * s, .19 * s, .17 * s, .13 * s, .035 * s, soft);
  }
}

function bench(M, x, z, w = 1.05) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .20, z, .055, .40, .29);
    box(M.dark, x + s * w * .36, .56, z - .105, .04, .37, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z - .10 + i * .095, w, .05, .075);
  for (let i = 0; i < 2; i++) box(M.wood, x, .59 + i * .11, z - .11, w, .075, .035);
}

function streetDetails(M, f, kind) {
  const edge = f.row.d / 2;
  // Compact neighborhood bins sit beside the canopy return, clear of the entry step.
  for (let i = 0; i < 2; i++) {
    const x = f.right - 1.30 - i * .38, z = f.front + .84;
    box(i ? M.sage : M.navy, x, .245, z, .30, .49, .30);
    box(M.dark, x, .505, z, .33, .04, .33);
    box(M.trim, x, .31, z + .155, .20, .08, .012);
  }
  bench(M, f.A ? 2.30 : 1.60, f.front + .52, 1.05);
  plant(M, f.left + .42, f.front + .85, .88);
  plant(M.right - .38, Math.min(edge - .30, f.front + 1.18), .78);

  const boardX = f.left + 1.52, boardZ = f.front + 1.02, boardY = .38;
  for (const s of [-1, 1]) {
    const p = box(M.wood, boardX, boardY, boardZ + s * .085, .45, .70, .035);
    transform(p, { rotX: -s * 10, about: [boardX, boardY, boardZ + s * .085] });
  }
  box(M.brass, boardX, .07, boardZ, .48, .035, .25);
  const boardLabel = atlas(M.labels, boardX, .40, boardZ + .105, .37, .22, '+z', kind ? 3 : 2, false);
  transform(boardLabel, { rotX: -10, about: [boardX, boardY, boardZ + .085] });
}

function utilities(M, f) {
  const B = f.B, top = f.eave, zRear = f.back + .12;
  // Two downpipes and clips are fixed to the rear wall and run cleanly to the ground.
  for (const s of [-1, 1]) {
    const x = f.cx + s * (f.bw / 2 - .12);
    cylinder(M.pipe, x, (top + .12) / 2, zRear, .033, top - .12, { seg: 8, res: 8 });
    box(M.pipe, x, top - .06, zRear, .095, .07, .15);
    for (const y of [.48, 1.55, top - .22]) box(M.dark, x, y, zRear + .035, .085, .035, .045);
    box(M.pipe, x, .10, zRear, .075, .08, .16);
  }
  // Wall-mounted outdoor AC has a real fan grille, side louvers and two wall brackets.
  const acx = f.right + .035, acy = B ? 2.02 : 1.88, acz = f.cz - 2.55;
  for (const s of [-1, 1]) box(M.dark, acx, acy - .28, acz + s * .25, .10, .04, .045);
  roundedBox(M.ac, acx, acy, acz, .12, .46, .68, .025, soft);
  cylinder(M.dark, acx + .065, acy, acz - .09, .15, .018, { axis: 'x', seg: 10, res: 8 });
  cylinder(M.steel, acx + .077, acy, acz - .09, .055, .016, { axis: 'x', seg: 8, res: 8 });
  for (let i = 0; i < 5; i++) box(M.steel, acx + .071, acy - .14 + i * .07, acz + .22, .012, .018, .15);
  // A low, wide service ventilator sits on the roof slope, never above the catalog skyline.
  if (B) {
    const vz = f.cz - .77, half = (f.front + .12 - (-f.row.d / 2)) / 2;
    const vy = f.eave + (f.row.h - f.eave) * (1 - Math.min(1, Math.abs(vz - f.cz) / half));
    box(M.steel, f.cx - .65, vy + .085, vz, .74, .17, .46);
    box(M.roofEdge, f.cx - .65, vy + .145, vz, .81, .04, .50);
    for (let i = 0; i < 5; i++) box(M.dark, f.cx - .90 + i * .12, vy + .06, vz + .235, .025, .08, .014);
  } else {
    const vx = f.right * .60, vy = f.eave + (f.row.h - f.eave) * (1 - Math.abs(vx) / (f.row.w / 2));
    box(M.steel, vx, vy + .07, f.cz - .85, .63, .14, .38);
    box(M.roofEdge, vx, vy + .15, f.cz - .85, .69, .035, .43);
    for (let i = 0; i < 4; i++) box(M.dark, vx - .19 + i * .13, vy + .065, f.cz - .65, .025, .08, .012);
  }
}

export async function makeTown(row, kind = 0) {
  const B = row.short?.includes('-b-') || row.name?.includes('B ·');
  const f = form(row, B); f.kind = kind;
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `bld338-${name}`, color, ...extra }) - 1;

  const walls = kind === 0
    ? (B ? [.96, .885, .70, 1] : [.94, .86, .68, 1])
    : (B ? [.94, .83, .73, 1] : [.94, .86, .68, 1]);
  add('wall', walls); add('trim', [.9473, .8714, .7084, 1]); add('sill', [.68, .60, .47, 1]);
  add('stone', [.58, .52, .41, 1]); add('roof', [.1221, .1779, .2016, 1]); add('roofEdge', [.105, .153, .177, 1]);
  add('canopy', kind ? (B ? [.20, .34, .20, 1] : [.27, .40, .19, 1]) : (B ? [.19, .34, .12, 1] : [.30, .40, .14, 1]));
  add('canopyEdge', B ? [.24, .37, .16, 1] : [.36, .46, .20, 1]);
  add('post', [.6172, .402, .1651, 1]); add('brass', [.60, .39, .15, 1]);
  add('door', kind ? (B ? [.09, .20, .20, 1] : [.22, .105, .08, 1]) : (B ? [.075, .15, .23, 1] : [.075, .19, .17, 1]));
  add('glass', [.3467, .6240, .5583, 1]); add('signBase', kind ? (B ? [.28, .16, .21, 1] : [.12, .28, .26, 1]) : (B ? [.37, .20, .14, 1] : [.14, .28, .21, 1]));
  add('wood', [.72, .49, .27, 1]); add('dark', [.14, .16, .15, 1]); add('steel', [.48, .48, .44, 1]);
  add('pipe', [.28, .36, .32, 1]); add('ac', [.60, .59, .53, 1]); add('pot', [.57, .25, .16, 1]);
  add('leaf', [.31, .48, .20, 1]); add('leafLight', [.49, .62, .28, 1]); add('cream', [.94, .89, .75, 1]);
  add('sage', [.34, .47, .20, 1]); add('navy', [.13, .23, .28, 1]); add('peach', [.78, .38, .25, 1]);
  add('clay', [.60, .32, .20, 1]); add('mint', [.37, .66, .48, 1]); add('butter', [.89, .67, .26, 1]);
  add('sky', [.35, .60, .75, 1]); add('blush', [.82, .48, .48, 1]); add('lilac', [.53, .43, .68, 1]);
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  // The original remains a closed market hall: a long cream box under its distinctive arched A roof or raised B gable.
  box(M.stone, f.cx, .08, f.cz, f.bw, .16, f.bd);
  box(M.wall, f.cx, f.eave / 2, f.cz, f.bw, f.eave, f.bd);
  if (B) gableRoof(M, f); else curvedRoof(M, f);

  // Recessed entrance and the two projecting, framed storefront windows retain the front's layered porch depth.
  entry(M, f, row);
  f.windowXs.forEach((x, i) => shopWindow(M, f, x, 1.16, f.windowW, 1.23, '+z', i));
  const sideX = f.right - .065;
  const sideWindows = B ? [f.cz - 2.35, f.cz - .25, f.cz + 1.85] : [f.cz - 2.05, f.cz + .05, f.cz + 2.15];
  for (const z of sideWindows) shopWindow(M, f, sideX, 1.30, 1.02, 1.02, '+x', 0, z);
  frontSigns(M, f, kind, B);
  canopy(M, f);
  streetDetails(M, f, kind);
  utilities(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
