// 피트니스센터: keep the original flat-roofed block and low projecting entry,
// then dress the street face with a Korean gym sign, room windows and a modest canopy.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => (v * k) / 255), 1];
const css = (c) => `rgb(${c.join(',')})`;
const F = 'WenQuanYi Zen Hei, Noto Sans CJK KR, sans-serif';
const soft = { seg: 1, res: 0.22 };

function roomArt() {
  const ink = css(P.navy), teal = css(P.teal), sage = css(P.sage), cream = css(P.cream);
  const glass = css(P.sky), wood = css(P.sand), peach = css(P.peach), lilac = css(P.lilac);
  const card = (x, y, title, art) => `<g transform="translate(${x} ${y})">
    <rect width="128" height="160" fill="#d9e9e8"/><rect x="6" y="7" width="116" height="124" rx="4" fill="#b9d5dc"/>
    <path d="M8 102Q37 90 62 100T120 97v34H8z" fill="#e6ddc8"/><path d="M8 19h112" stroke="#fffdf2" stroke-width="6" opacity=".65"/>
    ${art}<path d="M13 9h20L8 92V64m100-54h10L37 128H20z" fill="#fff" opacity=".21"/>
    <rect y="132" width="128" height="28" fill="#fff9e9"/><text x="64" y="151" text-anchor="middle" font-family="${F}" font-size="17" font-weight="bold" fill="${ink}">${title}</text>
  </g>`;
  const scenes = [
    card(0, 96, '유산소 운동', `<path d="M22 92h40l13 7H31z" fill="${ink}"/><path d="M34 92l-5 12m34-12 8 12" stroke="${ink}" stroke-width="4"/>
      <path d="M38 88l5-37 14-4 8 40" fill="none" stroke="${ink}" stroke-width="5"/><rect x="39" y="37" width="24" height="13" rx="3" fill="${teal}"/><path d="M86 92h25l9 7H82z" fill="${sage}"/><path d="M91 91l-4 11m20-11 6 11" stroke="${ink}" stroke-width="4"/><path d="M101 84V57m0 4 13-9" stroke="${ink}" stroke-width="4"/><rect x="92" y="48" width="20" height="11" rx="2" fill="${peach}"/>`),
    card(128, 96, '웨이트 트레이닝', `<path d="M19 96h91" stroke="${wood}" stroke-width="9"/><path d="M33 95V52m63 43V52" stroke="${ink}" stroke-width="5"/><path d="M26 51h17m45 0h17" stroke="${ink}" stroke-width="5"/><path d="M26 44h7v15h-7zm12 0h7v15h-7zm43 0h7v15h-7zm12 0h7v15h-7z" fill="${teal}"/><rect x="48" y="72" width="32" height="24" rx="4" fill="${sage}"/><path d="M54 71v-8h20v8" fill="none" stroke="${ink}" stroke-width="4"/>`),
    card(256, 96, '스트레칭 공간', `<path d="M14 104h99" stroke="${teal}" stroke-width="8"/><circle cx="43" cy="56" r="12" fill="${peach}"/><path d="M43 68l-9 21 18 10m-18-10-13 14m20-16 20 9m-17-23 25-14" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round"/><circle cx="93" cy="83" r="19" fill="${lilac}"/><path d="M75 85q18-14 36 0" fill="none" stroke="${cream}" stroke-width="3"/>`),
    card(384, 96, '회원 상담 데스크', `<rect x="19" y="45" width="90" height="13" rx="3" fill="${cream}"/><path d="M26 58v40m76-40v40" stroke="${wood}" stroke-width="6"/><rect x="41" y="70" width="43" height="25" rx="3" fill="${teal}"/><path d="M46 77h31m-31 7h24" stroke="#fff9e9" stroke-width="3"/><circle cx="99" cy="34" r="11" fill="${peach}"/><path d="M88 46q11-10 22 0" fill="${ink}"/>`),
  ].join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="96" rx="9" fill="#5b8985"/><rect x="5" y="5" width="502" height="86" rx="7" fill="none" stroke="#e5e9d8" stroke-width="3"/>
    <circle cx="50" cy="48" r="31" fill="#edf0df"/><path d="M30 48h40m-33-11v22m26-22v22" stroke="#5b8985" stroke-width="7" stroke-linecap="round"/>
    <text x="282" y="53" text-anchor="middle" font-family="${F}" font-size="46" font-weight="bold" fill="#fff9e9">피트니스센터</text>
    <text x="285" y="78" text-anchor="middle" font-family="${F}" font-size="17" fill="#f2dfa9">건강한 오늘, 활기찬 내일</text>
    ${scenes}</svg>`, 512, 256);
}

function littleSigns() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="256" height="128" fill="#f8f2df"/>
    <g font-family="${F}" text-anchor="middle" font-weight="bold">
      <rect x="2" y="2" width="124" height="60" rx="7" fill="#52667d"/><text x="64" y="43" font-size="34" fill="#fff8e6">12-3</text>
      <rect x="130" y="2" width="124" height="60" rx="7" fill="#f0c66f"/><circle cx="150" cy="32" r="6" fill="#cc6c67"/><text x="196" y="41" font-size="23" fill="#604e43">운동중</text>
      <rect x="2" y="66" width="124" height="60" rx="7" fill="#92b5a0"/><text x="64" y="92" font-size="19" fill="#fff9e9">회원 모집</text><text x="64" y="115" font-size="14" fill="#fff9e9">상담 환영</text>
      <rect x="130" y="66" width="124" height="60" rx="7" fill="#e9dfc7"/><text x="192" y="91" font-size="15" fill="#52667d">평일 06:00~22:00</text><text x="192" y="113" font-size="14" fill="#52667d">토·일 09:00~18:00</text>
    </g></svg>`, 256, 128);
}

