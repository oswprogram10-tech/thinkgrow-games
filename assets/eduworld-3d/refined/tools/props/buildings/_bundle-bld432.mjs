import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { apartmentTextures } from './_bundle-bld432-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const soft = { seg: 1, res: 20 };
const tube = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });

function local(x, y, z, angle, fn) {
  const start = allParts().length;
  fn();
  for (const part of allParts().slice(start)) transform(part, { rotY: angle, move: [x, y, z] });
}

function atlas(m, rect, x, y, z, w, h, facing = '+z') {
  const p = decal(m, x, y, z, w, h, facing), [u, v, a, b] = rect;
  p.uvs = p.uvs.map((q, i) => ((i % 2 ? v : u) + q * (i % 2 ? b : a)) / 256);
  return p;
}

function wallBox(m, x, y, z, w, h, d) {
  const p = box(m, x, y, z, w, h, d), map = new Map(), positions = [], normals = [], uvs = [];
  // The back touches a solid wall, so it cannot contribute visible geometry.
  for (let i = 0; i < p.positions.length / 3; i++) if (p.normals[i * 3 + 2] > -.5) {
    map.set(i, positions.length / 3);
    positions.push(...p.positions.slice(i * 3, i * 3 + 3));
    normals.push(...p.normals.slice(i * 3, i * 3 + 3));
    uvs.push(...p.uvs.slice(i * 2, i * 2 + 2));
  }
  p.indices = p.indices.filter(i => map.has(i)).map(i => map.get(i));
  Object.assign(p, { positions, normals, uvs });
  return p;
}

function foliage(m, x, y, z, w, h, d) {
  const v = [[0, h / 2, 0], [0, -h / 2, 0], [-w / 2, 0, 0], [0, 0, d / 2], [w / 2, 0, 0], [0, 0, -d / 2]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (const [a, b, c] of [[0, 2, 3], [0, 3, 4], [0, 4, 5], [0, 5, 2], [1, 3, 2], [1, 4, 3], [1, 5, 4], [1, 2, 5]]) {
    const A = v[a], B = v[b], C = v[c], ab = B.map((q, k) => q - A[k]), ac = C.map((q, k) => q - A[k]);
    const n = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]], l = Math.hypot(...n);
    for (const p of [A, B, C]) { indices.push(indices.length); positions.push(x + p[0], y + p[1], z + p[2]); normals.push(...n.map(q => q / l)); uvs.push(0, 0); }
  }
  allParts().push({ material: m, positions, normals, uvs, indices, box: { min: [x - w / 2, y - h / 2, z - d / 2], max: [x + w / 2, y + h / 2, z + d / 2] } });
}

