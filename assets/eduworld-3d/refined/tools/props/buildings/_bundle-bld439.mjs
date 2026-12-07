import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { original, components, emit, bounds } from './_bundle-bld439-source.mjs';
import { bundleTextures } from './_bundle-bld439-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 20 };
const near = (a, b) => Math.abs(a - b) < .001;
const span = p => p.box.max.map((v, k) => v - p.box.min[k]);

function local(x, y, z, angle, fn) {
  const first = allParts().length;
  fn();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(m, rect, x, y, z, w, h, tw = 256, th = 256, facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function tube(m, x, y, z, r, h, axis = 'y', seg = 8) {
  return cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('trim', 'Original clear warm cream entrance trim', [.94731, .87137, .70838, 1]);
  add('mint', 'Original pale jade structural paint', [.63076, .72306, .69387, 1]);
  add('glass', 'Original clean opaque dome glass', [.50888, .67954, .66539, 1]);
  add('blueGlass', 'Original clean blue TWA glazing', [.37626, .59720, .63076, 1]);
  add('door', 'Saturated dark entrance glass', [.18447, .33716, .37626, 1]);
  add('stone', 'Original warm taupe ground plate and steps', [.57758, .521, .41254, 1]);
  add('cream', 'Clear cream podium and wall paint', [.94, .86, .68, 1]);
  add('accent', 'Landmark enamel colour', [[.055, .27, .23, 1], [.43, .105, .055, 1], [.065, .22, .29, 1]][kind - 4]);
  add('iron', 'Dark grey brackets and bench frames', rgba(P.charcoal, .38));
  add('steel', 'Grey service equipment', rgba(P.steel, .62));
  add('brass', 'Warm brass push bars and sign edging', rgba(P.brass, .70));
  add('lamp', 'Warm entrance light', rgba(P.butter));
  add('pot', 'Clay planting pots', rgba(P.clay, .68));
  add('leaf', 'Living dark green foliage', [.16, .34, .12, 1]);
  add('leafLight', 'Fresh green leaf tips', [.35, .50, .20, 1]);
  add('soil', 'Planter soil', [.13, .075, .035, 1]);
  add('names', 'Shared Korean landmark names atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Shared address, recycling and AC atlas', [1, 1, 1, 1], { texture: 1 });
  add('travel', 'Shared Korean visitor and travel information', [1, 1, 1, 1], { texture: 2 });
  add('wood', 'Warm oak benches and shelves', [1, 1, 1, 1], { texture: 3 });
  return { materials, M };
}

export function form(row, kind) {
  const front = { 4: 6.90634, 5: 3.7825, 6: 6.1125 }[kind];
  return { kind, index: kind - 4, entrance: row.entrance, delta: row.entrance.z - front,
    doorFront: front, jamb: kind === 4 ? .93 : kind === 5 ? .98 : 1.03,
    floor: kind === 6 ? .46 : .16, plateFront: kind === 4 ? 7.10236 : kind === 5 ? 5.3 : 6.33 };
}

function shell(row, f, materials, M) {
  const groups = original(row.short);
  for (const g of groups) {
    const color = g.color.map((v, k) => k < 3 && g.metallic > .3 ? v * (1 - g.metallic) : v);
    const material = materials.push({ name: `Measured original ${g.sourceMaterial}: ${g.color.slice(0, 3).join(' / ')}`,
      color, ...(g.alpha === 'BLEND' ? { alpha: 'blend' } : {}) }) - 1;
    for (const source of components(g)) {
      const p = { ...source, positions: [...source.positions] }, d = span(p);
      p.entranceLeaf = g.sourceMaterial === 2 && d[1] < 2.1 &&
        near(g.color[0], f.kind === 6 ? .23074 : .18447);
      const entry = d[0] < 2.5 && p.box.min[2] > f.doorFront - 1.1;
      if (entry && g.sourceMaterial === 2) {
        if (d[1] < .07 && p.box.max[1] < .23) {
          // Keep the source threshold on its original plate, with a proper
          // nosing in front of the catalog door instead of a floating slab.
          const end = Math.min(f.entrance.z + .052, f.plateFront - .008);
          for (let i = 2; i < p.positions.length; i += 3)
            if (near(p.positions[i], p.box.max[2])) p.positions[i] = end;
        } else if (d[1] > 1.8 && d[0] > 1.9 && p.box.min[2] < f.doorFront - .11) {
          // Solid source entry passage: lengthen its jamb-coloured backing;
          // the roof/canopy and the shell are left at their measured places.
          for (let i = 2; i < p.positions.length; i += 3)
            if (near(p.positions[i], p.box.max[2])) p.positions[i] += f.delta;
        } else if (p.box.min[2] > f.doorFront - .11) {
          for (let i = 2; i < p.positions.length; i += 3) p.positions[i] += f.delta;
        }
      } else if (entry && g.sourceMaterial === 1 && d[1] < .5 && p.box.max[1] < 1.4) {
        for (let i = 2; i < p.positions.length; i += 3) p.positions[i] += f.delta;
      }
      // The many duplicated triangle corners in the original ribs cost tens
      // of thousands of points. Welding preserves every separate solid rib.
      emit(p, material, p.positions.length / 3 > 100);
    }
  }
}

function entrance(M, f) {
  const e = f.entrance, signY = f.kind === 6 ? 2.56 : f.kind === 5 ? 2.25 : 2.31;
  const signZ = f.kind === 4 ? 7.180 : f.kind === 5 ? 4.045 : e.z + .053;
  const signW = f.kind === 5 ? 2.20 : 2.12;
  if (f.kind !== 6) for (const side of [-1, 1]) {
    const back = e.z + .038, front = signZ + .012;
    box(M.accent, e.x + side * f.jamb, signY - .025, (back + front) / 2,
      .07, .10, front - back);
  }
  box(M.accent, e.x, signY, signZ, signW, .35, .075);
  atlas(M.names, [0, f.index * 128, 512, 128], e.x, signY, signZ + .041,
    signW - .05, .325, 512, 384);
  for (const side of [-1, 1]) {
    const x = e.x + side * f.jamb, y = f.kind === 6 ? 3.03 : 1.82;
    box(M.iron, x, y, e.z + .060, .09, .19, .035);
    box(M.iron, x, y + .048, e.z + .105, .035, .035, .12);
    roundedBox(M.lamp, x, y - .025, e.z + .136, .11, .13, .07, .012, soft);
    box(M.accent, x, y + .054, e.z + .136, .15, .035, .11);
  }
  // The door's clean flat dark pane remains the original colour. Brass push
  // bars are offset from the old handles and transoms to avoid z fighting.
  box(M.brass, e.x, 1.06, e.z + .034, 1.27, .025, .025);
  for (const side of [-1, 1]) box(M.brass, e.x + side * .60, 1.06, e.z + .016, .025, .055, .045);
  const plateX = e.x + f.jamb;
  box(M.accent, plateX, 1.47, e.z + .061, .19, .17, .025);
  atlas(M.labels, [f.index * 64, 0, 64, 64], plateX, 1.47, e.z + .077, .165, .145);
}

function foliage(m, x, y, z, w, h, d) {
  const vertices = [[x, y + h / 2, z], [x, y - h / 2, z], [x - w / 2, y, z],
    [x, y, z + d / 2], [x + w / 2, y, z], [x, y, z - d / 2]];
  const positions = vertices.flat(), normals = [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [0, 0, 1], [1, 0, 0], [0, 0, -1]].flat();
  allParts().push({ material: m, positions, normals, uvs: Array(12).fill(0),
    indices: [0, 3, 2, 0, 4, 3, 0, 5, 4, 0, 2, 5, 1, 2, 3, 1, 3, 4, 1, 4, 5, 1, 5, 2], box: bounds(positions) });
}

function planter(M, x, z, base = .16, scale = 1) {
  tube(M.pot, x, base + .17 * scale, z, .23 * scale, .34 * scale);
  tube(M.trim, x, base + .337 * scale, z, .245 * scale, .045 * scale);
  tube(M.soil, x, base + .363 * scale, z, .211 * scale, .012 * scale);
  for (const i of [-1, 0, 1]) {
    foliage(i ? M.leaf : M.leafLight, x + i * .10 * scale, base + (.57 + (i ? 0 : .10)) * scale,
      z + i * .025 * scale, .32 * scale, .48 * scale, .29 * scale);
  }
}

function bench(M, x, z, base = .16, angle = 0, width = 1.35) {
  local(x, base, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * width * .35, .20, 0, .065, .40, .38);
      box(M.iron, s * width * .35, .54, -.17, .05, .58, .05);
      box(M.iron, s * width * .40, .61, .015, .04, .035, .38);
    }
    for (const zz of [-1, 0, 1]) box(M.wood, 0, .43, zz * .135, width, .06, .112, { uv: .7 });
    for (const yy of [.64, .79]) box(M.wood, 0, yy, -.18, width, .115, .052, { uv: .7 });
  });
}

