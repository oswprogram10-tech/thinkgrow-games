// C09 neighbourhood shops: retain the original hip roof, or the two-storey
// parapet / gabled rooftop room, and the complete original canopy and bench.
import { allParts, box, roundedBox, cylinder, decal, prism, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, brickTexture, tileTexture } from '../../style.mjs';

const M = { wall: 0, trim: 1, slate: 2, canopy: 3, door: 4, glass: 5,
  wood: 6, brass: 7, dark: 8, metal: 9, pot: 10, leaf: 11, sign: 12,
  display: 13, labels: 14, dado: 15, light: 16, accent: 17, masonry: 18 };
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 10 };
const cyl = { seg: 8, res: 10 };

function polygon(material, vertices, normal, uv = 1) {
  const positions = vertices.flat(), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k])));
  const max = [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k])));
  const n = normal || (() => {
    const a = vertices[1].map((v, k) => v - vertices[0][k]);
    const b = vertices[2].map((v, k) => v - vertices[0][k]);
    const c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    return c.map(v => v / Math.hypot(...c));
  })();
  allParts().push({ material, positions, normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(v => [v[0] / uv, v[2] / uv]), indices, box: { min, max } });
}

function hipRoof(cx, cz, width, depth, eave, height) {
  const x0 = cx - width / 2, x1 = cx + width / 2;
  const z0 = cz - depth / 2, z1 = cz + depth / 2;
  const a = [x0, eave, z1], b = [x1, eave, z1];
  const c = [x1, eave, z0], d = [x0, eave, z0];
  const l = [cx - width / 4, eave + height, cz];
  const r = [cx + width / 4, eave + height, cz];
  polygon(M.slate, [a, b, r, l]);
  polygon(M.slate, [b, c, r]);
  polygon(M.slate, [c, d, l, r]);
  polygon(M.slate, [d, a, l]);
  // The original 10 cm gutters determine the exact catalogue extents.
  for (const z of [z0, z1]) box(M.slate, cx, eave, z, width, .12, .10);
  for (const x of [x0, x1]) box(M.slate, x, eave, cz, .10, .12, depth);
  box(M.slate, cx, eave + height - .014, cz, width / 2, .028, .035);
}

function onFace(face, origin, fn) {
  const start = allParts().length;
  fn();
  const angle = face === '+x' ? 90 : face === '-x' ? -90 : face === '-z' ? 180 : 0;
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: origin });
}

function label(index, x, y, z, width, height, face = '+z') {
  const p = decal(M.labels, x, y, z, width, height, face);
  const u = (index % 4) / 4, v = Math.floor(index / 4) / 4, s = 1 / 4;
  p.uvs = [u, v + s, u + s, v + s, u + s, v, u, v];
  return p;
}

function window(face, x, y, z, w, h, shop = false) {
  onFace(face, [x, y, z], () => {
    const t = .065;
    // Four separate frame members, not a solid slab behind the pane.
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - t / 2), 0, .035, t, h, .075);
      box(M.trim, 0, s * (h / 2 - t / 2), .035, w - 2 * t, t, .075);
    }
    box(M.glass, 0, 0, .049, w - 2 * t, h - 2 * t, .032);
    if (shop) decal(M.display, 0, 0, .0675, w - 2 * t, h - 2 * t, '+z');
    // Frame and pane faces deliberately differ by centimetres.
    box(M.trim, 0, 0, .087, .035, h - 2 * t, .024);
    box(M.trim, 0, -.045, .087, w - 2 * t, .035, .024);
    roundedBox(M.trim, 0, -h / 2 - .005, .075, w + .09, .07, .19, .009, soft);
  });
}

