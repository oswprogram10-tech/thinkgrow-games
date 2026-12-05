import { box, cylinder, decal, allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const M = { wall: 0, trim: 1, roof: 2, canopy: 3, post: 4, glass: 5, door: 6, dark: 7, accent: 8, sign: 9, leaf: 10, lamp: 11, step: 12, vent: 13, plate: 14 };
const rgb = c => [...c.map(v => v / 255), 1];
const B = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);

const SIGNS = [
  { title: '실내테니스장', sub: '라켓 스포츠 · 주민 체육관', code: 'T', bg: '#4c7974', fg: '#fff6d9', accent: '#edcf83' },
  { title: '실내테니스장', sub: '확장 코트 · 생활체육센터', code: 'T+', bg: '#425c78', fg: '#fff6e8', accent: '#e5a276' },
  { title: '스쿼시장', sub: '빠른 랠리 · 주민 체육관', code: 'S', bg: '#55774d', fg: '#fff5df', accent: '#e0bb79' },
  { title: '스쿼시장', sub: '확장 코트 · 생활체육센터', code: 'S+', bg: '#66517a', fg: '#fff4e6', accent: '#df9877' },
];

function signAtlas() {
  const cells = SIGNS.map((s, i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 128;
    return `<g transform="translate(${x} ${y})"><rect width="256" height="128" rx="12" fill="${s.bg}"/><rect x="5" y="5" width="246" height="118" rx="10" fill="none" stroke="#fff4dc" stroke-width="4"/><circle cx="39" cy="43" r="25" fill="${s.accent}"/><text x="39" y="51" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="${s.bg}">${s.code}</text><text x="151" y="48" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" font-weight="bold" fill="${s.fg}">${s.title}</text><text x="151" y="81" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${s.accent}">${s.sub}</text><text x="151" y="105" text-anchor="middle" font-family="sans-serif" font-size="11" letter-spacing="2" fill="${s.fg}">COURT  ·  OPEN DAILY</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${cells}</svg>`, 512, 256);
}

const signTile = () => drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="96"><rect width="256" height="96" fill="#f4edda"/><rect x="3" y="3" width="250" height="90" rx="9" fill="none" stroke="#61766c" stroke-width="5"/><text x="128" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" font-weight="bold" fill="#435b55">12-3</text><text x="128" y="72" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#55716a">생활체육 · 안내</text></svg>', 256, 96);

function quad(material, pts, wanted) {
  let p = pts.map(v => [...v]);
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
  if (n.reduce((sum, v, i) => sum + v * wanted[i], 0) < 0) { p = [p[0], p[3], p[2], p[1]]; n = cross(sub(p[1], p[0]), sub(p[2], p[0])); }
  const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
  const positions = p.flat(), normals = p.flatMap(() => n);
  const part = { material, positions, normals, uvs: [0, 1, 1, 1, 1, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3] };
  part.box = { min: [0, 1, 2].map(k => Math.min(...p.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...p.map(v => v[k]))) };
  allParts().push(part);
}

function triangle(material, pts, wanted) {
  let p = pts.map(v => [...v]);
  const a = p[1].map((v, i) => v - p[0][i]), b = p[2].map((v, i) => v - p[0][i]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (n.reduce((sum, v, i) => sum + v * wanted[i], 0) < 0) { p = [p[0], p[2], p[1]]; n = n.map(v => -v); }
  const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
  const positions = p.flat(), part = { material, positions, normals: p.flatMap(() => n), uvs: [0, 1, 1, 1, 0.5, 0], indices: [0, 1, 2] };
  part.box = { min: [0, 1, 2].map(k => Math.min(...p.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...p.map(v => v[k]))) };
  allParts().push(part);
}

function roofBarrel(row, eave, back, front) {
  const n = 24, half = row.w / 2, rise = row.h - eave, thickness = 0.13;
  const point = i => { const x = -half + row.w * i / n; return [x, eave + rise * Math.cos(Math.PI * x / row.w)]; };
  for (let i = 0; i < n; i++) {
    const [x0, y0] = point(i), [x1, y1] = point(i + 1), slope = (y1 - y0) / (x1 - x0);
    const top = [[x0, y0, back], [x0, y0, front], [x1, y1, front], [x1, y1, back]];
    quad(M.roof, top, [-slope, 1, 0]);
    quad(M.roof, top.map(([x, y, z]) => [x, y - thickness, z]), [slope, -1, 0]);
    quad(M.roof, [top[0], top[3], [x1, y1 - thickness, back], [x0, y0 - thickness, back]], [0, 0, -1]);
    quad(M.roof, [top[1], top[2], [x1, y1 - thickness, front], [x0, y0 - thickness, front]], [0, 0, 1]);
  }
  for (const x of [-half, half]) {
    const [, y] = point(x < 0 ? 0 : n);
    quad(M.roof, [[x, y, back], [x, y, front], [x, y - thickness, front], [x, y - thickness, back]], [x < 0 ? -1 : 1, 0, 0]);
  }
  for (const z of [back, front]) for (let i = 0; i < n; i++) {
    const [x0, y0] = point(i), [x1, y1] = point(i + 1);
    quad(M.roof, [[x0, y0, z], [x1, y1, z], [x1, y1 - thickness, z], [x0, y0 - thickness, z]], [0, 0, z === front ? 1 : -1]);
  }
  return { point, half, rise, thickness, n };
}

function archEnds(row, roof, z, direction) {
  const { point, half, thickness, n } = roof;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = point(i), [x1, y1] = point(i + 1), bottom0 = y0 - thickness - 0.01, bottom1 = y1 - thickness - 0.01;
    if (Math.min(y0 - bottom0, y1 - bottom1) < 0.01) continue;
    quad(M.wall, [[x0, 0.05, z], [x0, bottom0, z], [x1, bottom1, z], [x1, 0.05, z]], [0, 0, direction]);
  }
}

function roofGable(row, eave, back, front) {
  const half = row.w / 2, rise = row.h - eave, thickness = 0.13, ridge = row.h;
  const sides = [
    { x0: -half, x1: 0, y0: eave, y1: ridge, wanted: [-rise / half, 1, 0] },
    { x0: 0, x1: half, y0: ridge, y1: eave, wanted: [rise / half, 1, 0] },
  ];
  for (const s of sides) {
    const top = [[s.x0, s.y0, back], [s.x0, s.y0, front], [s.x1, s.y1, front], [s.x1, s.y1, back]];
    quad(M.roof, top, s.wanted);
    quad(M.roof, top.map(([x, y, z]) => [x, y - thickness, z]), [0, -1, 0]);
    quad(M.roof, [top[0], top[3], [s.x1, s.y1 - thickness, back], [s.x0, s.y0 - thickness, back]], [0, 0, -1]);
    quad(M.roof, [top[1], top[2], [s.x1, s.y1 - thickness, front], [s.x0, s.y0 - thickness, front]], [0, 0, 1]);
  }
  for (const z of [back, front]) {
    quad(M.roof, [[-half, eave, z], [0, ridge, z], [0, ridge - thickness, z], [-half, eave - thickness, z]], [-1, 0, 0]);
    quad(M.roof, [[0, ridge, z], [half, eave, z], [half, eave - thickness, z], [0, ridge - thickness, z]], [1, 0, 0]);
  }
  triangle(M.wall, [[-half + 0.03, eave, front - .006], [0, ridge - thickness - .012, front - .006], [half - 0.03, eave, front - .006]], [0, 0, 1]);
  triangle(M.wall, [[-half + 0.03, eave, back + .006], [0, ridge - thickness - .012, back + .006], [half - 0.03, eave, back + .006]], [0, 0, -1]);
  return { half, rise };
}

function faceWindowFront(x, y, z, w, h) {
  B(M.trim, x, y, z + .022, w + .13, h + .13, .075);
  B(M.glass, x, y, z + .066, w, h, .018);
  B(M.post, x - w / 2 - .012, y, z + .088, .042, h + .02, .028);
  B(M.post, x + w / 2 + .012, y, z + .088, .042, h + .02, .028);
  B(M.post, x, y - h / 2 - .012, z + .088, w + .06, .04, .028);
  B(M.post, x, y + h / 2 + .012, z + .088, w + .06, .04, .028);
  B(M.post, x, y, z + .103, .034, h, .022);
  B(M.glass, x - w * .32, y, z + .104, .025, h * .85, .009);
  B(M.trim, x, y - h / 2 - .10, z + .105, w + .22, .075, .16);
}

function faceWindowSide(x, y, z, w, h, sign) {
  B(M.trim, x + sign * .018, y, z, .075, h + .14, w + .14);
  B(M.glass, x + sign * .061, y, z, .018, h, w);
  B(M.post, x + sign * .084, y, z - w / 2 - .012, .028, h + .02, .042);
  B(M.post, x + sign * .084, y, z + w / 2 + .012, .028, h + .02, .042);
  B(M.post, x + sign * .084, y - h / 2 - .012, z, .028, .04, w + .06);
  B(M.post, x + sign * .084, y + h / 2 + .012, z, .028, .04, w + .06);
  B(M.post, x + sign * .101, y, z, .022, h, .032);
  B(M.glass, x + sign * .104, y, z - w * .32, .009, h * .85, .025);
  B(M.trim, x + sign * .105, y - h / 2 - .10, z, .16, .075, w + .2);
}

function signPanel(x, y, front, w, h, cell) {
  B(M.dark, x, y, front - .01, w + .14, h + .12, .09);
  B(M.sign, x, y, front + .04, w, h, .018);
  const p = decal(M.sign, x, y, front + .051, w - .10, h - .08, '+z');
  const col = cell % 2, row = Math.floor(cell / 2);
  for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = col * .5 + p.uvs[i] * .5; p.uvs[i + 1] = row * .5 + p.uvs[i + 1] * .5; }
}

