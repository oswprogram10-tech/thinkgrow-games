import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures, NAME_RECTS, NUMBER_RECTS, MAIL_RECT, BIN_RECT } from './_bundle-bld452-art.mjs';

const soft = { seg: 1, res: 10 };
const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];
const radians = degrees => degrees * Math.PI / 180;

function bounds(positions) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  positions.forEach((v, i) => {
    min[i % 3] = Math.min(min[i % 3], v);
    max[i % 3] = Math.max(max[i % 3], v);
  });
  return { min, max };
}

function mesh(material, positions, normals, uvs, indices) {
  const part = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, fn) {
  const start = allParts().length;
  fn();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function onWall(pod, angle, fn, distance = 0) {
  const a = radians(angle), r = pod.r + distance;
  local(pod.x + Math.sin(a) * r, 0, pod.z + Math.cos(a) * r, angle, fn);
}

function atlas(mat, rect, x, y, z, w, h, facing = '+z') {
  const part = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = part.uvs.map((q, i) => ((i % 2 ? v : u) + q * (i % 2 ? rh : rw)) / 256);
  return part;
}

function tube(mat, x, y, z, radius, length, axis = 'y', seg = 8) {
  const part = cylinder(mat, x, y, z, radius, length, { axis, seg, res: 10 });
  // The kit's z-axis placement swaps two axes, so its triangle winding needs
  // the corresponding reversal. Keep this correction local to this bundle.
  if (axis === 'z') for (let i = 0; i < part.indices.length; i += 3) {
    [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
  }
  return part;
}

// Ten independent, top-capped courses reproduce the original stepped
// limestone cone, including its open underside and small course overlaps.
function frustum(mat, x, y, z, rb, rt, height, seg = 24, bottom = false) {
  const positions = [], normals = [], uvs = [], indices = [];
  const slope = (rb - rt) / height, length = Math.hypot(1, slope);
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2;
    const mid = (a + b) / 2, n = [Math.sin(mid) / length, slope / length, Math.cos(mid) / length];
    const points = [[rb, y, a], [rb, y, b], [rt, y + height, b], [rt, y + height, a]];
    const start = positions.length / 3;
    for (const [r, yy, t] of points) {
      positions.push(x + Math.sin(t) * r, yy, z + Math.cos(t) * r);
      normals.push(...n); uvs.push(t / Math.PI / 2, (yy - y) / height);
    }
    indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  }
  for (const top of bottom ? [false, true] : [true]) {
    const yy = y + (top ? height : 0), r = top ? rt : rb, start = positions.length / 3;
    positions.push(x, yy, z); normals.push(0, top ? 1 : -1, 0); uvs.push(.5, .5);
    for (let i = 0; i <= seg; i++) {
      const t = i / seg * Math.PI * 2;
      positions.push(x + Math.sin(t) * r, yy, z + Math.cos(t) * r);
      normals.push(0, top ? 1 : -1, 0); uvs.push(.5 + Math.sin(t) / 2, .5 + Math.cos(t) / 2);
      if (i < seg) indices.push(...(top ? [start, start + i + 1, start + i + 2] : [start, start + i + 2, start + i + 1]));
    }
  }
  return mesh(mat, positions, normals, uvs, indices);
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const v = [[0, ry, 0], [0, -ry, 0], [-rx, 0, 0], [0, 0, rz], [rx, 0, 0], [0, 0, -rz]];
  mesh(mat, v.flatMap(p => [x + p[0], y + p[1], z + p[2]]),
    [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat(), Array(12).fill(0),
    [0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 2, 1, 3, 2, 1, 4, 3, 1, 5, 4, 1, 2, 5]);
}

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94731, .87137, .70838, 1], [.96, .885, .72, 1], [.95, .875, .70, 1]][kind - 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('roof', [.41254, .37124, .29177, 1]);
  add('door', [[.13843, .26225, .22697, 1], [.09, .24, .255, 1], [.21, .27, .115, 1]][kind - 1]);
  add('accent', [[.065, .205, .135, 1], [.065, .195, .215, 1], [.29, .115, .065, 1]][kind - 1]);
  add('glass', [.34670, .62396, .55834, 1]);
  add('pane', [.34670, .62396, .55834, .12], { alpha: 'blend' });
  add('brass', [.65837, .43966, .14703, 1]);
  add('timber', [.61721, .40198, .16513, 1]);
  add('iron', rgba(P.charcoal, .36));
  add('steel', rgba(P.steel, .56));
  add('pipe', rgba(P.warmGrey, .65));
  add('lamp', rgba(P.butter));
  add('linen', rgba(P.cream));
  add('cloth', rgba([P.sage, P.mint, P.peach][kind - 1]));
  add('pot', rgba(P.clay, .70));
  add('soil', rgba(WOODS.walnut.base, .2));
  add('leaf', [.155, .32, .09, 1]);
  add('leafLight', rgba(P.sage, .64));
  add('flower', rgba([P.blush, P.butter, P.lilac][kind - 1]));
  add('names', [1, 1, 1, 1], { texture: 0 });
  add('wood', [1, 1, 1, 1], { texture: 1 });
  return { materials, M };
}

