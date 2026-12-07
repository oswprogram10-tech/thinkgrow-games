// Basketball players, hiking guides and swimmers. The six original GLBs are the
// authority for every body part, carried item, pose and material colour.
import { allParts, roundedBox, box, cylinder } from '../../kit.mjs';
import { PALETTE, WOODS, fabricTexture, woodTexture, drawing } from '../../style.mjs';
import { colorKey, readOriginal, sourcePart } from './_bundle-prp219-source.mjs';

const SHORTS = [
  'c132-basketball-player-001-v1', 'c132-basketball-player-002-v1',
  'c132-hiking-guide-001-v1', 'c132-hiking-guide-002-v1',
  'c132-swimmer-001-v1', 'c132-swimmer-002-v1',
];
const opt = { seg: 1, res: 4, uv: 0.07 };
const hex = color => '#' + color.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const rgbHex = color => hex(color.map(v => v * 255));
const sameColor = (a, b) => colorKey(a) === colorKey(b);
const volume = c => c.size.reduce((a, v) => a * v, 1);

function torsoOf(components) {
  const torso = components.filter(c => c.size[0] > 0.32 && c.size[1] > 0.28
    && c.center[1] > 0.85 && c.center[1] < 1.40 && Math.abs(c.center[0]) < 0.16)
    .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  if (!torso) throw Error('Original figure torso was not found');
  return torso;
}

function frameOf(facing = '+z') {
  if (facing === '+z') return { axis: 2, a: 0, b: 1, sign: 1, flip: false };
  if (facing === '-z') return { axis: 2, a: 0, b: 1, sign: -1, flip: true };
  if (facing === 'up') return { axis: 1, a: 0, b: 2, sign: 1, flip: true };
  if (facing === '+x') return { axis: 0, a: 2, b: 1, sign: 1, flip: true };
  if (facing === '-x') return { axis: 0, a: 2, b: 1, sign: -1, flip: false };
  throw Error(`Unknown surface facing ${facing}`);
}

// Cast directly onto the original triangulated surface. Fitted seams and prints
// follow curved limbs, shoes, caps and the pointing variant without floating.
function surface(c, a, b, frame) {
  let best = frame.sign > 0 ? -Infinity : Infinity;
  for (let i = 0; i < c.sourceIndices.length; i += 3) {
    const [p, q, r] = c.sourceIndices.slice(i, i + 3).map(j => c.positions[j]);
    const det = (q[frame.b] - r[frame.b]) * (p[frame.a] - r[frame.a])
      + (r[frame.a] - q[frame.a]) * (p[frame.b] - r[frame.b]);
    if (Math.abs(det) < 1e-12) continue;
    const u = ((q[frame.b] - r[frame.b]) * (a - r[frame.a])
      + (r[frame.a] - q[frame.a]) * (b - r[frame.b])) / det;
    const v = ((r[frame.b] - p[frame.b]) * (a - r[frame.a])
      + (p[frame.a] - r[frame.a]) * (b - r[frame.b])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    const at = u * p[frame.axis] + v * q[frame.axis] + (1 - u - v) * r[frame.axis];
    best = frame.sign > 0 ? Math.max(best, at) : Math.min(best, at);
  }
  return Number.isFinite(best) ? best : frame.sign > 0 ? c.max[frame.axis] : c.min[frame.axis];
}

function addSurfaceVertex(part, c, a, b, frame, offset, u = 0, v = 0) {
  const p = [0, 0, 0], n = [0, 0, 0];
  p[frame.a] = a; p[frame.b] = b;
  p[frame.axis] = surface(c, a, b, frame) + frame.sign * offset;
  n[frame.axis] = frame.sign;
  part.positions.push(...p); part.normals.push(...n); part.uvs.push(u, v);
}

function finishPart(part) {
  part.box = {
    min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
  allParts().push(part);
  return part;
}

function patch(material, c, x, y, w, h, { facing = '+z', tile = null, cols = 3, rows = 3, offset = 0.0008 } = {}) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [], decal: true };
  const frame = frameOf(facing), tx = tile === null ? 0 : tile % 4, ty = tile === null ? 0 : Math.floor(tile / 4);
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const u = i / cols, v = j / rows;
    const readU = facing === '-z' || facing === '+x' ? 1 - u : u;
    const su = tile === null ? u : (tx + 0.025 + readU * 0.95) / 4;
    const sv = tile === null ? 1 - v : (ty + 0.025 + (1 - v) * 0.95) / 4;
    addSurfaceVertex(part, c, x + (u - 0.5) * w, y + (v - 0.5) * h, frame, offset, su, sv);
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + 1, d = a + cols + 1, e = d + 1;
    part.indices.push(...(frame.flip ? [a, e, b, a, d, e] : [a, b, e, a, e, d]));
  }
  return finishPart(part);
}

