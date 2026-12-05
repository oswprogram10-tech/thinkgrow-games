import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS, drawing, woodTexture } from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };

// Every dimension below was measured from the three originals. Their 1.65 m
// storeys, separate flat-roofed modules, projecting lobbies and narrow parapets
// are intentional; these are small stylised residences, not full-scale towers.
function form(row, kind) {
  if (kind === 0) {
    const w = (row.w - .6) / 2, d = row.d - 1.97;
    const z = -row.d / 2 + .2 + d / 2, x = (w + .2) / 2;
    return { floors: 2, modules: [[-x, z, w, d], [x, z, w, d]],
      core: [0, z + d / 2 - .15, 2.4, 2.4], front: z + d / 2, back: z - d / 2 };
  }
  if (kind === 1) {
    const w = row.w - .4, d = row.d - .4, t = 1.55;
    const x = w / 2 - t / 2, z = d / 2 - t / 2, fw = (w - 1.2) / 2;
    return { floors: 2, modules: [[0, -z, w, t], [-x, t / 2, t, d - t],
      [x, t / 2, t, d - t], [-(fw + 1.2) / 2, z, fw, t], [(fw + 1.2) / 2, z, fw, t]],
      courtW: w - 2 * t, courtD: d - 2 * t, front: d / 2, back: -d / 2 };
  }
  const w = row.w - .5, d = row.d - 1.92, x = row.entrance.x;
  const z = -row.d / 2 + .2 + d / 2;
  return { floors: 3, modules: [[x, z, w, d]], core: [x, z + d / 2 + .10, 4, 1.8],
    stair: [x + w / 2 - .5, z, 1.2, 2], front: z + d / 2, back: z - d / 2 };
}

