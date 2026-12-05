import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld309-art.mjs';

const soft = { seg: 1, res: 20 };
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

// Measured source proportions: three low loading bays, a left staff entrance,
// a 0.50 m gable on A, and a 1.10 m elliptical barrel running front-to-back on B.
export function form(row) {
  const B = row.short.includes('-b-'), bw = row.w - (B ? .30 : .15);
  const front = row.entrance.z - .28, back = -row.d / 2 + (B ? .15 : .195);
  return { B, bw, front, back, cz: (front + back) / 2, bd: front - back,
    left: -bw / 2, right: bw / 2, eave: B ? 4.23 : 3.63,
    ridge: B ? row.h : 4.13, roofBack: -row.d / 2,
    roofFront: front + (B ? .15 : .195), edge: row.d / 2,
    bays: [-.32 * bw, 0, .32 * bw] };
}

function face(material, vertices, normals) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n), normal = n.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: normals?.flat() ?? vertices.flatMap(() => normal),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function label(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function envelope(M, f) {
  const bottom = .18, t = .20;
  // Sparse wall vertices localise the soft edge shade without a surface texture.
  const wall = (...args) => box(M.wall, ...args, { res: 1 });
  // Only the original building plinth; each loading platform remains separate.
  box(M.stone, 0, .10, f.cz, f.bw + .15, .16, f.bd + .15);
  wall(0, (bottom + f.eave) / 2, f.front - t / 2, f.bw, f.eave - bottom, t);
  const rearDoor = -.34 * f.bw, rw = .84, doorTop = 1.98;
  for (const [a, b] of [[f.left, rearDoor - rw / 2], [rearDoor + rw / 2, f.right]])
    wall((a + b) / 2, (bottom + f.eave) / 2, f.back + t / 2, b - a, f.eave - bottom, t);
  wall(rearDoor, (doorTop + f.eave) / 2, f.back + t / 2, rw, f.eave - doorTop, t);
  // Real side window openings, with shallow furnished rooms behind clean glass.
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 - t / 2), low = 1.70, high = 2.60;
    wall(x, (bottom + low) / 2, f.cz, t, low - bottom, f.bd - .40);
    wall(x, (high + f.eave) / 2, f.cz, t, f.eave - high, f.bd - .40);
    let start = f.back + .20;
    for (const z of [f.cz - 1.75, f.cz + 1.75]) {
      const a = z - .82, b = z + .82;
      wall(x, (low + high) / 2, (start + a) / 2, t, high - low, a - start);
      start = b;
    }
    wall(x, (low + high) / 2, (start + f.front - .20) / 2, t, high - low, f.front - .20 - start);
    box(M.trim, s * (f.bw / 2 + .012), .33, f.cz, .024, .12, f.bd);
  }
  box(M.trim, 0, .33, f.back - .012, f.bw, .12, .024);
}

