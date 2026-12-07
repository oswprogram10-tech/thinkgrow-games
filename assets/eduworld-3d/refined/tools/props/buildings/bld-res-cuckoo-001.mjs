// Retain the original offset timber house, clay gable, blue rooftop cuckoo,
// central clock and oversized brass pendulums on the right-hand stone terrace.
import { allParts, box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, woodTexture, roofTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

const M = { wall: 0, wood: 1, roof: 2, glass: 3, stone: 4, print: 5,
  ivory: 6, sage: 7, teal: 8, brass: 9, navy: 10, clay: 11, dark: 12,
  steel: 13, butter: 14, blush: 15, sky: 16, mint: 17, grey: 18 };
const SOFT = { seg: 1, res: 10 }, TUBE = { seg: 8, res: 10 };
const A = { sign: [0, 0, 512, 112], workshop: [0, 128, 176, 208], room: [184, 128, 144, 176],
  clock: [352, 128, 152, 152], number: [352, 292, 152, 48], open: [352, 352, 152, 40],
  service: [0, 352, 176, 108], mail: [184, 320, 144, 40], recycle: [184, 376, 64, 64] };
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const rgba = c => [...c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];

async function artwork(glass) {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
  const ticks = Array.from({ length: 60 }, (_, i) => {
    const a = i * Math.PI / 30, r = i % 5 ? 64 : 59;
    return `<path d="M${76 + Math.sin(a) * r} ${76 - Math.cos(a) * r}L${76 + Math.sin(a) * 69} ${76 - Math.cos(a) * 69}" stroke="${c.navy}" stroke-width="${i % 5 ? 1.2 : 3}"/>`;
  }).join('');
  const nums = [12, 3, 6, 9].map(n => {
    const a = n * Math.PI / 6;
    return `<text x="${76 + Math.sin(a) * 47}" y="${82 - Math.cos(a) * 47}" font-size="20" fill="${c.navy}">${n}</text>`;
  }).join('');
  const clocks = [[28, 45, c.clay], [88, 39, c.teal], [144, 53, c.navy]].map(([x, y, color]) => `
    <path d="M${x - 19} ${y}L${x} ${y - 17}L${x + 19} ${y}V${y + 49}H${x - 19}Z" fill="${color}"/>
    <circle cx="${x}" cy="${y + 17}" r="13" fill="${c.ivory}"/>
    <path d="M${x} ${y + 17}V${y + 8}M${x} ${y + 17}L${x + 8} ${y + 20}M${x} ${y + 32}V${y + 43}" stroke="${c.brass}" stroke-width="3"/>
    <circle cx="${x}" cy="${y + 45}" r="5" fill="${c.brass}"/>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="512" height="512">
    <rect width="512" height="512" fill="${c.ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="2" y="2" width="508" height="108" rx="12" fill="${c.teal}"/>
      <rect x="9" y="9" width="494" height="94" rx="8" fill="none" stroke="${c.butter}" stroke-width="3"/>
      <text x="256" y="39" font-size="31" letter-spacing="5" fill="${c.ivory}">시계장인의</text>
      <text x="256" y="87" font-size="45" letter-spacing="2" fill="${c.ivory}">뻐꾸기 하우스</text>
      <circle cx="40" cy="55" r="19" fill="${c.ivory}"/><path d="M40 55V42M40 55L50 60" stroke="${c.brass}" stroke-width="4"/>
      <circle cx="472" cy="55" r="19" fill="${c.ivory}"/><path d="M472 55V42M472 55L482 60" stroke="${c.brass}" stroke-width="4"/>
      <g transform="translate(0 128)">
        <rect width="176" height="208" fill="${c.sand}"/>
        <rect x="7" y="9" width="162" height="153" fill="${c.cream}"/>
        <path d="M9 108H167M9 165H167" stroke="${c.warmGrey}" stroke-width="7"/>
        ${clocks}
        <g fill="${c.brass}"><circle cx="30" cy="144" r="14"/><circle cx="78" cy="145" r="11"/><circle cx="133" cy="141" r="16"/></g>
        <g fill="${c.ivory}"><circle cx="30" cy="144" r="10"/><circle cx="78" cy="145" r="7"/><circle cx="133" cy="141" r="12"/></g>
        <path d="M16 183H160M25 183V208M149 183V208" stroke="${c.clay}" stroke-width="9"/>
        <rect x="80" y="171" width="32" height="9" rx="3" fill="${c.navy}"/>
        <image xlink:href="data:${glass.mime};base64,${glass.data.toString('base64')}" width="176" height="208" opacity=".20"/>
        <path d="M-4 168L135 8M61 211L180 74" stroke="${c.white}" stroke-width="8" opacity=".22"/>
      </g>
      <g transform="translate(184 128)">
        <rect width="144" height="176" fill="${c.sky}"/>
        <rect x="11" y="8" width="122" height="160" fill="${c.cream}"/>
        <rect x="17" y="93" width="110" height="53" rx="8" fill="${c.sage}"/>
        <rect x="25" y="100" width="39" height="26" rx="5" fill="${c.ivory}"/>
        <rect x="82" y="99" width="37" height="29" rx="5" fill="${c.peach}"/>
        <path d="M36 93V56M16 56H56L48 37H25Z" stroke="${c.brass}" stroke-width="5" fill="${c.butter}"/>
        <rect x="73" y="32" width="42" height="31" fill="${c.warmGrey}"/>
        <path d="M79 54L89 42L98 50L105 41" fill="none" stroke="${c.ivory}" stroke-width="3"/>
        <path d="M0 0H17L24 131L7 176H0M144 0H127L120 131L137 176H144" fill="${c.ivory}"/>
        <image xlink:href="data:${glass.mime};base64,${glass.data.toString('base64')}" width="144" height="176" opacity=".25"/>
        <path d="M0 148L122 6" stroke="${c.white}" stroke-width="9" opacity=".24"/>
      </g>
      <g transform="translate(352 128)">
        <circle cx="76" cy="76" r="75" fill="${c.ivory}"/>${ticks}${nums}
        <path d="M76 76L53 55M76 76L105 48" stroke="${c.navy}" stroke-width="6" stroke-linecap="round"/>
        <circle cx="76" cy="76" r="6" fill="${c.brass}"/>
        <text x="76" y="107" font-size="10" letter-spacing="2" fill="${c.navy}">뻐꾸기</text>
      </g>
      <rect x="352" y="292" width="152" height="48" rx="5" fill="${c.navy}"/>
      <text x="428" y="327" font-size="34" fill="${c.ivory}">12-3</text>
      <rect x="352" y="352" width="152" height="40" rx="6" fill="${c.teal}"/>
      <text x="428" y="381" font-size="27" fill="${c.ivory}">영업중</text>
      <rect x="2" y="354" width="172" height="104" rx="7" fill="${c.navy}"/>
      <rect x="7" y="359" width="162" height="94" rx="4" fill="none" stroke="${c.brass}" stroke-width="2"/>
      <text x="88" y="389" font-size="26" fill="${c.ivory}">시계 수리</text>
      <text x="88" y="417" font-size="18" fill="${c.butter}">째깍째깍 공방</text>
      <text x="88" y="441" font-size="16" fill="${c.ivory}">10:00 ~ 18:00</text>
      <rect x="184" y="320" width="144" height="40" rx="4" fill="${c.clay}"/>
      <text x="256" y="349" font-size="25" fill="${c.ivory}">우편함</text>
      <rect x="184" y="376" width="64" height="64" fill="${c.teal}"/>
      <path d="M197 402L214 384L231 402M231 402V392M231 402H221M230 411L237 429H216M216 429L222 437M216 429L224 423M207 427H194L202 410M202 410L192 414M202 410L205 420" stroke="${c.ivory}" stroke-width="3" fill="none"/>
    </g>
  </svg>`, 512, 512);
}

function print(rect, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = rect;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + p.uvs[i] * a) / 512;
    p.uvs[i + 1] = (v + p.uvs[i + 1] * b) / 512;
  }
  return p;
}

