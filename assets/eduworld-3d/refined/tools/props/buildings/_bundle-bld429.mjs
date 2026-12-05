import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { textures } from './_bundle-bld429-art.mjs';
import { local, atlas, face, relief, rect, inside, outline, solid, leaf, exactBounds } from './_bundle-bld429-geometry.mjs';

const soft = { seg: 1, res: 30 };
const rgb = (colour, k = 1) => [...colour.map(v => v / 255 * k), 1];
const tube = (m, x, y, z, radius, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, radius, length, { axis, seg, res: 50 });

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94, .86, .68, 1], [.955, .88, .705, 1], [.94, .87, .70, 1], [.96, .885, .715, 1], [.945, .865, .695, 1]][kind - 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .52100, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('blue', [.14413, .28744, .34191, 1]);
  add('door', [.13843, .26225, .22697, 1]);
  add('glass', [.34670, .62396, .55834, 1]);
  add('brass', [.61721, .40198, .16513, 1]);
  add('accent', [[.095, .255, .20, 1], [.10, .22, .32, 1], [.14, .30, .20, 1], [.35, .19, .115, 1], [.16, .245, .33, 1]][kind - 1]);
  add('steel', rgb(P.steel, .52)); add('iron', rgb(P.charcoal, .38));
  add('pipe', rgb(P.teal, .48)); add('pot', rgb(P.clay, .64));
  add('leaf', [.15, .34, .095, 1]); add('leafLight', [.29, .46, .14, 1]);
  add('flower', rgb(kind % 2 ? P.blush : P.peach)); add('lamp', rgb(P.butter));
  add('linen', rgb(kind % 2 ? P.sky : P.peach)); add('curtain', rgb(P.ivory));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, .91, .75, 1], { texture: 2 }); add('windows', [1, 1, 1, 1], { texture: 3 });
  return { materials, M };
}

// Measured source plans. Storeys remain the original 1.65 m stylised modules;
// the asymmetric setbacks, octagonal sides and three radial wings are retained.
function form(row, kind) {
  const block = (x, z, w, d, floors, bottom = .16, angle = 0, nx = 4, nz = 3) =>
    ({ x, z, w, d, floors, bottom, angle, nx, nz, top: bottom + floors * 1.65 });
  let blocks;
  if (kind === 1) blocks = [block(0, -.26, row.w - .4, row.w - .4, 12)];
  if (kind === 2) blocks = [block(0, -.27, 6.4, 3.2, 14, .16, 0, 5, 2), block(0, -.27, 3.2, 6.4, 14, .16, 0, 2, 4)];
  if (kind === 3) {
    const pivot = row.entrance.z - .64 - 2.35 - 1.05;
    blocks = [0, 120, -120].map(angle => {
      const a = angle * Math.PI / 180;
      return block(Math.sin(a) * 1.05, pivot + Math.cos(a) * 1.05, 2.9, 4.7, 13, .16, angle, 2, 3);
    });
  }
  if (kind === 4) {
    const a = row.w / 2 - .19, radius = a / Math.cos(Math.PI / 8), cz = -(row.d - row.w) / 2;
    const polygon = Array.from({ length: 8 }, (_, i) => {
      const angle = Math.PI / 8 + i / 8 * Math.PI * 2;
      return [Math.cos(angle) * radius, cz + Math.sin(angle) * radius];
    });
    blocks = [{ x: 0, z: cz, w: a * 2, d: a * 2, bottom: .16, top: 18.31, floors: 11, polygon, radius, angle: 0 }];
  }
  if (kind === 5) blocks = [block(0, -.26, 5.5, 5, 9), block(-.55, -.71, 4.4, 4.1, 4, 15.01, 0, 3, 2),
    block(-.9, -.91, 3.6, 3.5, 2, 21.61, 0, 3, 2)];
  const front = kind === 4 ? blocks[0].z + blocks[0].w / 2 :
    kind === 2 ? Math.max(...blocks.map(b => b.z + b.d / 2)) : blocks[0].z + blocks[0].d / 2;
  return { blocks, front, top: Math.max(...blocks.map(b => b.top)), kind };
}

function polygon(b, extra = 0) {
  if (!b.polygon) return rect(b, extra);
  return b.polygon.map(([x, z]) => [b.x + (x - b.x) * (b.radius + extra / 2) / b.radius,
    b.z + (z - b.z) * (b.radius + extra / 2) / b.radius]);
}

