// L17 forest classroom / hiking information centre, A and B.
// Original roof profiles, 9 cm posts, full-width veranda and B pergola are retained.
// A's entrance marker is 17.5 cm outside the catalog footprint: its approach is
// aligned to that marker, with the physical doorway just inside the exact bounds.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, roofTexture, drawing } from '../../style.mjs';

const M = { wall: 0, trim: 1, roof: 2, edge: 3, wood: 4, post: 5, door: 6,
  glass: 7, brass: 8, floor: 9, inside: 10, sign: 11, labels: 12, board: 13,
  leaf: 14, pot: 15, soil: 16, steel: 17, light: 18, blue: 19, red: 20 };
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const linear = c => [...c.map(v => (v / 255) ** 2.2), 1];

function face(mat, points, uv = 1.5) {
  const [a, b, c] = points, u = b.map((v, i) => v - a[i]), v = c.map((q, i) => q - a[i]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n), normal = n.map(q => q / len);
  const part = { material: mat, positions: points.flat(), normals: points.flatMap(() => normal),
    uvs: points.flatMap(p => [p[0] / uv, p[2] / uv]),
    indices: points.length === 3 ? [0, 1, 2] : [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part); return part;
}

function panel(mat, x, y, z, w, h, facing = '+z', crop) {
  const p = decal(mat, x, y, z, w, h, facing);
  if (crop) for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = crop[0] + p.uvs[i] * crop[2];
    p.uvs[i + 1] = crop[1] + p.uvs[i + 1] * crop[3];
  }
  return p;
}

// Local u runs left-to-right as seen from outside; out is distance from the wall.
function local(facing, c, fixed) {
  const point = (u, y, out) => facing === '+z' ? [c + u, y, fixed + out]
    : facing === '-z' ? [c - u, y, fixed - out]
    : facing === '+x' ? [fixed + out, y, c - u] : [fixed - out, y, c + u];
  return {
    point,
    b(mat, u, y, out, w, h, d) {
      const p = point(u, y, out), side = facing.endsWith('x');
      return box(mat, ...p, side ? d : w, h, side ? w : d);
    },
    p(mat, u, y, out, w, h, crop) { return panel(mat, ...point(u, y, out), w, h, facing, crop); }
  };
}

function wall(axis, fixed, lo, hi, top, holes) {
  const levels = [...new Set([.18, top, ...holes.flatMap(h => [h.y0, h.y1])])].sort((a, b) => a - b);
  for (let i = 1; i < levels.length; i++) {
    const a = levels[i - 1], b = levels[i];
    if (a < .18 || b > top || b - a < .001) continue;
    const openings = holes.filter(h => h.y0 < b && h.y1 > a).sort((a, b) => a.lo - b.lo);
    let start = lo;
    for (const h of [...openings, { lo: hi, hi }]) {
      if (h.lo > start + .001) {
        const c = (start + h.lo) / 2, span = h.lo - start;
        if (axis === 'z') box(M.wall, c, (a + b) / 2, fixed, span, b - a, .15);
        else box(M.wall, fixed, (a + b) / 2, c, .15, b - a, span);
      }
      start = Math.max(start, h.hi);
    }
  }
}

function roofGable(g, veranda = false) {
  const w = veranda && !g.B ? g.W : g.W - .05;
  const zb = veranda ? g.front - .08 : -g.D / 2 + .045;
  const zf = veranda ? g.front + .98 : g.front + .2;
  const zc = (zb + zf) / 2, eave = veranda ? 2.08 : 2.53;
  const peak = veranda ? 2.43 : 3.83, x = w / 2;
  face(M.roof, [[-x, eave, zf], [x, eave, zf], [x, peak, zc], [-x, peak, zc]]);
  face(M.roof, [[x, eave, zb], [-x, eave, zb], [-x, peak, zc], [x, peak, zc]]);
  for (const s of [-1, 1]) {
    const xx = s * x, tri = [[xx, eave, zb], [xx, eave, zf], [xx, peak, zc]];
    face(M.edge, s > 0 ? tri.reverse() : tri);
  }
  // An underside and the original deep eave strips, rather than paper-thin roof edges.
  face(M.edge, [[-x, eave - .1, zb], [x, eave - .1, zb], [x, eave - .1, zf], [-x, eave - .1, zf]]);
  for (const z of [zb, zf]) box(M.edge, 0, eave - .05, z, w, .12, .09);
  const capY = veranda ? 2.4483 : g.H - .05;
  cylinder(M.edge, 0, capY, zc, .05, w, { axis: 'x', seg: 8, res: 20 });
  if (!veranda) g.roofY = z => eave + (peak - eave) * (1 - Math.abs(z - zc) / ((zf - zb) / 2));
}