function labelPanel(x, y, front, w, h) {
  B(M.trim, x, y, front + .022, w + .08, h + .08, .065);
  B(M.sign, x, y, front + .061, w, h, .018);
  decal(M.plate, x, y, front + .072, w - .035, h - .035, '+z');
}

function door(row, wallFront, cfg, canopyWidth) {
  const ex = row.entrance.x, ez = row.entrance.z, front = wallFront + .055, w = 1.48, h = 2.22, cy = .20 + h / 2;
  B(M.trim, ex, cy, front, w + .20, h + .22, .13);
  B(M.dark, ex, cy, front + .073, w, h, .09);
  for (const side of [-1, 1]) {
    const leafX = ex + side * (w * .25);
    B(M.door, leafX, cy, front + .127, w * .49, h - .08, .035);
    B(M.dark, leafX, cy + .28, front + .151, w * .34, .74, .018);
    B(M.accent, leafX, cy + .29, front + .164, w * .29, .65, .012);
    B(M.post, ex + side * .048, cy, front + .156, .038, h - .10, .028);
    B(M.lamp, ex + side * .29, 1.25, front + .19, .034, .18, .024);
  }
  B(M.post, ex, cy - .44, front + .164, .05, .045, .025);
  B(M.trim, ex, .225, front + .13, w + .30, .09, .22);
  // Three low, flush steps terminate inside the original roof/footprint envelope.
  B(M.step, ex, .075, ez + .075, w + .30, .15, .31);
  B(M.step, ex, .145, ez + .225, w + .16, .14, .25);
  B(M.step, ex, .205, ez + .345, w, .12, .17);
  B(M.dark, ex + canopyWidth * .42, 2.63, wallFront + .11, .12, .10, .065);
  B(M.lamp, ex + canopyWidth * .42, 2.64, wallFront + .151, .07, .055, .025);
  B(M.trim, ex, 2.53, wallFront + .10, .48, .12, .08);
  B(M.lamp, ex, 2.55, wallFront + .151, .31, .045, .018);
}

