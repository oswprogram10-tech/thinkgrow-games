import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { garageTextures } from './_bundle-bld323-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 8 };
const floorY = .18;

function polygon(material, vertices, wanted) {
  let p = vertices.filter((v, i) => !vertices.slice(0, i).some(q => Math.hypot(...v.map((n, k) => n - q[k])) < 1e-8));
  if (p.length < 3) return;
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
  if (wanted && n.reduce((s, v, i) => s + v * wanted[i], 0) < 0) {
    p = [...p].reverse(); n = cross(sub(p[1], p[0]), sub(p[2], p[0]));
  }
  const length = Math.hypot(...n);
  if (length < 1e-9) return;
  n = n.map(v => v / length);
  const indices = [];
  for (let i = 1; i < p.length - 1; i++) indices.push(0, i, i + 1);
  allParts().push({ material, positions: p.flat(), normals: p.flatMap(() => n),
    uvs: p.flatMap(v => [v[0] + v[2], v[1] + v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...p.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...p.map(v => v[k]))) } });
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function atlas(material, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th, (u + rw) / tw, v / th, u / tw, v / th];
}

function tire(M, x, y, z) {
  const segments = 12, positions = [], normals = [], uvs = [], indices = [];
  for (const face of ['outer', 'inner', 'top', 'bottom']) {
    const start = positions.length / 3, rings = face === 'outer' ? 4 : 2;
    const outerRadius = [.305, .33, .33, .305], outerY = [-.095, -.065, .065, .095];
    for (let ring = 0; ring < rings; ring++) for (let i = 0; i <= segments; i++) {
      const a = i * Math.PI * 2 / segments, c = Math.cos(a), s = Math.sin(a);
      const side = face === 'outer' || face === 'inner';
      const r = side ? (face === 'outer' ? outerRadius[ring] : .16) : (ring ? .305 : .16);
      const yy = face === 'outer' ? outerY[ring] : side ? (ring ? .095 : -.095) : (face === 'top' ? .095 : -.095);
      const sign = face === 'inner' || face === 'bottom' ? -1 : 1;
      positions.push(x + r * c, y + yy, z + r * s);
      const bevelY = face === 'outer' ? (ring === 0 ? -.64 : ring === 3 ? .64 : 0) : 0;
      const radial = Math.sqrt(1 - bevelY * bevelY);
      normals.push(...(side ? [c * sign * radial, bevelY, s * sign * radial] : [0, sign, 0])); uvs.push(i / segments, ring / (rings - 1));
    }
    for (let ring = 0; ring < rings - 1; ring++) for (let i = 0; i < segments; i++) {
      const a = start + ring * (segments + 1) + i, b = a + segments + 1;
      const flip = face === 'inner' || face === 'top';
      indices.push(...(flip ? [a, b + 1, b, a, a + 1, b + 1] : [a, b, b + 1, a, b + 1, a + 1]));
    }
  }
  allParts().push({ material: M.dark, positions, normals, uvs, indices,
    box: { min: [x - .33, y - .095, z - .33], max: [x + .33, y + .095, z + .33] } });
}

// Plans follow the original measured slabs and overhangs, rather than filling
// the entire catalog envelope with walls or an extra paved base.
function form(row, B) {
  const bw = row.w - (B ? 1.7 : .3), bd = row.d - (B ? .39 : .482);
  const cx = B ? -.7 : 0, cz = B ? -.045 : -.046;
  const f = { B, bw, bd, cx, cz, left: cx - bw / 2, right: cx + bw / 2,
    front: cz + bd / 2, back: cz - bd / 2, top: B ? 3.83 : 3.33,
    peak: B ? row.h : row.h - .0683,
    roofLeft: cx - (bw + .3) / 2, roofRight: cx + (bw + .3) / 2,
    roofBack: -row.d / 2 + (B ? 0 : .045), roofFront: row.d / 2 - (B ? .09 : .137) };
  f.bays = [-1, 0, 1].map(i => cx + i * bw / 3);
  if (B) {
    const officeDepth = bd * .75, ox = row.entrance.x;
    f.office = { x: ox, left: ox - .7, right: ox + .7, back: cz - officeDepth / 2, front: cz + officeDepth / 2,
      depth: officeDepth, top: 2.38 };
    if (Math.abs(f.office.front + .15 - row.entrance.z) > .00002) throw Error('Office entrance no longer matches original plan');
  }
  return f;
}

