// C09 curtain / kitchenware shops. The catalog's A hipped roof and B terrace,
// rooftop gable, standing sign and post-supported wraparound canopy are retained.
// All dimensions are metres. The dark door's outer face is at row.entrance.
import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, tileTexture, drawing } from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const M = { wall: 0, trim: 1, roof: 2, roofEdge: 3, awning: 4, door: 5,
  brass: 6, glass: 7, wood: 8, tile: 9, sign: 10, labels: 11, inside: 12,
  peach: 13, lilac: 14, sage: 15, steel: 16, soil: 17, leaf: 18, lamp: 19 };

function face(mat, points) {
  const a = points[0], b = points[1], c = points[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n); const normal = n.map(v => v / len);
  const indices = points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3];
  const part = { material: mat, positions: points.flat(), normals: points.flatMap(() => normal),
    uvs: points.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part); return part;
}

// Actual holes, rather than panes placed on a solid wall: displays sit behind glass.
function wall(axis, fixed, lo, hi, y0, y1, holes, mat = M.wall) {
  const cuts = [...new Set([y0, y1, ...holes.flatMap(h => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const a = cuts[i - 1], b = cuts[i]; if (b <= a || a < y0 || b > y1) continue;
    const open = holes.filter(h => h.y0 < b && h.y1 > a).sort((a, b) => a.lo - b.lo);
    let x = lo;
    for (const h of [...open, { lo: hi, hi }]) {
      if (h.lo > x + 1e-6) {
        const mid = (x + h.lo) / 2, span = h.lo - x;
        if (axis === 'z') box(mat, mid, (a + b) / 2, fixed, span, b - a, .15);
        else box(mat, fixed, (a + b) / 2, mid, .15, b - a, span);
      }
      x = Math.max(x, h.hi);
    }
  }
}

function panel(mat, x, y, z, w, h, facing, crop) {
  const p = decal(mat, x, y, z, w, h, facing);
  if (crop) {
    const [u, v, uw, vh] = crop;
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = u + p.uvs[i] * uw; p.uvs[i + 1] = v + p.uvs[i + 1] * vh;
    }
  }
  return p;
}

function hipRoof(g) {
  const x = g.W / 2 - .05, zb = -g.D / 2 + .05, zf = g.front + .2;
  const zc = (zb + zf) / 2, r = x / 2, e = 2.63, h = g.H;
  face(M.roof, [[-x, e, zf], [x, e, zf], [r, h, zc], [-r, h, zc]]);
  face(M.roof, [[x, e, zb], [-x, e, zb], [-r, h, zc], [r, h, zc]]);
  face(M.roof, [[-x, e, zb], [-x, e, zf], [-r, h, zc]]);
  face(M.roof, [[x, e, zf], [x, e, zb], [r, h, zc]]);
  for (const z of [zb, zf]) box(M.roofEdge, 0, e, z, 2 * x, .12, .1);
  for (const xx of [-x, x]) box(M.roofEdge, xx, e, zc, .1, .12, zf - zb);
}

function terrace(g) {
  const w = g.bw + .4, d = g.bd + .4;
  box(M.roof, g.cx, 4.195, g.cz, w, .13, d);
  for (const s of [-1, 1]) {
    box(M.wall, g.cx + s * (g.bw / 2 + .2), 4.27, g.cz, .1, .28, d);
    box(M.wall, g.cx, 4.27, g.cz + s * (g.bd / 2 + .2), w, .28, .1);
  }
  const x = g.cx - .25 * g.bw, z = g.cz - .2 * g.bd, rw = g.bw * .36, rd = g.bd * .55;
  box(M.trim, x, 4.22, z, rw + .15, .16, rd + .15);
  box(M.wall, x, 4.625, z, rw, .65, rd);
  prism(M.roof, M.roof, x, 4.95, z, rw + .4, rd + .4, .7, { ridge: 'x', slab: .06, res: 0 });
  const run = (rd + .4) / 2, angle = Math.atan2(.7, run) * 180 / Math.PI;
  // The original's gable rake boards and full-height ridge cap.
  for (const end of [-1, 1]) for (const side of [-1, 1]) {
    const p = box(M.roofEdge, 0, 0, 0, .08, .11, Math.hypot(run, .7));
    transform(p, { rotX: side * angle, move: [x + end * (rw + .4) / 2, 5.3, z + side * run / 2] });
  }
  cylinder(M.roofEdge, x, 5.65, z, g.H - 5.65, rw + .4, { axis: 'x', seg: 8, res: 10 });
  g.room = { x, z, w: rw, d: rd };
}

function window(g, { c, y = 1.155, w, h = 1.08, side = false, upper = false }, kind) {
  const fixed = side ? g.right : g.front;
  // Local x is the window width; local z points out of the wall.
  const b = (mat, u, yy, depth, ww, hh, dd) => side
    ? box(mat, fixed + depth, yy, c - u, dd, hh, ww)
    : box(mat, c + u, yy, fixed + depth, ww, hh, dd);
  const t = .065;
  b(M.inside, 0, y, -.235, w + .02, h + .02, .025);
  b(M.tile, 0, y - h / 2 + .045, -.06, w, .09, .35);
  // Original 6.5 cm jambs and 3.5 cm glazing bars remain slender.
  for (const u of [-1, 1]) b(M.trim, u * (w + t) / 2, y, .045, t, h + 2 * t, .075);
  for (const v of [-1, 1]) b(M.trim, 0, y + v * (h + t) / 2, .045, w, t, .075);
  b(M.trim, 0, y - h / 2 - .07, .105, w + .22, .07, .19);
  if (kind === 'curtain' || upper) {
    b(M.brass, 0, y + h / 2 - .09, -.035, w - .08, .025, .035);
    const count = upper ? 4 : 6, sw = (w - .12) / count;
    for (let i = 0; i < count; i++) {
      const fabric = upper ? (g.B ? M.sage : M.peach) : [M.peach, M.lilac, M.sage][(i + (g.B ? 1 : 0)) % 3];
      b(fabric, -(w - .12) / 2 + sw * (i + .5), y - .015, -.035 + (i % 2) * .025, sw * .85, h - .24, .035);
    }
    b(M.wood, 0, y - h / 2 + .1, -.05, w - .07, .055, .28);
  } else {
    for (let level = 0; level < 2; level++) {
      const yy = y - h / 2 + .09 + level * h * .43;
      b(M.wood, 0, yy, -.04, w - .07, .035, .3);
      const count = side ? 2 : 3;
      for (let i = 0; i < count; i++) {
        const u = (i - (count - 1) / 2) * w * .27;
        const x = side ? fixed - .04 : c + u, z = side ? c - u : fixed - .04;
        const radius = side ? .075 : .092;
        cylinder([M.peach, M.steel, M.sage][(i + level) % 3], x, yy + .11, z, radius, .16, { seg: 8, res: 10, caps: false });
        cylinder(M.trim, x, yy + .197, z, radius * 1.04, .018, { seg: 8, res: 10 });
        b(M.brass, u, yy + .22, -.04, .035, .035, .035);
        if (!side && i === 1) for (const dir of [-1, 1]) {
          b(M.steel, u + dir * (radius + .027), yy + .135, -.04, .065, .035, .04);
        }
      }
    }
  }
  // A single, flat coloured pane, inset 2.5 cm behind the front glazing bars.
  if (side) panel(M.glass, fixed + .084, y, c, w, h, '+x');
  else panel(M.glass, c, y, fixed + .084, w, h, '+z');
  b(M.trim, 0, y, .115, .035, h, .024);
  b(M.trim, 0, y - .047, .115, w, .035, .024);
}

function door(g, x, z, back = false) {
  const sign = back ? -1 : 1, facing = back ? '-z' : '+z';
  const w = back ? .65 : .72, height = back ? 1.45 : 1.4;
  const leafZ = z - sign * .025;
  box(M.door, x, .18 + height / 2, leafZ, w, height, .05);
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 + .04), .96, z - sign * .04, .08, 1.56, .12);
  box(M.trim, x, 1.7, z - sign * .04, w + .16, .1, .12);
  for (const s of [-1, 1]) box(M.brass, x + s * w * .28, .9, z + sign * .009, .026, 1.18, .018);
  box(M.brass, x + w * .29, .94, z + sign * .037, .035, .2, .038);
  const outer = back ? .145 : Math.min(.23, g.D / 2 - z);
  box(M.tile, x, .04, z + sign * (outer / 2 - .04), w + .22, .08, outer + .08);
  box(M.trim, x, .11, z - sign * .035, w + .12, .06, .15);
  if (!back) {
    // The catalog entrance is forward of the old facade; short jamb returns
    // connect the original doorway to it underneath the preserved canopy.
    const length = z - g.front;
    for (const s of [-1, 1]) box(M.wall, x + s * .405, .94, (z + g.front) / 2, .07, 1.52, length);
    box(M.trim, x, 1.66, (z + g.front) / 2, .88, .08, length);
    roundedBox(M.roofEdge, x, 1.79, z - .04, .23, .2, .17, .018, { res: 1, seg: 1 });
    box(M.lamp, x, 1.785, z + .049, .16, .115, .015);
    panel(M.labels, x, 1.34, z + .007, .28, .14, facing, [0, 0, .5, .25]);
  } else {
    box(M.roofEdge, x, 1.8, z + .015, .18, .15, .12);
    box(M.lamp, x, 1.8, z - .051, .12, .08, .015);
  }
}

