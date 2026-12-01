// Railway service equipment. Coordinates retain the catalog originals' layouts; front is +z.
import { roundedBox, box, cylinder, decal, allParts } from '../../kit.mjs';
import { M, materials } from './_bundle-prp025-materials.mjs';

const R = (m, x, y, z, w, h, d, r = .018, res = 2) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res, uv: .8 });
const B = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: .8 });
function C(m, x, y, z, r, h, axis = 'y', seg = 12) {
  const p = cylinder(m, x, y, z, r, h, { axis, seg, res: 5 });
  // The kit's z-axis placement swaps axes, so restore the outward triangle winding locally.
  if (axis === 'z') for (let i = 0; i < p.indices.length; i += 3) [p.indices[i + 1], p.indices[i + 2]] = [p.indices[i + 2], p.indices[i + 1]];
  return p;
}
function bounds(p) {
  p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  return p;
}
function rod(m, a, b, r = .025, seg = 8) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d), n = d.map(v => v / len);
  const u0 = Math.abs(n[1]) < .95 ? [n[2], 0, -n[0]] : [1, 0, 0];
  const ul = Math.hypot(...u0), u = u0.map(v => v / ul), v = [u[1] * n[2] - u[2] * n[1], u[2] * n[0] - u[0] * n[2], u[0] * n[1] - u[1] * n[0]];
  const p = C(m, 0, 0, 0, r, len, 'y', seg);
  for (let i = 0; i < p.positions.length; i += 3) {
    const at = p.positions.slice(i, i + 3), no = p.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      p.positions[i + k] = (a[k] + b[k]) / 2 + u[k] * at[0] + n[k] * at[1] + v[k] * at[2];
      p.normals[i + k] = u[k] * no[0] + n[k] * no[1] + v[k] * no[2];
    }
  }
  return bounds(p);
}
function ring(m, x, y, z, r, tube = .016, facing = 'y', seg = 20) {
  const positions = [], normals = [], uvs = [], indices = [], sides = 4;
  const place = (a, b, c) => facing === 'z' ? [a, c, b] : facing === 'x' ? [c, a, b] : [a, b, c];
  for (let i = 0; i <= seg; i++) for (let j = 0; j <= sides; j++) {
    const a = i / seg * Math.PI * 2, t = j / sides * Math.PI * 2;
    const n = place(Math.cos(a) * Math.cos(t), Math.sin(t), Math.sin(a) * Math.cos(t));
    const p = place((r + tube * Math.cos(t)) * Math.cos(a), tube * Math.sin(t), (r + tube * Math.cos(t)) * Math.sin(a));
    positions.push(x + p[0], y + p[1], z + p[2]); normals.push(...n); uvs.push(i / seg, j / sides);
    if (i < seg && j < sides) { const k = i * (sides + 1) + j; indices.push(k, k + 1, k + sides + 2, k, k + sides + 2, k + sides + 1); }
  }
  // Swapping axes reverses winding.
  if (facing === 'z') for (let i = 0; i < indices.length; i += 3) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]];
  const p = bounds({ material: m, positions, normals, uvs, indices }); allParts().push(p); return p;
}
function cone(m, x, bottom, z, r, h) {
  const positions = [], normals = [], uvs = [], indices = [], seg = 24;
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2, nx = Math.cos(a), nz = Math.sin(a), len = Math.hypot(h, r);
    positions.push(x + nx * r, bottom, z + nz * r, x, bottom + h, z);
    normals.push(nx * h / len, r / len, nz * h / len, nx * h / len, r / len, nz * h / len); uvs.push(i / seg, 0, i / seg, 1);
    if (i < seg) { const k = i * 2; indices.push(k, k + 1, k + 2); }
  }
  const p = bounds({ material: m, positions, normals, uvs, indices }); allParts().push(p); return p;
}
function label(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.print, x, y, z, w, h, facing), col = tile % 4, row = Math.floor(tile / 4);
  for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = (col + .015 + .97 * p.uvs[i]) / 4; p.uvs[i + 1] = (row + .015 + (tile < 6 ? .47 : .97) * p.uvs[i + 1]) / 4; }
  return p;
}
function bolt(x, y, z, face = 'y') { C(M.steel, x, y, z, .025, .014, face, 6); }
function foundation(row, kind) {
  const shifted = kind === 356 || kind === 358;
  const depth = shifted ? 3 : kind === 359 ? 3.15 : row.d;
  const z = shifted ? -.195 : 0;
  R(M.ground, 0, .04, z, row.w, .08, depth, .018, .85);
  // Fine concrete joints and inset anchor sockets are kept out of the rail flanges.
  for (const x of [-2.32, 2.32]) for (const dz of [-1.28, 1.28]) bolt(x, .085, z + dz);
  for (const x of [-.15, 2.12]) B(M.ivory, x, .0806, z, .009, .001, depth - .16);
  label(7, -2.11, .082, z + 1.14, .42, .34, 'up');
}
function track(cx, cz, y = 0) {
  for (let i = 0; i < 7; i++) {
    const z = cz - 1.1 + i * 2.2 / 6;
    R(M.wood, cx, .105 + y, z, 1.1, .07, .10, .012);
    for (const s of [-1, 1]) {
      B(M.navy, cx + s * .38, .145 + y, z, .17, .015, .135);
      for (const side of [-1, 1]) B(M.steel, cx + s * .38 + side * .056, .162 + y, z, .024, .025, .033);
    }
  }
  for (const s of [-1, 1]) {
    R(M.teal, cx + s * .38, .178 + y, cz, .06, .085, 2.4, .008);
    B(M.steel, cx + s * .38, .222 + y, cz, .067, .012, 2.4);
  }
}
function control(x, z, y = .10) {
  R(M.ivory, x, y + .175, z, .25, .35, .60, .025);
  label(8, x, y + .22, z + .303, .20, .16);
  B(M.navy, x, y + .025, z, .29, .05, .63);
  for (const sx of [-1, 1]) bolt(x + sx * .073, y + .325, z + .306, 'z');
  C(M.clay, x + .07, y + .07, z + .312, .025, .025, 'z', 8);
}
function mast(H) {
  const x = 1.1, z = -.495;
  R(M.teal, x, (.08 + H) / 2, z, .12, H - .08, .12, .012);
  R(M.steel, x, .11, z, .30, .06, .28, .01);
  for (const sx of [-1, 1]) {
    rod(M.teal, [x + sx * .89, .11, z], [x + sx * .035, 2.50, z], .026, 8);
    R(M.steel, x + sx * .89, .095, z, .20, .03, .20, .008);
    bolt(x + sx * .89, .119, z);
  }
  R(M.ivory, x, 2.1335, z, .70, .05, .08, .009);
  for (const sx of [-1, 1]) {
    R(M.navy, x + sx * .24, 2.13, z + .07, .14, .08, .09, .016);
    R(M.butter, x + sx * .24, 2.13, z + .122, .10, .045, .022, .01);
  }
  R(M.navy, x, 1.27, z + .08, .24, .32, .09, .012);
  label(13, x, 1.27, z + .127, .21, .27);
  rod(M.rubber, [1.175, .14, -.50], [1.175, 1.41, -.50], .012, 6);
  R(M.steel, x, H - .015, z, .12, .03, .12, .006);
}

