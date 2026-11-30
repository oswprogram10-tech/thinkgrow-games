// 항공기 격납고 A: retain the original broad, low single-storey shed and
// shallow roof silhouette, with its personnel door at the far-left entrance.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, paintTexture, concreteTexture,
  glassTexture, drawing,
} from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => Math.min(255, v * k) / 255), 1];
const css = c => `rgb(${c.join(',')})`;

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const M = {
    wall: 0, roof: 1, concrete: 2, glass: 3, art: 4,
    trim: 5, teal: 6, navy: 7, dark: 8, steel: 9, yellow: 10,
    clay: 11, leaf: 12, mint: 13, wood: 14, white: 15, sage: 16,
  };
  const materials = [
    { name: 'Warm ivory hangar plaster', texture: 0 },
    { name: 'Slate blue standing-seam roof', texture: 1 },
    { name: 'Speckled concrete apron and steps', texture: 2 },
    { name: 'Opaque reflected hangar glazing', texture: 3 },
    { name: 'Hangar lettering and workshop scenes', texture: 4 },
    { name: 'Ivory painted steel trim', color: rgba(P.ivory) },
    { name: 'Soft teal roller doors and enamel', color: rgba(P.teal) },
    { name: 'Deep blue equipment and roof details', color: rgba(P.navy) },
    { name: 'Charcoal recesses and rubber', color: rgba(P.charcoal) },
    { name: 'Brushed aluminium fittings', color: rgba(P.steel) },
    { name: 'Butter-yellow airfield safety paint', color: rgba(P.butter) },
    { name: 'Warm clay brick and terracotta', color: rgba(P.clay) },
    { name: 'Sage foliage', color: rgba(P.sage) },
    { name: 'Pale mint enamel', color: rgba(P.mint) },
    { name: 'Oak bench and service trolley', color: rgba(WOODS.oak.base) },
    { name: 'Porcelain light covers', color: rgba(P.white) },
    { name: 'Soft sage equipment', color: rgba(P.sage, 0.94) },
  ];
  const b = (m, x, y, z, w, h, d, options) => box(M[m], x, y, z, w, h, d, options);
  const soft = (m, x, y, z, w, h, d, r = 0.025) =>
    roundedBox(M[m], x, y, z, w, h, d, r, { seg: 1, res: 10 });
  const tube = (m, x, y, z, radius, length, axis = 'y', seg = 8) =>
    cylinder(M[m], x, y, z, radius, length, { axis, seg, res: 10 });
  const stamp = (x, y, z, w, h, facing, rect) => {
    const p = decal(M.art, x, y, z, w, h, facing);
    const [u, v, rw, rh] = rect;
    p.uvs = [u / 512, (v + rh) / 512, (u + rw) / 512, (v + rh) / 512,
      (u + rw) / 512, v / 512, u / 512, v / 512];
    return p;
  };
  const atlas = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <defs>
      <linearGradient id="hangar" x2="0" y2="1"><stop stop-color="${css(P.sky)}"/><stop offset="1" stop-color="${css(P.cream)}"/></linearGradient>
    </defs>
    <rect width="512" height="512" fill="${css(P.ivory)}"/>
    <rect x="3" y="3" width="506" height="100" rx="12" fill="${css(P.teal)}" stroke="${css(P.ivory)}" stroke-width="6"/>
    <circle cx="58" cy="53" r="37" fill="${css(P.cream)}"/>
    <g fill="none" stroke="${css(P.navy)}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M29 57 78 49 54 43 43 27 38 29 42 45 28 51Z"/><path d="m49 51-9 14m22-18 11 10"/>
    </g>
    <g fill="${css(P.ivory)}" font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <text x="301" y="51" font-size="38">우리동네 항공정비고</text>
      <text x="301" y="81" font-size="18">항공기 격납고 · A 정비동</text>
    </g>
    <g transform="translate(0 116)">
      <rect width="252" height="184" fill="url(#hangar)"/><rect y="125" width="252" height="59" fill="${css(P.sand)}"/>
      <path d="M0 125h252M0 146h252" stroke="${css(P.ivory)}" stroke-width="5"/>
      <path d="M42 107 102 94 155 98 209 111 222 123 195 127 177 117 83 119 65 126 36 122Z" fill="${css(P.white)}" stroke="${css(P.navy)}" stroke-width="4" stroke-linejoin="round"/>
      <path d="m103 97 8-30 7 1 4 29m26 4 11-23 6 2-1 23m-72 10-7 22m90-21 7 23" fill="none" stroke="${css(P.navy)}" stroke-width="5" stroke-linecap="round"/>
      <path d="m104 95 47 6-26 8-24-5Z" fill="${css(P.teal)}"/>
      <path d="M12 39h23v54H12m205-54h23v54h-23M17 45h208" fill="none" stroke="${css(P.ivory)}" stroke-width="8"/>
      <path d="M15 21 78 105M45 12l63 82" stroke="white" stroke-width="8" opacity=".28"/>
    </g>
    <g transform="translate(260 116)">
      <rect width="252" height="184" fill="url(#hangar)"/><rect y="125" width="252" height="59" fill="${css(P.cream)}"/>
      <path d="M0 125h252M0 146h252" stroke="${css(P.sand)}" stroke-width="5"/>
      <rect x="19" y="39" width="62" height="72" rx="4" fill="${css(P.mint)}" stroke="${css(P.navy)}" stroke-width="4"/>
      <rect x="28" y="49" width="44" height="18" fill="${css(P.ivory)}"/><path d="M29 82h41m-41 13h41" stroke="${css(P.steel)}" stroke-width="5"/>
      <path d="M113 100 157 89 195 93 225 107 216 116 175 118 152 111 122 115Z" fill="${css(P.butter)}" stroke="${css(P.navy)}" stroke-width="4"/>
      <path d="m153 92 4-25 6 1 6 23m24 4 10-18 6 2-4 20m-60 11-4 21m66-18 8 19" fill="none" stroke="${css(P.navy)}" stroke-width="4" stroke-linecap="round"/>
      <circle cx="116" cy="49" r="17" fill="${css(P.ivory)}" stroke="${css(P.teal)}" stroke-width="5"/><path d="M116 36v14l10 6" fill="none" stroke="${css(P.navy)}" stroke-width="4"/>
      <path d="M11 22 74 105M40 12l63 82" stroke="white" stroke-width="8" opacity=".28"/>
    </g>
    <rect x="3" y="310" width="251" height="91" rx="9" fill="${css(P.navy)}"/>
    <g fill="${css(P.ivory)}" font-family="WenQuanYi Zen Hei" text-anchor="middle"><text x="128" y="350" font-size="27">안전제일</text><text x="128" y="379" font-size="17">정비 중 · 천천히</text></g>
    <rect x="263" y="310" width="246" height="91" rx="9" fill="${css(P.butter)}" stroke="${css(P.clay)}" stroke-width="4"/>
    <g fill="${css(P.navy)}" font-family="WenQuanYi Zen Hei" text-anchor="middle"><text x="386" y="348" font-size="23">정비동 01</text><text x="386" y="378" font-size="16">항공기 점검 · 수리</text></g>
    <rect x="5" y="409" width="160" height="96" rx="8" fill="${css(P.ivory)}" stroke="${css(P.teal)}" stroke-width="5"/>
    <g fill="${css(P.teal)}" font-family="WenQuanYi Zen Hei" text-anchor="middle"><text x="85" y="450" font-size="27">영업중</text><text x="85" y="479" font-size="18">정비 접수</text></g>
    <rect x="176" y="409" width="155" height="96" rx="8" fill="${css(P.clay)}"/>
    <g fill="${css(P.ivory)}" font-family="WenQuanYi Zen Hei" text-anchor="middle"><text x="253" y="451" font-size="27">12-3</text><text x="253" y="479" font-size="16">항공정비</text></g>
    <rect x="343" y="409" width="164" height="96" rx="8" fill="${css(P.mint)}"/>
    <g fill="${css(P.navy)}" font-family="WenQuanYi Zen Hei" text-anchor="middle"><text x="425" y="450" font-size="23">작업구역</text><text x="425" y="479" font-size="16">출입 주의</text></g>
  </svg>`, 512, 512);

  const slab = 0.09, rise = 0.68, roofRun = (W - 0.10) / 2;
  const roofEave = H - rise - slab * 0.5 * Math.cos(Math.atan2(rise, roofRun));
  const wallTop = roofEave - 0.015;
  const front = D / 2 - 0.14;
  const back = -front;

  // The plinth establishes the exact original footprint and a firmly grounded floor.
  b('concrete', 0, 0.075, 0, W, 0.15, D, { uv: 1.8 });
  const wallBodyH = wallTop - 0.16;
  b('wall', 0, 0.16 + wallBodyH / 2, 0, W - 0.60, wallBodyH, D - 0.58, { uv: 1.8, res: 1.2 });
  // Brick damp course wraps the low shell; pale belt courses keep the wide mass tidy.
  b('clay', 0, 0.37, 0, W - 0.52, 0.42, D - 0.50, { uv: 1.2 });
  b('trim', 0, 0.60, 0, W - 0.46, 0.055, D - 0.44);
  b('trim', 0, 0.84, 0, W - 0.56, 0.045, D - 0.54);

  // End walls and rear wall. The street elevation is built around the original
  // far-left entrance and a broad central aircraft roller shutter.
  b('wall', -4.86, wallTop / 2, 0, 0.18, wallTop, D - 0.58, { uv: 1.4 });
  b('wall', 4.86, wallTop / 2, 0, 0.18, wallTop, D - 0.58, { uv: 1.4 });
  b('wall', 0, wallTop / 2, back + 0.09, W - 0.60, wallTop, 0.18, { uv: 1.5 });
  // Rear personnel-service glazing and its sill are visible from the back view.
  for (const x of [-2.65, 0, 2.65]) {
    b('dark', x, 1.93, back + 0.176, 1.62, 0.96, 0.04);
    decal(M.glass, x, 1.93, back + 0.202, 1.48, 0.82, '-z');
    stamp(x, 1.93, back + 0.205, 1.42, 0.76, '-z', [x < 0 ? 0 : 260, 116, 252, 184]);
    for (const dx of [-0.80, 0.80]) b('trim', x + dx, 1.93, back + 0.225, 0.055, 0.98, 0.07);
    for (const y of [1.44, 2.42]) b('trim', x, y, back + 0.225, 1.66, 0.055, 0.07);
    b('concrete', x, 1.40, back + 0.25, 1.72, 0.075, 0.20);
  }

  // Low gable roof preserves the source's long, single-storey hangar massing.
  // The main roof finishes at the catalog height; a small ridge cap shares that top.
  prism(M.roof, M.wall, 0, roofEave, 0, W - 0.10, D - 0.10, rise,
    { ridge: 'z', slab, uv: 1.6, res: 1.7 });
  tube('roof', 0, H - 0.05, 0, 0.05, D - 0.30, 'z', 10);
  const roofAngle = Math.atan2(rise, roofRun);
  for (const side of [-1, 1]) for (let distance = 0.42; distance < roofRun - 0.20; distance += 0.64) {
    const x = side * distance;
    const y = roofEave + rise * (1 - distance / roofRun) + slab * 0.5 * Math.cos(roofAngle) + 0.009;
    const seam = b('roof', x, y, 0, 0.022, 0.018, D - 0.42, { uv: 0.45 });
    transform(seam, { rotZ: -side * roofAngle, about: [x, y, 0] });
  }
  for (const z of [-D / 2 + 0.18, D / 2 - 0.18]) {
    b('navy', 0, roofEave - 0.035, z, W - 0.06, 0.12, 0.14);
    b('trim', 0, roofEave - 0.105, z + Math.sign(z) * 0.075, W - 0.16, 0.025, 0.025);
  }

  // Three-part front wall leaves genuine openings for the personnel door and hangar shutter.
  const sideWidth = 1.55, sideCenter = (3.38 + 4.93) / 2;
  // Right-hand pier and the left pier split around the catalog entrance at x=-4.6.
  b('wall', sideCenter, wallTop / 2, front - 0.09, sideWidth, wallTop, 0.18, { uv: 1.4 });
  b('wall', -4.98, wallTop / 2, front - 0.09, 0.10, wallTop, 0.18);
  b('wall', -3.78, wallTop / 2, front - 0.09, 0.80, wallTop, 0.18);
  b('wall', -4.60, 2.64, front - 0.09, 0.76, wallTop - 2.16, 0.18);
  b('wall', 0, wallTop - 0.12, front - 0.09, 6.78, 0.24, 0.18, { uv: 1.4 });
  // Deep front piers and a pale lintel frame the roller-door bay.
  for (const x of [-3.43, 3.43]) {
    b('trim', x, 1.65, front + 0.015, 0.14, 2.86, 0.14);
    b('clay', x, 0.40, front + 0.103, 0.17, 0.46, 0.035);
    b('trim', x, 0.65, front + 0.112, 0.20, 0.055, 0.05);
    b('yellow', x, 0.34, front + 0.112, 0.16, 0.16, 0.04);
  }
  b('trim', 0, 3.00, front + 0.025, 6.78, 0.11, 0.13);

  // Main aircraft bay: a broad paired roller shutter with readable inspection windows.
  const gateW = 6.55, gateX = 0, gateY = 1.565, gateH = 2.62, gateZ = front + 0.02;
  b('dark', gateX, gateY, gateZ, gateW + 0.18, gateH + 0.15, 0.075);
  b('teal', gateX, gateY, gateZ + 0.035, gateW, gateH, 0.06);
  b('mint', gateX, 0.36, gateZ + 0.065, gateW - 0.06, 0.19, 0.03);
  // A strong centre meeting stile and soft, closely spaced rolling slats.
  b('trim', 0, gateY, gateZ + 0.072, 0.055, gateH - 0.05, 0.025);
  for (let y = 0.57; y <= 2.20; y += 0.235) {
    b('trim', gateX, y, gateZ + 0.074, gateW - 0.08, 0.025, 0.022);
  }
  for (const x of [-3.22, 3.22]) {
    b('steel', x, 1.56, gateZ + 0.078, 0.045, 2.50, 0.025);
    b('yellow', x, 0.36, gateZ + 0.08, 0.05, 0.20, 0.025);
  }
  for (const x of [-2.43, -0.81, 0.81, 2.43]) {
    b('trim', x, 2.48, gateZ + 0.078, 1.45, 0.47, 0.025);
    decal(M.glass, x, 2.48, gateZ + 0.094, 1.36, 0.38, '+z');
    stamp(x, 2.48, gateZ + 0.096, 1.30, 0.34, '+z', [x < 0 ? 0 : 260, 116, 252, 184]);
  }
  for (const x of [-0.27, 0.27]) {
    b('steel', x, 1.26, gateZ + 0.085, 0.055, 0.42, 0.025);
    b('navy', x, 1.26, gateZ + 0.10, 0.095, 0.075, 0.025);
  }
  // Sliding-door warning labels, a photo-eye beam and a small overhead light.
  stamp(0, 2.92, gateZ + 0.095, 0.88, 0.16, '+z', [3, 310, 251, 91]);
  b('steel', 0, 0.28, gateZ + 0.09, 6.28, 0.035, 0.025);
  for (const x of [-3.29, 3.29]) {
    b('navy', x, 0.55, gateZ + 0.09, 0.12, 0.20, 0.035);
    b('white', x, 0.56, gateZ + 0.11, 0.07, 0.08, 0.015);
  }
  b('dark', 0, 3.09, front + 0.045, 0.64, 0.10, 0.12);
  b('white', 0, 3.075, front + 0.11, 0.50, 0.055, 0.025);

  // The entrance door remains at the original -4.6 x, +Z approach coordinate.
  const ex = row.entrance.x, ez = front + 0.015;
  b('dark', ex, 1.15, ez + 0.025, 0.86, 2.17, 0.08);
  soft('teal', ex, 1.15, ez + 0.075, 0.72, 2.04, 0.055, 0.018);
  b('trim', ex, 1.90, ez + 0.108, 0.48, 0.62, 0.025);
  decal(M.glass, ex, 1.90, ez + 0.101, 0.39, 0.52, '+z');
  stamp(ex, 1.90, ez + 0.103, 0.35, 0.48, '+z', [0, 116, 252, 184]);
  b('trim', ex, 1.15, ez + 0.112, 0.045, 1.98, 0.03);
  b('steel', ex + 0.245, 1.06, ez + 0.10, 0.035, 0.28, 0.035);
  b('yellow', ex + 0.245, 1.06, ez + 0.12, 0.065, 0.065, 0.025);
  b('concrete', ex, 0.045, front + 0.005, 1.05, 0.09, 0.26);
  b('concrete', ex, 0.11, front + 0.035, 0.94, 0.13, 0.16);
  // A shallow rain hood and two stout brackets cover the staff entrance.
  soft('teal', ex, 2.40, front + 0.02, 0.98, 0.095, 0.20, 0.022);
  for (const dx of [-0.39, 0.39]) {
    const brace = b('steel', ex + dx, 2.28, ez + 0.04, 0.035, 0.25, 0.035);
    transform(brace, { rotX: -28, about: [ex + dx, 2.28, ez + 0.04] });
  }
  b('dark', ex, 2.71, ez + 0.065, 0.25, 0.20, 0.08);
  b('white', ex, 2.71, ez + 0.11, 0.18, 0.12, 0.025);
  stamp(ex, 2.71, ez + 0.125, 0.16, 0.10, '+z', [176, 409, 155, 96]);
  b('dark', ex + 0.70, 2.33, ez + 0.055, 0.16, 0.22, 0.07);
  b('yellow', ex + 0.70, 2.33, ez + 0.085, 0.11, 0.14, 0.025);
  stamp(ex - 0.48, 2.30, ez + 0.09, 0.34, 0.18, '+z', [5, 409, 160, 96]);

  // A wide Korean hangar sign anchors the gable-front, with the original door beneath it.
  soft('navy', 0, 3.27, front + 0.065, 4.86, 0.54, 0.10, 0.025);
  stamp(0, 3.27, front + 0.118, 4.68, 0.47, '+z', [3, 3, 506, 100]);

  // Framed service windows around both long walls; the opaque panes show a small aircraft workshop.
  function sideWindow(side, z, width = 1.28) {
    const x = side * 4.958, faceX = side * 5.005, y = 2.03, h = 0.88;
    b('dark', x, y, z, 0.055, h + 0.14, width + 0.14);
    decal(M.glass, faceX, y, z, width, h, side > 0 ? '+x' : '-x');
    stamp(faceX + side * 0.004, y, z, h * 0.92, width * 0.92,
      side > 0 ? '+x' : '-x', [side > 0 ? 0 : 260, 116, 252, 184]);
    for (const dz of [-1, 1]) b('trim', side * 5.01, y, z + dz * (width / 2 + 0.04), 0.07, h + 0.09, 0.055);
    for (const yy of [y - h / 2 - 0.04, y + h / 2 + 0.04]) b('trim', side * 5.01, yy, z, 0.07, 0.06, width + 0.15);
    b('steel', side * 5.045, y - h / 2 - 0.10, z, 0.14, 0.06, width + 0.22);
    b('trim', side * 5.015, y, z, 0.045, h * 0.86, 0.045);
  }
  for (const z of [-2.55, -0.30, 1.95]) {
    sideWindow(-1, z);
    sideWindow(1, z);
  }

  // Exterior utilities: grounded drainpipes, an accessible AC unit and roof exhaust cowls.
  for (const side of [-1, 1]) {
    const x = side * 4.96;
    tube('steel', x, 1.68, back + 0.32, 0.035, 3.12, 'y', 8);
    tube('steel', x, 0.09, back + 0.32, 0.035, 0.36, 'z', 8);
    for (const y of [0.48, 1.55, 2.72]) b('trim', x + side * 0.035, y, back + 0.32, 0.08, 0.045, 0.12);
    b('concrete', x, 0.04, back + 0.32, 0.18, 0.08, 0.20);
  }
  // One compact condenser on brackets, with a readable fan grille, mounted on the right wall.
  b('trim', 4.91, 1.10, -1.60, 0.16, 0.64, 0.83);
  b('white', 5.00, 1.10, -1.60, 0.16, 0.55, 0.72);
  tube('navy', 5.095, 1.10, -1.60, 0.20, 0.018, 'x', 10);
  tube('steel', 5.11, 1.10, -1.60, 0.065, 0.02, 'x', 8);
  for (const z of [-1.87, -1.72, -1.57, -1.42, -1.27]) b('steel', 5.105, 0.79, z, 0.02, 0.025, 0.11);
  for (const z of [-1.91, -1.29]) b('steel', 5.02, 0.73, z, 0.35, 0.055, 0.06);
  // Ridge turbines are seated on the roof slope and stay below its exact crest.
  for (const x of [-1.65, 1.65]) {
    const roofY = roofEave + rise * (1 - Math.abs(x) / roofRun);
    b('steel', x, roofY + 0.018, -1.68, 0.44, 0.036, 0.40);
    tube('steel', x, roofY + 0.105, -1.68, 0.105, 0.15, 'y', 10);
    tube('navy', x, roofY + 0.19, -1.68, 0.16, 0.035, 'y', 10);
    tube('steel', x, roofY + 0.216, -1.68, 0.18, 0.025, 'y', 10);
  }

  // A tidy apron: two safety bollards, a timber waiting bench, sorting bins and a planter.
  for (const x of [-3.73, 3.73]) {
    b('concrete', x, 0.045, 3.55, 0.34, 0.09, 0.34);
    tube('yellow', x, 0.49, 3.55, 0.075, 0.80, 'y', 8);
    for (const y of [0.30, 0.58, 0.83]) b('dark', x, y, 3.55, 0.15, 0.075, 0.15);
    b('trim', x, 0.93, 3.55, 0.18, 0.08, 0.18);
  }
  // Waiting bench is placed beside the personnel door, clear of the approach and stair.
  for (const x of [-4.92, -4.32]) {
    for (const z of [2.85, 3.13]) b('navy', x, 0.23, z, 0.055, 0.43, 0.055);
  }
  for (const z of [2.84, 2.96, 3.08]) b('wood', -4.62, 0.47, z, 0.82, 0.055, 0.09);
  for (const x of [-4.92, -4.32]) b('wood', x, 0.76, 2.84, 0.055, 0.62, 0.055);
  b('wood', -4.62, 0.80, 2.84, 0.82, 0.10, 0.055);
  for (const [x, color] of [[4.18, 'teal'], [4.62, 'mint']]) {
    soft(color, x, 0.31, 3.02, 0.31, 0.56, 0.32, 0.025);
    b('dark', x, 0.60, 3.02, 0.33, 0.06, 0.34);
    b('white', x, 0.40, 3.19, 0.15, 0.15, 0.025);
  }
  tube('clay', 4.34, 0.18, 2.50, 0.18, 0.32, 'y', 10);
  tube('dark', 4.34, 0.35, 2.50, 0.16, 0.025, 'y', 10);
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 0.4;
    const x = 4.34 + Math.cos(a) * 0.10, z = 2.50 + Math.sin(a) * 0.10;
    const leaf = b(i % 2 ? 'mint' : 'leaf', x, 0.58 + (i % 2) * 0.06, z, 0.19, 0.07, 0.09);
    transform(leaf, { rotY: i * 48, rotZ: i % 2 ? -20 : 20, about: [x, 0.58 + (i % 2) * 0.06, z] });
  }

  return {
    materials,
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 27 }),
      await paintTexture(P.navy, { size: 256, chips: 0.995, seed: 37, under: P.steel }),
      await concreteTexture(P.warmGrey, { size: 128, joint: 0.5, seed: 47 }),
      await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 57, size: 128 }),
      atlas,
    ],
    bake: { rays: 48, far: 1.2, strength: 0.46 },
  };
}
