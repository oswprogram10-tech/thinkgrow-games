// Two-storey neighbourhood bicycle workshop, hipped clay roof, rooftop bicycle and side velodrome.
// The entry surround and push bar meet the catalogue entrance at (0, 2.45), facing +z.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture, glassTexture, woodTexture, drawing } from '../../style.mjs';

const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, hex(v)]));
const MAT = { plaster: 0, brick: 1, roof: 2, glass: 3, art: 4, wood: 5, ivory: 6, teal: 7, mint: 8, butter: 9, clay: 10, navy: 11, charcoal: 12, steel: 13, sage: 14, sand: 15, peach: 16, white: 17 };
const soft = { seg: 1, res: 100 };
const rects = {
  title: [0, 0, 512, 124], display: [0, 132, 256, 228], open: [386, 132, 126, 60],
  track: [264, 200, 248, 54], services: [264, 262, 144, 180], number: [416, 262, 96, 60],
  recycling: [416, 330, 96, 54], side: [264, 450, 248, 62], map: [0, 368, 256, 144],
};

function part(material, positions, normals, uvs, indices, nonOccluding = false) {
  const min = [0, 1, 2].map((k) => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map((k) => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const result = { material, positions, normals, uvs, indices, box: { min, max }, ...(nonOccluding ? { decal: true } : {}) };
  allParts().push(result);
  return result;
}

function picture(key, x, y, z, w, h, facing = '+z') {
  const p = decal(MAT.art, x, y, z, w, h, facing);
  const [u, v, tw, th] = rects[key];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + 1 + n * (th - 2) : u + 1 + n * (tw - 2)) / 512);
  return p;
}

function rod(material, a, b, radius = 0.025, seg = 6) {
  const v = b.map((n, i) => n - a[i]);
  const length = Math.hypot(...v);
  const p = cylinder(material, 0, 0, 0, radius, length, { caps: false, seg, res: 100 });
  transform(p, {
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI,
    move: a.map((n, i) => (n + b[i]) / 2),
  });
  return p;
}

function wheel(material, x, y, z, radius, tube, segments = 24, tubeSegments = 5) {
  const pos = [], norm = [], uv = [], idx = [];
  for (let i = 0; i <= segments; i++) {
    const a = i / segments * Math.PI * 2;
    for (let j = 0; j <= tubeSegments; j++) {
      const b = j / tubeSegments * Math.PI * 2, r = radius + Math.cos(b) * tube;
      pos.push(x + Math.cos(a) * r, y + Math.sin(a) * r, z + Math.sin(b) * tube);
      norm.push(Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b));
      uv.push(i / segments, j / tubeSegments);
      if (i < segments && j < tubeSegments) {
        const k = i * (tubeSegments + 1) + j;
        idx.push(k, k + tubeSegments + 2, k + 1, k, k + tubeSegments + 1, k + tubeSegments + 2);
      }
    }
  }
  return part(material, pos, norm, uv, idx, true);
}

// A sloping annular ribbon; used for a real banked track and its painted lane lines.
function oval(material, x, z, rx0, rz0, y0, rx1, rz1, y1, segments = 48, start = 0, end = Math.PI * 2) {
  const pos = [], norm = [], uv = [], idx = [];
  for (let i = 0; i <= segments; i++) {
    const a = start + i / segments * (end - start), ca = Math.cos(a), sa = Math.sin(a);
    const nx = -(y1 - y0) * ca, nz = -(y1 - y0) * sa, ny = Math.hypot(rx1 - rx0, rz1 - rz0), len = Math.hypot(nx, ny, nz);
    for (const [j, rx, rz, y] of [[0, rx0, rz0, y0], [1, rx1, rz1, y1]]) {
      pos.push(x + rx * ca, y, z + rz * sa); norm.push(nx / len, ny / len, nz / len); uv.push(i / segments * 4, j * .4);
    }
    if (i < segments) { const k = i * 2; idx.push(k, k + 3, k + 1, k, k + 2, k + 3); }
  }
  return part(material, pos, norm, uv, idx, true);
}