function serviceDetails(row, cfg, isB, bodyHalf, zBack, zFront, eave, ex, ez) {
  // Quiet downpipes at the rear corners and narrow rainwater shoes at their feet.
  for (const side of [-1, 1]) {
    const px = side * (bodyHalf + .07), pz = zBack + .30;
    B(M.post, px, eave / 2, pz, .065, eave - .25, .065);
    B(M.accent, px, .23, pz + .06, .16, .08, .16);
  }
  // A compact wall-mounted condenser, with a clear grille and paired brackets.
  const sx = bodyHalf - .06, z = zFront - 2.10, outward = 1;
  B(M.dark, sx + .045, 1.45, z, .20, .52, .91);
  B(M.trim, sx + .16, 1.45, z, .10, .43, .78);
  for (let k = 0; k < 5; k++) B(M.post, sx + .218, 1.30 + k * .075, z, .018, .024, .69);
  for (const dz of [-.29, .29]) B(M.dark, sx + .13, 1.13, z + dz, .28, .045, .10);
  // Small roof exhausts retain a low, wide service-unit silhouette.
  const ventY = Math.max(eave + .16, row.h - (row.h - eave) * .52);
  const ventX = -bodyHalf * .32, ventZ = zBack + .9;
  B(M.vent, ventX, ventY, ventZ, .9, .30, .66);
  B(M.dark, ventX, ventY + .16, ventZ, .68, .035, .46);
  for (let i = 0; i < 4; i++) B(M.post, ventX - .22 + i * .146, ventY + .19, ventZ, .025, .035, .42);
  // Two square planters, neighborhood recycling bins, and a wood slat bench.
  for (const side of [-1, 1]) {
    const x = ex + side * (cfg.canopyW / 2 + .28), zpot = ez + .19;
    B(M.trim, x, .20, zpot, .34, .38, .34);
    B(M.dark, x, .405, zpot, .29, .055, .29);
    cylinder(M.leaf, x, .70, zpot, .115, .56, { seg: 8, res: 1 });
    for (let j = 0; j < 3; j++) B(M.accent, x + (j - 1) * .07, .68 + (j % 2) * .08, zpot + (j - 1) * .055, .16, .055, .095);
  }
  const bx = ex - cfg.canopyW / 2 - .42;
  B(M.accent, bx, .61, ez + .18, .42, .62, .43);
  B(M.trim, bx, .94, ez + .18, .46, .06, .46);
  B(M.post, bx, .99, ez + .18, .26, .025, .23);
  const benchX = ex + cfg.canopyW / 2 + .78;
  B(M.trim, benchX, .43, ez + .12, 1.18, .13, .40);
  B(M.trim, benchX, .82, ez + .30, 1.18, .64, .11);
  for (const dx of [-.46, .46]) {
    B(M.post, benchX + dx, .22, ez + .12, .075, .40, .08);
    B(M.post, benchX + dx, .57, ez + .24, .075, .80, .075);
  }
  // A small wall-mounted court-hours board and outdoor light by the service entrance.
  labelPanel(ex + cfg.canopyW / 2 - .38, 2.55, zFront, .56, .27);
  B(M.dark, ex - cfg.canopyW / 2 + .12, 2.82, zFront + .12, .22, .24, .15);
  B(M.lamp, ex - cfg.canopyW / 2 + .12, 2.83, zFront + .204, .13, .12, .025);
  void isB; void outward;
}

