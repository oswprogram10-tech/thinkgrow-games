// L18 butterfly / insect ecology halls. Each A/B pair shares this measured shell.
// The A entrance metadata is an approach point 0.175 m beyond the catalog box.
// Keep its door on the original wall and the approach clear, without inflating the model.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, roofTexture, brickTexture, woodTexture } from '../../style.mjs';

const M = { wall: 0, trim: 1, roof: 2, glass: 3, sign: 4, art: 5, brick: 6,
  wood: 7, dark: 8, metal: 9, leaf: 10, flower: 11, pot: 12, light: 13, accent: 14, soil: 15, flatRoof: 16 };
const rgb = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const soft = { seg: 1, res: 20 };
const flowerSvg = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" fill="#f0dea0"><ellipse cy="-12" rx="9" ry="13"/><ellipse cy="12" rx="9" ry="13"/><ellipse cx="-12" rx="13" ry="9"/><ellipse cx="12" rx="13" ry="9"/><circle r="7" fill="#ce9678"/></g>`;
const butterflySvg = (x, y, s, c = '#f2c4aa') => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0C-40-55-58-22-36 0C-57 35-14 42 0 4C14 42 57 35 36 0C58-22 40-55 0 0" fill="${c}"/><path d="M0-14V25M0-12L-9-23M0-12L9-23" stroke="#5c708c" stroke-width="4" fill="none"/></g>`;
const beetleSvg = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="#5c708c" stroke-width="4"><path d="M-12-10L-28-20M-16 2L-35 2M-13 16L-28 26M12-10L28-20M16 2L35 2M13 16L28 26" fill="none"/><ellipse rx="20" ry="27" fill="#f0dea0"/><path d="M0-24V27"/><circle cy="-27" r="11" fill="#b2decd"/></g>`;

let sharedTextures;
async function textures() {
  sharedTextures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#f8f4e8"/>
      <rect width="512" height="64" rx="5" fill="#568b84"/>
      <rect y="64" width="512" height="64" rx="5" fill="#5c708c"/>
      ${butterflySvg(48, 28, .7)}${beetleSvg(48, 95, .64)}${flowerSvg(479, 30, .48)}${flowerSvg(479, 94, .48)}
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#f8f4e8">
        <text x="297" y="40" font-size="42" letter-spacing="4">나비생태관</text>
        <text x="297" y="55" font-size="11" letter-spacing="2">BUTTERFLY ECOLOGY</text>
        <text x="297" y="104" font-size="42" letter-spacing="4">곤충생태관</text>
        <text x="297" y="119" font-size="11" letter-spacing="2">INSECT DISCOVERY</text>
      </g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#5c708c">
        <text x="64" y="165" font-size="30">18-6</text><text x="192" y="165" font-size="30">18-7</text>
        <text x="320" y="159" font-size="19">관람 안내</text><text x="320" y="181" font-size="15">10:00 – 18:00</text>
        <text x="448" y="158" font-size="19">열려 있어요</text><text x="448" y="180" font-size="14">어서 오세요</text>
        <text x="128" y="218" font-size="20">생태 배움터</text><text x="128" y="244" font-size="15">작은 생명을 만나요</text>
        <text x="384" y="218" font-size="20">관계자 출입</text><text x="384" y="244" font-size="15">생태 연구실</text>
      </g>
      <g fill="none" stroke="#ceb070" stroke-width="3"><rect x="5" y="132" width="118" height="55" rx="4"/><rect x="133" y="132" width="118" height="55" rx="4"/></g>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="160" fill="#f8f4e8"/>
      <rect x="5" y="5" width="118" height="149" rx="5" fill="#e6efdc"/>
      <rect x="133" y="5" width="118" height="149" rx="5" fill="#ece5f5"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#5c708c">
        <text x="64" y="25" font-size="16">나비의 한살이</text><text x="192" y="25" font-size="16">곤충 탐험</text>
        <text x="64" y="125" font-size="11">알 · 애벌레 · 번데기</text><text x="64" y="142" font-size="11">함께 지켜 주세요</text>
        <text x="192" y="125" font-size="11">숲속의 작은 이웃</text><text x="192" y="142" font-size="11">천천히 관찰해요</text>
      </g>
      ${butterflySvg(64, 70, .9)}${beetleSvg(192, 73, .9)}
      <rect y="160" width="256" height="96" fill="#9fcfc5"/>
      <g fill="#f8f4e8"><path d="M0 160H12V247L5 235L0 247Z"/><path d="M116 160H128V247L122 235L116 247Z"/><path d="M128 160H140V247L133 235L128 247Z"/><path d="M244 160H256V247L250 235L244 247Z"/></g>
      <path d="M16 236H112M144 236H240" stroke="#d6b890" stroke-width="5"/>
      <g stroke="#7d996e" stroke-width="3" fill="#bacca8"><path d="M30 235V199M30 215L18 206M30 225L43 214M222 235V201M222 218L234 206M222 227L210 215" fill="none"/></g>
      ${butterflySvg(75, 199, .5, '#f0dea0')}${beetleSvg(181, 203, .55)}
      <rect x="22" y="227" width="18" height="9" fill="#ce9678"/><rect x="214" y="227" width="18" height="9" fill="#ce9678"/>
    </svg>`, 256, 256),
    roofTexture(P.navy, { size: 256, rows: 5, seed: 122 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 122 }),
    woodTexture('oak', { size: 128, marks: false, seed: 122 }),
  ]);
  return sharedTextures;
}

