// Food inspectors, chefs and bakers. The original per-model meshes, pose,
// carried equipment and vertex colours remain authoritative; this adds small
// workwear and equipment details fitted to those exact source surfaces.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';
import { readOriginal, sourcePart } from './_bundle-prp191-source.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const round = (m, x, y, z, w, h, d, r = 0.002) => roundedBox(m, x, y, z, w, h, d, Math.min(r, w * 0.44, h * 0.44, d * 0.44), { seg: 1, res: 8, uv: 0.08 });
const flat = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { res: 8, uv: 0.08 });
const disk = (m, x, y, z, radius, length, axis = 'z') => cylinder(m, x, y, z, radius, length, { axis, seg: 8, res: 8, bevel: Math.min(radius * 0.15, length * 0.15) });
const rgbKey = c => c.slice(0, 3).map(v => Math.round(v * 255)).join('/');
const color = (c, k = 1) => c.slice(0, 3).map(v => Math.max(0, Math.min(1, v * k)));
const rgba = c => [...c.slice(0, 3), 1];

const FOOD = {
  badge: 0, pocket: 1, carried: 2, back: 3, role: 'food',
  labels: ['식품 검수', '검수 완료', '온도 확인', '안전 점검'],
};
const CHEF = {
  badge: 4, pocket: 5, carried: 6, back: 7, role: 'chef',
  labels: ['우리 셰프', '조리 중', '오늘의 메뉴', '안전 조리'],
};
const BAKER = {
  badge: 8, pocket: 9, carried: 10, back: 11, role: 'baker',
  labels: ['우리 제빵사', '갓 구운 빵', '오늘의 빵', '따뜻한 빵'],
};

