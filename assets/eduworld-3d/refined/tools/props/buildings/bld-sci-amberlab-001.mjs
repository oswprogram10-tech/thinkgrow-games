// The original amber laboratory: cream, two-tier hall, low clay hip roof,
// a monumental amber specimen, a separate mineral column and a crystal bed.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture,
  concreteTexture, glassTexture, drawing,
} from '../../style.mjs';

const rgb = (c) => `rgb(${c.join(',')})`;
// GLTF factors are linear; the style palette is sRGB, like the recipe textures.
const color = (c) => [...c.map((v) => {
  const s = v / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];

// A single opaque atlas holds the large Korean sign and the smaller display art.
// Reflected glass comes from the shared glass recipe, including its curtain edges.
async function signAtlas(glass) {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, rgb(v)]));
  const glassImage = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${c.ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="3" y="3" width="506" height="140" rx="12" fill="${c.navy}"/>
      <rect x="10" y="10" width="492" height="126" rx="8" fill="none" stroke="${c.brass}" stroke-width="3"/>
      <text x="256" y="57" font-size="41" fill="${c.ivory}">고생물 화석 발굴</text>
      <text x="256" y="111" font-size="41" fill="${c.ivory}">&amp; 호박 보석 연구소</text>
    </g>
    <g transform="translate(0,154)">
      <image href="${glassImage}" width="256" height="180"/>
      <rect x="17" y="30" width="222" height="129" rx="4" fill="${c.navy}"/>
      <path d="M20 157H236M20 100H236" stroke="${c.sand}" stroke-width="9"/>
      <rect x="32" y="43" width="90" height="49" rx="4" fill="${c.sand}"/>
      <path d="M51 81C38 67 48 48 67 48C94 48 102 78 80 86C65 91 52 78 60 66C65 59 79 60 81 69C83 76 73 79 70 73" fill="none" stroke="${c.ivory}" stroke-width="7" stroke-linecap="round"/>
      <path d="M143 85L215 47M153 64L165 83M168 56L181 75M184 48L195 66" stroke="${c.ivory}" stroke-width="7" stroke-linecap="round"/>
      <path d="M36 138L55 114L76 125L64 147ZM93 144L107 112L126 119L137 146Z" fill="${c.sand}"/>
      <rect x="158" y="116" width="58" height="29" rx="3" fill="${c.cream}"/>
      <path d="M169 123H204M169 131H195M169 139H201" stroke="${c.warmGrey}" stroke-width="3"/>
      <path d="M22 10L91 10L220 180H151Z" fill="${c.white}" opacity=".15"/>
      <text x="128" y="23" font-family="WenQuanYi Zen Hei" font-size="18" text-anchor="middle" fill="${c.navy}">화석 표본실</text>
    </g>
    <g transform="translate(256,154)">
      <image href="${glassImage}" width="256" height="180"/>
      <rect x="18" y="31" width="220" height="129" rx="4" fill="${c.navy}"/>
      <path d="M20 158H236M20 101H236" stroke="${c.sand}" stroke-width="9"/>
      <path d="M45 89L35 61L54 41L77 50L86 76L65 92Z" fill="${c.brass}"/>
      <path d="M54 42L53 70L78 50M53 70L65 91M53 70L36 62" fill="none" stroke="${c.butter}" stroke-width="3"/>
      <path d="M112 89L104 64L123 43L145 60L139 88Z" fill="${c.peach}"/>
      <path d="M177 83V61H191V77L207 87H164Z" fill="${c.steel}"/>
      <path d="M175 60L190 44L201 53L188 66" fill="none" stroke="${c.ivory}" stroke-width="10"/>
      <path d="M42 140H112M53 140V116H71V140M83 140V111H101V140" fill="none" stroke="${c.butter}" stroke-width="8"/>
      <rect x="144" y="114" width="70" height="32" rx="3" fill="${c.cream}"/>
      <path d="M154 124H205M154 135H194" stroke="${c.warmGrey}" stroke-width="3"/>
      <path d="M27 10H83L212 180H156Z" fill="${c.white}" opacity=".15"/>
      <text x="128" y="23" font-family="WenQuanYi Zen Hei" font-size="18" text-anchor="middle" fill="${c.navy}">호박 관찰실</text>
    </g>
    <g transform="translate(0,346)">
      <rect width="120" height="120" fill="${c.teal}"/>
      <circle cx="60" cy="60" r="53" fill="none" stroke="${c.butter}" stroke-width="5"/>
      <ellipse cx="60" cy="67" rx="8" ry="20" fill="${c.navy}"/>
      <circle cx="60" cy="40" r="8" fill="${c.navy}"/>
      <path d="M53 57Q17 21 20 57Q24 78 51 68M67 57Q103 21 100 57Q96 78 69 68" fill="${c.cream}"/>
      <path d="M54 80L41 93M66 80L79 93M55 36L45 24M65 36L75 24" fill="none" stroke="${c.navy}" stroke-width="4"/>
    </g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="128" y="346" width="128" height="48" rx="6" fill="${c.navy}"/>
      <text x="192" y="381" font-size="34" fill="${c.ivory}">12-3</text>
      <rect x="128" y="402" width="128" height="44" rx="5" fill="${c.teal}"/>
      <text x="192" y="433" font-size="27" fill="${c.ivory}">관람 중</text>
      <text x="192" y="471" font-size="20" fill="${c.navy}">10:00–18:00</text>
      <rect x="268" y="346" width="236" height="150" rx="7" fill="${c.cream}" stroke="${c.brass}" stroke-width="3"/>
      <text x="386" y="380" font-size="27" fill="${c.navy}">발굴 체험</text>
      <path d="M292 427L313 400L343 415L324 442Z" fill="${c.sand}"/>
      <path d="M301 427Q301 408 318 410Q335 412 324 425Q313 435 311 422" fill="none" stroke="${c.ivory}" stroke-width="5"/>
      <path d="M359 438L381 404M378 405L394 413M380 405L376 395" stroke="${c.clay}" stroke-width="7" stroke-linecap="round"/>
      <text x="386" y="477" font-size="23" fill="${c.navy}">호박 · 화석</text>
    </g>
  </svg>`;
  return drawing(svg, 512, 512);
}

// An atlas region on a conventional outward-facing decal.
function art(mat, region, x, y, z, w, h, face = '+z') {
  const p = decal(mat, x, y, z, w, h, face);
  const [u, v, sw, sh] = region;
  p.uvs = [u, v + sh, u + sw, v + sh, u + sw, v, u, v].map((n) => n / 512);
  return p;
}

function roundArt(material, region, x, y, z, radius) {
  const [u, v, w, h] = region, positions = [x, y, z], normals = [0, 0, 1];
  const uvs = [(u + w / 2) / 512, (v + h / 2) / 512], indices = [];
  for (let i = 0; i <= 16; i++) {
    const a = i * Math.PI / 8, c = Math.cos(a), s = Math.sin(a);
    positions.push(x + c * radius, y + s * radius, z);
    normals.push(0, 0, 1);
    uvs.push((u + w / 2 + c * w / 2) / 512, (v + h / 2 - s * h / 2) / 512);
    if (i < 16) indices.push(0, i + 1, i + 2);
  }
  allParts().push({ material, positions, normals, uvs, indices, decal: true,
    box: { min: [x - radius, y - radius, z - .001], max: [x + radius, y + radius, z + .001] } });
}

// A flat-shaded quad, useful for the original hipped roof and mineral facets.
function quad(material, a, b, c, d, uv = 1) {
  const ab = b.map((v, i) => v - a[i]), ac = c.map((v, i) => v - a[i]);
  const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const len = Math.hypot(...cross) || 1, n = cross.map((v) => v / len);
  const ps = [a, b, c, d], positions = ps.flat();
  const min = [0, 1, 2].map((k) => Math.min(...ps.map((p) => p[k])));
  const max = [0, 1, 2].map((k) => Math.max(...ps.map((p) => p[k])));
  allParts().push({ material, positions, normals: [...n, ...n, ...n, ...n],
    uvs: [0, 0, Math.hypot(...ab) / uv, 0, Math.hypot(...ab) / uv, Math.hypot(...c.map((v, k) => v - b[k])) / uv, 0, Math.hypot(...d.map((v, k) => v - a[k])) / uv],
    indices: [0, 1, 2, 0, 2, 3], box: { min, max } });
}

function beam(mat, a, b, width = 0.035, depth = width) {
  const d = b.map((v, k) => v - a[k]), len = Math.hypot(...d);
  return transform(box(mat, 0, 0, 0, width, len, depth), {
    rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    move: a.map((v, k) => (v + b[k]) / 2),
  });
}

function mineral(mats, x, y, z, radius, h, profile = null, sides = 8) {
  const rings = profile || [[0, .42], [.16, .80], [.56, 1], [.80, .76], [1, 0]];
  const at = (r, i) => {
    const angle = i * Math.PI * 2 / sides + Math.PI / sides;
    return [x + Math.cos(angle) * radius * r[1], y + h * r[0], z + Math.sin(angle) * radius * r[1]];
  };
  for (let j = 0; j < rings.length - 1; j++) for (let i = 0; i < sides; i++) {
    quad(mats[(i + j) % mats.length], at(rings[j], i + 1), at(rings[j], i), at(rings[j + 1], i), at(rings[j + 1], i + 1));
  }
}

export default async function make(row) {
  const WALL = 0, BRICK = 1, ROOF = 2, GLASS = 3, PAVE = 4, ART = 5,
    IVORY = 6, NAVY = 7, BRASS = 8, BUTTER = 9, TEAL = 10, STEEL = 11,
    WOOD = 12, SAGE = 13, MINT = 14, CLAY = 15, PEACH = 16, DARK = 17;
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  const textures = [
    await plasterTexture(P.cream, { size: 256 }),
    await brickTexture(P.clay, { rows: 7, mortar: P.sand, size: 256 }),
    await roofTexture(P.clay, { rows: 7, size: 256 }),
    glass,
    await concreteTexture(P.sand, { joint: .5, size: 256 }),
    await signAtlas(glass),
  ];
  const materials = [
    { name: 'Warm cream plaster', texture: 0 }, { name: 'Terracotta brick plinth', texture: 1 },
    { name: 'Muted terracotta roof tiles', texture: 2 }, { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Sandstone paving and sills', texture: 4 }, { name: 'Korean signs and specimen windows', texture: 5 },
    ...[['Ivory trim', P.ivory], ['Blue grey frames', P.navy], ['Honey amber', P.brass],
      ['Amber highlights', P.butter], ['Teal paint', P.teal], ['Metalwork', P.steel],
      ['Oak joinery', WOODS.oak.base], ['Sage foliage', P.sage], ['Mint paint', P.mint],
      ['Clay pottery', P.clay], ['Peach amber', P.peach], ['Charcoal', P.charcoal]].map(([name, c]) => ({ name, color: color(c) })),
  ];
  const soft = { seg: 1, res: 2 };
  const fossil = [0, 154, 256, 180], amber = [256, 154, 256, 180];

  // The full catalog footprint is the original raised stone forecourt.
  box(PAVE, 0, .06, 0, row.w, .12, row.d, { uv: 2, res: .85 });
  for (const x of [-2.58, 2.58]) box(IVORY, x, .14, 0, .14, .04, 4.9);
  box(IVORY, 0, .14, -2.38, 5.16, .04, .14);
  for (const x of [-1.69, 1.69]) box(IVORY, x, .14, 2.38, 1.78, .04, .14);

  // Retain the offset hall and its two cream wall bands beneath a low hip roof.
  box(BRICK, -.55, .33, -.30, 3.68, .42, 3.54, { uv: 1.6 });
  roundedBox(WALL, -.55, 1.73, -.30, 3.60, 2.64, 3.46, .045, { seg: 1, res: .85, uv: 2.1 });
  box(IVORY, -.55, .57, -.30, 3.70, .09, 3.56);
  box(BRASS, -.55, 2.22, -.30, 3.72, .065, 3.58);
  box(IVORY, -.55, 3.025, -.30, 3.84, .11, 3.70);
  box(WOOD, -.55, 3.09, -.30, 3.95, .065, 3.87);

  const eaveY = 3.115, roofY = 3.69;
  const outer = [[-2.525, eaveY, -2.235], [-2.525, eaveY, 1.635], [1.425, eaveY, 1.635], [1.425, eaveY, -2.235]];
  const inner = [[-1.23, roofY, -.92], [-1.23, roofY, .32], [.13, roofY, .32], [.13, roofY, -.92]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    quad(ROOF, outer[i], outer[j], inner[j], inner[i], 1.8);
    beam(CLAY, outer[i], inner[i], .045, .045);
  }
  box(ROOF, -.55, roofY, -.30, 1.36, .045, 1.24, { uv: 1.8 });
  roundedBox(NAVY, -.55, 3.80, -.30, 1.48, .18, 1.35, .045, soft);
  box(BRASS, -.55, 3.905, -.30, 1.30, .045, 1.17);
  mineral([BRASS, BUTTER, BRASS, PEACH], -.55, 3.9275, -.30, .68, row.h - 3.9275);
  cylinder(BRASS, -.55, 4.83, .318, .345, .075, { axis: 'z', seg: 12, res: 1 });
  roundArt(ART, [0, 346, 120, 120], -.55, 4.83, .357, .32);

  // Long Korean name, with the museum's subject visible at the street scale.
  roundedBox(WOOD, -.55, 2.67, 1.49, 3.50, .70, .115, .04, soft);
  art(ART, [0, 0, 512, 148], -.55, 2.68, 1.55, 3.39, .63);
  for (const x of [-1.91, .81]) {
    beam(NAVY, [x, 3.01, 1.45], [x, 3.01, 1.66], .035);
    box(NAVY, x, 2.97, 1.66, .21, .075, .12);
    box(BUTTER, x, 2.928, 1.66, .15, .012, .08);
  }

  // Windows: heavy joinery, opaque reflected exhibits, mullions, deep stone sills.
  function window(face, at, y, w, h, region = null) {
    const front = face === '+z' || face === '-z';
    const s = face === '+z' || face === '+x' ? 1 : -1;
    const wall = front ? (s > 0 ? 1.43 : -2.03) : (s > 0 ? 1.25 : -2.35);
    const xyz = (normal, up = y, along = at) => front ? [along, up, normal] : [normal, up, along];
    const shape = (mat, n, up, along, a, b, depth) => box(mat, ...xyz(n, up, along), ...(front ? [a, b, depth] : [depth, b, a]));
    shape(WOOD, wall + s * .035, y, at, w + .15, h + .15, .12);
    const [x, yy, z] = xyz(wall + s * .099);
    if (region) art(ART, region, x, yy, z, w, h, face);
    else decal(GLASS, x, yy, z, w, h, face);
    shape(IVORY, wall + s * .109, y, at, .045, h, .025);
    shape(IVORY, wall + s * .109, y + h * .30, at, w, .043, .025);
    shape(PAVE, wall + s * .075, y - h / 2 - .08, at, w + .27, .10, .28);
    shape(IVORY, wall + s * .04, y + h / 2 + .1, at, w + .23, .065, .17);
  }
  window('+z', -1.49, 1.37, 1.25, 1.25, fossil);
  window('+z', .99, 1.38, .38, 1.23, amber);
  window('+x', -.50, 1.42, 1.28, 1.32, amber);
  window('+x', -1.56, 2.57, .61, .53);
  window('-x', -.95, 1.50, 1.12, 1.33, fossil);
  window('-x', .66, 1.50, 1.12, 1.33);
  window('-z', -1.42, 1.66, 1.05, 1.25, fossil);
  window('-z', .18, 1.73, .99, 1.13);

  // A glazed vestibule meets the specified (0, +2.45) entrance, facing +z.
  box(PAVE, 0, .18, 2.10, 1.42, .12, .70);
  box(IVORY, 0, .265, 2.10, 1.25, .05, .70);
  for (const x of [-.61, .61]) {
    box(NAVY, x, 1.25, 1.96, .085, 2.02, .88);
    decal(GLASS, x + Math.sign(x) * .046, 1.28, 1.96, .73, 1.75, x > 0 ? '+x' : '-x');
    box(IVORY, x + Math.sign(x) * .047, 1.32, 1.96, .025, .045, .75);
    box(IVORY, x + Math.sign(x) * .047, 1.28, 1.96, .025, 1.75, .035);
  }
  box(NAVY, 0, 1.25, 2.402, 1.21, 2.02, .066);
  decal(GLASS, 0, 1.28, 2.438, 1.07, 1.83, '+z');
  box(IVORY, 0, .38, 2.435, 1.10, .16, .025);
  box(IVORY, 0, 1.87, 2.435, 1.10, .045, .025);
  cylinder(BRASS, .36, 1.22, 2.427, .018, .33, { seg: 8, res: 1 });
  for (const y of [1.09, 1.35]) box(BRASS, .36, y, 2.416, .04, .025, .055);
  box(STEEL, 0, 1.09, 2.432, .65, .038, .026);
  for (const x of [-.29, .29]) box(NAVY, x, 1.09, 2.414, .045, .07, .045);
  art(ART, [128, 402, 128, 44], -.055, 1.62, 2.449, .51, .175);
  roundedBox(TEAL, 0, 2.34, 1.96, 1.49, .135, .98, .04, soft);
  for (let i = 0; i < 9; i++) box(i % 2 ? IVORY : TEAL, -.66 + i * .165, 2.27, 2.43, .165, .115, .035);
  for (const x of [-.60, .60]) beam(BRASS, [x, 2.31, 1.53], [x, 2.10, 1.83], .035);
  art(ART, [128, 346, 128, 48], -.83, 2.08, 1.56, .35, .13);
  box(NAVY, -.68, 2.07, 2.31, .14, .26, .13);
  roundedBox(BUTTER, -.68, 2.07, 2.388, .10, .17, .10, .025, soft);
  box(NAVY, -.68, 2.185, 2.378, .18, .045, .14);

  // The original freestanding striped mineral column on the right.
  const px = 1.96, pz = -.88;
  box(PAVE, px, .23, pz, .85, .22, .85);
  box(NAVY, px, .38, pz, .77, .13, .77);
  cylinder(BRASS, px, 1.53, pz, .255, 2.18, { seg: 8, res: 3 });
  for (const dx of [-.26, .26]) for (const dz of [-.26, .26]) box(BUTTER, px + dx, 1.53, pz + dz, .12, 2.18, .12);
  box(BRASS, px, 1.00, pz, .69, .055, .69);
  box(BRASS, px, 2.06, pz, .69, .055, .69);
  box(NAVY, px, 2.70, pz, .84, .16, .84);
  box(PAVE, px, 2.80, pz, .91, .05, .91);

  // Three warm mineral crystals, still in the same front-right rock bed.
  cylinder(PAVE, 1.94, .29, 1.53, .50, .34, { seg: 7, res: 1 });
  cylinder(BRASS, 1.94, .475, 1.53, .42, .03, { seg: 7, res: 1 });
  const crystal = [[0, .87], [.68, .87], [1, 0]];
  mineral([BRASS, BUTTER, PEACH], 1.74, .49, 1.47, .13, .67, crystal, 6);
  mineral([BUTTER, BRASS], 1.98, .49, 1.57, .145, .85, crystal, 6);
  mineral([CLAY, BRASS, PEACH], 2.17, .49, 1.43, .12, .61, crystal, 6);
  // A field brush and chisel rest on the specimen bed instead of in mid-air.
  beam(WOOD, [1.67, .5035, 1.76], [1.83, .5035, 1.67], .027);
  beam(IVORY, [1.64, .5175, 1.78], [1.69, .5175, 1.75], .055);
  beam(STEEL, [2.10, .5025, 1.79], [2.26, .5025, 1.69], .025);
  box(WOOD, 1.94, .48, 2.00, .57, .22, .065);
  art(ART, [268, 449, 236, 47], 1.94, .48, 2.036, .53, .13);

  // A compact oak waiting bench occupies the left part of the forecourt.
  for (const x of [-1.95, -1.02]) for (const z of [1.99, 2.22]) box(NAVY, x, .32, z, .055, .40, .055);
  for (let i = 0; i < 3; i++) roundedBox(WOOD, -1.485, .545, 2.005 + i * .11, 1.15, .065, .095, .018, soft);
  for (const x of [-1.95, -1.02]) box(NAVY, x, .69, 1.98, .045, .44, .045);
  for (const y of [.72, .87]) box(WOOD, -1.485, y, 1.98, 1.15, .11, .045);

  function plant(x, z, potMat = CLAY) {
    cylinder(potMat, x, .255, z, .16, .27, { seg: 8, res: 1 });
    cylinder(WOOD, x, .395, z, .14, .018, { seg: 8, res: 1 });
    beam(SAGE, [x, .40, z], [x, .86, z], .028);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .77, y = .49 + i * .065;
      const p = roundedBox(i % 2 ? SAGE : MINT, 0, 0, 0, .20, .065, .10, .027, soft);
      transform(p, { rotY: -a * 180 / Math.PI, rotZ: i % 2 ? 22 : -22, move: [x + Math.cos(a) * .095, y, z + Math.sin(a) * .095] });
    }
  }
  plant(-2.30, 1.91);
  plant(1.13, 2.16, TEAL);

  // Street-facing workshop notice, attached to the original side wall.
  box(WOOD, -2.405, .92, -.28, .055, .64, .68);
  art(ART, [268, 346, 236, 150], -2.436, .92, -.28, .61, .51, '-x');
  box(WOOD, 1.285, 2.63, .57, .08, .51, .96);
  art(ART, [268, 346, 236, 150], 1.329, 2.63, .57, .88, .43, '+x');

  // Practical Korean neighbourhood equipment on the rear and the roof.
  for (const x of [-2.415, 1.315]) {
    cylinder(STEEL, x, 1.58, -2.11, .035, 2.79, { seg: 8, res: 3 });
    box(STEEL, x, 2.97, -2.05, .075, .08, .20);
    for (const y of [.68, 2.40]) box(NAVY, x, y, -2.09, .105, .035, .10);
    box(STEEL, x, .19, -2.17, .075, .075, .20);
  }
  for (const z of [-2.24, 1.64]) cylinder(WOOD, -.55, 3.09, z, .045, 3.93, { axis: 'x', seg: 8, res: 4 });
  box(STEEL, .51, .86, -2.18, .83, .55, .29);
  box(IVORY, .51, 1.145, -2.18, .88, .035, .34);
  for (const x of [.19, .83]) {
    box(NAVY, x, .545, -2.16, .045, .12, .35);
    box(NAVY, x, .67, -2.035, .045, .28, .045);
  }
  cylinder(NAVY, .66, .87, -2.339, .19, .02, { axis: 'z', seg: 12, res: 1 });
  cylinder(STEEL, .66, .87, -2.353, .05, .015, { axis: 'z', seg: 8, res: 1 });
  for (let i = 0; i < 6; i++) transform(box(STEEL, .66, .87, -2.365, .018, .33, .012), { rotZ: i * 30, about: [.66, .87, -2.365] });
  for (let i = 0; i < 4; i++) box(NAVY, .24, .72 + i * .09, -2.335, .17, .022, .022);
  beam(STEEL, [.08, .85, -2.18], [-.06, .85, -2.18], .045);
  beam(STEEL, [-.06, .85, -2.18], [-.06, .27, -2.18], .045);

  // Two recycling bins sit on the paving, below the back windows.
  for (let i = 0; i < 2; i++) {
    const x = -.90 + i * .43;
    roundedBox(i ? MINT : TEAL, x, .385, -2.24, .34, .53, .29, .025, soft);
    box(NAVY, x, .66, -2.24, .36, .055, .31);
    box(IVORY, x, .70, -2.24, .12, .035, .055);
    box(IVORY, x, .43, -2.393, .15, .11, .008);
  }
  // A capped extraction flue and a small rooftop water tank, fixed into the roof.
  cylinder(STEEL, -1.55, 3.54, -1.10, .11, .53, { seg: 8, res: 1 });
  cylinder(NAVY, -1.55, 3.82, -1.10, .18, .07, { seg: 8, res: 1 });
  for (const x of [.04, .47]) box(NAVY, x, 3.47, -1.19, .065, .34, .43);
  cylinder(STEEL, .255, 3.73, -1.19, .285, .48, { seg: 10, res: 1 });
  for (const y of [3.52, 3.94]) cylinder(IVORY, .255, y, -1.19, .30, .035, { seg: 10, res: 1 });
  cylinder(NAVY, .255, 3.99, -1.19, .13, .06, { seg: 8, res: 1 });

  return { materials, textures, bake: { rays: 48, far: .95, strength: .43 } };
}
