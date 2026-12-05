import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { original, components, planes, bounds } from './_bundle-bld434-source.mjs';
import { houseTextures } from './_bundle-bld434-art.mjs';

const rgba = (color, k = 1) => [...color.map(v => v / 255 * k), 1];
const centre = p => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);
const size = p => p.box.max.map((v, k) => v - p.box.min[k]);
const soft = { seg: 1, res: 20 };
const tube = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });

function local(x, y, z, angle, fn) {
  const start = allParts().length;
  fn();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(m, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing), [u, v, a, b] = rect;
  p.uvs = p.uvs.map((q, i) => ((i % 2 ? v : u) + q * (i % 2 ? b : a)) / 256);
  return p;
}

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'Warm sand adobe, original hue and solid walls', [.755, .605, .394, 1]);
  add('trim', 'Pale sandstone original arches and window reveals', [.965, .90, .755, 1]);
  add('coping', 'Original thin cream parapets and roof partitions', [.94, .863, .681, 1]);
  add('roof', 'Original smooth sandy flat roofs and dome caps', [.755, .605, .394, 1]);
  add('floor', 'Sandy courtyard floor within original footprint', [.70838, .57112, .36625, 1]);
  add('stone', 'Original warm taupe footing and door steps', [.57758, .521, .41254, 1]);
  add('glass', 'Original clean flat mint glass', [.34670, .62396, .55834, 1]);
  add('door', 'Original dark saturated inner doors', [.13843, .26225, .22697, 1]);
  add('brass', 'Original brass trim and handles', [.61721, .40198, .16513, 1]);
  add('post', 'Original warm timber arcade columns', [.65837, .43966, .14703, 1]);
  add('rail', 'Original separate gallery balusters', [.31399, .13563, .06301, 1]);
  add('ventFrame', 'Original clay vent surrounds', [.57758, .31855, .18447, 1]);
  add('dark', 'Original dark vents and wind-tower slots', [.14996, .13014, .0999, 1]);
  add('water', 'Original long turquoise courtyard pool', [.19120, .53328, .50289, 1]);
  add('accent', 'Individual household shutter and gate paint', [[.08, .29, .27, 1], [.39, .15, .085, 1], [.12, .24, .36, 1], [.24, .31, .10, 1]][kind - 1]);
  add('cloth', 'Individual household awning stripes and linen', rgba([P.mint, P.peach, P.sky, P.sage][kind - 1]));
  add('linen', 'Curtains and household linen', rgba(P.cream));
  add('iron', 'Matte dark brackets and lamp metal', rgba(P.charcoal, .36));
  add('steel', 'Matte grey AC and low rooftop vent', rgba(P.steel, .51));
  add('pipe', 'Warm clay rainwater pipes', rgba(P.clay, .55));
  add('lamp', 'Warm lantern glass', rgba(P.butter));
  add('pot', 'Terracotta pots and ceramic vessels', rgba(P.clay, .70));
  add('soil', 'Potting soil', rgba(WOODS.walnut.base, .22));
  add('leaf', 'Fresh courtyard foliage', rgba(P.sage, .48));
  add('leafLight', 'Sunlit small leaves', rgba(P.sage, .65));
  add('flower', 'Little garden flowers', rgba(kind % 2 ? P.blush : P.butter));
  add('names', 'Shared Korean house-name atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Shared number plates, mail labels and Persian tilework', [1, 1, 1, 1], { texture: 1 });
  add('wood', 'Shared warm oak household furniture', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

export function form(row, kind) {
  const w = row.w - .50, d = row.d - .50, wing = kind === 4 ? 1.18 : 1.40;
  return { w, d, front: d / 2, back: -d / 2, inner: w / 2 - wing,
    courtBack: -d / 2 + wing, courtFront: d / 2 - wing,
    top: kind === 2 ? 3.75 : 2.95, roof: kind === 2 ? 3.88 : 3.08 };
}

function subdivide(part, levels) {
  const positions = [...part.positions], normals = [...part.normals], uvs = [...part.uvs];
  let indices = [...part.indices];
  for (let level = 0; level < levels; level++) {
    const edges = new Map(), next = [];
    const middle = (a, b) => {
      const key = `${Math.min(a, b)}:${Math.max(a, b)}`;
      if (!edges.has(key)) {
        edges.set(key, positions.length / 3);
        for (let k = 0; k < 3; k++) { positions.push((positions[a * 3 + k] + positions[b * 3 + k]) / 2); normals.push((normals[a * 3 + k] + normals[b * 3 + k]) / 2); }
        for (let k = 0; k < 2; k++) uvs.push((uvs[a * 2 + k] + uvs[b * 2 + k]) / 2);
      }
      return edges.get(key);
    };
    for (let t = 0; t < indices.length; t += 3) {
      const [a, b, c] = indices.slice(t, t + 3), ab = middle(a, b), bc = middle(b, c), ca = middle(c, a);
      next.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
    }
    indices = next;
  }
  return { ...part, positions, normals, uvs, indices };
}

function copy(p, material, flat = false, shade = false) {
  for (let piece of flat ? planes(p) : [p]) {
    const dims = size(piece).sort((a, b) => b - a);
    // Sample open face centres as well as shaded corners. This keeps the broad
    // sand-coloured surfaces clear, with no textures or artificial wall noise.
    if (shade && dims[1] > 1.30 && dims[2] < .00001 && piece.normals[1] > -.99)
      piece = subdivide(piece, dims[0] > 4 ? 2 : 1);
    allParts().push({ ...piece, material });
  }
}

function structure(M, groups) {
  for (const g of groups) {
    const c = g.color;
    let material;
    if (g.sourceMaterial === 0) {
      if (c[0] > .94) material = M.trim;
      else if (c[0] > .85) material = M.coping;
      else if (c[0] > .70) material = M.wall;
      else if (c[0] > .65) material = M.post;
      else material = c[1] > .5 ? M.stone : M.ventFrame;
    } else if (g.sourceMaterial === 1) {
      if (c[0] > .70) material = M.roof;
      else if (c[0] > .65) material = M.brass;
      else if (c[0] > .60) material = M.brass;
      else if (c[0] > .30) material = M.rail;
      else material = c[1] > .20 ? M.door : M.dark;
    } else material = c[0] > .30 ? M.glass : M.water;
    for (const p of components(g)) {
      const s = size(p);
      const isFloor = g.sourceMaterial === 0 && c[0] > .70 && c[0] < .72 && p.box.max[1] < .08;
      copy(p, isFloor ? M.floor : material, s[0] > 1.5 && s[2] > 1.5 && p.positions.length / 3 < 200,
        material === M.wall || material === M.roof);
    }
  }
}

function foliage(m, x, y, z, w, h, d) {
  const points = [[0, h / 2, 0], [0, -h / 2, 0], [-w / 2, 0, 0], [0, 0, d / 2], [w / 2, 0, 0], [0, 0, -d / 2]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const [a, b, c] of [[0, 3, 2], [0, 4, 3], [0, 5, 4], [0, 2, 5], [1, 2, 3], [1, 3, 4], [1, 4, 5], [1, 5, 2]]) {
    const A = points[a], B = points[b], C = points[c], ab = B.map((q, k) => q - A[k]), ac = C.map((q, k) => q - A[k]);
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], length = Math.hypot(...n);
    for (const p of [A, B, C]) { indices.push(indices.length); positions.push(x + p[0], y + p[1], z + p[2]); normals.push(...n.map(q => q / length)); uvs.push(0, 0); }
  }
  allParts().push({ material: m, positions, normals, uvs, indices, box: bounds(positions) });
}