function materialsFor(kind, B) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name: `bld323-${name}`, color, ...extra }) - 1;
  const accent = kind === 'road' ? (B ? [.08, .17, .28, 1] : [.1384, .2623, .227, 1])
    : (B ? [.085, .21, .36, 1] : [.09, .29, .31, 1]);
  add('wall', B ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('inner', rgb(P.cream)); add('trim', [.9473, .8714, .7084, 1]);
  add('roof', [.1221, .1779, .2016, 1]); add('roofEdge', [.118, .172, .195, 1]);
  add('stone', [.5776, .521, .4125, 1]); add('floor', [.66, .60, .48, 1]);
  add('marking', [.84, .56, .14, 1]); add('accent', accent); add('door', accent);
  add('glass', [.3467, .624, .5583, 1]); add('metal', rgb(P.charcoal, .54));
  add('dark', rgb(P.charcoal, .35)); add('steel', rgb(P.steel, .56));
  add('gold', [.6584, .4397, .147, 1]); add('safety', rgb(B ? [221, 120, 44] : [239, 135, 45]));
  add('blue', rgb(B ? [48, 104, 151] : [62, 135, 157]));
  add('paper', rgb(P.cream)); add('curtain', rgb(B ? P.peach : P.ivory));
  add('leaf', rgb(P.sage, .44)); add('leafLight', rgb(P.mint, .56));
  add('pot', rgb(B ? P.teal : P.clay, .73)); add('light', rgb(P.butter));
  add('red', rgb([183, 57, 44]));
  add('screen', rgb(P.sky, .68));
  add('names', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

function window(M, x, y, z, w, h, angle, scene = 0) {
  local(x, y, z, angle, () => {
    box(M.glass, 0, 0, .028, w - .13, h - .13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .0325), 0, .025, .065, h, .075);
      box(M.trim, 0, s * (h / 2 - .0325), .025, w - .13, .065, .075);
    }
    box(M.trim, 0, 0, .067, .035, h - .13, .024);
    box(M.trim, 0, -.0475, .067, w - .13, .035, .024);
    box(M.trim, 0, -h / 2 - .005, .05, w + .09, .07, .14);
    for (const s of [-1, 1]) decal(M.curtain, s * (w / 2 - .115), .015, .056, .055, h - .20, '+z');
    // Flat silhouettes behind the projecting bars read as supplies on an inner sill;
    // the original jade pane remains an uninterrupted, opaque sheet of glass.
    box(M.wood, 0, -h / 2 + .12, .052, w - .22, .035, .012);
    if (scene % 2) {
      decal(M.pot, w * .17, -h / 2 + .20, .061, .09, .14, '+z');
      decal(M.leaf, w * .17, -h / 2 + .31, .062, .13, .16, '+z');
    } else for (let i = 0; i < 3; i++) {
      decal([M.blue, M.safety, M.paper][i], (-.24 + i * .24) * w, -h / 2 + .25, .061, w * .15, .23 + i % 2 * .04, '+z');
    }
  });
}

function sideWall(M, x, f, holes, angle) {
  // Openings are cut through the wall, so glazing is never coincident with plaster.
  let start = f.back;
  const draw = (a, b, low, high) => {
    if (b - a > .0001 && high - low > .0001) box(M.wall, x, (low + high) / 2, (a + b) / 2, .16, high - low, b - a);
  };
  for (const hole of [...holes].sort((a, b) => a.z - b.z)) {
    const a = hole.z - hole.w / 2, b = hole.z + hole.w / 2;
    draw(start, a, floorY, f.top);
    draw(a, b, floorY, hole.y - hole.h / 2); draw(a, b, hole.y + hole.h / 2, f.top);
    window(M, x + (angle === 90 ? .08 : -.08), hole.y, hole.z, hole.w, hole.h, angle, hole.scene);
    start = b;
  }
  draw(start, f.front, floorY, f.top);
}

function shell(M, f, row) {
  box(M.stone, f.cx, .09, f.cz, f.bw, .18, f.bd);
  box(M.floor, f.cx, .186, f.cz, f.bw - .32, .012, f.bd - .30);
  box(M.wall, f.cx, (floorY + f.top) / 2, f.back + .06, f.bw - .32, f.top - floorY, .15);
  box(M.inner, f.cx, (floorY + f.top - .10) / 2, f.back + .141, f.bw - .32, f.top - floorY - .10, .012);
  sideWall(M, f.left + .08, f, [], -90);
  sideWall(M, f.right - .08, f, f.B ? [] : [-.7, 1.45].map((z, i) => ({ z, y: 1.55, w: .82, h: .86, scene: i })), 90);
  // Original 140 mm posts, three open bays, and three slim shutter rails per bay.
  for (let i = 0; i < 4; i++) {
    const x = f.left + f.bw * i / 3;
    box(M.trim, x, (floorY + f.top) / 2, f.front - .07, .14, f.top - floorY, .14);
    box(M.gold, x, .39, f.front + .008, .145, .30, .016);
    box(M.metal, x, .222, f.front + .018, .147, .045, .018);
  }
  box(M.wall, f.cx, f.top - .105, f.front - .05, f.bw, .45, .15);
  for (const x of f.bays) for (let j = 0; j < 3; j++) box(M.roof, x, f.top - .155 - j * .12,
    f.front + .03, f.bw / 3 - .25, .07, .07);
  for (const x of f.bays) box(M.marking, x, .204, f.cz, .06, .012, f.bd - .35);
  for (let i = 0; i < 3; i++) {
    const x = f.bays[i];
    box(M.accent, x, f.top - .57, f.front + .035, .62, .20, .06);
    atlas(M.labels, [i === 2 ? 0 : i * 128, i === 2 ? 192 : 32, 128, 32], x, f.top - .57, f.front + .073, .56, .14);
  }
  for (const x of [f.cx - f.bw * .31, f.cx + f.bw * .31]) {
    box(M.metal, x, f.top - .37, f.front - .04, .49, .08, .17);
    box(M.light, x, f.top - .418, f.front - .035, .39, .016, .11);
  }
  // Exposed low plinth stays on the original slab, with no surrounding paving.
  for (const x of [f.left - .006, f.right + .006]) box(M.stone, x, .24, f.cz, .012, .12, f.bd);
  box(M.stone, f.cx, .24, f.back - .022, f.bw, .12, .016);
}

