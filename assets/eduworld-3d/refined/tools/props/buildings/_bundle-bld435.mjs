import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { apartmentTextures } from './_bundle-bld435-art.mjs';
import { local, face, atlas, relief, smallBox, leaf, point, rect, inside, boundary, unionSolid, exactBounds } from './_bundle-bld435-geometry.mjs';

const soft = { seg: 1, res: 30 };
const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const tube = (m, x, y, z, radius, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, radius, length, { axis, seg, res: 30 });

function palette(kind) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94, .86, .68, 1], [.96, .885, .70, 1], [.945, .875, .705, 1], [.955, .88, .70, 1]][kind - 1]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .52100, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('blue', [.14413, .28744, .34191, 1]);
  add('glass', [.34670, .62396, .55834, 1]);
  add('door', [.13843, .26225, .22697, 1]);
  add('brass', [.61721, .40198, .16513, 1]);
  add('accent', [[.115, .29, .20, 1], [.43, .20, .12, 1], [.14, .26, .40, 1], [.25, .32, .12, 1]][kind - 1]);
  add('iron', rgb(P.charcoal, .38)); add('steel', rgb(P.steel, .52));
  add('pipe', rgb(P.teal, .48)); add('curtain', rgb(P.ivory, .91));
  add('cloth', rgb([P.mint, P.peach, P.sky, P.sage][kind - 1], .83));
  add('pot', rgb(P.clay, .66)); add('soil', rgb(WOODS.walnut.base, .20));
  add('leaf', [.14, .34, .10, 1]); add('leafLight', [.29, .46, .15, 1]);
  add('flower', rgb(kind % 2 ? P.blush : P.peach)); add('lamp', rgb(P.butter));
  add('sign', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });
  add('wood', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

// Source measurements: 6/7/8/9 storeys, 1.65 m modules, and unchanged roof
// overhangs. The Y plan is three 120-degree wings; the last plan retains its
// separate full-height blue stair tower and cream square crown.
export function form(row, kind) {
  const floors = kind + 5, top = .16 + floors * 1.65;
  const block = (x, z, w, d, angle = 0, nx = 2, nz = 3, stair = false) => ({ x, z, w, d, angle, nx, nz, stair });
  let blocks;
  if (kind === 1) blocks = [block(0, -1.85, 7, 2.6, 0, 5, 1), block(-2.2, .65, 2.6, 5, 0, 2, 3)];
  if (kind === 2) blocks = [block(-1.6, 0, 2.7, 6.2, -.43 * 180 / Math.PI, 2, 4), block(1.6, 0, 2.7, 6.2, .43 * 180 / Math.PI, 2, 4)];
  if (kind === 3) {
    const pivot = row.entrance.z - .65 - 2.75 - 1.30;
    blocks = [0, 120, -120].map(angle => block(Math.sin(angle * Math.PI / 180) * 1.30,
      pivot + Math.cos(angle * Math.PI / 180) * 1.30, 2.5, 5.5, angle, 2, 3));
  }
  if (kind === 4) blocks = [block(0, -.68, 2.8, 7.4, 0, 2, 5), block(0, -.68, 8.4, 2.7, 0, 7, 1), block(0, 3.22, 1.25, 1.25, 0, 1, 0, true)];
  return { blocks, floors, top, kind, plans: blocks.map(b => rect(b)), front: kind === 2 ? row.entrance.z - .64 : blocks[kind === 4 ? 2 : 0].z + blocks[kind === 4 ? 2 : 0].d / 2 };
}

function structure(M, row, f) {
  const main = f.blocks.filter(b => !b.stair);
  unionSolid(M.stone, main.map(b => rect(b, .08)), 0, .16);
  unionSolid(M.wall, main.map(b => rect(b)), .16, f.top);
  if (f.kind === 4) {
    const b = f.blocks[2];
    unionSolid(M.stone, [rect(b, .08)], 0, .16);
    unionSolid(M.blue, [rect(b)], .16, f.top);
  }
  for (let i = 1; i < f.floors; i++) {
    const y = .16 + i * 1.65 + .0025;
    unionSolid(M.trim, f.blocks.map(b => rect(b, .09)), y - .0375, y + .0375);
  }
  unionSolid(M.roof, f.blocks.map(b => rect(b, .30)), f.top, f.top + .13);
  const parapets = [];
  for (const b of f.blocks) for (const s of [-1, 1]) {
    const a = point(b, s * (b.w / 2 + .15), 0), c = point(b, 0, s * (b.d / 2 + .15));
    parapets.push(rect({ x: a[0], z: a[1], w: .10, d: b.d + .30, angle: b.angle }));
    parapets.push(rect({ x: c[0], z: c[1], w: b.w + .30, d: .10, angle: b.angle }));
  }
  // Keep the original interior parapet divisions over the wing intersections.
  unionSolid(M.wall, parapets, f.top, row.h);
  if (f.kind === 4) box(M.trim, 0, row.h - .09, 3.22, 1.35, .18, 1.35);
}

function window(M, x, y, z, angle, width, height, scene) {
  local(x, y, z, angle, () => {
    relief(M.trim, 0, 0, .025, width + .13, height + .13, .075);
    decal(M.glass, 0, 0, .091, width, height, '+z');
    if (scene % 4 !== 0) for (const s of [-1, 1]) decal(M.curtain, s * (width / 2 - .018), .012, .096, .026, height - .03, '+z');
    if (scene % 11 === 3) {
      decal(M.wood, 0, -height / 2 + .047, .099, width - .08, .025, '+z');
      for (let i = 0; i < 3; i++) decal(i % 2 ? M.cloth : M.accent, -.13 + i * .085, -height / 2 + .12, .102, .048, .12 + i % 2 * .04, '+z');
    } else if (scene % 9 === 2) {
      decal(M.pot, width * .24, -height / 2 + .064, .099, .075, .09, '+z');
      decal(M.leaf, width * .24, -height / 2 + .15, .103, .13, .12, '+z');
    }
    smallBox(M.trim, 0, 0, .110, .035, height, .024);
    smallBox(M.trim, 0, -.0475, .114, width, .035, .024);
    smallBox(M.trim, 0, -height / 2 - .07, .085, width + .22, .07, .19);
  });
}

function windows(M, f) {
  const visible = [], buried = (owner, x, z) => f.plans.some((p, i) => i !== owner && inside([x, z], p));
  let scene = 0;
  for (const [owner, b] of f.blocks.entries()) {
    if (b.stair) {
      for (let floor = 1; floor < f.floors; floor++) window(M, 0, 1.015 + floor * 1.65, 3.845, 0, .35, .90, scene++);
      continue;
    }
    const p = rect(b);
    for (let edge = 0; edge < 4; edge++) {
      const a = p[edge], end = p[(edge + 1) % 4], dx = end[0] - a[0], dz = end[1] - a[1], length = Math.hypot(dx, dz);
      const nx = dz / length, nz = -dx / length, angle = Math.atan2(nx, nz) * 180 / Math.PI;
      const count = edge % 2 === 0 ? b.nx : b.nz;
      const width = edge % 2 === 0 ? Math.min(.66, b.w / (b.nx + 1) * .70) : .60;
      for (let n = 0; n < count; n++) {
        const t = (n + 1) / (count + 1), x = a[0] + dx * t, z = a[1] + dz * t;
        if (buried(owner, x + nx * .02, z + nz * .02)) continue;
        for (let floor = 0; floor < f.floors; floor++) {
          if (floor === 0 && nz > .99 && owner === 0 && Math.abs(x) < .73) continue;
          const y = 1.04 + floor * 1.65;
          window(M, x, y, z, angle, width, .77, scene++);
          visible.push({ x, y, z, angle, width, floor, owner, nx, nz });
        }
      }
    }
  }
  return visible;
}

function entry(M, row, f) {
  const front = row.entrance.z, x = row.entrance.x;
  // On the V plan the two jambs reach the actual oblique wing walls, rather
  // than stopping at the floating backing panel of the low-detail original.
  const wall = f.kind === 2 ? ((.45 - 1.6) * Math.cos(.43) + 1.35) / Math.sin(.43) - .08 : f.front;
  const depth = front - wall;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected wing apartment entrance normal');
  // The dark, solid short jambs connect the catalog entrance plane to the
  // original recessed wall under the unchanged 1.42 x .72 blue canopy.
  for (const s of [-1, 1]) {
    box(M.door, x + s * .45, .87, wall + depth / 2, .08, 1.42, depth);
    relief(M.trim, x + s * .45, .87, front - .036, .08, 1.42, .08);
    box(M.trim, x + s * .53, .82, front - .05, .065, 1.64, .065);
    box(M.brass, x + s * .53, .04, front - .05, .085, .08, .085);
  }
  box(M.door, x, 1.53, wall + depth / 2, .82, .10, depth);
  box(M.door, x, .81, front - .03, .82, 1.30, .06);
  smallBox(M.brass, x, .81, front + .018, .018, 1.10, .020);
  for (const s of [-1, 1]) smallBox(M.brass, x + s * .246, .81, front + .014, .018, 1.10, .018);
  box(M.brass, x + .235, .84, front + .036, .025, .17, .025);
  box(M.brass, x + .235, .84, front + .022, .025, .025, .052);
  relief(M.trim, x, 1.54, front - .036, .90, .08, .08);
  box(M.stone, x, .04, wall + (depth + .055) / 2, 1.34, .08, depth + .055);
  box(M.trim, x, .12, wall + (depth + .025) / 2, 1.06, .08, depth + .025);
  box(M.iron, x, .164, front - .14, .68, .008, .25);
  box(M.blue, x, 1.69, front - .28, 1.42, .10, .72);
  box(M.blue, x, 1.665, f.front + .025, 1.24, .05, .08);
  for (const s of [-1, 1]) box(M.brass, x + s * .53, 1.80, front - .13, .025, .12, .025);
  roundedBox(M.accent, x, 1.94, front - .13, 1.58, .30, .07, .010, soft);
  atlas(M.sign, [0, (f.kind - 1) * 64, 512, 64], x, 1.94, front - .090, 1.52, .265, 512, 256);
  box(M.steel, x + .45, 1.05, front + .010, .07, .15, .025);
  decal(M.iron, x + .45, 1.085, front + .026, .043, .038, '+z');
  tube(M.brass, x + .45, 1.005, front + .031, .012, .01, 'z');
  box(M.iron, x - .51, 1.40, front - .005, .08, .20, .06);
  box(M.lamp, x - .51, 1.40, front + .033, .06, .12, .03);
  for (const s of [-1, 1]) box(M.iron, x - .51, 1.40 + s * .073, front + .034, .09, .022, .05);
  relief(M.accent, x - .63, 1.49, front - .045, .24, .16, .06);
  atlas(M.labels, [(f.kind - 1) * 64, 68, 64, 27], x - .63, 1.49, front - .010, .215, .12);
  // The mailbox and notice board are mounted directly against solid masonry.
  const mail = () => {
    relief(M.accent, 0, .64, .055, .25, .27, .11);
    box(M.iron, 0, .71, .117, .19, .016, .014);
    atlas(M.labels, [0, 228, 256, 28], 0, .61, .115, .21, .055);
  };
  if (f.kind === 2) {
    const p = point(f.blocks[0], 1.35, 1.80);
    local(p[0], 0, p[1], f.blocks[0].angle + 90, mail);
  } else if (f.kind === 4) local(-.625, 0, 3.48, -90, mail);
  else local(-.79, 0, wall, 0, mail);
}

function plant(M, x, z, scale = 1, y = 0) {
  tube(M.pot, x, y + .105 * scale, z, .13 * scale, .21 * scale);
  tube(M.trim, x, y + .22 * scale, z, .145 * scale, .035 * scale);
  leaf(M.leaf, x, y + .37 * scale, z, .17 * scale, .18 * scale, .14 * scale);
  leaf(M.leafLight, x + .055 * scale, y + .51 * scale, z, .12 * scale, .14 * scale, .11 * scale);
}

function bench(M, x = 0, z = .27, width = .94) {
  for (const s of [-1, 1]) {
    box(M.iron, x + s * width * .34, .18, z, .035, .36, .26);
    box(M.iron, x + s * width * .34, .43, z - .12, .030, .32, .03);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .375, z - .10 + i * .095, width, .045, .075, { uv: .70 });
  for (const y of [.49, .60]) box(M.wood, x, y, z - .12, width, .07, .035, { uv: .70 });
}

function bins(M, x, wall = 0) {
  for (let i = 0; i < 2; i++) {
    const xx = x + i * .28;
    box(i ? M.blue : M.accent, xx, .205, wall + .16, .24, .41, .24);
    box(M.iron, xx, .425, wall + .16, .26, .03, .26);
    atlas(M.labels, [i * 128, 100, 128, 28], xx, .24, wall + .286, .205, .065);
    smallBox(M.steel, xx, .36, wall + .291, .11, .02, .014);
  }
}

function aircon(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.iron, s * .20, -.16, .08, .026, .026, .16);
      box(M.iron, s * .20, -.08, .015, .026, .17, .030);
    }
    roundedBox(M.trim, 0, 0, .095, .59, .28, .15, .009, soft);
    atlas(M.labels, [0, 132, 112, 84], 0, 0, .176, .54, .245);
    box(M.pipe, .32, -.12, .025, .025, .28, .05);
  });
}

