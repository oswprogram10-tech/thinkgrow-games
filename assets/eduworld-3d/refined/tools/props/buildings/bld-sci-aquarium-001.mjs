// 해양 아쿠아리움: retain the original wave hall, ringed tower and little forecourt pool.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, concreteTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c) => `rgb(${c.join(',')})`;
const factor = (c) => [...c.map((n) => n / 255), 1];
const soft = { seg: 1, res: 10 };
const WAVE = [3.515, 3.691, 3.856, 3.970, 4.004, 3.954, 3.835, 3.682, 3.540, 3.450, 3.439, 3.513, 3.655];

// The kit has no wave extrusion or cone: use small flat-shaded surfaces, with the same part schema.
function surface(material, faces, uv = 1) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (const f of faces) {
    const a = f[0], b = f[1], c = f[2], u = b.map((n, k) => n - a[k]), v = c.map((n, k) => n - a[k]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const length = Math.hypot(...n) || 1, base = positions.length / 3;
    for (const p of f) { positions.push(...p); normals.push(...n.map((q) => q / length)); uvs.push((Math.abs(n[0]) > Math.abs(n[2]) ? p[2] : p[0]) / uv, p[1] / uv); }
    for (let i = 1; i < f.length - 1; i++) indices.push(base, base + i, base + i + 1);
  }
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function cone(material, x, y, z, radius, height, segments = 12) {
  const faces = [];
  for (let i = 0; i < segments; i++) {
    const a = i * Math.PI * 2 / segments, b = (i + 1) * Math.PI * 2 / segments;
    const p = [x + radius * Math.cos(a), y, z + radius * Math.sin(a)], q = [x + radius * Math.cos(b), y, z + radius * Math.sin(b)];
    faces.push([q, p, [x, y + height, z]], [[x, y, z], p, q]);
  }
  return surface(material, faces);
}

function atlas(material, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = (rect[0] + p.uvs[i] * rect[2]) / 512; p.uvs[i + 1] = (rect[1] + p.uvs[i + 1] * rect[3]) / 512; }
  return p;
}

function fishRelief(material, x, y, z, w, h) {
  const outline = [[.5, 0], [.25, .42], [-.13, .5], [-.35, .18], [-.55, .45], [-.55, -.45], [-.35, -.18], [-.13, -.5], [.25, -.42]];
  const faces = [];
  for (let i = 0; i < outline.length; i++) {
    const a = outline[i], b = outline[(i + 1) % outline.length];
    const p = [x + a[0] * w, y + a[1] * h, z], q = [x + b[0] * w, y + b[1] * h, z];
    const pf = [p[0], p[1], z + .027], qf = [q[0], q[1], z + .027];
    faces.push([[x, y, z + .027], pf, qf], [p, pf, qf, q]);
  }
  surface(material, faces);
}

function fishSvg(x, y, s, color, flip = false) {
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})"><path d="M-13 0L-27-13V13Z" fill="${rgb(color)}"/><ellipse rx="22" ry="12" fill="${rgb(color)}"/><path d="M-3-10L3-18L12-7M-3 10L7 16L13 7" fill="${rgb(P.cream)}"/><circle cx="13" cy="-2" r="2.7" fill="${rgb(P.navy)}"/><path d="M5-8Q0 0 5 8" fill="none" stroke="${rgb(P.cream)}" stroke-width="2"/></g>`;
}