function atlasPatch(mat, x, y, z, w, h, facing, rect, size = [512, 256]) {
  const p = decal(mat, x, y, z, w, h, facing), [rx, ry, rw, rh] = rect, [tw, th] = size;
  const u0 = rx / tw, u1 = (rx + rw) / tw, v0 = ry / th, v1 = (ry + rh) / th;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row, ex = row.entrance?.x ?? 0, ez = row.entrance?.z ?? D / 2 - .45;
  const textures = [
    await plasterTexture(P.cream, { size: 256, seed: 131 }),
    await concreteTexture(P.navy, { size: 256, joint: 0, seed: 131 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 131 }),
    await roomArt(),
    await woodTexture('oak', { size: 256, seed: 131, marks: false }),
    await littleSigns(),
  ];
  const materials = [], M = {};
  const tex = (name, index) => M[name] = materials.push({ name, texture: index }) - 1;
  const col = (name, color, k = 1) => M[name] = materials.push({ name, color: rgb(color, k) }) - 1;
  const wall = tex('Warm cream render', 0), roof = tex('Blue-grey flat roof', 1), glass = tex('Opaque reflective glass', 2);
  const rooms = tex('Fitness rooms and Korean signage', 3), wood = tex('Oak street furniture', 4), small = tex('Address and operating signs', 5);
  const trim = col('Ivory architectural trim', P.ivory), teal = col('Deep teal', P.teal, .82), sage = col('Sage green', P.sage, .92);
  const door = col('Door teal', [91, 151, 151]), iron = col('Navy metalwork', P.navy), steel = col('Galvanized steel', P.steel);
  const stone = col('Warm stone', P.sand), brass = col('Brass', P.brass), lamp = col('Door lamps', P.butter);
  const pot = col('Clay planters', P.clay), leaf = col('Leaf green', [130, 171, 120]), mint = col('Leaf mint', P.mint);
  const dark = col('Dark recess', P.charcoal), equipment = col('Gym equipment', [86, 104, 118]), bin = col('Waste bin', [149, 190, 171]);
  const zMain = -.58, zBack = -D / 2 + .11, zFront = 2.02;
  const bodyW = W - .28, bodyD = zFront - zBack;
  const wallBottom = .17, wallTop = 3.60;
  // The original broad, square main volume and its continuous raised roof line.
  box(stone, 0, .075, 0, W, .15, D, { uv: 1.2 });
  box(wall, 0, (wallBottom + wallTop) / 2, (zBack + zFront) / 2, bodyW, wallTop - wallBottom, bodyD, { uv: 2.2, res: .9 });
  box(stone, 0, .34, (zBack + zFront) / 2, bodyW + .02, .34, bodyD + .03, { uv: 1.5, res: .8 });
  box(trim, 0, .535, (zBack + zFront) / 2, bodyW + .04, .055, bodyD + .05);
  // Flat roof membrane and the four short pale parapet/coping runs.
  box(roof, 0, 3.66, (zBack + zFront) / 2, bodyW - .04, .12, bodyD - .04, { uv: 1.6, res: 1.1 });
  const rimH = .14, rimY = H - rimH / 2;
  box(trim, 0, rimY, zFront - .045, W, rimH, .09);
  box(trim, 0, rimY, zBack + .045, W, rimH, .09);
  box(trim, -W / 2 + .045, rimY, (zBack + zFront) / 2, .09, rimH, bodyD);
  box(trim, W / 2 - .045, rimY, (zBack + zFront) / 2, .09, rimH, bodyD);
  // A low entry pavilion projects from the main block; its front wall is exactly at the catalog entrance.
  const wingW = 3.82, wingBack = 1.18, wingFront = ez, wingD = wingFront - wingBack, wingY = 1.22, wingH = 2.10;
  box(stone, ex, .13, (wingBack + wingFront) / 2, wingW + .06, .26, wingD + .05);
  box(wall, ex, wingY, (wingBack + wingFront) / 2, wingW, wingH, wingD, { uv: 1.7 });
  box(stone, ex, .34, (wingBack + wingFront) / 2, wingW + .02, .32, wingD + .02, { uv: 1.2 });
  box(trim, ex, .53, (wingBack + wingFront) / 2, wingW + .06, .05, wingD + .04);
  // Sign sits on the high original facade above the shallow entrance canopy.
  box(teal, ex, 3.02, zFront + .065, 4.78, .82, .10);
  atlasPatch(rooms, ex, 3.02, zFront + .119, 4.62, .68, '+z', [0, 0, 512, 96]);
  for (const x of [ex - 2.30, ex + 2.30]) {
    box(trim, x, 3.02, zFront + .045, .08, .93, .08);
    box(trim, x, 3.02, zFront + .045, .08, .08, .10);
  }

  // Street-facing canopy: subdued green-and-ivory stripes, fascia and two anchored braces.
  const aw = 4.20, ad = 1.58, acz = wingFront - ad / 2 + .05;
  box(sage, ex, 2.45, acz, aw, .13, ad);
  for (let i = 0; i < 10; i++) if (i % 2 === 0) box(trim, ex - aw / 2 + (i + .5) * aw / 10, 2.519, acz, aw / 10, .012, ad - .06);
  box(teal, ex, 2.36, wingFront - .07, aw, .16, .12);
  box(trim, ex, 2.36, wingFront - .004, aw - .10, .045, .025);
  for (const x of [ex - 1.79, ex + 1.79]) {
    box(steel, x, 2.26, wingFront - .30, .045, .30, .045);
    const brace = box(steel, x, 2.31, wingFront - .28, .04, .04, .50);
    transform(brace, { rotX: -26, about: [x, 2.31, wingFront - .28] });
  }

  // Glazed entrance: opaque images keep the salon/cardio interiors legible in the game renderer.
  const faceZ = wingFront + .026;
  const doorW = .94, doorH = 2.02, doorY = .14 + doorH / 2;
  box(dark, ex, doorY, faceZ, doorW + .18, doorH + .16, .075);
  box(door, ex, doorY, faceZ + .048, doorW, doorH, .045);
  decal(glass, ex, 1.54, faceZ + .074, .66, .94, '+z');
  box(trim, ex, 1.54, faceZ + .101, .035, .98, .025);
  box(trim, ex, 1.54, faceZ + .101, .69, .035, .025);
  box(iron, ex, .37, faceZ + .083, .80, .13, .025);
  box(brass, ex + .29, 1.03, faceZ + .105, .035, .29, .035);
  box(brass, ex + .25, 1.03, faceZ + .115, .06, .045, .07);
  atlasPatch(small, ex - .24, 1.77, faceZ + .107, .35, .17, '+z', [130, 2, 124, 60], [256, 128]);
  // Two big display windows, frame, mullions, deep sills and a glimpse of different gym rooms.
  for (const [i, x] of [-1.27, 1.27].entries()) {
    const ww = 1.14, wh = 1.12, yc = 1.30;
    box(dark, x, yc, faceZ - .005, ww + .14, wh + .14, .06);
    atlasPatch(rooms, x, yc, faceZ + .035, ww, wh, '+z', [i * 128, 96, 128, 160]);
    for (const sx of [-1, 1]) box(trim, x + sx * (ww / 2 + .04), yc, faceZ + .065, .075, wh + .18, .07);
    for (const sy of [-1, 1]) box(trim, x, yc + sy * (wh / 2 + .04), faceZ + .065, ww + .16, .075, .07);
    box(trim, x, yc, faceZ + .07, .032, wh, .04);
    box(stone, x, yc - wh / 2 - .12, faceZ + .09, ww + .28, .085, .24);
    box(sage, x, yc + wh / 2 + .10, faceZ + .06, ww + .18, .06, .11);
  }
  // A clear, two-part welcome step stays within the footprint edge.
  box(stone, ex, .095, ez + .22, 1.30, .19, .38);
  box(trim, ex, .065, ez + .32, 1.42, .07, .26);
  box(stone, ex, .045, ez + .015, 1.12, .09, .20);
  // Address plaque, wall light and small operating-hours panel by the door.
  box(iron, ex - .81, 1.78, faceZ + .055, .46, .28, .05);
  atlasPatch(small, ex - .81, 1.78, faceZ + .084, .41, .23, '+z', [2, 2, 124, 60], [256, 128]);
  box(iron, ex + .84, 2.00, faceZ + .05, .24, .31, .08);
  box(lamp, ex + .84, 1.99, faceZ + .098, .17, .21, .035);
  box(iron, ex + .84, 2.18, faceZ + .09, .32, .055, .20);
  box(iron, ex + 1.62, 1.54, faceZ + .045, .38, .52, .07);
  atlasPatch(small, ex + 1.62, 1.54, faceZ + .084, .34, .46, '+z', [130, 66, 124, 60], [256, 128]);

  // Three high side windows retain the original rhythm; matching gym-room art, frames and projecting sills.
  function sideWindow(face, z, yc, width, height, picture) {
    const sx = face === '+x' ? W / 2 - .14 : -W / 2 + .14;
    const front = sx + (face === '+x' ? .045 : -.045), sign = face === '+x' ? 1 : -1;
    box(dark, sx, yc, z, .07, height + .13, width + .13);
    atlasPatch(rooms, front, yc, z, width, height, face, [picture * 128, 96, 128, 160]);
    for (const u of [-1, 1]) box(trim, sx + sign * .065, yc, z + u * (width / 2 + .035), .075, height + .18, .075);
    for (const v of [-1, 1]) box(trim, sx + sign * .065, yc + v * (height / 2 + .035), z, .075, .075, width + .17);
    box(trim, sx + sign * .078, yc, z, .07, height, .035);
    box(trim, sx + sign * .075, yc + .04, z, .07, .035, width);
    box(stone, sx + sign * .055, yc - height / 2 - .11, z, .15, .08, width + .24);
  }
  for (const [i, z] of [1.14, -.52, -2.18].entries()) sideWindow('+x', z, 2.17, .93, .82, i % 3);
  for (const [i, z] of [.83, -.98, -2.56].entries()) sideWindow('-x', z, 2.20, .91, .78, (i + 1) % 3);
  // A small high clerestory at the rear breaks up the otherwise plain back wall.
  for (const x of [-1.92, 0, 1.92]) {
    box(dark, x, 2.18, zBack - .035, 1.12, .58, .06);
    decal(glass, x, 2.18, zBack - .07, 1.00, .46, '-z');
    box(trim, x, 2.18, zBack - .095, .035, .46, .03);
    box(trim, x, 2.18, zBack - .095, 1.00, .035, .03);
  }

  // Condenser with fan guard on the right flank, tucked below the rear windows.
  const ax = W / 2 - .43, az = -2.80;
  box(steel, ax + .15, 1.20, az, .28, .58, .86);
  box(trim, ax + .31, 1.20, az, .045, .47, .76);
  cylinder(dark, ax + .34, 1.20, az, .19, .035, { axis: 'x', seg: 10, res: 2 });
  cylinder(steel, ax + .365, 1.20, az, .045, .04, { axis: 'x', seg: 8, res: 2 });
  for (let i = -2; i <= 2; i++) box(steel, ax + .39, 1.20, az + i * .063, .025, .36, .012);
  for (const z of [az - .31, az + .31]) box(iron, ax + .04, .86, z, .06, .07, .06);
  box(steel, ax + .03, .82, az, .40, .045, .94);
  // Slim drainpipes and clips follow the main block corners without leaving its envelope.
  for (const [x, z] of [[-W / 2 + .12, zBack + .10], [W / 2 - .12, zBack + .10], [W / 2 - .12, zFront - .12]]) {
    cylinder(iron, x, 1.86, z, .036, 3.38, { seg: 8, res: 8 });
    for (const y of [.45, 1.55, 2.75, 3.45]) box(steel, x, y, z, .13, .04, .10);
    cylinder(iron, x, .18, z + .06, .04, .18, { axis: 'z', seg: 8, res: 4 });
  }
  // A low roof intake and two capped vents remain below the inherited roof height.
  box(stone, -1.55, 3.735, -.85, .88, .11, .58);
  box(steel, -1.55, 3.75, -.85, .72, .08, .46);
  for (let i = 0; i < 5; i++) box(iron, -1.55, 3.76, -.99 + i * .07, .78, .018, .018);
  for (const x of [1.10, 2.06]) {
    cylinder(steel, x, 3.75, -.82, .095, .08, { seg: 8, res: 2 });
    cylinder(iron, x, 3.795, -.82, .15, .025, { seg: 8, res: 2 });
  }

  // Street furniture: light oak waiting bench, leafy pots, a compact bike stand and bins.
  const benchX = -2.55, benchZ = 2.55;
  for (const x of [benchX - .46, benchX + .46]) {
    box(iron, x, .28, benchZ, .07, .54, .09);
    box(iron, x, .55, benchZ - .16, .06, .55, .07);
  }
  for (const z of [benchZ - .13, benchZ, benchZ + .13]) roundedBox(wood, benchX, .53, z, 1.02, .075, .095, .018, soft);
  roundedBox(wood, benchX, .79, benchZ - .17, 1.02, .12, .05, .016, soft);
  for (const x of [-2.35, 2.35]) {
    const z = 3.02;
    roundedBox(pot, x, .22, z, .42, .42, .40, .05, soft);
    box(dark, x, .44, z, .34, .035, .32);
    roundedBox(leaf, x, .62, z, .34, .28, .30, .06, soft);
    for (const [dx, dz, rot] of [[-.12, 0, -24], [.12, .02, 24], [0, -.12, -8], [.02, .12, 12]]) {
      const leafPart = roundedBox(dx < 0 ? leaf : mint, 0, 0, 0, .20, .30, .12, .035, soft);
      transform(leafPart, { rotZ: rot, move: [x + dx, .61, z + dz] });
    }
    cylinder(lamp, x + .11, .61, z, .045, .08, { seg: 8, res: 4 });
  }
  // Compact A-frame recruitment board, on the open side of the entrance.
  const bx = 1.72, bz = 3.02;
  for (const x of [bx - .18, bx + .18]) {
    const leg = box(wood, x, .43, bz, .045, .80, .055);
    transform(leg, { rotX: x < bx ? -7 : 7, about: [x, .43, bz] });
  }
  box(wood, bx, .62, bz + .034, .48, .48, .06);
  atlasPatch(small, bx, .62, bz + .069, .42, .42, '+z', [2, 66, 124, 60], [256, 128]);
  for (const x of [bx - .25, bx + .25]) box(iron, x, .10, bz, .035, .12, .33);
  // Low lidded recycling bins stand at the right end of the frontage.
  for (const [i, x] of [2.77, 3.15].entries()) {
    roundedBox(bin, x, .32, 2.97, .32, .58, .36, .035, soft);
    roundedBox(trim, x, .625, 2.97, .35, .07, .39, .025, soft);
    box(iron, x, .38, 3.157, .16, .11, .025);
    box(i ? teal : sage, x, .71, 2.97, .32, .035, .36);
  }

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .45 } };
}