function flowerBox(M, w) {
  for (const s of [-1, 1]) box(M.iron, s * w * .32, -.07, .085, .025, .14, .17);
  box(M.pot, 0, 0, .12, w, .14, .15);
  decal(M.soil, 0, .073, .12, w - .04, .11, 'up');
  for (let i = -1; i <= 1; i++) {
    leaf(i ? M.leaf : M.leafLight, i * w * .29, .14, .12, .11, .08, .07);
    if (i) leaf(M.flower, i * w * .29, .22, .13, .035, .035, .035);
  }
}

function laundryRail(M, width) {
  for (const s of [-1, 1]) {
    smallBox(M.iron, s * width * .44, -.25, .075, .025, .24, .15);
    smallBox(M.steel, s * width * .44, -.23, .153, .022, .25, .025);
  }
  smallBox(M.steel, 0, -.10, .153, width, .025, .025);
  smallBox(M.pipe, 0, -.34, .153, width, .022, .025);
  for (const s of [-1, 1]) {
    box(s < 0 ? M.cloth : M.curtain, s * width * .23, -.22, .155, width * .32, .22, .014);
    box(s < 0 ? M.cloth : M.curtain, s * width * .23, -.105, .144, width * .32, .023, .044);
    for (const dx of [-.045, .045]) smallBox(M.wood, s * width * .23 + dx, -.10, .158, .016, .043, .035);
  }
}

