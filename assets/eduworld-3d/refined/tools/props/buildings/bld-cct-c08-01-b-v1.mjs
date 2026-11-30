// 살랑 미용실: retain the original two-storey box, wraparound porch and offset gabled roof room.
// The short glazed porch extension places the working entrance at the catalog's exact entrance.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const ink = (c) => `rgb(${c.join(',')})`;
const FONT = 'WenQuanYi Zen Hei';
const turn = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 };

function crop(part, x, y, w, h, tw, th) {
  const u0 = x / tw, v0 = y / th, u1 = (x + w) / tw, v1 = (y + h) / th;
  part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return part;
}

async function salonRooms() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
  const bottles = (x, y) => [c.mint, c.peach, c.lilac, c.butter, c.ivory].map((v, i) =>
    `<rect x="${x + i * 17}" y="${y - 21 - (i % 2) * 5}" width="11" height="${21 + (i % 2) * 5}" rx="3" fill="${v}"/><rect x="${x + 3 + i * 17}" y="${y - 26 - (i % 2) * 5}" width="5" height="6" rx="1" fill="${c.charcoal}"/><rect x="${x + 2 + i * 17}" y="${y - 12}" width="7" height="7" fill="${c.ivory}"/>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><linearGradient id="room" x2="0" y2="1"><stop stop-color="${c.sky}"/><stop offset="1" stop-color="${c.cream}"/></linearGradient>
    <linearGradient id="mirror" x2="1" y2="1"><stop stop-color="${c.teal}"/><stop offset=".55" stop-color="${c.sky}"/><stop offset="1" stop-color="${c.ivory}"/></linearGradient></defs>
    <rect width="256" height="256" fill="${c.steel}"/>
    <rect width="256" height="160" fill="url(#room)"/>
    <path d="M0 127H256V160H0Z" fill="${c.sand}"/><path d="M0 146H256M35 127L19 160M97 127L111 160M166 127L150 160M226 127L242 160" fill="none" stroke="${c.warmGrey}" stroke-width="1"/>
    <rect x="20" y="24" width="57" height="82" rx="27" fill="${c.brass}"/><rect x="25" y="29" width="47" height="72" rx="23" fill="url(#mirror)"/>
    <path d="M31 76L60 35M44 92L67 58" stroke="${c.ivory}" stroke-width="3" opacity=".6"/>
    <rect x="8" y="103" width="105" height="7" rx="2" fill="${ink(WOODS.oak.base)}"/><rect x="9" y="111" width="13" height="25" fill="${c.cream}"/>
    <rect x="39" y="111" width="41" height="25" rx="7" fill="${c.blush}"/><rect x="37" y="99" width="45" height="24" rx="7" fill="${c.clay}"/>
    <path d="M35 118V131M84 118V131M59 135V150M44 151H76" fill="none" stroke="${c.charcoal}" stroke-width="4"/>
    <rect x="87" y="91" width="12" height="13" rx="2" fill="${c.mint}"/><path d="M91 90V83H99" fill="none" stroke="${c.charcoal}" stroke-width="2"/>
    <rect x="91" y="33" width="18" height="25" rx="3" fill="${c.ivory}"/><path d="M94 41H106M94 46H105M94 51H102" stroke="${c.clay}" stroke-width="2"/>
    <path d="M0 0H14V109L8 120H0M114 0H128V120L119 108Z" fill="${c.ivory}"/>
    <path d="M53 0V17M44 17H63L68 26H39Z" fill="${c.brass}" stroke="${c.brass}" stroke-width="2"/>
    <rect x="141" y="24" width="104" height="104" rx="3" fill="${ink(WOODS.oak.base)}"/>
    <rect x="147" y="29" width="92" height="93" fill="${c.teal}"/>
    ${bottles(151, 62)}${bottles(151, 100)}
    <path d="M143 65H244M143 103H244" stroke="${ink(WOODS.oak.base)}" stroke-width="5"/>
    <rect x="154" y="112" width="24" height="7" rx="2" fill="${c.ivory}"/><rect x="184" y="112" width="22" height="7" rx="2" fill="${c.blush}"/><rect x="211" y="112" width="20" height="7" rx="2" fill="${c.mint}"/>
    <rect x="147" y="132" width="88" height="13" rx="3" fill="${c.cream}"/><path d="M154 145V157M228 145V157" stroke="${c.charcoal}" stroke-width="4"/>
    <path d="M128 0H139V118L133 128H128M245 0H256V129L249 116Z" fill="${c.ivory}"/>
    <path d="M11 14L90 1M139 12L226 0M15 47L92 10M146 43L227 10" stroke="${c.white}" stroke-width="7" opacity=".19"/>
    <rect x="0" y="160" width="128" height="96" fill="${c.steel}"/>
    <circle cx="48" cy="208" r="39" fill="${c.warmGrey}"/><circle cx="48" cy="208" r="33" fill="${c.charcoal}"/>
    <g fill="${c.steel}" transform="translate(48 208)"><path id="blade" d="M0-5C-35-38-38 1-7 9L0 0Z"/><use href="#blade" transform="rotate(120)"/><use href="#blade" transform="rotate(240)"/></g>
    <g fill="none" stroke="${c.steel}" stroke-width="1.5"><circle cx="48" cy="208" r="12"/><circle cx="48" cy="208" r="22"/><circle cx="48" cy="208" r="31"/><path d="M10 208H86M48 170V246"/></g><circle cx="48" cy="208" r="5" fill="${c.warmGrey}"/>
    <path d="M96 181H119M96 188H119M96 195H119M96 202H119M96 209H119M96 216H119M96 223H119M96 230H119" stroke="${c.charcoal}" stroke-width="3"/>
    <rect x="128" y="160" width="128" height="96" fill="${c.ivory}"/><text x="184" y="194" font-family="${FONT}" font-size="23" text-anchor="middle" fill="${c.teal}">살랑</text><text x="184" y="219" font-family="${FONT}" font-size="13" text-anchor="middle" fill="${c.charcoal}">10:00 - 19:00</text><text x="184" y="240" font-family="${FONT}" font-size="12" text-anchor="middle" fill="${c.charcoal}">화요일 휴무</text>
    <defs><pattern id="salonPole" width="16" height="24" patternUnits="userSpaceOnUse"><rect width="16" height="24" fill="${c.ivory}"/><path d="M-8-6L24 10M-8 18L24 34" stroke="${c.clay}" stroke-width="7"/><path d="M-8 6L24 22" stroke="${c.navy}" stroke-width="5"/></pattern></defs>
    <rect x="240" y="160" width="16" height="96" fill="url(#salonPole)"/>
  </svg>`, 256, 256);
}