function paintShop() {
  R(M.ivory, -1.2, .74, -.45, 1.7, 1.32, 1.2, .045, .45);
  R(M.teal, -1.2, .155, -.45, 1.72, .15, 1.22, .015);
  R(M.butter, -1.2, .67, .168, 1.2, .9, .035, .015);
  for (let y = .29; y < 1.1; y += .115) B(M.clay, -1.2, y, .189, 1.1, .009, .003);
  R(M.ivory, -1.2, 1.415, -.45, 1.78, .07, 1.28, .025);
  label(0, -1.2, 1.27, .154, .88, .23);
  for (const x of [-1.56, -.84]) {
    R(M.teal, x, .365, .55, .09, .57, .64, .014);
    B(M.steel, x, .10, .55, .13, .04, .68);
    for (const z of [.29, .80]) bolt(x, .126, z);
  }
  R(M.teal, -1.2, .71, .55, .90, .12, .62, .02);
  for (let i = 0; i < 7; i++) R(M.ivory, -1.587 + i * .129, .795, .55, .10, .03, .60, .009);
  label(9, -1.2, .706, .866, .80, .045);
  // Exhaust stack, collar, weather hood, wall ventilation and side service hatch.
  C(M.ivory, -.7, 1.79, -.75, .13, .68, 'y', 16);
  for (const y of [1.49, 1.93]) C(M.steel, -.7, y, -.75, .15, .035, 'y', 16);
  C(M.navy, -.7, 2.14, -.75, .115, .045, 'y', 16);
  C(M.ivory, -.7, 2.185, -.75, .18, .03, 'y', 16);
  R(M.teal, -.337, .78, -.40, .032, .65, .69, .01);
  label(10, -.318, .83, -.40, .50, .31, '+x');
  label(13, -.317, .57, -.40, .23, .12, '+x');
  R(M.steel, -.31, .63, -.13, .045, .15, .035, .008);
  label(11, -.48, 1.06, .158, .14, .14);
  for (const y of [.40, .93]) R(M.steel, -.625, y, .195, .055, .07, .027, .008);
  R(M.navy, -1.20, .265, .20, .17, .025, .035, .008);
  label(10, -1.2, .85, -1.056, 1.12, .43, '-z');
  for (const x of [-1.98, -.42]) B(M.ground, x, .73, -1.058, .012, 1.18, .007);
  R(M.teal, -.50, .29, .28, .20, .12, .25, .015);
  for (const x of [-.55, -.45]) { C(M.clay, x, .40, .28, .039, .10, 'y', 10); C(M.steel, x, .457, .28, .042, .014, 'y', 10); }
  track(1.1, -.3);
  control(1.8, -.3);
}

