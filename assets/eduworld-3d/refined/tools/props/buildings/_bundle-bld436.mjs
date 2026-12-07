import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { original, components, planes, bounds } from './_bundle-bld436-source.mjs';
import { siheyuanTextures } from './_bundle-bld436-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const middle = p => p.box.min.map((v, k) => (v + p.box.max[k]) / 2);
const size = p => p.box.max.map((v, k) => v - p.box.min[k]);
const soft = { seg: 1, res: 20 };
const tube = (m, x, y, z, r, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, length, { axis, seg, res: 20 });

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

// Remove only faces buried against a wall. Exposed trim keeps the source's
// exact width and depth; the flat window lattice keeps its original 22 mm bars.
function faces(part, material, keep) {
  const positions = [], normals = [], uvs = [], indices = [], map = new Map();
  for (let t = 0; t < part.indices.length; t += 3) {
    const tri = part.indices.slice(t, t + 3), n = part.normals.slice(tri[0] * 3, tri[0] * 3 + 3);
    if (!keep(n)) continue;
    for (const i of tri) {
      if (!map.has(i)) {
        map.set(i, positions.length / 3); positions.push(...part.positions.slice(i * 3, i * 3 + 3));
        normals.push(...part.normals.slice(i * 3, i * 3 + 3)); uvs.push(0, 0);
      }
      indices.push(map.get(i));
    }
  }
  const p = { material, positions, normals, uvs, indices, box: bounds(positions) };
  allParts().push(p);
  return p;
}

function wallBox(m, x, y, z, w, h, d) {
  const p = box(m, x, y, z, w, h, d);
  allParts().pop();
  return faces(p, m, n => n[2] > -.5);
}

function foliage(m, x, y, z, w, h, d) {
  const points = [[0, h / 2, 0], [0, -h / 2, 0], [-w / 2, 0, 0], [0, 0, d / 2], [w / 2, 0, 0], [0, 0, -d / 2]];
  const positions = points.flatMap(p => [x + p[0], y + p[1], z + p[2]]);
  const normals = [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat();
  const uvs = Array(12).fill(0), indices = [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2];
  allParts().push({ material: m, positions, normals, uvs, indices, box: bounds(positions) });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'Clear warm beige solid walls in the source hue', [.80, .705, .52, 1]);
  add('innerWall', 'Clear pale cream cross-wing plaster', [.94731, .87137, .70838, 1]);
  add('trim', 'Original pale cream window reveals and sills', [.94731, .87137, .70838, 1]);
  add('stone', 'Original taupe foundations and entrance steps', [.57758, .521, .41254, 1]);
  add('step', 'Original dark taupe entrance threshold', [.41254, .37124, .29177, 1]);
  add('floor', 'Original warm sandy courtyard floor', [.70838, .57112, .36625, 1]);
  add('roof', 'Original flat dark slate curved roof shells and ridges', [.12214, .17789, .20156, 1]);
  add('rib', 'Original narrow dark slate roof tile ribs', [.106, .159, .181, 1]);
  add('frame', 'Original saturated red timber wall framing', [.36131, .09084, .05951, 1]);
  add('glass', 'Original clean flat opaque warm cream glazing', [.89627, .80695, .5972, 1]);
  add('door', 'Original saturated walnut inner door leaves', [.31399, .13563, .06301, 1]);
  add('brass', 'Original warm golden lattice and door fittings', [.61721, .40198, .16513, 1]);
  add('accent', 'Individual gate, plaque and awning colour', [[.32, .09, .055, 1], [.055, .25, .22, 1], [.08, .16, .31, 1], [.20, .27, .065, 1]][kind - 1]);
  add('cloth', 'Individual household curtain colour', rgba([P.peach, P.mint, P.sky, P.sage][kind - 1], .94));
  add('linen', 'Warm household linen and awning stripes', rgba(P.cream));
  add('iron', 'Matte charcoal light frames and service brackets', rgba(P.charcoal, .34));
  add('steel', 'Soft grey air-conditioner fan and equipment metal', rgba(P.steel, .50));
  add('pipe', 'Warm copper wall drainpipes', rgba(P.clay, .47));
  add('lamp', 'Warm porch lantern panes', rgba(P.butter));
  add('pot', 'Original saturated terracotta courtyard pots', [.48515, .15896, .08866, 1]);
  add('soil', 'Deep brown potting soil', rgba(WOODS.walnut.base, .20));
  add('leaf', 'Original saturated olive garden foliage', [.28315, .36625, .18116, 1]);
  add('leafLight', 'Fresh sage leaf tips', rgba(P.sage, .58));
  add('flower', 'Small household flowers', rgba(kind % 2 ? P.blush : P.butter));
  add('names', 'Shared Korean house name atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Shared Korean address and neighbourhood labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', 'Shared natural timber for benches and courtyard furniture', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

function copy(p, m, split = false) {
  for (const q of split ? planes(p) : [p]) allParts().push({ ...q, material: m });
}

function smoothRoof(p, material) {
  const positions = [], normals = [], uvs = [], indices = [], vertices = new Map();
  for (const v of p.indices) {
    const xyz = p.positions.slice(v * 3, v * 3 + 3), n = p.normals.slice(v * 3, v * 3 + 3);
    const key = [...xyz.map(q => q.toFixed(5)), ...(n[1] > .1 ? ['curved-top'] : n.map(q => q.toFixed(5)))].join(',');
    if (!vertices.has(key)) {
      vertices.set(key, positions.length / 3); positions.push(...xyz); normals.push(0, 0, 0); uvs.push(0, 0);
    }
    const index = vertices.get(key); indices.push(index);
    for (let k = 0; k < 3; k++) normals[index * 3 + k] += n[k];
  }
  for (let i = 0; i < normals.length; i += 3) {
    const l = Math.hypot(...normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] /= l || 1;
  }
  allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions) });
}