function roof(M, f, row) {
  const hx = row.w / 2, a = f.roofBack, b = f.roofFront;
  if (f.B) {
    const points = Array.from({ length: 17 }, (_, i) => {
      const angle = Math.PI * i / 16;
      return [-hx * Math.cos(angle), f.eave + 1.10 * Math.sin(angle)];
    });
    const norm = ([x, y]) => {
      const n = [x / (hx * hx), (y - f.eave) / (1.1 * 1.1), 0], length = Math.hypot(...n);
      return n.map(v => v / length);
    };
    // One connected shell avoids false shade bands from neighbouring strip boxes.
    const shell = { material: M.roof, positions: [], normals: [], uvs: [], indices: [],
      box: { min: [-hx, f.eave, a], max: [hx, row.h, b] } };
    for (const point of points) for (const z of [b, a]) {
      shell.positions.push(point[0], point[1], z);
      shell.normals.push(...norm(point));
      shell.uvs.push(point[0], z);
    }
    for (let i = 0; i < 16; i++) {
      const k = 2 * i;
      shell.indices.push(k, k + 2, k + 3, k, k + 3, k + 1);
    }
    allParts().push(shell);
    for (let i = 0; i < 16; i++) {
      const p = points[i], q = points[i + 1];
      for (const z of [a, b]) {
        const verts = [[p[0], f.eave, z], [q[0], f.eave, z], [q[0], q[1] - .065, z], [p[0], p[1] - .065, z]];
        // End wedges meet the wall and stop beneath the curved metal fascia.
        if (i > 0 && i < 15) face(M.wall, z === b ? verts : verts.reverse());
        const edge = [[p[0], p[1] - .07, z], [q[0], q[1] - .07, z], [q[0], q[1], z], [p[0], p[1], z]];
        face(M.roof, z === b ? edge : edge.reverse());
      }
    }
    // Fill the two small end wedges without changing the source arch profile.
    for (const z of [a, b]) for (const side of [0, 15]) {
      const p = points[side], q = points[side + 1];
      const verts = side === 0
        ? [[p[0], f.eave - .07, z], [q[0], f.eave - .07, z], [q[0], q[1] - .07, z]]
        : [[p[0], f.eave - .07, z], [q[0], f.eave - .07, z], [p[0], p[1] - .07, z]];
      face(M.wall, z === b ? verts : verts.reverse());
    }
    for (const s of [-1, 1]) box(M.roof, s * (hx - .025), f.eave - .05, (a + b) / 2, .05, .10, b - a);
  } else {
    const z = (a + b) / 2, aa = a + .045, bb = b - .045;
    face(M.roof, [[-hx, f.eave, bb], [hx, f.eave, bb], [hx, f.ridge, z], [-hx, f.ridge, z]]);
    face(M.roof, [[hx, f.eave, aa], [-hx, f.eave, aa], [-hx, f.ridge, z], [hx, f.ridge, z]]);
    for (const s of [-1, 1]) {
      const x = s * f.bw / 2;
      const verts = [[x, f.eave - .06, aa], [x, f.eave - .06, bb], [x, f.ridge - .025, z]];
      face(M.wall, s < 0 ? verts : verts.reverse());
      box(M.roof, 0, f.eave - .055, s < 0 ? a + .045 : b - .045, row.w, .11, .09);
    }
    box(M.roof, 0, f.ridge + .025, z, row.w, .05, .09);
  }
  // Source's two low, wide vent boxes. On B the curb follows the barrel shoulder
  // so the units remain visible rather than being buried in the source roof.
  for (const s of [-1, 1]) {
    const x = s * (f.B ? hx * .85 : 3.61), z = f.cz - 1.155;
    const base = f.B ? f.eave + 1.10 * Math.sqrt(1 - .85 ** 2) : 3.96;
    const height = f.B ? .29 : row.h - base;
    box(M.trim, x, base + height / 2, z, .90, height, .585);
    box(M.trim, x, base + height - .018, z, .94, .036, .625);
    for (let i = 0; i < 3; i++) box(M.dark, x, base + .08 + i * .065, z + .302, .72, .025, .018);
  }
}

function windows(M, f) {
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) {
    const z = f.cz + (i ? 1.75 : -1.75);
    local(s * f.bw / 2, 0, z, s * 90, () => {
      const w = 1.64, y = 2.15, h = .90, t = .055;
      box(M.interior, 0, y, -.28, w, h, .025);
      box(M.wood, 0, 1.83, -.12, w - .13, .045, .25, { uv: .8 });
      if (i) {
        box(M.dark, -.29, 2.08, -.10, .43, .30, .045);
        box(M.screen, -.29, 2.09, -.071, .36, .23, .014);
        box(M.dark, -.29, 1.875, -.10, .045, .11, .06);
        for (let k = 0; k < 3; k++) {
          box(k % 2 ? M.clay : M.accent, .18 + k * .13, 2.0, -.10, .10, .29, .09);
          box(M.paper, .18 + k * .13, 2.06, -.048, .06, .035, .012);
        }
      } else {
        for (let k = 0; k < 3; k++) {
          box(k % 2 ? M.clay : M.sage, -.42 + k * .41, 2.0, -.12, .29, .28, .18);
          box(M.paper, -.42 + k * .41, 2.03, -.021, .17, .07, .012);
        }
        box(M.trim, 0, 2.35, -.12, w - .16, .035, .22);
      }
      // No reflection noise or coplanar frames: one clean pane in front of the display.
      decal(M.glass, 0, y, .015, w - .11, h - .11, '+z');
      for (const a of [-1, 1]) {
        box(M.trim, a * (w / 2 - t / 2), y, .025, t, h, .045);
        box(M.trim, 0, y + a * (h / 2 - t / 2), .025, w - .11, t, .045);
      }
      box(M.trim, 0, y, .042, .035, h - .11, .025);
      box(M.trim, 0, 1.67, 0, w + .055, .06, .12);
    });
  }
}

