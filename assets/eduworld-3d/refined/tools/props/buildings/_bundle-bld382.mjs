import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const soft = { seg: 1, res: 12 };
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function form(row) {
  const B = row.short.includes('-b-'), exercise = row.short.includes('-05-');
  const cx = B ? -.06 : -.0225, cz = B ? -.7525 : -.6375;
  const bw = row.w - (B ? .27 : .345), bd = row.d - (B ? 1.895 : 1.575);
  const px = row.entrance.x, pw = bw * (B ? .60 : .45), pd = B ? 1.5 : .95;
  const front = cz + bd / 2, pz = front + .3, pf = pz + pd / 2;
  // Keep the characteristic barrel on A and the shallow straight gable on B.
  // The main roof's rear eave aligns with the centered catalog footprint.
  const roofBack = -row.d / 2, roofFront = front + .15;
  const rz = (roofBack + roofFront) / 2, rd = roofFront - roofBack;
  return { B, exercise, cx, cz, bw, bd, px, pw, pd, pz, pf, front, back: cz - bd / 2,
    left: cx - bw / 2, right: cx + bw / 2, eave: B ? 3.98 : 3.53,
    roofZ: rz, roofD: rd, roofBack, roofFront, doorZ: row.entrance.z };
}

function face(mat, verts) {
  const a = verts[1].map((v, k) => v - verts[0][k]), b = verts[2].map((v, k) => v - verts[0][k]);
  let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
  const indices = [];
  for (let i = 1; i < verts.length - 1; i++) indices.push(0, i, i + 1);
  const P = verts.flat();
  const part = { material: mat, positions: P, normals: verts.flatMap(() => n),
    uvs: verts.flatMap(v => [v[0], v[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...verts.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...verts.map(v => v[k]))) } };
  allParts().push(part); return part;
}

