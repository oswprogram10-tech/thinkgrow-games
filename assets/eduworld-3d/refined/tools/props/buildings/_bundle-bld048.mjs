// Four transport dioramas. Dimensions below were measured from the originals:
// a 7.2 x 4.6 open shell, with only a 2.208 m strip of roof at the rear.
// In particular, the rounded roofs are NOT roofs over the whole footprint.
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, woodTexture, tileTexture, brickTexture, drawing } from '../../style.mjs';

const M = {
  wall: 0, inside: 1, ivory: 2, roof: 3, accent: 4, dark: 5,
  glass: 6, steel: 7, wood: 8, floor: 9, brick: 10, sign: 11,
  info: 12, butter: 13, peach: 14, green: 15, soil: 16, lamp: 17,
};
const LOOKS = {
  415: { accent: 'teal', detail: 'mint', subtitle: '분체 하역 · 안전 운송', serial: '415' },
  416: { accent: 'clay', detail: 'peach', subtitle: '스왑바디 · 교환 작업', serial: '416' },
  417: { accent: 'navy', detail: 'sky', subtitle: '철도 연계 · 적재 안내', serial: '417' },
  418: { accent: 'teal', detail: 'lilac', subtitle: '자동 이송 · 지하 연결', serial: '418' },
};
const NAMES = ['벌크 분체 트럭 환적소', '스왑바디 교환 터미널', '철도 피기백 적재장', '지하 자동물류 허브'];
const linear = (a) => [...a.map((v) => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; }), 1];
const hex = (a) => '#' + a.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const rgb = (name) => linear(PALETTE[name]);
const littleRound = { seg: 1, res: 8 };