function envelope(blocks, extra = 0) { return outline(blocks.map(b => polygon(b, extra))); }

function structure(M, row, f) {
  const groups = f.kind === 5 ? f.blocks.map(b => [b]) : [f.blocks];
  for (const group of groups) {
    const b = group[0], p = envelope(group);
    if (b.bottom < 1) solid(M.stone, envelope(group, f.kind === 4 ? .24 : .08), 0, .16);
    solid(M.wall, p, b.bottom, b.top);
    for (let floor = 1; floor < b.floors; floor++) {
      const y = b.bottom + floor * 1.65;
      solid(M.trim, envelope(group, .09), y, y + (f.kind === 4 ? .06 : .075));
    }
    const roofExtra = f.kind === 2 || f.kind === 3 ? .10 : f.kind === 4 ? .22 : .30;
    solid(M.roof, envelope(group, roofExtra), b.top, b.top + (f.kind === 4 ? .14 : .13));
    if (f.kind === 1 || f.kind === 5) for (const s of [-1, 1]) {
      box(M.wall, b.x + s * (b.w / 2 + .15), b.top + .14, b.z, .10, .28, b.d + .30);
      box(M.wall, b.x, b.top + .14, b.z + s * (b.d / 2 + .15), b.w + .30, .28, .10);
    }
  }
  // The landmark's original cream rooftop machinery box, at its original height
  // and position. Its short support now joins it to the existing slate slab.
  const roofZ = f.kind === 3 ? row.entrance.z - 4.04 : f.kind === 4 ? f.blocks[0].z : -.26;
  box(M.trim, 0, row.h - .3675, roofZ, 1.2, .665, 1.3);
  const roofTop = f.top + (f.kind === 4 ? .14 : .13), support = row.h - .70 - roofTop;
  box(M.wall, 0, roofTop + support / 2, roofZ, .94, support, 1.04);
  for (const s of [-1, 1]) local(s * .60, row.h - .38, roofZ, s * 90, () => {
    relief(M.roof, 0, 0, .004, .62, .29, .008);
    for (let i = 0; i < 4; i++) box(M.steel, 0, -.11 + i * .073, .014, .54, .022, .012);
  });
  // A narrow access hatch and top cap refine the original full-size equipment
  // block without adding height or replacing it with a differently shaped tank.
  relief(M.accent, 0, row.h - .36, roofZ + .654, .40, .47, .012);
  box(M.brass, .12, row.h - .40, roofZ + .667, .02, .09, .016);
  box(M.trim, 0, row.h - .0175, roofZ, 1.20, .035, 1.30);
  relief(M.steel, 0, row.h - .72, roofZ + .53, .59, .018, .035);
}

function window(M, x, y, z, angle, width, height, scene) {
  local(x, y, z, angle, () => {
    // Same 65 mm outer frame and 75 mm depth as the source, with an open back.
    relief(M.trim, 0, 0, .025, width, height, .075);
    const variant = scene % 9 === 0 ? 2 : scene % 7 === 0 ? 3 : scene % 3 ? 1 : 0;
    atlas(M.windows, [variant % 2 * 128, Math.floor(variant / 2) * 128, 128, 128], 0, 0, .091, width - .13, height - .13);
    const w = width / 2 + .045, bottom = -height / 2 - .04, top = bottom + .07;
    face(M.trim, [[-w, top, .18], [w, top, .18], [w, top, -.01], [-w, top, -.01]], [0, 1, 0]);
    face(M.trim, [[-w, bottom, .18], [w, bottom, .18], [w, top, .18], [-w, top, .18]], [0, 0, 1]);
  });
}