function pot(M, x, z, scale = 1, flowers = false) {
  const floor = .07, h = .23 * scale, r = .16 * scale;
  tube(M.pot, x, floor + h / 2, z, r, h, 'y', 9);
  tube(M.pot, x, floor + h - .018, z, r * 1.10, .045 * scale, 'y', 9);
  tube(M.soil, x, floor + h + .008, z, r * .86, .012, 'y', 9);
  foliage(M.leaf, x, floor + h + .15 * scale, z, .34 * scale, .36 * scale, .31 * scale);
  foliage(M.leafLight, x + .055 * scale, floor + h + .26 * scale, z, .22 * scale, .24 * scale, .21 * scale);
  if (flowers) for (const s of [-1, 1]) box(M.flower, x + s * .08 * scale, floor + h + .30 * scale, z + .01, .06, .055, .06);
}

function window(M, x, y, z, angle, w = .64, h = .80, scene = 0, shutters = false) {
  local(x, y, z, angle, () => {
    const t = .065;
    // Original reveal depth and frame thickness; glass and bars have distinct planes.
    box(M.dark, 0, 0, .023, w, h, .046);
    decal(M.glass, 0, 0, .049, w - .02, h - .02, '+z');
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 + t / 2), 0, .0375, t, h + t * 2, .075);
      box(M.trim, 0, s * (h / 2 + t / 2), .0375, w, t, .075);
      decal(M.linen, s * (w / 2 - .05), .012, .052, .07, h - .065, '+z');
      if (shutters) {
        box(M.accent, s * (w / 2 + .16), 0, .028, .16, h + .10, .045);
        for (const yy of [-.25, -.08, .09, .26]) box(M.brass, s * (w / 2 + .16), yy, .054, .12, .014, .012);
      }
    }
    if (scene === 1) {
      decal(M.wood, 0, -h / 2 + .075, .054, w - .13, .028, '+z');
      for (let i = 0; i < 3; i++) decal(i % 2 ? M.cloth : M.accent, -.12 + i * .10, -h / 2 + .18, .057, .06, .18 - i * .02, '+z');
    } else if (scene === 2) {
      decal(M.pot, .08, -h / 2 + .09, .054, .11, .14, '+z');
      decal(M.leaf, .08, -h / 2 + .23, .057, .19, .17, '+z');
    }
    box(M.trim, 0, 0, .076, .034, h, .024);
    box(M.trim, 0, -.05, .078, w, .035, .024);
    box(M.trim, 0, -h / 2 - .072, .055, w + .22, .07, .19);
  });
}

