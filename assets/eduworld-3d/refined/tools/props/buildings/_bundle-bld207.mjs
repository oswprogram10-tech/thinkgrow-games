// L17 coastal trail guide and bird-observation huts.  The A form keeps the
// compact gable and deep front canopy.  The B form keeps the taller expanded
// body, broad eaves and rooftop service elements.  Shared by four variants.
import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS, roofTexture, woodTexture, drawing } from '../../style.mjs';

const M = { wall: 0, trim: 1, roof: 2, roofEdge: 3, canopy: 4, door: 5,
  metal: 6, glass: 7, light: 8, sign: 9, labels: 10, wood: 11, inside: 12,
  sea: 13, reed: 14, pot: 15, soil: 16, brass: 17, accent: 18, dark: 19 };
const rgba = (c, a = 1) => [...c.map(v => v / 255), a];

function panel(mat, x, y, z, w, h, facing = '+z', crop) {
  const p = decal(mat, x, y, z, w, h, facing);
  if (crop) {
    const [u, v, uw, vh] = crop;
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = u + p.uvs[i] * uw;
      p.uvs[i + 1] = v + p.uvs[i + 1] * vh;
    }
  }
  return p;
}

function wall(axis, fixed, lo, hi, y0, y1, holes, mat, thickness = .16) {
  const cuts = [...new Set([y0, y1, ...holes.flatMap(h => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let i = 1; i < cuts.length; i++) {
    const ya = cuts[i - 1], yb = cuts[i];
    if (yb <= ya || ya < y0 || yb > y1) continue;
    const open = holes.filter(h => h.y0 < yb && h.y1 > ya).sort((a, b) => a.lo - b.lo);
    let at = lo;
    for (const h of [...open, { lo: hi, hi }]) {
      if (h.lo > at + .0001) {
        const span = h.lo - at, mid = (at + h.lo) / 2;
        if (axis === 'z') box(mat, mid, (ya + yb) / 2, fixed, span, yb - ya, thickness);
        else box(mat, fixed, (ya + yb) / 2, mid, thickness, yb - ya, span);
      }
      at = Math.max(at, h.hi);
    }
  }
}

const hole = w => ({ lo: w.c - w.w / 2, hi: w.c + w.w / 2, y0: w.y - w.h / 2, y1: w.y + w.h / 2 });

function windowUnit(g, win, i) {
  const side = win.axis === 'x', { c, fixed, normal, y, w, h } = win;
  const frame = (mat, u, yy, offset, ww, hh, dd) => side
    ? box(mat, fixed + normal * offset, yy, c + u, dd, hh, ww)
    : box(mat, c + u, yy, fixed + normal * offset, ww, hh, dd);
  const edge = .06;
  frame(M.inside, 0, y, 0, w - .03, h - .03, .025);
  for (const u of [-1, 1]) frame(M.trim, u * (w + edge) / 2, y, .055, edge, h + .08, .08);
  for (const v of [-1, 1]) frame(M.trim, 0, y + v * (h + edge) / 2, .055, w, edge, .08);
  frame(M.trim, 0, y, .085, .035, h - .05, .03);
  frame(M.trim, 0, y - .045, .087, w, .035, .03);
  frame(M.trim, 0, y - h / 2 - .075, .075, w + .18, .07, side ? .16 : .20);
  // A clean flat pane sits behind the joinery, separated by a few millimetres.
  panel(M.glass, side ? fixed + normal * .098 : c, y, side ? c : fixed + normal * .098, w - .035, h - .035, side ? (normal > 0 ? '+x' : '-x') : (normal > 0 ? '+z' : '-z'));
  for (const u of [-1, 1]) frame(M.accent, u * (w / 2 - .11), y, -.025, .04, h - .16, .025);
  if (!side && normal > 0) {
    const yy = y - h / 2 - .18, zz = fixed + .17;
    box(M.wood, c, yy, zz, w * .72, .055, .18);
    for (let k = -1; k <= 1; k++) {
      const xx = c + k * w * .22;
      box(M.reed, xx, yy + .13, zz, .025, .22 + (k === 0 ? .05 : 0), .025);
      box(i % 2 ? M.sea : M.accent, xx + .035, yy + .16, zz, .11, .06, .05);
    }
  }
}

function door(g, entrance) {
  const z = Math.min(entrance.z, g.D / 2 - .055), x = entrance.x, h = g.B ? 1.78 : 1.68, w = .78, y = .18 + h / 2;
  box(M.door, x, y, z - .02, w, h, .065);
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 + .045), y, z + .03, .085, h + .12, .10);
  box(M.trim, x, .18 + h + .06, z + .03, w + .17, .09, .10);
  for (const yy of [y - .29, y + .30]) {
    box(M.accent, x, yy, z + .038, w - .18, .035, .018);
    box(M.accent, x, yy + .11, z + .038, .035, .20, .018);
  }
  cylinder(M.brass, x + .24, y, z + .075, .035, .035, { axis: 'z', seg: 8, res: 10 });
  box(M.brass, x + .24, y - .035, z + .105, .09, .025, .035);
  // The catalog entrance marker is just beyond the centered footprint.  The
  // leaf stays within the inherited footprint while the approach step meets it.
  const approach = Math.min(entrance.z, g.D / 2 - .02);
  box(M.trim, x, .085, (z + approach) / 2, 1.12, .17, Math.max(.18, approach - z + .18));
  box(M.trim, x, .045, approach, 1.22, .09, .26);
  box(M.light, x + .58, 1.78, z + .075, .10, .12, .025);
  box(M.door, x + .58, 1.45, z + .045, .29, .32, .06);
  panel(M.labels, x + .58, 1.45, z + .084, .24, .26, '+z', [.5, 0, .5, .5]);
}

function gableRoof(g) {
  const front = g.front + .06, back = g.back - .04, depth = front - back, cz = (front + back) / 2;
  const eave = g.eave, rise = g.H - eave - .06;
  prism(M.roof, M.wall, 0, eave, cz, g.W - .08, depth, rise, { ridge: 'x', slab: .08, uv: 1.4, res: .55 });
  for (const z of [back, front]) box(M.roofEdge, 0, eave - .035, z, g.W, .10, .08);
  box(M.roofEdge, 0, g.H - .045, cz, (g.W - .1) * .44, .07, .11);
}

function hipRoof(g) {
  const x = g.W / 2 - .08, front = g.front + .08, back = g.back - .04, cz = (front + back) / 2;
  const ridge = x * .48, roofY = g.H - .06;
  const face = (points, mat) => {
    const a = points[0], b = points[1], c = points[2], u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]);
    const n0 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], nlen = Math.hypot(...n0), n = n0.map(vv => vv / nlen);
    const p = { material: mat, positions: points.flat(), normals: points.flatMap(() => n), uvs: points.flatMap(q => [q[0], q[2]]), indices: points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3], box: { min: [0, 1, 2].map(k => Math.min(...points.map(q => q[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(q => q[k]))) } };
    // Import-free access to the kit's part registry through a tiny box proxy is
    // avoided by using a thin roof plane below.  This branch is replaced by
    // the four folded slabs, which also give the roof a readable edge.
    return p;
  };
  for (const side of [-1, 1]) {
    const p = box(M.roof, 0, 0, 0, g.W - .08, .08, Math.hypot((front - back) / 2, g.H - g.eave));
    transform(p, { rotX: side * Math.atan2(g.H - g.eave, (front - back) / 2) * 180 / Math.PI, move: [0, g.eave + (g.H - g.eave) / 2 - .02, cz + side * (front - back) / 4] });
  }
  // The shallow end slopes are represented as clipped triangular gables.
  for (const z of [back, front]) box(M.roofEdge, 0, g.eave - .035, z, g.W, .10, .08);
  box(M.roofEdge, 0, g.H - .045, cz, ridge * 2 + .12, .07, .11);
}

