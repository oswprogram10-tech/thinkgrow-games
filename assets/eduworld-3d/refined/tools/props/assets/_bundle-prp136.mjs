// Bundle prp136. Front is +z. Measurements and linear colours were decoded
// separately from the POSITION / COLOR_0 accessors of all six originals.
import { roundedBox, box, cylinder, decal, allParts, texture, noise } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, woodTexture, metalTexture, drawing } from '../../style.mjs';

const ORIGINAL = {
  'interior-200-adjustable-desk-001-v1': { ivory: [236, 229, 213], frame: [162, 181, 185], inner: [130, 152, 155], accent: [183, 203, 209], keys: 1 },
  'interior-200-adjustable-desk-003-v1': { ivory: [236, 229, 213], frame: [162, 181, 185], inner: [130, 152, 155], accent: [214, 188, 199], keys: 3 },
  'interior-200-adjustable-desk-002-v1': { ivory: [236, 229, 213], frame: [162, 181, 185], inner: [130, 152, 155], accent: [193, 203, 168], keys: 2 },
  'interior-200-rolltop-desk-001-v1': { ivory: [236, 229, 213], frame: [162, 181, 185], wood: [208, 180, 143], bays: 2, shutterTop: .997, base: 'legs' },
  'interior-200-rolltop-desk-003-v1': { ivory: [236, 229, 213], frame: [162, 181, 185], wood: [208, 180, 143], bays: 4, shutterTop: 1.153, base: 'panels' },
  'interior-200-rolltop-desk-002-v1': { ivory: [236, 229, 213], frame: [162, 181, 185], wood: [208, 180, 143], bays: 3, shutterTop: 1.075, base: 'rails' },
};
const M = { ivory: 0, frame: 1, inner: 2, wood: 3, rubber: 4, steel: 5, accent: 6, ink: 7, atlas: 8, paper: 9 };
const cheap = { seg: 1, res: 2, uv: .45 };
const soft = { seg: 2, res: .5, uv: 1 };
const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const color = rgb => [...rgb.map(v => linear(v / 255)), 1];
const hex = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');

