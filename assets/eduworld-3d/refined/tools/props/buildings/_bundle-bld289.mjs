import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, roofTexture, drawing, labelTexture } from '../../style.mjs';

const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const soft = { seg: 1, res: 0.18 };

function face(material, vertices, repeat = 1.4) {
  const a = vertices[1].map((v, i) => v - vertices[0][i]);
  const b = vertices[2].map((v, i) => v - vertices[0][i]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const positions = vertices.flat(), normal = n.map(v => v / length);
  allParts().push({ material, positions, normals: vertices.flatMap(() => normal),
    uvs: vertices.flatMap(v => [v[0] / repeat, (v[1] + v[2]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } });
}

function local(x, y, z, facing, make) {
  const start = allParts().length, rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  make();
  for (const part of allParts().slice(start)) transform(part, { rotY, move: [x, y, z] });
}

function line(M, a, b, thickness, depth, color = M.steel) {
  const dx = b[0] - a[0], dy = b[1] - a[1], length = Math.hypot(dx, dy), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
  const part = box(color, x, y, (a[2] + b[2]) / 2, length, thickness, depth);
  transform(part, { rotZ: Math.atan2(dy, dx) * 180 / Math.PI, about: [x, y, (a[2] + b[2]) / 2] });
}

function windowFrame(M, x, y, z, w, h, facing = '+z', product = true) {
  local(x, y, z, facing, () => {
    // The flat tinted pane sits behind the ivory frame and its two slim glazing bars.
    box(M.glass, 0, 0, .04, w - .14, h - .14, .022);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .033), 0, .068, .066, h, .08);
      box(M.trim, 0, s * (h / 2 - .033), .068, w - .14, .066, .08);
    }
    box(M.trim, 0, 0, .111, .034, h - .14, .026);
    box(M.trim, 0, -.045, .111, w - .14, .034, .026);
    box(M.sill, 0, -h / 2 - .047, .075, w + .11, .075, .18);
    if (product) {
      box(M.wood, 0, -h * .28, .006, w - .2, .035, .11);
      for (let i = 0; i < 2; i++) {
        const px = (i - .5) * (w - .35) * .34, py = -h * .13 + i * .15;
        // A little display card and paired frames for the optician's window.
        box(i === 1 ? M.mint : i === 0 ? M.lilac : M.clay, px, py, .012, .22, .18, .035);
        box(M.cream, px, py + .06, .034, .15, .018, .008);
        for (const s of [-1, 1]) {
          box(M.frameDark, px + s * .047, py - .02, .038, .075, .052, .014);
          box(M.lens, px + s * .047, py - .02, .047, .052, .031, .008);
        }
        box(M.frameDark, px, py - .02, .039, .027, .014, .014);
      }
      box(M.wood, 0, h * .25, .004, w - .22, .03, .09);
      for (let i = 0; i < 3; i++) {
        const px = (i - 1) * (w - .3) * .3;
        box([M.sky, M.blush, M.butter][i], px, h * .25 + .12, .014, .15, .19, .055);
        box(M.cream, px, h * .25 + .13, .045, .105, .035, .009);
      }
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .13), 0, .012, .07, h - .16, .018);
      box(M.wood, 0, -h * .23, .004, w - .2, .035, .09);
    }
  });
}

function door(M, x, y0, z, facing = '+z', h = 1.82) {
  local(x, 0, z, facing, () => {
    const y = y0 + h / 2, top = y0 + h;
    // Raised jambs, dark leaf, glazed upper panel, push pull and brass handle.
    for (const s of [-1, 1]) box(M.trim, s * .52, y, .085, .075, h + .12, .13);
    box(M.trim, 0, top + .06, .085, 1.12, .075, .13);
    box(M.door, 0, y, .105, .88, h, .065);
    box(M.doorInset, 0, y0 + .43, .144, .64, .51, .018);
    box(M.doorInset, 0, y0 + h - .42, .144, .64, .58, .018);
    box(M.doorGlass, 0, y0 + h - .40, .158, .25, .43, .014);
    for (const s of [-1, 1]) box(M.brass, s * .17, y0 + h - .40, .169, .018, .43, .015);
    box(M.brass, .29, y0 + .99, .16, .025, .26, .025);
    cylinder(M.brass, .30, y0 + .9, .125, .036, .026, { axis: 'z', seg: 8, res: .08 });
    box(M.dark, 0, y0 + .11, .146, .54, .035, .016);
  });
}