async function makeAtlas(glass) {
  const C = Object.fromEntries(Object.entries(P).map(([k, c]) => [k, rgb(c)]));
  const glassImage = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="512" height="512" viewBox="0 0 512 512">
    <defs><linearGradient id="water" x2="0" y2="1"><stop stop-color="${C.navy}"/><stop offset="1" stop-color="${C.teal}"/></linearGradient></defs>
    <rect width="512" height="512" fill="${C.cream}"/>
    <rect x="4" y="4" width="504" height="96" rx="15" fill="${C.ivory}" stroke="${C.teal}" stroke-width="6"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle" fill="${C.navy}">
      <text x="256" y="58" font-size="47" font-weight="bold">해양 아쿠아리움</text>
      <text x="256" y="84" font-size="16" letter-spacing="3">우리 동네 작은 바다 · MARINE AQUARIUM</text>
    </g>
    <svg x="0" y="112" width="256" height="256" viewBox="0 0 256 256">
      <rect width="256" height="256" fill="url(#water)"/><image xlink:href="${glassImage}" width="256" height="256" opacity=".20"/>
      <path d="M0 220Q56 206 119 227T256 220V256H0Z" fill="${C.sand}"/>
      <g fill="none" stroke="${C.sage}" stroke-width="7" stroke-linecap="round"><path d="M25 236Q2 207 22 179Q40 158 20 133M38 237Q59 214 42 189M205 236Q230 204 213 176M225 236Q244 216 238 192"/></g>
      <g fill="none" stroke="${C.blush}" stroke-width="7" stroke-linecap="round"><path d="M172 237V207M172 223L158 212V201M172 220L186 205V193M184 209L194 208"/></g>
      ${fishSvg(89, 81, 1, P.butter)}${fishSvg(168, 131, .8, P.peach, true)}${fishSvg(97, 174, .65, P.ivory)}${fishSvg(188, 54, .45, P.mint, true)}
      <g fill="none" stroke="${C.ivory}" opacity=".65" stroke-width="2"><circle cx="44" cy="113" r="5"/><circle cx="49" cy="93" r="3"/><circle cx="208" cy="101" r="6"/><circle cx="216" cy="76" r="3"/></g>
      <g fill="${C.warmGrey}"><ellipse cx="72" cy="239" rx="20" ry="9"/><ellipse cx="127" cy="244" rx="17" ry="6"/></g>
      <path d="M15 0L70 0L0 147V92ZM171 0H190L12 256H0Z" fill="${C.white}" opacity=".13"/>
    </svg>
    <svg x="264" y="112" width="248" height="144" viewBox="0 0 248 144">
      <rect width="248" height="144" fill="${C.navy}"/><image xlink:href="${glassImage}" width="248" height="144" opacity=".38"/>
      <rect x="13" y="26" width="222" height="73" rx="5" fill="${C.teal}" stroke="${C.cream}" stroke-width="5"/>
      ${fishSvg(65, 62, .6, P.peach)}${fishSvg(155, 65, .8, P.butter, true)}
      <path d="M31 96Q19 70 29 55M205 96Q220 75 210 60" fill="none" stroke="${C.sage}" stroke-width="7"/>
      <rect x="19" y="103" width="211" height="15" fill="${rgb(WOODS.oak.base)}"/><rect x="25" y="118" width="8" height="26" fill="${C.cream}"/><rect x="216" y="118" width="8" height="26" fill="${C.cream}"/>
      <path d="M2 0H37L0 75M148 0H165L57 144H40" fill="${C.white}" opacity=".16"/>
    </svg>
    <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle" fill="${C.navy}">
      <rect x="264" y="264" width="120" height="112" rx="6" fill="${C.ivory}" stroke="${C.teal}" stroke-width="4"/>
      <text x="324" y="289" font-size="20" font-weight="bold">관람 안내</text><text x="324" y="317" font-size="18">10:00–18:00</text><text x="324" y="341" font-size="13">매주 월요일 휴관</text><text x="324" y="362" font-size="13">바다를 아껴 주세요</text>
      <rect x="392" y="264" width="120" height="112" rx="6" fill="${C.teal}"/>
      <text x="452" y="294" fill="${C.ivory}" font-size="23">매표소</text><text x="452" y="326" fill="${C.ivory}" font-size="17">어서 오세요</text><text x="452" y="359" fill="${C.butter}" font-size="23">입구 ↓</text>
      <rect x="0" y="384" width="96" height="48" rx="5" fill="${C.navy}"/><text x="48" y="415" fill="${C.ivory}" font-size="18">해양로 24</text>
      <rect x="104" y="384" width="160" height="120" rx="6" fill="${C.ivory}" stroke="${C.teal}" stroke-width="4"/><text x="184" y="410" font-size="22">바다 친구들</text>
      ${fishSvg(164, 443, .65, P.teal)}${fishSvg(219, 454, .45, P.peach, true)}<text x="184" y="488" font-size="13">먹이를 주지 마세요</text>
      <rect x="272" y="384" width="112" height="64" rx="4" fill="${C.cream}"/><text x="328" y="409" font-size="21">기계실</text><text x="328" y="435" font-size="12">관계자 외 출입금지</text>
      <rect x="392" y="384" width="120" height="48" rx="6" fill="${C.ivory}"/><text x="452" y="416" font-size="24" fill="${C.teal}">관람중</text>
    </g>
  </svg>`, 512, 512);
}

export default async function make(row) {
  const WALL = 0, ROOF = 1, STONE = 2, WOOD = 3, GLASS = 4, ART = 5, IVORY = 6, TEAL = 7, NAVY = 8, STEEL = 9, BRASS = 10, SAGE = 11, CLAY = 12, MINT = 13, SAND = 14;
  const glass = await glassTexture({ tint: P.teal, curtain: P.mint, size: 128 });
  const materials = [
    { name: 'Matte navy rendered hall', texture: 0 }, { name: 'Sea blue wave roof', texture: 1 },
    { name: 'Warm stone and paving', texture: 2 }, { name: 'Oak bench slats', texture: 3 },
    { name: 'Opaque reflected glazing', texture: 4 }, { name: 'Korean signs and aquarium interiors', texture: 5 },
    ...[['Ivory frames', P.ivory], ['Teal enamel', P.teal], ['Navy recesses', P.navy], ['Ventilation metal', P.steel], ['Brass fittings', P.brass], ['Sage planting', P.sage], ['Terracotta pots', P.clay], ['Mint trim', P.mint], ['Sand stone', P.sand]].map(([name, c]) => ({ name, color: factor(c) })),
  ];

  // Original raised square forecourt. The complete pad determines the exact catalog footprint.
  box(STONE, 0, .05, 0, row.w, .1, row.d, { uv: 1.4, res: 1 });
  box(MINT, 0, .12, 0, 5.02, .04, 4.72);
  box(STONE, 0, .165, 0, 4.78, .05, 4.48, { uv: 1.4 });
  for (const x of [-1.75, -.88, 0, .88, 1.75]) box(SAND, x, .192, 1.98, .018, .004, .40);
  box(IVORY, -.47, .31, -.59, 3.68, .24, 2.56);
  box(WALL, -.47, 1.845, -.59, 3.58, 2.95, 2.46, { uv: 1.6, res: .85 });

  // Twelve spans reproduce the original asymmetric wave; front and rear fascia follow every span.
  for (let i = 0; i < 12; i++) {
    const x0 = -2.26 + 3.58 * i / 12, x1 = -2.26 + 3.58 * (i + 1) / 12;
    const y0 = WAVE[i], y1 = WAVE[i + 1];
    const face = (z, reverse, material, lower0, lower1, upper0, upper1) => {
      const f = [[x0, lower0, z], [x1, lower1, z], [x1, upper1, z], [x0, upper0, z]];
      surface(material, [reverse ? f.reverse() : f], 1.25);
    };
    face(.64, false, WALL, 3.30, 3.30, y0 - .09, y1 - .09);
    face(-1.82, true, WALL, 3.30, 3.30, y0 - .09, y1 - .09);
    face(.76, false, IVORY, y0 - .11, y1 - .11, y0, y1);
    face(-1.94, true, IVORY, y0 - .11, y1 - .11, y0, y1);
    for (let k = 0; k < 5; k++) {
      const z0 = -1.94 + 2.7 * k / 5, z1 = -1.94 + 2.7 * (k + 1) / 5;
      surface(ROOF, [[[x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0]]], 1.4);
      surface(IVORY, [[[x0, y0 - .11, z0], [x1, y1 - .11, z0], [x1, y1 - .11, z1], [x0, y0 - .11, z1]]]);
    }
  }
  for (const [x, y] of [[-2.26, WAVE[0]], [1.32, WAVE[12]]]) {
    box(WALL, x, (3.30 + y - .11) / 2, -.59, .025, y - .11 - 3.30, 2.46, { uv: 1.6 });
    box(IVORY, x, y - .075, -.59, .06, .15, 2.70);
  }
  for (const x of [-2.18, -.48, 1.22]) box(IVORY, x, 1.78, .694, .085, 2.83, .108);

  roundedBox(IVORY, -.47, 2.99, .765, 3.23, .64, .14, .055, soft);
  atlas(ART, -.47, 2.99, .839, 3.15, .59, [0, 0, 512, 104]);
  fishRelief(BRASS, -1.08, 3.62, .641, .59, .25);
  cylinder(NAVY, -.91, 3.64, .676, .018, .016, { axis: 'z', seg: 6, res: 1 });
  for (const [x, y, r] of [[-.65, 3.70, .037], [-.53, 3.78, .025]]) cylinder(MINT, x, y, .663, r, .035, { axis: 'z', seg: 8, res: 1 });

  // Framed opaque display windows: their glass recipe is baked into the drawn aquarium rooms.
  function window(x, y, z, w, h, facing = '+z', display = true) {
    const sx = facing === '+x' || facing === '-x';
    const sign = facing[0] === '-' ? -1 : 1;
    box(NAVY, x, y, z, sx ? .07 : w + .17, h + .17, sx ? w + .17 : .07);
    if (display) atlas(ART, x + (sx ? sign * .039 : 0), y, z + (sx ? 0 : sign * .039), w, h, [0, 112, 256, 256], facing);
    else decal(GLASS, x + (sx ? sign * .039 : 0), y, z + (sx ? 0 : sign * .039), w, h, facing);
    for (const a of [-1, 1]) {
      box(IVORY, x + (sx ? 0 : a * (w + .075) / 2), y, z + (sx ? a * (w + .075) / 2 : 0), sx ? .11 : .075, h + .15, sx ? .075 : .11);
      box(IVORY, x, y + a * (h + .075) / 2, z, sx ? .11 : w + .15, .075, sx ? w + .15 : .11);
    }
    box(STONE, x + (sx ? sign * .04 : 0), y - h / 2 - .11, z + (sx ? 0 : sign * .04), sx ? .24 : w + .30, .13, sx ? w + .30 : .24);
  }
  window(-1.36, 1.76, .72, 1.38, 1.65);
  window(-2.30, 1.76, -.57, 1.93, 1.44, '-x');
  box(IVORY, -2.365, 1.76, -.57, .045, 1.44, .055);
  window(1.36, 1.69, .12, .80, 1.52, '+x');
  for (const x of [-1.48, -.22, .92]) {
    window(x, 2.62, -1.86, .72, .69, '-z', false);
    box(IVORY, x, 2.62, -1.927, .045, .69, .035);
  }

  // A shallow, connected glazed entrance extends across the original forecourt to the catalog entrance.
  const entryX = row.entrance.x, front = row.entrance.z;
  box(STONE, entryX, .255, 1.56, 1.30, .13, 1.78);
  box(STONE, entryX, .218, front - .11, 1.47, .056, .22);
  box(IVORY, entryX, 2.36, 1.55, 1.33, .12, 1.78);
  for (const s of [-1, 1]) {
    box(IVORY, s * .61, 1.31, 1.54, .085, 2.0, 1.74);
    decal(GLASS, s * .657, 1.40, 1.48, 1.39, 1.59, s > 0 ? '+x' : '-x');
    atlas(ART, s * .659, 1.70, 1.48, 1.39, .96, [264, 112, 248, 144], s > 0 ? '+x' : '-x');
    box(TEAL, s * .657, .52, 1.48, .018, .34, 1.55);
    box(IVORY, s * .674, 1.38, 1.47, .04, 1.69, .055);
    box(IVORY, s * .674, 1.19, 1.48, .04, .055, 1.39);
  }
  for (const x of [-.58, 0, .58]) box(IVORY, x, 1.32, front - .03, .07, 2.05, .06);
  for (const x of [-.29, .29]) {
    decal(GLASS, x, 1.34, front - .009, .50, 1.91, '+z');
    box(TEAL, x, .48, front - .023, .50, .29, .045);
    box(BRASS, x, 1.19, front - .001, .37, .035, .002);
  }
  box(BRASS, -.085, 1.22, front - .008, .026, .34, .015);
  box(BRASS, .085, 1.22, front - .008, .026, .34, .015);
  box(IVORY, 0, 2.32, front - .029, 1.28, .11, .058);
  atlas(ART, .28, 1.77, front - .006, .38, .152, [392, 384, 120, 48]);
  box(NAVY, 0, .323, front - .22, .82, .007, .27);
  roundedBox(IVORY, 0, 2.49, 1.49, 1.57, .14, 1.91, .05, soft);
  for (let i = 0; i < 7; i++) box(i % 2 ? IVORY : TEAL, -.66 + .22 * i, 2.565, 1.49, .218, .012, 1.84);
  box(TEAL, 0, 2.42, front - .06, 1.55, .13, .11);
  atlas(ART, 0, 2.42, front - .002, .62, .14, [392, 264, 120, 34]);
  for (const x of [-.48, .48]) { box(BRASS, x, 2.323, 2.17, .16, .025, .16); box(SAND, x, 2.302, 2.17, .13, .018, .13); }
  atlas(ART, .94, 2.27, .781, .38, .19, [0, 384, 96, 48]);

  // The lighthouse-like aquarium tower keeps the original center, rings, cap and finial height.
  const tx = 1.48, tz = -1.02;
  cylinder(STONE, tx, .37, tz, .72, .38, { seg: 12, res: 1 });
  cylinder(GLASS, tx, 2.315, tz, .66, 3.65, { seg: 12, res: .85, uv: 1.04 });
  for (const y of [.56, 1.38, 2.31, 3.25, 4.18]) cylinder(IVORY, tx, y, tz, .708, .105, { seg: 12, res: 1 });
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    box(MINT, tx + .642 * Math.cos(a), 2.36, tz + .642 * Math.sin(a), .035, 3.52, .035);
  }
  // Two adjacent facets share each tank scene; the opaque glass stays on the cylinder surface.
  for (const y of [2.78, 3.71]) for (let i = 0; i < 2; i++) {
    const a = (45 + i * 30) * Math.PI / 180, radius = .66 * Math.cos(Math.PI / 12) + .003;
    const pane = atlas(ART, 0, 0, 0, .339, .75, [128 * i, 112, 128, 256]);
    transform(pane, { rotY: 45 - i * 30, move: [tx + radius * Math.cos(a), y, tz + radius * Math.sin(a)] });
  }
  cylinder(IVORY, tx, 4.30, tz, .76, .14, { seg: 12, res: 1 });
  cone(ROOF, tx, 4.37, tz, .70, .75);
  cone(BRASS, tx, 5.12, tz, .059, row.h - 5.12, 8);
  cylinder(BRASS, tx, 5.10, tz, .09, .04, { seg: 8, res: 1 });

  // Retain the small right-hand water feature, with a fish sculpture fixed to its plinth.
  box(IVORY, 1.66, .29, 1.08, 1.07, .20, 1.55);
  box(TEAL, 1.66, .396, 1.08, .86, .012, 1.34);
  for (const x of [1.15, 2.17]) box(STONE, x, .405, 1.08, .07, .13, 1.55);
  for (const z of [.34, 1.82]) box(STONE, 1.66, .405, z, 1.07, .13, .07);
  cylinder(STONE, 1.66, .53, 1.08, .15, .27, { seg: 8, res: 1 });
  box(BRASS, 1.66, .77, 1.08, .035, .24, .035);
  const sculpture = cylinder(TEAL, 1.66, 1.0, 1.08, .13, .39, { axis: 'x', seg: 8, res: 1 });
  transform(sculpture, { rotZ: -18, about: [1.66, 1.0, 1.08] });
  surface(TEAL, [[[1.84, 1.02, 1.08], [2.01, 1.19, 1.08], [2.01, .88, 1.08]], [[2.01, .88, 1.081], [2.01, 1.19, 1.081], [1.84, 1.02, 1.081]], [[1.60, 1.09, 1.08], [1.74, 1.24, 1.08], [1.76, 1.05, 1.08]], [[1.76, 1.05, 1.081], [1.74, 1.24, 1.081], [1.60, 1.09, 1.081]]]);
  for (const z of [1.116, 1.044]) cylinder(NAVY, 1.49, 1.07, z, .022, .012, { axis: 'z', seg: 6, res: 1 });

  // Freestanding visitor information and oak waiting bench stay on the raised pavement.
  for (const x of [-1.91, -1.07]) for (const z of [1.16, 1.42]) box(NAVY, x, .34, z, .065, .30, .065);
  for (const z of [1.13, 1.25, 1.37, 1.49]) box(WOOD, -1.49, .52, z, 1.13, .075, .09, { uv: .8 });
  for (const x of [-1.91, -1.07]) box(NAVY, x, .73, 1.12, .055, .46, .055);
  for (const y of [.72, .88]) box(WOOD, -1.49, y, 1.10, 1.13, .12, .055, { uv: .8 });
  for (const x of [-1.96, -1.52]) for (const z of [1.80, 2.10]) box(WOOD, x, .45, z, .045, .52, .045, { uv: .8 });
  roundedBox(WOOD, -1.74, .74, 1.96, .61, .69, .09, .022, soft);
  atlas(ART, -1.74, .74, 2.008, .53, .59, [264, 264, 120, 112]);

  function planter(x, z, large = false) {
    const r = large ? .23 : .16, y = large ? .39 : .34;
    cylinder(CLAY, x, y, z, r, large ? .40 : .29, { seg: 8, res: 1 });
    cylinder(SAND, x, y + (large ? .19 : .14), z, r + .022, .055, { seg: 8, res: 1 });
    cylinder(NAVY, x, y + (large ? .22 : .17), z, r - .018, .018, { seg: 8, res: 1 });
    for (let i = 0; i < 6; i++) {
      const height = (large ? .47 : .34) * (i % 2 ? .86 : 1), span = large ? .105 : .078;
      const verts = [[0, 0, 0], [-span, height * .56, .095], [0, height, .17], [span, height * .56, .095], [0, height * .57, .13]];
      const faces = [];
      for (let k = 0; k < 4; k++) {
        const f = [verts[k], verts[(k + 1) % 4], verts[4]];
        faces.push(f, [...f].reverse());
      }
      const leaf = surface(i % 2 ? SAGE : TEAL, faces);
      transform(leaf, { rotY: i * 60, move: [x, y + (large ? .21 : .16), z] });
    }
  }
  planter(-2.14, 1.97); planter(.92, 1.94); planter(2.25, -.03, true);
  for (const [z, mat] of [[-.90, TEAL], [-.39, MINT]]) {
    roundedBox(mat, -2.43, .47, z, .30, .55, .32, .035, soft);
    box(NAVY, -2.585, .60, z, .020, .065, .16);
    box(IVORY, -2.43, .76, z, .32, .045, .34);
  }
  roundedBox(IVORY, 1.39, 2.77, .12, .10, .53, .70, .023, soft);
  atlas(ART, 1.445, 2.77, .12, .62, .465, [104, 384, 160, 120], '+x');

  // Working rear: access door, supported AC condenser, downpipe, and roof exhaust.
  box(TEAL, -1.48, 1.13, -1.887, .72, 1.47, .07);
  for (const x of [-1.88, -1.08]) box(IVORY, x, 1.13, -1.934, .065, 1.58, .08);
  box(IVORY, -1.48, 1.91, -1.934, .86, .065, .08);
  box(STEEL, -1.25, 1.08, -1.944, .026, .17, .025);
  atlas(ART, -1.48, 1.55, -1.929, .42, .24, [272, 384, 112, 64], '-z');
  box(STONE, -1.48, .27, -2.05, .94, .15, .37);
  for (const x of [-.42, .28]) { box(STEEL, x, .68, -2.01, .05, .08, .48); box(STEEL, x, .82, -1.88, .05, .37, .05); }
  roundedBox(IVORY, -.07, 1.02, -2.08, .97, .59, .35, .045, soft);
  cylinder(NAVY, -.23, 1.03, -2.264, .224, .025, { axis: 'z', seg: 12, res: 1 });
  for (let i = 0; i < 6; i++) {
    const p = box(STEEL, -.23, 1.03, -2.282, .036, .396, .018);
    transform(p, { rotZ: i * 30, about: [-.23, 1.03, -2.282] });
  }
  cylinder(STEEL, -.23, 1.03, -2.299, .062, .022, { axis: 'z', seg: 8, res: 1 });
  for (let i = 0; i < 6; i++) box(STEEL, .25, .84 + .068 * i, -2.265, .19, .018, .017);
  box(IVORY, -.64, .70, -1.95, .048, .69, .048);
  box(IVORY, -.59, 1.04, -1.95, .14, .048, .048);
  cylinder(TEAL, -2.34, 1.91, -1.78, .043, 3.18, { seg: 8, res: 1.2 });
  for (const y of [.51, 1.83, 3.22]) box(STEEL, -2.34, y, -1.78, .115, .045, .115);
  box(TEAL, -2.30, 3.48, -1.78, .16, .065, .07);
  cylinder(STEEL, .48, 3.70, -1.14, .12, .50, { seg: 8, res: 1 });
  cylinder(NAVY, .48, 3.975, -1.14, .17, .06, { seg: 8, res: 1 });
  cone(STEEL, .48, 4.005, -1.14, .22, .10, 8);

  return {
    materials,
    textures: [await plasterTexture(P.navy, { size: 256 }), await roofTexture(P.sky, { size: 256, rows: 6 }), await concreteTexture(P.cream, { size: 256, joint: .5 }), await woodTexture('oak', { size: 128, marks: false }), glass, await makeAtlas(glass)],
    bake: { rays: 48, far: .85, strength: .43 },
  };
}
