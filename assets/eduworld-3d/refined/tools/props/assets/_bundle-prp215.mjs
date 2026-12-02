// Six source-fitted media/archive figures. One implementation retains both
// variants' individual colours, body proportions, arm poses and carried items.
import { allParts, box, roundedBox, cylinder, decal, writeGlb } from '../../kit.mjs';
import { PALETTE, drawing, fabricTexture, paintTexture } from '../../style.mjs';
import { readOriginal, sourcePart, surface, fitCatalog, colorKey } from './_bundle-prp215-source.mjs';

const rgb = c => c.map(v => v / 255);
const shade = (c, s) => c.map(v => Math.min(1, v * s));
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const linear = v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;

function labelAtlas() {
  const paper = hex(PALETTE.ivory), ink = hex(PALETTE.navy), accent = hex(PALETTE.teal), gold = hex(PALETTE.brass);
  const titles = ['기록 보관', '자료 취급', '자료 상자', '기록실', '무대 조명', '안전', '조명팀', '채널 점검', 'TG', '취재 수첩', '방송', '취재 중', '기록', '조명', '음성 기록', '보존 자료'];
  const subs = ['A-01 · 2026', '위로 ↑', '열람 후 반납', 'ARCHIVE', 'CH 01—04', 'LIGHTING', 'STAGE CREW', 'LEVEL / CUE', 'NEWS', '현장 기록 01', 'PRESS', 'REPORT', '자료 담당', '무대 스태프', 'REC / MIC 01', '분류 · 보관'];
  const cells = titles.map((title, i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    const barcode = i === 0 || i === 15;
    const bars = Array.from({ length: 28 }, (_, k) => `<rect x="${19 + k * 3.25}" y="89" width="${k % 4 === 0 ? 2.2 : 1.1}" height="${k % 5 === 0 ? 21 : 17}" fill="${ink}"/>`).join('');
    const lines = i === 9 ? [83, 95, 107].map(v => `<path d="M20 ${v}h88" stroke="${accent}" stroke-width="1.6"/>`).join('') : '';
    return `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="${paper}"/><rect x="6" y="6" width="116" height="116" rx="8" fill="none" stroke="${accent}" stroke-width="3"/><path d="M17 23h94" stroke="${gold}" stroke-width="5"/><text x="64" y="57" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${title.length > 4 ? 20 : i === 8 ? 43 : 25}" fill="${ink}">${title}</text><text x="64" y="${barcode || i === 9 ? 77 : 94}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i === 8 ? 22 : 13}" fill="${ink}">${subs[i]}</text>${barcode ? bars : lines}</g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells}</svg>`, 512, 512);
}

// Small surface patches are also used for stitches and shoe laces. Subdivision
// keeps them in contact with the existing curved mesh, without a floating box.
function patch(c, material, a, b, w, h, { tile, back = false, up = false, rows = 2, cols = 2, offset = 0.0008 } = {}) {
  const p = decal(material, 0, 0, 0, w, h, up ? 'up' : back ? '-z' : '+z');
  p.positions = []; p.normals = []; p.uvs = []; p.indices = [];
  for (let y = 0; y <= rows; y++) for (let x = 0; x <= cols; x++) {
    const u = x / cols, v = y / rows;
    const aa = a + (up || !back ? u - 0.5 : 0.5 - u) * w;
    const bb = b + (up ? 0.5 - v : v - 0.5) * h;
    const at = surface(c, aa, bb, up ? 1 : 2, back) + (back ? -offset : offset);
    p.positions.push(...(up ? [aa, at, bb] : [aa, bb, at]));
    p.normals.push(...(up ? [0, 1, 0] : [0, 0, back ? -1 : 1]));
    const tu = tile === undefined ? u : (tile % 4 + 0.025 + 0.95 * u) / 4;
    const tv = tile === undefined ? 1 - v : (Math.floor(tile / 4) + 0.025 + 0.95 * (1 - v)) / 4;
    p.uvs.push(tu, tv);
  }
  for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
    const k = y * (cols + 1) + x;
    p.indices.push(k, k + 1, k + cols + 2, k, k + cols + 2, k + cols + 1);
  }
  const min = [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k)));
  p.box = { min, max };
  return p;
}

function atlasUV(p, tile) {
  p.uvs = p.uvs.map((v, i) => ((i % 2 ? Math.floor(tile / 4) : tile % 4) + 0.025 + 0.95 * v) / 4);
  return p;
}