function doorDetails(M, x, wallZ, facing = '+z') {
  local(x, 0, wallZ, facing, () => {
    // Number and lantern are anchored to the wall face, outside the recessed door return.
    box(M.dark, -.79, 1.91, .045, .32, .2, .09);
    decal(M.number, -.79, 1.91, .096, .28, .15, '+z');
    box(M.dark, .69, 1.77, .045, .16, .23, .11);
    box(M.lamp, .69, 1.77, .108, .105, .15, .018);
    box(M.dark, .69, 1.895, .055, .2, .035, .15);
  });
}

function step(M, x, z, facing = '+z', width = 1.16) {
  const toward = facing === '+z' ? 1 : facing === '-z' ? -1 : facing === '+x' ? 1 : -1;
  const depthAxis = facing.includes('z') ? 'z' : 'x';
  const dimensions = (w, h, d) => depthAxis === 'z' ? [w, h, d] : [d, h, w];
  const center = (depth, shift) => [x + (depthAxis === 'x' ? toward * shift : 0), .05, z + (depthAxis === 'z' ? toward * shift : 0)];
  let c = center(.34, -.14), s = dimensions(width, .10, .34);
  box(M.stone, c[0], c[1], c[2], ...s);
  c = center(.23, -.105); s = dimensions(width - .16, .05, .23);
  box(M.trim, c[0], .125, c[2], ...s);
  c = center(.16, -.08); s = dimensions(width - .24, .012, .16);
  box(M.dark, c[0], .156, c[2], ...s);
}

function entrance(M, row, f, B) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Optician entrance must face +z');
  const leafZ = z - .035, gap = leafZ - f.front;
  // Shallow side returns bridge the sheltered setback to the catalog entrance point.
  if (gap > .12) for (const s of [-1, 1]) {
    box(M.wall, x + s * .48, 1.11, f.front + (gap + .03) / 2, .075, 1.9, gap + .03);
    box(M.trim, x + s * .48, 2.075, f.front + (gap + .03) / 2, .09, .07, gap + .05);
  }
  door(M, x, .17, leafZ, '+z', B ? 1.82 : 1.82);
  doorDetails(M, x, f.front, '+z');
  step(M, x, z, '+z', 1.18);
}

function rearDoor(M, f, B) {
  const x = B ? .42 : -.48;
  door(M, x, .17, f.back, '-z', 1.82);
  doorDetails(M, x, f.back, '-z');
  step(M, x, f.back, '-z', 1.02);
}

function banner(M, f, row, B) {
  const x = B ? row.entrance.x : 0, y = B ? 2.72 : 2.69;
  const z = B ? f.front + .12 : row.entrance.z - .12;
  box(M.signBack, x, y, z, 1.72, .72, .11);
  box(M.signTrim, x, y, z + .058, 1.64, .64, .012);
  // The shared Korean art is inset a few millimetres in front of its backing.
  decal(M.signArt, x, y, z + .067, 1.47, .48, '+z');
  if (B) {
    for (const s of [-1, 1]) box(M.post, x + s * .61, y, f.front + .055, .07, .16, .15);
  } else {
    const bottom = 2.20, top = y - .36;
    for (const s of [-1, 1]) box(M.post, x + s * .61, (bottom + top) / 2, z, .07, top - bottom, .075);
  }
}

