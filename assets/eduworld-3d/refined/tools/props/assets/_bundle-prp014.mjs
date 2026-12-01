// Healthcare room modules. The original three-wall shells, furniture locations,
// wheelchair wheel planes and +z openings are deliberately retained.
import { roundedBox, box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, paintTexture, fabricTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';

const M = { ivory: 0, cream: 1, teal: 2, mint: 3, navy: 4, rubber: 5,
  steel: 6, linen: 7, wood: 8, butter: 9, peach: 10, paper: 11,
  sky: 12, print: 13, sage: 14, blanket: 15, sand: 16 };
const rgb = c => [...c.map(v => v / 255), 1];
const css = c => `rgb(${c.join(',')})`;
const round = (m, x, y, z, w, h, d, r = .012, res = 20) =>
  roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res, uv: .55 });
const flat = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: .55 });
const cyl = (m, x, y, z, r, l, axis = 'y', seg = 12) =>
  cylinder(m, x, y, z, r, l, { axis, seg, res: 20, uv: .4 });

// A small low-poly torus, also used for hand rims and the sterilizer hatch seal.
function ring(m, x, y, z, major, minor, axis = 'z', n = 24, k = 6) {
  const positions = [], normals = [], uvs = [], indices = [];
  const orient = (a, b, c) => axis === 'x' ? [c, a, b] : axis === 'y' ? [b, c, a] : [a, b, c];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= k; j++) {
    const a = i * 2 * Math.PI / n, b = j * 2 * Math.PI / k;
    const q = orient((major + minor * Math.cos(b)) * Math.cos(a),
      (major + minor * Math.cos(b)) * Math.sin(a), minor * Math.sin(b));
    const normal = orient(Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b));
    positions.push(q[0] + x, q[1] + y, q[2] + z);
    normals.push(...normal); uvs.push(i / n, j / k);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
    const a = i * (k + 1) + j, b = a + k + 1;
    indices.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const part = { material: m, positions, normals, uvs, indices, box: {
    min: [0, 1, 2].map(q => Math.min(...positions.filter((_, i) => i % 3 === q))),
    max: [0, 1, 2].map(q => Math.max(...positions.filter((_, i) => i % 3 === q))) } };
  allParts().push(part); return part;
}

function rod(m, a, b, radius = .014, sides = 8) {
  const v = b.map((q, i) => q - a[i]), len = Math.hypot(...v);
  // Rod ends disappear inside their joints; omitting caps saves hidden geometry.
  const part = cylinder(m, 0, 0, 0, radius, len, { axis: 'y', seg: sides, caps: false, res: 20 });
  transform(part, { rotX: Math.acos(v[1] / len) * 180 / Math.PI });
  transform(part, { rotY: Math.atan2(v[0], v[2]) * 180 / Math.PI,
    move: a.map((q, i) => (q + b[i]) / 2) });
  return part;
}

function faceDot(m, x, y, z, radius = .009, facing = '+z') {
  const sign = facing === '-z' ? -1 : 1;
  const positions = [x, y, z], normals = [0, 0, sign], uvs = [.5, .5], indices = [];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    positions.push(x + sign * radius * Math.cos(a), y + radius * Math.sin(a), z);
    normals.push(0, 0, sign); uvs.push(.5 + .5 * Math.cos(a), .5 + .5 * Math.sin(a));
    indices.push(0, i + 1, (i + 1) % 6 + 1);
  }
  allParts().push({ material: m, positions, normals, uvs, indices, decal: true,
    box: { min: [x - radius, y - radius, z - .001], max: [x + radius, y + radius, z + .001] } });
}

// All Korean lettering and equipment graphics share this same compact atlas.
// Rectangles are [x, y, width, height] in its 512 x 512 image.
const CELLS = {
  care: [0, 0, 256, 128], repair: [256, 0, 256, 128],
  sterile: [0, 128, 256, 128], tools: [256, 128, 256, 128],
  supplies: [0, 256, 256, 128], inspected: [256, 256, 256, 128],
  monitor: [0, 384, 256, 128], chart: [256, 384, 128, 128], meter: [384, 384, 128, 128],
};
function label(cell, x, y, z, w, h, facing = '+z') {
  const part = decal(M.print, x, y, z, w, h, facing), [u, v, a, b] = CELLS[cell];
  part.uvs = part.uvs.map((q, i) => i % 2 ? (v + q * b) / 512 : (u + q * a) / 512);
  return part;
}

