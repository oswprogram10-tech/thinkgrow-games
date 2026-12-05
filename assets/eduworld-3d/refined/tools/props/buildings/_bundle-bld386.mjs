import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld386-art.mjs';

const soft = { seg: 1, res: 12 };
const rgb = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

// The measured L14 originals share the L12 hall construction. Keep their
// shell, barrel/gable, full entrance roof, standing sign and side panels.
function form(row) {
  const B = (row.short ?? row.name).includes('-b-') || row.name.includes('B ·');
  // Cinemas (l07) swap the roofs: A a straight gable, B a barrel; -04- is the cinematheque, -05- the large-screen hall.
  const cinema = (row.short ?? '').includes('-l07-'), gable = cinema ? !B : B;
  const pool = cinema ? (row.short ?? '').includes('-04-') : (row.short ?? '').includes('-07-') || row.name.includes('관리동');
  const cx = B ? -.06 : -.0225, cz = B ? -.7525 : -.6375;
  const bw = row.w - (B ? .27 : .345), bd = row.d - (B ? 1.895 : 1.575);
  const pw = bw * (B ? .60 : .45), pd = B ? 1.50 : .95;
  const front = cz + bd / 2, px = row.entrance.x, pz = front + .30;
  return { B, cinema, gable, pool, cx, cz, bw, bd, pw, pd, px, pz, front,
    back: cz - bd / 2, left: cx - bw / 2, right: cx + bw / 2,
    eave: B ? 3.98 : 3.53, rw: bw + (B ? .1 : .3), h: row.h,
    // Swapped cinema roofs still end exactly on the footprint: gable fascia included, barrel without one.
    rd: bd + (cinema ? (B ? .39 : .21) : .30),
    pf: pz + pd / 2, pl: px - pw / 2, pr: px + pw / 2,
    sideZ: [-.3, 0, .3].map(t => cz + t * bd), sign: (pool ? 2 : 0) + (B ? 1 : 0) };
}

function face(material, vertices) {
  const a = vertices[1].map((v, k) => v - vertices[0][k]);
  const b = vertices[2].map((v, k) => v - vertices[0][k]);
  const raw = [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const length = Math.hypot(...raw) || 1, n = raw.map(v => v / length), indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0] + p[2], p[1]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part);
  return part;
}

function local(x, y, z, angle, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle, move: [x, y, z] });
}

function label(mat, rect, x, y, z, w, h, facing = '+z', tw = 256, th = 256) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u/tw, (v+rh)/th, (u+rw)/tw, (v+rh)/th, (u+rw)/tw, v/th, u/tw, v/th];
  return p;
}

function barrelRoof(M, f, row) {
  const rx = f.rw / 2, ry = row.h - f.eave, zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2;
  const arc = Array.from({ length: 17 }, (_, i) => {
    const a = Math.PI * i / 16;
    return [f.cx - rx * Math.cos(a), f.eave + ry * Math.sin(a)];
  });
  for (let i = 0; i < 16; i++) {
    const a = arc[i], b = arc[i + 1];
    face(M.slate, [[...a, zb], [...a, zf], [...b, zf], [...b, zb]]);
  }
  for (const s of [-1, 1]) {
    const outline = [[f.cx, f.eave, f.cz + s * f.rd / 2], ...arc.map(p => [...p, f.cz + s * f.rd / 2])];
    face(M.trim, s > 0 ? outline.reverse() : outline);
    box(M.slate, f.cx + s * (rx - .025), f.eave - .035, f.cz, .05, .07, f.rd);
  }
}