function hipRoof(M, row) {
  const x = 0, z = 0, hw = row.w / 2, hd = row.d / 2, e = 2.55, ridgeY = row.h - .075, ridgeHalf = .92;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  const rl = [x - ridgeHalf, ridgeY, z], rr = [x + ridgeHalf, ridgeY, z];
  face(M.roof, [fl, fr, rr, rl]);
  face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]);
  face(M.roof, [fr, br, rr]);
  box(M.roofEdge, 0, e - .02, hd - .04, row.w - .06, .1, .08);
  box(M.roofEdge, 0, e - .02, -hd + .04, row.w - .06, .1, .08);
  box(M.roofEdge, hw - .04, e - .02, 0, .08, .1, row.d - .06);
  box(M.roofEdge, -hw + .04, e - .02, 0, .08, .1, row.d - .06);
  box(M.roofEdge, 0, row.h - .0375, 0, ridgeHalf * 2, .075, .068);
  // A squat back-slope exhaust cap is seated directly on the roof plane.
  const vz = -1.62, surfaceY = e + (ridgeY - e) * (1 - Math.abs(vz) / hd), vx = 1.02;
  box(M.dark, vx, surfaceY + .035, vz, .48, .07, .4);
  box(M.vent, vx, surfaceY + .15, vz, .31, .16, .25);
  box(M.roofEdge, vx, surfaceY + .24, vz, .39, .04, .31);
  for (let i = 0; i < 3; i++) box(M.steel, vx, surfaceY + .12 + i * .04, vz + .135, .25, .012, .012);
}

function gableRoom(M, f, row) {
  const x = 0, z = -.36, w = 2.42, d = 1.82, bottom = 4.23, eave = 5.08, peak = row.h - .045;
  box(M.wall, x, (bottom + eave) / 2, z, w, eave - bottom, d);
  const xl = x - w / 2, xr = x + w / 2, zf = z + d / 2, zb = z - d / 2;
  face(M.roof, [[xl, eave, zf], [xr, eave, zf], [xr, peak, z], [xl, peak, z]]);
  face(M.roof, [[xr, eave, zb], [xl, eave, zb], [xl, peak, z], [xr, peak, z]]);
  face(M.gable, [[xl, eave, zb], [xl, eave, zf], [xl, peak, z]]);
  face(M.gable, [[xr, eave, zf], [xr, eave, zb], [xr, peak, z]]);
  box(M.roofEdge, 0, eave - .025, zf - .02, w + .12, .09, .07);
  box(M.roofEdge, 0, eave - .025, zb + .02, w + .12, .09, .07);
  box(M.roofEdge, 0, row.h - .02, z, 1.34, .04, .06);
  // Small glazed attic vent sits in the front gable face without replacing its outline.
  box(M.gableTrim, 0, 4.72, zf + .012, .42, .12, .035);
  box(M.dark, 0, 4.72, zf + .035, .29, .055, .012);
  for (let i = 0; i < 3; i++) box(M.trim, 0, 4.69 + i * .027, zf + .045, .28, .009, .008);
  // A short service hatch makes the rooftop room read as a usable box.
  box(M.door, .78, 4.65, zf + .02, .26, .49, .045);
  box(M.brass, .86, 4.64, zf + .05, .018, .12, .025);
}

function flatRoof(M, f, row) {
  box(M.roofEdge, 0, 4.15, 0, row.w, .16, row.d);
  const sideX = row.w / 2 - .1, frontZ = row.d / 2 - .09;
  // Thin cream parapet retains the original flat terrace silhouette.
  for (const s of [-1, 1]) {
    box(M.wall, s * sideX, 4.37, 0, .11, .28, row.d - .18);
    box(M.wall, 0, 4.37, s * frontZ, row.w - .18, .28, .11);
    box(M.trim, s * sideX, 4.515, 0, .16, .03, row.d - .18);
    box(M.trim, 0, 4.515, s * frontZ, row.w - .18, .03, .16);
  }
  gableRoom(M, f, row);
  for (const x of [-2.56, 2.56]) {
    const z = -1.45;
    box(M.dark, x, 4.25, z, .66, .035, .62);
    box(M.vent, x, 4.43, z, .5, .32, .46);
    box(M.roofEdge, x, 4.60, z, .59, .035, .54);
    for (let i = 0; i < 4; i++) box(M.steel, x + (i - 1.5) * .085, 4.42, z + .24, .025, .19, .018);
  }
}

