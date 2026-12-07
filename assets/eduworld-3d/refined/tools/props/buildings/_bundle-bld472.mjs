import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing, brickTexture, woodTexture } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const unit = v => { const l = Math.hypot(...v); return v.map(x => x / l); };

// Measured from the originals: the living blocks are identical, but the exterior stair and the enclosed
// communal stairwell occupy opposite sides. The entrance markers are at the OPEN porches, not the door leaves.
function form(row) {
  const B = row.short.includes('-003-');
  const bw = row.w - (B ? 1.25 : 1.255), bd = row.d - (B ? .92 : 1.5099);
  const cx = B ? row.w / 2 - 2.45 : row.entrance.x;
  const cz = B ? -.26 : -row.d / 2 + 2.095;
  return { B, bw, bd, cx, cz, front: cz + bd / 2, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, eave: 3.46, ridge: 4.16 };
}

function face(material, vertices) {
  const [a, b, c] = vertices, u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
  const n = unit([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function oval(material, x, y, z, rx, ry, rz, seg = 6) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let r = 1; r < 4; r++) {
    const a = -Math.PI / 2 + r * Math.PI / 4;
    for (let s = 0; s <= seg; s++) {
      const b = s / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + rx * n[0], y + ry * n[1], z + rz * n[2]);
      normals.push(...unit([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(s / seg, r / 4);
    }
  }
  const top = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let s = 0; s < seg; s++) {
    indices.push(0, 1 + s, 2 + s);
    for (let r = 0; r < 2; r++) {
      const k = 1 + r * (seg + 1) + s;
      indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2);
    }
    const k = 1 + 2 * (seg + 1) + s;
    indices.push(k, top, k + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function atlas(material, x, y, z, w, h, rect, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / 256, (v + rh) / 256, (u + rw) / 256, (v + rh) / 256,
    (u + rw) / 256, v / 256, u / 256, v / 256];
  return p;
}

function beam(material, a, b, width, depth = width, round = false) {
  const d = b.map((v, k) => v - a[k]), mid = a.map((v, k) => (v + b[k]) / 2);
  const length = Math.hypot(...d), rotX = Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI;
  const rotZ = -Math.atan2(d[0], d[1]) * 180 / Math.PI;
  const p = round ? cylinder(material, 0, 0, 0, width / 2, length, { seg: 6, res: 10 })
    : box(material, 0, 0, 0, width, length, depth);
  return transform(p, { rotX, rotZ, move: mid });
}

let texturePromise;
function bundleTextures() {
  texturePromise ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="64" fill="#204d42"/><rect x="4" y="4" width="248" height="56" rx="4" fill="none" stroke="#d7b575" stroke-width="2"/>
      <rect y="64" width="256" height="64" fill="#244959"/><rect x="4" y="68" width="248" height="56" rx="4" fill="none" stroke="#e9d8b3" stroke-width="2"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff2cd">
        <text x="128" y="32" font-size="25">두레 2세대 주택</text><text x="128" y="51" font-size="12">상하 2세대 · 외부 계단</text>
        <text x="128" y="96" font-size="25">한울 2세대 주택</text><text x="128" y="115" font-size="12">공용 계단실 · 함께 사는 집</text>
      </g>
      <rect y="128" width="256" height="48" fill="#f2e7ca"/>
      <g stroke="#526c68" fill="none" stroke-width="2"><rect x="3" y="131" width="58" height="42" rx="4"/><rect x="67" y="131" width="58" height="42" rx="4"/><rect x="131" y="131" width="58" height="42" rx="4"/><rect x="195" y="131" width="58" height="42" rx="4"/></g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#294c48" font-size="21">
        <text x="32" y="160">101</text><text x="96" y="160">201</text><text x="160" y="160">12-1</text><text x="224" y="160">12-3</text>
      </g>
      <rect y="176" width="128" height="40" fill="#d5e0bb"/><rect x="128" y="176" width="128" height="40" fill="#ead8bc"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#294c48" font-size="21"><text x="64" y="203">재활용</text><text x="192" y="203">일반</text></g>
      <rect y="216" width="128" height="40" fill="#244959"/><rect x="128" y="216" width="128" height="40" fill="#204d42"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff2cd" font-size="22"><text x="64" y="244">공동현관</text><text x="192" y="244">2층 입구</text></g>
    </svg>`, 256, 256),
    brickTexture(P.sand, { rows: 7, mortar: P.cream, seed: 472, size: 128 }),
    woodTexture('oak', { seed: 472, size: 128, marks: false }),
  ]);
  return texturePromise;
}

function roof(M, f, row) {
  const x = f.cx, z = f.cz, hw = (f.bw + .3) / 2, hd = (f.bd + .3) / 2, e = f.eave, r = f.ridge;
  const fl = [x - hw, e, z + hd], fr = [x + hw, e, z + hd];
  const bl = [x - hw, e, z - hd], br = [x + hw, e, z - hd];
  if (f.B) {
    const rl = [x - hw / 2, r, z], rr = [x + hw / 2, r, z];
    face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
    face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
    for (const s of [-1, 1]) {
      box(M.roof, x, e, z + s * hd, hw * 2, .12, .1);
      box(M.roof, x + s * hw, e, z, .1, .12, hd * 2);
    }
  } else {
    const rl = [x - hw, r, z], rr = [x + hw, r, z];
    face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
    // Both gable-end triangles are slate roof, not cream masonry.
    face(M.roof, [[x - hw, 3.36, z - hd], [x - hw, 3.36, z + hd], fl, rl, bl]);
    face(M.roof, [[x + hw, 3.36, z + hd], [x + hw, 3.36, z - hd], br, rr, fr]);
    for (const s of [-1, 1]) box(M.roof, x, 3.41, z + s * hd, hw * 2, .12, .09);
    const ridge = cylinder(M.roof, x, row.h - .05 * Math.cos(Math.PI / 6), z, .05, hw * 2,
      { axis: 'x', seg: 6, res: 10 });
    transform(ridge, { rotX: 30, about: [x, row.h - .05 * Math.cos(Math.PI / 6), z] });
  }
}

function window(M, x, y, z, w, h, facing, variant = 0) {
  const first = allParts().length;
  // Original 6.5 cm frames and 3.5 cm mullions, separated from the clean opaque green glass.
  box(M.recess, 0, 0, .03, w - .09, h - .09, .035);
  decal(M.glass, 0, 0, .082, w - .13, h - .13, '+z');
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .05, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .05, w - .13, .065, .075);
    decal(variant % 2 ? M.curtainB : M.curtainA, s * (w / 2 - .115), .015, .086, .065, h - .17, '+z');
  }
  box(M.trim, 0, 0, .098, .035, h - .13, .024);
  box(M.trim, 0, -.0475, .098, w - .13, .035, .024);
  box(M.trim, 0, -h / 2 - .005, .085, w + .09, .07, .19);
  if (variant % 3 === 0) {
    box(M.pot, .14, -h / 2 + .14, .093, .105, .11, .018);
    oval(M.leaf, .14, -h / 2 + .245, .096, .095, .09, .007);
  } else if (variant % 3 === 1) {
    box(M.wood, -.105, -h / 2 + .11, .094, .2, .02, .014);
    for (let i = 0; i < 3; i++) box(i % 2 ? M.book : M.curtainB, -.17 + i * .052, -h / 2 + .19, .092,
      .04, .13 + (i % 2) * .035, .012);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(first)) transform(p, { rotY, move: [x, y, z] });
}

function livingWindows(M, f) {
  let i = 0;
  for (const y of [1.04, 2.69]) {
    for (const dx of [-f.bw / 4, 0, f.bw / 4]) window(M, f.cx + dx, y, f.back, .79, .9, '-z', i++);
    for (const side of [-1, 1]) for (const dz of [-f.bd / 6, f.bd / 6]) {
      window(M, f.cx + side * f.bw / 2, y, f.cz + dz, .73, .9, side > 0 ? '+x' : '-x', i++);
    }
    for (const dx of (y < 2 ? [-f.bw / 4, f.bw / 4] : [-f.bw / 4, 0, f.bw / 4])) {
      window(M, f.cx + dx, y, f.front, .79, .9, '+z', i++);
    }
  }
}

function lamp(M, x, y, z) {
  box(M.metal, x, y, z + .04, .115, .18, .08);
  box(M.lamp, x, y, z + .086, .075, .12, .018);
  box(M.metal, x, y + .105, z + .07, .15, .035, .14);
}

function entrance(M, x, front, main, f) {
  // The door stays against its original wall, with two slender original posts and open porch sides.
  const y0 = .16, h = 1.3, w = .82;
  box(M.door, x, y0 + h / 2, front + .034, w, h, .06);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .455, .87, front + .045, .07, 1.42, .09);
    box(M.brass, x + s * .205, .81, front + .073, .018, 1.1, .012);
    box(M.trim, x + s * .53, .82, front + .59, .065, 1.64, .065);
  }
  box(M.trim, x, 1.545, front + .045, .98, .07, .09);
  box(M.brass, x, .37, front + .074, .57, .025, .014);
  box(M.brass, x + .24, .82, front + .095, .028, .17, .03);
  box(M.canopy, x, 1.69, front + .36, 1.42, .1, .72);
  box(M.trim, x, 1.657, front + .707, 1.42, .023, .018);
  box(M.step, x, .04, front + .28, 1.34, .08, .5);
  box(M.trim, x, .115, front + .12, 1.02, .07, .26);
  box(M.mat, x, .154, front + .16, .64, .008, .22);
  atlas(M.labels, x - .12, 1.185, front + .069, main ? .215 : .34, .105,
    main ? [0, 128, 64, 48] : [0, 216, 128, 40]);
  const plate = f.B ? [192, 128, 64, 48] : [128, 128, 64, 48];
  box(M.trim, x - .59, 1.38, front + .023, .245, .145, .046);
  atlas(M.labels, x - .59, 1.38, front + .05, .225, .125, plate);
  lamp(M, x + .59, 1.37, front);
  // The name plaque is mounted to masonry above the porch; it is not a rooftop sign.
  const sw = main ? 1.42 : .94, sh = main ? .29 : .205, sy = main ? 2.01 : 1.96;
  roundedBox(M.door, x, sy, front + .033, sw + .065, sh + .045, .066, .015, { seg: 1, res: 10 });
  atlas(M.labels, x, sy, front + .071, sw, sh, main ? [0, f.B ? 64 : 0, 256, 64] : [0, 216, 128, 40]);
  // A wall-mounted letterbox and intercom are beside, never in front of, the opening.
  box(M.mail, x - .59, .96, front + .055, .23, .23, .11);
  box(M.metal, x - .59, 1.025, front + .115, .16, .017, .014);
  box(M.brass, x - .59, .91, front + .118, .055, .025, .012);
  box(M.metal, x + .59, 1.05, front + .034, .075, .16, .068);
  box(M.lamp, x + .59, 1.09, front + .073, .043, .035, .012);
}

function exteriorStair(M, f) {
  const x = f.right + .65, z = f.front;
  // Retain the original ten treads, their slope, the front balcony, and the 5 cm blue-green handrails.
  for (let i = 0; i < 10; i++) {
    const yy = .1005 + i * .181, zz = z + 1.205 - i * .19;
    box(M.step, x, yy, zz, .8, .201, .215);
    box(M.trim, x, yy + .1025, zz + .082, .8, .024, .045);
  }
  for (const s of [-1, 1]) {
    const sx = x + s * .4;
    beam(M.metal, [sx - s * .045, .075, z + 1.18], [sx - s * .045, 1.705, z - .53], .06, .12);
    beam(M.canopy, [sx, .6, z + 1.3], [sx, 2.41, z - .6], .05, .05, true);
    for (let i = 0; i < 10; i += 2) {
      const zz = z + 1.205 - i * .19, bottom = .201 + i * .181;
      const top = .6 + (z + 1.3 - zz) / 1.9 * 1.81;
      box(M.canopy, sx, (bottom + top) / 2, zz, .035, top - bottom, .035);
    }
  }
  const bx = f.cx + 1.7;
  box(M.step, bx, 1.865, z + .25, 1.1, .11, .48);
  box(M.trim, bx, 2.4175, z + .49, 1.1, .055, .055);
  for (const s of [-1, 1]) box(M.trim, bx + s * .55, 2.165, z + .25, .045, .55, .48);
  for (const dx of [-.55, 0, .55]) box(M.canopy, bx + dx, 2.14, z + .49, .035, .5, .035);
  // A slim wall-side return links the original stair head to its balcony without enclosing the space below.
  box(M.step, f.right + .535, 1.865, z - .755, 1.07, .11, .31);
  box(M.step, f.right + .125, 1.865, z - .17, .25, .11, 1.17);
  for (const xx of [f.right + .1, f.right + .98]) box(M.metal, xx, .915, z - .82, .055, 1.83, .055);
  box(M.metal, f.right + .12, .915, z + .43, .055, 1.83, .055);
  // A front-facing upper leaf fits in the narrow masonry bay beside the retained upper-right window.
  const dx = f.right - .325, doorBottom = 1.92;
  box(M.door, dx, doorBottom + .62, z + .034, .46, 1.24, .06);
  for (const s of [-1, 1]) box(M.trim, dx + s * .2575, doorBottom + .64, z + .042, .055, 1.28, .084);
  box(M.trim, dx, doorBottom + 1.3075, z + .042, .57, .055, .084);
  box(M.brass, dx + .145, doorBottom + .59, z + .086, .022, .14, .024);
  for (const s of [-1, 1]) box(M.brass, dx + s * .14, doorBottom + .63, z + .071, .014, 1.03, .012);
  atlas(M.labels, dx, doorBottom + 1.4, z + .016, .22, .1, [64, 128, 64, 48]);
  // A small flower box hooks over the existing balcony rail; this is below the eaves, not on the roof.
  const px = bx - .19;
  box(M.pot, px, 2.12, z + .54, .42, .13, .12);
  box(M.trim, px, 2.1825, z + .54, .44, .025, .14);
  box(M.soil, px, 2.197, z + .54, .385, .008, .105);
  for (const s of [-1, 1]) box(M.metal, px + s * .14, 2.3, z + .507, .018, .27, .022);
  for (let i = 0; i < 3; i++) {
    const xx = px + (i - 1) * .125;
    oval(M.leaf, xx, 2.255, z + .54, .093, .078, .065);
    oval(i % 2 ? M.lamp : M.flower, xx + .025, 2.325, z + .551, .045, .04, .035);
  }
}

function stairwell(M, f) {
  const x = f.cx - 2.55, z = f.cz;
  box(M.step, x, .08, z, 1.18, .16, 2.38);
  box(M.stairWall, x, 1.81, z, 1.1, 3.3, 2.3);
  box(M.trim, x, 1.8125, z, 1.19, .075, 2.39);
  // Original flat cap, full cream parapet, and no new objects on the cap.
  box(M.roof, x, 3.525, z, 1.4, .13, 2.6);
  for (const s of [-1, 1]) {
    box(M.wall, x + s * .7, 3.6, z, .1, .28, 2.6);
    box(M.wall, x, 3.6, z + s * 1.3, 1.4, .28, .1);
  }
  box(M.trim, x, 3.65, z, 1.2, .18, 2.4);
  window(M, x, 1.015, z + 1.15, .48, 1.03, '+z', 1);
  window(M, x, 2.665, z + 1.15, .48, 1.03, '+z', 0);
  entrance(M, x, z + 1.15, false, f);
  box(M.trim, x - .415, 2.67, z + 1.172, .185, .135, .044);
  atlas(M.labels, x - .415, 2.67, z + 1.199, .17, .12, [64, 128, 64, 48]);
  plant(M, x - .505, z + 1.36, .6);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .12 * scale, z, .14 * scale, .24 * scale, { seg: 8, res: 10 });
  cylinder(M.trim, x, .235 * scale, z, .148 * scale, .04 * scale, { seg: 8, res: 10 });
  cylinder(M.soil, x, .258 * scale, z, .124 * scale, .008 * scale, { seg: 8, res: 10 });
  box(M.wood, x, .36 * scale, z, .025, .22 * scale, .025);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4;
    oval(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .08 * scale, (.39 + i % 2 * .12) * scale,
      z + Math.sin(a) * .07 * scale, .115 * scale, .12 * scale, .085 * scale);
  }
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .35, .19, z, .055, .38, .28);
    box(M.metal, x + s * width * .35, .49, z - .115, .04, .43, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .1 + i * .095, width, .05, .075, { uv: .7 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .56 + i * .105, z - .12, width, .075, .035, { uv: .7 });
}

function utilities(M, f) {
  for (const dx of [-f.bw / 2 + .12, f.bw / 2 - .12]) {
    const x = f.cx + dx;
    cylinder(M.pipe, x, 1.79, f.back - .06, .028, 3.18, { seg: 6, res: 10 });
    cylinder(M.pipe, x, 3.365, f.back - .097, .028, .1, { axis: 'z', seg: 6, res: 10 });
    for (const y of [.4, 1.82, 3.22]) box(M.metal, x, y, f.back - .035, .075, .032, .07);
    cylinder(M.pipe, x, .2, f.back - .085, .028, .1, { axis: 'z', seg: 6, res: 10 });
  }
  const x = f.cx + 1.9, y = 2.8, z = f.back;
  for (const s of [-1, 1]) box(M.metal, x + s * .17, y - .205, z - .08, .04, .035, .16);
  roundedBox(M.trim, x, y, z - .088, .49, .37, .16, .018, { seg: 1, res: 10 });
  cylinder(M.metal, x - .07, y, z - .174, .128, .012, { axis: 'z', seg: 10, res: 10 });
  cylinder(M.steel, x - .07, y, z - .184, .045, .009, { axis: 'z', seg: 8, res: 10 });
  for (let i = 0; i < 5; i++) box(M.steel, x + .15, y - .115 + i * .056, z - .174, .095, .018, .013);
  box(M.pipe, x + .22, y - .36, z - .025, .028, .38, .05);
  for (let i = 0; i < 2; i++) {
    const bx = f.cx + .48 + i * .34, bz = z - .085;
    box(i ? M.binB : M.binA, bx, .225, bz, .275, .45, .16);
    box(M.metal, bx, .465, bz, .295, .035, .18);
    box(M.metal, bx, .34, bz - .09, .1, .025, .025);
    atlas(M.labels, bx, .225, bz - .086, .22, .09, [i * 128, 176, 128, 40], '-z');
  }
}

// Only sub-millimetre catalog rounding is corrected here; details must stay inside the measured silhouette.
function catalogBounds(row) {
  const parts = allParts(), nonDecal = parts.filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...nonDecal.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...nonDecal.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d], scale = target.map((n, k) => n / (max[k] - min[k]));
  if (scale.some(n => Math.abs(n - 1) > .001)) throw Error('A detail has escaped the measured original bounds: ' + scale.join(', '));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - center[k]) * scale[k];
      const normal = unit(p.normals.slice(i, i + 3).map((v, k) => v / scale[k]));
      p.normals.splice(i, 3, ...normal);
    }
    p.box = { min: min.map((_, k) => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: max.map((_, k) => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .7, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('roof', [.1221, .1779, .2016, 1]);
  add('stairWall', [.1441, .2874, .3419, 1]); add('canopy', f.B ? [.14, .285, .34, 1] : [.14, .31, .35, 1]);
  add('door', f.B ? [.09, .19, .255, 1] : [.1384, .2623, .227, 1]);
  add('glass', [.3467, .624, .5583, 1]); add('recess', rgb(P.teal, .48));
  add('curtainA', rgb(f.B ? P.sky : P.peach, .87)); add('curtainB', rgb(f.B ? P.lilac : P.butter, .9));
  add('step', [.5776, .521, .4125, 1]); add('brick', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, 1, 1, 1], { texture: 2 }); add('brass', rgb(P.brass, .7));
  add('metal', rgb(P.charcoal, .5)); add('steel', rgb(P.steel, .55)); add('pipe', rgb(P.teal, .6));
  add('pot', rgb(f.B ? P.clay : P.peach, .73)); add('soil', rgb(P.charcoal, .45));
  add('leaf', rgb(P.sage, .43)); add('leafLight', rgb(P.mint, .57)); add('lamp', rgb(P.butter));
  add('flower', rgb(P.blush));
  add('book', rgb(P.navy, .75)); add('mail', rgb(f.B ? P.navy : P.teal, .63));
  add('binA', rgb(P.sage, .57)); add('binB', rgb(P.navy, .6)); add('mat', rgb(P.sand, .57));
  add('labels', [1, 1, 1, 1], { texture: 0 });

  box(M.step, f.cx, .08, f.cz, f.bw + .08, .16, f.bd + .08);
  box(M.wall, f.cx, 1.81, f.cz, f.bw, 3.3, f.bd);
  box(M.brick, f.cx, .095, f.cz, f.bw + .085, .13, f.bd + .085, { uv: 1.2 });
  box(M.trim, f.cx, 1.8125, f.cz, f.bw + .09, .075, f.bd + .09);
  roof(M, f, row); livingWindows(M, f); entrance(M, f.cx, f.front, true, f);
  if (f.B) stairwell(M, f); else exteriorStair(M, f);
  utilities(M, f);
  bench(M, f.cx + (f.B ? 1.5 : -1.32), f.front + .45, f.B ? 1 : .86);
  plant(M, f.cx - (f.B ? 1.12 : 2.02), f.front + .28, .85);
  plant(M, f.cx + (f.B ? 2.05 : 1.07), f.front + .31, .68);
  catalogBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
