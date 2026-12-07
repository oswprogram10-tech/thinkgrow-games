// Four neighbourhood shops. A retains its hipped roof; B retains the two-storey
// shell, parapet, rooftop gable, wraparound red canopy and original 10 cm posts.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, woodTexture, tileTexture, drawing } from '../../style.mjs';
import { sourceParts, bounds } from './_bundle-bld090-source.mjs';

const linear = c => c.map(v => { const s = v / 255; return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4; });
const color = (c, gain = 1) => [...linear(c).map(v => v * gain), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const soft = { seg: 1, res: 10 };
const RECT = {
  fruit: [0, 0, 256, 80], meat: [0, 80, 256, 80],
  number0: [0, 160, 64, 32], number1: [64, 160, 64, 32],
  number2: [128, 160, 64, 32], number3: [192, 160, 64, 32],
  open: [0, 192, 128, 24], service: [128, 192, 128, 24],
  fruitMenu: [0, 216, 64, 40], meatMenu: [64, 216, 64, 40],
  fresh: [128, 216, 64, 40], local: [192, 216, 64, 40],
};

async function textures() {
  const text = (x, y, size, value, fill = '#f8f4e8') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${fill}">${value}</text>`;
  let svg = '<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f8f4e8"/>';
  svg += '<rect x="1" y="1" width="254" height="78" rx="6" fill="#527e69"/><rect x="5" y="5" width="246" height="70" rx="4" fill="none" stroke="#f0dea0" stroke-width="2"/>';
  svg += text(128, 20, 12, '싱싱한 우리 동네') + text(128, 55, 37, '과일가게') + text(128, 71, 10, '제철 과일 · 달콤한 하루');
  svg += '<rect x="1" y="81" width="254" height="78" rx="6" fill="#a55246"/><rect x="5" y="85" width="246" height="70" rx="4" fill="none" stroke="#f0dea0" stroke-width="2"/>';
  svg += text(128, 100, 12, '정직하게 준비하는') + text(128, 135, 39, '정육점') + text(128, 151, 10, '한우 · 한돈 · 매일 신선하게');
  ['12-1', '12-2', '14-1', '14-2'].forEach((n, i) => {
    svg += `<rect x="${i * 64 + 1}" y="161" width="62" height="30" rx="3" fill="#5c708c"/>` + text(i * 64 + 32, 183, 19, n);
  });
  svg += '<rect x="1" y="193" width="126" height="22" rx="3" fill="#527e69"/>' + text(64, 209, 15, '영업중 · 어서오세요');
  svg += '<rect x="129" y="193" width="126" height="22" rx="3" fill="#5c708c"/>' + text(192, 209, 13, '직원 출입 · 배송');
  for (let i = 0; i < 4; i++) svg += `<rect x="${i * 64 + 1}" y="217" width="62" height="38" rx="3" fill="${i % 2 ? '#5c708c' : '#527e69'}"/>`;
  svg += text(32, 232, 11, '오늘의 과일') + text(32, 248, 12, '제철 · 산지직송');
  svg += text(96, 232, 11, '오늘의 정육') + text(96, 248, 12, '한우 · 한돈');
  svg += text(160, 232, 11, '매일 신선') + text(160, 248, 12, '좋은 먹거리');
  svg += text(224, 232, 11, '우리 동네') + text(224, 248, 12, '함께 나눠요') + '</svg>';
  return [await woodTexture('oak', { size: 128, seed: 900, marks: false }),
    await tileTexture(P.ivory, { size: 128, count: 5, grout: P.sand, seed: 901 }),
    await drawing(svg, 256, 256)];
}

function look(row) {
  const extended = row.short.includes('-b-v1'), fruit = row.short.includes('-02-');
  const materials = [], M = {};
  const add = (name, c, gain = 1) => { M[name] = materials.length; materials.push({ name: 'bld090-' + name, color: color(c, gain) }); };
  add('wall', extended ? (fruit ? mix(P.cream, P.butter, .65) : mix(P.cream, P.blush, .70)) : P.cream);
  add('trim', P.ivory);
  add('base', P.sand);
  add('accent', extended ? P.navy : P.teal, .74);
  add('sign', fruit ? mix(P.teal, P.sage, .4) : P.clay, .52);
  add('steel', P.steel, .66);
  add('dark', P.charcoal, .70);
  add('gold', P.brass);
  add('yellow', P.butter);
  add('clay', P.clay);
  add('blush', P.blush, .95);
  add('meat', mix(P.clay, P.blush, .50), .88);
  add('leaf', P.sage, .58);
  add('mint', P.mint);
  add('sky', P.sky);
  add('light', P.white);
  add('soil', WOODS.walnut.base, .35);
  M.wood = materials.length; materials.push({ name: 'bld090-shared-oak', texture: 0 });
  M.tile = materials.length; materials.push({ name: 'bld090-shared-ivory-tiles', texture: 1 });
  M.atlas = materials.length; materials.push({ name: 'bld090-shared-Korean-signs', texture: 2 });
  const originals = new Map();
  const original = (key, rgba, alpha) => {
    if (!originals.has(key)) {
      originals.set(key, materials.length);
      materials.push({ name: 'bld090-original-' + key, color: rgba, ...(alpha === 'BLEND' ? { alpha: 'blend' } : {}) });
    }
    return originals.get(key);
  };
  return { M, materials, extended, fruit, original };
}

function label(M, which, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing), [a, b, rw, rh] = RECT[which];
  p.uvs = p.uvs.map((v, i) => ((i % 2 ? b : a) + v * (i % 2 ? rh : rw)) / 256);
  return p;
}

