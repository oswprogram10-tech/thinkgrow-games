// Alpine rescue chalet: retain the original two-storey cabin, roof helicopter,
// octagonal landing deck, little equipment hut and flagged practice pinnacle.
import { box, roundedBox, cylinder, prism, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, sidingTexture, concreteTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = c => `rgb(${c.join(',')})`;
const col = (c, shade = 1) => [...c.map(v => v / 255 * shade), 1];
const soft = { seg: 1, res: 10 };
const tube = { seg: 8, res: 10 };

// One shared signboard drawing, including its matching small neighbourhood labels.
function signDrawing() {
  const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${C.ivory}"/>
    <rect x="4" y="4" width="504" height="116" rx="12" fill="${C.ivory}" stroke="${C.teal}" stroke-width="7"/>
    <path d="M22 73 L43 31 L59 54 L75 27 L100 73 Z" fill="${C.sage}"/>
    <path d="M35 47 L43 31 L52 46 L45 43 Z M66 43 L75 27 L85 44 L75 38 Z" fill="${C.white}"/>
    <text x="301" y="61" font-family="WenQuanYi Zen Hei" font-size="51" font-weight="bold" text-anchor="middle" fill="${C.charcoal}">산악 구조대</text>
    <text x="301" y="99" font-family="WenQuanYi Zen Hei" font-size="26" text-anchor="middle" fill="${C.navy}">알프스 레스큐 오두막</text>
    <rect x="3" y="132" width="122" height="120" rx="10" fill="${C.teal}"/>
    <text x="64" y="181" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle" fill="${C.ivory}">산길</text>
    <text x="64" y="225" font-family="WenQuanYi Zen Hei" font-size="39" font-weight="bold" text-anchor="middle" fill="${C.ivory}">12-3</text>
    <rect x="131" y="132" width="122" height="120" rx="10" fill="${C.sage}"/>
    <text x="192" y="184" font-family="WenQuanYi Zen Hei" font-size="29" text-anchor="middle" fill="${C.charcoal}">장비실</text>
    <text x="192" y="222" font-family="WenQuanYi Zen Hei" font-size="19" text-anchor="middle" fill="${C.charcoal}">구조 장비</text>
    <rect x="259" y="132" width="122" height="120" rx="10" fill="${C.ivory}" stroke="${C.teal}" stroke-width="4"/>
    <text x="320" y="157" font-family="WenQuanYi Zen Hei" font-size="21" text-anchor="middle" fill="${C.charcoal}">등산 안내</text>
    <path d="M269 231 L294 175 L319 203 L341 174 L371 231 Z" fill="${C.sage}"/>
    <path d="M286 238 Q349 209 320 183" fill="none" stroke="${C.clay}" stroke-width="5" stroke-dasharray="6 4"/>
    <rect x="387" y="132" width="122" height="120" rx="10" fill="${C.ivory}" stroke="${C.clay}" stroke-width="4"/>
    <text x="448" y="179" font-family="WenQuanYi Zen Hei" font-size="25" text-anchor="middle" fill="${C.charcoal}">응급 구조</text>
    <text x="448" y="227" font-family="WenQuanYi Zen Hei" font-size="44" font-weight="bold" text-anchor="middle" fill="${C.clay}">119</text>
  </svg>`, 512, 256);
}

// Opaque room vignettes sit within the reflected, curtain-edged glass panes.
function roomDrawing() {
  const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.navy}"/>
    <g stroke="${C.sand}" stroke-width="5">
      <path d="M7 51 H121 M7 108 H121 M9 9 V120 M119 9 V120"/>
    </g>
    <rect x="18" y="19" width="28" height="30" rx="5" fill="${C.peach}"/>
    <rect x="55" y="19" width="47" height="29" rx="3" fill="${C.ivory}"/>
    <path d="M78 24 V43 M68 34 H88" stroke="${C.clay}" stroke-width="7"/>
    <rect x="20" y="65" width="34" height="39" rx="7" fill="${C.teal}"/>
    <path d="M29 65 V58 H46 V65 M25 88 H50" fill="none" stroke="${C.ivory}" stroke-width="3"/>
    <circle cx="88" cy="84" r="19" fill="none" stroke="${C.butter}" stroke-width="7"/>
    <circle cx="88" cy="84" r="10" fill="none" stroke="${C.sand}" stroke-width="3"/>
    <rect x="139" y="12" width="101" height="53" rx="3" fill="${C.ivory}"/>
    <path d="M145 56 L165 25 L185 43 L209 20 L236 57" fill="${C.sage}"/>
    <path d="M152 61 L210 35" stroke="${C.clay}" stroke-width="3" stroke-dasharray="5 3"/>
    <path d="M136 99 H250 M148 99 V125 M237 99 V125" stroke="${C.sand}" stroke-width="7"/>
    <rect x="178" y="70" width="34" height="24" rx="3" fill="${C.charcoal}"/>
    <rect x="182" y="73" width="26" height="17" fill="${C.sky}"/>
    <path d="M224 94 V72 L239 65" fill="none" stroke="${C.butter}" stroke-width="4"/>
    <rect x="10" y="142" width="107" height="96" fill="${C.sand}"/>
    <rect x="16" y="149" width="95" height="32" rx="3" fill="${C.ivory}"/>
    <rect x="48" y="149" width="63" height="32" fill="${C.mint}"/>
    <rect x="16" y="198" width="95" height="32" rx="3" fill="${C.ivory}"/>
    <rect x="48" y="198" width="63" height="32" fill="${C.sky}"/>
    <path d="M11 188 H116 M14 141 V249 M116 141 V249" stroke="${C.charcoal}" stroke-width="5"/>
    <path d="M138 146 H246" stroke="${C.sand}" stroke-width="7"/>
    <path d="M157 150 L138 166 L145 182 L151 177 V227 H178 V177 L185 182 L191 167 L172 150" fill="${C.peach}"/>
    <path d="M158 157 V216 M148 184 H178" stroke="${C.ivory}" stroke-width="4"/>
    <rect x="207" y="178" width="32" height="49" rx="7" fill="${C.teal}"/>
    <path d="M214 178 V167 H231 V178 M211 207 H235" fill="none" stroke="${C.ivory}" stroke-width="4"/>
    <path d="M0 118 L118 0 M128 123 L250 1 M0 252 L119 132 M130 252 L252 132" stroke="${C.sky}" stroke-width="9" opacity=".18"/>
  </svg>`, 256, 256);
}