function ribbon(material, c, points, width, { facing = '+z', offset = 0.00075 } = {}) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [], decal: true }, frame = frameOf(facing);
  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)], next = points[Math.min(points.length - 1, i + 1)];
    const dx = next[0] - prev[0], dy = next[1] - prev[1], len = Math.hypot(dx, dy) || 1;
    for (const side of [-1, 1]) {
      addSurfaceVertex(part, c, points[i][0] - side * dy / len * width / 2,
        points[i][1] + side * dx / len * width / 2, frame, offset, (side + 1) / 2, i / (points.length - 1));
    }
    if (i) {
      const a = i * 2 - 2, b = a + 1, d = a + 2, e = a + 3;
      part.indices.push(...(frame.flip ? [a, b, e, a, e, d] : [a, e, b, a, d, e]));
    }
  }
  return finishPart(part);
}

function disk(material, c, x, y, r, { facing = '+z', offset = 0.0009, seg = 8 } = {}) {
  const part = { material, positions: [], normals: [], uvs: [], indices: [], decal: true }, frame = frameOf(facing);
  addSurfaceVertex(part, c, x, y, frame, offset, 0.5, 0.5);
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * Math.PI * 2;
    addSurfaceVertex(part, c, x + Math.cos(a) * r, y + Math.sin(a) * r, frame, offset,
      0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
    if (i) part.indices.push(...(frame.flip ? [0, i + 1, i] : [0, i, i + 1]));
  }
  return finishPart(part);
}

function labels() {
  // Reading every original independently makes the shared atlas byte-identical
  // across all six outputs without borrowing a sibling variant's uniform hue.
  const originals = SHORTS.map(short => readOriginal(short).components);
  const shirts = originals.map(cs => torsoOf(cs).color);
  const sourceIvory = originals[0].find(c => colorKey(c.color) === '218/204/175').color;
  const sourceHat = originals[2].find(c => colorKey(c.color) === '177/144/82').color;
  const sourceBall = originals[0].find(c => colorKey(c.color) === '154/108/62').color;
  const ivory = rgbHex(sourceIvory), ink = hex(PALETTE.navy), deep = hex(PALETTE.charcoal);
  const text = (word, x, y, size, fill = ink, weight = '600') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="${size}" font-weight="${weight}" fill="${fill}">${word}</text>`;
  const wave = (color, y = 80) => `<path d="M19 ${y}q12-10 23 0t23 0t23 0t23 0M19 ${y + 10}q12-10 23 0t23 0t23 0t23 0" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`;
  const map = `<path d="m15 102 20-18 13 5 15-36 18 7 21-38" fill="none" stroke="${ink}" stroke-width="5" stroke-linecap="round" stroke-dasharray="7 4"/><path d="m13 68 22-31 22 30 12-17 24 23 15-12M11 111q33-14 52-2t49-4" fill="none" stroke="${hex(PALETTE.sage)}" stroke-width="3"/><circle cx="16" cy="102" r="6" fill="${hex(PALETTE.clay)}"/><circle cx="102" cy="22" r="7" fill="${ink}"/>${text('등산로', 62, 21, 19, deep)}${text('안전 산행', 75, 120, 13, deep)}`;
  const tiles = [
    [ivory, `${text('농구', 64, 26, 21)}${text('07', 64, 93, 66, deep)}<path d="M20 104h88" stroke="${ink}" stroke-width="2"/>`],
    [ivory, `${text('농구', 64, 26, 21)}${text('12', 64, 93, 66, deep)}<path d="M20 104h88" stroke="${ink}" stroke-width="2"/>`],
    [rgbHex(shirts[0]), `${text('우리 팀', 64, 27, 22, ivory)}${text('07', 64, 104, 82, ivory)}`],
    [rgbHex(shirts[1]), `${text('우리 팀', 64, 27, 22, ivory)}${text('12', 64, 104, 82, ivory)}`],
    [ivory, `<path d="m20 55 22-31 23 30 15-18 28 31" fill="none" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>${text('등산', 64, 104, 32, deep)}`],
    [ivory, map],
    [rgbHex(shirts[4]), `${text('수영', 64, 44, 31, ivory)}<circle cx="39" cy="58" r="7" fill="${ivory}"/><path d="m47 64 17-12 22 13" fill="none" stroke="${ivory}" stroke-width="6" stroke-linecap="round"/>${wave(ivory, 83)}`],
    [rgbHex(shirts[5]), `${text('수영', 64, 44, 31, ivory)}<circle cx="39" cy="58" r="7" fill="${ivory}"/><path d="m47 64 17-12 22 13" fill="none" stroke="${ivory}" stroke-width="6" stroke-linecap="round"/>${wave(ivory, 83)}`],
    [ivory, `${text('수영 준비', 64, 24, 22, deep)}${wave(ink, 49)}<path d="m23 83 7 7 12-16m-19 30 7 7 12-16M51 84h54M51 105h45" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`],
    [ivory, `${text('안전 수영', 64, 24, 22, deep)}${wave(ink, 49)}<path d="m23 83 7 7 12-16m-19 30 7 7 12-16M51 84h54M51 105h45" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round"/>`],
    [ivory, `<rect x="9" y="9" width="110" height="110" rx="9" fill="none" stroke="${ink}" stroke-width="3"/>${text('안전 산행', 64, 43, 24, deep)}<path d="m28 80 12 12 31-35" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>${text('안내인', 85, 101, 19)}`],
    [rgbHex(sourceHat), `<path d="m27 80 22-34 19 28 14-17 20 27" fill="none" stroke="${ivory}" stroke-width="7" stroke-linejoin="round"/>`],
    [rgbHex(sourceBall), `${text('우리 농구', 64, 49, 24, ivory)}${text('7', 64, 93, 38, ivory)}`],
    [ivory, `${text('안내', 64, 50, 35, deep)}<path d="M26 86h69m-18-17 18 17-18 17" fill="none" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`],
    [rgbHex(shirts[4]), `${text('01', 64, 62, 52, ivory)}${wave(ivory, 87)}`],
    [rgbHex(shirts[5]), `${text('02', 64, 62, 52, ivory)}${wave(ivory, 87)}`],
  ];
  const cells = tiles.map(([bg, art], i) => `<g transform="translate(${i % 4 * 128} ${Math.floor(i / 4) * 128})"><rect width="128" height="128" fill="${bg}"/>${art}</g>`).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells}</svg>`, 512, 512);
}

async function textures() {
  // Neutral, almost-white material maps multiply the exact source colours.
  // They add weave/grain/pebbling, never a new tint or bleached ivory/wood.
  const neutral = PALETTE.white.map(() => 255);
  const pebble = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><defs><pattern id="p" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="#fff"/><circle cx="2" cy="2" r="1.15" fill="#e7e7e7"/><circle cx="6" cy="6" r="1" fill="#ededed"/></pattern></defs><rect width="128" height="128" fill="url(#p)"/></svg>`;
  return [
    await fabricTexture(neutral, { size: 128, seed: 219 }),
    await labels(),
    await woodTexture({ base: neutral, grain: WOODS.oak.grain }, { size: 128, marks: false, seed: 219 }),
    await drawing(pebble, 128, 128),
  ];
}

