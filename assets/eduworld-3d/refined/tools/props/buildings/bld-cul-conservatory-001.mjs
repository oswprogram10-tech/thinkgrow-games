// A neighbourhood music hall: retain the original offset hall, three-tier rose
// roof, brass rooftop harp, piano-key forecourt and outdoor grand piano.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const M = { wall: 0, roof: 1, wood: 2, glass: 3, sign: 4, atlas: 5, ivory: 6,
  stone: 7, brass: 8, dark: 9, teal: 10, mint: 11, sage: 12, clay: 13, steel: 14, navy: 15 };
const soft = { seg: 1, res: 4 };

function beam(material, a, b, width, depth = width) {
  const [dx, dy, dz] = b.map((v, i) => v - a[i]);
  const length = Math.hypot(dx, dy, dz);
  return transform(box(material, 0, 0, 0, width, length, depth), {
    rotX: Math.asin(dz / length) * 180 / Math.PI,
    rotZ: -Math.atan2(dx, dy) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2),
  });
}

// Opaque drawings sit inside the framed glass, while the outer pane retains
// the shared sky/curtain glass recipe. All small illustrations share one atlas.
function atlas(x, y, z, w, h, face, rect) {
  const p = decal(M.atlas, x, y, z, w, h, face);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (rect[0] + p.uvs[i] * rect[2]) / 256;
    p.uvs[i + 1] = (rect[1] + p.uvs[i + 1] * rect[3]) / 256;
  }
  return p;
}

function windowFront(x, y, z, w, h, face = '+z', room = 0) {
  const back = face === '-z' ? -1 : 1;
  box(M.dark, x, y, z, w + .11, h + .10, .055);
  decal(M.glass, x, y, z + back * .033, w, h, face);
  for (const s of [-1, 1]) box(M.ivory, x + s * (w / 2 + .015), y, z + back * .045, .055, h + .15, .10);
  for (const s of [-1, 1]) box(M.ivory, x, y + s * (h / 2 + .025), z + back * .045, w + .12, .065, .10);
  box(M.brass, x, y + h * .16, z + back * .075, w, .035, .035);
  box(M.stone, x, y - h / 2 - .08, z + back * .07, w + .22, .10, .21);
  if (room) atlas(x, y - h * .15, z + back * .039, w * .80, h * .57, face, room === 1 ? [0, 0, 128, 128] : [128, 0, 128, 128]);
}

function windowSide(x, y, z, w, h, face = '-x', room = 0) {
  const s = face === '+x' ? 1 : -1;
  box(M.dark, x, y, z, .06, h + .11, w + .11);
  decal(M.glass, x + s * .035, y, z, w, h, face);
  for (const d of [-1, 1]) box(M.ivory, x + s * .045, y, z + d * (w / 2 + .015), .10, h + .15, .055);
  for (const d of [-1, 1]) box(M.ivory, x + s * .045, y + d * (h / 2 + .025), z, .10, .065, w + .12);
  box(M.brass, x + s * .072, y, z, .035, .035, w);
  box(M.stone, x + s * .07, y - h / 2 - .08, z, .21, .10, w + .22);
  if (room) atlas(x + s * .041, y - .13, z, w * .81, h * .64, face, room === 1 ? [0, 0, 128, 128] : [128, 0, 128, 128]);
}

function plant(x, z, radius = .18, base = .15) {
  cylinder(M.clay, x, base + .15, z, radius, .30, { seg: 8, res: 1 });
  cylinder(M.stone, x, base + .30, z, radius + .025, .06, { seg: 8, res: 1 });
  cylinder(M.dark, x, base + .335, z, radius * .82, .015, { seg: 8, res: 1 });
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    const dx = Math.cos(a) * radius * .52, dz = Math.sin(a) * radius * .52;
    beam(M.sage, [x, base + .33, z], [x + dx, base + .62 + (i % 2) * .08, z + dz], .035);
    roundedBox(i % 2 ? M.sage : M.mint, x + dx, base + .61 + (i % 2) * .08, z + dz, radius * 1.20, .24, radius * 1.04, .07, soft);
  }
}