function slimSlat(p, material, sign) {
  // Shared corners retain both narrow side faces without three copies of
  // every corner. These 25 mm wall battens are well below street-view pixels.
  const positions = [], normals = [], uvs = [], indices = [], vertices = new Map();
  for (let t = 0; t < p.indices.length; t += 3) {
    const tri = p.indices.slice(t, t + 3), n = p.normals.slice(tri[0] * 3, tri[0] * 3 + 3);
    if (!(n[2] * sign > .5 || Math.abs(n[0]) > .5)) continue;
    for (const v of tri) {
      const xyz = p.positions.slice(v * 3, v * 3 + 3), key = xyz.map(q => q.toFixed(5)).join(',');
      if (!vertices.has(key)) {
        vertices.set(key, positions.length / 3); positions.push(...xyz); normals.push(0, 0, 0); uvs.push(0, 0);
      }
      const index = vertices.get(key); indices.push(index);
      for (let k = 0; k < 3; k++) normals[index * 3 + k] += n[k];
    }
  }
  for (let i = 0; i < normals.length; i += 3) {
    const l = Math.hypot(...normals.slice(i, i + 3));
    for (let k = 0; k < 3; k++) normals[i + k] /= l || 1;
  }
  allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions) });
}

// Source roof ribs use 208 points for eight short tube segments. The same
// centreline and 36 mm width read clearly as an 18-point raised ribbon.
function roofRib(M, p) {
  const edge = p.box.max[0], ys = new Map();
  for (let i = 0; i < p.positions.length; i += 3) if (Math.abs(p.positions[i] - edge) < .00001) {
    const y = p.positions[i + 1], z = p.positions[i + 2];
    ys.set(`${y.toFixed(5)},${z.toFixed(5)}`, [y, z]);
  }
  const line = [...ys.values()].sort((a, b) => a[1] - b[1]);
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < line.length; i++) {
    const [y, z] = line[i], before = line[Math.max(0, i - 1)], after = line[Math.min(line.length - 1, i + 1)];
    const dy = after[0] - before[0], dz = after[1] - before[1], l = Math.hypot(dy, dz) || 1;
    for (const x of [p.box.min[0], p.box.max[0]]) {
      positions.push(x, y + .014, z); normals.push(0, dz / l, -dy / l); uvs.push(x, z);
    }
    if (i) { const a = (i - 1) * 2; indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  allParts().push({ material: M.rib, positions, normals, uvs, indices, box: bounds(positions) });
}

function packRoof(M) {
  // The source alternates two nearly identical slate colours in eight bands.
  // Its shared band edges can be welded without altering a single position.
  const parts = allParts(), roofs = parts.filter(p => p.material === M.roof);
  const combined = { positions: [], normals: [], indices: [] };
  for (const p of roofs) {
    const base = combined.positions.length / 3;
    combined.positions.push(...p.positions); combined.normals.push(...p.normals);
    combined.indices.push(...p.indices.map(i => i + base));
  }
  for (let i = parts.length - 1; i >= 0; i--) if (parts[i].material === M.roof) parts.splice(i, 1);
  smoothRoof(combined, M.roof);
}

export function form(row, kind) {
  const w = row.w - .40, front = row.d / 2 - .38, back = -row.d / 2 + .245;
  const wing = kind === 4 ? 1.18 : 1.40;
  return { w, half: w / 2, front, back, inner: w / 2 - wing, wing, courtBack: back + wing, courtFront: front - 1.40 };
}

function sourceStructure(M, groups, f) {
  const frames = groups.find(g => g.sourceMaterial === 0 && g.color[0] > .94);
  const glass = groups.find(g => g.sourceMaterial === 2);
  const panes = components(glass), reveals = components(frames);
  for (const g of groups) {
    const c = g.color;
    if (g === frames || g === glass) continue;
    if (g.sourceMaterial === 0) {
      if (c[0] > .85) copy(g, M.innerWall, true);
      else if (c[0] > .70) copy(g, M.floor);
      else if (c[0] < .45) copy(g, M.step);
      else for (const p of components(g)) copy(p, size(p)[1] > 1 ? M.wall : M.stone, size(p)[1] > 1);
    } else if (Math.abs(c[0] - .61721) < .0001) {
      for (const p of components(g)) {
        const d = size(p), center = middle(p);
        if (d[1] > 1.8) {
          const s = Math.abs(center[2] - f.back) < .10 ? -1 : center[2] > f.courtFront - .15 ? -1 : 1;
          slimSlat(p, M.brass, s);
        } else {
          const nearest = panes.map(q => ({ q, distance: Math.hypot(...middle(q).map((v, k) => v - center[k])) })).sort((a, b) => a.distance - b.distance)[0].q;
          const pd = size(nearest), axis = pd[0] < pd[2] ? 0 : 2;
          const q = middle(nearest), s = Math.sign(center[axis] - q[axis]) || 1;
          faces(p, M.brass, n => n[axis] * s > .5);
        }
      }
    } else if (Math.abs(c[0] - .12214) < .0001) {
      for (const p of components(g)) {
        if (p.positions.length / 3 === 208) roofRib(M, p);
        else smoothRoof(p, M.roof);
      }
    } else if (Math.abs(c[0] - .11786) < .0001) for (const p of components(g)) smoothRoof(p, M.roof);
    else if (c[0] > .65) {
      // The old isolated handle was 4 cm off its door. Its short backplate
      // now reaches the leaf, with a matching small raised brass grip.
      for (const door of groups.filter(q => q.sourceMaterial === 1 && Math.abs(q.color[0] - .31399) < .0001).flatMap(components)) {
        const c = middle(door), z = door.box.max[2];
        wallBox(M.brass, c[0] + .21, c[1], z + .008, .035, .13, .016);
        wallBox(M.brass, c[0] + .21, c[1], z + .024, .023, .072, .023);
      }
    }
    else if (c[0] > .48) copy(g, M.pot);
    else if (c[0] > .35) {
      for (const p of components(g)) {
        const c = middle(p);
        if (Math.abs(c[2] - f.front) < .10 && Math.abs(c[0]) > .62) faces(p, M.frame, n => n[2] > -.5);
        else copy(p, M.frame);
      }
    }
    else if (c[0] > .30) copy(g, M.door);
    else copy(g, M.leaf);
  }
  // The original reveals, sills and opaque panes remain at their measured size.
  for (const p of reveals) {
    const d = size(p), c = middle(p), axis = d[0] < d[2] ? 0 : 2;
    const nearest = panes.map(q => ({ q, distance: Math.hypot(...middle(q).map((v, k) => v - c[k])) })).sort((a, b) => a.distance - b.distance)[0].q;
    const s = Math.sign(middle(nearest)[axis] - c[axis]) || 1;
    faces(p, M.trim, n => n[axis] * s > -.5 && n[1] > -.5);
  }
  for (const p of panes) {
    const d = size(p), c = middle(p), axis = d[0] < d[2] ? 0 : 2, across = axis === 0 ? 2 : 0;
    const frame = reveals.find(q => Math.abs(middle(q)[across] - c[across]) < .001 && Math.abs(middle(q)[1] - c[1]) < .001 && Math.abs(size(q)[1] - d[1] - .13) < .001);
    const s = Math.sign(c[axis] - middle(frame)[axis]);
    faces(p, M.glass, n => n[axis] * s > .5);
  }
  return { panes, reveals };
}

function originalWindowDetails(M, pane, reveals, scene) {
  const c = middle(pane), d = size(pane), axis = d[0] < d[2] ? 0 : 2, across = axis === 0 ? 2 : 0;
  const frame = reveals.find(p => {
    const pc = middle(p), pd = size(p);
    return Math.abs(pc[across] - c[across]) < .001 && Math.abs(pc[1] - c[1]) < .001 && Math.abs(pd[1] - d[1] - .13) < .001;
  });
  if (!frame) throw Error('Source window frame missing');
  const s = Math.sign(c[axis] - middle(frame)[axis]), angle = axis === 0 ? s * 90 : s > 0 ? 0 : 180;
  c[axis] += s * d[axis] / 2;
  local(...c, angle, () => {
    for (const side of [-1, 1]) decal(M.cloth, side * (d[across] / 2 - .027), .01, .003, .032, d[1] - .025, '+z');
    if (scene % 3 === 1) {
      decal(M.wood, 0, -d[1] / 2 + .12, .005, d[across] - .06, .028, '+z');
      for (let j = 0; j < 3; j++) decal(j % 2 ? M.accent : M.cloth, (j - 1) * .08, -d[1] / 2 + .21, .008, .045, .15, '+z');
    } else if (scene % 3 === 2) {
      decal(M.pot, d[across] * .16, -d[1] / 2 + .075, .005, .075, .10, '+z');
      decal(M.leaf, d[across] * .16, -d[1] / 2 + .18, .008, .12, .13, '+z');
    }
  });
}

function streetWindow(M, x, z, kind) {
  const y = 1.61, w = .56, h = .43;
  local(x, y, z, 0, () => {
    wallBox(M.trim, 0, 0, .026, w + .13, h + .13, .075);
    decal(M.glass, 0, 0, .068, w, h, '+z');
    for (const s of [-1, 1]) decal(M.cloth, s * .245, 0, .072, .038, h - .02, '+z');
    decal(M.wood, 0, -.12, .074, .43, .025, '+z');
    for (const s of [-1, 0, 1]) decal(s ? M.accent : M.pot, s * .12, -.045, .077, .055, .13, '+z');
    for (let i = -2; i <= 2; i++) {
      const p = box(M.brass, i * .14, 0, .086, .022, h, .024); allParts().pop();
      faces(p, M.brass, n => n[2] > .5 || Math.abs(n[0]) > .5);
    }
    for (const dy of [-.215, 0, .215]) {
      const p = box(M.brass, 0, dy, .087, w, .022, .024); allParts().pop();
      faces(p, M.brass, n => n[2] > .5 || Math.abs(n[1]) > .5);
    }
    box(M.trim, 0, -.29, .07, .77, .07, .15);
    if (kind !== 3) {
      transform(box(M.accent, 0, .345, .125, .82, .032, .25), { rotX: 12, about: [0, .345, 0] });
      for (const dx of [-.24, 0, .24]) transform(decal(M.linen, dx, .363, .125, .08, .242, 'up'), { rotX: 12, about: [0, .345, 0] });
    }
  });
}

function lantern(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    wallBox(M.iron, 0, .025, .018, .075, .19, .036);
    box(M.iron, 0, .09, .075, .025, .025, .15);
    box(M.lamp, 0, -.025, .125, .10, .16, .10);
    for (const s of [-1, 1]) box(M.iron, 0, -.025 + s * .095, .125, .15, .03, .15);
    for (const s of [-1, 1]) box(M.iron, s * .05, -.025, .181, .013, .16, .013);
  });
}