function canopy(g) {
  const depth = g.B ? 1.35 : .9, h = g.B ? 2.215 : 2.015;
  const w = g.B ? g.W - .325 : g.W - .3;
  const z = g.front + depth / 2 - (g.B ? .025 : .02);
  box(M.awning, g.cx, h, z, w, .13, depth);
  if (g.B) {
    for (const s of [-1, 1]) box(M.wood, g.cx + s * (w / 2 - .1), 1.075, g.D / 2 - .1, .1, 2.15, .1);
    box(M.awning, g.right + .2, h, g.cz, .65, .13, g.bd + .25);
  }
  const sy = g.B ? 2.705 : 2.545, sz = g.front + (g.B ? .395 : .395);
  // Freestanding board stays above the canopy, at its original place and size.
  for (const s of [-1, 1]) box(M.brass, g.cx + s * .5, h + .13, sz - .025, .035, .24, .035);
  roundedBox(M.door, g.cx, sy, sz, 1.65, .75, .09, .02, { res: 2, seg: 1 });
  panel(M.sign, g.cx, sy, sz + .051, 1.52, .63, '+z');
  g.canopy = { w, depth, y: h, front: z + depth / 2 };
  // Striped cloth valance hangs from the original canopy; its top stays olive/red.
  box(M.awning, g.cx, h - .095, g.canopy.front - .018, w, .065, .028);
  const stripes = Math.floor(w / .34);
  for (let i = 0; i < stripes; i += 2) {
    panel(M.trim, g.cx - w / 2 + (i + .5) * w / stripes, h - .095,
      g.canopy.front - .002, w / stripes, .06, '+z');
  }
}