function local(x, y, z, angle, build) {
  const start = allParts().length;
  build();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlasLabel(mat, rect, x, y, z, w, h, facing = '+z', tw = 512, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function roof(M, f, row) {
  const left = -row.w / 2, right = row.w / 2;
  if (!f.B) {
    const rx = row.w / 2, rise = row.h - f.eave, arc = Array.from({ length: 25 }, (_, i) => {
      const a = Math.PI * i / 24;
      return [rx * -Math.cos(a), f.eave + rise * Math.sin(a)];
    });
    // Faceted panels retain the source's broad, clean curved barrel surface.
    for (let i = 0; i < arc.length - 1; i++) {
      const a = arc[i], b = arc[i + 1];
      face(M.slate, [[a[0], a[1], f.roofBack], [a[0], a[1], f.roofFront],
        [b[0], b[1], f.roofFront], [b[0], b[1], f.roofBack]]);
    }
    for (const z of [f.roofBack, f.roofFront]) {
      const outline = [[left, f.eave, z], [right, f.eave, z], ...arc.slice().reverse().slice(1, -1).map(p => [p[0], p[1], z])];
      face(M.wall, z > 0 ? outline.reverse() : outline);
    }
    for (const x of [left + .025, right - .025]) box(M.slate, x, f.eave - .035, f.roofZ, .05, .07, f.roofD);
    // Low exhaust cowl, seated on the back half of the vault.
    const vx = .32 * row.w, surface = f.eave + rise * Math.sqrt(1 - (vx / rx) ** 2), vz = f.roofZ - .75;
    cylinder(M.steel, vx, surface + .055, vz, .09, .16, { seg: 8, res: 12 });
    cylinder(M.slate, vx, surface + .14, vz, .14, .035, { seg: 8, res: 12 });
  } else {
    const peak = row.h - .07 * Math.sqrt(3) / 2, z0 = f.roofBack, z1 = f.roofFront, rz = (z0 + z1) / 2;
    // Two broad planes form the shallow gable; its ridge stays straight and low.
    face(M.slate, [[left, f.eave, z1], [right, f.eave, z1], [right, peak, rz], [left, peak, rz]]);
    face(M.slate, [[right, f.eave, z0], [left, f.eave, z0], [left, peak, rz], [right, peak, rz]]);
    for (const x of [left, right]) {
      const sign = x < 0 ? -1 : 1;
      const gable = [[x, f.eave, z0], [x, f.eave, z1], [x, peak, rz]];
      face(M.wall, sign < 0 ? gable.reverse() : gable);
    }
    for (const z of [z0, z1]) box(M.slate, 0, f.eave - .05, z, row.w, .10, .09);
    const cy = row.h - .04;
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, b = (i + 1) * Math.PI / 3, r = .04;
      face(M.slate, [[left, cy + r * Math.sin(a), rz + r * Math.cos(a)],
        [right, cy + r * Math.sin(a), rz + r * Math.cos(a)],
        [right, cy + r * Math.sin(b), rz + r * Math.cos(b)],
        [left, cy + r * Math.sin(b), rz + r * Math.cos(b)]]);
    }
    // Original B roof's pale panel remains a thin slab, fitted to the rear slope.
    const hx = f.cx - .28 * f.bw, hz = rz - .9;
    const half = (z1 - z0) / 2, slope = (peak - f.eave) / half;
    const yAt = z => f.eave + (peak - f.eave) * (1 - Math.abs(z - rz) / half);
    const hy = yAt(hz) + .07, hatch = box(M.hatch, hx, hy, hz, .82, .12, .54);
    transform(hatch, { rotX: Math.atan(slope) * 180 / Math.PI, about: [hx, hy, hz] });
    for (let i = -1; i <= 1; i++) box(M.steel, hx + i * .2, hy + .08, hz + .25, .11, .025, .018);
  }
}

function shell(M, f, row) {
  box(M.stone, f.cx, .09, f.cz, f.bw + .15, .18, f.bd + .15);
  box(M.wall, f.cx, (f.eave + .18) / 2, f.cz, f.bw, f.eave - .18, f.bd);
  roof(M, f, row);
  // A compact projecting entrance block, with its own flat roof, parapet and full-depth canopy.
  box(M.stone, f.px, .09, f.pz, f.pw + .15, .18, f.pd + .15);
  box(M.wall, f.px, 1.22, f.pz, f.pw, 2.08, f.pd);
  box(M.slate, f.px, 2.33, f.pz, f.pw + .38, .14, f.pd + .38);
  for (const s of [-1, 1]) {
    box(M.trim, f.px + s * (f.pw / 2 + .19), 2.40, f.pz, .10, .26, f.pd + .38);
    box(M.trim, f.px, 2.40, f.pz + s * (f.pd / 2 + .19), f.pw + .38, .26, .10);
  }
  box(M.canopy, f.px, 2.09, f.pf + .30, f.pw + .24, .14, .70);
  box(M.canopy, f.px, 2.012, f.pf + .645, f.pw + .24, .025, .035);
  // Two discreet downlights are attached to the canopy underside.
  for (const dx of [-.32, .32]) {
    box(M.dark, f.px + dx * f.pw, 2.007, f.pf + .18, .27, .045, .11);
    box(M.lamp, f.px + dx * f.pw, 1.975, f.pf + .18, .22, .018, .075);
  }
  // A standing Korean sign panel above the canopy, not flush to the wall.
  const signColor = f.B ? M.blue : M.green;
  box(signColor, f.px, 2.70, f.pf + .09, 2.18, .74, .11);
  const titleIndex = (f.B ? 2 : 0) + (f.exercise ? 1 : 0);
  atlasLabel(M.sign, [(titleIndex % 2) * 256, Math.floor(titleIndex / 2) * 128, 256, 128],
    f.px, 2.70, f.pf + .151, 2.08, .66, '+z');
  for (const s of [-1, 1]) box(M.trim, f.px + s * 1.15, 2.43, f.pf + .09, .04, .34, .05);
  // Cream eave fascia and corner boards keep wall/roof transitions deliberate.
  for (const s of [-1, 1]) box(M.trim, f.cx + s * (f.bw / 2 - .045), (f.eave + .19) / 2, f.front + .008, .09, f.eave - .19, .04);
}

function door(M, f, row) {
  const x = row.entrance.x, z = row.entrance.z, depth = z - f.pf;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1 || Math.abs(depth - .20) > .00002) throw Error('Unexpected L14 entrance marker');
  // Opaque, dark return jambs bridge the foyer front to the exact entrance marker.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .405, .93, f.pf + depth / 2, .07, 1.50, depth);
    box(M.trim, x + s * .405, .93, z - .025, .075, 1.50, .08);
  }
  box(M.trim, x, 1.665, f.pf + depth / 2, .88, .07, depth + .04);
  box(M.door, x, .88, z - .03, .72, 1.40, .06);
  for (const dx of [-.216, 0, .216]) box(M.brass, x + dx, .88, z + .012, .018, 1.18, .018);
  box(M.brass, x + .25, .91, z + .055, .028, .23, .026);
  for (const yy of [.81, 1.01]) box(M.brass, x + .25, yy, z + .03, .028, .025, .05);
  box(M.stone, x, .04, z + .015, .98, .08, .30);
  box(M.trim, x, .115, z - .005, .88, .07, .23);
  box(M.dark, x, .184, z - .018, .66, .008, .12);
  atlasLabel(M.labels, [0, 0, 128, 64], x, 1.34, z + .026, .46, .10, '+z', 256, 256);
  // Door lantern and a wall-mounted notice card.
  box(M.dark, x + .56, 1.70, f.pf + .025, .15, .24, .07);
  box(M.lamp, x + .56, 1.70, f.pf + .068, .10, .16, .018);
  box(M.accent, x - .60, 1.82, f.pf + .03, .44, .18, .045);
  atlasLabel(M.labels, [128, 0, 128, 64], x - .60, 1.82, f.pf + .056, .40, .13, '+z', 256, 256);
}