function sandTower(H) {
  C(M.ground, -1.2, .10, -.45, .53, .04, 'y', 24);
  C(M.ivory, -1.2, 1.22, -.45, .45, 2.20, 'y', 24);
  cone(M.teal, -1.2, 2.32, -.45, .45, H - 2.32);
  for (const y of [.45, 1.1, 1.75, 2.30]) ring(M.teal, -1.2, y, -.45, .455, .018, 'y', 24);
  for (const sx of [-1, 1]) {
    R(M.teal, -1.2 + sx * .45, .48, -.45, .08, .72, .08, .012);
    B(M.steel, -1.2 + sx * .45, .125, -.45, .17, .035, .19);
  }
  label(1, -1.2, 1.46, .007, .53, .37);
  R(M.navy, -.781, 1.37, -.24, .065, 1.26, .045, .012);
  for (let i = 0; i < 8; i++) B(i < 5 ? M.butter : M.steel, -.782, .85 + i * .145, -.212, .045, .035, .009);
  C(M.teal, -1.2, .73, .011, .16, .045, 'z', 16);
  C(M.ivory, -1.2, .73, .039, .12, .025, 'z', 16);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) bolt(-1.2 + sx * .10, .73 + sy * .10, .06, 'z');
  // Back ladder and the original three L-shaped sand delivery booms.
  for (const x of [-1.35, -1.05]) rod(M.teal, [x, .14, -.98], [x, 2.30, -.98], .019, 8);
  for (let y = .28; y < 2.3; y += .24) rod(M.steel, [-1.35, y, -.98], [-1.05, y, -.98], .014, 6);
  R(M.teal, 1.1, .64, -.3, .12, 1.12, .12, .012);
  B(M.steel, 1.1, .10, -.3, .30, .04, .30);
  for (let i = 0; i < 3; i++) {
    const y = .45 + i * .3;
    rod(M.ivory, [.3, y, -.6], [1.6, y, -.6], .045, 12);
    rod(M.ivory, [1.6, y, -.6], [1.6, y, .30], .045, 12);
    rod(M.rubber, [1.6, y, .22], [1.6, y - .12, .30], .036, 10);
    C(M.steel, .45, y, -.6, .059, .07, 'x', 10);
    C(M.teal, 1.6, y, -.46, .056, .07, 'z', 10);
    bolt(.45, y + .052, -.6);
    // Saddles physically tie each delivery arm back to the original upright.
    R(M.teal, 1.10, y - .045, -.45, .09, .045, .38, .009);
  }
  rod(M.ivory, [-.75, .25, -.70], [.55, .25, -.70], .045, 12);
  rod(M.ivory, [.55, .25, -.70], [.55, 1.05, -.70], .045, 12);
  ring(M.clay, .55, .66, -.63, .09, .012, 'z', 12);
  rod(M.steel, [.46, .66, -.63], [.64, .66, -.63], .01, 6);
  label(14, 1.1, .64, -.234, .105, .30);
}

