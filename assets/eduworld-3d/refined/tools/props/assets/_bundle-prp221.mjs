// Six fire/rescue figures. Source bounds, body parts, carried items and per-face
// colours are read afresh for every variant; only attached fittings are added.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, fabricTexture, paintTexture, metalTexture, woodTexture, drawing } from '../../style.mjs';
import { readOriginal, rgbKey, sourcePart, surfaceZ } from './_bundle-prp221-source.mjs';
import sharp from 'sharp';

const ROLES = ['도시 구조', '상황 지휘', '산불 진화'];
const ink = 'rgb(85,109,118)', ivory = 'rgb(218,204,175)';
const soft = (m, x, y, z, w, h, d, r = .005) => roundedBox(m, x, y, z, w, h, d, Math.min(r, w * .22, h * .22, d * .22), { seg: 1, res: 8, uv: .12 });
const flat = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { res: 8, uv: .12 });
const disk = (m, x, y, z, r, h, axis = 'z') => cylinder(m, x, y, z, r, h, { seg: 8, res: 8, axis });

async function atlas() {
  const text = (s, x, y, size, color = ink) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" fill="${color}">${s}</text>`;
  const path = (d, color = ink, width = 2) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const cells = [];
  for (let i = 0; i < 16; i++) {
    let bg = ivory, art = '';
    if (i < 3) {
      art = `<rect x="4" y="4" width="120" height="120" rx="9" fill="none" stroke="${ink}" stroke-width="3"/>` + text('119', 64, 40, 25) + path('M23 50H105') + text(ROLES[i], 64, 81, 24) + text('안전 우선', 64, 109, 15);
    } else if (i === 3) {
      bg = 'rgb(177,149,100)';
      art = `<path d="M64 8 106 25V66Q99 95 64 117 29 95 22 66V25Z" fill="${ivory}"/>` + text('119', 64, 62, 30) + text('안전', 64, 88, 18);
    } else if (i === 4) {
      bg = 'rgb(124,177,188)';
      art = `<rect x="5" y="5" width="118" height="118" rx="7" fill="none" stroke="${ink}" stroke-width="4"/>` + text('CH 01', 64, 44, 25) + path('M20 63H108M24 105V91M37 105V83M50 105V74M85 83H109V103H85Z', ink, 4) + text('구조', 86, 69, 17);
    } else if (i === 5) {
      art = text('안전 구역', 64, 24, 19) + path('M10 39H118M44 39V118M79 39V118M10 75H118', 'rgb(165,158,138)', 6) + path('M21 106 21 90 59 90 59 58 104 58', ink, 5) + `<circle cx="104" cy="58" r="9" fill="${ink}"/>` + text('A', 104, 62, 10, ivory) + `<rect x="89" y="87" width="27" height="24" fill="rgb(177,149,100)"/>`;
    } else if (i === 6) {
      art = path('M20 33H108M20 99H108') + text('구급', 64, 76, 35) + `<path d="M57 7H71V20H84V34H71V47H57V34H44V20H57Z" fill="${ink}"/>`;
    } else if (i === 7) {
      art = text('등짐 펌프', 64, 37, 24) + text('119', 64, 72, 24) + path('M20 88H108') + text('물 · 점검 완료', 64, 111, 15);
    } else if (i === 8) {
      bg = 'rgb(255,255,255)';
      art = `<rect x="8" y="8" width="112" height="112" rx="9" fill="rgb(246,246,246)" stroke="rgb(198,198,198)" stroke-width="3"/>` + path('M11 30H117M14 35H114M18 43V109H110', 'rgb(215,215,215)', 2) + `<circle cx="64" cy="22" r="4" fill="rgb(190,190,190)"/>` + path('M96 47V93M104 47V93', 'rgb(190,190,190)', 3);
    } else if (i >= 9 && i <= 11) {
      art = `<rect x="4" y="4" width="120" height="120" rx="8" fill="none" stroke="${ink}" stroke-width="3"/>` + text(['구조', '지휘', '산불'][i - 9], 64, 70, 49) + text('119', 64, 105, 24);
    } else if (i === 12) {
      bg = 'rgb(25,38,50)';
      art = path('M29 8V120M99 8V120', 'rgb(66,81,90)', 3) + path('M40 26 88 44 40 62 88 80 40 98M88 26 40 44 88 62 40 80 88 98', 'rgb(85,109,118)', 6) + path('M35 115H93', 'rgb(85,109,118)', 3);
    } else if (i === 13) {
      art = `<rect x="4" y="4" width="120" height="120" rx="7" fill="none" stroke="rgb(180,166,140)" stroke-width="2"/>` + path('M12 20H116M12 25H116', ink, 2) + `<rect x="90" y="17" width="14" height="18" rx="3" fill="${ink}"/>` + text('점검 완료', 64, 76, 22) + text('01  /  02', 64, 102, 16);
    } else if (i === 14) {
      art = `<circle cx="64" cy="64" r="55" fill="${ivory}" stroke="${ink}" stroke-width="6"/>` + path('M28 76A40 40 0 0 1 98 42', ink, 8) + path('M64 64 87 38', ink, 5) + `<circle cx="64" cy="64" r="6" fill="${ink}"/>` + text('물', 64, 101, 20);
    } else {
      bg = 'rgb(85,109,118)';
      art = `<rect x="8" y="8" width="112" height="112" rx="12" fill="none" stroke="${ivory}" stroke-width="10"/>` + path('M38 14V114M90 14V114M18 62H110', ivory, 6);
    }
    cells.push(`<g transform="translate(${i % 4 * 128},${Math.floor(i / 4) * 128})"><rect width="128" height="128" fill="${bg}"/>${art}</g>`);
  }
  const image = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells.join('')}</svg>`, 512, 512);
  // Vertex colours/factors in these originals are linear. Texture images are
  // decoded as sRGB by the game, so encode our source-derived atlas accordingly.
  const { data, info } = await sharp(image.data).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i++) {
    const v = data[i] / 255;
    data[i] = Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055));
  }
  return { mime: 'image/png', data: await sharp(data, { raw: { width: info.width, height: info.height, channels: 3 } }).png({ palette: true, colours: 64 }).toBuffer() };
}

function stamp(m, tile, x, y, z, w, h, facing = '+z', crop = [0, 0, 1, 1]) {
  const p = decal(m, x, y, z, w, h, facing), tx = tile % 4, ty = Math.floor(tile / 4);
  p.uvs = p.uvs.map((v, i) => {
    const axis = i % 2;
    return ((axis ? ty : tx) + .006 + .988 * (crop[axis] + (crop[axis + 2] - crop[axis]) * v)) / 4;
  });
  return p;
}

function fitCatalog(row) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  const solidLo = [...lo], solidHi = [...hi];
  for (const p of allParts()) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
    if (!p.decal) { solidLo[k] = Math.min(solidLo[k], p.positions[i + k]); solidHi[k] = Math.max(solidHi[k], p.positions[i + k]); }
  }
  // A printed outer face has a real substrate at the same boundary. The
  // adjustment is sub-millimetre, keeping both solid and rendered bounds exact.
  for (let k = 0; k < 3; k++) {
    if (solidLo[k] - lo[k] > .002 || hi[k] - solidHi[k] > .002) throw Error('Print extends too far beyond its source surface');
    for (const p of allParts().filter(p => !p.decal)) for (let i = k; i < p.positions.length; i += 3) {
      if (Math.abs(p.positions[i] - solidLo[k]) < 1e-7) p.positions[i] = lo[k];
      if (Math.abs(p.positions[i] - solidHi[k]) < 1e-7) p.positions[i] = hi[k];
    }
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  if (scale.some(s => Math.abs(1 - s) > .015)) throw Error('Decoration changed the source silhouette excessively');
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), l = Math.hypot(...n) || 1;
      n.forEach((v, k) => p.normals[i + k] = v / l);
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
  console.log(`${row.short}: ${points} points; source part scale ${scale.map(v => v.toFixed(6)).join(' / ')}`);
}

function uniform(c, m, role) {
  const torso = c[13], x = torso.center[0], y = torso.center[1];
  const panels = c.filter(p => rgbKey(p.color) === rgbKey(torso.color) && p.size[0] > .12 && p.size[0] < .15 && p.size[1] > .3 && p.size[2] < .04);
  for (const panel of panels) {
    const py = y + .012, z = panel.max[2] + .0012;
    stamp(m.shirtAtlas, 8, panel.center[0], py, z, panel.size[0] * .79, .100);
    soft(m.shirt, panel.center[0], py + .041, z + .001, panel.size[0] * .78, .014, .006, .002);
    decal(m.seam, panel.center[0] - panel.size[0] * .41, y - .11, z, .002, .075, '+z');
  }
  const zipZ = Math.max(torso.max[2], ...panels.map(p => p.max[2])) + .0016;
  decal(m.seam, x, y + .005, zipZ, .004, .263, '+z');
  soft(m.trim, x, y + .102, zipZ + .002, .012, .022, .005, .002);
  // Turned collar tips lie on the existing shoulder/chest envelope.
  for (const s of [-1, 1]) {
    const cx = x + s * .046, cy = torso.max[1] - .038;
    const cz = surfaceZ(torso, cx, cy) + .001;
    const tip = soft(m.shirt, cx, cy, cz, .071, .028, .007, .002);
    transform(tip, { rotZ: s * 21, about: [cx, cy, cz] });
  }
  const tag = c.find(p => rgbKey(p.color) === '218/204/175' && p.size[0] > .08 && p.size[0] < .10 && p.size[1] > .05 && p.center[1] > 1.1);
  if (tag) stamp(m.atlas, role, tag.center[0], tag.center[1], tag.max[2] + .0006, tag.size[0] * .9, tag.size[1] * .89);
  // The original reflective bands remain in their original ivory and position.
  for (const bar of c.filter(p => rgbKey(p.color) === '218/204/175' && p.size[0] > .3 && p.size[1] < .03)) {
    decal(m.ivorySeam, bar.center[0], bar.min[1] + .003, bar.max[2] + .0005, bar.size[0] * .96, .0016, '+z');
  }
  if (role !== 2) {
    const py = y + .025, z = surfaceZ(torso, x, py, true) - .001;
    stamp(m.atlas, 9 + role, x, py, z, .205, .107, '-z');
    decal(m.seam, x, y - .11, surfaceZ(torso, x, y - .11, true) - .001, .003, .11, '-z');
  }
  // Shoulder seams and a small stitched cuff follow the source sleeve surfaces.
  for (const sleeve of c.filter(p => rgbKey(p.color) === rgbKey(torso.color) && p.size[0] > .15 && p.size[1] > .17 && p.id !== 13)) {
    const sy = sleeve.center[1] + .045, sx = sleeve.center[0];
    decal(m.seam, sx, sy, surfaceZ(sleeve, sx, sy) + .001, .040, .003, '+z');
  }
}

function topSurface(c, x, z) {
  let best = -Infinity;
  for (let i = 0; i < c.sourceIndices.length; i += 3) {
    const [a, b, d] = c.sourceIndices.slice(i, i + 3).map(j => c.positions[j]);
    const det = (b[2] - d[2]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[2] - d[2]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[2] - d[2]) * (x - d[0]) + (d[0] - b[0]) * (z - d[2])) / det;
    const v = ((d[2] - a[2]) * (x - d[0]) + (a[0] - d[0]) * (z - d[2])) / det;
    if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) best = Math.max(best, u * a[1] + v * b[1] + (1 - u - v) * d[1]);
  }
  if (!Number.isFinite(best)) throw Error('Boot print missed its original upper surface');
  return best;
}

function bootLaces(foot, material) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j <= 2; j++) for (let i = 0; i <= 2; i++) {
    const x = foot.center[0] + (i / 2 - .5) * .052;
    const z = foot.center[2] + .035 + (j / 2 - .5) * .076;
    positions.push(x, topSurface(foot, x, z) + .0005, z);
    normals.push(0, 1, 0);
    uvs.push((.006 + i / 2 * .988) / 4, (3 + .006 + (1 - j / 2) * .988) / 4);
  }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
    const a = j * 3 + i;
    indices.push(a, a + 3, a + 4, a, a + 4, a + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices, decal: true, box: { min: [...foot.min], max: [...foot.max] } });
}

function helmetAndBoots(c, m) {
  const cap = c.find(p => rgbKey(p.color) === '177/149/100' && p.size[1] > .1);
  const x = cap.center[0], y = cap.center[1] + .012;
  stamp(m.atlas, 3, x, y, surfaceZ(cap, x, y) + .001, .053, .045);
  for (const s of [-1, 1]) {
    const vx = x + s * .093, vy = y - .005;
    decal(m.hatSeam, vx, vy, surfaceZ(cap, vx, vy) + .001, .022, .005, '+z');
    decal(m.hatSeam, vx, vy + .012, surfaceZ(cap, vx, vy + .012) + .001, .022, .005, '+z');
  }
  // Low-profile toe seams, boot laces and sole edging keep the small original feet.
  for (const foot of [c[0], c[6]]) {
    bootLaces(foot, m.atlas);
    decal(m.bootSeam, foot.center[0], .025, surfaceZ(foot, foot.center[0], .025) + .0004, foot.size[0] * .70, .004, '+z');
  }
  // Double stitching around each knee is kept within the original slim legs.
  for (const knee of [c[3], c[9]]) for (const dy of [-.022, -.016]) {
    const y = knee.center[1] + dy;
    decal(m.bootSeam, knee.center[0], y, surfaceZ(knee, knee.center[0], y) + .0006, .056, .0018, '+z');
  }
}

function pouch(c, m) {
  const p = c.find(p => rgbKey(p.color) === '85/109/118' && p.center[1] < 1 && p.center[1] > .9 && p.size[1] > .17 && p.size[0] > .12);
  if (!p) return;
  const z = p.max[2] + .001;
  decal(m.trimDark, p.center[0], p.max[1] - .027, z, p.size[0] * .80, .003, '+z');
  stamp(m.atlas, 6, p.center[0], p.center[1] - .021, z + .0005, .060, .047);
  disk(m.ivory, p.center[0], p.max[1] - .018, z + .001, .006, .003);
}

function radio(c, m) {
  const screen = c.find(p => rgbKey(p.color) === '124/177/188');
  const radio = c.find(p => rgbKey(p.color) === '85/109/118' && p.size[0] > .10 && p.size[0] < .12 && p.size[1] > .15);
  stamp(m.atlas, 4, screen.center[0], screen.center[1], screen.max[2] + .0005, screen.size[0] * .94, screen.size[1] * .92);
  for (let i = 0; i < 4; i++) decal(m.trimDark, radio.center[0], radio.min[1] + .016 + i * .008, radio.max[2] + .001, .071, .0035, '+z');
  disk(m.ivory, radio.center[0] - .034, radio.max[1] - .013, radio.max[2] + .001, .007, .004);
}

function clipboard(c, m, active) {
  const board = c.find(p => rgbKey(p.color) === '218/204/175' && p.size[0] > .3 && p.size[1] > .25 && p.center[2] > .15);
  const [x, y] = board.center, z = board.max[2] + .002;
  stamp(m.atlas, 1, x, board.max[1] - .047, z, .165, .035, '+z', [.05, .42, .95, .70]);
  stamp(m.atlas, 5, x + .078, board.min[1] + .068, z, .105, .075);
  // Pencil checkboxes and ruled entries sit below the original broad rules.
  for (let i = 0; i < 3; i++) {
    const cy = board.min[1] + .039 + i * .022;
    decal(m.trim, x - .123, cy, z, .011, .002, '+z');
    decal(m.trim, x - .123, cy, z, .002, .011, '+z');
    decal(m.trim, x - .069, cy, z, .058 - i * .006, .002, '+z');
  }
  for (const s of [-1, 1]) {
    decal(m.ivorySeam, x + s * board.size[0] * .465, y, z, .002, board.size[1] * .89, '+z');
    disk(m.trim, x + s * board.size[0] * .43, board.min[1] + .017, z, .004, .003);
  }
  // A working pen is attached to the existing board, clear of both hands.
  cylinder(m.trim, x + board.size[0] * .45, y + .014, z + .003, .005, .105, { axis: 'y', seg: 6, res: 8 });
  flat(m.ivory, x + board.size[0] * .45, y + .040, z + .008, .004, .034, .003);
}

function backpackAndTool(c, m) {
  const pack = c.find(p => rgbKey(p.color) === '218/204/175' && p.size[0] > .28 && p.size[1] > .3 && p.center[2] < 0);
  const pocket = c.find(p => rgbKey(p.color) === '218/204/175' && p.size[0] > .20 && p.size[1] > .14 && p.size[1] < .17 && p.center[2] < 0);
  stamp(m.atlas, 7, pack.center[0], pack.max[1] - .075, pack.min[2] - .0007, .176, .070, '-z');
  stamp(m.atlas, 13, pocket.center[0], pocket.center[1], pocket.min[2] - .0006, pocket.size[0] * .91, pocket.size[1] * .88, '-z');
  for (const s of [-1, 1]) decal(m.ivorySeam, pack.center[0] + s * pack.size[0] * .45, pack.center[1], pack.min[2] - .0005, .003, pack.size[1] * .85, '-z');
  disk(m.trim, pack.center[0] + .079, pack.max[1] + .005, pack.center[2] - .018, .025, .013, 'y');
  disk(m.ivory, pack.center[0] + .079, pack.max[1] + .012, pack.center[2] - .018, .017, .004, 'y');
  // The small pump hose stays tucked against the original tank's side.
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12 * Math.PI * 1.77 - .9;
    const cy = pack.center[1] + Math.sin(t) * .102, cz = pack.center[2] + Math.cos(t) * .048;
    const dy = Math.cos(t) * .102, dz = -Math.sin(t) * .048, len = Math.hypot(dy, dz);
    for (let j = 0; j <= 6; j++) {
      const a = j / 6 * Math.PI * 2, ny = -dz / len * Math.sin(a), nz = dy / len * Math.sin(a);
      positions.push(pack.min[0] - .005 + Math.cos(a) * .005, cy + ny * .005, cz + nz * .005);
      normals.push(Math.cos(a), ny, nz); uvs.push(j / 6, i / 12);
      if (i < 12 && j < 6) { const k = i * 7 + j; indices.push(k, k + 8, k + 1, k, k + 7, k + 8); }
    }
  }
  allParts().push({ material: m.trim, positions, normals, uvs, indices, box: { min: [pack.min[0] - .010, pack.min[1], pack.min[2]], max: [pack.min[0], pack.max[1], pack.max[2]] } });
  disk(m.trim, pack.min[0] - .005, pack.center[1] + .055, pack.center[2] + .037, .014, .015, 'x');
  stamp(m.atlas, 14, pack.center[0] - .084, pack.max[1] - .041, pack.min[2] - .001, .037, .037, '-z');
  for (const strap of c.filter(p => rgbKey(p.color) === '85/109/118' && p.size[1] > .4)) {
    const y = pack.center[1] - .035, x = strap.center[0], z = surfaceZ(strap, x, y) + .001;
    stamp(m.atlas, 15, x, y, z, .029, .045);
  }
  const blade = c.find(p => rgbKey(p.color) === '85/109/118' && p.center[1] < .3 && p.size[0] > .14);
  const shaft = c.find(p => rgbKey(p.color) === '154/108/62' && p.size[1] > .8);
  const z = blade.max[2] + .001;
  flat(m.trimDark, blade.center[0], blade.max[1] - .012, z, blade.size[0] * .83, .005, .003);
  for (const s of [-1, 1]) disk(m.ivory, blade.center[0] + s * .042, blade.max[1] - .032, z + .001, .005, .003);
  for (let i = 0; i < 3; i++) decal(m.metalWear, blade.center[0] - .038 + i * .035, blade.min[1] + .025 + i * .006, z + .0003, .016, .002, '+z');
  // A socket, handle grain and narrow grip bands enrich the original long shovel.
  soft(m.trim, shaft.center[0], blade.max[1] + .018, shaft.center[2], .040, .050, .037, .003);
  for (let i = 0; i < 3; i++) decal(m.woodSeam, shaft.center[0], shaft.max[1] - .035 - i * .024, shaft.max[2] + .0005, .023, .005, '+z');
  const belt = c.find(p => rgbKey(p.color) === '154/108/62' && p.size[0] > .3);
  if (belt) stamp(m.atlas, 15, belt.center[0], belt.center[1], belt.max[2] + .001, .044, .037);
}

export default async function make(row) {
  const role = row.short.includes('urban-search') ? 0 : row.short.includes('incident') ? 1 : 2;
  const { components: c } = readOriginal(row.short);
  const materials = [], index = new Map();
  const neutral = PALETTE.white.map(v => (v / 255) <= .04045 ? v / 255 / 12.92 : ((v / 255 + .055) / 1.055) ** 2.4);
  const material = (name, color, texture) => {
    const key = `${rgbKey(color)}|${texture ?? 'plain'}|${name}`;
    if (!index.has(key)) {
      index.set(key, materials.length);
      materials.push({ name, color: [...color.map((v, k) => texture === undefined || texture === 4 ? v : Math.min(1, v / neutral[k])), 1], ...(texture === undefined ? {} : { texture }) });
    }
    return index.get(key);
  };
  const colors = new Map(c.map(p => [rgbKey(p.color), p.color]));
  const original = key => {
    if (!colors.has(key)) throw Error(`Required colour ${key} is missing in ${row.short}`);
    return colors.get(key);
  };
  const shirt = c[13].color;
  for (const p of c) {
    const color = rgbKey(p.color);
    const texture = color === rgbKey(shirt) || color === '25/38/50' && p.center[1] < 1 || color === '218/204/175' && p.size[1] > .14 && p.center[1] < 1.4 ? 0
      : color === '177/149/100' ? 1 : color === '85/109/118' ? 2 : color === '154/108/62' ? 3 : undefined;
    const mat = material(`original ${color}`, p.color, texture);
    const source = sourcePart(p, mat);
    if (source.positions.length / 3 === 24 && Math.min(...p.size) > .025 && Math.max(...p.size) > .065) {
      soft(mat, ...p.center, ...p.size, .008);
    } else allParts().push(source);
  }
  const plain = (name, key, scale = 1) => material(name, original(key).map(v => v * scale));
  const m = {
    shirt: material(`original ${rgbKey(shirt)}`, shirt, 0),
    atlas: material('shared Korean rescue labels', [1, 1, 1], 4),
    shirtAtlas: material('source-coloured woven pocket seams', shirt, 4),
    seam: material('matching uniform stitching', shirt.map(v => v * .72)),
    trim: plain('source blue-grey hardware', '85/109/118'),
    trimDark: plain('equipment recesses', '85/109/118', .65),
    ivory: plain('source ivory fittings', '218/204/175'),
    ivorySeam: plain('ivory canvas stitching', '218/204/175', .77),
    hatSeam: plain('tan helmet vents', '177/149/100', .64),
    bootSeam: plain('navy boot seams', '25/38/50', 1.35),
    metalWear: plain('blue-grey tool edge rub', '85/109/118', 1.15),
    woodSeam: role === 2 ? plain('warm brown grip wraps', '154/108/62', .72) : 0,
  };
  uniform(c, m, role);
  helmetAndBoots(c, m);
  if (role !== 2) pouch(c, m);
  if (role === 0) radio(c, m);
  if (role === 1) clipboard(c, m, row.short.includes('002'));
  if (role === 2) backpackAndTool(c, m);
  fitCatalog(row);
  return {
    materials,
    textures: [
      await fabricTexture(PALETTE.white, { size: 128, seed: 221 }),
      await paintTexture(PALETTE.white, { size: 64, seed: 221, chips: 1 }),
      await metalTexture(PALETTE.white, { size: 64, seed: 221 }),
      await woodTexture({ base: PALETTE.white, grain: .025 }, { size: 128, seed: 221, marks: false }),
      await atlas(),
    ],
    bake: { rays: 24, far: .035, strength: .10 },
  };
}