function picture(mat, x, y, z, w, h, face, rect, tw = 512, th = 256) {
  const p = decal(mat, x, y, z, w, h, face);
  const [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

// A six-sided climbing rock, with separate face normals and a snow cap.
function rock(mat, x, z, levels) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < levels.length - 1; j++) for (let i = 0; i < 6; i++) {
    const a = Math.PI * 2 * i / 6, b = Math.PI * 2 * (i + 1) / 6;
    const [y0, r0] = levels[j], [y1, r1] = levels[j + 1];
    const v = [[x + Math.cos(a) * r0, y0, z + Math.sin(a) * r0],
      [x + Math.cos(a) * r1, y1, z + Math.sin(a) * r1],
      [x + Math.cos(b) * r1, y1, z + Math.sin(b) * r1],
      [x + Math.cos(b) * r0, y0, z + Math.sin(b) * r0]];
    const mid = (a + b) / 2, slope = (r0 - r1) / (y1 - y0), len = Math.hypot(1, slope);
    const n = [Math.cos(mid) / len, slope / len, Math.sin(mid) / len], base = positions.length / 3;
    positions.push(...v.flat()); for (let k = 0; k < 4; k++) normals.push(...n);
    uvs.push(0, 0, 0, 1, 1, 1, 1, 0); indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const r = Math.max(...levels.map(v => v[1]));
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - r, levels[0][0], z - r], max: [x + r, levels.at(-1)[0], z + r] } });
}