function gableRoof(M, f, row) {
  const x0 = f.roofLeft, x1 = f.roofRight, z0 = f.roofBack, z1 = f.roofFront;
  const eave = f.top, peak = f.peak, mid = f.cz;
  polygon(M.roof, [[x0, eave, z1], [x0, peak, mid], [x1, peak, mid], [x1, eave, z1]], [0, 1, 0]);
  polygon(M.roof, [[x1, eave, z0], [x1, peak, mid], [x0, peak, mid], [x0, eave, z0]], [0, 1, 0]);
  polygon(M.roofEdge, [[x1, eave - .10, z1], [x1, peak - .10, mid], [x0, peak - .10, mid], [x0, eave - .10, z1]], [0, -1, 0]);
  polygon(M.roofEdge, [[x0, eave - .10, z0], [x0, peak - .10, mid], [x1, peak - .10, mid], [x1, eave - .10, z0]], [0, -1, 0]);
  for (const [x, normal] of [[x0, [-1, 0, 0]], [x1, [1, 0, 0]]]) polygon(M.roof,
    [[x, eave - .10, z0], [x, eave - .10, z1], [x, eave, z1], [x, peak, mid], [x, eave, z0]], normal);
  for (const z of [z0, z1]) box(M.roof, f.cx, eave - .05, z, row.w, .10, .025);
  // The source has a six-sided ridge cap; its highest corners set catalog height.
  const cap = [];
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3;
    cap.push([row.h - .0433 + Math.sin(a) * (.0433 / Math.sin(Math.PI / 3)), mid + Math.cos(a) * .05]);
  }
  for (let i = 0; i < 6; i++) {
    const a = cap[i], b = cap[(i + 1) % 6];
    polygon(M.roof, [[x0, ...a], [x1, ...a], [x1, ...b], [x0, ...b]]);
  }
  polygon(M.roof, cap.map(p => [x0, ...p]), [-1, 0, 0]);
  polygon(M.roof, cap.map(p => [x1, ...p]), [1, 0, 0]);
  for (const z of [-row.d / 2 + .045, row.d / 2 - .137]) box(M.roof, f.cx, 3.28, z, row.w, .12, .09);
}

function barrelRoof(M, f) {
  const steps = 32, profile = [], rise = f.peak - f.top;
  for (let i = 0; i <= steps; i++) {
    const a = Math.PI - i * Math.PI / steps;
    profile.push([f.cx + (f.bw + .3) / 2 * Math.cos(a), f.top + rise * Math.sin(a)]);
  }
  for (const underside of [false, true]) {
    const positions = [], normals = [], uvs = [], indices = [], offset = underside ? -.10 : 0;
    for (let i = 0; i <= steps; i++) {
      const a = Math.PI - i * Math.PI / steps, [x, y] = profile[i];
      const n = [Math.cos(a) / ((f.bw + .3) / 2), Math.sin(a) / rise, 0];
      const len = Math.hypot(...n), sign = underside ? -1 : 1;
      for (const z of [f.roofBack, f.roofFront]) {
        positions.push(x, y + offset, z); normals.push(...n.map(v => sign * v / len)); uvs.push(x, z);
      }
    }
    for (let i = 0; i < steps; i++) {
      const a = i * 2, b = a + 2;
      indices.push(...(underside ? [a, b, b + 1, a, b + 1, a + 1] : [a, a + 1, b + 1, a, b + 1, b]));
    }
    allParts().push({ material: underside ? M.roofEdge : M.roof, positions, normals, uvs, indices,
      box: { min: [f.roofLeft, f.top + offset, f.roofBack], max: [f.roofRight, f.peak + offset, f.roofFront] } });
  }
  // Solid cream arch ends are original landmarks, above the open garage bays.
  for (const [z, normal] of [[f.roofFront, [0, 0, 1]], [f.roofBack, [0, 0, -1]]]) {
    const insideZ = z + (normal[2] > 0 ? -.13 : .13), low = f.top - .025;
    polygon(M.trim, [[f.roofLeft, low, z], [f.roofRight, low, z],
      ...[...profile].reverse().map(([x, y]) => [x, y, z])], normal);
    polygon(M.inner, [[f.roofLeft, f.top - .12, insideZ], [f.roofRight, f.top - .12, insideZ],
      ...[...profile].reverse().map(([x, y]) => [x, y - .10, insideZ])], normal.map(v => -v));
    polygon(M.trim, [[f.roofLeft, low, z], [f.roofLeft, low, insideZ],
      [f.roofRight, low, insideZ], [f.roofRight, low, z]], [0, -1, 0]);
  }
  for (const x of [f.roofLeft + .035, f.roofRight - .035]) box(M.roof, x, f.top - .055,
    (f.roofFront + f.roofBack) / 2, .07, .11, f.roofFront - f.roofBack);
}