function roofHip(g) {
  const x = g.W / 2 - .05, zb = -g.D / 2 + .05, zf = g.front + .2;
  const zc = (zb + zf) / 2, r = x / 2, e = 3.13;
  face(M.roof, [[-x, e, zf], [x, e, zf], [r, g.H, zc], [-r, g.H, zc]]);
  face(M.roof, [[x, e, zb], [-x, e, zb], [-r, g.H, zc], [r, g.H, zc]]);
  face(M.roof, [[-x, e, zb], [-x, e, zf], [-r, g.H, zc]]);
  face(M.roof, [[x, e, zf], [x, e, zb], [r, g.H, zc]]);
  face(M.edge, [[-x, e - .04, zb], [x, e - .04, zb], [x, e - .04, zf], [-x, e - .04, zf]]);
  for (const z of [zb, zf]) box(M.edge, 0, e, z, 2 * x, .12, .1);
  for (const xx of [-x, x]) box(M.edge, xx, e, zc, .1, .12, zf - zb);
  g.roofY = z => e + (g.H - e) * (1 - Math.abs(z - zc) / ((zf - zb) / 2));
}

function window(g, win) {
  const { c, fixed, facing, w, h, y, display = false } = win;
  const f = local(facing, c, fixed), t = .065;
  // A real aperture contains the shelf and books; the original opaque mint pane
  // remains one clean flat surface, with no glass texture or duplicate surface.
  f.p(M.inside, 0, y, -.14, w, h);
  f.b(M.wood, 0, y - h / 2 + .045, -.06, w, .045, .18);
  if (display) for (let i = 0; i < 3; i++) {
    f.b([M.red, M.blue, M.leaf][i], -.2 + i * .12, y - h / 2 + .16, -.055, .08, .19 + i * .025, .09);
  }
  for (const s of [-1, 1]) {
    f.b(M.trim, s * (w + t) / 2, y, .0525, t, h + 2 * t, .075);
    f.b(M.trim, 0, y + s * (h + t) / 2, .0525, w, t, .075);
  }
  f.p(M.glass, 0, y, .085, w, h);
  f.b(M.trim, 0, y, .115, .035, h, .024);
  f.b(M.trim, 0, y - .0475, .115, w, .035, .024);
  f.b(M.trim, 0, y - h / 2 - .07, .09, w + .22, .07, .19);
  if ((facing === '+z' && c > 0 && y < 2) || (g.B && facing === '+x' && c > -.5 && y > 2)) {
    const [x, yy, z] = f.point(w * .24, y - h / 2 - .035, .12);
    const ph = .11, radius = .052;
    cylinder(M.pot, x, yy + ph / 2, z, radius, ph, { seg: 8, res: 10 });
    const [lx, ly, lz] = f.point(w * .24, yy + ph + .055, .12);
    cylinder(M.leaf, lx, ly, lz, .06, .105, { seg: 6, res: 10 });
    if (g.B) box(M.light, lx, ly + .07, lz, .065, .045, .065);
  }
}

function doorway(g, z, back = false) {
  const facing = back ? '-z' : '+z', f = local(facing, 0, z);
  f.b(M.door, 0, .88, -.03, .72, 1.4, .06);
  for (const s of [-1, 1]) f.b(M.trim, s * .4, .94, -.04, .08, 1.52, .08);
  f.b(M.trim, 0, 1.66, -.04, .72, .08, .08);
  for (const u of [-.216, 0, .216]) f.b(M.wood, u, .88, .009, .018, 1.2, .012);
  f.b(M.brass, .215, .91, .025, .035, .18, .04);
  f.b(M.brass, .215, .91, .008, .07, .23, .008);
  if (!back) {
    const length = z - g.front;
    // Narrow door returns sit beneath the preserved veranda, leaving both bays open.
    for (const s of [-1, 1]) box(M.wall, s * .405, .94, g.front + length / 2, .07, 1.52, length);
    box(M.post, 0, 1.66, g.front + length / 2, .88, .08, length);
    box(M.floor, 0, .115, (g.front + z) / 2, .88, .13, length + .04);
    const reach = Math.min(.22, g.D / 2 - z);
    box(M.floor, 0, .04, z + reach / 2 - .025, 1.02, .08, reach + .05);
    f.p(M.labels, 0, 1.31, .018, .32, .13, [0, 0, .5, .25]);
  } else {
    f.b(M.floor, 0, .04, .075, .98, .08, .19);
    f.b(M.trim, 0, .13, -.025, .88, .06, .17);
  }
  // The light's bracket reaches the lintel; its glass is separated from the housing.
  f.b(M.edge, 0, 1.78, -.02, .22, .17, .14);
  f.b(M.light, 0, 1.78, .057, .145, .09, .012);
}