async function atlasTexture() {
  const C = Object.fromEntries(Object.entries(P).map(([k, c]) => [k, css(c)]));
  const text = (x, y, t, size = 26, fill = C.navy, extra = '') =>
    `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}" ${extra}>${t}</text>`;
  const card = (x, y, title, subtitle, accent = C.teal) =>
    `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${C.ivory}"/><rect x="5" y="5" width="246" height="118" rx="10" fill="none" stroke="${accent}" stroke-width="5"/><rect x="17" y="20" width="8" height="86" rx="4" fill="${accent}"/>${text(42, 56, title, 31)}${text(42, 94, subtitle, 19)}</g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    ${card(0, 0, '집중치료', '손 위생 먼저', C.teal)}
    ${card(256, 0, '피팅·수리', '편안한 이동', C.teal)}
    ${card(0, 128, '멸균 관리', '준비 · 확인', C.sky)}
    ${card(256, 128, '공구 정리', '사용 후 제자리', C.butter)}
    ${card(0, 256, '준비 물품', '거즈 · 붕대', C.mint)}
    ${card(256, 256, '점검 완료', '안전하게 이동해요', C.mint)}
    <g transform="translate(0 384)"><rect width="256" height="128" rx="4" fill="${C.navy}"/>
      ${text(12, 24, 'SpO₂', 17, C.ivory)}${text(190, 24, 'bpm', 16, C.ivory)}
      ${text(13, 66, '98', 40, C.mint)}${text(181, 66, '72', 36, C.butter)}
      <path d="M9 94H36L44 86 52 105 61 78 70 96H100L110 90 118 98H143L151 88 161 106 171 76 182 94H247" fill="none" stroke="${C.mint}" stroke-width="3"/>
      <path d="M12 117H245" stroke="${C.sky}" stroke-width="2"/></g>
    <g transform="translate(256 384)"><rect width="128" height="128" fill="${C.ivory}"/>
      <rect x="5" y="6" width="118" height="116" rx="5" fill="none" stroke="${C.teal}" stroke-width="3"/>
      ${text(12, 31, '확인 기록', 21)}${text(12, 58, '01 청결', 16)}${text(12, 85, '02 준비', 16)}${text(12, 112, '03 안전', 16)}
      <path d="M98 51l5 5 10-15M98 78l5 5 10-15M98 105l5 5 10-15" fill="none" stroke="${C.teal}" stroke-width="3"/></g>
    <g transform="translate(384 384)"><rect width="128" height="128" fill="${C.navy}"/>
      ${text(10, 26, '전압 확인', 19, C.ivory)}${text(9, 69, '24.0', 34, C.mint)}${text(104, 68, 'V', 19, C.ivory)}
      <rect x="12" y="90" width="103" height="23" rx="3" fill="none" stroke="${C.ivory}" stroke-width="2"/>
      <path d="M22 95v13M40 95v13M58 95v13M76 95v13M94 95v13" stroke="${C.mint}" stroke-width="11"/></g>
    </svg>`;
  return drawing(svg, 512, 512);
}

function shell({ w, d, h }, isCare) {
  // Catalog bounds come only from the original floor and three wall segments.
  round(M.cream, 0, .05, 0, w, .1, d, .012, .7);
  round(M.cream, 0, (h + .1) / 2, -d / 2 + .05, w, h - .1, .1, .012, .75);
  round(M.cream, -w / 2 + .05, (h + .1) / 2, 0, .1, h - .1, d, .012, .75);
  round(M.cream, w / 2 - .05, (h + .1) / 2, -d / 4, .1, h - .1, d / 2, .012, .75);
  // Washable skirting and a teal protective rail on the room's inner faces.
  for (const [y, height, mat] of [[.165, .12, M.sand], [.59, .065, M.teal]]) {
    round(mat, 0, y, -d / 2 + .111, w - .21, height, .022, .006);
    round(mat, -w / 2 + .111, y, 0, .022, height, d - .21, .006);
    round(mat, w / 2 - .111, y, -d / 4, .022, height, d / 2 - .11, .006);
  }
  // Very thin, warm tile joints do not add surface clutter.
  for (let x = -w / 2 + .8; x < w / 2 - .2; x += .8)
    flat(M.sand, x, .1006, 0, .007, .001, d - .19);
  for (let z = -d / 2 + .8; z < d / 2 - .2; z += .8)
    flat(M.sand, 0, .1006, z, w - .19, .001, .007);
  const signX = isCare ? -1 : -.65, signZ = -d / 2 + .105;
  round(M.teal, signX, 1.38, signZ + .014, isCare ? 1.07 : 1.18, .29, .025, .015);
  label(isCare ? 'care' : 'repair', signX, 1.38, signZ + .028, isCare ? 1.01 : 1.12, .255);
}