function materials(cfg, signTexture, plateTexture) {
  return {
    textures: [signTexture, plateTexture],
    materials: [
      { name: 'warm cream sports-hall render', color: rgb(cfg.wall) },
      { name: 'pale limestone trim', color: rgb(cfg.trim) },
      { name: 'deep slate roof', color: rgb(cfg.roof) },
      { name: 'olive entrance canopy', color: rgb(cfg.canopy) },
      { name: 'painted window and porch frames', color: rgb(cfg.post) },
      { name: 'flat clean blue-green glazing', color: rgb(cfg.glass) },
      { name: 'dark saturated entrance door', color: rgb(cfg.door) },
      { name: 'shadowed charcoal metal', color: rgb(cfg.dark) },
      { name: 'sport accent and wood stain', color: rgb(cfg.accent) },
      { name: 'Korean court sign atlas', color: [1, 1, 1, 1], texture: 0 },
      { name: 'planter foliage', color: rgb(cfg.leaf) },
      { name: 'warm door lamps', color: rgb(cfg.lamp) },
      { name: 'light stone steps', color: rgb(cfg.step) },
      { name: 'low mint rooftop exhaust', color: rgb(cfg.vent) },
      { name: 'court-hours and number plate', color: [1, 1, 1, 1], texture: 1 },
    ],
  };
}

function colors(sport, isB) {
  const palettes = {
    tennis: {
      A: { wall: [239, 225, 191], trim: [245, 236, 213], roof: [66, 84, 91], canopy: [112, 147, 73], post: [237, 225, 196], glass: [111, 183, 178], door: [42, 86, 81], dark: [56, 66, 67], accent: [95, 137, 124], leaf: [94, 146, 72], lamp: [255, 221, 139], step: [205, 192, 164], vent: [186, 218, 190] },
      B: { wall: [228, 210, 174], trim: [241, 228, 198], roof: [59, 77, 88], canopy: [89, 132, 65], post: [228, 215, 188], glass: [102, 169, 190], door: [48, 69, 100], dark: [52, 59, 67], accent: [177, 109, 79], leaf: [81, 139, 75], lamp: [255, 213, 132], step: [196, 181, 151], vent: [181, 214, 188] },
    },
    squash: {
      A: { wall: [240, 225, 192], trim: [246, 236, 210], roof: [67, 84, 93], canopy: [96, 143, 83], post: [235, 224, 197], glass: [109, 180, 188], door: [48, 83, 89], dark: [54, 63, 67], accent: [181, 111, 83], leaf: [91, 146, 72], lamp: [255, 218, 133], step: [204, 192, 165], vent: [184, 215, 189] },
      B: { wall: [229, 211, 177], trim: [240, 229, 200], roof: [59, 76, 88], canopy: [80, 126, 76], post: [230, 218, 192], glass: [105, 172, 190], door: [65, 60, 94], dark: [51, 57, 66], accent: [133, 98, 151], leaf: [81, 139, 75], lamp: [255, 215, 138], step: [198, 184, 157], vent: [185, 215, 192] },
    },
  };
  return palettes[sport][isB ? 'B' : 'A'];
}

