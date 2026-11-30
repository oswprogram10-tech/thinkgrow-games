// 피트니스센터 B: original gabled hall, low offset entry pavilion and sage awning.
// Dimensions and the door location follow this variant's actual catalog entrance.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, brickTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const css = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const font = 'WenQuanYi Zen Hei, sans-serif';
const soft = { seg: 1, res: 4 };

function patch(mat, x, y, z, w, h, facing, rect, size) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [rx, ry, rw, rh] = rect, [tw, th] = size;
  const u0 = (rx + .5) / tw, u1 = (rx + rw - .5) / tw;
  const v0 = (ry + .5) / th, v1 = (ry + rh - .5) / th;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

async function gymArtwork() {
  const navy = css(P.navy), teal = css(P.teal, .75), cream = css(P.ivory);
  const steel = css(P.steel), sky = css(P.sky), sand = css(P.sand);
  const charcoal = css(P.charcoal), peach = css(P.peach), lilac = css(P.lilac);
  const card = (x, title, art) => `<g transform="translate(${x} 96)">
    <rect width="128" height="160" fill="${sky}"/>
    <path d="M0 111L128 100V160H0Z" fill="${sand}"/>
    <path d="M9 13H119M9 23H119" stroke="${cream}" stroke-width="4" opacity=".65"/>
    <path d="M15 103L113 94V35H15Z" fill="${cream}" opacity=".25"/>
    ${art}
    <path d="M15 8H32L0 91V55M99 0H113L52 130H39Z" fill="${cream}" opacity=".23"/>
    <rect y="134" width="128" height="26" fill="${cream}"/>
    <text x="64" y="152" text-anchor="middle" font-family="${font}" font-size="16" fill="${teal}">${title}</text>
  </g>`;
  const cardio = `<path d="M13 111L82 105L105 117L34 124Z" fill="${charcoal}"/>
    <path d="M20 109L79 104L89 109L31 116Z" fill="${steel}"/>
    <path d="M78 103L76 59L99 56L100 105M74 75L55 78" fill="none" stroke="${navy}" stroke-width="6"/>
    <rect x="69" y="44" width="34" height="19" rx="3" fill="${teal}"/>
    <path d="M75 51H96" stroke="${cream}" stroke-width="3"/>
    <rect x="109" y="92" width="9" height="22" rx="3" fill="${peach}"/>`;
  const weights = `<path d="M20 117V44M106 117V44M20 45H106" fill="none" stroke="${navy}" stroke-width="5"/>
    <path d="M13 60H113" stroke="${steel}" stroke-width="5"/>
    <path d="M28 47V74M38 50V71M88 50V71M98 47V74" stroke="${charcoal}" stroke-width="7"/>
    <path d="M43 106L91 101" stroke="${teal}" stroke-width="12"/>
    <path d="M49 109V122M85 105V118" stroke="${navy}" stroke-width="5"/>`;
  const yoga = `<path d="M12 116L89 101L117 117L41 131Z" fill="${teal}"/>
    <circle cx="91" cy="87" r="24" fill="${lilac}"/>
    <path d="M69 91Q91 71 113 91" fill="none" stroke="${cream}" stroke-width="3"/>
    <rect x="25" y="68" width="16" height="38" rx="7" fill="${peach}"/>
    <rect x="43" y="76" width="13" height="30" rx="6" fill="${cream}"/>
    <path d="M20 48H59M27 41V56M52 41V56" stroke="${navy}" stroke-width="6"/>`;
  const lockers = `<rect x="16" y="37" width="95" height="81" rx="3" fill="${cream}"/>
    <path d="M47 39V117M79 39V117" stroke="${steel}" stroke-width="3"/>
    <path d="M36 66V81M68 66V81M100 66V81" stroke="${navy}" stroke-width="3"/>
    <path d="M24 48H40M55 48H72M87 48H104" stroke="${teal}" stroke-width="3"/>
    <rect x="24" y="108" width="77" height="10" rx="3" fill="${sand}"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${cream}"/>
    <rect width="512" height="96" rx="8" fill="${teal}"/>
    <rect x="5" y="5" width="502" height="86" rx="6" fill="none" stroke="${cream}" stroke-width="2"/>
    <circle cx="51" cy="48" r="32" fill="${css(P.butter)}"/>
    <path d="M29 48H73M36 34V62M66 34V62M29 39V57M73 39V57" stroke="${teal}" stroke-width="7" stroke-linecap="round"/>
    <text x="293" y="53" text-anchor="middle" font-family="${font}" font-size="48" font-weight="bold" fill="${cream}">피트니스센터</text>
    <text x="291" y="79" text-anchor="middle" font-family="${font}" font-size="17" fill="${css(P.butter)}">우리 동네 건강한 하루 · 헬스 · 요가</text>
    ${card(0, '유산소 운동', cardio)}${card(128, '웨이트 운동', weights)}
    ${card(256, '스트레칭', yoga)}${card(384, '탈의실', lockers)}
  </svg>`, 512, 256);
}