function services(M, row, f, visible) {
  const edges = boundary(f.blocks.filter(b => !b.stair).map(b => rect(b)));
  const rear = edges.filter(e => e.nz < -.2 && e.length > 1.8).sort((a, b) => a.a[1] + a.b[1] - b.a[1] - b.b[1]);
  for (const e of rear.slice(0, 2)) {
    const angle = Math.atan2(e.nx, e.nz) * 180 / Math.PI, x = (e.a[0] + e.b[0]) / 2, z = (e.a[1] + e.b[1]) / 2;
    local(x, 0, z, angle, () => {
      const xx = e.length / 2 - .15;
      tube(M.pipe, xx, (f.top + .18) / 2, .06, .025, f.top + .02);
      tube(M.pipe, xx, f.top + .04, .09, .025, .18, 'z');
      for (let y = .5; y < f.top; y += 3.3) box(M.steel, xx, y, .033, .065, .025, .066);
      tube(M.pipe, xx, .105, .12, .025, .14, 'z');
      box(M.steel, xx, .015, .12, .17, .03, .14);
      for (const dx of [-.045, 0, .045]) decal(M.iron, xx + dx, .032, .12, .012, .10, 'up');
      for (const floor of [0, 2, 4]) aircon(M, 0, 2.02 + floor * 1.65, 0, 0);
    });
  }
  // A shallow roof hatch and two low ventilation boxes fit below the existing
  // parapet height. No new tower, tank silhouette or roof form is introduced.
  const roof = f.blocks[0], hatch = point(roof, 0, -.55);
  local(hatch[0], f.top + .13, hatch[1], roof.angle, () => {
    box(M.steel, 0, .0225, 0, .68, .045, .48);
    box(M.iron, 0, .049, 0, .46, .008, .28);
  });
  for (const s of [-1, 1]) {
    const q = point(roof, 0, s * (roof.d / 2 - .65));
    local(q[0], f.top + .13, q[1], roof.angle, () => {
      box(M.steel, 0, .045, 0, .58, .09, .34);
      box(M.roof, 0, .098, 0, .65, .016, .40);
      for (let i = -1; i <= 1; i++) decal(M.iron, i * .12, .046, .174, .055, .04, '+z');
    });
  }
  const gardens = visible.filter(w => w.floor === 1 && w.nz > .25 && Math.abs(w.x) > .9).sort((a, b) => b.z - a.z);
  for (const w of gardens.slice(0, 3)) local(w.x, w.y - .49, w.z, w.angle, () => flowerBox(M, Math.min(.60, w.width + .04)));
  const fronts = visible.filter(w => w.floor === 0 && w.nz > .25).sort((a, b) => b.z - a.z);
  for (const w of fronts.slice(0, 2)) local(w.x, w.y + .54, w.z, w.angle, () => {
    const first = allParts().length;
    box(M.accent, 0, 0, .075, w.width + .23, .03, .17);
    for (const s of [-1, 1]) decal(M.curtain, s * .23, .019, .075, .095, .164, 'up');
    for (const p of allParts().slice(first)) transform(p, { rotX: 12, about: [0, 0, .075] });
    box(M.accent, 0, -.030, .158, w.width + .23, .045, .023);
    for (const s of [-1, 1]) box(M.iron, s * .26, -.05, .05, .024, .10, .10);
  });
  const numbers = visible.filter(w => w.floor === f.floors - 1 && w.nz > .25 && Math.abs(w.x) > .9).sort((a, b) => b.z - a.z);
  for (const w of numbers.slice(0, 2)) local(w.x, w.y + .60, w.z, w.angle, () => {
    relief(M.accent, 0, 0, .024, .38, .25, .048);
    atlas(M.labels, [(f.kind - 1) * 64, 0, 64, 64], 0, 0, .053, .34, .225);
  });
  const frontService = visible.filter(w => w.floor === 3 && w.nz > .25 && Math.abs(w.x) > .9).sort((a, b) => b.z - a.z)[0];
  if (frontService) aircon(M, frontService.x, frontService.y - .65, frontService.z, frontService.angle);
  const rearLaundry = visible.filter(w => w.floor === 2 && w.nz < -.25).sort((a, b) => a.z - b.z)[0];
  const frontLaundry = visible.filter(w => w.floor === 2 && w.nz > .25 && Math.abs(w.x) > .9).sort((a, b) => b.z - a.z).at(-1);
  for (const w of [rearLaundry, frontLaundry].filter(Boolean)) local(w.x, w.y, w.z, w.angle, () => laundryRail(M, Math.min(.60, w.width + .02)));
}

