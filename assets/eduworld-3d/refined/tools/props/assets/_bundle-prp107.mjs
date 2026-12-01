// Care-room furniture. Primary colours are sampled independently from each
// original GLB's COLOR_0 (its PBR base factors are all white), in linear space.
// Shared neutral material textures preserve those original pigments exactly.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, fabricTexture, woodTexture, metalTexture, drawing } from '../../style.mjs';

const ORIGINAL = {
  'interior-carefurniture-003': {
    ivory: [1, .9386857152, .7379103899], cloth: [.7379103899, .8148465753, .8148465753],
    metal: [.3324515224, .4072402120, .4735314846], rubber: [.0395462364, .0544802770, .0684781671],
  },
  'interior-carefurniture-002': {
    ivory: [1, .9386857152, .7379103899], cloth: [.2158605009, .4735314846, .3139887154],
    wood: [.5840784311, .3139887154, .1247718185],
  },
  'interior-cabinet-002': {
    ivory: [1, .9386857152, .7379103899], door: [.2158605009, .4735314846, .3139887154],
    brass: [.7011018991, .4677838087, .1499597877],
  },
  'interior-cabinet-001': {
    ivory: [1, .9386857152, .7379103899], door: [.1651321948, .6038273573, .6239603758],
    brass: [.7011018991, .4677838087, .1499597877],
  },
  'interior-cabinet-003': {
    ivory: [1, .9386857152, .7379103899], door: [.0886555836, .3467040658, .6307571530],
    brass: [.7011018991, .4677838087, .1499597877], orange: [.8307698965, .3762621284, .1384316087],
  },
};
const I = { ivory: 0, main: 1, hardware: 2, dark: 3, wood: 4, print: 5, seam: 6, orange: 7, edge: 8, band: 9 };
const rgba = (rgb, gain = 1) => [...rgb.map(c => Math.min(1, c * gain)), 1];
const small = { seg: 1, res: 10, uv: .5 };
const rb = (mat, x, y, z, w, h, d, r = .007, opts = small) => roundedBox(mat, x, y, z, w, h, d, r, opts);
const cyl = (mat, x, y, z, r, length, axis = 'z', seg = 8) => cylinder(mat, x, y, z, r, length, { axis, seg, res: 10 });

// A common 512px atlas is reused byte-for-byte by the complete bundle.
async function labels() {
  const captions = [
    ...Array.from({ length: 9 }, (_, i) => [String(i + 1).padStart(2, '0'), '내 물건']),
    ['미술 도구', '쓰고 제자리에'], ['함께 쓰는 것', '차곡차곡 정리해요'], ['도구 보관', '선생님과 함께'],
    ['편히 쉬어요', '보건 · 돌봄'], ['잠시 쉬어요', '함께 앉아요'], ['안전 점검', '확인 ✓  2026'], ['깨끗하게', '사용 후 정리해요'],
  ];
  const tiles = captions.map(([title, subtitle], i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    return `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="#fff4dc"/>
      <rect x="5" y="5" width="118" height="118" rx="9" fill="none" stroke="#bba47b" stroke-width="2"/>
      <path d="M18 91H110" stroke="#cab990" stroke-width="2"/>
      <text x="64" y="62" text-anchor="middle" font-size="${i < 9 ? 43 : 19}" font-weight="bold" fill="#46564d">${title}</text>
      <text x="64" y="112" text-anchor="middle" font-size="${i < 9 ? 15 : 10}" fill="#626a5b">${subtitle}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei, sans-serif">${tiles}</g></svg>`, 512, 512);
}
function tag(tile, x, y, z, w, h, facing = '+z') {
  // A shallow upper clip keeps the paper card visibly attached and puts the
  // physical geometry outside the printed plane, including at the rear bounds.
  if (facing === '+z' || facing === '-z') box(I.hardware, x, y + h / 2 + .001, z, w + .004, .002, .004);
  const p = decal(I.print, x, y, z, w, h, facing);
  const tx = tile % 4, ty = Math.floor(tile / 4);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (tx + .015 + p.uvs[i] * .97) / 4;
    p.uvs[i + 1] = (ty + .015 + p.uvs[i + 1] * .97) / 4;
  }
  return p;
}
function screw(x, y, z, mat = I.hardware, r = .004, facing = '+z') {
  const axis = facing.endsWith('x') ? 'x' : 'z';
  cyl(mat, x, y, z, r, .0018, axis, 6);
  const sign = facing.startsWith('-') ? -1 : 1;
  decal(I.dark, x + (axis === 'x' ? sign * .0011 : 0), y, z + (axis === 'z' ? sign * .0011 : 0), r * 1.1, r * .18, facing);
}
function line(mat, a, b, radius = .0025, seg = 6) {
  const mid = a.map((v, k) => (v + b[k]) / 2);
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const p = cyl(mat, 0, 0, 0, radius, Math.hypot(dx, dy, dz), 'y', seg);
  transform(p, { rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI,
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, move: mid });
  return p;
}