function gableRoof(M, f, row) {
  const left = f.cx - f.rw / 2, right = f.cx + f.rw / 2;
  const zb = f.cz - f.rd / 2, zf = f.cz + f.rd / 2, peak = row.h - .068;
  // Three original structural roof sections remain separate along one straight ridge.
  for (let i = 0; i < 3; i++) {
    const a = left + f.rw * i / 3, b = left + f.rw * (i + 1) / 3;
    face(M.slate, [[a, f.eave, zf], [b, f.eave, zf], [b, peak, f.cz], [a, peak, f.cz]]);
    face(M.slate, [[b, f.eave, zb], [a, f.eave, zb], [a, peak, f.cz], [b, peak, f.cz]]);
    const y = row.h - .05 * Math.sqrt(3) / 2;
    for (let n = 0; n < 6; n++) {
      const t = n * Math.PI / 3, u = (n + 1) * Math.PI / 3;
      face(M.slate, [[a, y + .05*Math.sin(t), f.cz + .05*Math.cos(t)],
        [b, y + .05*Math.sin(t), f.cz + .05*Math.cos(t)],
        [b, y + .05*Math.sin(u), f.cz + .05*Math.cos(u)],
        [a, y + .05*Math.sin(u), f.cz + .05*Math.cos(u)]]);
    }
  }
  face(M.slate, [[left, f.eave-.10, zb], [left, f.eave-.10, zf], [left, f.eave, zf], [left, peak, f.cz], [left, f.eave, zb]]);
  face(M.slate, [[right, f.eave-.10, zf], [right, f.eave-.10, zb], [right, f.eave, zb], [right, peak, f.cz], [right, f.eave, zf]]);
  for (const z of [zb, zf]) box(M.slate, f.cx, f.eave - .05, z, f.rw, .12, .09);
  // A fitted low curb carries the source's wide, thin pale roof hatch.
  const vx = f.cx - .32*f.bw, vz = f.cz - .22*f.bd;
  const roofY = z => f.eave + (peak-f.eave)*(1-Math.abs(z-f.cz)/(f.rd/2));
  const zl = vz-.2925, zr = vz+.2925, curb = roofY(zr)+.012;
  for (const s of [-1, 1]) {
    const outline = [[vx+s*.45, roofY(zl), zl], [vx+s*.45, roofY(zr), zr],
      [vx+s*.45, curb, zr], [vx+s*.45, curb, zl]];
    face(M.pipe, s > 0 ? outline.reverse() : outline);
    const z = vz+s*.2925;
    const end = [[vx-.45, roofY(z), z], [vx+.45, roofY(z), z], [vx+.45, curb, z], [vx-.45, curb, z]];
    face(M.pipe, s > 0 ? end : end.reverse());
  }
  box(M.trim, vx, curb+.06, vz, .90, .12, .585);
  for (let i = 0; i < 3; i++) box(M.pipe, vx, curb+.028+i*.032, zr+.007, .70, .014, .014);
}

function shell(M, f, row) {
  box(M.stone, f.cx, .10, f.cz, f.bw+.15, .16, f.bd+.15);
  box(M.wall, f.cx, (f.eave+.18)/2, f.cz, f.bw, f.eave-.18, f.bd);
  if (f.gable) gableRoof(M, f, row); else barrelRoof(M, f, row);
  box(M.stone, f.px, .10, f.pz, f.pw+.15, .16, f.pd+.15);
  box(M.trim, f.px, 1.23, f.pz, f.pw, 2.10, f.pd);
  box(M.slate, f.px, 2.345, f.pz, f.pw+.40, .13, f.pd+.40);
  for (const s of [-1, 1]) {
    box(M.wall, f.px+s*(f.pw/2+.20), 2.42, f.pz, .10, .28, f.pd+.40);
    box(M.wall, f.px, 2.42, f.pz+s*(f.pd/2+.20), f.pw+.40, .28, .10);
  }
  // Original solid olive canopy, all 70 cm of depth, with no added porch.
  box(M.canopy, f.px, 2.115, f.pf+.30, f.pw+.25, .13, .70);
  box(M.canopy, f.px, 2.037, f.pf+.636, f.pw+.25, .026, .028);
  for (const dx of [-.30, .30]) {
    box(M.dark, f.px+dx*f.pw, 2.025, f.pf+.18, .32, .05, .12);
    box(M.lamp, f.px+dx*f.pw, 1.991, f.pf+.18, .25, .018, .08);
  }
  roundedBox(M.accent, f.px, 2.695, f.pf+.08, 1.80, .75, .09, .018, soft);
  label(M.sign, [(f.sign%2)*256, Math.floor(f.sign/2)*128, 256, 128],
    f.px, 2.695, f.pf+.132, 1.72, .67, '+z', 512, 256);
  for (const s of [-1, 1]) box(M.dark, f.px+s*.57, 2.45, f.pf+.08, .035, .34, .035);
}