function interiorWindows(M, groups) {
  const panes = components(groups.find(g => g.sourceMaterial === 2 && g.color[0] > .30));
  for (const [i, p] of panes.entries()) {
    const c = centre(p), dims = size(p), axis = dims[0] < dims[2] ? 0 : 2;
    const sign = axis === 2 ? 1 : -Math.sign(c[0]), angle = axis === 2 ? 0 : sign * 90;
    c[axis] += sign * dims[axis] / 2;
    local(...c, angle, () => {
      for (const s of [-1, 1]) decal(M.linen, s * (dims[axis === 2 ? 0 : 2] / 2 - .024), .010, .004, .035, dims[1] - .04, '+z');
      if (i % 3 === 0) {
        decal(M.pot, .085, -dims[1] / 2 + .065, .006, .07, .11, '+z');
        decal(M.leaf, .085, -dims[1] / 2 + .17, .009, .14, .12, '+z');
      }
    });
  }
}

function awning(M, x, z, y = 1.88) {
  const pivot = [x, y, z + .01], angle = 14;
  transform(box(M.accent, x, y, z + .095, .96, .035, .19), { rotX: angle, about: pivot });
  for (const s of [-1, 0, 1]) transform(box(M.cloth, x + s * .27, y + .022, z + .095, .11, .009, .185), { rotX: angle, about: pivot });
  for (const s of [-1, 1]) box(M.iron, x + s * .38, y - .07, z + .035, .024, .14, .07);
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.iron, 0, 0, .017, .075, .21, .034);
    box(M.iron, 0, .055, .073, .027, .027, .145);
    box(M.lamp, 0, -.02, .13, .09, .15, .09);
    for (const s of [-1, 1]) box(M.iron, 0, -.02 + s * .087, .13, .14, .026, .14);
  });
}

function entrance(M, row, f, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Unexpected Persian-house entrance normal');
  // Real gate leaves hinge on the exact catalog entrance, swung into the passage.
  // The original open arch, roof slot and view through to the court remain open.
  for (const side of [-1, 1]) {
    const jambBack = f.front - .015, jambFront = z + .025;
    box(M.accent, x + side * .50, .755, (jambBack + jambFront) / 2, .08, 1.37, jambFront - jambBack);
    box(M.accent, x + side * .49, .755, z - .012, .055, 1.37, .055);
    local(x + side * .475, 0, z, -side * 77, () => {
      const cx = -side * .21;
      box(M.accent, cx, .79, -.022, .42, 1.25, .044);
      for (const xx of [-.14, 0, .14]) box(M.brass, cx + xx, .79, .004, .014, 1.08, .012);
      for (const yy of [.27, 1.27]) box(M.wood, cx, yy, .010, .39, .055, .025);
      box(M.brass, cx - side * .14, .82, .027, .025, .13, .035);
    });
  }
  box(M.stone, x, .035, z - .10, 1.08, .07, .34);
  box(M.trim, x, .092, z - .17, .94, .045, .20);
  const signY = 2.30, signW = kind === 4 ? 1.73 : 1.84;
  roundedBox(M.accent, 0, signY, f.front + .027, signW, .34, .054, .018, soft);
  atlas(M.names, [0, (kind - 1) * 64, 256, 64], 0, signY, f.front + .058, signW - .035, .305);
  box(M.accent, -.86, 1.50, f.front + .025, .44, .18, .05);
  atlas(M.labels, [0, (kind - 1) * 32, 128, 32], -.86, 1.50, f.front + .053, .41, .145);
  for (const side of [-1, 1]) {
    box(M.trim, side * .85, 2.01, f.front + .018, .19, .23, .036);
    atlas(M.labels, [0, 128, 64, 128], side * .85, 2.01, f.front + .040, .15, .19);
  }
  lamp(M, .85, 1.68, f.front);
  roundedBox(M.accent, -.88, .94, f.front + .070, .25, .29, .14, .015, soft);
  box(M.iron, -.88, 1.025, f.front + .145, .17, .016, .012);
  atlas(M.labels, [128, (kind - 1) * 32, 128, 32], -.88, .91, f.front + .148, .19, .07);
  // Existing inner back door, original jamb and both original steps are preserved.
  lamp(M, .56, 1.65, f.courtBack + .05);
}

