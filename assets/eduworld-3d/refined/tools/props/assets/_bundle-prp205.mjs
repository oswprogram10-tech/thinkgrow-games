// Six teacher characters, refined to retain the colours and held props of their individual source models.
import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const looks = {
  'c132-science-teacher-001-v1': {
    outfit: [218, 204, 175], skin: [101, 48, 28], hair: [96, 66, 41],
    accent: [124, 177, 188], extra: [136, 154, 101], secondary: [85, 109, 118],
    pose: 'lab-tray', item: 'test-tubes', glasses: true, hairStyle: 'short', label: ['과학 준비', '실험 도구'],
  },
  'c132-science-teacher-002-v1': {
    outfit: [218, 204, 175], skin: [175, 105, 67], hair: [30, 22, 18],
    accent: [124, 177, 188], extra: [84, 128, 78], secondary: [58, 103, 66], tan: [154, 108, 62],
    pose: 'lab-tray', item: 'seedlings', glasses: true, hairStyle: 'ponytail', label: ['생명 관찰', '오늘의 실험'],
  },
  'c132-homeroom-teacher-001-v1': {
    outfit: [136, 154, 101], skin: [149, 77, 44], hair: [19, 18, 17],
    accent: [85, 109, 118], extra: [154, 108, 62], secondary: [218, 204, 175],
    pose: 'clipboard', item: 'class-note', glasses: false, hairStyle: 'short', label: ['우리 반', '함께 배워요'],
  },
  'c132-homeroom-teacher-002-v1': {
    outfit: [136, 130, 179], skin: [125, 67, 42], hair: [42, 38, 32],
    accent: [85, 109, 118], extra: [154, 108, 62], secondary: [218, 204, 175],
    pose: 'clipboard', item: 'class-chart', glasses: false, hairStyle: 'bob', label: ['학급 안내', '이번 주 계획'],
  },
  'c132-art-teacher-001-v1': {
    outfit: [136, 154, 101], skin: [175, 105, 67], hair: [66, 37, 20],
    accent: [154, 108, 62], tan: [154, 108, 62], extra: [136, 154, 101], secondary: [118, 152, 166],
    palettePink: [171, 125, 147], paletteLilac: [136, 130, 179],
    pose: 'art-palette', item: 'palette', glasses: false, hairStyle: 'short', hat: true, label: ['미술 수업', '색을 살펴봐요'],
  },
  'c132-art-teacher-002-v1': {
    outfit: [136, 130, 179], skin: [101, 48, 28], hair: [96, 66, 41],
    accent: [154, 108, 62], tan: [154, 108, 62], extra: [85, 109, 118], secondary: [218, 204, 175],
    pose: 'art-palette', item: 'clay-study', glasses: false, hairStyle: 'bob', hat: true, label: ['작품 관찰', '천천히 빚어요'],
  },
};

const rgb = (c) => [...c.map((v) => v / 255), 1];
const PANTS = [25, 38, 50];
const SHOE = [85, 109, 118];
const PAPER = [218, 204, 175];

function soft(m, x, y, z, w, h, d, r = 0.009, res = 0.17) {
  w = Math.max(0.002, w); h = Math.max(0.002, h); d = Math.max(0.002, d);
  // Flat tiny trim, buttons and labels are both crisper and cheaper than a subdivided bevel at this scale.
  if (Math.max(w, h, d) <= 0.065) return box(m, x, y, z, w, h, d, { res: 0 });
  return roundedBox(m, x, y, z, w, h, d, Math.max(0.0005, Math.min(r, w * 0.44, h * 0.44, d * 0.44)), { seg: 1, res: Math.max(res, 0.42) });
}
function flat(m, x, y, z, w, h, d) { box(m, x, y, z, w, h, d, { res: 0 }); }

function segment(m, a, b, depth, thickness, radius) {
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
  const x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2, z = (a[2] + b[2]) / 2;
  const p = roundedBox(m, x, y, z, Math.max(len, 0.002), thickness, depth + Math.abs(b[2] - a[2]),
    Math.max(0.0005, Math.min(radius, thickness * 0.42, depth * 0.42)), { seg: 1, res: 0.42 });
  transform(p, { rotZ: Math.atan2(dy, dx) * 180 / Math.PI, about: [x, y, z] });
}