function bins(M, x, z, base = .16) {
  for (const i of [0, 1]) {
    const xx = x + (i - .5) * .40;
    roundedBox(i ? M.accent : M.mint, xx, base + .34, z, .33, .68, .34, .025, soft);
    box(M.iron, xx, base + .695, z, .36, .05, .37);
    box(M.iron, xx, base + .57, z + .174, .21, .075, .014);
    atlas(M.labels, [128, 64, 128, 64], xx, base + .36, z + .178, .29, .145);
  }
}

function information(M, x, z, base = .16, angle = 0, ticket = false) {
  local(x, base, z, angle, () => {
    roundedBox(M.accent, 0, .77, 0, ticket ? .63 : .75, 1.54, .25, .025, soft);
    box(M.iron, 0, .075, 0, ticket ? .69 : .81, .15, .31);
    atlas(M.travel, ticket ? [0, 144, 256, 112] : [0, 0, 256, 144],
      0, ticket ? 1.17 : 1.08, .129, ticket ? .55 : .67, ticket ? .48 : .65);
    if (ticket) {
      box(M.steel, .12, .72, .137, .18, .07, .025);
      box(M.iron, 0, .43, .14, .35, .08, .035);
    } else atlas(M.labels, [0, 64, 128, 64], 0, .47, .129, .59, .29);
  });
}