function entrance(M, row, f, kind) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1) throw Error('Unexpected siheyuan entrance normal');
  // The open gate's hinges lie exactly on the entrance line. Its dark jamb
  // extensions touch the original gateway, and leave the passage open.
  for (const s of [-1, 1]) {
    box(M.accent, x + s * .505, 1.05, f.front + .055, .070, 1.56, .17);
    local(x + s * .475, .27, z, -s * 84, () => {
      const cx = -s * .22;
      box(M.accent, cx, .76, -.025, .44, 1.52, .05);
      for (const dx of [-.15, -.05, .05, .15]) decal(M.brass, cx + dx, .76, .013, .012, 1.33, '+z');
      for (const yy of [.17, 1.35]) wallBox(M.frame, cx, yy, .011, .44, .045, .022);
      tube(M.brass, -s * .365, .78, .034, .037, .020, 'z', 8);
    });
  }
  wallBox(M.accent, x, 1.89, f.front + .12, 1.41, .22, .36);
  atlas(M.names, [0, (kind - 1) * 64, 256, 64], x, 1.89, f.front + .305, 1.35, .20);
  const plateX = -Math.max(.82, f.half * .55);
  wallBox(M.accent, plateX, .93, f.front + .027, .53, .15, .054);
  atlas(M.labels, [0, (kind - 1) * 32, 256, 32], plateX, .93, f.front + .058, .50, .12);
  roundedBox(M.accent, plateX, .65, f.front + .065, .22, .26, .13, .012, soft);
  box(M.brass, plateX, .72, f.front + .136, .16, .014, .012);
  atlas(M.labels, [0, 160, 128, 32], plateX, .61, f.front + .137, .19, .056);
  lantern(M, .76, 1.78, f.front + .008);
  // Add a narrow light tread below the retained half-metre-deep threshold.
  box(M.stone, x, .075, z + .10, 1.38, .15, .28);
  box(M.trim, x, .2775, z + .19, 1.15, .015, .08);
  const doorZ = f.courtBack + .155;
  lantern(M, .55, 1.72, doorZ - .10);
  if (kind === 3) lantern(M, .52, 1.72, .858);
}

