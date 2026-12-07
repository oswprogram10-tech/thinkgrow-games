import { roundedBox, cylinder, decal } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';
import { loadOriginal, putOriginal } from './_bundle-prp232-source.mjs';
import { uniformFabric } from './_bundle-prp232-materials.mjs';

const key = (c) => c.map((v) => +v.toFixed(6)).join(',');
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const extent = (c, axis) => c.box.size[axis];
const center = (c, axis) => c.box.center[axis];

export default async function make(row) {
  const source = loadOriginal(row), materials = [], materialMap = new Map();
  const fabric = await uniformFabric(), textures = [null, fabric.texture];
  const materialFor = (color, surface = 'solid') => {
    const k = `${key(color)} ${surface}`;
    if (!materialMap.has(k)) {
      materialMap.set(k, materials.length);
      const factor = surface === 'fabric' ? color.map((v, i) => v / fabric.mean[i]) : color;
      materials.push({ name: `Original ${k}`, color: [...factor, 1], ...(surface === 'fabric' ? { texture: 1 } : {}) });
    }
    return materialMap.get(k);
  };

  const first = (test, order = source.components) => order.find(test);
  const parts = source.components;
  const mainCloth = first((c) => c.pi === 0 && c.box.center[1] > 0.95 && c.box.center[1] < 1.35 && c.box.size[0] > 0.36 && c.box.size[1] > 0.35);
  const shirt = mainCloth || parts.find((c) => c.pi === 0 && c.box.center[1] > 0.9 && c.box.center[1] < 1.35);
  const trouser = first((c) => c.pi === 0 && c.box.center[1] > 0.25 && c.box.center[1] < 0.7 && c.box.size[1] > 0.5);
  for (const component of parts) {
    const uniform = component.pi === 0 && ((key(component.color) === key(shirt.color) && center(component, 1) > 0.9)
      || (trouser && key(component.color) === key(trouser.color) && center(component, 1) > 0.15 && center(component, 1) < 1.05));
    // Some source sleeves share a connected piece with exposed wrist skin.
    // Select cloth per face colour as well as per original component.
    putOriginal(component, (color) => materialFor(color, uniform
      && (key(color) === key(shirt.color) || (trouser && key(color) === key(trouser.color))) ? 'fabric' : 'solid'));
  }
  const ivory = first((c) => c.pi === 0 && c.color[0] > 0.78 && c.color[1] > 0.68 && c.color[2] > 0.56);
  const equipment = first((c) => c.pi === 1 && c.color[0] > 0.2 && c.color[1] > 0.3);
  const fittings = materialFor(equipment?.color || [0.332452, 0.42869, 0.462077]);
  const trim = materialFor(ivory?.color || [0.854993, 0.799103, 0.686685]);
  const bodyTone = materialFor(shirt.color, 'fabric');
  const garmentY = shirt.box.center[1];
  const garmentZ = shirt.box.max[2];
  const xCenter = shirt.box.center[0];
  const add = (mi, x, y, z, w, h, d, r = 0.003) => {
    // Small fittings have softly chamfered corners, and stay close to the original envelope.
    roundedBox(mi, x, y, z, w, h, d, Math.min(r, w * 0.24, h * 0.24, d * 0.24), { seg: 1, res: 0.3, uv: 0.2 });
  };
  const cylinderY = (mi, x, y, z, radius, length) => cylinder(mi, x, y, z, radius, length, { axis: 'y', seg: 8, bevel: Math.min(0.002, radius * 0.2), res: 0.15 });
  const korean = row.name.startsWith('잠수') ? '잠수' : row.name.startsWith('항만') ? '항만' : '해양';
  const badge = await labelTexture([{ text: korean, size: 48, color: '#4e514d' }], { width: 192, height: 96, paper: '#f5ebd2', border: '#c9b893', radius: 10, out: [128, 64] });
  const labelMat = materials.length;
  materials.push({ name: `${korean} role badge`, texture: 0 });
  textures[0] = badge;

  // A compact cloth pocket, double top-stitch, and Korean role badge are placed
  // just above the lower reflective tape, matching the original workwear colours.
  const pocketW = Math.min(0.082, extent(shirt, 0) * 0.24), pocketH = Math.min(0.068, extent(shirt, 1) * 0.18);
  const pocketX = xCenter + extent(shirt, 0) * 0.21, pocketY = garmentY - extent(shirt, 1) * 0.20;
  add(bodyTone, pocketX, pocketY, garmentZ + 0.002, pocketW, pocketH, 0.012, 0.006);
  add(trim, pocketX, pocketY + pocketH * 0.37, garmentZ + 0.009, pocketW * 0.68, 0.003, 0.002, 0.001);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    add(fittings, pocketX + sx * pocketW * 0.38, pocketY + sy * pocketH * 0.34, garmentZ + 0.009, 0.004, 0.004, 0.002, 0.001);
  }
  const badgeW = Math.min(0.104, extent(shirt, 0) * 0.26), badgeH = 0.052;
  const badgeX = xCenter - extent(shirt, 0) * 0.20, badgeY = garmentY - extent(shirt, 1) * 0.20;
  add(trim, badgeX, badgeY, garmentZ + 0.003, badgeW + 0.008, badgeH + 0.008, 0.008, 0.004);
  decal(labelMat, badgeX, badgeY, garmentZ + 0.008, badgeW, badgeH, '+z');

  // Two matching collar tabs and a small front zipper pull add garment finishing.
  const collarY = garmentY + extent(shirt, 1) * 0.35;
  for (const sx of [-1, 1]) {
    add(trim, xCenter + sx * 0.047, collarY, garmentZ + 0.001, 0.045, 0.014, 0.006, 0.003);
    cylinderY(fittings, xCenter + sx * 0.047, collarY - 0.018, garmentZ + 0.008, 0.004, 0.008);
  }

  // Back yoke seam and a neat uniform belt buckle, kept inside each source part.
  add(bodyTone, xCenter, garmentY + extent(shirt, 1) * 0.16, shirt.box.min[2] + 0.004, extent(shirt, 0) * 0.62, 0.006, 0.003, 0.001);
  const beltY = shirt.box.min[1] + Math.min(0.035, extent(shirt, 1) * 0.1);
  add(fittings, xCenter, beltY, garmentZ - 0.008, Math.min(0.066, extent(shirt, 0) * 0.18), 0.028, 0.008, 0.004);
  add(trim, xCenter, beltY, garmentZ - 0.003, 0.03, 0.013, 0.003, 0.002);

  // Fine pale laces on the original small work shoes (the shoe bounds stay exact).
  const shoes = parts.filter((c) => c.pi === 0 && c.box.min[1] <= 0.002 && c.box.max[1] < 0.14 && c.box.size[0] > 0.11);
  for (const shoe of shoes.slice(0, 2)) {
    for (const dy of [0.047, 0.063]) {
      const y = Math.min(shoe.box.max[1] - 0.006, shoe.box.min[1] + dy);
      add(trim, center(shoe, 0), y, shoe.box.max[2] - 0.009, extent(shoe, 0) * 0.36, 0.0035, 0.002, 0.0008);
    }
  }

  if (row.name.startsWith('잠수')) {
    const tanks = parts.filter((c) => c.pi === 1 && c.color[0] > 0.30 && c.box.center[2] < -0.08 && c.box.size[1] > 0.35);
    for (const tank of tanks) {
      const capY = tank.box.max[1] - extent(tank, 1) * 0.045;
      add(fittings, center(tank, 0), capY, center(tank, 2), extent(tank, 0) * 0.7, 0.018, extent(tank, 2) * 0.66, 0.004);
      // Small oxygen gauges on the tank's outer shoulder side.
      const side = center(tank, 0) < xCenter ? -1 : 1;
      cylinderY(trim, center(tank, 0) + side * extent(tank, 0) * 0.31, tank.box.max[1] - 0.11, tank.box.max[2] - 0.018, 0.014, 0.006);
      add(fittings, center(tank, 0) + side * extent(tank, 0) * 0.31, tank.box.max[1] - 0.11, tank.box.max[2] - 0.014, 0.003, 0.003, 0.002, 0.001);
      add(trim, center(tank, 0), center(tank, 1) - 0.035, tank.box.max[2] - 0.008, extent(tank, 0) * 0.77, 0.014, 0.005, 0.002);
    }
    const torch = first((c) => c.pi === 0 && c.box.size[1] > 0.12 && c.box.size[1] < 0.19 && c.box.center[1] > 1.05 && c.box.center[1] < 1.35 && Math.abs(c.box.center[0] - xCenter) > 0.18);
    if (torch) {
      const px = center(torch, 0), py = center(torch, 1), pz = torch.box.max[2];
      add(trim, px, py + extent(torch, 1) * 0.31, pz + 0.003, extent(torch, 0) * 0.75, 0.012, 0.006, 0.003);
      for (const v of [-0.02, 0.02]) cylinderY(fittings, px, py + v, pz + 0.004, 0.0045, 0.006);
    }
  } else if (row.name.startsWith('항만')) {
    const hat = first((c) => c.pi === 0 && c.box.center[1] > 1.58 && c.box.center[1] < 1.78 && c.color[0] > 0.5 && c.color[0] < 0.8);
    if (hat) {
      const bandY = hat.box.min[1] + extent(hat, 1) * 0.27;
      add(bodyTone, center(hat, 0), bandY, hat.box.max[2] - 0.01, extent(hat, 0) * 0.64, 0.012, 0.009, 0.004);
      add(trim, center(hat, 0), bandY + 0.018, hat.box.max[2] - 0.008, 0.036, 0.022, 0.006, 0.005);
    }
    const radio = first((c) => c.pi === 1 && c.count > 100 && c.box.center[1] > 0.9 && c.box.center[1] < 1.3);
    if (radio) {
      const px = center(radio, 0), py = center(radio, 1), pz = radio.box.max[2];
      add(bodyTone, px, py, pz + 0.002, extent(radio, 0) * 0.72, extent(radio, 1) * 0.66, 0.006, 0.004);
      for (let i = 0; i < 3; i++) add(trim, px - extent(radio, 0) * 0.19 + i * extent(radio, 0) * 0.19, py, pz + 0.007, 0.006, 0.011, 0.003, 0.001);
      cylinderY(trim, px, py + extent(radio, 1) * 0.36, pz + 0.004, 0.005, 0.01);
      const tagW = Math.min(0.048, extent(radio, 0) * 0.78), tagH = 0.022, tagY = py - extent(radio, 1) * 0.28;
      add(trim, px, tagY, pz + 0.008, tagW + 0.004, tagH + 0.004, 0.004, 0.0015);
      decal(labelMat, px, tagY, pz + 0.0105, tagW, tagH, '+z');
    }
  } else {
    const carriedCase = first((c) => c.pi === 0 && c.box.center[1] > 0.5 && c.box.center[1] < 0.9 && c.box.size[0] > 0.2 && c.box.size[0] < 0.34 && Math.abs(c.box.center[0] - xCenter) > 0.18);
    if (carriedCase) {
      const px = center(carriedCase, 0), py = carriedCase.box.max[1], pz = center(carriedCase, 2);
      for (const sx of [-1, 1]) add(fittings, px + sx * extent(carriedCase, 0) * 0.22, py + 0.003, pz, 0.01, 0.006, 0.016, 0.002);
      add(trim, px, py - 0.018, carriedCase.box.max[2] + 0.002, extent(carriedCase, 0) * 0.36, 0.006, 0.003, 0.001);
      const caseTagW = Math.min(0.088, extent(carriedCase, 0) * 0.36), caseTagH = 0.035;
      const caseTagY = center(carriedCase, 1) - 0.015, caseFront = carriedCase.box.max[2] + 0.001;
      add(trim, px, caseTagY, caseFront, caseTagW + 0.004, caseTagH + 0.004, 0.003, 0.0015);
      decal(labelMat, px, caseTagY, caseFront + 0.002, caseTagW, caseTagH, '+z');
      const frontPanel = parts.find((c) => c.pi === 0 && c.box.center[1] > 0.9 && c.box.center[1] < 1.35 && c.box.center[2] < -0.08 && c.box.size[0] > 0.18 && c.color[0] > 0.75);
      if (frontPanel) {
        const backY = center(frontPanel, 1) + extent(frontPanel, 1) * 0.04;
        add(bodyTone, center(frontPanel, 0), backY, frontPanel.box.min[2] + 0.004, extent(frontPanel, 0) * 0.53, 0.068, 0.006, 0.006);
        add(trim, center(frontPanel, 0), backY, frontPanel.box.min[2] + 0.008, extent(frontPanel, 0) * 0.3, 0.004, 0.003, 0.001);
        decal(labelMat, center(frontPanel, 0), backY, frontPanel.box.min[2] + 0.008, Math.min(0.075, extent(frontPanel, 0) * 0.34), 0.038, '-z');
      }
    }
  }

  // Compact original-colour rivets and sleeve seam tabs make both front and rear
  // views read as finished clothing without changing any part's silhouette.
  const sleeves = parts.filter((c) => c.pi === 0 && c.box.center[1] > 0.88 && c.box.center[1] < 1.5 && c.box.size[0] > 0.07 && c.box.size[0] < 0.32 && Math.abs(c.box.center[0] - xCenter) > 0.1 && c.box.size[1] < 0.46);
  for (const sleeve of sleeves.slice(0, 2)) {
    const px = center(sleeve, 0), py = sleeve.box.min[1] + extent(sleeve, 1) * 0.24;
    add(trim, px, py, sleeve.box.max[2] + 0.002, Math.min(0.04, extent(sleeve, 0) * 0.42), 0.007, 0.003, 0.001);
  }
  // Full-strength furniture AO muddies these small, tightly packed figures.
  // Keep the original colour factors and use only local, soft contact shade.
  return { materials, textures, bake: { strength: 0.06, far: 0.08 } };
}