async function make(row, sport, isB) {
  const cfg = colors(sport, isB), textures = await Promise.all([signAtlas(), signTile()]);
  const ez = row.entrance.z, ex = row.entrance.x, halfD = row.d / 2;
  const back = -halfD + .10, front = ez - .08;
  const bodyHalf = row.w / 2 - .12, bodyD = front - back;
  const eave = isB ? 4.50 : 3.52;
  const canopyW = row.w * (isB ? .48 : .45), canopyD = .60, canopyY = 2.82, canopyZ = ez + .12;

  B(M.wall, 0, eave / 2, (back + front) / 2, bodyHalf * 2, eave, bodyD);
  B(M.trim, 0, .10, (back + front) / 2, bodyHalf * 2 + .015, .20, bodyD + .015);
  B(M.trim, 0, .11, front + .015, bodyHalf * 2, .16, .11);
  B(M.trim, 0, .10, back - .015, bodyHalf * 2, .17, .11);

  let shell;
  if (isB) {
    shell = roofGable(row, eave, -halfD, halfD);
  } else {
    shell = roofBarrel(row, eave, -halfD, halfD);
    archEnds(row, shell, front + .012, 1);
    archEnds(row, shell, back - .012, -1);
  }

  // The long, simple side elevations preserve the original hall mass while the warm sash frames its court windows.
  const sideX = bodyHalf;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const z = back + .95 + i * ((front - back - 1.7) / 3);
      faceWindowSide(side * sideX, 2.15, z, 1.05, 1.12, side);
    }
    // Vertical rainwater pipes stay tucked into each outer wall corner.
    for (const z of [back + .28, front - .28]) B(M.post, side * (bodyHalf + .075), eave / 2, z, .055, eave - .30, .055);
  }
  for (const side of [-1, 1]) faceWindowFront(ex + side * 1.63, 1.95, front, 1.18, 1.31);
  // Warm interior colour behind the large, flat glazing and a modest court-side bay number.
  B(M.dark, ex - 1.63, 1.92, front + .014, .18, .82, .012);
  B(M.dark, ex + 1.63, 1.92, front + .014, .18, .82, .012);

  // A full double entrance with frame, illuminated transom trim and a short stone stair.
  door(row, front, cfg, canopyW);
  B(M.canopy, ex, canopyY, canopyZ, canopyW, .19, canopyD);
  B(M.accent, ex, canopyY - .115, canopyZ + canopyD / 2 - .055, canopyW, .06, .035);
  for (const side of [-1, 1]) {
    const x = ex + side * (canopyW / 2 - .075);
    B(M.post, x, (canopyY - .10) / 2, canopyZ + canopyD / 2 - .06, .105, canopyY - .10, .105);
    B(M.trim, x, .20, canopyZ + canopyD / 2 - .06, .16, .10, .16);
  }
  const boardY = 3.24, boardW = canopyW - .12, boardH = .57;
  signPanel(ex, boardY, front + .105, boardW, boardH, (sport === 'tennis' ? 0 : 2) + (isB ? 1 : 0));
  // Korean number plaque at the visible right jamb, offset from the render so it cannot z-fight.
  labelPanel(ex + canopyW * .43, 2.56, front + .11, .55, .27);

  // Court windows have framed panes and a clean bright reflection; the matching side windows repeat the sash rhythm.
  for (const side of [-1, 1]) {
    const wx = ex + side * 1.63;
    B(M.post, wx, 1.95, front + .124, .025, 1.12, .025);
    B(M.accent, wx, 1.88, front + .134, .10, .035, .012);
  }

  // Carefully restrained facade plinth, small door light, wall notices and outdoor AC service detail.
  for (const side of [-1, 1]) {
    const x = side * (bodyHalf - .13);
    B(M.trim, x, .20, (front + back) / 2, .07, .20, bodyD - .12);
  }
  serviceDetails(row, cfg, isB, bodyHalf, back, front, eave, ex, ez);

  // On the altered B roof, the source's low wide exhaust remains a shallow roof fixture, not a chimney.
  if (isB) {
    const x = -bodyHalf * .40, roofY = eave + (row.h - eave) * (1 - Math.abs(x) / (row.w / 2));
    B(M.vent, x, roofY + .07, back + 1.0, .82, .14, .68);
    B(M.dark, x, roofY + .146, back + 1.0, .56, .015, .43);
  }
  return materials(cfg, textures[0], textures[1]);
}

export const makeTennisA = row => make(row, 'tennis', false);
export const makeTennisB = row => make(row, 'tennis', true);
export const makeSquashA = row => make(row, 'squash', false);
export const makeSquashB = row => make(row, 'squash', true);
