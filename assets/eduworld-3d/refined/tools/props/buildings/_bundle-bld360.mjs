import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld360-art.mjs';

const soft = { seg: 1, res: 8 };
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];

function form(row, B) {
  const back = B ? -row.d / 2 : -row.d / 2 + .175;
  const front = row.d / 2 - .51;
  const bw = row.w - (B ? 0 : .35);
  return { row, B, bw, left: -bw / 2, right: bw / 2, back, front,
    cz: (back + front) / 2, bodyTop: B ? 4.13 : 3.28,
    edge: row.d / 2, room: { x: -.16, z: -.57, w: Math.min(3.05, row.w * .39), d: Math.min(2.35, row.d * .39) } };
}

function polygon(material, vertices, repeat = 1.4) {
  const u = vertices[1].map((v, i) => v - vertices[0][i]);
  const v = vertices[2].map((n, i) => n - vertices[0][i]);
  const n0 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n0), n = n0.map(x => x / len), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const p = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(vtx => [vtx[0] / repeat, (vtx[1] + vtx[2]) / repeat]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(q => q[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(q => q[k]))) } };
  allParts().push(p);
  return p;
}

function local(x, y, z, facing, make) {
  const first = allParts().length;
  make();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const part of allParts().slice(first)) transform(part, { rotY, move: [x, y, z] });
}

function atlas(material, x, y, z, w, h, facing, rect, tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / th : (u + n * rw) / tw);
  return p;
}

function hipRoof(M, x, z, w, d, eave, ridgeY) {
  const hw = w / 2, hd = d / 2;
  const fl = [x - hw, eave, z + hd], fr = [x + hw, eave, z + hd];
  const bl = [x - hw, eave, z - hd], br = [x + hw, eave, z - hd];
  const rl = [x - hw * .48, ridgeY, z], rr = [x + hw * .48, ridgeY, z];
  polygon(M.roof, [fl, fr, rr, rl]); polygon(M.roof, [br, bl, rl, rr]);
  polygon(M.roof, [bl, fl, rl]); polygon(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roofEdge, x, eave, z + s * (hd - .05), w, .12, .10);
    box(M.roofEdge, x + s * (hw - .05), eave, z, .10, .12, d);
  }
  box(M.roofEdge, x, ridgeY - .018, z, w * .48, .036, .055);
}

function terraceRoof(M, f) {
  const { row, room } = f, rw = row.w - .1, rd = row.d - .1;
  // The original B form keeps its broad slate terrace and thin cream parapet.
  box(M.roof, 0, 4.135, 0, rw, .13, rd);
  for (const s of [-1, 1]) {
    box(M.parapet, s * (rw / 2 - .05), 4.32, 0, .10, .28, rd);
    box(M.parapet, 0, 4.32, s * (rd / 2 - .05), rw, .28, .10);
  }
  box(M.room, room.x, 4.335, room.z, room.w, .27, room.d);
  hipRoof(M, room.x, room.z, room.w + .16, room.d + .16, 4.47, row.h);
  // A low, wide roof vent remains clearly subordinate to the rooftop room.
  const vx = f.right - .85, vz = .7;
  box(M.mint, vx, 4.31, vz, .72, .22, .48);
  box(M.trim, vx, 4.43, vz, .76, .035, .51);
  for (let i = 0; i < 4; i++) box(M.dark, vx - .21 + i * .14, 4.31, vz + .246, .025, .12, .012);
}