function meshFace(mat, verts, hint, uv = 1.6) {
  let points = verts;
  const cross = p => {
    const a = p[1].map((v, k) => v - p[0][k]), b = p[2].map((v, k) => v - p[0][k]);
    return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  };
  let n = cross(points);
  if (n.reduce((s, v, k) => s + v * hint[k], 0) < 0) { points = [...points].reverse(); n = cross(points); }
  const len = Math.hypot(...n); n = n.map(v => v / len);
  const min = [0, 1, 2].map(k => Math.min(...points.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...points.map(p => p[k])));
  const side = Math.abs(hint[0]) > .5;
  const part = { material: mat, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap(p => [p[side ? 2 : 0] / uv, (p[1] + p[side ? 0 : 2]) / uv]),
    indices: points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], box: { min, max } };
  allParts().push(part); return part;
}

function hip(cx, cz, w, d, eave, peak) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const r0 = [cx - w / 4, peak, cz], r1 = [cx + w / 4, peak, cz];
  meshFace(M.roof, [[x0, eave, z1], [x1, eave, z1], r1, r0], [0, 1, 1]);
  meshFace(M.roof, [[x1, eave, z0], [x0, eave, z0], r0, r1], [0, 1, -1]);
  meshFace(M.roof, [[x0, eave, z0], [x0, eave, z1], r0], [-1, 1, 0]);
  meshFace(M.roof, [[x1, eave, z1], [x1, eave, z0], r1], [1, 1, 0]);
  for (const z of [z0, z1]) box(M.roof, cx, eave, z, w, .12, .1);
  for (const x of [x0, x1]) box(M.roof, x, eave, cz, .1, .12, d);
}

function dome(cz, radius, base, height) {
  const seg = 20, rings = 6;
  const at = (a, b) => [Math.cos(a) * radius * Math.cos(b), base + height * Math.sin(b), cz + Math.sin(a) * radius * Math.cos(b)];
  for (let r = 0; r < rings; r++) for (let s = 0; s < seg; s++) {
    const a = s / seg * Math.PI * 2, a1 = (s + 1) / seg * Math.PI * 2;
    const b = r / rings * Math.PI / 2, b1 = (r + 1) / rings * Math.PI / 2;
    const verts = r === rings - 1 ? [at(a, b), at(a1, b), [0, base + height, cz]] : [at(a, b), at(a1, b), at(a1, b1), at(a, b1)];
    meshFace(M.flatRoof, verts, [Math.cos((a + a1) / 2), 1, Math.sin((a + a1) / 2)]);
  }
}

