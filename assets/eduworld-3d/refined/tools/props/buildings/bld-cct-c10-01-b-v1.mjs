// Expanded neighbourhood appliance shop: keep the original two-storey box,
// raised rooftop gable, wraparound supported canopy, and front entrance.
import { box, roundedBox, cylinder, decal, transform, prism } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const ink = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const soft = { seg: 1, res: 8 };

function crop(mat, x, y, z, w, h, face, [u, v, tw, th]) {
  const p = decal(mat, x, y, z, w, h, face);
  p.uvs = [u / 256, (v + th) / 256, (u + tw) / 256, (v + th) / 256,
    (u + tw) / 256, v / 256, u / 256, v / 256];
  return p;
}

async function signTexture() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="720" height="150">
    <rect width="720" height="150" rx="14" fill="${ink(P.teal, .82)}"/>
    <rect x="8" y="8" width="704" height="134" rx="10" fill="none" stroke="${ink(P.ivory)}" stroke-width="4"/>
    <g transform="translate(26 25)"><rect width="94" height="83" rx="7" fill="${ink(P.navy)}"/>
      <rect x="8" y="8" width="78" height="52" rx="3" fill="${ink(P.sky)}"/>
      <path d="M9 54l21-20 17 13 16-17 23 24v7H9z" fill="${ink(P.sage)}"/>
      <path d="M28 82V68h39v14" fill="none" stroke="${ink(P.ivory)}" stroke-width="5"/></g>
    <text x="430" y="82" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="61" fill="${ink(P.ivory)}">가전제품점</text>
    <text x="430" y="121" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${ink(P.cream)}">판매 · 수리 · 배송</text>
  </svg>`, 512, 108);
}

async function goodsAtlas() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${ink(P.ivory)}"/>
    <!-- television, washer, fridge, air-conditioner -->
    <g><rect width="128" height="96" fill="${ink(P.navy)}"/><rect x="6" y="6" width="116" height="76" rx="4" fill="${ink(P.sky)}"/>
      <circle cx="96" cy="25" r="11" fill="${ink(P.butter)}"/><path d="M6 75l38-38 28 28 26-29 24 34v12H6z" fill="${ink(P.sage)}"/>
      <path d="M18 89h92" stroke="${ink(P.steel)}" stroke-width="5"/></g>
    <g transform="translate(128)"><rect width="128" height="96" fill="${ink(P.white)}"/><rect x="10" y="9" width="108" height="12" rx="4" fill="${ink(P.steel)}"/>
      <circle cx="64" cy="59" r="28" fill="${ink(P.navy)}"/><circle cx="64" cy="59" r="21" fill="${ink(P.sky)}"/><path d="M44 62q20-16 40 0v10H44z" fill="${ink(P.teal)}"/></g>
    <g transform="translate(0 96)"><rect width="128" height="96" fill="${ink(P.mint)}"/><path d="M5 27h118M64 30v62" stroke="${ink(P.teal)}" stroke-width="3"/>
      <path d="M52 41v23m21-23v23m31-51v9" stroke="${ink(P.ivory)}" stroke-width="5" stroke-linecap="round"/><rect x="12" y="8" width="21" height="13" rx="3" fill="${ink(P.butter)}"/></g>
    <g transform="translate(128 96)"><rect width="128" height="96" fill="${ink(P.ivory)}"/><circle cx="43" cy="49" r="32" fill="${ink(P.steel)}"/>
      <g stroke="${ink(P.navy)}" stroke-width="2" fill="none"><circle cx="43" cy="49" r="25"/><circle cx="43" cy="49" r="16"/><path d="M11 49h64M43 17v64M20 26l46 46m0-46L20 72"/></g>
      <circle cx="43" cy="49" r="5" fill="${ink(P.navy)}"/><path d="M88 22h29m-29 9h29m-29 9h29m-29 9h29m-29 9h29m-29 9h29" stroke="${ink(P.steel)}" stroke-width="3"/></g>
    <rect y="192" width="128" height="32" rx="4" fill="${ink(P.teal)}"/><text x="64" y="216" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="${ink(P.ivory)}">영업중</text>
    <rect y="224" width="64" height="32" fill="${ink(P.navy)}"/><text x="32" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${ink(P.ivory)}">12-3</text>
    <rect x="64" y="224" width="64" height="32" fill="${ink(P.cream)}"/><text x="96" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${ink(P.teal)}">배송</text>
    <rect x="128" y="192" width="128" height="64" rx="5" fill="${ink(P.navy)}"/><text x="192" y="219" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${ink(P.ivory)}">가전 수리</text>
    <text x="192" y="245" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${ink(P.butter)}">상담 환영</text>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (name, c, k = 1) => M[name] = materials.push({ name, color: rgb(c, k) }) - 1;
  const tex = async (name, promise, c) => {
    textures.push(await promise);
    M[name] = materials.push({ name, texture: textures.length - 1, ...(c ? { color: rgb(c) } : {}) }) - 1;
  };
  await tex('warm cream render', plasterTexture(P.cream, { size: 256, seed: 310 }));
  await tex('blue-grey roof tiles', roofTexture(P.navy, { size: 256, rows: 8, seed: 314 }));
  await tex('stone and threshold', concreteTexture(P.sand, { size: 128, joint: .5, seed: 317 }));
  await tex('opaque shop glass', glassTexture({ tint: P.sky, size: 128, curtain: P.ivory, seed: 319 }));
  await tex('Korean appliance sign', signTexture());
  await tex('appliance display atlas', goodsAtlas());
  color('ivory window trim', P.ivory); color('deep teal metalwork', P.teal, .84);
  color('canopy terracotta', P.clay); color('canopy cream stripe', P.cream);
  color('shadowed recess', P.navy, .72); color('brushed fittings', P.steel);
  color('brass handles', P.brass); color('warm wall light', P.butter);
  color('white enamel', P.white); color('mint enamel', P.mint);
  color('timber', WOODS.oak.base); color('plant pot', P.clay);
  color('leaf green', P.sage); color('leaf light', P.mint); color('soil', WOODS.walnut.base, .72);
  const WALL = M['warm cream render'], ROOF = M['blue-grey roof tiles'], STONE = M['stone and threshold'];
  const TRIM = M['ivory window trim'], METAL = M['deep teal metalwork'], AWNING = M['canopy terracotta'];
  const STRIPE = M['canopy cream stripe'], SHADOW = M['shadowed recess'], GLASS = M['opaque shop glass'];
  const ATLAS = M['appliance display atlas'], SIGN = M['Korean appliance sign'];
  const ex = row.w / 2, ez = row.d / 2, wallX = 2.68, frontWall = 2.125, backWall = -2.325;

  // The original has a broad two-storey rectangular shop, a flat parapet roof,
  // and a small central gabled rooftop room. The ground slab fixes the catalog footprint.
  box(STONE, 0, .09, 0, row.w, .18, row.d, { uv: 1, res: .9 });
  box(STONE, 0, .245, 0, 5.48, .13, 4.72, { uv: 1.2, res: .8 });
  box(WALL, 0, 1.34, -.10, 5.36, 2.12, 4.45, { uv: 1.5, res: .85 });
  box(WALL, 0, 3.51, -.10, 5.36, 2.16, 4.45, { uv: 1.6, res: .85 });
  // Fine belt courses make the change in scale between the two shop floors legible.
  box(TRIM, 0, .34, -.10, 5.43, .075, 4.52);
  box(TRIM, 0, 2.43, -.10, 5.46, .11, 4.54);
  box(TRIM, 0, 2.56, -.10, 5.42, .045, 4.50);
  box(TRIM, 0, 4.57, -.10, 5.48, .09, 4.56);
  for (const x of [-2.59, 2.59]) for (const z of [-2.24, 2.04])
    box(TRIM, x, 2.38, z, .085, 4.10, .085);

  // Flat rooftop deck, low perimeter parapet, and raised stairwell room.
  box(STONE, 0, 4.62, -.10, 5.32, .18, 4.40, { uv: 1, res: .8 });
  for (const x of [-2.59, 2.59]) box(WALL, x, 4.73, -.10, .17, .30, 4.43);
  for (const z of [-2.25, 2.05]) box(WALL, 0, 4.73, z, 5.32, .30, .17);
  box(TRIM, 0, 4.89, 2.05, 5.38, .055, .22);
  box(TRIM, 0, 4.89, -2.25, 5.38, .055, .22);
  box(WALL, 0, 4.96, -.40, 2.32, .64, 1.86, { uv: 1.2, res: .7 });
  // The cap ends at the exact catalog height; the softened ridge matches the original silhouette.
  prism(ROOF, WALL, 0, 5.25, -.40, 2.66, 2.10, .39, { ridge: 'x', slab: .075, uv: 1.3, res: .45 });
  box(ROOF, 0, row.h - .04, -.40, 2.70, .08, .13);
  for (const x of [-1.25, 1.25]) box(TRIM, x, 5.08, -.40, .045, .48, 1.65);

  // Terracotta shop canopy wraps the front and sides as in the source model.
  const canopyY = 2.51, front = ez, wallFront = frontWall + .035;
  box(AWNING, 0, canopyY, (wallFront + front - .01) / 2, row.w, .15, front - wallFront + .01);
  for (const side of [-1, 1]) box(AWNING, side * (ex - .115), canopyY, -.10,
    .23, .15, row.d - .22);
  for (let i = 0; i < 13; i++) {
    const x = -2.74 + i * .456;
    box(STRIPE, x, canopyY + .079, (wallFront + front - .01) / 2, .205, .008, front - wallFront - .02);
    box(STRIPE, x, canopyY - .085, front - .055, .205, .12, .018);
  }
  box(AWNING, 0, canopyY - .085, front - .045, row.w, .13, .04);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) {
      const z = -2.22 + i * .53;
      box(STRIPE, side * (ex - .115), canopyY + .079, z, .21, .008, .24);
    }
    box(AWNING, side * (ex - .115), canopyY - .085, -.10, .035, .13, row.d - .22);
  }
  for (const x of [-2.72, 2.72]) for (const z of [-2.36, 2.36]) {
    box(METAL, x, 1.28, z, .085, 2.42, .085);
    box(TRIM, x, 2.47, z, .15, .065, .15);
    box(METAL, x, .12, z, .16, .07, .16);
  }
  // Small rear return of the original shop canopy.
  box(AWNING, 0, 2.52, -2.48, 1.70, .13, .24);
  for (const x of [-.80, .80]) box(METAL, x, 1.27, -2.48, .06, 2.45, .06);

  // Upper storey: three opaque, curtained windows with substantial sills and cross rails.
  for (const x of [-1.82, 0, 1.82]) {
    const y = 3.68, w = 1.24, h = 1.05, z = 2.145;
    box(SHADOW, x, y, 2.128, w + .14, h + .14, .045);
    decal(GLASS, x, y, z, w, h, '+z');
    for (const s of [-1, 1]) box(TRIM, x + s * (w / 2 + .045), y, 2.18, .075, h + .15, .085);
    for (const yy of [y - h / 2 - .045, y + h / 2 + .045]) box(TRIM, x, yy, 2.18, w + .15, .075, .085);
    box(METAL, x, y, 2.19, .045, h, .045);
    box(TRIM, x, y - .08, 2.19, w, .045, .045);
    roundedBox(STONE, x, y - h / 2 - .105, 2.205, w + .27, .095, .23, .018, soft);
  }
  // A small round attic vent sits in the front gable, just below the roofline.
  cylinder(TRIM, 0, 5.35, .666, .12, .035, { axis: 'z', seg: 10, res: 8 });
  cylinder(METAL, 0, 5.35, .690, .075, .025, { axis: 'z', seg: 8, res: 8 });

  // Two wide shop windows; appliance displays sit just proud of the opaque glass texture.
  for (const [x, w] of [[-1.60, 1.82], [1.48, 1.78]]) {
    const y = 1.33, h = 1.56;
    box(SHADOW, x, y, 2.128, w + .12, h + .13, .045);
    decal(GLASS, x, y, 2.151, w, h, '+z');
    for (const s of [-1, 1]) box(TRIM, x + s * (w / 2 + .035), y, 2.18, .07, h + .12, .08);
    for (const yy of [y - h / 2 - .035, y + h / 2 + .035]) box(TRIM, x, yy, 2.18, w + .12, .07, .08);
    box(METAL, x, y, 2.19, .045, h, .045);
    box(TRIM, x, y - .13, 2.19, w, .045, .045);
    roundedBox(STONE, x, .47, 2.215, w + .24, .10, .24, .018, soft);
    box(TRIM, x, .78, 2.193, w - .16, .055, .075);
  }
  // Distinct TV, washer, refrigerator and outdoor-unit display panels for the appliance shop.
  roundedBox(METAL, -1.60, 1.39, 2.174, 1.04, .66, .045, .018, soft);
  crop(ATLAS, -1.60, 1.39, 2.199, 1.00, .61, '+z', [0, 0, 128, 96]);
  box(METAL, -1.90, .93, 2.196, .08, .16, .06);
  box(METAL, -1.30, .93, 2.196, .08, .16, .06);
  roundedBox(M['white enamel'], 1.04, 1.22, 2.174, .55, .77, .045, .02, soft);
  crop(ATLAS, 1.04, 1.22, 2.199, .52, .71, '+z', [128, 0, 128, 96]);
  roundedBox(M['mint enamel'], 1.88, 1.34, 2.174, .47, 1.10, .045, .02, soft);
  crop(ATLAS, 1.88, 1.34, 2.199, .44, 1.04, '+z', [0, 96, 128, 96]);
  box(TRIM, 1.84, 1.27, 2.207, .018, .22, .025);
  box(TRIM, 1.92, 1.27, 2.207, .018, .22, .025);

  // Door aligns exactly to the catalog's front entrance and is kept clear of the canopy posts.
  const doorX = row.entrance.x, doorZ = row.entrance.z;
  box(SHADOW, doorX, 1.19, 2.137, .99, 2.08, .055);
  for (const s of [-1, 1]) box(TRIM, doorX + s * .475, 1.20, doorZ + .005, .075, 2.12, .095);
  box(TRIM, doorX, 2.25, doorZ + .005, 1.02, .075, .095);
  box(METAL, doorX, 1.18, doorZ - .035, .84, 1.99, .07);
  decal(GLASS, doorX, 1.34, doorZ + .004, .70, 1.52, '+z');
  box(METAL, doorX, .345, doorZ + .012, .84, .30, .075);
  box(TRIM, doorX, 1.15, doorZ + .012, .72, .045, .055);
  box(METAL, doorX, 1.035, doorZ + .055, .47, .034, .025);
  for (const x of [doorX - .21, doorX + .21]) box(M['brass handles'], x, 1.035, doorZ + .052, .026, .065, .025);
  roundedBox(TRIM, doorX, 1.78, doorZ + .025, .40, .15, .025, .012, soft);
  crop(ATLAS, doorX, 1.78, doorZ + .043, .36, .11, '+z', [0, 192, 128, 32]);
  crop(ATLAS, doorX, 2.28, doorZ + .056, .30, .12, '+z', [0, 224, 64, 32]);
  roundedBox(STONE, doorX, .045, front - .19, 1.18, .09, .34, .018, soft);
  roundedBox(STONE, doorX, .11, doorZ + .18, 1.02, .09, .34, .018, soft);
  for (const x of [doorX - .58, doorX + .58]) {
    box(SHADOW, x, 2.09, 2.22, .13, .25, .10);
    roundedBox(M['warm wall light'], x, 2.09, 2.28, .09, .17, .035, .012, soft);
    box(M['brass handles'], x, 1.98, 2.30, .13, .035, .08);
  }

  // A centered, readable Korean fascia, mounted above the canopy under the upper windows.
  box(METAL, 0, 2.91, 2.19, 2.82, .64, .16);
  roundedBox(TRIM, 0, 2.91, 2.285, 2.76, .58, .045, .022, soft);
  decal(SIGN, 0, 2.91, 2.312, 2.68, .52, '+z');
  // Small blade sign at the left corner and a service-hours decal by the entrance.
  box(METAL, -2.48, 2.97, 2.20, .055, .48, .08);
  box(TRIM, -2.48, 2.76, 2.28, .43, .40, .06);
  decal(SIGN, -2.48, 2.76, 2.315, .37, .34, '+z');
  box(TRIM, .51, 1.78, 2.19, .34, .23, .06);
  crop(ATLAS, .51, 1.78, 2.226, .29, .17, '+z', [0, 192, 128, 32]);

  // Side glazing and small room details make the wraparound shop read from the street corner.
  const sideWindow = (side, z, y, w, h) => {
    const x = side * 2.695, face = side > 0 ? '+x' : '-x';
    box(SHADOW, x, y, z, .045, h + .13, w + .13);
    decal(GLASS, side * 2.723, y, z, w, h, face);
    for (const s of [-1, 1]) box(TRIM, side * 2.75, y, z + s * (w / 2 + .035), .09, h + .12, .075);
    for (const yy of [y - h / 2 - .035, y + h / 2 + .035]) box(TRIM, side * 2.75, yy, z, .09, .07, w + .12);
    box(TRIM, side * 2.76, y, z, .07, h, .04);
    roundedBox(STONE, side * 2.77, y - h / 2 - .09, z, .21, .08, w + .24, .016, soft);
  };
  sideWindow(1, 1.20, 1.34, .88, 1.00);
  sideWindow(1, -.75, 1.34, .88, 1.00);
  sideWindow(-1, .62, 3.57, 1.15, .96);
  crop(ATLAS, 2.779, 1.34, 1.20, .75, .86, '+x', [128, 96, 128, 96]);
  crop(ATLAS, 2.779, 1.34, -.75, .75, .86, '+x', [128, 0, 128, 96]);

  // Rooftop tank and capped vents are rooted on the flat deck, tucked beside the stair room.
  box(METAL, -2.10, 4.86, -1.22, .54, .10, .54);
  cylinder(M['white enamel'], -2.10, 5.09, -1.22, .25, .40, { seg: 10, res: 8 });
  cylinder(TRIM, -2.10, 5.30, -1.22, .26, .045, { seg: 10, res: 8 });
  cylinder(METAL, -2.10, 4.87, -1.22, .28, .035, { seg: 10, res: 8 });
  cylinder(METAL, 2.06, 4.99, -1.26, .085, .42, { seg: 8, res: 8 });
  cylinder(TRIM, 2.06, 5.21, -1.26, .13, .035, { seg: 8, res: 8 });
  cylinder(METAL, 2.06, 5.24, -1.26, .16, .035, { seg: 8, res: 8 });

  // Rain gutters and attached downpipes, including straps, on both side elevations.
  for (const side of [-1, 1]) {
    box(METAL, side * 2.65, 4.46, -.10, .075, .055, 4.46);
    cylinder(METAL, side * 2.69, 2.28, -2.18, .035, 4.18, { seg: 8, res: 8 });
    for (const y of [.48, 1.58, 2.68, 3.78]) box(TRIM, side * 2.72, y, -2.18, .10, .035, .095);
  }
  // A wall-mounted condenser on brackets with a visible service conduit.
  for (const z of [-1.67, -1.08]) {
    box(METAL, 2.76, 1.45, z, .18, .05, .055);
    box(METAL, 2.70, 1.53, z, .05, .18, .055);
  }
  roundedBox(M['white enamel'], 2.78, 1.76, -1.37, .34, .48, .82, .025, soft);
  crop(ATLAS, 2.958, 1.76, -1.37, .78, .40, '+x', [128, 96, 128, 96]);
  box(METAL, 2.70, 1.20, -.88, .055, 1.08, .06);
  box(METAL, 2.70, 1.78, -.96, .055, .06, .22);

  // Rear service entrance and a little wall utility cabinet; both sit against the back wall.
  box(SHADOW, .42, 1.16, -2.337, .96, 2.02, .04);
  box(METAL, .42, 1.16, -2.36, .78, 1.92, .045);
  for (const x of [.01, .83]) box(TRIM, x, 1.17, -2.38, .065, 2.05, .07);
  box(TRIM, .42, 2.19, -2.38, .90, .075, .07);
  box(M['brass handles'], .18, 1.11, -2.405, .03, .18, .04);
  box(STONE, .42, .06, -2.43, 1.0, .12, .25);
  box(METAL, -1.34, 1.24, -2.374, .42, .50, .09);
  box(TRIM, -1.34, 1.24, -2.43, .34, .40, .02);
  crop(ATLAS, -1.34, 1.24, -2.448, .27, .12, '-z', [64, 224, 64, 32]);

  // Grounded street furniture, a bin, repair board, and leafy planters flank the doorway.
  for (const z of [2.28, 2.38, 2.48]) box(M['timber'], -2.05, .39, z, .86, .045, .07);
  for (const x of [-2.38, -1.72]) {
    box(METAL, x, .22, 2.38, .045, .38, .17);
    box(METAL, x, .48, 2.28, .045, .18, .045);
  }
  box(METAL, 1.98, .32, 2.25, .43, .63, .38);
  box(TRIM, 1.98, .66, 2.25, .48, .055, .42);
  box(METAL, 1.98, .43, 2.045, .17, .06, .025);
  box(M['timber'], .95, .38, 2.42, .72, .07, .24);
  for (const x of [.68, 1.22]) box(METAL, x, .20, 2.42, .045, .33, .19);
  // Two small grounded delivery cartons make the shop's service role visible at street level.
  for (const x of [1.28, 1.68]) {
    box(M['timber'], x, .17, 2.40, .29, .26, .27);
    box(TRIM, x, .315, 2.40, .33, .035, .30);
    crop(ATLAS, x, .18, 2.542, .18, .09, '+z', [64, 224, 64, 32]);
  }
  // Two terracotta pots with low, broad leaves; their bases touch the paving.
  for (const x of [-2.53, 2.53]) {
    cylinder(M['plant pot'], x, .15, 2.42, .13, .30, { seg: 10, res: 8 });
    cylinder(M['plant pot'], x, .30, 2.42, .15, .05, { seg: 10, res: 8 });
    cylinder(M.soil, x, .328, 2.42, .12, .012, { seg: 10, res: 8 });
    cylinder(M['leaf green'], x, .45, 2.42, .018, .24, { seg: 8, res: 8 });
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      const leaf = roundedBox(i % 2 ? M['leaf light'] : M['leaf green'],
        x + Math.cos(a) * .07, .51 + (i % 2) * .025, 2.42 + Math.sin(a) * .045,
        .15, .22, .085, .025, soft);
      transform(leaf, { rotZ: Math.cos(a) * -18, rotY: i * 72, about: [x, .38, 2.42] });
    }
  }

  return { materials, textures, bake: { rays: 48, far: .85, strength: .48 } };
}