async function salonSigns() {
  const cream = ink(P.ivory), green = ink(P.teal), gold = ink(P.brass);
  const scissors = `<g fill="none" stroke="${cream}" stroke-width="5" stroke-linecap="round"><circle cx="-12" cy="15" r="8"/><circle cx="12" cy="15" r="8"/><path d="M-8 9L17-23M8 9L-17-23"/></g><circle r="3" fill="${gold}"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${green}"/>
    <rect width="512" height="96" fill="${ink(P.navy)}"/>
    <rect x="5" y="5" width="502" height="86" rx="9" fill="none" stroke="${gold}" stroke-width="3"/>
    <g transform="translate(53 45)">${scissors}</g>
    <text x="302" y="59" font-family="${FONT}" font-size="53" font-weight="bold" fill="${cream}" text-anchor="middle">살랑 미용실</text>
    <text x="301" y="82" font-family="${FONT}" font-size="16" fill="${cream}" text-anchor="middle">커트 · 펌 · 염색</text>
    <rect x="4" y="106" width="172" height="146" rx="6" fill="none" stroke="${gold}" stroke-width="3"/>
    <text x="90" y="138" font-family="${FONT}" font-size="28" fill="${cream}" text-anchor="middle">살랑 미용실</text>
    <path d="M21 148H159" stroke="${gold}" stroke-width="2"/>
    <text x="90" y="177" font-family="${FONT}" font-size="23" fill="${cream}" text-anchor="middle">커트 · 펌</text>
    <text x="90" y="202" font-family="${FONT}" font-size="18" fill="${cream}" text-anchor="middle">염색 · 클리닉</text>
    <text x="90" y="232" font-family="${FONT}" font-size="16" fill="${cream}" text-anchor="middle">10:00 - 19:00</text>
    <rect x="185" y="106" width="159" height="68" rx="8" fill="${cream}"/>
    <text x="264" y="154" font-family="${FONT}" font-size="43" font-weight="bold" fill="${green}" text-anchor="middle">영업중</text>
    <rect x="185" y="184" width="159" height="68" rx="8" fill="${ink(P.navy)}"/>
    <text x="264" y="235" font-family="${FONT}" font-size="49" fill="${cream}" text-anchor="middle">12-3</text>
    <rect x="355" y="106" width="152" height="146" rx="7" fill="none" stroke="${gold}" stroke-width="3"/>
    <g transform="translate(386 135) scale(.63)">${scissors}</g>
    <text x="451" y="147" font-family="${FONT}" font-size="37" fill="${cream}" text-anchor="middle">미</text>
    <text x="451" y="193" font-family="${FONT}" font-size="37" fill="${cream}" text-anchor="middle">용</text>
    <text x="451" y="238" font-family="${FONT}" font-size="37" fill="${cream}" text-anchor="middle">실</text>
  </svg>`, 512, 256);
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (key, value) => { M[key] = materials.push({ name: key, color: rgb(value) }) - 1; };
  const tex = async (key, value) => { M[key] = materials.push({ name: key, texture: textures.length }) - 1; textures.push(await value); };
  await tex('warm lime render', plasterTexture(P.cream, { size: 256, seed: 808 }));
  await tex('sand brick plinth', brickTexture(P.sand, { mortar: P.ivory, rows: 10, size: 256, seed: 809 }));
  await tex('slate blue roof tiles', roofTexture(P.navy, { rows: 7, size: 256, seed: 810 }));
  await tex('opaque curtained glazing', glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 811 }));
  await tex('salon rooms and condenser', salonRooms());
  await tex('original Korean salon lettering', salonSigns());
  for (const key of ['ivory', 'teal', 'clay', 'brass', 'charcoal', 'steel', 'warmGrey', 'mint', 'sage', 'blush', 'butter', 'navy']) color(key, P[key]);
  color('oak', WOODS.oak.base);
  const WALL = M['warm lime render'], BRICK = M['sand brick plinth'], ROOF = M['slate blue roof tiles'];
  const GLASS = M['opaque curtained glazing'], ROOM = M['salon rooms and condenser'], SIGN = M['original Korean salon lettering'];
  const soft = { seg: 1, res: 99 };
  const C = (mat, x, y, z, r, h, options = {}) => cylinder(mat, x, y, z, r, h, { seg: 8, res: 99, ...options });
  const B = (mat, x, y, z, w, h, d) => box(mat, x, y, z, w, h, d);

  // Local facade coordinates: u is right, v is up, q is out of the wall.
  function face(x, y, z, facing) {
    const put = (p) => transform(p, { rotY: turn[facing], move: [x, y, z] });
    return {
      b: (mat, u, v, q, w, h, d) => put(B(mat, u, v, q, w, h, d)),
      d: (mat, u, v, q, w, h, cell) => {
        const p = decal(mat, u, v, q, w, h, '+z');
        if (cell) crop(p, ...cell);
        return put(p);
      },
    };
  }

  function window(x, y, z, w, h, facing = '+z', room = null) {
    const f = face(x, y, z, facing), iw = w - 0.12, ih = h - 0.12;
    f.b(M.charcoal, 0, 0, 0.012, w, h, 0.035);
    f.d(room === null ? GLASS : ROOM, 0, 0, 0.034, iw, ih,
      room === null ? null : [room * 128 + 1, 1, 126, 158, 256, 256]);
    for (const s of [-1, 1]) {
      f.b(M.ivory, s * (w / 2 - 0.031), 0, 0.058, 0.062, h, 0.09);
      f.b(M.ivory, 0, s * (h / 2 - 0.031), 0.058, w, 0.062, 0.09);
    }
    f.b(M.teal, 0, 0, 0.072, 0.035, ih, 0.042);
    if (room === null) f.b(M.ivory, 0, -0.06, 0.077, iw, 0.035, 0.045);
    f.b(M.ivory, 0, -h / 2 - 0.025, 0.078, w + 0.16, 0.075, 0.24);
    f.b(M.warmGrey, 0, h / 2 + (room === null ? 0.055 : 0.075), 0.036,
      w + 0.1, room === null ? 0.045 : 0.1, room === null ? 0.12 : 0.16);
  }

  const cx = -0.1375, cz = -0.5375, front = 1.11325, back = -2.18825;
  const left = -2.7695, right = 2.4945, porchFront = row.d / 2;
  const ex = row.entrance.x, ez = row.entrance.z;
  roundedBox(M.warmGrey, cx, 0.085, cz, 5.414, 0.17, 3.4515, 0.04, soft);
  roundedBox(WALL, cx, 2.15, cz, 5.264, 3.96, 3.3015, 0.045, { seg: 1, res: 1.05, uv: 2.2 });
  box(BRICK, cx, 0.345, cz, 5.285, 0.35, 3.324, { uv: 1.9 });
  B(M.ivory, cx, 2.42, cz, 5.32, 0.085, 3.35);
  for (const x of [left + 0.06, right - 0.06]) B(M.ivory, x, 2.3, front + 0.035, 0.12, 3.55, 0.08);

  // Original flat roof and low cream parapet, with coping defining the exact catalog width/depth.
  B(M.navy, cx, 4.175, cz, 5.664, 0.09, 3.7015);
  const roofLeft = -row.w / 2, roofRight = 2.7445, roofBack = -row.d / 2, roofFront = 1.36325;
  for (const x of [roofLeft + 0.07, roofRight - 0.07]) {
    B(WALL, x, 4.26, cz, 0.1, 0.26, 3.6615);
    B(M.ivory, x, 4.385, cz, 0.14, 0.05, 3.8015);
  }
  for (const z of [roofBack + 0.07, roofFront - 0.07]) {
    B(WALL, cx, 4.26, z, 5.624, 0.26, 0.1);
    B(M.ivory, cx, 4.385, z, 5.764, 0.05, 0.14);
  }

  // Offset rooftop room and the same broad gable, now tiled and edged with a ridge cap.
  B(M.ivory, -1.4535, 4.285, -1.1978, 2.045, 0.13, 1.966);
  roundedBox(WALL, -1.4535, 4.625, -1.1978, 1.895, 0.65, 1.816, 0.025, soft);
  prism(ROOF, WALL, -1.4535, 4.9, -1.1978, 2.295, 2.216, 0.745, { ridge: 'x', slab: 0.08, uv: 1.1, res: 1.2 });
  roundedBox(M.navy, -1.4535, row.h - 0.035, -1.1978, 2.34, 0.07, 0.14, 0.025, soft);
  B(M.ivory, -1.4535, 4.925, -0.083, 2.295, 0.06, 0.06);
  B(M.ivory, -1.4535, 4.925, -2.312, 2.295, 0.06, 0.06);
  B(M.warmGrey, -1.4535, 4.6, -0.281, 0.47, 0.25, 0.045);
  for (let i = 0; i < 5; i++) B(M.navy, -1.4535, 4.52 + i * 0.04, -0.251, 0.37, 0.018, 0.03);

  // Main salon panes and original three upstairs windows.
  window(-1.7693, 1.225, front, 1.54, 1.48, '+z', 0);
  window(1.4417, 1.225, front, 1.54, 1.48, '+z', 1);
  for (const x of [-1.7693, -0.1375, 1.4417]) window(x, 3.59, front, 1.18, 0.84);
  for (const z of [-1.4289, 0.1888]) window(right, 1.24, z, 0.84, 1.12, '+x', z < 0 ? 1 : 0);
  window(left, 3.47, -0.85, 1.14, 0.9, '-x');
  for (const x of [-1.64, 0.98]) window(x, 3.46, back, 1.15, 0.86, '-z');
  window(0.72, 1.3, back, 1.34, 0.78, '-z');

  // Shallow glazed entrance vestibule under the existing porch; front leaf is at row.entrance.
  const vd = ez - front;
  B(WALL, ex, 1.21, front + vd / 2 - 0.025, 1.18, 2.1, vd - 0.05);
  for (const s of [-1, 1]) {
    const f = face(ex + s * 0.593, 1.23, front + vd / 2, s > 0 ? '+x' : '-x');
    f.d(GLASS, 0, 0, 0.004, vd - 0.13, 1.62);
    f.b(M.teal, 0, 0.87, 0.013, vd, 0.06, 0.04);
    f.b(M.teal, 0, -0.87, 0.013, vd, 0.06, 0.04);
  }
  const entry = face(ex, 1.18, ez, '+z');
  entry.b(M.charcoal, 0, 0, -0.04, 1.16, 2.08, 0.07);
  entry.d(GLASS, 0, 0, 0.002, 1.02, 1.94);
  for (const s of [-1, 1]) {
    entry.b(M.teal, s * 0.551, 0, 0.03, 0.058, 2.08, 0.09);
    entry.b(M.teal, 0, s * 1.011, 0.03, 1.16, 0.058, 0.09);
  }
  entry.b(M.teal, 0, -0.64, 0.03, 1.05, 0.065, 0.065);
  entry.b(M.brass, 0, -0.05, 0.113, 0.64, 0.034, 0.035);
  for (const s of [-1, 1]) entry.b(M.brass, s * 0.27, -0.05, 0.078, 0.025, 0.07, 0.07);
  entry.d(SIGN, 0, 0.42, 0.012, 0.56, 0.24, [186, 107, 157, 66, 512, 256]);
  entry.d(ROOM, 0, -0.59, 0.076, 0.4, 0.3, [129, 161, 110, 94, 256, 256]);
  roundedBox(M.warmGrey, ex, 0.04, porchFront - 0.17, 1.24, 0.08, 0.34, 0.02, soft);
  roundedBox(M.ivory, ex, 0.12, ez + 0.11, 1.15, 0.08, 0.28, 0.02, soft);
  B(M.charcoal, ex, 0.164, ez + 0.12, 0.83, 0.008, 0.23);
  B(M.brass, ex, 2.267, ez - 0.025, 0.36, 0.07, 0.19);
  B(M.butter, ex, 2.256, ez + 0.073, 0.29, 0.04, 0.012);
  crop(decal(SIGN, -0.99, 2.095, front + 0.055, 0.34, 0.146, '+z'), 186, 185, 157, 66, 512, 256);

  // Terracotta wraparound canopy, narrow ivory stripes, valances and grounded oak columns.
  const aw = 6.014, awx = 0.0125, az = 1.751, ay = 2.42;
  transform(B(M.clay, awx, ay, az, aw, 0.07, 1.323), { rotX: 7, about: [awx, ay, az] });
  for (let x = awx - aw / 2 + 0.19; x < awx + aw / 2 - 0.05; x += 0.42) {
    transform(B(M.ivory, x, ay + 0.041, az, 0.085, 0.012, 1.32), { rotX: 7, about: [awx, ay, az] });
    B(M.ivory, x, 2.3, porchFront - 0.025, 0.085, 0.12, 0.05);
  }
  B(M.clay, awx, 2.3, porchFront - 0.027, aw, 0.12, 0.046);
  B(M.clay, 2.686, 2.5, -0.611625, 0.61, 0.07, 3.40325);
  for (let z = -2.15; z < 1.05; z += 0.42) B(M.ivory, 2.686, 2.541, z, 0.61, 0.012, 0.085);
  B(M.clay, row.w / 2 - 0.025, 2.46, -0.611625, 0.05, 0.15, 3.40325);
  transform(B(M.clay, row.w / 2 - 0.025, ay - 0.045, az, 0.05, 0.12, 1.323), { rotX: 7, about: [awx, ay, az] });
  for (const [x, z] of [[-2.8945, porchFront - 0.1], [2.6195, porchFront - 0.1], [2.91, -2.16]]) {
    const ceiling = z < 0 ? 2.49 : 2.33;
    B(M.warmGrey, x, 0.05, z, 0.16, 0.1, 0.16);
    roundedBox(M.oak, x, (ceiling + 0.06) / 2, z, 0.09, ceiling - 0.06, 0.09, 0.015, soft);
    B(M.oak, x, ceiling - 0.05, z - 0.07, 0.1, 0.075, 0.26);
  }

  // Main sign repeats the original scissors motif and is visibly bracketed back to the wall.
  for (const x of [cx - 1.31, cx + 1.31]) B(M.brass, x, 2.84, 1.27, 0.055, 0.35, 0.32);
  roundedBox(M.teal, cx, 2.84, 1.442, 3.43, 0.65, 0.11, 0.045, soft);
  crop(decal(SIGN, cx, 2.84, 1.5, 3.33, 0.625, '+z'), 1, 1, 510, 94, 512, 256);

  // A small projecting side sign, supported from the side wall, useful from either street approach.
  B(M.brass, right + 0.2, 3.43, 0.8, 0.41, 0.045, 0.045);
  B(M.brass, right + 0.2, 2.78, 0.8, 0.41, 0.045, 0.045);
  roundedBox(M.teal, right + 0.33, 3.105, 0.8, 0.075, 0.86, 0.48, 0.025, soft);
  for (const s of [-1, 1]) crop(decal(SIGN, right + 0.33 + s * 0.039, 3.105, 0.8, 0.44, 0.8, s > 0 ? '+x' : '-x'), 356, 107, 150, 144, 512, 256);

  // Welcome board, with both A-frame pairs touching the pavement and a real top hinge.
  const legCy = (0.97 * Math.cos(Math.PI / 15) + 0.045 * Math.sin(Math.PI / 15)) / 2;
  for (const s of [-1, 1]) for (const side of [-1, 1]) {
    transform(B(M.oak, 0.99 + side * 0.26, legCy, 2.12 + s * 0.1, 0.045, 0.97, 0.045), { rotX: -s * 12, about: [0.99, legCy, 2.12 + s * 0.1] });
  }
  const board = B(M.oak, 0.99, 0.58, 2.232, 0.59, 0.75, 0.045);
  const menu = crop(decal(SIGN, 0.99, 0.58, 2.257, 0.52, 0.68, '+z'), 3, 105, 174, 148, 512, 256);
  for (const part of [board, menu]) transform(part, { rotX: -12, about: [0.99, 0.58, 2.232] });
  B(M.brass, 0.99, 0.956, 2.12, 0.6, 0.035, 0.06);

  // A narrow waiting bench sits below the left display, leaving the entrance and step clear.
  for (const x of [-2.12, -1.36]) for (const z of [1.79, 2.065]) B(M.charcoal, x, 0.22, z, 0.045, 0.44, 0.045);
  for (let i = 0; i < 3; i++) B(M.oak, -1.74, 0.455, 1.77 + i * 0.135, 1.08, 0.055, 0.11);
  for (const x of [-2.12, -1.36]) B(M.charcoal, x, 0.59, 1.758, 0.038, 0.39, 0.038);
  for (const y of [0.64, 0.77]) B(M.oak, -1.74, y, 1.78, 1.08, 0.095, 0.035);

  function plant(x, z, radius, h, flower = false) {
    C(M.clay, x, h * 0.29, z, radius, h * 0.58);
    C(M.ivory, x, h * 0.55, z, radius + 0.012, 0.045, { caps: false });
    C(M.charcoal, x, h * 0.58, z, radius - 0.025, 0.012);
    for (let i = 0; i < 3; i++) {
      const a = i * 2.4, px = x + Math.sin(a) * radius * 0.37, pz = z + Math.cos(a) * radius * 0.37;
      C(M.sage, px, h * 0.77, pz, radius * 0.69, h * 0.48, { seg: 6, bevel: radius * 0.45 });
      if (flower) C(i % 2 ? M.blush : M.butter, px, h * 1.035, pz, radius * 0.32, 0.045, { seg: 6 });
    }
  }
  plant(-2.55, 1.94, 0.18, 0.66, true);
  plant(2.23, 1.91, 0.19, 0.79);
  plant(-2.45, -2.19, 0.13, 0.51);

  // A freestanding salon pole has a striped barrel mapped to a spare strip of the room atlas.
  // The stem and caps meet the barrel, and its square foot rests on the pavement.
  const poleX = -2.54, poleZ = 2.18;
  B(M.brass, poleX, 0.04, poleZ, 0.2, 0.08, 0.2);
  C(M.charcoal, poleX, 0.40, poleZ, 0.035, 0.64);
  C(M.brass, poleX, 0.74, poleZ, 0.105, 0.06);
  const barrel = C(ROOM, poleX, 1.115, poleZ, 0.09, 0.69, { seg: 12, caps: false });
  for (let i = 0; i < barrel.uvs.length / 2; i++) {
    barrel.uvs[i * 2] = (240.5 + (i % 13) * 15 / 12) / 256;
    barrel.uvs[i * 2 + 1] = (255 - Math.floor(i / 13) * 94) / 256;
  }
  C(M.brass, poleX, 1.49, poleZ, 0.105, 0.06);

  // A lived-in upstairs window box, within the original rear parapet's footprint.
  B(M.clay, -1.64, 2.92, back - 0.1, 0.98, 0.19, 0.23);
  B(M.ivory, -1.64, 3.005, back - 0.1, 1.02, 0.035, 0.24);
  for (const x of [-1.98, -1.3]) B(M.charcoal, x, 2.82, back - 0.06, 0.045, 0.15, 0.14);
  for (let i = 0; i < 3; i++) {
    const x = -1.94 + i * 0.3;
    C(i === 1 ? M.mint : M.sage, x, 3.075, back - 0.11, 0.13, 0.24, { seg: 6, bevel: 0.055 });
    if (i !== 1) C(i === 0 ? M.blush : M.butter, x, 3.205, back - 0.11, 0.055, 0.045, { seg: 6 });
  }

  // Back service entrance, outdoor condenser on brackets, bins and tidy exposed services.
  const rear = face(-1.664, 1.175, back - 0.012, '-z');
  rear.b(M.ivory, 0, 0, 0.02, 0.94, 2.05, 0.07);
  rear.b(M.teal, 0, -0.02, 0.067, 0.78, 1.91, 0.04);
  rear.d(GLASS, 0, 0.55, 0.089, 0.61, 0.53);
  for (const u of [-0.24, 0, 0.24]) rear.b(M.brass, u, -0.24, 0.094, 0.014, 1.0, 0.016);
  rear.b(M.brass, 0.25, -0.06, 0.123, 0.035, 0.2, 0.045);
  B(M.ivory, -1.664, 0.075, back - 0.1, 1.02, 0.15, 0.25);
  B(M.brass, -1.664, 2.33, back - 0.08, 0.25, 0.12, 0.12);
  B(M.butter, -1.664, 2.33, back - 0.145, 0.18, 0.075, 0.018);
  for (const x of [0.98, 1.64]) {
    B(M.charcoal, x, 2.22, back - 0.095, 0.045, 0.24, 0.045);
    B(M.charcoal, x, 2.12, back - 0.12, 0.045, 0.045, 0.24);
  }
  roundedBox(M.steel, 1.31, 2.45, back - 0.115, 0.97, 0.59, 0.23, 0.045, soft);
  crop(decal(ROOM, 1.31, 2.45, back - 0.233, 0.88, 0.52, '-z'), 1, 161, 126, 94, 256, 256);
  B(M.ivory, 1.94, 2.67, back - 0.08, 0.075, 0.4, 0.07);
  B(M.ivory, 1.76, 2.85, back - 0.08, 0.36, 0.07, 0.07);
  for (const [x, mat] of [[0.34, M.teal], [0.78, M.navy]]) {
    roundedBox(mat, x, 0.265, back - 0.065, 0.32, 0.53, 0.29, 0.035, soft);
    B(M.ivory, x, 0.54, back - 0.065, 0.35, 0.045, 0.31);
    B(M.ivory, x, 0.36, back - 0.214, 0.15, 0.08, 0.012);
    B(M.charcoal, x, 0.49, back - 0.225, 0.11, 0.025, 0.025);
  }
  B(M.navy, cx, 4.135, back - 0.14, 5.6, 0.09, 0.11);
  for (const x of [left - 0.105, right + 0.105]) {
    C(M.steel, x, 2.19, back - 0.085, 0.036, 3.98, { caps: false });
    C(M.steel, x, 4.16, back - 0.015, 0.036, 0.15, { axis: 'z', caps: false });
    C(M.steel, x, 0.21, back - 0.12, 0.036, 0.14, { axis: 'z', caps: false });
    for (const y of [0.6, 2.0, 3.6]) B(M.warmGrey, x, y, back - 0.054, 0.1, 0.035, 0.07);
  }

  // A small ribbed steel roof tank and a rain-capped vent sit firmly on the flat roof.
  for (const x of [0.93, 1.53]) B(M.warmGrey, x, 4.32, -1.2, 0.13, 0.2, 0.57);
  C(M.steel, 1.23, 4.79, -1.2, 0.4, 0.74, { seg: 12, bevel: 0.035 });
  for (const y of [4.51, 4.77, 5.04]) C(M.ivory, 1.23, y, -1.2, 0.407, 0.027, { seg: 12, caps: false });
  C(M.warmGrey, 1.23, 5.17, -1.2, 0.31, 0.04, { seg: 12 });
  C(M.steel, 1.23, 5.23, -1.2, 0.065, 0.1);
  C(M.steel, 0.8, 4.48, -1.2, 0.027, 0.28, { axis: 'x' });
  C(M.steel, 0.68, 4.35, -1.2, 0.027, 0.28);
  C(M.steel, 0.22, 4.41, -0.14, 0.105, 0.38);
  C(M.charcoal, 0.22, 4.58, -0.14, 0.12, 0.07);
  C(M.steel, 0.22, 4.64, -0.14, 0.18, 0.06);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.48 } };
}