function palette(kind) {
  const materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  add('wall', 'Clear pale cream plaster matching the original hue', [.94, .86, .68, 1]);
  add('trim', 'Warm ivory window frames and original thin floor belts', [.97, .91, .76, 1]);
  add('stone', 'Original warm taupe plinth and entrance steps', [.57758, .52100, .41254, 1]);
  add('slate', 'Original flat dark slate roofs', [.12214, .17789, .20156, 1]);
  add('glass', 'Original clean flat opaque mint glazing', [.34670, .62396, .55834, 1]);
  add('door', 'Original saturated dark green entry leaf and passage', [.13843, .26225, .22697, 1]);
  add('canopy', 'Original full depth blue slate entrance canopy', [.14413, .28744, .34191, 1]);
  add('brass', 'Warm brass door fittings and inlays', [.61721, .40198, .16513, 1]);
  add('accent', 'Individual apartment identity colour', [[.12, .29, .23, 1], [.46, .20, .11, 1], [.15, .27, .40, 1], [.29, .35, .12, 1]][kind - 1]);
  add('iron', 'Matte dark railings, lamps and equipment brackets', rgba(P.charcoal, .38));
  add('steel', 'Soft grey equipment and vent metal', rgba(P.steel, .52));
  add('pipe', 'Blue green rainwater fittings', rgba(P.teal, .50));
  add('linen', 'Curtains and clean household linen', rgba(P.cream, .94));
  add('cloth', 'Household fabric colour', rgba([P.mint, P.peach, P.sky, P.sage][kind - 1], .86));
  add('lamp', 'Warm porch light', rgba(P.butter));
  add('pot', 'Terracotta pots and flower boxes', rgba(P.clay, .68));
  add('soil', 'Dark potting soil and fan recesses', rgba(WOODS.walnut.base, .20));
  add('leaf', 'Fresh deep green terrace foliage', [.14, .34, .10, 1]);
  add('leafLight', 'Fresh sage green foliage', [.30, .46, .15, 1]);
  add('garden', 'Original clear olive garden strips', [.23074, .31399, .10946, 1]);
  add('flower', 'Neighbourhood flowers', rgba(kind % 2 ? P.blush : P.peach));
  add('sign', 'Shared Korean apartment name atlas', [1, 1, 1, 1], { texture: 0 });
  add('labels', 'Shared address and neighbourhood label atlas', [1, 1, 1, 1], { texture: 1 });
  add('wood', 'Shared warm oak bench and garden furniture', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

// Every slab, wall box, setback and parapet follows the measured source form.
// The canopy fixes the positive-z bound; the rear roof fixes the negative bound.
export function form(row, kind) {
  const pitch = 1.65, ground = .16, blocks = [];
  if (kind === 1) {
    const w = row.w - .40, d = row.d - 1.385, z = row.d / 2 - .72 - d / 2;
    for (let i = 0; i < 4; i++) blocks.push({ x: 0, z: z - i * .48, w: w - i * .65, d: d - i * .65, base: ground + i * pitch, floors: 1, level: i });
  } else if (kind === 2) {
    const w = row.w - .40, d = row.d - .92, z = row.d / 2 - .72 - d / 2;
    for (let i = 0; i < 5; i++) blocks.push({ x: 0, z, w: w - i * 1.05, d, base: ground + i * pitch, floors: 1, level: i });
  } else if (kind === 3) {
    const w = 2.60, d = row.d - 2.42, front = row.d / 2 - .72;
    for (let i = 0; i < 4; i++) blocks.push({ x: -2.25 + i * 1.50, z: front - d / 2 - i * .50, w, d, base: ground, floors: 2 + i, level: 0 });
  } else {
    const w = row.w - .40, d = row.d - 1.18, z = row.d / 2 - .72 - d / 2;
    for (let i = 0; i < 3; i++) blocks.push({ x: 0, z: z - i * .48, w: w - i * 1.30, d: d - i * .70, base: ground + i * pitch * 2, floors: 2, level: i * 2 });
  }
  for (const b of blocks) { b.h = b.floors * pitch; b.top = b.base + b.h; b.front = b.z + b.d / 2; b.back = b.z - b.d / 2; b.roofY = b.top + .13; }
  return { blocks, pitch };
}

function structure(M, f) {
  for (const b of f.blocks) {
    box(M.stone, b.x, b.base - .08, b.z, b.w + .08, .16, b.d + .08);
    box(M.wall, b.x, b.base + b.h / 2, b.z, b.w, b.h, b.d);
    for (let i = 1; i < b.floors; i++) box(M.trim, b.x, b.base + i * f.pitch + .0025, b.z, b.w + .09, .075, b.d + .09);
    box(M.slate, b.x, b.top + .065, b.z, b.w + .30, .13, b.d + .30);
    for (const s of [-1, 1]) {
      box(M.wall, b.x + s * (b.w / 2 + .15), b.top + .14, b.z, .10, .28, b.d + .30);
      box(M.wall, b.x, b.top + .14, b.z + s * (b.d / 2 + .15), b.w + .30, .28, .10);
    }
  }
}

function window(M, x, y, z, angle, w, scene = 0) {
  local(x, y, z, angle, () => {
    const h = .77, edge = .055;
    // Opaque glazing permits one cheap solid reveal behind the intact pane.
    wallBox(M.trim, 0, 0, .040, w + 2 * edge, h + 2 * edge, .08);
    decal(M.glass, 0, 0, .086, w, h, '+z');
    for (const s of [-1, 1]) decal(M.linen, s * (w / 2 - .018), .012, .091, .025, h - .03, '+z');
    if (scene === 1) {
      decal(M.wood, 0, -h / 2 + .048, .093, w - .08, .026, '+z');
      for (let i = 0; i < 3; i++) decal(i % 2 ? M.cloth : M.accent, -.10 + i * .09, -h / 2 + .12, .096, .045, .13 + i % 2 * .035, '+z');
    } else if (scene === 2) {
      decal(M.pot, w * .23, -h / 2 + .065, .093, .075, .10, '+z');
      decal(M.leaf, w * .23, -h / 2 + .16, .097, .13, .13, '+z');
    }
    decal(M.trim, 0, 0, .101, .025, h, '+z');
    decal(M.trim, 0, -.0475, .105, w, .025, '+z');
    wallBox(M.trim, 0, -h / 2 - .045, .065, w + .16, .055, .17);
  });
}

function windows(M, f, kind) {
  const visible = (b, x, y, z) => !f.blocks.some(other => other !== b && x > other.x - other.w / 2 - .025 && x < other.x + other.w / 2 + .025 && z > other.back - .025 && z < other.front + .025 && y > other.base && y < other.top);
  for (const b of f.blocks) {
    const n = Math.max(2, Math.floor((b.w + .00001) / 1.20)), ns = Math.max(2, Math.floor((b.d + .00001) / 1.40));
    for (let floor = 0; floor < b.floors; floor++) {
      const y = b.base + floor * f.pitch + .88;
      for (const side of [-1, 1]) {
        const z = side > 0 ? b.front : b.back;
        for (let i = 0; i < n; i++) {
          const x = b.x - b.w / 2 + (i + 1) * b.w / (n + 1);
          if (side > 0 && floor === 0 && b.level === 0 && (kind !== 3 || b === f.blocks[0]) && Math.abs(x - (kind === 3 ? -2.25 : 0)) < .92) continue;
          if (kind === 4 && b === f.blocks[0] && Math.abs(x) < .92) continue;
          if (visible(b, x, y, z + side * .09)) window(M, x, y, z, side > 0 ? 0 : 180, Math.min(.66, b.w / (n + 1) * .70), (i + floor + b.level) % 5 === 0 ? 2 : (i + floor) % 7 === 0 ? 1 : 0);
        }
        const x = b.x + side * b.w / 2;
        for (let i = 0; i < ns; i++) {
          const z = b.z - b.d / 2 + (i + 1) * b.d / (ns + 1);
          if (visible(b, x + side * .09, y, z)) window(M, x, y, z, side * 90, .60, (i + floor) % 4 === 0 ? 2 : 0);
        }
      }
    }
  }
}

function entrance(M, row, f, kind) {
  const b = f.blocks[0], x = row.entrance.x, front = row.entrance.z, wall = b.front, depth = front - wall;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected terrace apartment entrance normal');
  for (const s of [-1, 1]) {
    box(M.door, x + s * .45, .81, wall + depth / 2, .08, 1.30, depth);
    box(M.trim, x + s * .45, .87, front - .036, .08, 1.42, .08);
    box(M.trim, x + s * .53, .82, front - .05, .065, 1.64, .065);
  }
  box(M.door, x, 1.49, wall + depth / 2, .82, .10, depth);
  // This outward surface is exactly at the catalog's entrance marker.
  box(M.door, x, .81, front - .03, .82, 1.30, .06);
  box(M.trim, x, 1.54, front - .036, .90, .08, .08);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .246, .81, front + .009, .018, 1.10, .012);
  box(M.brass, x + .245, .84, front + .025, .027, .15, .035);
  box(M.brass, x, .28, front + .010, .70, .045, .012);
  box(M.stone, x, .04, wall + (depth + .08) / 2, 1.34, .08, depth + .08);
  box(M.trim, x, .12, wall + (depth + .035) / 2, 1.06, .08, depth + .035);
  box(M.iron, x, .164, front - .16, .67, .008, .24);
  box(M.canopy, x, 1.69, wall + .36, 1.42, .10, .72);
  for (const s of [-1, 1]) box(M.iron, x + s * .50, 1.60, wall + .18, .025, .08, .36);
  for (const s of [-1, 1]) box(M.brass, x + s * .53, 1.81, front - .12, .025, .14, .025);
  roundedBox(M.accent, x, 1.97, front - .12, 1.78, .30, .07, .012, soft);
  atlas(M.sign, [0, (kind - 1) * 64, 256, 64], x, 1.97, front - .080, 1.72, .27);
  box(M.accent, x + .83, 1.40, wall + .028, .48, .17, .056);
  atlas(M.labels, [0, (kind - 1) * 32, 256, 32], x + .83, 1.40, wall + .060, .45, .13);
  roundedBox(M.accent, x - .79, .67, wall + .07, .25, .27, .14, .012, soft);
  box(M.brass, x - .79, .75, wall + .146, .19, .018, .012);
  atlas(M.labels, [0, 160, 128, 32], x - .79, .65, wall + .147, .20, .065);
  box(M.iron, x + .51, 1.39, front - .005, .075, .20, .060);
  box(M.lamp, x + .51, 1.39, front + .034, .060, .12, .030);
  for (const sy of [-1, 1]) box(M.iron, x + .51, 1.39 + sy * .072, front + .036, .085, .024, .05);
  box(M.steel, x + .45, 1.02, front + .010, .07, .14, .030);
  decal(M.iron, x + .45, 1.055, front + .028, .039, .030, '+z');
}

function planter(M, x, y, z, w = .66, d = .25) {
  box(M.pot, x, y + .075, z, w, .15, d);
  decal(M.soil, x, y + .152, z, w - .05, d - .05, 'up');
  const count = w < .35 ? 2 : 3;
  for (let i = 0; i < count; i++) {
    const xx = x - w * .29 + i * w * .58 / (count - 1);
    foliage(i % 2 ? M.leafLight : M.leaf, xx, y + .24, z, w * .36, .21, d * .90);
    if (i !== 1) foliage(M.flower, xx, y + .35, z + .02, .055, .05, .05);
  }
}

function rail(M, x, y, z, w, axis = 'x', height = .45) {
  const post = .025, count = axis === 'z' ? 2 : Math.max(2, Math.ceil(w / 1.25));
  for (let i = 0; i <= count; i++) {
    const q = -w / 2 + i * w / count;
    box(M.iron, x + (axis === 'x' ? q : 0), y + height / 2, z + (axis === 'z' ? q : 0), post, height, post);
  }
  for (const h of [.20, height]) box(M.pipe, x, y + h, z, axis === 'x' ? w : post, post, axis === 'z' ? w : post);
}

function laundry(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) box(M.iron, s * .41, .27, 0, .025, .54, .025);
    box(M.steel, 0, .54, 0, .85, .025, .025);
    for (const s of [-1, 1]) {
      box(s < 0 ? M.linen : M.cloth, s * .19, .395, .008, .24, .28, .012);
      for (const dx of [-.07, .07]) decal(M.brass, s * .19 + dx, .535, .019, .018, .044, '+z');
    }
  });
}