function mounted(face, x, y, z, make) {
  const start = allParts().length;
  make();
  const rotY = { '+z': 0, '+x': 90, '-z': 180, '-x': -90 }[face];
  for (const part of allParts().slice(start)) transform(part, { rotY, move: [x, y, z] });
}

function window(face, x, y, z, w, h, art = A.room, shutters = false) {
  mounted(face, x, y, z, () => {
    box(M.wood, 0, 0, .022, w + .15, h + .14, .045, { uv: .7 });
    decal(M.glass, 0, 0, .047, w, h, '+z');
    if (art) print(art, 0, 0, .049, w, h);
    for (const sx of [-1, 1]) box(M.ivory, sx * (w / 2 + .005), 0, .067, .055, h + .09, .06);
    for (const sy of [-1, 1]) box(M.ivory, 0, sy * (h / 2 + .005), .067, w + .08, .055, .06);
    box(M.ivory, 0, 0, .082, .043, h, .032);
    box(M.ivory, 0, h * .17, .082, w, .035, .032);
    box(M.stone, 0, -h / 2 - .075, .08, w + .24, .10, .24, { uv: .8 });
    if (shutters) for (const sx of [-1, 1]) {
      box(M.sage, sx * (w / 2 + .16), 0, .055, .19, h + .1, .06);
      for (const yy of [-.30, -.10, .10, .30]) box(M.teal, sx * (w / 2 + .16), yy, .092, .13, .022, .012);
    }
  });
}