function bench(M, x, z, angle, length) {
  local(x, 0, z, angle, () => {
    for (const s of [-1, 1]) box(M.iron, s * (length / 2 - .12), .235, 0, .05, .33, .27);
    for (const s of [-1, 0, 1]) box(M.wood, 0, .425, s * .09, length, .05, .075);
    for (const s of [-1, 1]) box(M.iron, s * (length / 2 - .12), .61, -.12, .03, .39, .03);
    for (const y of [.61, .75]) box(M.wood, 0, y, -.14, length, .095, .035);
  });
}

function courtyard(M, f, kind) {
  const poolW = kind === 2 ? .90 : .75, poolD = kind === 2 ? 2.20 : 1.65;
  // The original pool keeps its exact length, width and clean turquoise surface.
  for (const side of [-1, 1]) box(M.trim, side * (poolW / 2 + .03), .192, 0, .055, .035, poolD + .10);
  for (const side of [-1, 1]) box(M.trim, 0, .192, side * (poolD / 2 + .03), poolW + .11, .035, .055);
  const panelX = kind === 4 ? .76 : f.inner - .29;
  box(M.trim, panelX, 1.93, f.courtBack + .018, .42, .35, .036);
  atlas(M.labels, [0, 128, 128, 128], panelX, 1.93, f.courtBack + .040, .38, .31);
  if (kind === 4) {
    bench(M, -.72, .10, 90, .76);
    pot(M, .72, f.courtFront - .22, .72, true);
    pot(M, -.70, f.courtBack + .27, .65);
  } else {
    bench(M, -f.inner + .30, .12, 90, 1.05);
    pot(M, f.inner - .33, f.courtBack + .38, .90);
    pot(M, -f.inner + .35, f.courtFront - .35, .80, true);
    pot(M, f.inner - .33, f.courtFront - .34, .75, true);
  }
  const bx = kind === 4 ? .76 : f.inner - .25, bz = .22;
  roundedBox(M.accent, bx, .24, bz, .23, .34, .23, .018, soft);
  box(M.iron, bx, .425, bz, .25, .03, .25);
  box(M.linen, bx, .27, bz + .122, .09, .065, .012);
  if (kind === 2) {
    // Laundry belongs to the original upper gallery, behind its separate rails.
    const x = f.inner - .36, z = .39, y = 2.92;
    for (const side of [-1, 1]) box(M.iron, x + side * .12, y, z, .018, .018, .81);
    box(M.linen, x, y - .18, z - .20, .29, .36, .018);
    box(M.cloth, x, y - .15, z + .19, .26, .30, .018);
    for (const zz of [z - .20, z + .19]) box(M.brass, x, y + .013, zz, .045, .035, .04);
  }
}

function ac(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    roundedBox(M.steel, 0, 0, .09, .50, .32, .18, .012, soft);
    tube(M.iron, -.105, 0, .190, .105, .014, 'z', 10);
    tube(M.steel, -.105, 0, .200, .032, .012, 'z', 8);
    for (let i = 0; i < 4; i++) box(M.linen, .135, -.09 + i * .06, .188, .13, .013, .014);
    for (const side of [-1, 1]) box(M.iron, side * .18, -.19, .07, .025, .06, .22);
    box(M.pipe, .27, -.20, .022, .025, .39, .04);
    box(M.pipe, .24, -.02, .022, .085, .025, .04);
    box(M.pipe, .22, -.385, .022, .12, .025, .04);
  });
}