function street(M, row, f) {
  plant(M, f.kind === 2 ? .80 : .88, f.kind === 2 ? row.entrance.z + .10 : f.front + .28, .83);
  if (f.kind !== 4) plant(M, -.78, row.entrance.z - .22, .65);
  let x, z, angle;
  if (f.kind === 1) { x = 2.0; z = -.55; angle = 0; }
  if (f.kind === 2) { const p = point(f.blocks[1], 0, 3.1); [x, z] = p; angle = f.blocks[1].angle; }
  if (f.kind === 3) { [x, z] = point(f.blocks[1], -1.25, .61); angle = 30; }
  if (f.kind === 4) { x = 2.75; z = .67; angle = 0; }
  local(x, 0, z, angle, () => {
    bench(M);
    bins(M, -.92);
    plant(M, .77, .24, .72);
    relief(M.accent, -.70, .82, .025, .44, .30, .05);
    atlas(M.labels, [124, 132, 128, 84], -.70, .82, .054, .40, .255);
    box(M.steel, -.70, .99, .058, .48, .025, .116);
  });
}

export default async function make(row) {
  const match = row.short.match(/res-urban-wing-apartment-00([1-4])-v1$/);
  if (!match) throw Error(`Unexpected bld435 row: ${row.short}`);
  const kind = Number(match[1]), f = form(row, kind), { materials, M } = palette(kind);
  structure(M, row, f);
  const visible = windows(M, f);
  entry(M, row, f);
  services(M, row, f, visible);
  street(M, row, f);
  exactBounds(row);
  return { materials, textures: await apartmentTextures(), bake: { strength: .15, far: .30 } };
}