function wall(x, z, nx = 0, nz = 1) { return { x, z, nx, nz }; }
function pos(f, u, y, out) { return [f.x + f.nz * u + f.nx * out, y, f.z - f.nx * u + f.nz * out]; }
function wb(f, mat, u, y, out, w, h, d, rounded = false) {
  const p = pos(f, u, y, out), dims = f.nx ? [d, h, w] : [w, h, d];
  return rounded ? roundedBox(mat, ...p, ...dims, .035, soft) : box(mat, ...p, ...dims);
}
function wd(f, mat, u, y, out, w, h, rect, atlas = 0) {
  const p = pos(f, u, y, out), facing = f.nx > 0 ? '+x' : f.nx < 0 ? '-x' : f.nz > 0 ? '+z' : '-z';
  const part = decal(mat, ...p, w, h, facing);
  if (rect) {
    const [x, y0, rw, rh] = rect, width = atlas ? 256 : 512;
    part.uvs = part.uvs.map((v, i) => i % 2 ? (y0 + v * rh) / 256 : (x + v * rw) / width);
  }
  return part;
}

function window(f, u, y, w = 1.06, h = 1.15, exhibit = -1) {
  wb(f, M.trim, u, y, -.005, w + .18, h + .18, .05);
  wb(f, M.glass, u, y, .039, w, h, .036);
  for (const s of [-1, 1]) {
    wb(f, M.trim, u + s * (w / 2 + .045), y, .06, .09, h + .18, .14);
    wb(f, M.trim, u, y + s * (h / 2 + .045), .06, w + .18, .09, .14);
  }
  if (exhibit >= 0) wd(f, M.art, u, y, .061, w, h, [128 * exhibit, 160, 128, 96], 1);
  wb(f, M.trim, u, y, .077, .045, h, .035);
  wb(f, M.trim, u, y - .06, .077, w, .04, .035);
  wb(f, M.trim, u, y - h / 2 - .12, .08, w + .3, .1, .24);
  wb(f, M.accent, u, y + h / 2 + .17, .08, w + .28, .1, .23);
}

function door(f, { width = 1.02, height = 2.02, stepDepth = .48, type = 0, service = false, lamp = true } = {}) {
  // A genuine framed leaf, glazed upper panel, kick plate, handle and two shallow steps.
  wb(f, M.dark, 0, .18 + height / 2, .022, width + .12, height + .08, .04);
  wb(f, M.accent, 0, .18 + height / 2, .053, width, height, .045);
  for (const s of [-1, 1]) wb(f, M.trim, s * (width / 2 + .06), .18 + height / 2, .058, .1, height + .16, .12);
  wb(f, M.trim, 0, .18 + height + .07, .058, width + .22, .1, .12);
  wb(f, M.glass, 0, 1.4, .08, width - .18, .98, .018);
  if (!service) wd(f, M.art, 0, 1.4, .094, width - .2, .95, [type * 128, 160, 128, 96], 1);
  wb(f, M.metal, 0, .43, .085, width - .12, .25, .018);
  wb(f, M.metal, width * .31, 1.15, .114, .035, .42, .038);
  wb(f, M.trim, 0, .055, stepDepth / 2 - .01, width + .42, .11, stepDepth);
  wb(f, M.brick, 0, .137, Math.min(.1, stepDepth / 3), width + .22, .054, Math.min(.23, stepDepth));
  if (!service) {
    wd(f, M.sign, -.07, 1.67, .102, width * .66, .2, [384, 128, 128, 64]);
    if (lamp) {
      wb(f, M.dark, width / 2 + .32, 2.12, .067, .11, .28, .12);
      wb(f, M.light, width / 2 + .32, 2.12, .153, .14, .17, .08, true);
      wb(f, M.dark, width / 2 + .32, 2.25, .16, .21, .06, .18);
    }
  }
}