function signboard(M, f, row, kind) {
  const index = (kind === 'snow' ? 2 : 0) + Number(f.B), y = f.top + .025, w = 1.94, h = .75;
  const front = row.d / 2;
  // The original board stands in front of the roof edge. Brackets bridge to the beam.
  for (const s of [-1, 1]) box(M.metal, f.cx + s * .69, f.top - .12,
    (f.front + .025 + front - .09) / 2, .045, .26, front - .09 - f.front - .025);
  box(M.accent, f.cx, y, front - .061, w, h, .10);
  atlas(M.names, [index % 2 * 256, Math.floor(index / 2) * 128, 256, 128],
    f.cx, y, front - .005, w - .07, h - .045, '+z', 512, 256);
  for (const s of [-1, 1]) {
    box(M.gold, f.cx, y + s * (h / 2 - .012), front - .025, w + .025, .025, .05);
    box(M.gold, f.cx + s * w / 2, y, front - .025, .025, h, .05);
  }
}

function lamp(M, x, y, z) {
  box(M.metal, x, y, z + .035, .13, .20, .07);
  box(M.light, x, y, z + .078, .08, .13, .016);
  box(M.metal, x, y + .115, z + .04, .18, .03, .12);
}

function entrance(M, f, row) {
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected garage entrance normal');
  const x = row.entrance.x, z = row.entrance.z, B = f.B, w = B ? .56 : .65, h = B ? 1.52 : 1.60;
  const wallZ = B ? f.office.front : f.front + .05;
  if (!B) {
    const l = x - .53, r = x + .53, dl = x - w / 2 - .075, dr = x + w / 2 + .075;
    for (const [a, b] of [[l, dl], [dr, r]]) box(M.wall, (a + b) / 2, 1.53, wallZ - .09, b - a, 2.70, .18);
    box(M.wall, x, 2.39, wallZ - .09, dr - dl, .98, .18);
  }
  // Deep original jamb returns connect the entrance plane to its wall.
  const depth = z - wallZ + .05;
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 + .04), floorY + h / 2 + .04,
    wallZ + depth / 2 - .025, .075, h + .08, depth);
  box(M.trim, x, floorY + h + .055, wallZ + depth / 2 - .025, w + .155, .075, depth);
  box(M.door, x, floorY + h / 2, z - .030, w, h, .06);
  // A narrow threshold joins the door return to the original floor slab.
  const thresholdBack = B ? f.office.front + .075 : f.front;
  box(M.stone, x, .165, (thresholdBack + z + .014) / 2, w + .15, .03, z + .014 - thresholdBack);
  for (const dx of [-.30, 0, .30]) box(M.gold, x + dx * w, floorY + h / 2, z + .008, .018, h - .20, .012);
  const handleX = x + w * .29, handleY = floorY + h * .51;
  box(M.gold, handleX, handleY, z + .021, .024, .16, .024);
  for (const yy of [handleY - .07, handleY + .07]) box(M.gold, handleX, yy, z + .028, .024, .023, .038);
  box(M.stone, x, .04, z + (B ? .03 : -.01), w + .25, .08, B ? .34 : .10);
  box(M.trim, x, .12, z + .018, w + .16, .08, B ? .27 : .058);
  // Keep A's original front-most brass knob at the catalog edge.
  if (!B) cylinder(M.gold, handleX, handleY, row.d / 2 - .027, .027, .035, { seg: 12, res: 8 });
  const canopyFront = Math.min(row.d / 2 - .018, z + .19), canopyBack = wallZ - .035;
  box(M.accent, x, floorY + h + .30, (canopyFront + canopyBack) / 2, w + .31, .075, canopyFront - canopyBack);
  for (const s of [-1, 1]) box(M.gold, x + s * (w / 2 + .03), floorY + h + .21, wallZ + .035, .025, .12, .14);
  lamp(M, x + (B ? .47 : .43), B ? 1.91 : 2.35, wallZ);
  const plateX = B ? x - .44 : x, plateY = B ? 2.15 : 2.57;
  box(M.accent, plateX, plateY, wallZ + .025, .40, .20, .05);
  atlas(M.labels, [B ? 128 : 0, 0, 128, 32], plateX, plateY, wallZ + .057, .35, .13);
}