function roofFace(material, corners) {
  const pos = [], norm = [], uv = [], idx = [], n = 5;
  const a = corners[0], b = corners[1], c = corners[3];
  const ab = b.map((p, k) => p - a[k]), ac = c.map((p, k) => p - a[k]);
  const normal = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
  const len = Math.hypot(...normal);
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const u = i / n, v = j / n;
    const p = [0, 1, 2].map((k) => (1 - v) * ((1 - u) * corners[0][k] + u * corners[1][k]) + v * ((1 - u) * corners[3][k] + u * corners[2][k]));
    pos.push(...p); norm.push(...normal.map((p) => p / len)); uv.push(u * 2.5, v * 1.4);
    if (i < n && j < n) { const k = j * (n + 1) + i; idx.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1); }
  }
  return part(material, pos, norm, uv, idx);
}

function window(x, y, z, w, h, facing = '+z', display = false) {
  const side = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const makeBox = (mat, dx, dy, out, ww, hh, dd) => side
    ? box(mat, x + sign * out, y + dy, z - sign * dx, dd, hh, ww)
    : box(mat, x + sign * dx, y + dy, z + sign * out, ww, hh, dd);
  makeBox(MAT.navy, 0, 0, .008, w + .12, h + .12, .045);
  if (display) picture('display', x, y, z + sign * .036, w, h, facing);
  else decal(MAT.glass, x + (side ? sign * .035 : 0), y, z + (side ? 0 : sign * .035), w, h, facing);
  for (const dx of [-w / 2, w / 2]) makeBox(MAT.ivory, dx, 0, .058, .065, h + .12, .075);
  for (const dy of [-h / 2, h / 2]) makeBox(MAT.ivory, 0, dy, .058, w + .12, .065, .075);
  if (!display) makeBox(MAT.teal, 0, 0, .073, .035, h, .045);
  makeBox(MAT.sand, 0, -h / 2 - .07, .08, w + .24, .07, .19);
}

function plant(x, z, size = 1) {
  cylinder(MAT.clay, x, .18 + .13 * size, z, .14 * size, .26 * size, { seg: 8, res: 100 });
  cylinder(MAT.sand, x, .18 + .25 * size, z, .16 * size, .055 * size, { seg: 8, res: 100 });
  cylinder(MAT.charcoal, x, .18 + .281 * size, z, .125 * size, .012, { seg: 8, res: 100 });
  for (const [dx, dy, dz, r] of [[-.07, .36, .01, .115], [.07, .41, -.025, .13], [0, .52, .025, .10]]) {
    const p = cylinder(MAT.sage, x + dx * size, .18 + dy * size, z + dz * size, r * size, .12 * size, { seg: 7, res: 100 });
    transform(p, { rotZ: dx * 250, about: [x + dx * size, .18 + dy * size, z + dz * size] });
  }
  rod(MAT.teal, [x - .04 * size, .18 + .46 * size, z], [x - .04 * size, .18 + .65 * size, z], .009, 5);
  cylinder(MAT.peach, x - .04 * size, .18 + .65 * size, z, .057 * size, .045 * size, { seg: 7, res: 100 });
  cylinder(MAT.butter, x - .04 * size, .18 + .676 * size, z, .022 * size, .012, { seg: 6, res: 100 });
}