function door(face, x, z, { front = false, wallZ = z } = {}) {
  onFace(face, [x, 0, z], () => {
    const w = front ? .88 : .81, top = front ? 1.84 : 1.75;
    const bottom = .18;
    if (front) {
      const depth = z - wallZ;
      // A shallow entrance reveal brings the leaf to the supplied entrance.
      for (const s of [-1, 1]) {
        box(M.trim, s * (w / 2 - .045), (top + bottom) / 2, -depth / 2,
          .09, top - bottom, depth);
        box(M.glass, s * (w / 2 - .046), 1.05, -depth / 2,
          .094, .94, Math.max(.02, depth - .13));
      }
      box(M.trim, 0, top - .045, -depth / 2, w, .09, depth + .03);
    }
    for (const s of [-1, 1]) box(M.trim, s * (w / 2 - .04), (bottom + top) / 2,
      -.026, .08, top - bottom, .11);
    box(M.trim, 0, top - .04, -.026, w, .08, .11);
    box(M.door, 0, (bottom + top - .10) / 2, -.03, w - .16, top - bottom - .10, .06);
    for (const s of [-1, 0, 1]) box(M.brass, s * .205, .91, .008, .016, 1.16, .014);
    for (const yy of [.40, 1.32]) box(M.door, 0, yy, .012, w - .23, .024, .022);
    box(M.brass, .205, .94, .042, .027, .22, .04);
    box(M.brass, .205, .94, .067, .055, .025, .018);
    box(M.trim, 0, .04, .025, w + .07, .08, .29);
    box(M.trim, 0, .11, -.035, w + .03, .06, .25);
    if (front) label(0, -.02, 1.45, .012, .28, .12);
    else label(6, 0, 1.42, .014, .21, .10);
  });
}

function bench(x, z, bath) {
  const start = allParts().length;
  for (const s of [-1, 1]) {
    for (const zz of [-.16, .16]) box(M.wood, s * .40, .19, zz, .07, .38, .07);
    box(M.wood, s * .42, .55, .01, .09, .30, .50);
    box(M.brass, s * .42, .395, .01, .035, .035, .40);
  }
  for (let i = 0; i < 3; i++) box(M.wood, 0, .40, -.16 + i * .145, .95, .075, .13, { uv: .7 });
  for (let i = 0; i < 3; i++) box(M.wood, 0, .53 + i * .115, -.205, .89, .095, .065, { uv: .7 });
  if (bath) {
    box(M.accent, .20, .472, .01, .26, .07, .27);
    box(M.trim, .20, .522, .01, .24, .03, .25);
  }
  for (const p of allParts().slice(start)) transform(p, { move: [x, 0, z] });
}

function plant(x, z, scale = 1) {
  cylinder(M.pot, x, .14 * scale, z, .145 * scale, .28 * scale, cyl);
  cylinder(M.pot, x, .27 * scale, z, .165 * scale, .045 * scale, cyl);
  cylinder(M.dark, x, .286 * scale, z, .135 * scale, .014 * scale, cyl);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, radius = .11 * scale;
    const px = x + Math.cos(a) * radius, pz = z + Math.sin(a) * radius;
    const h = (.24 + (i % 3) * .065) * scale;
    const leaf = roundedBox(M.leaf, px, .29 * scale + h / 2, pz,
      .085 * scale, h, .07 * scale, .025 * scale, soft);
    transform(leaf, { rotZ: Math.cos(a) * 20, rotY: i * 50, about: [px, .29 * scale, pz] });
  }
}

function acAndServices(cx, back, right, wallTop) {
  onFace('-z', [cx, 2.05, back], () => {
    for (const s of [-1, 1]) box(M.metal, s * .29, -.25, .09, .035, .05, .20);
    roundedBox(M.metal, 0, 0, .12, .83, .45, .20, .018, soft);
    cylinder(M.dark, -.16, 0, .229, .15, .018, { ...cyl, axis: 'z', seg: 12 });
    for (const yy of [-.10, 0, .10]) box(M.metal, -.16, yy, .240, .27, .015, .014);
    box(M.metal, -.16, 0, .240, .016, .29, .014);
    for (let i = 0; i < 5; i++) box(M.dark, .245, -.13 + i * .065, .227, .22, .017, .015);
    box(M.trim, .45, -.22, .04, .045, .42, .08);
  });
  const py = wallTop - .17;
  cylinder(M.slate, right - .12, py / 2 + .12, back - .065, .035, py, cyl);
  for (const y of [.36, 1.4, wallTop - .25]) box(M.metal, right - .12, y, back - .035, .105, .028, .12);
  box(M.slate, right - .12, .12, back - .11, .07, .07, .15);
  onFace('-z', [right - .54, .80, back], () => {
    box(M.metal, 0, 0, .055, .30, .41, .11);
    box(M.glass, 0, .07, .115, .18, .12, .012);
    box(M.dark, 0, -.08, .12, .15, .025, .012);
    cylinder(M.metal, 0, -.32, .03, .018, .22, cyl);
  });
}