function frontWalls(M, f) {
  const { bw, left, front, bodyTop, B } = f;
  const windowWidth = Math.min(1.62, bw * .24), windowY0 = .70, windowY1 = 2.36;
  const windows = [-bw * .29, bw * .29].map(x => [x, windowWidth]);
  const doorWidth = .96, doorTop = 2.12;
  const cuts = [...windows.map(([x, w]) => [x - w / 2, x + w / 2]), [-doorWidth / 2, doorWidth / 2]];
  const xs = [left, f.right, ...cuts.flat()].sort((a, b) => a - b);
  for (let i = 0; i < xs.length - 1; i++) {
    const x0 = xs[i], x1 = xs[i + 1], mid = (x0 + x1) / 2;
    if (x1 - x0 < .004) continue;
    const win = windows.find(([x, w]) => Math.abs(mid - x) < w / 2 - .003);
    const door = Math.abs(mid) < doorWidth / 2 - .003;
    const opening = win ? [windowY0, windowY1] : door ? [.12, doorTop] : null;
    const makePanel = (lo, hi) => { if (hi - lo > .008) box(M.wall, (x0 + x1) / 2, (lo + hi) / 2, front - .075, x1 - x0, hi - lo, .15); };
    if (opening) { makePanel(.15, opening[0]); makePanel(opening[1], bodyTop); }
    else makePanel(.15, bodyTop);
  }
  for (const [x, w] of windows) frontWindow(M, x, 1.53, front, w, 1.60, f, x < 0 ? 0 : 1);
  entry(M, f);
}

function frontWindow(M, x, y, z, w, h, f, index) {
  local(x, y, z, '+z', () => windowUnit(M, w, h, index, f));
}

function windowUnit(M, w, h, index, f) {
  // Flat jade glass is behind the independent cream frame, with the scene set just behind it.
  box(M.glass, 0, 0, .024, w - .13, h - .13, .022);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .032), 0, .055, .064, h, .08);
    box(M.trim, 0, s * (h / 2 - .032), .055, w - .13, .064, .08);
  }
  box(M.trim, 0, 0, .074, .035, h - .13, .025);
  box(M.trim, 0, -.055, .074, w - .13, .035, .025);
  box(M.trim, 0, -h / 2 - .012, .065, w + .08, .07, .15);
  const shelfZ = -.012;
  box(M.wood, 0, -.34, shelfZ, w * .87, .035, .045);
  if (f.kind === 0) {
    for (let i = 0; i < 4; i++) {
      const xx = (i - 1.5) * w * .20, color = [M.mint, M.lilac, M.clay, M.butter][(i + index + (f.B ? 1 : 0)) % 4];
      box(color, xx, -.18 + (i % 2) * .025, .002, w * .14, .27, .035);
      box(M.cream, xx, -.08, .023, w * .11, .018, .009);
    }
    for (const s of [-1, 1]) {
      box(M.wood, s * w * .24, .23, -.004, w * .20, .27, .035);
      box(s < 0 ? M.sky : M.peach, s * w * .24, .23, .019, w * .16, .20, .012);
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const xx = (i - 1) * w * .28;
      box([M.lilac, M.sky, M.butter][(i + index) % 3], xx, -.19, .003, w * .18, .31, .035);
      box(M.cream, xx, -.10, .026, w * .14, .022, .009);
      box(M.wood, xx, .24, -.005, w * .21, .26, .035);
    }
  }
}

function sideWindow(M, x, y, z, w, h, facing, kind) {
  local(x, y, z, facing, () => {
    box(M.glass, 0, 0, .026, w - .11, h - .11, .022);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .03), 0, .054, .06, h, .075);
      box(M.trim, 0, s * (h / 2 - .03), .054, w - .11, .06, .075);
    }
    box(M.trim, 0, 0, .073, .03, h - .11, .022);
    box(M.trim, 0, -h / 2 - .01, .065, w + .08, .06, .14);
    box(M.wood, 0, -.22, -.012, w * .8, .03, .04);
    for (let i = -1; i <= 1; i++) box(kind === 0 ? [M.mint, M.lilac, M.butter][i + 1] : [M.clay, M.sky, M.lilac][i + 1], i * w * .25, -.07, -.008, w * .17, .2, .03);
  });
}