function canopy(g) {
  const depth = g.B ? 1.20 : .92, z = g.D / 2 - depth / 2 - .01, y = g.B ? 2.20 : 2.06, w = g.W - .24;
  box(M.canopy, 0, y, z, w, .14, depth);
  box(M.roofEdge, 0, y - .075, z + depth / 2 - .02, w, .045, .035);
  for (const x of [-w / 2 + .18, w / 2 - .18]) {
    box(M.wood, x, (y - .11) / 2, z + depth / 2 - .035, .10, y - .11, .10);
    box(M.trim, x, .08, z + depth / 2 - .035, .17, .16, .17);
  }
  // Full-width fascia board stands clear of the roof edge.
  box(M.door, 0, y + .26, z + depth / 2 + .025, g.B ? 2.55 : 2.25, .48, .10);
  panel(M.sign, 0, y + .26, z + depth / 2 + .081, g.B ? 2.42 : 2.12, .40, '+z');
  g.canopyFront = z + depth / 2;
}

function furniture(g, kind) {
  const front = g.canopyFront;
  const benchX = g.W / 2 - .78, benchZ = front - .09;
  for (const x of [benchX - .38, benchX + .38]) {
    box(M.wood, x, .18, benchZ, .07, .33, .11);
    box(M.wood, x, .49, benchZ - .11, .07, .42, .08);
  }
  for (let i = -1; i <= 1; i++) box(M.wood, benchX, .34, benchZ + i * .09, .9, .055, .075);
  for (const y of [.53, .65]) box(M.wood, benchX, y, benchZ - .12, .92, .075, .045);
  // Two bins tuck beside the canopy.
  for (let i = 0; i < 2; i++) {
    const x = g.W / 2 - .33 - i * .25;
    box(i ? M.sea : M.door, x, .31, front - .18, .21, .53, .22);
    box(M.roofEdge, x, .60, front - .18, .23, .055, .24);
    panel(M.labels, x, .36, front - .30, .14, .08, '-z', [i ? .5 : 0, .5, .5, .25]);
  }
  // A compact interpretation board beside the doorway.
  const boardX = -g.W / 2 + .72;
  box(M.wood, boardX, .55, front - .10, .72, .72, .09);
  box(M.trim, boardX, .12, front - .10, .78, .20, .20);
  box(M.door, boardX, .55, front - .052, .60, .51, .025);
  panel(M.labels, boardX, .55, front - .067, .54, .44, '-z', kind === 'coast' ? [0, .5, .5, .5] : [.5, .5, .5, .5]);
  // Potted reeds or seaside flowers mark the entry.
  for (const x of [-g.W / 2 + .34, g.W / 2 - .34]) {
    cylinder(M.pot, x, .16, front - .20, .14, .28, { seg: 8, res: 10 });
    cylinder(M.soil, x, .31, front - .20, .12, .012, { seg: 8, res: 10 });
    for (let i = -1; i <= 1; i++) {
      box(M.reed, x + i * .05, .55 + Math.abs(i) * .06, front - .20, .022, .45, .022);
      box(i ? M.sea : M.accent, x + i * .06, .62, front - .20, .12, .055, .05);
    }
  }
  if (kind === 'coast') {
    // A red-orange life ring and a folded trail map make the coastal role clear.
    cylinder(M.accent, g.W / 2 - .33, 1.08, g.W / 2 > 0 ? g.back + .06 : g.back + .06, .24, .06, { axis: 'x', seg: 12, res: 10, caps: false });
    box(M.sea, g.W / 2 - .33, 1.08, g.back + .02, .10, .16, .04);
    box(M.wood, -g.W / 2 + .36, .86, front - .08, .38, .08, .27);
    panel(M.labels, -g.W / 2 + .36, .92, front - .23, .28, .15, '-z', [0, .5, .5, .5]);
  } else {
    // Low observation scope on a tripod, kept inside the inherited front bay.
    const x = g.W / 2 - .75, z = front - .34;
    for (const s of [-1, 1]) box(M.metal, x + s * .12, .42, z, .035, .55, .035);
    box(M.metal, x, .70, z, .055, .055, .055);
    cylinder(M.accent, x, .93, z, .11, .52, { axis: 'x', seg: 10, res: 10 });
    cylinder(M.brass, x - .27, .93, z, .115, .025, { axis: 'x', seg: 10, res: 10 });
    box(M.trim, x + .28, .93, z, .06, .10, .11);
  }
}