function local(x, y, z, facing, fn) {
  const start = allParts().length; fn();
  const rotY = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 }[facing];
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function disc(material, x, y, z, r) {
  const positions = [x, y, z], normals = [0, 0, 1], uvs = [.5, .5], indices = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
    positions.push(x + r * c, y + r * s, z); normals.push(0, 0, 1); uvs.push(.5 + c / 2, .5 + s / 2);
    indices.push(0, i + 1, (i + 1) % 8 + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices, box: bounds(positions), decal: true });
}

function rod(mat, a, b, radius = .022, seg = 6) {
  const d = b.map((v, i) => v - a[i]), len = Math.hypot(...d);
  const p = cylinder(mat, 0, 0, 0, radius, len, { seg, res: 20 });
  transform(p, { rotZ: -Math.atan2(d[0], d[1]) * 180 / Math.PI,
    rotX: Math.asin(d[2] / len) * 180 / Math.PI, move: a.map((v, i) => (v + b[i]) / 2) });
  return p;
}

function lamp(M, x, y, z, facing = '+z') {
  local(x, y, z, facing, () => {
    box(M.accent, 0, 0, .018, .12, .20, .036);
    box(M.accent, 0, .07, .07, .20, .045, .14);
    roundedBox(M.light, 0, -.012, .079, .115, .12, .08, .012, soft);
  });
}

function plant(M, x, z, floor = 0, size = 1) {
  const start = allParts().length;
  cylinder(M.clay, 0, .13, 0, .13, .26, { seg: 8, res: 10 });
  cylinder(M.gold, 0, .25, 0, .146, .04, { seg: 8, res: 10 });
  cylinder(M.soil, 0, .273, 0, .117, .008, { seg: 8, res: 10 });
  box(M.leaf, 0, .40, 0, .025, .28, .025);
  for (let i = 0; i < 5; i++) {
    const a = i * 2.4, c = Math.cos(a), s = Math.sin(a), y = .32 + i * .035;
    const q = [[0, y, 0], [c * .11 - s * .052, y + .065, s * .11 + c * .052],
      [c * .23, y + .12, s * .23], [c * .11 + s * .052, y + .065, s * .11 - c * .052],
      [c * .11, y + .095, s * .11]];
    const positions = [...q.flat(), ...q.flat()], n = [-c * .20, Math.sqrt(.96), -s * .20];
    const normals = [...q.flatMap(() => n), ...q.flatMap(() => n.map(v => -v))];
    const indices = [0, 1, 4, 1, 2, 4, 2, 3, 4, 3, 0, 4, 5, 9, 6, 6, 9, 7, 7, 9, 8, 8, 9, 5];
    allParts().push({ material: i % 2 ? M.leaf : M.mint, positions, normals,
      uvs: positions.flatMap((v, j) => j % 3 === 0 ? [v, positions[j + 2]] : []), indices, box: bounds(positions) });
  }
  for (const p of allParts().slice(start)) {
    p.positions = p.positions.map((v, i) => v * size + [x, floor, z][i % 3]);
    p.box = bounds(p.positions);
  }
}

