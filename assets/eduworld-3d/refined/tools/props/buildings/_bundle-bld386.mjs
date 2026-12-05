import { box, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { cinemaTextures } from './_bundle-bld386-art.mjs';

const rgb = c => [...c.map(v => v / 255), 1];

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const n0 = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const length = Math.hypot(...n0) || 1, n = n0.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function atlasLabel(material, slot, x, y, z, w, h) {
  const p = decal(material, x, y, z, w, h, '+z'), v = slot * 128 + 31, tw = 512, th = 512;
  p.uvs = [0, (v + 66) / th, 1, (v + 66) / th, 1, v / th, 0, v / th];
  return p;
}

function form(row) {
  const B = row.short.includes('-b-'), special = row.short.includes('-05-');
  const e = row.entrance, eave = 3.53, bodyW = row.w - .46;
  const bodyBack = -row.d / 2 + .12, bodyFront = e.z - .42, bodyD = bodyFront - bodyBack;
  const roofBack = -row.d / 2, roofFront = bodyFront + .13, cx = 0, cz = (bodyBack + bodyFront) / 2;
  const portW = B ? 4.62 : 4.38, portD = e.z - bodyFront + .08;
  const panelX = e.x, panelZ = e.z - .04, roofRun = .85;
  const slot = special ? (B ? 3 : 2) : (B ? 1 : 0);
  return { B, special, e, depth: row.d, eave, bodyW, bodyBack, bodyFront, bodyD, roofBack, roofFront, cx, cz,
    portW, portD, panelX, panelZ, roofRun, slot, left: -bodyW / 2, right: bodyW / 2 };
}

function shell(M, f, row) {
  const { bodyW: w, bodyD: d, cz, eave, bodyBack: back, bodyFront: front, left, right } = f;
  const t = .16, sideX = w / 2 - t / 2;
  // Four low foundation courses support the enclosed hall without adding a plaza slab.
  box(M.stone, -sideX, .085, cz, t, .17, d);
  box(M.stone, sideX, .085, cz, t, .17, d);
  box(M.stone, 0, .085, back + t / 2, w, .17, t);
  box(M.stone, 0, .085, front - t / 2, w, .17, t);
  box(M.floor, 0, .075, cz, w - .34, .10, d - .34);

  box(M.wall, -sideX, (eave + .17) / 2, cz, t, eave - .17, d);
  box(M.wall, sideX, (eave + .17) / 2, cz, t, eave - .17, d);
  box(M.wall, 0, (eave + .17) / 2, back + t / 2, w, eave - .17, t);

  const a = f.panelX - f.portW / 2, b = f.panelX + f.portW / 2;
  const fullWallY = (eave + .17) / 2, fullWallH = eave - .17;
  for (const [x0, x1] of [[left + t, a], [b, right - t]]) {
    if (x1 > x0 + .01) box(M.wall, (x0 + x1) / 2, fullWallY, front - t / 2, x1 - x0, fullWallH, t);
  }
  // Solid lintel remains behind the canopy fascia; the entry below is closed by glass and a real door.
  box(M.wall, f.panelX, (2.94 + eave) / 2, front - t / 2, f.portW, eave - 2.94, t);
  for (const s of [-1, 1]) {
    box(M.wall, f.panelX + s * (f.portW / 2 - t / 2), (2.86 + .17) / 2,
      (front + f.panelZ) / 2, t, 2.86 - .17, f.panelZ - front + .04);
  }

  if (!f.B) hipRoof(M, f, row);
  else barrelRoof(M, f, row);
}

function hipRoof(M, f, row) {
  const x = row.w / 2, z0 = f.roofBack, z1 = f.roofFront, y0 = f.eave, y1 = row.h, run = f.roofRun;
  const zr = z0 + run, zf = z1 - run;
  face(M.roof, [[-x, y0, z0], [-x, y0, z1], [0, y1, zf], [0, y1, zr]]);
  face(M.roof, [[0, y1, zr], [0, y1, zf], [x, y0, z1], [x, y0, z0]]);
  face(M.roof, [[-x, y0, z0], [0, y1, zr], [x, y0, z0]]);
  face(M.roof, [[-x, y0, z1], [x, y0, z1], [0, y1, zf]]);
  box(M.roofEdge, -x + .045, y0 - .045, (z0 + z1) / 2, .09, .09, z1 - z0);
  box(M.roofEdge, x - .045, y0 - .045, (z0 + z1) / 2, .09, .09, z1 - z0);
  box(M.roofEdge, 0, y1 - .025, (zr + zf) / 2, .045, .05, zf - zr);
  rooftopUnit(M, f, row, 2.55, z0 + 2.5, false);
}

function barrelRoof(M, f, row) {
  const rx = row.w / 2, rise = row.h - f.eave, z0 = f.roofBack, z1 = f.roofFront, n = 20;
  const arch = Array.from({ length: n + 1 }, (_, i) => {
    const a = Math.PI * i / n;
    return [rx * Math.cos(a), f.eave + rise * Math.sin(a)];
  });
  for (let i = 0; i < n; i++) {
    const [x0, y0] = arch[i], [x1, y1] = arch[i + 1];
    face(M.roof, [[x0, y0, z0], [x0, y0, z1], [x1, y1, z1], [x1, y1, z0]].reverse());
  }
  // Closed arched masonry end walls preserve the broad curved front landmark.
  const outline = arch.map(([x, y]) => [x, y, 0]);
  for (const z of [f.bodyFront - .006, f.bodyBack + .006]) {
    const vertices = outline.map(([x, y]) => [x, y, z]);
    face(M.wall, z > f.cz ? vertices : vertices.reverse());
  }
  box(M.roofEdge, -rx + .045, f.eave - .045, f.cz, .09, .09, f.bodyD);
  box(M.roofEdge, rx - .045, f.eave - .045, f.cz, .09, .09, f.bodyD);
  rooftopUnit(M, f, row, 2.85, z0 + 2.55, true);
}

function roofSurfaceY(f, row, x, z, barrel) {
  if (barrel) return f.eave + (row.h - f.eave) * Math.sqrt(Math.max(0, 1 - (x / (row.w / 2)) ** 2));
  const run = f.roofRun, ridgeStart = f.roofBack + run, ridgeEnd = f.roofFront - run;
  const endRatio = z < ridgeStart ? (ridgeStart - z) / run : z > ridgeEnd ? (z - ridgeEnd) / run : 0;
  return f.eave + (row.h - f.eave) * (1 - Math.max(Math.abs(x) / (row.w / 2), endRatio));
}

function rooftopUnit(M, f, row, x, z, barrel) {
  const y = roofSurfaceY(f, row, x, z, barrel), h = .16, w = .78, d = .56;
  box(M.dark, x, y + .012, z, w + .08, .024, d + .08);
  box(M.unit, x, y + .024 + h / 2, z, w, h, d);
  box(M.roofEdge, x, y + .035 + h, z, w + .06, .035, d + .06);
  for (let i = 0; i < 4; i++) box(M.metal, x - .24 + i * .16, y + .04 + h / 2, z + d / 2 + .01, .035, .10, .012);
}

function windowFront(M, f, x, width, y = 1.49) {
  const z = f.panelZ;
  box(M.frame, x, y, z - .018, width, 1.75, .075);
  box(M.glass, x, y + .02, z + .017, width - .16, 1.57, .028);
  for (const s of [-1, 1]) box(M.trim, x + s * (width / 2 - .035), y, z + .06, .07, 1.75, .075);
  for (const yy of [-.84, 0, .84]) box(M.trim, x, y + yy, z + .06, width, .075, .075);
  box(M.trim, x, y, z + .072, .035, 1.58, .025);
  // Small, legible cinema display cards sit just behind the glazing line.
  for (let i = 0; i < 3; i++) {
    const px = x + (i - 1) * (width - .30) / 3;
    box([M.poster1, M.poster2, M.poster3][i], px, y - .19, z - .002, .21, .39, .012);
    box(M.paper, px, y + .045, z + .006, .17, .035, .01);
  }
  box(M.trim, x, y - .93, z + .045, width + .18, .12, .18);
}

function entry(M, f) {
  const { e, portW: pw, panelZ: z, panelX: x } = f;
  const sideW = 1.12, offset = 1.38;
  windowFront(M, f, x - offset, sideW);
  windowFront(M, f, x + offset, sideW);

  // A deep, dark leaf, layered frame, and a warm lit threshold sit precisely at the catalog marker.
  box(M.frame, e.x, 1.12, e.z - .075, 1.12, 2.20, .10);
  box(M.door, e.x, 1.11, e.z - .035, .91, 2.02, .07);
  for (const s of [-1, 1]) box(M.trim, e.x + s * .47, 1.11, e.z - .012, .055, 2.18, .07);
  box(M.trim, e.x, 2.225, e.z - .012, 1.00, .07, .07);
  for (const s of [-1, 1]) box(M.accent, e.x + s * .22, 1.37, e.z + .006, .025, 1.30, .014);
  box(M.metal, e.x + .30, 1.05, e.z + .025, .035, .22, .025);
  box(M.stone, e.x, .055, e.z + .16, 1.30, .11, .52);
  box(M.trim, e.x, .13, e.z + .31, 1.22, .10, .28);
  box(M.dark, e.x, .19, e.z + .31, .88, .025, .15);
  box(M.lamp, e.x, 2.43, z + .075, .20, .06, .05);

  // Canopy retains a solid full-width slab on narrow timber-and-metal posts.
  const front = rowFront(f), back = f.bodyFront - .10, depth = front - back;
  const canopyY = 2.76;
  box(M.canopy, x, canopyY, (front + back) / 2, pw + .32, .18, depth);
  box(M.canopyEdge, x, canopyY - .115, front - .045, pw + .34, .055, .075);
  for (const s of [-1, 1]) {
    const px = x + s * (pw / 2 - .10);
    box(M.post, px, 1.37, front - .20, .11, 2.70, .11);
    box(M.stone, px, .07, front - .20, .20, .14, .20);
  }
  // The Korean name panel stands above the canopy fascia and is offset from its backing.
  const signW = pw + .18, signY = 3.19;
  box(M.signBacking, x, signY, z + .048, signW, .57, .10);
  atlasLabel(M.sign, f.slot, x, signY, z + .102, signW - .10, .51);
  for (let i = 0; i < 7; i++) {
    const bx = x + (i - 3) * (pw - .48) / 6;
    cylinder(M.lamp, bx, canopyY - .13, front - .04, .032, .045, { axis: 'z', seg: 8, res: 12 });
  }
  // A compact notice plaque beside the entry, above the window sill.
  box(M.accent, x - pw * .43, 2.36, z + .03, .33, .22, .045);
  box(M.lamp, x - pw * .43, 2.36, z + .057, .20, .035, .012);
}

function rowFront(f) { return f.e.z + .45; }

function sideWindow(M, f, row, z, y = 2.05) {
  const x = f.right + .018, width = .97, height = .88;
  box(M.frame, x, y, z, .075, height, width + .12);
  box(M.glass, x + .043, y, z, .028, height - .14, width - .14);
  for (const s of [-1, 1]) box(M.trim, x + .078, y, z + s * (width / 2 - .035), .08, height, .07);
  for (const s of [-1, 1]) box(M.trim, x + .078, y + s * (height / 2 - .035), z, .08, .07, width - .12);
  box(M.trim, x + .08, y, z, .025, height - .14, .035);
  box(M.trim, x + .10, y - height / 2 - .07, z, .22, .09, width + .22);
  // A simple film-reel motif reads as a display behind the opaque jade pane.
  box(M.poster2, x + .024, y, z, .014, .30, .22);
  for (const dz of [-.18, 0, .18]) box(M.paper, x + .032, y + .03, z + dz, .012, .035, .035);
}

function rearDoor(M, f) {
  const x = f.B ? -.72 : .68, plane = f.bodyBack - .015;
  box(M.frame, x, 1.04, plane, 1.07, 2.02, .10);
  box(M.door, x, 1.03, plane - .035, .86, 1.84, .07);
  box(M.glass, x, 1.50, plane - .076, .43, .27, .02);
  for (const s of [-1, 1]) box(M.trim, x + s * .26, 1.5, plane - .087, .025, .26, .012);
  box(M.trim, x, 1.5, plane - .087, .43, .025, .012);
  box(M.metal, x + .28, .95, plane - .085, .03, .20, .02);
  box(M.stone, x, .06, -rowDepthHalf(f) + .09, 1.15, .12, .18);
  box(M.trim, x, .14, -rowDepthHalf(f) + .09, 1.03, .08, .15);
  box(M.canopy, x, 2.05, -rowDepthHalf(f) + .11, 1.35, .10, .22);
}

function rowDepthHalf(f) { return f.depth / 2; }

function utilities(M, f, row) {
  const px = f.right - .12, z = f.bodyFront - 2.55;
  // Wall-mounted condenser on two visible brackets, with shallow louvers.
  box(M.metal, px + .035, 2.43, z, .18, .58, .84);
  box(M.unit, px + .13, 2.47, z, .19, .46, .72);
  for (let i = 0; i < 5; i++) box(M.dark, px + .235, 2.30 + i * .075, z, .012, .018, .58);
  for (const dz of [-.25, .25]) box(M.metal, px + .12, 2.08, z + dz, .30, .035, .09);
  for (const side of [-1, 1]) {
    const x = side * (f.bodyW / 2 - .05);
    cylinder(M.pipe, x, f.eave / 2, f.bodyBack + .08, .035, f.eave, { seg: 8, res: 16 });
    for (const y of [.40, 1.55, 2.75]) box(M.metal, x - Math.sign(x) * .04, y, f.bodyBack + .08, .12, .035, .10);
    box(M.pipe, x, .09, f.bodyBack + .08, .09, .18, .12);
  }
  // Low screen-like vents remain seated on the roof slope; they do not read as tall chimneys.
  if (!f.B) {
    const x = -1.45, vz = f.bodyBack + 2.55, y = roofSurfaceY(f, row, x, vz, false);
    box(M.dark, x, y + .015, vz, .74, .03, .52);
    box(M.unit, x, y + .105, vz, .64, .18, .42);
    for (let i = 0; i < 4; i++) box(M.metal, x - .21 + i * .14, y + .105, vz + .22, .025, .12, .012);
  }
  // Side wall film schedule and room label.
  box(M.signBacking, f.right + .025, 1.45, f.bodyFront - 1.05, .06, .43, .80);
  for (let i = 0; i < 3; i++) box([M.poster1, M.paper, M.poster3][i], f.right + .065, 1.45, f.bodyFront - 1.30 + i * .24, .025, .26, .15);
  // Rear service light and a small numeral plate above the utility door.
  box(M.lamp, (f.B ? -.72 : .68) + .72, 1.95, f.bodyBack - .08, .11, .16, .05);
}

function streetDetails(M, f) {
  const front = rowFront(f), x = f.panelX, flank = f.portW / 2 + .38;
  // Bench and low planters fit beneath the extended canopy, beside the door.
  for (const s of [-1, 1]) {
    const bx = x + s * flank;
    box(M.dark, bx, .26, front - .43, .08, .48, .34);
    box(M.wood, bx, .53, front - .43, .82, .075, .36);
    for (let i = 0; i < 3; i++) box(M.wood, bx, .79 + i * .11, front - .57, .82, .07, .045);
    const planterX = Math.max(-f.bodyW / 2 + .18, Math.min(f.bodyW / 2 - .18, bx + s * .60));
    box(M.pot, planterX, .20, front - .48, .34, .40, .34);
    box(M.soil, planterX, .405, front - .48, .28, .035, .27);
    for (let i = 0; i < 3; i++) {
      const lx = planterX + (i - 1) * .09;
      box(i === 1 ? M.leaf : M.leafLight, lx, .63, front - .48, .05, .45 + (i % 2) * .12, .05);
    }
  }
  // Two recycling bins stay on the entry apron, with lids and contrasting sorting labels.
  for (let i = 0; i < 2; i++) {
    const bx = x + (i ? 1 : -1) * (f.portW / 2 - .22), bz = front - .22;
    box(i ? M.canopy : M.door, bx, .40, bz, .30, .70, .30);
    box(M.dark, bx, .765, bz, .34, .055, .34);
    box(M.lamp, bx, .54, bz + .156, .18, .08, .015);
  }
}

function sideDetails(M, f, row) {
  const zs = [f.bodyFront - 1.15, f.cz, f.bodyBack + 1.15];
  for (const z of zs) sideWindow(M, f, row, z, f.B ? 2.55 : 2.18);
  rearDoor(M, f);
  utilities(M, f, row);
  streetDetails(M, f);
}

function exactBounds(row) {
  const parts = allParts().filter(p => !p.decal), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.box.min[k]);
    hi[k] = Math.max(hi[k], p.box.max[k]);
  }
  const wantLo = [-row.w / 2, 0, -row.d / 2], wantHi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(lo[k] - wantLo[k]) > .002 || Math.abs(hi[k] - wantHi[k]) > .002) {
      throw new Error(`L07 exact bounds axis ${k}: ${lo[k]}..${hi[k]}, expected ${wantLo[k]}..${wantHi[k]}`);
    }
  }
}