function terraceDetails(M, f, kind, row) {
  for (let i = 0; i < f.blocks.length; i++) {
    const b = f.blocks[i], next = f.blocks[i + 1];
    if (next && kind === 1) {
      const z = b.front + .065;
      rail(M, b.x, b.roofY, z, b.w - .20);
      planter(M, b.x - b.w * .36, b.roofY, b.front - .30, .62);
      if (i % 2 === 0) planter(M, b.x + b.w * .35, b.roofY, b.front - .30, .62);
    } else if (next && kind === 2) {
      for (const s of [-1, 1]) {
        const x = b.x + s * (b.w / 2 + .06);
        rail(M, x, b.roofY, b.z, b.d - .20, 'z');
        if (s === (i % 2 ? -1 : 1)) planter(M, b.x + s * (b.w / 2 - .19), b.roofY, b.front - .38, .26, .40);
      }
    } else if (kind === 3 && i < 3) {
      const exposedX = b.x - .81;
      rail(M, exposedX, b.roofY, b.front + .065, .96);
      planter(M, exposedX, b.roofY, b.front - .30, .72);
    } else if (kind === 4) {
      const gardenZ = next ? (b.front + next.front) / 2 : b.front - .23;
      box(M.trim, b.x, b.roofY + .065, gardenZ, b.w - .40, .13, next ? .57 : .43);
      box(M.garden, b.x, b.roofY + .138, gardenZ, b.w - .48, .016, next ? .49 : .35);
      for (let j = 0; j < 3; j++) {
        const x = b.x + (j - 1) * (b.w - 1) * .23;
        foliage(j % 2 ? M.leafLight : M.leaf, x, b.roofY + .231, gardenZ, .32, .18, .25);
        if (j !== 1) foliage(M.flower, x, b.roofY + .327, gardenZ + .02, .065, .05, .055);
      }
      for (const s of [-1, 1]) {
        const x = b.x + s * (b.w / 2 - .34);
        const postH = next ? .43 : row.h - .07 - b.roofY;
        box(M.trim, x, b.roofY + postH / 2, gardenZ + .12, .13, postH, .13);
        foliage(M.leaf, x, b.roofY + .23, gardenZ, .24, .17, .25);
      }
      // Top garden gateposts preserve the original's 10.58 m landmark height.
      if (!next) {
        for (const s of [-1, 1]) box(M.trim, s * (b.w / 2 - .34), row.h - .035, gardenZ + .12, .18, .07, .18);
      } else {
        rail(M, b.x, b.roofY, b.front + .065, b.w - .30, 'x', .43);
        planter(M, b.x - b.w * .33, b.roofY + .15, gardenZ, .62);
      }
    }
    // Low, wide rooftop vents remain below the original roof parapets.
    if (i === f.blocks.length - 1 || kind === 3) {
      const ventX = kind === 3 && next ? b.x - .75 : b.x + b.w * .21;
      box(M.steel, ventX, b.roofY + .055, b.z - .52, .48, .11, .35);
      box(M.slate, ventX, b.roofY + .115, b.z - .52, .54, .025, .41);
      for (let j = 0; j < 3; j++) box(M.iron, ventX - .15 + j * .15, b.roofY + .131, b.z - .52, .020, .008, .28);
    }
  }
  const first = f.blocks[0];
  if (kind === 1) laundry(M, first.w * .14, first.roofY, first.front - .34);
  if (kind === 2) laundry(M, first.w / 2 - .18, first.roofY, first.z - .65, 90);
  if (kind === 3) laundry(M, first.x - .79, first.roofY, first.z - .55, 90);
  if (kind === 4) laundry(M, first.w * .10, first.roofY, first.front - .45);
}