export default async function make(row) {
  const textures = [await sidingTexture(WOODS.oak.base, { boards: 7, size: 256 }),
    await concreteTexture(P.warmGrey, { size: 128, joint: .4 }),
    await roofTexture(P.clay, { rows: 7, size: 256 }),
    await glassTexture({ tint: P.sky, size: 128 }), await signDrawing(), await roomDrawing()];
  const materials = [], M = {};
  const tex = (name, texture) => (M[name] = materials.push({ name, texture }) - 1);
  const solid = (name, color, shade = 1) => (M[name] = materials.push({ name, color: col(color, shade) }) - 1);
  tex('Timber lap siding', 0); tex('Stone and paving', 1); tex('Terracotta roof tiles', 2);
  tex('Opaque reflected glass', 3); tex('Korean rescue signboard', 4); tex('Rescue rooms', 5);
  solid('Walnut framing', WOODS.walnut.base); solid('Ivory trim', P.ivory);
  solid('Slate metal', P.navy); solid('Dark hardware', P.charcoal, .75); solid('Rescue coral', P.clay, .88);
  solid('Sage planting', P.sage); solid('Mint planting', P.mint); solid('Teal doors', P.teal);
  solid('Sand timber', WOODS.pine.base); solid('Safety butter', P.butter); solid('Steel fittings', P.steel);
  solid('Warm lamp', P.butter); solid('Helicopter white', P.white);
  const S = M['Timber lap siding'], ST = M['Stone and paving'], R = M['Terracotta roof tiles'];
  const W = M['Walnut framing'], I = M['Ivory trim'], N = M['Slate metal'], C = M['Dark hardware'];
  const A = M['Rescue coral'], T = M['Teal doors'], B = M['Safety butter'], E = M['Steel fittings'];
  const SIGN = M['Korean rescue signboard'], GLASS = M['Opaque reflected glass'], ROOM = M['Rescue rooms'];
  const cx = -.72, front = 1.65, rear = -1.85, left = -2.20, right = .76;

  // Exact catalogue footprint; rounded pale kerb over a slim darker foundation.
  box(N, 0, .065, 0, row.w, .13, row.d);
  roundedBox(ST, 0, .17, 0, row.w - .12, .08, row.d - .12, .025, soft);
  box(ST, cx, .88, -.10, 2.96, 1.34, 3.50, { uv: 1.1, res: .75 });
  box(S, cx, 2.205, -.10, 2.96, 1.31, 3.50, { uv: 1.15, res: .85 });
  // A narrow upper frieze leaves the front sign and high windows comfortably apart.
  box(S, cx, 2.98, -.10, 2.96, .24, 3.50, { uv: 1.15 });
  for (const x of [left, right]) for (const z of [rear, front]) box(W, x, 1.655, z, .11, 2.89, .11);
  for (const z of [rear - .025, front + .025]) {
    box(W, cx, 1.56, z, 3.08, .12, .10);
    box(W, cx, 3.055, z, 3.08, .11, .10);
    box(W, cx, .31, z, 3.08, .12, .10);
  }
  for (const x of [left - .025, right + .025]) {
    box(W, x, 1.56, -.10, .10, .12, 3.6);
    box(W, x, 3.055, -.10, .10, .11, 3.6);
  }
  prism(R, S, cx, 3.10, -.10, 3.38, 3.86, .78, { ridge: 'z', slab: .08, uv: .95, res: 1.1 });
  box(A, cx, 3.91, -.10, .12, .09, 3.94);
  // Fascia boards follow the front and rear gables.
  const slope = Math.atan2(.78, 1.69) * 180 / Math.PI;
  for (const z of [-2.055, 1.855]) for (const s of [-1, 1]) {
    transform(box(W, cx + s * .845, 3.49, z, Math.hypot(1.69, .78), .085, .07),
      { rotZ: -s * slope, about: [cx + s * .845, 3.49, z] });
  }
  // Continuous gutters, two drainpipes, elbows and wall clips.
  for (const x of [-2.42, .98]) {
    box(N, x, 3.055, -.10, .07, .09, 3.92);
    const z = x < 0 ? 1.35 : -1.55;
    cylinder(N, x, 1.60, z, .034, 2.88, tube);
    cylinder(N, x, .22, z + .06, .034, .18, { ...tube, axis: 'z' });
    for (const y of [.65, 2.1]) box(E, x, y, z, .095, .035, .09);
  }

  // Windows: substantial ivory frames, recessed curtain glass, small occupied rooms,
  // central mullion and a sill. A local wall coordinate keeps all four faces alike.
  function window(x, y, z, w, h, face, room = 0) {
    const n = face === '+z' ? [0, 1] : face === '-z' ? [0, -1] : face === '+x' ? [1, 0] : [-1, 0];
    const tangent = [n[1], -n[0]];
    const at = (u, v, out) => [x + tangent[0] * u + n[0] * out, y + v, z + tangent[1] * u + n[1] * out];
    const bar = (u, v, bw, bh, depth, out, mat = I) => {
      const p = at(u, v, out); box(mat, ...p, n[0] ? depth : bw, bh, n[0] ? bw : depth);
    };
    bar(0, 0, w + .10, h + .10, .07, .015, W);
    decal(GLASS, ...at(0, 0, .056), w, h, face);
    picture(ROOM, ...at(0, -.04, .059), w * .77, h * .67, face,
      [(room % 2) * 128 + 3, Math.floor(room / 2) * 128 + 3, 122, 122], 256, 256);
    for (const u of [-w / 2, w / 2]) bar(u, 0, .045, h + .06, .07, .075);
    for (const v of [-h / 2, h / 2]) bar(0, v, w + .05, .045, .07, .075);
    bar(0, 0, .034, h, .045, .09);
    bar(0, -h / 2 - .045, w + .19, .075, .18, .09);
  }
  window(-1.48, 1.02, front + .005, .96, .92, '+z', 0);
  for (const x of [-1.52, .12]) window(x, 2.56, front + .005, .65, .57, '+z', x < -1 ? 1 : 2);
  // Muted coral shutters echo the original pair of red-accented front windows.
  for (const x of [-1.52, .12]) for (const s of [-1, 1]) {
    box(A, x + s * .425, 2.56, 1.72, .12, .59, .045);
    for (const y of [2.39, 2.56, 2.73]) box(I, x + s * .425, y, 1.746, .085, .018, .012);
  }
  for (const z of [-1.12, .36]) window(left - .005, 2.31, z, .78, .78, '-x', z < 0 ? 2 : 1);
  window(left - .005, .96, -.66, 1.04, .82, '-x', 3);
  for (const x of [-1.50, .10]) window(x, 2.33, rear - .005, .69, .77, '-z', x < -1 ? 2 : 1);
  window(-1.25, .95, rear - .005, 1.16, .80, '-z', 0);
  window(right + .005, 2.31, -.65, .87, .77, '+x', 3);

  // A shallow enclosed entry reaches the existing +z entrance exactly.
  box(I, 0, 1.19, 1.935, 1.12, 1.96, .57);
  roundedBox(T, 0, 1.18, 2.232, 1.03, 1.94, .086, .025, soft);
  box(W, 0, 2.18, 2.235, 1.16, .08, .09);
  decal(GLASS, 0, 1.42, 2.2785, .82, 1.13, '+z');
  picture(ROOM, 0, 1.35, 2.279, .61, .76, '+z', [131, 3, 122, 122], 256, 256);
  box(I, 0, .85, 2.278, .89, .055, .005);
  box(E, .30, 1.05, 2.274, .035, .29, .012);
  // Shallow canopy stops on the footprint, with cream bands and a warm entry light.
  box(T, 0, 2.255, 1.955, 1.35, .10, .65);
  for (const x of [-.45, 0, .45]) box(I, x, 2.312, 1.955, .19, .014, .65);
  for (const x of [-.53, .53]) box(W, x, 2.08, 1.85, .065, .28, .065);
  box(C, -.67, 1.94, 1.72, .13, .22, .12);
  box(M['Warm lamp'], -.67, 1.94, 1.79, .095, .15, .035);
  box(ST, 0, .195, 2.03, 1.20, .13, .44);
  box(I, 0, .263, 2.10, 1.06, .018, .27);
  picture(SIGN, .77, 1.82, 1.735, .28, .28, '+z', [0, 128, 128, 128]);
  for (const x of [cx - .82, cx + .82]) box(W, x, 3.045, 1.77, .065, .20, .22);
  roundedBox(W, cx, 3.115, 1.882, 2.51, .46, .085, .035, soft);
  picture(SIGN, cx, 3.115, 1.928, 2.43, .415, '+z', [0, 0, 512, 124]);
  // The original rescue emblem remains visible in the front gable.
  box(I, cx, 3.64, 1.843, .42, .42, .035);
  box(A, cx, 3.64, 1.865, .105, .31, .025);
  box(A, cx, 3.64, 1.865, .31, .105, .025);

  // Little right-hand hut: timber equipment doors, pitched roof and wall lantern.
  box(ST, 1.60, .28, 1.10, 1.24, .14, 1.40);
  box(S, 1.60, .84, 1.10, 1.12, 1.04, 1.25, { uv: .85 });
  prism(R, S, 1.60, 1.36, 1.10, 1.29, 1.43, .49, { ridge: 'z', res: 10, uv: .72 });
  box(W, 1.60, .81, 1.751, .80, .95, .075);
  for (const x of [1.42, 1.78]) box(T, x, .81, 1.798, .34, .87, .026);
  for (const x of [1.54, 1.66]) box(E, x, .83, 1.819, .025, .16, .025);
  picture(SIGN, 1.60, 1.39, 1.829, .62, .25, '+z', [128, 128, 128, 128]);
  box(C, 2.10, 1.13, 1.64, .09, .15, .10);
  box(B, 2.10, 1.13, 1.697, .055, .095, .025);
  // Sheltered folded rescue stretcher on the equipment hut's outer wall.
  for (const z of [.80, 1.25]) box(E, 2.189, .85, z, .05, .78, .04);
  box(M['Sand timber'], 2.20, .85, 1.025, .055, .57, .38);
  for (const y of [.66, 1.01]) box(T, 2.233, y, 1.025, .014, .05, .39);

  // The recognisable mountain pinnacle, snow tip and modest rescue pennant.
  rock(ST, 1.68, -.75, [[.21, .47], [1.20, .36], [2.25, .13]]);
  rock(I, 1.68, -.75, [[2.25, .132], [2.73, .015]]);
  cylinder(E, 1.68, 2.81, -.75, .018, .52, tube);
  box(A, 1.83, 3.00, -.75, .28, .19, .022);
  // Practice holds are embedded into the actual front facet of the climbing rock.
  for (const [i, y] of [.74, 1.10, 1.43].entries()) {
    const r = y <= 1.20 ? .47 - (y - .21) * .11 / .99 : .36 - (y - 1.20) * .23 / 1.05;
    roundedBox(A, 1.68 + (i % 2 ? .10 : -.09), y, -.75 + r * Math.sin(Math.PI / 3) + .018,
      .10, .065, .065, .018, soft);
  }

  // Roof deck: four visibly connected supports, octagonal rim and landing marks.
  const deckStart = allParts().length;
  const padY = 4.17, padZ = -.08;
  for (const x of [-1.30, -.14]) for (const z of [-.67, .51]) {
    box(N, x, 3.77, z, .13, .70, .13);
  }
  cylinder(N, cx, 4.085, padZ, 1.15, .17, { ...tube, seg: 8 });
  cylinder(C, cx, padY + .004, padZ, 1.075, .015, { ...tube, seg: 8 });
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * (i + .5) / 4;
    transform(box(B, cx + Math.cos(a) * 1.015, padY + .018, padZ + Math.sin(a) * 1.015, .67, .012, .025),
      { rotY: 90 - a * 180 / Math.PI, about: [cx + Math.cos(a) * 1.015, padY + .018, padZ + Math.sin(a) * 1.015] });
  }
  for (const x of [cx - .23, cx + .23]) box(I, x, 4.194, padZ, .08, .012, .65);
  box(I, cx, 4.194, padZ, .47, .012, .08);
  for (const part of allParts().slice(deckStart)) transform(part, { move: [0, -.14, 0] });

  // Compact rescue helicopter, resting on skids, with a real tail and rotor hub.
  const aircraftStart = allParts().length;
  const hx = cx, hz = .10;
  for (const x of [hx - .44, hx + .44]) {
    cylinder(N, x, 4.222, hz, .035, 1.23, { ...tube, axis: 'z' });
    for (const z of [hz - .34, hz + .34]) {
      const sx = x + (x < hx ? .07 : -.07);
      transform(box(E, sx, 4.42, z, .045, .37, .045),
        { rotZ: x < hx ? -22 : 22, about: [sx, 4.42, z] });
    }
  }
  roundedBox(M['Helicopter white'], hx, 4.93, hz, .93, .73, 1.40, .14, soft);
  roundedBox(A, hx, 4.69, hz + .04, .94, .24, 1.38, .06, soft);
  roundedBox(T, hx, 4.96, hz + .72, .82, .55, .28, .09, soft);
  decal(GLASS, hx, 5.01, hz + .864, .71, .38, '+z');
  box(I, hx, 5.01, hz + .871, .035, .41, .025);
  for (const s of [-1, 1]) {
    decal(GLASS, hx + s * .469, 5.035, hz + .11, .54, .38, s < 0 ? '-x' : '+x');
    box(A, hx + s * .472, 4.91, hz - .37, .018, .34, .10);
    box(A, hx + s * .472, 4.91, hz - .37, .018, .10, .32);
    box(E, hx + s * .48, 4.87, hz + .14, .015, .026, .13);
  }
  box(A, hx, 4.94, -.99, .18, .22, 1.10);
  transform(box(A, hx, 5.21, -1.47, .10, .60, .35), { rotX: -17, about: [hx, 5.0, -1.47] });
  box(I, hx, 5.04, -1.28, .62, .055, .23);
  cylinder(E, hx + .12, 5.28, -1.50, .045, .22, { ...tube, axis: 'x' });
  transform(box(C, hx + .245, 5.28, -1.50, .025, .52, .055), { rotX: 25, about: [hx + .245, 5.28, -1.50] });
  transform(box(C, hx + .245, 5.28, -1.50, .025, .055, .52), { rotX: 25, about: [hx + .245, 5.28, -1.50] });
  roundedBox(A, hx, 5.36, -.06, .55, .18, .64, .045, soft);
  for (const x of [hx - .20, hx + .20]) cylinder(C, x, 5.35, -.38, .064, .16, { ...tube, axis: 'z' });
  cylinder(E, hx, 5.54, -.04, .045, .24, tube);
  cylinder(C, hx, 5.655, -.04, .11, .05, tube);
  transform(box(C, hx, 5.685, -.04, 3.05, .03, .13), { rotY: 16, about: [hx, 5.685, -.04] });
  transform(box(C, hx, 5.685, -.04, .13, .03, 2.92), { rotY: 16, about: [hx, 5.685, -.04] });
  for (const part of allParts().slice(aircraftStart)) transform(part, { move: [0, -.14, 0] });
  // The original's upright tail fin, rather than its rotor, defines catalogue height.
  box(A, hx, row.h - .34, -1.50, .075, .68, .25);
  box(I, hx - .043, 5.55, -1.50, .012, .09, .24);

  // Rear services: AC condenser on brackets, grille, conduit and a capped flue.
  for (const x of [-.17, .41]) box(N, x, .67, -1.97, .055, .20, .28);
  roundedBox(I, .12, .97, -1.998, .89, .51, .26, .035, soft);
  cylinder(N, -.07, .97, -2.14, .175, .018, { ...tube, axis: 'z', seg: 12 });
  for (const y of [.84, .93, 1.02, 1.11]) box(E, .35, y, -2.143, .22, .019, .012);
  for (const x of [-.17, -.07, .03]) box(E, x, .97, -2.154, .014, .32, .012);
  box(I, .67, .99, -1.938, .045, .55, .055);
  cylinder(N, -.05, 3.56, -1.42, .085, .48, tube);
  cylinder(E, -.05, 3.81, -1.42, .13, .06, tube);

  // Street life: trail board, bench, paired bins and planted tubs, all on the plinth.
  box(W, -1.88, .89, 2.00, .06, 1.36, .06);
  box(W, -1.20, .89, 2.00, .06, 1.36, .06);
  box(W, -1.54, 1.23, 2.00, .82, .72, .075);
  picture(SIGN, -1.54, 1.23, 2.042, .73, .64, '+z', [256, 128, 128, 128]);
  box(T, -1.54, 1.61, 2.00, .92, .07, .20);
  // Rear bench faces away from the cabin, leaving the entry walk clear.
  for (const x of [-1.98, -1.16]) box(N, x, .39, -2.09, .055, .35, .24);
  for (const z of [-2.19, -2.08, -1.97]) box(M['Sand timber'], -1.57, .58, z, 1.06, .06, .085);
  for (const x of [-1.98, -1.16]) box(N, x, .76, -1.94, .045, .48, .045);
  for (const y of [.77, .92]) box(M['Sand timber'], -1.57, y, -1.93, 1.06, .10, .045);
  for (const [x, mat] of [[1.22, T], [1.74, N]]) {
    roundedBox(mat, x, .48, -1.83, .40, .53, .40, .045, soft);
    box(C, x, .76, -1.83, .44, .055, .44);
    box(I, x, .52, -2.035, .17, .14, .012);
  }
  function plant(x, z) {
    cylinder(A, x, .36, z, .16, .30, tube);
    cylinder(I, x, .51, z, .175, .055, tube);
    box(W, x, .62, z, .035, .24, .035);
    roundedBox(M['Sage planting'], x, .73, z, .32, .37, .31, .12, soft);
    roundedBox(M['Mint planting'], x + .10, .65, z + .04, .22, .24, .22, .09, soft);
  }
  plant(-2.12, 1.98); plant(.89, 1.98);
  picture(SIGN, right + .063, 1.91, .42, .50, .53, '+x', [384, 128, 128, 128]);

  return { materials, textures, bake: { rays: 48, far: .85, strength: .36 } };
}