// A compact lathe supplies tapered pots, leafy crowns and the pinecone weight.
function lathe(material, x, y, z, profile, seg = 8) {
  const p = { material, positions: [], normals: [], uvs: [], indices: [] };
  const radius = Math.max(...profile.map(q => q[0]));
  for (let j = 0; j < profile.length; j++) {
    const [r, h] = profile[j], lo = profile[Math.max(0, j - 1)], hi = profile[Math.min(profile.length - 1, j + 1)];
    const dr = hi[0] - lo[0], dh = hi[1] - lo[1], len = Math.hypot(dr, dh) || 1;
    for (let s = 0; s <= seg; s++) {
      const a = s / seg * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a);
      p.positions.push(x + r * c, y + h, z + r * sn);
      p.normals.push(dh * c / len, -dr / len, dh * sn / len);
      p.uvs.push(s / seg, h);
    }
  }
  for (let j = 0; j < profile.length - 1; j++) for (let s = 0; s < seg; s++) {
    const k = j * (seg + 1) + s;
    p.indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
  }
  p.box = { min: [x - radius, y + Math.min(...profile.map(q => q[1])), z - radius],
    max: [x + radius, y + Math.max(...profile.map(q => q[1])), z + radius] };
  allParts().push(p);
  return p;
}

function plant(x, z, scale = 1, flowers = false, floor = .22) {
  lathe(M.clay, x, floor, z, [[.11 * scale, 0], [.16 * scale, .25 * scale], [.18 * scale, .26 * scale], [.18 * scale, .30 * scale], [.145 * scale, .30 * scale]]);
  cylinder(M.dark, x, floor + .287 * scale, z, .145 * scale, .012, TUBE);
  for (const [dx, dz, h] of [[-.08, 0, .24], [.075, .025, .32], [0, -.06, .40]]) {
    lathe(M.sage, x + dx * scale, floor + .28 * scale, z + dz * scale,
      [[.012, 0], [.10 * scale, h * .28 * scale], [.115 * scale, h * .65 * scale], [0, h * scale]], 6);
    if (flowers) cylinder(M.blush, x + dx * scale, floor + (.28 + h) * scale, z + dz * scale, .065 * scale, .07 * scale, { seg: 6, res: 10 });
  }
}

function clock(x, y, z, r) {
  cylinder(M.wood, x, y, z, r + .055, .13, { axis: 'z', seg: 24, res: 10 });
  cylinder(M.brass, x, y, z + .067, r + .022, .035, { axis: 'z', seg: 24, res: 10 });
  const p = { material: M.print, positions: [x, y, z + .086], normals: [0, 0, 1],
    uvs: [428 / 512, 204 / 512], indices: [], decal: true,
    box: { min: [x - r, y - r, z + .085], max: [x + r, y + r, z + .087] } };
  for (let i = 0; i <= 32; i++) {
    const a = i / 32 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    p.positions.push(x + r * c, y + r * s, z + .086);
    p.normals.push(0, 0, 1); p.uvs.push((428 + c * 75) / 512, (204 - s * 75) / 512);
    if (i < 32) p.indices.push(0, i + 1, i + 2);
  }
  allParts().push(p);
}

