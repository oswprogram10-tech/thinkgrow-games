// National park visitor centre: retain the original two-storey lodge, hipped roof and long timber porch.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, roofTexture, woodTexture, glassTexture, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const ink = (c) => `rgb(${c.join(',')})`;
const soft = { seg: 1, res: 10 };

function atlas(mat, x, y, z, w, h, facing, rect) {
  const q = decal(mat, x, y, z, w, h, facing);
  const [a, b, c, d] = rect.map((n) => n / 256);
  q.uvs = [a, b + d, a + c, b + d, a + c, b, a, b];
  return q;
}

function face(mat, points, normal, uvs) {
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map((k) => Math.min(...points.map((v) => v[k])));
  const max = [0, 1, 2].map((k) => Math.max(...points.map((v) => v[k])));
  const len = Math.hypot(...normal);
  const part = { material: mat, positions: points.flat(), normals: points.flatMap(() => normal.map((v) => v / len)), uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function rod(mat, a, b, radius = 0.025, seg = 8) {
  const v = b.map((n, k) => n - a[k]), len = Math.hypot(...v), c = a.map((n, k) => (n + b[k]) / 2);
  return transform(cylinder(mat, 0, 0, 0, radius, len, { seg, res: 10 }), {
    rotX: Math.atan2(v[2], Math.hypot(v[0], v[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(v[0], v[1]) * 180 / Math.PI,
    move: c,
  });
}

function leaves(mat, x, y, z, rx, ry, rz) {
  const points = [], normals = [], uvs = [], indices = [], seg = 8, rings = 5;
  for (let j = 0; j <= rings; j++) for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, b = j / rings * Math.PI;
    const n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
    points.push(x + rx * n[0], y + ry * n[1], z + rz * n[2]);
    const nn = [n[0] / rx, n[1] / ry, n[2] / rz], l = Math.hypot(...nn);
    normals.push(...nn.map((v) => v / l)); uvs.push(i / seg, j / rings);
  }
  for (let j = 0; j < rings; j++) for (let i = 0; i < seg; i++) {
    const k = j * (seg + 1) + i;
    indices.push(k, k + 1, k + seg + 2, k, k + seg + 2, k + seg + 1);
  }
  allParts().push({ material: mat, positions: points, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function informationArt() {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, ink(v)]));
  const wood = ink(WOODS.oak.base), darkWood = ink(WOODS.walnut.base);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" font-family="WenQuanYi Zen Hei">
    <rect width="256" height="256" fill="${c.ivory}"/>
    <rect x="0" y="0" width="128" height="128" fill="${c.cream}"/>
    <rect x="4" y="4" width="120" height="25" rx="3" fill="${c.teal}"/>
    <text x="64" y="22" font-size="17" fill="${c.ivory}" text-anchor="middle">탐방 안내도</text>
    <path d="M7 95L32 44L53 70L77 35L121 94Z" fill="${c.sage}"/>
    <path d="M10 101L47 66L72 90L97 56L124 101Z" fill="${c.mint}"/>
    <path d="M20 104Q83 93 48 77T84 48" fill="none" stroke="${c.clay}" stroke-width="4" stroke-dasharray="5 3"/>
    <path d="M105 104Q81 80 102 70T99 39" fill="none" stroke="${c.sky}" stroke-width="5"/>
    <circle cx="20" cy="104" r="6" fill="${c.teal}" stroke="${c.ivory}" stroke-width="2"/>
    <text x="64" y="121" font-size="10" fill="${c.charcoal}" text-anchor="middle">현위치 · 숲길 1.2 km</text>
    <rect x="128" width="64" height="96" fill="${c.ivory}"/>
    <rect x="132" y="4" width="56" height="22" fill="${c.teal}"/>
    <text x="160" y="20" font-size="13" fill="${c.ivory}" text-anchor="middle">이용 안내</text>
    <text x="160" y="44" font-size="11" fill="${c.charcoal}" text-anchor="middle">09:00</text>
    <text x="160" y="59" font-size="11" fill="${c.charcoal}" text-anchor="middle">18:00</text>
    <text x="160" y="78" font-size="11" fill="${c.teal}" text-anchor="middle">무료 관람</text>
    <rect x="192" width="64" height="40" fill="${c.navy}"/>
    <text x="224" y="28" font-size="24" fill="${c.ivory}" text-anchor="middle">17-1</text>
    <rect x="192" y="40" width="64" height="28" fill="${c.teal}"/>
    <text x="224" y="60" font-size="14" fill="${c.ivory}" text-anchor="middle">재활용</text>
    <rect x="192" y="68" width="64" height="28" fill="${c.warmGrey}"/>
    <text x="224" y="88" font-size="14" fill="${c.ivory}" text-anchor="middle">일반</text>
    <rect x="128" y="96" width="128" height="32" fill="${c.cream}"/>
    <text x="192" y="118" font-size="17" fill="${c.teal}" text-anchor="middle">어서 오세요</text>
    <rect y="128" width="128" height="128" fill="${c.sky}"/>
    <rect y="209" width="128" height="47" fill="${wood}"/>
    <path d="M0 199L29 150L56 186L82 145L128 202Z" fill="${c.sage}"/>
    <path d="M0 210L38 179L70 203L102 169L128 211Z" fill="${c.teal}"/>
    <rect x="8" y="216" width="112" height="6" fill="${darkWood}"/>
    <rect x="14" y="228" width="31" height="21" fill="${c.ivory}"/>
    <path d="M19 243L29 232L40 242" fill="none" stroke="${c.sage}" stroke-width="3"/>
    <rect x="55" y="231" width="10" height="18" fill="${c.clay}"/>
    <rect x="68" y="226" width="8" height="23" fill="${c.teal}"/>
    <rect x="79" y="229" width="10" height="20" fill="${c.butter}"/>
    <rect x="2" y="130" width="8" height="124" fill="${c.ivory}" opacity=".65"/>
    <path d="M70 132L38 206H48L80 132Z" fill="${c.ivory}" opacity=".25"/>
    <rect x="128" y="128" width="128" height="128" fill="${c.cream}"/>
    <rect x="136" y="137" width="49" height="47" fill="${c.teal}"/>
    <path d="M140 177L150 150L161 169L172 146L181 177Z" fill="${c.mint}"/>
    <rect x="195" y="139" width="49" height="60" fill="${darkWood}"/>
    <rect x="199" y="144" width="6" height="19" fill="${c.butter}"/>
    <rect x="208" y="146" width="8" height="17" fill="${c.sky}"/>
    <rect x="219" y="142" width="6" height="21" fill="${c.clay}"/>
    <rect x="229" y="147" width="9" height="16" fill="${c.sage}"/>
    <rect x="198" y="169" width="42" height="4" fill="${wood}"/>
    <rect x="200" y="177" width="8" height="17" fill="${c.mint}"/>
    <rect x="212" y="177" width="7" height="17" fill="${c.blush}"/>
    <rect x="224" y="175" width="13" height="19" fill="${c.ivory}"/>
    <rect x="134" y="213" width="116" height="43" fill="${wood}"/>
    <rect x="130" y="210" width="124" height="7" fill="${darkWood}"/>
    <rect x="143" y="198" width="31" height="13" fill="${c.navy}"/>
    <rect x="182" y="191" width="19" height="19" fill="${c.ivory}"/>
    <path d="M186 205L190 196L197 204" fill="none" stroke="${c.teal}" stroke-width="2"/>
    <path d="M132 131L142 131V254H132Z" fill="${c.ivory}" opacity=".7"/>
    <path d="M223 130L184 206H193L232 130Z" fill="${c.sky}" opacity=".25"/>
  </svg>`;
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const color = (name, c) => (M[name] = materials.push({ name, color: rgb(c) }) - 1);
  const tex = async (name, promise) => {
    textures.push(await promise); M[name] = materials.push({ name, texture: textures.length - 1 }) - 1;
  };
  await tex('Sand plaster', plasterTexture(P.sand, { size: 256, seed: 117 }));
  await tex('Slate roof', roofTexture(P.navy, { size: 256, rows: 12, seed: 127 }));
  await tex('Timber', woodTexture('oak', { size: 128, seed: 137, marks: false }));
  await tex('Glass', glassTexture({ size: 128, tint: P.sky, curtain: P.ivory }));
  await tex('Visitor centre sign', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="100" font-family="WenQuanYi Zen Hei">
    <rect width="512" height="100" rx="9" fill="${ink(P.navy)}"/>
    <rect x="5" y="5" width="502" height="90" rx="6" fill="none" stroke="${ink(P.mint)}" stroke-width="2"/>
    <path d="M22 64L42 30L55 49L69 22L91 64Z" fill="${ink(P.cream)}"/>
    <path d="M28 71H85" stroke="${ink(P.mint)}" stroke-width="3"/>
    <text x="299" y="52" font-size="40" text-anchor="middle" fill="${ink(P.ivory)}">국립공원 방문자센터</text>
    <text x="295" y="78" font-size="16" text-anchor="middle" fill="${ink(P.cream)}">탐방 안내 · 자연 전시 · 쉼터</text>
  </svg>`, 512, 100));
  await tex('Maps and displays', drawing(informationArt(), 256, 256));
  for (const name of ['ivory', 'cream', 'sage', 'teal', 'mint', 'charcoal', 'warmGrey', 'steel', 'brass', 'clay', 'butter', 'navy']) color(name, P[name]);
  color('Walnut', WOODS.walnut.base);
  const wall = M['Sand plaster'], roof = M['Slate roof'], timber = M.Timber, glass = M.Glass, art = M['Maps and displays'];
  const W = row.w, half = W / 2, D = row.d, back = -D / 2, cz = back + 2.6;
  const wallFront = 1.776, wallBack = -2.951, wallX = 3.775, eave = 3.17, top = row.h - 0.045, ridge = 1.48;

  // Original main block and shallow front veranda, with a stone plinth and light timber floor.
  box(M.warmGrey, 0, .09, (wallFront + wallBack) / 2, 7.7, .18, 4.88);
  box(wall, 0, 1.665, (wallFront + wallBack) / 2, wallX * 2, 2.97, wallFront - wallBack, { res: .8, uv: 2 });
  box(M.cream, 0, .30, -.5875, 7.61, .24, 4.79);
  box(M.warmGrey, 0, .39, -.5875, 7.63, .035, 4.80);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 10; i++) box(M.warmGrey, -3.42 + i * .76, .29, side > 0 ? 1.815 : -2.99, .015, .19, .012);
    box(timber, side * 3.73, 1.77, -.5875, .075, .065, 4.78, { uv: .6 });
  }
  box(timber, 0, 1.77, -2.98, 7.47, .065, .065, { uv: .6 });
  // Leave a real opening in the front of the deck for the entrance steps.
  const porchBack = 1.686, porchFront = D / 2, porchDepth = porchFront - porchBack;
  for (const x of [-2.37, 2.37]) {
    box(M.warmGrey, x, .055, (porchFront + porchBack) / 2, 3.18, .11, porchDepth);
    box(timber, x, .135, (porchFront + porchBack) / 2, 3.15, .05, porchDepth, { uv: .75 });
  }
  box(M.warmGrey, 0, .055, (row.entrance.z + porchBack) / 2, 1.56, .11, row.entrance.z - porchBack);
  box(timber, 0, .135, (row.entrance.z + porchBack) / 2, 1.59, .05, row.entrance.z - porchBack, { uv: .75 });
  for (let i = 0; i < 8; i++) {
    const z = 1.77 + i * .19;
    if (z < row.entrance.z) box(M.Walnut, 0, .161, z, 7.83, .006, .008);
    else for (const x of [-2.37, 2.37]) box(M.Walnut, x, .161, z, 3.12, .006, .008);
  }

  // Four distinct roof slopes, with thick eaves, ridge and hip seams rather than a new roof silhouette.
  const zf = cz + 2.6;
  face(roof, [[-half, eave, zf], [half, eave, zf], [ridge, top, cz], [-ridge, top, cz]], [0, 2.6, top - eave], [-half / 1.8, 1.5, half / 1.8, 1.5, ridge / 1.8, 0, -ridge / 1.8, 0]);
  face(roof, [[half, eave, back], [-half, eave, back], [-ridge, top, cz], [ridge, top, cz]], [0, 2.6, eave - top], [half / 1.8, 1.5, -half / 1.8, 1.5, -ridge / 1.8, 0, ridge / 1.8, 0]);
  face(roof, [[half, eave, zf], [half, eave, back], [ridge, top, cz]], [top - eave, half - ridge, 0], [1.5, 1.5, -1.5, 1.5, 0, 0]);
  face(roof, [[-half, eave, back], [-half, eave, zf], [-ridge, top, cz]], [eave - top, half - ridge, 0], [-1.5, 1.5, 1.5, 1.5, 0, 0]);
  for (const z of [back + .035, zf - .035]) box(M.navy, 0, eave - .045, z, W, .09, .07);
  for (const x of [-half + .035, half - .035]) box(M.navy, x, eave - .045, cz, .07, .09, 5.2);
  roundedBox(M.navy, 0, row.h - .04, cz, ridge * 2 + .08, .08, .12, .035, soft);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) rod(M.navy, [sx * (half - .025), eave + .012, cz + sz * 2.575], [sx * ridge, top + .012, cz], .022, 6);

  // Cream framed windows with deep sills. Exhibition images stay opaque, as required by the game loader.
  function windowAt(x, y, z, w, h, facing, scene = null) {
    const side = facing.endsWith('x'), s = facing.startsWith('-') ? -1 : 1;
    const loc = (u, v, out) => side ? [x + s * out, y + v, z - s * u] : [x + s * u, y + v, z + s * out];
    const piece = (mat, u, v, out, ww, hh, dd) => box(mat, ...loc(u, v, out), side ? dd : ww, hh, side ? ww : dd);
    piece(M.Walnut, 0, 0, .028, w + .085, h + .085, .065);
    piece(M.ivory, 0, 0, .07, w, h, .065);
    const gp = loc(0, 0, .105);
    if (scene) atlas(art, ...gp, w - .10, h - .10, facing, scene);
    else decal(glass, ...gp, w - .10, h - .10, facing);
    piece(M.ivory, 0, 0, .119, .037, h - .08, .03);
    piece(M.ivory, 0, -.07, .12, w - .08, .035, .032);
    piece(M.cream, 0, -h / 2 - .047, .09, w + .17, .075, .24);
    piece(M.warmGrey, 0, -h / 2 - .091, .03, w + .08, .018, .12);
  }
  for (const x of [-2.55, 2.55]) windowAt(x, 2.77, wallFront, 1.02, .64, '+z');
  windowAt(-2.28, 1.22, wallFront, 1.33, 1.10, '+z', [0, 128, 128, 128]);
  windowAt(2.28, 1.22, wallFront, 1.33, 1.10, '+z', [128, 128, 128, 128]);
  for (const s of [-1, 1]) for (const z of [-1.91, .58]) for (const y of [1.18, 2.70]) {
    windowAt(s * wallX, y, z, .86, y > 2 ? .72 : .89, s > 0 ? '+x' : '-x');
  }
  for (const x of [-1.89, 1.89]) windowAt(x, 1.25, wallBack, .94, .94, '-z');

  // The original centred entry is extended under the canopy so the actual door is at the catalog entrance.
  const doorZ = row.entrance.z, vestibuleBack = 1.77, vh = 1.96, doorY = .16 + vh / 2;
  for (const s of [-1, 1]) {
    box(M.teal, s * .63, 1.15, (doorZ + vestibuleBack) / 2, .09, 2.00, doorZ - vestibuleBack);
    decal(glass, s * .677, 1.20, (doorZ + vestibuleBack) / 2, doorZ - vestibuleBack - .15, 1.53, s > 0 ? '+x' : '-x');
    box(M.ivory, s * .684, 1.10, (doorZ + vestibuleBack) / 2, .025, .035, doorZ - vestibuleBack - .13);
  }
  box(M.teal, 0, doorY, doorZ - .044, 1.27, vh, .085);
  for (const x of [-.298, .298]) {
    decal(glass, x, 1.30, doorZ + .001, .51, 1.43, '+z');
    box(M.teal, x, .38, doorZ + .012, .55, .33, .045);
    box(M.brass, x > 0 ? .10 : -.10, 1.11, doorZ + .045, .028, .36, .035);
  }
  box(M.ivory, 0, doorY, doorZ + .012, .045, vh, .035);
  atlas(art, 0, 1.77, doorZ + .032, .86, .215, '+z', [128, 96, 128, 32]);
  box(M.cream, 0, 2.135, doorZ - .02, 1.37, .09, .15);
  box(M.warmGrey, 0, .0265, 3.138, 1.48, .053, .126);
  box(M.cream, 0, .053, 3.027, 1.35, .106, .11);
  box(M.charcoal, 0, .165, 2.90, .96, .012, .15);
  box(M.Walnut, -1.22, 1.42, 3.10, .33, .53, .08);
  atlas(art, -1.22, 1.42, 3.142, .29, .46, '+z', [128, 0, 64, 96]);
  box(M.navy, 1.22, 1.70, 3.10, .35, .24, .08);
  atlas(art, 1.22, 1.70, 3.142, .31, .194, '+z', [192, 0, 64, 40]);

  // Long lean-to canopy and its exposed timbers follow the source building's street frontage.
  const canopy = box(roof, 0, 2.39, 2.45, 7.94, .085, Math.hypot(1.40, .24), { uv: 1.3 });
  transform(canopy, { rotX: Math.atan2(.24, 1.40) * 180 / Math.PI, about: [0, 2.39, 2.45] });
  roundedBox(M.navy, 0, 2.22, 3.16, 7.97, .14, .075, .024, soft);
  box(timber, 0, 2.16, 3.07, 7.62, .13, .13);
  for (const x of [-3.63, -1.22, 1.22, 3.63]) {
    box(M.warmGrey, x, .23, 3.035, .22, .14, .24);
    box(timber, x, 1.19, 3.035, .105, 1.85, .105, { uv: .45 });
    for (const s of [-1, 1]) rod(timber, [x, 1.88, 3.035], [x + s * .25, 2.11, 3.035], .033, 6);
  }
  for (const x of [-3.70, -3.32, -2.94, -2.56, -2.18]) {
    const beam = box(timber, x, 2.37, 2.43, .065, .09, 1.45);
    transform(beam, { rotX: 9.73, about: [x, 2.37, 2.43] });
  }
  // High sign remains readable above the low veranda roof.
  roundedBox(M.Walnut, 0, 2.81, wallFront + .105, 3.76, .64, .13, .05, soft);
  decal(M['Visitor centre sign'], 0, 2.81, wallFront + .172, 3.62, .57, '+z');
  for (const x of [-.91, .91]) {
    box(M.charcoal, x, 1.99, 2.98, .12, .23, .13);
    box(M.butter, x, 2.0, 3.053, .085, .145, .025);
    box(M.charcoal, x, 2.12, 2.99, .17, .04, .17);
    box(M.teal, x, 1.99, 2.925, .06, .26, .06);
    box(M.teal, x, 2.105, 2.84, .06, .045, .22);
  }

  // A proper resting spot, a trail map and two separated waste streams make the porch a visitor centre.
  for (const x of [-3.05, -1.83]) {
    box(M.charcoal, x, .35, 2.45, .065, .38, .48);
    box(M.charcoal, x, .64, 2.25, .065, .81, .06);
  }
  for (let i = 0; i < 3; i++) roundedBox(timber, -2.44, .57, 2.29 + i * .145, 1.57, .065, .125, .016, soft);
  for (const y of [.79, .95]) roundedBox(timber, -2.44, y, 2.245, 1.57, .115, .055, .018, soft);
  for (const x of [-3.10, -1.78]) box(M.charcoal, x, .75, 2.43, .055, .045, .39);

  const mapX = 2.77, mapZ = 3.055;
  for (const x of [mapX - .48, mapX + .48]) box(timber, x, .82, mapZ - .07, .09, 1.32, .09);
  roundedBox(timber, mapX, 1.20, mapZ - .035, 1.18, 1.18, .11, .045, soft);
  atlas(art, mapX, 1.20, mapZ + .022, 1.05, 1.05, '+z', [0, 0, 128, 128]);
  box(M.navy, mapX, 1.82, mapZ - .005, 1.29, .065, .21);
  for (const [x, mat, rect] of [[1.49, M.teal, [192, 40, 64, 28]], [1.92, M.warmGrey, [192, 68, 64, 28]]]) {
    roundedBox(mat, x, .46, 2.69, .35, .60, .39, .035, soft);
    box(M.charcoal, x, .68, 2.891, .23, .085, .012);
    roundedBox(mat, x, .78, 2.69, .39, .045, .43, .018, soft);
    atlas(art, x, .45, 2.889, .28, .1225, '+z', rect);
  }
  for (const [x, z] of [[-3.48, 2.43], [3.52, 2.36]]) {
    cylinder(M.clay, x, .34, z, .19, .36, { seg: 10, res: 10 });
    cylinder(M.cream, x, .51, z, .21, .065, { seg: 10, res: 10 });
    cylinder(M.Walnut, x, .545, z, .17, .012, { seg: 10, res: 10 });
    rod(M.Walnut, [x, .54, z], [x, .89, z], .025);
    leaves(M.sage, x, .87, z, .25, .29, .23);
    leaves(M.teal, x - .14, .77, z + .02, .18, .19, .19);
    leaves(M.mint, x + .13, .81, z - .02, .17, .20, .19);
  }
  // Narrow botanical boxes fit underneath the side windows without extending the original footprint.
  for (const s of [-1, 1]) {
    roundedBox(timber, s * 3.875, .565, .58, .20, .17, .96, .022, soft);
    box(M.Walnut, s * 3.875, .653, .58, .16, .012, .88);
    for (const z of [.25, .91]) box(M.charcoal, s * 3.855, .475, z, .16, .075, .045);
    for (const [z, mat] of [[.28, M.sage], [.58, M.mint], [.88, M.teal]]) {
      leaves(mat, s * 3.885, .743, z, .12, .13, .155);
    }
  }

  // Useful service details on the rear: downpipes, condenser, protected cables and two roof vents.
  for (const x of [-3.65, 3.65]) {
    cylinder(M.navy, x, 1.66, -3.045, .042, 2.88, { seg: 8, res: 10 });
    rod(M.navy, [x, 3.10, -3.045], [x, 3.12, -3.16], .042);
    rod(M.navy, [x, .23, -3.045], [x, .18, -3.16], .042);
    for (const y of [.60, 1.65, 2.77]) box(M.steel, x, y, -3.05, .125, .035, .11);
  }
  roundedBox(timber, 0, 1.40, -3.00, 1.02, 1.02, .085, .025, soft);
  atlas(art, 0, 1.40, -3.044, .91, .91, '-z', [0, 0, 128, 128]);
  box(M.navy, 0, 1.95, -3.035, 1.12, .055, .18);
  box(M.Walnut, 0, 2.68, -2.997, .82, .34, .06);
  box(M.charcoal, 0, 2.68, -3.031, .73, .25, .015);
  for (const y of [2.59, 2.65, 2.71, 2.77]) box(M.cream, 0, y, -3.049, .73, .028, .035);
  box(M.warmGrey, 2.88, .60, -3.04, .78, .08, .27);
  roundedBox(M.ivory, 2.88, .93, -3.035, .72, .55, .245, .035, soft);
  cylinder(M.charcoal, 2.77, .94, -3.163, .19, .012, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.warmGrey, 2.77, .94, -3.174, .16, .012, { axis: 'z', seg: 12, res: 10 });
  cylinder(M.ivory, 2.77, .94, -3.184, .046, .014, { axis: 'z', seg: 8, res: 10 });
  for (const dy of [-.12, -.06, 0, .06, .12]) box(M.steel, 2.77, .94 + dy, -3.188, .31, .014, .012);
  for (let i = 0; i < 5; i++) box(M.warmGrey, 3.09, .80 + i * .052, -3.164, .15, .018, .018);
  for (const x of [2.62, 3.15]) box(M.charcoal, x, .57, -3.03, .065, .14, .25);
  rod(M.cream, [3.21, .91, -2.99], [3.32, 1.27, -2.99], .025);
  rod(M.cream, [3.32, 1.27, -2.99], [3.32, 2.23, -2.99], .025);
  for (const x of [-2.35, 2.35]) {
    box(M.navy, x, 3.98, -1.46, .36, .10, .32);
    cylinder(M.warmGrey, x, 4.095, -1.46, .095, .23, { seg: 8, res: 10 });
    cylinder(M.navy, x, 4.235, -1.46, .155, .065, { seg: 8, res: 10 });
  }
  return { materials, textures, bake: { rays: 48, far: .85, strength: .44 } };
}