function window(M, x, y, z, w, h, angle = 0, display = 0) {
  local(x, y, z, angle, () => {
    // Flat jade glazing in the source's opaque colour; the trim is a few cm forward.
    box(M.glass, 0, 0, .035, w - .12, h - .12, .025);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .03), 0, .065, .06, h, .07);
      box(M.trim, 0, s * (h / 2 - .03), .065, w - .12, .06, .07);
    }
    // Simple pool-side silhouettes are tucked behind the glazing, not painted on it.
    box(M.wood, 0, -h * .38, -.012, w - .20, .035, .035);
    if (display === 1) {
      box(M.pool, -.20 * w, -.08, .002, .28, .33, .04);
      box(M.trim, -.20 * w, .12, .026, .34, .035, .018);
      for (let i = 0; i < 3; i++) box(i % 2 ? M.lamp : M.blue, .18 * w + i * .07, -.13, .008, .07, .23, .06);
    } else if (display === 2) {
      box(M.dark, -.18 * w, -.04, .002, .34, .22, .03);
      box(M.lamp, -.18 * w, -.02, .024, .25, .13, .012);
      box(M.wood, .22 * w, -.12, -.005, .32, .28, .06);
      box(M.accent, .22 * w, .06, .03, .26, .04, .018);
    } else {
      for (const s of [-1, 1]) box(M.curtain, s * (w / 2 - .13), .01, -.005, .075, h - .20, .014);
    }
    box(M.trim, 0, 0, .102, .035, h - .12, .022);
    box(M.trim, 0, -.035, .102, w - .12, .035, .022);
    box(M.trim, 0, -h / 2 - .015, .065, w + .08, .075, .12);
  });
}

function mainWindows(M, f) {
  // Five clean framed bays on the visible long elevations, matching the originals' rhythm.
  const count = 4, spacing = f.bd / (count + 1), ww = f.B ? 1.18 : 1.05;
  for (const side of [-1, 1]) for (let i = 1; i <= count; i++) {
    const z = f.cz - f.bd / 2 + i * spacing;
    window(M, side > 0 ? f.right : f.left, 2.22, z, ww, .98, side > 0 ? 90 : -90, i === 2 ? 2 : i === 3 ? 1 : 0);
  }
  // The foyer's two broad sidelights flank the exact entrance.
  for (const s of [-1, 1]) window(M, f.px + s * 1.23, 1.20, f.pf + .015, .92, 1.20, 0, s < 0 ? 1 : 2);
}