function cuckoo() {
  const x = -.73;
  // Feet and a stout plinth visibly carry the carved blue bird.
  box(M.brass, x, 4.80, -.08, .58, .12, .55);
  for (const sx of [-1, 1]) box(M.brass, x + sx * .18, 4.94, -.03, .08, .20, .10);
  roundedBox(M.sky, x, 5.23, -.12, .74, .61, .78, .13, SOFT);
  roundedBox(M.teal, x, 5.18, .246, .50, .39, .09, .04, SOFT);
  roundedBox(M.sky, x, 5.62, .17, .51, .46, .53, .09, SOFT);
  for (const sx of [-1, 1]) {
    const wing = roundedBox(M.navy, x + sx * .57, 5.27, -.18, .61, .29, .57, .065, SOFT);
    transform(wing, { rotZ: sx * 13, about: [x + sx * .57, 5.27, -.18] });
    for (let i = 0; i < 2; i++) box(M.sky, x + sx * (.51 + i * .16), 5.235, .112, .065, .15, .015);
    cylinder(M.ivory, x + sx * .145, 5.68, .436, .062, .025, { axis: 'z', seg: 10, res: 10 });
    cylinder(M.dark, x + sx * .145, 5.679, .452, .034, .014, { axis: 'z', seg: 8, res: 10 });
  }
  const tail = roundedBox(M.navy, x, 5.24, -.68, .46, .16, .63, .04, SOFT);
  transform(tail, { rotX: -25, about: [x, 5.24, -.68] });
  lathe(M.brass, x, 5.54, .42, [[.12, 0], [.095, .13], [0, .23]], 4);
  // The beak projects forward, not upward.
  const beak = allParts().at(-1);
  transform(beak, { rotX: 90, about: [x, 5.54, .42] });
  box(M.sky, x, 5.855, .12, .10, .05, .20); // exact 5.88 m highest point
}

// Closed cylinders repeat their cap-centre vertices. Share identical vertices
// locally, preserving the normals and UV seams, before the builder bakes shade.
function compactParts() {
  for (const part of allParts()) {
    const unique = new Map(), positions = [], normals = [], uvs = [], remap = [];
    for (let i = 0; i < part.positions.length / 3; i++) {
      const p = part.positions.slice(i * 3, i * 3 + 3), n = part.normals.slice(i * 3, i * 3 + 3), uv = part.uvs.slice(i * 2, i * 2 + 2);
      const key = [...p, ...n, ...uv].map(v => v.toFixed(7)).join(',');
      if (!unique.has(key)) {
        unique.set(key, positions.length / 3); positions.push(...p); normals.push(...n); uvs.push(...uv);
      }
      remap.push(unique.get(key));
    }
    const indices = [];
    for (let i = 0; i < part.indices.length; i += 3) {
      const [a, b, c] = part.indices.slice(i, i + 3).map(v => remap[v]);
      if (a !== b && b !== c && c !== a) indices.push(a, b, c);
    }
    Object.assign(part, { positions, normals, uvs, indices });
  }
}