function canopy(M, f, row, B) {
  const frontEdge = row.d / 2 - .035, d = frontEdge - f.front, front = f.front + d / 2;
  const width = B ? f.bw + .32 : f.bw + .18, y = B ? 2.13 : 2.08;
  // The awning is a thick continuous slab; B carries its full depth on posts.
  box(M.canopy, 0, y, front, width, .18, d);
  box(M.canopyEdge, 0, y - .13, front + d / 2 - .025, width, .075, .05);
  const stripeCount = Math.floor(width / .42);
  for (let i = 0; i < stripeCount; i += 2) {
    const x = -width / 2 + (i + .5) * width / stripeCount;
    box(M.trim, x, y - .13, front + d / 2 + .003, width / stripeCount * .48, .055, .012);
  }
  if (B) {
    const half = f.bw / 2, sideX = half + .16, sideDepth = Math.min(2.34, f.bd * .56), sideZ = f.front - sideDepth / 2 + .015;
    for (const s of [-1, 1]) {
      box(M.canopy, s * sideX, y, sideZ, .42, .18, sideDepth);
      for (const z of [f.front - .12, f.front - sideDepth + .12]) {
        box(M.post, s * (half + .31), (y - .09) / 2, z, .085, y - .09, .085);
      }
      for (const z of [f.front - .2, f.front - sideDepth + .2]) box(M.post, s * (half + .31), y, z, .11, .08, .48);
    }
    for (const s of [-1, 1]) {
      const postX = s * (width / 2 - .12), postZ = front + d / 2 - .12;
      box(M.post, postX, (y - .09) / 2, postZ, .09, y - .09, .09);
    }
  } else {
    // Short painted knee brackets support A's cantilevered green canopy without posts.
    for (const s of [-1, 1]) {
      box(M.post, s * (f.bw / 2 - .34), 1.92, f.front + .12, .055, .32, .055);
      const bracket = box(M.post, s * (f.bw / 2 - .34), 2.03, f.front + .27, .055, .22, .055);
      transform(bracket, { rotX: s * 34, about: [s * (f.bw / 2 - .34), 2.03, f.front + .27] });
    }
  }
}

function planter(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: .09 });
  cylinder(M.trim, x, .265 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: .08 });
  cylinder(M.soil, x, .287 * scale, z, .122 * scale, .008, { seg: 8, res: .08 });
  box(M.wood, x, .4 * scale, z, .026, .24 * scale, .026);
  for (let i = 0; i < 4; i++) {
    const a = i * 1.57;
    const leaf = roundedBox(i % 2 ? M.leaf : M.leafLight,
      x + Math.cos(a) * .08 * scale, (.46 + (i % 2) * .1) * scale, z + Math.sin(a) * .055 * scale,
      .22 * scale, .15 * scale, .13 * scale, .035 * scale, soft);
    transform(leaf, { rotY: i * 43, about: [x, (.46 + (i % 2) * .1) * scale, z] });
  }
}