function lifeRing(M, x, y, z) {
  const r = .25, inner = .15;
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8, b = (i + 1) * Math.PI / 8, mat = i % 4 < 2 ? M.safety : M.trim;
    const at = (rad, t) => [x + rad * Math.cos(t), y + rad * Math.sin(t), z];
    face(mat, [at(r, a), at(r, b), at(inner, b), at(inner, a)]);
  }
  box(M.dark, x, y + .06, z - .015, .07, .36, .035);
}

function badge(M, f) {
  const x = f.cx + .34 * f.bw, z = f.front + .045, y = 2.72;
  cylinder(M.trim, x, y, z, .36, .06, { axis: 'z', seg: 16, res: 12 });
  if (f.exercise) {
    cylinder(M.blue, x, y + .08, z + .038, .22, .018, { axis: 'z', seg: 12, res: 12 });
    for (let i = -2; i <= 2; i++) box(M.lamp, x + i * .07, y - .17 + Math.abs(i) * .012, z + .055, .05, .025, .02);
  } else lifeRing(M, x, y, z + .055);
  box(M.accent, x, 2.14, z, .86, .16, .06);
  atlasLabel(M.labels, [0, 64, 128, 64], x, 2.14, z + .034, .80, .13, '+z', 256, 256);
}

function plant(M, x, z, s = 1) {
  cylinder(M.pot, x, .15 * s, z, .16 * s, .30 * s, { seg: 8, res: 12 });
  cylinder(M.trim, x, .30 * s, z, .17 * s, .04 * s, { seg: 8, res: 12 });
  cylinder(M.dark, x, .322 * s, z, .13 * s, .012 * s, { seg: 8, res: 12 });
  for (let i = 0; i < 4; i++) {
    const a = i * 2.4, xx = x + Math.cos(a) * .07 * s, zz = z + Math.sin(a) * .07 * s;
    box(M.leaf, xx, .45 * s, zz, .02, .28 * s, .02);
    roundedBox(i % 2 ? M.leaf : M.leafLight, xx, (.53 + i % 2 * .09) * s, zz, .18 * s, .20 * s, .11 * s, .025, soft);
  }
}

function bench(M, x, z, w = 1.2) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .34, .20, z, .05, .40, .30);
    box(M.dark, x + s * w * .34, .51, z - .12, .035, .40, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .09 + i * .09, w, .05, .07);
  for (let i = 0; i < 2; i++) box(M.wood, x, .57 + i * .10, z - .12, w, .07, .03);
}

function street(M, f, row) {
  const rightOpen = Math.min(row.w / 2 - .48, Math.max(f.px + f.pw / 2 + .8, 3.55));
  const front = row.d / 2;
  // Narrow waiting bench and planters fit the original's small apron, with no added plaza slab.
  bench(M, clamp(rightOpen, 3.35, row.w / 2 - .75), front - .49, f.B ? 1.2 : 1.0);
  plant(M, Math.min(row.w / 2 - .38, rightOpen + .92), front - .46, .82);
  const leftPotX = Math.max(-row.w / 2 + .40, f.px - f.pw / 2 - .60);
  plant(M, leftPotX, front - .48, .72);
  // Low information / number plate mounted on a short post beside the approach.
  const px = clamp(f.px - f.pw / 2 - .72, -row.w / 2 + .42, row.w / 2 - .42);
  const pz = front - .62;
  box(M.dark, px, .55, pz, .065, 1.10, .065);
  box(M.accent, px, 1.18, pz, .72, .78, .08);
  atlasLabel(M.labels, [128, 128, 128, 64], px, 1.25, pz + .045, .64, .64, '+z', 256, 256);
  box(M.trim, px, .72, pz + .047, .65, .03, .012);
  atlasLabel(M.labels, [0, 192, 128, 64], px, .62, pz + .052, .60, .12, '+z', 256, 256);
  // A slim bicycle hoop rack beside the waiting area.
  const rx = clamp(rightOpen - .95, -row.w / 2 + .5, row.w / 2 - .5), rz = front - .72;
  for (const dx of [-.22, .22]) {
    for (const s of [-1, 1]) cylinder(M.steel, rx + dx, .26, rz + s * .13, .025, .52, { seg: 6, res: 12 });
    cylinder(M.steel, rx + dx, .52, rz, .025, .26, { axis: 'z', seg: 6, res: 12 });
  }
  badge(M, f);
  if (f.B) {
    // Larger variant gets a clearly visible towel / kickboard trolley near the entrance.
    const x = clamp(f.px + f.pw / 2 + .58, -row.w / 2 + .38, row.w / 2 - .38), z = front - .62;
    for (const s of [-1, 1]) {
      box(M.steel, x + s * .22, .42, z, .035, .78, .035);
      cylinder(M.dark, x + s * .22, .08, z + .15, .065, .05, { axis: 'x', seg: 8, res: 12 });
    }
    box(M.steel, x, .19, z, .48, .045, .35);
    for (let i = 0; i < 3; i++) box(i % 2 ? M.blue : M.lamp, x + (i - 1) * .13, .41, z, .11, .36, .25);
    box(M.steel, x, .63, z, .52, .035, .37);
  }
}