async function artwork() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
    <rect width="512" height="512" fill="${C.ivory}"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${C.navy}">
      <rect x="3" y="3" width="506" height="118" rx="13" fill="${C.ivory}" stroke="${C.teal}" stroke-width="6"/>
      <text x="256" y="59" font-size="52" font-weight="bold">자전거 공방</text>
      <text x="256" y="102" font-size="36">&amp; 벨로드롬 트랙</text>
      <g transform="translate(0 132)">
        <rect width="256" height="228" fill="${C.navy}"/>
        <rect x="9" y="14" width="238" height="127" rx="4" fill="${C.teal}"/>
        <path d="M20 37H236M20 69H236M20 101H236" stroke="${C.mint}" stroke-width="2"/>
        <path d="M44 0V25M151 0V25" stroke="${C.charcoal}" stroke-width="4"/>
        <path d="M27 27Q44 5 61 27ZM134 27Q151 5 168 27Z" fill="${C.butter}"/>
        <g fill="none" stroke="${C.charcoal}" stroke-width="8"><circle cx="53" cy="73" r="22"/><circle cx="111" cy="73" r="22"/></g>
        <g fill="${C.peach}" stroke="${C.ivory}" stroke-width="3"><path d="M168 64Q187 30 207 64Z"/><path d="M209 64Q224 37 240 64Z"/></g>
        <rect x="20" y="112" width="218" height="13" rx="3" fill="${hex(WOODS.oak.base)}"/>
        <path d="M35 124V213M222 124V213" stroke="${C.sand}" stroke-width="9"/>
        <g fill="${C.butter}"><rect x="176" y="90" width="8" height="21"/><rect x="190" y="94" width="8" height="17"/><rect x="204" y="88" width="8" height="23"/></g>
        <g fill="none" stroke-linejoin="round"><circle cx="60" cy="174" r="32" stroke="${C.charcoal}" stroke-width="9"/><circle cx="193" cy="174" r="32" stroke="${C.charcoal}" stroke-width="9"/>
          <circle cx="60" cy="174" r="27" stroke="${C.ivory}" stroke-width="3"/><circle cx="193" cy="174" r="27" stroke="${C.ivory}" stroke-width="3"/>
          <path d="M60 174L94 119L125 174ZM94 119H176L125 174M176 119L193 174M176 119L171 103H192M94 119L90 104H110" stroke="${C.peach}" stroke-width="8"/>
          <path d="M87 104H111" stroke="${C.charcoal}" stroke-width="7"/>
        </g>
        <path d="M8 11H33L139 222H113ZM151 10H169L248 167V201Z" fill="${C.sky}" opacity=".19"/>
        <path d="M6 4V224M250 4V224" stroke="${C.cream}" stroke-width="8"/>
      </g>
      <rect x="388" y="134" width="122" height="56" rx="6" fill="${C.butter}" stroke="${C.teal}" stroke-width="3"/>
      <text x="449" y="174" font-size="32">영업중</text>
      <rect x="264" y="200" width="248" height="54" fill="${C.butter}"/>
      <text x="388" y="238" font-size="35" font-weight="bold">벨로드롬</text>
      <g transform="translate(264 262)">
        <rect width="144" height="180" rx="8" fill="${C.navy}"/>
        <rect x="5" y="5" width="134" height="170" rx="6" fill="none" stroke="${C.ivory}" stroke-width="2"/>
        <text x="72" y="34" font-size="25" fill="${C.butter}">자전거 수리</text>
        <circle cx="72" cy="78" r="25" fill="none" stroke="${C.mint}" stroke-width="4"/>
        <path d="M47 78H97M72 53V103M54 60L90 96M54 96L90 60" stroke="${C.mint}" stroke-width="2"/>
        <text x="72" y="131" font-size="22" fill="${C.ivory}">공기 주입</text>
        <text x="72" y="160" font-size="21" fill="${C.ivory}">수리 · 대여</text>
      </g>
      <rect x="416" y="262" width="96" height="60" rx="7" fill="${C.navy}"/>
      <text x="464" y="304" font-size="33" fill="${C.ivory}">12-3</text>
      <rect x="416" y="330" width="96" height="54" fill="${C.mint}"/>
      <text x="464" y="366" font-size="22">분리수거</text>
      <rect x="264" y="450" width="248" height="62" rx="6" fill="${C.teal}"/>
      <text x="388" y="492" font-size="34" fill="${C.ivory}">수리 · 대여</text>
      <g transform="translate(0 368)">
        <rect width="256" height="144" fill="${C.cream}"/>
        <rect x="5" y="5" width="246" height="134" rx="7" fill="none" stroke="${C.teal}" stroke-width="3"/>
        <text x="128" y="31" font-size="22">우리 동네 한 바퀴</text>
        <path d="M37 105L63 58L109 75L155 53L218 89L170 119L118 105Z" fill="none" stroke="${C.sage}" stroke-width="14" stroke-linejoin="round"/>
        <path d="M37 105L63 58L109 75L155 53L218 89L170 119L118 105Z" fill="none" stroke="${C.ivory}" stroke-width="3" stroke-dasharray="5 5"/>
        <circle cx="37" cy="105" r="8" fill="${C.clay}"/><circle cx="155" cy="53" r="6" fill="${C.teal}"/><circle cx="218" cy="89" r="6" fill="${C.teal}"/>
      </g>
    </g>
  </svg>`, 512, 512);
}

export default async function make(row) {
  const B = MAT;
  const front = 1.80, back = -1.82, left = -2.25, right = .90, cx = (left + right) / 2;
  // The plinth retains the original full, centred paved footprint, without extending into the street.
  roundedBox(B.sand, 0, .065, 0, row.w, .13, row.d, .055, soft);
  box(B.ivory, 0, .15, 0, row.w - .12, .04, row.d - .12);
  for (const x of [-1.75, -.88, 0, .88, 1.75]) box(B.sand, x, .171, -2.13, .012, .003, .42);
  for (const z of [-1.7, -.86, 0, .86, 1.7]) box(B.sand, 2.48, .171, z, .22, .003, .012);

  // Cream rendered two-storey block with a warm brick kick wall and mint shop trim.
  box(B.plaster, cx, 1.88, -.01, 3.15, 3.42, 3.62, { res: .85, uv: 2 });
  box(B.brick, cx, .43, -.01, 3.17, .50, 3.64, { uv: 1.4 });
  box(B.teal, cx, .235, -.01, 3.21, .12, 3.68);
  box(B.butter, cx, 2.49, -.01, 3.22, .11, 3.69);
  box(B.ivory, cx, 3.51, -.01, 3.24, .13, 3.72);
  for (const x of [left + .07, right - .07]) for (const z of [back + .06, front - .06]) box(B.ivory, x, 1.45, z, .13, 1.93, .13);

  // A real shallow hipped roof, retaining the red-clay silhouette and teal eaves.
  box(B.teal, cx, 3.59, -.01, 3.53, .08, 3.98);
  const a = [-2.44, 3.63, 1.98], b = [1.09, 3.63, 1.98], c = [1.09, 3.63, -2.0], d = [-2.44, 3.63, -2.0];
  const e = [-1.39, 4.10, .41], f = [.04, 4.10, .41], g = [.04, 4.10, -.43], h = [-1.39, 4.10, -.43];
  roofFace(B.roof, [a, b, f, e]); roofFace(B.roof, [b, c, g, f]); roofFace(B.roof, [c, d, h, g]); roofFace(B.roof, [d, a, e, h]);
  box(B.roof, cx, 4.08, -.01, 1.43, .06, .84);
  for (const [u, v] of [[a, e], [b, f], [c, g], [d, h]]) rod(B.clay, u.map((n, i) => n + (i === 1 ? .015 : 0)), v.map((n, i) => n + (i === 1 ? .015 : 0)), .025, 6);

  // Three upstairs front windows, rear studio windows, and a window overlooking the track.
  for (const x of [-1.74, -.675, .39]) window(x, 3.265, front + .012, .61, .42);
  for (const x of [-1.57, -.12]) window(x, 3.15, back - .012, .73, .55, '-z');
  window(right + .012, 3.14, -.39, .78, .56, '+x');
  window(left - .012, 3.14, .40, .81, .56, '-x');
  window(-1.48, 1.30, front + .012, 1.23, 1.26, '+z', true);
  window(.70, 1.17, front + .012, .24, 1.00);

  // Projecting glazed entry: the surround and the outer push bar stop exactly at the entrance plane.
  box(B.sand, 0, .20, 2.20, 1.14, .06, .50);
  box(B.ivory, 0, .26, 2.13, 1.02, .06, .50);
  box(B.teal, 0, .305, 2.18, .92, .03, .50);
  for (const x of [-.49, .49]) {
    box(B.teal, x, 1.26, 2.12, .085, 1.91, .66);
    decal(B.glass, x + Math.sign(x) * .044, 1.29, 2.11, .48, 1.63, x > 0 ? '+x' : '-x');
  }
  box(B.teal, 0, 2.19, 2.12, 1.06, .10, .66);
  box(B.navy, 0, 1.23, 2.396, .89, 1.82, .026);
  decal(B.glass, 0, 1.38, 2.411, .79, 1.40, '+z');
  box(B.teal, 0, .47, 2.42, .88, .30, .04);
  for (const x of [-.42, .42]) box(B.ivory, x, 1.25, 2.425, .048, 1.87, .05);
  for (const y of [.32, 2.17]) box(B.ivory, 0, y, 2.425, .88, .045, .05);
  box(B.steel, .17, 1.11, 2.439, .36, .035, .022);
  picture('open', 0, 1.63, 2.44, .43, .205);
  picture('number', .70, 2.03, 1.862, .25, .155);
  box(B.navy, -.62, 1.94, 2.04, .14, .23, .13);
  box(B.butter, -.62, 1.94, 2.115, .11, .15, .045);
  box(B.navy, -.62, 2.08, 2.06, .22, .055, .20);

  // Pitched striped awning, valance, and framed Korean shop sign.
  for (let i = 0; i < 11; i++) {
    const x = -2.285 + (i + .5) * 3.22 / 11, mat = i % 2 ? B.ivory : B.teal;
    const p = box(mat, x, 2.33, 2.08, 3.22 / 11, .045, .57);
    transform(p, { rotX: 15, about: [x, 2.33, 2.08] });
    box(mat, x, 2.21, 2.355, 3.22 / 11, .14, .04);
  }
  for (const x of [-2.20, .84]) rod(B.ivory, [x, 1.99, 1.86], [x, 2.27, 2.32], .022);
  roundedBox(B.teal, cx, 2.68, 1.89, 3.30, .50, .16, .045, soft);
  picture('title', cx, 2.68, 1.974, 3.17, .455);

  // Large bicycle sculpture on the original roof sign plinth; tyres are hollow and spoked on both faces.
  box(B.navy, cx, 4.17, -.01, 1.93, .14, .46);
  for (const x of [-1.28, .03]) {
    wheel(B.charcoal, x, 4.64, -.01, .413, .047, 24);
    wheel(B.butter, x, 4.64, .004, .352, .035, 24, 4);
    cylinder(B.teal, x, 4.64, -.01, .105, .13, { axis: 'z', seg: 10, res: 100 });
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      rod(B.ivory, [x, 4.64, .025], [x + Math.cos(a) * .338, 4.64 + Math.sin(a) * .338, .025], .012, 5);
    }
  }
  const crank = [-.70, 4.59, -.01], saddle = [-.98, 5.16, -.01], head = [-.12, 5.16, -.01];
  for (const [a, b] of [[[-1.28, 4.64, -.01], saddle], [saddle, crank], [crank, [-1.28, 4.64, -.01]], [crank, head], [head, saddle], [head, [.03, 4.64, -.01]], [head, [-.20, 5.52, -.01]], [saddle, [-1.04, 5.34, -.01]]]) rod(B.teal, a, b, .043, 8);
  roundedBox(B.charcoal, -1.06, 5.36, -.01, .43, .09, .19, .03, soft);
  roundedBox(B.ivory, -.19, 5.56, -.01, .47, .08, .17, .025, soft);
  rod(B.steel, [-.7, 4.59, .07], [-.53, 4.48, .07], .022);
  box(B.charcoal, -.49, 4.48, .07, .16, .05, .12);

  // Small velodrome: warm timber banking, clay perimeter, sage infield, and a butter-yellow start gantry.
  const tx = 1.76, tz = .19;
  const field = cylinder(B.sage, tx, .2075, tz, .84, .075, { seg: 40, res: 100 });
  for (let i = 0; i < field.positions.length; i += 3) {
    field.positions[i] = tx + (field.positions[i] - tx) * (.49 / .84);
    const nx = field.normals[i] / (.49 / .84), ny = field.normals[i + 1], nz = field.normals[i + 2], len = Math.hypot(nx, ny, nz) || 1;
    field.normals[i] = nx / len; field.normals[i + 1] = ny / len; field.normals[i + 2] = nz / len;
  }
  field.box.min[0] = tx - .49; field.box.max[0] = tx + .49;
  oval(B.clay, tx, tz, .79, 1.14, .445, .79, 1.14, .18);
  oval(B.wood, tx, tz, .50, .85, .25, .76, 1.11, .43);
  oval(B.ivory, tx, tz, .50, .85, .255, .522, .872, .270);
  oval(B.butter, tx, tz, .698, 1.048, .391, .719, 1.069, .406);
  oval(B.clay, tx, tz, .75, 1.10, .428, .79, 1.14, .445);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2;
    oval(B.ivory, tx, tz, .604, .954, .328, .622, .972, .341, 1, a, a + .13);
  }
  // A checker stripe follows the banking instead of floating above the bowl.
  for (let j = 0; j < 4; j++) for (let i = 0; i < 2; i++) {
    const z0 = .862 + j * .060, z1 = z0 + .060;
    const y0 = .25 + (z0 - .85) / .26 * .18 + .006, y1 = .25 + (z1 - .85) / .26 * .18 + .006;
    const x0 = tx - .065 + i * .065, x1 = x0 + .065;
    const normal = [0, .822, -.569];
    part((i + j) % 2 ? B.ivory : B.navy,
      [x0, y1, tz + z1, x1, y1, tz + z1, x1, y0, tz + z0, x0, y0, tz + z0],
      [...normal, ...normal, ...normal, ...normal], [0, 0, 1, 0, 1, 1, 0, 1], [0, 1, 2, 0, 2, 3], true);
  }
  for (const x of [1.05, 2.47]) {
    box(B.ivory, x, .22, -.66, .19, .09, .22);
    box(B.teal, x, .94, -.66, .08, 1.39, .09);
  }
  box(B.butter, tx, 1.67, -.66, 1.66, .26, .17);
  picture('track', tx, 1.67, -.568, 1.54, .24);
  for (const x of [1.09, 2.43]) rod(B.teal, [x, 1.24, -.66], [x + (x < tx ? .32 : -.32), 1.54, -.66], .024);

  // Courtyard repair station on the formerly blank side wall, with a hung spare tyre.
  box(B.teal, right + .056, 2.10, -.04, .11, .43, 1.62);
  picture('side', right + .114, 2.10, -.04, 1.50, .35, '+x');
  const spare = wheel(B.charcoal, 0, 0, 0, .235, .031, 20, 4);
  transform(spare, { rotY: 90, move: [right + .105, 1.35, -.12] });
  rod(B.steel, [right + .02, 1.61, -.12], [right + .16, 1.61, -.12], .018);
  box(B.navy, 1.43, .20, 1.78, .28, .055, .20);
  rod(B.clay, [1.43, .22, 1.78], [1.43, .84, 1.78], .039, 8);
  rod(B.steel, [1.43, .78, 1.78], [1.43, .97, 1.78], .016);
  rod(B.charcoal, [1.29, .98, 1.78], [1.57, .98, 1.78], .025, 8);
  for (const [a, b] of [
    [[1.46, .73, 1.78], [1.63, .62, 1.78]], [[1.63, .62, 1.78], [1.64, .31, 1.78]],
    [[1.64, .31, 1.78], [1.58, .24, 1.78]], [[1.58, .24, 1.78], [1.53, .37, 1.78]],
  ]) rod(B.charcoal, a, b, .014, 5);

  // One real parked town bicycle with tyre rings, spokes, saddle, handlebar, crank and mudguards.
  const bx = -1.51, by = .435, bz = 2.12;
  for (const dx of [-.35, .35]) {
    wheel(B.charcoal, bx + dx, by, bz, .235, .020, 18, 4);
    wheel(B.ivory, bx + dx, by, bz + .003, .207, .011, 18, 4);
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      rod(B.steel, [bx + dx, by, bz], [bx + dx + Math.cos(a) * .20, by + Math.sin(a) * .20, bz], .006, 4);
    }
  }
  const bikePoints = { rear: [bx - .35, by, bz], front: [bx + .35, by, bz], crank: [bx, by - .015, bz], seat: [bx - .16, by + .35, bz], head: [bx + .23, by + .35, bz] };
  for (const [a, b] of [['rear', 'seat'], ['seat', 'crank'], ['crank', 'rear'], ['seat', 'head'], ['head', 'crank'], ['head', 'front']]) rod(B.mint, bikePoints[a], bikePoints[b], .019);
  rod(B.steel, bikePoints.seat, [bx - .17, by + .44, bz], .013);
  rod(B.steel, bikePoints.head, [bx + .20, by + .48, bz], .013);
  box(B.charcoal, bx - .19, by + .455, bz, .20, .045, .11);
  rod(B.charcoal, [bx + .20, by + .48, bz - .10], [bx + .20, by + .48, bz + .10], .018);
  rod(B.steel, [bx, by - .015, bz], [bx + .10, by - .09, bz + .025], .012);
  box(B.charcoal, bx + .10, by - .09, bz + .025, .11, .025, .08);
  rod(B.steel, [bx - .20, .18, bz - .11], [bx, by - .015, bz], .012);
  // Two compact inverted-U parking hoops leave the entry clear.
  for (const x of [-2.25, -.93]) {
    for (const z of [1.96, 2.27]) rod(B.steel, [x, .18, z], [x, .65, z], .022);
    rod(B.steel, [x, .65, 1.96], [x, .65, 2.27], .022);
  }

  // A-frame service chalkboard and planters flank the entrance.
  for (const x of [.68, 1.08]) {
    const p = box(B.wood, x, .60, 2.03, .045, .81, .05);
    transform(p, { rotX: -13, about: [x, .60, 2.03] });
    const q = box(B.wood, x, .60, 1.83, .045, .81, .05);
    transform(q, { rotX: 13, about: [x, .60, 1.83] });
  }
  const board = box(B.wood, .88, .66, 2.05, .48, .65, .045);
  const face = picture('services', .88, .66, 2.075, .42, .59);
  transform(board, { rotX: -13, about: [.88, .66, 2.05] }); transform(face, { rotX: -13, about: [.88, .66, 2.05] });
  plant(-2.40, 1.29, .85); plant(2.31, 1.84, .85);

  // Rear workshop life: a route map, small service door, bench, recycling bin, AC and rainwater goods.
  box(B.navy, -1.58, 1.04, back - .025, .73, 1.68, .06);
  box(B.teal, -1.58, 1.04, back - .061, .65, 1.59, .025);
  decal(B.glass, -1.58, 1.40, back - .077, .44, .55, '-z');
  box(B.steel, -1.79, 1.04, back - .086, .035, .16, .025);
  box(B.wood, -.22, 1.30, back - .025, 1.37, .82, .06);
  picture('map', -.22, 1.30, back - .06, 1.29, .73, '-z');
  for (const x of [1.14, 2.13]) for (const z of [-1.79, -2.13]) box(B.navy, x, .39, z, .065, .43, .065);
  for (const z of [-1.81, -1.96, -2.11]) box(B.wood, 1.635, .62, z, 1.27, .075, .12);
  for (const y of [.86, 1.03]) box(B.wood, 1.635, y, -2.16, 1.27, .115, .045);
  for (const x of [1.14, 2.13]) rod(B.navy, [x, .56, -2.16], [x, 1.10, -2.16], .023);
  box(B.teal, 2.38, .44, -1.14, .34, .53, .35);
  box(B.navy, 2.38, .73, -1.14, .39, .06, .40);
  box(B.charcoal, 2.38, .74, -1.14, .21, .065, .12);
  picture('recycling', 2.38, .48, -1.322, .28, .16, '-z');
  for (const y of [2.15, 2.62]) box(B.steel, left - .12, y, -.80, .24, .045, .76);
  box(B.ivory, left - .13, 2.39, -.80, .25, .44, .69);
  cylinder(B.navy, left - .263, 2.39, -.77, .145, .018, { axis: 'x', seg: 12, res: 100 });
  cylinder(B.steel, left - .276, 2.39, -.77, .060, .02, { axis: 'x', seg: 8, res: 100 });
  for (const y of [2.30, 2.36, 2.42, 2.48]) box(B.steel, left - .282, y, -.77, .013, .012, .25);
  for (const [x, z] of [[right + .055, back + .05], [left - .055, front - .10]]) {
    rod(B.teal, [x, .31, z], [x, 3.58, z], .035, 8);
    for (const y of [.48, 1.83, 3.19]) box(B.steel, x, y, z, .095, .045, .095);
  }
  cylinder(B.steel, -.10, 4.03, -.88, .09, .43, { seg: 8, res: 100 });
  box(B.navy, -.10, 4.26, -.88, .28, .06, .28);
  plant(-2.25, -2.13, .87);
  // A drain grating in the side yard.
  box(B.steel, 1.63, .176, 1.66, .41, .012, .16);
  for (let i = 0; i < 7; i++) box(B.navy, 1.47 + i * .053, .184, 1.66, .018, .006, .13);

  const textures = [
    await plasterTexture(P.cream, { size: 256 }),
    await brickTexture(P.peach, { size: 256, rows: 9, mortar: P.cream }),
    await roofTexture(P.clay, { size: 256, rows: 10 }),
    await glassTexture({ tint: P.sky, size: 128 }),
    await artwork(),
    await woodTexture('oak', { size: 128, marks: false }),
  ];
  const materials = [
    { name: 'Warm cream render', texture: 0 }, { name: 'Pale neighbourhood brick', texture: 1 },
    { name: 'Hipped clay tile roof', texture: 2 }, { name: 'Opaque reflective shop glass', texture: 3 },
    { name: 'Korean signs and workshop window artwork', texture: 4 }, { name: 'Oak track and joinery', texture: 5 },
    ...['ivory', 'teal', 'mint', 'butter', 'clay', 'navy', 'charcoal', 'steel', 'sage', 'sand', 'peach', 'white'].map((name) => ({ name, color: [...P[name].map((v) => v / 255), 1] })),
  ];
  return { materials, textures, bake: { rays: 48, far: .75, strength: .42 } };
}