function bicycle(M, x, y, z, scale = 1) {
  const r = .21 * scale, sep = .54 * scale, wheelY = y + r;
  for (const wx of [x - sep / 2, x + sep / 2]) {
    cylinder(M.dark, wx, wheelY, z, r, .055 * scale, { axis: 'z', seg: 10, res: .08 });
    cylinder(M.steel, wx, wheelY, z + .031 * scale, r * .78, .012 * scale, { axis: 'z', seg: 10, res: .08 });
    cylinder(M.dark, wx, wheelY, z + .04 * scale, .035 * scale, .025 * scale, { axis: 'z', seg: 8, res: .06 });
  }
  const crank = [x, wheelY + .17 * scale, z + .012 * scale], seat = [x - .10 * scale, wheelY + .37 * scale, z + .012 * scale];
  const handle = [x + .22 * scale, wheelY + .38 * scale, z + .012 * scale];
  line(M, [x - sep / 2, wheelY, z + .012 * scale], crank, .028 * scale, .025 * scale);
  line(M, crank, [x + sep / 2, wheelY, z + .012 * scale], .028 * scale, .025 * scale);
  line(M, [x - sep / 2, wheelY, z + .012 * scale], seat, .028 * scale, .025 * scale);
  line(M, seat, crank, .028 * scale, .025 * scale);
  line(M, crank, handle, .028 * scale, .025 * scale);
  line(M, handle, [x + sep / 2, wheelY, z + .012 * scale], .028 * scale, .025 * scale);
  box(M.dark, seat[0] - .09 * scale, seat[1] + .035 * scale, z + .012 * scale, .21 * scale, .055 * scale, .08 * scale);
  box(M.brass, handle[0], handle[1], z + .012 * scale, .25 * scale, .035 * scale, .07 * scale);
  cylinder(M.steel, crank[0], crank[1], z + .035 * scale, .07 * scale, .018 * scale, { axis: 'z', seg: 8, res: .06 });
  line(M, [x - .08 * scale, wheelY + .03 * scale, z + .03 * scale], [x + .08 * scale, wheelY - .03 * scale, z + .03 * scale], .018 * scale, .02 * scale, M.brass);
}

function streetLife(M, f, row, B) {
  const z = row.entrance.z - .28;
  planter(M, -f.bw / 2 + .22, z, B ? 1.04 : .88);
  planter(M, f.bw / 2 - .22, z + .05, B ? .82 : .72);
  bicycle(M, -f.bw / 2 + (B ? .38 : .43), .03, row.entrance.z - .03, B ? .78 : .7);
  const bx = f.bw / 2 + .14, bz = f.front - 1.9;
  box(M.bin, bx, .34, bz, .32, .68, .38);
  box(M.dark, bx, .70, bz, .32, .055, .41);
  box(M.trim, bx, .38, bz + .197, .19, .22, .012);
  box(M.lens, bx, .38, bz + .205, .13, .16, .009);
  for (let i = 0; i < 3; i++) box(M.trim, bx, .32 + i * .055, bz + .212, .11, .012, .008);
}

function utilities(M, f, row, B) {
  const right = f.bw / 2, left = -right, back = f.back, top = B ? 4.13 : 2.54;
  // AC is bracketed to the side wall; the face grille and drain hose remain distinct.
  const ay = B ? 2.62 : 1.58, az = f.front - 2.12;
  for (const s of [-1, 1]) {
    box(M.steel, right + .1, ay - .27, az + s * .24, .22, .045, .05);
    box(M.steel, right + .12, ay - .32, az + s * .24, .25, .04, .05);
  }
  box(M.trim, right + .14, ay, az, .29, .48, .72);
  cylinder(M.dark, right + .291, ay, az - .11, .16, .012, { axis: 'x', seg: 10, res: .07 });
  cylinder(M.steel, right + .296, ay, az - .11, .105, .008, { axis: 'x', seg: 8, res: .06 });
  for (let i = 0; i < 5; i++) box(M.steel, right + .294, ay - .15 + i * .075, az + .25, .01, .02, .14);
  box(M.pipe, right + .055, ay - .37, az + .31, .07, .27, .045);
  for (const x of [left + .08, right - .08]) {
    box(M.pipe, x, (top + .15) / 2, back - .035, .06, top - .15, .06);
    box(M.pipe, x, .19, back - .095, .06, .08, .16);
    for (let i = 0; i < 3; i++) box(M.steel, x, .55 + i * .82, back + .008, .075, .025, .05);
  }
  box(M.roofEdge, 0, top - .035, back - .08, f.bw + .12, .07, .09);
  if (B) {
    // Warm rooftop tank with pipework remains low on the terrace, well below the gable peak.
    const tx = f.bw * .37, tz = -1.68;
    box(M.dark, tx, 4.29, tz, .62, .08, .58);
    cylinder(M.steel, tx, 4.55, tz, .24, .46, { seg: 10, res: .08 });
    for (const y of [4.36, 4.74]) cylinder(M.pipe, tx, y, tz, .25, .035, { seg: 10, res: .08 });
    cylinder(M.steel, tx, 4.8, tz, .25, .06, { seg: 10, res: .08 });
    box(M.pipe, tx + .28, 4.45, tz, .12, .035, .035);
    box(M.pipe, tx + .33, 4.36, tz, .035, .2, .035);
  }
}