function bin(x, z) {
  roundedBox(M.door, x, .28, z, .34, .56, .20, .024, soft);
  box(M.dark, x, .58, z, .38, .045, .22);
  box(M.brass, x, .37, z - .113, .16, .035, .014);
  label(7, x, .31, z - .103, .20, .16, '-z');
}

function shopBoard(x, z, bath) {
  const lean = Math.atan2(-.16, .75) * 180 / Math.PI;
  for (const sx of [-.16, .16]) {
    for (const foot of [.10, -.26]) {
      const dz = -.06 - foot, len = Math.hypot(.75, dz);
      const leg = box(M.wood, x + sx, .375, z + (foot - .06) / 2, .042, len, .042);
      transform(leg, { rotX: Math.atan2(dz, .75) * 180 / Math.PI,
        about: [x + sx, .375, z + (foot - .06) / 2] });
      transform(leg, { move: [0, -leg.box.min[1], 0] });
    }
  }
  const cy = .43, cz = z + .10 - .16 * cy / .75;
  const board = roundedBox(M.wood, x, cy, cz, .43, .52, .045, .008, soft);
  transform(board, { rotX: lean, about: [x, cy, cz] });
  const face = label(bath ? 4 : 3, x, cy, cz + .025, .36, .44);
  transform(face, { rotX: lean, about: [x, cy, cz] });
  box(M.brass, x, .24, z - .075, .34, .018, .28);
}

function roofVent(x, z, roofY, slope) {
  const w = .34, d = .28, t = roofY + .08;
  const a = [x - w / 2, roofY - slope * d / 2, z - d / 2];
  const b = [x + w / 2, roofY - slope * d / 2, z - d / 2];
  const c = [x + w / 2, roofY + slope * d / 2, z + d / 2];
  const f = [x - w / 2, roofY + slope * d / 2, z + d / 2];
  polygon(M.metal, [a, b, [b[0], t, b[2]], [a[0], t, a[2]]].reverse());
  polygon(M.metal, [b, c, [c[0], t, c[2]], [b[0], t, b[2]]].reverse());
  polygon(M.metal, [c, f, [f[0], t, f[2]], [c[0], t, c[2]]].reverse());
  polygon(M.metal, [f, a, [a[0], t, a[2]], [f[0], t, f[2]]].reverse());
  box(M.metal, x, t + .06, z, w, .12, d);
  box(M.slate, x, t + .138, z, w + .04, .036, d + .04);
  for (let i = 0; i < 3; i++) box(M.dark, x, t + .025 + i * .032, z + d / 2 + .004, .25, .012, .008);
}

function displayBowl(x, y, z) {
  const profile = [[0, 0, 0, -1], [.075, 0, .8, -.6], [.108, .08, .9, -.3],
    [.095, .08, -.9, .3], [.065, .018, -.8, .6], [0, .018, 0, 1]];
  const positions = [], normals = [], uvs = [], indices = [], seg = 10;
  for (const [radius, yy, nr, ny] of profile) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2;
    positions.push(x + Math.cos(a) * radius, y + yy, z + Math.sin(a) * radius);
    normals.push(Math.cos(a) * nr, ny, Math.sin(a) * nr);
    uvs.push(i / seg, yy / .08);
  }
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < seg; i++) {
    const a = j * (seg + 1) + i, b = a + seg + 1;
    indices.push(a, b + 1, a + 1, a, b, b + 1);
  }
  allParts().push({ material: M.trim, positions, normals, uvs, indices,
    box: { min: [x - .108, y, z - .108], max: [x + .108, y + .08, z + .108] } });
}