function pull(x, y, z, width = .16) {
  for (const s of [-1, 1]) flat(M.steel, x + s * (width / 2 - .012), y, z, .021, .025, .033);
  round(M.steel, x, y, z + .019, width, .023, .023, .008);
}

function bench(x, z, width, wood = false) {
  round(wood ? M.wood : M.cream, x, .765, z, width, .09, .68, .022);
  const spread = width * .4;
  for (const s of [-1, 1]) {
    round(M.teal, x + s * spread, .41, z, .07, .62, .54, .012);
    round(M.rubber, x + s * spread, .119, z, .082, .038, .55, .01);
  }
  round(M.teal, x, .38, z, width - .12, .045, .48, .01);
  flat(M.navy, x, .682, z + .275, width - .14, .042, .025);
  round(M.ivory, x, .676, z + .295, width - .19, .11, .04, .009);
  pull(x + (wood ? .08 : .20), .676, z + .33, .19);
}

function bottle(x, z, height = .22, mat = M.mint) {
  cyl(mat, x, .81 + height / 2, z, .073, height, 'y', 12);
  cyl(M.ivory, x, .81 + height + .015, z, .047, .03, 'y', 12);
  label('supplies', x, .81 + height * .5, z + .0735, .105, .075);
}

function bed() {
  const x = -1, z = -.64;
  round(M.teal, x, .45, z, .75, .18, 1.45, .035);
  flat(M.ivory, x, .55, z, .67, .035, 1.3);
  round(M.linen, x, .615, z, .68, .11, 1.32, .038);
  round(M.linen, x, .725, -1.07, .56, .11, .32, .042);
  round(M.blanket, x, .706, -.30, .65, .073, .44, .022);
  for (const dz of [-.18, -.10]) flat(M.mint, x, .744, -.30 + dz, .61, .004, .012);
  for (const sx of [-.3, .3]) for (const sz of [-.6, .6]) {
    cyl(M.rubber, x + sx, .155, z + sz, .055, .055, 'x', 10);
    cyl(M.steel, x + sx + .029, .155, z + sz, .021, .008, 'x', 8);
    cyl(M.steel, x + sx, .265, z + sz, .024, .21, 'y', 8);
  }
  for (const side of [-1, 1]) {
    const sx = x + side * .40;
    for (const rz of [-1.04, -.19]) cyl(M.steel, sx, .74, rz, .014, .31, 'y', 8);
    for (const ry of [.71, .89]) cyl(M.steel, sx, ry, -.615, .016, .90, 'z', 8);
    round(M.peach, sx, .73, -.17, .037, .07, .065, .009);
  }
  round(M.ivory, x, .77, -1.37, .80, .40, .07, .025);
  round(M.teal, x, .91, -1.326, .54, .046, .018, .008);
  round(M.ivory, x, .70, .103, .79, .31, .064, .019);
  round(M.navy, x + .13, .715, .143, .235, .25, .023, .01);
  label('chart', x + .13, .715, .156, .21, .222);
  flat(M.steel, x + .13, .842, .159, .10, .018, .012);
}