function ac(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .22, -.10, .018, .035, .27, .036);
      box(M.iron, s * .22, -.23, .125, .035, .035, .25);
    }
    box(M.steel, 0, -.02, .135, .62, .39, .24);
    atlas(M.labels, [0, 128, 128, 128], -.11, -.02, .259, .31, .31);
    atlas(M.labels, [128, 128, 128, 128], .20, -.02, .260, .20, .31);
    tube(M.mint, .33, -.25, .037, .016, .42);
    box(M.mint, .28, -.45, .037, .12, .032, .032);
  });
}

function drain(M, x, z, bottom, top, angle = 0) {
  local(x, 0, z, angle, () => {
    tube(M.mint, 0, (top + bottom) / 2, .027, .025, top - bottom);
    for (const y of [bottom + .17, top - .18]) box(M.iron, 0, y, .018, .075, .045, .036);
    box(M.mint, 0, bottom + .025, .053, .05, .05, .09);
  });
}

function flatWindow(M, x, y, z, w, h, angle = 0, scene = false) {
  local(x, y, z, angle, () => {
    // Single original-colour pane, with a distinct physical layer for the
    // mullions. Flat interior silhouettes suggest a waiting room behind it.
    box(M.blueGlass, 0, 0, .016, w, h, .024);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 + .025), 0, .043, .05, h + .10, .065);
      box(M.trim, 0, s * (h / 2 + .025), .043, w, .05, .065);
    }
    if (scene) {
      decal(M.wood, 0, -.35, .034, w * .79, .055, '+z');
      for (let i = -1; i <= 1; i++) {
        decal(i ? M.accent : M.mint, i * .27, -.19, .037, .14, .26, '+z');
        decal(M.trim, i * .27, -.105, .040, .09, .025, '+z');
      }
    } else {
      for (const s of [-1, 1]) {
        decal(M.iron, s * .29, -.25, .034, .30, .24, '+z');
        decal(M.accent, s * .29, -.18, .038, .28, .14, '+z');
      }
    }
    box(M.trim, 0, 0, .060, .035, h, .025);
    box(M.trim, 0, -.08, .061, w, .035, .024);
    box(M.trim, 0, -h / 2 - .075, .056, w + .19, .055, .15);
  });
}

function jewel(M, f) {
  for (const s of [-1, 1]) planter(M, s * 1.63, 6.76, .16, .88);
  bench(M, 3.23, 6.50, .16, 0, 1.18);
  bench(M, -4.40, -6.44, .16, 180, 1.35);
  planter(M, -5.55, -6.15, .16, .82);
  bins(M, 4.65, 5.90);
  information(M, -2.95, 6.58);
  ac(M, 1.005, 1.73, 6.59, 90);
  drain(M, -1.005, 6.67, .20, 2.22, -90);
}

function serviceDoor(M) {
  local(0, 0, -3.6, 180, () => {
    box(M.door, 0, 1.14, .021, .91, 1.96, .042);
    for (const s of [-1, 1]) box(M.trim, s * .49, 1.14, .044, .07, 2.10, .088);
    box(M.trim, 0, 2.155, .044, .91, .07, .088);
    box(M.accent, 0, .58, .049, .70, .55, .014);
    box(M.brass, .30, 1.10, .068, .025, .18, .034);
    box(M.stone, 0, .195, .14, 1.17, .07, .33);
    box(M.trim, 0, .238, .11, 1.03, .016, .25);
    box(M.iron, -.66, 1.96, .035, .12, .20, .07);
    roundedBox(M.lamp, -.66, 1.96, .099, .11, .13, .07, .012, soft);
    box(M.accent, -.66, 2.046, .099, .16, .035, .13);
    atlas(M.labels, [0, 64, 128, 64], 0, 1.73, .047, .57, .28);
  });
}