function cabinet(row) {
  const { w: W, h: H, d: D, short } = row;
  const locker = short.endsWith('002'), tools = short.endsWith('003');
  const cols = locker ? 3 : 2, rows = locker ? 3 : 1;
  const cellW = W / cols, cellH = H / rows, front = D / 2 - .0265;
  // Same full-height ivory casing and closed-door grid as the catalog original.
  rb(I.ivory, 0, H / 2, -.02925, W, H, D - .0585, .012, { seg: 2, res: .45, uv: .8 });
  rb(I.edge, 0, .024, front - .032, W - .055, .016, .009, .003);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const x = -W / 2 + cellW * (c + .5), y = cellH * (r + .5);
    const dw = cellW - .025, dh = cellH - .025;
    rb(I.main, x, y, front - .014, dw, dh, .028, .008, { seg: 1, res: .65, uv: .65 });
    for (const sy of [-1, 1]) decal(I.band, x, y + sy * (dh / 2 - .018), front + .0004, dw - .038, .002, '+z');
    // Open-backed brass pull, on the original door's right-hand side.
    const hx = x + cellW * .29, hz = D / 2 - .006;
    for (const sy of [-1, 1]) box(I.hardware, hx, y + sy * .041, front + .007, .021, .018, .014);
    rb(I.hardware, hx, y, hz, .016, .11, .012, .006);
    for (const sy of [-1, 1]) screw(hx, y + sy * .041, front + .014, I.hardware, .0029);
    // Two compact hinge barrels and their inset plates.
    for (const sy of [-1, 1]) {
      const hy = y + sy * (dh * .32), hingeX = x - dw / 2 + .009;
      box(I.hardware, hingeX + .006, hy, front + .0013, .021, .027, .0026);
      cyl(I.hardware, hingeX, hy, front + .004, .0039, .031, 'y', 6);
    }
    // A key escutcheon, dark key slot, number/category card and three vents.
    cyl(I.hardware, hx, y - .088, front + .0015, .009, .003, 'z', 8);
    decal(I.dark, hx, y - .088, front + .0032, .0022, .009, '+z');
    const tile = locker ? (2 - r) * 3 + c : tools ? 11 : 9 + c;
    tag(tile, x - (locker ? .02 : .04), y + dh * .31, front + .001, locker ? .108 : .18, locker ? .069 : .079);
    for (let k = 0; k < 3; k++) decal(I.seam, x - .012, y - dh * .33 - k * .012, front + .0008, locker ? .092 : .14, .0045, '+z');
  }
  if (tools) {
    // Preserve all three original orange vertical pads, including the centre pad.
    for (const x of [-.35, 0, .35]) {
      rb(I.orange, x, .95, front + .01025, .06, .18, .025, .009);
      screw(x, 1.018, front + .024, I.hardware, .0045);
      for (const y of [.904, .923, .942]) decal(I.seam, x, y, front + .023, .033, .0025, '+z');
    }
  }
  // Back panel join, recessed fixing points, small inspection card.
  const rear = -D / 2 - .0003;
  for (const x of [-W / 2 + .036, W / 2 - .036]) decal(I.edge, x, H / 2, rear, .002, H - .07, '-z');
  for (const x of [-W / 2 + .055, W / 2 - .055]) for (const y of [.06, H - .06]) screw(x, y, rear, I.hardware, .0038, '-z');
  tag(14, W / 2 - .135, .115, rear - .0013, .12, .062, '-z');
}