function aircon(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .20, -.145, .080, .025, .025, .16);
    }
    roundedBox(M.trim, 0, 0, .095, .59, .27, .15, .010, soft);
    tube(M.soil, -.115, 0, .176, .092, .008, 'z', 10);
    for (let i = -2; i <= 2; i++) decal(M.steel, -.115, i * .030, .188, .16, .010, '+z');
    for (let i = 0; i < 3; i++) decal(M.pipe, .18, -.07 + i * .065, .177, .10, .014, '+z');
    box(M.pipe, .32, -.12, .025, .025, .26, .05);
  });
}

function services(M, f, kind) {
  for (let i = 0; i < f.blocks.length; i++) {
    const b = f.blocks[i];
    if (kind === 3 && i !== 0 && i !== 3) continue;
    const x = b.x + b.w / 2 - .13, z = b.back - .065;
    tube(M.pipe, x, b.base + (b.h + .06) / 2, z, .026, b.h + .06);
    tube(M.pipe, x, b.top + .06, b.back - .10, .026, .18, 'z');
    for (const y of [b.base + .19, b.top - .17]) box(M.steel, x, y, b.back - .035, .075, .025, .09);
    if (i === 0 || i === f.blocks.length - 1) aircon(M, b.x + (kind === 3 && i === 0 ? -1 : 1) * b.w / 2, b.base + .29, b.z - .22, kind === 3 && i === 0 ? -90 : 90);
  }
}