function office(M, f) {
  const o = f.office, wy = 1.145, wh = .83, ww = .73;
  box(M.stone, o.x, .10, f.cz, 1.55, .16, o.depth + .15);
  const holes = [-1, 1].map((s, i) => ({ z: f.cz + s * o.depth * .27, y: wy, w: ww, h: wh, scene: i }));
  const of = { back: o.back, front: o.front, top: o.top };
  sideWall(M, o.right - .08, of, holes, 90);
  sideWall(M, o.left + .08, of, holes, -90);
  // Rear windows keep the original paired narrow openings.
  const rearW = .396, rearH = .78, rearY = 1.22;
  let start = o.left + .16;
  for (const x of [o.x - .35, o.x + .35]) {
    const left = x - rearW / 2, right = x + rearW / 2;
    if (left > start) box(M.wall, (start + left) / 2, 1.28, o.back + .075, left - start, 2.2, .15);
    box(M.wall, x, .505, o.back + .075, rearW, .65, .15);
    box(M.wall, x, 1.995, o.back + .075, rearW, .77, .15);
    window(M, x, rearY, o.back, rearW, rearH, 180, 1);
    start = right;
  }
  if (start < o.right - .16) box(M.wall, (start + o.right - .16) / 2, 1.28, o.back + .075, o.right - .16 - start, 2.2, .15);
  // Front staff-door opening stays real, rather than a door pasted on a solid wall.
  const dw = .71;
  for (const s of [-1, 1]) box(M.wall, o.x + s * (.54 + dw / 2) / 2, 1.28, o.front - .075, .54 - dw / 2, 2.2, .15);
  box(M.wall, o.x, 2.115, o.front - .075, dw, .53, .15);
  box(M.roof, o.x, 2.445, f.cz, 1.8, .13, o.depth + .4);
  // Original 100 mm parapet, with a narrow cream coping rather than a pale roof.
  for (const x of [o.x - .90, o.x + .90]) box(M.wall, x, 2.52, f.cz, .10, .28, o.depth + .4);
  for (const z of [o.back - .20, o.front + .20]) box(M.wall, o.x, 2.52, z, 1.8, .28, .10);
  for (const x of [o.x - .90, o.x + .90]) box(M.trim, x, 2.67, f.cz, .10, .02, o.depth + .4);
  box(M.metal, o.x + .37, 2.58, o.back + .52, .48, .14, .42);
  box(M.roof, o.x + .37, 2.67, o.back + .52, .56, .04, .49);
  for (let i = 0; i < 4; i++) box(M.steel, o.x + .20 + i * .11, 2.58, o.back + .30, .025, .08, .018);
  box(M.wood, o.x, .87, o.back + .52, 1.05, .08, .46);
  for (const x of [o.x - .44, o.x + .44]) box(M.metal, x, .52, o.back + .52, .055, .70, .34);
  box(M.metal, o.x + .12, 1.13, o.back + .49, .36, .30, .04);
  box(M.screen, o.x + .12, 1.13, o.back + .515, .30, .23, .014);
}

function plant(M, x, z, scale = 1) {
  const y = floorY;
  cylinder(M.pot, x, y + .14 * scale, z, .15 * scale, .28 * scale, { seg: 8, res: 8 });
  cylinder(M.pot, x, y + .29 * scale, z, .17 * scale, .04 * scale, { seg: 8, res: 8 });
  cylinder(M.dark, x, y + .314 * scale, z, .14 * scale, .008, { seg: 8, res: 8 });
  box(M.wood, x, y + .40 * scale, z, .022, .19 * scale, .022);
  for (let i = 0; i < 3; i++) roundedBox(i % 2 ? M.leafLight : M.leaf,
    x + Math.cos(i * 2.4) * .07 * scale, y + (.47 + i % 2 * .10) * scale,
    z + Math.sin(i * 2.4) * .06 * scale, .26 * scale, .25 * scale, .19 * scale, .045 * scale, soft);
}

function bin(M, x, z, recycling) {
  roundedBox(recycling ? M.blue : M.accent, x, floorY + .30, z, .35, .60, .32, .025, soft);
  box(M.metal, x, floorY + .615, z, .39, .04, .35);
  atlas(M.labels, [recycling ? 0 : 128, 96, 128, 32], x, floorY + .37, z + .168, .29, .075);
}

function bench(M, x, z, w = 1.1) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * w * .36, floorY + .21, z, .055, .42, .33);
    box(M.metal, x + s * w * .36, floorY + .58, z - .13, .045, .42, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floorY + .445, z - .105 + i * .105, w, .055, .085, { uv: .8 });
  for (let i = 0; i < 2; i++) box(M.wood, x, floorY + .62 + i * .12, z - .13, w, .075, .035, { uv: .8 });
}

function cone(M, x, z, s = 1) {
  const y = floorY;
  box(M.dark, x, y + .035 * s, z, .35 * s, .07 * s, .35 * s);
  // A tapered eight-sided cone keeps the recognisable silhouette and reflective band.
  const levels = [[.07, .13], [.27, .09], [.35, .072], [.51, .035]];
  for (let j = 0; j < levels.length - 1; j++) for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, b = (i + 1) * Math.PI / 4, [lo, r0] = levels[j], [hi, r1] = levels[j + 1];
    polygon(j === 1 ? M.paper : M.safety, [
      [x + Math.cos(a) * r0 * s, y + lo * s, z + Math.sin(a) * r0 * s],
      [x + Math.cos(b) * r0 * s, y + lo * s, z + Math.sin(b) * r0 * s],
      [x + Math.cos(b) * r1 * s, y + hi * s, z + Math.sin(b) * r1 * s],
      [x + Math.cos(a) * r1 * s, y + hi * s, z + Math.sin(a) * r1 * s],
    ], [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)]);
  }
}