function commonFinish(ctx) {
  const { components: cs, torso: t, m } = ctx;
  const x = t.center[0], y = t.max[1] - 0.020;
  // Rib-knit neckline, with a second fine seam below it. All sit on the torso.
  const collar = [[x - 0.079, y + 0.002], [x - 0.052, y - 0.013], [x, y - 0.022], [x + 0.052, y - 0.013], [x + 0.079, y + 0.002]];
  ribbon(m.thread, t, collar, 0.006);
  ribbon(m.ivory, t, collar.map(([a, b]) => [a, b - 0.005]), 0.0018, { offset: 0.001 });
  ribbon(m.thread, t, [[x - t.size[0] * 0.32, t.min[1] + 0.040], [x, t.min[1] + 0.035], [x + t.size[0] * 0.32, t.min[1] + 0.040]], 0.003);
  // A pair of tiny stitched ventilation eyelets adds a sportswear finish while
  // staying on the source-coloured shirt and well inside its original outline.
  for (const side of [-1, 1]) disk(m.thread, t, x + side * 0.026, t.max[1] - 0.061, 0.0022);

  const sleeves = cs.filter(c => sameColor(c.color, t.color) && c.size[0] > 0.075 && c.size[0] < 0.13
    && c.size[1] > 0.085 && c.size[1] < 0.14 && Math.abs(c.center[0] - x) > 0.20
    && c.center[1] > t.center[1] - 0.12 && c.center[1] < t.max[1]);
  for (const sleeve of sleeves) {
    for (const side of [-1, 1]) ribbon(m.thread, sleeve,
      [[sleeve.center[0] - sleeve.size[0] * 0.29, sleeve.center[1] + side * sleeve.size[1] * 0.25],
        [sleeve.center[0], sleeve.center[1] + side * sleeve.size[1] * 0.27],
        [sleeve.center[0] + sleeve.size[0] * 0.29, sleeve.center[1] + side * sleeve.size[1] * 0.25]], 0.0022);
    const cuffY = sleeve.center[1] - sleeve.size[1] * 0.31;
    ribbon(m.ivory, sleeve, [[sleeve.center[0] - sleeve.size[0] * 0.30, cuffY],
      [sleeve.center[0], cuffY - 0.002], [sleeve.center[0] + sleeve.size[0] * 0.30, cuffY]], 0.0032);
    for (const side of [-1, 1]) disk(m.ivory, sleeve,
      sleeve.center[0] + side * sleeve.size[0] * 0.33, cuffY, 0.0024);
  }

  // Small shoes stay exactly the original size: fitted top laces, sole foxing,
  // and a little heel seam do not enlarge the feet.
  const shoes = cs.filter(c => c.center[1] < 0.09 && c.size[0] > 0.11 && c.size[1] > 0.09 && c.size[2] > 0.18);
  for (const shoe of shoes) {
    const shoeSeam = ctx.role === 'swim' ? m.threadIvory : m.slate;
    for (let j = 0; j < 3; j++) {
      const z = shoe.center[2] + shoe.size[2] * (0.01 + j * 0.095);
      ribbon(shoeSeam, shoe, [[shoe.center[0] - shoe.size[0] * 0.21, z - 0.004],
        [shoe.center[0], z + 0.003], [shoe.center[0] + shoe.size[0] * 0.21, z - 0.004]],
      ctx.role === 'swim' ? 0.0028 : 0.0035, { facing: 'up' });
    }
    ribbon(shoeSeam, shoe, [[shoe.center[0] - shoe.size[0] * 0.29, shoe.min[1] + 0.021],
      [shoe.center[0], shoe.min[1] + 0.016], [shoe.center[0] + shoe.size[0] * 0.29, shoe.min[1] + 0.021]], 0.003);
    patch(shoeSeam, shoe, shoe.center[0], shoe.center[1], 0.010, 0.028, { facing: '-z', cols: 1, rows: 2 });
  }
}