function entry(M, f) {
  const { row, front, edge } = f, x = row.entrance.x;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected L09 entrance direction');
  // Catalog interaction points sit 20 cm outside the footprint; the door threshold is at its front edge.
  const plane = edge - .065, depth = plane - front;
  const sideX = .55, top = 2.12;
  for (const s of [-1, 1]) {
    box(M.wall, x + s * sideX, top / 2, (front + plane) / 2, .10, top, depth);
    box(M.trim, x + s * .49, 1.08, plane - .012, .075, 2.16, .11);
  }
  box(M.trim, x, 2.16, plane - .012, 1.10, .075, .11);
  box(M.door, x, 1.075, plane - .047, .88, 1.99, .075);
  box(M.glassDoor, x - .17, 1.58, plane - .003, .23, .66, .018);
  box(M.trim, x - .17, 1.58, plane + .008, .025, .66, .018);
  box(M.trim, x - .17, 1.58, plane + .008, .23, .025, .018);
  box(M.brass, x + .28, 1.05, plane + .002, .025, .24, .025);
  for (const y of [.94, 1.16]) box(M.brass, x + .28, y, plane - .005, .025, .025, .045);
  // Two shallow, grounded entrance steps meet the threshold and stay inside the catalog footprint.
  box(M.stone, x, .065, edge - .25, 1.14, .13, .36);
  box(M.trim, x, .14, edge - .42, 1.04, .10, .20);
  box(M.dark, x, .193, edge - .42, .88, .008, .13);
  const lampX = x + .68;
  box(M.dark, lampX, 1.68, plane - .08, .17, .25, .13);
  box(M.lamp, lampX, 1.68, plane - .005, .105, .15, .018);
  box(M.dark, lampX, 1.82, plane - .05, .21, .035, .18);
  const plateMat = M.labels;
  atlas(plateMat, x - .68, 1.90, front + .015, .39, .15, '+z', [0, f.kind === 0 ? 0 : 48, 128, 48]);
  atlas(plateMat, x + .70, 2.03, front + .015, .44, .18, '+z', [0, 0, 120, 42]);
}

function canopy(M, f) {
  const width = Math.min(3.92, f.bw * .55), depth = f.edge - f.front, y = 2.56;
  const cz = f.front + depth / 2;
  box(M.canopy, 0, y, cz, width, .14, depth);
  // The fascia stays below the solid awning, carrying the Korean name on its street-facing face.
  const fasciaZ = f.edge - .055;
  box(M.canopy, 0, y - .13, fasciaZ, width, .16, .085);
  atlas(M.sign, 0, y - .13, fasciaZ + .044, width - .18, .132, '+z', [f.B ? 256 : 0, f.kind * 128, 256, 128], 512, 256);
  for (const s of [-1, 1]) {
    const bx = s * (width * .39);
    box(M.metal, bx, 2.48, f.front + .12, .045, .06, .24);
    box(M.metal, bx, 2.33, f.front + .25, .035, .30, .035);
  }
}

function emblem(M, f) {
  // Keep the original small triangular civic crest and gold roundel above the canopy.
  const z = f.front + .018, cy = 2.98;
  polygon(M.cream, [[-.22, cy - .12, z], [.22, cy - .12, z], [0, cy + .22, z]]);
  cylinder(M.brass, .12, cy + .11, z + .025, .075, .025, { axis: 'z', seg: 10, res: 6 });
  box(M.cream, 0, 2.77, f.front + .02, .34, .035, .035);
}

function hipVolume(M, f) {
  const { row, front, back, bw, left, right, bodyTop } = f;
  const wallH = bodyTop - .16;
  // Grounded central floor and three solid walls; the glazed front remains genuinely open at its apertures.
  box(M.floor, 0, .08, f.cz, bw - .03, .16, front - back - .03);
  box(M.wall, left + .075, (bodyTop + .16) / 2, f.cz, .15, wallH, front - back);
  box(M.wall, right - .075, (bodyTop + .16) / 2, f.cz, .15, wallH, front - back);
  box(M.inside, 0, (bodyTop + .16) / 2, back + .075, bw, wallH, .15);
  frontWalls(M, f);
  if (!f.B) hipRoof(M, 0, 0, row.w, row.d, 3.28, row.h);
  else terraceRoof(M, f);
}