function windows(M, f) {
  let sequence = 0;
  for (const [owner, b] of f.blocks.entries()) {
    const edges = b.polygon || rect(b);
    for (let edge = 0; edge < edges.length; edge++) {
      const a = edges[edge], end = edges[(edge + 1) % edges.length], dx = end[0] - a[0], dz = end[1] - a[1], length = Math.hypot(dx, dz);
      const nx = dz / length, nz = -dx / length, angle = Math.atan2(nx, nz) * 180 / Math.PI;
      const alongWidth = edge % 2 === 0;
      const count = b.polygon ? 2 : alongWidth ? b.nx : b.nz;
      const width = b.polygon ? .71 : alongWidth ? b.w < 3.7 && f.kind === 5 ? .76 : .79 : .73;
      for (let n = 0; n < count; n++) {
        const t = (n + 1) / (count + 1), x = a[0] + dx * t, z = a[1] + dz * t;
        for (let floor = 0; floor < b.floors; floor++) {
          const y = b.bottom + .88 + floor * 1.65 + (b.polygon ? .005 : 0);
          if (f.blocks.some((other, index) => index !== owner && y > other.bottom && y < other.top &&
            inside([x + nx * .12, z + nz * .12], polygon(other)))) continue;
          if (owner === 0 && floor === 0 && nz > .999 && Math.abs(x) < .70) continue;
          window(M, x + (b.polygon ? nx * .01 : 0), y, z + (b.polygon ? nz * .01 : 0), angle, width, b.polygon ? .91 : .90, sequence++);
        }
      }
    }
  }
}

function entry(M, row, f) {
  const wall = f.front, front = row.entrance.z, x = row.entrance.x;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected tower entrance normal');
  box(M.blue, x, 1.69, (wall + row.d / 2) / 2, 1.42, .10, row.d / 2 - wall);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .53, .82, front - .05, .065, 1.64, .065);
    box(M.brass, x + s * .53, .04, front - .05, .09, .08, .09);
    box(M.door, x + s * .45, .87, (wall + front) / 2, .08, 1.42, front - wall);
    relief(M.trim, x + s * .45, .87, front - .025, .08, 1.42, .08);
  }
  box(M.door, x, 1.54, (wall + front) / 2, .82, .08, front - wall);
  box(M.door, x, .81, front - .03, .82, 1.30, .06);
  for (const s of [-1, 0, 1]) box(M.brass, x + s * .246, .81, front + .009, .018, 1.10, .012);
  box(M.brass, x + .24, .83, front + .027, .026, .18, .026);
  box(M.brass, x + .24, .83, front + .014, .026, .028, .05);
  box(M.stone, x, .04, front - .17, 1.34, .08, .50);
  box(M.trim, x, .12, front - .09, 1.06, .08, .30);
  box(M.iron, x, .164, front - .08, .70, .008, .15);
  roundedBox(M.accent, x, 1.99, wall + .032, 2.05, .28, .064, .009, soft);
  atlas(M.sign, [0, (f.kind - 1) * 48, 512, 48], x, 1.99, wall + .069, 1.98, .235, 512, 256);
  box(M.accent, x - .69, 1.38, wall + .026, .32, .19, .052);
  atlas(M.labels, [(f.kind - 1) * 48, 72, 48, 24], x - .69, 1.38, wall + .056, .28, .14);
  box(M.accent, x - .70, .92, wall + .06, .30, .31, .12);
  box(M.iron, x - .70, .99, wall + .126, .22, .018, .012);
  box(M.brass, x - .70, .845, wall + .126, .08, .025, .012);
  box(M.steel, x + .69, .93, wall + .028, .11, .23, .056);
  box(M.iron, x + .69, .98, wall + .06, .07, .065, .012);
  tube(M.brass, x + .69, .87, wall + .065, .017, .014, 'z');
  box(M.iron, x + .69, 1.38, wall + .035, .12, .22, .07);
  box(M.iron, x + .69, 1.45, wall + .105, .035, .035, .14);
  box(M.lamp, x + .69, 1.36, wall + .14, .105, .15, .09);
  box(M.iron, x + .69, 1.455, wall + .14, .15, .03, .13);
}

function plant(M, x, z, scale = 1, y = 0) {
  tube(M.pot, x, y + .105 * scale, z, .13 * scale, .21 * scale);
  tube(M.trim, x, y + .218 * scale, z, .145 * scale, .03 * scale);
  box(M.wood, x, y + .34 * scale, z, .025, .24 * scale, .025);
  leaf(M.leaf, x, y + .45 * scale, z, .20 * scale, .22 * scale, .18 * scale);
  leaf(M.leafLight, x + .06 * scale, y + .56 * scale, z, .13 * scale, .14 * scale, .12 * scale);
}