function pot(M, x, z, scale = 1, floor = 0, flowers = false) {
  tube(M.pot, x, floor + .13 * scale, z, .13 * scale, .26 * scale, 'y', 6);
  tube(M.brass, x, floor + .245 * scale, z, .14 * scale, .035 * scale, 'y', 6);
  decal(M.soil, x, floor + .264 * scale, z, .19 * scale, .19 * scale, 'up');
  for (let i = 0; i < 3; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .055 * scale, zz = z + Math.sin(a) * .055 * scale;
    foliage(i % 2 ? M.leafLight : M.leaf, xx, floor + (.38 + i % 2 * .05) * scale, zz, .22 * scale, .23 * scale, .18 * scale);
    if (flowers && i !== 1) foliage(M.flower, xx, floor + .51 * scale, zz, .055 * scale, .045 * scale, .05 * scale);
  }
}

function bench(M, x, z, width = .85, floor = 0, angle = 0) {
  local(x, floor, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * width * .34, .18, 0, .035, .36, .24);
      box(M.iron, s * width * .34, .43, -.10, .025, .34, .025);
    }
    for (const dz of [-.08, 0, .08]) box(M.wood, 0, .375, dz, width, .045, .065, { uv: .7 });
    for (const y of [.47, .57]) box(M.wood, 0, y, -.11, width, .065, .025, { uv: .7 });
  });
}

