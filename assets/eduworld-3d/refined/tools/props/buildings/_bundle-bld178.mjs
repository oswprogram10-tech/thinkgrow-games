// L06 어린이극장 / 전통연희관. The source dimensions below are shared ratios,
// measured from all four originals, rather than a new theatre silhouette.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, drawing, woodTexture } from '../../style.mjs';

const M = { wall: 0, cream: 1, slate: 2, brick: 3, glass: 4, door: 5,
  green: 6, stone: 7, dark: 8, brass: 9, accent: 10, leaf: 11, pot: 12,
  metal: 13, light: 14, seam: 15, wood: 16, signs: 17, posters: 18, labels: 19 };
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const mul = (c, k) => c.map(v => v * k);
const rgb = c => [...c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; }), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const B = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d);
const soft = (m, x, y, z, w, h, d, r = .025) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });
const SLATE = mix(P.charcoal, P.teal, .35);
const THEMES = [
  { name: '어린이극장', sub: '인형극 · 동화 무대', wall: mix(P.cream, P.butter, .32),
    accent: P.teal, sign: mul(P.teal, .53), door: mul(mix(P.teal, P.sage, .2), .78), brick: mix(P.clay, P.peach, .08) },
  { name: '어린이극장', sub: '상상 가득 · 가족 공연', wall: mix(P.cream, P.mint, .54),
    accent: P.navy, sign: mul(P.navy, .75), door: mul(mix(P.teal, P.navy, .55), .75), brick: mix(P.clay, P.blush, .16) },
  { name: '전통연희관', sub: '우리 가락 · 신명 나는 무대', wall: mix(P.cream, P.butter, .46),
    accent: P.clay, sign: mul(mix(WOODS.walnut.base, P.clay, .3), .66), door: mul(mix(P.teal, P.sage, .12), .74), brick: mul(P.clay, .98) },
  { name: '전통연희관', sub: '풍물 · 탈춤 · 우리 문화', wall: mix(P.cream, P.peach, .58),
    accent: mix(P.navy, P.blush, .32), sign: mul(mix(P.navy, P.clay, .42), .66),
    door: mul(mix(P.navy, P.teal, .25), .72), brick: mix(P.clay, P.blush, .10) },
];

