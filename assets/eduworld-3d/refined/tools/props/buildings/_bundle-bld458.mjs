import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture } from '../../style.mjs';

// Measured on the turf originals: 1.85 m centres, one / two / three separate
// gables, with the second unit raised 0.24 m. All original walls remain solid.
const FRONT = 1.6075, BACK = -1.6925, ROOF_FRONT = 1.8075, ROOF_BACK = -1.8925;
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const normal = v => { const d = Math.hypot(...v) || 1; return v.map(n => n / d); };

function face(material, vertices, outward) {
  let vs = vertices;
  const cross = ps => {
    const a = ps[1].map((v, k) => v - ps[0][k]), b = ps[2].map((v, k) => v - ps[0][k]);
    return normal([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
  };
  let n = cross(vs);
  if (outward && n.reduce((s, v, k) => s + v * outward[k], 0) < 0) { vs = [...vs].reverse(); n = cross(vs); }
  const axis = n.map(Math.abs).indexOf(Math.max(...n.map(Math.abs))), axes = axis === 1 ? [0, 2] : axis === 0 ? [2, 1] : [0, 1];
  const indices = [];
  for (let i = 1; i < vs.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vs.flat(), normals: vs.flatMap(() => n), uvs: vs.flatMap(p => [p[axes[0]], p[axes[1]]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vs.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vs.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function beam(material, a, b, width, depth) {
  const mid = a.map((v, k) => (v + b[k]) / 2), dx = b[0] - a[0], dy = b[1] - a[1];
  const p = box(material, ...mid, width, Math.hypot(dx, dy), depth);
  transform(p, { rotZ: -Math.atan2(dx, dy) * 180 / Math.PI, about: mid });
}

function leaf(material, x, y, z, rx, ry, rz) {
  const seg = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let r = 1; r < 4; r++) for (let s = 0; s <= seg; s++) {
    const a = -Math.PI / 2 + r * Math.PI / 4, b = s * 2 * Math.PI / seg;
    const n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
    positions.push(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz);
    normals.push(...normal([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(s / seg, r / 4);
  }
  const top = positions.length / 3; positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let s = 0; s < seg; s++) {
    indices.push(0, s + 1, s + 2);
    for (let r = 0; r < 2; r++) { const k = 1 + r * (seg + 1) + s; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + s; indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function atlas(material, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256, (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

let sharedTextures;
function textures() {
  return sharedTextures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#eee2bf"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#24584e">
        <g stroke="#ad874d" stroke-width="2" fill="none">
          <rect x="3" y="3" width="250" height="42" rx="3"/>
          <rect x="3" y="51" width="250" height="42" rx="3"/>
          <rect x="3" y="99" width="250" height="42" rx="3"/>
        </g>
        <text x="128" y="32" font-size="27">작은 터프 하우스</text>
        <text x="128" y="80" font-size="30">터프 농가</text>
        <text x="128" y="128" font-size="27">연결형 터프 주택</text>
        <rect x="0" y="144" width="256" height="36" fill="#24584e"/>
        <g fill="#f5e6bb" font-size="25">
          <text x="42" y="171">12-1</text><text x="128" y="171">12-2</text><text x="213" y="171">12-3</text>
        </g>
        <text x="64" y="205" font-size="23">우편함</text>
        <text x="192" y="205" font-size="23">분리수거</text>
        <text x="128" y="240" font-size="22">아이슬란드 · 터프 마을</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 458, marks: false }),
  ]);
}

function roof(M, x, eave) {
  const ridge = eave + 1.1, top = ridge + .0683;
  // Flat, untextured sod slopes and the original narrow ridge / eave timbers.
  // Neither roof furniture nor individual grass blades are introduced.
  for (const s of [-1, 1]) {
    const x0 = x + s * .975;
    face(M.turf, [[x0, eave, ROOF_BACK], [x0, eave, ROOF_FRONT], [x, ridge, ROOF_FRONT], [x, ridge, ROOF_BACK]], [s, 1, 0]);
    face(M.turf, [[x0, eave - .09, ROOF_FRONT], [x0, eave - .09, ROOF_BACK], [x, ridge - .09, ROOF_BACK], [x, ridge - .09, ROOF_FRONT]], [-s, -1, 0]);
    box(M.turf, x + s * .99, eave - .025, -.0425, .06, .17, 3.7);
  }
  for (const [z, s] of [[ROOF_FRONT, 1], [ROOF_BACK, -1]]) {
    face(M.wall, [[x - .975, eave - .09, z], [x + .975, eave - .09, z], [x, ridge, z]], [0, 0, s]);
    for (const side of [-1, 1]) face(M.turf, [[x, top, z], [x + side * .065, ridge - .012, z], [x, ridge - .02, z]], [0, 0, s]);
  }
  for (const s of [-1, 1]) face(M.turf,
    [[x, top, ROOF_BACK], [x, top, ROOF_FRONT], [x + s * .065, ridge - .012, ROOF_FRONT], [x + s * .065, ridge - .012, ROOF_BACK]], [s, 1, 0]);
  for (const s of [-1, 1]) {
    beam(M.timber, [x + s * .87, eave - .02, 1.8475], [x, ridge - .03, 1.8475], .07, .09);
    beam(M.wallEdge, [x + s * .945, eave - .025, -1.8815], [x, ridge - .025, -1.8815], .055, .022);
  }
}

function window(M, x, y, z, w = .5, h = .62, facing = '+z', inside = true) {
  const first = allParts().length;
  box(M.glass, 0, 0, .107, w - .12, h - .12, .036);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .03), 0, .071, .06, h, .142);
    box(M.trim, 0, s * (h / 2 - .03), .071, w - .12, .06, .142);
  }
  box(M.trim, 0, -.015, .15, .025, h - .12, .028);
  box(M.trim, 0, -.015, .15, w - .12, .025, .028);
  box(M.trim, 0, -h / 2 - .022, .111, w + .06, .065, .208);
  if (inside) {
    for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .086), .012, .13, .038, h - .15, .008);
    box(M.timber, .035, -h / 2 + .105, .137, w * .55, .018, .012);
    box(M.book, -.075, -h / 2 + .16, .14, .045, .1, .012);
    box(M.butter, -.02, -h / 2 + .147, .141, .035, .075, .012);
    box(M.pot, .095, -h / 2 + .145, .14, .063, .07, .015);
    leaf(M.leaf, .095, -h / 2 + .222, .141, .061, .055, .01);
  }
  const rotY = facing === '-z' ? 180 : facing === '+x' ? 90 : facing === '-x' ? -90 : 0;
  for (const p of allParts().slice(first)) transform(p, { rotY, move: [x, y, z] });
}

function flowerBox(M, x, z, alternate) {
  const y = .565;
  box(M.dark, x, y, z - .06, .34, .045, .18);
  roundedBox(M.pot, x, y, z + .012, .4, .13, .135, .013, { seg: 1, res: 5 });
  box(M.soil, x, y + .065, z + .01, .35, .01, .105);
  for (let i = 0; i < 3; i++) {
    const xx = x + (i - 1) * .12;
    leaf(M.leaf, xx, y + .12, z + .006, .082, .067, .042);
    leaf(alternate ? M.butter : M.flower, xx + .016, y + .183, z + .018, .037, .035, .026);
  }
}

function door(M, cx, index, kind) {
  const x = cx - .3, y0 = .14;
  // The original dark leaf is kept in the house wall. The small fabric awning
  // is wall hung and open below; the entrance marker does not create a vestibule.
  box(M.door, x, .69, 1.705, .55, 1.1, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .315, .75, 1.679, .08, 1.22, .143);
  box(M.trim, x, 1.32, 1.679, .55, .08, .143);
  box(M.trim, x, y0 + .025, 1.685, .55, .05, .15);
  for (const dx of [-.168, 0, .168]) box(M.timber, x + dx, .69, 1.745, .014, .9, .014);
  box(M.wallEdge, x, .285, 1.743, .47, .04, .012);
  for (const yy of [.39, 1.035]) box(M.dark, x - .273, yy, 1.748, .045, .062, .024);
  cylinder(M.brass, x + .17, .708, 1.775, .025, .054, { axis: 'z', seg: 8, res: 5 });
  box(M.brass, x + .17, .7, 1.746, .038, .115, .016);
  box(M.stone, x, .045, 1.753, .8, .09, .255);
  box(M.trim, x, .115, 1.718, .7, .05, .245);
  box(M.dark, x, .144, 1.752, .47, .008, .145);

  const center = [x, 1.458, 1.731];
  transform(box(M.awning, ...center, .83, .045, .275), { rotX: 12, about: center });
  for (const dx of [-.27, 0, .27]) {
    const p = box(M.trim, x + dx, 1.484, 1.731, .065, .006, .275);
    transform(p, { rotX: 12, about: center });
  }
  box(M.awning, x, 1.411, 1.867, .83, .07, .018);

  const lx = cx - .76;
  box(M.dark, lx, 1.48, FRONT + .035, .13, .19, .07);
  box(M.lamp, lx, 1.475, FRONT + .079, .088, .12, .025);
  box(M.timber, lx, 1.59, FRONT + .062, .17, .035, .125);
  box(M.door, lx, 1.215, FRONT + .025, .18, .11, .05);
  atlas(M.labels, lx, 1.215, FRONT + .053, .17, .094, [index * 85, 144, 85, 36]);
  roundedBox(M.mail, lx, .94, FRONT + .048, .18, .22, .096, .012, { seg: 1, res: 5 });
  box(M.dark, lx, .985, FRONT + .099, .125, .013, .008);
  atlas(M.labels, lx, .905, FRONT + .101, .14, .044, [0, 180, 128, 36]);
  // One compact bin beside the door, kept clear of the threshold.
  if ((index + kind) % 2 === 0) {
    box(M.bin, lx, .17, 1.731, .18, .34, .2);
    box(M.dark, lx, .348, 1.731, .202, .035, .218);
    atlas(M.labels, lx, .228, 1.837, .135, .042, [128, 180, 128, 36]);
  }
}

function bench(M, x) {
  const z = 1.757;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .205, .145, z, .035, .29, .17);
    box(M.dark, x + s * .205, .365, z - .055, .026, .28, .025);
  }
  for (const dz of [-.057, .008, .073]) box(M.wood, x, .297, z + dz, .52, .035, .052, { uv: .65 });
  for (const y of [.4, .485]) box(M.wood, x, y, z - .065, .52, .055, .028, { uv: .65 });
}

function pot(M, x, z, alternate) {
  cylinder(M.pot, x, .09, z, .085, .18, { seg: 8, res: 5 });
  cylinder(M.trim, x, .175, z, .092, .026, { seg: 8, res: 5 });
  box(M.soil, x, .19, z, .12, .01, .11);
  box(M.timber, x, .275, z, .015, .18, .015);
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    leaf(i % 2 ? M.leafLight : M.leaf, x + Math.cos(a) * .025, .3 + (i % 2) * .07, z + Math.sin(a) * .02, .073, .065, .055);
  }
  if (alternate) leaf(M.flower, x, .407, z, .035, .034, .03);
}