function toolsAndBench(M, f, kind) {
  const x = f.cx + f.bw * .25, z = f.back + .24;
  for (const dx of [-.44, .44]) box(M.metal, x + dx, 1.43, f.back + .163, .055, .28, .075);
  box(M.accent, x, 1.43, z, 1.12, 1.22, .12);
  for (const s of [-1, 1]) box(M.steel, x + s * .44, 1.43, z + .073, .025, 1.1, .02);
  for (let i = 0; i < 4; i++) {
    const tx = x - .39 + i * .26;
    box(M.wood, tx, 1.49, z + .09, .035, .97, .035);
    roundedBox(kind === 'snow' ? M.blue : M.steel, tx, 1.04, z + .115, kind === 'snow' ? .23 : .17, .22, .055, .016, soft);
    box(M.gold, tx, 1.79, z + .12, .12, .025, .04);
  }
  const wx = f.cx - f.bw * .24, wz = f.back + .55;
  for (const s of [-1, 1]) box(M.metal, wx + s * .65, .60, wz, .06, .84, .52);
  box(M.wood, wx, 1.05, wz, 1.5, .10, .68);
  box(M.wood, wx, .40, wz, 1.35, .065, .50);
  roundedBox(M.blue, wx - .24, 1.24, wz, .47, .28, .31, .025, soft);
  box(M.metal, wx - .24, 1.405, wz, .21, .045, .08);
  for (let i = 0; i < 3; i++) box([M.safety, M.paper, M.blue][i], wx + .25 + i * .13, 1.22, wz + .03, .09, .23, .15);
  box(M.accent, wx, 1.92, f.back + .16, 1.10, .54, .055);
  atlas(M.labels, [0, 160, 128, 32], wx, 2.04, f.back + .194, .86, .16);
  box(M.paper, wx, 1.83, f.back + .194, .88, .18, .012);
  for (let i = 0; i < 3; i++) box(M.blue, wx, 1.78 + i * .047, f.back + .204, .71 - i * .13, .012, .008);
  // An overhead work light hangs from the existing roof rather than floating.
  const ly = f.top + .28, roofY = f.B ? f.peak - .10 : f.peak - .10;
  for (const dx of [-.42, .42]) box(M.metal, f.cx + dx, (ly + roofY) / 2, f.cz, .025, roofY - ly, .025);
  box(M.metal, f.cx, ly, f.cz, 1.05, .06, .18);
  box(M.light, f.cx, ly - .04, f.cz, .93, .02, .12);
}

function roadEquipment(M, f) {
  const x = f.bays[1] + .25, z = f.front - 1.38;
  for (const dx of [-.48, .48]) for (const dz of [-.28, .28]) {
    cylinder(M.dark, x + dx, floorY + .15, z + dz, .15, .10, { axis: 'x', seg: 10, res: 8 });
    cylinder(M.steel, x + dx + .057, floorY + .15, z + dz, .065, .018, { axis: 'x', seg: 8, res: 8 });
  }
  box(M.metal, x, floorY + .30, z, 1.12, .09, .77);
  roundedBox(M.safety, x, floorY + .64, z, 1.04, .61, .68, .035, soft);
  box(M.roof, x, floorY + .97, z, 1.10, .06, .74);
  for (let i = 0; i < 3; i++) {
    box(M.gold, x, floorY + .47 + i * .16, z + .351, .90, .016, .014);
    box(M.steel, x + .25, floorY + .51 + i * .16, z + .37, .23, .025, .025);
  }
  for (const dx of [-.49, .49]) box(M.metal, x + dx, floorY + .93, z - .30, .035, .34, .035);
  box(M.metal, x, floorY + 1.10, z - .30, 1.02, .035, .035);
  atlas(M.labels, [128, 64, 128, 32], x - .13, floorY + .83, z + .351, .49, .13);
  cone(M, f.bays[0] + .35, f.front - .82, .94);
  cone(M, f.bays[0] + .83, f.front - 1.0, .84);
  if (f.B) cone(M, f.bays[2] - .36, f.front - .76, 1.06);
  const tx = f.bays[2] + .24, tz = f.front - 2.65;
  for (let i = 0; i < 3; i++) tire(M, tx, floorY + .095 + i * .19, tz);
  // Low road patching machine, recognisable by its broad plate and push handle.
  const px = f.bays[2] - .20, pz = f.front - 1.08;
  box(M.metal, px, floorY + .06, pz, .68, .12, .79);
  roundedBox(M.safety, px, floorY + .30, pz, .49, .37, .49, .03, soft);
  box(M.roof, px, floorY + .53, pz - .04, .40, .10, .35);
  for (const s of [-1, 1]) {
    box(M.steel, px + s * .24, floorY + .67, pz - .27, .035, .76, .035);
    box(M.steel, px + s * .24, floorY + .35, pz - .24, .055, .055, .10);
  }
  box(M.dark, px, floorY + 1.04, pz - .27, .53, .045, .045);
}

