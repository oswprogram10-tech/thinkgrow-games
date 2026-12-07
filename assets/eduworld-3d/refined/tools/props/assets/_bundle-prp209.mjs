import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { readOriginalFigure, originalHairParts, originalHeadPart, originalNeckPart, originalFaceParts } from './_bundle-prp209-original.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const DARK = [25, 38, 50], SLATE = [85, 109, 118], IVORY = [218, 204, 175];
const rb = (m, x, y, z, w, h, d, r = 0.018, res = 0.2, seg = 1) => roundedBox(m, x, y, z, w, h, d, r, { seg, res, uv: 0.25 });
const bx = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.25 });

function segBox(m, a, b, width, depth, radius = 0.014) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz), mid = a.map((v, i) => (v + b[i]) / 2);
  const p = rb(m, mid[0], mid[1], mid[2], width, len, depth, radius, 0.2, 1);
  transform(p, { rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI, rotZ: Math.atan2(-dx, dy) * 180 / Math.PI, about: mid });
  return p;
}

function rod(m, a, b, radius = 0.008, sides = 8) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], mid = a.map((v, i) => (v + b[i]) / 2);
  const p = cylinder(m, ...mid, radius, Math.hypot(dx, dy, dz), { axis: 'y', seg: sides, bevel: radius * 0.16, res: 0.2 });
  transform(p, { rotX: Math.atan2(dz, Math.hypot(dx, dy)) * 180 / Math.PI, rotZ: Math.atan2(-dx, dy) * 180 / Math.PI, about: mid });
  return p;
}

function eye(m, x, y, z, r) {
  cylinder(m, x, y, z, r, 0.008, { axis: 'z', seg: 10, bevel: 0.002, res: 0.1 });
}

function materials(colors, names, textureIndex = -1) {
  const result = colors.map((color, i) => ({ name: names[i], color: rgb(color) }));
  const ids = Object.fromEntries(names.map((name, i) => [name, i]));
  if (textureIndex >= 0) {
    ids.paper = result.length;
    result.push({ name: 'Ivory printed details', texture: textureIndex, color: [1, 1, 1, 1] });
  }
  return { result, ids };
}

function fitExact(row) {
  const parts = allParts().filter((p) => !p.decal);
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]); hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  const target = [row.w, row.h, row.d], scale = [row.w / (hi[0] - lo[0]), row.h / (hi[1] - lo[1]), row.d / (hi[2] - lo[2])];
  for (const p of allParts()) {
    for (let i = 0; i < p.positions.length; i += 3) {
      p.positions[i] = (p.positions[i] - lo[0]) * scale[0] - target[0] / 2;
      p.positions[i + 1] = (p.positions[i + 1] - lo[1]) * scale[1];
      p.positions[i + 2] = (p.positions[i + 2] - lo[2]) * scale[2] - target[2] / 2;
      if (p.normals?.length) {
        const n = [p.normals[i] / scale[0], p.normals[i + 1] / scale[1], p.normals[i + 2] / scale[2]], len = Math.hypot(...n) || 1;
        p.normals[i] = n[0] / len; p.normals[i + 1] = n[1] / len; p.normals[i + 2] = n[2] / len;
      }
    }
    const P = p.positions, min = [0, 1, 2].map((k) => Math.min(...P.filter((_, i) => i % 3 === k))), max = [0, 1, 2].map((k) => Math.max(...P.filter((_, i) => i % 3 === k)));
    p.box = { min, max };
  }
}

function budget(row) {
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} position points exceeds the 6000-point budget`);
}

const cardArt = (title, subtitle = '', bg = '#daccaf', ink = '#192632') =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="150"><rect width="320" height="150" rx="15" fill="${bg}"/><rect x="5" y="5" width="310" height="140" rx="13" fill="none" stroke="#556d76" stroke-width="5"/><text x="160" y="72" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-weight="bold" font-size="43" fill="${ink}">${title}</text><text x="160" y="116" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="23" fill="#556d76">${subtitle}</text></svg>`;