export default async function make(row) {
  const look = looks[row.short];
  if (!look) throw new Error(`No prp205 character palette for ${row.short}`);
  const W = row.w, D = row.d, H = row.h;
  const OUTFIT = 0, SKIN = 1, HAIR = 2, PANTS_I = 3, SHOE_I = 4, PAPER_I = 5;
  const METAL = 6, ACCENT = 7, TAN = 8, SECONDARY = 9, ART_PINK = 10, ART_LILAC = 11, LABEL = 12;
  const mats = [
    { name: 'Original outfit colour', color: rgb(look.outfit) },
    { name: 'Original skin', color: rgb(look.skin) },
    { name: 'Original hair', color: rgb(look.hair) },
    { name: 'Original dark trousers', color: rgb(PANTS) },
    { name: 'Original blue-grey shoes', color: rgb(SHOE) },
    { name: 'Original warm ivory paper', color: rgb(PAPER) },
    { name: 'Original cool equipment trim', color: rgb(look.secondary || look.accent) },
    { name: 'Original held equipment colour', color: rgb(look.accent) },
    { name: 'Original warm tan accessory', color: rgb(look.tan || look.extra || [154, 108, 62]) },
    { name: 'Original secondary study colour', color: rgb(look.extra || look.secondary || look.accent) },
    { name: 'Original paint colour', color: rgb(look.palettePink || look.accent) },
    { name: 'Original paint colour', color: rgb(look.paletteLilac || look.secondary || look.accent) },
    { name: 'Korean printed labels', texture: 0 },
  ];

  // Shoes, trousers and tunic retain the slim adult silhouette and long-leg proportions of the source meshes.
  const footH = H * 0.082, hipY = H * 0.565, legTop = H * 0.575;
  const torsoY = look.pose === 'lab-tray' ? H * 0.62 : H * 0.645;
  const torsoH = look.pose === 'lab-tray' ? H * 0.35 : H * 0.275;
  const torsoW = W * 0.49, torsoD = D * 0.34, bodyZ = -D * 0.075;
  const torsoBottom = torsoY - torsoH / 2, torsoTop = torsoY + torsoH / 2;
  for (const s of [-1, 1]) {
    const legX = s * W * 0.115, legW = W * 0.115, legD = D * 0.20;
    soft(PANTS_I, legX, (footH + legTop) / 2, bodyZ - D * 0.045, legW, legTop - footH + 0.012, legD, 0.018, 0.15);
    // Pressed trouser crease, ankle seam, and softly capped shoe with a distinct sole.
    flat(PANTS_I, legX, H * 0.34, bodyZ + legD * 0.51, W * 0.006, H * 0.34, D * 0.002);
    const shoeW = W * 0.145, shoeD = D * 0.27;
    soft(SHOE_I, legX, H * 0.020, bodyZ + D * 0.015, shoeW, H * 0.040, shoeD, 0.015, 0.14);
    soft(SHOE_I, legX, H * 0.060, bodyZ + D * 0.020, shoeW * 0.94, H * 0.052, shoeD * 0.89, 0.018, 0.14);
    flat(METAL, legX, H * 0.062, bodyZ + D * 0.149, shoeW * 0.38, H * 0.004, D * 0.003);
  }
  soft(PANTS_I, 0, hipY, bodyZ, W * 0.38, H * 0.10, D * 0.26, 0.022, 0.16);
  flat(METAL, 0, hipY + H * 0.036, bodyZ + D * 0.132, W * 0.34, H * 0.009, D * 0.008);
  soft(ACCENT, 0, hipY + H * 0.036, bodyZ + D * 0.139, W * 0.04, H * 0.025, D * 0.012, 0.004, 0.3);

  // Shirt or lab coat. A front placket, two pockets, little buttons and stitched pocket edges add readable tailoring.
  soft(OUTFIT, 0, torsoY, bodyZ, torsoW, torsoH, torsoD, 0.045, 0.15);
  const chestZ = bodyZ + torsoD / 2 + D * 0.009;
  const collarY = torsoTop - H * 0.035;
  soft(OUTFIT, 0, collarY, chestZ, W * 0.17, H * 0.044, D * 0.034, 0.008, 0.2);
  flat(METAL, 0, torsoY, chestZ + D * 0.003, W * 0.009, torsoH * 0.55, D * 0.003);
  for (const s of [-1, 1]) {
    const px = s * torsoW * 0.30, py = torsoY + torsoH * 0.10;
    soft(OUTFIT, px, py, chestZ + D * 0.008, torsoW * 0.18, torsoH * 0.17, D * 0.012, 0.004, 0.22);
    flat(METAL, px, py + torsoH * 0.065, chestZ + D * 0.016, torsoW * 0.18, H * 0.003, D * 0.002);
    flat(OUTFIT, px + s * torsoW * 0.035, py - torsoH * 0.035, chestZ + D * 0.017, W * 0.008, H * 0.004, D * 0.002);
  }
  for (const f of [0.10, -0.03, -0.16]) {
    soft(PAPER_I, W * 0.015, torsoY + torsoH * f, chestZ + D * 0.016, W * 0.018, H * 0.012, D * 0.006, 0.002, 0.4);
  }

  // Neck and head meet at the collar; facial features stay small, with a tidy hairline and a soft rear hair mass.
  const headW = W * 0.31, headH = H * 0.18, headD = D * 0.28;
  const headY = H * 0.89, headZ = -D * 0.10, headBottom = headY - headH / 2;
  soft(SKIN, 0, H * 0.795, bodyZ, headW * 0.36, H * 0.095, headD * 0.58, 0.012, 0.12);
  soft(SKIN, 0, headY, headZ, headW, headH, headD, 0.055, 0.095);
  const faceZ = headZ + headD / 2 + D * 0.006;
  for (const s of [-1, 1]) {
    soft(SKIN, s * headW * 0.49, headY - H * 0.01, headZ, headW * 0.14, headH * 0.24, headD * 0.30, 0.008, 0.15);
    const eyeX = s * headW * 0.22, eyeY = headY + H * 0.006;
    soft(PAPER_I, eyeX, eyeY, faceZ + D * 0.006, headW * 0.15, H * 0.018, D * 0.012, 0.004, 0.4);
    soft(PANTS_I, eyeX + s * W * 0.004, eyeY, faceZ + D * 0.014, W * 0.012, H * 0.014, D * 0.008, 0.003, 0.4);
  }
  soft(SKIN, 0, headY - H * 0.025, faceZ + D * 0.018, W * 0.022, H * 0.025, D * 0.024, 0.007, 0.3);
  flat(HAIR, 0, headY - H * 0.064, faceZ + D * 0.012, W * 0.038, H * 0.004, D * 0.003);
  // Hair crown matches the original model's own hair colour and meets the back/nape lock without gaps.
  soft(HAIR, 0, H * 0.965, headZ - D * 0.10, headW * 0.98, H * 0.070, headD * 0.75, 0.030, 0.10);
  const rearDepth = D * 0.27;
  const rearZ = -D / 2 + rearDepth / 2;
  if (look.hairStyle === 'ponytail') {
    soft(HAIR, W * 0.035, H * 0.885, rearZ, W * 0.045, H * 0.11, rearDepth, 0.018, 0.10);
    soft(METAL, W * 0.035, H * 0.91, headZ - headD * 0.45, W * 0.06, H * 0.017, D * 0.018, 0.004, 0.3);
  } else if (look.hairStyle === 'bob') {
    soft(HAIR, 0, H * 0.875, rearZ, W * 0.14, H * 0.15, rearDepth, 0.038, 0.11);
    for (const s of [-1, 1]) soft(HAIR, s * headW * 0.43, H * 0.875, headZ + D * 0.008, headW * 0.19, H * 0.17, headD * 0.54, 0.016, 0.12);
  } else {
    soft(HAIR, 0, H * 0.966, rearZ, W * 0.09, H * 0.060, rearDepth, 0.025, 0.11);
  }
  if (look.hat) {
    soft(OUTFIT, 0, H * 0.974, headZ + D * 0.014, headW * 0.91, H * 0.052, headD * 0.82, 0.013, 0.10);
    soft(OUTFIT, 0, H * 0.989, headZ + D * 0.055, headW * 1.30, H * 0.022, headD * 0.98, 0.009, 0.11);
    flat(ACCENT, 0, H * 0.979, headZ + D * 0.058, headW * 0.72, H * 0.003, D * 0.003);
  } else {
    // Fine side locks give both the front and rear views a finished hairline.
    for (const s of [-1, 1]) soft(HAIR, s * headW * 0.43, headY - H * 0.055, headZ - D * 0.01, headW * 0.19, H * 0.085, headD * 0.56, 0.009, 0.13);
  }

  // The two science teachers wear the original blue-grey spectacles: rims, bridge and side temples.
  if (look.glasses) {
    const fy = headY + H * 0.006, fz = faceZ + D * 0.024, lensW = headW * 0.23, lensH = H * 0.035, bar = W * 0.009;
    for (const s of [-1, 1]) {
      const cx = s * headW * 0.22;
      flat(METAL, cx, fy + lensH / 2, fz, lensW, bar, D * 0.008);
      flat(METAL, cx, fy - lensH / 2, fz, lensW, bar, D * 0.008);
      flat(METAL, cx - lensW / 2, fy, fz, bar, lensH, D * 0.008);
      flat(METAL, cx + lensW / 2, fy, fz, bar, lensH, D * 0.008);
    }
    flat(METAL, 0, fy, fz + D * 0.002, headW * 0.12, bar, D * 0.008);
    for (const s of [-1, 1]) flat(METAL, s * headW * 0.48, fy, faceZ, headW * 0.15, bar, D * 0.055);
  }

  // Arms bend out from the shoulders and return to the held prop. The broad cuff reaches the source's full width.
  const itemY = look.pose === 'lab-tray' ? H * 0.695 : look.pose === 'clipboard' ? H * 0.635 : H * 0.61;
  const itemW = look.item === 'test-tubes' || look.item === 'seedlings' ? W * 0.84
    : look.item === 'class-note' || look.item === 'class-chart' ? W * 0.58
      : look.item === 'palette' ? W * 0.40 : W * 0.38;
  const gripX = itemW / 2 - W * 0.022;
  const itemDepth = look.pose === 'lab-tray' ? D * 0.20 : look.item === 'clay-study' ? D * 0.22 : look.pose === 'clipboard' ? D * 0.028 : D * 0.034;
  const itemZ = D / 2 - itemDepth / 2;
  const itemFront = D / 2;
  for (const s of [-1, 1]) {
    const shoulder = [s * W * 0.205, torsoTop - H * 0.016, -D * 0.015];
    const elbow = [s * W * 0.45, H * 0.715, D * 0.20];
    const wrist = [s * gripX, itemY, itemFront - D * 0.04];
    segment(OUTFIT, shoulder, elbow, D * 0.09, H * 0.070, 0.018);
    // Small elbow cuff extends precisely to +/- half-width and overlaps the sleeve.
    soft(OUTFIT, s * W * 0.465, H * 0.715, D * 0.205, W * 0.070, H * 0.078, D * 0.16, 0.014, 0.12);
    segment(OUTFIT, elbow, wrist, D * 0.065, H * 0.056, 0.014);
    soft(METAL, s * gripX, itemY, itemFront - D * 0.07, W * 0.092, H * 0.042, D * 0.055, 0.008, 0.16);
    const palmZ = itemFront - D * 0.04;
    soft(SKIN, s * gripX, itemY, palmZ, W * 0.073, H * 0.048, D * 0.075, 0.011, 0.15);
    soft(SKIN, s * (gripX + W * 0.022), itemY + H * 0.012, palmZ + D * 0.015, W * 0.038, H * 0.026, D * 0.030, 0.007, 0.2);
    flat(METAL, s * gripX, itemY - H * 0.024, palmZ + D * 0.020, W * 0.023, H * 0.003, D * 0.002);
  }

  // A small Korean staff badge and seam remain on the garment, rather than replacing its source colour.
  const badgeX = torsoW * 0.31, badgeY = torsoY + torsoH * 0.27;
  soft(PAPER_I, badgeX, badgeY, chestZ + D * 0.023, torsoW * 0.19, torsoH * 0.105, D * 0.018, 0.004, 0.3);
  decal(LABEL, badgeX, badgeY, chestZ + D * 0.034, torsoW * 0.165, torsoH * 0.075, '+z');
  flat(METAL, -torsoW * 0.39, torsoY - torsoH * 0.40, chestZ + D * 0.008, W * 0.004, torsoH * 0.12, D * 0.002);

  if (look.pose === 'lab-tray') {
    // Rounded lab tray, contrasting lip and inset work surface echo the original blue-grey carried setup.
    soft(METAL, 0, itemY - H * 0.024, itemZ, itemW, H * 0.042, itemDepth, 0.012, 0.13);
    soft(ACCENT, 0, itemY + H * 0.002, itemZ + D * 0.004, itemW * 0.95, H * 0.014, itemDepth * 0.86, 0.006, 0.13);
    for (const s of [-1, 1]) soft(METAL, s * itemW * 0.475, itemY + H * 0.021, itemZ, W * 0.025, H * 0.031, itemDepth * 0.94, 0.006, 0.10);
    soft(PAPER_I, 0, itemY - H * 0.003, itemFront - D * 0.003, W * 0.14, H * 0.022, D * 0.003, 0.003, 0.4);
    decal(LABEL, 0, itemY - H * 0.003, itemFront, W * 0.12, H * 0.016, '+z');
    if (look.item === 'test-tubes') {
      // Three capped specimen tubes with liquid marks, a reagent vial, and a small stirrer.
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * W * 0.20, z = itemZ + D * 0.018, y0 = itemY + H * 0.035;
        cylinder(ACCENT, x, y0 + H * 0.047, z, W * 0.026, H * 0.106, { axis: 'y', seg: 8, bevel: H * 0.008, res: 0.12 });
        soft(SECONDARY, x, y0 + H * 0.019, z + D * 0.003, W * 0.035, H * 0.025, D * 0.030, 0.004, 0.12);
        cylinder(PAPER_I, x, y0 + H * 0.103, z, W * 0.030, H * 0.014, { axis: 'y', seg: 8, bevel: H * 0.003, res: 0.08 });
        flat(METAL, x, y0 + H * 0.041, z + D * 0.020, W * 0.025, H * 0.003, D * 0.002);
      }
      cylinder(SECONDARY, W * 0.305, itemY + H * 0.078, itemZ + D * 0.025, W * 0.032, H * 0.105, { axis: 'y', seg: 8, bevel: H * 0.009, res: 0.1 });
      cylinder(ACCENT, W * 0.305, itemY + H * 0.135, itemZ + D * 0.025, W * 0.021, H * 0.018, { axis: 'y', seg: 8, bevel: H * 0.003, res: 0.08 });
      flat(PAPER_I, -W * 0.305, itemY + H * 0.10, itemZ + D * 0.030, W * 0.012, H * 0.12, D * 0.003);
    } else {
      // Three sample pots with dark soil, a stem and paired leaves, plus small species tags.
      for (let i = 0; i < 3; i++) {
        const x = (i - 1) * W * 0.205, z = itemZ + D * 0.020, potY = itemY + H * 0.046;
        soft(TAN, x, potY, z, W * 0.11, H * 0.075, D * 0.085, 0.011, 0.13);
        flat(HAIR, x, potY + H * 0.038, z + D * 0.002, W * 0.092, H * 0.008, D * 0.070);
        cylinder(SECONDARY, x, potY + H * 0.097, z, W * 0.008, H * 0.11, { axis: 'y', seg: 6, res: 0.1 });
        for (const side of [-1, 1]) {
          const leaf = soft(SECONDARY, x + side * W * 0.026, potY + H * 0.115, z + D * 0.002, W * 0.065, H * 0.026, D * 0.022, 0.009, 0.09);
          transform(leaf, { rotZ: side * 26, about: [x + side * W * 0.026, potY + H * 0.115, z + D * 0.002] });
        }
        flat(PAPER_I, x + W * 0.065, potY + H * 0.027, z + D * 0.049, W * 0.038, H * 0.024, D * 0.004);
      }
      flat(METAL, 0, itemY + H * 0.034, itemZ + D * 0.055, itemW * 0.57, H * 0.006, D * 0.004);
    }
  } else if (look.pose === 'clipboard') {
    // An ivory-backed teacher's board with a tan folio edge, spring clip, Korean title and neat classroom notes.
    const boardH = H * 0.245, boardY = itemY + H * 0.018, boardD = D * 0.028;
    soft(TAN, 0, boardY, itemZ, itemW, boardH, boardD, 0.009, 0.13);
    soft(PAPER_I, 0, boardY + H * 0.006, itemZ + boardD / 2 - D * 0.008, itemW * 0.92, boardH * 0.91, D * 0.009, 0.006, 0.12);
    soft(METAL, 0, boardY + boardH * 0.455, itemFront - D * 0.008, itemW * 0.23, H * 0.026, D * 0.009, 0.004, 0.11);
    flat(ACCENT, 0, boardY + boardH * 0.25, itemFront - D * 0.004, itemW * 0.58, H * 0.006, D * 0.003);
    flat(METAL, 0, boardY + boardH * 0.13, itemFront - D * 0.004, itemW * 0.44, H * 0.004, D * 0.003);
    decal(LABEL, 0, boardY + boardH * 0.35, itemFront - D * 0.002, itemW * 0.48, H * 0.033, '+z');
    // Bottom ruled notes and a folded corner tab give the handout a used-but-neat finish.
    for (let i = 0; i < 3; i++) flat(ACCENT, 0, boardY - boardH * (0.08 + i * 0.12), itemFront - D * 0.002,
      itemW * (0.60 - i * 0.08), H * 0.0035, D * 0.002);
    soft(PAPER_I, itemW * 0.39, boardY - boardH * 0.37, itemFront - D * 0.005, itemW * 0.07, boardH * 0.10, D * 0.004, 0.003, 0.3);
    if (look.item === 'class-chart') {
      flat(METAL, -itemW * 0.28, boardY - boardH * 0.035, itemFront - D * 0.002, W * 0.006, boardH * 0.42, D * 0.003);
      for (let i = 0; i < 3; i++) {
        soft(ACCENT, -itemW * 0.16 + i * itemW * 0.16, boardY - boardH * 0.04, itemFront - D * 0.004, W * 0.035, H * 0.027, D * 0.006, 0.004, 0.25);
        flat(TAN, -itemW * 0.16 + i * itemW * 0.16, boardY - boardH * 0.23, itemFront - D * 0.002, W * 0.055, H * 0.004, D * 0.003);
      }
      flat(SECONDARY, itemW * 0.30, boardY - boardH * 0.02, itemFront - D * 0.002, W * 0.055, H * 0.035, D * 0.004);
    } else {
      soft(TAN, -itemW * 0.28, boardY - boardH * 0.20, itemFront - D * 0.006, W * 0.055, H * 0.026, D * 0.006, 0.004, 0.2);
    }
  } else if (look.item === 'palette') {
    // Warm wood palette with thumb opening, four source-coloured paint dabs, a paintbrush and a paper swatch.
    const paletteY = itemY - H * 0.005, paletteZ = itemZ - D * 0.015;
    soft(TAN, 0, paletteY, paletteZ, itemW, H * 0.14, itemDepth, 0.045, 0.11);
    soft(PAPER_I, W * 0.02, paletteY + H * 0.006, itemFront - D * 0.014, itemW * 0.64, H * 0.08, D * 0.008, 0.025, 0.12);
    for (const [i, m] of [METAL, SECONDARY, ART_PINK, ART_LILAC].entries()) {
      const x = (i - 1.5) * W * 0.075;
      const dabR = W * 0.020;
      cylinder(m, x, paletteY + H * 0.047, itemFront - D * 0.0045, dabR, D * 0.009, { axis: 'z', seg: 8, bevel: D * 0.002, res: 0.08 });
    }
    const brush = soft(METAL, W * 0.155, paletteY + H * 0.025, itemFront - D * 0.015, W * 0.30, H * 0.012, D * 0.010, 0.004, 0.12);
    transform(brush, { rotZ: -9, about: [W * 0.155, paletteY + H * 0.025, itemFront - D * 0.015] });
    soft(ACCENT, W * 0.29, paletteY + H * 0.049, itemFront - D * 0.018, W * 0.055, H * 0.020, D * 0.014, 0.005, 0.1);
    flat(PAPER_I, -itemW * 0.25, paletteY - H * 0.015, itemFront - D * 0.005, itemW * 0.30, H * 0.003, D * 0.003);
  } else {
    // The activity art teacher carries a small clay study: a rounded vessel, foot ring, neck and incised ivory band.
    const clayY = itemY - H * 0.004, radius = Math.min(W * 0.18, D * 0.19), clayZ = itemFront - radius;
    cylinder(TAN, 0, clayY, clayZ, radius, H * 0.15, { axis: 'y', seg: 12, bevel: H * 0.063, res: 0.10 });
    cylinder(METAL, 0, clayY - H * 0.085, clayZ, radius * 0.72, H * 0.022, { axis: 'y', seg: 12, bevel: H * 0.008, res: 0.08 });
    cylinder(TAN, 0, clayY + H * 0.112, clayZ, radius * 0.58, H * 0.045, { axis: 'y', seg: 12, bevel: H * 0.010, res: 0.08 });
    cylinder(PAPER_I, 0, clayY + H * 0.130, clayZ, radius * 0.66, H * 0.012, { axis: 'y', seg: 12, bevel: H * 0.004, res: 0.06 });
    flat(ACCENT, 0, clayY - H * 0.045, clayZ + radius * 0.84, radius * 1.18, H * 0.004, D * 0.003);
  }

  const textures = [await labelTexture([
    { text: look.label[0], size: 40, color: '#52656b' },
    { text: look.label[1], size: 27, color: '#78664f' },
  ], { paper: '#eadfca', border: '#9caeb0', radius: 12, out: [256, 112] })];
  return { materials: mats, textures };
}
