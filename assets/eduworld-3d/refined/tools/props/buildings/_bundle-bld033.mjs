// bld033: measured open factory dioramas. Roof strips and large equipment
// retain the source dimensions; the open front and the open roof stay open.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, woodTexture, drawing } from '../../style.mjs';

const M = { wall: 0, lining: 1, roof: 2, trim: 3, frame: 4, glass: 5, floor: 6,
  steel: 7, dark: 8, mint: 9, accent: 10, wood: 11, carton: 12, light: 13,
  atlas: 14, pot: 15, leaf: 16, safety: 17, rubber: 18, blue: 19, red: 20, brass: 21, door: 22 };
const tint = color => [...color.map(v => v / 255), 1];
const mat = (name, color) => ({ name, color: tint(color) });
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const WALL = P.sand.map((v, i) => v * [.991, .971, .895][i]);
const ROOF = P.teal.map((v, i) => v * [.30833, .41011, .49432][i]);
const GLASS = P.teal.map((v, i) => v * [.73333, .89326, .80682][i]);
const FLOOR = P.sand.map((v, i) => v * [.66216, .65196, .61047][i]);
const esc = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// [centre x, centre z, width, depth, wall top]. Original walls are 18 cm.
const CONFIG = {
  '057': { room: [0, -.145, 12, 8, 4.62], roof: 'curve',
    roofBox: [0, 4.875, -2.225, 12, .75, 3.84], accent: P.peach,
    machine: [-4.464, .155], table: [4.092, .775], windows: [-2.76, 0, 2.76], wy: 2.84,
    signX: .45, signW: 4.60, signY: 4.22, plants: [-5.57, 5.48], binX: -2.88 },
  '058': { room: [.115375, -.145, 7, 4.5, 2.62], roof: 'gable',
    roofBox: [.115375, 2.895, -1.315, 7.18005, .75, 2.16], accent: P.clay,
    machine: [2.502375, .3725], rack: [-2.488625, .02375, 2.325, false],
    windows: [-1.494625, .115375, 1.725375], wy: 1.74,
    signX: .42, signW: 2.75, signY: 2.31, plants: [-3.10, 3.20], binX: -.88 },
  '059': { room: [.0403, -.145, 7.6, 5, 2.82], roof: 'saw',
    roofBox: [.0403, 3.175, -1.445, 7.6, .75, 2.4], accent: P.butter,
    machine: [-2.7869, .0425], rack: [2.6319, -.1125, 2.17, false],
    windows: [-1.7077, .0403, 1.7883], wy: 1.85,
    signX: .40, signW: 2.90, signY: 2.48, plants: [-3.31, 3.30], binX: -.98 },
  '060': { room: [0, -.145, 14, 3.8, 2.82], roof: 'curve',
    roofBox: [0, 3.075, -1.133, 14, .75, 1.824], accent: P.mint,
    rack: [-5.208, -.0025, 2.325, true], windows: [-3.22, 0, 3.22], wy: 1.85,
    signX: 1.28, signW: 4.30, signY: 2.78, plants: [-6.63, 6.55], binX: -3.64 },
};

const REG = {
  main: [0, 0, 512, 108], work: [0, 114, 120, 42], number: [124, 114, 122, 42],
  safety: [250, 114, 262, 42], control: [0, 164, 248, 88], recycle: [256, 164, 112, 88],
  quality: [372, 164, 140, 88],
};