function merchandise(x, z, bath, big) {
  for (const sx of [-.22, .22]) for (const sz of [-.105, .105])
    box(M.wood, x + sx, .20, z + sz, .035, .40, .035);
  roundedBox(M.wood, x, .42, z, .56, .055, .30, .008, soft);
  box(M.wood, x, .12, z, .48, .035, .25);
  box(M.door, x, .33, z + .135, .30, .14, .025);
  if (bath) {
    for (let i = 0; i < 3; i++) roundedBox(i === 1 ? M.accent : M.trim,
      x - .12, .469 + i * .043, z, .25, .043, .24, .012, soft);
    cylinder(M.accent, x + .15, .535, z + .025, .06, .18, cyl);
    box(M.brass, x + .15, .635, z + .025, .026, .035, .025);
    box(M.brass, x + .175, .655, z + .025, .075, .016, .022);
    label(9, x, .33, z + .150, .26, .12);
  } else {
    displayBowl(x - .12, .4475, z);
    cylinder(M.accent, x + .14, .535, z, .061, .17, cyl);
    cylinder(M.brass, x + .14, .625, z, .065, .025, cyl);
    label(12, x, .33, z + .150, .26, .12);
  }
  if (big) {
    box(M.accent, x, .205, z, .25, .12, .20);
    box(M.trim, x, .275, z, .255, .018, .205);
  }
}