async function signTexture() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">
    <rect width="512" height="128" rx="10" fill="${C.teal}"/>
    <rect x="7" y="7" width="498" height="114" rx="6" fill="none" stroke="${C.brass}" stroke-width="3"/>
    <g font-family="WenQuanYi Zen Hei" fill="${C.ivory}" text-anchor="middle">
      <text x="256" y="57" font-size="51">음악 콘서바토리</text>
      <text x="256" y="106" font-size="40">&amp; 하프홀</text>
    </g></svg>`, 512, 128);
}

async function detailTexture() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><linearGradient id="room" x2="0" y2="1"><stop stop-color="${C.sky}"/><stop offset="1" stop-color="${C.cream}"/></linearGradient></defs>
    <rect width="256" height="128" fill="url(#room)"/>
    <g fill="${C.lilac}"><path d="M0 0H17V105L8 93 0 107Z"/><path d="M111 0H128V107L119 94 111 105Z"/>
      <path d="M128 0H143V106L135 95 128 105Z"/><path d="M242 0H256V105L249 96 242 105Z"/></g>
    <path d="M17 106H111V128H17ZM143 106H242V128H143Z" fill="${C.sand}"/>
    <rect x="26" y="59" width="72" height="42" rx="3" fill="${C.charcoal}"/>
    <rect x="30" y="62" width="64" height="25" fill="${C.navy}"/>
    <rect x="28" y="91" width="68" height="9" fill="${C.ivory}"/>
    <path d="M35 91V97M43 91V97M57 91V97M65 91V97M73 91V97M87 91V97" stroke="${C.charcoal}" stroke-width="4"/>
    <path d="M33 100V117M91 100V117M42 115H78M46 111V124M74 111V124" stroke="${C.charcoal}" stroke-width="4"/>
    <g stroke="${C.ivory}" stroke-width="2"><path d="M46 22V40M69 17V35M84 30V48"/></g>
    <g fill="${C.ivory}"><ellipse cx="42" cy="40" rx="5" ry="3"/><ellipse cx="65" cy="35" rx="5" ry="3"/><ellipse cx="80" cy="48" rx="5" ry="3"/></g>
    <path d="M158 111L168 25Q194 12 215 38L231 111Z" fill="none" stroke="${C.brass}" stroke-width="7"/>
    <path d="M176 29L171 108M185 29L183 108M194 31L195 108M204 36L207 108M214 45L219 108" stroke="${C.ivory}" stroke-width="2"/>
    <path d="M147 118H237" stroke="${C.charcoal}" stroke-width="3"/>
    <path d="M20 8L100 66M151 7L229 63" stroke="${C.white}" stroke-width="5" opacity=".30"/>
    <rect y="128" width="128" height="128" fill="${C.ivory}"/>
    <rect x="5" y="133" width="118" height="118" rx="4" fill="none" stroke="${C.teal}" stroke-width="3"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.navy}">
      <text x="64" y="155" font-size="15">동네 음악회</text>
      <text x="64" y="175" font-size="11">피아노 · 하프</text>
      <text x="64" y="236" font-size="12">토요일  오후 3시</text>
      <text x="64" y="250" font-size="9">누구나 환영합니다</text>
    </g>
    <path d="M40 214L47 183Q67 174 80 188L90 214Z" fill="none" stroke="${C.brass}" stroke-width="4"/>
    <path d="M52 184L49 212M60 182L61 212M68 183L72 212M77 188L81 212" stroke="${C.brass}" stroke-width="1.5"/>
    <rect x="128" y="128" width="128" height="40" fill="${C.navy}"/>
    <text x="192" y="157" font-family="WenQuanYi Zen Hei" font-size="27" text-anchor="middle" fill="${C.ivory}">12-3</text>
    <rect x="128" y="168" width="128" height="46" fill="${C.teal}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.ivory}">
      <text x="192" y="189" font-size="17">어서오세요</text><text x="192" y="206" font-size="12">10:00 — 20:00</text>
    </g>
    <rect x="128" y="214" width="128" height="42" fill="${C.sage}"/>
    <text x="192" y="242" font-family="WenQuanYi Zen Hei" font-size="17" text-anchor="middle" fill="${C.charcoal}">분리수거 ♻</text>
  </svg>`, 256, 256);
}

