// Medical/rescue vehicles: source-matched coloured panels, original running gear, and usable medical details.
// One implementation covers both families and all three variants; no sibling's colour is ever substituted.
import { PALETTE } from '../../style.mjs';
import { original } from './_bundle-prp178-source.mjs';
import { rb, cyl, bar, tile, wheel, finish } from './_bundle-prp178-geometry.mjs';
import { sharedTextures } from './_bundle-prp178-textures.mjs';

const same = (a, b) => a.every((x, i) => Math.abs(x - b[i]) < 0.00001);

function makeMaterials(source) {
  const materials = [], ids = new Map();
  const add = (name, color, texture = 0) => {
    const key = color.join(',') + '/' + texture;
    if (!ids.has(key)) { ids.set(key, materials.length); materials.push({ name, color, texture }); }
    return ids.get(key);
  };
  const m = Object.fromEntries(Object.entries(source.colors).map(([k, color]) => [k, add('Original ' + k, color, k === 'metal' ? 1 : 0)]));
  m.print = add('Shared Korean medical markings', [1, 1, 1, 1], 2);
  m.glassPrint = add('Original windshield colour with reflection', source.colors.glass, 2);
  m.sidePrint = add('Original side-glass colour with reflection', source.colors.sideGlass, 2);
  m.wheelPrint = m.print;
  m.reflector = add('Small safety reflectors', [...PALETTE.blush.map(x => x / 255), 1]);
  const sourceMaterial = p => {
    const role = Object.keys(source.colors).find(k => same(source.colors[k], p.color));
    return role ? m[role] : add('Original part ' + p.material, p.color);
  };
  return { m, materials, sourceMaterial };
}

function sourceParts(s, m, sourceMaterial) {
  for (const p of s.components) {
    if (p.count !== 36) continue; // Cylinders and wheels are rounded separately, with their original measurements.
    const [x, y, z] = p.center, [w, h, d] = p.size;
    const isBody = p === s.body;
    // The trailer's original cream cap and body share the same top plane. Let the cap cover
    // the body by 1 cm, keeping its exact original height and avoiding the original z-fighting.
    const roofOverlap = isBody && !s.bus ? 0.04 : 0;
    rb(sourceMaterial(p), x, y - roofOverlap / 2, z, w, h - roofOverlap, d,
      isBody ? 0.037 : Math.min(0.014, w / 4, h / 4, d / 4), isBody);
    if (p.material === 2 && same(p.color, s.colors.sideGlass)) {
      const facing = x > s.body.center[0] ? '+x' : '-x', sign = facing === '+x' ? 1 : -1;
      tile(m.sidePrint, 1, x + sign * (w / 2 + 0.0004), y, z, d - 0.006, h - 0.006, facing);
    } else if (p.material === 2 && same(p.color, s.colors.glass)) {
      if (w > 1) tile(m.glassPrint, 0, x, y, z - d / 2 - 0.0004, w - 0.008, h - 0.008, '-z');
      else tile(m.glassPrint, 0, x - w / 2 - 0.0004, y, z, d - 0.006, h - 0.006, '-x');
    }
  }
  for (const [x, y, z] of s.wheels) wheel(m, x, y, z, s.wheelRadius, s.variant);
  const axles = [...new Set(s.wheels.map(p => p[2]))];
  for (const z of axles) {
    const x = s.body.center[0], y = s.wheels[0][1], length = s.bus ? 1.2688 : 1.3;
    cyl(m.frame, x, y, z, 0.035, length, 'x', 10);
  }
  if (!s.bus) {
    for (const x of [-0.275, 0.275]) cyl(m.metal, x, 1.25, 1.657, 0.012, 1.16, 'y', 8);
    cyl(m.metal, 0, 0.33, -1.344, 0.065, 0.65, 'z', 12, 0.006);
    cyl(m.metal, 0, 0.175, -1.269, 0.025, 0.31, 'y', 10);
  }
}