function bench(M, x, z, w = .92, facing = '+z') {
  local(x, 0, z, facing, () => {
    for (const s of [-1, 1]) {
      box(M.accent, s * w * .35, .22, 0, .045, .44, .28);
      box(M.accent, s * w * .35, .56, -.12, .045, .38, .045);
    }
    for (let i = 0; i < 3; i++) box(M.wood, 0, .455, -.11 + i * .105, w, .045, .085);
    for (const y of [.61, .73]) box(M.wood, 0, y, -.13, w, .085, .035);
  });
}

function bin(M, x, z) {
  roundedBox(M.accent, x, .24, z, .27, .48, .24, .025, soft);
  box(M.dark, x, .495, z, .295, .04, .265);
  box(M.trim, x, .32, z + .124, .11, .085, .008);
  box(M.steel, x, .526, z, .11, .025, .045);
}

function menu(M, x, z, fruit) {
  const y = .36;
  roundedBox(M.wood, x, y, z, .45, .64, .06, .017, soft);
  label(M, fruit ? 'fruitMenu' : 'meatMenu', x, y + .035, z + .034, .38, .45);
  for (const s of [-1, 1]) {
    rod(M.wood, [x + s * .18, .008, z - .16], [x + s * .18, .65, z], .022);
    box(M.dark, x + s * .18, .004, z - .16, .045, .008, .045);
    box(M.gold, x + s * .19, .23, z - .07, .022, .022, .20);
  }
}

function entry(M, row, shell) {
  const { x, z } = row.entrance, wall = shell.max[2], depth = z - wall;
  // A real framed door at the exact navigation entrance. Thin return jambs join
  // the original wall to the leaf, beneath the unchanged full-width canopy.
  const top = 1.72, bottom = .16, width = .88, t = .08;
  for (const s of [-1, 1]) box(M.trim, x + s * (width - t) / 2, (top + bottom) / 2,
    wall + depth / 2, t, top - bottom, depth + .012);
  box(M.trim, x, top - t / 2, wall + depth / 2, width - 2 * t, t, depth + .012);
  box(M.accent, x, .88, z - .03, .72, 1.40, .06);
  for (const s of [-1, 1]) {
    box(M.gold, x + s * .225, .89, z + .010, .018, 1.18, .014);
    box(M.mint, x + s * .10, 1.19, z + .012, .12, .40, .018);
  }
  box(M.gold, x, .47, z + .012, .65, .045, .018);
  for (const y of [.78, 1.02]) box(M.steel, x + .25, y, z + .029, .035, .035, .058);
  box(M.steel, x + .25, .90, z + .058, .035, .26, .035);
  label(M, 'open', x, 1.47, z + .025, .60, .112);
  box(M.base, x, .08, z - .04, 1.02, .16, .30);
  box(M.trim, x, .04, z + .16, 1.09, .08, .14);
  // A narrow landing only under the extended door surround, never a plaza.
  box(M.tile, x, .08, wall + depth / 2 - .07, .72, .16, depth);
  lamp(M, x + .57, 1.62, wall);
}

function windowLife(M, p, fruit, upper = false, facing = '+z') {
  const b = p.box, cx = (b.min[0] + b.max[0]) / 2, cy = (b.min[1] + b.max[1]) / 2;
  const w = facing === '+z' ? b.max[0] - b.min[0] : b.max[2] - b.min[2];
  const h = b.max[1] - b.min[1];
  const x = facing === '+z' ? cx : b.max[0], z = facing === '+z' ? b.max[2] : (b.min[2] + b.max[2]) / 2;
  // Shallow, softly tinted display silhouettes sit behind the original raised
  // muntins. The original clean, flat mint pane itself is never textured.
  local(x, cy, z, facing, () => {
    box(M.mint, -w * .41, .035, .008, w * .075, h * .75, .008);
    box(M.mint, w * .41, .035, .008, w * .075, h * .75, .008);
    box(M.gold, 0, -h * .33, .009, w * .76, .025, .009);
    if (upper) {
      box(M.sky, -w * .14, -h * .23, .012, w * .19, h * .15, .008);
      box(M.blush, w * .12, -h * .22, .013, w * .12, h * .19, .008);
      box(M.leaf, w * .27, -h * .20, .014, w * .10, h * .22, .008);
    } else {
      for (let i = 0; i < 4; i++) {
        const xx = (i - 1.5) * w * .17;
        if (fruit) {
          disc(i % 2 ? M.yellow : M.clay, xx, -h * .24, .017, Math.min(w * .061, h * .07));
          box(M.leaf, xx + .02, -h * .16, .016, .025, .025, .008);
        } else {
          box(M.trim, xx, -h * .25, .012, w * .14, h * .12, .008);
          box(M.blush, xx, -h * .24, .018, w * .105, h * .075, .008);
        }
      }
      box(M.gold, 0, h * .20, .009, w * .72, .022, .009);
      for (let i = 0; i < 3; i++) box([M.mint, M.yellow, M.blush][i], (i - 1) * w * .24, h * .29, .013, w * .13, h * .16, .009);
    }
  });
}