function aircon(M, f) {
  local(f.half, 1.51, f.front - .94, 90, () => {
    for (const s of [-1, 1]) box(M.iron, s * .18, -.16, .075, .025, .035, .15);
    roundedBox(M.trim, 0, 0, .09, .55, .28, .16, .01, soft);
    tube(M.iron, -.10, 0, .177, .095, .008, 'z', 10);
    for (let i = -2; i <= 2; i++) decal(M.steel, -.10, i * .03, .186, .16, .012, '+z');
    for (let i = 0; i < 3; i++) decal(M.pipe, .17, -.07 + i * .06, .175, .10, .013, '+z');
    box(M.pipe, .29, -.16, .022, .024, .30, .044);
  });
}

function services(M, f) {
  for (const s of [-1, 1]) {
    const x = s * (f.half - .12), z = f.back - .06;
    tube(M.pipe, x, 1.12, z, .024, 1.98, 'y', 6);
    tube(M.pipe, x, 2.10, f.back - .03, .024, .10, 'z', 6);
    for (const y of [.42, 1.68]) box(M.iron, x, y, f.back - .03, .065, .026, .06);
  }
  aircon(M, f);
}

function street(M, f, kind) {
  const bay = (f.half + f.inner) / 2;
  streetWindow(M, -bay, f.front, kind);
  streetWindow(M, bay, f.front, kind === 3 ? 2 : 3);
  bench(M, bay, f.front + .22, kind === 4 ? .75 : .90);
  pot(M, -f.half + .20, f.front + .20, .75, 0, true);
  for (let i = 0; i < 2; i++) {
    const x = -bay + .23 + i * .25;
    roundedBox(i ? M.roof : M.accent, x, .19, f.front + .18, .20, .38, .18, .01, soft);
    box(M.iron, x, .3975, f.front + .18, .22, .035, .20);
    atlas(M.labels, [i * 128, 128, 128, 32], x, .24, f.front + .275, .18, .055);
  }
}