function trailer(s, m) {
  // Both loading leaves keep the original body colour, seam and locking-bar positions at +z.
  for (const sign of [-1, 1]) {
    rb(m.body, sign * 0.301, 1.24, 1.635, 0.565, 1.25, 0.009, 0.004);
    for (const y of [0.83, 1.65]) {
      rb(m.metal, sign * 0.595, y, 1.643, 0.055, 0.075, 0.022, 0.006);
      cyl(m.ivory, sign * 0.595, y, 1.656, 0.009, 0.004, 'z', 6);
    }
    rb(m.metal, sign * 0.275, 1.025, 1.661, 0.12, 0.032, 0.014, 0.004);
    rb(m.ivory, sign * 0.275, 1.025, 1.666, 0.057, 0.015, 0.005, 0.002);
    rb(m.reflector, sign * 0.52, 0.667, 1.645, 0.095, 0.035, 0.013, 0.005);
    // Medical badge mounts, matching the coloured side panels beneath the original cross.
    rb(m.body, sign * 0.64, 1.18, 0.556, 0.028, 0.28, 0.28, 0.008);
    tile(m.print, 3, sign * 0.647, 0.942, 0.556, 0.46, 0.145, sign > 0 ? '+x' : '-x');
    // A shallow access hatch and a service grille, away from the original side windows.
    rb(m.metal, sign * 0.638, 0.89, -0.695, 0.018, 0.225, 0.365, 0.006);
    tile(m.print, sign > 0 ? 8 : 5, sign * 0.648, 0.89, -0.695, 0.345, 0.205, sign > 0 ? '+x' : '-x');
    rb(m.metal, sign * 0.40, 0.427, 0.306, 0.036, 0.08, 2.3, 0.008);
  }
  tile(m.print, 15, -0.31, 1.46, 1.649, 0.27, 0.26, '+z');
  tile(m.print, 11, 0.27, 0.8, 1.65, 0.26, 0.13, '+z');
  tile(m.print, 15, 0, 1.46, -1.021, 0.47, 0.33, '-z');
  // Coupler release, retaining pin, jack crank and foot bolts remain at the towing end, -z.
  rb(m.frame, 0, 0.392, -1.551, 0.065, 0.019, 0.11, 0.006);
  bar(m.metal, [0, 0.397, -1.56], [0, 0.435, -1.47], 0.018, 0.022);
  cyl(m.ivory, 0.067, 0.332, -1.535, 0.014, 0.008, 'x', 8);
  bar(m.metal, [0, 0.328, -1.269], [0.1, 0.328, -1.269], 0.016);
  rb(m.frame, 0.106, 0.309, -1.269, 0.025, 0.055, 0.025, 0.007);
  for (const x of [-0.075, 0.075]) cyl(m.ivory, x, 0.042, -1.269, 0.009, 0.004, 'y', 6);
}