function canopyDetails(M, canopy, extended) {
  const b = canopy.box, w = b.max[0] - b.min[0], cx = (b.max[0] + b.min[0]) / 2;
  const n = Math.floor(w / .40), step = w / n;
  // Stripes are separate, offset faces; the original slab supplies the full
  // depth, thickness, height, and green/red colour.
  for (let i = 0; i < n; i++) {
    const x = b.min[0] + step * (i + .5);
    decal(M.trim, x, b.max[1] + .003, (b.min[2] + b.max[2]) / 2, .095, b.max[2] - b.min[2] - .025, 'up');
    box(i % 2 ? M.trim : canopy.material, x, b.min[1] - .028, b.max[2] - .016, step - .012, .056, .032);
  }
  // Two downlights attach to the underside, clear of the sign stems.
  for (const s of [-1, 1]) {
    box(M.accent, cx + s * w * .31, b.min[1] - .015, b.min[2] + .27, .24, .03, .11);
    box(M.light, cx + s * w * .31, b.min[1] - .035, b.min[2] + .27, .19, .013, .07);
  }
  if (extended) {
    for (const s of [-1, 1]) box(M.gold, cx + s * (w / 2 - .10), .08, b.max[2] - .10, .10, .16, .10);
  }
}

function signDetails(M, sign, canopy, shell, fruit) {
  const b = sign.box, x = (b.min[0] + b.max[0]) / 2, y = (b.min[1] + b.max[1]) / 2;
  label(M, fruit ? 'fruit' : 'meat', x, y, b.max[2] + .006, b.max[0] - b.min[0] - .09, b.max[1] - b.min[1] - .075);
  for (const s of [-1, 1]) {
    const sx = x + s * .56;
    box(M.steel, sx, (canopy.box.max[1] + b.min[1]) / 2, b.min[2] + .035,
      .035, b.min[1] - canopy.box.max[1], .055);
    box(M.steel, sx, y - .12, (shell.max[2] + b.min[2]) / 2, .035, .065, b.min[2] - shell.max[2]);
  }
  // Side-mounted number plaque is readable beside the door/window.
  const plateX = shell.max[0] - .18;
  box(M.accent, plateX, 1.80, shell.max[2] + .02, .27, .18, .04);
}

function stall(M, original, fruit, extended) {
  const b = original.box, x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2;
  const w = b.max[0] - b.min[0], d = b.max[2] - b.min[2], top = b.max[1];
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(M.wood, x + sx * (w / 2 - .07), .05, z + sz * (d / 2 - .06), .07, .10, .07);
  for (const y of [.21, .37, .53]) {
    box(M.gold, x, y, b.max[2] + .005, w - .05, .022, .012);
  }
  if (fruit) {
    for (const sx of [-1, 1]) box(M.wood, x + sx * (w / 2 - .018), top + .065, z, .036, .13, d);
    box(M.wood, x, top + .026, b.max[2] - .016, w - .072, .052, .032);
    for (const xx of [-.17, .17]) box(M.wood, x + xx, top + .03, z, .025, .06, d - .04);
    for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) {
      const px = x + (i - 2.5) * .145, pz = z + (j - .5) * .17;
      cylinder(i < 2 ? M.clay : i < 4 ? M.yellow : M.leaf, px, top + .068, pz, .065, .12, { seg: 8, bevel: .018, res: 10 });
      box(M.leaf, px, top + .135, pz, .016, .025, .016);
    }
  } else {
    box(M.steel, x, top + .015, z, w, .03, d);
    for (let i = 0; i < 3; i++) {
      const px = x + (i - 1) * .30;
      roundedBox(M.trim, px, top + .035, z, .255, .04, .34, .013, soft);
      roundedBox(M.meat, px, top + .17, z, .20, .23, .18, .025, soft);
      box(M.blush, px, top + .295, z, .12, .008, .13);
      for (const s of [-1, 1]) box(M.trim, px + s * .055, top + .18, z + .094, .02, .15, .009);
    }
  }
  label(M, fruit ? 'fresh' : 'meatMenu', x, .40, b.max[2] + .014, .55, .23);
}

