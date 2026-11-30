// Preserve the original offset, two-storey, flat-roof engine house, rooftop locomotive / water tower,
// small circular turntable and red/yellow semaphore. The right red door meets the catalogue entrance.
import { allParts, box, roundedBox, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, brickTexture, concreteTexture, glassTexture, woodTexture, drawing, labelTexture } from '../../style.mjs';

const M = { brick: 0, paving: 1, glass: 2, wood: 3, art: 4, title: 5,
  ivory: 6, clay: 7, teal: 8, navy: 9, charcoal: 10, brass: 11, steel: 12, sage: 13, mint: 14, butter: 15, sand: 16, peach: 17, white: 18 };
const soft = { seg: 1, res: 100 };
const rgb = (c) => [...c.map((v) => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([key, color]) => [key, hex(color)]));
const cells = {
  workshop: [0, 0, 128, 128], office: [128, 0, 128, 96], number: [128, 100, 64, 32],
  entry: [128, 136, 128, 36], turntable: [0, 136, 128, 88], recycling: [128, 180, 128, 32],
  bay: [0, 230, 64, 24], rear: [68, 230, 124, 24], caution: [196, 230, 60, 24],
};

function picture(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing), [u, v, tw, th] = cells[key];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + 1 + n * (th - 2) : u + 1 + n * (tw - 2)) / 256);
  return p;
}

function custom(material, positions, normals, uvs, indices, nonOccluding = false) {
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const p = { material, positions, normals, uvs, indices, box: { min, max }, ...(nonOccluding ? { decal: true } : {}) };
  allParts().push(p);
  return p;
}

// Shared cap centres and two side rings keep tiny railway fittings inexpensive. The two axis swaps
// reverse handedness, so reverse their winding as well as their positions and normals.
function cylinder(material, x, y, z, radius, length, { axis = 'y', seg = 12, caps = true, uv = 1 } = {}) {
  const pos = [], norm = [], tex = [], idx = [], half = length / 2;
  const orient = (a, b, c) => axis === 'y' ? [a, b, c] : axis === 'x' ? [b, a, c] : [a, c, b];
  const vertex = (a, b, c, na, nb, nc, u, v) => {
    const p = orient(a, b, c);
    pos.push(p[0] + x, p[1] + y, p[2] + z); norm.push(...orient(na, nb, nc)); tex.push(u, v);
    return pos.length / 3 - 1;
  };
  const tri = (a, b, c) => idx.push(...(axis === 'y' ? [a, b, c] : [a, c, b]));
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    for (const end of [-1, 1]) vertex(c * radius, end * half, s * radius, c, 0, s, i / seg * 2 * Math.PI * radius / uv, end * half / uv);
    if (i < seg) { const k = i * 2; tri(k, k + 1, k + 3); tri(k, k + 3, k + 2); }
  }
  if (caps) for (const end of [-1, 1]) {
    const centre = vertex(0, end * half, 0, 0, end, 0, .5, .5), start = pos.length / 3;
    for (let i = 0; i < seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      vertex(c * radius, end * half, s * radius, 0, end, 0, c * radius / uv + .5, s * radius / uv + .5);
    }
    for (let i = 0; i < seg; i++) {
      const a = start + i, b = start + (i + 1) % seg;
      if (end < 0) tri(centre, a, b); else tri(centre, b, a);
    }
  }
  return custom(material, pos, norm, tex, idx);
}

// Wheel hubs and bolt heads need only their visible circular face, rather than a closed cylinder.
function disc(material, x, y, z, radius, facing = '+z', seg = 10) {
  const frames = { '+z': [[1, 0, 0], [0, 1, 0], [0, 0, 1]], '-z': [[-1, 0, 0], [0, 1, 0], [0, 0, -1]],
    '+x': [[0, 0, -1], [0, 1, 0], [1, 0, 0]], '-x': [[0, 0, 1], [0, 1, 0], [-1, 0, 0]],
    up: [[1, 0, 0], [0, 0, -1], [0, 1, 0]] };
  const [r, u, n] = frames[facing], pos = [x, y, z], norm = [...n], uv = [.5, .5], idx = [];
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    pos.push(...[x, y, z].map((v, k) => v + radius * (r[k] * c + u[k] * s)));
    norm.push(...n); uv.push(.5 + c / 2, .5 + s / 2);
    idx.push(0, i + 1, (i + 1) % seg + 1);
  }
  return custom(material, pos, norm, uv, idx, true);
}