function sideDetails(M, f) {
  // Rain downpipes, clips, one wall AC unit, and a compact outdoor shower/towel rack.
  for (const side of [-1, 1]) {
    const x = side > 0 ? f.right + .045 : f.left - .045;
    for (const z of [f.back + .22, f.front - .18]) {
      cylinder(M.pipe, x, f.eave / 2, z, .035, f.eave, { seg: 8, res: 12 });
      for (const y of [.55, 1.65, 2.75]) box(M.steel, x, y, z, .085, .035, .08);
      box(M.pipe, x + side * .035, .12, z + .06, .11, .06, .16);
    }
  }
  const x = f.right - .10, z = f.cz + .15;
  box(M.dark, x + .06, 1.89, z, .10, .70, .95);
  roundedBox(M.trim, x + .13, 1.90, z, .24, .62, .86, .025, soft);
  for (let i = 0; i < 5; i++) box(M.steel, x + .26, 1.68 + i * .105, z, .025, .035, .68);
  box(M.pipe, x + .12, 1.52, z, .04, .08, .10);
  // Shower and towel bar fixed to the left elevation.
  local(f.left + .18, 0, f.cz + .55, -90, () => {
    box(M.steel, 0, 1.24, .04, .06, 1.55, .06);
    box(M.steel, 0, 2.03, .13, .06, .06, .24);
    cylinder(M.steel, 0, 2.05, .20, .07, .06, { seg: 8, res: 12 });
    box(M.blue, 0, .99, .06, .22, .46, .035);
    box(M.lamp, 0, 1.00, .08, .14, .31, .012);
    box(M.steel, 0, 1.66, .06, .06, .06, .24);
    for (let i = 0; i < 3; i++) box([M.blue, M.lamp, M.accent][i], (i - 1) * .14, 1.49, .06, .11, .30, .055);
  });
}

function rearDetails(M, f) {
  // Closed, unbroken rear wall with a modest attached outdoor condenser and drain line.
  const z = f.back - .055, x = f.cx + .22 * f.bw, y = 2.18;
  for (const s of [-1, 1]) box(M.steel, x + s * .39, y - .29, z, .055, .045, .13);
  roundedBox(M.trim, x, y, z, .88, .50, .15, .02, soft);
  box(M.dark, x, y, z - .082, .64, .30, .014);
  cylinder(M.steel, x - .19, y, z - .10, .13, .025, { axis: 'z', seg: 12, res: 12 });
  for (let i = -2; i <= 2; i++) box(M.steel, x - .19, y + i * .045, z - .117, .22, .012, .008);
  for (let i = 0; i < 4; i++) box(M.pipe, x + .20, y - .12 + i * .07, z - .10, .16, .016, .01);
  const dx = f.cx - .35 * f.bw;
  cylinder(M.pipe, dx, f.eave / 2, z, .03, f.eave, { seg: 8, res: 12 });
  box(M.trim, dx, 1.14, z - .015, .92, 1.96, .055);
  box(M.door, dx, 1.12, z - .05, .78, 1.78, .05);
  box(M.glass, dx, 1.49, z - .082, .48, .36, .012);
  for (const s of [-1, 1]) box(M.brass, dx + s * .16, .98, z - .085, .018, .22, .016);
  box(M.brass, dx + .26, 1.00, z - .09, .025, .16, .02);
  box(M.stone, dx, .045, z - .02, .98, .09, .22);
}