function airConditioner(M, x, y, wallZ, depth) {
  local(x, y, wallZ, '-z', () => {
    const d = Math.min(.14, depth - .03);
    for (const s of [-1, 1]) {
      box(M.steel, s * .27, -.27, d / 2, .045, .05, d);
      box(M.steel, s * .27, -.16, .015, .045, .27, .03);
    }
    roundedBox(M.trim, 0, 0, d / 2, .77, .46, d, .022, soft);
    cylinder(M.dark, -.13, 0, d + .008, .15, .016, { axis: 'z', seg: 12, res: 10 });
    cylinder(M.steel, -.13, 0, d + .020, .045, .016, { axis: 'z', seg: 8, res: 10 });
    for (let i = 0; i < 4; i++) {
      const p = box(M.steel, -.13, 0, d + .020, .26, .016, .012);
      transform(p, { rotZ: i * 45, about: [-.13, 0, d + .020] });
    }
    for (let i = 0; i < 4; i++) box(M.steel, .24, -.12 + i * .08, d + .009, .16, .018, .014);
  });
}

function serviceWindow(M, glazing, x, y, z) {
  local(x, y, z, '-z', () => {
    const w = 1.10, h = .62, t = .065;
    box(glazing, 0, 0, .025, w - .10, h - .10, .035);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w - t) / 2, 0, .04, t, h, .08);
      box(M.trim, 0, s * (h - t) / 2, .04, w - t * 2, t, .08);
      box(M.mint, s * w * .40, .015, .051, .06, h * .73, .009);
    }
    box(M.trim, 0, 0, .064, .035, h - .10, .032);
    box(M.trim, 0, -h / 2 - .025, .065, w + .10, .05, .13);
    box(M.gold, 0, -h * .30, .053, .70, .023, .009);
    for (let i = 0; i < 3; i++) box([M.sky, M.yellow, M.blush][i], (i - 1) * .20, -h * .18,
      .060, .12, h * (.18 + i * .025), .009);
  });
}

function services(M, row, shell, rearDoor, extended, glazing, rooftop) {
  const rear = shell.min[2], top = shell.max[1], lx = shell.min[0], rx = shell.max[0];
  const margin = rear + row.d / 2;
  airConditioner(M, rx - .68, 1.27, rear, margin);
  // Refrigerant chase runs down from the supported condenser.
  box(M.trim, rx - .26, .68, rear - .03, .042, 1.04, .06);
  for (const x of [lx + .18, rx - .12]) {
    cylinder(M.accent, x, top / 2, rear - .047, .028, top - .12, { seg: 8, res: 20 });
    for (const y of [.38, top - .30]) box(M.steel, x, y, rear - .030, .072, .04, .06);
    box(M.accent, x, .12, rear - .065, .056, .056, .09);
    const gutterZ = -row.d / 2 + .06;
    box(M.accent, x, top - .045, (rear - .047 + gutterZ) / 2, .056, .056, rear - .047 - gutterZ);
    if (extended) box(M.steel, x, top, gutterZ, .08, .09, .08);
  }
  const rb = rearDoor.box, dx = (rb.min[0] + rb.max[0]) / 2, dz = rb.min[2];
  box(M.base, dx, .06, (dz - row.d / 2) / 2, .82, .12, dz + row.d / 2 - .01);
  box(M.trim, dx, .15, (rear + dz) / 2, .82, .06, rear - dz + .04);
  label(M, 'service', dx, 1.39, dz - .006, .54, .10, '-z');
  lamp(M, dx + .52, 1.63, rear, '-z');
  box(M.wood, rx - 1.34, 1.15, rear - .035, .30, .27, .07);
  box(M.dark, rx - 1.34, 1.21, rear - .074, .22, .024, .008);
  label(M, 'local', rx - 1.34, 1.10, rear - .076, .22, .10, '-z');
  // The roof fitting is lower than the existing roof ridge in both variants.
  if (extended) {
    const cx = (lx + rx) / 2;
    for (const s of [-1, 1]) serviceWindow(M, glazing, cx + s * 1.15, 3.43, rear);
    const rb = rooftop.box, vx = (rb.min[0] + rb.max[0]) / 2, vy = (rb.min[1] + rb.max[1]) / 2;
    box(M.trim, vx, vy, rb.max[2] + .017, .39, .30, .034);
    box(M.dark, vx, vy, rb.max[2] + .038, .32, .23, .016);
    for (let i = 0; i < 4; i++) box(M.steel, vx, vy - .08 + i * .054, rb.max[2] + .053, .30, .020, .018);
    const x = rx - .70, z = rear + .73, floor = 4.26;
    box(M.steel, x, floor + .04, z, .72, .08, .72);
    cylinder(M.sky, x, floor + .43, z, .29, .70, { seg: 12, res: 10 });
    for (const y of [floor + .14, floor + .68]) cylinder(M.steel, x, y, z, .301, .035, { seg: 12, res: 10 });
    cylinder(M.accent, x, floor + .80, z, .31, .04, { seg: 12, res: 10 });
    rod(M.steel, [x + .28, floor + .30, z], [x + .44, floor + .30, z], .026);
    box(M.steel, x + .44, floor - .03, z, .052, .65, .052);
  } else {
    // A low vent emerges from the original rear hip slope; it cannot become a tower.
    const x = rx * .54, z = rear + .71, bottom = 2.91;
    box(M.steel, x, bottom + .10, z, .25, .20, .25);
    box(M.accent, x, bottom + .215, z, .35, .04, .35);
    for (let i = 0; i < 3; i++) box(M.dark, x, bottom + .06 + i * .045, z - .129, .19, .018, .012);
  }
}

