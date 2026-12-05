import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing } from '../../style.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const darkSlate = [.115, .17, .19, 1];
const glassTint = [.347, .624, .558, 1];

function face(material, points) {
  if (points.length < 3) return;
  const u = points[1].map((v, i) => v - points[0][i]);
  const v = points[2].map((n, i) => n - points[0][i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n) || 1; n = n.map(v => v / len);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function raisedDecal(mat, x, y, z, w, h, facing = '+z') { return decal(mat, x, y, z, w, h, facing); }

function materialsFor(variant) {
  const materials = [], M = {};
  const add = (key, color, extra = {}) => M[key] = materials.push({ name: `bld366-${variant}-${key}`, color, ...extra }) - 1;
  add('wall', variant === 'B' ? [.96, .885, .70, 1] : [.94, .86, .68, 1]);
  add('inner', [.975, .93, .81, 1]); add('floor', [.66, .59, .46, 1]);
  add('trim', [.93, .85, .68, 1]); add('roof', darkSlate);
  add('canopy', [.27, .37, .15, 1]); add('canopyEdge', [.21, .30, .105, 1]);
  add('glass', glassTint); add('panel', variant === 'B' ? [.25, .52, .49, 1] : [.30, .58, .53, 1]);
  add('door', variant === 'B' ? [.055, .19, .29, 1] : [.065, .26, .18, 1]);
  add('accent', variant === 'B' ? [.08, .28, .34, 1] : [.14, .30, .22, 1]);
  add('steel', rgb(P.steel, .55)); add('dark', rgb(P.charcoal, .45));
  add('brass', [.66, .44, .15, 1]); add('wood', rgb(P.oak || [214, 184, 144], .9));
  add('pot', rgb(P.clay, .82)); add('leaf', [.20, .39, .18, 1]); add('leaf2', [.32, .50, .22, 1]);
  add('mint', [.67, .84, .74, 1]); add('light', rgb(P.butter));
  add('sign', [1, 1, 1, 1], { texture: 0 });
  add('info', [1, 1, 1, 1], { texture: 1 });
  add('labels', [1, 1, 1, 1], { texture: 2 });
  return { materials, M };
}

async function art(kind, B) {
  if (kind === 'shelter') {
    const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="112"><rect width="512" height="112" rx="12" fill="#174d43"/><rect x="6" y="6" width="500" height="100" rx="10" fill="none" stroke="#e6cf91" stroke-width="5"/><text x="256" y="72" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="39" fill="#fff4cf">간선급행버스 정류장</text></svg>`, 512, 112);
    const timetable = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="192"><rect width="256" height="192" fill="#fff9e9"/><rect width="256" height="36" fill="#267466"/><text x="128" y="26" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff">BRT · 운행 안내</text>${[['급행 1','3분'],['급행 2','5분'],['급행 7','7분'],['심야','15분']].map((r,i)=>`<text x="16" y="${66+i*29}" font-family="WenQuanYi Zen Hei" font-size="18" fill="#514a3d">${r[0]}</text><text x="240" y="${66+i*29}" text-anchor="end" font-family="WenQuanYi Zen Hei" font-size="18" fill="#176957">${r[1]}</text>`).join('')}</svg>`, 256, 192);
    const labels = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="96"><rect width="256" height="96" fill="#fff8e8"/><text x="128" y="63" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="48" fill="#164d43">승강장</text></svg>', 256, 96);
    return [sign, timetable, labels];
  }
  const title = B ? '공항버스 · 승강장 2' : '공항버스 터미널';
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="112"><rect width="512" height="112" rx="10" fill="${B ? '#174655' : '#245c42'}"/><rect x="5" y="5" width="502" height="102" rx="8" fill="none" stroke="#e9d5a0" stroke-width="5"/><text x="256" y="69" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="40" font-weight="bold" fill="#fff6dd">${title}</text></svg>`, 512, 112);
  const timetable = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="192"><rect width="320" height="192" fill="#fff9e9"/><rect width="320" height="38" fill="${B ? '#247080' : '#47754e'}"/><text x="160" y="27" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff">${B ? '공항행 · 출발 안내' : '공항버스 출발 안내'}</text>${[['인천공항','10분'],['김포공항','15분'],['국제선','25분'],['국내선','30분']].map((r,i)=>`<text x="18" y="${68+i*29}" font-family="WenQuanYi Zen Hei" font-size="18" fill="#514a3d">${r[0]}</text><text x="300" y="${68+i*29}" text-anchor="end" font-family="WenQuanYi Zen Hei" font-size="18" fill="#27634e">${r[1]}</text>`).join('')}</svg>`, 320, 192);
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="96"><rect width="256" height="96" fill="#fff8e8"/><text x="128" y="62" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="43" fill="#205346">${B ? '2번 승강장' : '출입구'}</text></svg>`, 256, 96);
  return [sign, timetable, labels];
}

function plant(M, x, z, s = 1) {
  cylinder(M.pot, x, .13 * s, z, .14 * s, .26 * s, { seg: 8, res: 8 });
  cylinder(M.trim, x, .265 * s, z, .15 * s, .035 * s, { seg: 8, res: 8 });
  box(M.wood, x, .39 * s, z, .025, .25 * s, .025);
  for (let i = 0; i < 4; i++) roundedBox(i % 2 ? M.leaf2 : M.leaf,
    x + Math.cos(i * 2.4) * .075 * s, (.42 + i % 2 * .10) * s, z + Math.sin(i * 2.4) * .06 * s,
    .20 * s, .15 * s, .12 * s, .025 * s, { seg: 1, res: 5 });
}

function bench(M, x, z, w = 1.25) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * w * .36, .21, z, .055, .42, .30);
    box(M.dark, x + s * w * .36, .56, z - .12, .04, .40, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .43, z - .1 + i * .10, w, .055, .08);
  box(M.wood, x, .61, z - .12, w, .075, .035);
}

function signAt(M, x, y, z, w, h) {
  box(M.accent, x, y, z - .012, w + .08, h + .08, .04);
  raisedDecal(M.sign, x, y, z + .011, w, h);
}

function shelterRoof(M, row) {
  const W = row.w, D = row.d, H = row.h, x = W / 2, z = D / 2;
  const backY = H, frontY = H - .25, t = .11;
  face(M.roof, [[-x, frontY, z], [x, frontY, z], [x, backY, -z], [-x, backY, -z]]);
  face(M.roof, [[-x, frontY - t, z], [x, frontY - t, z], [x, backY - t, -z], [-x, backY - t, -z]]);
  for (const xx of [-1, 1]) face(M.roof, [[xx * x, frontY - t, z], [xx * x, backY - t, -z], [xx * x, backY, -z], [xx * x, frontY, z]]);
  box(M.roof, 0, frontY - t / 2, z - .035, W, t, .07);
  box(M.roof, 0, backY - t / 2, -z + .035, W, t, .07);
  box(M.roof, -x + .04, (frontY + backY - t) / 2, 0, .08, backY - frontY, D);
  box(M.roof, x - .04, (frontY + backY - t) / 2, 0, .08, backY - frontY, D);
  return { frontY };
}

function shelter(M, row) {
  const { w: W, d: D, h: H, entrance } = row, hx = W / 2, hz = D / 2;
  const postX = hx - .14, frontZ = hz - .12, backZ = -hz + .12;
  const floor = box(M.floor, 0, .055, 0, W - .12, .11, D - .12);
  const { frontY } = shelterRoof(M, row);
  // Four slim corner posts, with an entirely open front and open sides.
  for (const x of [-postX, postX]) for (const z of [backZ, frontZ]) {
    box(M.trim, x, H / 2 - .025, z, .075, H - .20, .075);
    box(M.brass, x, .075, z, .15, .07, .15);
    box(M.trim, x, H - .20, z, .15, .075, .15);
  }
  // The original broad, green rear windscreen remains the only large wall surface.
  box(M.panel, 0, 1.58, -hz + .16, W * .70, 1.48, .055);
  box(M.steel, 0, .83, -hz + .116, W * .70 + .08, .055, .07);
  box(M.steel, 0, 2.34, -hz + .116, W * .70 + .08, .055, .07);
  for (const x of [-W * .35, W * .35]) box(M.steel, x, 1.58, -hz + .116, .055, 1.5, .07);
  // A deep timber bench is split into two bays, leaving a clear approach to the entrance.
  for (const x of [-.82, .82]) {
    for (const s of [-1, 1]) box(M.dark, x + s * .48, .28, -hz + .67, .06, .48, .34);
    for (let i = 0; i < 3; i++) box(M.wood, x, .53, -hz + .59 + i * .10, .91, .065, .085);
    box(M.wood, x, .78, -hz + .55, .91, .055, .055);
  }
  // The catalog interaction point is an open passage, with a shallow threshold and call button.
  box(M.floor, entrance.x, .12, entrance.z - .16, 1.35, .08, .40);
  box(M.accent, -hx + .34, 1.14, hz - .26, .26, .38, .08);
  box(M.light, -hx + .34, 1.19, hz - .211, .19, .10, .015);
  box(M.steel, -hx + .34, .88, hz - .207, .11, .06, .018);
  // Timetable case attaches to the inside of the rear panel, above the bench.
  const infoZ = -hz + .23;
  box(M.trim, hx - .52, 1.68, infoZ, .77, .94, .08);
  raisedDecal(M.info, hx - .52, 1.68, infoZ + .048, .68, .84, '+z');
  // Fascia sign hangs from the open front edge and faces the approaching passenger.
  const sy = frontY - .32, sz = hz - .055;
  box(M.accent, 0, sy, sz, Math.min(2.75, W * .66), .48, .08);
  raisedDecal(M.sign, 0, sy, sz + .046, Math.min(2.62, W * .63), .34);
  for (const x of [-1.03, 1.03]) {
    box(M.steel, x, frontY - .17, hz - .26, .035, .28, .035);
    box(M.light, x, frontY - .33, hz - .24, .19, .035, .12);
  }
  // A small marker, route disc, and numbered stop plate are fixed to the left post.
  box(M.trim, -postX, 1.05, hz - .055, .18, .25, .065);
  raisedDecal(M.labels, -postX, 1.05, hz - .018, .14, .18);
  cylinder(M.accent, postX - .05, 2.00, hz - .02, .14, .035, { axis: 'z', seg: 12, res: 5 });
  cylinder(M.trim, postX - .05, 2.00, hz - .010, .105, .014, { axis: 'z', seg: 12, res: 5 });
  box(M.accent, postX - .05, 2.00, hz - .008, .028, .15, .012);
  bench(M, -hx + .80, hz - .48, .82);
  // Waste sorting bins stay at the right rear corner; pots sit outside the clear approach.
  for (let i = 0; i < 2; i++) {
    const x = hx - .48 - i * .29;
    box(i ? M.accent : M.panel, x, .27, -hz + .42, .22, .48, .24);
    box(M.dark, x, .52, -hz + .42, .24, .035, .26);
    box(M.trim, x, .32, -hz + .288, .12, .07, .012);
  }
  plant(M, hx - .36, hz - .42, .72);
  // Rear gutter and a compact drainpipe terminate at the base.
  box(M.steel, 0, H - .18, -hz + .07, W - .34, .08, .10);
  cylinder(M.steel, hx - .22, (H + .12) / 2, -hz + .055, .035, H - .24, { seg: 8, res: 5 });
  cylinder(M.steel, hx - .22, .12, -hz + .14, .035, .18, { axis: 'z', seg: 8, res: 5 });
}

function roofHeight(f, x, z) {
  const roofCx = f.roofCx, roofCz = f.roofCz;
  const zRise = 1 - Math.abs(z - roofCz) / (f.rd / 2);
  if (f.B) return f.eave + (f.h - f.eave) * Math.max(0, Math.min(1, zRise));
  const ridgeHalf = f.rw * .31;
  const xRise = (f.rw / 2 - Math.abs(x - roofCx)) / (f.rw / 2 - ridgeHalf);
  return f.eave + (f.h - f.eave) * Math.max(0, Math.min(1, zRise, xRise));
}

function terminalRoof(M, f) {
  const cx = f.roofCx, cz = f.roofCz;
  const { rw, rd, eave, h } = f, xl = cx - rw / 2, xr = cx + rw / 2;
  const zf = cz + rd / 2, zb = cz - rd / 2, t = .105;
  if (f.B) {
    const ridgeF = [cx, h, cz], ridgeB = [cx, h, cz];
    const topFront = [[xl, eave, zf], [xr, eave, zf], ridgeF];
    const topBack = [[xr, eave, zb], [xl, eave, zb], ridgeB];
    face(M.roof, [...topFront.slice(0, 2), [xr, h, cz], [xl, h, cz]]);
    face(M.roof, [[xr, eave, zb], [xl, eave, zb], [xl, h, cz], [xr, h, cz]]);
    face(M.roof, [[xl, eave - t, zf], [xr, eave - t, zf], [xr, h - t, cz], [xl, h - t, cz]]);
    face(M.roof, [[xr, eave - t, zb], [xl, eave - t, zb], [xl, h - t, cz], [xr, h - t, cz]]);
    // Triangular gable ends preserve the shallow roof form at both long ends.
    face(M.wall, [[xl + .02, eave + .015, zf - .02], [xl + .02, eave + .015, zb + .02], [xl + .02, h - .11, cz]]);
    face(M.wall, [[xr - .02, eave + .015, zb + .02], [xr - .02, eave + .015, zf - .02], [xr - .02, h - .11, cz]]);
    box(M.roof, 0, eave - .035, zf - .04, rw, .07, .08);
    box(M.roof, 0, eave - .035, zb + .04, rw, .07, .08);
  } else {
    const rh = rw * .31, rl = [cx - rh, h, cz], rr = [cx + rh, h, cz];
    face(M.roof, [[xl, eave, zf], [xr, eave, zf], rr, rl]);
    face(M.roof, [[xr, eave, zb], [xl, eave, zb], rl, rr]);
    face(M.roof, [[xl, eave, zb], [xl, eave, zf], rl]);
    face(M.roof, [[xr, eave, zf], [xr, eave, zb], rr]);
    face(M.roof, [[xl, eave - t, zf], [xr, eave - t, zf], [rr[0], h - t, cz], [rl[0], h - t, cz]]);
    face(M.roof, [[xr, eave - t, zb], [xl, eave - t, zb], [rl[0], h - t, cz], [rr[0], h - t, cz]]);
    face(M.roof, [[xl, eave - t, zb], [xl, eave - t, zf], [rl[0], h - t, cz]]);
    face(M.roof, [[xr, eave - t, zf], [xr, eave - t, zb], [rr[0], h - t, cz]]);
    box(M.roof, 0, eave - .035, zf - .04, rw, .07, .08);
    box(M.roof, 0, eave - .035, zb + .04, rw, .07, .08);
  }
}

function fillFront(M, f, openings) {
  const { left, right, front, eave, t } = f, z = front - t / 2;
  const levels = [f.floorTop, .67, 2.12, eave];
  for (let j = 0; j < levels.length - 1; j++) {
    const low = levels[j], high = levels[j + 1];
    const mid = (low + high) / 2;
    const gaps = openings.filter(o => mid > o.low && mid < o.high)
      .map(o => [o.x - o.w / 2, o.x + o.w / 2]).sort((a, b) => a[0] - b[0]);
    let at = left;
    for (const [a, b] of gaps) {
      if (a > at) box(M.wall, (at + a) / 2, mid, z, a - at, high - low, t);
      at = Math.max(at, b);
    }
    if (at < right) box(M.wall, (at + right) / 2, mid, z, right - at, high - low, t);
  }
}

function window(M, x, y, z, w, h, B) {
  const paneZ = z + .04;
  box(M.glass, x, y, paneZ, w - .12, h - .12, .026);
  for (const s of [-1, 1]) box(M.trim, x + s * (w / 2 - .035), y, z + .073, .07, h, .09);
  for (const s of [-1, 1]) box(M.trim, x, y + s * (h / 2 - .035), z + .073, w - .12, .07, .09);
  box(M.trim, x, y, z + .105, .035, h - .12, .024);
  box(M.trim, x, y - .08, z + .12, w + .10, .07, .20);
  // Shallow counters and seat backs make the front glazing read as a room.
  box(M.wood, x, y - h * .29, z - .12, w * .72, .045, .22);
  if (B) {
    box(M.accent, x - w * .2, y - .05, z - .085, .22, .32, .06);
    box(M.brass, x - w * .2, y + .14, z - .047, .14, .02, .012);
  } else {
    box(M.mint, x + w * .15, y - .05, z - .08, .22, .29, .06);
    box(M.brass, x + w * .15, y + .12, z - .044, .14, .02, .012);
  }
}

function terminalDoor(M, f, row) {
  const x = row.entrance.x, faceZ = row.entrance.z - .15, backZ = f.front + .02;
  const z = (faceZ + backZ) / 2, depth = faceZ - backZ, width = .98, height = 1.92, y = .18 + height / 2;
  // Door leaf stays dark and saturated; the glass is inset into its own two panes.
  box(M.door, x, y, faceZ - .055, width, height, .095);
  for (const s of [-1, 1]) box(M.trim, x + s * (width / 2 + .045), y, z - .05, .075, height + .1, depth + .04);
  box(M.trim, x, .18 + height + .05, z - .05, width + .17, .08, depth + .04);
  for (const s of [-1, 1]) box(M.glass, x + s * .19, y + .28, faceZ - .025, .22, .62, .025);
  box(M.brass, x + .30, 1.02, faceZ - .02, .025, .22, .03);
  for (const yy of [.92, 1.12]) box(M.brass, x + .30, yy, faceZ - .03, .04, .025, .045);
  box(M.floor, x, .04, faceZ - .20, 1.18, .08, .34);
  box(M.trim, x, .115, faceZ - .12, 1.08, .07, .24);
  box(M.trim, x, .205, faceZ - .22, .94, .11, .25);
  box(M.dark, x, .265, faceZ - .22, .74, .012, .18);
  // Small illuminated wall lamp and an offset number plate touch the entry surround.
  box(M.dark, x + .65, 1.72, f.front + .03, .18, .29, .13);
  box(M.light, x + .65, 1.72, f.front + .103, .12, .19, .035);
  box(M.trim, x - .69, 1.72, f.front + .03, .36, .20, .10);
  raisedDecal(M.labels, x - .69, 1.72, f.front + .085, .30, .14);
}

function terminalBackDoor(M, f) {
  const x = f.cx - f.bw * .28, z = f.back - .055;
  box(M.door, x, .99, z, .72, 1.62, .08);
  for (const s of [-1, 1]) box(M.trim, x + s * .40, 1.02, z + .06, .075, 1.75, .11);
  box(M.trim, x, 1.91, z + .06, .88, .075, .11);
  for (let i = 0; i < 3; i++) box(M.steel, x - .20 + i * .20, .98, z + .108, .018, 1.34, .012);
  box(M.floor, x, .045, f.back - .04, .96, .09, .27);
}

function terminalSignAndCanopy(M, f, B) {
  const edgeZ = f.row.d / 2, depth = edgeZ - f.front + .08, midZ = edgeZ - depth / 2;
  const width = f.row.w - .20;
  const cy = B ? 2.53 : 2.34;
  box(M.canopy, 0, cy, midZ, width, .15, depth);
  box(M.canopyEdge, 0, cy - .082, edgeZ - .035, width, .055, .045);
  const postCount = B ? 5 : 4;
  for (let i = 0; i < postCount; i++) {
    const x = -width / 2 + .13 + i * (width - .26) / (postCount - 1);
    box(M.trim, x, cy / 2, edgeZ - .11, .075, cy, .075);
    box(M.brass, x, .045, edgeZ - .11, .13, .09, .13);
  }
  // Suspended Korean fascia board is spaced a few millimetres in front of the canopy edge.
  const sy = cy - .02, sw = Math.min(3.35, width * .48);
  box(M.accent, 0, sy, edgeZ - .055, sw + .12, .48, .07);
  raisedDecal(M.sign, 0, sy, edgeZ - .015, sw, .38);
  for (const x of [-sw / 2 + .08, sw / 2 - .08]) box(M.brass, x, sy, edgeZ - .025, .025, .42, .025);
  for (const x of [-f.bw * .25, f.bw * .25]) {
    box(M.dark, x, cy - .13, midZ - .12, .28, .035, .24);
    box(M.light, x, cy - .155, midZ - .12, .21, .018, .18);
  }
  if (B) {
    // The altered model carries a narrow return along its right side, beneath its main gable.
    const returnW = f.row.w / 2 - f.right;
    const returnX = f.right + returnW / 2;
    box(M.canopy, returnX, cy, f.cz, returnW, .15, f.bd - .06);
    for (const z of [f.back + .2, f.cz, f.front - .12]) box(M.trim, f.row.w / 2 - .06, cy / 2, z, .075, cy, .075);
  }
}

function terminalDetails(M, f, row, B) {
  // Wall mounted AC condenser, brackets, conduit and two rear drainpipes.
  const acx = f.right - .20, acy = B ? 2.15 : 1.93, acz = f.cz - .3;
  for (const z of [acz - .27, acz + .27]) box(M.steel, f.right - .12, acy - .20, z, .27, .035, .045);
  roundedBox(M.trim, acx + .12, acy, acz, .27, .43, .63, .025, { seg: 1, res: 5 });
  cylinder(M.dark, acx + .265, acy, acz - .08, .14, .014, { axis: 'x', seg: 10, res: 6 });
  cylinder(M.steel, acx + .275, acy, acz - .08, .055, .016, { axis: 'x', seg: 8, res: 5 });
  for (let i = 0; i < 5; i++) box(M.steel, acx + .27, acy - .14 + i * .07, acz + .23, .015, .024, .12);
  box(M.steel, acx - .05, acy - .42, acz + .28, .045, .43, .035);
  for (const x of [f.left + .13, f.right - .13]) {
    cylinder(M.steel, x, (f.eave + .14) / 2, f.back - .055, .032, f.eave - .14, { seg: 8, res: 6 });
    for (const y of [.48, 1.42, f.eave - .2]) box(M.dark, x, y, f.back - .02, .08, .035, .07);
    cylinder(M.steel, x, .13, f.back - .05, .032, .04, { axis: 'z', seg: 8, res: 5 });
  }
  // Rooftop ventilation unit is a low, pale mint box seated on the back roof slope.
  const ux = f.cx + (B ? -.35 : .42), uz = f.cz - 1.48;
  const baseY = roofHeight(f, ux, uz) + .012;
  box(M.dark, ux, baseY + .02, uz, 1.30, .04, .60);
  box(M.mint, ux, baseY + .13, uz, 1.55, .22, .78);
  box(M.trim, ux, baseY + .25, uz, 1.62, .025, .84);
  for (let i = 0; i < 7; i++) box(M.steel, ux - .45 + i * .15, baseY + .13, uz + .397, .045, .14, .018);
  box(M.steel, ux, baseY + .275, uz + .18, .20, .07, .23);
  // A pair of sorted bins and one warm timber bench sit under the canopy.
  const binZ = f.row.d / 2 - .62;
  for (let i = 0; i < 2; i++) {
    const x = f.right - .62 - i * .33;
    box(i ? M.accent : M.panel, x, .28, binZ, .25, .50, .27);
    box(M.dark, x, .545, binZ, .28, .04, .29);
    box(M.trim, x, .33, binZ + .14, .13, .075, .018);
  }
  if (!B) bench(M, f.left + .9, f.row.d / 2 - .70, 1.18);
  else {
    // B's luggage trolley has the same slim scale as the original's transport fittings.
    const x = f.left + .74, z = f.row.d / 2 - .74;
    for (const sx of [-1, 1]) cylinder(M.dark, x + sx * .24, .10, z, .07, .045, { axis: 'x', seg: 8, res: 5 });
    box(M.steel, x, .20, z, .54, .045, .46);
    for (const sx of [-1, 1]) box(M.steel, x + sx * .23, .55, z - .21, .035, .72, .035);
    box(M.accent, x - .05, .43, z + .03, .29, .36, .27);
    box(M.brass, x - .05, .43, z + .175, .018, .32, .015);
    bench(M, f.right - 1.65, f.row.d / 2 - .95, 1.18);
  }
  plant(M, f.left + .25, f.row.d / 2 - .38, .78);
}

export async function makeShelter(row) {
  const { materials, M } = materialsFor('shelter');
  shelter(M, row);
  return { materials, textures: await art('shelter', false), bake: { strength: .15 } };
}

export async function makeTerminal(row) {
  const B = row.name.includes('B ·') || row.short.endsWith('-b-v1');
  const { materials, M } = materialsFor(B ? 'B' : 'A');
  const f = {
    row, B, w: row.w, d: row.d, h: row.h,
    bw: row.w - (B ? .70 : .60), bd: row.d - 1.36,
    cx: B ? .04 : 0, cz: B ? -.50 : -.59,
    roofCx: 0, roofCz: -.50,
    eave: B ? 3.12 : 2.48, rw: row.w, rd: row.d - 1.0,
    front: (B ? -.50 : -.59) + (row.d - 1.36) / 2,
    back: (B ? -.50 : -.59) - (row.d - 1.36) / 2,
    floorTop: .18, t: .18,
  };
  f.left = f.cx - f.bw / 2; f.right = f.cx + f.bw / 2;
  // Main floor and the closed rear/side walls keep the terminal as a complete building.
  box(M.floor, f.cx, .09, f.cz, f.bw, .18, f.bd);
  box(M.wall, f.cx, (f.floorTop + f.eave) / 2, f.back, f.bw, f.eave - f.floorTop, f.t);
  for (const s of [-1, 1]) box(M.wall, f.cx + s * (f.bw / 2 - f.t / 2), (f.floorTop + f.eave) / 2, f.cz, f.t, f.eave - f.floorTop, f.bd);
  const windowW = Math.min(1.20, f.bw * .13), windowH = 1.45;
  const windows = [-.34, -.15, .15, .34].map(t => ({ x: f.cx + t * f.bw, y: 1.42, w: windowW, h: windowH, low: .69, high: 2.15 }));
  const door = { x: row.entrance.x, y: 1.14, w: 1.08, h: 1.92, low: .18, high: 2.10 };
  fillFront(M, f, [...windows, door]);
  for (const w of windows) window(M, w.x, w.y, f.front, w.w, w.h, B);
  terminalRoof(M, f);
  terminalSignAndCanopy(M, f, B);
  terminalDoor(M, f, row);
  // Timetable case is fixed against the shell return by the entrance, with its face offset from its backing.
  const infoX = f.cx - f.bw * .38, infoZ = f.front + .105;
  box(M.trim, infoX, 1.62, infoZ, .78, 1.0, .08);
  raisedDecal(M.info, infoX, 1.62, infoZ + .048, .68, .88);
  terminalDetails(M, f, row, B);
  const textures = await art('terminal', B);
  return { materials, textures, bake: { strength: .15 } };
}
