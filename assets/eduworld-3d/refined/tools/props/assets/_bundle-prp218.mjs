import { allParts, cylinder, decal, roundedBox } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { readOriginal } from './_bundle-prp218-source.mjs';

const PROPS = {
  'c132-guestroom-attendant-001-v1': { role: '객실 정리', badge: '편안한 숙박', carry: '린넨', id: 'ROOM 01' },
  'c132-guestroom-attendant-002-v1': { role: '객실 안내', badge: '정성스런 응대', carry: '타월', id: 'ROOM 02' },
  'c132-grocery-shop-clerk-001-v1': { role: '동네 마트', badge: '신선한 장보기', carry: '오늘의 장보기', id: 'FRESH' },
  'c132-grocery-shop-clerk-002-v1': { role: '마트 안내', badge: '기분 좋은 쇼핑', carry: '장바구니', id: 'MARKET' },
  'c132-tailor-001-v1': { role: '우리 동네 수선', badge: '꼼꼼한 바느질', carry: '수선 완료', id: 'NEEDLE' },
  'c132-tailor-002-v1': { role: '옷 수선실', badge: '새 옷처럼 수선', carry: '실과 바늘', id: 'STITCH' },
};

const clampColor = color => color.map(v => Math.min(0.98, v));
const rounded = (material, x, y, z, w, h, d, radius = 0.0015) =>
  roundedBox(material, x, y, z, w, h, d, Math.min(radius, w * 0.35, h * 0.35, d * 0.35), { seg: 1, res: 1, uv: 0.2 });
const volume = part => part.size[0] * part.size[1] * part.size[2];