function displayCabinet(g, kind) {
  const x = g.cx - .32 * g.bw, z = g.front + .58;
  for (const s of [-1, 1]) box(M.wood, x + s * .4, .17, z, .07, .34, .38);
  box(M.wood, x, .4, z, .95, .08, .5);
  box(M.wood, x, .69, z - .2, .95, .5, .06);
  for (const s of [-1, 1]) box(M.wood, x + s * .445, .54, z, .06, .22, .5);
  if (kind === 'curtain') {
    for (let i = 0; i < 4; i++) {
      box([M.peach, M.lilac, M.sage, M.trim][i], x - .31 + i * .205, .53, z + .015, .17, .18, .3);
      box(M.brass, x - .31 + i * .205, .625, z + .015, .025, .01, .3);
    }
    // Two sample rolls on the cabinet's back rail, with visible cardboard cores.
    for (const s of [-1, 1]) {
      cylinder(s < 0 ? M.lilac : M.sage, x + s * .23, .698, z - .1, .068, .24, { axis: 'x', seg: 8, res: 10 });
      cylinder(M.wood, x + s * .23, .698, z - .1, .023, .258, { axis: 'x', seg: 6, res: 10 });
    }
  } else {
    for (let i = 0; i < 3; i++) {
      cylinder(i === 1 ? M.sage : M.trim, x - .28 + i * .28, .5, z + .03, .105, .12, { seg: 10, res: 10 });
      cylinder(M.brass, x - .28 + i * .28, .57, z + .03, .11, .025, { seg: 10, res: 10 });
    }
  }
}