function addMaterials(B) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => { M[key] = materials.push({ name, color, ...extra }) - 1; };
  add('wall', 'warm ivory render', rgba(B ? [230, 213, 177] : [238, 228, 200]));
  add('upper', 'upper wall finish', rgba(B ? [233, 218, 187] : [240, 230, 207]));
  add('gable', 'gable end cream', rgba(B ? [238, 226, 200] : P.ivory));
  add('gableTrim', 'gable reveal', rgba(P.sand));
  add('trim', 'ivory timber frames', rgba(P.ivory));
  add('sill', 'stone window sills', rgba(P.sand));
  add('stone', 'warm concrete steps', rgba([213, 202, 181]));
  add('roof', 'blue slate roof tiles', [1, 1, 1, 1], { texture: 0 });
  add('roofEdge', 'slate roof edging', [.21, .28, .32, 1]);
  add('vent', 'roof vent metal', rgba(P.steel, .72));
  add('canopy', B ? 'terracotta corner awning' : 'sage green shop canopy', B ? [.62, .27, .17, 1] : [.29, .43, .20, 1]);
  add('canopyEdge', B ? 'awning valance terracotta' : 'awning valance sage', B ? [.52, .20, .13, 1] : [.23, .35, .16, 1]);
  add('post', B ? 'warm ochre canopy posts' : 'green canopy brackets', B ? rgba([181, 132, 69]) : rgba([117, 145, 73]));
  add('signBack', B ? 'deep teal sign surround' : 'forest green sign surround', B ? [.11, .29, .31, 1] : [.19, .33, .24, 1]);
  add('signTrim', 'brass sign edging', rgba(P.brass, .8));
  add('signArt', 'Korean optician sign', [1, 1, 1, 1], { texture: 1 });
  add('number', 'shop number plate', [1, 1, 1, 1], { texture: 2 });
  add('door', B ? 'deep indigo entry door' : 'deep teal entry door', B ? [.085, .18, .25, 1] : [.065, .22, .20, 1]);
  add('doorInset', 'door panel relief', B ? [.12, .24, .3, 1] : [.09, .28, .25, 1]);
  add('doorGlass', 'door glass', B ? [.36, .65, .72, .75] : [.33, .68, .60, .76], { alpha: 'blend' });
  add('glass', 'clean display glass', B ? [.34, .64, .72, .82] : [.31, .68, .59, .82], { alpha: 'blend' });
  add('curtain', 'soft inner curtains', rgba(B ? P.sky : P.lilac, .78));
  add('lens', 'eyeglass lenses', [.52, .78, .77, 1]);
  add('frameDark', 'eyeglass frames', [.12, .16, .19, 1]);
  add('cream', 'sign cream', rgba(P.cream));
  add('wood', 'display shelf wood', rgba([190, 143, 91]));
  add('brass', 'warm brass hardware', rgba(P.brass, .82));
  add('steel', 'powder-coated metal', rgba(P.steel, .74));
  add('dark', 'charcoal fittings', rgba(P.charcoal, .62));
  add('pipe', 'muted drainpipe', rgba(P.teal, .66));
  add('lamp', 'warm door lantern', [.98, .78, .39, 1]);
  add('pot', 'clay flower pots', rgba(P.clay, .84));
  add('soil', 'dark potting soil', [.24, .19, .13, 1]);
  add('leaf', 'sage leaves', rgba(P.sage, .72));
  add('leafLight', 'fresh mint leaves', rgba(P.mint, .76));
  add('bin', 'green recycling bin', [.25, .43, .31, 1]);
  add('mint', 'mint spectacle display', rgba(P.mint, .82));
  add('lilac', 'lilac spectacle display', rgba(P.lilac, .84));
  add('clay', 'clay spectacle display', rgba(P.clay, .86));
  add('sky', 'sky blue spectacle display', rgba(P.sky, .9));
  add('blush', 'blush frame display', rgba(P.blush, .86));
  add('butter', 'butter yellow frame display', rgba(P.butter, .9));
  return { materials, M };
}