async function signAtlas(row, code) {
  const title = esc(row.name), size = row.name.length > 11 ? 32 : 35;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="#f8f4e8"/>
    <g font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold">
    <rect x="4" y="4" width="504" height="100" rx="9" fill="#fffaf0" stroke="#5f979f" stroke-width="7"/>
    <text x="256" y="50" text-anchor="middle" font-size="${size}" fill="#405566">${title}</text>
    <text x="256" y="84" text-anchor="middle" font-size="19" fill="#617889">산업 ${code} · 안전하고 깨끗한 일터</text>
    <rect x="2" y="116" width="116" height="38" rx="5" fill="#78b2b0"/>
    <text x="60" y="143" text-anchor="middle" font-size="23" fill="#fffaf0">작업중</text>
    <rect x="126" y="116" width="118" height="38" rx="5" fill="#617889"/>
    <text x="185" y="143" text-anchor="middle" font-size="22" fill="#fffaf0">산업 ${code}</text>
    <rect x="252" y="116" width="258" height="38" rx="4" fill="#f0dea0"/>
    <path d="M256 152l22-36m8 36l22-36m8 36l22-36m8 36l22-36" stroke="#56585c" stroke-width="7"/>
    <text x="410" y="143" text-anchor="middle" font-size="18" fill="#405566">보호구 착용</text>
    <rect x="4" y="168" width="244" height="80" rx="7" fill="#405566"/>
    <text x="18" y="190" font-size="15" fill="#b2decd">LINE 01 / READY</text>
    <path d="M18 231h214M22 223v-20l34 10 32-20 31 14 33-19 35 13 38-11" fill="none" stroke="#b2decd" stroke-width="5"/>
    <rect x="260" y="168" width="108" height="80" rx="7" fill="#78b2b0"/>
    <path d="M285 190h58v36h-58zM292 197h44v21h-44z" fill="none" stroke="#fffaf0" stroke-width="4"/>
    <path d="M302 214l8-10 8 7 10-12" fill="none" stroke="#f0dea0" stroke-width="3"/>
    <rect x="374" y="168" width="134" height="80" rx="7" fill="#f2ead6" stroke="#ce9678" stroke-width="4"/>
    <circle cx="402" cy="207" r="15" fill="#78b2b0"/>
    <path d="M394 208l6 6 11-14" fill="none" stroke="#fffaf0" stroke-width="4"/>
    <text x="462" y="202" text-anchor="middle" font-size="17" fill="#405566">품질검사</text>
    <text x="462" y="224" text-anchor="middle" font-size="14" fill="#617889">PASS · ${code}</text>
    </g></svg>`, 512, 256);
}

function stamp(key, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing), [u, v, rw, rh] = REG[key];
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + n * rh) / 256 : (u + n * rw) / 512);
  return p;
}

// A small polygon helper keeps roof bounds exact, without tilted-box overshoot.
function face(material, vertices) {
  const [a, b, c] = vertices, u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
  const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...normal), n = normal.map(q => q / len);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const min = [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k])));
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2] + p[1]]), indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function roofPlate(vertices, thickness = .035) {
  face(M.roof, vertices);
  const below = vertices.map(p => [p[0], p[1] - thickness, p[2]]);
  face(M.roof, [...below].reverse());
  for (let i = 0; i < vertices.length; i++) {
    const j = (i + 1) % vertices.length;
    face(M.roof, [vertices[j], vertices[i], below[i], below[j]]);
  }
}

function beam(material, a, b, width = .025, depth = width) {
  const d = b.map((v, i) => v - a[i]), length = Math.hypot(...d);
  if (length < .001) return;
  const p = box(material, 0, 0, 0, width, length, depth);
  // kit applies X before Z: first incline toward z, then turn toward x.
  transform(p, { rotX: Math.atan2(d[2], Math.hypot(d[0], d[1])) * 180 / Math.PI,
    rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}

function curveY(cfg, x) {
  const [cx, cy, , w, h] = cfg.roofBox;
  return cy - h / 2 + .035 + (h - .035) * Math.sqrt(Math.max(0, 1 - ((x - cx) / (w / 2)) ** 2));
}

function roofY(cfg, x, z) {
  const [cx, cy, cz, w, h, d] = cfg.roofBox;
  if (cfg.roof === 'curve') return curveY(cfg, x);
  if (cfg.roof === 'gable') return 3.27 - Math.abs(z - cz) * .65 / (d / 2);
  const t = Math.min(2.999999, Math.max(0, (x - cx + w / 2) / (w / 3))) % 1;
  return cy - h / 2 + .035 + t * (h - .035);
}

function curvedRoof(cfg) {
  const [cx, cy, cz, w, h, d] = cfg.roofBox, steps = 24;
  for (let i = 0; i < steps; i++) {
    const at = k => {
      const t = Math.PI * k / steps;
      return [cx - w / 2 * Math.cos(t), cy - h / 2 + .035 + (h - .035) * Math.sin(t)];
    };
    const [x0, y0] = at(i), [x1, y1] = at(i + 1);
    roofPlate([[x0, y0, cz - d / 2], [x0, y0, cz + d / 2],
      [x1, y1, cz + d / 2], [x1, y1, cz - d / 2]]);
  }
}

function gableRoof(row, cfg) {
  const [cx, , cz, w, , d] = cfg.roofBox, x0 = cx - w / 2, x1 = cx + w / 2;
  const back = cz - d / 2, front = cz + d / 2;
  roofPlate([[x0, 2.62, back], [x0, 3.27, cz], [x1, 3.27, cz], [x1, 2.62, back]], .04);
  roofPlate([[x0, 3.27, cz], [x0, 2.62, front], [x1, 2.62, front], [x1, 3.27, cz]], .04);
  for (const side of [-1, 1]) {
    const x = cx + side * w / 2;
    const polygon = [[x, 2.52, back], [x, 2.52, front], [x, 2.62, front], [x, 3.27, cz], [x, 2.62, back]];
    face(M.roof, side < 0 ? polygon : polygon.reverse());
  }
  for (const z of [back, front]) box(M.roof, cx, 2.57, z, w, .12, .09);
  const ridge = cylinder(M.roof, cx, 3.295, cz, (row.h - 3.295) / Math.cos(Math.PI / 6), w,
    { axis: 'x', seg: 6, res: 20 });
  transform(ridge, { rotX: 30, about: [cx, 3.295, cz] });
}

function sawtoothRoof(cfg) {
  const [cx, cy, cz, w, h, d] = cfg.roofBox, bay = w / 3, low = cy - h / 2, high = cy + h / 2;
  for (let i = 0; i < 3; i++) {
    const x0 = cx - w / 2 + i * bay, x1 = x0 + bay;
    roofPlate([[x0, low + .035, cz - d / 2], [x0, low + .035, cz + d / 2],
      [x1, high, cz + d / 2], [x1, high, cz - d / 2]]);
    // Preserve the source's three 6 cm glazed vertical faces.
    box(M.glass, x1, cy, cz, .06, h, d);
    for (const z of [cz - d / 2 + .025, cz + d / 2 - .025]) {
      box(M.frame, x1 + .0015, cy, z, .06, h - .035, .035);
    }
    box(M.frame, x1 + .0015, cy, cz, .06, h - .035, .025);
    for (const y of [low + .02, high - .02]) box(M.frame, x1 + .0015, y, cz, .06, .035, d - .03);
  }
}

function rearWindow(cfg, x) {
  const [, rz, , rd] = cfg.room, wall = rz - rd / 2, y = cfg.wy;
  // Glass remains a flat, opaque green pane, as in the original.
  box(M.glass, x, y, wall - .117, .70, .60, .036);
  for (const side of [-1, 1]) {
    box(M.frame, x + side * .385, y, wall - .080, .06, .73, .075);
    box(M.frame, x, y + side * .335, wall - .080, .71, .06, .075);
  }
  box(M.frame, x, y, wall - .147, .035, .60, .024);
  box(M.frame, x, y - .0475, wall - .147, .70, .035, .024);
  box(M.frame, x, y - .37, wall - .13, .92, .07, .19);
  // Deep jambs connect the source's projecting frames to the wall opening.
  // The pane, outer frame and inner reveal all have different face planes.
  for (const side of [-1, 1]) {
    box(M.frame, x + side * .372, y, wall + .03, .05, .68, .30);
    box(M.frame, x, y + side * .315, wall + .03, .70, .04, .30);
  }
  // Interior side of the frame, shelf, cartons and tools behind the glass.
  for (const side of [-1, 1]) box(M.frame, x + side * .385, y, wall + .194, .045, .73, .035);
  box(M.wood, x, y - .34, wall + .28, .76, .045, .22);
  for (let i = 0; i < 3; i++) box([M.accent, M.mint, M.blue][i], x - .23 + i * .23,
    y - .19, wall + .28, .14, .25, .12);
}

function roomShell(row, cfg) {
  const [cx, cz, w, d, h] = cfg.room, back = cz - d / 2;
  box(M.floor, cx, .06, cz, w, .12, d);
  // Three original 18 cm walls: the entire front and the front half of the roof are omitted.
  for (const side of [-1, 1]) {
    box(M.wall, cx + side * (w / 2 - .09), (.12 + h) / 2, cz, .18, h - .12, d);
    box(M.lining, cx + side * (w / 2 - .187), (.20 + h) / 2, cz + .035, .012, h - .20, d - .14);
    box(M.trim, cx + side * (w / 2 - .198), .23, cz + .08, .025, .12, d - .25);
  }
  // Window holes keep clean panes visible from both sides of the rear wall.
  const y0 = cfg.wy - .305, y1 = cfg.wy + .305;
  box(M.wall, cx, (.12 + y0) / 2, back + .09, w, y0 - .12, .18);
  box(M.wall, cx, (y1 + h) / 2, back + .09, w, h - y1, .18);
  let left = cx - w / 2;
  for (const x of cfg.windows) {
    const right = x - .355;
    box(M.wall, (left + right) / 2, cfg.wy, back + .09, right - left, .61, .18);
    left = x + .355;
    rearWindow(cfg, x);
  }
  box(M.wall, (left + cx + w / 2) / 2, cfg.wy, back + .09, cx + w / 2 - left, .61, .18);
  box(M.trim, cx, .23, back + .192, w - .42, .12, .025);
  // A narrow entrance apron connects the original slab to the catalog entrance edge.
  const front = row.d / 2;
  box(M.floor, row.entrance.x, .045, (front + cz + d / 2) / 2, 1.50, .09, front - cz - d / 2);
}

function roundMachine(x, z) {
  // Original plinth, upright, housing and circular face, measured independently.
  box(M.roof, x, .31, z, 2.17, .62, 1.705);
  const upright = x - .6975, housing = x + .465;
  roundedBox(M.frame, upright, 1.4725, z, .465, 1.705, 1.24, .025, { seg: 1, res: 2 });
  roundedBox(M.wall, housing, 1.12375, z, 1.085, 1.0075, 1.0075, .035, { seg: 1, res: 2 });
  cylinder(M.roof, housing, 1.24, z + .5425, .341, .093, { axis: 'z', seg: 20, res: 1 });
  cylinder(M.frame, housing, 1.24, z + .597, .263, .014, { axis: 'z', seg: 20, res: 1 });
  cylinder(M.steel, housing, 1.24, z + .609, .092, .016, { axis: 'z', seg: 12, res: 1 });
  for (let i = 0; i < 4; i++) {
    const t = Math.PI * (i / 2 + .25);
    cylinder(M.steel, housing + Math.cos(t) * .296, 1.24 + Math.sin(t) * .296,
      z + .594, .018, .012, { axis: 'z', seg: 6, res: 1 });
  }
  box(M.dark, upright, 1.78, z + .628, .31, .27, .025);
  stamp('control', upright, 1.78, z + .645, .27, .22);
  for (let i = 0; i < 3; i++) box(M.trim, upright, .93 + i * .085, z + .631, .27, .025, .018);
  box(M.red, upright + .12, 1.49, z + .638, .06, .06, .03);
  box(M.safety, x, .629, z + .70, 1.88, .018, .045);
  box(M.accent, x, .55, z + .860, 1.92, .045, .014);
  for (const side of [-1, 1]) box(M.steel, x + side * .87, .63, z - .59, .09, .025, .09);
  stamp('quality', x, .32, z + .859, .48, .23);
}

function originalRack(cfg) {
  const [x, z, width, green] = cfg.rack, tall = green || width > 2.2 ? 2.79 : 2.5575;
  for (const side of [-1, 1]) {
    const px = x + side * width / 2 - (cfg.roof === 'gable' && side < 0 ? .000025 : 0);
    box(M.roof, px, tall / 2, z, .1085, tall, .93);
  }
  for (const y of [.28675, 1.21675, 2.14675]) {
    box(M.frame, x, y, z, width, .1085, .93);
    for (let i = 0; i < 3; i++) {
      const px = x + (i - 1) * width * .28;
      if (green) {
        for (let j = 0; j < 3; j++) {
          box(M.glass, px, y + .34875, z + (j - 1) * .217, .5115, .558, .05425);
          box(M.frame, px, y + .34875, z + (j - 1) * .217 + .034, .025, .49, .012);
        }
      } else {
        roundedBox(M.carton, px, y + .33325, z, .5425, .527, .651, .012, { seg: 1, res: 2 });
        box(M.frame, px, y + .601, z, .055, .009, .60);
        box(M.light, px, y + .32, z + .332, .19, .105, .012);
        box(M.trim, px, y + .32, z + .341, .12, .019, .009);
      }
    }
    stamp('number', x, y, z + .474, .34, .085);
  }
  if (!green && width < 2.2) {
    box(M.floor, x, .19375, z + .5425, 2.48, .3875, 2.015);
    box(M.roof, x, .50375, z + 1.4725, 1.705, .2325, .62);
    box(M.safety, x, .626, z + 1.4725, 1.48, .012, .035);
  }
}

function assemblyTable(cfg) {
  const [x, z] = cfg.table;
  box(M.frame, x, .6355, z, 3.41, .341, 1.86);
  for (const side of [-1, 1]) {
    box(M.roof, x + side * 1.395, .2325, z, .2325, .465, 1.395);
    cylinder(M.roof, x, 1.705, z + side * .8525, .05425, 2.79, { axis: 'x', seg: 8, res: 10 });
    for (const end of [-1, 1]) box(M.steel, x + end * 1.34, 1.22, z + side * .8525, .05425, .86, .05425);
  }
  // Work on the original bench, rather than replacing its large mass with an aircraft.
  box(M.mint, x, .842, z, 1.63, .07, .79);
  box(M.frame, x, .94, z, 1.92, .15, .25);
  box(M.blue, x + .20, .912, z, .61, .04, 1.03);
  box(M.accent, x - .70, 1.02, z, .24, .19, .24);
  box(M.wood, x + 1.18, .843, z + .41, .35, .06, .44);
}

function entrance(row, cfg) {
  const x = row.entrance.x, front = row.d / 2, z = front - .10;
  // All supplied entrance z values are 7.5 cm outside the catalog rectangle.
  // Align the outward face with that rectangle, keeping x and the +z normal.
  const frameY = .90;
  for (const side of [-1, 1]) box(M.frame, x + side * .465, frameY, z, .08, 1.62, .08);
  box(M.frame, x, 1.67, z, 1.01, .08, .08);
  box(M.door, x, .87, z + .045, .85, 1.50, .06);
  box(M.glass, x, 1.09, front - .018, .67, .89, .025);
  for (const side of [-1, 0, 1]) box(M.brass, x + side * .255, 1.09, front - .0015, .018, .89, .003);
  box(M.steel, x + .248, .87, front - .025, .035, .035, .046);
  box(M.roof, x, 1.80, front - .25, 1.35, .10, .50);
  for (let i = 0; i < 7; i++) box(i % 2 ? M.frame : M.accent, x - .57 + i * .19,
    1.745, front - .025, .18, .025, .035);
  for (const side of [-1, 1]) beam(M.steel, [x + side * .44, 1.56, z - .01],
    [x + side * .44, 1.748, front - .045], .025);
  box(M.frame, x, .115, front - .27, 1.34, .05, .54);
  box(M.safety, x, .144, front - .045, 1.22, .008, .045);
  box(M.steel, x - .35, 1.63, z + .055, .16, .11, .04);
  box(M.light, x - .35, 1.63, z + .081, .12, .065, .012);
  stamp('work', x, 1.36, front - .002, .37, .13);
  // Number plate has a real bracket connected to the original door jamb.
  box(M.trim, x + .68, 1.56, z, .35, .18, .06);
  stamp('number', x + .68, 1.56, z + .035, .32, .15);
}

function fasciaSign(cfg) {
  const [, , rz, , , rd] = cfg.roofBox, z = rz + rd / 2 + .035;
  const x = cfg.signX, y = cfg.signY, w = cfg.signW;
  roundedBox(M.trim, x, y, z, w + .10, .48, .075, .022, { seg: 1, res: 5 });
  stamp('main', x, y, z + .043, w, .40);
  for (const side of [-1, 1]) {
    const sx = x + side * (w / 2 - .16);
    let top;
    if (cfg.roof === 'curve') top = curveY(cfg, sx) - .06;
    else if (cfg.roof === 'gable') top = 2.59;
    else {
      const [cx, cy, , rw, rh] = cfg.roofBox, bay = rw / 3;
      const t = ((sx - cx + rw / 2) / bay) % 1;
      top = cy - rh / 2 + .035 + t * (rh - .035) - .04;
    }
    beam(M.steel, [sx, y + .23, z - .028], [sx, top, z - .028], .025);
    box(M.steel, sx, top + .012, z - .041, .07, .045, .14);
  }
}

function wallServices(row, cfg) {
  const [cx, cz, w, d, h] = cfg.room, back = cz - d / 2;
  // A shallow exterior condenser fits inside the original 22.5 cm sill projection.
  // Fan and grille face the rear street; steel brackets reach into the masonry.
  const x = cx + w / 2 - .67, z = back - .10, y = .78;
  box(M.frame, x, y, z, .76, .49, .18);
  box(M.dark, x - .13, y, z - .098, .35, .35, .008);
  cylinder(M.steel, x - .13, y, z - .104, .137, .014, { axis: 'z', seg: 12, res: 1 });
  for (let i = 0; i < 4; i++) box(M.frame, x - .13, y - .11 + i * .073, z - .114, .32, .012, .008);
  for (let i = 0; i < 4; i++) box(M.trim, x + .23, y - .12 + i * .08, z - .098, .12, .016, .008);
  for (const side of [-1, 1]) box(M.steel, x + side * .27, y - .28, back - .05, .055, .08, .13);
  beam(M.trim, [x + .36, y - .12, z], [x + .36, .09, z], .026);
  beam(M.trim, [x + .36, .09, z], [x + .44, .09, z - .07], .026);
  const meterX = cx - w / 2 + .58;
  box(M.trim, meterX, .96, back - .055, .30, .39, .12);
  box(M.frame, meterX, 1.04, back - .121, .19, .17, .012);
  stamp('number', meterX, .84, back - .122, .22, .09, '-z');
  beam(M.trim, [meterX, 1.16, back - .019], [meterX, 1.54, back - .019], .042);
  for (const side of [-1, 1]) {
    const px = cx + side * (w / 2 - .208), pz = back + .21;
    cylinder(M.trim, px, h / 2, pz, .03, h - .28, { seg: 8, res: 10 });
    for (const yy of [.42, h - .30]) box(M.steel, px, yy, pz, .085, .035, .085);
  }
  // Work lights attach directly below the retained roof strip.
  for (const px of [cx - w * .21, cx + w * .21]) {
    const [, , rz] = cfg.roofBox;
    const top = Math.min(roofY(cfg, px - .35, rz), roofY(cfg, px + .35, rz)) - .14;
    box(M.steel, px, top - .025, rz, .70, .045, .18);
    box(M.light, px, top - .054, rz, .60, .016, .12);
    for (const side of [-1, 1]) {
      const sx = px + side * .25;
      beam(M.steel, [sx, top - .01, rz], [sx, roofY(cfg, sx, rz) - .035, rz], .018);
    }
  }
}

function roofVent(row, cfg) {
  const [cx, cy, cz, w, h] = cfg.roofBox;
  // A vent near an eave stays below the source ridge height.
  let x = cx + w * .43, z = cz;
  if (cfg.roof === 'gable') { x = cx + w * .32; z = cz + .82; }
  else if (cfg.roof === 'saw') x = cx + w * .22;
  const y = roofY(cfg, x, z);
  const height = Math.min(.17, row.h - y - .025);
  box(M.steel, x, y + height / 2 - .025, z, .40, height, .31);
  box(M.trim, x, y + height - .045, z, .46, .04, .37);
  for (let i = 0; i < 3; i++) box(M.dark, x, y + .02 + i * .035, z + .16, .29, .012, .014);
}

function plant(x, z) {
  cylinder(M.pot, x, .23, z, .16, .30, { seg: 8, res: 1 });
  cylinder(M.dark, x, .386, z, .125, .014, { seg: 8, res: 1 });
  beam(M.leaf, [x, .39, z], [x, .82, z], .022);
  for (const [dx, dz, angle] of [[-.11, 0, -28], [.11, .02, 27], [0, -.09, -8]]) {
    const p = box(M.leaf, x + dx, .63, z + dz, .24, .075, .14);
    transform(p, { rotZ: angle, about: [x + dx, .63, z + dz] });
  }
  box(M.leaf, x, .82, z, .12, .15, .12);
}

function bin(x, z) {
  roundedBox(M.mint, x, .39, z, .34, .56, .34, .025, { seg: 1, res: 1 });
  box(M.trim, x, .69, z, .38, .055, .38);
  box(M.dark, x, .70, z + .195, .17, .018, .012);
  stamp('recycle', x, .42, z + .176, .20, .17);
}

function bench(x, z) {
  for (const side of [-1, 1]) box(M.steel, x + side * .43, .31, z, .065, .39, .28);
  for (let i = 0; i < 3; i++) box(M.wood, x, .54, z - .10 + i * .10, 1.08, .065, .085);
  box(M.wood, x, .78, z - .135, 1.08, .32, .06);
  for (const side of [-1, 1]) box(M.steel, x + side * .43, .73, z - .135, .045, .39, .045);
}

function details(row, cfg, code) {
  const [cx, cz, w, d] = cfg.room, front = cz + d / 2, back = cz - d / 2;
  for (const x of cfg.plants) {
    // Little pads connect the planters to the slab, inside the catalog rectangle.
    box(M.floor, x, .04, front + .15, .46, .08, .50);
    plant(x, front + .15);
  }
  bin(cfg.binX, front - .28);
  bench(code === '060' ? 5.68 : code === '057' ? .32 : .20, back + .71);
  // A small chart on the rear wall and an extinguisher mounted to its side.
  const px = cx + w * .29;
  box(M.frame, px, 1.31, back + .205, .65, .43, .035);
  stamp('quality', px, 1.31, back + .228, .59, .36);
  cylinder(M.red, px - .49, .54, back + .32, .075, .42, { seg: 10, res: 1 });
  box(M.steel, px - .49, .77, back + .32, .12, .035, .055);
  box(M.trim, px - .49, .40, back + .28, .16, .055, .20);
  // Restrained floor joints and work-zone bands leave the original empty bay legible.
  for (const z of [front - .65, back + d * .47]) {
    box(M.safety, cx + .45, .126, z, Math.min(2.2, w * .25), .008, .028);
  }
  for (const x of [cx - w * .16, cx + w * .17]) box(M.lining, x, .122, cz, .012, .003, d - .32);
  const dx = row.entrance.x + .68, dz = row.d / 2 - .24;
  box(M.floor, dx, .04, dz, .45, .08, .48);
}

function materialSet(cfg) {
  return [
    mat('Original warm cream render', WALL), mat('Slightly lighter warm inner render', mix(WALL, P.cream, .12)),
    mat('Original blue teal roof strips', ROOF), mat('Teal painted fittings', mix(ROOF, P.teal, .42)),
    mat('Cream frames and original uprights', P.cream.map((v, i) => v * [1, .94872, .84579][i])),
    mat('Original clean green glazing', GLASS),
    mat('Original warm concrete floor', FLOOR), mat('Brushed steel fittings', mix(P.steel, P.navy, .42)),
    mat('Dark machine recess', P.charcoal), mat('Mint enamel', P.mint), mat('Factory accent', cfg.accent),
    { name: 'Shared oak work surfaces', texture: 1 },
    mat('Original warm kraft cartons', P.brass.map((v, i) => v * [.76214, .58523, .375][i])),
    mat('Warm work lights', P.ivory), { name: 'Korean factory name and labels', texture: 0 },
    mat('Terracotta pots', P.clay), mat('Green foliage', P.sage.map((v, i) => v * [.60, .74, .55][i])),
    mat('Safety yellow', P.butter),
    mat('Rubber feet', P.charcoal), mat('Factory blue enamel', P.navy), mat('Signal red', P.clay), mat('Brass handles', P.brass),
    mat('Original deep green door', P.teal.map((v, i) => v * [.29167, .37640, .32955][i])),
  ];
}

export default async function make(row) {
  const code = String(row.short ?? row.id).match(/fac-mf-(\d+)/)?.[1], cfg = CONFIG[code];
  if (!cfg) throw new Error(`bld033: unknown model ${row.short ?? row.id}`);
  roomShell(row, cfg);
  if (cfg.roof === 'curve') curvedRoof(cfg);
  else if (cfg.roof === 'gable') gableRoof(row, cfg);
  else sawtoothRoof(cfg);
  if (cfg.machine) roundMachine(...cfg.machine);
  if (cfg.rack) originalRack(cfg);
  if (cfg.table) assemblyTable(cfg);
  entrance(row, cfg);
  fasciaSign(cfg);
  wallServices(row, cfg);
  roofVent(row, cfg);
  details(row, cfg, code);
  return { materials: materialSet(cfg), textures: [await signAtlas(row, code.slice(-2)),
    await woodTexture('oak', { size: 128, seed: 331, marks: false })], bake: { strength: .15 } };
}