function snowEquipment(M, f) {
  const x = f.bays[1] - .10, z = f.front - 1.48;
  for (const dx of [-.57, .57]) {
    cylinder(M.dark, x + dx, floorY + .27, z, .27, .14, { axis: 'x', seg: 12, res: 8 });
    cylinder(M.steel, x + dx + .079, floorY + .27, z, .12, .02, { axis: 'x', seg: 8, res: 8 });
  }
  box(M.metal, x, floorY + .34, z, 1.33, .12, .73);
  // A tapering salt hopper on its wheeled frame, not a generic storage box.
  for (const s of [-1, 1]) {
    polygon(M.blue, [[x - .43, floorY + .43, z + s * .23], [x + .43, floorY + .43, z + s * .23],
      [x + .70, floorY + 1.02, z + s * .42], [x - .70, floorY + 1.02, z + s * .42]], [0, 0, s]);
    polygon(M.blue, [[x + s * .43, floorY + .43, z - .23], [x + s * .43, floorY + .43, z + .23],
      [x + s * .70, floorY + 1.02, z + .42], [x + s * .70, floorY + 1.02, z - .42]], [s, 0, 0]);
  }
  box(M.inner, x, floorY + 1.055, z, 1.46, .07, .89);
  box(M.stone, x, floorY + 1.095, z, 1.24, .012, .68);
  box(M.paper, x, floorY + .77, z + .35, .84, .20, .08);
  atlas(M.labels, [0, 128, 128, 32], x, floorY + .77, z + .397, .78, .16);
  for (const s of [-1, 1]) box(M.metal, x + s * .52, floorY + 1.10, z - .37, .035, .24, .035);
  box(M.metal, x, floorY + 1.22, z - .37, 1.07, .035, .035);
  // Broad snow blade, curved in section, stored on a low wheeled stand.
  const px = f.bays[2] - .12, pz = f.front - 1.13, width = f.B ? 1.64 : 1.42;
  const section = [[.20, .12], [.40, .04], [.64, .14], [.76, .28]];
  for (let i = 0; i < section.length - 1; i++) {
    const [a, az] = section[i], [b, bz] = section[i + 1];
    polygon(M.blue, [[px - width / 2, floorY + a, pz + az], [px + width / 2, floorY + a, pz + az],
      [px + width / 2, floorY + b, pz + bz], [px - width / 2, floorY + b, pz + bz]], [0, 0, 1]);
    polygon(M.accent, [[px - width / 2, floorY + a, pz + az - .045], [px + width / 2, floorY + a, pz + az - .045],
      [px + width / 2, floorY + b, pz + bz - .045], [px - width / 2, floorY + b, pz + bz - .045]], [0, 0, -1]);
    for (const s of [-1, 1]) polygon(M.blue, [[px + s * width / 2, floorY + a, pz + az],
      [px + s * width / 2, floorY + a, pz + az - .045], [px + s * width / 2, floorY + b, pz + bz - .045],
      [px + s * width / 2, floorY + b, pz + bz]], [s, 0, 0]);
  }
  box(M.steel, px, floorY + .18, pz + .11, width + .05, .07, .08);
  for (const s of [-1, 1]) {
    box(M.metal, px + s * width * .31, floorY + .27, pz - .13, .055, .24, .48);
    cylinder(M.dark, px + s * width * .31, floorY + .10, pz - .32, .10, .07, { axis: 'x', seg: 8, res: 8 });
    const xx = px + s * width * .28;
    polygon(M.paper, [[xx - .095, floorY + .52, pz + .098], [xx + .095, floorY + .52, pz + .098],
      [xx + .095, floorY + .61, pz + .1355], [xx - .095, floorY + .61, pz + .1355]], [0, 0, 1]);
  }
  const sx = f.bays[0] + .35, sz = f.back + 1.4;
  box(M.wood, sx, floorY + .055, sz, 1.35, .11, .86);
  for (let i = 0; i < (f.B ? 5 : 3); i++) {
    const xx = sx - .44 + i % 3 * .44, yy = floorY + .26 + Math.floor(i / 3) * .30;
    roundedBox(M.paper, xx, yy, sz, .40, .30, .64, .035, soft);
    atlas(M.labels, [0, 128, 128, 32], xx, yy, sz + .327, .31, .075);
  }
  cylinder(M.blue, f.bays[2] + .55, floorY + .42, f.back + .82, .29, .84, { seg: 12, res: 8 });
  for (const y of [.12, .72]) cylinder(M.steel, f.bays[2] + .55, floorY + y, f.back + .82, .298, .035, { seg: 12, res: 8 });
  if (f.B) cone(M, f.bays[0] + .18, f.front - .85, .91);
}