// These four atlases/recipes are byte-identical across the entire bundle.
const FONT = 'WenQuanYi Zen Hei, sans-serif';
const SIGN_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${THEMES.map((t, i) => {
  const x = (i % 2) * 256, y = Math.floor(i / 2) * 128;
  return `<g transform="translate(${x} ${y})"><rect width="256" height="128" fill="${hex(t.sign)}"/>
    <rect x="5" y="5" width="246" height="118" rx="4" stroke="${hex(P.butter)}" stroke-width="2" fill="none"/>
    <text x="128" y="25" font-family="${FONT}" font-size="13" text-anchor="middle" fill="${hex(P.butter)}">동네 문화무대 ♪</text>
    <text x="128" y="68" font-family="${FONT}" font-weight="bold" font-size="35" text-anchor="middle" fill="${hex(P.ivory)}">${t.name}</text>
    <text x="128" y="95" font-family="${FONT}" font-size="13" text-anchor="middle" fill="${hex(P.ivory)}">${t.sub}</text>
    <path d="M38 109H218" stroke="${hex(P.butter)}" stroke-width="2"/></g>`;
}).join('')}</svg>`;
const POSTER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${THEMES.map((t, i) => {
  const x = (i % 2) * 128, y = Math.floor(i / 2) * 128;
  const art = i < 2
    ? `<path d="M15 30H113V94H15Z" fill="${hex(P.navy)}"/><path d="M15 30Q48 62 25 94H15ZM113 30Q80 62 103 94H113Z" fill="${hex(i ? P.blush : P.peach)}"/>
       <path d="M35 88L41 58H56L62 88M70 88L76 54H91L96 88" fill="${hex(P.butter)}"/>
       <circle cx="49" cy="49" r="11" fill="${hex(P.cream)}"/><circle cx="83" cy="45" r="11" fill="${hex(P.cream)}"/>
       <path d="M39 41L44 28L52 39L58 29L60 44M74 37L80 26L84 37L93 28L95 42" fill="${hex(P.sage)}"/>
       <circle cx="46" cy="48" r="1.5"/><circle cx="53" cy="48" r="1.5"/><path d="M45 54Q50 58 54 53" fill="none" stroke="${hex(P.clay)}"/>`
    : `<circle cx="64" cy="65" r="32" fill="${hex(P.clay)}" stroke="${hex(P.navy)}" stroke-width="5"/>
       <path d="M35 65A29 29 0 0 1 93 65Q77 48 64 65Q48 84 35 65" fill="${hex(P.navy)}"/>
       <path d="M29 96L102 39M25 42L103 96" stroke="${hex(P.brass)}" stroke-width="4"/>
       <path d="M27 29Q39 31 43 41M92 29Q87 40 77 42" fill="none" stroke="${hex(P.teal)}" stroke-width="4"/>`;
  return `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="${hex(P.ivory)}"/>
    <rect x="3" y="3" width="122" height="122" fill="none" stroke="${hex(t.sign)}" stroke-width="3"/>
    <text x="64" y="21" font-family="${FONT}" font-weight="bold" font-size="15" text-anchor="middle" fill="${hex(t.sign)}">${i < 2 ? '주말 인형극' : '우리 가락 한마당'}</text>${art}
    <text x="64" y="115" font-family="${FONT}" font-size="13" text-anchor="middle" fill="${hex(t.sign)}">토요일 오후 2시</text></g>`;
}).join('')}</svg>`;
const LABEL_TEXT = ['26-1', '26-2', '27-1', '27-2', '매표소', '어서 오세요', '공연 안내', '관계자 입구'];
const LABEL_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${LABEL_TEXT.map((t, i) => {
  const x = (i % 2) * 128, y = Math.floor(i / 2) * 64;
  return `<g transform="translate(${x} ${y})"><rect width="128" height="64" fill="${hex(mul(P.teal, .55))}"/>
    <rect x="3" y="3" width="122" height="58" rx="4" fill="none" stroke="${hex(P.butter)}" stroke-width="2"/>
    <text x="64" y="42" font-family="${FONT}" font-size="${i < 4 ? 31 : 22}" text-anchor="middle" fill="${hex(P.ivory)}">${t}</text></g>`;
}).join('')}</svg>`;

function atlas(material, cell, cols, rows, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  for (let k = 0; k < p.uvs.length; k += 2) {
    p.uvs[k] = (cell % cols + p.uvs[k]) / cols;
    p.uvs[k + 1] = (Math.floor(cell / cols) + p.uvs[k + 1]) / rows;
  }
  return p;
}
function face(material, vertices, normal) {
  let pts = vertices.map(p => [...p]);
  const sub = (a, b) => a.map((v, k) => v - b[k]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
  if (n.reduce((sum, v, k) => sum + v * normal[k], 0) < 0) {
    pts.reverse(); n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
  }
  const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
  const positions = pts.flat();
  const part = { material, positions, normals: pts.flatMap(() => n),
    uvs: pts.flatMap((_, i) => [[0, 1], [1, 1], [1, 0], [0, 0]][i]),
    indices: pts.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map(k => Math.min(...pts.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...pts.map(p => p[k]))) } };
  allParts().push(part); return part;
}
function dimensions(row, isB) {
  const cx = isB ? -.0225 : -.06, w = row.w - (isB ? .345 : .27), d = row.d - (isB ? 1.85 : 1.62);
  const cz = isB ? -.775 : -.615, top = isB ? 3.98 : 3.53;
  const ex = row.entrance.x, ez = row.entrance.z, ew = w * (isB ? .6 : .45), ed = isB ? 1.5 : .95;
  const entryFront = ez - .2, entryBack = entryFront - ed;
  return { cx, cz, w, d, top, left: cx - w / 2, right: cx + w / 2,
    back: cz - d / 2, front: cz + d / 2, ex, ez, ew, ed, entryFront, entryBack,
    entryZ: (entryFront + entryBack) / 2, roofW: row.w - (isB ? .045 : .17),
    roofBack: -row.d / 2 + (isB ? 0 : .045), roofFront: cz + d / 2 + .15,
    towerW: w * .65, towerD: d * .38, towerZ: cz - d * .25 };
}
function gable(g) {
  const x0 = g.cx - g.roofW / 2, x1 = g.cx + g.roofW / 2, peak = 4.23, eave = 3.53, thick = .10;
  for (const z of [g.roofBack, g.roofFront]) {
    const top = [[x0, eave, z], [x1, eave, z], [x1, peak, g.cz], [x0, peak, g.cz]];
    const bottom = top.map(([x, y, zz]) => [x, y - thick, zz]);
    face(M.slate, top, [0, 1, 0]); face(M.slate, bottom, [0, -1, 0]);
    face(M.slate, [top[0], top[1], bottom[1], bottom[0]], [0, 0, Math.sign(z - g.cz)]);
    for (const [a, b, s] of [[0, 3, -1], [1, 2, 1]]) face(M.slate, [top[a], top[b], bottom[b], bottom[a]], [s, 0, 0]);
    // Narrow standing seams are raised, never coplanar with the slate panels.
    for (let i = 1; i < 7; i++) {
      const x = x0 + g.roofW * i / 7;
      face(M.seam, [[x - .008, eave + .009, z], [x + .008, eave + .009, z],
        [x + .008, peak + .009, g.cz], [x - .008, peak + .009, g.cz]], [0, 1, 0]);
    }
  }
  for (const s of [-1, 1]) {
    const x = g.cx + s * (g.w / 2 + .01);
    face(M.wall, [[x, eave - .04, g.roofBack + .07], [x, eave - .04, g.roofFront - .07], [x, peak - thick - .01, g.cz]], [s, 0, 0]);
  }
  cylinder(M.slate, g.cx, 4.255, g.cz, .05, g.roofW, { axis: 'x', seg: 6, res: 20 });
  for (const z of [g.roofBack, g.roofFront]) B(M.slate, g.cx, 3.48, z, g.roofW, .12, .09);
}
function barrel(g) {
  const n = 16, half = g.roofW / 2;
  const curve = i => [g.cx + half * Math.cos(Math.PI * i / n), g.top + 1.5 * Math.sin(Math.PI * i / n)];
  for (let i = 0; i < n; i++) {
    const [x0, y0] = curve(i), [x1, y1] = curve(i + 1);
    face(M.slate, [[x0, y0, g.roofBack], [x0, y0, g.roofFront], [x1, y1, g.roofFront], [x1, y1, g.roofBack]], [0, 1, 0]);
    // Both ends are filled solid cream right up to the exact original arch.
    for (const [z, nz] of [[g.roofBack, -1], [g.roofFront, 1]]) {
      const pts = [[x0, g.top - .06, z], [x1, g.top - .06, z], [x1, y1, z], [x0, y0, z]];
      face(M.cream, pts, [0, 0, nz]);
    }
  }
  for (const z of [g.roofBack, g.roofFront]) B(M.cream, g.cx, g.top - .07, z - Math.sign(z - g.cz) * .075, g.roofW, .14, .15);
  // Fine seams along the original vault facets give it the scale of sheet slate.
  for (const i of [3, 5, 7, 9, 11, 13]) {
    const [x, y] = curve(i);
    B(M.seam, x, y + .009, (g.roofBack + g.roofFront) / 2, .015, .016, g.roofFront - g.roofBack);
  }
}
function windowFrame(x, y, z, w, h, side = false) {
  const partsAt = allParts().length;
  // Original dimensions: 65 mm reveals, 35 mm mullions, 36 mm glass.
  for (const s of [-1, 1]) {
    B(M.cream, x + s * (w / 2 + .0325), y, z + .04, .065, h + .13, .075);
    B(M.cream, x, y + s * (h / 2 + .0325), z + .04, w, .065, .075);
  }
  B(M.glass, x, y, z + .085, w, h, .036);
  B(M.cream, x, y, z + .111, .035, h, .024);
  B(M.cream, x, y - .0475, z + .111, w, .035, .024);
  B(M.cream, x, y - h / 2 - .07, z + .07, w + .22, .07, .19);
  // Curtain folds and a rehearsal/program shelf sit behind the original opaque pane.
  for (const s of [-1, 1]) B(M.accent, x + s * w * .40, y, z + .055, w * .1, h * .87, .014);
  B(M.wood, x, y - h * .35, z + .045, w * .7, .045, .05);
  for (let i = 0; i < 3; i++) B(i % 2 ? M.brick : M.accent, x - .12 + i * .12, y - h * .23, z + .045, .065, h * .16, .025);
  if (side) {
    // Build in a local front frame, then turn the entire opening to +x.
    for (const part of allParts().slice(partsAt)) transform(part, { rotY: 90, about: [x, y, z] });
  }
}
function mainShell(row, g, isB) {
  B(M.stone, g.cx, .10, g.cz, g.w + .15, .20, g.d + .15);
  B(M.wall, g.cx, (.18 + g.top) / 2, g.cz, g.w, g.top - .18, g.d);
  // A low coloured plinth and corner quoins leave the big render faces flat.
  for (const z of [g.back, g.front]) B(M.cream, g.cx, .28, z + Math.sign(z - g.cz) * .014, g.w, .17, .04);
  for (const x of [g.left, g.right]) B(M.cream, x, .28, g.cz, .045, .17, g.d);
  for (const x of [g.left + .085, g.right - .085]) for (const z of [g.back, g.front]) {
    B(M.cream, x, 1.80, z + Math.sign(z - g.cz) * .023, .11, 3.0, .05);
  }
  if (isB) barrel(g); else gable(g);
  for (const z of [g.cz - g.d * .3, g.cz, g.cz + g.d * .3]) windowFrame(g.right + .03, 2.39, z, g.d * .17, .65, true);
}
function flatParapet(cx, cz, w, d, y, top) {
  B(M.slate, cx, y + .065, cz, w + .4, .13, d + .4);
  for (const s of [-1, 1]) {
    B(M.cream, cx + s * (w / 2 + .2), (y + top) / 2, cz, .10, top - y, d + .4);
    B(M.cream, cx, (y + top) / 2, cz + s * (d / 2 + .2), w + .4, top - y, .10);
  }
}
function tower(row, g) {
  const y0 = g.top + .07, y1 = y0 + 2.6;
  B(M.stone, g.cx, y0 - .08, g.towerZ, g.towerW + .15, .16, g.towerD + .15);
  B(M.brick, g.cx, (y0 + y1) / 2, g.towerZ, g.towerW, 2.6, g.towerD);
  flatParapet(g.cx, g.towerZ, g.towerW, g.towerD, y1, row.h);
  // Restrained brick-red reliefs and slate louvres keep the fly tower unmistakable.
  for (const z of [g.towerZ - g.towerD / 2, g.towerZ + g.towerD / 2]) {
    for (const x of [g.cx - g.towerW * .34, g.cx + g.towerW * .34]) {
      B(M.brick, x, y1 - .9, z + Math.sign(z - g.towerZ) * .015, .075, 1.55, .035);
    }
    const zz = z + Math.sign(z - g.towerZ) * .025;
    B(M.dark, g.cx, y1 - .55, zz, 1.12, .28, .04);
    for (let i = 0; i < 4; i++) B(M.brick, g.cx, y1 - .64 + i * .06, zz + Math.sign(z - g.towerZ) * .026, 1.04, .025, .02);
  }
}
function frontWall(g) {
  const openings = [{ x: g.ex, w: .88, y0: .18, y1: 1.70 },
    ...[-1, 1].map(s => ({ x: g.ex + s * g.ew * .3, w: g.ew * .23 + .13, y0: .55, y1: 1.78 }))];
  const cutsX = [...new Set([g.ex - g.ew / 2, g.ex + g.ew / 2,
    ...openings.flatMap(o => [o.x - o.w / 2, o.x + o.w / 2])])].sort((a, b) => a - b);
  const cutsY = [.18, .55, 1.70, 1.78, 2.28];
  for (let i = 0; i < cutsX.length - 1; i++) for (let j = 0; j < cutsY.length - 1; j++) {
    const x = (cutsX[i] + cutsX[i + 1]) / 2, y = (cutsY[j] + cutsY[j + 1]) / 2;
    if (openings.some(o => Math.abs(x - o.x) < o.w / 2 - .0001 && y > o.y0 && y < o.y1)) continue;
    B(M.cream, x, y, g.entryFront - .055, cutsX[i + 1] - cutsX[i], cutsY[j + 1] - cutsY[j], .11);
  }
}
function doorway(g) {
  const z = g.ez;
  for (const s of [-1, 1]) B(M.cream, g.ex + s * .41, .94, z - .12, .06, 1.52, .16);
  B(M.cream, g.ex, 1.67, z - .12, .88, .07, .16);
  for (const s of [-1, 1]) {
    B(M.door, g.ex + s * .18, .88, z - .03, .35, 1.40, .06);
    B(M.glass, g.ex + s * .18, 1.26, z + .006, .235, .42, .012);
    B(M.brass, g.ex + s * .052, .90, z + .038, .022, .32, .035);
    B(M.brass, g.ex + s * .18, .64, z + .006, .24, .025, .012);
  }
  B(M.dark, g.ex, .88, z + .005, .012, 1.40, .012);
  // The actual leaf is centred on the catalog entrance and faces its +z normal.
  B(M.stone, g.ex, .04, z - .02, .90, .08, .28);
  B(M.cream, g.ex, .10, z + .10, .90, .08, .28);
  B(M.wood, g.ex, .146, z + .11, .65, .012, .18);
}
function entry(row, g, cell) {
  B(M.stone, g.ex, .10, g.entryZ, g.ew + .15, .16, g.ed + .15);
  B(M.cream, g.ex, .205, g.entryZ, g.ew, .05, g.ed);
  B(M.cream, g.ex, 1.23, g.entryBack + .06, g.ew, 2.10, .12);
  for (const s of [-1, 1]) B(M.cream, g.ex + s * (g.ew / 2 - .06), 1.23, g.entryZ, .12, 2.10, g.ed);
  frontWall(g);
  B(M.cream, g.ex, 2.23, g.entryZ, g.ew, .10, g.ed);
  flatParapet(g.ex, g.entryZ, g.ew, g.ed, 2.28, 2.56);
  for (const s of [-1, 1]) windowFrame(g.ex + s * g.ew * .3, 1.165, g.entryFront, g.ew * .23, 1.10);
  doorway(g);
  // Full original green canopy: 70 cm deep at precisely the old 2.05 m height.
  B(M.green, g.ex, 2.115, g.ez + .10, g.ew + .25, .13, .70);
  // Slim alternating fascia stripes make the neighbourhood awning legible from the street.
  const awningW = g.ew + .25;
  for (let i = 0; i < 9; i++) {
    const x = g.ex - awningW / 2 + awningW * (i + .5) / 9;
    B(i % 2 ? M.cream : M.accent, x, 2.115, g.ez + .443, awningW / 18, .095, .014);
  }
  for (const s of [-1, 1]) {
    B(M.green, g.ex + s * g.ew * .40, 2.015, g.entryFront + .03, .055, .18, .06);
    const brace = B(M.green, g.ex + s * g.ew * .40, 2.015, g.entryFront + .13, .045, .045, .29);
    transform(brace, { rotX: -26, about: [g.ex + s * g.ew * .40, 2.015, g.entryFront + .13] });
  }
  // Original sign panel above the projecting block, with a proper framed name.
  B(M.door, g.ex, 2.695, g.ez - .12, 1.8, .75, .09);
  atlas(M.signs, cell, 2, 2, g.ex, 2.695, g.ez - .068, 1.77, .72);
  const lampX = g.ex + g.ew * .18;
  B(M.dark, lampX, 1.93, g.entryFront + .09, .16, .17, .18);
  B(M.light, lampX, 1.912, g.entryFront + .187, .105, .10, .018);
  B(M.cream, g.ex - g.ew * .18, 1.94, g.entryFront + .067, .35, .19, .035);
  atlas(M.labels, cell, 2, 4, g.ex - g.ew * .18, 1.94, g.entryFront + .09, .32, .16);
  // Ticket counter equipment remains behind the two original flat green panes.
  B(M.wood, g.ex - g.ew * .3, .92, g.entryFront - .13, g.ew * .22, .08, .26);
  B(M.dark, g.ex - g.ew * .3, 1.09, g.entryFront - .18, .22, .22, .035);
  B(M.accent, g.ex - g.ew * .3, 1.09, g.entryFront - .157, .18, .16, .012);
}
function plant(x, z, flowers = false) {
  cylinder(M.pot, x, .15, z, .15, .30, { seg: 8, res: 10 });
  cylinder(M.cream, x, .285, z, .163, .045, { seg: 8, res: 10 });
  B(M.dark, x, .31, z, .19, .015, .19);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * .075, yy = .46 + (i % 2) * .12;
    B(M.leaf, xx, yy, z, .019, (yy - .31) * 2, .019);
    const leaf = soft(M.leaf, xx, yy + .07, z, .16, .07, .14, .025);
    transform(leaf, { rotZ: i % 2 ? -25 : 25, about: [xx, yy + .07, z] });
    if (flowers) cylinder(i % 2 ? M.light : M.accent, xx, yy + .13, z, .054, .075, { seg: 6, res: 10 });
  }
}
function bench(x, z, isB) {
  for (const dx of [-.47, .47]) {
    B(M.dark, x + dx, .235, z, .055, .47, .38);
    B(M.dark, x + dx, .67, z - .17, .055, .58, .055);
  }
  for (const dz of [-.13, 0, .13]) soft(M.wood, x, .49, z + dz, 1.25, .055, .105, .015);
  for (const y of [.72, .87]) soft(M.wood, x, y, z - .18, 1.25, .11, .045, .016);
  if (isB) for (const dx of [-.55, .55]) B(M.accent, x + dx, .67, z + .015, .045, .05, .40);
}
function poster(cell, x, y, z, w = .65, h = .84) {
  soft(M.dark, x, y, z + .042, w + .10, h + .10, .085, .018);
  atlas(M.posters, cell, 2, 2, x, y, z + .092, w, h);
}
function street(row, g, cell, isB, traditional) {
  const benchX = g.right - .93, benchZ = g.front + .64;
  bench(benchX, benchZ, isB);
  plant(g.ex - g.ew / 2 - .25, g.ez - .02, true);
  plant(g.ex + g.ew / 2 + .27, g.ez + .03, !traditional);
  // Performance programme beside the front lobby, with supported wall hardware.
  const px = g.right - .99;
  poster(cell, px, 2.08, g.front + .012, .68, .87);
  B(M.cream, px, 2.67, g.front + .055, .72, .23, .06);
  atlas(M.labels, 6, 2, 4, px, 2.67, g.front + .092, .67, .18);
  const binX = g.right - .24, binZ = g.front + .32;
  soft(M.accent, binX, .285, binZ, .32, .57, .33, .035);
  B(M.dark, binX, .48, binZ + .171, .18, .065, .016);
  soft(M.cream, binX, .59, binZ, .35, .045, .35, .018);
  B(M.cream, binX, .25, binZ + .17, .11, .12, .014);
  // Compact wall-hung condenser, with real brackets, connected conduit and fan.
  const ax = g.right - .90, az = g.front + .19;
  soft(M.metal, ax, 1.10, az, .75, .43, .32, .028);
  for (const dx of [-.25, .25]) {
    B(M.dark, ax + dx, .845, az - .06, .045, .08, .36);
    B(M.dark, ax + dx, .91, g.front + .018, .045, .21, .045);
  }
  cylinder(M.dark, ax - .15, 1.10, az + .171, .145, .016, { axis: 'z', seg: 12, res: 10 });
  for (const dx of [-.24, -.15, -.06]) B(M.metal, ax + dx, 1.10, az + .185, .015, .25, .014);
  for (let i = 0; i < 4; i++) B(M.dark, ax + .22, .985 + i * .07, az + .168, .17, .024, .012);
  B(M.cream, ax + .40, .75, g.front + .026, .035, .58, .035);
  // Venue-specific small details, safely alongside the same entrance block.
  if (traditional) {
    for (const x of [g.ex - g.ew / 2 + .17, g.ex + g.ew / 2 - .17]) {
      B(M.brass, x, 2.01, g.entryFront + .10, .035, .035, .22);
      cylinder(M.accent, x, 1.81, g.entryFront + .21, .105, .29, { seg: 8, res: 10 });
      B(M.brass, x, 1.64, g.entryFront + .21, .08, .04, .08);
    }
  } else {
    const x = g.ex + g.ew / 2 - .28;
    B(M.cream, x, .64, g.entryFront + .08, .24, .30, .055);
    atlas(M.labels, 4, 2, 4, x, .64, g.entryFront + .117, .21, .25);
  }
}
function services(row, g, isB) {
  // Two drain leaders touch the rear wall; gutter elbows connect at the roof.
  for (const x of [g.left + .17, g.right - .17]) {
    const z = g.back - .060;
    cylinder(M.slate, x, (g.top - .12) / 2 + .10, z, .034, g.top - .12, { seg: 8, res: 10 });
    B(M.slate, x, g.top - .075, z, .075, .09, .17);
    for (const y of [.48, 1.75, g.top - .35]) B(M.brass, x, y, g.back - .036, .09, .035, .075);
    B(M.slate, x, .12, z - .016, .075, .07, .09);
  }
  // Backstage door is a framed, saturated double-panel leaf, with sill and step.
  const dx = g.cx + g.w * .26, dz = g.back;
  B(M.cream, dx, .99, dz - .035, 1.04, 1.72, .07);
  B(M.door, dx, .97, dz - .079, .85, 1.56, .025);
  B(M.accent, dx, 1.22, dz - .099, .62, .29, .012);
  B(M.accent, dx, .56, dz - .099, .62, .29, .012);
  B(M.brass, dx - .27, .99, dz - .112, .035, .20, .018);
  B(M.stone, dx, .07, dz + .035, 1.12, .14, .29);
  B(M.cream, dx, 1.98, dz - .035, .68, .22, .055);
  atlas(M.labels, 7, 2, 4, dx, 1.98, dz - .070, .63, .18, '-z');
  B(M.dark, dx + .68, 1.91, dz - .055, .16, .21, .10);
  B(M.light, dx + .68, 1.91, dz - .113, .105, .13, .016);
  // Shallow ventilation grilles and a covered utility meter belong on the rear.
  for (const x of [g.cx - g.w * .24, g.cx + .05]) {
    B(M.cream, x, 2.66, dz - .035, .82, .40, .07);
    B(M.dark, x, 2.66, dz - .078, .67, .27, .018);
    for (let i = 0; i < 4; i++) B(M.metal, x, 2.56 + i * .065, dz - .093, .68, .025, .015);
  }
  B(M.metal, g.left + .75, .95, dz - .045, .40, .54, .09);
  B(M.dark, g.left + .75, 1.04, dz - .098, .20, .13, .012);
  B(M.cream, g.left + .75, .38, dz - .033, .035, .61, .035);
  // One low, wide extractor seats on the existing entrance flat roof.
  const vx = g.ex + g.ew * .31, vz = g.entryBack + .20;
  B(M.metal, vx, 2.48, vz, .52, .14, .37);
  B(M.slate, vx, 2.56, vz, .56, .035, .41);
  for (let i = 0; i < 3; i++) B(M.dark, vx - .15 + i * .15, 2.585, vz, .045, .012, .25);
}

export async function makeTheatre(row, traditional = false) {
  const isB = /-b-v1$/.test(row.short || row.id || ''), cell = (traditional ? 2 : 0) + (isB ? 1 : 0);
  const t = THEMES[cell], g = dimensions(row, isB);
  const colors = [t.wall, mix(P.cream, P.butter, .15), isB ? mix(SLATE, P.navy, .28) : SLATE, t.brick, null, t.door,
    mul(mix(P.sage, P.teal, isB ? .48 : .08), .92), P.sand, mul(P.charcoal, .68), P.brass,
    t.accent, mul(mix(P.sage, P.teal, .45), .72), P.clay, mix(P.steel, P.warmGrey, .25),
    P.butter, mul(SLATE, 1.09)];
  const names = ['Flat clear plaster', 'Cream reveals and parapets', 'Original dark slate', 'Brick red fly tower',
    'Original opaque green glass', 'Saturated double doors', 'Original green front canopy', 'Sandstone foundation and steps',
    'Dark hardware', 'Brass fittings', 'Venue accent enamel', 'Plant leaves', 'Terracotta pots', 'Utility metal',
    'Warm door lights', 'Raised slate seams'];
  const materials = colors.map((c, i) => ({ name: names[i], color: i === M.glass ? [.347, .624, .558, 1] : rgb(c) }));
  materials.push({ name: 'Oak waiting benches and ticket counter', texture: 0 },
    { name: 'Shared Korean venue name atlas', texture: 1 }, { name: 'Shared illustrated programme atlas', texture: 2 },
    { name: 'Shared Korean plaques and address atlas', texture: 3 });
  mainShell(row, g, isB); tower(row, g); entry(row, g, cell);
  street(row, g, cell, isB, traditional); services(row, g, isB);
  return { materials, textures: [await woodTexture('oak', { size: 128, marks: false }),
    await drawing(SIGN_SVG, 512, 256), await drawing(POSTER_SVG, 256, 256), await drawing(LABEL_SVG, 256, 256)],
    bake: { strength: .15 } };
}