function cone(material, x, bottom, z, radius, height, segments = 12) {
  const pos = [], norm = [], uv = [], idx = [], slope = radius / height, n = Math.hypot(1, slope);
  for (let i = 0; i < segments; i++) {
    const a = i / segments * Math.PI * 2, b = (i + 1) / segments * Math.PI * 2;
    const k = pos.length / 3;
    pos.push(x + radius * Math.cos(a), bottom, z + radius * Math.sin(a), x, bottom + height, z,
      x + radius * Math.cos(b), bottom, z + radius * Math.sin(b));
    for (const t of [a, (a + b) / 2, b]) norm.push(Math.cos(t) / n, slope / n, Math.sin(t) / n);
    uv.push(i / segments, 1, (i + .5) / segments, 0, (i + 1) / segments, 1);
    idx.push(k, k + 1, k + 2);
  }
  return custom(material, pos, norm, uv, idx);
}

function puff(material, x, y, z, rx, ry, rz, seg = 10, rings = 6) {
  const pos = [], norm = [], uv = [], idx = [];
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, b = j / rings * Math.PI;
    const nx = Math.sin(b) * Math.cos(a), ny = Math.cos(b), nz = Math.sin(b) * Math.sin(a);
    const len = Math.hypot(nx / rx, ny / ry, nz / rz);
    pos.push(x + rx * nx, y + ry * ny, z + rz * nz);
    norm.push(nx / rx / len, ny / ry / len, nz / rz / len); uv.push(i / seg, j / rings);
    if (j < rings && i < seg) { const k = j * (seg + 1) + i; idx.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1); }
  }
  return custom(material, pos, norm, uv, idx);
}

function rod(material, a, b, radius = .022, seg = 6) {
  const d = b.map((v, k) => v - a[k]), len = Math.hypot(...d);
  const p = cylinder(material, 0, 0, 0, radius, len, { seg, res: 100, caps: false });
  transform(p, { rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI, move: a.map((v, k) => (v + b[k]) / 2) });
  return p;
}

function window(x, y, z, w, h, facing = '+z', scene = '') {
  const side = facing.endsWith('x'), s = facing.startsWith('-') ? -1 : 1;
  const block = (mat, dx, dy, out, ww, hh, dd) => side
    ? box(mat, x + s * out, y + dy, z - s * dx, dd, hh, ww)
    : box(mat, x + s * dx, y + dy, z + s * out, ww, hh, dd);
  block(M.navy, 0, 0, .012, w + .10, h + .10, .04);
  const at = [x + (side ? s * .038 : 0), y, z + (side ? 0 : s * .038)];
  if (scene) picture(scene, ...at, w, h, facing);
  else decal(M.glass, ...at, w, h, facing);
  for (const dx of [-w / 2, w / 2]) block(M.ivory, dx, 0, .05, .055, h + .10, .065);
  for (const dy of [-h / 2, h / 2]) block(M.ivory, 0, dy, .05, w + .10, .055, .065);
  block(M.teal, 0, 0, .06, .032, h, .035);
  block(M.sand, 0, -h / 2 - .065, .07, w + .20, .075, .17);
}