// These atlas images are byte-identical across the four buildings. Glass and
// the broad rendered walls deliberately have no procedural noise or drawing.
async function textures() {
  const rows = NAMES.map((name, i) => {
    const look = LOOKS[415 + i], color = hex(PALETTE[look.accent]);
    return `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${hex(PALETTE.ivory)}"/>
      <rect x="3" y="3" width="506" height="58" rx="5" fill="none" stroke="${color}" stroke-width="3"/>
      <rect x="10" y="11" width="36" height="42" rx="4" fill="${color}"/>
      <text x="28" y="39" font-size="23" fill="#fffaf0" text-anchor="middle">${i + 1}</text>
      <text x="274" y="35" font-size="33" fill="${color}" text-anchor="middle" textLength="438" lengthAdjust="spacingAndGlyphs">${name}</text>
      <text x="274" y="53" font-size="11" fill="${color}" text-anchor="middle">${look.subtitle}</text></g>`;
  }).join('');
  const names = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei">${rows}</g></svg>`, 512, 256);
  const cells = [
    ['415', '관리동', 'teal'], ['416', '관리동', 'clay'], ['417', '관리동', 'navy'], ['418', '관리동', 'teal'],
    ['안전', '제일', 'butter'], ['출입', '관리실', 'teal'], ['01', '적재', 'navy'], ['02', '이송', 'clay'],
    ['♻', '분리수거', 'sage'], ['', '', 'navy'], ['물류', '운송품', 'ivory'], ['정지', '비상', 'peach'],
    ['운영시간', '09:00–18:00', 'ivory'], ['분체', '01', 'teal'], ['지하 ↓', '자동이송', 'mint'], ['➜', '', 'butter'],
  ].map(([top, bottom, color], i) => {
    let content = `<text x="32" y="29" font-size="${top.length > 3 ? 12 : 21}" text-anchor="middle" fill="${i === 4 || i >= 8 ? '#53636b' : '#fffaf0'}">${top}</text>
      <text x="32" y="49" font-size="${bottom.length > 5 ? 9 : 12}" text-anchor="middle" fill="${i === 4 || i >= 8 ? '#53636b' : '#fffaf0'}">${bottom}</text>`;
    if (i === 9) content = '<rect x="6" y="6" width="52" height="52" fill="#a9d9d0"/><path d="M12 40h10V26h9V17h11v17h10M12 49h40" fill="none" stroke="#476882" stroke-width="4"/><circle cx="47" cy="17" r="5" fill="#f0dea0"/>';
    if (i === 10) content += '<path d="M9 55v6m3-6v6m4-6v6m2-6v6m5-6v6m3-6v6m4-6v6m5-6v6m2-6v6m5-6v6m4-6v6m5-6v6" stroke="#53636b" stroke-width="1"/>';
    return `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})"><rect width="64" height="64" fill="${hex(PALETTE[color])}"/><rect x="2" y="2" width="60" height="60" rx="3" fill="none" stroke="#f8f4e8" stroke-width="2"/>${content}</g>`;
  }).join('');
  const info = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><g font-family="WenQuanYi Zen Hei">${cells}</g></svg>`, 256, 256);
  return [
    await woodTexture('oak', { size: 128, marks: false }),
    await tileTexture(PALETTE.cream, { size: 128, count: 4, grout: PALETTE.sand }),
    await brickTexture(PALETTE.peach, { size: 128, rows: 8, mortar: PALETTE.cream }),
    names, info,
  ];
}

function atlas(mat, x, y, z, w, h, facing, col, row, cols, rows) {
  const part = decal(mat, x, y, z, w, h, facing);
  const u0 = col / cols, u1 = (col + 1) / cols, v0 = row / rows, v1 = (row + 1) / rows;
  part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return part;
}
function label(tile, x, y, z, w, h, facing = '+z') {
  return atlas(M.info, x, y, z, w, h, facing, tile % 4, Math.floor(tile / 4), 4, 4);
}

// A rectangular beam between arbitrary points, with square ends and no extra
// tessellation. Useful for the original lift's slender diagonal cables.
function beam(mat, a, b, thickness) {
  const d = b.map((v, i) => v - a[i]), length = Math.hypot(...d), y = d.map((v) => v / length);
  const ref = Math.abs(y[2]) < .9 ? [0, 0, 1] : [1, 0, 0];
  const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const raw = cross(y, ref), r = Math.hypot(...raw), x = raw.map((v) => v / r), z = cross(x, y);
  const part = box(mat, 0, 0, 0, thickness, length, thickness), mid = a.map((v, i) => (v + b[i]) / 2);
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = mid[k] + x[k] * p[0] + y[k] * p[1] + z[k] * p[2];
      part.normals[i + k] = x[k] * n[0] + y[k] * n[1] + z[k] * n[2];
    }
  }
  bounds(part);
  return part;
}
function bounds(part) {
  part.box = { min: [0, 1, 2].map((k) => Math.min(...part.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map((k) => Math.max(...part.positions.filter((_, i) => i % 3 === k))) };
}
function quad(mat, pts) {
  const a = pts[1].map((v, k) => v - pts[0][k]), b = pts[2].map((v, k) => v - pts[0][k]);
  const n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], l = Math.hypot(...n);
  const p = { material: mat, positions: pts.flat(), normals: Array.from({ length: 4 }, () => n.map((v) => v / l)).flat(), uvs: [0, 0, 1, 0, 1, 1, 0, 1], indices: [0, 1, 2, 0, 2, 3] };
  bounds(p); allParts().push(p); return p;
}

function roofStrip(C, arch) {
  if (!arch) {
    box(M.roof, C, 3.195, -1.341, 7.38, .15, 2.208);
    box(M.glass, C, 3.495, -1.341, 3.24, .45, 1.656);
    box(M.ivory, C, 3.78, -1.341, 3.6, .12, 1.8768);
    // Narrow mullions on the original clerestory, offset from its clean glass.
    for (const x of [-1.5, -.75, 0, .75, 1.5]) box(M.ivory, C + x, 3.49, -.501, .035, .42, .022);
    for (const dx of [-2.95, -2.35, 2.35, 2.95]) box(M.accent, C + dx, 3.273, -1.341, .018, .006, 2.18);
    return;
  }
  // The original is a twelve-facet shallow barrel strip, never a gable.
  for (let i = 0; i < 12; i++) {
    const t0 = Math.PI * i / 12, t1 = Math.PI * (i + 1) / 12;
    const x0 = C + 3.6 * Math.cos(t0), x1 = C + 3.6 * Math.cos(t1);
    const y0 = 3 + .75 * Math.sin(t0), y1 = 3 + .75 * Math.sin(t1), z0 = -2.445, z1 = -.237, t = .045;
    const p = [x0, y0, z0], q = [x0, y0, z1], r = [x1, y1, z1], s = [x1, y1, z0];
    quad(M.roof, [p, s, r, q]);
    quad(M.roof, [[x1, y1 - t, z0], [x0, y0 - t, z0], [x0, y0 - t, z1], [x1, y1 - t, z1]]);
    quad(M.accent, [q, r, [x1, y1 - t, z1], [x0, y0 - t, z1]]);
    quad(M.roof, [p, [x0, y0 - t, z0], [x1, y1 - t, z0], s]);
  }
}

function shell(C, arch) {
  box(M.floor, C, .06, -.145, 7.2, .12, 4.6, { uv: 2 });
  // Three walls, no front wall and no roof over the exposed equipment.
  box(M.brick, C, .27, -2.355, 7.2, .30, .18, { uv: 1.4 });
  box(M.wall, C, 1.77, -2.355, 7.2, 2.70, .18);
  box(M.inside, C, 1.77, -2.259, 6.84, 2.70, .012);
  for (const side of [-1, 1]) {
    const x = C + side * 3.51;
    box(M.brick, x, .27, -.145, .18, .30, 4.6, { uv: 1.4 });
    box(M.wall, x, 1.77, -.145, .18, 2.70, 4.6);
    box(M.inside, C + side * 3.414, 1.77, -.055, .012, 2.70, 4.42);
    // Cut wall ends retain the original 18 cm thickness.
    box(M.ivory, x, 1.62, 2.151, .18, 3, .008);
  }
  roofStrip(C, arch);
  for (const dx of [-1.75, 1.75]) {
    box(M.steel, C + dx, 3.083, -1.25, .76, .074, .24);
    box(M.lamp, C + dx, 3.041, -1.25, .66, .016, .18);
  }
  // A gutter and one downpipe attach to the rear wall, inside catalog bounds.
  box(M.accent, C, 3.035, -2.502, 6.95, .10, .114);
  cylinder(M.steel, C - 3.30, 1.54, -2.535, .034, 2.94, { seg: 8, res: 4 });
  for (const y of [.35, 1.55, 2.8]) box(M.ivory, C - 3.30, y, -2.515, .105, .045, .12);
  box(M.steel, C - 3.30, .087, -2.51, .068, .07, .16);
  // A compact vent sits on the back strip rather than making a new rooftop.
  const vy = arch ? 3.48 : 3.27;
  cylinder(M.steel, C + 2.72, vy + .11, -1.35, .115, .24, { seg: 10, res: 4 });
  cylinder(M.ivory, C + 2.72, vy + .24, -1.35, .17, .045, { seg: 10, res: 4 });
}

function windows(C) {
  for (const dx of [-1.656, 0, 1.656]) {
    const x = C + dx;
    // Original opaque mint glazing, no texture and no alpha conversion.
    box(M.glass, x, 2.015, -2.562, .70, .60, .024);
    for (const s of [-1, 1]) {
      box(M.ivory, x + s * .3825, 2.015, -2.506, .065, .73, .093);
      box(M.ivory, x, 2.015 + s * .3325, -2.506, .70, .065, .093);
    }
    box(M.ivory, x, 2.015, -2.592, .035, .60, .024);
    box(M.ivory, x, 1.9675, -2.592, .70, .035, .024);
    box(M.ivory, x, 1.645, -2.575, .92, .07, .19);
    // The inward face has its own sill and reveal; details are visible through
    // the open room, while the exterior pane stays perfectly flat and clean.
    box(M.glass, x, 2.015, -2.242, .70, .60, .016);
    for (const s of [-1, 1]) box(M.ivory, x + s * .3825, 2.015, -2.214, .065, .73, .085);
    box(M.ivory, x, 2.35, -2.214, .83, .06, .085);
    box(M.ivory, x, 1.645, -2.158, .92, .07, .22);
    box(M.ivory, x, 2.01, -2.216, .032, .60, .036);
    for (const s of [-1, 1]) box(M.peach, x + s * .295, 2.015, -2.195, .07, .55, .028);
  }
}

function portal(row, C, id) {
  const x = row.entrance.x;
  // The trigger is 75 mm outside the catalog. The door faces it from the
  // footprint edge, and its threshold uses the original 1.5 x .55 step.
  box(M.brick, x, .0225, 2.395, 1.5, .045, .55, { uv: 1.4 });
  box(M.ivory, x, .0525, 2.47, 1.20, .015, .38);
  for (const s of [-1, 1]) box(M.ivory, x + s * .465, .8725, 2.605, .08, 1.655, .12);
  box(M.ivory, x, 1.66, 2.605, .85, .08, .12);
  box(M.accent, x, .795, 2.625, .85, 1.50, .05);
  box(M.glass, x, 1.075, 2.654, .64, .62, .008);
  for (const dx of [-.23, 0, .23]) box(M.ivory, x + dx, .38, 2.655, .022, .46, .014);
  box(M.steel, x + .285, .73, 2.663, .032, .27, .012);
  label(5, x, 1.095, 2.662, .24, .19);
  box(M.roof, x, 1.75, 2.39, 1.35, .10, .54);
  for (const dx of [-.52, -.26, 0, .26, .52]) box(M.ivory, x + dx, 1.803, 2.39, .10, .006, .51);
  box(M.accent, x, 1.716, 2.39, 1.30, .032, .52);
  box(M.lamp, x, 1.69, 2.44, .58, .020, .12);
  // Number plate on the canopy fascia is attached rather than floating in
  // the omitted front facade.
  label(id - 415, x, 1.75, 2.664, .28, .082);
  beam(M.ivory, [x - .465, 1.43, 2.605], [x - .56, 1.70, 2.34], .035);
  beam(M.ivory, [x + .465, 1.43, 2.605], [x + .56, 1.70, 2.34], .035);
}

function sign(C, id, arch) {
  const y = arch ? 3.125 : 3.485, z = arch ? -.192 : -.482;
  if (arch) for (const dx of [-1.35, 1.35]) box(M.steel, C + dx, 3.49, -.21, .032, .38, .042);
  box(M.accent, C, y, z, 3.28, .43, .07);
  atlas(M.sign, C, y, z + .039, 3.20, .40, '+z', 0, id - 415, 1, 4);
}

function aircon(C) {
  const x = C + 2.73, y = 1.29;
  roundedBox(M.ivory, x, y, -2.552, .65, .43, .19, .025, littleRound);
  cylinder(M.dark, x - .13, y, -2.652, .148, .008, { seg: 12, axis: 'z', res: 2 });
  cylinder(M.steel, x - .13, y, -2.658, .132, .006, { seg: 12, axis: 'z', res: 2 });
  cylinder(M.ivory, x - .13, y, -2.663, .034, .008, { seg: 8, axis: 'z', res: 2 });
  for (const dx of [-.084, 0, .084]) box(M.ivory, x - .13 + dx, y, -2.664, .012, .246, .007);
  for (const dy of [-.11, -.055, 0, .055, .11]) box(M.steel, x + .19, y + dy, -2.653, .14, .012, .012);
  for (const dx of [-.23, .23]) {
    box(M.accent, x + dx, 1.052, -2.515, .045, .05, .23);
    box(M.accent, x + dx, 1.115, -2.455, .045, .16, .055);
  }
  cylinder(M.ivory, x + .37, .89, -2.508, .023, .78, { seg: 6, res: 2 });
}

function rearNumber(C, id) {
  box(M.accent, C - 2.73, 2.26, -2.473, .37, .38, .06);
  label(id - 415, C - 2.73, 2.26, -2.508, .32, .33, '-z');
}

function pot(x, z, small = false, bottom = .12) {
  const k = small ? .65 : 1, r = .15 * k;
  cylinder(M.peach, x, bottom + .12 * k, z, r, .24 * k, { seg: 8, res: 2 });
  cylinder(M.ivory, x, bottom + .225 * k, z, r + .012, .045 * k, { seg: 8, res: 2 });
  cylinder(M.soil, x, bottom + .25 * k, z, r * .87, .012, { seg: 8, res: 2 });
  cylinder(M.green, x, bottom + .39 * k, z, .016 * k, .29 * k, { seg: 6, res: 2 });
  for (const [dx, dy, dz] of [[-.055, .43, 0], [.06, .49, .018], [0, .57, -.015]]) {
    cylinder(M.green, x + dx * k, bottom + dy * k, z + dz * k, .105 * k, .12 * k, { seg: 7, res: 2 });
  }
}

function bench(x, z) {
  for (const dz of [-.10, 0, .10]) box(M.wood, x, .49, z + dz, 1.14, .055, .082, { uv: 1 });
  for (const dy of [.66, .79]) box(M.wood, x, dy, z - .17, 1.14, .09, .038, { uv: 1 });
  for (const dx of [-.43, .43]) {
    box(M.accent, x + dx, .30, z, .055, .36, .29);
    box(M.accent, x + dx, .62, z - .18, .045, .35, .045);
    box(M.dark, x + dx, .137, z, .14, .034, .32);
  }
}

function streets(C, id) {
  const bx = id === 415 ? C + .35 : id === 416 ? C - .15 : C + 1.7;
  bench(bx, 1.81);
  const x = C + 2.72, z = 1.86;
  roundedBox(M.accent, x, .40, z, .32, .56, .31, .025, littleRound);
  box(M.ivory, x, .687, z, .35, .045, .34);
  box(M.dark, x, .62, z + .162, .18, .055, .013);
  label(8, x, .41, z + .162, .23, .23);
  pot(C - 1.48, 1.84);
  pot(C + 3.20, 1.84, true);
  // A noticeboard fixes to the right cut wall, beside the open entrance.
  box(M.accent, C + 3.414, 1.40, 1.41, .036, .66, .48);
  label(12, C + 3.389, 1.40, 1.41, .42, .56, '-x');
  label(15, C, .124, .87, .46, .32, 'up');
  // Paint on the existing cut slab; no surrounding pavement or apron.
  for (const dx of [-2.75, -1.65, -.55, .55, 1.65, 2.75]) box(M.butter, C + dx, .122, 2.06, .52, .004, .025);
}

function dispatchClock(C) {
  const x = C + .828, y = 2.67, z = -2.195;
  cylinder(M.accent, x, y, z, .225, .105, { seg: 16, axis: 'z', res: 3 });
  cylinder(M.ivory, x, y, z + .057, .193, .018, { seg: 16, axis: 'z', res: 3 });
  for (const [dx, dy, w, h] of [[0, .155, .018, .038], [0, -.155, .018, .038], [-.155, 0, .038, .018], [.155, 0, .038, .018]]) {
    box(M.accent, x + dx, y + dy, z + .072, w, h, .008);
  }
  beam(M.dark, [x, y, z + .078], [x - .10, y + .055, z + .078], .017);
  beam(M.dark, [x, y, z + .083], [x + .035, y + .128, z + .083], .012);
}

function office(C) {
  const x = C + 2.55, z = -1.75;
  box(M.wood, x, .90, z, 1.12, .07, .52, { uv: 1 });
  for (const dx of [-.46, .46]) for (const dz of [-.19, .19]) box(M.steel, x + dx, .50, z + dz, .045, .76, .045);
  box(M.steel, x, .953, z - .07, .30, .035, .17);
  box(M.steel, x, 1.065, z - .13, .045, .21, .04);
  box(M.dark, x, 1.22, z - .13, .46, .32, .055);
  label(9, x, 1.22, z - .098, .405, .265);
  box(M.ivory, x, .946, z + .13, .32, .024, .11);
  box(M.accent, x, .49, z + .70, .43, .07, .40);
  box(M.accent, x, .75, z + .88, .43, .38, .055);
  for (const dx of [-.16, .16]) for (const dz of [-.14, .14]) box(M.steel, x + dx, .29, z + .70 + dz, .035, .34, .035);
  pot(C + 1.656, -2.11, true, 1.68);
  box(M.ivory, C + 2.72, 2.18, -2.239, .62, .69, .018);
  label(4, C + 2.72, 2.18, -2.225, .53, .60);
}

function ring(mat, x, y, z, outer, inner, h, seg = 16) {
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2;
    const at = (r, t, dy) => [x + r * Math.cos(t), y + dy, z + r * Math.sin(t)];
    quad(mat, [at(outer, a, -h / 2), at(outer, a, h / 2), at(outer, b, h / 2), at(outer, b, -h / 2)]);
    quad(mat, [at(inner, b, -h / 2), at(inner, b, h / 2), at(inner, a, h / 2), at(inner, a, -h / 2)]);
    quad(mat, [at(inner, a, h / 2), at(inner, b, h / 2), at(outer, b, h / 2), at(outer, a, h / 2)]);
    quad(mat, [at(outer, a, -h / 2), at(outer, b, -h / 2), at(inner, b, -h / 2), at(inner, a, -h / 2)]);
  }
}
function cone(mat, x, y, z, r, h, seg = 16) {
  for (let i = 0; i < seg; i++) {
    const a = i / seg * Math.PI * 2, b = (i + 1) / seg * Math.PI * 2;
    const p = [x + r * Math.cos(a), y, z + r * Math.sin(a)], q = [x + r * Math.cos(b), y, z + r * Math.sin(b)];
    // One triangle stored as a quad with a repeated apex is legal triangle
    // geometry and keeps the same helper as the faceted roof strip.
    quad(mat, [q, p, [x, y + h, z], [x, y + h, z]]);
  }
}

function bulk(C) {
  const silos = [
    { x: C - 2.6784, z: .0275, r: .6975, top: 3.596, base: .8215 },
    { x: C + 2.4552, z: .384, r: 1.023, top: 2.511, base: 1.147 },
    { x: C + 3.7727, z: .849, r: .465, top: 1.736, base: .589 },
  ];
  silos.forEach((s, i) => {
    cylinder(M.brick, s.x, .093, s.z, s.base, .186, { seg: 16, res: 5 });
    cylinder(M.ivory, s.x, (.186 + s.top) / 2, s.z, s.r, s.top - .186, { seg: 16, res: 5 });
    if (i === 0) cone(M.roof, s.x, s.top, s.z, s.r, .651);
    else cylinder(M.roof, s.x, s.top + .05425, s.z, s.r * .92, .1085, { seg: 16, res: 5 });
    for (const y of [.6975, 1.705, 2.7125].filter((y) => y < s.top - .15)) ring(M.roof, s.x, y, s.z, s.r + .0279, s.r - .005, .062);
    // A shallow, attached enamel identification plate sits tangent to the
    // original round shell; it does not replace its cylinder silhouette.
    box(M.accent, s.x, Math.min(1.23, s.top - .35), s.z + s.r + .010, .34, .30, .030);
    label(i === 0 ? 13 : i === 1 ? 6 : 7, s.x, Math.min(1.23, s.top - .35), s.z + s.r + .029, .30, .26);
  });
  for (const x of [C - 3.3759, C - 1.9809]) box(M.roof, x, .73625, .0275, .124, 1.1625, .124);
  const ladderX = C - 2.6784;
  for (const dx of [-.18, .18]) cylinder(M.steel, ladderX + dx, 1.70, .79, .018, 3.028, { seg: 6, res: 4 });
  for (let i = 0; i < 9; i++) box(M.steel, ladderX, .32 + i * .34, .79, .38, .026, .030);
  for (const y of [.6975, 1.705, 2.7125]) for (const dx of [-.18, .18]) box(M.steel, ladderX + dx, y, .747, .028, .045, .12);
  // A discharge manifold, valves and gauge make the original tanks usable.
  cylinder(M.steel, C + .70, .34, .45, .055, 1.06, { axis: 'x', seg: 8, res: 4 });
  cylinder(M.steel, C + 1.20, .62, .45, .055, .56, { seg: 8, res: 4 });
  cylinder(M.steel, C + 1.42, .84, .45, .055, .44, { axis: 'x', seg: 8, res: 4 });
  box(M.steel, C + .28, .23, .45, .055, .22, .055);
  cylinder(M.accent, C + .35, .34, .56, .105, .045, { axis: 'z', seg: 10, res: 4 });
  box(M.ivory, C + .35, .34, .591, .15, .024, .014);
  cylinder(M.ivory, C + 1.20, .95, .49, .105, .05, { axis: 'z', seg: 10, res: 4 });
  box(M.dark, C + 1.20, .975, .520, .045, .012, .012);
  for (const dx of [-.22, .22]) {
    cylinder(M.butter, C + .95 + dx, .39, 1.65, .055, .54, { seg: 8, res: 4 });
    cylinder(M.dark, C + .95 + dx, .46, 1.65, .056, .07, { seg: 8, res: 4 });
  }
}

function parcel(x, bottom, z, w, h, d, mat = M.butter) {
  box(mat, x, bottom + h / 2, z, w, h, d);
  box(M.ivory, x, bottom + h + .003, z, .035, .006, d - .012);
  box(M.ivory, x, bottom + h / 2, z + d / 2 + .004, .035, h - .012, .008);
  label(10, x + w * .20, bottom + h * .53, z + d / 2 + .010, Math.min(.19, w * .34), Math.min(.17, h * .43));
}

function deck(x, z, piggyback) {
  box(M.ivory, x, .6355, z, 3.410, .341, 1.86);
  for (const dx of [-1.395, 1.395]) box(M.roof, x + dx, .2325, z, .2325, .465, 1.395);
  for (const dz of [-.8525, .8525]) {
    cylinder(M.roof, x, 1.705, z + dz, .05425, 2.79, { seg: 12, axis: 'x', res: 4 });
    for (const dx of [-1.23, 1.23]) box(M.steel, x + dx, 1.235, z + dz, .060, .90, .060);
  }
  box(M.accent, x, .646, z + .940, 2.91, .17, .020);
  label(piggyback ? 6 : 7, x, .646, z + .953, .30, .14);
  for (const dx of [-1.29, -1.06, 1.06, 1.29]) box(M.butter, x + dx, .646, z + .955, .075, .15, .008);
  for (let i = -3; i <= 3; i++) box(M.steel, x + i * .43, .814, z, .032, .016, 1.70);
  if (piggyback) {
    for (const dz of [-.57, .57]) {
      box(M.steel, x, .158, z + dz, 3.22, .076, .07);
      for (const dx of [-1.05, 1.05]) cylinder(M.dark, x + dx, .29, z + dz, .15, .10, { axis: 'z', seg: 10, res: 4 });
    }
    for (let i = -3; i <= 3; i++) box(M.wood, x + i * .44, .13, z, .12, .024, 1.38, { uv: .5 });
    parcel(x + .15, .822, z, .61, .32, .65, M.peach);
  } else {
    parcel(x - .61, .822, z, .55, .36, .61);
    parcel(x + .15, .822, z, .63, .32, .64, M.peach);
  }
}

function swap(C) {
  const x = C - 2.6784, z = .0275;
  for (const dx of [-1.1625, 1.1625]) box(M.accent, x + dx, 1.395, z, .1085, 2.79, .93);
  for (let j = 0; j < 3; j++) {
    const y = .2325 + j * .93;
    box(M.ivory, x, y + .05425, z, 2.325, .1085, .93);
    for (let k = -1; k <= 1; k++) {
      const px = x + k * .651;
      box(M.wood, px, y + .11625, z, .46, .0155, .56, { uv: .4 });
      parcel(px, y + .124, z, .5425, .527, .651, (j + k) % 2 ? M.butter : M.peach);
    }
    label(j % 2 ? 7 : 6, x + 1.164, y + .060, z + .474, .16, .072);
  }
  deck(C + 2.4552, .384, false);
}

function underground(C) {
  const x = C - 2.6784, z = .0275;
  for (const dx of [-1.0075, 1.0075]) for (const dz of [-.775, .775]) {
    box(M.roof, x + dx, 1.86, z + dz, .1395, 3.72, .1395);
    box(M.steel, x + dx, .145, z + dz, .24, .05, .24);
  }
  box(M.ivory, x, 3.813, z, 2.2475, .186, 1.7825);
  box(M.accent, x, 3.759, z + .896, 1.89, .10, .016);
  label(14, x, 3.813, z + .904, .76, .15);
  for (const dz of [-.775, .775]) beam(M.ivory, [x - 1.0075, .31, z + dz], [x + 1.0075, 3.4875, z + dz], .0775);
  cylinder(M.roof, C - 3.4534, 1.7825, -.5925, .093, 3.565, { seg: 12, res: 4 });
  box(M.ivory, x, .7595, z, 1.705, .279, 1.395);
  for (const dz of [-.47, .47]) {
    beam(M.steel, [x - .6, .18, z + dz], [x + .6, .62, z + dz], .065);
    beam(M.steel, [x + .6, .18, z + dz], [x - .6, .62, z + dz], .065);
  }
  box(M.accent, x, .77, z + .710, 1.52, .15, .025);
  parcel(x - .29, .899, z, .48, .38, .58, M.peach);
  parcel(x + .31, .899, z - .02, .45, .29, .50);
  // A wall-mounted controller and an interior conveyor stay clear of the lift.
  box(M.accent, C - .88, 1.0, -2.16, .49, .65, .18);
  label(9, C - .88, 1.10, -2.064, .36, .28);
  label(11, C - .88, .84, -2.064, .20, .15);
  box(M.dark, x + 1.0075, 2.45, z + .865, .15, .45, .08);
  for (const [dy, mat] of [[-.135, M.green], [0, M.butter], [.135, M.peach]]) {
    cylinder(mat, x + 1.0075, 2.45 + dy, z + .916, .043, .028, { seg: 8, axis: 'z', res: 2 });
  }
  for (const dz of [-.27, .27]) box(M.steel, C + .85, .54, -.65 + dz, 1.78, .10, .065);
  for (const dx of [-.72, .72]) for (const dz of [-.27, .27]) box(M.steel, C + .85 + dx, .32, -.65 + dz, .055, .40, .055);
  for (let i = -4; i <= 4; i++) cylinder(M.ivory, C + .85 + i * .19, .60, -.65, .045, .52, { seg: 8, axis: 'z', res: 2 });
  parcel(C + .79, .645, -.65, .51, .31, .42, M.peach);
}

function fitCatalog(row) {
  const parts = allParts(), solid = parts.filter((p) => !p.decal);
  const min = [0, 1, 2].map((k) => Math.min(...solid.map((p) => p.box.min[k]))), max = [0, 1, 2].map((k) => Math.max(...solid.map((p) => p.box.max[k])));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const centre = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      for (let k = 0; k < 3; k++) part.positions[i + k] = (part.positions[i + k] - centre[k]) * scale[k];
      const n = part.normals.slice(i, i + 3).map((v, k) => v / scale[k]), l = Math.hypot(...n);
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / l;
    }
    bounds(part);
  }
}

export async function makeFacility(row, id) {
  const look = LOOKS[id], C = row.entrance.x + 2.448, arch = id === 416 || id === 418;
  const materials = [
    { name: 'Smooth cream render', color: rgb('cream') },
    { name: 'Lighter interior paint', color: rgb('ivory') },
    { name: 'Ivory joinery and tank enamel', color: rgb('ivory') },
    { name: 'Clear teal roof and original steelwork', color: rgb('teal') },
    { name: 'Facility accent - ' + look.accent, color: rgb(look.accent) },
    { name: 'Rubber and control housings', color: rgb('charcoal') },
    { name: 'Original clean opaque mint glazing', color: [.347, .624, .558, 1] },
    { name: 'Matte galvanized fittings', color: rgb('steel') },
    { name: 'Oak bench, desk and pallets', texture: 0 },
    { name: 'Interior tile floor', texture: 1 },
    { name: 'Peach brick plinth', texture: 2 },
    { name: 'Shared Korean facility signboards', texture: 3 },
    { name: 'Shared notices and freight labels', texture: 4 },
    { name: 'Butter freight cartons and safety paint', color: rgb('butter') },
    { name: 'Facility pastel - ' + look.detail, color: rgb(look.detail) },
    { name: 'Plant leaves', color: rgb('sage') },
    { name: 'Planting soil', color: rgb('clay') },
    { name: 'Warm light diffusers', color: rgb('white') },
  ];
  shell(C, arch);
  windows(C);
  portal(row, C, id);
  sign(C, id, arch);
  aircon(C);
  rearNumber(C, id);
  office(C);
  streets(C, id);
  if (id === 415) bulk(C);
  if (id === 416) swap(C);
  if (id === 417) {
    deck(C - 2.6784, .0275, true);
    dispatchClock(C);
  }
  if (id === 418) underground(C);
  fitCatalog(row);
  return { materials, textures: await textures(), bake: { strength: .15 } };
}