function basketball(ctx) {
  const { components: cs, torso: t, m, variant } = ctx, x = t.center[0];
  const ivoryParts = cs.filter(c => colorKey(c.color) === '218/204/175');
  const number = ivoryParts.find(c => c.size[0] > 0.11 && c.size[0] < 0.15 && c.size[1] > 0.09 && c.size[1] < 0.13 && c.center[1] < 1.25);
  patch(m.labels, number, number.center[0], number.center[1], number.size[0] * 0.90, number.size[1] * 0.91, { tile: variant, cols: 2, rows: 2 });
  const name = ivoryParts.find(c => c.size[0] > 0.07 && c.size[0] < 0.10 && c.center[1] < 1.3);
  patch(m.labels, name, name.center[0], name.center[1], name.size[0] * 0.92, name.size[1] * 0.90, { tile: variant, cols: 2, rows: 2 });
  patch(m.labels, t, x, t.center[1] - 0.008, t.size[0] * 0.38, t.size[1] * 0.50,
    { facing: '-z', tile: variant + 2, cols: 3, rows: 4 });

  // The two original ivory jersey stripes remain on their original faces.
  for (const stripe of ivoryParts.filter(c => c.size[1] > 0.20 && c.size[0] < 0.045)) {
    for (const s of [-1, 1]) patch(m.threadIvory, stripe, stripe.center[0] + s * stripe.size[0] * 0.30,
      stripe.center[1], 0.0018, stripe.size[1] * 0.86, { cols: 1, rows: 3 });
  }
  const waist = cs.filter(c => sameColor(c.color, t.color) && c.size[0] > 0.30 && c.size[1] < 0.26
    && c.center[1] < t.min[1]).sort((a, b) => volume(b) - volume(a))[0];
  if (waist) {
    const wy = waist.max[1] - 0.027;
    ribbon(m.thread, waist, [[x - 0.11, wy], [x, wy - 0.002], [x + 0.11, wy]], 0.0035);
    ribbon(m.ivory, waist, [[x - 0.005, wy - 0.005], [x - 0.012, wy - 0.035], [x - 0.006, wy - 0.045]], 0.0028);
    ribbon(m.ivory, waist, [[x + 0.005, wy - 0.005], [x + 0.015, wy - 0.032], [x + 0.010, wy - 0.041]], 0.0028);
  }
  for (const leg of cs.filter(c => sameColor(c.color, t.color) && c.size[1] > 0.32 && c.size[1] < 0.43 && c.center[1] < 0.8)) {
    const ly = leg.min[1] + 0.038;
    for (const d of [0, 0.005]) ribbon(m.thread, leg, [[leg.center[0] - leg.size[0] * 0.26, ly + d],
      [leg.center[0], ly + d - 0.003], [leg.center[0] + leg.size[0] * 0.26, ly + d]], 0.0019);
    patch(m.ivory, leg, leg.center[0] + leg.size[0] * 0.26, ly + 0.020, 0.018, 0.008, { cols: 1, rows: 1 });
  }
  const ball = cs.find(c => colorKey(c.color) === '154/108/62' && c.size[0] > 0.20);
  // Existing dark ball channels are retained. Pebbled leather, a stamped club
  // mark, and an inset inflation valve finish the original carried basketball.
  patch(m.labels, ball, ball.center[0] + 0.034, ball.center[1] + 0.026, 0.052, 0.037,
    { tile: 12, cols: 3, rows: 3, offset: 0.001 });
  const vx = ball.center[0] - 0.035, vy = ball.center[1] - 0.036;
  disk(m.slate, ball, vx, vy, 0.0065);
  disk(m.ball, ball, vx, vy, 0.0038, { offset: 0.0013 });
  disk(m.dark, ball, vx, vy, 0.0018, { offset: 0.0016, seg: 6 });
  for (const [dx, dy] of [[0.066, 0.028], [0.074, 0.006], [0.066, -0.016], [0.048, -0.030]]) {
    disk(m.dark, ball, ball.center[0] + dx, ball.center[1] + dy, 0.0017, { offset: 0.0012, seg: 6 });
  }
}

