// Family-medicine clinic B: retain the two-storey block, wraparound porch,
// three front upstairs windows and the left-rear gabled rooftop room.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE, plasterTexture, brickTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const hex = (name) => '#' + PALETTE[name].map((c) => c.toString(16).padStart(2, '0')).join('');
const rgba = (name) => [...PALETTE[name].map((c) => c / 255), 1];
const M = { plaster: 0, brick: 1, roof: 2, glass: 3, oak: 4, art: 5,
  ivory: 6, teal: 7, clay: 8, steel: 9, charcoal: 10, sage: 11,
  mint: 12, brass: 13, butter: 14, sand: 15, navy: 16, peach: 17 };

function artwork() {
  const c = Object.fromEntries(Object.keys(PALETTE).map((k) => [k, hex(k)]));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="${c.ivory}"/>
  <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
    <rect x="0" y="0" width="512" height="112" rx="9" fill="${c.teal}"/>
    <text x="256" y="54" font-size="43" font-weight="bold" fill="${c.ivory}">가정의학과 의원</text>
    <text x="256" y="91" font-size="19" fill="${c.ivory}">우리 가족의 건강한 하루</text>
    <!-- Opaque waiting-room illustration, including reflections and curtains. -->
    <g transform="translate(0 128)">
      <rect width="248" height="196" fill="${c.sky}"/>
      <rect x="18" y="20" width="212" height="160" fill="${c.cream}"/>
      <path d="M18 133H230V180H18Z" fill="${c.sand}"/>
      <rect x="34" y="51" width="76" height="53" rx="3" fill="${c.ivory}" stroke="${c.teal}" stroke-width="4"/>
      <path d="M44 80H57L64 65L73 90L82 73H101" fill="none" stroke="${c.clay}" stroke-width="3"/>
      <rect x="36" y="124" width="100" height="16" rx="5" fill="${c.teal}"/>
      <rect x="36" y="105" width="100" height="26" rx="5" fill="${c.mint}"/>
      <path d="M47 140V159M124 140V159" stroke="${c.charcoal}" stroke-width="5"/>
      <rect x="153" y="107" width="49" height="38" rx="3" fill="${c.ivory}"/>
      <path d="M163 107V88H169V107M174 107V81H181V107M187 107V94H193V107" stroke="${c.peach}" stroke-width="7"/>
      <path d="M212 132V74M212 105Q184 93 198 79Q213 81 212 105M212 94Q235 69 225 61Q207 63 212 94" fill="${c.sage}" stroke="${c.sage}" stroke-width="4"/>
      <path d="M201 132H225L220 155H207Z" fill="${c.clay}"/>
      <path d="M3 0H23L17 176H3ZM225 0H248V179H234Z" fill="${c.ivory}"/>
      <path d="M8 0L128 0L21 196H0ZM168 0H195L84 196H59Z" fill="${c.white}" opacity=".14"/>
      <rect x="0" y="155" width="248" height="41" fill="${c.sky}" opacity=".65"/>
      <text x="124" y="181" font-size="19" fill="${c.navy}">가족 건강 · 예방접종</text>
    </g>
    <rect x="264" y="128" width="248" height="196" rx="8" fill="${c.ivory}"/>
    <rect x="273" y="139" width="230" height="43" rx="5" fill="${c.teal}"/>
    <text x="388" y="169" font-size="26" fill="${c.ivory}">진료 안내</text>
    <g font-size="22" fill="${c.navy}">
      <text x="388" y="211">평일 09:00–18:00</text>
      <text x="388" y="246">토요일 09:00–13:00</text>
      <text x="388" y="283">일요일 · 공휴일 휴진</text>
    </g>
    <rect x="0" y="344" width="160" height="72" rx="7" fill="${c.teal}"/>
    <text x="80" y="390" font-size="36" fill="${c.ivory}">진료중</text>
    <rect x="176" y="344" width="144" height="72" rx="7" fill="${c.navy}"/>
    <text x="248" y="391" font-size="40" fill="${c.ivory}">15-2</text>
    <rect x="336" y="344" width="176" height="72" rx="7" fill="${c.cream}"/>
    <text x="424" y="389" font-size="31" fill="${c.navy}">접수 · 진료</text>
    <rect x="0" y="432" width="248" height="80" fill="${c.ivory}"/>
    <text x="124" y="463" font-size="23" fill="${c.teal}">예방접종 · 건강상담</text>
    <text x="124" y="497" font-size="20" fill="${c.navy}">온 가족이 함께하는 의원</text>
    <rect x="264" y="432" width="248" height="80" rx="6" fill="${c.teal}"/>
    <text x="388" y="462" font-size="25" fill="${c.ivory}">가정의학과</text>
    <text x="388" y="497" font-size="27" fill="${c.ivory}">의 원</text>
  </g></svg>`;
}

function stamp(rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  p.uvs = [u, v + rh, u + rw, v + rh, u + rw, v, u, v].map((n) => n / 512);
  return p;
}

const soft = { seg: 1, res: 10 };
function cross(x, y, z, s, facing = '+z') {
  if (facing === '+z') {
    box(M.ivory, x, y, z, s * .29, s, .035);
    box(M.ivory, x, y, z + .002, s, s * .29, .038);
  } else {
    box(M.ivory, x, y, z, .035, s, s * .29);
    box(M.ivory, x + .002, y, z, .038, s * .29, s);
  }
}

function windowAt(x, y, z, w, h, facing = '+z', room = false) {
  // Make locally in +z, then turn the entire assembly for the side/rear walls.
  const parts = [];
  const b = (...args) => { const p = box(...args); parts.push(p); return p; };
  b(M.teal, 0, 0, 0, w + .13, h + .13, .075);
  b(M.ivory, 0, 0, .044, w + .035, h + .035, .055);
  const pane = room ? stamp([0, 128, 248, 196], 0, 0, .077, w - .09, h - .09)
    : decal(M.glass, 0, 0, .077, w - .09, h - .09, '+z');
  parts.push(pane);
  b(M.ivory, 0, 0, .085, .045, h - .035, .036);
  b(M.ivory, 0, -.04, .087, w - .025, .035, .038);
  b(M.sand, 0, -h / 2 - .073, .055, w + .23, .09, .22);
  b(M.ivory, 0, h / 2 + .074, .02, w + .2, .065, .13);
  const angle = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[facing];
  for (const p of parts) transform(p, { rotY: angle, move: [x, y, z] });
}

function plant(x, z, tall = false) {
  const base = .08, r = tall ? .19 : .16, ph = tall ? .34 : .25;
  cylinder(M.clay, x, base + ph / 2, z, r, ph, { seg: 8, res: 10 });
  cylinder(M.sand, x, base + ph - .025, z, r + .022, .055, { seg: 8, res: 10, caps: false });
  cylinder(M.charcoal, x, base + ph + .005, z, r * .84, .018, { seg: 8, res: 10 });
  if (tall) box(M.oak, x, .67, z, .045, .65, .045);
  for (const [dx, dy, dz, rr] of [[-.09, .14, .01, r * .86], [.06, .29, -.02, r], [.1, .11, .08, r * .79]]) {
    cylinder(dy === .29 ? M.sage : M.mint, x + dx, base + ph + dy + (tall ? .35 : 0), z + dz,
      rr, .27 + (tall ? .09 : 0), { seg: 7, res: 10, bevel: .13 });
  }
}

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const cx = row.entrance.x, fz = 1.055, bz = -2.275;
  const bodyW = 5.72, bodyD = fz - bz, bodyZ = (fz + bz) / 2;
  // The entry marker is just beyond the footprint; the glazed porch door opens
  // directly onto it along +z, under the original full-width canopy.
  box(M.sand, 0, .04, 0, W, .08, D);
  box(M.plaster, cx, 2.11, bodyZ, bodyW, 4.06, bodyD, { uv: 2.4, res: .85 });
  box(M.brick, cx, .34, bodyZ, bodyW + .04, .52, bodyD + .04, { uv: 2.4 });
  box(M.ivory, cx, .63, bodyZ, bodyW + .075, .075, bodyD + .075);
  for (const x of [cx - bodyW / 2 + .04, cx + bodyW / 2 - .04]) {
    box(M.ivory, x, 2.41, fz + .016, .12, 3.42, .055);
  }
  // Flat roof and four coping runs are kept at the original eave height.
  box(M.navy, cx, 4.14, bodyZ, 6.11, .12, 3.72);
  for (const x of [-W / 2 + .065, 2.9685 - .055]) {
    box(M.plaster, x, 4.295, bodyZ, .11, .25, 3.8, { uv: 2.4 });
    box(M.ivory, x, 4.43, bodyZ, .13, .06, 3.83);
  }
  for (const z of [bz - .17, fz + .17]) {
    box(M.plaster, cx, 4.295, z, 6.1, .25, .10, { uv: 2.4 });
    box(M.ivory, cx, 4.43, z, 6.21, .06, .14);
  }
  // The little tiled rooftop room is deliberately left-rear, as in the original.
  const rx = -1.565, rz = -1.25, rise = .74, eave = H - rise - .04;
  box(M.ivory, rx, 4.23, rz, 2.21, .15, 1.97);
  box(M.plaster, rx, (4.30 + eave) / 2, rz, 2.06, eave - 4.30, 1.82, { uv: 2.4 });
  prism(M.roof, M.plaster, rx, eave, rz, 2.46, 2.13, rise, { ridge: 'x', slab: .085, uv: 2.2, res: 1 });
  box(M.navy, rx, H - .035, rz, 2.48, .07, .10);
  box(M.teal, rx, 4.60, rz + .925, .61, .35, .045);
  for (let i = 0; i < 4; i++) box(M.ivory, rx, 4.48 + i * .075, rz + .96, .53, .026, .045);
  // Terracotta canopy across the porch and down the right-hand elevation.
  transform(box(M.clay, cx, 2.30, 1.755, 6.212, .105, 1.43), { rotX: 5, about: [cx, 2.30, 1.755] });
  box(M.clay, 2.95, 2.30, -.05, W / 2 - 2.6565, .105, 4.65);
  box(M.ivory, cx, 2.192, 2.466, 6.212, .16, .075);
  for (let i = 0; i < 17; i++) box(M.clay, cx - 2.96 + i * .37, 2.192, 2.508, .18, .155, .012);
  for (const x of [-3.10, 2.80]) {
    box(M.teal, x, 1.115, 2.37, .105, 2.07, .105);
    box(M.sand, x, .18, 2.37, .19, .20, .19);
    box(M.ivory, x, 2.12, 2.37, .19, .14, .19);
  }
  // A slim glazed vestibule brings the door to the front edge of the porch.
  box(M.ivory, cx, 1.08, 1.744, 1.30, 2.0, 1.378);
  for (const side of [-1, 1]) {
    decal(M.glass, cx + side * .655, 1.17, 1.76, .95, 1.56, side < 0 ? '-x' : '+x');
    box(M.teal, cx + side * .67, 1.16, 1.76, .035, .045, 1.03);
  }
  roundedBox(M.teal, cx, 1.14, 2.443, 1.16, 1.99, .075, .035, soft);
  decal(M.glass, cx, 1.18, 2.485, .98, 1.73, '+z');
  box(M.ivory, cx, .52, 2.494, .99, .08, .035);
  box(M.ivory, cx, 1.77, 2.494, .99, .055, .035);
  for (const x of [cx - .31, cx + .31]) box(M.brass, x, 1.08, 2.502, .035, .055, .032);
  box(M.brass, cx, 1.08, 2.512, .72, .035, .024);
  stamp([0, 344, 160, 72], cx, 1.48, 2.509, .62, .279);
  box(M.sand, cx, .115, 2.30, 1.45, .07, .45);
  box(M.ivory, cx, .165, 2.24, 1.28, .04, .34);
  box(M.navy, cx, .191, 2.25, .88, .012, .29);
  // Porch door light and entrance number; no unsupported hanging objects.
  box(M.charcoal, cx + .82, 1.95, 1.12, .16, .25, .12);
  roundedBox(M.butter, cx + .82, 1.96, 1.19, .11, .17, .08, .02, soft);
  stamp([176, 344, 144, 72], cx, 1.92, 2.509, .40, .16);
  box(M.teal, cx, 2.135, 2.449, .77, .09, .08);
  box(M.butter, cx, 2.122, 2.494, .65, .035, .018);
  // Broad windows, frames, drip sills, opaque interior art, upper curtains.
  for (const x of [-1.91, 1.58]) windowAt(x, 1.30, fz + .032, 1.39, 1.05, '+z', true);
  for (const x of [-1.91, cx, 1.58]) windowAt(x, 3.57, fz + .032, 1.17, .78);
  const sideX = cx + bodyW / 2 + .028;
  for (const z of [-1.54, .09]) windowAt(sideX, 1.29, z, .81, .91, '+x', true);
  for (const z of [-1.54, .09]) windowAt(sideX, 3.56, z, .91, .80, '+x');
  const quietSideX = cx - bodyW / 2 - .028;
  for (const z of [-1.54, .09]) windowAt(quietSideX, 3.56, z, .91, .80, '-x');
  windowAt(quietSideX, 1.53, -.57, 1.52, .59, '-x');
  box(M.ivory, quietSideX - .015, .91, -1.81, .065, .43, .54);
  box(M.navy, quietSideX - .051, .91, -1.81, .018, .34, .44);
  for (let i = 0; i < 5; i++) box(M.steel, quietSideX - .071, .775 + i * .065, -1.81, .04, .024, .43);
  for (const x of [-1.80, .55]) windowAt(x, 3.55, bz - .028, 1.12, .78, '-z');
  // Main clinic name in the same position as the original green cross plaque.
  roundedBox(M.ivory, cx, 2.75, fz + .15, 4.63, .70, .13, .045, soft);
  stamp([0, 0, 512, 112], cx, 2.75, fz + .22, 4.44, .60);
  box(M.teal, -2.78, 2.76, fz + .16, .62, .64, .12);
  cross(-2.78, 2.76, fz + .24, .40);
  box(M.teal, sideX + .06, 2.76, .04, .10, .67, 1.65);
  stamp([264, 432, 248, 80], sideX + .115, 2.76, .04, 1.55, .55, '+x');
  // Outdoor information board beside, rather than in, the door approach.
  box(M.teal, .97, .94, 2.03, .045, 1.68, .045);
  box(M.teal, 1.63, .94, 2.03, .045, 1.68, .045);
  roundedBox(M.ivory, 1.30, 1.30, 2.03, .90, .82, .085, .025, soft);
  stamp([264, 128, 248, 196], 1.30, 1.30, 2.078, .83, .66);
  for (const x of [.97, 1.63]) box(M.sand, x, .12, 2.03, .19, .08, .22);
  // A small oak bench with slatted seat, back and metal feet.
  for (const x of [-2.60, -1.59]) {
    box(M.teal, x, .29, 1.84, .065, .42, .43);
    box(M.teal, x, .69, 1.65, .055, .76, .055);
  }
  for (const z of [1.74, 1.88, 2.02]) box(M.oak, -2.095, .51, z, 1.28, .065, .11, { uv: .8 });
  for (const y of [.75, .91]) box(M.oak, -2.095, y, 1.655, 1.28, .12, .055, { uv: .8 });
  plant(-2.80, 1.19, true);
  plant(2.42, 1.92, true);
  plant(3.00, .72);
  // Rear service door, outdoor AC on a plinth, conduits and drainpipes.
  box(M.ivory, -1.80, 1.09, bz - .06, .94, 1.99, .10);
  box(M.teal, -1.80, 1.08, bz - .12, .79, 1.84, .04);
  box(M.brass, -2.07, 1.05, bz - .156, .035, .22, .035);
  box(M.sand, -1.80, .12, bz - .16, 1.02, .08, .18);
  box(M.sand, .96, .16, bz - .05, 1.12, .16, .36);
  roundedBox(M.ivory, .96, .54, bz - .06, 1.03, .62, .29, .035, soft);
  cylinder(M.steel, .74, .54, bz - .215, .235, .025, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.navy, .74, .54, bz - .233, .09, .018, { axis: 'z', seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) box(M.teal, 1.26, .35 + i * .085, bz - .213, .24, .021, .025);
  for (let i = 0; i < 6; i++) box(M.ivory, .74, .36 + i * .072, bz - .237, .42, .022, .018);
  box(M.ivory, 1.47, 1.25, bz - .05, .055, 1.25, .07);
  for (const x of [-2.94, 2.68]) {
    cylinder(M.teal, x, 2.23, bz - .14, .045, 4.10, { seg: 8, caps: false, res: 10 });
    cylinder(M.teal, x, .18, bz - .16, .045, .16, { axis: 'z', seg: 8, caps: false, res: 10 });
    for (const y of [.51, 2.21, 3.75]) box(M.steel, x, y, bz - .10, .12, .035, .12);
  }
  // Rooftop water tank with bands, pipework and two capped extraction vents.
  box(M.sand, 1.78, 4.27, -1.21, .92, .18, .94);
  cylinder(M.steel, 1.78, 4.69, -1.21, .36, .68, { seg: 12, res: 10 });
  for (const y of [4.44, 4.92]) cylinder(M.ivory, 1.78, y, -1.21, .375, .045, { seg: 12, caps: false, res: 10 });
  cylinder(M.teal, 1.78, 5.06, -1.21, .15, .07, { seg: 8, res: 10 });
  cylinder(M.teal, 2.14, 4.475, -.88, .032, .55, { seg: 8, caps: false, res: 10 });
  for (const [x, z] of [[.45, -.80], [.62, .25]]) {
    cylinder(M.steel, x, 4.45, z, .12, .52, { seg: 8, res: 10 });
    cylinder(M.navy, x, 4.73, z, .19, .07, { seg: 8, res: 10 });
  }
  // A tidy covered recycling bin on the side porch, clear of all entries.
  roundedBox(M.sage, 3.00, .34, -.26, .33, .52, .35, .035, soft);
  box(M.ivory, 3.00, .61, -.26, .37, .055, .39);
  box(M.navy, 3.19, .47, -.26, .025, .055, .19);

  return {
    materials: [
      { name: 'Warm cream render', texture: 0 }, { name: 'Soft clay brick base', texture: 1 },
      { name: 'Blue slate rooftop tiles', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
      { name: 'Oak bench slats', texture: 4 }, { name: 'Korean clinic sign and opaque room atlas', texture: 5 },
      ...['ivory', 'teal', 'clay', 'steel', 'charcoal', 'sage', 'mint', 'brass', 'butter', 'sand', 'navy', 'peach']
        .map((name) => ({ name, color: rgba(name) })),
    ],
    textures: [
      await plasterTexture(PALETTE.cream, { size: 256, seed: 1501 }),
      await brickTexture(PALETTE.peach, { size: 128, rows: 10, mortar: PALETTE.cream, seed: 1502 }),
      await roofTexture(PALETTE.navy, { size: 128, rows: 9, seed: 1503 }),
      await glassTexture({ size: 128, tint: PALETTE.sky, seed: 1504 }),
      await woodTexture('oak', { size: 128, marks: false, seed: 1505 }),
      await drawing(artwork(), 512, 512),
    ],
    bake: { rays: 48, far: 1.15, strength: .47 },
  };
}
