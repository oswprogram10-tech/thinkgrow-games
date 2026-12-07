// 빙상장 B: keep the original broad gabled rink hall, the low offset entry wing,
// and its generous front canopy, then give the neighbourhood ice centre a lived-in facade.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => v * k / 255), 1];
const ink = (c, k = 1) => `rgb(${c.map((v) => Math.round(v * k)).join(',')})`;
const soft = { seg: 1, res: 12 };
const tube = { seg: 8, res: 8 };

function patch(mat, x, y, z, w, h, facing, rect, size = [512, 512]) {
  const p = decal(mat, x, y, z, w, h, facing);
  if (rect) {
    const [rx, ry, rw, rh] = rect, [tw, th] = size;
    const u0 = (rx + 0.5) / tw, u1 = (rx + rw - 0.5) / tw;
    const v0 = (ry + 0.5) / th, v1 = (ry + rh - 0.5) / th;
    p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  }
  return p;
}

async function rinkAtlas() {
  const c = (name, k = 1) => ink(P[name], k);
  const wood = ink(WOODS.oak.base);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${c('ivory')}"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
      <rect x="4" y="4" width="504" height="102" rx="14" fill="${c('teal')}"/>
      <rect x="11" y="11" width="490" height="88" rx="10" fill="none" stroke="${c('butter')}" stroke-width="3"/>
      <circle cx="52" cy="55" r="30" fill="${c('sky')}"/>
      <path d="M30 67Q52 37 74 67M38 51H66M52 37V75" fill="none" stroke="${c('ivory')}" stroke-width="5" stroke-linecap="round"/>
      <text x="292" y="61" font-size="48" font-weight="bold" fill="${c('ivory')}">빙상장</text>
      <text x="292" y="87" font-size="16" fill="${c('butter')}">우리 동네 스케이트 · ICE SPORTS B</text>

      <g transform="translate(0 116)">
        <rect width="256" height="150" fill="${c('sky')}"/>
        <path d="M0 99Q65 79 128 100T256 94V150H0Z" fill="${c('teal', .72)}"/>
        <path d="M0 108H256M0 126H256" stroke="${c('ivory')}" stroke-width="3" opacity=".8"/>
        <circle cx="48" cy="50" r="18" fill="${c('peach')}"/>
        <path d="M48 68L31 105L68 105M46 77L77 88M37 85L15 79M62 67L85 45" fill="none" stroke="${c('navy')}" stroke-width="8" stroke-linecap="round"/>
        <path d="M29 110H79" stroke="${c('ivory')}" stroke-width="4"/>
        <text x="128" y="140" font-size="20" fill="${c('ivory')}">즐거운 링크</text>
      </g>
      <g transform="translate(256 116)">
        <rect width="256" height="150" fill="${c('cream')}"/>
        <rect x="24" y="25" width="84" height="86" rx="6" fill="${c('navy')}"/>
        <path d="M42 42H91M42 61H91M42 80H91" stroke="${c('ivory')}" stroke-width="6"/>
        <path d="M49 40V91M69 40V91M89 40V91" stroke="${c('teal')}" stroke-width="5"/>
        <path d="M148 104Q182 32 216 104" fill="none" stroke="${c('teal')}" stroke-width="10"/>
        <path d="M157 91L172 71L185 86L203 56" fill="none" stroke="${c('peach')}" stroke-width="6"/>
        <text x="168" y="136" font-size="20" fill="${c('navy')}">대여 · 탈의실</text>
      </g>

      <rect x="6" y="278" width="116" height="104" rx="8" fill="${c('navy')}"/>
      <text x="64" y="307" font-size="17" fill="${c('ivory')}">스포츠로</text><text x="64" y="358" font-size="39" fill="${c('ivory')}">12-3</text>
      <rect x="132" y="278" width="116" height="104" rx="8" fill="${c('butter')}"/>
      <text x="190" y="319" font-size="23" fill="${c('navy')}">입구</text><text x="190" y="351" font-size="14" fill="${c('navy')}">어서 오세요</text>
      <rect x="258" y="278" width="116" height="104" rx="8" fill="${c('mint')}"/>
      <text x="316" y="315" font-size="18" fill="${c('navy')}">운영시간</text><text x="316" y="347" font-size="17" fill="${c('navy')}">09:00~21:00</text>
      <rect x="384" y="278" width="122" height="104" rx="8" fill="${c('peach')}"/>
      <path d="M411 344H479M420 329H470" stroke="${c('teal')}" stroke-width="8"/>
      <text x="445" y="312" font-size="17" fill="${c('navy')}">분리수거</text>

      <rect x="6" y="396" width="500" height="108" rx="8" fill="${c('ivory')}" stroke="${c('teal')}" stroke-width="4"/>
      <path d="M29 475L56 421L82 475M42 458H70" fill="none" stroke="${c('teal')}" stroke-width="6"/>
      <text x="293" y="443" font-size="26" fill="${c('navy')}">빙상교실 · 주말 강습</text>
      <text x="293" y="475" font-size="17" fill="${wood}">초보 환영 · 안전하게 즐겨요</text>
    </g>
  </svg>`, 512, 512);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const ex = row.entrance.x, ez = row.entrance.z;
  const halfW = W / 2, halfD = D / 2;
  const back = -halfD + 0.19;
  const mainFront = 3.34;
  const roofBack = -4.88;
  const roofFront = 3.33;
  const roofZ = (roofBack + roofFront) / 2;
  const roofDepth = roofFront - roofBack;

  const textures = [
    await plasterTexture(P.cream, { size: 256, seed: 301 }),
    await brickTexture(P.sand, { size: 256, rows: 10, mortar: P.ivory, seed: 302 }),
    await roofTexture(P.navy, { size: 256, rows: 9, seed: 303 }),
    await glassTexture({ size: 128, tint: P.sky, curtain: P.ivory, seed: 304 }),
    await rinkAtlas(),
  ];
  const materials = [];
  const tex = (name, texture) => materials.push({ name, texture }) - 1;
  const col = (name, color, k = 1) => materials.push({ name, color: rgb(color, k) }) - 1;
  const wall = tex('Warm cream rink plaster', 0);
  const brick = tex('Sand brick base', 1);
  const roof = tex('Blue grey rink roof', 2);
  const glass = tex('Opaque reflected rink glass', 3);
  const atlas = tex('Korean ice rink signs and room scenes', 4);
  const ivory = col('Ivory frames and coping', P.ivory);
  const teal = col('Teal painted joinery', P.teal, .82);
  const sage = col('Sage awnings', P.sage, .90);
  const navy = col('Navy structure and recesses', P.navy, .88);
  const dark = col('Deep window recess', P.charcoal, .82);
  const steel = col('Soft galvanized steel', P.steel);
  const brass = col('Brass handles and lamps', P.brass);
  const stone = col('Warm paving stone', P.warmGrey);
  const wood = col('Oak street furniture', WOODS.oak.base);
  const clay = col('Terracotta pots', P.clay);
  const leaf = col('Sage foliage', P.sage, .78);
  const mint = col('Mint foliage and bins', P.mint, .86);
  const peach = col('Peach safety accents', P.peach);

  // Original massing: a broad single rink hall with a lower front-left lobby wing.
  box(stone, 0, .08, 0, W, .16, D);
  box(brick, 0, .38, (back + mainFront) / 2, W - .18, .48, mainFront - back + .02, { uv: 1.8 });
  box(wall, 0, 2.08, (back + mainFront) / 2, W - .24, 3.60, mainFront - back, { uv: 2.2, res: 1.4 });
  box(ivory, 0, .68, (back + mainFront) / 2, W - .12, .06, mainFront - back + .08);

  // The characteristic gable roof spans the tall hall, leaving the front lobby visible.
  const roofH = .92, slab = .085;
  const eave = H - roofH - slab * Math.cos(Math.atan2(roofH, roofDepth / 2)) / 2 - .025;
  prism(roof, wall, 0, eave, roofZ, W - .045, roofDepth, roofH, { ridge: 'x', slab, uv: 2.1, res: 1.1 });
  box(navy, 0, eave - .018, roofBack + .025, W - .04, .12, .08);
  box(navy, 0, eave - .018, roofFront - .025, W - .04, .12, .08);
  box(navy, 0, H - .025, roofZ, W - .1, .05, .12);

  // Low entrance wing and its brick plinth preserve the original offset pavilion silhouette.
  const wingBack = 2.73, wingFront = ez - .04, wingW = 6.52;
  const wingZ = (wingBack + wingFront) / 2;
  box(stone, ex, .09, wingZ, wingW + .12, .18, wingFront - wingBack + .10);
  box(brick, ex, .39, wingZ, wingW, .46, wingFront - wingBack, { uv: 1.6 });
  box(wall, ex, 1.36, wingZ, wingW - .06, 2.02, wingFront - wingBack, { uv: 1.7, res: 1.0 });
  box(ivory, ex, .66, wingZ, wingW + .04, .06, wingFront - wingBack + .05);
  box(teal, ex, 2.42, wingZ, wingW + .12, .10, wingFront - wingBack + .08);
  box(ivory, ex, 2.51, wingZ, wingW + .16, .045, wingFront - wingBack + .11);

  // A small pitched cap and projecting striped awning sit on the low lobby.
  box(navy, ex, 2.72, wingZ, wingW + .18, .10, wingFront - wingBack + .18);
  const awningW = 5.25, awningD = .58, awningZ = ez + .10;
  const awning = roundedBox(sage, ex, 2.59, awningZ, awningW, .10, awningD, .028, soft);
  transform(awning, { rotX: 7, about: [ex, 2.59, awningZ] });
  for (let i = 0; i < 10; i += 2) {
    const stripe = box(ivory, ex - awningW / 2 + (i + .5) * awningW / 10, 2.648, awningZ, awningW / 10, .008, awningD - .035);
    transform(stripe, { rotX: 7, about: [ex, 2.59, awningZ] });
  }
  box(teal, ex, 2.49, ez + .035, awningW, .14, .065);
  for (const x of [ex - 2.1, ex + 2.1]) {
    const brace = box(navy, x, 2.34, ez + .17, .04, .04, .47);
    transform(brace, { rotX: -30, about: [x, 2.34, ez + .17] });
  }

  function frontWindow(x, y, w, h, scene) {
    const z = wingFront - .015;
    box(dark, x, y, z, w + .16, h + .16, .11);
    patch(glass, x, y, z + .062, w, h, '+z');
    if (scene !== null) patch(atlas, x, y - .04, z + .068, w - .10, h - .12, '+z', scene, [512, 512]);
    for (const s of [-1, 1]) {
      box(ivory, x + s * (w / 2 + .035), y, z + .09, .065, h + .18, .09);
      box(ivory, x, y + s * (h / 2 + .035), z + .09, w + .18, .065, .09);
    }
    box(teal, x, y, z + .105, .04, h, .045);
    box(ivory, x, y - h / 2 - .12, z + .09, w + .27, .09, .24);
    box(sage, x, y + h / 2 + .13, z + .05, w + .23, .07, .16);
  }
  const rinkScene = [0, 116, 256, 150];
  const lockerScene = [256, 116, 256, 150];
  frontWindow(-3.63, 1.34, 1.55, 1.28, rinkScene);
  frontWindow(-.03, 1.34, 1.55, 1.28, lockerScene);

  // Full-height glazed entrance sits precisely on the supplied +z doorway.
  const doorY = 1.18, doorW = .98, doorH = 2.08;
  box(dark, ex, doorY, ez - .045, doorW + .16, doorH + .16, .13);
  box(teal, ex, doorY, ez - .005, doorW, doorH, .065);
  decal(glass, ex, 1.43, ez + .034, .77, 1.30, '+z');
  for (const sx of [-1, 1]) box(ivory, ex + sx * .51, doorY, ez + .038, .055, 2.18, .08);
  box(ivory, ex, 2.19, ez + .038, 1.08, .06, .08);
  box(ivory, ex, 1.20, ez + .046, .045, 1.92, .045);
  box(brass, ex + .28, 1.08, ez + .092, .035, .34, .045);
  box(brass, ex + .28, .97, ez + .094, .25, .032, .04);
  patch(atlas, ex, 1.64, ez + .09, .43, .22, '+z', [132, 278, 116, 104]);
  box(stone, ex, .055, ez + .18, 1.42, .11, .45);
  box(ivory, ex, .145, ez + .08, 1.25, .075, .28);
  box(stone, ex, .20, ez + .335, 1.15, .10, .23);

  // Oversized name board, number plate and warm entry lamp make the door legible at street distance.
  for (const x of [ex - 2.20, ex + 2.20]) box(navy, x, 2.93, wingFront + .025, .07, .48, .10);
  roundedBox(teal, ex, 3.10, wingFront + .055, 4.62, .72, .14, .045, soft);
  patch(atlas, ex, 3.10, wingFront + .132, 4.48, .62, '+z', [0, 0, 512, 106]);
  box(navy, ex + .74, 2.03, wingFront + .07, .42, .38, .10);
  patch(atlas, ex + .74, 2.03, wingFront + .128, .34, .30, '+z', [6, 278, 116, 104]);
  box(navy, ex - .88, 2.04, wingFront + .09, .18, .30, .14);
  roundedBox(brass, ex - .88, 2.04, wingFront + .175, .16, .17, .05, .018, soft);
  box(ivory, ex - .88, 2.04, wingFront + .205, .10, .11, .012);

  // Tall clerestory windows on the long side read as the open skating hall inside.
  function sideWindow(s, z, scene) {
    const x = s * (halfW - .20), y = 2.38, w = 1.34, h = 1.12, f = s > 0 ? '+x' : '-x';
    box(dark, x - s * .02, y, z, .12, h + .16, w + .16);
    decal(glass, x + s * .068, y, z, w, h, f);
    if (scene) patch(atlas, x + s * .076, y - .03, z, w - .10, h - .12, f, scene);
    for (const t of [-1, 1]) {
      box(ivory, x + s * .105, y, z + t * (w / 2 + .035), .10, h + .19, .065);
      box(ivory, x + s * .105, y + t * (h / 2 + .035), z, .10, .065, w + .18);
    }
    box(teal, x + s * .115, y, z, .05, h, .04);
    box(ivory, x + s * .10, y - h / 2 - .12, z, .12, .09, w + .26);
  }
  for (const [i, z] of [-3.35, -1.55, .25, 2.05].entries()) sideWindow(1, z, i % 2 ? lockerScene : rinkScene);
  for (const [i, z] of [-3.12, -1.30, .48, 2.24].entries()) sideWindow(-1, z, i % 2 ? rinkScene : lockerScene);

  // Rear high windows, a service door, and a small ice-safety mural keep the back from being blank.
  for (const x of [-3.20, -.95, 1.30, 3.55]) {
    const z = back - .045;
    box(dark, x, 2.26, z, 1.32, .82, .10);
    decal(glass, x, 2.26, z - .058, 1.14, .64, '-z');
    for (const s of [-1, 1]) {
      box(ivory, x + s * .61, 2.26, z - .09, .06, .88, .07);
      box(ivory, x, 2.26 + s * .37, z - .09, 1.28, .06, .07);
    }
    box(ivory, x, 1.80, z - .025, 1.42, .085, .18);
  }
  box(dark, 4.28, 1.18, back - .05, 1.02, 1.98, .12);
  box(teal, 4.28, 1.18, back - .105, .82, 1.82, .065);
  decal(glass, 4.28, 1.48, back - .144, .62, 1.00, '-z');
  box(brass, 4.52, 1.05, back - .10, .035, .34, .05);
  patch(atlas, -1.90, 3.22, back - .10, 1.70, .27, '-z', [6, 396, 500, 108]);

  // Roof services: a grounded condenser, squat ice-plant vents and a compact water tank.
  const acX = 5.28, acZ = -2.18;
  box(stone, acX - .08, .10, acZ, .38, .20, .62);
  roundedBox(ivory, acX - .08, .54, acZ, .30, .72, .56, .035, soft);
  cylinder(dark, acX - .08, .55, acZ + .29, .16, .025, { axis: 'z', seg: 12, res: 4 });
  cylinder(steel, acX - .08, .55, acZ + .31, .075, .022, { axis: 'z', seg: 8, res: 4 });
  for (let i = -2; i <= 2; i++) box(steel, acX - .08 + i * .045, .55, acZ + .325, .014, .34, .014);
  box(steel, acX - .29, .84, acZ - .30, .04, 1.15, .04);
  for (const y of [.35, .72]) box(navy, acX - .08, y, acZ - .31, .22, .025, .025);

  const roofSurface = z => eave + roofH * (1 - Math.abs(z - roofZ) / (roofDepth / 2));
  for (const [x, z] of [[-3.55, -3.42], [2.95, -2.62]]) {
    const surface = roofSurface(z);
    box(navy, x, surface + .035, z, .42, .07, .42);
    cylinder(steel, x, surface + .17, z, .12, .24, tube);
    cylinder(navy, x, surface + .32, z, .19, .07, { seg: 10, res: 5 });
    box(ivory, x, surface + .077, z, .26, .035, .26);
  }
  const tankX = 3.28, tankZ = -3.80, tankBase = roofSurface(tankZ);
  for (const x of [tankX - .25, tankX + .25]) box(steel, x, tankBase + .18, tankZ, .10, .36, .48);
  cylinder(steel, tankX, tankBase + .28, tankZ, .42, .56, { seg: 12, res: 5 });
  for (const y of [tankBase + .04, tankBase + .56]) cylinder(ivory, tankX, y, tankZ, .43, .035, { seg: 12, res: 5 });
  cylinder(teal, tankX, 4.8673, tankZ, .44, .062, { seg: 12, res: 5 });

  // Gutters and clipped downpipes follow the back corners of the hall.
  for (const x of [-halfW + .16, halfW - .16]) {
    cylinder(teal, x, 1.96, back - .06, .038, 3.55, tube);
    cylinder(teal, x, .18, back - .08, .04, .18, { ...tube, axis: 'z' });
    for (const y of [.48, 1.65, 2.78, 3.48]) box(steel, x, y, back - .05, .12, .045, .12);
    cylinder(teal, x, 3.75, back - .10, .038, .14, { ...tube, axis: 'z' });
  }

  // Small forecourt: a waiting bench, bicycle hoops, planters and two recycling bins.
  const benchX = 2.82, benchZ = 3.83;
  for (const x of [benchX - .58, benchX + .58]) {
    box(navy, x, .25, benchZ, .08, .50, .32);
    box(navy, x, .63, benchZ - .14, .06, .62, .05);
  }
  for (const z of [benchZ - .15, benchZ, benchZ + .15]) roundedBox(wood, benchX, .49, z, 1.48, .075, .11, .018, soft);
  for (const y of [.73, .88]) box(wood, benchX, y, benchZ - .16, 1.48, .10, .055);

  for (const z of [3.12, 3.62]) {
    box(steel, 4.56, .30, z - .20, .04, .60, .04);
    box(steel, 4.56, .30, z + .20, .04, .60, .04);
    roundedBox(steel, 4.56, .64, z, .05, .05, .46, .023, soft);
    box(stone, 4.56, .025, z - .20, .15, .05, .15);
    box(stone, 4.56, .025, z + .20, .15, .05, .15);
  }

  function plant(x, z, scale = 1) {
    const potH = .38 * scale, r = .22 * scale;
    cylinder(clay, x, potH / 2, z, r, potH, { ...tube, seg: 9 });
    cylinder(clay, x, potH + .02, z, r * 1.08, .07 * scale, { ...tube, seg: 9 });
    cylinder(navy, x, potH + .06, z, r * .80, .018, tube);
    for (const [dx, dz, h, mat] of [[-.08, 0, .30, leaf], [.08, .02, .25, mint], [0, -.07, .40, leaf]]) {
      const p = roundedBox(mat, 0, 0, 0, .18 * scale, h * scale, .15 * scale, .04 * scale, soft);
      transform(p, { rotZ: dx * 90, move: [x + dx * scale, potH + h * scale / 2, z + dz * scale] });
    }
  }
  plant(-4.72, 4.55, .92);
  plant(.70, 4.56, .78);
  plant(4.86, 4.45, .86);

  for (const [x, mat] of [[4.55, mint], [5.02, sage]]) {
    roundedBox(mat, x, .32, 4.54, .36, .64, .38, .04, soft);
    box(ivory, x, .66, 4.54, .39, .07, .41);
    box(dark, x, .46, 4.745, .18, .08, .02);
    patch(atlas, x, .34, 4.748, .23, .15, '+z', [384, 278, 122, 104]);
  }

  // A low A-frame lesson board gives the lobby a human scale without blocking the door.
  const boardX = -4.03, boardZ = 4.66;
  for (const s of [-1, 1]) for (const x of [boardX - .20, boardX + .20]) {
    const leg = box(wood, x, .40, boardZ + s * .10, .045, .80, .055);
    transform(leg, { rotX: s * 12, about: [x, .40, boardZ + s * .10] });
  }
  box(wood, boardX, .61, boardZ + .13, .58, .58, .06);
  patch(atlas, boardX, .61, boardZ + .164, .49, .50, '+z', [132, 278, 116, 104]);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .43 } };
}