export default async function make(row) {
  const { components } = readOriginal(row.short);
  const role = row.short.includes('archive-records-worker') ? 'archive' : row.short.includes('stage-lighting-technician') ? 'stage' : 'reporter';
  const active = row.short.includes('-002-');
  const shirt = components.filter(c => c.size[0] > 0.36 && c.size[1] > 0.40 && c.size[1] < 0.58 && c.center[1] > 0.95 && c.center[1] < 1.30)
    .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  if (!shirt) throw Error(`${row.short}: original torso not identified`);
  const pants = components.find(c => c.center[1] > 0.3 && c.center[1] < 0.8 && c.size[1] > 0.5);
  const materialMap = new Map(), materials = [];
  // Shared neutral material textures are compensated in linear space, so the
  // average visible colour is each ORIGINAL's colour rather than a new tint.
  const neutral = PALETTE.white.map(v => linear(v / 255));
  const mat = (color, finish = -1) => {
    const key = color.map(v => v.toFixed(5)).join('/') + ':' + finish;
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      materials.push({ name: `${finish < 0 ? 'source/ink' : finish === 0 ? 'source/woven' : 'source/matte'} ${colorKey(color)}`,
        color: [...color.map((v, k) => finish < 0 ? v : Math.min(1, v / neutral[k])), 1], ...(finish < 0 ? {} : { texture: finish }) });
    }
    return materialMap.get(key);
  };
  const same = (c, values) => colorKey(c.color) === values;
  const shirtColor = colorKey(shirt.color), pantColor = colorKey(pants.color);
  for (const [index, c] of components.entries()) {
    const cloth = same(c, shirtColor) || same(c, pantColor) && c.center[1] > 0.15 && c.center[1] < 1.0;
    const craft = same(c, '154/108/62') || same(c, '177/149/100') || same(c, pantColor) && c.center[1] < 0.15;
    const foam = role === 'reporter' && same(c, pantColor) && c.size[0] > 0.09 && c.center[1] > 1.05;
    const material = mat(c.color, cloth || foam ? 0 : craft ? 1 : -1);
    const soften = c.sourceIndices.length === 36 && c.size[0] > 0.06 && c.size[1] > 0.03 && c.size[2] > 0.015;
    const part = soften ? roundedBox(material, ...c.center, c.size[0], c.size[1], c.size[2], Math.min(0.004, Math.min(...c.size) * 0.15), { seg: 1, res: 2, uv: 0.085 }) : sourcePart(c, material);
    if (!soften) allParts().push(part);
    part.sourceIndex = index;
  }
  const ivory = mat(rgb(PALETTE.ivory)), steel = mat(rgb(PALETTE.steel)), brass = mat(rgb(PALETTE.brass));
  const ink = mat(rgb(PALETTE.navy)), stitch = mat(shade(shirt.color, 0.81));
  const labels = materials.length;
  materials.push({ name: 'Shared Korean staff, case and equipment printing', texture: 2 });
  const textures = [await fabricTexture(PALETTE.white, { seed: 215, size: 128 }), await paintTexture(PALETTE.white, { seed: 215, size: 128, chips: 1 }), await labelAtlas()];
  const label = (c, x, y, w, h, tile, back = false) => patch(c, labels, x, y, w, h, { tile, back });
  const line = (c, x, y, w, h, material = stitch, back = false) => patch(c, material, x, y, w, h, { back, rows: h > 0.10 ? 6 : 1, cols: w > 0.10 ? 6 : 1 });
  const bolt = (c, x, y, r = 0.003, material = brass) => cylinder(material, x, y, surface(c, x, y) + 0.0014, r, 0.002, { axis: 'z', seg: 6, res: 1 });

  // Print on the original projecting chest ID, which is in front of the vest,
  // collar and lanyard; a label on the torso itself would be hidden behind them.
  const badge = components.find(c => same(c, '218/204/175') && c.size[0] > 0.08 && c.size[0] < 0.10 && c.size[1] > 0.055 && c.size[1] < 0.075 && c.size[2] < 0.02);
  if (badge) {
    label(badge, badge.center[0], badge.center[1], badge.size[0] * 0.83, badge.size[1] * 0.74, role === 'archive' ? 12 : role === 'stage' ? 13 : 10);
    line(badge, badge.center[0], badge.max[1] - 0.005, 0.023, 0.002, steel);
  }
  const backY = shirt.max[1] - 0.10;
  line(shirt, shirt.center[0], backY, shirt.size[0] * 0.69, 0.0024, stitch, true);
  line(shirt, shirt.center[0], shirt.center[1] - 0.08, 0.0018, shirt.size[1] * 0.40, stitch, true);
  label(shirt, shirt.center[0], shirt.center[1] + 0.027, 0.145, 0.048, role === 'archive' ? 3 : role === 'stage' ? 6 : 11, true);
  // Fine back hem and a same-colour hanging-loop stitch beneath the collar.
  line(shirt, shirt.center[0], shirt.min[1] + 0.028, shirt.size[0] * 0.62, 0.002, stitch, true);
  for (const side of [-1, 1]) line(shirt, shirt.center[0] + side * 0.011, shirt.max[1] - 0.065, 0.0018, 0.022, stitch, true);
  // A matched pair of tidy cuff bars and elbow reinforcement seams follows
  // each source sleeve without adding bulk to the pose.
  const sleeves = components.filter(c => colorKey(c.color) === shirtColor && c.size[0] > 0.07 && c.size[0] < 0.20 && c.size[1] > 0.19 && c.size[1] < 0.40 && c.center[1] > 0.88 && c.center[1] < 1.38);
  for (const sleeve of sleeves) {
    for (const y of [sleeve.min[1] + 0.034, sleeve.min[1] + 0.043]) line(sleeve, sleeve.center[0], y, sleeve.size[0] * 0.46, 0.0018, stitch);
    line(sleeve, sleeve.center[0], sleeve.center[1] - sleeve.size[1] * 0.16, sleeve.size[0] * 0.29, 0.0015, stitch, true);
  }

  const pantStitch = mat(shade(pants.color, 1.19));
  const legs = components.filter(c => same(c, pantColor) && c.center[1] > 0.3 && c.center[1] < 0.8 && c.size[1] > 0.5);
  for (const leg of legs) {
    const x = leg.center[0] + Math.sign(leg.center[0] - shirt.center[0] || 1) * leg.size[0] * 0.12;
    line(leg, x, leg.center[1], 0.0019, leg.size[1] * 0.70, pantStitch);
    line(leg, leg.center[0], leg.min[1] + 0.056, leg.size[0] * 0.38, 0.002, pantStitch);
  }
  const shoes = components.filter(c => same(c, pantColor) && c.center[1] < 0.15 && c.size[0] > 0.10 && c.size[1] > 0.10);
  for (const shoe of shoes) {
    for (let i = 0; i < 3; i++) patch(shoe, ivory, shoe.center[0], shoe.center[2] + shoe.size[2] * (0.10 + i * 0.075), shoe.size[0] * 0.29, 0.004, { up: true, rows: 1 });
    line(shoe, shoe.center[0], shoe.min[1] + 0.023, shoe.size[0] * 0.65, 0.003, mat(shade(shoe.color, 0.77)));
  }

  if (role === 'archive') {
    const carton = components.find(c => same(c, '154/108/62') && c.size[0] > 0.3 && c.size[1] > 0.20);
    const lid = components.find(c => same(c, '218/204/175') && c.size[0] > 0.35 && c.size[1] < 0.05);
    if (!carton || !lid) throw Error(`${row.short}: original archive case missing`);
    const kraft = mat(shade(carton.color, 0.82)), rim = mat(shade(carton.color, 1.08));
    label(carton, carton.center[0], carton.center[1] + 0.012, 0.172, 0.081, 0);
    for (const side of [-1, 1]) {
      const x = carton.center[0] + side * carton.size[0] * 0.40;
      line(carton, x, carton.center[1], 0.0025, carton.size[1] * 0.77, rim);
      roundedBox(kraft, x, carton.center[1] + 0.052, carton.max[2] + 0.0009, 0.031, 0.012, 0.002, 0.003, { seg: 1, res: 1 });
      bolt(carton, x, carton.center[1] - 0.062, 0.0031);
    }
    line(carton, carton.center[0], carton.max[1] - 0.014, carton.size[0] * 0.88, 0.003, kraft);
    line(carton, carton.center[0], carton.min[1] + 0.016, carton.size[0] * 0.86, 0.0024, rim);
    // Little paper-reinforced carry slots and flap scores on the exposed side.
    for (const side of [-1, 1]) {
      const x = carton.center[0] + side * carton.size[0] * 0.28;
      roundedBox(kraft, x, carton.center[1] + 0.026, carton.max[2] + 0.0012, 0.039, 0.018, 0.0022, 0.008, { seg: 1, res: 1 });
      box(mat(shade(carton.color, 0.63)), x, carton.center[1] + 0.026, carton.max[2] + 0.0025, 0.022, 0.005, 0.001);
    }
    atlasUV(decal(labels, carton.max[0] + 0.0008, carton.center[1], carton.center[2], 0.127, 0.067, '+x'), 15);
    atlasUV(decal(labels, carton.min[0] - 0.0008, carton.center[1], carton.center[2], 0.11, 0.057, '-x'), 1);
    patch(lid, labels, lid.center[0], lid.center[2] - 0.015, 0.12, 0.064, { tile: 2, up: true });
    patch(lid, mat(shade(lid.color, 0.89)), lid.center[0], lid.center[2], 0.0022, lid.size[2] * 0.78, { up: true, rows: 4, cols: 1 });
    // Retain the ivory coat tails and blue suspender/lanyard strips.
    for (const tail of components.filter(c => same(c, shirtColor) && c.size[1] > 0.30 && c.size[1] < 0.40 && c.size[0] > 0.18)) {
      line(tail, tail.center[0], tail.min[1] + 0.022, tail.size[0] * 0.80, 0.002, stitch);
      line(tail, tail.center[0], tail.min[1] + 0.022, tail.size[0] * 0.80, 0.002, stitch, true);
    }
  }

  if (role === 'stage') {
    const board = components.find(c => same(c, '218/204/175') && c.size[0] > 0.3 && c.size[1] > 0.23 && c.size[1] < 0.32 && c.center[2] > 0.15);
    if (!board) throw Error(`${row.short}: original lighting controls missing`);
    label(board, board.center[0], board.max[1] - 0.050, 0.164, 0.032, 4);
    const rails = components.filter(c => same(c, '85/109/118') && c.size[0] > 0.2 && c.size[1] < 0.012 && c.center[2] > board.center[2]);
    rails.forEach((rail, i) => {
      const x = rail.center[0] + (i % 2 ? 0.041 : -0.044), z = rail.max[2] + 0.003;
      roundedBox(steel, x, rail.center[1], z, 0.020, 0.014, 0.006, 0.002, { seg: 1, res: 1 });
      box(brass, x, rail.center[1], z + 0.0032, 0.0025, 0.009, 0.001);
      for (let k = -3; k <= 3; k++) line(board, board.center[0] + k * 0.030, rail.center[1] - 0.011, 0.0015, k % 2 ? 0.003 : 0.005, ink);
    });
    // Four recessed status pips and their printed channel ticks sit on the
    // lower face of the original ivory console, clear of its headline label.
    for (let i = 0; i < 4; i++) {
      const x = board.center[0] + (i - 1.5) * 0.030, y = board.min[1] + 0.026;
      const z = surface(board, x, y) + 0.0022;
      const lampColor = i === 0 ? mat(rgb(PALETTE.mint)) : i === 3 ? mat(rgb(PALETTE.peach)) : steel;
      cylinder(brass, x, y, z, 0.008, 0.003, { axis: 'z', seg: 8, res: 1 });
      cylinder(lampColor, x, y, z + 0.002, 0.0048, 0.002, { axis: 'z', seg: 8, res: 1 });
      line(board, x, y - 0.013, 0.013, 0.0015, ink);
    }
    const knobs = components.filter(c => same(c, shirtColor) && c.size[0] > 0.025 && c.size[0] < 0.04 && c.size[1] < 0.02 && c.center[2] > board.max[2]);
    for (const knob of knobs) {
      patch(knob, ivory, knob.center[0], knob.center[2] + 0.004, 0.0022, 0.011, { up: true, rows: 2, cols: 1 });
      line(board, knob.center[0], knob.center[1] - 0.022, 0.019, 0.002, ink);
    }
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) bolt(board, board.center[0] + sx * board.size[0] * 0.44, board.center[1] + sy * board.size[1] * 0.43, 0.0032);
    const helmet = components.find(c => same(c, '177/149/100') && c.size[1] > 0.1);
    label(helmet, helmet.center[0], helmet.center[1] - 0.018, 0.064, 0.029, 5);
    for (const side of [-1, 1]) for (let i = 0; i < 2; i++) line(helmet, helmet.center[0] + side * (0.075 + i * 0.012), helmet.center[1] - 0.014, 0.0025, 0.015, mat(shade(helmet.color, 0.76)));
    const belt = components.find(c => same(c, '154/108/62') && c.size[0] > 0.3 && c.size[1] < 0.08);
    if (belt) {
      const z = belt.max[2] + 0.002;
      roundedBox(brass, belt.center[0], belt.center[1], z, 0.046, 0.035, 0.004, 0.004, { seg: 1, res: 1 });
      box(mat(shade(belt.color, 0.70)), belt.center[0], belt.center[1], z + 0.0022, 0.029, 0.020, 0.001);
    }
    for (const pouch of components.filter(c => same(c, '154/108/62') && c.size[1] > 0.10 && c.size[1] < 0.20 && c.size[0] > 0.04 && c.size[0] < 0.15)) {
      const leatherStitch = mat(shade(pouch.color, 1.25));
      for (const side of [-1, 1]) line(pouch, pouch.center[0] + side * pouch.size[0] * 0.36, pouch.center[1], 0.0018, pouch.size[1] * 0.75, leatherStitch);
      line(pouch, pouch.center[0], pouch.min[1] + 0.015, pouch.size[0] * 0.72, 0.002, leatherStitch);
      line(pouch, pouch.center[0], pouch.max[1] - 0.013, pouch.size[0] * 0.70, 0.006, mat(shade(pouch.color, 0.63)));
      if (pouch.size[0] > 0.1) bolt(pouch, pouch.center[0], pouch.center[1] + 0.024, 0.004);
    }
  }

  if (role === 'reporter') {
    const notes = components.find(c => same(c, '154/108/62') && c.size[0] > 0.08 && c.size[0] < 0.18 && c.size[1] > 0.14 && c.size[1] < 0.21);
    const shaft = components.find(c => same(c, '154/108/62') && c.size[1] > 0.26 && c.size[0] < 0.06);
    const foam = components.find(c => same(c, pantColor) && c.size[0] > 0.09 && c.size[0] < 0.14 && c.center[1] > 1.05);
    if (!notes || !shaft || !foam) throw Error(`${row.short}: original reporter notebook/microphone missing`);
    const leatherStitch = mat(shade(notes.color, 1.22));
    label(notes, notes.center[0], notes.center[1] + 0.018, 0.091, 0.052, 9);
    for (const side of [-1, 1]) line(notes, notes.center[0] + side * notes.size[0] * 0.40, notes.center[1], 0.0016, notes.size[1] * 0.76, leatherStitch);
    line(notes, notes.center[0], notes.min[1] + 0.015, notes.size[0] * 0.78, 0.0022, leatherStitch);
    for (let i = -1; i <= 1; i++) bolt(notes, notes.center[0] + i * 0.028, notes.max[1] - 0.010, 0.0027);
    for (let i = 0; i < 2; i++) line(notes, notes.center[0], notes.min[1] + 0.039 + i * 0.012, notes.size[0] * 0.53, 0.0013, mat(shade(notes.color, 0.78)));
    for (const y of [shaft.center[1] - 0.035, shaft.center[1] + 0.046]) cylinder(brass, shaft.center[0], y, shaft.center[2], shaft.size[0] * 0.48, 0.004, { seg: 8, res: 1 });
    for (let iy = -1; iy <= 1; iy++) for (let ix = -1; ix <= 1; ix++) {
      const x = foam.center[0] + ix * 0.014, y = foam.center[1] + 0.019 + iy * 0.013;
      patch(foam, mat(shade(foam.color, 1.65)), x, y, 0.0028, 0.0032, { rows: 1, cols: 1 });
    }
    label(foam, foam.center[0], foam.center[1] - 0.025, 0.034, 0.022, 8);
    const tie = components.find(c => same(c, '85/109/118') && c.size[1] > 0.16 && c.size[0] < 0.06);
    if (tie) {
      const y = tie.center[1] - 0.021;
      box(brass, tie.center[0], y, tie.max[2] + 0.0015, tie.size[0] * 0.86, 0.006, 0.002);
      line(tie, tie.center[0], tie.center[1] + 0.035, 0.0022, tie.size[1] * 0.32, mat(shade(tie.color, 1.16)));
    }
  }

  const points = fitCatalog(row, components);
  const bytes = writeGlb(materials, textures).length;
  if (textures.length > 6 || bytes > 300 * 1024) throw Error(`${row.short}: hard budget exceeded: ${bytes} bytes / ${textures.length} textures`);
  console.log(`${row.short}: ${points} POSITION points, ${textures.length} textures, ${(bytes / 1024).toFixed(1)} KB; all ${components.length} original part bounds retained`);
  return { materials, textures, bake: { rays: 32, far: 0.035, strength: 0.10 } };
}