function tagSvg(title, foot, cream = '#fff8e9', accent = '#bc8051') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="120">
    <rect x="3" y="3" width="314" height="114" rx="20" fill="${cream}" stroke="${accent}" stroke-width="8"/>
    <path d="M26 23h26v72H26z" rx="7" fill="${accent}" opacity=".2"/>
    <path d="M35 38h8m-8 12h8m-8 12h8m-8 12h8" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
    <text x="183" y="53" font-family="WenQuanYi Zen Hei,sans-serif" font-size="31" font-weight="bold" text-anchor="middle" fill="#514638">${title}</text>
    <text x="183" y="91" font-family="sans-serif" font-size="17" letter-spacing="2" text-anchor="middle" fill="${accent}">${foot}</text>
  </svg>`;
}

function makeGeometryPart(component) {
  const P = component.positions, uv = [];
  for (let i = 0; i < P.length; i += 3) uv.push(P[i] * 2 + 0.5, P[i + 1] * 2);
  const min = component.min, max = component.max;
  return { material: component.colorIndex, positions: P, normals: component.normals, uvs: uv, indices: component.indices,
    box: { min, max } };
}

export default async function make(row) {
  const preset = PROPS[row.short];
  if (!preset) throw new Error(`No prp218 figure configuration for ${row.short}`);
  const original = await readOriginal(row.short);
  const components = original.components;
  const fullBounds = {
    min: [0, 1, 2].map(k => Math.min(...components.map(c => c.min[k]))),
    max: [0, 1, 2].map(k => Math.max(...components.map(c => c.max[k]))),
  };
  for (const c of components) allParts().push(makeGeometryPart(c));

  // Preserve each source GLB's own vertex-colour triplets on the same parts.
  const materials = original.colors.map((color, i) => ({ name: `Original ${row.short} colour ${i}`, color: [...color, 1] }));
  const detailIndex = materials.length;
  const shirt = components.filter(c => c.size[0] > row.w * 0.35 && c.size[1] > 0.34 && c.size[2] > 0.16 && c.center[1] > 1.02 && c.center[1] < 1.25)
    .sort((a, b) => b.size[0] - a.size[0])[0];
  if (!shirt) throw new Error(`Could not find the original torso in ${row.short}`);
  const cloth = original.colors[shirt.colorIndex];
  const thread = clampColor(cloth.map(v => v * 1.12 + 0.025));
  materials.push({ name: 'Soft matching uniform stitching', color: [...thread, 1] });

  const outfitCream = '#fff9ec', markColor = '#9b7350';
  const badgeTexture = await drawing(tagSvg(preset.badge, preset.id, outfitCream, markColor), 256, 96);
  const carryTexture = await drawing(tagSvg(preset.carry, '작은 정성 · 좋은 하루', '#fff7e5', '#a77b4d'), 256, 96);
  materials.push({ name: `${preset.role} embroidered cloth label`, texture: 0 }, { name: 'Carefully finished item tag', texture: 1 });

  // A small, face-forward uniform label, collar piping and a neat button line.
  const shirtFront = Math.min(shirt.max[2] + 0.0015, fullBounds.max[2] - 0.001);
  const shirtW = shirt.size[0], chestX = shirt.center[0], badgeY = shirt.center[1] + shirt.size[1] * 0.22;
  decal(detailIndex + 1, chestX, badgeY, shirtFront, Math.min(0.093, shirtW * 0.28), 0.035, '+z');
  rounded(detailIndex, chestX, shirt.max[1] - 0.023, shirtFront - 0.0007, Math.min(0.115, shirtW * 0.34), 0.004, 0.0022, 0.001);
  rounded(detailIndex, chestX, shirt.center[1] - 0.065, shirtFront - 0.0007, 0.0032, 0.105, 0.0022, 0.001);
  for (let i = 0; i < 3; i++) rounded(detailIndex, chestX + 0.010, shirt.center[1] - 0.005 - i * 0.031, shirtFront + 0.0002,
    0.006, 0.006, 0.0024, 0.0016);

  // The original light work apron is retained on both shopkeepers and both
  // tailors; fine pocket stitches follow its own front surface and proportions.
  const aprons = components.filter(c => c.size[0] > row.w * 0.3 && c.size[1] > 0.22 && c.size[1] < 0.55 && c.size[2] < 0.06 &&
    c.center[1] > 0.72 && c.center[1] < 1.12 && c.center[0] < 0.16 && c.colorIndex !== shirt.colorIndex);
  const apron = aprons.sort((a, b) => volume(b) - volume(a))[0];
  let apronPatch = null;
  if (apron) {
    const front = Math.min(apron.max[2] + 0.0012, fullBounds.max[2] - 0.001);
    const pocketW = Math.min(apron.size[0] * 0.42, 0.15), pocketH = Math.min(0.09, apron.size[1] * 0.22);
    const py = apron.center[1] - apron.size[1] * 0.12;
    rounded(detailIndex, apron.center[0], py, front - 0.001, pocketW, pocketH, 0.0025, 0.002);
    rounded(detailIndex, apron.center[0], py + pocketH * 0.55, front, pocketW * 0.7, 0.0035, 0.0024, 0.001);
    rounded(detailIndex, apron.center[0] - pocketW * 0.36, py, front, 0.0032, pocketH, 0.0024, 0.001);
    rounded(detailIndex, apron.center[0] + pocketW * 0.36, py, front, 0.0032, pocketH, 0.0024, 0.001);
    // A little thread bobbin and its metal-coloured pin at the apron waistband.
    const spoolX = apron.center[0] + apron.size[0] * 0.30;
    const spoolY = apron.center[1] + apron.size[1] * 0.36;
    cylinder(detailIndex, spoolX, spoolY, Math.min(front, fullBounds.max[2] - 0.003), 0.007, 0.014,
      { axis: 'z', seg: 8, bevel: 0.001, res: 0.02 });
    const labelZ = Math.min(front + 0.0015, fullBounds.max[2] - 0.001);
    apronPatch = { x: apron.center[0], y: apron.center[1] + apron.size[1] * 0.29, z: labelZ,
      w: Math.min(0.10, apron.size[0] * 0.34), h: 0.033 };
    decal(detailIndex + 1, apronPatch.x, apronPatch.y, apronPatch.z, apronPatch.w, apronPatch.h, '+z');
  }

  // Keep the original hand-carried tote, linen, cloth or basket; add its own
  // readable paper care tag and a restrained pair of edge stitches.
  const carriers = components.filter(c => c.colorIndex !== shirt.colorIndex && c.center[0] > 0.14 && c.center[1] > 0.59 && c.center[1] < 1.08 &&
    c.size[0] > 0.095 && c.size[1] > 0.045 && c.size[2] < 0.09 && c.size[2] > 0.012);
  const carrier = carriers.sort((a, b) => volume(b) - volume(a))[0];
  if (carrier) {
    const labelW = Math.min(0.105, carrier.size[0] * 0.60), labelH = Math.min(0.041, carrier.size[1] * 0.35);
    const z = Math.min(carrier.max[2] - 0.0007, fullBounds.max[2] - 0.0007);
    const y = carrier.center[1] + Math.min(0.012, carrier.size[1] * 0.05);
    decal(detailIndex + 2, carrier.center[0], y, z, labelW, labelH, '+z');
    const seamZ = Math.min(z - 0.0006, fullBounds.max[2] - 0.001);
    rounded(detailIndex, carrier.center[0] - labelW * 0.42, carrier.center[1], seamZ, 0.0026, carrier.size[1] * 0.64, 0.002, 0.0007);
    rounded(detailIndex, carrier.center[0] + labelW * 0.42, carrier.center[1], seamZ, 0.0026, carrier.size[1] * 0.64, 0.002, 0.0007);
  }

  // Light, matching trouser seam piping accentuates the original slim legs.
  const legs = components.filter(c => c.colorIndex === 0 && c.size[1] > 0.50 && c.center[1] < 0.52);
  for (const leg of legs) {
    const z = Math.min(leg.max[2] + 0.0007, fullBounds.max[2] - 0.001);
    rounded(detailIndex, leg.center[0], leg.center[1] + 0.015, z, Math.min(0.0028, leg.size[0] * 0.12), leg.size[1] * 0.76, 0.0018, 0.0007);
  }

  return { materials, textures: [badgeTexture, carryTexture], bake: { strength: 0.34, far: 0.20 } };
}