function plant(x, z, size = 1) {
  cylinder(M.clay, x, .18 + .13 * size, z, .14 * size, .26 * size, { seg: 8, res: 100 });
  cylinder(M.sand, x, .18 + .255 * size, z, .16 * size, .045 * size, { seg: 8, res: 100 });
  cylinder(M.charcoal, x, .18 + .28 * size, z, .125 * size, .012, { seg: 8, res: 100 });
  rod(M.teal, [x, .18 + .27 * size, z], [x, .18 + .52 * size, z], .013, 5);
  for (const [dx, dy, dz, r] of [[-.08, .37, 0, .13], [.07, .43, .01, .13], [0, .53, -.02, .12]]) {
    puff(M.sage, x + dx * size, .18 + dy * size, z + dz * size, r * size, .14 * size, .11 * size, 7, 4);
  }
  rod(M.teal, [x - .03, .18 + .44 * size, z + .035], [x - .03, .18 + .66 * size, z + .035], .008, 5);
  puff(M.peach, x - .03, .18 + .66 * size, z + .035, .065 * size, .045 * size, .06 * size, 7, 4);
  cylinder(M.butter, x - .03, .18 + .70 * size, z + .035, .024 * size, .015, { seg: 6, res: 100 });
}

async function artwork() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${C.ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.navy}">
      <g>
        <rect width="128" height="128" fill="${C.navy}"/>
        <rect x="5" y="6" width="118" height="108" fill="${C.teal}"/>
        <path d="M10 23H118M10 47H118M10 71H118" stroke="${C.mint}" stroke-width="1"/>
        <path d="M19 22V41M32 22V41M47 22V41" stroke="${C.brass}" stroke-width="4"/>
        <path d="M18 20l-5-5m6 5l5-5M31 20l-5-5m6 5l5-5M46 20l-5-5m6 5l5-5" stroke="${C.brass}" stroke-width="2"/>
        <rect x="11" y="76" width="106" height="9" fill="${hex(WOODS.oak.base)}"/>
        <path d="M20 85V121M108 85V121" stroke="${C.sand}" stroke-width="5"/>
        <g fill="${C.charcoal}" stroke="${C.cream}" stroke-width="2"><circle cx="39" cy="99" r="14"/><circle cx="86" cy="99" r="14"/></g>
        <g stroke="${C.brass}" stroke-width="2"><path d="M25 99H53M39 85V113M72 99H100M86 85V113"/></g>
        <rect x="61" y="55" width="43" height="19" rx="3" fill="${C.clay}"/>
        <rect x="77" y="48" width="12" height="7" fill="${C.brass}"/>
        <circle cx="27" cy="64" r="9" fill="${C.butter}"/><circle cx="27" cy="64" r="4" fill="${C.ivory}"/>
        <path d="M7 7H19L82 126H70ZM86 6H95L123 59V75Z" fill="${C.sky}" opacity=".20"/>
        <path d="M4 2V126M124 2V126" stroke="${C.cream}" stroke-width="5"/>
      </g>
      <g transform="translate(128 0)">
        <rect width="128" height="96" fill="${C.sky}"/>
        <rect x="6" y="6" width="116" height="84" fill="${C.cream}"/>
        <rect x="13" y="16" width="40" height="37" rx="2" fill="${C.sage}"/>
        <path d="M17 45L25 29L37 40L48 25" fill="none" stroke="${C.ivory}" stroke-width="3"/>
        <path d="M67 10V34" stroke="${C.navy}" stroke-width="3"/><path d="M54 34Q67 16 80 34Z" fill="${C.butter}"/>
        <rect x="11" y="64" width="105" height="7" fill="${hex(WOODS.oak.base)}"/>
        <path d="M20 71V91M108 71V91" stroke="${C.sand}" stroke-width="5"/>
        <rect x="75" y="44" width="24" height="19" fill="${C.navy}"/><rect x="78" y="47" width="18" height="13" fill="${C.mint}"/>
        <path d="M22 58H49M22 53H45M22 48H48" stroke="${C.clay}" stroke-width="4"/>
        <path d="M3 0H18L76 96H61ZM88 0H97L128 51V68Z" fill="${C.white}" opacity=".22"/>
        <path d="M3 0V96M125 0V96" stroke="${C.ivory}" stroke-width="6"/>
      </g>
      <rect x="129" y="101" width="62" height="30" rx="3" fill="${C.navy}"/><text x="160" y="124" font-size="20" fill="${C.ivory}">12-3</text>
      <rect x="129" y="137" width="126" height="34" rx="4" fill="${C.butter}"/><text x="192" y="161" font-size="21">관람 입구</text>
      <g transform="translate(0 136)">
        <rect x="1" y="1" width="126" height="86" rx="5" fill="${C.cream}" stroke="${C.teal}" stroke-width="2"/>
        <text x="64" y="22" font-size="17">원형 전차대</text>
        <circle cx="38" cy="51" r="21" fill="${C.sand}" stroke="${C.navy}" stroke-width="2"/>
        <path d="M32 32V70M43 32V70M38 26V14M38 77V84M13 51H5M63 51H72" stroke="${C.teal}" stroke-width="3"/>
        <text x="96" y="48" font-size="10">기관차</text><text x="96" y="65" font-size="10">방향 전환</text>
      </g>
      <rect x="129" y="181" width="126" height="30" rx="3" fill="${C.mint}"/><text x="192" y="202" font-size="18">분리수거</text>
      <rect x="0" y="230" width="64" height="24" fill="${C.navy}"/><text x="32" y="248" font-size="16" fill="${C.ivory}">차고 01</text>
      <rect x="68" y="230" width="124" height="24" fill="${C.teal}"/><text x="130" y="248" font-size="16" fill="${C.ivory}">기관차 정비실</text>
      <rect x="196" y="230" width="60" height="24" fill="${C.butter}"/><text x="226" y="248" font-size="16">조심</text>
    </g>
  </svg>`, 256, 256);
}

export default async function make(row) {
  const cx = -.8, front = 1.48, back = -1.80, left = -2.28, right = .68;
  // Full centred paving, with all props contained inside the original 5.2 x 4.8 footprint.
  roundedBox(M.paving, 0, .07, 0, row.w, .14, row.d, .045, { ...soft, uv: 2 });
  box(M.sand, 0, .16, 0, row.w - .14, .04, row.d - .14);
  for (const x of [-1.80, -.90, 0, .90, 1.80]) box(M.paving, x, .181, 2.08, .014, .003, .42);
  for (const z of [-1.75, -.9, 0, .9, 1.75]) box(M.paving, 2.40, .181, z, .26, .003, .014);

  box(M.brick, cx, 1.65, -.16, 2.96, 2.94, 3.28, { uv: 1.6, res: .8 });
  box(M.navy, cx, .37, -.16, 3.01, .38, 3.33);
  box(M.ivory, cx, 2.16, -.16, 3.04, .10, 3.36);
  for (const x of [left + .055, right - .055]) for (const z of [back + .045, front - .045]) {
    box(M.sand, x, 1.25, z, .11, 1.76, .09);
  }
  roundedBox(M.navy, cx, 3.08, -.16, 3.12, .20, 3.44, .027, soft);
  roundedBox(M.paving, cx, 3.23, -.16, 3.06, .10, 3.38, .025, { ...soft, uv: 2 });
  // Low coping is visible as a finished, flat railway workshop roof.
  for (const x of [-2.29, .69]) box(M.sand, x, 3.29, -.16, .075, .08, 3.34);
  for (const z of [-1.80, 1.48]) box(M.sand, cx, 3.29, z, 3.05, .08, .075);

  // Retain the two upper front windows and side workshop windows, adding proper joinery and sills.
  for (const x of [-1.52, -.08]) window(x, 2.52, front, .63, .44, '+z', x < -.5 ? 'office' : '');
  for (const z of [-1.05, .25]) window(left, 1.35, z, .59, .63, '-x', 'workshop');
  window(right, 1.34, -.40, .88, .78, '+x', 'workshop');
  window(right, 2.77, -.68, .78, .43, '+x', 'office');
  window(-1.55, 2.75, back, .67, .47, '-z', 'office');
  window(-.30, 2.75, back, .67, .47, '-z');

  // Original left double red bay door: inset glazing, panels, brass pulls, hinge straps and bay plate.
  const bx = -1.52;
  box(M.navy, bx, 1.15, 1.53, .96, 1.94, .11);
  for (const dx of [-.218, .218]) {
    box(M.clay, bx + dx, 1.15, 1.595, .414, 1.83, .055);
    decal(M.glass, bx + dx, 1.55, 1.625, .29, .56, '+z');
    box(M.peach, bx + dx, .71, 1.63, .29, .55, .022);
    for (const y of [.55, 1.82]) box(M.navy, bx + dx + Math.sign(dx) * .14, y, 1.639, .14, .03, .02);
    box(M.brass, bx + Math.sign(dx) * .075, 1.03, 1.655, .026, .21, .035);
  }
  box(M.ivory, bx, 2.12, 1.56, 1.04, .075, .16);
  picture('bay', bx, .48, 1.648, .47, .175);

  // The right red door is brought forward by a short brick vestibule to the exact entrance plane.
  box(M.paving, 0, .22, 2.13, 1.12, .08, .54);
  box(M.ivory, 0, .275, 2.14, .99, .03, .50);
  for (const x of [-.48, .48]) box(M.brick, x, 1.19, 1.92, .13, 2.02, .88, { uv: 1.6 });
  box(M.navy, 0, 1.20, 2.358, .91, 1.86, .045);
  box(M.clay, 0, 1.20, 2.382, .83, 1.80, .025);
  decal(M.glass, 0, 1.60, 2.396, .66, .67, '+z');
  box(M.peach, 0, .76, 2.396, .65, .58, .007);
  for (const x of [-.462, .462]) box(M.ivory, x, 1.20, 2.37, .055, 1.92, .06);
  for (const y of [.27, 2.13]) box(M.ivory, 0, y, 2.37, .98, .055, .06);
  box(M.brass, .22, 1.16, 2.391, .033, .23, .018);
  picture('entry', 0, 1.43, 2.398, .60, .17);
  // A shallow ribbed metal canopy, awning brackets and a warm porch light.
  roundedBox(M.teal, 0, 2.22, 1.93, 1.17, .12, .92, .025, soft);
  for (const x of [-.45, -.225, 0, .225, .45]) box(M.mint, x, 2.286, 1.93, .024, .012, .85);
  for (const x of [-.47, .47]) rod(M.navy, [x, 1.94, 1.53], [x, 2.17, 2.30], .02);
  box(M.navy, -.67, 1.91, 1.63, .15, .23, .12);
  roundedBox(M.butter, -.67, 1.91, 1.704, .115, .15, .045, .015, soft);
  box(M.navy, -.67, 2.055, 1.66, .22, .055, .20);
  picture('number', .42, 2.02, 2.398, .21, .105);

  // Main Korean sign: one dedicated 512-pixel sign texture, with large, original lettering.
  roundedBox(M.teal, cx, 3.10, 1.57, 3.06, .46, .13, .035, soft);
  decal(M.title, cx, 3.10, 1.638, 2.95, .41, '+z');
  for (const x of [-2.08, .48]) {
    box(M.navy, x, 3.35, 1.56, .06, .10, .12);
    box(M.butter, x, 3.38, 1.66, .15, .045, .16);
  }

  // Rooftop locomotive sculpture: original charcoal boiler, coral frame and connected ivory steam plume.
  roundedBox(M.clay, -1.24, 3.39, -.12, 1.43, .12, 2.30, .03, soft);
  for (const x of [-1.70, -.78]) box(M.steel, x, 3.475, -.12, .08, .05, 2.13);
  box(M.navy, -1.24, 3.61, -.10, 1.16, .22, 1.83);
  for (const x of [-1.84, -.64]) for (const z of [-.67, -.10, .47]) {
    cylinder(M.charcoal, x, 3.69, z, .215, .10, { axis: 'x', seg: 10, res: 100 });
    disc(M.brass, x + (x < -1 ? -.054 : .054), 3.69, z, .137, x < -1 ? '-x' : '+x', 10);
    disc(M.navy, x + (x < -1 ? -.057 : .057), 3.69, z, .042, x < -1 ? '-x' : '+x', 8);
  }
  for (const x of [-1.915, -.565]) rod(M.steel, [x, 3.66, -.67], [x, 3.66, .47], .025);
  cylinder(M.charcoal, -1.24, 4.26, -.11, .54, 1.14, { axis: 'z', seg: 16, res: 100 });
  for (const z of [-.50, .25]) cylinder(M.navy, -1.24, 4.26, z, .551, .052, { axis: 'z', seg: 16, res: 100 });
  cylinder(M.brass, -1.24, 4.26, .493, .438, .065, { axis: 'z', seg: 16, res: 100 });
  cylinder(M.charcoal, -1.24, 4.26, .531, .367, .018, { axis: 'z', seg: 16, res: 100 });
  cylinder(M.brass, -1.24, 4.36, .585, .157, .11, { axis: 'z', seg: 12, res: 100 });
  cylinder(M.ivory, -1.24, 4.36, .645, .115, .018, { axis: 'z', seg: 12, res: 100 });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    disc(M.ivory, -1.24 + Math.cos(a) * .39, 4.26 + Math.sin(a) * .39, .539, .018, '+z', 6);
  }
  box(M.clay, -1.24, 3.65, .84, 1.32, .25, .18);
  for (const x of [-1.66, -.82]) cylinder(M.charcoal, x, 3.67, .98, .08, .17, { axis: 'z', seg: 8, res: 100 });
  cylinder(M.charcoal, -1.24, 4.99, .12, .185, .50, { seg: 10, res: 100 });
  cylinder(M.navy, -1.24, 5.24, .12, .23, .08, { seg: 10, res: 100 });
  puff(M.ivory, -1.24, row.h - .31, .12, .32, .31, .30, 10, 6);
  puff(M.white, -1.10, 5.42, .16, .20, .20, .20, 8, 4);
  cylinder(M.brass, -1.24, 4.85, -.46, .135, .25, { seg: 10, res: 100 });
  // Small cab makes the boiler read immediately as a locomotive from the rear too.
  box(M.teal, -1.24, 4.18, -.91, 1.01, .85, .43);
  roundedBox(M.clay, -1.24, 4.64, -.91, 1.16, .10, .61, .025, soft);
  decal(M.glass, -1.24, 4.31, -1.127, .75, .41, '-z');
  for (const x of [-1.64, -1.24, -.84]) box(M.ivory, x, 4.31, -1.142, .035, .45, .035);
  for (const x of [-1.755, -.725]) decal(M.glass, x, 4.28, -.91, .30, .42, x < -1 ? '-x' : '+x');
  rod(M.brass, [-1.78, 4.29, -.47], [-1.78, 4.29, .30], .018);

  // Original cylindrical, conical-roof railway water tower, with oak staves and metal hoops.
  box(M.navy, .06, 3.64, -.23, .66, .72, .66);
  cylinder(M.wood, .06, 4.40, -.23, .47, .92, { seg: 12, res: 100, uv: 1.0 });
  for (const y of [3.99, 4.77]) cylinder(M.navy, .06, y, -.23, .485, .055, { seg: 12, res: 100 });
  cylinder(M.sand, .06, 4.88, -.23, .54, .065, { seg: 12, res: 100 });
  cone(M.clay, .06, 4.91, -.23, .55, .43, 12);
  rod(M.brass, [.43, 3.32, .12], [.43, 4.35, .12], .035, 8);
  rod(M.brass, [.43, 4.35, .12], [.26, 4.35, .12], .035, 8);
  for (const x of [.30, .50]) rod(M.steel, [x, 3.31, -.74], [x, 4.85, -.74], .016);
  for (let i = 0; i < 7; i++) rod(M.steel, [.30, 3.44 + i * .19, -.74], [.50, 3.44 + i * .19, -.74], .014);

  // Working miniature turntable in the same right-hand yard: pit, rotating timber deck, sleepers and rails.
  const tx = 1.62, tz = .15;
  cylinder(M.navy, tx, .245, tz, .77, .13, { seg: 32, res: 100 });
  cylinder(M.sand, tx, .315, tz, .685, .02, { seg: 32, res: 100 });
  cylinder(M.charcoal, tx, .333, tz, .12, .035, { seg: 12, res: 100 });
  box(M.wood, tx, .37, tz, .63, .08, 1.30, { uv: .6 });
  for (const z of [-.39, -.17, .05, .27, .49, .71]) box(M.wood, tx, .428, z, .66, .055, .085, { uv: .6 });
  for (const x of [tx - .23, tx + .23]) {
    box(M.clay, x, .487, tz, .085, .065, 1.37);
    box(M.steel, x, .528, tz, .105, .025, 1.37);
  }
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    disc(M.steel, tx + Math.cos(a) * .722, .312, tz + Math.sin(a) * .722, .019, 'up', 6);
  }
  // The short display approach meets the rotating bridge at the same gauge and rail-head height.
  box(M.paving, tx, .292, 1.12, .70, .224, .64, { uv: 1 });
  for (const z of [.95, 1.13, 1.32]) box(M.wood, tx, .428, z, .65, .055, .09, { uv: .6 });
  for (const x of [tx - .23, tx + .23]) {
    box(M.clay, x, .487, 1.10, .085, .065, .60);
    box(M.steel, x, .528, 1.10, .105, .025, .60);
  }
  box(M.navy, right + .032, 2.17, -.18, .065, .25, 1.41);
  picture('rear', right + .068, 2.17, -.18, 1.32, .205, '+x');
  // Information board on two grounded legs, facing the street and leaving the entrance clear.
  for (const x of [1.44, 1.93]) box(M.navy, x, .52, 1.61, .04, .68, .045);
  roundedBox(M.teal, 1.685, .91, 1.61, .68, .47, .065, .025, soft);
  picture('turntable', 1.685, .91, 1.646, .62, .425);

  // Original semaphore: white mast, red stop arm and yellow lower arm, with pivots and access ladder.
  box(M.navy, 1.62, .25, -1.35, .43, .14, .43);
  box(M.ivory, 1.62, 1.49, -1.35, .10, 2.34, .10);
  for (const [y, x, color] of [[2.31, 1.33, M.clay], [1.99, 1.91, M.butter]]) {
    box(color, x, y, -1.29, .56, .13, .065);
    box(M.ivory, x + (x < 1.62 ? -.20 : .20), y, -1.252, .08, .13, .015);
    cylinder(M.navy, 1.62, y, -1.26, .075, .07, { axis: 'z', seg: 10, res: 100 });
    cylinder(M.brass, 1.62, y, -1.215, .032, .025, { axis: 'z', seg: 8, res: 100 });
  }
  for (const x of [1.72, 1.91]) rod(M.steel, [x, .33, -1.46], [x, 2.28, -1.46], .015);
  for (let i = 0; i < 8; i++) rod(M.steel, [1.72, .48 + i * .23, -1.46], [1.91, .48 + i * .23, -1.46], .012);
  rod(M.navy, [1.67, .55, -1.35], [1.82, .55, -1.46], .025);

  // Rear maintenance door, working-room window, sheltered oak bench and recycling bin.
  box(M.navy, -.25, 1.12, back - .025, .78, 1.88, .055);
  box(M.teal, -.25, 1.12, back - .06, .69, 1.78, .035);
  decal(M.glass, -.25, 1.48, back - .08, .47, .58, '-z');
  box(M.brass, -.48, 1.02, back - .095, .03, .18, .035);
  picture('rear', -.25, 2.10, back - .075, .77, .15, '-z');
  window(-1.55, 1.44, back, .77, .71, '-z', 'workshop');
  for (const x of [-2.03, -1.12]) for (const z of [-1.94, -2.20]) box(M.navy, x, .36, z, .055, .36, .055);
  for (const z of [-1.96, -2.08, -2.20]) box(M.wood, -1.575, .57, z, 1.19, .075, .10, { uv: .8 });
  for (const x of [-2.03, -1.12]) box(M.navy, x, .78, -2.25, .055, .50, .055);
  for (const y of [.78, .96]) box(M.wood, -1.575, y, -2.25, 1.19, .12, .055, { uv: .8 });
  roundedBox(M.teal, .81, .46, -2.04, .35, .56, .35, .035, soft);
  box(M.navy, .81, .77, -2.04, .39, .065, .39);
  box(M.charcoal, .81, .791, -2.10, .20, .025, .10);
  picture('recycling', .81, .49, -2.218, .30, .075, '-z');

  // Bracket-mounted AC, wall louvers, gutter and connected downpipes; no unsupported equipment.
  for (const x of [.08, .50]) box(M.steel, x, 1.75, back - .14, .035, .06, .28);
  box(M.ivory, .29, 2.00, back - .14, .62, .43, .26);
  cylinder(M.navy, .20, 2.00, back - .279, .14, .025, { axis: 'z', seg: 12, res: 100 });
  cylinder(M.steel, .20, 2.00, back - .296, .055, .018, { axis: 'z', seg: 8, res: 100 });
  for (const y of [1.91, 1.97, 2.03, 2.09]) box(M.steel, .20, y, back - .310, .25, .012, .012);
  for (const y of [1.91, 1.98, 2.05, 2.12]) box(M.navy, .48, y, back - .278, .10, .018, .014);
  rod(M.sand, [.63, 2.02, back - .15], [.63, 2.70, back - .15], .02);
  rod(M.sand, [.63, 2.70, back - .15], [.63, 2.70, back], .02);
  for (const [x, z] of [[-2.36, 1.28], [.76, -1.60]]) {
    rod(M.teal, [x, .27, z], [x, 3.12, z], .034, 8);
    for (const y of [.45, 1.65, 2.84]) box(M.steel, x, y, z, .09, .042, .09);
    rod(M.teal, [x, .27, z], [x, .23, z + .14], .034, 8);
  }
  box(M.teal, -2.36, 3.13, -.16, .09, .10, 3.12);
  box(M.steel, 2.10, .184, -1.88, .40, .008, .23);
  for (let i = 0; i < 6; i++) box(M.navy, 1.95 + i * .06, .190, -1.88, .024, .006, .18);
  cylinder(M.steel, .34, 3.50, -1.17, .075, .34, { seg: 8, res: 100 });
  box(M.navy, .34, 3.69, -1.17, .26, .055, .25);
  plant(-2.22, 1.98, .83);
  plant(2.22, 1.88, .85);
  plant(1.23, -2.07, .80);

  const textures = [
    await brickTexture(P.clay, { size: 256, rows: 10, mortar: P.cream }),
    await concreteTexture(P.warmGrey, { size: 128, joint: 0 }),
    await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 }),
    await woodTexture('oak', { size: 128, marks: false }),
    await artwork(),
    await labelTexture([{ text: '증기기관차', size: 30, color: C.teal }, { text: '원형 전차대 차고', size: 60, color: C.navy }],
      { width: 512, height: 108, paper: C.ivory, border: C.brass, radius: 8, out: [512, 108] }),
  ];
  const materials = [
    { name: 'Warm running-bond brick', texture: 0 }, { name: 'Soft concrete paving and roof', texture: 1 },
    { name: 'Opaque reflected glass', texture: 2 }, { name: 'Oak staves, sleepers and bench', texture: 3 },
    { name: 'Korean labels and rooms behind opaque glazing', texture: 4 }, { name: 'Korean roundhouse signboard', texture: 5 },
    ...['ivory', 'clay', 'teal', 'navy', 'charcoal', 'brass', 'steel', 'sage', 'mint', 'butter', 'sand', 'peach', 'white'].map((key) => ({ name: key, color: rgb(P[key]) })),
  ];
  return { materials, textures, bake: { rays: 48, far: .85, strength: .42 } };
}