function veranda(g) {
  box(M.wood, 0, .115, g.front + .45, g.W - .2, .13, .9, { uv: 1.1 });
  const postX = g.bw / 2 + .025;
  box(M.post, 0, 2.0525, g.front + .82, 2 * postX, .07, .07);
  for (const s of [-1, 1]) {
    box(M.post, s * postX, 1.13, g.front + .82, .09, 1.9, .09);
    box(M.brass, s * postX, .225, g.front + .82, .11, .09, .11);
    const braceX = s * (postX - .11), braceY = 1.94;
    const brace = box(M.post, braceX, braceY, g.front + .82, .045, .32, .055);
    transform(brace, { rotZ: s * 43, about: [braceX, braceY, g.front + .82] });
  }
  roofGable(g, true);
  // Keep the original dark standing panel and its flower emblem behind the canopy.
  box(M.door, 0, 2.075, g.front + .1, 1.8, .75, .09);
  box(M.leaf, 0, 1.84, g.front + .165, .028, .24, .04);
  for (let i = 0; i < 5; i++) {
    const a = Math.PI * 2 * i / 5;
    cylinder(M.trim, Math.sin(a) * .13, 2.08 + Math.cos(a) * .13, g.front + .193,
      .085, .026, { axis: 'z', seg: 8, res: 10 });
  }
  cylinder(M.brass, 0, 2.08, g.front + .223, .065, .027, { axis: 'z', seg: 8, res: 10 });
  // The readable neighbourhood sign is fastened to the front eave, with a proper back.
  const sz = g.front + .99, sy = 2.15, width = g.forest ? 2.55 : 2.35;
  roundedBox(M.door, 0, sy, sz, width, .36, .055, .018, { seg: 1, res: 10 });
  const row = (g.forest ? 0 : 2) + (g.B ? 1 : 0);
  panel(M.sign, 0, sy, sz + .031, width - .06, .30, '+z', [0, row / 4, 1, .25]);
  if (g.B) {
    // The asymmetric open timber pergola is an original B landmark.
    const a = -g.bw / 2, b = -.1 * g.bw;
    for (const xx of [a, b]) for (const zz of [g.front + .05, g.front + 1.35]) {
      box(M.wood, xx, 1.075, zz, .09, 2.15, .09, { uv: .5 });
    }
    for (let i = 0; i < 7; i++) box(M.post, a + (b - a) * i / 6, 2.195,
      g.front + .7, .065, .09, 1.45);
  }
}

function plant(x, z, base = .18, scale = 1, flowers = false) {
  const h = .2 * scale, r = .12 * scale;
  cylinder(M.pot, x, base + h / 2, z, r, h, { seg: 8, res: 10, caps: false });
  cylinder(M.pot, x, base + h - .015, z, r * 1.07, .04 * scale, { seg: 8, res: 10, caps: false });
  panel(M.soil, x, base + h - .006, z, r * 1.35, r * 1.35, 'up');
  box(M.leaf, x, base + h + .14 * scale, z, .023, .28 * scale, .023);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2, xx = x + Math.cos(a) * .065 * scale, zz = z + Math.sin(a) * .065 * scale;
    const yy = base + h + (.12 + (i % 2) * .075) * scale;
    const p = box(M.leaf, xx, yy, zz, .15 * scale, .055 * scale, .075 * scale);
    transform(p, { rotY: -a * 180 / Math.PI, rotZ: i % 2 ? 25 : -25, about: [xx, yy, zz] });
  }
  if (flowers) cylinder(M.light, x, base + h + .29 * scale, z, .063 * scale, .07 * scale, { seg: 6, res: 10 });
}