// Measured from all three source GLBs. The roof is 1.12 times the wall radius;
// the asymmetric windowsill and door handle define the remaining bounds.
export function form(row) {
  const kind = Number(row.id.match(/(\d{3})$/)?.[1]);
  if (kind === 1) return { kind, pods: [{ x: -.0005, z: -.014, r: 1.45 }] };
  if (kind === 2) return { kind, pods: [{ x: -.8155, z: -.016, r: 1.20 }, { x: .9845, z: -.266, r: 1.00 }],
    connector: { x: .0345, z: -.016 } };
  if (kind === 3) return { kind, pods: [{ x: -1.4715, z: .358, r: 1.10 }, { x: -.0715, z: -.342, r: 1.40 },
    { x: 1.3785, z: .558, r: 1.15 }], connector: { x: -.0715, z: .358 } };
  throw Error('Unknown trullo: ' + row.id);
}

function structure(M, f) {
  if (f.connector) box(M.wall, f.connector.x, .75, f.connector.z, 2.70, 1.50, .80);
  for (const p of f.pods) {
    tube(M.wall, p.x, .875, p.z, p.r, 1.75, 'y', 24);
    for (let course = 0; course < 10; course++) {
      const r = p.r * 1.12 * (11 - course) / 11;
      frustum(M.roof, p.x, 1.75 + course * .16, p.z, r, r * .88, .17);
    }
    // The pale finial is part of every original cone, not a new roof fixture.
    frustum(M.trim, p.x, 3.36, p.z, .08, .015, .30, 10, true);
  }
}

function archStone(M, x0, y0, z, a, b) {
  const outline = [[Math.cos(a) * .43, Math.sin(a) * .25], [Math.cos(b) * .43, Math.sin(b) * .25],
    [Math.cos(b) * .35, Math.sin(b) * .17], [Math.cos(a) * .35, Math.sin(a) * .17]];
  const positions = [], normals = [], uvs = [], indices = [];
  const quad = (points, normal) => {
    const start = positions.length / 3;
    positions.push(...points.flat()); normals.push(...points.flatMap(() => normal));
    uvs.push(0, 0, 1, 0, 1, 1, 0, 1); indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
  };
  const at = (i, zz) => [x0 + outline[i][0], y0 + outline[i][1], zz];
  quad([at(0, z + .06), at(1, z + .06), at(2, z + .06), at(3, z + .06)], [0, 0, 1]);
  quad([at(3, z - .06), at(2, z - .06), at(1, z - .06), at(0, z - .06)], [0, 0, -1]);
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4, dx = outline[j][0] - outline[i][0], dy = outline[j][1] - outline[i][1];
    const l = Math.hypot(dx, dy);
    quad([at(i, z - .06), at(j, z - .06), at(j, z + .06), at(i, z + .06)], [dy / l, -dx / l, 0]);
  }
  mesh(M.trim, positions, normals, uvs, indices);
}