function careRoom(row) {
  shell(row, true); bed();
  // Original privacy screen, including its long, narrow x-plane placement.
  round(M.mint, 1, .825, -.92, .09, 1.45, 1.8, .018, .5);
  for (const z of [-1.80, -.04]) round(M.teal, 1, .825, z, .11, 1.45, .038, .01);
  for (const y of [.12, 1.53]) round(M.teal, 1, y, -.92, .11, .04, 1.8, .009);
  for (const z of [-1.22, -.62]) flat(M.teal, 1.048, .825, z, .003, 1.35, .009);
  label('care', 1.048, 1.28, -.54, .52, .22, '+x');
  // The original shared counter, monitor, and three supply bottles.
  bench(1.15, -.72, 1.5);
  round(M.navy, 1.50, 1.12, -.97, .64, .60, .06, .025);
  label('monitor', 1.50, 1.17, -.938, .57, .325);
  round(M.steel, 1.50, .841, -.95, .08, .065, .10, .01);
  for (const x of [1.29, 1.40]) cyl(M.butter, x, .897, -.933, .015, .012, 'z', 8);
  bottle(.70, -.68, .22); bottle(1.22, -.62, .20); bottle(1.76, -.63, .24, M.sky);
  for (const [x, y, mat] of [[.67, .44, M.ivory], [1.45, .45, M.peach]]) {
    round(mat, x, y, -.68, .36, .09, .30, .015);
    label('supplies', x, y, -.527, .29, .06);
  }
  // Medical service rail and its capped outlets behind the bed.
  round(M.ivory, -1, 1.04, -1.876, 1.25, .13, .044, .01);
  for (const [x, mat] of [[-1.45, M.teal], [-1.12, M.butter], [-.79, M.sky]]) {
    cyl(mat, x, 1.04, -1.845, .036, .025, 'z', 10);
    cyl(M.navy, x, 1.04, -1.829, .014, .006, 'z', 8);
  }
  // Existing treatment/sterilizing station on its teal plinth.
  round(M.teal, 0, .25, .88, 1.4, .30, 1.1, .027, .45);
  round(M.cream, -.45, .95, .88, .30, 1.1, .80, .029);
  round(M.cream, .30, .725, .88, .70, .65, .65, .025);
  flat(M.navy, -.45, 1.22, 1.284, .212, .14, .01);
  label('monitor', -.45, 1.22, 1.290, .189, .112);
  flat(M.sand, -.45, .91, 1.283, .235, .008, .008);
  pull(-.45, 1.03, 1.29, .17);
  for (const y of [.62, .66, .70]) flat(M.navy, -.45, y, 1.283, .18, .012, .008);
  for (const y of [.83, 1.37]) round(M.steel, -.587, y, 1.12, .018, .065, .025, .005);
  // Opaque loading hatch, a teal gasket and the cream locking grip.
  cyl(M.sky, .30, .80, 1.221, .175, .027, 'z', 28);
  ring(M.teal, .30, .80, 1.240, .195, .025, 'z', 28, 6);
  ring(M.steel, .30, .80, 1.240, .164, .009, 'z', 24, 4);
  round(M.ivory, .465, .80, 1.272, .062, .12, .033, .013);
  const streak = flat(M.ivory, .24, .84, 1.237, .018, .13, .002);
  transform(streak, { rotZ: -32, about: [.24, .84, 1.237] });
  flat(M.navy, .30, 1.006, 1.210, .53, .045, .012);
  for (const x of [.10, .20, .48]) cyl(x === .48 ? M.mint : M.butter, x, 1.006, 1.221, .012, .012, 'z', 8);
  label('sterile', .03, .28, 1.433, .75, .17);
  flat(M.navy, 0, .382, 1.433, 1.12, .006, .003);
  for (const x of [-.615, .615]) round(M.navy, x, .23, 1.431, .075, .12, .025, .01);
  cyl(M.sage, -.45, 1.40, 1.288, .013, .009, 'z', 8);
  round(M.ivory, .29, 1.075, .86, .46, .043, .38, .014);
  round(M.linen, .29, 1.112, .86, .38, .035, .29, .012);
  // A removable rear service cover, its captive screws and ventilation seams.
  flat(M.navy, -.45, .97, .477, .225, .64, .006);
  flat(M.ivory, -.45, .97, .472, .205, .62, .004);
  for (const y of [.73, .77, .81]) flat(M.navy, -.45, y, .468, .14, .011, .004);
  for (const x of [-.535, -.365]) for (const y of [.69, 1.25])
    faceDot(M.steel, x, y, .468, .009, '-z');
  label('chart', -.45, 1.04, .468, .18, .20, '-z');
  for (const x of [.015, .585]) for (const y of [.48, .94])
    faceDot(M.steel, x, y, 1.208, .011);
  // The original small floor mat at the side of the station.
  round(M.teal, 1.80, .108, .40, .55, .014, .65, .006);
  flat(M.mint, 1.80, .116, .40, .48, .002, .57);
  // Hand sanitiser on the left wall, with a pump and an illustrated label.
  round(M.teal, -2.365, 1.04, .16, .055, .30, .18, .012);
  round(M.ivory, -2.305, 1.02, .16, .10, .21, .13, .02);
  flat(M.steel, -2.278, 1.15, .16, .07, .025, .08);
  label('care', -2.253, 1.025, .16, .108, .12, '+x');
}