function inkAtlas() {
  const navy = `rgb(${PALETTE.navy.join(',')})`, teal = `rgb(${PALETTE.teal.join(',')})`;
  const clay = `rgb(${PALETTE.clay.join(',')})`, ivory = `rgb(${PALETTE.ivory.join(',')})`;
  const cells = [];
  for (let i = 0; i < 16; i++) {
    const local = i < 4 ? i : i < 8 ? i - 4 : i < 12 ? i - 8 : i - 12;
    const group = i < 4 ? FOOD : i < 8 ? CHEF : i < 12 ? BAKER : FOOD;
    const title = group.labels[local] || info.labels[0];
    const accent = i < 4 ? teal : i < 8 ? clay : i < 12 ? '#b78355' : teal;
    let icon;
    if (i % 4 === 0) icon = `<circle cx="31" cy="31" r="17" fill="none" stroke="${accent}" stroke-width="4"/><path d="m22 31 7 8 14-18" fill="none" stroke="${navy}" stroke-width="4" stroke-linecap="round"/>`;
    else if (i % 4 === 1) icon = `<path d="M22 18h29v6H28v8h20v6H28v8h25v6H22z" fill="${accent}"/>`;
    else if (i % 4 === 2) icon = `<path d="M19 25h34M22 33h28M25 41h22" stroke="${accent}" stroke-width="4" stroke-linecap="round"/><circle cx="20" cy="18" r="4" fill="${navy}"/>`;
    else icon = `<path d="M28 16v28M19 25h18M20 39h17" stroke="${accent}" stroke-width="4" stroke-linecap="round"/><circle cx="28" cy="16" r="5" fill="${ivory}" stroke="${accent}" stroke-width="3"/>`;
    const label = title.length > 5 ? 15 : 19;
    cells.push(`<g transform="translate(${(i % 4) * 128} ${Math.floor(i / 4) * 128})"><rect x="3" y="3" width="122" height="122" rx="13" fill="${ivory}"/><rect x="7" y="7" width="114" height="114" rx="10" fill="none" stroke="${accent}" stroke-width="3"/>${icon}<text x="79" y="36" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${label}" fill="${navy}">${title}</text><path d="M58 54h50" stroke="${accent}" stroke-width="2"/><text x="83" y="76" text-anchor="middle" font-family="sans-serif" font-size="11" letter-spacing="1" fill="${navy}">TG · ${String(i + 1).padStart(2, '0')}</text></g>`);
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells.join('')}</svg>`, 512, 512);
}

function surfaceZ(c, x, y, back = false) {
  let best = back ? Infinity : -Infinity;
  for (let i = 0; i < c.sourceIndices.length; i += 3) {
    const [a, b, d] = c.sourceIndices.slice(i, i + 3).map(j => c.positions[j]);
    const det = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[1] - d[1]) * (x - d[0]) + (d[0] - b[0]) * (y - d[1])) / det;
    const v = ((d[1] - a[1]) * (x - d[0]) + (a[0] - d[0]) * (y - d[1])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    const z = u * a[2] + v * b[2] + (1 - u - v) * d[2];
    best = back ? Math.min(best, z) : Math.max(best, z);
  }
  return Number.isFinite(best) ? best : back ? c.min[2] : c.max[2];
}

function bounds(P) {
  const min = [0, 1, 2].map(k => Math.min(...P.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...P.filter((_, i) => i % 3 === k)));
  return { min, max };
}

function printOn(material, tile, shell, x, y, w, h, back = false) {
  const p = decal(material, x, y, shell.center[2], w, h, back ? '-z' : '+z');
  for (let i = 0; i < p.positions.length; i += 3) {
    const px = p.positions[i], py = p.positions[i + 1];
    p.positions[i + 2] = surfaceZ(shell, px, py, back) + (back ? -0.0012 : 0.0012);
  }
  const tx = tile % 4, ty = Math.floor(tile / 4);
  p.uvs = p.uvs.map((v, i) => ((i % 2 ? ty : tx) + 0.025 + v * 0.95) / 4);
  p.box = bounds(p.positions);
  return p;
}

function seam(material, shell, a, b, width = 0.0022, back = false) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
  const ox = -dy / len * width / 2, oy = dx / len * width / 2;
  const xy = [[a[0] - ox, a[1] - oy], [b[0] - ox, b[1] - oy], [b[0] + ox, b[1] + oy], [a[0] + ox, a[1] + oy]];
  const P = xy.flatMap(([x, y]) => [x, y, surfaceZ(shell, x, y, back) + (back ? -0.001 : 0.001)]);
  const n = [0, 0, back ? -1 : 1];
  const p = { material, positions: P, normals: [...n, ...n, ...n, ...n], uvs: [0, 1, 1, 1, 1, 0, 0, 0], indices: back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3], decal: true, box: bounds(P) };
  allParts().push(p); return p;
}

function addPocket(thread, shell, x, y, w, h) {
  const x0 = x - w / 2, x1 = x + w / 2, y0 = y - h / 2, y1 = y + h / 2;
  seam(thread, shell, [x0, y1], [x1, y1], 0.0024);
  seam(thread, shell, [x0, y0], [x1, y0], 0.0024);
  seam(thread, shell, [x0, y0], [x0, y1], 0.0024);
  seam(thread, shell, [x1, y0], [x1, y1], 0.0024);
  seam(thread, shell, [x0 + w * 0.15, y1 - h * 0.18], [x1 - w * 0.15, y1 - h * 0.18], 0.002);
}

function findMainTorso(source, ivory) {
  return source.filter(c => rgbKey(c.color) === rgbKey(ivory) && c.size[0] > 0.34 && c.size[1] > 0.34 && c.center[1] > 0.9 && c.center[1] < 1.35)
    .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
}

function fitSource(row, source) {
  const lo = [0, 1, 2].map(k => Math.min(...source.map(c => c.min[k])));
  const hi = [0, 1, 2].map(k => Math.max(...source.map(c => c.max[k])));
  const scale = [row.w / (hi[0] - lo[0]), row.h / (hi[1] - lo[1]), row.d / (hi[2] - lo[2])];
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  const max = [row.w / 2, row.h, row.d / 2], min = [-row.w / 2, 0, -row.d / 2];
  const parts = allParts(), sourceSet = new Set(parts.filter(p => p.bundleSource));
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      let v = (p.positions[i + k] - origin[k]) * scale[k];
      if (!sourceSet.has(p)) v = Math.max(min[k], Math.min(max[k], v));
      p.positions[i + k] = v;
    }
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
    p.box = bounds(p.positions);
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  return points;
}

export default async function make(row) {
  const source = readOriginal(row.short).components;
  const inspector = row.short.includes('food-inspection-worker'), chef = row.short.includes('-chef-');
  const role = inspector ? FOOD : chef ? CHEF : BAKER;
  const variant = row.short.endsWith('002-v1') ? 1 : 0;

  const materials = [], byColor = new Map();
  const mat = (c, name = 'Original-matched detail') => {
    const key = rgbKey(c);
    if (!byColor.has(key)) { byColor.set(key, materials.length); materials.push({ name: `${name} ${key}`, color: rgba(c) }); }
    return byColor.get(key);
  };
  for (const c of source) {
    const p = sourcePart(c, mat(c.color, 'This model original vertex colour'));
    p.bundleSource = true;
    allParts().push(p);
  }

  const find = key => source.find(c => rgbKey(c.color) === key)?.color;
  const ivory = find('218/204/175') || color(PALETTE.ivory.map(v => v / 255));
  const steel = find('85/109/118') || color(PALETTE.steel.map(v => v / 255));
  const uniform = findMainTorso(source, ivory);
  if (!uniform) throw Error(`${row.short}: could not identify the original uniform torso`);
  const darkBlue = find('25/38/50') || color(PALETTE.navy.map(v => v / 255));
  const hardware = mat(steel, 'Original steel colour hardware');
  const paper = materials.length;
  materials.push({ name: `${role.role} Korean work labels`, texture: 0 });
  const textileThread = mat(color(uniform.color, 0.76), 'Tone-on-tone uniform stitching');
  const darkThread = mat(color(darkBlue, 0.78), 'Tone-on-tone footwear stitching');

  // The source's broad coloured bib/apron, when present, remains its own exact
  // per-model hue and is used as the fitted surface for its small work badge.
  const apron = inspector ? null : source.filter(c => c.size[0] > 0.29 && c.size[1] > 0.38 && c.center[1] > 0.72 && c.center[1] < 1.35 && rgbKey(c.color) !== rgbKey(ivory) && c.max[2] > uniform.max[2] - 0.02)
    .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  const badgeShell = apron || uniform;
  const badgeX = badgeShell.center[0] - badgeShell.size[0] * 0.22;
  const badgeY = badgeShell.center[1] + badgeShell.size[1] * (apron ? 0.25 : 0.22);
  printOn(paper, role.badge + variant, badgeShell, badgeX, badgeY, Math.min(0.19, badgeShell.size[0] * 0.56), Math.min(0.085, badgeShell.size[1] * 0.20));

  // A practical stitched chest pocket, a pen loop, an identification strip and
  // a short row of original-colour metal fasteners.
  const pocketX = apron ? badgeShell.center[0] + badgeShell.size[0] * 0.22 : uniform.center[0] + uniform.size[0] * 0.27;
  const pocketY = badgeShell.center[1] - badgeShell.size[1] * (apron ? 0.23 : 0.17);
  const pocketW = Math.min(0.135, badgeShell.size[0] * 0.39), pocketH = Math.min(0.095, badgeShell.size[1] * 0.23);
  addPocket(apron ? mat(color(apron.color, 0.74), 'Apron thread matched to this model') : textileThread, badgeShell, pocketX, pocketY, pocketW, pocketH);
  printOn(paper, role.pocket + variant, badgeShell, pocketX, pocketY, pocketW * 0.84, pocketH * 0.72);
  if (apron) {
    const apronThread = mat(color(apron.color, 0.78), 'Bib edge stitches matched to this model original apron');
    for (const side of [-1, 1]) {
      const x = apron.center[0] + side * apron.size[0] * 0.43;
      seam(apronThread, apron, [x, apron.center[1] - apron.size[1] * 0.38], [x, apron.center[1] + apron.size[1] * 0.39], 0.0024);
    }
  }
  const penX = pocketX - pocketW * 0.30, penY = pocketY + pocketH * 0.10;
  seam(hardware, badgeShell, [penX, penY - pocketH * 0.22], [penX, penY + pocketH * 0.25], 0.003);
  for (let i = 0; i < 3; i++) {
    const y = badgeShell.center[1] + badgeShell.size[1] * (0.03 - i * 0.095);
    seam(hardware, uniform, [uniform.center[0] - 0.018, y], [uniform.center[0] + 0.018, y], 0.005);
  }
  seam(textileThread, uniform, [uniform.center[0] - uniform.size[0] * 0.30, uniform.center[1] + uniform.size[1] * 0.29], [uniform.center[0] + uniform.size[0] * 0.30, uniform.center[1] + uniform.size[1] * 0.29], 0.0022);
  const backY = uniform.center[1] - uniform.size[1] * 0.14;
  printOn(paper, role.back + variant, uniform, uniform.center[0], backY, Math.min(0.19, uniform.size[0] * 0.50), 0.06, true);
  seam(textileThread, uniform, [uniform.center[0], uniform.center[1] - uniform.size[1] * 0.38], [uniform.center[0], uniform.center[1] + uniform.size[1] * 0.34], 0.002, true);

  // Original ivory sleeves stay unchanged; fine cuffs and stitched seams follow
  // their source component bounds, including the active pointing pose.
  const cuffs = source.filter(c => rgbKey(c.color) === rgbKey(ivory)
    && Math.abs(c.center[0] - uniform.center[0]) > 0.16
    && c.center[1] > 0.86 && c.center[1] < 1.38
    && c.size[0] > 0.075 && c.size[0] < 0.18 && c.size[1] > 0.08 && c.size[1] < 0.20)
    .sort((a, b) => Math.abs(b.center[0] - uniform.center[0]) - Math.abs(a.center[0] - uniform.center[0]));
  const cuffSides = new Set();
  for (const cuff of cuffs) {
    const side = Math.sign(cuff.center[0] - uniform.center[0]);
    if (cuffSides.has(side)) continue;
    cuffSides.add(side);
    seam(hardware, cuff, [cuff.center[0] - cuff.size[0] * 0.20, cuff.center[1]], [cuff.center[0] + cuff.size[0] * 0.20, cuff.center[1]], 0.003);
  }

  // A little Korean emblem and segmented pleat stitching fit the original hat.
  const hats = source.filter(c => rgbKey(c.color) === rgbKey(ivory) && c.center[1] > row.h * 0.87 && c.size[0] > 0.20 && c.size[1] > 0.10 && c.size[1] < 0.20)
    .sort((a, b) => b.size[0] - a.size[0]);
  const hat = hats[0];
  if (hat) {
    printOn(paper, role.badge + variant, hat, hat.center[0], hat.center[1], Math.min(0.068, hat.size[0] * 0.24), Math.min(0.036, hat.size[1] * 0.34));
    const y0 = hat.center[1] - hat.size[1] * 0.12, y1 = hat.center[1] + hat.size[1] * 0.19;
    for (const dx of [-0.20, 0.20]) seam(textileThread, hat, [hat.center[0] + dx * hat.size[0], y0], [hat.center[0] + dx * hat.size[0], y1], 0.0018);
  }

  // Leather pouch stitching and a tiny clasp use the pouch's own source hue.
  const pouches = source.filter(c => rgbKey(c.color) === '154/108/62' && c.size[0] > 0.09 && c.size[0] < 0.17 && c.size[1] > 0.12 && c.size[1] < 0.20 && c.center[1] > 0.8 && c.center[1] < 1.15);
  for (const pouch of pouches) {
    const thread = mat(color(pouch.color, 0.72), 'Pouch stitching in its own original brown hue');
    seam(thread, pouch, [pouch.center[0] - pouch.size[0] * 0.30, pouch.center[1] + pouch.size[1] * 0.22], [pouch.center[0] + pouch.size[0] * 0.30, pouch.center[1] + pouch.size[1] * 0.22], 0.002);
    round(hardware, pouch.center[0], pouch.max[1] - 0.016, pouch.max[2] + 0.0015, Math.min(0.018, pouch.size[0] * 0.17), 0.009, 0.004, 0.003);
  }

  // Shoe welt and lace rows trace the existing small dark shoes without
  // changing the narrow legs, feet, ground clearance or their silhouette.
  const shoes = source.filter(c => rgbKey(c.color) === rgbKey(darkBlue) && c.center[1] < 0.15 && c.size[0] > 0.105 && c.size[1] > 0.10);
  for (const shoe of shoes) {
    const lace = mat(color(shoe.color, 1.34), 'Shoe laces in the original trouser colour');
    for (let i = 0; i < 3; i++) {
      const y = shoe.center[1] + shoe.size[1] * (0.12 + i * 0.14);
      seam(lace, shoe, [shoe.center[0] - shoe.size[0] * 0.18, y], [shoe.center[0] + shoe.size[0] * 0.18, y], 0.0025);
    }
    seam(darkThread, shoe, [shoe.center[0] - shoe.size[0] * 0.31, shoe.min[1] + shoe.size[1] * 0.12], [shoe.center[0] + shoe.size[0] * 0.31, shoe.min[1] + shoe.size[1] * 0.12], 0.002);
  }

  if (inspector) {
    // Tube graduations and liquid marks use each original vial's own blue, and
    // its individually coloured caps remain in their original positions.
    const vials = source.filter(c => c.size[1] > 0.12 && c.size[1] < 0.17 && c.size[0] < 0.065 && c.center[1] > 1.05 && c.center[1] < 1.30 && c.center[2] > 0.08 && c.center[2] < 0.23);
    for (const vial of vials) {
      const marks = mat(color(vial.color, 0.72), 'Vial graduations matched to its own original glass colour');
      const z = vial.max[2] + 0.001;
      for (let i = 0; i < 3; i++) flat(marks, vial.center[0] + vial.size[0] * 0.10, vial.min[1] + vial.size[1] * (0.30 + i * 0.17), z, vial.size[0] * (i === 1 ? 0.58 : 0.38), 0.002, 0.0015);
    }
    const tray = source.filter(c => rgbKey(c.color) === rgbKey(steel) && c.size[0] > 0.45 && c.size[1] < 0.05 && c.center[1] > 0.9 && c.center[1] < 1.2).sort((a, b) => b.size[0] - a.size[0])[0];
    if (tray) {
      printOn(paper, role.carried + variant, tray, tray.center[0], tray.center[1], Math.min(0.14, tray.size[0] * 0.28), Math.min(0.027, tray.size[1] * 0.70));
      for (const side of [-1, 1]) disk(hardware, tray.center[0] + side * tray.size[0] * 0.43, tray.center[1], tray.max[2] + 0.002, 0.004, 0.002);
    }
  } else if (chef) {
    // Soft concentric heat rings and rivets stay on the existing pan; the dark
    // handle keeps its original length and angle with two unobtrusive grip bands.
    const pan = source.filter(c => rgbKey(c.color) === rgbKey(steel) && c.size[0] > 0.20 && c.size[0] < 0.30 && c.size[1] > 0.035 && c.size[1] < 0.075 && c.center[1] > 0.75 && c.center[1] < 1.15)
      .sort((a, b) => b.size[0] - a.size[0])[0];
    if (pan) {
      const ring = mat(color(pan.color, 0.84), 'Pan engraving in the original pan steel hue');
      cylinder(ring, pan.center[0], pan.max[1] + 0.001, pan.center[2], pan.size[0] * 0.38, 0.002, { axis: 'y', seg: 12, res: 8 });
      cylinder(hardware, pan.center[0], pan.max[1] + 0.0025, pan.center[2], pan.size[0] * 0.24, 0.002, { axis: 'y', seg: 12, res: 8 });
      for (const side of [-1, 1]) for (const fore of [-1, 1]) disk(hardware, pan.center[0] + side * pan.size[0] * 0.31, pan.max[1] + 0.001, pan.center[2] + fore * pan.size[2] * 0.28, 0.004, 0.002, 'y');
    }
    const handles = source.filter(c => rgbKey(c.color) === rgbKey(darkBlue) && c.size[0] > 0.18 && c.size[1] < 0.06 && c.size[2] < 0.06 && c.center[1] > 0.8 && c.center[1] < 1.15);
    for (const handle of handles) for (const dx of [-0.025, 0.025]) {
      round(hardware, handle.center[0] + dx, handle.center[1], handle.center[2], 0.006, 0.018, 0.018, 0.002);
    }
  } else {
    // Preserve the original tray, roll count, arrangement and brown hues. A pair
    // of toasted scoring lines on each bun and a small fresh-bread tray label
    // make the existing carried display read as a working bakery sample tray.
    const rolls = source.filter(c => c.size[0] > 0.11 && c.size[0] < 0.16 && c.size[1] > 0.09 && c.size[1] < 0.14 && c.size[2] > 0.18 && c.center[1] > 1.0 && c.center[1] < 1.35 && c.center[2] > 0.04);
    for (const roll of rolls) {
      const score = mat(color(roll.color, 0.80), 'Bread scoring in the original bun brown');
      for (const dx of [-0.022, 0, 0.022]) {
        const cut = round(score, roll.center[0] + dx, roll.max[1] + 0.001, roll.center[2], 0.005, 0.003, Math.min(0.072, roll.size[2] * 0.30), 0.001);
        // A slight diagonal gives the score marks the small hand-cut look of
        // the original low-poly buns while remaining fully within their bounds.
        transform(cut, { rotY: dx < 0 ? -12 : 12, about: [roll.center[0] + dx, roll.max[1] + 0.001, roll.center[2]] });
      }
      for (const dz of [-0.026, 0.026]) disk(score, roll.center[0], roll.max[1] + 0.001, roll.center[2] + dz, 0.0035, 0.002, 'y');
    }
    const tray = source.filter(c => rgbKey(c.color) === rgbKey(steel) && c.size[0] > 0.48 && c.size[1] < 0.05 && c.center[1] > 0.95 && c.center[1] < 1.2).sort((a, b) => b.size[0] - a.size[0])[0];
    if (tray) {
      printOn(paper, role.carried + variant, tray, tray.center[0], tray.center[1], Math.min(0.15, tray.size[0] * 0.30), Math.min(0.029, tray.size[1] * 0.74));
      for (const side of [-1, 1]) disk(hardware, tray.center[0] + side * tray.size[0] * 0.44, tray.center[1], tray.max[2] + 0.002, 0.004, 0.002);
    }
  }

  const points = fitSource(row, source);
  console.log(`${row.short}: ${source.length} original pieces preserved; ${points} POSITION points`);
  return { materials, textures: [await inkAtlas()], bake: { rays: 28, far: 0.045, strength: 0.12 } };
}