function mapArt(title = '우리동네') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="240"><rect width="360" height="240" fill="#daccaf"/><rect x="5" y="5" width="350" height="230" rx="13" fill="none" stroke="#556d76" stroke-width="5"/><path d="M30 180 L88 148 L122 167 L165 112 L215 134 L253 83 L329 53 M36 57 L101 88 L152 54 L202 88 L282 32 M70 221 L112 186 L142 203 L203 160 L270 188 L332 142" fill="none" stroke="#709a8b" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/><path d="M55 43 L92 64 M228 211 L258 184" fill="none" stroke="#556d76" stroke-width="7" stroke-linecap="round"/><circle cx="253" cy="83" r="12" fill="#192632"/><text x="180" y="224" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="24" fill="#192632">${title}</text></svg>`;
}

function person(row, isMap, waving, original = null) {
  const isTeacher002 = row.short.endsWith('teacher-002');
  const skin = isTeacher002 ? [125, 67, 42] : [149, 77, 44];
  const shirt = isTeacher002 ? [136, 130, 179] : [136, 154, 101];
  const hair = isTeacher002 ? [42, 38, 32] : [19, 18, 17];
  const { result: mats, ids: M } = materials([skin, shirt, DARK, SLATE, hair, IVORY, [154, 108, 62]], ['skin', 'shirt', 'pants', 'shoe', 'hair', 'ivory', 'tan'], 0);
  const h = row.h, headY = isTeacher002 ? 1.5739 : h - 0.125, faceZ = isTeacher002 ? 0.054 : 0.105;
  const hairEnvelope = [];
  let headEnvelope = null;

  // Slim trousers, separate legs and modest forward-pointing shoes preserve the human silhouette.
  rb(M.pants, 0, 0.925, 0, 0.37, 0.13, 0.21, 0.025, 0.11);
  for (const s of [-1, 1]) {
    rb(M.pants, s * 0.104, 0.505, 0, 0.091, 0.81, 0.115, 0.025, 0.13);
    rb(M.shoe, s * 0.112, 0.062, 0.035, 0.151, 0.112, 0.222, 0.039, 0.11);
    bx(M.pants, s * 0.112, 0.018, 0.035, 0.14, 0.024, 0.205);
    bx(M.pants, s * 0.112, 0.116, 0.107, 0.035, 0.008, 0.021);
  }
  rb(M.shirt, 0, 1.125, 0, 0.435, 0.50, 0.235, 0.055, 0.11);
  const neckEnvelope = rb(M.skin, 0, 1.397, 0, 0.105, 0.12, 0.105, 0.024, 0.08);

  // Face, source-matched hair, tiny eyes and a warm, readable smile.
  if (isTeacher002) headEnvelope = rb(M.skin, 0, 1.53294, -0.08292, 0.25672, 0.33599, 0.25203, 0.118, 0.08, 2);
  else rb(M.skin, 0, headY, 0, 0.238, 0.244, 0.208, 0.055, 0.08);
  if (isTeacher002) {
    // Retain the accepted fit for the clothes, pose and face. These temporary
    // envelopes are replaced below with the original's curved hair surfaces.
    hairEnvelope.push(rb(M.hair, 0, 1.6570, -0.09736, 0.2596, 0.11653, 0.2590, 0.05, 0.07, 2));
    hairEnvelope.push(rb(M.hair, 0, 1.5707, -0.21616, 0.1721, 0.2130, 0.0992, 0.044, 0.07, 2));
    hairEnvelope.push(rb(M.hair, 0.01434, 1.5189, -0.28186, 0.10325, 0.2471, 0.1278, 0.032, 0.07, 2));
  } else {
    rb(M.hair, 0, h - 0.036, -0.003, 0.246, 0.072, 0.213, 0.025, 0.08);
    for (const s of [-1, 1]) rb(M.hair, s * 0.105, headY + 0.008, -0.003, 0.035, 0.105, 0.19, 0.014, 0.07);
  }
  const faceStart = allParts().length;
  for (const x of [-0.043, 0.043]) {
    eye(M.ivory, x, headY + 0.006, faceZ, 0.014);
    eye(M.pants, x + 0.002, headY + 0.004, faceZ + 0.008, 0.0065);
  }
  rb(M.skin, 0, headY - 0.025, faceZ + 0.01, 0.018, 0.021, 0.019, 0.006, 0.08);
  bx(M.hair, -0.010, headY - 0.064, faceZ + 0.012, 0.025, 0.004, 0.003);
  bx(M.hair, 0.010, headY - 0.064, faceZ + 0.012, 0.025, 0.004, 0.003);
  const faceEnvelope = isTeacher002 ? allParts().slice(faceStart) : [];

  const shoulderY = 1.325;
  if (isMap) {
    // Teacher 001 keeps its accepted short tied-back hair; teacher 002 uses the measured cap and ponytail above.
    if (!isTeacher002) rb(M.hair, -0.105, 1.475, -0.232, 0.105, 0.18, 0.225, 0.045, 0.09);
    for (const s of [-1, 1]) {
      const shoulder = [s * 0.205, shoulderY, 0.025], elbow = [s * 0.255, 1.215, 0.145], wrist = [s * 0.187, 1.115, 0.300];
      segBox(M.shirt, shoulder, elbow, 0.092, 0.115, 0.031);
      segBox(M.shirt, elbow, wrist, 0.079, 0.096, 0.027);
      rb(M.shirt, s * 0.187, 1.115, 0.30, 0.088, 0.074, 0.084, 0.026, 0.08);
      rb(M.skin, s * 0.187, 1.116, 0.325, 0.061, 0.067, 0.054, 0.021, 0.07);
    }
    rb(M.ivory, 0, 1.145, 0.300, 0.355, 0.285, 0.078, 0.025, 0.08);
    // Pale route map, borders, Korean title and marked route are printed on the original light panel.
    decal(M.paper, 0, 1.145, 0.341, 0.326, 0.255, '+z');
  } else if (waving) {
    // One arm waves high while the other rests at the side, as in the catalog figure.
    const leftShoulder = [-0.205, shoulderY, -0.005], leftElbow = [-0.254, 1.19, -0.11], leftWrist = [-0.225, 1.06, -0.235];
    segBox(M.shirt, leftShoulder, leftElbow, 0.092, 0.125, 0.031); segBox(M.shirt, leftElbow, leftWrist, 0.078, 0.105, 0.027);
    rb(M.skin, -0.225, 1.045, -0.246, 0.078, 0.082, 0.085, 0.026, 0.08);
    const rightShoulder = [0.205, shoulderY, 0.005], rightElbow = [0.25, 1.225, 0.11], rightWrist = [0.285, 1.245, 0.225];
    segBox(M.shirt, rightShoulder, rightElbow, 0.094, 0.125, 0.031); segBox(M.shirt, rightElbow, rightWrist, 0.079, 0.105, 0.027);
    rb(M.skin, 0.293, 1.265, 0.238, 0.075, 0.082, 0.082, 0.026, 0.08);
    for (const x of [-0.03, 0, 0.03]) rod(M.skin, [0.293 + x, 1.298, 0.25], [0.293 + x * 1.4, 1.34, 0.25], 0.009, 6);
  } else {
    for (const s of [-1, 1]) {
      const shoulder = [s * 0.205, shoulderY, 0], elbow = [s * 0.305, 1.10, 0.018], wrist = [s * 0.389, 0.91, 0.055];
      segBox(M.shirt, shoulder, elbow, 0.102, 0.13, 0.034); segBox(M.shirt, elbow, wrist, 0.084, 0.105, 0.029);
      rb(M.skin, s * 0.389, 0.889, 0.06, 0.074, 0.082, 0.082, 0.026, 0.08);
    }
  }

  // Original tan side pouch; rounded flap, strap and a small ivory fastening detail.
  rb(M.tan, 0.215, 0.923, 0.091, 0.135, 0.18, 0.122, 0.025, 0.09);
  segBox(M.shirt, [0.17, 1.30, 0.015], [0.215, 1.008, 0.10], 0.021, 0.024, 0.008);
  rb(M.ivory, 0.215, 0.94, 0.155, 0.032, 0.025, 0.008, 0.006, 0.05, 1);

  // Cream lanyard and stitched pocket trim stay secondary to the original shirt colour.
  segBox(M.ivory, [-0.024, 1.325, 0.122], [0.025, 1.185, 0.123], 0.018, 0.008, 0.004);
  segBox(M.ivory, [0.024, 1.325, 0.122], [0.061, 1.185, 0.123], 0.014, 0.008, 0.004);
  rb(M.ivory, 0.065, 1.171, 0.128, 0.082, 0.096, 0.012, 0.009, 0.06);
  rb(M.shirt, -0.115, 1.075, 0.122, 0.105, 0.084, 0.012, 0.008, 0.06);
  bx(M.ivory, -0.115, 1.031, 0.13, 0.058, 0.006, 0.004);
  for (const x of [-0.045, 0.045]) eye(M.ivory, x, 1.285, 0.125, 0.009);
  for (const s of [-1, 1]) {
    rb(M.shirt, s * 0.232, 1.055, 0.065, 0.018, 0.052, 0.112, 0.007, 0.07);
  }
  const badge = decal(M.paper, 0.065, 1.171, 0.136, 0.075, 0.089, '+z');
  if (isMap) {
    // The map face overlays the pocket badge, so only its separate printed route is displayed.
  }
  if (isMap) {
    // Move the badge behind the board: it remains part of the shirt lanyard without z-fighting.
    for (let i = 2; i < badge.positions.length; i += 3) badge.positions[i] -= 0.06;
  }
  fitExact(row);
  if (isTeacher002) {
    if (!original) throw new Error('Teacher 002 requires its original hair measurements.');
    const replacements = originalHairParts(original, M.hair);
    mats[M.hair].color = [...original.hair[0].color, 1];
    hairEnvelope.forEach((part, i) => { allParts()[allParts().indexOf(part)] = replacements[i]; });
    allParts()[allParts().indexOf(headEnvelope)] = originalHeadPart(original, M.skin);
    allParts()[allParts().indexOf(neckEnvelope)] = originalNeckPart(original, M.skin);
    // Fit the small face details to the restored curved head, using the source
    // attachment positions rather than leaving the old features in mid-air.
    const faceIndex = allParts().indexOf(faceEnvelope[0]);
    allParts().splice(faceIndex, faceEnvelope.length, ...originalFaceParts(original, mats));
  }
  budget(row);
  return { materials: mats, textures: [null] };
}

async function makeTeacher(row) {
  const map = row.short.endsWith('teacher-002');
  const original = map ? await readOriginalFigure(row) : null;
  const art = map ? await drawing(mapArt('우리동네 길'), 360, 240) : await drawing(cardArt('선생님', '친절한 안내'), 320, 150);
  const out = person(row, map, row.short.endsWith('teacher-003'), original);
  out.textures[0] = art;
  out.bake = { rays: 32, far: 0.08, strength: 0.18 };
  return out;
}

function polygon(mat, points, z) {
  const cx = (Math.min(...points.map((p) => p[0])) + Math.max(...points.map((p) => p[0]))) / 2;
  const cy = (Math.min(...points.map((p) => p[1])) + Math.max(...points.map((p) => p[1]))) / 2;
  const P = [cx, cy, z, ...points.flatMap(([x, y]) => [x, y, z])], U = [0.5, 0.5, ...points.flatMap(([x, y]) => [x, y])], I = [];
  for (let i = 0; i < points.length; i++) I.push(0, ((i + 1) % points.length) + 1, i + 1);
  const n = Array(P.length / 3).fill([0, 0, 1]).flat();
  const p = { material: mat, positions: P, normals: n, uvs: U, indices: I, decal: true };
  p.box = { min: [Math.min(...P.filter((_, i) => i % 3 === 0)), Math.min(...P.filter((_, i) => i % 3 === 1)), z - 0.001], max: [Math.max(...P.filter((_, i) => i % 3 === 0)), Math.max(...P.filter((_, i) => i % 3 === 1)), z + 0.001] };
  allParts().push(p);
}

async function makeRabbit(row) {
  const mint = [112, 154, 139];
  const { result: mats, ids: M } = materials([DARK, SLATE, IVORY, mint], ['dark', 'slate', 'ivory', 'mint'], 0);
  // Low shoes and small legs remain visibly separated beneath the rounded mint body.
  for (const s of [-1, 1]) {
    rb(M.dark, s * 0.105, 0.062, 0.055, 0.13, 0.12, 0.19, 0.04, 0.1);
    rb(M.slate, s * 0.105, 0.235, 0.025, 0.082, 0.26, 0.09, 0.025, 0.1);
  }
  rb(M.mint, 0, 0.48, 0, 0.395, 0.49, 0.245, 0.07, 0.11);
  rb(M.ivory, 0, 0.915, 0.12, 0.425, 0.345, 0.35, 0.13, 0.085);
  // Two tall upright ears with recessed-looking mint centres, retained within the source height.
  for (const s of [-1, 1]) {
    rb(M.ivory, s * 0.092, 1.172, 0.12, 0.094, 0.252, 0.105, 0.044, 0.07);
    rb(M.mint, s * 0.092, 1.172, 0.176, 0.043, 0.166, 0.012, 0.019, 0.06);
  }
  // Original boxy mint pack on the back keeps the rear view distinctive.
  rb(M.mint, 0, 0.49, -0.184, 0.31, 0.31, 0.22, 0.035, 0.1);
  for (const s of [-1, 1]) {
    const sh = [s * 0.18, 0.655, 0.04], el = [s * 0.218, 0.592, 0.13], paw = [s * 0.215, 0.565, 0.19];
    segBox(M.slate, sh, el, 0.067, 0.074, 0.022); segBox(M.slate, el, paw, 0.057, 0.061, 0.019);
    rb(M.ivory, s * 0.215, 0.563, 0.212, 0.067, 0.068, 0.063, 0.024, 0.07);
  }
  const faceZ = 0.293;
  for (const x of [-0.075, 0.075]) { eye(M.dark, x, 0.939, faceZ, 0.015); eye(M.ivory, x - 0.003, 0.945, faceZ + 0.008, 0.004); }
  rb(M.mint, 0, 0.892, faceZ + 0.008, 0.025, 0.018, 0.014, 0.007, 0.05);
  bx(M.dark, -0.013, 0.865, faceZ + 0.011, 0.018, 0.004, 0.003); bx(M.dark, 0.013, 0.865, faceZ + 0.011, 0.018, 0.004, 0.003);
  // Cream chest map with a softly printed route and Korean guide label.
  rb(M.ivory, 0, 0.548, 0.151, 0.29, 0.19, 0.035, 0.018, 0.07);
  decal(M.paper, 0, 0.548, 0.170, 0.274, 0.174, '+z');
  // Stitch marks, pack flap, shoulder straps and small paws' cuffs.
  for (const s of [-1, 1]) {
    rb(M.mint, s * 0.098, 0.744, 0.132, 0.018, 0.11, 0.014, 0.006, 0.05, 1);
    bx(M.slate, s * 0.16, 0.358, -0.071, 0.11, 0.006, 0.004);
    rb(M.ivory, s * 0.215, 0.565, 0.22, 0.07, 0.018, 0.07, 0.006, 0.05, 1);
  }
  const art = await drawing(mapArt('안내 지도'), 360, 240);
  fitExact(row); budget(row);
  return { materials: mats, textures: [art], bake: { rays: 32, far: 0.08, strength: 0.18 } };
}

async function makeRobot(row) {
  const lilac = [136, 130, 179];
  const { result: mats, ids: M } = materials([DARK, SLATE, IVORY, lilac], ['dark', 'slate', 'ivory', 'lilac'], 0);
  // Independent rounded feet and slim mechanical legs keep the source's small upright proportions.
  for (const s of [-1, 1]) {
    rb(M.dark, s * 0.12, 0.064, 0.035, 0.142, 0.12, 0.19, 0.038, 0.1);
    rb(M.slate, s * 0.12, 0.22, 0.012, 0.076, 0.25, 0.08, 0.024, 0.1);
  }
  rb(M.lilac, 0, 0.538, 0, 0.402, 0.43, 0.275, 0.04, 0.09);
  // The square ivory head, simple expressive face, and single aerial remain the signature silhouette.
  rb(M.ivory, 0, 0.948, 0, 0.492, 0.405, 0.34, 0.028, 0.085);
  rod(M.slate, [0, 1.151, 0], [0, 1.206, 0], 0.009, 8);
  rb(M.lilac, 0, 1.211, 0, 0.053, 0.043, 0.053, 0.019, 0.05);
  const z = 0.176;
  for (const x of [-0.09, 0.09]) { eye(M.dark, x, 0.969, z, 0.012); eye(M.ivory, x - 0.003, 0.975, z + 0.009, 0.0035); }
  bx(M.dark, -0.014, 0.882, z + 0.004, 0.014, 0.004, 0.003);
  bx(M.dark, 0.014, 0.882, z + 0.004, 0.014, 0.004, 0.003);
  bx(M.dark, 0, 0.876, z + 0.005, 0.019, 0.004, 0.003);
  // Arms extend out to the original full width, with joint bands, cuff rings and soft ivory hands.
  for (const s of [-1, 1]) {
    const shoulder = [s * 0.20, 0.58, 0], elbow = [s * 0.315, 0.56, 0.015], wrist = [s * 0.397, 0.535, 0.025];
    segBox(M.slate, shoulder, elbow, 0.085, 0.092, 0.028); segBox(M.slate, elbow, wrist, 0.066, 0.076, 0.022);
    rb(M.ivory, s * 0.406, 0.535, 0.027, 0.078, 0.082, 0.084, 0.029, 0.07);
    rb(M.ivory, s * 0.291, 0.559, 0.028, 0.016, 0.072, 0.084, 0.006, 0.06, 1);
  }
  // Chest panel seams, friendly controls, four corner fasteners and a tiny Korean nameplate.
  rb(M.ivory, 0, 0.57, 0.145, 0.255, 0.205, 0.018, 0.014, 0.07);
  rb(M.lilac, 0, 0.565, 0.156, 0.228, 0.177, 0.012, 0.01, 0.07);
  for (const x of [-0.072, 0, 0.072]) eye(M.ivory, x, 0.595, 0.167, 0.014);
  rb(M.ivory, 0, 0.506, 0.164, 0.088, 0.026, 0.012, 0.008, 0.05);
  for (const s of [-1, 1]) {
    bx(M.slate, s * 0.158, 0.34, 0.14, 0.032, 0.006, 0.004);
    bx(M.dark, s * 0.153, 0.302, 0.055, 0.052, 0.008, 0.065);
    eye(M.slate, s * 0.207, 0.742, 0.172, 0.008);
  }
  const art = await drawing(cardArt('도움 로봇', '반가워요'), 320, 150);
  decal(M.paper, 0, 0.514, 0.172, 0.083, 0.027, '+z');
  fitExact(row); budget(row);
  return { materials: mats, textures: [art], bake: { rays: 32, far: 0.08, strength: 0.18 } };
}

async function makeExplorer(row) {
  const lilac = [136, 130, 179];
  const { result: mats, ids: M } = materials([DARK, SLATE, IVORY, lilac, [154, 108, 62]], ['dark', 'slate', 'ivory', 'lilac', 'tan'], 0);
  // Tiny separated legs and rounded shoes keep the explorer's original compact stance.
  for (const s of [-1, 1]) {
    rb(M.dark, s * 0.105, 0.058, 0.032, 0.142, 0.11, 0.19, 0.036, 0.1);
    rb(M.slate, s * 0.105, 0.22, 0.012, 0.079, 0.25, 0.085, 0.024, 0.1);
  }
  rb(M.lilac, 0, 0.477, 0, 0.35, 0.46, 0.25, 0.055, 0.095);
  // Original rear pack sits behind the body, with seams, strap ends, flap and a small paper tag.
  rb(M.slate, 0, 0.48, -0.205, 0.34, 0.335, 0.205, 0.034, 0.09);
  for (const s of [-1, 1]) {
    segBox(M.slate, [s * 0.11, 0.675, -0.05], [s * 0.13, 0.49, 0.12], 0.027, 0.026, 0.009);
    bx(M.ivory, s * 0.118, 0.437, -0.097, 0.11, 0.006, 0.004);
  }
  rb(M.ivory, 0, 0.53, -0.097, 0.15, 0.085, 0.012, 0.008, 0.06);
  decal(M.paper, 0, 0.53, -0.089, 0.137, 0.074, '-z');

  // Broad soft-brimmed tan explorer hat and the ivory face are the prominent source details.
  rb(M.ivory, 0, 0.865, 0.025, 0.356, 0.335, 0.31, 0.12, 0.08);
  const brim = cylinder(M.tan, 0, 1.012, 0, row.d / 2, 0.052, { axis: 'y', seg: 32, bevel: 0.008, res: 0.1 });
  for (let i = 0; i < brim.positions.length; i += 3) brim.positions[i] *= row.w / row.d;
  brim.box = { min: [-row.w / 2, 1.012 - 0.026, -row.d / 2], max: [row.w / 2, 1.012 + 0.026, row.d / 2] };
  rb(M.tan, 0, 1.095, -0.008, 0.402, 0.126, 0.315, 0.062, 0.075);
  rb(M.ivory, 0, 0.855, 0.188, 0.043, 0.029, 0.018, 0.011, 0.05);
  for (const x of [-0.058, 0.058]) { eye(M.dark, x, 0.884, 0.194, 0.014); eye(M.ivory, x - 0.003, 0.889, 0.203, 0.004); }
  bx(M.dark, -0.009, 0.823, 0.196, 0.022, 0.004, 0.003); bx(M.dark, 0.009, 0.823, 0.196, 0.022, 0.004, 0.003);
  // Original short reaching arms with cuff seams and pale hands.
  for (const s of [-1, 1]) {
    const shoulder = [s * 0.16, 0.59, 0.005], elbow = [s * 0.273, 0.55, 0.08], paw = [s * 0.353, 0.53, 0.125];
    segBox(M.slate, shoulder, elbow, 0.076, 0.082, 0.025); segBox(M.slate, elbow, paw, 0.06, 0.068, 0.019);
    rb(M.ivory, s * 0.365, 0.526, 0.13, 0.067, 0.068, 0.067, 0.022, 0.07);
  }
  // Five-point star badge, sewn to the front of the original lilac tunic.
  const points = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 - i * Math.PI / 5, r = i % 2 ? 0.035 : 0.078; points.push([Math.cos(a) * r, 0.485 + Math.sin(a) * r]); }
  polygon(M.tan, points, 0.132);
  for (const s of [-1, 1]) rb(M.tan, s * 0.096, 0.728, 0.005, 0.025, 0.024, 0.019, 0.007, 0.05);

  const art = await drawing(cardArt('탐험대', '함께 찾아봐요'), 320, 150);
  fitExact(row); budget(row);
  return { materials: mats, textures: [art], bake: { rays: 32, far: 0.08, strength: 0.18 } };
}

export default async function make(row) {
  if (row.short.startsWith('characters-teacher-')) return makeTeacher(row);
  if (row.short === 'characters-mascot-002') return makeRabbit(row);
  if (row.short === 'characters-mascot-001') return makeRobot(row);
  if (row.short === 'characters-mascot-003') return makeExplorer(row);
  throw new Error(`Unknown prp209 asset: ${row.short}`);
}