function sign(f, type, width = 3.1, y = 2.59, height = .58) {
  wb(f, M.trim, 0, y, .075, width + .13, height + .14, .15, true);
  wd(f, M.sign, 0, y, .155, width, height, [0, type * 64, 512, 64]);
}

function canopySign(g, type, expanded) {
  const x = expanded ? 1.92 : 0, width = expanded ? 2.86 : 3.05;
  sign(wall(x, g.front + .875 - .16), type, width, 3.33, .34);
  wd(wall(x, g.front + .875 - .165, 0, -1), M.accent, 0, 3.33, 0, width, .34);
  // Retain a small botanical emblem at the original sign's position above the door.
  wb(wall(0, g.front), M.accent, 0, 2.59, .04, .55, .56, .08);
  wd(wall(0, g.front), M.sign, 0, 2.59, .09, .5, .5, [0, type * 64, 96, 64]);
}

function badge(f, u, y, w, h, rect) {
  wb(f, M.trim, u, y, .025, w + .04, h + .04, .05);
  wd(f, M.sign, u, y, .055, w, h, rect);
}

function plant(x, z, scale = 1, blooms = false) {
  const h = .34 * scale, r = .19 * scale;
  cylinder(M.pot, x, h / 2, z, r, h, { seg: 8, res: 20 });
  cylinder(M.pot, x, h - .025 * scale, z, r + .025 * scale, .065 * scale, { seg: 8, res: 20 });
  cylinder(M.soil, x, h + .012 * scale, z, r - .018 * scale, .015, { seg: 8, res: 20 });
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3, px = x + Math.cos(a) * .1 * scale, pz = z + Math.sin(a) * .1 * scale;
    cylinder(M.leaf, px, h + .13 * scale, pz, .018 * scale, .25 * scale, { seg: 5, res: 20 });
    const leaf = roundedBox(M.leaf, px, h + .19 * scale, pz, .18 * scale, .14 * scale, .12 * scale, .045, soft);
    transform(leaf, { rotY: i * 70, about: [px, h + .19 * scale, pz] });
    if (blooms) cylinder(M.flower, px, h + .27 * scale, pz, .063 * scale, .055 * scale, { seg: 6, res: 20 });
  }
}

function bench(x, z, width = 1.25) {
  for (let i = 0; i < 3; i++) box(M.wood, x, .47, z + (i - 1) * .115, width, .07, .095);
  for (const dx of [-width * .36, width * .36]) {
    box(M.metal, x + dx, .24, z, .07, .48, .35);
    box(M.metal, x + dx, .66, z - .16, .06, .7, .06);
  }
  for (const y of [.72, .91]) box(M.wood, x, y, z - .17, width, .14, .06);
}

function bin(x, z) {
  box(M.dark, x, .015, z, .3, .03, .28);
  roundedBox(M.accent, x, .34, z, .36, .66, .34, .04, soft);
  box(M.metal, x, .69, z, .41, .075, .39);
  box(M.dark, x, .6, z + .178, .23, .1, .018);
  box(M.trim, x, .38, z + .177, .1, .12, .015);
}

function infoBoard(x, z, type) {
  box(M.wood, x, .7, z, .79, 1.12, .09);
  wd(wall(x, z + .05), M.art, 0, .78, .006, .68, .86, [type * 128, 0, 128, 160], 1);
  for (const s of [-1, 1]) {
    box(M.wood, x + s * .31, .475, z - .1, .065, .95, .07);
  }
  box(M.wood, x, .15, z - .12, .73, .07, .32);
  box(M.wood, x, .91, z - .055, .73, .065, .14);
}