function door(M, f, x, plane, rear = false) {
  local(x, 0, plane, rear ? 180 : 0, () => {
    const w = rear ? .72 : .65, h = rear ? 1.75 : 1.60, y = .18 + h / 2;
    const wallDistance = rear ? .075 : plane - f.front;
    box(M.door, 0, y, -.025, w, h, .05);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 + .04), y + .035, -wallDistance / 2, .08, h + .07, wallDistance);
      box(M.gold, s * w * .27, y + .16, .012, .018, h - .34, .018);
    }
    box(M.trim, 0, .18 + h + .055, -wallDistance / 2, w + .16, .11, wallDistance);
    box(M.doorGlass, 0, y + .28, .011, w - .22, .47, .015);
    box(M.gold, w * .29, y - .03, .055, .025, .22, .028);
    for (const yy of [y - .12, y + .06]) box(M.gold, w * .29, yy, .028, .025, .025, .056);
    for (const yy of [.04, .12]) box(yy < .1 ? M.stone : M.trim, 0, yy, .02, w + .16, .08, rear ? .18 : .32);
    label(M.labels, [rear ? 128 : 0, 96, 128, 32], 0, .18 + h + .19, -.04, rear ? .78 : .70, .175);
    const lightX = rear ? .56 : -.50;
    box(M.dark, lightX, 1.73, -wallDistance / 2, .12, .18, wallDistance);
    box(M.lamp, lightX, 1.73, .010, .085, .12, .018);
    box(M.dark, lightX, 1.84, -.025, .17, .035, .11);
    if (!rear) {
      box(M.accent, 0, 2.13, -.055, .95, .085, .47);
      for (const s of [-1, 1]) box(M.dark, s * .32, 2.035, -.145, .035, .13, .14);
      box(M.accent, .20, 2.39, -wallDistance + .034, .58, .20, .068);
      label(M.labels, [f.B ? 128 : 0, 64, 128, 32], .20, 2.39, -wallDistance + .072, .54, .15);
    }
  });
}

function loadingBays(M, f) {
  for (let i = 0; i < 3; i++) {
    const x = f.bays[i], z = f.front;
    box(M.bay, x, 1.45, z + .075, 1.40, 1.80, .13);
    for (const s of [-1, 1]) box(M.trim, x + s * .735, 1.45, z + .08, .07, 1.91, .16);
    box(M.trim, x, 2.405, z + .08, 1.54, .10, .16);
    for (let j = 0; j < 5; j++) box(M.trim, x, .7175 + j * .3625, z + .151, 1.30, .035, .025);
    box(M.dark, x, .60, z + .165, 1.37, .07, .04);
    // Keep each source 18 cm dock slab and support it on small grounded piers.
    box(M.stone, x, .54, f.edge - .45, 1.65, .18, .90);
    for (const s of [-1, 1]) {
      box(M.stone, x + s * .56, .225, f.edge - .36, .17, .45, .23);
      box(M.dark, x + s * .68, .59, f.edge - .018, .11, .12, .035);
    }
    box(M.safety, x, .628, f.edge - .042, 1.37, .016, .075);
    for (let j = 0; j < 5; j++) box(M.dark, x - .56 + j * .28, .639, f.edge - .042, .12, .006, .075);
    box(M.accent, x, 2.66, z + .04, .35, .35, .08);
    label(M.labels, [i * 64, 0, 64, 64], x, 2.66, z + .086, .31, .31);
    box(M.accent, x, 2.49, z + .175, 1.66, .07, .35);
    box(M.lamp, x, 2.435, z + .23, .40, .025, .12);
  }
  // Original central wicket remains a separate dark green door within the middle bay.
  const z = f.front + .205;
  box(M.door, 0, 1.31, z, .66, 1.36, .055);
  for (const s of [-1, 1]) box(M.trim, s * .35, 1.31, z + .016, .04, 1.44, .065);
  box(M.trim, 0, 2.03, z + .016, .74, .06, .065);
  for (const s of [-1, 1]) box(M.gold, s * .19, 1.32, z + .035, .018, 1.11, .018);
  box(M.gold, .23, 1.29, z + .063, .025, .19, .025);
}