async function neighborhoodSigns() {
  const navy = css(P.navy), teal = css(P.teal, .75), ivory = css(P.ivory);
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <g font-family="${font}" text-anchor="middle">
      <rect width="128" height="128" fill="${navy}"/>
      <text x="64" y="39" font-size="18" fill="${ivory}">건강길</text>
      <text x="64" y="91" font-size="46" font-weight="bold" fill="${ivory}">12-3</text>
      <rect x="128" width="128" height="128" fill="${teal}"/>
      <text x="192" y="53" font-size="26" font-weight="bold" fill="${ivory}">영업중</text>
      <text x="192" y="85" font-size="15" fill="${ivory}">06:00~23:00</text>
      <text x="192" y="109" font-size="14" fill="${ivory}">어서오세요</text>
      <rect y="128" width="128" height="128" fill="${css(P.peach)}"/>
      <text x="64" y="161" font-size="23" font-weight="bold" fill="${teal}">회원 모집</text>
      <path d="M34 185H94M42 176V194M86 176V194" stroke="${teal}" stroke-width="6"/>
      <text x="64" y="222" font-size="16" fill="${navy}">헬스 · 요가</text>
      <text x="64" y="244" font-size="14" fill="${navy}">상담 환영</text>
      <rect x="128" y="128" width="128" height="128" fill="${ivory}"/>
      <text x="192" y="163" font-size="20" font-weight="bold" fill="${teal}">함께 운동해요</text>
      <text x="192" y="193" font-size="15" fill="${navy}">오늘도 한 걸음</text>
      <path d="M153 219H230M163 210V229M220 210V229" stroke="${teal}" stroke-width="6"/>
    </g></svg>`, 256, 256);
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const ex = row.entrance.x, ez = row.entrance.z;
  const textures = [
    await plasterTexture(P.cream, { size: 256, seed: 171 }),
    await roofTexture(P.navy, { size: 256, rows: 9, seed: 172 }),
    await brickTexture(P.sand, { size: 256, rows: 10, mortar: P.cream, seed: 173 }),
    await glassTexture({ size: 128, tint: P.sky, curtain: P.ivory, seed: 174 }),
    await gymArtwork(),
    await neighborhoodSigns(),
  ];
  const materials = [];
  const tex = (name, texture) => materials.push({ name, texture }) - 1;
  const col = (name, c, k = 1) => materials.push({ name, color: rgb(c, k) }) - 1;
  const wall = tex('Warm cream plaster', 0), roof = tex('Blue grey roof tiles', 1);
  const brick = tex('Sand brick plinth', 2), glass = tex('Opaque sky glass', 3);
  const art = tex('Korean fitness sign and opaque gym room artwork', 4), signs = tex('Neighborhood signs', 5);
  const ivory = col('Ivory frames and coping', P.ivory), stone = col('Warm stone', P.sand);
  const teal = col('Deep teal painted metal', P.teal, .75), sage = col('Sage awning', P.sage);
  const navy = col('Navy structural metal', P.navy), dark = col('Dark recess and rubber', P.charcoal);
  const steel = col('Soft galvanized steel', P.steel), wood = col('Oak bench and board', WOODS.oak.base);
  const brass = col('Brass door furniture', P.brass), light = col('Warm door lamp', P.butter);
  const clay = col('Terracotta pots', P.clay), leaf = col('Sage foliage', P.sage, .76);
  const mint = col('Mint foliage', P.mint, .86), peach = col('Peach accents', P.peach);

  // The broad single-storey hall and low left-hand pavilion retain the original silhouette.
  const back = -3.10, front = 1.60, mainZ = (back + front) / 2;
  const mainW = W - .36, side = mainW / 2;
  box(stone, 0, .09, mainZ, W - .10, .18, 4.88);
  box(wall, 0, 2.06, mainZ, mainW, 3.80, 4.70, { uv: 2, res: .95 });
  box(brick, 0, .41, mainZ, mainW + .025, .48, 4.73, { uv: 1.7 });
  box(ivory, 0, .67, mainZ, mainW + .045, .055, 4.75);
  const roofDepth = D - 1.58, roofH = .90, slab = .075;
  const roofZ = -.75;
  const angle = Math.atan2(roofH, roofDepth / 2);
  const eave = H - roofH - slab * Math.cos(angle) / 2 - .025;
  prism(roof, wall, 0, eave, roofZ, W - .002, roofDepth, roofH, { ridge: 'x', slab, res: 1.05, uv: 2.0 });
  box(navy, 0, H - .025, roofZ, W, .05, .105);
  box(navy, 0, eave - .018, -D / 2 + .0375, W, .12, .075);
  box(navy, 0, eave - .018, roofZ + roofDepth / 2, W, .12, .075);

  // High daylight windows make the tall volume read as one open exercise hall.
  for (const x of [-2.10, 0, 2.10]) {
    box(dark, x, 3.66, front + .018, 1.58, .34, .04);
    decal(glass, x, 3.66, front + .041, 1.43, .22, '+z');
    for (const s of [-1, 1]) {
      box(ivory, x + s * .75, 3.66, front + .055, .045, .32, .05);
      box(ivory, x, 3.66 + s * .1375, front + .055, 1.545, .045, .05);
    }
    box(ivory, x, 3.66, front + .065, .032, .23, .035);
    box(stone, x, 3.47, front + .058, 1.65, .045, .15);
  }

  const wingW = 4.18, wingBack = 1.10, wingTop = 2.34;
  box(stone, ex, .09, (wingBack + ez) / 2, wingW + .14, .18, ez - wingBack + .10);
  const openingW = 1.10, pierW = (wingW - openingW) / 2;
  for (const s of [-1, 1]) {
    const x = ex + s * (openingW + pierW) / 2;
    box(wall, x, 1.25, (wingBack + ez) / 2, pierW, 2.18, ez - wingBack, { uv: 1.8, res: .8 });
    box(brick, x, .40, (wingBack + ez) / 2, pierW, .46, ez - wingBack + .02, { uv: 1.6 });
    box(ivory, x, .65, ez + .025, pierW, .055, .09);
  }
  box(wall, ex, 2.245, (wingBack + ez) / 2, openingW, .19, ez - wingBack, { uv: 1.8 });
  box(navy, ex, wingTop, (1.02 + ez) / 2, 4.58, .10, ez - 1.02 + .15);
  for (const x of [ex - 2.24, ex + 2.24]) box(ivory, x, 2.48, (1.02 + ez) / 2, .11, .28, ez - 1.02 + .19);
  box(ivory, ex, 2.48, ez + .075, 4.58, .28, .11);
  box(ivory, ex, 2.63, ez + .075, 4.64, .055, .16);

  // Original green projecting awning, now striped, with a trimmed valance and real braces.
  const awningW = 4.61, awningD = .50, awningZ = D / 2 - awningD / 2;
  box(sage, ex, 2.30, awningZ, awningW, .10, awningD);
  for (let i = 0; i < 12; i += 2) box(ivory, ex - awningW / 2 + (i + .5) * awningW / 12, 2.353, awningZ, awningW / 12, .006, awningD - .035);
  box(teal, ex, 2.24, D / 2 - .027, awningW, .14, .054);
  for (const x of [ex - 1.87, ex + 1.87]) {
    const brace = box(navy, x, 2.13, ez + .19, .035, .035, .47);
    transform(brace, { rotX: -31, about: [x, 2.13, ez + .19] });
  }
  // The sign belongs to the little pavilion, as in the original building.
  for (const x of [ex - 1.40, ex + 1.40]) box(navy, x, 2.79, ez + .03, .07, .37, .08);
  roundedBox(teal, ex, 2.98, ez + .08, 4.05, .77, .12, .055, soft);
  patch(art, ex, 2.98, ez + .143, 3.94, .68, '+z', [0, 0, 512, 96], [512, 256]);

  // A full-height, front-facing entrance aligned to the supplied entrance coordinates.
  const doorY = 1.16, doorW = .92, doorH = 1.98;
  box(dark, ex, doorY, ez - .045, doorW + .15, doorH + .13, .032);
  box(teal, ex, doorY, ez - .0175, doorW, doorH, .035);
  decal(glass, ex, 1.43, ez + .002, .71, 1.25, '+z');
  for (const sx of [-1, 1]) box(ivory, ex + sx * .50, doorY, ez + .008, .055, 2.11, .07);
  box(ivory, ex, 2.19, ez + .008, 1.055, .06, .07);
  box(brass, ex, 1.04, ez + .052, .71, .045, .045);
  box(brass, ex + .30, 1.08, ez + .052, .035, .31, .045);
  box(navy, ex, .37, ez + .011, .79, .15, .025);
  patch(signs, ex, 1.59, ez + .013, .36, .36, '+z', [128, 0, 128, 128], [256, 256]);
  box(stone, ex, .075, ez + .23, 1.36, .15, .42);
  box(ivory, ex, .145, ez + .10, 1.16, .075, .20);
  box(dark, ex, .155, ez + .26, .82, .015, .18);

  function frontWindow(x, picture) {
    const w = 1.08, h = 1.16, y = 1.31, z = ez + .032;
    box(dark, x, y, z, w + .15, h + .15, .075);
    patch(art, x, y, z + .041, w, h, '+z', [picture * 128, 96, 128, 160], [512, 256]);
    for (const s of [-1, 1]) {
      box(ivory, x + s * (w / 2 + .035), y, z + .067, .065, h + .18, .07);
      box(ivory, x, y + s * (h / 2 + .035), z + .067, w + .18, .065, .07);
    }
    box(ivory, x, y, z + .079, .033, h, .035);
    box(stone, x, y - h / 2 - .115, z + .08, w + .27, .085, .22);
    box(sage, x, y + h / 2 + .12, z + .05, w + .23, .08, .13);
  }
  frontWindow(ex - 1.24, 0);
  frontWindow(ex + 1.24, 1);
  box(navy, 2.24, 2.12, front + .06, .36, .36, .055);
  patch(signs, 2.24, 2.12, front + .091, .32, .32, '+z', [0, 0, 128, 128], [256, 256]);
  box(navy, ex + .69, 2.135, ez + .09, .16, .14, .14);
  box(light, ex + .69, 2.13, ez + .167, .11, .09, .025);
  box(navy, ex + .69, 2.225, ez + .105, .23, .025, .21);

  // The visible side keeps its characteristic rhythm of three high framed windows.
  function sideWindow(s, z, picture) {
    const x = s * side, y = 2.36, w = .91, h = .87;
    const facing = s > 0 ? '+x' : '-x';
    box(dark, x + s * .022, y, z, .05, h + .14, w + .14);
    patch(art, x + s * .051, y, z, w, h, facing, [picture * 128, 96, 128, 160], [512, 256]);
    for (const t of [-1, 1]) {
      box(ivory, x + s * .076, y, z + t * (w / 2 + .035), .075, h + .18, .065);
      box(ivory, x + s * .076, y + t * (h / 2 + .035), z, .075, .065, w + .18);
    }
    box(ivory, x + s * .087, y, z, .05, h, .033);
    box(stone, x + s * .064, y - h / 2 - .115, z, .22, .085, w + .27);
  }
  for (const [i, z] of [1.00, -.51, -2.02].entries()) sideWindow(1, z, i);
  for (const [i, z] of [.60, -1.04, -2.45].entries()) sideWindow(-1, z, (i + 1) % 4);
  // Two rear clerestories, their sills and a modest roof-space ventilation grille.
  for (const x of [-1.87, 1.27]) {
    box(dark, x, 2.31, back - .025, 1.34, .86, .05);
    decal(glass, x, 2.31, back - .053, 1.17, .69, '-z');
    for (const s of [-1, 1]) {
      box(ivory, x + s * .62, 2.31, back - .075, .06, .84, .065);
      box(ivory, x, 2.31 + s * .38, back - .075, 1.30, .06, .065);
    }
    box(ivory, x, 2.31, back - .087, .035, .73, .035);
    box(stone, x, 1.84, back - .06, 1.46, .085, .20);
  }
  box(ivory, -.35, 3.35, back - .04, .71, .38, .065);
  for (let i = 0; i < 5; i++) box(navy, -.35, 3.22 + i * .06, back - .078, .59, .022, .025);

  // Ground-supported condenser and conduit, with fan guard and a proper service pad.
  const ax = 2.23, az = back - .060;
  box(stone, ax, .10, az, 1.14, .20, .20);
  box(ivory, ax, .54, az, 1.00, .73, .16);
  cylinder(dark, ax - .12, .55, az - .092, .245, .025, { axis: 'z', seg: 12, res: 4 });
  cylinder(steel, ax - .12, .55, az - .112, .055, .018, { axis: 'z', seg: 8, res: 4 });
  for (let i = -2; i <= 2; i++) box(steel, ax - .12 + i * .075, .55, az - .127, .018, .43, .015);
  for (let i = 0; i < 6; i++) box(navy, ax + .34, .36 + i * .07, az - .088, .15, .018, .018);
  box(steel, ax + .62, .97, back - .065, .05, 1.50, .045);
  box(steel, ax + .54, .24, back - .065, .19, .05, .045);

  // Rainwater goods are attached to the wall, with clipped vertical pipes and outlets.
  for (const x of [-side + .10, side - .10]) {
    cylinder(navy, x, 2.05, back - .075, .035, 3.75, { seg: 8, res: 5 });
    cylinder(navy, x, 3.91, back - .12, .035, .12, { axis: 'z', seg: 8, res: 4 });
    for (const y of [.44, 1.64, 2.84, 3.73]) box(steel, x, y, back - .055, .12, .04, .11);
    cylinder(navy, x, .19, back - .105, .04, .12, { axis: 'z', seg: 8, res: 3 });
  }
  // Low roof vents rest on the actual sloped roof rather than floating above it.
  for (const x of [1.45, 2.35]) {
    const z = roofZ - .91, surface = eave + roofH * (1 - Math.abs(z - roofZ) / (roofDepth / 2));
    const flashing = box(navy, x, surface + .035, z, .46, .045, .43);
    transform(flashing, { rotX: -angle * 180 / Math.PI, about: [x, surface + .035, z] });
    cylinder(steel, x, surface + .14, z, .105, .28, { seg: 8, res: 3 });
    cylinder(navy, x, surface + .30, z, .175, .045, { seg: 10, res: 3 });
  }

  // Street furniture fits the open right-hand corner of the original footprint.
  const bx = 2.12, bz = 2.10;
  for (const x of [bx - .49, bx + .49]) {
    box(navy, x, .245, bz, .07, .49, .29);
    box(navy, x, .61, bz - .15, .06, .50, .055);
  }
  for (const z of [bz - .13, bz, bz + .13]) roundedBox(wood, bx, .49, z, 1.22, .07, .10, .014, soft);
  for (const y of [.72, .87]) roundedBox(wood, bx, y, bz - .16, 1.22, .11, .055, .014, soft);
  for (const [x, z] of [[ex - 1.91, 3.04], [.79, 3.04]]) {
    roundedBox(clay, x, .205, z, .37, .41, .37, .035, soft);
    box(stone, x, .38, z, .40, .075, .40);
    box(dark, x, .422, z, .32, .018, .32);
    cylinder(leaf, x, .56, z, .13, .27, { seg: 7, res: 4 });
    for (const [dx, dz, rot] of [[-.08, 0, -23], [.08, .02, 24], [0, -.07, -8]]) {
      const p = roundedBox(dx > 0 ? mint : leaf, 0, 0, 0, .19, .30, .15, .045, soft);
      transform(p, { rotZ: rot, move: [x + dx, .62, z + dz] });
    }
  }
  // A small A-frame board welcomes new members, away from the doorway.
  const boardX = 1.40, boardZ = 2.99;
  for (const s of [-1, 1]) for (const x of [boardX - .22, boardX + .22]) {
    const p = box(wood, x, .43, boardZ + s * .105, .045, .85, .05);
    transform(p, { rotX: s * 12, about: [x, .43, boardZ + s * .105] });
  }
  box(wood, boardX, .61, boardZ + .13, .57, .61, .06);
  patch(signs, boardX, .61, boardZ + .163, .50, .54, '+z', [0, 128, 128, 128], [256, 256]);
  // Tidy recycling bins and a wall-mounted exercise notice.
  for (const [i, x] of [2.92, 3.33].entries()) {
    roundedBox(i ? sage : teal, x, .30, 2.77, .32, .60, .36, .035, soft);
    roundedBox(ivory, x, .625, 2.77, .35, .07, .39, .02, soft);
    box(dark, x, .43, 2.958, .15, .07, .02);
    box(i ? peach : light, x, .30, 2.961, .12, .10, .018);
  }
  box(wood, 2.24, 1.46, front + .045, .74, .66, .065);
  patch(signs, 2.24, 1.46, front + .081, .65, .57, '+z', [128, 128, 128, 128], [256, 256]);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .40 } };
}