function courtyard(M, f, kind) {
  // Individual pavers sit only on the existing courtyard floor.
  const lo = kind === 3 ? 1.15 : f.courtBack + .49, hi = f.courtFront - .20;
  const n = Math.max(1, Math.floor((hi - lo) / .40));
  for (let i = 0; i <= n; i++) box(M.stone, 0, .078, lo + (hi - lo) * i / n, .56, .016, .31);
  if (kind === 3) {
    for (let i = 0; i < 4; i++) box(M.stone, 0, .078, f.courtBack + .65 + i * .38, .56, .016, .30);
    bench(M, -.91, -1.05, 1.0, .07);
    pot(M, 1.65, -1.15, .90, .07, true);
    pot(M, -1.67, 1.60, .78, .07);
  } else {
    const usable = f.inner * 2;
    // Leave the source's two broad ceramic planters clear of the seat.
    bench(M, -f.inner + .19, f.courtBack + .56, Math.min(.85, (f.courtFront - f.courtBack) * .34), .07, 90);
    if (usable > 2.4) {
      const tx = .72, tz = .14;
      tube(M.wood, tx, .31, tz, .035, .48);
      tube(M.wood, tx, .55, tz, .28, .055, 'y', 10);
      tube(M.pot, tx + .04, .617, tz, .042, .075);
      for (const dz of [-.44, .44]) {
        box(M.wood, tx, .27, tz + dz, .30, .055, .26);
        for (const sx of [-1, 1]) box(M.iron, tx + sx * .095, .16, tz + dz, .027, .18, .18);
      }
    }
    pot(M, f.inner - .20, f.courtFront - .32, .75, .07, true);
  }
}

function exactBounds(row) {
  const b = bounds(allParts().flatMap(p => p.positions)), dims = b.max.map((v, k) => v - b.min[k]);
  const wanted = [row.w, row.h, row.d];
  if (dims.some((v, k) => Math.abs(v - wanted[k]) > .0001)) throw Error(`Unexpected footprint extension: ${dims}`);
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i++) {
      const k = i % 3, targetMin = k === 1 ? 0 : -wanted[k] / 2;
      p.positions[i] = targetMin + (p.positions[i] - b.min[k]) * wanted[k] / dims[k];
    }
    p.box = bounds(p.positions);
  }
}

export default async function make(row) {
  const kind = Number(row.short.match(/siheyuan-00([1-4])$/)?.[1]);
  if (!kind) throw Error('Unknown bld436 siheyuan');
  const { materials, M } = palette(kind), f = form(row, kind), source = original(row.short);
  const { panes, reveals } = sourceStructure(M, source, f);
  packRoof(M);
  panes.forEach((pane, i) => originalWindowDetails(M, pane, reveals, i));
  entrance(M, row, f, kind);
  services(M, f);
  street(M, f, kind);
  courtyard(M, f, kind);
  exactBounds(row);
  return { materials, textures: await siheyuanTextures(), bake: { strength: .15 } };
}