function doorway(M, pod, kind, showName) {
  const x = pod.x, front = pod.z + pod.r;
  // Retain the original 60 cm door, 8 cm jambs and raised elliptical lintel.
  // The backing fits between the jambs; their visible faces never overlap.
  box(M.trim, x, .695, front + .015, .60, 1.27, .08);
  for (const s of [-1, 1]) box(M.trim, x + s * .34, .695, front + .015, .08, 1.27, .08);
  for (const s of [-1, 1]) box(M.trim, x + s * .34, 1.285, front + .073, .07, .15, .085);
  for (let i = 0; i < 8; i++) archStone(M, x, 1.21, front + .135,
    i * Math.PI / 8 + .003, (i + 1) * Math.PI / 8 - .003);
  box(M.door, x, .635, front + .08, .60, 1.15, .06);
  for (const dx of [-.18, 0, .18]) box(M.timber, x + dx, .635, front + .119, .018, .95, .012);
  for (const y of [.28, 1.04]) box(M.iron, x - .263, y, front + .119, .065, .023, .016);
  box(M.brass, x + .174, .65, front + .139, .023, .12, .058);
  tube(M.brass, x + .174, .6525, front + .175, .027, .035, 'y', 12);
  // A small individual threshold, with no surrounding paving or base plate.
  box(M.trim, x, .025, front + .095, .78, .05, .19);
  box(M.iron, x, .057, front + .123, .48, .014, .11);

  if (showName) {
    box(M.accent, x, 1.615, front + .040, .99, .20, .05);
    atlas(M.names, NAME_RECTS[kind - 1], x, 1.615, front + .069, .95, .169);
    for (const s of [-1, 1]) box(M.brass, x + s * .40, 1.615, front - .035, .023, .095, .15);
  }

  onWall(pod, -27, () => {
    box(M.accent, 0, 1.12, .025, .235, .14, .07);
    atlas(M.names, NUMBER_RECTS[kind - 1], 0, 1.12, .064, .216, .115);
    roundedBox(M.accent, 0, .84, .042, .21, .24, .09, .012, soft);
    box(M.iron, 0, .906, .094, .15, .013, .014);
    atlas(M.names, MAIL_RECT, 0, .802, .091, .18, .045);
  });
  onWall(pod, 29, () => {
    box(M.iron, 0, 1.19, .012, .075, .19, .05);
    box(M.iron, 0, 1.25, .059, .025, .025, .12);
    roundedBox(M.lamp, 0, 1.16, .112, .095, .15, .075, .01, soft);
    for (const y of [1.073, 1.247]) box(M.accent, 0, y, .112, .13, .025, .105);
    box(M.iron, 0, 1.16, .154, .013, .15, .013);
  });
}

function window(M, pod, angle, awning = true) {
  onWall(pod, angle, () => {
    const y = .975;
    box(M.glass, 0, y, .060, .42, .52, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * .2425, y, .0525, .065, .65, .075);
      box(M.trim, 0, y + s * .2925, .0525, .42, .065, .075);
      box(M.linen, s * .176, y + .025, .082, .035, .43, .008);
    }
    // A small indoor shelf and herb pot remain behind the clean front pane.
    box(M.timber, 0, .787, .086, .33, .022, .014);
    box(M.pot, -.105, .833, .088, .070, .07, .016);
    foliage(M.leaf, -.105, .904, .088, .052, .053, .012);
    box(M.cloth, .070, .839, .088, .037, .082, .012);
    box(M.brass, .118, .835, .088, .025, .074, .012);
    decal(M.pane, 0, y, .098, .42, .52, '+z');
    box(M.trim, 0, y, .105, .024, .52, .024);
    box(M.trim, 0, .9275, .105, .42, .035, .024);
    // The added rear sill is shallower so it stays below the original cone.
    box(M.trim, 0, .645, angle === 180 ? .065 : .080, .64, .07, angle === 180 ? .15 : .19);
    if (awning) {
      const p = box(M.accent, 0, 1.38, .057, .67, .027, .18);
      transform(p, { rotX: 10, about: [0, 1.38, -.033] });
      for (const dx of [-.245, -.0817, .0817, .245]) {
        const stripe = decal(M.cloth, dx, 1.396, .057, .075, .174, 'up');
        transform(stripe, { rotX: 10, about: [0, 1.38, -.033] });
      }
      box(M.accent, 0, 1.338, .145, .67, .055, .023);
      for (const s of [-1, 1]) box(M.iron, s * .24, 1.325, .015, .018, .10, .10);
    }
  });
}