function services(g) {
  for (const x of [-g.W / 2 + .17, g.W / 2 - .17]) {
    const top = g.eave - .18;
    cylinder(M.roofEdge, x, top / 2 + .10, g.back + .06, .03, top - .20, { seg: 8, res: 10 });
    for (const y of [.42, 1.4, top - .12]) box(M.brass, x, y, g.back + .08, .075, .03, .075);
  }
  const acX = -g.W / 2 + .38, acY = g.B ? 1.35 : 1.22, acZ = g.front - .16;
  for (const dz of [-.16, .16]) box(M.metal, acX, acY - .18, acZ + dz, .16, .05, .04);
  roundedBox(M.metal, acX, acY, acZ, .44, .36, .25, .022, { seg: 1, res: .16 });
  cylinder(M.trim, acX, acY, acZ + .13, .12, .022, { axis: 'z', seg: 10, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.roofEdge, acX + i * .04, acY, acZ + .145, .012, .22, .012);
  if (g.B) {
    const x = g.W / 2 - .75, z = g.back + .82, y = g.H - .56;
    box(M.metal, x, y, z, .62, .28, .40);
    for (let i = -2; i <= 2; i++) box(M.roofEdge, x + i * .11, y + .15, z, .03, .018, .32);
    cylinder(M.metal, x - .30, y + .22, z, .16, .38, { seg: 10, res: 10 });
  } else {
    cylinder(M.metal, -.72, g.H - .22, g.back + .58, .08, .22, { seg: 8, res: 10 });
    cylinder(M.roofEdge, -.72, g.H - .08, g.back + .58, .12, .04, { seg: 8, res: 10 });
  }
}

function fitToCatalog(row) {
  const solid = allParts().filter(p => !p.decal);
  const bounds = () => {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (const p of solid) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], p.positions[i + k]);
      max[k] = Math.max(max[k], p.positions[i + k]);
    }
    return { min, max };
  };
  const b = bounds(), center = [(b.min[0] + b.max[0]) / 2, 0, (b.min[2] + b.max[2]) / 2];
  const scale = [row.w / (b.max[0] - b.min[0]), row.h / (b.max[1] - b.min[1]), row.d / (b.max[2] - b.min[2])];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] = (p.positions[i] - center[0]) * scale[0];
      p.positions[i + 1] = (p.positions[i + 1] - b.min[1]) * scale[1];
      p.positions[i + 2] = (p.positions[i + 2] - center[2]) * scale[2];
      const n = [p.normals[i], p.normals[i + 1], p.normals[i + 2]];
      const nn = [n[0] / scale[0], n[1] / scale[1], n[2] / scale[2]], len = Math.hypot(...nn) || 1;
      p.normals[i] = nn[0] / len; p.normals[i + 1] = nn[1] / len; p.normals[i + 2] = nn[2] / len;
    }
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      min[k] = Math.min(min[k], p.positions[i + k]);
      max[k] = Math.max(max[k], p.positions[i + k]);
    }
    p.box = { min, max };
  }
  // Keep thin labels and panes inside the exact inherited footprint as well.
  for (const p of allParts().filter(part => part.decal)) {
    const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < p.positions.length; i += 3) for (let k of [0, 2]) {
      min[k] = Math.min(min[k], p.positions[i + k]);
      max[k] = Math.max(max[k], p.positions[i + k]);
    }
    const move = [Math.max(-row.w / 2 - min[0], Math.min(row.w / 2 - max[0], 0)), 0,
      Math.max(-row.d / 2 - min[2], Math.min(row.d / 2 - max[2], 0))];
    for (let i = 0; i < p.positions.length; i += 3) { p.positions[i] += move[0]; p.positions[i + 2] += move[2]; }
    p.box.min[0] += move[0]; p.box.max[0] += move[0]; p.box.min[2] += move[2]; p.box.max[2] += move[2];
  }
}