function guide(ctx) {
  const { components: cs, torso: t, m } = ctx, x = t.center[0];
  const fronts = cs.filter(c => sameColor(c.color, t.color) && c.size[2] < 0.05 && c.size[1] > 0.30);
  const ivoryParts = cs.filter(c => colorKey(c.color) === '218/204/175');
  const badge = ivoryParts.find(c => c.size[0] > 0.08 && c.size[0] < 0.10 && c.center[1] < t.max[1]);
  patch(m.labels, badge, badge.center[0], badge.center[1], badge.size[0] * 0.94, badge.size[1] * 0.90, { tile: 4, cols: 2, rows: 2 });
  // The vest panels, ivory reflective bands and slate straps all keep their
  // source colours. Add pocket construction, zips and tiny bartacks on top.
  for (const panel of fronts) {
    const px = panel.center[0], py = panel.min[1] + panel.size[1] * 0.27;
    const pocketW = panel.size[0] * 0.68, pocketH = panel.size[1] * 0.19;
    ribbon(m.thread, panel, [[px - pocketW / 2, py + pocketH / 2], [px - pocketW / 2, py - pocketH / 2],
      [px + pocketW / 2, py - pocketH / 2], [px + pocketW / 2, py + pocketH / 2]], 0.0025);
    patch(m.slate, panel, px, py + pocketH * 0.42, pocketW * 0.86, 0.0035, { cols: 2, rows: 1 });
    patch(m.ivory, panel, px + pocketW * 0.28, py + pocketH * 0.40, 0.007, 0.017, { cols: 1, rows: 1, offset: 0.0013 });
    for (const side of [-1, 1]) disk(m.ivory, panel, px + side * pocketW * 0.44, py - pocketH * 0.39, 0.0026);
  }
  ribbon(m.thread, t, [[x, t.max[1] - 0.10], [x, t.center[1]], [x, t.min[1] + 0.07]], 0.0035);
  patch(m.slate, t, x + 0.006, t.max[1] - 0.11, 0.011, 0.023, { cols: 1, rows: 1 });
  patch(m.ivory, t, x + 0.006, t.max[1] - 0.109, 0.004, 0.010, { cols: 1, rows: 1, offset: 0.0013 });
  for (const band of ivoryParts.filter(c => c.size[0] > 0.30 && c.size[1] < 0.035)) {
    for (const s of [-1, 1]) patch(m.threadIvory, band, band.center[0], band.center[1] + s * band.size[1] * 0.30,
      band.size[0] * 0.92, 0.0016, { cols: 4, rows: 1 });
  }

  const pack = ivoryParts.find(c => c.center[2] < t.center[2] - 0.12 && c.size[0] > 0.29 && c.size[1] > 0.30);
  const pocket = ivoryParts.find(c => c.center[2] < pack.center[2] - 0.06 && c.size[0] > 0.20 && c.size[1] > 0.12);
  const py = pack.max[1] - pack.size[1] * 0.15;
  ribbon(m.threadIvory, pack, [[x - pack.size[0] * 0.36, py - 0.018], [x - pack.size[0] * 0.30, py],
    [x + pack.size[0] * 0.30, py], [x + pack.size[0] * 0.36, py - 0.018]], 0.004, { facing: '-z' });
  patch(m.labels, pack, x, pack.max[1] - 0.060, 0.125, 0.057, { facing: '-z', tile: 10, cols: 2, rows: 2 });
  patch(m.labels, pocket, x, pocket.center[1], pocket.size[0] * 0.70, pocket.size[1] * 0.78,
    { facing: '-z', tile: 5, cols: 3, rows: 3 });
  for (const s of [-1, 1]) {
    ribbon(m.threadIvory, pocket, [[x + s * pocket.size[0] * 0.43, pocket.max[1] - 0.018],
      [x + s * pocket.size[0] * 0.43, pocket.min[1] + 0.018]], 0.003, { facing: '-z' });
    patch(m.slate, pack, x + s * pack.size[0] * 0.32, pack.min[1] + 0.032, 0.023, 0.017,
      { facing: '-z', cols: 1, rows: 1 });
    patch(m.ivory, pack, x + s * pack.size[0] * 0.32, pack.min[1] + 0.032, 0.014, 0.007,
      { facing: '-z', cols: 1, rows: 1, offset: 0.0014 });
  }
  // Double-stitched backpack side gussets and a shallow front pocket zip make
  // the carried pack feel assembled without changing its original ivory face.
  for (const s of [-1, 1]) {
    ribbon(m.threadIvory, pack, [[x + s * pack.size[0] * 0.42, pack.max[1] - 0.10],
      [x + s * pack.size[0] * 0.42, pack.center[1]], [x + s * pack.size[0] * 0.42, pack.min[1] + 0.07]],
    0.0028, { facing: '-z' });
  }
  ribbon(m.slate, pocket, [[x - pocket.size[0] * 0.27, pocket.max[1] - 0.025],
    [x, pocket.max[1] - 0.020], [x + pocket.size[0] * 0.27, pocket.max[1] - 0.025]], 0.0025, { facing: '-z' });
  disk(m.ivory, pocket, x + pocket.size[0] * 0.30, pocket.max[1] - 0.025, 0.003, { facing: '-z' });
  const straps = cs.filter(c => colorKey(c.color) === '85/109/118');
  for (const strap of straps) {
    patch(m.ivory, strap, strap.center[0], t.center[1] + 0.035, 0.019, 0.024, { cols: 1, rows: 1 });
    patch(m.slate, strap, strap.center[0], t.center[1] + 0.035, 0.012, 0.012, { cols: 1, rows: 1, offset: 0.0014 });
  }

  const hat = cs.find(c => colorKey(c.color) === '177/144/82' && c.size[1] > 0.10);
  const hy = hat.min[1] + hat.size[1] * 0.28;
  ribbon(m.hatThread, hat, [[x - hat.size[0] * 0.30, hy + 0.008], [x, hy], [x + hat.size[0] * 0.30, hy + 0.008]], 0.011);
  ribbon(m.hatThread, hat, [[x - hat.size[0] * 0.30, hy + 0.008], [x, hy], [x + hat.size[0] * 0.30, hy + 0.008]], 0.009, { facing: '-z' });
  patch(m.labels, hat, x, hy + 0.014, 0.050, 0.034, { tile: 11, cols: 2, rows: 2, offset: 0.0016 });
  for (const s of [-1, 1]) {
    disk(m.hatThread, hat, x + s * 0.073, hy + 0.052, 0.0045);
    disk(m.ivory, hat, x + s * 0.073, hy + 0.052, 0.0022, { offset: 0.0013 });
  }
  const brim = cs.find(c => colorKey(c.color) === '177/144/82' && c.size[1] < 0.03);
  for (const s of [-1, 1]) ribbon(m.hatThread, brim,
    [[x + s * 0.10, brim.center[2] + 0.13], [x + s * 0.07, brim.center[2] + 0.17],
      [x + s * 0.02, brim.center[2] + 0.18]], 0.0018, { facing: 'up' });

  const stick = cs.find(c => colorKey(c.color) === '154/108/62' && c.size[1] > 0.90);
  const gripY = stick.max[1] - 0.10;
  for (let i = 0; i < 5; i++) patch(m.woodThread, stick, stick.center[0], gripY - i * 0.014,
    stick.size[0] * 0.90, 0.004, { cols: 1, rows: 1 });
  cylinder(m.slate, stick.center[0], stick.min[1] + 0.016, stick.center[2], stick.size[0] * 0.49,
    0.032, { seg: 8, axis: 'y', res: 4 });
  patch(m.ivory, stick, stick.center[0], stick.min[1] + stick.size[1] * 0.40, stick.size[0] * 0.70, 0.017,
    { cols: 1, rows: 1 });

  for (const leg of cs.filter(c => colorKey(c.color) === '25/38/50' && c.size[1] > 0.70)) {
    ribbon(m.slate, leg, [[leg.center[0], leg.max[1] - 0.13], [leg.center[0], leg.center[1]],
      [leg.center[0], leg.min[1] + 0.10]], 0.0022);
    const ly = leg.min[1] + 0.038;
    ribbon(m.slate, leg, [[leg.center[0] - leg.size[0] * 0.26, ly], [leg.center[0], ly - 0.002],
      [leg.center[0] + leg.size[0] * 0.26, ly]], 0.0024);
  }
}