function lamp(M, x, y, z, angle = 0) {
  local(x, y, z, angle, () => {
    box(M.dark, 0, 0, .05, .14, .23, .10);
    box(M.lamp, 0, 0, .111, .095, .15, .022);
    box(M.dark, 0, .13, .06, .19, .03, .12);
  });
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z-f.pf-.20) > .00001) throw Error('Unexpected L14 entrance');
  const depth = z-f.pf;
  for (const s of [-1, 1]) {
    box(M.door, x+s*.405, .94, f.pf+depth/2, .07, 1.52, depth);
    box(M.trim, x+s*.405, .94, z-.025, .07, 1.52, .08);
  }
  box(M.trim, x, 1.665, f.pf+depth/2, .88, .07, depth+.04);
  // The outward leaf face is exactly at the catalog entrance, facing +z.
  box(M.door, x, .88, z-.03, .72, 1.40, .06);
  for (const dx of [-.216, 0, .216]) box(M.brass, x+dx, .88, z+.010, .018, 1.20, .020);
  box(M.brass, x+.25, .91, z+.052, .028, .23, .026);
  for (const yy of [.81, 1.01]) box(M.brass, x+.25, yy, z+.027, .028, .025, .054);
  box(M.stone, x, .04, z+.015, .98, .08, .30);
  box(M.trim, x, .115, z-.005, .88, .07, .23);
  box(M.trim, x, .165, z-.018, .84, .03, .14);
  box(M.dark, x, .184, z-.018, .65, .008, .12);
  label(M.labels, [0,224,128,32], x-.035, 1.34, z+.022, .46, .10);
  lamp(M, x+.55, 1.72, f.pf);
  box(M.accent, x-.58, 1.84, f.pf+.025, .40, .15, .05);
  label(M.labels, [(f.sign%2)*128, Math.floor(f.sign/2)*32,128,32], x-.58, 1.84, f.pf+.056, .37, .12);
  label(M.labels, [0,160,256,32], f.px, 1.94, f.pf+.008, 1.48, .115);
}

function window(M, x, y, z, w, h, angle, f, scene = -1) {
  local(x, y, z, angle, () => {
    // Source glass is opaque jade: keep a flat pane, with recessed display
    // silhouettes behind the projecting mullions, never a noisy glass texture.
    box(M.glass, 0, 0, .087, w-.13, h-.13, .036);
    for (const s of [-1, 1]) {
      box(M.trim, s*(w/2-.0325), 0, .04, .065, h, .075);
      box(M.trim, 0, s*(h/2-.0325), .04, w-.13, .065, .075);
    }
    if (scene === 0) {
      box(M.wood, 0, -.34, .116, w-.20, .035, .04, { uv: .60 });
      box(M.accent, -.19*w, -.17, .12, .25, .30, .025);
      box(M.dark, -.19*w, .06, .12, .025, .19, .02);
      box(M.dark, -.19*w, .17, .125, .35, .23, .025);
      box(M.screen, -.19*w, .18, .142, .29, .16, .008);
      for (let i = 0; i < 3; i++) box(i%2 ? M.lamp : M.curtain, .22*w, -.27+i*.05, .123, .22, .04, .027);
    } else if (scene === 1) {
      box(M.wood, 0, -.34, .116, w-.20, .035, .04, { uv: .60 });
      for (let i = 0; i < 3; i++) {
        const xx = (i-1)*.20;
        box(i%2 ? M.curtain : M.accent, xx, -.08, .12, .15, .39, .022);
        box(M.trim, xx, .13, .124, .16, .035, .026);
        box(M.brass, xx, -.08, .141, .023, .07, .01);
      }
    } else {
      for (const s of [-1, 1]) box(M.curtain, s*(w/2-.13), .01, .117, .075, h-.20, .012);
      box(M.accent, .25*w, -h/2+.19, .117, .14, .17, .02);
      box(M.trim, .25*w, -h/2+.29, .12, .15, .025, .02);
    }
    box(M.trim, 0, 0, .155, .035, h-.13, .024);
    box(M.trim, 0, -.0475, .155, w-.13, .035, .024);
    box(M.trim, 0, -h/2-.005, .10, w+.09, .07, .19);
  });
}

function lifeRing(M, x, y, z, radius = .26, angle = 0) {
  local(x, y, z, angle, () => {
    const r = radius, inner = r*.64;
    for (let i = 0; i < 16; i++) {
      const a = i*Math.PI/8, b = (i+1)*Math.PI/8;
      face(i%4 === 0 || i%4 === 1 ? M.red : M.trim,
        [[r*Math.cos(a),r*Math.sin(a),.023], [r*Math.cos(b),r*Math.sin(b),.023],
          [inner*Math.cos(b),inner*Math.sin(b),.023], [inner*Math.cos(a),inner*Math.sin(a),.023]]);
    }
    box(M.dark, 0, r+.035, .012, .045, .10, .024);
  });
}