function signage(M, f) {
  const y = f.B ? 3.48 : 3.19;
  box(M.accent, 0, y, f.front + .047, 5.12, .64, .094);
  label(M.names, [0, f.B ? 64 : 0, 512, 64], 0, y, f.front + .101, 5.02, .60, '+z', 512, 128);
  for (const s of [-1, 1]) {
    box(M.dark, s * 1.80, y + .36, f.front + .055, .035, .08, .11);
    box(M.lamp, s * 1.80, y + .34, f.front + .118, .20, .025, .05);
  }
}

function services(M, f) {
  // Drainpipes and clips sit against the front corners, within the original eaves.
  for (const s of [-1, 1]) {
    const x = s * (f.bw / 2 - .12), z = f.front + .075;
    cylinder(M.pipe, x, (f.eave + .12) / 2, z, .037, f.eave - .12, { seg: 8, res: 20 });
    for (const yy of [.49, 1.80, f.eave - .30]) box(M.dark, x, yy, z - .018, .10, .035, .11);
    box(M.pipe, x, f.eave - .025, (z + f.roofFront) / 2, .074, .074, f.roofFront - z);
    box(M.pipe, x, .135, z + .06, .074, .074, .12);
  }
  // Compact wall-mounted AC, bracketed above the resting bench.
  const x = f.bw * .165, z = f.front;
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .29, 1.80, z + .15, .04, .04, .30);
    box(M.dark, x + s * .29, 1.86, z + .025, .04, .16, .05);
  }
  roundedBox(M.trim, x, 2.025, z + .17, .84, .43, .30, .025, soft);
  cylinder(M.dark, x - .15, 2.025, z + .329, .155, .022, { axis: 'z', seg: 12, res: 20 });
  for (let i = 0; i < 5; i++) box(M.trim, x - .15, 1.915 + i * .055, z + .347, .27, .016, .016);
  for (let i = 0; i < 4; i++) box(M.dark, x + .23, 1.935 + i * .06, z + .327, .16, .019, .014);
  const y = f.B ? 3.15 : 2.88;
  local(f.right, 0, f.cz, 90, () => {
    box(M.accent, 0, y, .024, 2.24, .30, .048);
    label(M.labels, [0, 224, 256, 32], 0, y, .052, 2.16, .23);
  });
}

function rearServices(M, f) {
  local(f.bw * .22, 0, f.back, 180, () => {
    box(M.trim, 0, 1.06, .05, .62, .78, .10);
    box(M.steel, 0, 1.06, .107, .51, .65, .014);
    box(M.gold, .18, 1.06, .127, .025, .15, .020);
    for (const s of [-1, 1]) box(M.dark, -.25, 1.06 + s * .22, .120, .035, .06, .015);
    cylinder(M.pipe, -.24, 1.86, .052, .025, .84, { seg: 8, res: 20 });
    box(M.pipe, -.10, 2.28, .052, .33, .05, .05);
    box(M.dark, .02, 2.28, .026, .15, .12, .052);
  });
  local(-f.bw * .04, 0, f.back, 180, () => {
    box(M.accent, 0, 1.96, .035, 1.35, .45, .07);
    label(M.labels, [0, 128, 256, 64], 0, 1.96, .076, 1.27, .36);
    box(M.trim, 0, 2.86, .0275, .82, .38, .055);
    box(M.dark, 0, 2.86, .058, .71, .28, .014);
    for (let i = 0; i < 4; i++) box(M.pipe, 0, 2.755 + i * .07, .072, .68, .023, .018);
  });
}

function bench(M, x, z) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * .43, .1975, z, .055, .395, .29);
    box(M.dark, x + s * .43, .57, z - .14, .045, .40, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .42, z - .105 + i * .10, 1.17, .055, .085, { uv: .8 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .62 + i * .115, z - .14, 1.17, .085, .035, { uv: .8 });
}

function luggage(M, x, y, z, mat, width = .32, height = .41) {
  roundedBox(mat, x, y + height / 2 + .04, z, width, height, .22, .035, soft);
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .32, y + .027, z, .055, .055, .14);
    box(M.gold, x + s * width * .25, y + height / 2 + .04, z + .116, .018, height - .06, .015);
  }
  for (const s of [-1, 1]) box(M.dark, x + s * .065, y + height + .065, z, .02, .08, .025);
  box(M.dark, x, y + height + .10, z, .15, .025, .03);
  box(M.paper, x + .04, y + height * .65, z + .126, .10, .07, .014);
}