function swimmer(ctx) {
  const { components: cs, torso: t, m, variant } = ctx, x = t.center[0];
  patch(m.labels, t, x - 0.057, t.center[1] + 0.050, 0.106, 0.071, { tile: 6 + variant, cols: 3, rows: 3 });
  // Fine flatlock side seams and the rear yoke follow the original suit, rather
  // than adding layers that would thicken the slim source body.
  for (const side of [-1, 1]) {
    const sx = x + side * t.size[0] * 0.33;
    ribbon(m.thread, t, [[sx, t.max[1] - 0.11], [sx - side * 0.012, t.center[1]],
      [sx - side * 0.019, t.min[1] + 0.065]], 0.0025);
    ribbon(m.thread, t, [[sx - side * 0.006, t.max[1] - 0.11], [sx - side * 0.018, t.center[1]],
      [sx - side * 0.025, t.min[1] + 0.065]], 0.0015);
  }
  ribbon(m.thread, t, [[x - 0.13, t.max[1] - 0.10], [x, t.max[1] - 0.12], [x + 0.13, t.max[1] - 0.10]],
    0.0028, { facing: '-z' });
  patch(m.labels, t, x, t.center[1] + 0.02, 0.090, 0.067, { facing: '-z', tile: 14 + variant, cols: 3, rows: 3 });
  for (const leg of cs.filter(c => sameColor(c.color, t.color) && c.size[1] > 0.34 && c.size[1] < 0.43 && c.center[1] < 0.8)) {
    const ly = leg.min[1] + 0.036;
    for (const d of [0, 0.005]) ribbon(m.thread, leg, [[leg.center[0] - leg.size[0] * 0.26, ly + d],
      [leg.center[0], ly + d - 0.003], [leg.center[0] + leg.size[0] * 0.26, ly + d]], 0.0018);
  }

  const cap = cs.find(c => sameColor(c.color, t.color) && c.center[1] > 1.6 && c.size[1] > 0.12);
  const cy = cap.min[1] + 0.043;
  patch(m.labels, cap, cap.center[0], cy + 0.005, 0.058, 0.036, { tile: 14 + variant, cols: 3, rows: 2 });
  for (const side of [-1, 1]) {
    ribbon(m.thread, cap, [[cap.center[0] + side * 0.054, cap.max[1] - 0.026],
      [cap.center[0] + side * 0.070, cap.center[1]], [cap.center[0] + side * 0.074, cap.min[1] + 0.020]], 0.0025);
  }
  ribbon(m.thread, cap, [[cap.center[0] - 0.080, cy - 0.017], [cap.center[0], cy - 0.022],
    [cap.center[0] + 0.080, cy - 0.017]], 0.0025, { facing: '-z' });

  const lenses = cs.filter(c => colorKey(c.color) === '124/177/188');
  for (const lens of lenses) {
    const lx = lens.center[0], ly = lens.center[1], w = lens.size[0] * 0.76, h = lens.size[1] * 0.62;
    ribbon(m.ivory, lens, [[lx - w * 0.43, ly - h * 0.20], [lx - w * 0.45, ly + h * 0.20],
      [lx - w * 0.24, ly + h * 0.42], [lx + w * 0.24, ly + h * 0.42], [lx + w * 0.45, ly + h * 0.20]], 0.0018);
    ribbon(m.lensHighlight, lens, [[lx - 0.007, ly + 0.004], [lx + 0.002, ly - 0.005]], 0.0032,
      { offset: 0.0013 });
  }

  const board = cs.find(c => colorKey(c.color) === '218/204/175' && c.size[0] > 0.20 && c.size[1] > 0.25);
  patch(m.labels, board, board.center[0], board.center[1] - 0.022, board.size[0] * 0.77, board.size[1] * 0.67,
    { tile: 8 + variant, cols: 3, rows: 4 });
  const by = board.max[1] - 0.029;
  ribbon(m.threadIvory, board, [[board.center[0] - 0.046, by], [board.center[0] - 0.042, by + 0.007],
    [board.center[0] + 0.042, by + 0.007], [board.center[0] + 0.046, by]], 0.004);
  for (const side of [-1, 1]) patch(m.threadIvory, board, board.center[0] + side * board.size[0] * 0.43,
    board.center[1] - 0.008, 0.0023, board.size[1] * 0.70, { cols: 1, rows: 3 });
  for (const side of [-1, 1]) {
    const clipX = board.center[0] + side * board.size[0] * 0.32;
    patch(m.slate, board, clipX, board.max[1] - 0.026, 0.018, 0.014, { cols: 1, rows: 1 });
    patch(m.threadIvory, board, clipX, board.max[1] - 0.030, 0.010, 0.005, { cols: 1, rows: 1, offset: 0.0012 });
  }
}