// One identical label atlas is embedded by every member of the bundle.
async function labelAtlas() {
  const labels = [
    ['바른 자세', '함께 배우는 책상'], ['높이 조절', '62 — 74 cm'], ['독서 기록', '오늘도 한 장씩'], ['돌려서 고정', 'LOCK  ↻'],
    ['▲    ▼', '1    2    3'], ['74 ━', '72 ━   70 ━'], ['문구', '연필 · 지우개'], ['읽기', '차곡차곡 정리'],
    ['배움 노트', '이름 __________'], ['우리말', '가나다 · 한글'], ['사용 후 정리', '깨끗이 함께 써요'], ['살며시 열어요', 'ROLL  TOP'],
    ['01  ·  02', '교실 비품'], ['03  ·  04', '교실 비품'], ['↑    ↓', '높이'], ['연필', 'PENCIL'],
  ];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="${hex(PALETTE.ivory)}"/>`;
  labels.forEach((lines, i) => {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 64;
    if (i === 5) {
      svg += `<g transform="translate(${x} ${y})"><rect x="5" y="3" width="118" height="58" rx="3" fill="${hex(PALETTE.ivory)}"/>`;
      [74, 72, 70].forEach((n, k) => {
        const yy = 17 + k * 17;
        svg += `<text transform="translate(17 ${yy}) scale(2.4 1)" font-family="sans-serif" font-size="10" fill="${hex(PALETTE.charcoal)}">${n}</text><path d="M80 ${yy - 4}H115M99 ${yy + 3}H115" stroke="${hex(PALETTE.charcoal)}" stroke-width="2"/>`;
      });
      svg += '</g>';
      return;
    }
    svg += `<g transform="translate(${x} ${y})"><rect x="5" y="4" width="118" height="56" rx="5" fill="${hex(PALETTE.ivory)}" stroke="${hex(PALETTE.sand)}" stroke-width="2"/><path d="M17 52H110" stroke="${hex(PALETTE.sand)}" stroke-width="1"/><text x="64" y="26" font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" text-anchor="middle" font-size="17" font-weight="600" fill="${hex(PALETTE.navy)}">${lines[0]}</text><text x="64" y="43" font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" text-anchor="middle" font-size="11" fill="${hex(PALETTE.charcoal)}">${lines[1]}</text></g>`;
  });
  return drawing(svg + '</svg>', 512, 256);
}

function label(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.atlas, x, y, z, w, h, facing);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (tile % 4 + .035 + p.uvs[i] * .93) / 4;
    p.uvs[i + 1] = (Math.floor(tile / 4) + .035 + p.uvs[i + 1] * .93) / 4;
  }
  return p;
}

function rb(mat, x, y, z, w, h, d, r = .004, opts = cheap) {
  return roundedBox(mat, x, y, z, w, h, d, r, opts);
}

function screw(x, y, z, facing = '+z', r = .006) {
  const axis = facing.includes('x') ? 'x' : 'z';
  cylinder(M.steel, x, y, z, r, .0025, { axis, seg: 6, res: 2 });
  if (axis === 'z') box(M.ink, x, y, z + (facing === '-z' ? -.0014 : .0014), r * 1.25, .0015, .0005);
  else box(M.ink, x + (facing === '-x' ? -.0014 : .0014), y, z, .0005, .0015, r * 1.25);
}

function edgeSeams(W, D, y, zc = 0) {
  // The band remains ivory, with the seam confined to the underside edge.
  rb(M.ivory, 0, y, zc + D / 2 - .0008, W - .045, .004, .0016, .0007);
  rb(M.ivory, 0, y, zc - D / 2 + .0008, W - .045, .004, .0016, .0007);
}

function insetSurface(part, W, D, H, holes) {
  // Replace only the central horizontal face; retain the existing rounded rim.
  const indices = [];
  for (let i = 0; i < part.indices.length; i += 3) {
    const tri = part.indices.slice(i, i + 3);
    if (!tri.every(v => Math.abs(part.positions[v * 3 + 1] - H) < 1e-8)) indices.push(...tri);
  }
  part.indices = indices;
  const xs = [-W / 2 + .015, W / 2 - .015];
  const zs = [-D / 2 + .015, D / 2 - .015];
  for (const r of holes) { xs.push(r.x - r.w / 2, r.x + r.w / 2); zs.push(r.z - r.d / 2, r.z + r.d / 2); }
  xs.sort((a, b) => a - b); zs.sort((a, b) => a - b);
  const p = { material: M.ivory, positions: [], normals: [], uvs: [], indices: [], box: { min: [-W / 2 + .015, H - .00001, -D / 2 + .015], max: [W / 2 - .015, H, D / 2 - .015] } };
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cz = (zs[j] + zs[j + 1]) / 2;
    if (holes.some(r => Math.abs(cx - r.x) < r.w / 2 && Math.abs(cz - r.z) < r.d / 2)) continue;
    const start = p.positions.length / 3;
    for (const [x, z] of [[xs[i], zs[j]], [xs[i + 1], zs[j]], [xs[i + 1], zs[j + 1]], [xs[i], zs[j + 1]]]) {
      p.positions.push(x, H, z); p.normals.push(0, 1, 0); p.uvs.push(x, z);
    }
    p.indices.push(start, start + 2, start + 1, start, start + 3, start + 2);
  }
  allParts().push(p);
  for (const r of holes) {
    box(M.ivory, r.x, H - r.drop - .001, r.z, r.w, .002, r.d);
    for (const s of [-1, 1]) {
      box(M.ivory, r.x + s * (r.w / 2 + .0005), H - r.drop / 2, r.z, .001, r.drop, r.d);
      box(M.ivory, r.x, H - r.drop / 2, r.z + s * (r.d / 2 + .0005), r.w, r.drop, .001);
    }
  }
}

function pencil(x, y, z, length, radius = .003) {
  cylinder(M.wood, x, y, z, radius, length - .012, { axis: 'x', seg: 6, res: 2 });
  cylinder(M.wood, x - length / 2 + .004, y, z, radius * .8, .012, { axis: 'x', seg: 6, res: 2 });
  cylinder(M.ink, x - length / 2 - .003, y, z, radius * .3, .003, { axis: 'x', seg: 6, res: 2 });
}

function tambourSlat(cx, cy, cz, w, h, d) {
  // A closed extrusion with twelve points around its softly rounded profile.
  // Unlike six separately gridded faces, the shared side vertices stay cheap.
  const r = Math.min(.0025, h / 3, d / 3), ring = [];
  for (let c = 0; c < 4; c++) for (let step = 0; step <= 2; step++) {
    const a = (c * 90 + step * 45) * Math.PI / 180;
    const sy = c === 0 || c === 3 ? 1 : -1, sz = c < 2 ? 1 : -1;
    ring.push({ y: sy * (h / 2 - r) + Math.cos(a) * r, z: sz * (d / 2 - r) + Math.sin(a) * r, ny: Math.cos(a), nz: Math.sin(a) });
  }
  const p = { material: M.wood, positions: [], normals: [], uvs: [], indices: [], box: { min: [cx - w / 2, cy - h / 2, cz - d / 2], max: [cx + w / 2, cy + h / 2, cz + d / 2] } };
  const n = ring.length;
  for (const s of [-1, 1]) for (const v of ring) {
    p.positions.push(cx + s * w / 2, cy + v.y, cz + v.z);
    p.normals.push(0, v.ny, v.nz); p.uvs.push((cx + s * w / 2) / .8, (cy + v.y) / .8);
  }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n; p.indices.push(i, n + j, n + i, i, j, n + j); }
  for (const s of [-1, 1]) {
    const start = p.positions.length / 3;
    p.positions.push(cx + s * w / 2, cy, cz); p.normals.push(s, 0, 0); p.uvs.push(cz / .8, cy / .8);
    for (const v of ring) { p.positions.push(cx + s * w / 2, cy + v.y, cz + v.z); p.normals.push(s, 0, 0); p.uvs.push((cz + v.z) / .8, (cy + v.y) / .8); }
    for (let i = 0; i < n; i++) {
      const a = start + 1 + i, b = start + 1 + (i + 1) % n;
      p.indices.push(...(s > 0 ? [start, a, b] : [start, b, a]));
    }
  }
  allParts().push(p);
}

function adjustable(row, look) {
  const { w: W, d: D, h: H } = row, sx = W / 1.25, sz = D / .7;
  const top = rb(M.ivory, 0, H - .03, 0, W, .06, D - .0012, .015, soft);
  const groove = { x: -W * .25, z: -D * .30, w: .22, d: .024, drop: .008 };
  const tag = { x: W * .30, z: D * .32, w: .12, d: .044, drop: .0008 };
  insetSurface(top, W, D - .0012, H, [groove, tag]);
  pencil(groove.x + .005, H - .0045, groove.z, .165, .0028);
  label(0, tag.x, H - .0004, tag.z, tag.w, tag.d, 'up');
  edgeSeams(W, D, H - .047);
  const lx = .47 * sx, footD = .62 * sz;
  // Original T feet and telescoping columns, including their original sizes.
  for (const sign of [-1, 1]) {
    const x = sign * lx;
    rb(M.frame, x, .34, 0, .08 * sx, .56, .08 * sz, .006);
    rb(M.inner, x, .66, 0, .055 * sx, .10, .055 * sz, .004);
    rb(M.frame, x, .035, 0, .09 * sx, .07, footD, .009);
    rb(M.inner, x, .617, 0, .085 * sx, .014, .085 * sz, .003);
    rb(M.frame, x, .666, 0, .115 * sx, .028, D * .62, .005);
    for (const signZ of [-1, 1]) {
      rb(M.rubber, x, .006, signZ * (footD / 2 - .038), .078 * sx, .012, .06, .003);
      rb(M.inner, x, .035, signZ * (footD / 2 - .005), .082 * sx, .045, .008, .003);
      screw(x, .055, signZ * (footD / 2 - .04), '+z', .0045);
    }
    // Graduations and adjustment pin face the sitter.
    label(5, x, .652, .0275 * sz + .0015, .036 * sx, .063);
    cylinder(M.inner, x, .566, .04 * sz + .006, .012, .010, { axis: 'z', seg: 8, res: 2 });
    screw(x, .566, .04 * sz + .012, '+z', .008);
    for (let i = 0; i < 3; i++) box(M.ink, x + .018 * sx, .49 + i * .024, .04 * sz + .0004, .007, .002, .0008);
  }
  rb(M.frame, 0, .659, -.105 * sz, 2 * lx, .035, .045, .005);
  // A small rear cable trough and its open slots, kept below the work surface.
  rb(M.frame, 0, .61, -.19 * sz, W * .46, .014, .105, .004);
  rb(M.frame, 0, .631, -.238 * sz, W * .46, .052, .009, .003);
  for (let i = -2; i <= 2; i++) box(M.inner, i * .085, .658, -.238 * sz + .005, .042, .008, .001);
  // Keep the individual variant's control colours at the original control positions.
  const first = .42 * sx, keyStep = .06 * sx, z = .25 * sz;
  const controlW = .04 * sx + (look.keys - 1) * keyStep;
  rb(M.inner, first - (look.keys - 1) * keyStep / 2, .665, z, controlW + .025, .025, .042, .006);
  for (let i = 0; i < look.keys; i++) {
    const x = first - keyStep * i;
    rb(M.accent, x, .653, z + .004, .04 * sx, .025, .025 * sz, .004);
    box(M.ink, x, .655, z + .018 * sz, .009, .0017, .0008);
    if (i !== 1) box(M.ink, x, .655, z + .018 * sz, .0017, .009, .0008);
  }
  label(1, first - controlW / 2, H - .028, D / 2 - .0001, .112, .025);
  label(0, -W * .31, H - .028, D / 2 - .0001, .125, .025);
}

function rolltop(row, look) {
  const { w: W, d: D } = row;
  const sx = look.base === 'panels' ? 1.06 : look.base === 'rails' ? .96 : 1;
  const sz = D / .68, tableD = .65 * sz, tableZ = .015 * sz;
  rb(M.ivory, 0, .71, tableZ, W, .06, tableD - .0012, .014, soft);
  edgeSeams(W, tableD, .691, tableZ);
  if (look.base === 'panels') {
    for (const sign of [-1, 1]) {
      const x = sign * .54 * sx;
      rb(M.frame, x, .34, tableZ, .055 * sx, .68, .57 * sz, .006);
      for (const z of [-.235, .25]) rb(M.rubber, x, .006, z * sz, .054, .012, .06, .003);
      // Panel joinery plates and bolts are visible on the outside.
      for (const z of [-.19, .22]) screw(x + sign * .03 * sx, .625, z * sz, sign > 0 ? '+x' : '-x');
    }
    rb(M.frame, 0, .4624, -.232 * sz, 1.1 * sx, .065, .04 * sz, .005);
  } else {
    const lx = (look.base === 'rails' ? .51 : .48) * sx;
    for (const sign of [-1, 1]) {
      for (const z of [-.24, .27]) {
        rb(M.frame, sign * lx, .345, z * sz, .045 * sx, .67, .045 * sz, .005);
        rb(M.rubber, sign * lx, .009, z * sz, .045 * sx, .018, .045 * sz, .003);
        screw(sign * lx, .642, (z + .024) * sz, '+z', .0045);
      }
      if (look.base === 'rails') rb(M.frame, sign * lx, .13, tableZ, .045 * sx, .035, .55 * sz, .004);
    }
    if (look.base === 'rails') rb(M.frame, 0, .4624, -.1995 * sz, 1.02 * sx, .055, .04 * sz, .004);
  }
  // Hutch back, sides and dividers keep the warm tan wood of this original.
  const back = -.34 * sz, front = -.09 * sz, center = (back + front) / 2, hd = front - back;
  const t = .045 * sx;
  rb(M.wood, 0, .95, back + .0225 * sz, W, .42, .041 * sz, .004);
  for (const sign of [-1, 1]) rb(M.wood, sign * (W / 2 - t / 2), .95, center, t, .42, hd, .005);
  for (let i = 1; i < look.bays; i++) rb(M.wood, -W / 2 + W * i / look.bays, .95, center, t, .42, hd, .004);
  // Both shelf caps were ivory in the originals, and remain ivory.
  rb(M.ivory, 0, .7625, center, W, .045, hd, .01, soft);
  rb(M.ivory, 0, 1.1375, center, W, .045, hd, .01, soft);
  const shutterW = W - .08 * sx, faceZ = -.065 * sz;
  const low = .819, high = look.shutterTop, slats = Math.round((high - low) / .026);
  // Real individual slats with fine seams, rather than a flat printed cover.
  for (let i = 0; i < slats; i++) {
    const pitch = (high - low) / slats;
    tambourSlat(0, low + pitch * (i + .5), faceZ, shutterW, pitch - .0018, .025 * sz);
  }
  for (const sign of [-1, 1]) {
    rb(M.wood, sign * (shutterW / 2 + .006), .952, faceZ - .003, .011, .326, .028, .003);
    // Small brass guide retainers, each with a real slotted fastener.
    rb(M.steel, sign * (W / 2 - .022), .801, front + .002, .018, .027, .004, .002);
    screw(sign * (W / 2 - .022), .801, front + .005, '+z', .0035);
    box(M.steel, sign * (W / 2 - .022), 1.098, front + .002, .016, .022, .004);
    screw(sign * (W / 2 - .022), 1.098, front + .005, '+z', .0035);
  }
  // A compact bridge handle and centre key escutcheon sit on the lower slat.
  const hz = faceZ + .025 * sz;
  for (const x of [-.052, .052]) rb(M.steel, x, .842, hz, .013, .014, .024, .003);
  rb(M.steel, 0, .842, hz + .012, .12, .012, .012, .004);
  cylinder(M.steel, .095, .843, faceZ + .014 * sz, .008, .004, { axis: 'z', seg: 10, res: 2 });
  box(M.ink, .095, .842, faceZ + .0165 * sz, .0018, .007, .001);
  label(11, -.19, .844, faceZ + .0126 * sz, .115, .033);
  label(10, -W * .30, .712, tableZ + tableD / 2 - .0001, .125, .025);
  // Useful items are stored inside, below the rolltop: two thin notebooks and
  // a removable pencil tray visible through the original lower opening.
  const trayX = W * .24, trayZ = front - .05;
  rb(M.wood, trayX, .792, trayZ, W * .19, .012, .105, .003);
  rb(M.wood, trayX, .805, front + .002, W * .19, .025, .008, .002);
  label(6, trayX, .803, front + .0062, .085, .02);
  for (let i = 0; i < 2; i++) {
    const bx = -W * .25;
    rb(i ? M.frame : M.wood, bx, .789 + i * .014, front - .075, W * .19, .012, .115, .002);
    box(M.paper, bx, .789 + i * .014, front - .016, W * .19 - .015, .007, .002);
  }
  label(8, -W * .25, .809, front - .075, W * .165, .093, 'up');
  if (look.base === 'legs') {
    // Tall slim volumes stand on the existing bottom shelf, peeking above the
    // partially closed shutter without changing its original opening height.
    for (let i = 0; i < 3; i++) {
      const x = -.38 + i * .035, bh = .255 + (i % 2) * .025;
      box(i % 2 ? M.frame : M.ivory, x, .785 + bh / 2, front - .075, .029, bh, .105);
      box(M.paper, x, .785 + bh - .004, front - .076, .024, .004, .095);
      label(i % 2 ? 7 : 9, x, 1.015, front - .0218, .023, .045);
    }
  }
  // A notebook and a sharpened pencil on the writing surface, well inside the
  // catalogue envelope (the original hutch sets the overall 1.16 m height).
  const nx = W * .24, nz = .14 * sz;
  box(M.wood, nx, .742, nz, .191, .004, .133);
  box(M.paper, nx, .749, nz, .185, .011, .128);
  rb(M.frame, nx, .756, nz, .193, .003, .135, .0013);
  label(8, nx, .7576, nz, .167, .112, 'up');
  pencil(-W * .23, .7435, .13 * sz, .18);
  // Back panel rebate and inset corner fasteners make the reverse finished too.
  for (const sign of [-1, 1]) {
    rb(M.wood, sign * (W / 2 - .045), .95, back + .0015, .008, .315, .003, .001);
    screw(sign * (W / 2 - .065), 1.089, back + .0017, '-z', .004);
  }
  rb(M.wood, 0, .793, back + .0015, W - .09, .007, .003, .001);
  label(12, 0, .946, back + .001, .14, .042, '-z');
}

export default async function make(row) {
  const look = ORIGINAL[row.short];
  if (!look) throw new Error(`Unknown prp136 member: ${row.short}`);
  const isRolltop = !!look.wood;
  const textures = [
    await texture(128, (u, v) => look.ivory.map(c => c * (1 + (noise(u, v, 32, 136) - .5) * .006))),
    await paintTexture(look.frame, { size: 128, chips: .999, under: look.frame, seed: 137 }),
    await woodTexture({ base: look.wood || [208, 180, 143], grain: WOODS.oak.grain * .65 }, { size: 256, seed: 136, marks: false }),
    await metalTexture(PALETTE.steel, { size: 64, seed: 136 }),
    await labelAtlas(),
  ];
  const inner = look.inner || look.frame.map(v => v * .82);
  const materials = [
    { name: 'Original ivory laminate', texture: 0 },
    { name: 'Original blue-grey powder coat', texture: 1 },
    { name: 'Original inner telescoping steel', texture: 1, color: [...inner.map((v, i) => linear(v / 255) / linear(look.frame[i] / 255)), 1] },
    { name: 'Original warm tan oak', texture: 2 },
    { name: 'Non-marking rubber', color: color(PALETTE.charcoal) },
    { name: 'Satin hardware', texture: 3 },
    { name: 'Original variant control colour', color: color(look.accent || PALETTE.brass) },
    { name: 'Engraving', color: color(PALETTE.charcoal) },
    { name: 'Shared Korean label atlas', texture: 4 },
    { name: 'Notebook page edges', color: color(PALETTE.ivory) },
  ];
  if (isRolltop) rolltop(row, look); else adjustable(row, look);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`prp136 point budget exceeded: ${points}`);
  return { materials, textures, bake: { strength: .37, far: .18 } };
}