export default async function make(row) {
  // The original 4.96 x 4.56 m plinth fixes both the footprint and the ground.
  roundedBox(M.grey, 0, .09, 0, row.w, .18, row.d, .025, SOFT);
  box(M.stone, 0, .20, 0, row.w - .20, .04, row.d - .20, { uv: 1.2, res: 1 });
  box(M.stone, -.73, .31, -.10, 3.04, .18, 3.70, { uv: 1.2 });
  box(M.wall, -.73, 1.665, -.10, 2.86, 2.77, 3.48, { uv: 1.3, res: 1.0 });
  // Exposed walnut posts, plinth rail, teal belt and a timber-framed gable.
  for (const x of [-2.16, .70]) for (const z of [-1.84, 1.64]) box(M.wood, x, 1.71, z, .13, 2.78, .13, { uv: .8 });
  for (const y of [.48, 2.03, 3.01]) {
    for (const z of [-1.875, 1.675]) box(y === 2.03 ? M.teal : M.wood, -.73, y, z, 3.02, .11, .10, { uv: .8 });
    for (const x of [-2.195, .735]) box(y === 2.03 ? M.teal : M.wood, x, y, -.10, .10, .11, 3.60, { uv: .8 });
  }
  prism(M.roof, M.wall, -.73, 3.05, -.10, 3.26, 3.88, .97, { ridge: 'z', slab: .09, uv: 1.2, res: 1.0 });
  const angle = Math.atan2(.97, 1.63) * 180 / Math.PI;
  for (const z of [-2.05, 1.85]) for (const sx of [-1, 1]) {
    const p = box(M.wood, -.73 + sx * .815, 3.535, z, Math.hypot(1.63, .97), .075, .075, { uv: .8 });
    transform(p, { rotZ: -sx * angle, about: [-.73 + sx * .815, 3.535, z] });
  }
  box(M.wood, -.73, 3.45, 1.845, .075, .79, .065);
  box(M.clay, -.73, 4.047, -.10, .13, .08, 3.90);
  // Stacked central tower and pale cornice remain the bird's original perch.
  box(M.wood, -.73, 4.09, -.08, 1.35, .98, 1.08, { uv: .8, res: .5 });
  for (const x of [-1.37, -.09]) for (const z of [-.58, .42]) box(M.ivory, x, 4.21, z, .055, .68, .055);
  box(M.clay, -.73, 4.59, -.08, 1.49, .12, 1.22);
  roundedBox(M.ivory, -.73, 4.715, -.08, 1.53, .13, 1.26, .025, SOFT);
  window('+z', -.73, 4.25, .46, .34, .34, null);
  cuckoo();
  box(M.wood, -.73, 3.43, 1.75, .68, .66, .24, { uv: .8 });
  clock(-.73, 3.43, 1.873, .325);

  window('+z', -1.36, 1.30, 1.65, 1.10, 1.08, A.workshop, true);
  window('-x', -2.17, 1.31, -.90, .83, 1.08, A.room);
  window('-x', -2.17, 1.31, .51, .83, 1.08, A.workshop);
  window('-z', -1.43, 1.43, -1.85, .83, 1.06, A.room, true);
  window('-z', -.05, 1.43, -1.85, .70, 1.06, A.room);
  window('+x', .71, 1.36, -.92, .72, 1.05, A.workshop);
  window('+x', .71, 1.36, .43, .64, 1.05, null);
  // The rear clock loft has a round louver and short timber braces.
  mounted('-z', -.73, 2.66, -1.85, () => {
    cylinder(M.wood, 0, 0, .035, .215, .075, { axis: 'z', seg: 16, res: 10 });
    cylinder(M.dark, 0, 0, .079, .166, .018, { axis: 'z', seg: 16, res: 10 });
    for (const y of [-.09, 0, .09]) box(M.ivory, 0, y, .095, .28, .025, .025);
    for (const sx of [-1, 1]) {
      const p = box(M.wood, sx * 1.08, -.06, .045, .075, .57, .075, { uv: .8 });
      transform(p, { rotZ: sx * 38, about: [sx * 1.08, -.06, .045] });
    }
  });

  // Nameboard, striped workshop awning and an entrance at the catalog point.
  roundedBox(M.wood, -.73, 2.77, 1.71, 2.98, .53, .28, .025, SOFT);
  print(A.sign, -.73, 2.77, 1.854, 2.90, .48);
  box(M.ivory, -.88, 2.32, 1.665, .39, .17, .05);
  print(A.number, -.88, 2.32, 1.692, .35, .128);
  const awning = box(M.ivory, -1.37, 1.998, 1.89, 1.36, .055, .50);
  transform(awning, { rotX: 10, about: [-1.37, 1.998, 1.89] });
  for (let i = 0; i < 7; i++) {
    const p = box(i % 2 ? M.ivory : M.sage, -1.95 + i * .194, 2.03, 1.89, .19, .012, .50);
    transform(p, { rotX: 10, about: [-1.37, 1.998, 1.89] });
  }
  box(M.sage, -1.37, 1.94, 2.139, 1.36, .11, .025);
  box(M.wood, 0, 1.34, 1.95, 1.04, 2.0, .58, { uv: .8 });
  for (const x of [-.515, .515]) {
    decal(M.glass, x, 1.45, 1.965, .45, 1.42, x > 0 ? '+x' : '-x');
    for (const z of [1.71, 2.23]) box(M.ivory, x, 1.40, z, .06, 2.12, .065);
  }
  box(M.teal, 0, 1.34, 2.251, .90, 1.96, .052);
  decal(M.glass, 0, 1.56, 2.278, .72, 1.30, '+z');
  for (const x of [-.468, .468]) box(M.ivory, x, 1.37, 2.25, .065, 2.06, .06);
  for (const y of [.37, 2.37]) box(M.ivory, 0, y, 2.25, 1.0, .065, .06);
  box(M.ivory, 0, .87, 2.277, .78, .05, .006);
  box(M.brass, .28, 1.28, 2.278, .025, .27, .004);
  box(M.brass, 0, 1.16, 2.279, .68, .026, .002);
  print(A.open, 0, 1.63, 2.279, .43, .113);
  roundedBox(M.teal, 0, 2.465, 1.98, 1.18, .12, .60, .025, SOFT);
  box(M.brass, 0, 2.529, 2.254, 1.12, .012, .025);
  box(M.navy, 0, 2.37, 2.17, .28, .09, .16);
  box(M.butter, 0, 2.322, 2.18, .21, .015, .12);
  box(M.stone, 0, .25, 2.08, 1.29, .06, .40);
  box(M.stone, 0, .32, 2.16, 1.09, .08, .24);
  box(M.teal, -.63, 1.00, 1.77, .23, .32, .16);
  box(M.navy, -.63, 1.08, 1.858, .16, .018, .012);
  print(A.mail, -.63, .95, 1.858, .19, .053);
  box(M.wood, -1.36, .615, 1.80, 1.00, .17, .34, { uv: .65 });
  box(M.dark, -1.36, .704, 1.81, .88, .015, .24);
  for (const x of [-1.69, -1.36, -1.03]) {
    lathe(M.sage, x, .71, 1.83, [[.012, 0], [.078, .09], [.055, .18], [0, .22]], 6);
    lathe(M.blush, x, .91, 1.83, [[0, 0], [.055, .035], [0, .075]], 6);
  }

  // Right terrace: two hanging round pendulums and the original pinecone weight.
  box(M.wood, 1.53, .31, -.08, 1.28, .18, 3.54, { uv: .8 });
  box(M.stone, 1.53, .44, -.08, 1.15, .08, 3.42, { uv: 1 });
  for (const z of [.76, 1.27]) {
    box(M.wood, 1.11, 2.73, z, .89, .095, .09);
    box(M.brass, 1.54, 2.63, z, .045, .23, .05);
  }
  box(M.brass, 1.54, 2.21, .76, .035, .81, .035);
  cylinder(M.brass, 1.54, 1.76, .76, .46, .18, { axis: 'z', seg: 20, res: 10 });
  cylinder(M.butter, 1.54, 1.76, .857, .37, .016, { axis: 'z', seg: 20, res: 10 });
  box(M.brass, 1.54, 1.76, .87, .035, .24, .016);
  box(M.brass, 1.54, 1.66, .87, .20, .035, .016);
  box(M.brass, 1.12, 1.82, 1.27, .028, 1.76, .028);
  cylinder(M.brass, 1.12, .89, 1.27, .285, .15, { axis: 'z', seg: 16, res: 10 });
  cylinder(M.butter, 1.12, .89, 1.354, .21, .016, { axis: 'z', seg: 16, res: 10 });
  box(M.wood, 1.11, 2.73, -.95, .89, .095, .09);
  cylinder(M.brass, 1.57, 2.42, -.95, .025, .55, TUBE);
  lathe(M.brass, 1.57, .67, -.95, [[.04, 0], [.18, .16], [.22, .51], [.19, .91], [.09, 1.32], [.035, 1.48]], 10);
  for (const y of [.99, 1.18, 1.37, 1.56, 1.75]) cylinder(M.clay, 1.57, y, -.95, .20 - Math.abs(y - 1.25) * .11, .035, { seg: 10, res: 10 });
  box(M.wood, 1.65, .84, 1.49, .51, .73, .07);
  print(A.service, 1.65, .84, 1.529, .45, .65);

  // A slatted garden bench, pots, a flower box, and two compact sorting bins.
  for (const z of [-.18, .62]) for (const x of [-2.40, -2.22]) box(M.navy, x, .41, z, .04, .38, .05);
  for (const x of [-2.39, -2.28, -2.17]) box(M.wood, x, .62, .22, .085, .06, 1.11, { uv: .7 });
  for (const z of [-.18, .62]) box(M.navy, -2.423, .77, z, .035, .47, .04);
  for (const y of [.78, .96]) box(M.wood, -2.423, y, .22, .055, .10, 1.11, { uv: .8 });
  plant(-1.95, 1.97, .88, true);
  plant(.70, 1.99, .73, true);
  plant(2.14, 1.30, .82, true);
  plant(2.13, -1.77, .85);
  for (const [x, mat] of [[1.18, M.teal], [1.72, M.navy]]) {
    roundedBox(mat, x, .49, -1.91, .39, .54, .39, .025, SOFT);
    box(M.ivory, x, .78, -1.91, .42, .05, .42);
    box(M.dark, x, .68, -2.112, .24, .045, .014);
    print(A.recycle, x, .49, -2.115, .16, .16, '-z');
  }

  // Bracketed condenser, electrical service, gutters, downpipes and roof vent.
  for (const x of [-1.06, -.53]) box(M.steel, x, .48, -2.00, .05, .10, .33);
  roundedBox(M.ivory, -.80, .74, -2.02, .76, .43, .30, .025, SOFT);
  cylinder(M.steel, -.98, .74, -2.177, .155, .02, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.navy, -.98, .74, -2.191, .122, .012, { axis: 'z', seg: 12, res: 10 });
  for (const a of [0, 45, 90, 135]) transform(box(M.steel, -.98, .74, -2.201, .28, .014, .009), { rotZ: a, about: [-.98, .74, -2.201] });
  for (const y of [.61, .68, .75, .82, .89]) box(M.steel, -.59, y, -2.178, .22, .017, .018);
  box(M.ivory, -.31, .90, -1.91, .045, 1.10, .065);
  box(M.steel, .36, .83, -1.93, .25, .38, .13);
  cylinder(M.ivory, .36, .88, -2.003, .065, .018, { axis: 'z', seg: 8, res: 10 });
  for (const x of [-2.34, .88]) {
    box(M.steel, x, 3.04, -.10, .075, .075, 3.94);
    cylinder(M.steel, x, 1.68, -1.89, .03, 2.70, { seg: 6, res: 10 });
    for (const y of [.69, 1.74, 2.68]) box(M.wood, x < 0 ? -2.25 : .79, y, -1.89, .28, .028, .09);
    box(M.steel, x, .325, -1.94, .065, .07, .15);
  }
  box(M.wall, -1.80, 3.63, -1.31, .27, .52, .27);
  box(M.navy, -1.80, 3.91, -1.31, .37, .065, .37);
  for (const y of [3.69, 3.77, 3.85]) box(M.steel, -1.80, y, -1.453, .19, .025, .016);

  compactParts();
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  return {
    materials: [
      { name: 'Warm peach lime plaster', texture: 0 }, { name: 'Walnut timber, carving and bench', texture: 1 },
      { name: 'Soft terracotta roof tiles', texture: 2 }, { name: 'Opaque reflected window glass', texture: 3 },
      { name: 'Sandstone paving and sills', texture: 4 }, { name: 'Korean workshop name, clock and furnished windows', texture: 5 },
      ...[['ivory', 'Ivory frames and cornice'], ['sage', 'Sage shutters and foliage'], ['teal', 'Teal belt and entrance'],
        ['brass', 'Aged brass pendulums'], ['navy', 'Blue cuckoo wings and ironwork'], ['clay', 'Terracotta pots and accents'],
        ['charcoal', 'Dark recesses and soil'], ['steel', 'Zinc rainwater and service fittings'], ['butter', 'Warm lamp and pendulum inlays'],
        ['blush', 'Pink flowers'], ['sky', 'Pastel blue cuckoo'], ['mint', 'Mint accents'], ['warmGrey', 'Stone plinth edge']]
        .map(([key, name]) => ({ name, color: rgba(P[key]) })),
    ],
    textures: [await plasterTexture(P.peach, { size: 256 }), await woodTexture('walnut', { size: 256 }),
      await roofTexture(P.clay, { size: 256, rows: 7 }), glass,
      await concreteTexture(P.sand, { size: 128, joint: .5 }), await artwork(glass)],
    bake: { rays: 48, far: .62, strength: .36 },
  };
}