function exactCatalog(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  if (scale.some(s => Math.abs(s - 1) > 0.025)) throw Error(`${row.short}: detail changes source proportions by more than 2.5%`);
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
    p.box = {
      min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))),
    };
  }
  return scale;
}

export default async function make(row) {
  if (!SHORTS.includes(row.short)) throw Error(`Unknown prp219 figure ${row.short}`);
  const { components } = readOriginal(row.short), torso = torsoOf(components);
  const role = row.short.includes('basketball') ? 'basketball' : row.short.includes('hiking') ? 'guide' : 'swim';
  const variant = row.short.includes('-002-') ? 1 : 0;
  const materials = [], byMaterial = new Map();
  const mat = (name, color, texture) => {
    const key = `${colorKey(color)}:${texture ?? ''}`;
    if (!byMaterial.has(key)) {
      byMaterial.set(key, materials.length);
      materials.push({ name, color: [...color, 1], ...(texture === undefined ? {} : { texture }) });
    }
    return byMaterial.get(key);
  };
  const sourceColor = key => components.find(c => colorKey(c.color) === key)?.color;
  const ivory = sourceColor('218/204/175');
  const slate = sourceColor('85/109/118') || PALETTE.navy.map(v => v / 255);
  const dark = sourceColor('25/38/50');
  const wood = sourceColor('154/108/62') || PALETTE.sand.map(v => v / 255);
  const hat = sourceColor('177/144/82') || torso.color;
  const m = {
    ivory: mat('Original ivory trim', ivory),
    dark: mat('Original dark equipment', dark),
    slate: mat('Matte slate small fittings', slate),
    thread: mat('Source-hue cloth stitching', torso.color.map(v => v * 0.79)),
    threadIvory: mat('Ivory stitching and molded recesses', ivory.map(v => v * 0.78)),
    woodThread: mat('Original wood grip scoring', wood.map(v => v * 0.68)),
    hatThread: mat('Original tan hat stitching', hat.map(v => v * 0.77)),
    ball: mat('Original basketball leather', wood, 3),
    lensHighlight: mat('Opaque goggle highlight', PALETTE.sky.map(v => v / 255)),
  };
  m.labels = materials.length;
  materials.push({ name: 'Shared Korean sports and trail markings', texture: 1 });

  const originals = [];
  for (const c of components) {
    const uniform = sameColor(c.color, torso.color);
    const isBall = role === 'basketball' && colorKey(c.color) === '154/108/62';
    const isWood = role === 'guide' && colorKey(c.color) === '154/108/62';
    const isHat = role === 'guide' && colorKey(c.color) === '177/144/82';
    const isPants = role === 'guide' && colorKey(c.color) === '25/38/50' && c.center[1] < 1;
    const texture = isBall ? 3 : isWood ? 2 : uniform || isHat || isPants ? 0 : undefined;
    const material = mat(`Original ${colorKey(c.color)}${texture === undefined ? '' : ' material finish'}`, c.color, texture);
    const unique = new Set(c.sourceIndices.map(i => c.positions[i].map(v => v.toFixed(5)).join(','))).size;
    let p;
    if (unique === 8) {
      const radius = Math.min(0.010, ...c.size.map(v => v * 0.19));
      p = roundedBox(material, ...c.center, ...[c.size[0], c.size[1], c.size[2]], radius, opt);
    } else {
      p = sourcePart(c, material); allParts().push(p);
    }
    originals.push({ component: c, part: p });
  }
  const ctx = { row, components, torso, role, variant, m };
  commonFinish(ctx);
  if (role === 'basketball') basketball(ctx);
  else if (role === 'guide') guide(ctx);
  else swimmer(ctx);

  const scale = exactCatalog(row);
  // Every original piece, including hands, hair, carried gear and very small
  // feet, remains at its measured source size to far tighter than the 3% rule.
  for (const { component: c, part: p } of originals) for (let k = 0; k < 3; k++) {
    const size = p.box.max[k] - p.box.min[k];
    if (Math.abs(size - c.size[k]) > Math.max(0.0002, c.size[k] * 0.03)) {
      throw Error(`${row.short}: original component ${colorKey(c.color)} exceeds 3% bounds tolerance`);
    }
  }
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  const maps = await textures();
  if (maps.length > 6) throw Error(`${row.short}: texture budget exceeded`);
  console.log(`${row.short}: ${points} POSITION points; ${maps.length} textures; source fit ${scale.map(s => s.toFixed(5)).join(' / ')}`);
  return { materials, textures: maps, bake: { rays: 32, far: 0.032, strength: 0.12 } };
}