function flightCenter(M, f) {
  for (const sign of [-1, 1]) {
    for (const x of [-4.02, -2.13, 2.13, 4.02])
      flatWindow(M, sign * x, 1.40, sign * 3.6, 1.43, 1.23, sign > 0 ? 0 : 180, Math.abs(x) > 3);
    flatWindow(M, sign * 5.25, 1.40, -.86, 1.68, 1.23, sign * 90, false);
    planter(M, sign * 1.50, 4.09, .16, .90);
  }
  bench(M, 3.43, 4.15, .16, 0, 1.58);
  bins(M, 4.90, 4.26);
  information(M, -3.49, 4.11);
  ac(M, 5.25, 1.74, -2.57, 90);
  for (const s of [-1, 1]) drain(M, s * 5.25, -3.35, .20, 2.29, s * 90);
  serviceDoor(M);
}

function stationClock(M, f) {
  const x = f.entrance.x, y = 4.98, z = 6.205;
  tube(M.accent, x, y, z, .25, .048, 'z', 20);
  tube(M.trim, x, y, z + .027, .219, .012, 'z', 20);
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2, xx = x + Math.sin(a) * .181, yy = y + Math.cos(a) * .181;
    transform(box(M.accent, xx, yy, z + .037, .012, .027, .008), { rotZ: -i * 30, about: [xx, yy, z] });
  }
  transform(box(M.iron, x, y + .043, z + .047, .017, .10, .009), { rotZ: -55, about: [x, y, z] });
  transform(box(M.iron, x, y + .070, z + .052, .012, .145, .009), { rotZ: 60, about: [x, y, z] });
  tube(M.brass, x, y, z + .061, .021, .010, 'z', 8);
}

function tactile(M, x, z) {
  box(M.lamp, x, .466, z, .29, .012, .91);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .074, .477, z, .024, .010, .84);
}

function station(M, f) {
  // The front and rear of this station remain open all the way up to the
  // barrel. Furniture is on the existing raised concourse, not a new facade.
  for (const s of [-1, 1]) {
    bench(M, s * 3.63, 4.62, .46, 0, 1.85);
    bench(M, s * 3.63, -4.78, .46, 180, 1.85);
    information(M, s * 2.02, 5.57, .46, 0, s > 0);
    planter(M, s * 5.31, 5.32, .46, .90);
  }
  bins(M, 5.28, 4.18, .46);
  information(M, 2.05, -5.43, .46, 180);
  for (const s of [-1, 1]) tactile(M, s * 2.02, 4.78);
  stationClock(M, f);
  ac(M, 1.105, 3.56, 5.89, 90);
  drain(M, -1.105, 5.98, .20, 5.23, -90);
}

function exactBounds(row) {
  const old = bounds(allParts().flatMap(p => p.positions));
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(old.min[k] - lo[k]) > .0001 || Math.abs(old.max[k] - hi[k]) > .0001)
      throw Error(`${row.short}: part outside measured source envelope on axis ${k}: ${old.min[k]} .. ${old.max[k]}`);
  }
  // Catalog dimensions are rounded to four decimals; correct only that
  // sub-millimetre difference, keeping the models centred on the same origin.
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i++) {
      const k = i % 3;
      p.positions[i] = lo[k] + (p.positions[i] - old.min[k]) * (hi[k] - lo[k]) / (old.max[k] - old.min[k]);
    }
    p.box = bounds(p.positions);
    if (p.entranceLeaf) {
      const dz = row.entrance.z - p.box.max[2];
      for (let i = 2; i < p.positions.length; i += 3) p.positions[i] += dz;
      p.box = bounds(p.positions);
    }
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 15000) throw Error(`${row.short}: ${points} points exceeds 15000`);
}

export default async function make(row) {
  const kind = +row.short.match(/inf-(\d+)/)[1];
  if (![4, 5, 6].includes(kind)) throw Error(`Unrecognised landmark ${row.short}`);
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected landmark entrance normal');
  const f = form(row, kind), { materials, M } = palette(kind);
  shell(row, f, materials, M);
  entrance(M, f);
  if (kind === 4) jewel(M, f);
  if (kind === 5) flightCenter(M, f);
  if (kind === 6) station(M, f);
  exactBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