function exactBounds(row) {
  const ps = allParts().filter(p => !p.decal), lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...ps.map(p => p.box.min[k])), max = Math.max(...ps.map(p => p.box.max[k]));
    if (Math.abs(min - lo[k]) > .00001 || Math.abs(max - hi[k]) > .00001) {
      const bad = ps.filter(p => p.box.min[k] < lo[k] - .00001 || p.box.max[k] > hi[k] + .00001).map(p => [p.material, p.box.min[k], p.box.max[k]]);
      throw Error(`L14-382 bounds ${k}: ${min}..${max}, expected ${lo[k]}..${hi[k]} (${JSON.stringify(bad.slice(0, 12))})`);
    }
  }
}

async function bundleTextures() {
  const card = (x, y, bg, name, sub) => `<g><rect x="${x + 7}" y="${y + 7}" width="242" height="114" rx="12" fill="${bg}" stroke="#f2e8ce" stroke-width="5"/><path d="M${x + 22} ${y + 92}q18 -14 36 0t36 0 36 0 36 0 36 0" fill="none" stroke="#9ed9d4" stroke-width="4"/><text x="${x + 128}" y="${y + 57}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="28" font-weight="bold" fill="#fff8dc">${name}</text><text x="${x + 128}" y="${y + 101}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#e1f3ec">${sub}</text></g>`;
  const signSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${card(0, 0, '#287d77', '수중잠수 훈련관', '잠수 훈련 · 안전 교육')}${card(256, 0, '#287d77', '수중운동센터', '수중 운동 · 건강 교실')}${card(0, 128, '#285581', '수중잠수 훈련관', '다이빙 실습 · 안전 교육')}${card(256, 128, '#285581', '수중운동센터', '아쿠아 운동 · 강습')}</svg>`;
  const labels = ['안전수칙', '12-3', '안내', '탈의실', '수모착용', '운영중', '샤워필수', '강습중'];
  const labelSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f5eedc"/>${labels.map((t, i) => {
    const x = (i % 2) * 128, y = Math.floor(i / 2) * 64;
    return `<rect x="${x + 3}" y="${y + 4}" width="122" height="56" rx="6" fill="${i % 2 ? '#d9e9e2' : '#e6ece5'}" stroke="#76948c" stroke-width="2"/><text x="${x + 64}" y="${y + 37}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" font-weight="bold" fill="#334c4b">${t}</text>`;
  }).join('')}</svg>`;
  return [await drawing(signSvg, 512, 256), await drawing(labelSvg, 256, 256)];
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]); add('stone', [.5776, .521, .4125, 1]);
  add('slate', [.1221, .1779, .2016, 1]); add('glass', [.3467, .6240, .5583, 1]);
  add('canopy', f.B ? [.30, .38, .17, 1] : [.2832, .3663, .1812, 1]);
  add('green', [.08, .31, .27, 1]); add('blue', [.09, .22, .34, 1]);
  add('door', f.B ? [.075, .18, .30, 1] : [.10, .28, .27, 1]);
  add('accent', f.B ? [.13, .32, .44, 1] : [.10, .36, .31, 1]);
  add('pool', f.B ? [.08, .34, .40, 1] : [.10, .42, .38, 1]);
  add('safety', [.82, .27, .10, 1]); add('brass', [.66, .44, .15, 1]);
  add('dark', rgb(P.charcoal, .34)); add('steel', rgb(P.steel, .48)); add('pipe', rgb(P.teal, .48));
  add('wood', rgb([214, 184, 144], .87)); add('curtain', rgb(f.B ? P.sky : P.peach)); add('lamp', rgb(P.butter));
  add('hatch', [.83, .79, .65, 1]); add('pot', rgb(f.B ? P.clay : P.teal, .75));
  add('leaf', rgb(P.sage, .38)); add('leafLight', rgb(P.mint, .52));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  shell(M, f, row);
  door(M, f, row);
  mainWindows(M, f);
  street(M, f, row);
  sideDetails(M, f);
  rearDetails(M, f);
  exactBounds(row);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