function utilities(M, centers, count, eaves, row) {
  // Wall-mounted equipment stays below the eaves and inside the original roof
  // overhang. The turf banks already occupy the full catalog width.
  const x = centers[0] - .25, z = BACK - .075, y = count > 1 ? 1.575 : 1.48;
  const acHeight = count > 1 ? .26 : .34, fan = count > 1 ? .09 : .12;
  for (const dx of [-.22, .22]) box(M.dark, x + dx, y - acHeight / 2 + .005, BACK - .09, .035, .03, .18);
  roundedBox(M.trim, x, y, z, .63, acHeight, .15, .019, { seg: 1, res: 5 });
  cylinder(M.dark, x - .14, y, z - .08, fan, .012, { axis: 'z', seg: 12, res: 5 });
  cylinder(M.steel, x - .14, y, z - .089, .036, .012, { axis: 'z', seg: 8, res: 5 });
  for (const s of [-1, 1]) {
    box(M.steel, x - .14 + s * fan * .4, y, z - .086, .009, fan * 1.75, .008);
    box(M.steel, x - .14, y + s * fan * .4, z - .086, fan * 1.75, .009, .008);
  }
  for (let i = 0; i < 4; i++) box(M.steel, x + .15, y - .075 + i * .05, z - .084, .16, .013, .012);
  box(M.trim, x + .32, y - .08, BACK - .034, .03, .25, .06);

  const rx = centers.at(-1) + .71, pz = -1.839, top = eaves.at(-1) - .1;
  cylinder(M.pipe, rx, (top + .18) / 2, pz, .025, top - .18, { seg: 8, res: 5 });
  cylinder(M.pipe, rx, top - .012, (pz + BACK) / 2, .025, BACK - pz, { axis: 'z', seg: 8, res: 5 });
  for (const yy of [.4, 1.24]) box(M.dark, rx, yy, BACK - .081, .07, .035, .17);
  cylinder(M.pipe, rx, .18, -1.854, .025, .057, { axis: 'z', seg: 8, res: 5 });
  // Rear glazing is framed independently; the original full back wall remains.
  if (count === 1) window(M, .36, 1.02, BACK + .02, .46, .5, '-z');
  else window(M, centers[1] + .15, 1.705, BACK + .02, .48, .35, '-z');

  if (count > 1) {
    const width = row.w - .51;
    box(M.rearStone, 0, .78, -1.3925, width, 1.3, .8);
    // Low, clean stone courses on the original connecting back wall.
    for (const yy of [.54, .97]) box(M.stoneJoint, 0, yy, -1.797, width, .014, .009);
    for (let r = 0; r < 3; r++) for (let xx = -width / 2 + .36 + (r % 2) * .28; xx < width / 2 - .1; xx += .6)
      box(M.stoneJoint, xx, .335 + r * .43, -1.797, .012, .4, .009);
  }
}