function bench(g) {
  const x = g.bw * .29, z = g.front + .44, width = g.forest ? 1.04 : 1.22;
  for (const s of [-1, 1]) {
    box(M.edge, x + s * width * .35, .37, z, .055, .38, .32);
    box(M.edge, x + s * width * .35, .66, z - .12, .045, .38, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .57, z - .12 + i * .11, width, .045, .085, { uv: .7 });
  for (const yy of [.72, .83]) box(M.wood, x, yy, z - .12, width, .075, .04, { uv: .7 });
  if (!g.forest) {
    box(M.blue, x + width * .23, .68, z + .02, .26, .18, .19);
    for (const s of [-1, 1]) box(M.brass, x + width * .23 + s * .08, .78, z + .02, .02, .035, .19);
  }
}

function information(g) {
  // The field guide sits in the end bay, clear of the original mint window.
  const w = Math.min(.87, .22 * g.bw - .565), x = -g.bw / 2 + .07 + (w + .09) / 2;
  const z = g.front + .22, y = 1.02;
  for (const s of [-1, 1]) box(M.post, x + s * (w / 2 - .095), .57, z, .06, .78, .06);
  box(M.wood, x, y, z, w, .78, .09, { uv: .7 });
  panel(M.board, x, y, z + .051, w - .1, .67, '+z', [0, g.forest ? 0 : .5, 1, .5]);
  box(M.edge, x, 1.44, z + .015, w + .09, .07, .23);
  // Number, mail slot and the role-specific small direction plate touch the wall.
  const f = local('+z', .72, g.front);
  f.b(M.door, 0, 1.64, .04, .35, .21, .08);
  f.p(M.labels, 0, 1.64, .085, .31, .16, [.5, 0, .5, .25]);
  f.b(M.door, 0, 1.22, .05, .24, .26, .1);
  f.b(M.brass, 0, 1.315, .108, .19, .027, .014);
  f.p(M.labels, 0, 1.16, .106, .20, .07, [g.forest ? 0 : .5, .25, .5, .25]);
  plant(-g.bw / 2 + .3, g.front + .48, .18, 1.1, g.forest);
  plant(g.bw / 2 - .31, g.front + .52, .18, .95, true);
  bench(g);
}

function utilities(g) {
  const top = g.B ? 3.13 : 2.53;
  // Rear gutters join the two drainpipes; wall straps hold the pipes clear of render.
  for (const s of [-1, 1]) {
    const x = s * (g.bw / 2 - .12), z = g.back - .075;
    cylinder(M.edge, x, (top + .18) / 2, z, .03, top - .18, { seg: 8, res: 10 });
    box(M.edge, x, top - .04, g.back - .095, .06, .08, .18);
    for (const yy of [.4, 1.43, top - .18]) box(M.brass, x, yy, z + .015, .075, .035, .11);
  }
  const ac = local('-x', (g.front + g.back) / 2, -g.bw / 2);
  for (const u of [-.23, .23]) ac.b(M.steel, u, 1, .08, .06, .06, .16);
  ac.b(M.trim, 0, 1.24, .075, .68, .43, .18);
  const fan = ac.point(-.12, 1.24, .175);
  cylinder(M.steel, ...fan, .15, .018, { axis: 'x', seg: 10, res: 10 });
  for (let i = -2; i <= 2; i++) ac.b(M.edge, -.12, 1.24 + i * .047, .193, .25, .014, .012);
  for (let i = -2; i <= 2; i++) ac.b(M.steel, .21, 1.24 + i * .048, .174, .12, .018, .012);
  ac.b(M.brass, .36, .88, .04, .025, .62, .025);
  for (let i = 0; i < 2; i++) {
    const x = g.bw / 2 - .55 - i * .38, z = g.back - .105;
    box(i ? M.leaf : M.door, x, .20, z, .29, .4, .22);
    box(M.edge, x, .415, z, .315, .03, .24);
    panel(M.labels, x, .26, z - .116, .19, .11, '-z', [i ? .5 : 0, .5, .5, .25]);
  }
  const z = -g.D / 2 + .88, y = g.roofY(z);
  const pitch = -Math.atan((g.roofY(z + .01) - g.roofY(z - .01)) / .02) * 180 / Math.PI;
  for (const x of [-.68, .68]) {
    const flashing = box(M.edge, x, y + .016, z, .25, .035, .28);
    transform(flashing, { rotX: pitch, about: [x, y + .016, z] });
    cylinder(M.steel, x, y + .09, z, .075, .21, { seg: 8, res: 10 });
    cylinder(M.edge, x, y + .21, z, .12, .04, { seg: 8, res: 10 });
  }
}

let textureJob;
function textures() {
  return textureJob ??= (async () => {
    const names = ['숲속 체험교실', '숲속 체험교실', '등산 안내소', '등산 안내소'];
    const colors = ['#396e62', '#985d42', '#396e62', '#4b657d'];
    const signs = names.map((name, i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${colors[i]}"/><rect x="5" y="4" width="502" height="56" rx="4" fill="none" stroke="#ceb070" stroke-width="2"/><path d="M22 44L39 16L55 44Z" fill="#baccA8"/><path d="M39 44V51" stroke="#f2ead6" stroke-width="4"/><text x="282" y="46" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-weight="bold" font-size="40" fill="#f8f4e8">${name}</text></g>`).join('');
    const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`, 512, 256);
    const labels = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f2ead6"/><g font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle"><rect width="128" height="64" rx="7" fill="#396e62"/><text x="64" y="43" font-size="28" fill="#f8f4e8">영업중</text><rect x="128" width="128" height="64" rx="7" fill="#4b657d"/><text x="192" y="45" font-size="36" fill="#f8f4e8">17-8</text><text x="64" y="107" font-size="22" fill="#396e62">숲 체험</text><text x="192" y="107" font-size="22" fill="#4b657d">안전산행</text><rect y="128" width="128" height="64" fill="#4b657d"/><text x="64" y="169" font-size="25" fill="#f8f4e8">재활용</text><rect x="128" y="128" width="128" height="64" fill="#396e62"/><text x="192" y="169" font-size="25" fill="#f8f4e8">일반</text><text x="64" y="235" font-size="25" fill="#985d42">체험중</text><text x="192" y="235" font-size="25" fill="#396e62">안내</text></g></svg>', 256, 256);
    const boards = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f8f4e8"/><g font-family="WenQuanYi Zen Hei,sans-serif" text-anchor="middle"><rect width="256" height="27" fill="#396e62"/><text x="128" y="20" font-size="18" fill="#f8f4e8">오늘의 숲 관찰</text><path d="M48 98V46M33 59Q48 29 62 59M31 77Q47 47 66 78" stroke="#7c9b65" stroke-width="10" fill="none"/><path d="M104 84Q117 48 144 54Q138 91 104 84" fill="#baccA8"/><path d="M104 85L137 60" stroke="#396e62" stroke-width="3"/><circle cx="201" cy="68" r="17" fill="#f0dea0"/><path d="M201 91V107M193 100H209" stroke="#7c9b65" stroke-width="4"/><path d="M23 115H75M96 115H149M178 115H228" stroke="#deccac" stroke-width="4"/><rect y="128" width="256" height="27" fill="#4b657d"/><text x="128" y="148" font-size="18" fill="#f8f4e8">등산로 안내</text><path d="M18 238L71 164L104 204L149 163L237 239Z" fill="#baccA8"/><path d="M43 235Q113 223 97 202T163 175Q197 167 215 174" fill="none" stroke="#985d42" stroke-width="6" stroke-dasharray="8 5"/><path d="M178 236L163 197L191 157" stroke="#b0d0e0" stroke-width="8" fill="none"/><circle cx="44" cy="235" r="8" fill="#985d42"/><text x="61" y="252" font-size="13" fill="#4b657d">현위치</text></g></svg>', 256, 256);
    const slate = [.122, .178, .202].map(v => 255 * v ** (1 / 2.2));
    return [sign, labels, boards, await woodTexture('oak', { size: 128, marks: false }),
      await roofTexture(slate, { size: 256, rows: 5 })];
  })();
}

export default async function make(row) {
  const B = /-b-v1$/.test(row.short || row.id || ''), forest = /l17-10-/.test(row.short || row.id || '');
  const g = { W: row.w, D: row.d, H: row.h, B, forest, bw: row.w - (B ? .5 : .45),
    front: row.d / 2 - (B ? 1.425 : 1.025), back: -row.d / 2 + (B ? .25 : .245) };
  const top = B ? 3.13 : 2.53, windows = [];
  for (const s of [-1, 1]) {
    windows.push({ facing: '+z', fixed: g.front, c: s * .28 * g.bw,
      y: B ? 1.16375 : 1.185, w: .64, h: B ? .7375 : .78, display: true });
    windows.push({ facing: '-z', fixed: g.back, c: s * .25 * g.bw, y: 1.22, w: .6, h: .65 });
    for (const q of [-1, 1]) {
      const c = (g.front + g.back) / 2 + q * (g.front - g.back) * .27;
      windows.push({ facing: s > 0 ? '+x' : '-x', fixed: s * g.bw / 2, c, y: 1.145, w: .6, h: .7 });
      if (B) windows.push({ facing: s > 0 ? '+x' : '-x', fixed: s * g.bw / 2, c, y: 2.62, w: .6, h: .7 });
    }
    if (B) windows.push({ facing: '+z', fixed: g.front, c: s * .28 * g.bw, y: 2.63875, w: .64, h: .7375 });
  }
  const hole = v => ({ lo: v.c - v.w / 2, hi: v.c + v.w / 2, y0: v.y - v.h / 2, y1: v.y + v.h / 2 });
  const doorHole = { lo: -.36, hi: .36, y0: .18, y1: 1.62 };
  const bd = g.front - g.back, cz = (g.front + g.back) / 2;
  box(M.floor, 0, .1, cz, g.bw + .15, .16, bd + .15);
  for (const facing of ['+z', '-z', '+x', '-x']) {
    const wins = windows.filter(w => w.facing === facing), side = facing.endsWith('x');
    const fixed = side ? (facing === '+x' ? g.bw / 2 - .075 : -g.bw / 2 + .075)
      : facing === '+z' ? g.front - .075 : g.back + .075;
    wall(side ? 'x' : 'z', fixed, side ? g.back : -g.bw / 2,
      side ? g.front : g.bw / 2, top, [...wins.map(hole), ...(!side ? [doorHole] : [])]);
  }
  box(M.inside, 0, top - .035, cz, g.bw - .3, .07, bd - .3);
  if (B) roofHip(g); else roofGable(g);
  windows.forEach(w => window(g, w));
  veranda(g);
  const entrance = row.entrance || { x: 0, z: g.D / 2, nx: 0, nz: 1 };
  if (entrance.x !== 0 || entrance.nx !== 0 || entrance.nz !== 1) throw Error('Unexpected L17 entrance');
  doorway(g, Math.min(entrance.z, g.D / 2 - .065));
  doorway(g, g.back - .02, true);
  information(g); utilities(g);
  // The originals' ochre render; the renderer pales colours, so these are saturated on purpose.
  const warm = forest ? (B ? [212, 160, 115] : [211, 171, 86])
    : (B ? [219, 185, 108] : [214, 175, 96]);
  return {
    materials: [
      { name: B ? 'Warm ochre upper-storey render' : 'Clear golden classroom render', color: linear(warm) },
      { name: 'Original cream window frames', color: [.947, .871, .708, 1] },
      { name: 'Dark slate roof shingles', texture: 4 },
      { name: 'Original dark slate edges and gutters', color: [.122, .178, .202, 1] },
      { name: 'Oak veranda and furniture', texture: 3 },
      { name: 'Original dark timber posts', color: [.314, .136, .063, 1] },
      { name: B && !forest ? 'Deep blue entrance' : 'Dark forest green entrance', color: B && !forest ? [.10, .205, .265, 1] : [.138, .262, .227, 1] },
      { name: 'Clean original opaque mint glass', color: [.347, .624, .558, 1] },
      { name: 'Brass fittings and fasteners', color: [.658, .44, .147, 1] },
      { name: 'Warm stone foundations and steps', color: linear(mix(PALETTE.sand, PALETTE.clay, .18)) },
      { name: 'Cream room lining', color: rgba(PALETTE.cream) },
      { name: 'Shared Korean building signs', texture: 0 },
      { name: 'Shared neighbourhood labels', texture: 1 },
      { name: 'Shared nature and trail guide', texture: 2 },
      { name: 'Green leaves and recycling bin', color: linear(mix(PALETTE.sage, PALETTE.teal, .23)) },
      { name: 'Terracotta plant pots', color: linear(PALETTE.clay) },
      { name: 'Potting soil', color: rgba(WOODS.walnut.base, .28) },
      { name: 'Matte condenser and vent metal', color: [.30, .34, .36, 1] },
      { name: 'Warm door lamps and flowers', color: rgba(PALETTE.butter) },
      { name: 'Trail blue accessories', color: linear(PALETTE.navy) },
      { name: 'Peach field books', color: linear(PALETTE.peach) }
    ],
    textures: await textures(),
    bake: { strength: .15 }
  };
}