function flowerBox(f, u) {
  wb(f, M.wood, u, .74, .105, .82, .18, .22);
  wb(f, M.soil, u, .834, .105, .71, .012, .17);
  for (const s of [-1, 1]) wb(f, M.metal, u + s * .28, .65, .065, .035, .19, .13);
  for (let i = 0; i < 3; i++) {
    const q = u + (i - 1) * .22;
    wb(f, M.leaf, q, .9, .11, .04, .14, .04);
    wb(f, M.leaf, q - .045, .89, .11, .12, .045, .075);
    cylinder(M.flower, ...pos(f, q, .99, .11), .065, .06, { seg: 6, res: 20 });
  }
}

function habitatCabinet(g) {
  // A wall-mounted observation / insect hotel cabinet between the side windows.
  const f = wall(g.ww / 2, g.cz, 1, 0);
  wb(f, M.wood, 0, 1.2, .065, .68, .86, .16);
  wb(f, M.dark, 0, 1.2, .153, .53, .69, .018);
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const p = pos(f, (c - 1) * .145, 1.0 + r * .2, .18);
    cylinder(M.metal, ...p, .047, .035, { axis: 'x', seg: 6, res: 20 });
    cylinder(M.dark, ...pos(f, (c - 1) * .145, 1.0 + r * .2, .203), .027, .012, { axis: 'x', seg: 6, res: 20 });
  }
  wb(f, M.accent, 0, 1.67, .105, .8, .09, .24);
}

function acAndPipes(g) {
  const back = wall(0, g.back, 0, -1), ax = -g.ww * .17;
  wb(back, M.trim, ax, 2.58, .11, .94, .54, .2, true);
  const fan = pos(back, ax - .15, 2.58, .222);
  cylinder(M.metal, ...fan, .19, .025, { axis: 'z', seg: 12, res: 20 });
  cylinder(M.dark, ...pos(back, ax - .15, 2.58, .24), .14, .015, { axis: 'z', seg: 12, res: 20 });
  for (let i = 0; i < 5; i++) wb(back, M.metal, ax + .26, 2.4 + i * .075, .219, .21, .018, .012);
  for (const dx of [-.33, .33]) {
    wb(back, M.metal, ax + dx, 2.22, .06, .045, .32, .12);
    wb(back, M.metal, ax + dx, 2.32, .14, .045, .045, .22);
  }
  wb(back, M.trim, ax + .6, 1.47, .07, .045, 2.2, .07);
  for (const y of [.82, 1.82]) wb(back, M.metal, ax + .6, y, .038, .09, .045, .1);
  for (const x of [-g.ww / 2 + .16, g.ww / 2 - .16]) {
    cylinder(M.accent, x, (g.top + .18) / 2, g.back - .1, .04, g.top - .18, { seg: 8, res: 20 });
    for (const y of [.55, 1.8, g.top - .18]) box(M.metal, x, y, g.back - .05, .11, .055, .14);
    box(M.accent, x, .16, g.back - .13, .08, .14, .18);
  }
}

function canopy(g) {
  const width = g.ww * .78, front = g.front + .875, z = front - .525;
  box(M.trim, 0, 3.05, z, width, .2, 1.05);
  box(M.accent, 0, 3.08, front - .027, width, .075, .054);
  box(M.trim, 0, 2.91, front - .16, width - .18, .08, .13);
  for (const x of [-g.ww * .3, -g.ww * .1, g.ww * .1, g.ww * .3]) {
    box(M.trim, x, 1.55, g.front + .55, .15, 2.8, .16);
    box(M.brick, x, .09, g.front + .55, .21, .18, .22);
    box(M.trim, x, 2.91, g.front + .55, .21, .08, .22);
  }
  for (const x of [-width / 2 + .15, width / 2 - .15]) box(M.light, x, 2.936, z, .2, .024, .25);
}

