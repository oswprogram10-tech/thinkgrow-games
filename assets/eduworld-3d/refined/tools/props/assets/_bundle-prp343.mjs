// Three closely related ambulances. Each keeps its own source geometry and vertex palette;
// the shared additions are small service markings, hardware and vehicle-finish details.
import { allParts, box, cylinder, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { readOriginal, addOriginal, finishGeometry, softBox } from './_bundle-prp177-source.mjs';

const round = { seg: 1, res: 0.4 };
const nearColor = (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.00002);

async function serviceAtlas() {
  const cells = [
    ['119', '응급 출동'], ['산악 구조', '119 구조대'], ['구급차', '환자 이송'], ['구조 장비', '안전 우선'],
    ['점검 완료', '출동 준비'], ['응급 처치', '구급 용품'], ['안전 운행', '천천히'], ['119', '대한민국 구급'],
    ['장비 확인', '구조대'], ['산길 안전', '산악 구조'], ['긴급 연락', '119'], ['산소 장비', '주의'],
    ['문을 닫아주세요', '안전 확인'], ['구급 장비', '정리 완료'], ['구조 차량', '안전 제일'], ['차량 번호', '119'],
  ];
  const groups = cells.map(([main, sub], i) => {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 128;
    const mainSize = main.length > 6 ? 19 : main.length > 4 ? 22 : 27;
    return `<g transform="translate(${x},${y})"><text x="64" y="61" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${mainSize}" font-weight="bold" fill="#fff3d7" stroke="#24323f" stroke-width="3" paint-order="stroke">${main}</text><text x="64" y="94" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" font-weight="bold" fill="#fff3d7" stroke="#24323f" stroke-width="2.4" paint-order="stroke">${sub}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${groups}</svg>`, 512, 512);
}

function atlasCell(part, cell) {
  const u = (cell % 4) * 128, v = Math.floor(cell / 4) * 128, inset = 4, span = 120;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (u + inset + part.uvs[i] * span) / 512;
    part.uvs[i + 1] = (v + inset + part.uvs[i + 1] * span) / 512;
  }
  return part;
}

function putLabel(material, cell, x, y, z, w, h, facing) {
  atlasCell(decal(material, x, y, z, w, h, facing), cell);
}

function rounded(material, x, y, z, w, h, d, radius = 0.004) {
  return softBox(material, x, y, z, w, h, d, radius);
}

function rivet(material, x, y, z, side, radius = 0.004) {
  cylinder(material, x, y, z, radius, 0.0024, { axis: 'x', seg: 8, res: 0.3 });
  box(material, x + side * 0.0013, y, z, 0.001, 0.001, radius * 0.9);
}

function sideStripe(source, colorId) {
  return source.components.filter(c => c.materials.has(colorId) && c.center[0] !== 0 &&
    c.size[0] < 0.04 && c.size[1] < 0.22 && c.size[2] > 1.4);
}

function bodyComponent(source, ivoryId) {
  return source.components.filter(c => c.materials.has(ivoryId) && c.size[1] > 0.7 && c.size[2] > 1.7)
    .sort((a, b) => b.size[2] - a.size[2])[0];
}

function componentVertices(component, materialId) {
  const indices = component.materials.get(materialId) ?? [];
  return [...new Map(indices.map(i => {
    const p = component.P.slice(i * 3, i * 3 + 3);
    return [p.map(v => v.toFixed(5)).join(','), p];
  })).values()];
}

function sourceColorId(source, rgb) {
  const id = source.colors.findIndex(c => nearColor(c, rgb));
  if (id < 0) throw new Error(`Original ${source.short} is missing source colour ${rgb.join(',')}`);
  return id;
}

function addWindshieldWipers(source, glassId, navyId) {
  const windscreen = source.components.filter(c => c.materials.has(glassId) && c.center[0] === 0 &&
    c.center[2] > 0.4 && c.size[0] > 0.8 && c.size[1] > 0.3).sort((a, b) => b.size[0] - a.size[0])[0];
  if (!windscreen) return;
  const points = componentVertices(windscreen, glassId);
  const lowY = Math.min(...points.map(p => p[1]));
  const highY = Math.max(...points.map(p => p[1]));
  const low = points.filter(p => Math.abs(p[1] - lowY) < 0.002);
  const zLow = Math.max(...low.map(p => p[2]));
  const top = points.filter(p => Math.abs(p[1] - highY) < 0.002);
  const zTop = Math.min(...top.map(p => p[2]));
  const slope = (zTop - zLow) / (highY - lowY);
  for (const t of [0.10, 0.19]) {
    const y = lowY + t;
    const z = zLow + slope * (y - lowY) + 0.003;
    const length = windscreen.size[0] * (t < 0.12 ? 0.31 : 0.28);
    rounded(navyId, -length * 0.29, y, z, length * 0.58, 0.007, 0.007, 0.002);
    rounded(navyId, length * 0.29, y + 0.003, z - 0.001, length * 0.58, 0.007, 0.007, 0.002);
  }
}

function addBumperPlates(source, atlasMat, navyId, ivoryId) {
  const bumpers = source.components.filter(c => c.size[0] > 0.9 && c.size[1] < 0.13 && c.size[2] < 0.12 && c.center[1] < 0.55);
  const front = bumpers.find(c => c.center[2] > 0);
  const rear = bumpers.find(c => c.center[2] < 0);
  if (front) {
    const z = front.box.max[2];
    rounded(navyId, 0, front.center[1], z - 0.004, 0.30, 0.043, 0.008, 0.004);
    putLabel(atlasMat, 15, 0, front.center[1], z, 0.27, 0.036, '+z');
    for (const x of [-0.156, 0.156]) rivet(ivoryId, x, front.center[1], z - 0.002, -1, 0.003);
  }
  if (rear) {
    const z = rear.box.min[2];
    rounded(navyId, 0, rear.center[1], z + 0.004, 0.30, 0.043, 0.008, 0.004);
    putLabel(atlasMat, 15, 0, rear.center[1], z, 0.27, 0.036, '-z');
    for (const x of [-0.156, 0.156]) rivet(ivoryId, x, rear.center[1], z + 0.002, 1, 0.003);
  }
}

function addGrilleAccents(source, steelId, navyId) {
  const grilles = source.components.filter(c => c.materials.has(navyId) && c.center[2] > 0.9 &&
    c.center[1] > 0.55 && c.center[1] < 0.82 && c.size[0] > 0.20 && c.size[0] < 0.38 && c.size[1] < 0.14);
  const grille = grilles[0];
  if (!grille) return;
  const z = grille.box.max[2] - 0.001;
  for (const f of [-0.28, 0, 0.28]) box(steelId, grille.center[0], grille.center[1] + f * grille.size[1], z,
    grille.size[0] * 0.68, 0.0025, 0.001);
}

function addCabAndCargoHardware(source, row, ids, atlasMat, titleCell, isIntegrated) {
  const body = bodyComponent(source, ids.ivory);
  if (!body) return;
  const rearZ = body.box.min[2], bodySide = Math.max(Math.abs(body.box.min[0]), Math.abs(body.box.max[0]));
  const cargoFaceY = Math.max(0.72, Math.min(1.05, body.center[1]));

  // A short, flush vehicle-service legend sits on the original coloured side band.
  for (const stripe of sideStripe(source, ids.stripe)) {
    const side = Math.sign(stripe.center[0]);
    const outerX = stripe.center[0] + side * (stripe.size[0] / 2 + 0.0012);
    const centerZ = stripe.center[2] + 0.22;
    putLabel(atlasMat, titleCell, outerX, stripe.center[1], centerZ, 0.50, 0.071, side > 0 ? '+x' : '-x');
    putLabel(atlasMat, isIntegrated ? 2 : titleCell, outerX, stripe.center[1] - 0.009, stripe.center[2] - 0.58,
      0.24, 0.052, side > 0 ? '+x' : '-x');
    for (const z of [stripe.center[2] - stripe.size[2] * 0.43, stripe.center[2] + stripe.size[2] * 0.43]) {
      rivet(ids.steel, outerX - side * 0.001, stripe.center[1], z, side, 0.004);
    }
  }

  // Cab door shut-lines, pull handles and a recessed key cylinder on each side.
  for (const side of [-1, 1]) {
    const x = side * (bodySide + 0.002);
    const cabZ = isIntegrated ? 0.72 : 0.82;
    box(ids.steel, x, 0.73, cabZ + 0.035, 0.0025, 0.36, 0.003);
    rounded(ids.ivory, x + side * 0.003, 0.79, cabZ - 0.09, 0.012, 0.016, 0.075, 0.003);
    cylinder(ids.navy, x + side * 0.010, 0.79, cabZ - 0.09, 0.004, 0.003, { axis: 'x', seg: 8, res: 0.3 });

    // Two service-door hinges and one lower latch follow the cargo panel edge.
    const seamZ = rearZ + 0.18;
    box(ids.steel, side * (bodySide + 0.002), cargoFaceY, seamZ, 0.0025, 0.76, 0.003);
    for (const y of [cargoFaceY - 0.28, cargoFaceY + 0.29]) {
      rounded(ids.steel, side * (bodySide + 0.006), y, seamZ + 0.035, 0.012, 0.080, 0.042, 0.003);
      rivet(ids.navy, side * (bodySide + 0.013), y, seamZ + 0.035, side, 0.003);
    }
    rounded(ids.ivory, side * (bodySide + 0.006), cargoFaceY - 0.04, seamZ - 0.11, 0.012, 0.020, 0.075, 0.003);
  }

  // Rear door centre seam and paired locking bars, kept below the original cross and windows.
  const rearFace = rearZ - 0.002;
  box(ids.steel, 0, 0.67, rearFace, 0.0025, 0.34, 0.0025);
  for (const side of [-1, 1]) {
    rounded(ids.steel, side * 0.075, 0.67, rearFace - 0.002, 0.014, 0.13, 0.011, 0.003);
    rounded(ids.ivory, side * 0.075, 0.67, rearFace - 0.008, 0.009, 0.045, 0.004, 0.002);
    rivet(ids.navy, side * 0.43, 0.57, rearFace - 0.003, 1, 0.0035);
  }
  void row;
}

function addRescueLadderClips(source, ids) {
  const ladderRails = source.components.filter(c => c.materials.has(ids.ladder) && c.size[0] < 0.08 &&
    c.size[1] < 0.08 && c.size[2] > 0.7 && c.center[1] > 1.5);
  if (!ladderRails.length) return;
  const xValues = [...new Set(ladderRails.map(c => c.center[0]))].sort((a, b) => a - b);
  for (const x of xValues) for (const z of [-0.98, -0.34]) {
    rounded(ids.steel, x, 1.646, z, 0.074, 0.018, 0.034, 0.004);
    cylinder(ids.navy, x, 1.657, z, 0.004, 0.003, { axis: 'y', seg: 8, res: 0.3 });
  }
}

export default async function make(row) {
  const source = readOriginal(row.short);
  const rescue = row.short.endsWith('-003');
  const integrated = row.short.endsWith('-001');
  const colors = {
    tire: [0.03955, 0.05448, 0.06848],
    navy: [0.03434, 0.07036, 0.12477],
    ivory: [0.90466, 0.86316, 0.76052],
    steel: [0.33245, 0.40724, 0.47353],
    glass: [0.55834, 0.77582, 0.82279],
    cream: [1, 0.93869, 0.73791],
    red: [0.7991, 0.15293, 0.11697],
    blue: [0.08866, 0.3467, 0.63076],
    orange: [0.83077, 0.37626, 0.13843],
  };
  const materials = source.colors.map((color, i) => ({
    name: `Original ${source.short} palette ${i}`,
    color: [...(nearColor(color, colors.steel) ? color.map(v => v * 0.52) : color), 1],
  }));
  const ids = Object.fromEntries(Object.entries(colors).filter(([, rgb]) => source.colors.some(c => nearColor(c, rgb)))
    .map(([name, rgb]) => [name, sourceColorId(source, rgb)]));
  ids.stripe = rescue ? ids.orange : ids.red;
  ids.ladder = rescue ? sourceColorId(source, colors.orange) : -1;
  const atlasMat = materials.length;
  materials.push({ name: 'Korean ambulance service lettering and fleet plates', texture: 0 });

  // The source mesh layout, wheel proportions, windscreen, lights, band and medical marks are preserved.
  addOriginal(source);
  addWindshieldWipers(source, ids.glass, ids.navy);
  addBumperPlates(source, atlasMat, ids.navy, ids.ivory);
  addGrilleAccents(source, ids.steel, ids.navy);
  addCabAndCargoHardware(source, row, ids, atlasMat, rescue ? 1 : 0, integrated);
  if (rescue) addRescueLadderClips(source, ids);

  const points = finishGeometry(row, materials);
  if (points > 6000) throw new Error(`Hard 6000 point budget exceeded: ${points}`);
  const textures = [await serviceAtlas()];
  if (textures.length > 6) throw new Error('Hard six-texture budget exceeded');
  return { materials, textures, bake: { rays: 32, far: 0.12, strength: 0.12 } };
}