function sofa(row) {
  const { w: W, h: H, d: D } = row;
  // Original two broad wood sled feet; preserve their warm tan colour.
  for (const x of [-.55, .55]) {
    rb(I.wood, x, .126, .0025, .13, .252, .45, .012);
    rb(I.dark, x, .006, .0025, .118, .012, .43, .004);
  }
  rb(I.main, 0, .333, .0025, 1.70, .186, .70, .025, { seg: 2, res: .6, uv: .5 });
  rb(I.main, 0, (H + .407) / 2, -D / 2 + .075, 1.70, H - .407, .15, .025, { seg: 2, res: .6, uv: .5 });
  for (const x of [-.8, .8]) {
    rb(I.ivory, x, .548, .0025, .16, .376, .72, .024, { seg: 2, res: .6, uv: .5 });
    rb(I.ivory, x, .756, .0025, .158, .048, .714, .021, { seg: 2, res: .6, uv: .5 });
    const side = Math.sign(x);
    screw(side * (W / 2 + .0002), .411, .245, I.hardware, .007, side > 0 ? '+x' : '-x');
    screw(side * (W / 2 + .0002), .411, -.24, I.hardware, .007, side > 0 ? '+x' : '-x');
  }
  // Two separate seat pads and two upholstered back pads.
  for (const x of [-.357, .357]) {
    rb(I.main, x, .466, .069, .701, .108, .566, .035, { seg: 2, res: .6, uv: .42 });
    rb(I.main, x, .753, -.191, .697, .438, .073, .028, { seg: 2, res: .6, uv: .42 });
    for (const sx of [-1, 1]) line(I.seam, [x + sx * .331, .472, -.19], [x + sx * .331, .472, .321], .002);
    line(I.seam, [x - .327, .459, .351], [x + .327, .459, .351], .0025);
    line(I.seam, [x - .325, .559, -.152], [x + .325, .559, -.152], .002);
    for (const dx of [-.16, .16]) cyl(I.seam, x + dx, .785, -.152, .008, .002, 'z', 8);
  }
  // A small soft cushion, keeping the green upholstery dominant.
  const pillowCenter = [-.485, .621, -.09];
  const pillow = rb(I.ivory, ...pillowCenter, .225, .24, .10, .037, { seg: 2, res: 1, uv: .3 });
  transform(pillow, { rotX: -12, rotZ: -11, about: pillowCenter });
  const pillowHem = line(I.edge, [-.567, .548, -.039], [-.403, .548, -.039], .0016);
  transform(pillowHem, { rotX: -12, rotZ: -11, about: pillowCenter });
  tag(13, .47, .337, .354, .145, .06);
  line(I.seam, [-.80, .39, -D / 2 - .0002], [.80, .39, -D / 2 - .0002], .0017);
  tag(14, .62, .33, -D / 2 - .001, .115, .057, '-z');
}

function cot(row) {
  const { w: W, h: H, d: D } = row;
  // Original head end remains -z, pillow at -0.55m; the foot faces +z.
  rb(I.ivory, 0, .48, 0, .78, .14, D, .016, { seg: 2, res: .6, uv: .6 });
  rb(I.main, 0, .590, 0, .74, .09, 1.73, .027, { seg: 2, res: .6, uv: .48 });
  rb(I.ivory, 0, .676, -.55, .55, .108, .36, .042, { seg: 2, res: .7, uv: .38 });
  // Four proper castors: rubber treads, steel hubs, forks and brake pedals.
  for (const x of [-.3, .3]) for (const z of [-.7, .7]) {
    rb(I.hardware, x, .299, z, .055, .402, .055, .008);
    cyl(I.dark, x, .0525, z, .0525, .047, 'x', 12);
    cyl(I.hardware, x, .0525, z, .023, .050, 'x', 8);
    rb(I.hardware, x, .114, z, .068, .043, .08, .007);
    rb(I.dark, x, .119, z + .047, .039, .012, .039, .005);
    cyl(I.hardware, x, .151, z, .027, .020, 'y', 8);
  }
  // Same two tall U-shaped rails. Their top defines the catalog height.
  const radius = .01755, railX = W / 2 - radius, railTop = H - radius;
  for (const side of [-1, 1]) {
    const x = side * railX;
    for (const z of [-.4, .4]) {
      cyl(I.hardware, x, (.5 + railTop) / 2, z, radius, railTop - .5, 'y', 8);
      rb(I.hardware, x, .524, z, .033, .046, .058, .006);
      screw(x + side * .018, .526, z, I.hardware, .005, side > 0 ? '+x' : '-x');
      // Rounded release tabs are inset on the inside, within the original rail.
      rb(I.dark, x - side * .014, .553, z + .018, .018, .012, .039, .005);
    }
    cyl(I.hardware, x, railTop, 0, radius, .80, 'z', 8);
  }
  // Mattress welt, pillowcase flap and an ivory folded blanket at the foot.
  for (const x of [-.351, .351]) line(I.seam, [x, .587, -.825], [x, .587, .825], .0025);
  for (const z of [-.839, .839]) line(I.seam, [-.34, .587, z], [.34, .587, z], .0025);
  line(I.edge, [-.25, .704, -.687], [.25, .704, -.687], .0018);
  rb(I.ivory, 0, .651, .583, .675, .032, .33, .012, { seg: 1, res: 1, uv: .4 });
  line(I.edge, [-.317, .659, .740], [.317, .659, .740], .0018);
  line(I.edge, [-.317, .667, .444], [.317, .667, .444], .0014);
  for (const x of [-.317, .317]) line(I.edge, [x, .667, .448], [x, .667, .720], .0014);
  // The pillowcase's stitched side flap sits on the original head pillow.
  line(I.edge, [.237, .719, -.679], [.237, .719, -.421], .0015);
  // Front care label and a thin chart pocket, rather than floating bedside items.
  rb(I.hardware, -.22, .479, D / 2 + .003, .212, .078, .006, .006);
  tag(12, -.22, .482, D / 2 + .0064, .195, .063);
  for (const x of [-.352, .352]) screw(x, .48, D / 2 + .0008, I.hardware, .0055);
  tag(14, .23, .477, -D / 2 - .001, .123, .058, '-z');
}