function longGable(g, d) {
  const z0 = -2.55891, z1 = d / 2, e = 3.15, peak = 3.7;
  meshFace(M.roof, [[-.55, e, z0], [-.55, e, z1], [0, peak, z1], [0, peak, z0]], [-1, 1, 0]);
  meshFace(M.roof, [[0, peak, z0], [0, peak, z1], [.55, e, z1], [.55, e, z0]], [1, 1, 0]);
  for (const [z, normal] of [[z0, -1], [z1, 1]]) {
    meshFace(M.roof, [[-.55, e, z], [.55, e, z], [0, peak, z]], [0, 0, normal]);
    meshFace(M.roof, [[-.55, 3.05, z], [.55, 3.05, z], [.55, e, z], [-.55, e, z]], [0, 0, normal]);
  }
  box(M.trim, 0, 3.06, (z0 + z1) / 2, 1.01, .02, z1 - z0);
  for (const x of [-.55, .55]) box(M.roof, x, 3.1, (z0 + z1) / 2, .09, .12, z1 - z0);
  cylinder(M.roof, 0, 3.725, (z0 + z1) / 2, .05, z1 - z0, { axis: 'z', seg: 6, res: 20 });
  for (const x of [-.47, .47]) {
    box(M.trim, x, 1.525, z1 - .18, .08, 3.05, .08);
    box(M.brick, x, .08, z1 - .18, .15, .16, .15);
  }
  box(M.trim, 0, 3.04, z1 - .18, 1.02, .1, .1);
  box(M.light, 0, 3.018, g.front + 1.42, .18, .04, .36);
}

function upperBlock(g, type) {
  const c = type === 0
    ? { x: -2.127405, z: -2.526725, w: 3.88483, d: 3.36765 }
    : { x: -1.962545, z: -1.67839, w: 3.58377, d: 3.08512 };
  box(M.wall, c.x, 4.225, c.z, c.w, .85, c.d);
  box(M.trim, c.x, 3.855, c.z, c.w + .1, .1, c.d + .1);
  hip(c.x, c.z, c.w + .4, c.d + .4, 4.65, 5.35);
  window(wall(c.x, c.z + c.d / 2), 0, 4.25, 1.42, .36, type);
  window(wall(c.x + c.w / 2, c.z, 1, 0), 0, 4.25, 1.12, .36);
  // A Korean rooftop tank, completely below the retained roof ridge.
  const tx = g.ww * .3, tz = g.back + 1.3;
  for (const dx of [-.23, .23]) for (const dz of [-.23, .23]) box(M.metal, tx + dx, 3.94, tz + dz, .06, .28, .06);
  cylinder(M.metal, tx, 4.35, tz, .4, .6, { seg: 12, res: 20 });
  for (const y of [4.09, 4.58]) cylinder(M.trim, tx, y, tz, .412, .04, { seg: 12, res: 20 });
  cylinder(M.metal, tx, 4.68, tz, .19, .06, { seg: 10, res: 20 });
  box(M.accent, tx + .38, 4.14, tz, .08, .5, .08);
}

function smallRoofVent(g) {
  // x is inside the ridge span; z lies on the back roof slope.
  const z = g.cz - .85, y = 4.08 - .7 * .85 / ((g.bodyD + .4) / 2);
  cylinder(M.metal, g.ww * .22, y + .045, z, .1, .16, { seg: 8, res: 20 });
  cylinder(M.roof, g.ww * .22, y + .13, z, .16, .045, { seg: 8, res: 20 });
}