function charger() {
  track(-1.2, -.375);
  control(-.50, -.375);
  R(M.teal, 1.1, .64, -.225, 1.2, 1.12, .80, .04, .45);
  R(M.navy, 1.1, .12, -.225, 1.24, .08, .84, .018);
  R(M.teal, 1.1, 1.18, -.225, 1.26, .04, .85, .014);
  for (const x of [.7, 1.1, 1.5]) {
    C(M.ivory, x, 1.40, -.225, .10, .40, 'y', 12);
    C(M.steel, x, 1.235, -.225, .13, .04, 'y', 12);
    for (const y of [1.34, 1.47]) C(M.ivory, x, y, -.225, .115, .025, 'y', 12);
  }
  for (const y of [.27, .52, .77, .97]) {
    R(M.ivory, 1.1, y, .195, 1.10, .04, .08, .009);
    label(10, 1.1, y - .09, .178, 1.0, .10);
  }
  label(2, 1.10, 1.204, -.43, .95, .28, 'up');
  label(8, .75, 1.08, .179, .28, .14);
  label(6, 1.1, .68, -.631, .47, .48, '-z');
  for (const x of [.59, 1.61]) B(M.navy, x, .64, -.63, .012, .88, .009);
  for (const y of [.20, 1.08]) B(M.navy, 1.1, y, -.63, 1.03, .012, .009);
  label(10, 1.1, .30, -.637, .75, .13, '-z');
  label(10, 1.707, .56, -.27, .50, .31, '+x');
  for (const y of [.37, .93]) R(M.steel, 1.64, y, .183, .055, .075, .027, .009);
  for (const x of [.58, 1.62]) for (const y of [.16, 1.13]) bolt(x, y, .186, 'z');
  R(M.steel, 1.665, .86, .08, .026, .19, .06, .01);
  const hose = [[1.70, .72, -.25], [1.94, .72, -.25], [2.02, .50, -.10], [1.88, .16, .28], [1.74, .17, .28]];
  for (let i = 1; i < hose.length; i++) rod(M.rubber, hose[i - 1], hose[i], .036, 10);
  R(M.teal, 1.74, .22, .28, .10, .20, .10, .018);
  C(M.steel, 1.74, .34, .28, .042, .08, 'y', 10);
  label(9, 1.1, .086, .49, 1.40, .14, 'up');
}

function treatment(H) {
  const x = -1.2, z = -.645;
  R(M.ground, x, .12, z, 1.88, .08, 1.48, .02);
  R(M.teal, x, .18, z, 1.70, .04, 1.30, .008);
  for (const sx of [-1, 1]) R(M.ivory, x + sx * .85, .3235, z, .12, .35, 1.30, .022);
  for (const sz of [-1, 1]) R(M.ivory, x, .3235, z + sz * .65, 1.70, .35, .12, .022);
  for (const sx of [-1, 1]) B(M.teal, x + sx * .85, .49, z, .13, .018, 1.32);
  rod(M.teal, [-2.1, .5985, -.645], [-.3, .5985, -.645], .075, 16);
  for (const px of [-2.02, -.38]) R(M.steel, px, .535, -.645, .12, .09, .18, .012);
  for (const px of [-1.92, -.48]) C(M.steel, px, .5985, -.645, .104, .055, 'x', 12);
  ring(M.teal, -1.68, .208, -.95, .14, .013, 'y', 16);
  for (let i = 0; i < 5; i++) B(M.sky, -1.16, .202, -.99 + i * .17, .74 - i * .065, .003, .009);
  label(3, x, .33, .070, .86, .24);
  label(10, x, .504, -1.24, 1.43, .15, 'up');
  R(M.steel, -1.86, .245, -.64, .23, .065, 1.10, .01);
  label(10, -1.86, .280, -.64, .20, 1.04, 'up');
  for (const px of [-1.99, -.41]) for (const pz of [-1.23, -.06]) bolt(px, .508, pz);
  rod(M.ivory, [-.4, .35, -.60], [-.20, .35, -.60], .055, 10);
  ring(M.clay, -.18, .35, -.57, .08, .014, 'z', 12);
  track(0, .495, .0085);
  control(.70, .495, .1085);
  mast(H);
}