export default async function makeCinema(row) {
  const f = form(row), materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: key, color, ...extra }) - 1;
  add('wall', f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('trim', [.95, .90, .77, 1]);
  add('stone', [.59, .53, .42, 1]);
  add('roof', [.12, .17, .20, 1]);
  add('roofEdge', [.09, .13, .16, 1]);
  add('glass', f.B ? [.29, .56, .63, 1] : [.36, .65, .59, 1]);
  add('frame', [.73, .68, .55, 1]);
  add('canopy', f.special ? (f.B ? [.38, .17, .13, 1] : [.30, .28, .12, 1]) : (f.B ? [.16, .28, .34, 1] : [.28, .37, .18, 1]));
  add('canopyEdge', f.B ? [.86, .46, .25, 1] : [.79, .67, .35, 1]);
  add('door', f.special ? (f.B ? [.10, .18, .34, 1] : [.25, .12, .08, 1]) : (f.B ? [.30, .10, .16, 1] : [.10, .27, .23, 1]));
  add('metal', rgb(P.steel));
  add('wood', [.50, .31, .16, 1]);
  add('dark', rgb(P.charcoal, .55));
  add('lamp', [.96, .73, .29, 1]);
  add('unit', f.B ? [.57, .77, .74, 1] : [.66, .78, .72, 1]);
  add('floor', f.B ? [.22, .32, .32, 1] : [.28, .34, .28, 1]);
  add('accent', f.special ? [.55, .30, .16, 1] : [.20, .34, .31, 1]);
  add('poster1', [.74, .26, .19, 1]);
  add('poster2', [.92, .59, .20, 1]);
  add('poster3', [.15, .45, .43, 1]);
  add('paper', [.92, .84, .65, 1]);
  add('leaf', [.25, .38, .23, 1]);
  add('leafLight', [.38, .55, .30, 1]);
  add('pot', [.52, .25, .15, 1]);
  add('soil', [.20, .15, .09, 1]);
  add('signBacking', f.special ? (f.B ? [.28, .12, .16, 1] : [.34, .25, .10, 1]) : (f.B ? [.10, .20, .25, 1] : [.17, .29, .22, 1]));
  add('sign', [1, 1, 1, 1], { texture: 0 });

  shell(M, f, row);
  entry(M, f);
  sideDetails(M, f, row);
  exactBounds(row);
  return { materials, textures: await cinemaTextures(), bake: { strength: .15 } };
}