function plant(M, x, z, scale = 1) {
  tube(M.pot, x, .10 * scale, z, .10 * scale, .20 * scale);
  tube(M.trim, x, .195 * scale, z, .111 * scale, .035 * scale);
  tube(M.soil, x, .216 * scale, z, .088 * scale, .008);
  for (const s of [-1, 0, 1]) {
    foliage(s ? M.leaf : M.leafLight, x + s * .06 * scale, .32 * scale, z, .072 * scale, .105 * scale, .07 * scale);
    if (s) tube(M.flower, x + s * .06 * scale, .43 * scale, z, .036 * scale, .025 * scale);
  }
}

function bench(M, pod) {
  onWall(pod, -140, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .255, .18, .115, .037, .36, .17);
      box(M.iron, s * .255, .47, .033, .025, .35, .025);
    }
    for (const zz of [.055, .12, .185]) box(M.wood, 0, .38, zz, .72, .04, .055);
    for (const y of [.49, .58]) box(M.wood, 0, y, .027, .72, .07, .028);
  }, .055);
}

function utilities(M, pod) {
  onWall(pod, 143, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .18, .915, .043, .025, .03, .17);
      box(M.iron, s * .18, .94, -.015, .025, .11, .025);
    }
    roundedBox(M.trim, 0, 1.115, .086, .49, .38, .15, .018, soft);
    tube(M.iron, -.085, 1.115, .170, .123, .012, 'z', 12);
    tube(M.steel, -.085, 1.115, .181, .052, .012, 'z', 8);
    for (let i = 0; i < 5; i++) box(M.steel, .144, 1.015 + i * .05, .168, .108, .014, .015);
    for (const dx of [-.155, -.085, -.015]) box(M.steel, dx, 1.115, .185, .009, .20, .012);
    box(M.pipe, .23, .83, .018, .025, .39, .035);
  });
  onWall(pod, -150, () => {
    tube(M.pipe, 0, .91, .025, .027, 1.56);
    for (const y of [.30, .97, 1.61]) box(M.iron, 0, y, .009, .07, .025, .06);
    tube(M.pipe, 0, .14, .063, .027, .076, 'z');
  });
  onWall(pod, 157, () => {
    roundedBox(M.door, 0, .18, .11, .23, .36, .18, .016, soft);
    box(M.iron, 0, .375, .11, .25, .03, .20);
    box(M.iron, 0, .31, .216, .08, .023, .016);
    atlas(M.names, BIN_RECT, 0, .205, .205, .192, .045);
  });
}

export default async function make(row) {
  const f = form(row), { materials, M } = palette(f.kind);
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Trullo entrance must face +z');
  structure(M, f);
  const named = 0;
  for (const [i, pod] of f.pods.entries()) {
    doorway(M, pod, f.kind, i === named);
    // Windows entirely inside an adjoining solid round room were invisible
    // in the source. The exposed outermost sill retains the exact width.
    if (i === f.pods.length - 1) window(M, pod, 90);
  }
  const left = f.pods[0], right = f.pods.at(-1);
  for (const [pod, angle, scale] of [[left, -37, 1], [right, 37, .86]]) {
    const a = radians(angle), r = pod.r + .14;
    plant(M, pod.x + Math.sin(a) * r, pod.z + Math.cos(a) * r, scale);
  }
  bench(M, left);
  const service = f.pods[f.kind === 3 ? 1 : 0];
  utilities(M, service);
  window(M, service, 180, false);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