function wheelchair() {
  // Both large wheel planes match the original rather than rotating the asset.
  for (const x of [-.45, .45]) {
    ring(M.rubber, x, .49, .20, .36, .03, 'z', 28, 6);
    ring(M.steel, x, .49, .237, .315, .012, 'z', 24, 4);
    cyl(M.teal, x, .49, .20, .063, .09, 'z', 12);
    cyl(M.steel, x, .49, .252, .026, .017, 'z', 10);
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      rod(M.steel, [x, .49, .204], [x + Math.cos(a) * .343, .49 + Math.sin(a) * .343, .204], .006, 5);
    }
    round(M.teal, x, .49, .125, .10, .105, .13, .014);
    rod(M.steel, [x * .53, .49, .125], [x, .49, .125], .023, 8);
  }
  round(M.teal, 0, .478, .20, .62, .07, .63, .018);
  round(M.navy, 0, .55, .20, .60, .12, .60, .035);
  // A fitting tape rests on the cushion; alternating ticks remain readable
  // without a new texture, and the wheelchair remains ready for inspection.
  flat(M.butter, 0, .613, .32, .46, .004, .037);
  for (let i = -5; i <= 5; i++)
    flat(M.navy, i * .04, .6155, .32, .003, .001, i % 2 ? .014 : .025);
  round(M.ivory, 0, .91, -.06, .60, .70, .10, .03);
  round(M.blanket, 0, .93, -.002, .53, .55, .033, .023);
  for (const x of [-.245, .245]) flat(M.mint, x, .93, .017, .006, .48, .003);
  label('inspected', 0, .83, .019, .35, .13);
  label('chart', 0, .94, -.112, .25, .26, '-z');
  for (const x of [-.24, .24]) {
    for (const z of [-.04, .44]) cyl(M.steel, x, .32, z, .021, .32, 'y', 8);
    cyl(M.teal, x, .24, .20, .023, .50, 'z', 8);
    for (const z of [.05, .34]) cyl(M.steel, x * 1.28, .69, z, .016, .175, 'y', 8);
    round(M.navy, x * 1.28, .81, .19, .075, .065, .44, .02);
    cyl(M.steel, x, 1.16, -.17, .018, .23, 'z', 8);
    cyl(M.navy, x, 1.16, -.26, .026, .16, 'z', 10);
    // Small front castors and separate, non-slip footplates.
    cyl(M.rubber, x, .165, .56, .065, .044, 'x', 12);
    cyl(M.steel, x, .258, .56, .016, .13, 'y', 8);
    rod(M.steel, [x, .46, .42], [x, .27, .68], .016, 8);
    round(M.navy, x * .66, .263, .70, .24, .035, .23, .012);
    for (const z of [.64, .70, .76]) flat(M.steel, x * .66, .282, z, .18, .003, .009);
    cyl(M.steel, x * 1.27, .704, .34, .014, .14, 'y', 8);
    round(M.peach, x * 1.27, .78, .34, .033, .055, .045, .01);
  }
  rod(M.steel, [-.24, .22, -.04], [.24, .45, .42], .013, 8);
  rod(M.steel, [.24, .22, -.04], [-.24, .45, .42], .013, 8);
}

function wrench(x, y, z, length = .23) {
  round(M.steel, x, y - length * .15, z, .032, length * .72, .019, .009);
  // An open jaw, not a solid silhouette painted onto the board.
  round(M.steel, x, y + length * .21, z, .08, .037, .021, .008);
  for (const s of [-1, 1]) round(M.steel, x + s * .03, y + length * .32, z, .020, .055, .021, .006);
  cyl(M.navy, x, y - length * .45, z + .012, .007, .003, 'z', 8);
}