let cachedTextures;
function bundleTextures() {
  cachedTextures ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${[
        ['돌봄 공용부', '#295e52'], ['안전한 중정', '#486a42'], ['짧은 생활동선', '#305c70'],
      ].map(([subtitle, bg], i) => `<g transform="translate(0 ${i * 85})">
        <rect width="512" height="85" rx="5" fill="${bg}"/>
        <rect x="4" y="4" width="504" height="77" rx="4" fill="none" stroke="#e8ce94" stroke-width="3"/>
        <path d="M21 39 L47 16 L73 39 M28 35 V65 H66 V35 M42 65 V49 H53 V65" fill="none" stroke="#fff2cd" stroke-width="5" stroke-linejoin="round"/>
        <text x="292" y="34" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="29" fill="#fff4d8">돌봄 결합 고령자 주거</text>
        <text x="292" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="28" fill="#f7e4b7">${subtitle}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff1d2"/>
      ${['12-1', '12-2', '12-3'].map((n, i) => `<g transform="translate(0 ${i * 32})">
        <rect x="3" y="2" width="250" height="28" rx="4" fill="#315d59"/>
        <text x="128" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" font-weight="bold" fill="#fff0c8">${n}</text>
      </g>`).join('')}
      <rect y="96" width="256" height="32" fill="#356557"/>
      <text x="128" y="119" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d4">안심 호출 · 돌봄 안내</text>
      <text x="128" y="151" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#315d59">함께 걷는 작은 정원</text>
      <rect y="160" width="128" height="32" fill="#3e6550"/><rect x="128" y="160" width="128" height="32" fill="#3c5965"/>
      <text x="64" y="183" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0d2">분리 수거</text>
      <text x="192" y="183" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="19" fill="#fff0d2">생활 폐기물</text>
      <text x="128" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#315d59">관리실 · 공동 출입구</text>
      <rect y="224" width="256" height="32" fill="#f8e6bf"/>
      <text x="128" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="#315d59">오늘도 편안한 하루</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 419, marks: false }),
  ]);
  return cachedTextures;
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => { M[name] = materials.push({ name, color, ...extra }) - 1; };
  add('wall', [[.94, .86, .68, 1], [.955, .875, .70, 1], [.95, .865, .70, 1]][kind]);
  add('trim', [.9473, .8714, .7084, 1]);
  add('lobby', [.98, .92, .76, 1]);
  add('slate', [.12214, .17789, .20156, 1]);
  add('blue', [.14413, .28744, .34191, 1]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('stone', [.5776, .5210, .4125, 1]);
  add('court', [.77, .64, .43, 1]);
  add('door', [[.09, .24, .20, 1], [.11, .26, .20, 1], [.07, .16, .27, 1]][kind]);
  add('accent', [[.18, .38, .30, 1], [.29, .41, .20, 1], [.15, .31, .40, 1]][kind]);
  add('metal', rgba(P.charcoal, .44)); add('steel', rgba(P.steel, .48));
  add('pipe', rgba(P.teal, .48)); add('dark', rgba(P.charcoal, .28));
  add('brass', [.65837, .43966, .14703, 1]);
  add('lamp', rgba(P.butter)); add('curtain', rgba(kind === 2 ? P.sky : P.cream, .91));
  add('pot', [.48515, .15896, .08866, 1]);
  add('leaf', [.13, .33, .13, 1]); add('leafLight', [.25, .46, .18, 1]);
  add('flower', rgba(kind === 2 ? P.lilac : P.peach, .85));
  add('linen', rgba(P.cream, .85)); add('soil', rgba(WOODS.walnut.base, .25));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  return { materials, M };
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function face(mat, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]), v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material: mat, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / l)),
    uvs: vertices.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

// Boolean rectangle union: remove hidden overlapping volume before emitting
// common-height bodies/roofs/belts. In particular, courtyard corners must never
// leave two visible roof panes or parapet caps in the same plane.
function unionRects(rects) {
  const accepted = [];
  for (const [x, z, w, d] of rects) {
    let remaining = [[x - w / 2, z - d / 2, x + w / 2, z + d / 2]];
    for (const cut of accepted) remaining = remaining.flatMap(r => {
      const a = Math.max(r[0], cut[0]), b = Math.max(r[1], cut[1]);
      const c = Math.min(r[2], cut[2]), e = Math.min(r[3], cut[3]);
      if (c - a < 1e-7 || e - b < 1e-7) return [r];
      return [[r[0], r[1], a, r[3]], [c, r[1], r[2], r[3]],
        [a, r[1], c, b], [a, e, c, r[3]]].filter(p => p[2] - p[0] > 1e-7 && p[3] - p[1] > 1e-7);
    });
    accepted.push(...remaining);
  }
  return accepted.map(([a, b, c, e]) => [(a + c) / 2, (b + e) / 2, c - a, e - b]);
}

function slabs(mat, rects, y, height, expand = 0) {
  for (const [x, z, w, d] of unionRects(rects.map(([x, z, w, d]) => [x, z, w + expand, d + expand]))) {
    box(mat, x, y, z, w, height, d);
  }
}

function parapets(M, rects, top) {
  const rails = [];
  for (const [x, z, w, d] of rects) for (const s of [-1, 1]) {
    rails.push([x + s * (w / 2 + .15), z, .1, d + .3]);
    rails.push([x, z + s * (d / 2 + .15), w + .3, .1]);
  }
  slabs(M.wall, rails, top + .14, .28);
}

function block(M, modules, floors, body = M.wall, blueCap = false, roof = true) {
  const top = .16 + floors * 1.65;
  slabs(M.stone, modules, .08, .16, .08);
  slabs(body, modules, (.16 + top) / 2, top - .16);
  for (let floor = 1; floor < floors; floor++) slabs(M.trim, modules, .1625 + floor * 1.65, .075, .09);
  if (roof) {
    slabs(M.slate, modules, top + .065, .13, .3);
    parapets(M, modules, top);
  }
  if (blueCap) for (const [x, z, w, d] of modules) box(M.blue, x, top + .13, z, w + .25, .16, d + .25);
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const n = 6, positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [.5, 0], indices = [];
  for (let ring = 1; ring < 4; ring++) {
    const a = -Math.PI / 2 + ring * Math.PI / 4;
    for (let j = 0; j <= n; j++) {
      const b = j / n * Math.PI * 2, q = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + q[0] * rx, y + q[1] * ry, z + q[2] * rz);
      const norm = [q[0] / rx, q[1] / ry, q[2] / rz], l = Math.hypot(...norm);
      normals.push(...norm.map(v => v / l)); uvs.push(j / n, ring / 4);
    }
  }
  const last = positions.length / 3;
  positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < n; j++) {
    indices.push(0, j + 1, j + 2);
    for (let ring = 0; ring < 2; ring++) {
      const k = 1 + ring * (n + 1) + j;
      indices.push(k, k + n + 2, k + 1, k, k + n + 1, k + n + 2);
    }
    const k = 1 + 2 * (n + 1) + j;
    indices.push(k, last, k + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices,
    box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function windowBar(mat, x, y, z, w, h, depth, vertical) {
  const p = box(mat, x, y, z, w, h, depth), positions = [], normals = [], uvs = [], indices = [];
  // Ends are buried in the surrounding frame and the back faces touch the
  // opaque pane. Keep the front and both long side faces at full source depth.
  for (let i = 0; i < 24; i += 4) {
    const n = p.normals.slice(i * 3, i * 3 + 3);
    if (!(n[2] > .5 || Math.abs(n[vertical ? 0 : 1]) > .5)) continue;
    const start = positions.length / 3;
    positions.push(...p.positions.slice(i * 3, (i + 4) * 3));
    normals.push(...p.normals.slice(i * 3, (i + 4) * 3));
    uvs.push(...p.uvs.slice(i * 2, (i + 4) * 2));
    const old = p.indices.filter(v => v >= i && v < i + 4);
    indices.push(...old.map(v => start + v - i));
  }
  p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = indices;
  return p;
}

function window(M, x, y, z, w = .79, h = .90, angle = 0, scene = 0) {
  local(x, y, z, angle, () => {
    // Keep source 65 mm borders, 35 mm bars and a 70 x 190 mm sill.
    // The full opaque jade pane sits forward of the frame backing, as in the
    // original; curtains and room silhouettes sit behind the raised crossbars.
    box(M.trim, 0, 0, .03, w, h, .075);
    decal(M.glass, 0, 0, .095, w - .13, h - .13, '+z');
    for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .09), .015, .102, .035, h - .17, '+z');
    if (scene === 1) {
      decal(M.wood, 0, -h / 2 + .13, .105, w - .22, .024, '+z');
      decal(M.pot, w * .18, -h / 2 + .20, .108, .08, .10, '+z');
      decal(M.leaf, w * .18, -h / 2 + .32, .109, .11, .15, '+z');
    } else if (scene === 2) {
      decal(M.wood, 0, -h / 2 + .13, .105, w - .22, .024, '+z');
      for (let i = 0; i < 3; i++) decal(i === 1 ? M.flower : M.linen, -.12 + i * .11,
        -h / 2 + .24, .108, .075, .17 - i * .025, '+z');
    }
    windowBar(M.trim, 0, 0, .119, .035, h - .13, .024, true);
    windowBar(M.trim, 0, -.0475, .115, w - .13, .035, .024, false);
    box(M.trim, 0, -h / 2 - .03, .09, w + .09, .07, .19);
  });
}

function windowsOnBlock(M, rect, floors, { front = true, back = true, left = true, right = true, scene = 0 } = {}) {
  const [x, z, w, d] = rect;
  const count = Math.max(1, Math.floor(w / 1.15)), sideCount = Math.max(1, Math.round(d / 1.5));
  for (let floor = 0; floor < floors; floor++) {
    const y = 1.04 + floor * 1.65;
    for (let i = 0; i < count; i++) {
      const xx = x - w / 2 + (i + 1) * w / (count + 1), ww = Math.min(.79, w * .35 + .13);
      if (front) window(M, xx, y, z + d / 2, ww, .9, 0, floor === 0 ? scene : 0);
      if (back) window(M, xx, y, z - d / 2, ww, .9, 180, floor === 0 ? 1 : 0);
    }
    for (let i = 0; i < sideCount; i++) {
      const zz = z - d / 2 + (i + 1) * d / (sideCount + 1);
      if (left) window(M, x - w / 2, y, zz, .73, .9, -90, 0);
      if (right) window(M, x + w / 2, y, zz, .73, .9, 90, 0);
    }
  }
}

function entry(M, row, kind, core) {
  const [x, cz, , d] = core, front = cz + d / 2, { z: marker, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(marker - front - .64) > .00001) throw Error('Unexpected senior residence entrance');
  const depth = marker - front, top = 1.58;
  // The door is brought out to its catalog marker under the source canopy.
  // Its short passage has solid dark jambs, never glazed side walls.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .45, (.16 + top) / 2, front + depth / 2, .08, top - .16, depth);
    box(M.trim, x + s * .45, .87, marker - .025, .08, 1.42, .08);
  }
  box(M.door, x, 1.55, front + depth / 2, .82, .06, depth);
  box(M.trim, x, 1.54, marker - .025, .82, .08, .08);
  box(M.door, x, .81, marker - .03, .82, 1.30, .06);
  for (const dx of [-.246, 0, .246]) box(M.brass, x + dx, .81, marker + .009, .018, 1.1, .012);
  box(M.brass, x + .24, .82, marker + .039, .026, .18, .024);
  for (const yy of [.75, .89]) box(M.brass, x + .24, yy, marker + .024, .026, .02, .04);
  box(M.stone, x, .04, marker - .17, 1.34, .08, .50);
  box(M.trim, x, .12, marker - .07, 1.10, .08, .28);
  box(M.dark, x, .164, marker - .05, .67, .008, .16);
  // The original 1.42 x .72 m solid blue canopy and 65 mm posts are retained.
  box(M.blue, x, 1.69, front + .36, 1.42, .10, .72);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .53, .82, front + .59, .065, 1.64, .065);
    box(M.brass, x + s * .53, .045, front + .59, .11, .09, .11);
    for (const zz of [marker - .27, marker - .035]) box(M.metal, x + s * .63, .34, zz, .028, .52, .028);
    box(M.metal, x + s * .63, .61, marker - .15, .028, .03, .32);
  }
  const lx = x + .65;
  box(M.metal, lx, 1.85, front + .045, .12, .19, .09);
  box(M.lamp, lx, 1.85, front + .098, .08, .12, .016);
  box(M.metal, lx, 1.96, front + .067, .17, .03, .13);
  box(M.door, x - .67, 1.62, front + .025, .32, .14, .05);
  label(M.labels, [0, kind * 32, 256, 32], x - .67, 1.62, front + .055, .30, .10);
  // Resident call button and mailbox attach to the solid passage jambs.
  box(M.steel, x + .502, .91, marker - .25, .024, .23, .12);
  cylinder(M.brass, x + .523, .89, marker - .25, .024, .018, { axis: 'x', seg: 8, res: 8 });
  box(M.accent, x - .53, .92, marker - .25, .08, .22, .21);
  box(M.dark, x - .576, .98, marker - .25, .012, .025, .16);
}

function sign(M, kind, x, y, z, w, h) {
  roundedBox(M.accent, x, y, z + .032, w + .075, h + .065, .064, .009, soft);
  label(M.sign, [0, kind * 85, 512, 85], x, y, z + .071, w, h, '+z', 512, 256);
}

function plant(M, x, z, scale = 1, floor = 0) {
  cylinder(M.pot, x, floor + .115 * scale, z, .18 * scale, .23 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, floor + .235 * scale, z, .195 * scale, .04 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, floor + .259 * scale, z, .16 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, floor + .36 * scale, z, .025, .25 * scale, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4;
    foliage(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .075 * scale,
      floor + (.43 + i % 2 * .12) * scale, z + Math.sin(a) * .06 * scale, .18 * scale, .19 * scale, .15 * scale);
  }
}

function flowerBox(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    // Pair of L brackets visibly connects the planter to its window wall.
    for (const s of [-1, 1]) {
      box(M.metal, s * .22, -.025, .12, .032, .035, .24);
      box(M.metal, s * .22, .035, .015, .032, .14, .03);
    }
    box(M.accent, 0, .035, .20, .66, .14, .21);
    box(M.soil, 0, .108, .20, .60, .008, .15);
    for (const s of [-1, 1]) {
      box(M.leaf, s * .18, .16, .20, .014, .11, .014);
      foliage(M.leafLight, s * .18, .17, .20, .10, .06, .07);
      foliage(M.flower, s * .18, .235, .20, .047, .04, .043);
    }
  });
}

function bench(M, x, z, width = 1.05, angle = 0, floor = 0) {
  local(x, floor, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * width * .34, .18, 0, .055, .36, .28);
      box(M.metal, s * width * .34, .48, -.10, .035, .37, .035);
      box(M.metal, s * width * .42, .51, .01, .035, .035, .28);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .385, -.10 + i * .095, width, .05, .075);
    for (const y of [.51, .62]) box(M.wood, 0, y, -.12, width, .075, .035);
  });
}

function rack(M, x, z) {
  for (const dx of [-.24, .24]) {
    for (const dz of [-.10, .10]) box(M.metal, x + dx, .27, z + dz, .032, .54, .032);
    box(M.metal, x + dx, .55, z, .032, .035, .23);
  }
}

function bins(M, x, z, angle = 0) {
  local(x, 0, z, angle, () => {
    for (let i = 0; i < 2; i++) {
      const xx = i * .32;
      box(i ? M.door : M.accent, xx, .22, 0, .26, .44, .25);
      box(M.metal, xx, .455, 0, .28, .03, .27);
      label(M.labels, [i * 128, 160, 128, 32], xx, .29, .133, .21, .055);
    }
  });
}

function aircon(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .25, -.25, .09, .035, .04, .18);
      box(M.metal, s * .25, -.12, .02, .035, .25, .04);
    }
    roundedBox(M.trim, 0, 0, .08, .76, .43, .14, .014, soft);
    cylinder(M.dark, -.15, 0, .159, .15, .018, { axis: 'z', seg: 10, res: 8 });
    cylinder(M.steel, -.15, 0, .173, .045, .015, { axis: 'z', seg: 8, res: 8 });
    for (let i = -2; i <= 2; i++) box(M.steel, -.15, i * .047, .187, .25, .012, .008);
    for (let i = 0; i < 4; i++) box(M.pipe, .23, -.12 + i * .075, .157, .16, .018, .014);
    box(M.pipe, .4, -.27, .03, .035, .54, .06);
  });
}

function pipe(M, x, z, height, front = false) {
  const dir = front ? 1 : -1;
  cylinder(M.pipe, x, (height + .15) / 2, z, .032, height - .15, { seg: 8, res: 8 });
  box(M.pipe, x, height - .025, z - dir * .07, .064, .064, .14);
  for (const yy of [.4, height / 2, height - .16]) box(M.metal, x, yy, z - dir * .025, .08, .035, .10);
  box(M.pipe, x, .15, z + dir * .035, .064, .06, .13);
}

function roofUtilities(M, x, z, top) {
  // Small seated hatches/vents respect the original skyline and remain below
  // its 28 cm parapet; the sources have no new tall water-tank landmark.
  box(M.steel, x, top + .16, z, .74, .06, .48);
  box(M.trim, x, top + .201, z, .77, .022, .51);
  cylinder(M.steel, x - .76, top + .18, z, .075, .10, { seg: 8, res: 8 });
  cylinder(M.slate, x - .76, top + .247, z, .11, .025, { seg: 8, res: 8 });
}

function arch(M, front, back) {
  // A true 1.2 m wide arched tunnel, with solid masonry spandrels above it.
  // Nothing closes the courtyard or its passage. Source arch: spring 1.2 m,
  // elliptical rise .5 m, an 80 mm cream surround, and 180 mm surround depth.
  box(M.wall, 0, (1.8 + 3.46) / 2, (front + back) / 2, 1.2, 1.66, front - back);
  const count = 10;
  for (let i = 0; i < count; i++) {
    const a = i / count * Math.PI, b = (i + 1) / count * Math.PI;
    const xa = .6 * Math.cos(a), xb = .6 * Math.cos(b);
    const ya = 1.2 + .5 * Math.sin(a), yb = 1.2 + .5 * Math.sin(b);
    face(M.wall, [[xb, yb, front], [xa, ya, front], [xa, 1.8, front], [xb, 1.8, front]]);
    face(M.wall, [[xa, ya, back], [xb, yb, back], [xb, 1.8, back], [xa, 1.8, back]]);
    face(M.lobby, [[xa, ya, front], [xb, yb, front], [xb, yb, back], [xa, ya, back]]);
    const ring = angle => [[.6 * Math.cos(angle), 1.2 + .5 * Math.sin(angle)],
      [.68 * Math.cos(angle), 1.2 + .58 * Math.sin(angle)]];
    const [ia, oa] = ring(a), [ib, ob] = ring(b), z = front + .15;
    face(M.trim, [[...ia, z], [...oa, z], [...ob, z], [...ib, z]]);
    face(M.trim, [[...ia, z - .18], [...ib, z - .18], [...ob, z - .18], [...oa, z - .18]]);
    face(M.trim, [[...ia, z], [...ib, z], [...ib, z - .18], [...ia, z - .18]]);
  }
  for (const s of [-1, 1]) box(M.trim, s * .64, .68, front + .06, .08, 1.04, .18);
  box(M.trim, 0, .0825, 0, 1.08, .025, 6.6);
  // Open, inward-folded dark gate leaves give the passage real entrance hardware.
  for (const s of [-1, 1]) {
    box(M.door, s * .565, .74, front - .32, .045, 1.14, .56);
    box(M.brass, s * .534, .77, front - .52, .018, .12, .025);
    for (const yy of [.38, 1.1]) box(M.brass, s * .6, yy, front - .065, .08, .055, .07);
  }
}

function first(M, row, f) {
  block(M, f.modules, 2, M.wall, false, false);
  block(M, [f.core], 2, M.lobby, true, false);
  slabs(M.slate, [...f.modules, f.core], 3.525, .13, .3);
  parapets(M, [...f.modules, f.core], 3.46);
  for (let i = 0; i < 2; i++) windowsOnBlock(M, f.modules[i], 2,
    { left: i === 0, right: i === 1, scene: i ? 2 : 1 });
  const [cx, cz, , d] = f.core, front = cz + d / 2;
  for (const s of [-1, 1]) window(M, cx + s * .84, .955, front, .81, 1.15, 0, s > 0 ? 2 : 1);
  entry(M, row, 0, f.core);
  sign(M, 0, cx, 2.76, front, 1.98, .40);
  for (const xx of [-2.95, 2.95]) flowerBox(M, xx, 2.08, f.front);
  bench(M, -2.27, f.front + .48, 1.04);
  plant(M, -3.23, f.front + .49, .85);
  rack(M, 2.7, f.front + .53);
  bins(M, 1.78, f.front + .53);
  const back = f.back;
  for (const x of [-3.6, 3.6]) pipe(M, x, back - .07, 3.46);
  aircon(M, 2.15, 1.88, back, 180);
  roofUtilities(M, -2.6, -.55, 3.46);
}

function second(M, row, f) {
  // Retain the source's small warm courtyard slab, not an added outside plaza.
  box(M.court, 0, .03, 0, row.w - .4, .06, row.d - .4);
  block(M, f.modules, 2);
  const rear = f.modules[0], left = f.modules[1], right = f.modules[2];
  for (let floor = 0; floor < 2; floor++) {
    const y = 1.04 + floor * 1.65;
    // Six outer rear windows, four visible inner rear windows.
    for (let i = 0; i < 6; i++) {
      const x = -rear[2] / 2 + (i + 1) * rear[2] / 7;
      window(M, x, y, f.back, .79, .9, 180, floor ? 0 : 1);
      if (i > 0 && i < 5) window(M, x, y, -f.courtD / 2, .79, .9, 0, floor ? 0 : 2);
    }
    // Overlapping source modules contained buried/duplicate windows. Only emit
    // exposed panes, keeping the visible source locations and clean wall faces.
    for (const s of [-1, 1]) {
      for (const z of [-2.625, -.5375, .775, 2.625]) window(M, s * (row.w / 2 - .2), y, z, .73, .9, s * 90);
      for (const z of [-.5375, .775]) window(M, s * f.courtW / 2, y, z, .73, .9, -s * 90, floor ? 0 : 1);
      for (const xx of [1.7333333, 2.8666667]) window(M, s * xx, y, f.front, .79, .9, 0, floor ? 0 : 2);
      window(M, s * 1.7333333, y, f.courtD / 2, .79, .9, 180, floor ? 0 : 1);
    }
  }
  arch(M, f.front, f.courtD / 2);
  sign(M, 1, 0, 2.68, f.front, 1.64, .45);
  label(M.labels, [0, 32, 256, 32], -.94, 1.65, f.front + .014, .31, .10);
  box(M.metal, .91, 1.6, f.front + .045, .12, .20, .09);
  box(M.lamp, .91, 1.6, f.front + .10, .08, .13, .016);
  box(M.steel, -.9, .92, f.front + .032, .11, .24, .064);
  cylinder(M.brass, -.9, .90, f.front + .073, .025, .018, { axis: 'z', seg: 8, res: 8 });
  box(M.accent, -1.07, 1.25, f.front + .045, .24, .23, .09);
  box(M.dark, -1.07, 1.30, f.front + .097, .18, .025, .014);
  // Both original pots stay in place in the open garden.
  plant(M, -.6, -.4, 1.0, .07); plant(M, .6, -.4, 1.0, .07);
  bench(M, -1.72, .4, 1.05, 90, .06);
  bench(M, 1.72, .4, 1.05, -90, .06);
  flowerBox(M, 0.5714286, 2.08, -f.courtD / 2);
  // Outside furniture fits the source's narrow front eave margin.
  bins(M, -3.48, f.back - .045, 180);
  for (const x of [-3.68, 3.68]) pipe(M, x, f.back - .07, 3.46);
  aircon(M, 2.15, 1.86, f.back, 180);
  roofUtilities(M, -2.1, rear[1], 3.46);
}

function third(M, row, f) {
  block(M, f.modules, 3, M.wall, false, false);
  block(M, [f.core], 1, M.lobby, true);
  block(M, [f.stair], 3, M.blue, false, false);
  slabs(M.slate, [...f.modules, f.stair], 5.175, .13, .3);
  parapets(M, [...f.modules, f.stair], 5.11);
  const [sx, sz, sw, sd] = f.stair;
  // The source's pale stairwell hatch is a 0.18 m slab, not a tall rooftop box.
  box(M.trim, sx, 5.30, sz, sw + .1, .18, sd + .1);
  windowsOnBlock(M, f.modules[0], 3, { scene: 1 });
  const [x, z, w, d] = f.core, front = z + d / 2;
  for (let i = 0; i < 4; i++) {
    const xx = x - w * .35 + i * w * .7 / 3;
    // Keep all four source panes, including the parts visible beside the door.
    window(M, xx, .955, front, .81, 1.15, 0, 2);
  }
  for (let floor = 0; floor < 3; floor++) window(M, sx, 1.015 + floor * 1.65, sz + sd / 2, .48, 1.03, 0, 0);
  entry(M, row, 2, f.core);
  sign(M, 2, x, 1.95, front + .19, 2.35, .28);
  for (const xx of [-2.3166667, 2.2166667]) flowerBox(M, xx, 3.73, f.front);
  bench(M, -2.82, f.front + .48, .92);
  plant(M, 2.74, f.front + .53, .86);
  rack(M, 1.32, front + .35);
  bins(M, -1.72, front + .36);
  for (const xx of [-3.15, 3.05]) pipe(M, xx, f.back - .07, 5.11);
  aircon(M, 1.72, 1.88, f.back, 180);
  roofUtilities(M, -1.5, -.8, 5.11);
}

function exactBounds(row) {
  const bs = allParts().filter(p => !p.decal).map(p => p.box);
  const min = [0, 1, 2].map(k => Math.min(...bs.map(b => b.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...bs.map(b => b.max[k])));
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-6 || Math.abs(max[k] - hi[k]) > 1e-6) {
    throw Error(`${row.short}: exact bounds axis ${k}: ${min[k]} .. ${max[k]}, expected ${lo[k]} .. ${hi[k]}`);
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error(`${row.short}: ${points} points exceeds the 10000 point budget`);
}

export default async function make(row) {
  const match = row.short.match(/senior-care-00([123])-v1$/);
  if (!match) throw Error(`Unexpected bld419 row: ${row.short}`);
  const kind = Number(match[1]) - 1, f = form(row, kind), { materials, M } = palette(kind);
  [first, second, third][kind](M, row, f);
  exactBounds(row);
  // Comparison pass 1: the .55 default darkened nested roof modules and their
  // cream walls. Keep the source hues and lighten only the baked shade.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