export default async function make(row) {
  // The site, and only the site, establishes the exact catalogue footprint.
  roundedBox(M.stone, 0, .05, 0, row.w, .10, row.d, .035, soft);
  box(M.ivory, 0, .125, 0, row.w - .15, .05, row.d - .15);
  for (const x of [-2.43, 2.43]) box(M.sage, x, .165, 0, .12, .03, 4.54);
  for (const z of [-2.28, 2.28]) box(M.sage, 0, .165, z, 4.74, .03, .12);
  // Original left-hand hall and its tall, single-volume rehearsal room.
  box(M.stone, -.60, .25, -.60, 3.16, .20, 2.64);
  roundedBox(M.wall, -.60, 1.81, -.60, 3.02, 3.02, 2.50, .045, { seg: 1, res: .8, uv: 1.6 });
  box(M.stone, -.60, .47, -.60, 3.10, .25, 2.58);
  for (const x of [-2.08, .88]) for (const z of [-1.82, .62]) box(M.ivory, x, 1.91, z, .105, 2.85, .105);
  box(M.brass, -.60, 3.33, -.60, 3.26, .10, 2.74);
  // Keep the distinctive three flat, receding roof tiers.
  roundedBox(M.roof, -.60, 3.52, -.60, 3.12, .30, 2.60, .035, soft);
  roundedBox(M.roof, -.60, 3.78, -.60, 2.77, .24, 2.25, .035, soft);
  roundedBox(M.roof, -.60, 3.97, -.60, 2.30, .16, 1.88, .028, soft);
  for (const [y, w, d] of [[3.385, 3.16, 2.64], [3.675, 2.81, 2.29], [3.905, 2.34, 1.92]]) {
    box(M.clay, -.60, y, -.60, w, .035, d);
  }
  // Brass harp roof sculpture, seated on its original pale pedestal.
  box(M.ivory, -.60, 4.10, -.60, 1.32, .10, .86);
  roundedBox(M.brass, -.60, 4.22, -.60, 1.03, .16, .31, .025, soft);
  beam(M.brass, [-1.05, 4.28, -.60], [-1.05, 5.47, -.60], .115, .14);
  beam(M.brass, [-.17, 4.28, -.60], [-.27, 5.33, -.60], .14, .18);
  beam(M.brass, [-1.09, 5.44, -.60], [-.25, 5.33, -.60], .13, .16);
  cylinder(M.brass, -1.05, 5.52, -.60, .055, .08, { seg: 8, res: 1 });
  for (let i = 0; i < 7; i++) {
    const x = -.94 + i * .095, top = 5.40 - (x + 1.05) * .13;
    box(M.ivory, x, (4.30 + top) / 2, -.60, .016, top - 4.30, .020);
  }
  // Original three tall front bays: the middle bay becomes a clerestory over
  // the catalogue-position entrance, with a compact glazed entry below it.
  windowFront(-1.62, 1.77, .67, .48, 2.08, '+z', 1);
  windowFront(-.60, 2.49, .67, .48, .63);
  windowFront(.41, 1.77, .67, .46, 2.08, '+z', 2);
  roundedBox(M.teal, -.60, 3.00, .752, 3.00, .57, .13, .035, soft);
  decal(M.sign, -.60, 3.00, .822, 2.91, .53, '+z');
  // Small flat-roof entry connects the old setback hall to the +z street.
  box(M.stone, 0, .235, 1.57, 1.26, .17, 1.76);
  box(M.wood, 0, 1.29, 2.363, 1.12, 2.08, .12);
  for (const x of [-.54, .54]) box(M.teal, x, 1.35, 2.39, .09, 2.18, .12);
  for (const y of [.31, 2.39]) box(M.teal, 0, y, 2.39, 1.16, .10, .12);
  // The front face of the door is exactly z=2.45; the centre is x=0.
  decal(M.glass, 0, 1.48, 2.425, .93, 1.57, '+z');
  box(M.teal, 0, 1.38, 2.438, .045, 1.98, .024);
  box(M.brass, .36, 1.25, 2.434, .045, .38, .032);
  box(M.wood, 0, .48, 2.435, .96, .28, .025);
  atlas(0, 1.83, 2.447, .66, .24, '+z', [128, 168, 128, 46]);
  box(M.teal, -.63, 1.85, 2.425, .30, .13, .04);
  atlas(-.63, 1.85, 2.447, .27, .10, '+z', [128, 128, 128, 40]);
  // Opaque side panes and structural mullions make the porch read as glass.
  for (const s of [-1, 1]) {
    box(M.teal, s * .55, 1.35, 1.55, .08, 2.15, 1.65);
    decal(M.glass, s * .596, 1.40, 1.55, 1.47, 1.78, s > 0 ? '+x' : '-x');
    for (const z of [.77, 1.53, 2.33]) box(M.ivory, s * .605, 1.36, z, .07, 2.10, .055);
    box(M.teal, s * .605, 1.25, 1.55, .07, .055, 1.60);
  }
  roundedBox(M.teal, 0, 2.44, 1.55, 1.36, .12, 1.80, .035, soft);
  for (const x of [-.28, .28]) decal(M.glass, x, 2.503, 1.28, .47, 1.05, 'up');
  // Pale striped fabric nose, small step, and a warm porch light.
  for (let i = 0; i < 7; i++) box(i % 2 ? M.ivory : M.sage, -.57 + i * .19, 2.51, 2.12, .19, .055, .51);
  box(M.ivory, 0, .20, 2.38, 1.37, .10, .14);
  box(M.stone, 0, .275, 2.37, 1.20, .05, .16);
  box(M.dark, 0, 2.32, 2.36, .26, .08, .14);
  box(M.ivory, 0, 2.284, 2.36, .20, .035, .10);
  // Piano-key paving from the old hall to the door, kept visible to its left.
  box(M.stone, -1.40, .18, 1.84, .86, .04, .88);
  for (let i = 0; i < 7; i++) box(M.ivory, -1.76 + i * .12, .208, 1.84, .109, .018, .83);
  for (const i of [0, 1, 3, 4, 5]) box(M.dark, -1.70 + i * .12, .226, 1.64, .066, .025, .43);
  // The original outdoor grand piano on its low round recital platform.
  cylinder(M.stone, 1.72, .23, .32, .73, .16, { seg: 12, res: 2 });
  cylinder(M.ivory, 1.72, .318, .32, .70, .025, { seg: 12, res: 2 });
  for (const [x, z] of [[1.27, .59], [2.10, .59], [1.82, -.17]]) {
    box(M.dark, x, .59, z, .075, .53, .075);
    cylinder(M.brass, x, .355, z, .047, .055, { axis: 'x', seg: 8, res: 2 });
  }
  roundedBox(M.dark, 1.68, .87, .28, .98, .19, .83, .11, soft);
  roundedBox(M.dark, 1.85, .87, -.08, .62, .19, .57, .17, soft);
  roundedBox(M.wood, 1.70, .973, .13, .84, .025, .72, .09, soft);
  box(M.dark, 1.68, .855, .75, .99, .11, .20);
  for (let i = 0; i < 13; i++) box(M.ivory, 1.24 + i * .073, .918, .77, .067, .025, .19);
  for (const i of [0, 1, 3, 4, 5, 7, 8, 10, 11]) box(M.dark, 1.275 + i * .073, .937, .72, .037, .02, .105);
  const lid = roundedBox(M.dark, 1.70, 1.04, .13, .97, .055, .94, .10, soft);
  transform(lid, { rotZ: 22, about: [1.20, 1.04, .13] });
  beam(M.brass, [2.01, .98, .43], [2.02, 1.39, .43], .025);
  // A sheet-music rest and the pianist's matching stool.
  const musicTilt = { rotX: -12, about: [1.68, .955, .59] };
  transform(box(M.wood, 1.68, 1.07, .59, .38, .23, .035), musicTilt);
  transform(box(M.ivory, 1.68, 1.09, .612, .27, .17, .008), musicTilt);
  for (const y of [1.04, 1.07, 1.10, 1.13]) transform(box(M.dark, 1.68, y, .619, .21, .004, .004), musicTilt);
  box(M.dark, 1.68, .55, 1.17, .52, .10, .30);
  for (const x of [1.48, 1.88]) box(M.dark, x, .34, 1.17, .045, .38, .22);
  // Recital poster and a small oak waiting bench in the front-left courtyard.
  box(M.teal, -1.07, 1.44, .69, .43, .62, .11);
  atlas(-1.07, 1.44, .75, .39, .57, '+z', [0, 128, 128, 128]);
  for (const x of [-2.02, -1.28]) for (const z of [.99, 1.30]) box(M.teal, x, .34, z, .055, .37, .055);
  for (const x of [-2.02, -1.28]) box(M.teal, x, .51, 1.145, .055, .055, .37);
  for (const z of [.98, 1.11, 1.24]) box(M.wood, -1.65, .545, z, .98, .065, .10);
  for (const x of [-2.02, -1.28]) box(M.teal, x, .72, .95, .05, .64, .055);
  for (const y of [.72, .89]) box(M.wood, -1.65, y, .95, .98, .12, .05);
  plant(-2.15, 2.02, .17);
  plant(.99, 1.96, .16);
  // Tall side and rear rehearsal-room windows, not blank secondary walls.
  windowSide(-2.13, 1.83, -.98, .68, 1.92, '-x', 2);
  windowSide(-2.13, 1.83, .05, .68, 1.92, '-x', 1);
  windowSide(.93, 2.14, -.92, .76, 1.05, '+x', 2);
  // A little brass beamed-note emblem identifies the hall from the side street.
  for (const z of [.10, .40]) {
    box(M.brass, .945, 2.72, z, .08, .43, .035);
    cylinder(M.brass, .945, 2.505, z + .055, .078, .08, { axis: 'x', seg: 10, res: 1 });
  }
  box(M.brass, .945, 2.925, .25, .08, .065, .33);
  windowFront(-1.36, 2.03, -1.87, .76, 1.40, '-z', 1);
  windowFront(-.15, 2.03, -1.87, .76, 1.40, '-z', 2);
  // Gutters, connected downpipe and two small metal retaining straps.
  box(M.teal, -.60, 3.25, -1.94, 3.20, .10, .11);
  cylinder(M.teal, .84, 1.78, -1.97, .043, 2.96, { seg: 8, res: 4 });
  for (const y of [.69, 2.66]) box(M.brass, .84, y, -1.967, .13, .045, .13);
  beam(M.teal, [.84, .31, -1.97], [.84, .21, -2.10], .075);
  // Outdoor AC on brackets, a service cable, and a ground-supported sorting bin.
  for (const x of [-1.55, -.95]) box(M.steel, x, .70, -2.00, .055, .25, .30);
  roundedBox(M.ivory, -1.25, .99, -2.01, .94, .48, .30, .045, soft);
  cylinder(M.steel, -1.43, .99, -2.17, .165, .022, { axis: 'z', seg: 12, res: 1 });
  cylinder(M.dark, -1.43, .99, -2.186, .129, .013, { axis: 'z', seg: 12, res: 1 });
  for (let i = -2; i <= 2; i++) box(M.steel, -1.43 + i * .045, .99, -2.20, .012, .26, .018);
  for (let i = 0; i < 4; i++) box(M.steel, -.98, .88 + i * .065, -2.17, .20, .018, .018);
  beam(M.ivory, [-.80, .99, -1.96], [-.57, .99, -1.96], .038);
  beam(M.ivory, [-.57, .99, -1.96], [-.57, .46, -1.96], .038);
  beam(M.ivory, [-.57, .46, -1.96], [-.57, .46, -1.84], .038);
  roundedBox(M.teal, .05, .43, -2.05, .49, .54, .37, .035, soft);
  roundedBox(M.sage, .05, .72, -2.05, .54, .07, .41, .018, soft);
  atlas(.05, .44, -2.243, .40, .14, '-z', [128, 214, 128, 42]);
  // A roof exhaust sits directly on a tier; keep it subordinate to the harp.
  cylinder(M.steel, .28, 4.14, -1.16, .10, .18, { seg: 8, res: 1 });
  cylinder(M.teal, .28, 4.245, -1.16, .16, .04, { seg: 8, res: 1 });

  return {
    materials: [
      { name: 'Warm fine plaster', texture: 0 }, { name: 'Dusty rose stepped roof', texture: 1, color: rgb(mix(P.blush, P.clay, .70)) },
      { name: 'Oak doors and furniture', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
      { name: 'Korean conservatory sign', texture: 4 }, { name: 'Practice rooms and neighbourhood notices', texture: 5 },
      ...[['Ivory trim', P.ivory], ['Sandstone', P.sand], ['Matte brass harp', P.brass], ['Piano charcoal', P.charcoal],
        ['Teal painted metal', P.teal], ['Soft mint foliage', P.mint], ['Sage foliage', P.sage], ['Clay pots and roof edges', P.clay],
        ['Galvanised steel', P.steel], ['Muted navy', P.navy]].map(([name, color]) => ({ name, color: rgb(color) })),
    ],
    textures: [
      await plasterTexture(P.cream, { size: 256 }),
      await roofTexture(mix(P.clay, P.blush, .35), { size: 256, rows: 6 }),
      await woodTexture('oak', { size: 128, marks: false }),
      await glassTexture({ tint: P.sky, size: 128 }),
      await signTexture(), await detailTexture(),
    ],
    bake: { rays: 48, far: .95, strength: .47 },
  };
}
