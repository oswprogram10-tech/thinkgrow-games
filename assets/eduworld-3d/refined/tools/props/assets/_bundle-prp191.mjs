// Six healthcare characters: retain every source part, pose and individual palette.
import { allParts, roundedBox, box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, fabricTexture, drawing } from '../../style.mjs';
import { readOriginal, sourcePart } from './_bundle-prp191-source.mjs';

const tiny = { seg: 1, res: 2, uv: 0.065 };
const round = (m, x, y, z, w, h, d, r = 0.003) => roundedBox(m, x, y, z, w, h, d, r, tiny);
const colorKey = color => color.map(v => Math.round(v * 255)).join('/');
const rgb = color => [...color.map(v => v / 255), 1];
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const weaveLinear = PALETTE.white.map(v => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });

async function detailsAtlas() {
  const ink = hex(PALETTE.navy), paper = hex(PALETTE.ivory), teal = hex(PALETTE.teal);
  const names = ['간호', '돌봄', '응급', '구급', '약품', '건강 기록', '', '멸균 거즈', '소독 완료', '', '간호', '돌봄', '응급구조', '검체', '건강 키트', ''];
  let content = '';
  for (let i = 0; i < 16; i++) {
    const x = i % 4 * 128, y = Math.floor(i / 4) * 128;
    let inner = `<rect x="2" y="2" width="124" height="124" rx="8" fill="${paper}"/><rect x="7" y="7" width="114" height="114" rx="7" fill="none" stroke="${teal}" stroke-width="2"/>`;
    if (i < 3) inner += `<rect x="16" y="17" width="26" height="32" rx="4" fill="${teal}"/><path d="M29 22v21M19 32h20" stroke="${paper}" stroke-width="5"/><path d="M51 25h54M51 34h39M18 101h83" stroke="${ink}" stroke-width="3"/><text x="64" y="83" text-anchor="middle" fill="${ink}" font-size="32">${names[i]}</text>`;
    else if (i === 5) inner += `<text x="64" y="30" text-anchor="middle" fill="${ink}" font-size="19">건강 기록</text><text x="14" y="50" fill="${ink}" font-size="11">건강 확인</text><path d="M17 65h11v11H17zM17 87h11v11H17zM36 70h72M36 92h60" fill="none" stroke="${ink}" stroke-width="2"/><path d="m17 67 4 5 9-11" fill="none" stroke="${teal}" stroke-width="3"/>`;
    else if (i === 6) inner = `<rect width="128" height="128" fill="${ink}"/><rect x="10" y="12" width="108" height="62" rx="4" fill="${hex(PALETTE.sage)}"/><path d="M23 50h15V35h12v22h12V25h12v33h15V18h13" fill="none" stroke="${ink}" stroke-width="4"/><text x="64" y="102" text-anchor="middle" fill="${paper}" font-size="22">119</text>`;
    else if (i === 9) inner += `<path d="M64 21v86M21 64h86" stroke="${teal}" stroke-width="25"/><path d="m48 64 12 13 23-31" fill="none" stroke="${paper}" stroke-width="5"/>`;
    else if (i === 15) inner = `<rect width="128" height="128" fill="${ink}"/><circle cx="64" cy="64" r="54" fill="${paper}"/><path d="M64 17v12M64 99v12M17 64h12M99 64h12M64 36v29l23 12" fill="none" stroke="${ink}" stroke-width="5"/>`;
    else inner += `<text x="64" y="73" text-anchor="middle" fill="${ink}" font-size="${i === 7 || i === 8 || i === 14 ? 23 : 31}">${names[i]}</text><path d="M25 93h78M36 103h56" stroke="${teal}" stroke-width="3"/>`;
    content += `<g transform="translate(${x} ${y})">${inner}</g>`;
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><g font-family="WenQuanYi Zen Hei">${content}</g></svg>`, 512, 512);
}

function atlasDecal(material, tile, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const tx = tile % 4, ty = Math.floor(tile / 4);
  p.uvs = p.uvs.map((v, i) => (v * 0.96 + 0.02 + (i % 2 ? ty : tx)) / 4);
  return p;
}

function exactSize(row, materials) {
  const parts = allParts(), solids = parts.filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...solids.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const max = [0, 1, 2].map(k => Math.max(...solids.flatMap(p => p.positions.filter((_, i) => i % 3 === k))));
  const scale = [row.w, row.h, row.d].map((v, k) => v / (max[k] - min[k]));
  const center = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const p of parts) {
    p.positions = p.positions.map((v, i) => (v - center[i % 3]) * scale[i % 3]);
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = p.normals.slice(i, i + 3).map((v, k) => v / scale[k]), l = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / l;
    }
    p.box = {
      min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))),
    };
    // Rounded surfaces share the same boundary vertices. Welding untextured
    // fittings keeps those soft edges at a small fraction of the source budget.
    if (materials[p.material].texture === undefined) {
      const seen = new Map(), remap = [], P = [], N = [], U = [];
      for (let i = 0; i < p.positions.length / 3; i++) {
        const xyz = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
        const key = [...xyz, ...n].map(v => v.toFixed(6)).join(',');
        if (!seen.has(key)) { seen.set(key, P.length / 3); P.push(...xyz); N.push(...n); U.push(...p.uvs.slice(i * 2, i * 2 + 2)); }
        remap.push(seen.get(key));
      }
      p.positions = P; p.normals = N; p.uvs = U; p.indices = p.indices.map(i => remap[i]);
    }
  }
  const points = parts.reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`prp191 point budget exceeded: ${points}`);
}

export default async function make(row) {
  const nurse = row.short.includes('-nurse-'), medic = row.short.includes('-paramedic-');
  const role = nurse ? 0 : medic ? 2 : 1;
  const original = readOriginal(row.short), cs = original.components;
  const materials = [], materialMap = new Map();
  function material(c, fabric = false) {
    const key = colorKey(c) + (fabric ? ':fabric' : ':matte');
    if (!materialMap.has(key)) {
      materialMap.set(key, materials.length);
      // A neutral shared weave is compensated to preserve the original colour.
      materials.push({ name: `source-${key}`, color: [...c.map((v, k) => Math.min(1, v / (fabric ? weaveLinear[k] : 1))), 1], ...(fabric ? { texture: 0 } : {}) });
    }
    return materialMap.get(key);
  }
  const torso = cs[13], bodyX = torso.center[0], bodyZ = torso.center[2];
  const uniformKey = colorKey(torso.color), pantsKey = colorKey(cs[1].color);
  cs.forEach((c, i) => {
    const isFabric = (colorKey(c.color) === uniformKey && (c.center[1] < row.h * 0.81)) || (colorKey(c.color) === pantsKey && c.center[1] > 0.2 && c.center[1] < 1);
    const m = material(c.color, isFabric);
    if (c.uniquePositions === 8) {
      const r = Math.min(0.012, Math.min(...c.size) * 0.28);
      round(m, ...c.center, ...[c.size[0], c.size[1], c.size[2]], r);
    } else allParts().push(sourcePart(c, m));
  });
  const addMat = (name, color) => { materials.push({ name, color: rgb(color) }); return materials.length - 1; };
  const steel = addMat('small metal fittings', PALETTE.steel);
  const dark = material(cs[1].color);
  const ivory = material(cs.find(c => colorKey(c.color) === '218/204/175').color);
  const thread = material(torso.color.map(v => v * 0.82));
  const atlas = materials.length; materials.push({ name: 'shared Korean care labels', texture: 1 });
  const frontZ = torso.max[2] + 0.003;
  const scale = row.h / 1.78;
  const badge = cs.find((c, i) => i > 45 && colorKey(c.color) === '218/204/175' && c.size[0] > 0.07 && c.size[0] < 0.1 && c.size[1] > 0.05 && c.size[1] < 0.08);
  if (badge) {
    atlasDecal(atlas, role, badge.center[0], badge.center[1], badge.max[2] + 0.001, badge.size[0] * 0.91, badge.size[1] * 0.85);
    round(steel, badge.center[0], badge.max[1] + 0.002, badge.max[2] + 0.001, 0.018, 0.008, 0.006);
  }

  // Collar opening, stitched pocket edge, pen clip, and coat/vest fastening.
  for (const sx of [-1, 1]) {
    const collar = round(ivory, bodyX + sx * 0.045 * scale, torso.max[1] - 0.027, frontZ - 0.015, 0.066 * scale, 0.033 * scale, 0.012);
    transform(collar, { rotZ: sx * 25, about: [bodyX + sx * 0.045 * scale, torso.max[1] - 0.027, frontZ - 0.015] });
  }
  const pocket = cs.find((c, i) => i > 45 && c.uniquePositions === 8 && c.size[0] > 0.10 && c.size[0] < 0.12 && c.size[1] > 0.10 && c.size[1] < 0.13);
  if (pocket) {
    round(thread, pocket.center[0], pocket.max[1] - 0.004, pocket.max[2] + 0.001, pocket.size[0] * 0.84, 0.003, 0.002, 0.0008);
    round(dark, pocket.min[0] + 0.023, pocket.max[1] + 0.014, pocket.max[2], 0.008, 0.055, 0.006);
    round(steel, pocket.min[0] + 0.025, pocket.max[1] + 0.009, pocket.max[2] + 0.004, 0.005, 0.024, 0.003);
  }
  if (medic) {
    round(steel, bodyX, torso.center[1], frontZ + 0.018, 0.007, torso.size[1] * 0.74, 0.005, 0.001);
    round(dark, bodyX, torso.max[1] - 0.12, frontZ + 0.022, 0.019, 0.028, 0.007);
  } else {
    round(thread, bodyX + 0.011, torso.center[1] - 0.045, frontZ + 0.004, 0.0025, torso.size[1] * 0.69, 0.002, 0.0005);
  }

  // A small embroidered role patch, yoke stitching and waist adjustment on the back.
  const backZ = torso.min[2] - 0.001;
  atlasDecal(atlas, 10 + role, bodyX, torso.max[1] - 0.126, backZ, 0.146 * scale, 0.047 * scale, '-z');
  round(thread, bodyX, torso.max[1] - 0.058, backZ, torso.size[0] * 0.65, 0.0024, 0.002, 0.0006);
  round(thread, bodyX, torso.center[1] - 0.064, backZ, 0.0024, torso.size[1] * 0.47, 0.002, 0.0006);
  if (!medic) {
    round(ivory, bodyX, torso.min[1] + 0.076, backZ - 0.001, 0.16, 0.025, 0.006);
    for (const side of [-1, 1]) cylinder(steel, bodyX + side * 0.063, torso.min[1] + 0.076, backZ - 0.005, 0.0055, 0.003, { axis: 'z', seg: 8, res: 1 });
  }

  // An analogue seconds watch is useful for taking a pulse. Its location follows
  // the source hand, including the raised guiding arm in the activity variants.
  const hand = original.nodes.find(n => n.name === 'grip.left').translation;
  round(dark, hand[0], hand[1] + 0.043, hand[2] + 0.027, 0.049, 0.018, 0.008);
  cylinder(steel, hand[0], hand[1] + 0.045, hand[2] + 0.034, 0.016, 0.006, { axis: 'z', seg: 12, res: 1 });
  atlasDecal(atlas, 15, hand[0], hand[1] + 0.045, hand[2] + 0.0375, 0.025, 0.025);

  // Sturdy footwear: inset sole lines and short lace pairs, all within the source shoes.
  for (const shoe of [cs[0], cs[6]]) {
    round(thread, shoe.center[0], 0.025, shoe.max[2] - 0.013, shoe.size[0] * 0.72, 0.004, 0.007, 0.001);
    for (let j = 0; j < 2; j++) round(steel, shoe.center[0], shoe.max[1] - 0.026, shoe.center[2] + 0.014 + j * 0.018, shoe.size[0] * 0.42, 0.003, 0.004, 0.001);
  }

  if (nurse) {
    const tray = cs.find(c => c.size[0] > 0.5 && c.size[1] < 0.05);
    for (const side of [-1, 1]) round(steel, tray.center[0], tray.max[1] + 0.013, tray.center[2] + side * (tray.size[2] / 2 - 0.009), tray.size[0] * 0.89, 0.015, 0.013);
    atlasDecal(atlas, 8, tray.center[0] - 0.11, tray.max[1] + 0.001, tray.center[2] + 0.133, 0.12, 0.023, 'up');
    for (const side of [-1, 1]) {
      round(steel, tray.center[0] + side * tray.size[0] * 0.46, tray.max[1] + 0.004, tray.center[2], 0.012, 0.011, 0.082);
      for (const end of [-1, 1]) cylinder(steel, tray.center[0] + side * tray.size[0] * 0.46, tray.max[1] + 0.012, tray.center[2] + end * 0.06, 0.004, 0.003, { axis: 'y', seg: 6, res: 1 });
    }
    const bottles = cs.filter(c => colorKey(c.color) === '124/177/188');
    bottles.forEach((b, i) => {
      atlasDecal(atlas, row.short.includes('-002-') ? 13 : 4, b.center[0], b.center[1], b.max[2] + 0.001, b.size[0] * 0.72, b.size[1] * 0.36);
      for (let k = 0; k < 3; k++) round(ivory, b.center[0] + 0.014, b.center[1] - 0.02 + k * 0.012, b.max[2], 0.009, 0.002, 0.002, 0.0005);
      const cap = cs.find(c => Math.abs(c.center[0] - b.center[0]) < 0.001 && c.center[1] > b.max[1] && c.size[1] < 0.035 && c.size[0] > 0.05);
      if (cap) {
        const ribs = material(cap.color.map(v => v * 0.9));
        for (const shift of [-0.013, 0, 0.013]) box(ribs, cap.center[0] + shift, cap.center[1], cap.max[2] - 0.001, 0.0018, cap.size[1] * 0.58, 0.0018);
      }
    });
    const gauze = round(ivory, tray.center[0] + 0.06, tray.max[1] + 0.01, tray.center[2] + 0.105, 0.09, 0.016, 0.058, 0.005);
    atlasDecal(atlas, 7, tray.center[0] + 0.06, tray.max[1] + 0.0185, tray.center[2] + 0.105, 0.072, 0.044, 'up');
    // A clean pleated face mask, retaining its original ivory material and straps.
    const mask = cs.find(c => c.uniquePositions === 8 && c.center[1] > row.h * 0.83 && c.size[0] > 0.12 && c.size[0] < 0.14);
    if (mask) for (const sy of [-1, 1]) round(thread, mask.center[0], mask.center[1] + sy * 0.012, mask.max[2] + 0.0008, mask.size[0] * 0.73, 0.0018, 0.0016, 0.0005);
    const cap = cs.find(c => c.center[1] > row.h * 0.94 && c.size[0] > 0.29 && c.size[1] > 0.15);
    if (cap) atlasDecal(atlas, 9, cap.center[0], cap.center[1] + 0.01, cap.max[2] - 0.005, 0.031, 0.031);
  } else {
    const bag = cs.find(c => c.uniquePositions === 8 && c.center[1] > 0.5 && c.center[1] < 0.75 && c.size[0] > 0.27 && c.size[0] < 0.31);
    const bagMat = material(bag.color);
    for (const sx of [-1, 1]) round(bagMat, bag.center[0] + sx * (bag.size[0] / 2 - 0.015), bag.center[1], bag.max[2] + 0.003, 0.008, bag.size[1] * 0.83, 0.005);
    round(steel, bag.center[0], bag.max[1] - 0.012, bag.max[2] + 0.001, bag.size[0] * 0.78, 0.005, 0.005, 0.001);
    round(steel, bag.center[0] + 0.06, bag.max[1] - 0.027, bag.max[2] + 0.004, 0.012, 0.024, 0.006);
    atlasDecal(atlas, 14, bag.center[0], bag.max[1] - 0.058, bag.max[2] + 0.001, 0.14, 0.034);
    // A separate rear document sleeve and stitched flap on the original bag.
    const rear = bag.min[2] - 0.002;
    round(bagMat, bag.center[0], bag.center[1] - 0.008, rear, bag.size[0] * 0.76, bag.size[1] * 0.52, 0.005, 0.007);
    round(thread, bag.center[0], bag.center[1] + bag.size[1] * 0.22, rear - 0.004, bag.size[0] * 0.64, 0.0025, 0.002, 0.0006);
    atlasDecal(atlas, 14, bag.center[0], bag.center[1], rear - 0.0032, 0.106, 0.031, '-z');
    for (const sx of [-1, 1]) {
      cylinder(steel, bag.center[0] + sx * bag.size[0] * 0.31, bag.max[1] - 0.024, bag.max[2] + 0.003, 0.0045, 0.003, { axis: 'z', seg: 6, res: 1 });
      box(material(bag.color.map(v => v * 0.85)), bag.center[0] + sx * bag.size[0] * 0.39, bag.center[1], bag.max[2] + 0.003, 0.0022, bag.size[1] * 0.73, 0.0015);
    }
    const clip = cs.find(c => c.uniquePositions === 8 && c.center[0] > bodyX + 0.1 && c.center[1] > 0.8 && c.center[1] < 1 && c.size[1] > 0.16 && c.size[1] < 0.19);
    if (clip) {
      atlasDecal(atlas, 5, clip.center[0], clip.center[1] - 0.006, clip.max[2] + 0.001, clip.size[0] * 0.83, clip.size[1] * 0.82);
      round(steel, clip.center[0], clip.max[1] - 0.007, clip.max[2] + 0.003, clip.size[0] * 0.49, 0.019, 0.008);
      box(ivory, clip.max[0] - 0.008, clip.center[1] - 0.006, clip.max[2], 0.004, clip.size[1] * 0.76, 0.003);
    }
    if (medic) {
      const radioX = bodyX + 0.145, radioY = torso.max[1] - 0.118;
      round(dark, radioX, radioY, frontZ + 0.03, 0.051, 0.076, 0.028, 0.007);
      atlasDecal(atlas, 6, radioX, radioY + 0.001, frontZ + 0.045, 0.040, 0.057);
      round(dark, radioX + 0.015, radioY + 0.065, frontZ + 0.026, 0.006, 0.061, 0.006);
      const helmet = cs.find(c => colorKey(c.color) === '177/149/100' && c.size[1] > 0.1);
      if (helmet) {
        atlasDecal(atlas, 9, helmet.center[0], helmet.center[1] + 0.022, helmet.max[2] - 0.009, 0.045, 0.045);
        const vent = material(helmet.color.map(v => v * 0.66));
        for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
          const x = helmet.center[0] + sx * (0.077 + i * 0.017);
          box(vent, x, helmet.center[1] - 0.026, helmet.max[2] - 0.016 - i * 0.007, 0.007, 0.013, 0.002);
        }
      }
    }
  }
  exactSize(row, materials);
  return { materials, textures: [await fabricTexture(PALETTE.white, { size: 128, seed: 191 }), await detailsAtlas()], bake: { strength: 0.045, far: 0.025, rays: 32 } };
}