function windowBox(g, c, w, index) {
  const y = 3.2, z = g.front + .18, span = w * .65;
  const mat = index ? M.peach : M.sage;
  box(M.wood, c, y + .025, z, span, .05, .2);
  box(mat, c, y + .085, z + .085, span, .12, .03);
  for (const s of [-1, 1]) box(mat, c + s * (span / 2 - .015), y + .085, z, .03, .12, .17);
  panel(M.soil, c, y + .14, z, span - .06, .145, 'up');
  for (let i = -1; i <= 1; i++) {
    const x = c + i * span * .29;
    box(M.leaf, x, y + .205, z, .018, .13, .018);
    const p = box(M.leaf, x, y + .2, z, .13, .055, .065);
    transform(p, { rotZ: i * 20, about: [x, y + .2, z] });
    box(i ? M.lamp : M.lilac, x, y + .28, z, .07, .055, .07);
  }
}

function finishing(g, frontWindows, entrance) {
  // A small mail slot and consultation card occupy the original gap beside the door.
  const x = entrance.x + .6;
  box(M.door, x, 1.13, g.front + .045, .23, .27, .09);
  box(M.brass, x, 1.255, g.front + .097, .24, .035, .025);
  box(M.roofEdge, x, 1.18, g.front + .095, .15, .022, .012);
  panel(M.labels, x, 1.075, g.front + .095, .2, .075, '+z', [0, .25, .5, .25]);
  if (g.B) {
    const upstairs = frontWindows.filter(w => w.upper);
    windowBox(g, upstairs[0].c, upstairs[0].w, 0);
    windowBox(g, upstairs[2].c, upstairs[2].w, 1);
    // Roof access hatch remains a low wide panel on the gabled rooftop room.
    const room = g.room;
    box(M.door, room.x + .23, 4.59, room.z + room.d / 2 + .012, .48, .53, .024);
    for (const s of [-1, 1]) box(M.trim, room.x + .23 + s * .265, 4.59, room.z + room.d / 2 + .02, .05, .6, .04);
    box(M.brass, room.x + .38, 4.59, room.z + room.d / 2 + .041, .025, .045, .025);
  }
}