function roofSeams(M, roof) {
  const b = roof.box, front = b.max[2], rear = b.min[2], cy = (front + rear) / 2;
  const w = b.max[0] - b.min[0], ridgeHalf = w / 4;
  // Roof-top seams stop short of the ridge, retaining the exact catalog height.
  for (let i = -3; i <= 3; i++) {
    const x = i * ridgeHalf / 3;
    for (const z0 of [rear + .04, front - .04]) {
      rod(M.steel, [x * 1.02, b.min[1] + .022, z0], [x * .98, b.max[1] - .020, cy + (z0 < cy ? -.08 : .08)], .007, 4);
    }
  }
}

function ensureBounds(row) {
  const parts = allParts(), target = [row.w, row.h, row.d], origin = [-row.w / 2, 0, -row.d / 2];
  const lo = [0, 1, 2].map(k => Math.min(...parts.filter(p => !p.decal).map(p => p.box.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...parts.filter(p => !p.decal).map(p => p.box.max[k])));
  for (let k = 0; k < 3; k++) if (Math.abs(lo[k] - origin[k]) > .001 || Math.abs(hi[k] - origin[k] - target[k]) > .001) {
    throw Error(`bld090 bounds exceeded on axis ${k}: ${lo[k]}..${hi[k]}, expected ${origin[k]}..${origin[k] + target[k]}`);
  }
  // Source coordinates differ from the catalog only by float32 rounding. Snap
  // just the extreme vertices, preserving the exact entrance and all parts.
  for (const p of parts) {
    p.positions = p.positions.map((v, i) => {
      const k = i % 3;
      if (Math.abs(v - origin[k]) < .00002) return origin[k];
      if (Math.abs(v - origin[k] - target[k]) < .00002) return origin[k] + target[k];
      return v;
    });
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 10000) throw Error('bld090 point budget exceeded: ' + points);
}

export default async function make(row) {
  const lookData = look(row), { M, materials, extended, fruit, original } = lookData;
  const source = sourceParts(row), shell = source[1].box;
  const green = p => Math.abs(p.color[0] - .1384) < .002;
  const trim = p => Math.abs(p.color[0] - .9473) < .002;
  const glass = p => p.sourceMaterial === 2 && p.color[0] < .5;
  const sign = source.find(p => green(p) && p.box.min[1] > 2);
  const canopy = source.find(p => p.sourceMaterial === 1 && p.box.max[0] - p.box.min[0] > 4 && p.box.min[2] > 0 && p.box.min[1] > 1.8 && p.box.max[1] < 2.4);
  const stallPart = source.find(p => Math.abs(p.color[0] - .6172) < .002 && p.box.max[0] - p.box.min[0] > 1 && p.box.min[1] > .09 && p.box.max[1] < .66);
  const rearDoor = source.find(p => green(p) && p.box.min[2] < shell.min[2] && p.box.max[1] < 2);
  const skipDoor = new Set(extended ? (fruit ? [2, 7, 8, 42, 43, 44, 45, 46] : [2, 7, 8, 43, 44, 45, 46, 47]) : (fruit ? [2, 3, 4, 24, 25, 26, 27, 28] : [2, 3, 4, 25, 26, 27, 28, 29]));
  const displays = [];
  for (const [index, p] of source.entries()) {
    if (skipDoor.has(index)) continue;
    // Replace the generic coffee-cup pictogram with the actual shop name.
    if (p.sourceMaterial === 2 && trim(p) && p.box.min[1] > 2) continue;
    // Refine the original counter's produce/meat in exactly the same place.
    if (p.box.min[1] >= .64 && p.box.max[1] <= .91 && p.box.min[2] > shell.max[2] + .20 &&
        (Math.abs(p.color[0] - .6584) < .002 || Math.abs(p.color[0] - .2831) < .002)) continue;
    const r = p.color[0];
    if (Math.abs(r - .8632) < .002) p.material = M.wall;
    else if (trim(p)) p.material = M.trim;
    else if (Math.abs(r - .5776) < .002) p.material = M.base;
    else if (green(p)) p.material = M.accent;
    else if (Math.abs(r - .6172) < .002) p.material = M.wood;
    else if (Math.abs(r - .6584) < .002) p.material = M.gold;
    else p.material = original(p.sourceMaterial + '/' + p.color.map(n => n.toFixed(5)).join('/'),
      p.color.map((v, k) => k < 3 ? v * (1 - (p.pbr.metallicFactor > .3 ? p.pbr.metallicFactor : 0)) : v), p.alpha);
    if (p === sign) p.material = M.sign;
    if (index === 0) {
      p.positions = p.positions.map((v, i) => i % 3 === 1 && Math.abs(v - .02) < .001 ? 0 : v);
      p.box = bounds(p.positions);
    }
    allParts().push(p);
    if (glass(p)) displays.push(p);
  }
  entry(M, row, shell);
  canopyDetails(M, canopy, extended);
  if (extended) {
    const side = source.find(p => p !== canopy && Math.abs(p.color[0] - .4851) < .002);
    for (let z = side.box.min[2] + .20; z < side.box.max[2] - .06; z += .40) {
      decal(M.trim, (side.box.min[0] + side.box.max[0]) / 2, side.box.max[1] + .003, z,
        side.box.max[0] - side.box.min[0] - .025, .095, 'up');
    }
  }
  signDetails(M, sign, canopy, shell, fruit);
  const plateX = shell.max[0] - .18;
  label(M, 'number' + (fruit ? (extended ? 1 : 0) : (extended ? 3 : 2)), plateX, 1.80, shell.max[2] + .043, .24, .145);
  for (const p of displays) windowLife(M, p, fruit, p.box.min[1] > 3, p.box.min[0] > shell.max[0] ? '+x' : '+z');
  stall(M, stallPart, fruit, extended);
  // Tiled wainscot is confined to the building walls; no added pavement slab.
  box(M.tile, (shell.min[0] + shell.max[0]) / 2, .31, shell.max[2] + .006, shell.max[0] - shell.min[0], .26, .012);
  const right = shell.max[0];
  bench(M, right - .62, row.d / 2 - .23, .82);
  plant(M, right - .15, row.d / 2 - .17, 0, .75);
  menu(M, row.entrance.x + .76, row.d / 2 - .17, fruit);
  bin(M, shell.min[0] + .20, row.d / 2 - .18);
  if (extended) plant(M, (displays[2]?.box.min[0] || shell.min[0]) + .25, shell.max[2] + .10, 3.21, .60);
  services(M, row, shell, rearDoor, extended, displays[0].material,
    extended ? source.find(p => Math.abs(p.box.min[1] - 4.30) < .001 && Math.abs(p.box.max[1] - 4.95) < .001) : null);
  if (!extended) roofSeams(M, source.find(p => p.positions.length / 3 === 14 && p.box.max[1] > 3));
  ensureBounds(row);
  return { materials, textures: await textures(), bake: { strength: .15 } };
}