function portal(H) {
  for (const x of [-1.95, -.45]) for (const z of [-1.245, -.045]) {
    R(M.teal, x, 1.0935, z, .09, 2.03, .09, .012);
    B(M.steel, x, .105, z, .21, .05, .20);
    bolt(x + .065, .137, z);
  }
  R(M.ivory, -1.2, 2.1685, -.645, 1.65, .12, 1.35, .025, .65);
  R(M.teal, -1.2, 2.10, -.645, 1.58, .055, 1.27, .012);
  for (const z of [-1.245, -.045]) {
    rod(M.ivory, [-1.95, .20, z], [-.45, 1.97, z], .020, 8);
    rod(M.ivory, [-.45, .20, z], [-1.95, 1.97, z], .020, 8);
  }
  R(M.teal, -1.2, .8085, -.645, .90, .40, .60, .03);
  R(M.navy, -1.2, .60, -.645, .92, .055, .63, .014);
  label(8, -1.2, .83, -.339, .43, .22);
  label(10, -1.2, .80, -.952, .65, .24, '-z');
  R(M.ivory, -1.2, 2.13, .04, 1.09, .23, .035, .012);
  label(4, -1.2, 2.13, .060, 1.04, .21);
  label(4, -1.2, 2.17, -1.327, 1.05, .10, '-z');
  for (const x of [-1.72, -.68]) {
    rod(M.steel, [x, 2.015, -.08], [x, 2.11, -.08], .024, 8);
    R(M.ivory, x, 1.91, -.08, .20, .20, .25, .025);
    C(M.navy, x, 1.91, .060, .062, .04, 'z', 12);
    C(M.sky, x, 1.91, .084, .039, .014, 'z', 12);
    for (const z of [-1.15, -.14]) bolt(x, 2.236, z);
  }
  rod(M.rubber, [-.39, .16, -1.245], [-.39, 2.07, -1.245], .012, 6);
  track(0, .495, .0085);
  control(.70, .495, .1085);
  mast(H);
}

function recovery() {
  R(M.teal, -1.2, .24, -.45, 1.4, .32, 1.1, .035);
  label(9, -1.2, .29, .107, 1.32, .10);
  R(M.ivory, -1.65, .95, -.45, .30, 1.1, .80, .026);
  R(M.butter, -.9, .725, -.45, .70, .65, .65, .035);
  R(M.teal, -1.65, 1.475, -.45, .31, .05, .81, .015);
  label(13, -1.65, 1.20, -.042, .23, .31);
  label(5, -1.25, .25, .111, .65, .24);
  label(10, -1.805, .88, -.45, .51, .46, '-x');
  ring(M.teal, -.9, .8, -.087, .195, .026, 'z', 24);
  ring(M.rubber, -.9, .8, -.056, .142, .016, 'z', 20);
  C(M.ivory, -.9, .8, -.045, .061, .05, 'z', 12);
  for (const y of [.45, 1.04]) for (const x of [-1.76, -1.54]) bolt(x, y, -.035, 'z');
  R(M.navy, -1.52, .81, -.032, .025, .18, .035, .008);
  for (const y of [.58, 1.28]) R(M.steel, -1.79, y, -.032, .035, .085, .035, .008);
  label(11, -.9, 1.055, -.45, .25, .25, 'up');
  R(M.steel, -.58, .67, -.08, .035, .16, .055, .012);
  R(M.ivory, 1.1, .41, -.3, 2.2, .22, 1.2, .035);
  for (const x of [.20, 2.0]) {
    R(M.teal, x, .19, -.3, .15, .22, .90, .012);
    for (const z of [-.85, .25]) rod(M.teal, [x, .52, z], [x, 1.10, z], .023, 8);
  }
  for (const z of [-.85, .25]) rod(M.teal, [.20, 1.1, z], [2.0, 1.1, z], .035, 12);
  label(10, 1.1, .524, -.3, 1.89, .78, 'up');
  label(9, 1.1, .414, .307, 2.02, .12);
  R(M.teal, .54, .61, -.28, .46, .17, .33, .022);
  R(M.steel, .54, .714, -.28, .20, .04, .12, .015);
  for (const x of [1.25, 1.57]) {
    R(M.butter, x, .61, -.30, .18, .18, .24, .02);
    C(M.steel, x, .735, -.30, .055, .08, 'y', 10);
  }
  label(13, -1.2, .407, -.83, .64, .18, 'up');
  for (let i = 0; i < 5; i++) ring(M.steel, .81 + i * .065, .551, -.57, .039, .010, i % 2 ? 'z' : 'y', 10);
  rod(M.rubber, [-.55, .56, -.45], [-.24, .53, -.45], .022, 8);
  rod(M.rubber, [-.24, .53, -.45], [.30, .55, -.45], .022, 8);
}

export default async function make(row) {
  const kind = Number(row.short.match(/mf-(\d+)/)[1]);
  foundation(row, kind);
  if (kind === 354) paintShop();
  else if (kind === 357) sandTower(row.h);
  else if (kind === 359) charger();
  else if (kind === 356) treatment(row.h);
  else if (kind === 358) portal(row.h);
  else if (kind === 355) recovery();
  else throw Error('Unexpected bundle member: ' + row.short);
  return { ...await materials(), bake: { far: .32, strength: .40 } };
}
