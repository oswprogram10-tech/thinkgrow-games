import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing, PALETTE, WOODS } from '../../style.mjs';

// Each plan follows the measured original, including its offset roof ridges.
// Geometry remains inside the catalog envelope; no surrounding paving is added.
const LABELS = [
  ['높인 현관 산촌 주택', '12-5'], ['바람막이 ㄱ자 주택', '12-6'],
  ['일사 확보 온실 현관집', '12-7'], ['잔디 외피 다락집', '12-8'],
];
const SOFT = { seg: 1, res: 8 };
let atlasTexture;

async function signs() {
  if (atlasTexture) return atlasTexture;
  const bands = LABELS.map(([name, number], i) => {
    const y = i * 64;
    return `<rect x="0" y="${y}" width="404" height="64" fill="${['#28564b', '#355965', '#326452', '#554c32'][i]}"/>
      <rect x="5" y="${y + 6}" width="394" height="52" rx="3" fill="none" stroke="#d6b77c" stroke-width="2"/>
      <text x="202" y="${y + 42}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="#fff0d1">${name}</text>
      <rect x="408" y="${y}" width="104" height="64" fill="#f3e5c8"/>
      <rect x="413" y="${y + 7}" width="94" height="50" rx="4" fill="none" stroke="#38594b" stroke-width="3"/>
      <text x="460" y="${y + 43}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="#274d40">${number}</text>`;
  }).join('');
  atlasTexture = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${bands}</svg>`, 512, 256);
  return atlasTexture;
}

function materialsFor(kind) {
  const materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: `bld413 ${key}`, color, ...extra }) - 1;
  const rgb = a => [...a.map(v => v / 255), 1];
  add('wall', [[.94, .86, .68, 1], [.96, .885, .70, 1], [.945, .865, .70, 1], [.43, .175, .085, 1]][kind]);
  add('cream', [.96, .89, .73, 1]);
  add('trim', [.98, .92, .79, 1]);
  add('stone', [.64, .57, .43, 1]);
  add('stoneLight', [.76, .69, .54, 1]);
  add('slate', [.13, .185, .208, 1]);
  add('roofEdge', [.115, .166, .185, 1]);
  add('turf', [.255, .35, .116, 1]);
  add('turfEdge', [.225, .305, .095, 1]);
  add('glass', [.3467, .624, .5583, 1]);
  add('teal', [.145, .365, .305, 1]);
  add('door', [[.105, .26, .23, 1], [.115, .255, .215, 1], [.105, .28, .24, 1], [.12, .26, .215, 1]][kind]);
  add('doorInset', [.17, .34, .285, 1]);
  add('brass', [.63, .42, .16, 1]);
  add('wood', [.47, .285, .14, 1]);
  add('woodLight', rgb(WOODS.oak.base));
  add('darkWood', [.315, .137, .065, 1]);
  add('brick', [.51, .255, .165, 1]);
  add('mortar', [.66, .47, .32, 1]);
  add('pipe', [.18, .285, .24, 1]);
  add('dark', [.10, .14, .14, 1]);
  add('metal', [.33, .41, .39, 1]);
  add('linen', rgb(PALETTE.cream));
  add('pot', [.62, .285, .15, 1]);
  add('leaf', [.19, .39, .145, 1]);
  add('leafLight', [.36, .53, .20, 1]);
  add('warmLight', [1, .76, .34, 1]);
  add('sign', [1, 1, 1, 1], { texture: 0 });
  return { materials, M };
}

function face(mat, pts) {
  const a = pts[1].map((v, i) => v - pts[0][i]), b = pts[2].map((v, i) => v - pts[0][i]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n); n = n.map(v => v / len);
  const indices = [];
  for (let i = 1; i < pts.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material: mat, positions: pts.flat(), normals: pts.flatMap(() => n),
    uvs: pts.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...pts.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...pts.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function beam(mat, a, b, thickness = .06) {
  const d = b.map((v, k) => v - a[k]), len = Math.hypot(...d), u = d.map(v => v / len);
  const t = Math.abs(u[0]) < .9 ? [1, 0, 0] : [0, 0, 1];
  let v = [u[1] * t[2] - u[2] * t[1], u[2] * t[0] - u[0] * t[2], u[0] * t[1] - u[1] * t[0]];
  const l = Math.hypot(...v); v = v.map(n => n / l * thickness / 2);
  const q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const corners = p => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) => p.map((n, k) => n + s * v[k] + t * q[k]));
  const A = corners(a), B = corners(b);
  face(mat, A); face(mat, [...B].reverse());
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(mat, [A[j], A[i], B[i], B[j]]); }
}

function ridge(mat, cx, top, cz, width) {
  const r = .05, center = top - Math.sqrt(3) * r / 2;
  const ring = x => Array.from({ length: 6 }, (_, i) => [x, center + Math.sin(i * Math.PI / 3) * r, cz + Math.cos(i * Math.PI / 3) * r]);
  const A = ring(cx - width / 2), B = ring(cx + width / 2);
  face(mat, A); face(mat, [...B].reverse());
  for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; face(mat, [A[j], A[i], B[i], B[j]]); }
}

function gable(M, cx, cz, w, d, eave, peak, top, turf = false) {
  const mat = turf ? M.turf : M.slate, edge = turf ? M.turfEdge : M.roofEdge;
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2, low = eave - .10;
  face(mat, [[x0, eave, z1], [x1, eave, z1], [x1, peak, cz], [x0, peak, cz]]);
  face(mat, [[x1, eave, z0], [x0, eave, z0], [x0, peak, cz], [x1, peak, cz]]);
  face(mat, [[x0, low, z0], [x0, low, z1], [x0, eave, z1], [x0, peak, cz], [x0, eave, z0]]);
  face(mat, [[x1, low, z1], [x1, low, z0], [x1, eave, z0], [x1, peak, cz], [x1, eave, z1]]);
  face(edge, [[x0, low, z1], [x0, low, z0], [x1, low, z0], [x1, low, z1]]);
  for (const z of [z0, z1]) box(edge, cx, eave - .05, z, w, .12, .09);
  ridge(mat, cx, top, cz, w);
}

function hip(M, cx, cz, w, d, eave, peak, ridgeHalf) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const A = [cx - ridgeHalf, peak, cz], B = [cx + ridgeHalf, peak, cz];
  face(M.slate, [[x0, eave, z1], [x1, eave, z1], B, A]);
  face(M.slate, [[x1, eave, z0], [x0, eave, z0], A, B]);
  face(M.slate, [[x0, eave, z0], [x0, eave, z1], A]);
  face(M.slate, [[x1, eave, z1], [x1, eave, z0], B]);
  for (const z of [z0, z1]) box(M.roofEdge, cx, eave, z, w, .12, .10);
  for (const x of [x0, x1]) box(M.roofEdge, x, eave, cz, .10, .12, d);
}

function window(M, x, y, z, w = .77, h = .91, angle = 0, detail = 0) {
  local(x, y, z, angle, () => {
    // All layers are separated along their normal, including windows on the side and rear walls.
    box(M.glass, 0, 0, .075, w - .12, h - .12, .025);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .055, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .055, w - .13, .065, .075);
      box(M.linen, s * (w / 2 - .105), .01, .092, .045, h - .17, .006);
    }
    box(M.trim, 0, 0, .102, .035, h - .13, .022);
    box(M.trim, 0, -.045, .105, w - .13, .035, .022);
    box(M.trim, 0, -h / 2 - .005, .055, w + .09, .07, .19);
    if (detail % 2 === 0) {
      box(M.pot, w * .18, -h * .29, .098, .11, .075, .008);
      box(M.leaf, w * .18, -h * .19, .099, .08, .13, .007);
    } else {
      box(M.woodLight, 0, -h * .27, .098, w * .45, .027, .008);
      box(M.linen, -w * .14, -h * .18, .099, .065, .13, .007);
    }
  });
}

function door(M, x, y0, front, wall, w = .72, h = 1.40) {
  const frameFront = front - .04, depth = Math.max(.08, frameFront - wall), cz = frameFront - depth / 2;
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 + .04), y0 + h / 2, cz, .08, h + .12, depth);
  box(M.trim, x, y0 + h + .05, cz, w + .16, .10, depth);
  box(M.door, x, y0 + h / 2, front - .03, w, h, .06);
  for (const s of [-1, 1]) box(M.doorInset, x + s * w * .24, y0 + h * .53, front + .008, w * .30, h * .77, .012);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * w * .30, y0 + h / 2, front + .020, .016, h * .82, .012);
  box(M.brass, x + w * .30, y0 + h * .49, front + .044, .027, .14, .025);
  box(M.stoneLight, x, y0 + .015, (front + wall) / 2, w + .23, .05, Math.max(.20, front - wall + .13));
}

function label(M, kind, x, y, z, w = 1.65, angle = 0, h = .235) {
  local(x, y, z, angle, () => {
    box(M.wood, 0, 0, .025, w + .05, h + .055, .05);
    const p = decal(M.sign, 0, 0, .054, w, h, '+z'), v = kind * 64;
    p.uvs = [0, (v + 64) / 256, 404 / 512, (v + 64) / 256, 404 / 512, v / 256, 0, v / 256];
  });
}

function number(M, kind, x, y, z, angle = 0, scale = 1) {
  local(x, y, z, angle, () => {
    box(M.trim, 0, 0, .018 * scale, .30 * scale, .205 * scale, .036 * scale);
    const p = decal(M.sign, 0, 0, .039 * scale, .28 * scale, .18 * scale, '+z'), v = kind * 64;
    p.uvs = [408 / 512, (v + 64) / 256, 1, (v + 64) / 256, 1, v / 256, 408 / 512, v / 256];
  });
}

function lantern(M, x, y, z, scale = 1) {
  box(M.dark, x, y, z + .025 * scale, .12 * scale, .21 * scale, .05 * scale);
  box(M.warmLight, x, y, z + .077 * scale, .09 * scale, .14 * scale, .06 * scale);
  for (const yy of [-.09, .09]) box(M.dark, x, y + yy * scale, z + .085 * scale, .15 * scale, .035 * scale, .14 * scale);
  box(M.dark, x, y, z + .112 * scale, .018 * scale, .15 * scale, .015 * scale);
}

function windowBox(M, x, y, wall, width = .57) {
  box(M.wood, x, y, wall + .11, width, .14, .22);
  box(M.darkWood, x, y + .075, wall + .11, width + .025, .025, .235);
  for (const s of [-1, 1]) box(M.dark, x + s * width * .32, y - .09, wall + .09, .035, .06, .18);
  for (let i = 0; i < 3; i++) roundedBox(i % 2 ? M.leafLight : M.leaf, x + (i - 1) * width * .27,
    y + .15, wall + .12, .17, .17 + (i % 2) * .04, .15, .025, SOFT);
}

function firewood(M, x, z) {
  for (const dz of [-.10, .10]) box(M.darkWood, x, .02, z + dz, .43, .04, .03);
  for (let row = 0; row < 2; row++) for (let i = 0; i < 3 - row; i++) {
    const xx = x + (i - (2 - row) / 2) * .12, yy = .10 + row * Math.sqrt(3) * .06;
    cylinder(M.darkWood, xx, yy, z, .06, .26, { axis: 'z', seg: 8, res: 8 });
    cylinder(M.woodLight, xx, yy, z + .134, .045, .008, { axis: 'z', seg: 8, res: 8 });
  }
}

function planter(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .115 * scale, .24 * scale, { seg: 8, res: 8 });
  cylinder(M.cream, x, .238 * scale, z, .123 * scale, .035 * scale, { seg: 8, res: 8 });
  for (let i = 0; i < 3; i++) roundedBox(i % 2 ? M.leafLight : M.leaf, x + (i - 1) * .055 * scale,
    (.34 + (i % 2) * .07) * scale, z, .15 * scale, .23 * scale, .13 * scale, .025 * scale, SOFT);
}

function bench(M, x, z, w = .92) {
  for (const s of [-1, 1]) {
    box(M.darkWood, x + s * w * .35, .20, z, .055, .40, .27);
    box(M.darkWood, x + s * w * .35, .48, z - .11, .04, .45, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .41, z - .10 + i * .09, w, .055, .075);
  for (const y of [.58, .70]) box(M.wood, x, y, z - .11, w, .065, .035);
}

function chimney(M, x, z, bottom = 2.50) {
  box(M.brick, x, (bottom + 3.60) / 2, z, .35, 3.60 - bottom, .42);
  box(M.trim, x, 3.65, z, .45, .10, .52);
  for (const y of [3.24, 3.40, 3.56]) {
    box(M.mortar, x, y, z + .212, .35, .014, .008);
    box(M.mortar, x + .177, y, z, .008, .014, .42);
  }
}

function drain(M, x, z, top, angle = 0, base = .12) {
  local(x, 0, z, angle, () => {
    cylinder(M.pipe, 0, (top + base) / 2, .035, .025, top - base, { seg: 8, res: 8 });
    for (const y of [base + .20, top * .57, top - .13]) box(M.metal, 0, y, .018, .075, .025, .04);
    box(M.pipe, 0, top + .015, .115, .055, .055, .23);
  });
}

function utilities(M, back, x = 0, y = .49) {
  local(x, y, back, 180, () => {
    for (const s of [-1, 1]) box(M.dark, s * .215, -.20, .075, .035, .04, .18);
    roundedBox(M.trim, 0, 0, .08, .56, .36, .16, .018, SOFT);
    cylinder(M.dark, -.08, 0, .171, .115, .012, { axis: 'z', seg: 10, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.metal, -.08, i * .037, .184, .20, .012, .012);
    for (let i = -2; i <= 2; i++) box(M.metal, .185, i * .038, .170, .07, .011, .012);
  });
  for (let i = 0; i < 2; i++) local(x + .46 + i * .27, 0, back, 180, () => {
    box(i ? M.teal : M.slate, 0, .18, .10, .22, .36, .18);
    box(M.dark, 0, .373, .10, .235, .027, .195);
    box(M.trim, 0, .23, .196, .11, .055, .012);
  });
}

function mailbox(M, x, y, z) {
  roundedBox(M.teal, x, y, z + .065, .24, .29, .13, .015, SOFT);
  box(M.dark, x, y + .065, z + .136, .17, .018, .012);
  box(M.brass, x + .065, y - .065, z + .137, .023, .023, .014);
}

function ordinaryWindows(M, form, frontX, sideZ, backX, raised = false) {
  const { left, right, front, back } = form;
  const yf = raised ? 1.755 : 1.185, ys = raised ? 1.715 : 1.145, yb = raised ? 1.79 : 1.22;
  for (const [i, x] of frontX.entries()) window(M, x, yf, front, .77, .91, 0, i);
  for (const [i, z] of sideZ.entries()) {
    window(M, right, ys, z, .73, .83, 90, i);
    if (!form.omitLeft?.includes(i)) window(M, left, ys, z, .73, .83, -90, i + 1);
  }
  for (const [i, x] of backX.entries()) window(M, x, yb, back, .73, .78, 180, i);
}

function house005(M, row) {
  const cz = -.41190, front = .98810, back = -1.81190;
  // The raised one-storey body has a complete supporting stone plinth.
  box(M.stone, 0, .375, cz, 4, .75, 2.95);
  box(M.wall, 0, 1.85, cz, 3.85, 2.20, 2.80);
  gable(M, 0, cz, row.w, 3.20, 2.95, 4.05, row.h);
  ordinaryWindows(M, { left: -1.925, right: 1.925, front, back }, [-1.078, 1.078], [-1.16789, .34411], [-.9625, .9625], true);
  box(M.wood, -1.3, .685, 1.38811, 1.2, .13, .8);
  for (let i = 1; i < 6; i++) box(M.darkWood, -1.9 + i * .20, .752, 1.38811, .008, .004, .78);
  for (const x of [-1.80, -.80]) for (const z of [1.055, 1.70811]) {
    box(M.darkWood, x, 1.225, z, .09, 2.25, .09);
    box(M.stone, x, .05, z, .13, .10, .13);
  }
  gable(M, -1.3, 1.38811, 1.4, .96, 2.35, 2.70, 2.7683);
  for (let i = 0; i < 5; i++) {
    const y = .15 * i, z = 1.94311 - .19 * i;
    box(M.stoneLight, 0, y + .0825, z, 1, .165, .215);
  }
  // The catalog's approach marker is beyond the stair; keep the original raised door at the wall.
  door(M, 0, .75, 1.14311, front);
  for (const x of [-.50, .50]) {
    const postZ = row.d / 2 - .0275;
    beam(M.darkWood, [x, .65, postZ], [x, 1.40, 1.09], .065);
    box(M.darkWood, x, .325, postZ, .055, .65, .055);
    box(M.darkWood, x, 1.0825, 1.09, .055, .635, .055);
  }
  label(M, 0, .92, 2.56, front, 1.65);
  number(M, 0, -.57, 1.85, front, 0, .80); lantern(M, .58, 1.77, front);
  mailbox(M, -1.64, 1.13, front);
  windowBox(M, 1.078, 1.16, front, .62);
  bench(M, 1.25, 1.43, 1.02); planter(M, 1.83, 1.77, .83);
  chimney(M, -.95, -1.01189);
  for (const x of [-1.87, 1.87]) drain(M, x, back, 2.85, 180, .08);
  utilities(M, back, 0, .47);
  for (const y of [.23, .48]) box(M.stoneLight, 0, y, front + .079, 3.96, .012, .008);
}

function house006(M, row) {
  const front = .60, back = -2.20;
  box(M.stone, .35, .09, -.80, 4.05, .18, 2.95);
  box(M.wall, .35, 1.305, -.80, 3.90, 2.25, 2.80);
  box(M.stone, -1.65, .09, .70, 1.45, .18, 3.15);
  box(M.wall, -1.65, 1.03, .70, 1.30, 1.70, 3.00);
  gable(M, .35, -.80, 4.30, 3.20, 2.43, 3.73, row.h);
  gable(M, -1.65, .70, 1.70, 3.40, 1.88, 2.78, 2.8483);
  ordinaryWindows(M, { left: -1.60, right: 2.30, front, back, omitLeft: [1] }, [-.742, 1.442], [-1.556, -.044], [-.625, 1.325]);
  for (const z of [-.11, 1.51]) {
    window(M, -1, 1.145, z, .73, .83, 90, 0);
    window(M, -2.30, 1.145, z, .73, .83, -90, 1);
  }
  window(M, -1.65, 1.16, 2.20, .77, .91, 0, 0);
  window(M, -1.975, 1.22, -.80, .377, .78, 180, 1);
  door(M, row.entrance.x, .18, row.entrance.z, front);
  for (let i = 0; i < 2; i++) box(M.stoneLight, .35, .045 + i * .05, .92 - i * .14, .98, .09, .28);
  label(M, 1, .67, 2.10, front, 1.95);
  number(M, 1, .95, 1.80, front); lantern(M, -.21, 1.87, front); mailbox(M, 2.05, 1.07, front);
  windowBox(M, 1.442, .59, front);
  bench(M, 1.47, 1.15, 1.05);
  planter(M, 2.16, 1.63, .85); planter(M, -2.14, 2.32, .80);
  chimney(M, -.60, -.90);
  drain(M, 2.24, back, 2.34, 180); drain(M, -2.24, 2.20, 1.80);
  utilities(M, back, .33);
}

function house007(M, row) {
  const front = 1.0275, back = -2.2725;
  box(M.stone, 0, .09, -.6225, 3.95, .18, 3.45);
  box(M.wall, 0, 1.38, -.6225, 3.80, 2.40, 3.30);
  gable(M, 0, -.6225, row.w, 3.70, 2.58, 4.03, row.h);
  ordinaryWindows(M, { left: -1.90, right: 1.90, front, back }, [-1.064, 1.064], [-1.5135, .2685], [-.95, .95]);
  const sunFront = 2.0775, sunBack = .9775, sunZ = 1.5275;
  box(M.stone, 0, .09, sunZ, 2.15, .18, 1.25);
  // Individual flat jade panes and teal joinery, including the fully glazed side walls.
  for (const x of [-.72, .72]) box(M.glass, x, .93, sunFront, .52, 1.50, .025);
  box(M.glass, 0, 1.575, sunFront, .90, .21, .025);
  for (const x of [-1, 1]) local(x, .93, sunZ, x * 90, () => {
    box(M.glass, 0, 0, 0, sunFront - sunBack, 1.50, .025);
    for (const s of [-1, 0, 1]) box(M.teal, s * .52, 0, .027, .055, 1.50, .055);
    for (const y of [-.72, -.28, .72]) box(M.teal, 0, y, .027, 1.10, .055, .055);
    box(M.pot, -.24, -.53, .017, .19, .17, .007);
    box(M.leaf, -.24, -.33, .018, .15, .24, .007);
  });
  for (const x of [-.975, -.445, .445, .975]) box(M.teal, x, .93, sunFront + .025, .055, 1.50, .055);
  for (const y of [.21, .58, 1.65]) box(M.teal, 0, y, sunFront + .025, 2, .055, .055);
  hip(M, 0, sunZ, 2.40, 1.50, 1.68, 2.58, .60);
  door(M, 0, .18, row.entrance.z, sunFront, .60, 1.125);
  for (let i = 0; i < 2; i++) box(M.stoneLight, 0, .04 + i * .03, 2.3775 - i * .12, .94, .08, .28);
  // The small front nameplate touches the glazed transom; the full-size board is fixed to the east wall.
  label(M, 2, 0, 1.505, sunFront + .04, 1.80, 0, .15);
  label(M, 2, 1.90, 2.09, -.62, 1.80, 90);
  number(M, 2, 1.52, 1.86, front); lantern(M, 1.55, 1.44, front); mailbox(M, -1.60, .99, front);
  bench(M, 1.53, 1.61, .71); planter(M, -1.60, 1.89, .86); planter(M, 1.63, 2.16, .76);
  chimney(M, -.95, -1.2225);
  for (const x of [-1.84, 1.84]) drain(M, x, back, 2.48, 180);
  utilities(M, back, 0);
}

function house008(M, row) {
  const front = 1.649, back = -1.951;
  box(M.stone, 0, .09, -.151, 3.55, .18, 3.75);
  box(M.wall, 0, 1.13, -.151, 3.40, 1.90, 3.60);
  gable(M, 0, -.151, row.w, 4, 2.08, 3.58, 3.6483, true);
  // Thick planted side skins run to the ground, as in the original earth-sheltered house.
  for (const x of [-1.70, 1.70]) box(M.turf, x, 1, -.351, .35, 2, 3.50);
  // The original cream window ledges remain visible through the thick planted side skins.
  for (const s of [-1, 1]) for (const z of [-1.123, .821]) local(s * 1.875, .725, z, s * 90, () => {
    box(M.trim, 0, 0, .007, .82, .035, .014);
  });
  ordinaryWindows(M, { left: -1.70, right: 1.70, front, back }, [-.952, .952], [], [-.85, .85]);
  door(M, 0, .18, row.entrance.z, front);
  for (let i = 0; i < 2; i++) box(M.stoneLight, 0, .04 + i * .03, 1.949 - i * .12, .95, .08, .28);
  // Full cream dormer, its original left-right slate gable and small upper opening.
  box(M.stoneLight, .40, 2.22, 1.149, 1.35, .16, 1.75);
  box(M.cream, .40, 2.70, 1.149, 1.20, .80, 1.60);
  gable(M, .40, 1.149, 1.60, 2.004, 3.10, 4, row.h);
  window(M, .40, 2.67, 1.949, .48, .65, 0, 0);
  for (const x of [-.20, 1]) window(M, x, 2.87, 1.55, .40, .40, x < 0 ? -90 : 90, 1);
  chimney(M, -.95, -.751);
  label(M, 3, .17, 1.88, front, 1.70);
  number(M, 3, 1.52, 1.60, front); lantern(M, -.505, 1.48, front, .70); mailbox(M, -1.52, 1.03, front);
  bench(M, 1.25, 2.02, .82); planter(M, -1.42, 1.99, .82);
  firewood(M, -.86, 2.01);
  for (const x of [-1.64, 1.64]) drain(M, x, front, 2.01);
  utilities(M, back, 0, .47);
  // Quiet brick joints confined to the small exposed entrance pier.
  for (let i = 0; i < 5; i++) box(M.mortar, -1.54, .33 + i * .28, front + .006, .24, .012, .008);
}

async function make(row, kind, build) {
  const { materials, M } = materialsFor(kind);
  build(M, row);
  return { materials, textures: [await signs()], bake: { strength: .15 } };
}

export const make005 = row => make(row, 0, house005);
export const make006 = row => make(row, 1, house006);
export const make007 = row => make(row, 2, house007);
export const make008 = row => make(row, 3, house008);