function sidePanels(M, f) {
  const width = f.bd*.65;
  local(f.right, 0, f.cz, 90, () => {
    box(M.poolTile, 0, 1.25, .05, width, 1.00, .08);
    for (let i = 0; i < 5; i++) box(M.trim, (i-2)*f.bd*.15, 1.25, .10, .05, 1.00, .04);
    // Gentle pool-lane bands on the original turquoise lower panel.
    for (const y of [.93,1.57]) box(M.glass, 0, y, .102, width-.05, .025, .015);
  });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .15*scale, z, .16*scale, .30*scale, { seg: 8, res: 12 });
  cylinder(M.trim, x, .29*scale, z, .17*scale, .045*scale, { seg: 8, res: 12 });
  cylinder(M.soil, x, .314*scale, z, .135*scale, .012*scale, { seg: 8, res: 12 });
  for (let i = 0; i < 4; i++) {
    const a = i*2.4, xx = x+Math.cos(a)*.07*scale, zz = z+Math.sin(a)*.07*scale;
    box(M.leaf, xx, .45*scale, zz, .025, .28*scale, .025);
    const p = roundedBox(i%2 ? M.leaf : M.leafLight, xx, (.56+i%2*.10)*scale, zz,
      .22*scale, .30*scale, .17*scale, .065*scale, soft);
    transform(p, { rotZ: (i-1.5)*13, about: [xx, .48*scale, zz] });
  }
}