async function textures(kind, B) {
  const coast = kind === 'coast';
  const bg = coast ? (B ? '#245d6a' : '#2c7180') : (B ? '#496448' : '#67865d');
  const title = coast ? '해안탐방 안내소' : '탐조관찰소';
  const sub = coast ? (B ? '해안길 · 안전 안내' : '바다길 · 지도와 휴식') : (B ? '철새 · 습지 관찰' : '새를 만나는 곳');
  const icon = coast
    ? '<path d="M32 130Q89 66 146 130" fill="none" stroke="#f3d37e" stroke-width="12"/><path d="M47 132L72 99L99 132L121 102L144 132" fill="none" stroke="#f6f1dc" stroke-width="7"/><circle cx="88" cy="69" r="16" fill="#f28d67"/>'
    : '<path d="M38 118Q77 48 137 75Q102 86 83 126Z" fill="#d5e8bd"/><circle cx="107" cy="72" r="5" fill="#38586d"/><path d="M107 80L116 103L98 96Z" fill="#e8b966"/>';
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="224"><rect width="512" height="224" rx="12" fill="${bg}"/><rect x="6" y="6" width="500" height="212" rx="10" fill="none" stroke="#f1d78f" stroke-width="5"/>${icon}<text x="328" y="98" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${coast ? 53 : 58}" fill="#fff8e8">${title}</text><path d="M166 126H493" stroke="#f1d78f" stroke-width="3"/><text x="331" y="174" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="#f6dda0">${sub}</text></svg>`, 512, 224);
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f7f1df"/><rect x="2" y="2" width="124" height="124" rx="8" fill="#2c7180"/><text x="64" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="34" fill="#fff8e8">안내</text><rect x="130" y="2" width="124" height="124" rx="8" fill="#496448"/><text x="192" y="78" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="33" fill="#fff8e8">12-3</text><rect x="2" y="130" width="124" height="124" rx="8" fill="#e48764"/><text x="64" y="205" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="31" fill="#fff8e8">지도</text><rect x="130" y="130" width="124" height="124" rx="8" fill="#638b69"/><text x="192" y="205" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#fff8e8">${coast ? '해안길' : '관찰'}</text></svg>`, 256, 256);
  return [await roofTexture(coast ? [66, 91, 98] : [71, 96, 78], { rows: 5, seed: 207, size: 128 }), sign, labels, await woodTexture('oak', { seed: 207, size: 128, marks: false })];
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || row.id || ''), coast = /08/.test(row.short || row.id || ''), W = row.w, D = row.d, H = row.h;
  const g = { W, D, H, B, front: B ? D / 2 - .98 : D / 2 - .65, back: B ? -D / 2 + .17 : -D / 2 + .25, eave: B ? 3.13 : 2.53 };
  const entrance = row.entrance || { x: 0, z: D / 2 - .15, nx: 0, nz: 1 };
  if (entrance.nx !== 0 || entrance.nz !== 1) throw Error('L17 entrance must face +z');
  const bw = W - .20;
  const windows = [
    { c: -bw * .28, w: 1.08, h: B ? .86 : .96, y: B ? 1.23 : 1.28, axis: 'z', normal: 1, fixed: g.front },
    { c: bw * .28, w: 1.08, h: B ? .86 : .96, y: B ? 1.23 : 1.28, axis: 'z', normal: 1, fixed: g.front },
    { c: -bw * .28, w: 1.00, h: B ? .82 : .90, y: B ? 1.23 : 1.28, axis: 'z', normal: -1, fixed: g.back },
    { c: bw * .28, w: 1.00, h: B ? .82 : .90, y: B ? 1.23 : 1.28, axis: 'z', normal: -1, fixed: g.back },
  ];
  if (B) windows.push(
    { c: -bw * .28, w: .95, h: .72, y: 2.68, axis: 'z', normal: 1, fixed: g.front },
    { c: bw * .28, w: .95, h: .72, y: 2.68, axis: 'z', normal: 1, fixed: g.front },
    { c: -bw * .25, w: .88, h: .68, y: 2.68, axis: 'z', normal: -1, fixed: g.back },
    { c: bw * .25, w: .88, h: .68, y: 2.68, axis: 'z', normal: -1, fixed: g.back });
  for (const s of [-1, 1]) for (const c of [(g.front + g.back) / 2 - .95, (g.front + g.back) / 2 + .95]) {
    windows.push({ c, w: .82, h: B ? .82 : .9, y: B ? 1.23 : 1.28, axis: 'x', normal: s, fixed: s * (bw / 2) });
    if (B) windows.push({ c, w: .75, h: .68, y: 2.68, axis: 'x', normal: s, fixed: s * (bw / 2) });
  }
  const doorHole = { lo: entrance.x - .43, hi: entrance.x + .43, y0: .18, y1: B ? 1.98 : 1.91 };
  box(M.trim, 0, .09, (g.front + g.back) / 2, bw + .16, .18, g.front - g.back + .16);
  box(M.inside, 0, .22, (g.front + g.back) / 2, bw - .22, .12, g.front - g.back - .22);
  wall('z', g.front, -bw / 2, bw / 2, .18, g.eave, [...windows.filter(w => w.axis === 'z' && w.normal > 0).map(hole), doorHole], M.wall);
  wall('z', g.back, -bw / 2, bw / 2, .18, g.eave, windows.filter(w => w.axis === 'z' && w.normal < 0).map(hole), M.wall);
  for (const s of [-1, 1]) wall('x', s * bw / 2, g.back, g.front, .18, g.eave, windows.filter(w => w.axis === 'x' && w.normal === s).map(hole), M.wall);
  box(M.inside, 0, g.eave - .04, (g.front + g.back) / 2, bw - .25, .08, g.front - g.back - .25);
  if (B) hipRoof(g); else gableRoof(g);
  windows.forEach((w, i) => windowUnit(g, w, i));
  canopy(g); door(g, entrance); furniture(g, coast ? 'coast' : 'birds'); services(g);
  // A small sign and light remain beside the real entrance even when viewed
  // from the rear in the comparison render.
  panel(M.labels, entrance.x + .58, 1.68, g.front + .055, .25, .12, '+z', [0, 0, .5, .25]);
  fitToCatalog(row);
  const wallColour = coast ? (B ? [110, 169, 169] : [130, 190, 181]) : (B ? [127, 165, 121] : [159, 188, 143]);
  const trimColour = coast ? (B ? [244, 224, 179] : [249, 235, 201]) : (B ? [232, 241, 210] : [247, 235, 194]);
  const doorColour = coast ? (B ? [25, 77, 89] : [26, 91, 100]) : (B ? [52, 83, 66] : [45, 93, 73]);
  return {
    materials: [
      { name: 'Clear coloured exterior render', color: rgba(wallColour) },
      { name: 'Warm cream joinery and sills', color: rgba(trimColour) },
      { name: 'Original dark slate roof tiles', texture: 0 },
      { name: 'Slate gutters and roof edges', color: [.12, .18, .20, 1] },
      { name: 'Deep full-width front canopy', color: coast ? [.16, .34, .38, 1] : [.28, .40, .27, 1] },
      { name: 'Saturated entrance door', color: rgba(doorColour) },
      { name: 'Matte grey AC and utilities', color: [.31, .35, .36, 1] },
      { name: 'Original clean flat glazing', color: coast ? [.36, .65, .67, 1] : [.41, .66, .55, 1] },
      { name: 'Warm entry lamp', color: rgba(PALETTE.butter) },
      { name: 'Korean building sign', texture: 1 },
      { name: 'Wayfinding and number labels', texture: 2 },
      { name: 'Oak benches and boards', texture: 3 },
      { name: 'Light inner window reveals', color: rgba(PALETTE.ivory) },
      { name: 'Sea accent and bins', color: rgba(coast ? PALETTE.sky : PALETTE.teal) },
      { name: 'Reeds and planted leaves', color: rgba(coast ? [109, 158, 118] : PALETTE.sage) },
      { name: 'Glazed terracotta planters', color: rgba(PALETTE.clay) },
      { name: 'Potting soil', color: rgba(WOODS.walnut.base, .55) },
      { name: 'Brass fittings', color: rgba(PALETTE.brass) },
      { name: 'Pastel interior accents', color: rgba(coast ? PALETTE.peach : PALETTE.lilac) },
      { name: 'Charcoal mats and scope details', color: rgba(PALETTE.charcoal) },
    ],
    textures: await textures(coast ? 'coast' : 'birds', B),
    bake: { strength: .15 },
  };
}