function utilities(M, f) {
  const top = f.bodyTop, xL = f.left + .065, xR = f.right - .065, back = f.back + .12;
  // Downpipes, clips, and a modest gutter are tucked within the roof footprint.
  for (const x of [xL, xR]) {
    cylinder(M.pipe, x, (top + .12) / 2, back, .032, top - .12, { seg: 8, res: 6 });
    for (let y = .42; y < top - .15; y += 1.05) box(M.dark, x, y, back + .045, .075, .035, .025);
    box(M.pipe, x, .14, back + .02, .055, .09, .13);
  }
  box(M.pipe, 0, top - .045, f.back + .06, f.bw - .18, .06, .07);
  // A's wall-mounted AC is under the hipped eave; B's low rooftop service unit serves the same role.
  if (!f.B) {
    const acX = f.left - .075, acY = 1.72, acZ = f.cz - .10;
    for (const s of [-1, 1]) box(M.dark, acX + .075, acY - .22, acZ + s * .24, .08, .04, .035);
    roundedBox(M.trim, acX + .075, acY, acZ, .16, .42, .62, .025, soft);
    cylinder(M.dark, acX, acY, acZ - .12, .14, .014, { axis: 'x', seg: 10, res: 6 });
    cylinder(M.steel, acX - .01, acY, acZ - .12, .052, .014, { axis: 'x', seg: 8, res: 6 });
    for (let i = 0; i < 4; i++) box(M.steel, acX - .005, acY - .12 + i * .08, acZ + .23, .012, .018, .20);
    box(M.pipe, acX + .18, acY - .34, acZ + .26, .04, .30, .025);
    const z = -.72, y = 3.28 + (rowRoofRise(f, z));
    cylinder(M.steel, .72, y + .08, z, .072, .19, { seg: 8, res: 6 });
    cylinder(M.roofEdge, .72, y + .18, z, .12, .035, { seg: 8, res: 6 });
  }
}

function rowRoofRise(f, z) {
  return (f.row.h - 3.28) * (1 - Math.abs(z) / (f.row.d / 2));
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: 6 });
  cylinder(M.trim, x, .26 * scale, z, .153 * scale, .035 * scale, { seg: 8, res: 6 });
  box(M.dark, x, .285 * scale, z, .20 * scale, .018, .20 * scale);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    const leaf = roundedBox(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .085 * scale, .43 * scale, z + Math.sin(a) * .07 * scale,
      .17 * scale, .22 * scale, .13 * scale, .04 * scale, soft);
    transform(leaf, { rotY: i * 37, about: [x, .43 * scale, z] });
  }
}