function fitToCatalog({ w: W, h: H, d: D }) {
  // Include decals and every actual POSITION value, not only the kit's rounded
  // shape boxes, so bounds and centring are exact even at projecting hardware.
  const parts = allParts(), min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i++) {
    const k = i % 3; min[k] = Math.min(min[k], p.positions[i]); max[k] = Math.max(max[k], p.positions[i]);
  }
  const scale = [W, H, D].map((v, k) => v / (max[k] - min[k]));
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), len = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) {
        p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
        p.normals[i + k] = n[k] / len;
        lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
      }
    }
    p.box = { min: lo, max: hi };
  }
  const count = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (count > 6000) throw Error(`prp107 point budget exceeded: ${count}`);
}

export default async function make(row) {
  const colors = ORIGINAL[row.short];
  if (!colors) throw Error(`Not a prp107 asset: ${row.short}`);
  const cabinetAsset = row.short.includes('cabinet');
  const main = colors.door || colors.cloth;
  const neutral = PALETTE.white.map(() => 255);
  const textures = [
    await paintTexture(neutral, { size: 128, seed: 107, chips: 1 }),
    await fabricTexture(neutral, { size: 128, seed: 107 }),
    await woodTexture({ ...WOODS.oak, base: neutral, grain: .055 }, { size: 128, seed: 107, marks: false }),
    await metalTexture(neutral, { size: 128, seed: 107 }),
    await labels(),
  ];
  const materials = [
    { name: 'Original ivory casing and cushions', color: rgba(colors.ivory), texture: row.short.endsWith('carefurniture-003') ? 1 : 0 },
    { name: 'Original door or upholstery pigment', color: rgba(main), texture: cabinetAsset ? 0 : 1 },
    { name: 'Original metal hardware pigment', color: rgba(colors.brass || colors.metal || PALETTE.brass.map(v => (v / 255) ** 2.2)), texture: 3 },
    { name: 'Rubber and key slots', color: rgba(colors.rubber || PALETTE.charcoal.map(v => (v / 255) ** 2.2), .65) },
    { name: 'Original warm tan wooden feet', color: rgba(colors.wood || [1, 1, 1]), texture: 2 },
    { name: 'Shared Korean care and storage labels', texture: 4 },
    { name: 'Upholstery piping and ventilation', color: rgba(main, cabinetAsset ? .55 : .78), texture: cabinetAsset ? 0 : 1 },
    { name: 'Original orange tool-cabinet pads', color: rgba(colors.orange || colors.ivory), texture: 0 },
    { name: 'Ivory panel seams and blanket hems', color: rgba(colors.ivory, .84), texture: 0 },
    { name: 'Original-pigment door edge banding', color: rgba(main, .87), texture: 0 },
  ];
  if (cabinetAsset) cabinet(row);
  else if (row.short.endsWith('003')) cot(row);
  else sofa(row);
  fitToCatalog(row);
  return { materials, textures, bake: { strength: .28, far: .24, rays: 32 } };
}