export async function makeOptician(row, B) {
  const wallFront = row.entrance.z - (B ? .55 : .4);
  const bw = row.w - (B ? .75 : .6), bd = B ? 4.18 : 4.35;
  const f = { cx: 0, bw, bd, front: wallFront, back: wallFront - bd, left: -bw / 2, right: bw / 2 };
  const { materials, M } = addMaterials(B);
  const roof = await roofTexture([74, 91, 101], { rows: 9, seed: 289, size: 256 });
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="168"><rect width="512" height="168" rx="18" fill="#fff8e8"/><rect x="5" y="5" width="502" height="158" rx="15" fill="none" stroke="#c7ad77" stroke-width="7"/><g fill="none" stroke="#315b55" stroke-width="8"><circle cx="74" cy="74" r="28"/><circle cx="143" cy="74" r="28"/><path d="M102 72 Q108 55 115 72 M45 65 L34 55 M172 65 L184 55"/></g><text x="335" y="87" font-family="WenQuanYi Zen Hei,sans-serif" font-size="64" font-weight="bold" fill="#30443c" text-anchor="middle">안경점</text><text x="335" y="132" font-family="WenQuanYi Zen Hei,sans-serif" font-size="26" fill="#725e45" text-anchor="middle">안경 · 시력검사</text></svg>`, 512, 168);
  const number = await labelTexture([{ text: '12-3', size: 46, color: '#27443d' }],
    { width: 180, height: 92, paper: '#fff8e8', border: '#c7ad77', radius: 12, out: [128, 64] });
  const textures = [roof, sign, number];

  box(M.stone, f.cx, .08, f.back + bd / 2, bw + .15, .16, bd + .16);
  if (B) {
    box(M.wall, f.cx, 1.17, f.back + bd / 2, bw, 2.02, bd);
    box(M.upper, f.cx, 3.19, f.back + bd / 2, bw, 2.02, bd);
    box(M.gableTrim, 0, 2.20, f.back + bd / 2, bw + .03, .12, bd + .025);
    flatRoof(M, f, row);
  } else {
    box(M.wall, f.cx, 1.36, f.back + bd / 2, bw, 2.4, bd);
    hipRoof(M, row);
  }

  // Front shop display: two glazed windows flank the catalog entrance.
  const zFace = f.front + .012;
  if (!B) {
    for (const x of [-1.58, 1.58]) windowFrame(M, x, 1.28, zFace, 1.36, .96, '+z', true);
  } else {
    for (const x of [-2.05, 2.05]) windowFrame(M, x, 1.28, zFace, 1.28, .96, '+z', true);
    for (const x of [-2.12, 0, 2.12]) windowFrame(M, x, 3.52, zFace, 1.08, .83, '+z', false);
  }
  for (const z of [f.front - 1.12, f.front - 3.02]) {
    windowFrame(M, f.right + .008, 1.34, z, .82, .92, '+x', !B);
    if (B) windowFrame(M, f.right + .008, 3.27, z, .82, .82, '+x', false);
  }

  canopy(M, f, row, B);
  banner(M, f, row, B);
  entrance(M, row, f, B);
  rearDoor(M, f, B);
  utilities(M, f, row, B);
  streetLife(M, f, row, B);
  return { materials, textures, bake: { strength: .15 } };
}