function bench(M, x, wall, width = 1.0) {
  const z = wall + .27;
  for (const s of [-1, 1]) {
    box(M.iron, x + s * width * .35, .18, z, .04, .36, .29);
    box(M.iron, x + s * width * .35, .43, z - .12, .035, .38, .035);
  }
  for (let n = 0; n < 3; n++) box(M.wood, x, .375, z - .10 + n * .1, width, .05, .08, { uv: .7 });
  for (const y of [.49, .60]) box(M.wood, x, y, z - .13, width, .08, .035, { uv: .7 });
}

function aircon(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .23, -.19, .072, .035, .035, .144);
      box(M.iron, s * .23, -.10, .018, .035, .19, .036);
    }
    roundedBox(M.trim, 0, 0, .083, .66, .32, .146, .009, soft);
    atlas(M.labels, [0, 136, 112, 88], 0, 0, .161, .60, .27);
    box(M.pipe, .35, -.15, .027, .028, .43, .054);
  });
}

function serviceFace(f) {
  if (f.kind === 4) {
    const b = f.blocks[0];
    return { x: 0, z: b.z - b.d / 2, angle: 180, width: b.d * Math.tan(Math.PI / 8), top: b.top };
  }
  const boundary = envelope(f.kind === 5 ? [f.blocks[0]] : f.blocks);
  const candidates = boundary.map((a, i) => {
    const b = boundary[(i + 1) % boundary.length], dx = b[0] - a[0], dz = b[1] - a[1], width = Math.hypot(dx, dz);
    return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2,
      angle: Math.atan2(dz / width, -dx / width) * 180 / Math.PI, width, nz: -dx / width, top: f.blocks[0].top };
  }).filter(e => e.width > 1.5 && e.nz < -.25).sort((a, b) => a.z - b.z || b.width - a.width);
  return candidates[0];
}

function windowGarden(M, x, y, z, width = .61) {
  for (const s of [-1, 1]) box(M.iron, x + s * width * .31, y - .035, z + .07, .026, .13, .14);
  box(M.pot, x, y, z + .12, width, .14, .15);
  box(M.iron, x, y + .074, z + .12, width - .045, .008, .10);
  for (let i = 0; i < 3; i++) {
    leaf(i % 2 ? M.leafLight : M.leaf, x - width * .31 + i * width * .31, y + .15, z + .12, .12, .105, .075);
    if (i !== 1) leaf(M.flower, x - width * .31 + i * width * .31, y + .25, z + .12, .045, .035, .035);
  }
}

function windowAwning(M, x, y, wall) {
  // A shallow canvas hood fits under the original sill projection; no added
  // balcony changes the narrow tower footprint or hides the original glazing.
  const slab = box(M.accent, x, y, wall + .075, .91, .032, .17);
  transform(slab, { rotX: 12, about: [x, y, wall + .075] });
  for (const dx of [-.30, 0, .30]) {
    const stripe = box(M.curtain, x + dx, y + .019, wall + .075, .09, .004, .168);
    transform(stripe, { rotX: 12, about: [x, y, wall + .075] });
  }
  for (const s of [-1, 1]) box(M.iron, x + s * .32, y - .062, wall + .0425, .024, .13, .085);
  box(M.accent, x, y - .026, wall + .155, .91, .045, .022);
}