function streetFurniture(M, f) {
  const edge = f.edge;
  // Compact bench, two labeled waste bins, planters, and a simple bicycle stand make a small civic forecourt.
  const bx = f.left + 1.10, bz = edge - .40;
  for (const s of [-1, 1]) {
    box(M.dark, bx + s * .43, .20, bz, .055, .40, .26);
    box(M.dark, bx + s * .43, .48, bz - .10, .04, .34, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, .39, bz - .10 + i * .085, .98, .05, .07);
  for (const y of [.57, .67]) box(M.wood, bx, y, bz - .105, .98, .06, .035);
  const tx = f.right - .45;
  for (let i = 0; i < 2; i++) {
    const x = tx - i * .34;
    roundedBox(i ? M.sage : M.door, x, .23, edge - .38, .28, .46, .20, .022, soft);
    box(M.dark, x, .475, edge - .38, .30, .04, .21);
    atlas(M.labels, x, .26, edge - .274, .20, .075, '+z', [i * 128, 104, 120, 42]);
  }
  plant(M, f.left + .32, edge - .32, .82);
  plant(M, f.right - .33, edge - .30, .72);
  for (let i = -1; i <= 1; i++) {
    const x = bx + .66 + i * .17;
    cylinder(M.dark, x, .31, edge - .30, .018, .62, { seg: 6, res: 6 });
  }
  box(M.dark, bx + .66, .43, edge - .29, .38, .025, .03);
}

function sideDetails(M, f) {
  if (f.B) return;
  const sideX = f.right;
  sideWindow(M, sideX + .004, 1.48, f.cz + .55, .90, .95, '+x', f.kind);
  sideWindow(M, sideX + .004, 1.48, f.cz - 1.00, .82, .88, '+x', f.kind);
  // A mounted programme notice on the visible side wall adds civic wayfinding without masking a window.
  box(M.trim, sideX + .018, 2.40, f.cz - .05, .06, .58, .74);
  atlas(M.labels, sideX + .052, 2.40, f.cz - .05, .48, .34, '+x', [4, 103, 248, 58]);
  box(M.dark, sideX + .045, 2.72, f.cz - .05, .08, .035, .79);
}

export async function makeCentre(row, kind = 0) {
  const B = row.short.includes('-b-'), f = form(row, B);
  f.kind = kind;
  const materials = [], M = {};
  const add = (name, color) => M[name] = materials.push({ name, color }) - 1;
  const wallTone = kind === 0
    ? (B ? [.96, .885, .70, 1] : [.94, .86, .68, 1])
    : (B ? [.96, .89, .73, 1] : [.94, .86, .68, 1]);
  add('wall', wallTone); add('inside', kind === 0 ? [.97, .90, .75, 1] : [.98, .92, .80, 1]);
  add('floor', kind === 0 ? rgb([207, 188, 153]) : rgb([188, 196, 181]));
  add('trim', rgb(kind === 0 ? [242, 227, 193] : [238, 229, 207]));
  add('cream', rgb([249, 243, 224])); add('stone', rgb([211, 199, 171]));
  add('roof', [.12214, .17789, .20156, 1]); add('roofEdge', [.105, .151, .176, 1]);
  add('parapet', rgb([244, 232, 204])); add('room', wallTone);
  const canopyColor = kind === 0
    ? (B ? [.245, .31, .14, 1] : [.28315, .36625, .18116, 1])
    : (B ? [.20, .34, .23, 1] : [.245, .35, .205, 1]);
  add('canopy', canopyColor);
  add('metal', rgb([91, 98, 99], .52)); add('steel', rgb([150, 160, 161], .46));
  add('pipe', rgb(kind === 0 ? [101, 143, 133] : [95, 137, 145], .62));
  const doorColor = kind === 0
    ? (B ? [.075, .15, .235, 1] : [.075, .22, .18, 1])
    : (B ? [.20, .11, .16, 1] : [.065, .18, .27, 1]);
  add('door', doorColor); add('glassDoor', [.37, .64, .59, 1]);
  add('glass', [.347, .624, .558, 1]); add('brass', rgb([202, 166, 93], .72));
  add('wood', rgb([174, 128, 84])); add('dark', rgb([68, 75, 73], .55));
  add('mint', rgb([191, 220, 201])); add('sage', rgb([158, 179, 131]));
  add('leaf', rgb([125, 162, 108])); add('leafLight', rgb([168, 197, 126]));
  add('pot', rgb(kind === 0 ? [181, 111, 79] : [174, 119, 109]));
  add('lilac', rgb([186, 168, 204])); add('clay', rgb([207, 143, 111]));
  add('sky', rgb([139, 190, 202])); add('peach', rgb([229, 175, 143]));
  add('butter', rgb([226, 190, 100]));
  add('sign', [1, 1, 1, 1]); add('labels', [1, 1, 1, 1]);
  const sign = materials.findIndex(m => m.name === 'sign'), labels = materials.findIndex(m => m.name === 'labels');
  materials[sign].texture = 0; materials[labels].texture = 1;

  hipVolume(M, f);
  canopy(M, f);
  emblem(M, f);
  sideDetails(M, f);
  utilities(M, f);
  streetFurniture(M, f);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}

export async function makeCommunity(row) { return makeCentre(row, 0); }
export async function makeCultureHouse(row) { return makeCentre(row, 1); }