function bus(s, m) {
  const X = s.body.center[0], L = s.body.size[2], Y = s.wheels[0][1], front = -L / 2, rear = L / 2;
  // Grille, wipers and mirrors reinforce the measured driving end, which is -z in all originals.
  rb(m.frame, X, Y + 1.06, front - 0.006, 1.069, 0.614, 0.007, 0.003);
  rb(m.metal, X, Y + 0.55, front - 0.012, 0.59, 0.15, 0.018, 0.008);
  tile(m.print, 8, X, Y + 0.55, front - 0.023, 0.57, 0.135, '-z');
  for (const dx of [-0.235, 0.235]) {
    bar(m.frame, [X + dx - 0.055, Y + 0.79, front - 0.024], [X + dx + 0.055, Y + 0.89, front - 0.024], 0.009, 0.008);
    rb(m.frame, X + dx + 0.047, Y + 0.88, front - 0.024, 0.19, 0.012, 0.008, 0.003);
  }
  for (const sign of [-1, 1]) {
    const side = X + sign * 0.61, facing = sign > 0 ? '+x' : '-x';
    bar(m.metal, [side, Y + 1.18, front + 0.08], [side + sign * 0.05, Y + 1.18, front + 0.08], 0.014);
    rb(m.frame, side + sign * 0.055, Y + 1.16, front + 0.08, 0.045, 0.145, 0.055, 0.01);
    rb(m.glass, side + sign * 0.079, Y + 1.16, front + 0.08, 0.004, 0.115, 0.039, 0.001);
    // Original green cross, plus a small painted mount: the cross remains visible and in the same place.
    rb(m.body, side + sign * 0.02, Y + 0.72, 0.65, 0.027, 0.27, 0.27, 0.009);
    tile(m.print, 2, side + sign * 0.027, Y + 1.29, 0.62, 0.58, 0.165, facing);
    rb(m.metal, side + sign * 0.01, Y + 0.433, -0.03, 0.022, 0.205, 0.47, 0.006);
    rb(m.body, side + sign * 0.024, Y + 0.433, -0.03, 0.01, 0.18, 0.445, 0.004);
    tile(m.print, 6, side + sign * 0.031, Y + 0.433, -0.03, 0.315, 0.145, facing);
    rb(m.metal, side + sign * 0.04, Y + 0.44, 0.16, 0.012, 0.055, 0.022, 0.003);
  }
  tile(m.print, 2, X, Y + 1.445, front - 0.006, 0.43, 0.105, '-z');
  for (const sign of [-1, 1]) tile(m.print, 7, X, Y + 0.366, sign * (L / 2 + 0.033), 0.25, 0.087, sign > 0 ? '+z' : '-z');
  // Rear access panel retains the broad coloured rear face and the original red lamps.
  rb(m.metal, X, Y + 0.79, rear + 0.006, 0.77, 0.36, 0.014, 0.006);
  rb(m.body, X, Y + 0.79, rear + 0.015, 0.745, 0.335, 0.012, 0.004);
  rb(m.metal, X + 0.28, Y + 0.8, rear + 0.024, 0.09, 0.018, 0.012, 0.003);
  tile(m.print, 10, X, Y + 1.2, rear + 0.006, 0.66, 0.18, '+z');
  tile(m.print, 11, X - 0.16, Y + 0.8, rear + 0.023, 0.25, 0.13, '+z');
  // The offset entry and both original steps keep their original positions and original two colours.
  const door = s.components.find(p => p.material === 0 && p.count === 36 && p.size[0] < 0.03 && p.size[1] > 0.8 && same(p.color, s.colors.frame));
  rb(m.metal, door.center[0] - 0.027, Y + 0.565, door.center[2] + 0.137, 0.012, 0.10, 0.02, 0.003);
  tile(m.print, 4, -0.897 + 0.003, Y + 0.02, -0.43, 0.34, 0.09, '-x');
  for (const x of [-0.61, -0.56, -0.51]) rb(m.frame, x, Y + 0.231, -0.43, 0.012, 0.003, 0.46, 0.001);
  // One, two, or three roof units, exactly where this variant's original has them.
  const roofUnits = s.components.filter(p => p.material === 0 && p.count === 36 && p.center[1] > 1.9 && same(p.color, s.colors.metal));
  for (const unit of roofUnits) {
    const [x, y, z] = unit.center;
    const cap = tile(m.print, 12, x, y + unit.size[1] / 2 + 0.0005, z, 0.47, 0.25, 'up');
    // The opaque fan grille is the physical top of the roof unit, included in its size bounds.
    cap.decal = false;
    tile(m.print, 8, x + unit.size[0] / 2 + 0.0004, y, z, 0.25, 0.105, '+x');
  }
}

export default async function make(row) {
  const source = original(row), { m, materials, sourceMaterial } = makeMaterials(source);
  sourceParts(source, m, sourceMaterial);
  if (source.bus) bus(source, m); else trailer(source, m);
  finish(row);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.27, far: 0.15 } };
}
