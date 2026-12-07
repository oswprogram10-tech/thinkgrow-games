// 햇살 어린이집: retain the original two storeys, wraparound veranda and rear-left rooftop gable.
// The catalog's entrance is the approach point 0.10 m beyond the veranda, on the original door axis.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const hex = (c) => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const rgb = (c) => [...c.map(v => v / 255), 1];
const soft = { seg: 1, res: 10 };

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, X = row.entrance.x;
  const left = -W / 2, right = W / 2, rear = -D / 2, front = D / 2;
  const wallFront = 1.189, wallBack = -2.438, wallLeft = -2.59, wallRight = 2.315;
  const C = Object.fromEntries(Object.entries(P).map(([key, value]) => [key, hex(value)]));
  const materials = [
    { name: 'Warm cream lime render', texture: 0 },
    { name: 'Slate blue roof tiles', texture: 1 },
    { name: 'Opaque classroom glass and curtains', texture: 2 },
    { name: 'Oak veranda and seating', texture: 3 },
    { name: 'Original Korean daycare name', texture: 4 },
    { name: 'Classrooms and neighbourhood labels', texture: 5 },
    ...['ivory', 'clay', 'teal', 'mint', 'butter', 'sky', 'blush', 'sage', 'navy', 'charcoal', 'steel', 'brass', 'sand'].map(name => ({ name, color: rgb(P[name]) })),
    { name: 'Walnut soil', color: rgb(WOODS.walnut.base) },
  ];
  const [WALL, ROOF, GLASS, OAK, SIGN, ATLAS, IVORY, CLAY, TEAL, MINT, BUTTER, SKY, BLUSH, SAGE, NAVY, DARK, STEEL, BRASS, SAND, SOIL] = materials.map((_, i) => i);

  const signSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" fill="${C.teal}"/>
    <rect x="7" y="7" width="498" height="114" rx="13" fill="none" stroke="${C.mint}" stroke-width="3"/>
    <g transform="translate(55 61)" stroke="${C.butter}" stroke-width="5" stroke-linecap="round">
      <path d="M0-33V-43 M0 33V43 M-33 0H-43 M33 0H43 M-24-24L-31-31 M24-24L31-31 M-24 24L-31 31 M24 24L31 31"/>
      <circle r="24" fill="${C.butter}" stroke="none"/>
      <path d="M-9 4Q0 13 9 4" stroke="${C.navy}" stroke-width="3" fill="none"/>
    </g>
    <text x="299" y="79" font-family="WenQuanYi Zen Hei" font-size="53" font-weight="bold" text-anchor="middle" fill="${C.ivory}">햇살 어린이집</text>
    <circle cx="47" cy="55" r="2" fill="${C.navy}"/><circle cx="63" cy="55" r="2" fill="${C.navy}"/>
  </svg>`;

  // A 256 px shared atlas. Top half: a classroom drawn behind opaque reflective glazing.
  // Bottom half: address, parent notice, child artwork, and the rear service-door label.
  const atlasSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.ivory}"/>
    <rect width="256" height="128" fill="${C.sky}"/>
    <path d="M0 6L256 0V30L0 66Z" fill="${C.ivory}" opacity=".23"/>
    <path d="M0 8Q128 45 256 8" stroke="${C.ivory}" stroke-width="2" fill="none"/>
    <path d="M28 15L38 33L48 21 M76 26L88 43L99 29 M135 29L147 44L157 27 M194 21L207 37L218 15" fill="${C.butter}"/>
    <rect y="94" width="256" height="34" fill="${C.sand}"/>
    <rect x="16" y="51" width="87" height="58" rx="3" fill="${C.cream}" stroke="${C.sand}" stroke-width="4"/>
    <path d="M16 79H103 M45 52V108 M76 52V108" stroke="${C.sand}" stroke-width="4"/>
    <rect x="23" y="61" width="6" height="17" fill="${C.teal}"/><rect x="30" y="58" width="7" height="20" fill="${C.clay}"/>
    <rect x="52" y="61" width="18" height="15" rx="3" fill="${C.blush}"/>
    <circle cx="30" cy="96" r="9" fill="${C.butter}"/><rect x="54" y="89" width="14" height="16" fill="${C.mint}"/>
    <path d="M83 104V88H96V104Z" fill="${C.sky}"/>
    <ellipse cx="176" cy="112" rx="49" ry="12" fill="${C.mint}"/>
    <path d="M145 92H212V99H145Z M152 97V119 M203 97V119" stroke="${C.clay}" stroke-width="5"/>
    <rect x="132" y="90" width="12" height="25" rx="3" fill="${C.butter}"/>
    <rect x="216" y="90" width="12" height="25" rx="3" fill="${C.blush}"/>
    <path d="M169 86L177 72L185 86Z" fill="${C.clay}"/><rect x="185" y="77" width="12" height="12" fill="${C.sky}"/>
    <path d="M7 0H20L15 91H4Z M237 0H251L254 91H243Z" fill="${C.ivory}"/>
    <rect y="128" width="80" height="64" fill="${C.navy}"/>
    <text x="40" y="166" font-family="WenQuanYi Zen Hei" font-size="29" text-anchor="middle" fill="${C.ivory}">12-3</text>
    <rect x="80" y="128" width="96" height="64" fill="${C.cream}" stroke="${C.sand}" stroke-width="4"/>
    <text x="128" y="151" font-family="WenQuanYi Zen Hei" font-size="16" text-anchor="middle" fill="${C.teal}">알림장</text>
    <path d="M94 162H163 M94 172H151 M94 181H159" stroke="${C.warmGrey}" stroke-width="3"/>
    <rect x="176" y="128" width="80" height="64" fill="${C.mint}"/>
    <text x="216" y="167" font-family="WenQuanYi Zen Hei" font-size="20" text-anchor="middle" fill="${C.navy}">안전문</text>
    <rect y="192" width="128" height="64" fill="${C.cream}"/>
    <path d="M8 250Q42 212 66 250Q98 211 123 250" fill="${C.sage}"/>
    <circle cx="104" cy="207" r="10" fill="${C.butter}"/>
    <path d="M29 242V220H53V242Z" fill="${C.peach}"/><path d="M25 220L41 207L57 220Z" fill="${C.clay}"/>
    <rect x="128" y="192" width="128" height="64" fill="${C.butter}"/>
    <text x="192" y="219" font-family="WenQuanYi Zen Hei" font-size="20" text-anchor="middle" fill="${C.navy}">반가워요</text>
    <text x="192" y="244" font-family="WenQuanYi Zen Hei" font-size="15" text-anchor="middle" fill="${C.navy}">함께 자라요</text>
  </svg>`;

  const textures = [
    await plasterTexture(P.cream, { size: 256, seed: 1601 }),
    await roofTexture(P.navy, { size: 256, rows: 8, seed: 1602 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 1603 }),
    await woodTexture('oak', { size: 256, seed: 1604 }),
    await drawing(signSvg, 512, 128),
    await drawing(atlasSvg, 256, 256),
  ];

  function atlas(cx, cy, cz, w, h, rect, facing = '+z') {
    const p = decal(ATLAS, cx, cy, cz, w, h, facing);
    const [x, y, wpx, hpx] = rect;
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = (x + p.uvs[i] * wpx) / 256;
      p.uvs[i + 1] = (y + p.uvs[i + 1] * hpx) / 256;
    }
    return p;
  }

  // Foundation and the original cream block; the main wall is set back under the veranda.
  box(SAND, X, 0.09, (wallFront + wallBack) / 2, 5.055, 0.18, 3.777);
  roundedBox(WALL, X, 2.155, (wallFront + wallBack) / 2, 4.905, 3.95, 3.627, 0.045, { seg: 1, res: 0.85, uv: 2.6 });
  box(CLAY, X, 0.35, wallFront + 0.016, 4.86, 0.34, 0.035);
  box(CLAY, wallRight + 0.015, 0.35, -0.62, 0.035, 0.34, 3.58);
  box(SAND, X, 2.23, wallFront + 0.035, 4.94, 0.1, 0.075);
  for (const x of [wallLeft + 0.06, wallRight - 0.06]) box(IVORY, x, 2.2, wallFront + 0.025, 0.12, 3.85, 0.07);

  // Flat roof, low parapets and capstones match the original asymmetric roof outline.
  const roofW = 5.4056, roofD = 4.127, roofZ = (rear + 1.4385) / 2;
  box(NAVY, X, 4.16, roofZ, roofW - 0.12, 0.09, roofD - 0.12, { res: 1.1 });
  for (const x of [left + 0.07, X + roofW / 2 - 0.07]) {
    box(WALL, x, 4.28, roofZ, 0.11, 0.26, roofD);
    roundedBox(IVORY, x, 4.405, roofZ, 0.14, 0.07, roofD, 0.018, soft);
  }
  for (const z of [rear + 0.07, 1.3685]) {
    box(WALL, X, 4.28, z, roofW, 0.26, 0.11);
    roundedBox(IVORY, X, 4.405, z, roofW, 0.07, 0.14, 0.018, soft);
  }

  // Original gabled stair/utility room: rear left, not a replacement full pitched roof.
  const hutX = -1.364, hutZ = -1.35, eave = 4.94, rise = H - eave - 0.055;
  box(WALL, hutX, 4.59, hutZ, 1.766, 0.72, 1.995, { res: 0.7, uv: 1.8 });
  prism(ROOF, WALL, hutX, eave, hutZ, 2.166, 2.485, rise, { ridge: 'x', slab: 0.075, res: 1.1, uv: 1.3 });
  cylinder(NAVY, hutX, H - 0.055, hutZ, 0.055, 2.22, { axis: 'x', seg: 8, res: 10 });
  box(IVORY, hutX, 4.89, -0.13, 2.18, 0.1, 0.08);
  box(TEAL, hutX, 4.57, -0.343, 0.54, 0.46, 0.04);
  for (let i = 0; i < 5; i++) box(IVORY, hutX, 4.4 + i * 0.075, -0.315, 0.46, 0.025, 0.025);

  // Terracotta veranda and right-hand return, with timber posts that meet the ground.
  const verandaLeft = -2.8153, verandaRight = 2.5403;
  roundedBox(CLAY, X, 2.22, (1.12 + front) / 2, verandaRight - verandaLeft, 0.14, front - 1.12, 0.035, soft);
  roundedBox(CLAY, (2.23 + right) / 2, 2.22, (-2.5 + front) / 2, right - 2.23, 0.14, front + 2.5, 0.028, soft);
  box(OAK, X, 2.125, front - 0.07, 5.3, 0.07, 0.09);
  for (const x of [-2.68, 2.4]) {
    box(OAK, x, 1.075, front - 0.16, 0.105, 2.15, 0.105);
    box(SAND, x, 0.09, front - 0.16, 0.18, 0.18, 0.18);
    transform(box(OAK, x + (x < 0 ? 0.14 : -0.14), 1.95, front - 0.16, 0.065, 0.4, 0.065), { rotZ: x < 0 ? -42 : 42, about: [x + (x < 0 ? 0.14 : -0.14), 1.95, front - 0.16] });
  }
  box(OAK, right - 0.12, 1.075, -2.28, 0.09, 2.15, 0.09);
  for (let x = -2.5; x < 2.45; x += 0.45) box(SAND, x, 2.296, 1.9, 0.018, 0.009, 1.39);

  // Bunting hangs only over the seating/window bays, leaving the door approach clear.
  for (const center of [-1.64, 1.31]) {
    box(OAK, center, 2.076, 2.55, 1.35, 0.016, 0.016);
    for (let i = 0; i < 5; i++) {
      const x = center + (i - 2) * 0.235, y = 2.065, z = 2.564;
      const p = decal([MINT, BUTTER, BLUSH, SKY, SAGE][i], x, y - 0.07, z, 0.17, 0.15, '+z');
      p.positions = [x - 0.085, y, z, x, y - 0.15, z, x + 0.085, y, z];
      p.normals = [0, 0, 1, 0, 0, 1, 0, 0, 1];
      p.uvs = [0, 0, 0.5, 1, 1, 0];
      p.indices = [0, 1, 2];
    }
  }

  // Reusable facade window: deep seal, opaque glazing, sash bars and a projecting sill.
  function windowAt(u, y, face, w = 1.12, h = 0.8, classroom = false) {
    const wall = face === '+z' ? wallFront : face === '-z' ? wallBack : face === '+x' ? wallRight : wallLeft;
    const sign = face[0] === '+' ? 1 : -1;
    const local = (mat, a, b, out, width, height, depth) => face.endsWith('z')
      ? box(mat, u + a * sign, y + b, wall + sign * out, width, height, depth)
      : box(mat, wall + sign * out, y + b, u - a * sign, depth, height, width);
    const plane = (mat, out, width, height, yy = y) => face.endsWith('z')
      ? decal(mat, u, yy, wall + sign * out, width, height, face)
      : decal(mat, wall + sign * out, yy, u, width, height, face);
    local(DARK, 0, 0, 0.018, w + 0.12, h + 0.12, 0.045);
    plane(GLASS, 0.046, w, h);
    if (classroom) {
      const p = plane(ATLAS, 0.048, w - 0.045, h - 0.045);
      for (let i = 1; i < p.uvs.length; i += 2) p.uvs[i] *= 0.5;
    }
    for (const a of [-w / 2 - 0.025, w / 2 + 0.025]) local(IVORY, a, 0, 0.062, 0.065, h + 0.15, 0.085);
    for (const b of [-h / 2 - 0.025, h / 2 + 0.025]) local(IVORY, 0, b, 0.062, w + 0.12, 0.065, 0.085);
    local(TEAL, 0, 0, 0.074, 0.035, h, 0.045);
    local(IVORY, 0, -0.03, 0.073, w, 0.035, 0.045);
    local(SAND, 0, -h / 2 - 0.09, 0.095, w + 0.24, 0.1, 0.24);
  }
  for (const x of [-1.66, X, 1.36]) windowAt(x, 3.54, '+z', 1.06, 0.77);
  for (const x of [-1.66, 1.36]) windowAt(x, 1.18, '+z', 1.32, 1.14, true);
  for (const z of [0.28, -1.47]) {
    windowAt(z, 1.18, '+x', 1.12, 1.14, true);
    windowAt(z, 3.54, '+x', 1.08, 0.77);
  }
  for (const x of [-1.62, 0.98]) windowAt(x, 3.54, '-z', 1.12, 0.77);
  windowAt(-0.78, 3.54, '-x', 1.2, 0.77);

  // Preserve the little sage awning over the original left classroom window.
  const awningCenter = [-1.66, 1.89, 1.425];
  transform(box(SAGE, ...awningCenter, 1.52, 0.065, 0.46), { rotX: 9, about: awningCenter });
  for (let i = 0; i < 4; i++) {
    transform(box(IVORY, -2.27 + i * 0.38, 1.927, 1.425, 0.14, 0.008, 0.46), { rotX: 9, about: awningCenter });
  }
  box(SAGE, -1.66, 1.825, 1.652, 1.52, 0.12, 0.035);

  // Flower boxes attach to the existing upper sills with visible wall brackets.
  for (const [x, flower] of [[-1.66, BUTTER], [1.36, BLUSH]]) {
    box(CLAY, x, 3.15, 1.41, 0.91, 0.18, 0.29);
    box(SOIL, x, 3.244, 1.41, 0.8, 0.018, 0.22);
    box(SAND, x, 3.22, 1.562, 0.95, 0.055, 0.035);
    for (const dx of [-0.28, 0.28]) box(TEAL, x + dx, 3.025, 1.355, 0.045, 0.09, 0.31);
    for (const dx of [-0.22, 0.22]) {
      roundedBox(SAGE, x + dx, 3.31, 1.41, 0.28, 0.16, 0.22, 0.06, soft);
      box(SAGE, x + dx, 3.4, 1.4, 0.02, 0.18, 0.02);
      cylinder(flower, x + dx, 3.47, 1.435, 0.065, 0.035, { axis: 'z', seg: 8, res: 10 });
    }
  }

  // A framed Korean nameboard in the same place as the original kindergarten emblem.
  roundedBox(OAK, X, 2.76, 1.365, 2.82, 0.64, 0.12, 0.045, soft);
  decal(SIGN, X, 2.76, 1.427, 2.72, 0.58, '+z');

  // The primary door remains recessed under the veranda, centred on the entrance marker.
  roundedBox(IVORY, X, 1.12, 1.246, 1.04, 1.94, 0.13, 0.035, soft);
  box(TEAL, X, 1.12, 1.32, 0.87, 1.8, 0.055);
  decal(GLASS, X, 1.31, 1.351, 0.72, 1.32, '+z');
  box(TEAL, X, 1.31, 1.365, 0.045, 1.38, 0.035);
  box(MINT, X, 0.45, 1.362, 0.75, 0.36, 0.045);
  box(BRASS, X + 0.245, 1.12, 1.403, 0.035, 0.35, 0.055);
  box(BRASS, X + 0.19, 1.26, 1.386, 0.11, 0.025, 0.075);
  box(BRASS, X + 0.19, 0.97, 1.386, 0.11, 0.025, 0.075);
  box(SAND, X, 0.065, 1.69, 1.2, 0.13, 0.96);
  box(IVORY, X, 0.145, 1.43, 1.12, 0.1, 0.46);
  roundedBox(SAGE, X, 0.141, 1.84, 0.82, 0.022, 0.38, 0.025, soft);
  atlas(X, 0.153, 1.84, 0.7, 0.31, [128, 192, 128, 64], 'up');
  box(NAVY, X + 0.7, 1.72, 1.27, 0.31, 0.21, 0.07);
  atlas(X + 0.7, 1.72, 1.309, 0.28, 0.18, [0, 128, 80, 64]);
  box(OAK, X - 0.77, 1.48, 1.272, 0.36, 0.43, 0.07);
  atlas(X - 0.77, 1.48, 1.31, 0.31, 0.37, [80, 128, 96, 64]);
  box(NAVY, X + 0.67, 1.2, 1.27, 0.1, 0.23, 0.07); // intercom
  box(IVORY, X + 0.67, 1.24, 1.309, 0.06, 0.07, 0.015);
  box(BRASS, X + 0.67, 1.13, 1.31, 0.035, 0.035, 0.018);
  box(NAVY, X, 2.075, 1.3, 0.38, 0.1, 0.16);
  box(BUTTER, X, 2.073, 1.387, 0.29, 0.055, 0.025);

  // Rear emergency exit, AC equipment, rainwater pipes and a low roof vent.
  box(IVORY, -1.55, 1.1, wallBack - 0.04, 0.98, 1.88, 0.1);
  box(TEAL, -1.55, 1.1, wallBack - 0.105, 0.81, 1.72, 0.04);
  box(MINT, -1.55, 1.34, wallBack - 0.13, 0.63, 0.8, 0.025);
  box(BRASS, -1.55, 1.03, wallBack - 0.16, 0.61, 0.045, 0.045);
  atlas(-1.55, 1.74, wallBack - 0.129, 0.55, 0.2, [176, 128, 80, 64], '-z');
  box(SAND, -1.55, 0.08, wallBack - 0.08, 1.1, 0.16, 0.31);
  box(CLAY, -1.55, 2.13, wallBack - 0.09, 1.15, 0.075, 0.28);
  roundedBox(IVORY, 0.79, 1.07, wallBack - 0.1, 1.05, 0.64, 0.16, 0.035, soft);
  cylinder(DARK, 0.57, 1.08, wallBack - 0.192, 0.225, 0.016, { axis: 'z', seg: 12, res: 10 });
  cylinder(STEEL, 0.57, 1.08, wallBack - 0.211, 0.065, 0.015, { axis: 'z', seg: 8, res: 10 });
  for (const a of [-60, 0, 60]) transform(box(STEEL, 0.57, 1.08, wallBack - 0.23, 0.018, 0.41, 0.018), { rotZ: a, about: [0.57, 1.08, wallBack - 0.23] });
  for (let i = 0; i < 5; i++) box(SAND, 1.14, 0.88 + i * 0.075, wallBack - 0.192, 0.21, 0.022, 0.02);
  for (const x of [0.35, 1.16]) {
    box(NAVY, x, 0.7, wallBack - 0.1, 0.055, 0.14, 0.26);
    box(NAVY, x, 0.78, wallBack - 0.11, 0.055, 0.045, 0.22);
  }
  box(IVORY, 1.4, 1.69, wallBack - 0.08, 0.07, 1.52, 0.075);
  for (const x of [wallLeft + 0.15, wallRight - 0.05]) {
    const z = wallBack - 0.09;
    cylinder(STEEL, x, 2.17, z, 0.04, 4.03, { seg: 8, res: 10 });
    for (const y of [0.8, 2.0, 3.4]) box(NAVY, x, y, z + 0.01, 0.13, 0.06, 0.12);
    box(STEEL, x, 4.15, wallBack - 0.015, 0.08, 0.08, 0.2);
  }
  cylinder(STEEL, 1.22, 4.4, -1.72, 0.13, 0.4, { seg: 8, res: 10 });
  cylinder(NAVY, 1.22, 4.61, -1.72, 0.21, 0.06, { seg: 8, res: 10 });

  // Timber waiting bench under the veranda; all legs contact the foundation or the ground.
  for (const x of [-2.04, -1.26]) {
    for (const z of [1.9, 2.24]) box(TEAL, x, 0.225, z, 0.06, 0.45, 0.06);
    box(TEAL, x, 0.63, 2.24, 0.055, 0.47, 0.055);
  }
  for (const z of [1.87, 2.02, 2.17]) roundedBox(OAK, -1.65, 0.47, z, 1.18, 0.07, 0.13, 0.02, soft);
  for (const y of [0.65, 0.8]) roundedBox(OAK, -1.65, y, 2.26, 1.18, 0.12, 0.055, 0.015, soft);

  // Child-height rail on the narrow side veranda, away from the front approach.
  for (const y of [0.22, 0.64]) box(OAK, right - 0.125, y, -0.15, 0.06, 0.055, 3.5);
  for (let i = 0; i < 6; i++) {
    box([MINT, BUTTER, SKY, BLUSH, SAGE, MINT][i], right - 0.125, 0.35, -1.9 + i * 0.7, 0.08, 0.7, 0.085);
  }

  function plant(x, z, tall = false) {
    cylinder(CLAY, x, 0.16, z, 0.16, 0.32, { seg: 8, res: 10 });
    cylinder(SAND, x, 0.305, z, 0.18, 0.06, { seg: 8, res: 10 });
    cylinder(SOIL, x, 0.338, z, 0.145, 0.012, { seg: 8, res: 10 });
    box(OAK, x, tall ? 0.62 : 0.46, z, 0.035, tall ? 0.57 : 0.25, 0.035);
    for (const [dx, dy, dz, r, material] of [[0, 0, 0, 0.21, SAGE], [-0.11, -0.08, 0.03, 0.15, MINT], [0.11, 0.03, -0.02, 0.15, SAGE]]) {
      roundedBox(material, x + dx, (tall ? 0.86 : 0.6) + dy, z + dz, r * 1.7, r * 1.5, r * 1.5, r * 0.5, soft);
    }
  }
  plant(1.98, 2.2, true);
  plant(-2.35, 1.58);
  // An enclosed recycling bin tucked away from the child entrance.
  roundedBox(SAGE, 2.1, 0.28, -2.1, 0.35, 0.56, 0.35, 0.025, soft);
  box(NAVY, 2.1, 0.57, -2.1, 0.39, 0.065, 0.39);
  box(IVORY, 2.1, 0.38, -2.287, 0.19, 0.14, 0.02);

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.43 } };
}