export default async function make(row) {
  const count = Math.max(1, Math.min(3, Math.round((row.w - .21) / 1.85))), kind = count - 1;
  const centers = Array.from({ length: count }, (_, i) => (i - (count - 1) / 2) * 1.85);
  const eaves = centers.map((_, i) => 1.81 + (i === 1 ? .24 : 0));
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [.314, .1356, .063, 1]);
  add('wallEdge', [.343, .152, .071, 1]);
  add('turf', [.2307, .314, .1095, 1]);
  add('trim', [.9473, .8714, .7084, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('rearStone', [.4125, .3712, .2918, 1]);
  add('stoneJoint', [.505, .457, .36, 1]);
  add('timber', [.6172, .402, .1651, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('door', [[.1384, .2623, .227, 1], [.105, .211, .28, 1], [.105, .25, .173, 1]][kind]);
  add('awning', [[.1384, .2623, .227, 1], [.105, .211, .28, 1], [.343, .152, .071, 1]][kind]);
  add('mail', rgb(kind === 1 ? P.navy : P.teal, .6));
  add('bin', rgb(kind === 2 ? P.teal : P.navy, .52));
  add('brass', [.6584, .4397, .147, 1]);
  add('dark', rgb(P.charcoal, .4));
  add('steel', rgb(P.steel, .46));
  add('pipe', rgb(P.charcoal, .62));
  add('curtain', rgb(kind === 1 ? P.peach : P.cream));
  add('lamp', rgb(P.butter));
  add('butter', rgb(P.butter));
  add('book', rgb(kind === 2 ? P.lilac : P.blush, .7));
  add('pot', rgb(P.clay, .72));
  add('soil', [.1, .072, .036, 1]);
  add('leaf', [.16, .29, .1, 1]);
  add('leafLight', [.26, .395, .15, 1]);
  add('flower', rgb(kind === 2 ? P.lilac : P.blush, .9));
  add('labels', [1, 1, 1, 1], { texture: 0 });
  add('wood', [1, 1, 1, 1], { texture: 1 });

  centers.forEach((x, i) => {
    const eave = eaves[i];
    box(M.stone, x, .08, -.0425, 1.9, .16, 3.45);
    box(M.wall, x, (.16 + eave) / 2, -.0425, 1.75, eave - .16, 3.3);
    for (const s of [-1, 1]) box(M.turf, x + s * .9, (eave + .29) / 2, -.1425, .26, eave + .09, 3.3);
    roof(M, x, eave);
    // Sparse timber board joints keep large facade colours clean and flat.
    for (const dx of [-.69, -.46, -.23, 0, .23, .46, .69])
      box(M.wallEdge, x + dx, (.17 + eave) / 2, FRONT + .004, .011, eave - .17, .008);
    for (const dx of [-.62, 0, .62]) box(M.stoneJoint, x + dx, .075, 1.684, .012, .135, .006);
    window(M, x + .44, .995, FRONT);
    flowerBox(M, x + .44, 1.72, kind === 1);
    door(M, x, i, kind);
    bench(M, x + .43);
    pot(M, x + .785, 1.755, (i + kind) % 2 === 1);
    const mainSign = i === (count === 3 ? 1 : 0), sy = eave + .12;
    const sw = mainSign ? 1.19 : .99, sh = mainSign ? .225 : .155;
    roundedBox(M.door, x, sy, ROOF_FRONT + .025, sw + .035, sh + .035, .05, .012, { seg: 1, res: 5 });
    atlas(M.labels, x, sy, ROOF_FRONT + .053, sw, sh, mainSign ? [0, kind * 48, 256, 48] : [0, 216, 256, 40]);
  });
  utilities(M, centers, count, eaves, row);
  return { materials, textures: await textures(), bake: { strength: .15 } };
}