function bench(M, x, z, width = 1.36) {
  for (const s of [-1, 1]) {
    box(M.dark, x+s*width*.35, .20, z, .055, .40, .34);
    box(M.dark, x+s*width*.35, .59, z-.14, .04, .47, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .425, z-.11+i*.11, width, .05, .09, { uv: .75 });
  for (let i = 0; i < 2; i++) box(M.wood, x, .64+i*.12, z-.14, width, .085, .035, { uv: .75 });
}

function street(M, f) {
  bench(M, f.pr+(f.right-f.pr)*.48, f.front+.44, f.B ? 1.55 : 1.30);
  plant(M, f.right-.31, f.front+.76, f.B ? 1.1 : .95);
  plant(M, f.B ? f.pr+.32 : f.pl-.32, f.pf+.14, .80);
  const nx = f.B ? f.pr+.87 : f.pl-.77;
  box(M.accent, nx, 1.64, f.front+.04, .91, 1.04, .08);
  label(M.labels, [f.pool ? 128 : 0,64,128,96], nx, 1.69, f.front+.087, .80, .75);
  label(M.labels, [0,160,256,32], nx, 1.24, f.front+.091, .77, .09);
  const badgeX = f.cx+(f.B ? .39 : .355)*f.bw;
  cylinder(M.accent, badgeX, 2.75, f.front+.018, .37, .036, { axis: 'z', seg: 20, res: 12 });
  if (!f.cinema) lifeRing(M, badgeX, 2.75, f.front+.026, .27);
  else {
    // A film-reel badge replaces the water park's life ring.
    cylinder(M.lamp, badgeX, 2.75, f.front+.044, .27, .016, { axis: 'z', seg: 20, res: 12 });
    for (let i = 0; i < 5; i++) { const a = i*Math.PI*2/5; cylinder(M.accent, badgeX+.15*Math.cos(a), 2.75+.15*Math.sin(a), f.front+.058, .055, .012, { axis: 'z', seg: 10, res: 12 }); }
    cylinder(M.accent, badgeX, 2.75, f.front+.058, .04, .012, { axis: 'z', seg: 10, res: 12 });
  }
  // B's wider reception adds a visible water-safety station.
  if (f.B && !f.cinema) {
    const x = f.pr+.34, z = f.front+.27;
    box(M.accent, x, .55, z, .38, 1.10, .30);
    box(M.trim, x, 1.12, z, .42, .04, .34);
    box(M.lamp, x, .77, z+.158, .29, .40, .016);
    box(M.red, x, .78, z+.173, .18, .045, .018);
    box(M.red, x, .78, z+.173, .045, .18, .018);
    box(M.dark, x, .31, z+.164, .25, .04, .025);
  }
}

// Visual pass 2: distinguish the two aquatic uses with supported, street-size
// equipment. B uses its reception side wall so nothing enters the wider wing.
function safetyEquipment(M, f) {
  const x = f.B ? f.pl : f.left+.61;
  const z = f.B ? f.pz-.03 : f.front;
  if (!f.cinema) local(x, 0, z, f.B ? -90 : 0, () => {
    box(M.wood, 0, .42, .12, .58, .045, .24, { uv: .6 });
    for (const s of [-1,1]) {
      box(M.dark, s*.22, .32, .035, .035, .20, .07);
      box(M.dark, s*.22, .395, .115, .035, .035, .23);
    }
    if (!f.pool) {
      for (const s of [-1,1]) {
        roundedBox(s > 0 ? M.curtain : M.accent, s*.135, .65, .09,
          .22, .42, .065, .035, soft);
        box(M.trim, s*.135, .75, .128, .08, .025, .012);
      }
      box(M.accent, 0, 1.27, .026, .43, .43, .052);
      lifeRing(M, 0, 1.27, .037, .17);
    } else {
      roundedBox(M.lamp, -.115, .80, .08, .22, .72, .07, .035, soft);
      for (const yy of [.61,.97]) box(M.red, -.115, yy, .122, .22, .035, .015);
      cylinder(M.red, .25, 1.04, .06, .022, 1.48, { seg: 6, res: 12 });
      for (const yy of [.48,1.55]) box(M.dark, .25, yy, .035, .08, .04, .07);
      box(M.brass, .25, 1.78, .06, .10, .035, .045);
      box(M.accent, -.08, 1.47, .024, .29, .22, .048);
      box(M.trim, -.08, 1.47, .053, .20, .14, .012);
      box(M.red, -.08, 1.47, .064, .13, .035, .010);
      box(M.red, -.08, 1.47, .064, .035, .11, .010);
    }
  });
  const vx = f.cx+.34*f.bw;
  local(vx, 1.12, f.back, 180, () => {
    box(M.trim, 0, 0, .035, 1.06, .62, .07);
    box(M.dark, 0, 0, .078, .94, .50, .016);
    for (let i = 0; i < 6; i++) box(M.pipe, 0, -.20+i*.08, .095, .91, .036, .026);
    for (const s of [-1,1]) box(M.steel, s*.49, 0, .079, .025, .52, .025);
  });
}

function rearDoor(M, f) {
  const x = f.cx-.24*f.bw;
  local(x, 0, f.back, 180, () => {
    box(M.door, 0, 1.055, .055, .80, 1.75, .05);
    for (const s of [-1, 1]) box(M.trim, s*.445, 1.09, .04, .07, 1.82, .08);
    box(M.trim, 0, 1.965, .04, .96, .07, .08);
    box(M.glass, 0, 1.49, .09, .50, .40, .018);
    box(M.trim, 0, 1.49, .109, .025, .40, .018);
    box(M.brass, .15, 1.03, .111, .26, .025, .028);
    for (let i = 0; i < 3; i++) box(M.pipe, 0, .45+i*.065, .088, .48, .025, .016);
    box(M.stone, 0, .045, .065, 1.02, .09, .13);
    box(M.trim, 0, .135, .05, .90, .09, .10);
    label(M.labels, [128,224,128,32], 0, 2.16, .009, 1.04, .15);
  });
  lamp(M, x+.65, 1.86, f.back, 180);
}

function utilities(M, f) {
  const ax = f.cx+.12*f.bw, ay = f.B ? 2.52 : 2.34, z = f.back;
  for (const s of [-1, 1]) {
    box(M.dark, ax+s*.30, ay-.27, z-.06, .04, .04, .12);
    box(M.dark, ax+s*.30, ay-.17, z-.02, .04, .18, .04);
  }
  roundedBox(M.trim, ax, ay, z-.06, .87, .49, .12, .020, soft);
  cylinder(M.dark, ax-.17, ay, z-.127, .16, .014, { axis: 'z', seg: 12, res: 12 });
  cylinder(M.steel, ax-.17, ay, z-.141, .05, .010, { axis: 'z', seg: 8, res: 12 });
  for (let i = -2; i <= 2; i++) box(M.steel, ax-.17, ay+i*.053, z-.141, .27, .013, .009);
  for (let i = 0; i < 5; i++) box(M.pipe, ax+.23, ay-.14+i*.067, z-.127, .19, .017, .012);
  box(M.trim, ax+.48, ay-.32, z-.023, .045, .63, .046);
  for (const s of [-1, 1]) {
    const x = f.cx+s*(f.bw/2-.13);
    cylinder(M.pipe, x, (f.eave+.10)/2, z-.065, .032, f.eave-.10, { seg: 8, res: 12 });
    for (let y = .45; y < f.eave; y += 1.1) box(M.dark, x, y, z-.032, .08, .035, .064);
    box(M.pipe, x, .10, z-.09, .065, .07, .12);
  }
  if (f.gable) box(M.pipe, f.cx, f.eave-.10, z-.075, f.bw-.20, .065, .07);
  else for (const s of [-1, 1]) {
    box(M.pipe, f.cx+s*(f.bw/2+(f.rw-f.bw)/2-.04), f.eave-.07, f.cz, .055, .07, f.bd+.24);
    box(M.pipe, f.cx+s*(f.bw/2+(f.rw-f.bw)/2-.16), f.eave-.07, z-.065, .29, .055, .055);
  }
  for (let i = 0; i < 2; i++) {
    const x = f.B ? f.pl+.38+i*.43 : f.pl-.82-i*.42;
    const bz = f.B ? f.pf+.38 : f.front+.25;
    roundedBox(i ? M.canopy : M.accent, x, .26, bz, .31, .52, .32, .016, soft);
    box(M.dark, x, .54, bz, .35, .04, .35);
    box(M.brass, x, .45, bz+.17, .11, .025, .020);
    label(M.labels, [i*128,192,128,32], x, .31, bz+.167, .26, .08);
  }
  if (!f.gable) {
    const x = f.cx-.36*f.bw, zz = f.cz-.24*f.bd;
    const surface = f.eave+(f.h-f.eave)*Math.sqrt(1-((x-f.cx)/(f.rw/2))**2);
    cylinder(M.steel, x, surface+.065, zz, .085, .24, { seg: 8, res: 12 });
    cylinder(M.slate, x, surface+.195, zz, .14, .045, { seg: 8, res: 12 });
  }
}

function exactBounds(row) {
  const parts = allParts().filter(p => !p.decal);
  const low = [-row.w/2, 0, -row.d/2], high = [row.w/2, row.h, row.d/2];
  for (let k = 0; k < 3; k++) {
    const min = Math.min(...parts.map(p => p.box.min[k])), max = Math.max(...parts.map(p => p.box.max[k]));
    if (Math.abs(min-low[k]) > .000002 || Math.abs(max-high[k]) > .000002)
      throw Error(`L14 bounds ${k}: ${min} .. ${max}; expected ${low[k]} .. ${high[k]}`);
  }
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra })-1;
  add('wall', f.B ? [.96,.885,.70,1] : [.94,.86,.68,1]);
  add('trim', [.94731,.87137,.70838,1]); add('stone', [.57758,.521,.41254,1]);
  add('slate', [.12214,.17789,.20156,1]); add('glass', [.3467,.62396,.55834,1]);
  add('poolTile', [.1912,.53328,.50289,1]);
  add('canopy', f.B ? [.30,.38,.17,1] : [.28315,.36625,.18116,1]);
  add('door', f.pool ? (f.B ? [.075,.23,.30,1] : [.105,.29,.23,1]) :
    f.B ? [.095,.18,.30,1] : [.13843,.26225,.22697,1]);
  add('accent', f.pool ? (f.B ? [.075,.25,.34,1] : [.095,.33,.25,1]) :
    f.B ? [.095,.19,.34,1] : [.10,.30,.28,1]);
  add('brass', [.65837,.43966,.14703,1]); add('dark', rgb(P.charcoal,.33));
  add('steel', rgb(P.steel,.47)); add('pipe', rgb(P.teal,.48));
  add('curtain', rgb(f.B ? P.lilac : P.peach)); add('lamp', rgb(P.butter));
  add('pot', rgb(f.B ? P.teal : P.clay,.72)); add('soil', rgb(P.charcoal,.24));
  add('leaf', rgb(P.sage,.35)); add('leafLight', rgb(P.mint,.49));
  add('red', [.72,.18,.095,1]); add('screen', rgb(P.sky,.73));
  add('wood', [1,1,1,1], { texture: 2 });
  add('sign', [1,1,1,1], { texture: 0 }); add('labels', [1,1,1,1], { texture: 1 });
  shell(M, f, row);
  entrance(M, f, row);
  for (let i = 0; i < 2; i++) window(M, f.px+(i ? .3 : -.3)*f.pw, 1.165,
    f.pf, .23*f.pw+.13, 1.23, 0, f, i);
  for (const z of f.sideZ) window(M, f.right, 2.39, z, .17*f.bd+.13, .78, 90, f);
  if (!f.cinema) sidePanels(M, f);
  street(M, f);
  safetyEquipment(M, f);
  rearDoor(M, f);
  utilities(M, f);
  exactBounds(row);
  // Visual pass 1: the default .55 shade bake darkened the nested reception
  // shell and smooth roof compared with the source. Keep their original hues.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