function bench(M, x, z, w = .95, floor = 0) {
  for (const s of [-1, 1]) {
    box(M.iron, x + s * w * .34, floor + .19, z, .035, .38, .25);
    box(M.iron, x + s * w * .34, floor + .43, z - .12, .03, .30, .03);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, floor + .385, z - .10 + i * .095, w, .045, .075, { uv: .7 });
  for (const y of [.49, .59]) box(M.wood, x, floor + y, z - .12, w, .07, .035, { uv: .7 });
}

function bins(M, x, wall) {
  for (let i = 0; i < 2; i++) {
    const xx = x + i * .27;
    roundedBox(i ? M.slate : M.accent, xx, .205, wall + .16, .23, .41, .24, .012, soft);
    box(M.iron, xx, .425, wall + .16, .25, .035, .26);
    atlas(M.labels, [i * 128, 128, 128, 32], xx, .24, wall + .286, .20, .066);
    box(M.steel, xx, .36, wall + .291, .11, .02, .014);
  }
}

function rack(M, x, z) {
  for (const s of [-1, 1]) {
    for (const dz of [-.11, .11]) box(M.iron, x + s * .18, .25, z + dz, .026, .50, .026);
    box(M.iron, x + s * .18, .50, z, .026, .026, .246);
    box(M.steel, x + s * .18, .015, z, .08, .030, .28);
  }
}

