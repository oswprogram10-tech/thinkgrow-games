// Six portable learner characters. The garment, skin, hair and equipment colours below are read from
// each model's own source GLB vertex colours; keep the individual colourways attached to their original parts.
import { roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { fabricTexture, labelTexture } from '../../style.mjs';

const looks = {
  'c132-high-school-learner-001-v1': { clothes: [118, 152, 166], skin: [175, 105, 67], hair: [31, 22, 18], glasses: false, child: false, pony: false, xAdjust: 0.008686564, kind: 'book', title: '학습 노트', sub: '오늘도 화이팅' },
  'c132-high-school-learner-002-v1': { clothes: [171, 125, 147], skin: [101, 48, 28], hair: [19, 18, 17], glasses: false, child: false, pony: false, xAdjust: 0.008686564, kind: 'tablet', title: '수업 준비', sub: '배움 중' },
  'c132-adult-learner-001-v1': { clothes: [136, 154, 101], skin: [204, 128, 81], hair: [66, 37, 20], glasses: true, child: false, pony: true, xAdjust: 0.008686564, kind: 'book', title: '배움 노트', sub: '오늘의 기록' },
  'c132-adult-learner-002-v1': { clothes: [136, 130, 179], skin: [212, 155, 110], hair: [96, 66, 41], glasses: true, child: false, pony: false, xAdjust: 0.008686564, kind: 'tablet', title: '학습 화면', sub: '함께 배워요' },
  'c132-preschool-learner-001-v1': { clothes: [118, 152, 166], skin: [149, 77, 44], hair: [66, 37, 20], glasses: true, child: true, pony: false, xAdjust: 0.008686564, kind: 'book', title: '그림 노트', sub: '즐겁게 배워요' },
  'c132-preschool-learner-002-v1': { clothes: [171, 125, 147], skin: [125, 67, 42], hair: [96, 66, 41], glasses: true, child: true, pony: false, xAdjust: 0.008686564, kind: 'book', title: '오늘의 책', sub: '참 잘했어요' },
};

const rgb = (c) => [...c.map((v) => v / 255), 1];
const darken = (c, k) => c.map((v) => Math.round(v * k));
// Original COLOR_0 values are linear, while fabricTexture produces an sRGB image.
// Encode the source values so the texture renders at the same lightness as the original vertex colors.
const garmentTextureColor = (c) => c.map((v) => {
  const linear = v / 255;
  const srgb = linear <= 0.0031308 ? linear * 12.92 : 1.055 * linear ** (1 / 2.4) - 0.055;
  return Math.round(srgb * 255);
});

function soft(m, x, y, z, w, h, d, r = 0.008, res = 0.17) {
  return roundedBox(m, x, y, z, w, h, d, Math.min(r, w * 0.45, h * 0.45, d * 0.45), { seg: 1, res });
}
function flat(m, x, y, z, w, h, d) { box(m, x, y, z, w, h, d, { res: 0 }); }

export default async function make(row) {
  const look = looks[row.short];
  if (!look) throw new Error(`No prp197 character palette for ${row.short}`);
  const W = row.w, D = row.d, H = row.h, child = look.child;
  const CLOTH = 0, SKIN = 1, HAIR = 2, PANTS = 3, SOLE = 4, IVORY = 5, TRIM = 6, SCREEN = 7, DARK = 8, LABEL = 9;
  const trim = [85, 109, 118]; // the model's original cool equipment / stitch colour
  const pale = [218, 204, 176]; // the model's original warm ivory paper/detail colour
  const screen = [124, 177, 188]; // original active-device screen colour
  const pants = [25, 38, 50];
  const shoe = [46, 66, 77];
  const bodyZ = -D * 0.035;
  const headY = child ? H * 0.825 : H * 0.89;
  const headW = child ? W * 0.41 : W * 0.34;
  const headH = child ? H * 0.215 : H * 0.185;
  const headD = D * 0.245;
  const headZ = -D * 0.035;
  const headBottom = headY - headH / 2;
  const itemY = child ? H * 0.575 : look.kind === 'tablet'
    ? H * (row.short.includes('adult') ? 0.715 : 0.73)
    : H * (row.short.includes('adult') ? 0.64 : 0.675);
  const itemW = child ? W * 0.59 : W * 0.58;
  const itemH = child ? H * 0.16 : look.kind === 'tablet' ? H * 0.14 : H * (row.short.includes('adult') ? 0.162 : 0.205);
  const itemD = D * 0.075;
  const itemZ = D * 0.4625;
  const itemFront = itemZ + itemD / 2;

  // Low, rounded shoes; trousers are split into two visible legs with a soft waist seam.
  const footH = child ? H * 0.075 : H * 0.062;
  const legTop = child ? H * 0.445 : H * 0.585;
  const hipY = legTop - H * (child ? 0.012 : 0.035);
  // Keep the two trouser legs separated and slender, as in each source mesh.
  const legX = W * (child ? 0.18 : 0.19);
  const legW = W * (child ? 0.15 : 0.13);
  const legD = D * 0.225;
  for (const s of [-1, 1]) {
    soft(PANTS, s * legX, (footH + legTop) / 2, bodyZ - D * 0.012, legW, legTop - footH, legD, 0.018, 0.19);
    // A quiet pressed crease and a rounded shoe with a separate, narrow sole.
    flat(TRIM, s * legX, legTop * 0.62, bodyZ + legD * 0.505, legW * 0.035, legTop * 0.49, 0.0025);
    const shoeW = W * (child ? 0.19 : 0.16), shoeD = D * 0.23, shoeY = footH * 0.43;
    soft(SOLE, s * legX, shoeY * 0.42, bodyZ + D * 0.018, shoeW, shoeY * 0.84, shoeD, 0.018, 0.16);
    soft(PANTS, s * legX, shoeY + footH * 0.14, bodyZ + D * 0.028, shoeW * 0.97, footH * 0.59, shoeD * 0.9, 0.022, 0.15);
    flat(TRIM, s * legX, shoeY + footH * 0.21, bodyZ + D * 0.028 + shoeD * 0.456, shoeW * 0.42, 0.0035, 0.002);
  }
  soft(PANTS, 0, hipY, bodyZ, W * 0.39, H * (child ? 0.105 : 0.075), D * 0.265, 0.025, 0.17);
  // Belt / waist seam is deliberately small, so the original dark trouser colour remains dominant.
  flat(TRIM, 0, hipY + H * 0.045, bodyZ + D * 0.137, W * 0.36, H * 0.012, D * 0.025);
  flat(IVORY, 0, hipY + H * 0.045, bodyZ + D * 0.153, W * 0.042, H * 0.028, D * 0.009);

  // Shirt / top: rounded torso, short collar, fine front placket, sleeve seams and a tiny name badge.
  const torsoY = child ? H * 0.575 : H * 0.68;
  const torsoH = child ? H * 0.245 : H * 0.25;
  const torsoW = W * (child ? 0.57 : 0.56);
  const torsoD = D * 0.315;
  soft(CLOTH, 0, torsoY, bodyZ, torsoW, torsoH, torsoD, 0.06, 0.16);
  const torsoFront = bodyZ + torsoD / 2 + 0.002;
  const collarY = torsoY + torsoH * 0.47;
  soft(CLOTH, 0, collarY, torsoFront + D * 0.012, W * 0.19, H * 0.042, D * 0.038, 0.009, 0.25);
  flat(TRIM, 0, torsoY + torsoH * 0.18, torsoFront + 0.004, W * 0.018, torsoH * 0.48, 0.003);
  for (const dy of [-0.055, 0, 0.055]) {
    const by = torsoY + torsoH * (0.08 + dy);
    flat(IVORY, 0, by, torsoFront + D * 0.01, W * 0.018, H * 0.012, D * 0.009);
  }
  // Two shallow chest pockets, topstitch marks and tiny pocket corners.
  for (const s of [-1, 1]) {
    const px = s * torsoW * 0.29, py = torsoY + torsoH * 0.20;
    flat(CLOTH, px, py, torsoFront + 0.003, torsoW * 0.13, torsoH * 0.12, D * 0.018);
    flat(TRIM, px, py + torsoH * 0.075, torsoFront + D * 0.015, torsoW * 0.15, H * 0.003, D * 0.002);
  }
  // Short shoulder-to-wrist sleeves, cuffs, folded forearms and hands supporting the portable item.
  const shoulderY = child ? H * 0.655 : H * 0.785;
  const handY = itemY - itemH * 0.10;
  const handW = W * 0.105;
  const sleeveD = D * 0.19;
  const sleeveAngle = 42 * Math.PI / 180;
  const sleeveW = W * 0.32, sleeveH = H * 0.055;
  const sleeveX = W / 2 - sleeveW / 2 * Math.cos(sleeveAngle) - sleeveH / 2 * Math.sin(sleeveAngle) + look.xAdjust;
  for (const s of [-1, 1]) {
    const sleeveY = shoulderY - H * 0.02, sleeveZ = bodyZ + D * 0.015;
    const sleeve = soft(CLOTH, s * sleeveX, sleeveY, sleeveZ, sleeveW, sleeveH, sleeveD, 0.021, 0.14);
    transform(sleeve, { rotZ: -s * 42, about: [s * sleeveX, sleeveY, sleeveZ] });
    const forearmY = (shoulderY + handY) * 0.5;
    const forearm = soft(CLOTH, s * W * 0.32, forearmY, D * 0.29, W * 0.28, H * 0.065, D * 0.22, 0.02, 0.14);
    transform(forearm, { rotZ: s * 22, about: [s * W * 0.32, forearmY, D * 0.29] });
    flat(TRIM, s * W * 0.265, handY + H * 0.024, D * 0.382, W * 0.09, H * 0.024, D * 0.075);
    const hx = s * (itemW * 0.5 - handW * 0.42);
    soft(SKIN, hx, handY, itemFront - D * 0.045, handW, H * (child ? 0.054 : 0.048), D * 0.075, 0.012, 0.24);
    // A thumb lies over the near edge; two fine finger creases make the grip readable.
    soft(SKIN, s * (itemW * 0.46), handY + H * 0.005, itemFront - D * 0.025, W * 0.042, H * 0.026, D * 0.025, 0.008, 0.3);
    flat(TRIM, s * (W / 2 - handW * 0.54), handY - H * 0.008, itemFront - D * 0.065, handW * 0.28, H * 0.003, D * 0.002);
  }

  // Original portable folder on the basic roles, or a bright blue-grey tablet on the active roles.
  if (look.kind === 'book') {
    soft(IVORY, 0, itemY, itemZ - 0.001, itemW, itemH, itemD, 0.012, 0.12);
    soft(TRIM, -itemW * 0.445, itemY, itemFront - 0.0004, itemW * 0.075, itemH * 0.98, 0.0005, 0.0002, 0.18);
    // Repeated ruled lines echo the source prop's striped cover; a warm ivory name slip carries Korean text.
    for (let i = 0; i < 3; i++) {
      const y = itemY + itemH * (0.18 - i * 0.12);
      flat(TRIM, 0, y, itemFront - 0.0003, itemW * 0.61, H * 0.0045, 0.0004);
    }
    decal(LABEL, itemW * 0.21, itemY - itemH * 0.27, itemFront, itemW * 0.42, itemH * 0.25, '+z');
    // Three exposed paper edges and a small corner tab.
    for (let i = 0; i < 2; i++) flat(IVORY, itemW * 0.31, itemY - itemH * (0.48 + i * 0.018), itemZ, itemW * 0.19, H * 0.0035, itemD * 0.82);
    flat(TRIM, itemW * 0.405, itemY + itemH * 0.40, itemFront - 0.00035, itemW * 0.055, itemH * 0.075, 0.0005);
  } else {
    const deviceD = D * 0.075;
    soft(TRIM, 0, itemY, itemZ, itemW, itemH, deviceD, 0.016, 0.13);
    const deviceFront = itemZ + deviceD / 2;
    soft(SCREEN, 0, itemY + itemH * 0.015, deviceFront - D * 0.006, itemW * 0.89, itemH * 0.76, D * 0.004, 0.009, 0.15);
    // Opaque screen glint, lower control strip, front camera and side power key.
    const glint = soft(IVORY, -itemW * 0.26, itemY + itemH * 0.12, deviceFront - D * 0.007, itemW * 0.028, itemH * 0.52, D * 0.003, 0.004, 0.5);
    transform(glint, { rotZ: 17, about: [-itemW * 0.26, itemY + itemH * 0.12, deviceFront - D * 0.007] });
    flat(PANTS, 0, itemY - itemH * 0.405, deviceFront - D * 0.005, itemW * 0.88, itemH * 0.085, D * 0.008);
    flat(IVORY, 0, itemY - itemH * 0.405, deviceFront - D * 0.004, itemW * 0.09, itemH * 0.024, D * 0.004);
    soft(DARK, itemW * 0.475, itemY + itemH * 0.19, itemZ, D * 0.018, itemH * 0.065, D * 0.025, 0.004, 0.5);
    flat(IVORY, itemW * 0.36, itemY + itemH * 0.42, deviceFront - D * 0.005, itemW * 0.17, itemH * 0.06, D * 0.004);
  }

  // Neck and head. Rounded facial planes, ears and deliberately small features preserve the source's friendly scale.
  const neckH = child ? H * 0.075 : H * 0.065;
  soft(SKIN, 0, headBottom + neckH * 0.48, headZ, headW * 0.38, neckH, headD * 0.58, 0.012, 0.16);
  soft(SKIN, 0, headY, headZ, headW, headH, headD, Math.min(headW * 0.33, headH * 0.2, headD * 0.43), 0.10);
  const faceZ = headZ + headD * 0.5 + D * 0.006;
  // A smooth hair cap covers the rear of the skull in the back view, matching the source hairstyle colour.
  soft(HAIR, 0, headY - headH * 0.015, headZ - headD * 0.41, headW * 0.98, headH * 0.86, headD * 0.205,
    Math.min(headW * 0.18, headH * 0.12, headD * 0.09), 0.12);
  for (const s of [-1, 1]) {
    soft(SKIN, s * headW * 0.49, headY - headH * 0.025, headZ, headW * 0.16, headH * 0.23, headD * 0.34, 0.012, 0.2);
    const eyeX = s * headW * 0.23, eyeY = headY + headH * 0.055;
    soft(IVORY, eyeX, eyeY, faceZ + D * 0.004, headW * 0.17, headH * 0.105, D * 0.018, 0.005, 0.35);
    soft(HAIR, eyeX + s * headW * 0.018, eyeY, faceZ + D * 0.014, headW * 0.052, headH * 0.074, D * 0.01, 0.003, 0.4);
    soft(HAIR, eyeX, eyeY + headH * 0.09, faceZ + D * 0.004, headW * 0.20, headH * 0.035, D * 0.009, 0.003, 0.5);
  }
  soft(SKIN, 0, headY - headH * 0.045, faceZ + D * 0.015, headW * 0.12, headH * 0.105, D * 0.026, 0.008, 0.3);
  flat(HAIR, 0, headY - headH * 0.22, faceZ + D * 0.012, headW * 0.14, headH * 0.023, D * 0.009);

  // Hair crown, layered side locks and a discreet nape lock; children's hats retain their own shirt-colourway.
  const crownH = child ? H * 0.018 : H * 0.052;
  const crownBottom = child ? H * 0.925 : H - crownH;
  soft(HAIR, 0, crownBottom + crownH * 0.5, headZ - D * 0.015, headW * 1.02, crownH, headD * 1.08, 0.025, 0.12);
  if (child) {
    // Soft bucket cap with a forward brim and stitched band; hat colour matches the source garment, not the sibling.
    soft(CLOTH, 0, H - H * 0.045, headZ + D * 0.01, headW * 1.32, H * 0.09, headD * 1.28, 0.04, 0.11);
    soft(CLOTH, 0, H - H * 0.074, headZ + D * 0.04, headW * 1.48, H * 0.025, headD * 1.55, 0.02, 0.12);
    flat(TRIM, 0, H - H * 0.075, headZ + D * 0.04 + headD * 0.79, headW * 0.82, H * 0.0035, D * 0.002);
  } else {
    for (const s of [-1, 1]) {
      soft(HAIR, s * headW * 0.42, headY - headH * 0.12, headZ + D * 0.006, headW * 0.22, headH * 0.47, headD * 0.72, 0.018, 0.13);
      soft(HAIR, s * headW * 0.48, headY - headH * 0.30, headZ - D * 0.015, headW * 0.11, headH * 0.24, headD * 0.55, 0.012, 0.2);
    }
    if (look.pony) {
      const pony = soft(HAIR, headW * 0.10, headY - headH * 0.50, -D * 0.34, headW * 0.22, headH * 0.42, D * 0.32, 0.022, 0.1);
      transform(pony, { rotZ: -12, about: [headW * 0.10, headY - headH * 0.50, -D * 0.34] });
    } else {
      // A short nape lock gives the rear silhouette its measured depth while reading as hair, not a carried pack.
      soft(HAIR, headW * 0.08, headY - headH * 0.48, -D * 0.34, headW * 0.05, headH * 0.06, D * 0.32, 0.003, 0.12);
    }
  }

  // Adult and preschool learners wear the source's small cool-toned spectacles: top/bottom rims, bridge and temples.
  if (look.glasses) {
    const frameY = headY + headH * 0.05, frameZ = faceZ + D * 0.023;
    for (const s of [-1, 1]) {
      const ex = s * headW * 0.23, ew = headW * 0.24, eh = headH * 0.145, t = Math.max(0.003, W * 0.008);
      flat(TRIM, ex, frameY + eh / 2, frameZ, ew, t, D * 0.009);
      flat(TRIM, ex, frameY - eh / 2, frameZ, ew, t, D * 0.009);
      for (const dx of [-1, 1]) flat(TRIM, ex + dx * ew / 2, frameY, frameZ, t, eh, D * 0.009);
    }
    flat(TRIM, 0, frameY, frameZ + D * 0.003, headW * 0.12, W * 0.008, D * 0.01);
    for (const s of [-1, 1]) flat(TRIM, s * headW * 0.50, frameY + headH * 0.012, frameZ - D * 0.025, headW * 0.14, W * 0.008, D * 0.055);
  }

  // Small Korean school / learner ID badge and a shirt-side seam.
  const badgeX = torsoW * 0.32, badgeY = torsoY + torsoH * 0.34;
  soft(IVORY, badgeX, badgeY, torsoFront + D * 0.02, torsoW * 0.18, torsoH * 0.105, D * 0.018, 0.005, 0.35);
  decal(LABEL, badgeX, badgeY, torsoFront + D * 0.03, torsoW * 0.16, torsoH * 0.073, '+z');
  flat(TRIM, -torsoW * 0.38, torsoY - torsoH * 0.39, torsoFront + 0.003, H * 0.003, torsoH * 0.15, D * 0.002);

  // A warm-ivory rear school bag belongs only to the preschool source models; straps and buckle stay on the same back.
  if (child) {
    const bagW = W * 0.39, bagH = H * 0.235, bagD = D * 0.12, bagY = H * 0.505;
    const bagZ = -D / 2 + bagD / 2;
    const bagRearZ = bagZ - bagD * 0.51, flapZ = bagRearZ - D * 0.004;
    soft(IVORY, 0, bagY, bagZ, bagW, bagH, bagD, 0.025, 0.12);
    for (const s of [-1, 1]) {
      // The source bag straps use the cool blue-grey frame colour, and sit on its visible rear face.
      flat(TRIM, s * bagW * 0.35, bagY + bagH * 0.17, bagRearZ, bagW * 0.10, bagH * 0.72, D * 0.008);
      flat(TRIM, s * bagW * 0.35, bagY - bagH * 0.34, bagRearZ - D * 0.001, bagW * 0.12, H * 0.012, D * 0.008);
    }
    soft(IVORY, 0, bagY + bagH * 0.22, flapZ, bagW * 0.58, bagH * 0.30, D * 0.008, 0.01, 0.2);
    flat(TRIM, 0, bagY - bagH * 0.28, flapZ, bagW * 0.08, bagH * 0.10, D * 0.006);
    for (const s of [-1, 1]) flat(IVORY, s * bagW * 0.32, bagY + bagH * 0.43, bagRearZ - D * 0.002, W * 0.025, H * 0.012, D * 0.006);
    decal(LABEL, 0, bagY + bagH * 0.22, flapZ - D * 0.0045, bagW * 0.43, bagH * 0.17, '-z');
  }

  // Bounds are intentional: shoe soles touch y=0, crown/cap reaches H, hands reach +/-W/2,
  // and the held folder/device or child's bag set the catalog's front/back depth.
  const textures = [
    await fabricTexture(garmentTextureColor(look.clothes), { seed: 197 + Object.keys(looks).indexOf(row.short), size: 256 }),
    await labelTexture([{ text: look.title, size: 42, color: '#556d76' }, { text: look.sub, size: 29, color: '#78664f' }],
      { paper: '#dad0b9', border: '#9ab0b3', radius: 12, out: [256, 112] }),
  ];
  const materials = [
    { name: 'Source garment colour and fabric', texture: 0 },
    { name: 'Source skin', color: rgb(look.skin) },
    { name: 'Source hair', color: rgb(look.hair) },
    { name: 'Source trousers', color: rgb(pants) },
    { name: 'Shoe leather', color: rgb(shoe) },
    { name: 'Original warm ivory paper and details', color: rgb(pale) },
    { name: 'Original blue-grey equipment and seams', color: rgb(trim) },
    { name: 'Original blue-grey tablet screen', color: rgb(screen) },
    { name: 'Hair-dark controls', color: rgb(darken(look.hair, 0.82)) },
    { name: 'Warm Korean label', texture: 1 },
  ];
  return { materials, textures };
}