function cart(M, f) {
  const x = -f.bw * .16, z = f.front + .55, length = f.B ? .94 : .79;
  for (const s of [-1, 1]) for (const a of [-1, 1]) {
    cylinder(M.dark, x + s * (length / 2 - .10), .095, z + a * .20, .095, .055, { axis: 'z', seg: 8, res: 20 });
    box(M.steel, x + s * (length / 2 - .10), .17, z + a * .18, .035, .14, .035);
  }
  box(M.steel, x, .245, z, length, .065, .49);
  for (const s of [-1, 1]) {
    box(M.accent, x + s * (length / 2 - .04), .47, z - .21, .04, .41, .04);
    box(M.accent, x + s * (length / 2 - .04), .47, z + .21, .04, .41, .04);
    box(M.accent, x, .65, z + s * .21, length, .04, .04);
  }
  box(M.accent, x, .68, z - .21, length, .045, .045);
  luggage(M, x - .20, .28, z + .02, f.B ? M.clay : M.sage, .32, .40);
  luggage(M, x + .18, .28, z + .02, f.B ? M.lilac : M.clay, .29, f.B ? .50 : .35);
}

function plant(M, x, z) {
  cylinder(M.clay, x, .135, z, .15, .27, { seg: 8, res: 20 });
  cylinder(M.gold, x, .27, z, .16, .035, { seg: 8, res: 20 });
  box(M.leaf, x, .41, z, .025, .29, .025);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    roundedBox(i % 2 ? M.sage : M.leaf, x + Math.cos(a) * .06, .47 + i % 2 * .10,
      z + Math.sin(a) * .05, .23, .19, .18, .04, soft);
  }
}

function street(M, f) {
  bench(M, f.bw * .165, f.front + .52);
  cart(M, f);
  const x = f.right - .50, z = f.front + .48;
  roundedBox(M.accent, x, .31, z, .36, .62, .34, .025, soft);
  box(M.dark, x, .57, z + .177, .24, .055, .015);
  box(M.trim, x, .64, z, .39, .045, .37);
  label(M.labels, [0, 192, 128, 32], x, .37, z + .178, .29, .095);
  plant(M, f.right - .13, f.front + .71);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, options) => { M[name] = materials.length; materials.push({ name: `bld309-${name}`, ...options }); };
  add('wall', { color: f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1] });
  add('trim', { color: rgba(P.cream) });
  add('interior', { color: rgba(P.ivory) });
  add('roof', { color: [.1221, .1779, .2016, 1] });
  add('bay', { color: f.B ? [.105, .18, .23, 1] : [.1221, .1779, .2016, 1] });
  add('stone', { color: [.578, .521, .413, 1] });
  add('accent', { color: f.B ? [.065, .19, .29, 1] : [.07, .275, .22, 1] });
  add('door', { color: [.075, .235, .18, 1] });
  add('doorGlass', { color: [.10, .26, .25, 1] });
  add('glass', { color: [.23, .43, .43, .56], alpha: 'blend' });
  add('screen', { color: rgba(P.sky, .68) });
  add('gold', { color: rgba(P.brass, .72) });
  add('steel', { color: rgba(P.steel, .50) });
  add('pipe', { color: rgba(P.warmGrey, .68) });
  add('dark', { color: [.085, .11, .12, 1] });
  add('lamp', { color: rgba(P.butter) });
  add('paper', { color: rgba(P.ivory) });
  add('safety', { color: rgba(P.butter, .84) });
  add('clay', { color: rgba(P.clay, .80) });
  add('sage', { color: rgba(P.sage, .72) });
  add('lilac', { color: rgba(P.lilac, .72) });
  add('leaf', { color: [.12, .33, .17, 1] });
  add('names', { texture: 0 });
  add('labels', { texture: 1 });
  add('wood', { texture: 2 });
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected baggage-building entrance');
  envelope(M, f);
  roof(M, f, row);
  windows(M, f);
  loadingBays(M, f);
  door(M, f, row.entrance.x, row.entrance.z);
  door(M, f, -.34 * f.bw, f.back - .04, true);
  signage(M, f);
  services(M, f);
  rearServices(M, f);
  street(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