function street(M, f, kind) {
  const b = kind === 3 ? f.blocks[3] : f.blocks[0];
  bench(M, kind === 3 ? 2.55 : b.w * .32, b.front + .34, kind === 3 ? .85 : 1.0);
  const binsBlock = kind === 3 ? f.blocks[1] : b;
  bins(M, kind === 3 ? -.60 : -b.w * .42, binsBlock.front);
  rack(M, kind === 3 ? .75 : -b.w * .24, (kind === 3 ? f.blocks[2] : b).front + .35);
  planter(M, kind === 3 ? 3.19 : b.w * .45, 0, b.front + .23, .43, .31);
}

function windowAwning(M, f, kind) {
  const b = kind === 3 ? f.blocks[3] : f.blocks[0];
  const n = Math.max(2, Math.floor((b.w + .00001) / 1.20));
  const x = b.x - b.w / 2 + n * b.w / (n + 1);
  local(x, 1.55, b.front, 0, () => {
    const start = allParts().length;
    box(M.accent, 0, 0, .125, .85, .035, .25);
    for (const sx of [-.23, .23]) decal(M.linen, sx, .021, .125, .11, .245, 'up');
    for (const part of allParts().slice(start)) transform(part, { rotX: 10, about: [0, 0, .125] });
    box(M.accent, 0, -.070, .247, .85, .08, .025);
    box(M.iron, 0, -.055, .085, .025, .07, .17);
  });
}

export default async function make(row) {
  const match = row.short.match(/apartment-00([1-4])-v1$/);
  if (!match) throw Error('Unknown bld432 apartment');
  const kind = Number(match[1]), { materials, M } = palette(kind), f = form(row, kind);
  structure(M, f);
  windows(M, f, kind);
  entrance(M, row, f, kind);
  terraceDetails(M, f, kind, row);
  services(M, f, kind);
  street(M, f, kind);
  windowAwning(M, f, kind);
  return { materials, textures: await apartmentTextures(), bake: { strength: .15 } };
}