function utilities(g) {
  const top = g.B ? 4.13 : 2.63;
  for (const s of [-1, 1]) {
    const x = g.cx + s * (g.bw / 2 - .1), z = g.back - .075;
    cylinder(M.roofEdge, x, (top + .18) / 2, z, .033, top - .18, { seg: 8, res: 10 });
    for (const y of [.4, 1.5, top - .18]) box(M.brass, x, y, z + .012, .082, .035, .1);
  }
  // Slim wall-mounted condenser, brackets touch the side wall.
  const x = g.left - .105, z = g.cz + .25;
  for (const dz of [-.19, .19]) box(M.steel, g.left - .08, 1.16, z + dz, .16, .05, .06);
  roundedBox(M.trim, x, 1.4, z, .19, .43, .58, .025, { res: 2, seg: 1 });
  cylinder(M.steel, x - .105, 1.4, z + .08, .145, .018, { axis: 'x', seg: 10, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.roofEdge, x - .117, 1.4 + i * .044, z + .08, .014, .014, .24);
  box(M.brass, g.left - .04, .84, z - .22, .025, .62, .025);
}

function plant(x, z, size = 1, flower = false) {
  const r = .115 * size, ph = .2 * size;
  cylinder(M.peach, x, ph / 2, z, r, ph, { seg: 8, res: 10, caps: false });
  cylinder(M.brass, x, ph - .015 * size, z, r * 1.05, .035 * size, { seg: 8, res: 10, caps: false });
  panel(M.soil, x, ph - .006 * size, z, r * 1.35, r * 1.35, 'up');
  box(M.leaf, x, ph + .1 * size, z, .018 * size, .21 * size, .018 * size);
  for (let i = 0; i < 5; i++) {
    const angle = i * Math.PI * .4;
    const xx = x + Math.cos(angle) * .075 * size, zz = z + Math.sin(angle) * .075 * size;
    const p = box(M.leaf, xx, ph + (.13 + (i % 2) * .08) * size, zz, .11 * size, .08 * size, .04 * size);
    transform(p, { rotY: -angle * 180 / Math.PI, rotZ: (i % 2 ? 1 : -1) * 25, about: [xx, ph + .15 * size, zz] });
  }
  if (flower) cylinder(M.lilac, x, ph + .27 * size, z, .052 * size, .055 * size, { seg: 6, res: 10 });
}

function street(g) {
  // Compact movable furniture, with no pavement plate outside the old footprint.
  const x = g.right - .6, z = g.front + .3, w = .78;
  for (const s of [-1, 1]) {
    box(M.roofEdge, x + s * .29, .16, z, .055, .32, .28);
    box(M.roofEdge, x + s * .29, .39, z - .105, .035, .28, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .33, z - .105 + i * .095, w, .045, .075);
  for (const y of [.43, .51]) box(M.wood, x, y, z - .105, w, .06, .035);
  plant(g.right - .15, g.front + .7, 1.05, true);
  plant(g.left - .125, g.cz - .6, .8);
  for (let i = 0; i < 2; i++) {
    const xx = g.right - .49 - i * .255, zz = g.back - .115;
    box(i ? M.sage : M.door, xx, .16, zz, .21, .32, .19);
    box(M.roofEdge, xx, .325, zz, .225, .035, .205);
    box(M.trim, xx, .23, zz - .099, .07, .035, .009);
  }
}

function roofServices(g) {
  if (g.B) {
    const x = g.right - .65, z = g.back + .8, y = 4.26;
    for (const dx of [-.15, .15]) box(M.steel, x + dx, y + .055, z, .05, .11, .29);
    cylinder(M.steel, x, y + .39, z, .25, .56, { seg: 10, res: 10 });
    for (const yy of [y + .15, y + .6]) cylinder(M.brass, x, yy, z, .258, .025, { seg: 10, res: 10, caps: false });
    cylinder(M.roofEdge, x, y + .695, z, .265, .05, { seg: 10, res: 10 });
    box(M.steel, x - .29, y + .18, z, .08, .11, .07);
    box(M.steel, x - .325, y + .105, z, .035, .2, .035);
    box(M.trim, g.cx + .15, y + .1, g.cz + .45, .56, .2, .4);
    for (let i = 0; i < 4; i++) box(M.roofEdge, g.cx -.045 + i * .13, y + .204, g.cz + .45, .055, .012, .32);
  } else {
    const z = -g.D / 2 + .68, x = -.7;
    const roofY = 2.63 + (g.H - 2.63) * .63 / ((g.front + .2 + g.D / 2 - .05) / 2);
    cylinder(M.steel, x, roofY + .1, z, .075, .24, { seg: 8, res: 10 });
    cylinder(M.roofEdge, x, roofY + .225, z, .125, .045, { seg: 8, res: 10 });
  }
}

async function textures(kind, B) {
  const curtain = kind === 'curtain';
  const bg = curtain ? (B ? '#576a53' : '#386e65') : (B ? '#87523d' : '#3e5b70');
  const icon = curtain
    ? '<path d="M35 59H105V125L87 118L70 125L52 118L35 125Z" fill="#f2c4aa"/><path d="M43 62V116M58 62V119M75 62V119M93 62V117" stroke="#f8f4e8" stroke-width="4"/>'
    : '<path d="M35 80H100V117Q68 135 35 117Z" fill="#b2decd"/><path d="M32 80H103M46 68H91" stroke="#f2ead6" stroke-width="7"/><rect x="64" y="59" width="10" height="9" rx="3" fill="#ceb070"/>';
  const name = curtain ? '커튼가게' : '주방용품점';
  const subtitle = curtain ? (B ? '맞춤 제작 · 패브릭' : '커튼 · 블라인드') : (B ? '그릇 · 냄비 · 살림' : '매일 쓰는 좋은 살림');
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="224"><rect width="512" height="224" rx="13" fill="${bg}"/><rect x="7" y="7" width="498" height="210" rx="9" fill="none" stroke="#ceb070" stroke-width="4"/>${icon}<text x="305" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${curtain ? 72 : 62}" fill="#f8f4e8">${name}</text><path d="M145 140H473" stroke="#ceb070" stroke-width="2"/><text x="305" y="181" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#f0dea0">${subtitle}</text></svg>`, 512, 224);
  const labels = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f2ead6"/><rect x="1" y="1" width="125" height="61" rx="8" fill="#386e65"/><text x="64" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#f8f4e8">영업중</text><rect x="130" y="1" width="125" height="61" rx="8" fill="#3e5b70"/><text x="192" y="44" text-anchor="middle" font-family="sans-serif" font-weight="bold" font-size="36" fill="#f8f4e8">12-3</text><text x="64" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#3e5b70">맞춤상담</text><text x="192" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#87523d">생활잡화</text><path d="M12 147H244M12 175H244M12 203H244M12 231H244" stroke="#baa879" stroke-width="4"/></svg>', 256, 256);
  return [sign, labels, await woodTexture('oak', { size: 128, marks: false }),
    await tileTexture(PALETTE.cream, { size: 128, count: 4, grout: PALETTE.sand })];
}

export default async function make(row, kind) {
  const B = /-b-v1$/.test(row.short || row.id || ''), { w: W, d: D, h: H } = row;
  const g = { W, D, H, B, cx: B ? -.1375 : 0, cz: B ? -.5375 : -.315,
    bw: W - (B ? .775 : .5), bd: D - (B ? 1.575 : 1.13) };
  g.front = D / 2 - (B ? 1.325 : .88); g.back = -D / 2 + .25;
  g.left = g.cx - g.bw / 2; g.right = g.cx + g.bw / 2;
  const mainH = B ? 4.13 : 2.63;
  const frontWindows = [
    { c: g.cx - .31 * g.bw, w: .24 * g.bw },
    { c: g.cx + .3 * g.bw, w: .24 * g.bw },
    ...(B ? [-.31, 0, .3].map(v => ({ c: g.cx + v * g.bw, w: .2 * g.bw, y: 3.555, h: .62, upper: true })) : [])
  ];
  const sideWindows = [-.27, .22].map(v => ({ c: g.cz + v * g.bd, w: .65, y: 1.14, h: .85, side: true }));
  const hole = v => ({ lo: v.c - v.w / 2, hi: v.c + v.w / 2, y0: (v.y || 1.155) - (v.h || 1.08) / 2, y1: (v.y || 1.155) + (v.h || 1.08) / 2 });
  const entrance = row.entrance || { x: g.cx, z: D / 2 - .23, nx: 0, nz: 1 };
  if (entrance.nx !== 0 || entrance.nz !== 1) throw Error('C09 entrance must face +z');
  const backX = g.cx - .29 * g.bw;
  box(M.trim, g.cx, .1, g.cz, g.bw + .15, .16, g.bd + .15);
  wall('z', g.front - .075, g.left, g.right, .18, mainH,
    [...frontWindows.map(hole), { lo: entrance.x - .36, hi: entrance.x + .36, y0: .18, y1: 1.65 }]);
  wall('x', g.right - .075, g.back, g.front, .18, mainH, sideWindows.map(hole));
  wall('x', g.left + .075, g.back, g.front, .18, mainH, []);
  wall('z', g.back + .075, g.left, g.right, .18, mainH,
    [{ lo: backX - .325, hi: backX + .325, y0: .18, y1: 1.63 }]);
  box(M.inside, g.cx, mainH - .05, g.cz, g.bw - .3, .1, g.bd - .3);
  if (B) terrace(g); else hipRoof(g);
  for (const win of [...frontWindows, ...sideWindows]) window(g, win, kind);
  canopy(g); door(g, entrance.x, entrance.z); door(g, backX, g.back - .1, true);
  displayCabinet(g, kind); utilities(g); street(g); roofServices(g);
  finishing(g, frontWindows, entrance);
  box(M.door, entrance.x + .61, 1.64, g.front + .015, .34, .2, .03);
  panel(M.labels, entrance.x + .61, 1.64, g.front + .035, .31, .15, '+z', [.5, 0, .5, .25]);
  const wallColor = kind === 'curtain'
    ? mix(PALETTE.butter, PALETTE.cream, B ? .25 : .45)
    : mix(PALETTE.butter, PALETTE.peach, B ? .38 : .12);
  return {
    materials: [
      { name: 'Clear warm plaster', color: rgba(wallColor) },
      { name: 'Cream stone window frames', color: [.947, .871, .708, 1] },
      { name: 'Original dark slate roof', color: [.122, .178, .202, 1] },
      { name: 'Slate folded edge and pipes', color: [.106, .159, .18, 1] },
      { name: B ? 'Original terracotta canopy' : 'Original olive canopy', color: B ? [.485, .159, .089, 1] : [.283, .366, .181, 1] },
      { name: 'Saturated teal shop doors', color: kind === 'curtain' ? [.138, .262, .227, 1] : [.10, .205, .265, 1] },
      { name: 'Warm brass fittings', color: [.658, .44, .147, 1] },
      { name: 'Flat original mint glazing', color: [.347, .624, .558, .48], alpha: 'blend' },
      { name: 'Oak cabinets and posts', texture: 2 },
      { name: 'Cream ceramic tile', texture: 3 },
      { name: 'Korean shop sign', texture: 0 },
      { name: 'Neighbourhood labels', texture: 1 },
      { name: 'Warm lit display interior', color: rgba(PALETTE.ivory) },
      { name: 'Peach fabric or ceramic', color: rgba(PALETTE.peach) },
      { name: 'Lilac fabric', color: rgba(PALETTE.lilac) },
      { name: 'Sage fabric or ceramic', color: rgba(PALETTE.sage) },
      { name: 'Matte grey condenser and cookware', color: [.30, .34, .36, 1] },
      { name: 'Potting soil', color: rgba(WOODS.walnut.base, .3) },
      { name: 'Green leaves', color: rgba(PALETTE.sage, .5) },
      { name: 'Warm doorway light', color: rgba(PALETTE.butter) }
    ],
    textures: await textures(kind, B),
    bake: { strength: .15 }
  };
}