function details(M, row, f) {
  const b = f.blocks[0], narrow = f.kind === 2 || f.kind === 3, wall = f.front;
  if (f.kind === 4) {
    const center = b.w / 2 * (1 + Math.tan(Math.PI / 8)) / 2;
    local(center, 0, b.z + center, 45, () => bench(M, 0, 0, .95));
    local(-center, 0, b.z + center, -45, () => {
      plant(M, -.47, .22, .72);
      for (let i = 0; i < 2; i++) {
        const x = .03 + i * .30;
        box(i ? M.blue : M.accent, x, .215, .18, .26, .43, .26);
        box(M.iron, x, .45, .18, .28, .04, .28);
        atlas(M.labels, [i * 128, 104, 128, 24], x, .25, .316, .23, .065);
      }
    });
  } else plant(M, -.99, wall + .36, .86);
  if (!narrow && f.kind !== 4) bench(M, 1.58, wall, .95);
  else if (f.kind === 2) bench(M, 2.32, b.z + b.d / 2, 1.02);
  else if (f.kind === 3) local(1.45, 0, 1.68, 90, () => bench(M, 0, 0, .88));
  for (let i = 0; i < (f.kind === 4 ? 0 : 2); i++) {
    const x = narrow ? .99 + i * .31 : -1.72 - i * .31, z = wall + .21;
    box(i ? M.blue : M.accent, x, .215, z, .26, .43, .26);
    box(M.iron, x, .45, z, .28, .04, .28);
    atlas(M.labels, [i * 128, 104, 128, 24], x, .25, z + .136, .23, .065);
  }
  // Service parts follow an exposed edge of the actual union, including the
  // rotated rear Y wing. Every condenser/bracket/pipe meets a solid outer wall.
  const service = serviceFace(f);
  local(service.x, 0, service.z, service.angle, () => {
    for (const s of [-1, 1]) {
      const x = s * (service.width / 2 - .13);
      tube(M.pipe, x, (service.top + .20) / 2, .065, .026, service.top - .20);
      for (let y = .4; y < service.top; y += 3.3) box(M.steel, x, y, .0325, .065, .028, .065);
      const outlet = f.kind === 3 ? .12 : .156;
      tube(M.pipe, x, service.top - .05, outlet / 2, .026, outlet, 'z');
    }
    for (const level of [0, 3, 6]) aircon(M, 0, 1.72 + level * 1.65, 0, 0);
    // Small rail, two towels and their clips remain within the sill margin.
    for (const s of [-1, 1]) box(M.iron, s * .24, 2.19, .065, .025, .035, .13);
    box(M.steel, 0, 2.19, .12, .60, .025, .025);
    for (const s of [-1, 1]) {
      box(s < 0 ? M.linen : M.curtain, s * .14, 2.06, .141, .21, .24, .016);
      box(s < 0 ? M.linen : M.curtain, s * .14, 2.178, .12, .21, .025, .056);
      for (const dx of [-.055, .055]) box(M.wood, s * .14 + dx, 2.19, .125, .015, .035, .05);
    }
  });
  const gardenXs = f.kind === 4 ? [-.45463, .45463] : narrow ? [] : [-b.w * .30, b.w * .30];
  for (const x of gardenXs) windowGarden(M, x, 2.13, wall, f.kind === 4 ? .53 : .61);
  if (narrow) {
    if (f.kind === 2) for (const s of [-1, 1]) windowGarden(M, s * 2.133333, 2.13, b.z + b.d / 2);
    else local(1.45, 0, 1.67702, 90, () => windowGarden(M, 0, 2.13, 0));
  } else windowAwning(M, b.w * .30, 3.235, wall);
  // The number sits in the clear spandrel, between the belt and the next sill.
  local(0, 0, wall, 0, () => {
    box(M.accent, .68, 5.36, .025, .23, .27, .05);
    atlas(M.labels, [(f.kind - 1) * 48, 0, 48, 64], .68, 5.36, .055, .19, .25);
  });
  // A roofed notice board uses the otherwise blank wall beside the entrance.
  const noticeX = f.kind === 4 ? -.83 : narrow ? .99 : -.80;
  local(noticeX, .54, wall, 0, () => {
    box(M.accent, 0, 0, .026, .38, .28, .052);
    atlas(M.labels, [124, 137, 128, 86], 0, 0, .056, .34, .23);
    box(M.steel, 0, .163, .058, .43, .026, .116);
  });
  // A low roof vent is separate from the original full-height cream block.
  const roofY = f.top + .13, roofBlock = f.blocks.at(-1);
  box(M.iron, roofBlock.x - .70, roofY + .055, roofBlock.z + .80, .54, .11, .45);
  box(M.steel, roofBlock.x - .70, roofY + .12, roofBlock.z + .80, .60, .025, .51);
  for (let n = 0; n < 3; n++) box(M.pipe, roofBlock.x - .87 + n * .17, roofY + .138, roofBlock.z + .80, .035, .012, .35);
}

export default async function make(row) {
  const match = row.short.match(/res-urban-tower-00([1-5])-v1$/);
  if (!match) throw Error(`Unexpected bld429 row: ${row.short}`);
  const kind = +match[1], f = form(row, kind), { materials, M } = palette(kind);
  structure(M, row, f);
  windows(M, f);
  entry(M, row, f);
  details(M, row, f);
  exactBounds(row);
  return { materials, textures: await textures(), bake: { strength: .15, far: .30 } };
}
