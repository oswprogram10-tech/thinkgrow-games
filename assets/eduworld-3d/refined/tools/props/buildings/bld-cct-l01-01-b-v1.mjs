// Public library B: the original low cream hall, left/rear roof room, hipped slate roof,
// central sage awning and paired reading-room windows, with a sheltered entrance.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c) => `rgb(${c.join(',')})`;
const color = (c, k = 1) => [...c.map((v) => v / 255 * k), 1];
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));

function libraryArt() {
  const books = [P.peach, P.butter, P.sage, P.sky, P.lilac, P.cream, P.teal, P.blush];
  let art = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
  <rect width="256" height="256" fill="${C.ivory}"/>
  <rect width="256" height="128" fill="${C.navy}"/>
  <path d="M0 0H256V20H0Z M0 20H18V128H0Z M236 20H256V128H236Z" fill="${rgb(WOODS.oak.base)}"/>
  <rect x="19" y="20" width="132" height="98" fill="${C.charcoal}"/>
  <rect x="154" y="20" width="82" height="108" fill="${C.cream}"/>
  <rect x="165" y="27" width="60" height="42" fill="${C.sky}" stroke="${C.ivory}" stroke-width="4"/>
  <path d="M194 27v42M165 48h60" stroke="${C.ivory}" stroke-width="3"/>
  <rect x="182" y="73" width="25" height="35" rx="8" fill="${C.peach}"/>
  <path d="M180 106h30v7h-30Z M185 110v18M206 110v18" fill="${C.peach}" stroke="${C.navy}" stroke-width="3"/>
  <path d="M156 94h78v8h-78ZM163 102h5v26h-5ZM224 102h5v26h-5Z" fill="${rgb(WOODS.oak.base)}"/>
  <path d="M176 84q10 -5 19 0q10 -5 19 0v12q-10 -5 -19 0q-10 -5 -19 0Z" fill="${C.ivory}" stroke="${C.teal}" stroke-width="1.5"/>
  <path d="M219 94V74l-8 -9" fill="none" stroke="${C.navy}" stroke-width="3"/>
  <path d="M203 61h16l4 9h-24Z" fill="${C.butter}"/>
  <path d="M160 91v-10m0 5q-10 -8 -6 -12q9 0 6 12m0 -2q9 -12 12 -5q0 6 -12 5" fill="${C.sage}" stroke="${C.sage}" stroke-width="2"/>
  <path d="M153 88h14l-2 8h-10Z" fill="${C.clay}"/>`;
  for (let row = 0; row < 3; row++) {
    const bottom = 48 + row * 31;
    for (let j = 0; j < 13; j++) {
      const width = 5 + j % 3, x = 23 + j * 10, h = 16 + (j * 7 + row * 3) % 11;
      art += `<rect x="${x}" y="${bottom - h}" width="${width}" height="${h}" rx="1" fill="${rgb(books[(j + row * 3) % books.length])}"/>
      <path d="M${x + 1} ${bottom - 5}h${width - 2}" stroke="${C.ivory}" stroke-width="1"/>`;
    }
    art += `<rect x="18" y="${bottom}" width="133" height="5" fill="${rgb(WOODS.oak.base)}"/>`;
  }
  art += `<path d="M0 0H256V128H0Z" fill="${C.sky}" opacity=".17"/>
  <path d="M46 0H65L0 74V49Z M188 0H211L95 128H72Z" fill="${C.ivory}" opacity=".16"/>
  <rect x="0" y="128" width="128" height="64" fill="${C.ivory}"/>
  <rect x="4" y="132" width="120" height="56" rx="3" fill="none" stroke="${C.teal}" stroke-width="3"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.navy}">
  <text x="64" y="149" font-size="14">이용안내</text>
  <text x="64" y="165" font-size="11">09:00 – 18:00</text>
  <text x="64" y="181" font-size="10">월요일 휴관</text>
  </g>
  <rect x="128" y="128" width="128" height="64" fill="${C.teal}"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.ivory}">
  <text x="192" y="152" font-size="21">도서반납</text>
  <text x="192" y="174" font-size="10">다음 만남을 기다려요</text>
  </g>
  <rect x="0" y="192" width="64" height="32" rx="4" fill="${C.navy}"/>
  <text x="32" y="215" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="${C.ivory}">12-3</text>
  <rect x="64" y="192" width="96" height="64" fill="${C.butter}"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.navy}">
  <text x="112" y="208" font-size="13">책과 함께</text>
  <text x="112" y="225" font-size="14">독서 모임</text>
  </g>
  <path d="M86 235q13 -8 26 0q13 -8 26 0v15q-13 -8 -26 0q-13 -8 -26 0Z" fill="${C.ivory}" stroke="${C.teal}" stroke-width="2"/>
  <rect x="160" y="192" width="96" height="32" fill="${C.cream}"/>
  <text x="208" y="215" font-family="WenQuanYi Zen Hei" font-size="21" text-anchor="middle" fill="${C.navy}">열람실</text>
  <rect x="160" y="224" width="96" height="32" fill="${C.sage}"/>
  <text x="208" y="246" font-family="WenQuanYi Zen Hei" font-size="17" text-anchor="middle" fill="${C.navy}">재활용</text>
  </svg>`;
  return art;
}

function hipRoof(mat, cx, cz, w, d, eave, top) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const a = [cx - .65, top, cz], b = [cx + .65, top, cz];
  const faces = [
    [[x0, eave, z1], [x1, eave, z1], b, a],
    [[x1, eave, z0], [x0, eave, z0], a, b],
    [[x1, eave, z1], [x1, eave, z0], b],
    [[x0, eave, z0], [x0, eave, z1], a],
  ];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const face of faces) {
    const u = face[1].map((v, k) => v - face[0][k]), v = face[2].map((v, k) => v - face[0][k]);
    const n = cross(u, v), len = Math.hypot(...n), base = positions.length / 3;
    for (const p of face) { positions.push(...p); normals.push(...n.map((c) => c / len)); uvs.push(p[0], p[2]); }
    indices.push(base, base + 1, base + 2);
    if (face.length === 4) indices.push(base, base + 2, base + 3);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices, box: { min: [x0, eave, z0], max: [x1, top, z1] } });
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const M = { plaster: 0, brick: 1, wood: 2, glass: 3, sign: 4, art: 5, ivory: 6, sage: 7, teal: 8, navy: 9, metal: 10, dark: 11, clay: 12, leaf: 13, sand: 14, butter: 15, peach: 16, seam: 17 };
  const materials = [
    { name: 'Warm cream lime render', texture: 0 },
    { name: 'Sand running-bond brick', texture: 1 },
    { name: 'Oak reading benches and frames', texture: 2 },
    { name: 'Opaque reflected sky glass', texture: 3 },
    { name: 'Original Korean public library sign', texture: 4 },
    { name: 'Opaque library shelves and neighbourhood labels', texture: 5 },
    ...[['ivory', P.ivory], ['sage', P.sage], ['teal', P.teal], ['navy', P.navy], ['metal', P.steel], ['dark', P.charcoal], ['clay', P.clay], ['leaf', P.sage.map((v) => v * .72)], ['sand', P.sand], ['butter', P.butter], ['peach', P.peach]].map(([name, c]) => ({ name, color: color(c) })),
    { name: 'Slate folded roof seams', color: color(P.navy, .84) },
  ];
  const R = W / 2 - .30, L = -R, B = -D / 2 + .16, F = 2.37, Z = D / 2;
  const soft = { seg: 1, res: 20 };
  const facades = {
    front: { angle: 0, move: [0, 0, F], facing: '+z' },
    back: { angle: 180, move: [0, 0, B], facing: '-z' },
    right: { angle: 90, move: [R, 0, 0], facing: '+x' },
    left: { angle: -90, move: [L, 0, 0], facing: '-x' },
  };
  function fb(mat, face, x, y, z, w, h, d, rounded = false) {
    const f = facades[face], p = rounded ? roundedBox(mat, x, y, z, w, h, d, .025, soft) : box(mat, x, y, z, w, h, d);
    return transform(p, { rotY: f.angle, move: f.move });
  }
  function fd(mat, face, x, y, z, w, h, crop) {
    const f = facades[face], p = decal(mat, x, y, z, w, h, '+z');
    if (crop) p.uvs = p.uvs.map((v, i) => (crop[i % 2] + v * crop[2 + i % 2]) / 256);
    return transform(p, { rotY: f.angle, move: f.move });
  }
  function window(face, x, y, w, h, shelves = false) {
    fb(M.dark, face, x, y, .013, w + .14, h + .14, .045);
    fd(M.glass, face, x, y, .042, w, h);
    if (shelves) fd(M.art, face, x, y - .18, .047, w - .07, h - .43, [0, 0, 256, 128]);
    for (const s of [-1, 1]) {
      fb(M.ivory, face, x + s * (w / 2 + .035), y, .072, .075, h + .18, .10);
      fb(M.ivory, face, x, y + s * (h / 2 + .035), .072, w + .14, .075, .10);
    }
    fb(M.wood, face, x, y, .091, .045, h, .055);
    fb(M.ivory, face, x, y + (shelves ? h / 2 - .40 : -.12), .094, w, .045, .055);
    fb(M.sand, face, x, y - h / 2 - .12, face === 'back' ? .065 : .12, w + .32, .105, face === 'back' ? .15 : .31, true);
  }
  function tube(mat, a, b, radius = .027, seg = 8) {
    const v = b.map((c, k) => c - a[k]), len = Math.hypot(...v), mid = a.map((c, k) => (c + b[k]) / 2);
    const p = cylinder(mat, 0, 0, 0, radius, len, { axis: 'y', seg, res: 20 });
    const angle = -Math.acos(v[1] / len) * 180 / Math.PI;
    transform(p, { rotZ: angle });
    transform(p, { rotY: -Math.atan2(v[2], v[0]) * 180 / Math.PI, move: mid });
  }
  function pot(x, z, size = .33) {
    cylinder(M.clay, x, .17, z, size, .34, { seg: 10, res: 20 });
    cylinder(M.sand, x, .33, z, size + .025, .07, { seg: 10, res: 20 });
    cylinder(M.dark, x, .369, z, size - .04, .012, { seg: 10, res: 20 });
    tube(M.wood, [x, .36, z], [x, .84, z], .027);
    for (const [dx, dy, dz, r] of [[-.12, .64, 0, .20], [.13, .72, .03, .23], [0, .9, -.03, .23]]) {
      roundedBox(M.leaf, x + dx, dy, z + dz, r * 1.8, r * 1.5, r * 1.5, .12, soft);
    }
  }

  // Exact catalog envelope, with the original hall set behind its central awning.
  box(M.sand, 0, .09, (B + F) / 2, W - .15, .18, F - B + .15);
  box(M.plaster, 0, 1.64, (B + F) / 2, R - L, 2.96, F - B, { uv: 2.2, res: 1.0 });
  box(M.brick, 0, .39, (B + F) / 2, W - .55, .43, F - B + .025, { uv: 2 });
  for (const x of [L + .06, R - .06]) for (const z of [B + .045, F - .045]) {
    box(M.ivory, x, 1.78, z, .18, 2.70, .18);
  }
  box(M.navy, 0, 3.16, -.35, W - .10, .14, D - .79, { res: 1.3 });
  for (const x of [-W / 2 + .06, W / 2 - .06]) {
    box(M.plaster, x, 3.24, -.35, .12, .27, D - .70, { uv: 2 });
    roundedBox(M.ivory, x, 3.395, -.35, .12, .07, D - .70, .022, soft);
  }
  for (const z of [-D / 2 + .06, F + .12]) {
    box(M.plaster, 0, 3.24, z, W, .27, .12, { uv: 2 });
    roundedBox(M.ivory, 0, 3.395, z, W, .07, .12, .025, soft);
  }

  // Keep the offset, modest roof room and its low four-sided roof.
  const ux = -1.489, uz = -1.124;
  box(M.plaster, ux, 3.88, uz, 4.094, 1.18, 3.095, { uv: 1.6, res: .8 });
  box(M.sand, ux, 3.345, uz, 4.18, .12, 3.18);
  roundedBox(M.navy, ux, 4.47, uz, 4.594, .12, 3.545, .028, soft);
  hipRoof(M.navy, ux, uz, 4.594, 3.545, 4.52, H);
  tube(M.teal, [ux - .65, H - .016, uz], [ux + .65, H - .016, uz], .016);
  for (const side of [-1, 1]) for (const dx of [-1.65, -1.05, -.45, .45, 1.05, 1.65]) {
    const endX = Math.max(-.65, Math.min(.65, dx));
    tube(M.seam,
      [ux + dx, 4.541, uz + side * (3.545 / 2 - .025)],
      [ux + endX * .96 + dx * .04, 5.154, uz + side * 3.545 / 2 * .04], .008);
  }
  for (const x of [ux - 1.0, ux + .55]) {
    box(M.ivory, x, 3.91, .447, 1.08, .65, .10);
    decal(M.glass, x, 3.91, .503, .94, .51, '+z');
    box(M.wood, x, 3.91, .52, .045, .54, .04);
    box(M.sand, x, 3.54, .49, 1.2, .08, .20);
  }
  box(M.ivory, ux, 3.92, -2.712, 1.2, .61, .10);
  decal(M.glass, ux, 3.92, -2.769, 1.05, .47, '-z');
  box(M.wood, ux, 3.92, -2.786, .045, .49, .04);
  box(M.ivory, .585, 3.91, uz, .08, .60, .86);
  box(M.dark, .633, 3.91, uz, .025, .48, .70);
  for (let i = 0; i < 5; i++) box(M.metal, .655, 3.73 + i * .09, uz, .03, .035, .70);

  window('front', -2.35, 1.57, 2.08, 1.66, true);
  window('front', 2.35, 1.57, 2.08, 1.66, true);
  window('right', .95, 1.92, 1.45, 1.23, true);
  window('right', -.95, 1.92, 1.45, 1.23);
  window('left', -.7, 1.92, 1.55, 1.23, true);
  window('back', -1.9, 1.94, 1.62, 1.20);
  window('back', 1.63, 1.94, 1.62, 1.20, true);

  // Project the protected doorway toward the catalog entrance marker, which is
  // 20 cm beyond the front envelope; the threshold stays inside the footprint.
  const doorZ = Z - .10, lobbyStart = F - .06, lobbyDepth = doorZ - lobbyStart;
  box(M.plaster, -.69, 1.31, lobbyStart + lobbyDepth / 2, .18, 2.30, lobbyDepth);
  box(M.plaster, .69, 1.31, lobbyStart + lobbyDepth / 2, .18, 2.30, lobbyDepth);
  box(M.sand, 0, .075, (F + Z) / 2, 1.76, .15, Z - F);
  box(M.ivory, 0, .19, (F + Z - .05) / 2, 1.50, .08, Z - F - .05);
  box(M.navy, 0, 1.33, doorZ - .025, 1.25, 2.23, .07);
  for (const x of [-.32, .32]) {
    box(M.teal, x, 1.31, doorZ + .013, .59, 2.12, .045);
    decal(M.glass, x, 1.48, doorZ + .038, .48, 1.57, '+z');
    box(M.wood, x, .55, doorZ + .044, .50, .09, .035);
    box(M.metal, x, 1.15, doorZ + .061, .39, .035, .033);
    box(M.metal, x + (x < 0 ? .21 : -.21), 1.27, doorZ + .073, .028, .30, .035);
  }
  box(M.ivory, 0, 2.43, doorZ - .02, 1.58, .12, .19);
  const canopyDepth = Z - F + .14;
  roundedBox(M.sage, 0, 2.575, Z - canopyDepth / 2, 4.31, .14, canopyDepth, .035, soft);
  for (let i = -4; i <= 4; i++) box(M.ivory, i * .47, 2.649, Z - canopyDepth / 2, .12, .009, canopyDepth - .06);
  box(M.teal, 0, 2.496, Z - .038, 4.29, .10, .07);
  for (const x of [-1.82, 1.82]) tube(M.metal, [x, 2.36, F + .03], [x, 2.51, Z - .18], .025);

  for (const x of [-1.55, 1.55]) fb(M.navy, 'front', x, 2.83, .55, .075, .40, .075);
  fb(M.wood, 'front', 0, 2.99, .57, 3.76, .65, .12, true);
  fd(M.sign, 'front', 0, 2.99, .638, 3.61, .52);
  fb(M.navy, 'front', -1.01, 1.86, .083, .48, .30, .055);
  fd(M.art, 'front', -1.01, 1.86, .114, .43, .215, [0, 192, 64, 32]);
  fb(M.wood, 'front', .99, 1.63, .08, .47, .51, .08);
  fd(M.art, 'front', .99, 1.63, .127, .42, .42, [0, 128, 128, 64]);
  fb(M.wood, 'right', 2.00, 1.76, .10, .59, .82, .08, true);
  fd(M.art, 'right', 2.00, 1.76, .146, .52, .73, [64, 192, 96, 64]);
  for (const x of [-.69, .69]) {
    box(M.navy, x, 2.20, doorZ - .09, .12, .27, .12);
    roundedBox(M.butter, x, 2.20, doorZ - .015, .11, .17, .11, .025, soft);
    box(M.navy, x, 2.315, doorZ - .015, .16, .045, .17);
  }

  // The original return box gains an unmistakable slot, access door and label.
  roundedBox(M.teal, 2.83, .60, 2.77, .72, 1.20, .58, .045, soft);
  roundedBox(M.ivory, 2.83, 1.235, 2.77, .79, .09, .65, .028, soft);
  box(M.dark, 2.83, .99, 3.065, .52, .115, .02);
  box(M.metal, 2.83, .92, 3.082, .58, .035, .065);
  const returnLabel = decal(M.art, 2.83, .66, 3.067, .62, .30, '+z');
  returnLabel.uvs = returnLabel.uvs.map((v, i) => ([128, 128][i % 2] + v * [128, 64][i % 2]) / 256);
  box(M.navy, 2.83, .27, 3.068, .53, .25, .018);
  cylinder(M.metal, 3.035, .30, 3.083, .023, .018, { axis: 'z', seg: 8, res: 20 });

  // Oak street bench left of the doorway, with feet that meet the paving.
  for (const x of [-3.14, -1.83]) {
    for (const z of [2.64, 2.98]) box(M.navy, x, .23, z, .065, .46, .065);
    box(M.navy, x, .46, 2.81, .08, .065, .54);
    box(M.navy, x, .69, 2.61, .065, .54, .065);
  }
  for (let i = 0; i < 3; i++) roundedBox(M.wood, -2.485, .50, 2.65 + i * .16, 1.63, .075, .13, .012, soft);
  for (const y of [.74, .92]) roundedBox(M.wood, -2.485, y, 2.61, 1.63, .135, .07, .012, soft);
  pot(-3.44, 2.78, .25);
  pot(1.78, 2.77, .25);

  // Rear staff access, recycling station, AC and rainwater collection.
  fb(M.ivory, 'back', .02, 1.12, .047, 1.04, 2.05, .09);
  fb(M.sage, 'back', .02, 1.12, .103, .89, 1.91, .035);
  fd(M.glass, 'back', .02, 1.48, .125, .66, .88);
  fb(M.metal, 'back', .31, 1.06, .12, .13, .035, .04);
  fb(M.sand, 'back', .02, .07, .025, 1.18, .14, .26);
  for (const x of [2.78, 3.31]) {
    roundedBox(M.sage, x, .34, -2.78, .45, .68, .44, .025, soft);
    box(M.navy, x, .70, -2.78, .47, .075, .46);
    decal(M.art, x, .43, -3.007, .36, .12, '-z').uvs = [160 / 256, 1, 1, 1, 1, 224 / 256, 160 / 256, 224 / 256];
  }
  roundedBox(M.ivory, 2.45, 3.64, -.30, 1.03, .57, .39, .035, soft);
  box(M.dark, 2.25, 3.64, -.096, .44, .43, .015);
  // Fan guard reads clearly even with only eight radial spokes.
  cylinder(M.metal, 2.25, 3.64, -.079, .19, .024, { axis: 'z', seg: 12, caps: false, res: 20 });
  for (let i = 0; i < 4; i++) {
    const p = box(M.metal, 2.25, 3.64, -.061, .34, .018, .012);
    transform(p, { rotZ: i * 45, about: [2.25, 3.64, -.061] });
  }
  for (let i = 0; i < 5; i++) box(M.metal, 2.74, 3.47 + i * .075, -.091, .23, .022, .015);
  for (const x of [2.05, 2.85]) box(M.navy, x, 3.29, -.30, .065, .15, .47);
  for (const x of [L + .15, R - .15]) {
    cylinder(M.teal, x, 1.68, B - .072, .047, 3.10, { seg: 8, res: 20 });
    for (const y of [.39, 1.62, 2.85]) box(M.metal, x, y, B - .054, .14, .045, .08);
    tube(M.teal, [x, 3.21, B - .072], [x, 3.21, B + .15], .047);
    tube(M.teal, [x, .15, B - .072], [x, .15, B - .10], .047);
  }
  // Low service vent on the right of the preserved roof room.
  box(M.sand, 2.45, 3.31, -1.70, .72, .17, .72);
  cylinder(M.metal, 2.45, 3.62, -1.70, .23, .46, { seg: 10, res: 20 });
  cylinder(M.navy, 2.45, 3.86, -1.70, .32, .08, { seg: 10, res: 20 });
  for (const y of [3.48, 3.59, 3.70]) cylinder(M.navy, 2.45, y, -1.70, .237, .025, { seg: 10, res: 20 });

  return {
    materials,
    textures: [
      await plasterTexture(P.cream, { size: 256 }),
      await brickTexture(P.sand, { size: 256, rows: 9, mortar: P.ivory }),
      await woodTexture('oak', { size: 128, marks: false }),
      await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 }),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" rx="8" fill="${C.teal}"/><rect x="5" y="5" width="502" height="118" rx="5" fill="none" stroke="${C.ivory}" stroke-width="3"/><path d="M26 34q17 -10 34 0q17 -10 34 0v49q-17 -10 -34 0q-17 -10 -34 0Z" fill="${C.ivory}"/><path d="M60 34v49" stroke="${C.brass}" stroke-width="3"/><text x="300" y="79" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="61" fill="${C.ivory}">공공도서관</text><text x="300" y="109" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${C.ivory}">우리 동네 · 열린 책마루</text></svg>`, 512, 128),
      await drawing(libraryArt(), 256, 256),
    ],
    bake: { rays: 48, far: 1.2, strength: .48 },
  };
}