function utilities(M, f, row) {
  const x = f.left - .050, z = f.cz + .20, y = 2.10;
  // A shallow external condenser fits within the original 150 mm roof overhang.
  for (const dz of [-.26, .26]) box(M.metal, f.left - .06, y - .27, z + dz, .12, .04, .055);
  roundedBox(M.trim, x, y, z, .12, .48, .73, .018, soft);
  cylinder(M.dark, x - .068, y, z - .11, .155, .016, { axis: 'x', seg: 12, res: 8 });
  cylinder(M.steel, x - .081, y, z - .11, .06, .012, { axis: 'x', seg: 8, res: 8 });
  for (let i = 0; i < 4; i++) box(M.steel, x - .084, y - .13 + i * .085, z - .11, .016, .012, .26);
  for (let i = 0; i < 4; i++) box(M.metal, x - .068, y - .13 + i * .085, z + .22, .016, .016, .17);
  box(M.steel, f.left - .025, y - .49, z + .38, .04, .70, .045);
  // Gutters and clips physically join the outside of the wall.
  const py = f.top - .07, pz = f.back - .075;
  for (const px of [f.left + .12, f.right - .12]) {
    cylinder(M.steel, px, (.24 + py) / 2, pz, .028, py - .24, { seg: 8, res: 8 });
    box(M.roof, px, py, (pz + f.roofBack) / 2, .06, .07, pz - f.roofBack);
    for (const yy of [.48, 1.55, py - .24]) box(M.metal, px, yy, f.back - .032, .078, .028, .095);
    box(M.steel, px, .24, pz - .018, .055, .065, .09);
  }
  const vx = f.cx + f.bw * .27;
  box(M.metal, vx, 2.28, f.back - .045, .64, .43, .09);
  for (let i = 0; i < 5; i++) box(M.steel, vx, 2.12 + i * .077, f.back - .098, .51, .024, .018);
  const ex = f.cx - f.bw * .29;
  box(M.metal, ex, 1.43, f.back - .025, .42, .60, .05);
  box(M.steel, ex, 1.43, f.back - .065, .37, .53, .055);
  box(M.gold, ex - .11, 1.43, f.back - .099, .022, .09, .018);
  box(M.steel, ex, .82, f.back - .025, .035, .70, .04);
  // A low, broad ventilator sits on the back slope, below the original ridge.
  const rx = f.cx - f.bw * (f.B ? .34 : .24), rz = f.cz - f.bd * .30;
  let ry;
  if (f.B) ry = f.top + (f.peak - f.top) * Math.sqrt(1 - ((rx - f.cx) / ((f.bw + .3) / 2)) ** 2);
  else ry = f.top + (f.peak - f.top) * (1 - Math.abs((rz - f.cz) / (f.cz - f.roofBack)));
  box(M.metal, rx, ry + .015, rz, .56, .22, .42);
  box(M.roof, rx, ry + .145, rz, .65, .045, .49);
  for (let i = 0; i < 4; i++) box(M.steel, rx - .20 + i * .13, ry + .04, rz - .219, .035, .09, .02);
}

function streetDetails(M, f, kind) {
  toolsAndBench(M, f, kind);
  const x = f.left + .56, z = f.front - 1.43;
  bench(M, x + .17, z, 1.0);
  plant(M, f.right - .30, f.front - .39, .85);
  bin(M, f.left + .31, f.back + .70, true);
  bin(M, f.left + .76, f.back + .70, false);
  // Safety notice on a real support at the side of the opening.
  const sx = f.B ? f.left + .38 : f.right - .35;
  box(M.accent, sx, 1.88, f.front - .04, .43, .56, .08);
  box(M.metal, sx, .94, f.front - .04, .055, 1.52, .055);
  box(M.metal, sx, .25, f.front - .04, .30, .14, .25);
  atlas(M.labels, [128, 160, 128, 32], sx, 1.94, f.front + .007, .38, .11);
  box(M.paper, sx, 1.77, f.front + .007, .29, .11, .012);
  // The extinguisher's back plate touches the original left post / staff wall.
  const fireZ = f.front + (f.B ? 0 : .05), fireX = f.left;
  box(M.metal, fireX, floorY + .68, fireZ + .0125, .20, .62, .025);
  cylinder(M.red, fireX, floorY + .61, fireZ + .10, .075, .38, { seg: 8, res: 8 });
  cylinder(M.paper, fireX, floorY + .62, fireZ + .10, .076, .095, { seg: 8, res: 8 });
  box(M.metal, fireX + .025, floorY + .82, fireZ + .10, .18, .05, .045);
  box(M.dark, fireX + .09, floorY + .66, fireZ + .10, .025, .28, .025);
  if (kind === 'road') roadEquipment(M, f); else snowEquipment(M, f);
}

export async function makeGarage(row, kind, B) {
  const f = form(row, B), { materials, M } = materialsFor(kind, B);
  shell(M, f, row);
  if (B) { barrelRoof(M, f); office(M, f); } else gableRoof(M, f, row);
  signboard(M, f, row, kind); entrance(M, f, row);
  utilities(M, f, row); streetDetails(M, f, kind);
  return { materials, textures: await garageTextures(), bake: { strength: .15 } };
}
