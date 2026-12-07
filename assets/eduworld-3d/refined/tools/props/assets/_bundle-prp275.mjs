import { transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { ORIGINAL, SIGN, ART, sharedTextures, trailWood } from './_bundle-prp275-art.mjs';
import { soft, round, turned, polygon, arrow, sprite, diskArt, signRect, fitCatalog } from './_bundle-prp275-geometry.mjs';

function appearance(code) {
  const colors = ORIGINAL[code], materials = [], m = {};
  for (const [name, color] of Object.entries(colors)) {
    m[name] = materials.length;
    materials.push({ name: `Original ${code} ${name}`, color: [...color, 1], texture: ['gold', 'cap', 'stone'].includes(name) ? 1 : 0 });
  }
  m.print = materials.length; materials.push({ name: 'Korean directions and distances', texture: 2 });
  m.art = materials.length; materials.push({ name: 'Public information and engraved pictograms', texture: 3 });
  m.steel = materials.length; materials.push({ name: 'Small galvanized fasteners', color: [...PALETTE.steel.map(v => (v / 255) ** 2.2), 1], texture: 1 });
  return { materials, m };
}

function screw(m, x, y, z, facing = '+z', rotY = 0, size = 0.012) {
  sprite(m.art, ART.screw, x, y, z, size, size, facing, rotY);
}

function postTag(m, y, z, width = 0.075) {
  soft(m.steel, 0, y, z - 0.0015, width + 0.008, 0.031, 0.004, 0.002);
  sprite(m.print, signRect(SIGN.serial), 0, y, z + 0.0008, width, 0.024);
}

function postFoot(m, type) {
  if (type === '001') {
    turned(m.pole, [[0, 0], [0.142, 0], [0.16, 0.018], [0.16, 0.072], [0.151, 0.09], [0.083, 0.166], [0.059, 0.18], [0, 0.18]], 16);
    round(m.pole, 0, 1.115, 0, 0.055, 1.87, 'y', 16, 0.0025);
  } else {
    turned(m.iron, [[0, 0], [0.153, 0], [0.17, 0.018], [0.17, 0.09], [0.163, 0.108], [0.086, 0.227], [0.08, 0.24], [0, 0.24]], 16);
    round(m.iron, 0, 1.125, 0, 0.065, 1.65, 'y', 16, 0.0025);
  }
}

function street(m) {
  postFoot(m, '001');
  for (const y of [0.565, 1.265, 1.995]) round(m.gold, 0, y, 0, 0.072, 0.03, 'y', 16, 0.002);
  turned(m.gold, [[0, 2.05], [0.059, 2.05], [0.065, 2.055], [0.065, 2.096], [0.06, 2.107], [0.005, 2.2], [0, 2.2]], 16);
  const signs = [
    { y: 1.1, color: m.blue, label: SIGN.streetBlue, icon: ART.book, rotY: 0, plaque: 0.03 },
    { y: 1.43, color: m.green, label: SIGN.streetGreen, icon: ART.leaf, rotY: 180, plaque: 0.065 },
    { y: 1.76, color: m.red, label: SIGN.streetRed, icon: ART.school, rotY: 0, plaque: 0.03 },
  ];
  for (const s of signs) {
    arrow(s.color, -0.02, 0.24, 0.39, s.y, 0.19, 0.07, { rotY: s.rotY });
    round(m.pole, 0, s.y, 0, 0.061, 0.132, 'y', 12, 0.001);
    for (const side of [-1, 1]) {
      const p = soft(m.white, s.plaque, s.y, side * 0.059, 0.07, 0.09, 0.008, 0.003);
      transform(p, { rotY: s.rotY });
      sprite(m.art, s.icon, s.plaque, s.y, side * 0.0634, 0.055, 0.075, side > 0 ? '+z' : '-z', s.rotY);
      sprite(m.print, signRect(s.label), 0.194, s.y, side * 0.0354, 0.204, 0.118, side > 0 ? '+z' : '-z', s.rotY);
      for (const y of [s.y - 0.066, s.y + 0.066]) screw(m, 0.079, y, side * 0.036, side > 0 ? '+z' : '-z', s.rotY, 0.011);
      const bolt = round(m.steel, 0.03, s.y - 0.06, side * 0.055, 0.008, 0.013, 'z', 8, 0);
      transform(bolt, { rotY: s.rotY });
    }
  }
  for (const x of [-0.11, 0.11]) for (const z of [-0.09, 0.09]) {
    round(m.pole, x, 0.101, z, 0.013, 0.004, 'y', 8, 0);
    round(m.steel, x, 0.106, z, 0.009, 0.009, 'y', 8, 0);
    screw(m, x, 0.111, z, 'up', 0, 0.013);
  }
  postTag(m, 0.86, 0.056);
  // Fine cast seam and restrained scuffs stay on the original dark pole.
  soft(m.pole, -0.017, 0.77, 0.053, 0.002, 0.18, 0.002, 0.0006);
}

function trail(m) {
  soft(m.stone, 0, 0.07, 0, 0.24, 0.14, 0.24, 0.01, { seg: 2 });
  const timber = soft(m.timber, 0, 1.095, 0, 0.12, 1.91, 0.12, 0.006, { res: 0.45, uv: 0.65 });
  // The recipe's grain runs along u: make it run up the post on every vertical face.
  for (let i = 0; i < timber.positions.length / 3; i++) {
    const [x, y, z] = timber.positions.slice(i * 3, i * 3 + 3), [nx, ny] = timber.normals.slice(i * 3, i * 3 + 2);
    timber.uvs[i * 2] = (Math.abs(ny) > 0.7 ? x : y) / 0.65;
    timber.uvs[i * 2 + 1] = (Math.abs(nx) > 0.7 || Math.abs(ny) > 0.7 ? z : x) / 0.65;
  }
  soft(m.cap, 0, 2.075, 0, 0.2, 0.05, 0.2, 0.006);
  // The source has a distinctive downward-pointed gable cap. Retain its direction and position.
  polygon(m.roof, [[-0.103923, 2.16], [0, 1.98], [0.103923, 2.16]], 0.24, 0.003);
  soft(m.timber, 0, 2.18, 0, 0.04, 0.04, 0.26, 0.004);
  const signs = [
    { y: 1.83, color: m.green, label: SIGN.trailGreen, icon: ART.leaf, rotY: 0 },
    { y: 1.61, color: m.tan, label: SIGN.trailTan, icon: ART.bench, rotY: 180 },
    { y: 1.39, color: m.teal, label: SIGN.trailTeal, icon: ART.water, rotY: -90 },
    { y: 1.17, color: m.red, label: SIGN.trailRed, icon: ART.bench, rotY: 90 },
  ];
  for (const s of signs) {
    // The z arms are 2 cm shorter than the x arms in the original.
    const zArm = Math.abs(s.rotY) === 90, tip = zArm ? 0.23 : 0.25, shoulder = tip - 0.07;
    arrow(s.color, -0.06, shoulder, tip, s.y, 0.14, 0.05, { rotY: s.rotY, edgeMaterial: m.white, openRoot: true });
    // Original ivory/white plaques stay white and in the same place.
    if (s.rotY !== 90) {
      const side = s.rotY === 0 ? 1 : -1;
      const p = soft(m.white, 0.08, s.y, side * 0.035, 0.08, 0.08, 0.02, 0.003);
      transform(p, { rotY: s.rotY });
      sprite(m.art, s.icon, 0.08, s.y, side * 0.0454, 0.065, 0.066, side > 0 ? '+z' : '-z', s.rotY);
    }
    for (const side of [-1, 1]) {
      sprite(m.print, signRect(s.label), tip - 0.1, s.y, side * 0.0254, 0.075, 0.055, side > 0 ? '+z' : '-z', s.rotY);
      screw(m, 0.045, s.y + 0.052, side * 0.026, side > 0 ? '+z' : '-z', s.rotY, 0.01);
      screw(m, 0.045, s.y - 0.052, side * 0.026, side > 0 ? '+z' : '-z', s.rotY, 0.01);
    }
    const bracket = soft(m.cap, 0, s.y, -0.053, 0.108, 0.043, 0.017, 0.003);
    transform(bracket, { rotY: s.rotY });
  }
  for (const x of [-0.084, 0.084]) for (const z of [-0.084, 0.084]) {
    round(m.steel, x, 0.143, z, 0.008, 0.009, 'y', 8, 0);
    screw(m, x, 0.148, z, 'up', 0, 0.012);
  }
  sprite(m.art, ART.trailTag, 0, 0.925, 0.0606, 0.099, 0.045);
  for (const x of [-0.043, 0.043]) screw(m, x, 0.925, 0.061, '+z', 0, 0.008);
  // Pegs, end-grain edge and a tiny fastening under the existing cap.
  for (const z of [-0.121, 0.121]) screw(m, 0, 2.085, z, z > 0 ? '+z' : '-z', 0, 0.012);
}

function totem(m) {
  soft(m.foot, 0, 0.1, 0, 0.48, 0.2, 0.18, 0.007, { seg: 2 });
  soft(m.body, 0, 1.04, 0, 0.44, 1.68, 0.16, 0.009, { res: 0.45, seg: 2 });
  soft(m.header, 0, 2, 0, 0.45, 0.24, 0.17, 0.009, { seg: 2 });
  soft(m.cap, 0, 2.16, 0, 0.48, 0.08, 0.19, 0.008, { seg: 2 });
  for (const side of [-1, 1]) {
    soft(m.yellow, 0, 2, side * 0.095, 0.36, 0.12, 0.02, 0.005);
    sprite(m.print, signRect(SIGN.totemHeader), 0, 2, side * 0.1054, 0.342, 0.106, side > 0 ? '+z' : '-z');
    for (const x of [-0.198, 0.198]) screw(m, x, 2, side * 0.086, side > 0 ? '+z' : '-z', 0, 0.011);
    for (const x of [-0.171, 0.171]) {
      // Raised corner fixings protect the printed face and define the original plaque depth.
      round(m.yellow, x, 2, side * 0.105, 0.003, 0.002, 'z', 8, 0);
    }
  }
  const lines = [[1.625, m.blue, SIGN.totemBlue, 0.13, ART.arrowRight], [1.425, m.green, SIGN.totemGreen, -0.13, ART.arrowLeft], [1.225, m.red, SIGN.totemRed, 0.13, ART.arrowRight]];
  for (const [y, color, label, iconX, icon] of lines) {
    soft(color, 0, y, 0.09, 0.36, 0.15, 0.02, 0.005);
    sprite(m.print, signRect(label), -Math.sign(iconX) * 0.035, y, 0.1005, 0.244, 0.115);
    soft(m.white, iconX, y, 0.11, 0.06, 0.09, 0.02, 0.004);
    sprite(m.art, icon, iconX, y, 0.1204, 0.052, 0.079);
    for (const dx of [-0.028, 0.028]) soft(m.white, iconX + dx, y, 0.1201, 0.002, 0.077, 0.002, 0.0006);
    for (const x of [-0.167, 0.167]) screw(m, x, y + 0.057, 0.101, '+z', 0, 0.008);
  }
  soft(m.map, 0, 0.775, 0.09, 0.36, 0.55, 0.02, 0.007);
  sprite(m.art, ART.map, 0, 0.775, 0.1004, 0.342, 0.533);
  // The original red location marker remains raised at the same centre on the grey map.
  soft(m.pin, 0, 0.75, 0.11, 0.06, 0.06, 0.02, 0.01, { seg: 2 });
  for (const x of [-0.165, 0.165]) for (const y of [0.518, 1.032]) screw(m, x, y, 0.101, '+z', 0, 0.01);
  sprite(m.art, ART.service, 0, 0.365, 0.0808, 0.255, 0.058);
  // Rear maintenance seam, hinges, a lock and discrete base drainage slots.
  soft(m.cap, 0, 0.825, -0.0803, 0.29, 0.685, 0.002, 0.0007);
  soft(m.body, 0, 0.825, -0.082, 0.279, 0.674, 0.003, 0.001);
  for (const y of [0.59, 1.06]) soft(m.cap, -0.142, y, -0.085, 0.018, 0.052, 0.009, 0.003);
  round(m.steel, 0.113, 0.83, -0.085, 0.012, 0.005, 'z', 12, 0.001);
  soft(m.foot, 0.113, 0.83, -0.088, 0.003, 0.013, 0.001, 0.0004);
  sprite(m.art, ART.service, 0, 0.405, -0.081, 0.235, 0.055, '-z');
  for (const x of [-0.12, -0.06, 0, 0.06, 0.12]) soft(m.foot, x, 0.235, -0.0804, 0.026, 0.004, 0.002, 0.0008);
  for (const x of [-0.19, 0.19]) screw(m, x, 0.093, 0.091, '+z', 0, 0.012);
}

function clock(m) {
  postFoot(m, '004');
  round(m.gold, 0, 0.27, 0, 0.09, 0.06, 'y', 16, 0.003);
  const signs = [[1.76, 0, SIGN.clockEast], [1.6, 180, SIGN.clockWest], [1.44, -90, SIGN.clockSouth], [1.28, 90, SIGN.clockNorth]];
  for (const [y, rotY, label] of signs) {
    const body = soft(m.iron, 0.085, y, 0, 0.27, 0.12, 0.04, 0.004);
    transform(body, { rotY });
    const tip = polygon(m.gold, [[0.217, y - 0.06], [0.26, y], [0.217, y + 0.06]], 0.04, 0.0025);
    for (const p of tip) transform(p, { rotY });
    for (const side of [-1, 1]) {
      sprite(m.print, signRect(label), 0.142, y, side * 0.0205, 0.135, 0.088, side > 0 ? '+z' : '-z', rotY);
      screw(m, 0.055, y, side * 0.022, side > 0 ? '+z' : '-z', rotY, 0.01);
    }
    round(m.iron, 0, y, 0, 0.071, 0.062, 'y', 12, 0.001);
  }
  // Same two clock faces, housing radius, 3:00 hand pose and front/back identity as the original.
  round(m.gold, 0, 2.08, 0, 0.12, 0.16, 'z', 32, 0.004);
  for (const side of [-1, 1]) {
    round(m.dial, 0, 2.08, side * 0.09, 0.1, 0.02, 'z', 32, 0.001);
    diskArt(m.art, ART.clock, 2.08, side * 0.1005, 0.099, side, 32);
    soft(m.hand, side * 0.03, 2.08, side * 0.13, 0.066, 0.016, 0.02, 0.003);
    soft(m.hand, 0, 2.116, side * 0.13, 0.016, 0.078, 0.02, 0.003);
    round(m.gold, 0, 2.08, side * 0.125, 0.012, 0.05, 'z', 12, 0.001);
    for (const a of [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4]) screw(m, Math.cos(a) * 0.109, 2.08 + Math.sin(a) * 0.109, side * 0.0806, side > 0 ? '+z' : '-z', 0, 0.008);
  }
  turned(m.gold, [[0, 2.2], [0.047, 2.2], [0.05, 2.207], [0.043, 2.222], [0.004, 2.3], [0, 2.3]], 16);
  postTag(m, 1.025, 0.066, 0.085);
  for (const x of [-0.123, 0.123]) for (const z of [-0.101, 0.101]) {
    round(m.iron, x, 0.116, z, 0.012, 0.008, 'y', 8, 0);
    round(m.steel, x, 0.122, z, 0.008, 0.012, 'y', 8, 0);
    screw(m, x, 0.1285, z, 'up', 0, 0.012);
  }
}

export default async function make(row) {
  const code = row.short.slice(-3), { materials, m } = appearance(code), textures = [...await sharedTextures()];
  if (code === '003') {
    materials[m.timber] = { name: 'Original 003 warm timber with fine grain', texture: textures.length };
    textures.push(await trailWood());
  }
  ({ '001': street, '003': trail, '002': totem, '004': clock }[code])(m);
  fitCatalog(row);
  return { materials, textures, bake: { strength: 0.08 } };
}