function utilities(M, f, kind) {
  ac(M, f.w * .25, f.top - 1.11, f.back, 180);
  for (const side of [-1, 1]) {
    const x = side * (f.w / 2 - .16), z = f.back - .045;
    tube(M.pipe, x, f.top / 2 + .035, z, .030, f.top - .07);
    tube(M.pipe, x, f.top + .065, z, .030, .17);
    box(M.pipe, x, f.roof - .015, f.back - .060, .09, .06, .23);
    for (const y of [.35, f.top - .20]) box(M.iron, x, y, z + .024, .075, .022, .058);
    box(M.pipe, x - side * .06, .095, z, .13, .05, .055);
  }
  // These low vents sit on original flat roof strips, below every landmark top.
  const vx = f.w / 2 - .73, vz = f.front - .71;
  box(M.steel, vx, f.roof + .055, vz, .35, .11, .29);
  box(M.iron, vx, f.roof + .125, vz, .39, .03, .33);
  for (let i = 0; i < 3; i++) box(M.dark, vx - .11 + i * .11, f.roof + .055, vz + .151, .05, .06, .012);
  for (const side of [-1, 1]) {
    const y = f.top - .64;
    for (let i = 0; i < 3; i++) box(M.post, side * (f.w / 2 + .086), y - .10 + i * .10, 0, .018, .018, .18);
  }
}

function street(M, f, kind) {
  const x = (f.w / 2 + .54) / 2;
  window(M, -x, 1.20, f.front, 0, .62, .79, 1, true);
  window(M, x, 1.20, f.front, 0, .62, .79, 2, true);
  awning(M, x, f.front);
  for (const side of [-1, 1]) {
    const xx = side * x;
    box(M.accent, xx, .625, f.front + .065, .70, .15, .13);
    box(M.soil, xx, .706, f.front + .068, .65, .012, .095);
    for (const yy of [-1, 1]) box(M.iron, xx + yy * .24, .57, f.front + .027, .027, .13, .055);
    for (const leaf of [-1, 0, 1]) {
      foliage(M.leaf, xx + leaf * .21, .768, f.front + .070, .22, .17, .14);
      box(M.flower, xx + leaf * .21, .855, f.front + .074, .060, .055, .065);
    }
  }
  // Exterior windows are modest additions to the existing full solid side walls.
  window(M, f.w / 2, 1.22, f.front - 1.05, 90, .59, .76, 1);
  window(M, -f.w / 2, 1.22, f.back + .72, -90, .59, .76, 2);
  window(M, -f.w * .24, 1.20, f.back, 180, .62, .79, 1, true);
}

function compact() {
  // Remove invisible downward faces and weld identical vertices within each part.
  for (const p of allParts()) {
    const map = new Map(), positions = [], normals = [], uvs = [], indices = [];
    for (let t = 0; t < p.indices.length; t += 3) {
      const tri = p.indices.slice(t, t + 3);
      if (!p.decal && tri.every(i => p.normals[i * 3 + 1] < -.999)) continue;
      for (const i of tri) {
        const key = [...p.positions.slice(i * 3, i * 3 + 3), ...p.normals.slice(i * 3, i * 3 + 3), ...p.uvs.slice(i * 2, i * 2 + 2)].map(v => v.toFixed(6)).join(',');
        if (!map.has(key)) {
          map.set(key, positions.length / 3); positions.push(...p.positions.slice(i * 3, i * 3 + 3));
          normals.push(...p.normals.slice(i * 3, i * 3 + 3)); uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
        }
        indices.push(map.get(key));
      }
    }
    Object.assign(p, { positions, normals, uvs, indices });
  }
  for (let i = allParts().length - 1; i >= 0; i--) if (!allParts()[i].positions.length) allParts().splice(i, 1);
}

export default async function make(row) {
  const kind = Number(row.short.match(/(\d+)$/)[1]), { materials, M } = palette(kind);
  const f = form(row, kind), groups = original(row.short);
  structure(M, groups);
  interiorWindows(M, groups);
  entrance(M, row, f, kind);
  street(M, f, kind);
  courtyard(M, f, kind);
  utilities(M, f, kind);
  compact();
  const b = bounds(allParts().flatMap(p => p.positions));
  const expectedMin = [-row.w / 2, 0, -row.d / 2], expectedMax = [row.w / 2, row.h, row.d / 2];
  if (b.min.some((v, k) => Math.abs(v - expectedMin[k]) > .00001) || b.max.some((v, k) => Math.abs(v - expectedMax[k]) > .00001))
    throw Error(`Detail exceeds catalog bounds: ${JSON.stringify(b)}`);
  return { materials, textures: await houseTextures(), bake: { strength: .15 } };
}