async function texturesFor(bath) {
  const shop = bath ? '욕실용품점' : '생활잡화점';
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="384" height="176">
    <rect width="384" height="176" fill="${bath ? '#355d64' : '#356452'}"/>
    <rect x="8" y="8" width="368" height="160" rx="4" fill="none" stroke="#eedca1" stroke-width="3"/>
    <path d="M22 78 L43 37 L65 78 Z" fill="#f2e4bb"/><circle cx="58" cy="42" r="8" fill="#ceb070"/>
    <text x="216" y="87" text-anchor="middle" font-size="48" font-family="WenQuanYi Zen Hei" fill="#fff3d4">${shop}</text>
    <path d="M76 107H350" stroke="#baa36d" stroke-width="2"/>
    <text x="205" y="141" text-anchor="middle" font-size="22" font-family="WenQuanYi Zen Hei" fill="#e9d8aa">${bath ? '수건 · 비누 · 욕실소품' : '바구니 · 그릇 · 생활소품'}</text>
    </svg>`, 256, 128);
  const products = bath
    ? `<path d="M28 52H79V104H28Z" fill="#e8e4d1"/><path d="M35 55V100M43 55V100" stroke="#88aba9" stroke-width="3"/>
       <rect x="91" y="71" width="32" height="34" rx="5" fill="#d5b9c9"/><rect x="99" y="60" width="15" height="13" fill="#ede6ce"/>
       <rect x="141" y="64" width="25" height="42" rx="5" fill="#c1d9cb"/><path d="M148 60V52H169" fill="none" stroke="#e7ddbb" stroke-width="6"/>
       <rect x="185" y="83" width="41" height="22" rx="7" fill="#e2d7a5"/>
       <rect x="27" y="170" width="64" height="14" rx="4" fill="#d6b7b2"/><rect x="31" y="155" width="60" height="14" rx="4" fill="#eee5ca"/>
       <rect x="31" y="141" width="60" height="12" rx="4" fill="#a9c5cb"/>
       <path d="M113 148H158L151 184H121Z" fill="#e7dbc1"/><path d="M119 150Q135 126 152 150" stroke="#b6c1ab" fill="none" stroke-width="5"/>
       <rect x="180" y="139" width="21" height="45" rx="5" fill="#96b5ab"/><rect x="207" y="150" width="20" height="34" rx="4" fill="#d3c4a4"/>`
    : `<path d="M28 66H79L72 105H35Z" fill="#c3aa78"/><path d="M32 68Q53 37 75 68" fill="none" stroke="#e8d1a2" stroke-width="5"/>
       <path d="M93 85H132L128 105H98Z" fill="#efe4c5"/><path d="M99 77H127L124 87H102Z" fill="#d0b1a2"/>
       <rect x="148" y="72" width="24" height="33" rx="5" fill="#b2c7c0"/><path d="M171 80Q191 80 175 96" fill="none" stroke="#b2c7c0" stroke-width="6"/>
       <path d="M201 62H222L227 103H196Z" fill="#e7d5a5"/>
       <rect x="26" y="142" width="60" height="42" rx="2" fill="#bd9b6b"/><path d="M32 151H81M32 160H81M32 169H81" stroke="#dec59a" stroke-width="3"/>
       <rect x="108" y="148" width="30" height="36" rx="6" fill="#e0cab1"/><rect x="114" y="141" width="18" height="9" fill="#a3afa1"/>
       <rect x="158" y="159" width="28" height="25" rx="4" fill="#bbcbc0"/><path d="M184 164Q203 164 187 179" stroke="#bbcbc0" stroke-width="5" fill="none"/>
       <path d="M211 145H229L233 183H208Z" fill="#dcbea8"/>`;
  const display = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#9dc8bb"/>
    <path d="M18 29H238V192H18Z" fill="#9abeb2"/>
    <path d="M18 107H238V115H18ZM18 186H238V194H18Z" fill="#cfceb0"/>
    ${products}<path d="M15 28H20V194H15ZM236 28H241V194H236Z" fill="#bcd2be"/>
    <rect x="103" y="213" width="52" height="17" rx="2" fill="#e9e1c4"/>
    <text x="129" y="225" text-anchor="middle" fill="#667f70" font-family="sans-serif" font-size="11">${bath ? 'SOAP' : 'DAILY'}</text>
    </svg>`, 256, 256);
  const labels = ['영업중', '12-3', '12-5', '오늘의 소품', '보송한 하루', '10:00–20:00', '후문', '재활용', '택배', '물 절약', '동네 가게', '3,000', '생활 소품', '욕실 소품', '환영합니다', 'C09'];
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels.map((text, i) => {
    const x = i % 4 * 64, y = Math.floor(i / 4) * 64;
    return `<rect x="${x}" y="${y}" width="64" height="64" fill="${i === 1 || i === 2 ? '#355d64' : '#f2e5be'}"/>
      <rect x="${x + 3}" y="${y + 3}" width="58" height="58" rx="3" stroke="#b79861" fill="none" stroke-width="2"/>
      <text x="${x + 32}" y="${y + 37}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${text.length > 5 ? 10 : text.length > 4 ? 11 : 15}" fill="${i === 1 || i === 2 ? '#fff1c8' : '#45665b'}">${text}</text>`;
  }).join('')}</svg>`, 256, 256);
  return [sign, display, await woodTexture('oak', { size: 128, marks: false }), atlas,
    bath ? await tileTexture(P.teal, { size: 128, count: 4, grout: P.cream })
      : await brickTexture(P.clay, { size: 128, rows: 5, mortar: P.sand })];
}

export default async function make(row) {
  const bath = row.short.includes('-07-'), big = row.short.includes('-b-');
  const { w: W, d: D, h: H } = row;
  const bw = W - (big ? .775 : .5), bd = D - (big ? 1.575 : 1.13);
  const cx = big ? -.1375 : 0, cz = big ? -.5375 : -.315;
  const front = cz + bd / 2, back = cz - bd / 2;
  const left = cx - bw / 2, right = cx + bw / 2;
  const top = big ? 4.13 : 2.63, canopyY = big ? 2.15 : 1.95;
  const e = row.entrance;

  box(M.masonry, cx, .09, cz, bw + .15, .18, bd + .15);
  box(M.wall, cx, (top + .18) / 2, cz, bw, top - .18, bd);
  // A low material band leaves the original broad, clear cream walls intact.
  box(M.dado, cx, .31, front + .012, bw, .25, .024, { uv: .9 });
  box(M.dado, right + .012, .31, cz, .024, .25, bd, { uv: .9 });
  box(M.dado, left - .012, .31, cz, .024, .25, bd, { uv: .9 });
  box(M.dado, cx, .31, back - .012, bw, .25, .024, { uv: .9 });

  if (!big) {
    hipRoof(cx, cz, bw + .4, bd + .4, top, H - top);
    const vz = cz - bd * .27, slope = (H - top) / ((bd + .4) / 2);
    roofVent(cx + .64, vz, H - (cz - vz) * slope, slope);
  }
  else {
    const rw = bw + .4, rd = bd + .4;
    box(M.slate, cx, 4.195, cz, rw, .13, rd);
    for (const x of [cx - rw / 2, cx + rw / 2]) box(M.masonry, x, 4.27, cz, .10, .28, rd);
    for (const z of [cz - rd / 2, cz + rd / 2]) box(M.masonry, cx, 4.27, z, rw, .28, .10);
    const roomW = bw * .36, roomD = bd * .55;
    const rx = cx - bw * .25, rz = cz - bd * .20;
    box(M.masonry, rx, 4.22, rz, roomW + .15, .16, roomD + .15);
    box(M.masonry, rx, 4.625, rz, roomW, .65, roomD);
    prism(M.slate, M.slate, rx, 4.95, rz, roomW + .4, roomD + .4, .70,
      { ridge: 'x', slab: .08, res: 10 });
    for (const z of [rz - (roomD + .4) / 2, rz + (roomD + .4) / 2])
      box(M.slate, rx, 4.90, z, roomW + .4, .12, .09);
    // Six-sided ridge cap, exactly the original highest point.
    cylinder(M.slate, rx, H - .05, rz, .05, roomW + .4,
      { axis: 'x', seg: 6, res: 10 });
    onFace('+z', [rx, 4.61, rz + roomD / 2], () => {
      box(M.trim, 0, 0, .025, .49, .30, .05);
      box(M.dark, 0, 0, .058, .40, .23, .014);
      for (let i = 0; i < 4; i++) box(M.metal, 0, -.085 + i * .057, .073, .37, .015, .02);
    });
    const tx = cx + bw * .26, tz = cz - bd * .20;
    for (const s of [-1, 1]) box(M.metal, tx + s * .20, 4.34, tz, .055, .16, .48);
    cylinder(M.metal, tx, 4.65, tz, .32, .53, { ...cyl, seg: 12 });
    for (const y of [4.42, 4.86]) cylinder(M.slate, tx, y, tz, .325, .035, { ...cyl, seg: 12 });
    cylinder(M.metal, tx, 4.94, tz, .13, .05, cyl);
    box(M.metal, tx + .27, 4.53, tz, .09, .09, .09);
  }

  const canopyW = bw + (big ? .45 : .20), canopyD = big ? 1.35 : .90;
  const canopyZ = front + (big ? .65 : .43);
  roundedBox(M.canopy, cx, canopyY + .065, canopyZ - .003, canopyW, .13, canopyD - .006, .012, soft);
  const edgeZ = canopyZ + canopyD / 2;
  const stripes = Math.floor(canopyW / .30);
  for (let i = 0; i < stripes; i++) box(M.trim, cx + (i - (stripes - 1) / 2) * .30,
    canopyY + .065, edgeZ - .006, .075, .102, .012);
  for (const x of [cx - bw * .29, cx + bw * .29])
    box(M.light, x, canopyY - .012, canopyZ, .38, .024, .17);
  for (const x of [cx - bw * .42, cx + bw * .42]) {
    box(M.brass, x, canopyY - .13, front + .022, .035, .26, .045);
    const brace = box(M.brass, x, canopyY - .115, front + .17, .032, .036, .37);
    transform(brace, { rotX: -39, about: [x, canopyY - .115, front + .17] });
  }
  // Posts and the long right-hand return belong to the expanded original.
  if (big) {
    for (const x of [cx - (bw + .25) / 2, cx + (bw + .25) / 2])
      box(M.wood, x, canopyY / 2, front + 1.225, .10, canopyY, .10);
    box(M.canopy, right + .20, canopyY + .065, cz, .65, .13, bd + .25);
  }
  const signZ = front + .395, signY = big ? 2.705 : 2.545;
  for (const x of [cx - .54, cx + .54]) box(M.brass, x, (canopyY + .13 + signY) / 2,
    signZ, .035, signY - canopyY - .13, .05);
  roundedBox(M.door, cx, signY, signZ, 1.65, .75, .09, .014, soft);
  decal(M.sign, cx, signY, signZ + .047, 1.59, .69, '+z');

  const wx = bw * .31, ww = bw * .24 + .13;
  for (const s of [-1, 1]) window('+z', cx + s * wx, 1.155, front + .008, ww, 1.21, true);
  for (const zz of [cz - bd * .27, cz + bd * .22]) window('+x', right + .008, 1.14, zz, .78, .98, bath);
  if (big) {
    for (const x of [cx - wx, cx, cx + wx]) window('+z', x, 3.555, front + .008, ww - .20, .75);
    box(M.trim, cx, 3.04, front + .021, bw, .055, .07);
    for (const s of [-1, 1]) {
      const x = cx + s * wx;
      box(M.pot, x, 3.09, front + .115, .60, .12, .21);
      for (let i = 0; i < 3; i++) roundedBox(M.leaf, x - .19 + i * .19,
        3.185, front + .115, .19, .13, .15, .035, soft);
      for (const sx of [-.22, .22]) {
        box(M.brass, x + sx, 3.025, front + .11, .025, .025, .22);
        box(M.brass, x + sx, 3.07, front + .014, .025, .10, .028);
      }
    }
    window('-z', cx + bw * .04, 3.38, back - .008, .72, .66);
  }

  door('+z', e.x, e.z, { front: true, wallZ: front });
  door('-z', cx - bw * .29, back - .075);
  onFace('+z', [e.x, 1.88, e.z - .015], () => {
    box(M.brass, 0, 0, -.02, .22, .10, .09);
    box(M.light, 0, -.02, .032, .16, .055, .028);
  });
  box(M.door, e.x + .61, 1.75, front + .058, .27, .18, .08);
  label(big ? 2 : 1, e.x + .61, 1.75, front + .10, .24, .15);
  box(M.door, e.x - .59, .95, front + .09, .24, .30, .16);
  box(M.brass, e.x - .59, 1.02, front + .18, .16, .025, .02);

  bench(cx - bw * .32, front + .58, bath);
  plant(cx + bw * .36, front + .57, bath ? 1.05 : .9);
  shopBoard(right - .25, front + (big ? .97 : .75), bath);
  merchandise(cx + bw * .25, front + .27, bath, big);
  acAndServices(cx + bw * .24, back, right, top);
  bin(cx + bw * .36, back - .13);
  plant(cx - bw * .42, back - .115, .76);

  const wall = big ? (bath ? rgb(P.mint) : rgb(P.peach, .95))
    : rgb(P.butter, bath ? .96 : 1);
  return {
    materials: [
      { name: 'Clear warm render', color: wall },
      { name: 'Original cream frames and stone', color: [.947, .871, .708, 1] },
      { name: 'Original dark slate', color: [.122, .178, .202, 1] },
      { name: big ? 'Original terracotta canopy' : 'Original leaf-green canopy', color: big ? [.485, .159, .089, 1] : [.283, .366, .181, 1] },
      { name: 'Deep saturated green joinery', color: bath ? [.115, .235, .255, 1] : [.138, .262, .227, 1] },
      { name: 'Original clean green glass', color: [.347, .624, .558, 1] },
      { name: 'Oak bench and posts', texture: 2 },
      { name: 'Warm brass fittings', color: rgb(P.brass, .78) },
      { name: 'Fan and soil recesses', color: rgb(P.charcoal, .28) },
      { name: 'Matte metal services', color: rgb(P.steel, .72) },
      { name: 'Terracotta pots', color: rgb(P.clay, .68) },
      { name: 'Green planting', color: [.22, .42, .15, 1] },
      { name: 'Korean shop sign', texture: 0 },
      { name: 'Stock behind the original glass colour', texture: 1 },
      { name: 'Shared neighbourhood labels', texture: 3 },
      { name: bath ? 'Glazed lower wall tiles' : 'Brick lower wall band', texture: 4 },
      { name: 'Warm entrance light', color: rgb(P.butter) },
      { name: 'Shop accent and folded towel', color: rgb(big ? P.lilac : P.sky, .85) },
      { name: 'Clear cream podium, parapet and rooftop room', color: rgb(P.butter, .94) },
    ],
    textures: await texturesFor(bath),
    bake: { strength: .15 },
  };
}