function repairRoom(row) {
  shell(row, false); wheelchair();
  bench(1.10, -.60, 1.10, true);
  // Pegboard follows the existing workbench instead of adding more furniture.
  round(M.butter, 1.09, 1.19, -1.358, 1.16, .66, .036, .017);
  for (let x = .62; x < 1.64; x += .14) for (let y = .96; y < 1.45; y += .12)
    faceDot(M.sand, x, y, -1.337);
  label('tools', 1.10, 1.43, -1.336, .77, .16);
  wrench(.79, 1.15, -1.310, .25); wrench(1.07, 1.12, -1.310, .21);
  round(M.peach, 1.35, 1.07, -1.309, .060, .14, .035, .016);
  flat(M.steel, 1.35, 1.205, -1.307, .018, .15, .016);
  flat(M.navy, 1.35, 1.285, -1.307, .029, .015, .017);
  // Original blue diagnostic box with a small opaque screen and vents.
  round(M.teal, .75, 1.02, -.60, .30, .40, .30, .024);
  round(M.navy, .75, 1.09, -.443, .22, .15, .018, .01);
  label('meter', .75, 1.09, -.432, .193, .123);
  cyl(M.butter, .81, .952, -.437, .018, .019, 'z', 10);
  cyl(M.mint, .69, .952, -.437, .013, .019, 'z', 10);
  for (const x of [.67, .72, .77, .82]) flat(M.navy, x, .88, -.446, .021, .011, .008);
  round(M.navy, .75, 1.238, -.60, .19, .025, .045, .009);
  for (const x of [.67, .83]) flat(M.steel, x, 1.222, -.60, .022, .034, .035);
  // Original butter-coloured circular spare, now a tyre / fitting wheel.
  cyl(M.butter, 1.40, .90, -.60, .20, .16, 'y', 24);
  ring(M.teal, 1.40, .985, -.60, .145, .012, 'y', 24, 5);
  cyl(M.steel, 1.40, .988, -.60, .058, .018, 'y', 12);
  cyl(M.navy, 1.40, 1.000, -.60, .020, .009, 'y', 10);
  // Labelled parts boxes on the existing lower shelf.
  for (const [x, mat] of [[.85, M.mint], [1.31, M.peach]]) {
    round(mat, x, .457, -.60, .32, .11, .30, .015);
    round(M.ivory, x, .518, -.60, .335, .025, .31, .009);
    label('supplies', x, .457, -.447, .26, .075);
  }
  label('inspected', 1.13, .676, -.281, .51, .085);
  // Bench-end inspection clipboard and a small tray with three spare bolts.
  round(M.navy, 1.57, .825, -.61, .11, .016, .24, .008);
  label('chart', 1.57, .835, -.61, .095, .21, 'up');
  round(M.ivory, 1.10, .828, -.40, .23, .029, .14, .01);
  for (const x of [1.03, 1.10, 1.17]) cyl(M.steel, x, .853, -.40, .015, .026, 'y', 6);
}

export default async function make(row) {
  if (row.short === 'fac-mf-186-v1') careRoom(row);
  else if (row.short === 'fac-mf-249-v1') repairRoom(row);
  else throw new Error(`Unexpected prp014 asset: ${row.short}`);
  return {
    materials: [
      { name: 'Warm washable ivory enamel', texture: 0 },
      { name: 'Cream vinyl and enamel', texture: 0, color: rgb(P.cream) },
      { name: 'Teal powder coated metal', texture: 1, color: rgb(P.sky) },
      { name: 'Mint medical polymer', color: rgb(P.mint.map((v, i) => v * P.teal[i] / 255)) },
      { name: 'Navy controls and upholstery', color: rgb(P.navy) },
      { name: 'Clean charcoal rubber', color: rgb(P.charcoal) },
      { name: 'Brushed steel hardware', texture: 3 },
      { name: 'Ivory woven linen', texture: 2 },
      { name: 'Birch work surface', texture: 4 },
      { name: 'Butter fittings', color: rgb(P.butter) },
      { name: 'Peach grips and storage', color: rgb(P.peach) },
      { name: 'White paper', color: rgb(P.white) },
      { name: 'Opaque blue instrument glass', color: rgb(P.sky) },
      { name: 'Shared Korean labels and displays', texture: 5 },
      { name: 'Sage', color: rgb(P.sage) },
      { name: 'Mint woven cover', texture: 2, color: rgb(P.mint) },
      { name: 'Sand joints and skirting', color: rgb(P.sand) },
    ],
    textures: [
      await paintTexture(P.ivory, { size: 128, seed: 140, chips: .999 }),
      await paintTexture(P.teal, { size: 128, seed: 141, chips: .998 }),
      await fabricTexture(P.ivory, { size: 128, seed: 142 }),
      await metalTexture(P.steel, { size: 64, seed: 143 }),
      await woodTexture('birch', { size: 128, seed: 144, marks: false }),
      await atlasTexture(),
    ],
    bake: { rays: 32, strength: .38, far: .27 },
  };
}