export default async function make(row) {
  const type = row.short.includes('-06-') ? 0 : 1, expanded = row.short.includes('-b-');
  const { w, d, h } = row;
  const front = expanded ? (type === 0 ? row.entrance.z - 1.05 : row.entrance.z - 2.32254) : d / 2 - .875;
  const back = -d / 2 + .25, ww = w - .5, bodyD = front - back, cz = (front + back) / 2, top = expanded ? 3.68 : 3.38;
  const g = { front, back, ww, bodyD, cz, top };
  const wallColor = type === 0 ? (expanded ? P.peach : P.butter) : (expanded ? P.mint : P.sage);
  const accent = type === 0 ? (expanded ? P.navy : P.teal) : (expanded ? P.teal : P.navy);
  const materials = [
    { name: 'Flat pastel mineral render', color: rgb(wallColor) },
    { name: 'Ivory masonry and original slim posts', color: rgb(P.ivory) },
    { name: 'Hipped / pavilion roof', texture: 2, color: type ? (expanded ? [.8, 1.12, .94, 1] : [.9, 1.04, .86, 1]) : (expanded ? [.86, .94, 1, 1] : [.92, 1.1, 1, 1]) },
    { name: 'Original flat opaque jade glass', color: [.347, .624, .558, 1] },
    { name: 'Shared Korean ecology signage', texture: 0 },
    { name: 'Shared specimen displays and interpretation', texture: 1 },
    { name: 'Sand brick plinth', texture: 3 },
    { name: 'Oak bench and interpretation stand', texture: 4 },
    { name: 'Recesses and lamp housings', color: rgb(P.charcoal, .65) },
    { name: 'Matte grey equipment', color: rgb(P.steel, .59) },
    { name: 'Sage planting', color: rgb(P.sage, .68) },
    { name: 'Peach / lilac flowers', color: rgb(type ? P.butter : P.blush) },
    { name: 'Terracotta planters', color: rgb(P.clay) },
    { name: 'Warm door and canopy light', color: rgb(P.butter) },
    { name: 'Painted doors, gutters and trim', color: rgb(accent, .73) },
    { name: 'Potting soil', color: rgb(P.charcoal, .5) },
    { name: 'Smooth steel-blue flat roof and pavilion dome', color: rgb(P.navy, .42) },
  ];

  // Measured original closed shell, offset toward the rear to leave room for its canopy.
  box(M.brick, 0, .09, cz, ww + .15, .18, bodyD + .15);
  box(M.wall, 0, (.18 + top) / 2, cz, ww, top - .18, bodyD);
  for (const s of [-1, 1]) {
    box(M.brick, 0, .31, s > 0 ? front + .016 : back - .016, ww, .26, .04);
    box(M.brick, s * (ww / 2 + .016), .31, cz, .04, .26, bodyD);
    for (const z of [back, front]) box(M.trim, s * (ww / 2 - .055), (top + .18) / 2, z, .11, top - .18, .09);
  }
  if (expanded) {
    box(M.flatRoof, 0, 3.745, cz, ww + .4, .13, bodyD + .4);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .05), 3.82, cz, .1, .28, bodyD + .5);
      box(M.trim, 0, 3.82, cz + s * (bodyD / 2 + .2), w - .1, .28, .1);
    }
    upperBlock(g, type);
  } else {
    hip(0, cz, ww + .4, bodyD + .4, 3.38, h);
    smallRoofVent(g);
  }

  const fw = wall(0, front), bw = wall(0, back, 0, -1);
  if (type === 1 && expanded) {
    const radius = 1.96254, pz = front + .2;
    cylinder(M.trim, 0, 1.485, pz, radius, 2.65, { seg: 16, res: 20 });
    dome(pz, radius + .12, 2.81, .75);
    // The original round lobby has its own forward door and framed flower sign.
    const df = wall(0, row.entrance.z - .075);
    const jambZ = row.entrance.z - .16;
    for (const x of [-.59, .59]) box(M.trim, x, 1.18, jambZ, .14, 2.04, .22);
    box(M.trim, 0, 2.16, jambZ, 1.32, .15, .22);
    box(M.dark, 0, 1.13, row.entrance.z - .12, 1.06, 1.96, .1);
    door(df, { width: .94, height: 1.84, stepDepth: d / 2 - df.z + .01, type, lamp: false });
    wb(df, M.dark, .58, 1.84, .065, .1, .26, .07);
    wb(df, M.light, .58, 1.84, .105, .12, .16, .07, true);
    wb(df, M.dark, .58, 1.97, .1, .16, .045, .1);
    sign(wall(0, pz + radius + .025), type, 1.76, 2.38);
    for (const x of [-.55, .55]) box(M.accent, x, 2.38, pz + radius - .02, .075, .22, .19);
    // Tangent panes sit outside the curved wall, with substantial original-scale frames.
    for (const s of [-1, 1]) {
      const a = s * .82, nx = Math.sin(a), nz = Math.cos(a);
      const f = wall(nx * radius, pz + nz * radius, nx, nz);
      // Orient a small local facade as a group; every part stays attached to the cylinder.
      const start = allParts().length;
      window(wall(0, 0), 0, 1.42, .57, .98, type);
      for (const part of allParts().slice(start)) transform(part, { rotY: a * 180 / Math.PI, move: [f.x, 0, f.z] });
    }
    plant(-2.35, front + .62, 1, true);
    plant(2.35, front + .62, 1.1, true);
    bench(-3.16, front + .32, 1.14);
    bin(3.45, front + .35);
    infoBoard(2.85, front + .54, type);
    badge(fw, -3.45, 2.4, .49, .27, [128, 128, 128, 64]);
  } else {
    canopy(g);
    if (expanded) {
      longGable(g, d);
      // A short glazed entry connects the original wall to the catalog entrance.
      const z = row.entrance.z - .075;
      for (const s of [-1, 1]) {
        box(M.accent, s * .53, 1.19, (front + z) / 2, .07, 2.1, z - front);
        box(M.glass, s * .532, 1.48, (front + z) / 2, .078, .95, z - front - .08);
      }
      box(M.trim, 0, 2.25, (front + z) / 2, 1.14, .12, z - front + .1);
      door(wall(0, z), { type, stepDepth: .4 });
      sign(wall(0, z + .014), type, 2.74, 2.63);
      for (const x of [-.44, .44]) box(M.metal, x, 2.98, z + .1, .035, .16, .035);
    } else {
      door(fw, { type, stepDepth: .68 });
    }
    canopySign(g, type, expanded);
    for (const s of [-1, 1]) {
      window(fw, s * ww * .285, 1.62, 1.2, 1.23, type);
      if (type === 0) flowerBox(fw, s * ww * .285);
    }
    bench(-ww * .205, front + .48, 1.15);
    bin(ww * .2, front + .45);
    plant(-ww * .375, front + .45, .9, true);
    plant(ww * .375, front + .24, 1.06, true);
    infoBoard(ww * .405, front + .55, type);
    badge(fw, -.93, 1.95, .44, .25, [type * 128, 128, 128, 64]);
    badge(fw, 1.02, 1.15, .39, .39, [256, 128, 128, 64]);
  }

  // Retain the two original rear windows, and make the service entrance a real door.
  for (const s of [-1, 1]) window(bw, s * ww * .34, 1.34, .95, 1.15);
  door(bw, { width: .83, height: 1.96, stepDepth: .23, type, service: true });
  wb(bw, M.trim, 0, 2.42, .045, 1.05, .38, .07);
  wd(bw, M.sign, 0, 2.42, .085, .97, .3, [256, 192, 256, 64]);
  acAndPipes(g);
  if (type === 1) habitatCabinet(g);
  for (const s of [-1, 1]) {
    const f = wall(s * ww / 2, cz, s, 0);
    for (const u of [-bodyD * .24, bodyD * .24]) window(f, u, 1.72, 1.08, 1.18, type);
    wb(f, M.accent, 0, 2.85, .055, .92, .15, .1);
    for (let i = 0; i < 4; i++) wb(f, M.trim, -.3 + i * .2, 2.85, .112, .08, .08, .018);
  }
  return { materials, textures: await textures(), bake: { strength: .15 } };
}
