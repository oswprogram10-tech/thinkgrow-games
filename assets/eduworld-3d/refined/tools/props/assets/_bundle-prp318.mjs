// Three original experiments, with their own colours and exact original circuit routes.
import { allParts, roundedBox, cylinder, decal, box } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bounds, readOriginal } from './_bundle-prp318-source.mjs';
import { LABELS, sharedTextures } from './_bundle-prp318-textures.mjs';

const SMALL = { seg: 1, res: 10 }, CYLINDER = { seg: 12, res: 10 };

export default async function make(row) {
  const variant = Number(row.short.slice(-3)) - 1;
  const { groups: [painted, metal, lesson] } = readOriginal(row.short);
  const materials = [], byColor = new Map();
  function material(name, color, texture) {
    const key = `${color.join(',')}:${texture}`;
    if (!byColor.has(key)) {
      byColor.set(key, materials.length);
      materials.push({ name, color: [...color, 1], ...(texture === undefined ? {} : { texture }) });
    }
    return byColor.get(key);
  }
  const sourceMaterial = (part, name, texture = part.metallic > 0.3 ? 1 : 0) =>
    material(name, part.color.map((v) => v * (part.metallic > 0.3 ? 1 - part.metallic : 1)), texture);
  const FRAME = sourceMaterial(painted[4], 'Original variant enamel');
  const IVORY = sourceMaterial(painted[5], 'Original warm ivory learning surface');
  const FOOT = sourceMaterial(painted[0], 'Original rubber foot caps', undefined);
  const LEG = sourceMaterial(metal[0], 'Original navy steel, metallic compensation');
  const SWITCH = sourceMaterial(painted.at(-1), 'Original navy switch block');
  const RED = sourceMaterial(lesson[0], 'Original red insulated wire');
  const INK = material('Recesses and screw slots', PALETTE.charcoal.map((v) => v / 255 * 0.3));
  const SCREW = material('Dull steel fasteners', PALETTE.steel.map((v) => v / 255 * 0.34), 1);
  const PRINT = material('Shared Korean labels', [1, 1, 1], 2);
  const SEAM = material('Enamel lid seam', painted[4].color.map((v) => v * 0.72));

  function rounded(part, mat, r = 0.004, options = SMALL) {
    return roundedBox(mat, ...part.c, ...part.s, r, options);
  }
  function copy(part, mat) {
    const result = {
      material: mat, positions: [...part.positions], normals: [...part.normals],
      uvs: Array(part.positions.length / 3 * 2).fill(0), indices: [...part.indices],
      box: { min: [...part.min], max: [...part.max] },
    };
    allParts().push(result);
    return result;
  }
  function globe(part, mat) {
    const positions = [], normals = [], uvs = [], indices = [], latitudes = 8, sides = 16;
    const radii = part.s.map((v) => v / 2);
    for (let ring = 0; ring <= latitudes; ring++) for (let side = 0; side <= sides; side++) {
      const theta = ring * Math.PI / latitudes, phi = side * Math.PI * 2 / sides;
      const unit = [Math.sin(theta) * Math.cos(phi), Math.cos(theta), Math.sin(theta) * Math.sin(phi)];
      positions.push(...unit.map((v, k) => part.c[k] + v * radii[k]));
      const n = unit.map((v, k) => v / radii[k]), length = Math.hypot(...n);
      normals.push(...n.map((v) => v / length)); uvs.push(side / sides, ring / latitudes);
    }
    for (let ring = 0; ring < latitudes; ring++) for (let side = 0; side < sides; side++) {
      const a = ring * (sides + 1) + side, b = a + sides + 1;
      if (ring > 0) indices.push(a, a + 1, b);
      if (ring < latitudes - 1) indices.push(a + 1, b + 1, b);
    }
    allParts().push({ material: mat, positions, normals, uvs, indices, box: { min: [...part.min], max: [...part.max] } });
  }
  function label(key, x, y, z, w, h, facing = 'up') {
    const p = decal(PRINT, x, y, z, w, h, facing), [u, v, tw, th] = LABELS[key];
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = (u + p.uvs[i] * tw) / 512;
      p.uvs[i + 1] = (v + p.uvs[i + 1] * th) / 512;
    }
    return p;
  }
  const scale = painted[4].s[0];
  const top = painted[5].max[1], frame = painted[4], battery = painted[6], switchBase = painted.at(-1);
  const sz = (v) => v * scale;
  function screw(x, y, z, radius = 0.006, facing = 'up') {
    cylinder(SCREW, x, y, z, radius, 0.0022, { ...CYLINDER, seg: 8, axis: facing === 'up' ? 'y' : 'z' });
    if (facing === 'up') {
      box(INK, x, y + 0.0012, z, radius * 1.15, 0.0004, 0.0014);
      box(INK, x, y + 0.00121, z, 0.0014, 0.0004, radius * 1.15);
    } else {
      box(INK, x, y, z + 0.0012, radius * 1.15, 0.0014, 0.0004);
      box(INK, x, y, z + 0.00121, 0.0014, radius * 1.15, 0.0004);
    }
  }
  function vent(x, y, z, w, h, side) {
    const positions = [x, y, z], r = Math.min(w / 2, sz(0.003));
    for (let corner = 0; corner < 4; corner++) for (let step = 0; step < 3; step++) {
      const angle = (corner + step / 2) * Math.PI / 2;
      const cx = corner === 0 || corner === 3 ? w / 2 - r : -w / 2 + r;
      const cy = corner < 2 ? h / 2 - r : -h / 2 + r;
      positions.push(x + cx + Math.cos(angle) * r, y + cy + Math.sin(angle) * r, z);
    }
    const indices = [];
    for (let i = 1; i <= 12; i++) indices.push(...(side > 0 ? [0, i, i % 12 + 1] : [0, i % 12 + 1, i]));
    allParts().push({ material: INK, positions, normals: Array.from({ length: 13 }, () => [0, 0, side]).flat(),
      uvs: Array(26).fill(0), indices, decal: true, box: bounds(positions) });
  }

  // Preserve the original 45 mm legs and 85 mm caps, with a softly moulded cap lip.
  for (const foot of painted.slice(0, 4)) {
    rounded(foot, FOOT, sz(0.005));
    roundedBox(FOOT, foot.c[0], foot.max[1] - sz(0.006), foot.c[2], foot.s[0] + sz(0.0004), sz(0.008), foot.s[2] + sz(0.0004), sz(0.002), SMALL);
  }
  for (const leg of metal.slice(0, 4)) {
    rounded(leg, LEG, sz(0.0025));
    screw(leg.c[0], leg.max[1] - sz(0.027), leg.max[2] + sz(0.001), sz(0.004), '+z');
  }
  const framePart = rounded(frame, FRAME, sz(0.007), { seg: 2, res: 10, uv: 0.4 });
  rounded(painted[5], IVORY, sz(0.0035), { ...SMALL, uv: 0.4 });
  for (const sx of [-1, 1]) for (const signZ of [-1, 1])
    screw(sz(sx * 0.466), top + 0.0001, sz(signZ * 0.29), sz(0.005));
  function insetFrameLabel(key, w, h, side) {
    const z = side > 0 ? frame.max[2] : frame.min[2], facing = side > 0 ? '+z' : '-z';
    const flat = [], planar = (i) => framePart.normals[i * 3 + 2] * side > 0.9999 &&
      Math.abs(framePart.positions[i * 3 + 2] - z) < 1e-8;
    for (let i = 0; i < framePart.positions.length / 3; i++)
      if (planar(i)) flat.push(...framePart.positions.slice(i * 3, i * 3 + 3));
    const face = bounds(flat), kept = [];
    let removed = 0;
    for (let i = 0; i < framePart.indices.length; i += 3) {
      const triangle = framePart.indices.slice(i, i + 3);
      if (triangle.every(planar)) removed++; else kept.push(...triangle);
    }
    if (removed !== 2) throw Error('Unexpected frame face topology');
    framePart.indices = kept;
    const x0 = -w / 2, x1 = w / 2, y0 = frame.c[1] - h / 2, y1 = frame.c[1] + h / 2;
    for (const [left, bottom, right, upper] of [
      [face.min[0], face.min[1], x0, face.max[1]], [x1, face.min[1], face.max[0], face.max[1]],
      [x0, face.min[1], x1, y0], [x0, y1, x1, face.max[1]],
    ]) {
      const strip = decal(FRAME, (left + right) / 2, (bottom + upper) / 2, z, right - left, upper - bottom, facing);
      for (let i = 0; i < strip.uvs.length; i += 2) {
        strip.uvs[i] = strip.positions[i / 2 * 3] / 0.4;
        strip.uvs[i + 1] = strip.positions[i / 2 * 3 + 1] / 0.4;
      }
    }
    label(key, 0, frame.c[1], z, w, h, facing);
  }
  // Printed insets replace the underlying face, so labels neither protrude nor z-fight.
  insetFrameLabel(`title${variant}`, sz(0.59), sz(0.043), 1);
  insetFrameLabel('inventory', sz(0.32), sz(0.033), -1);

  // A single coloured battery housing, with matching lid and a narrow service seam.
  rounded(battery, FRAME, sz(0.006), { seg: 2, res: 10, uv: 0.25 });
  roundedBox(SEAM, battery.c[0], battery.max[1] - sz(0.019), battery.max[2] + 0.0002,
    battery.s[0] - sz(0.012), sz(0.0018), sz(0.0008), sz(0.0002), SMALL);
  decal(SEAM, battery.c[0], battery.max[1] - sz(0.019), battery.min[2] - 0.0003,
    battery.s[0] - sz(0.012), sz(0.0018), '-z');
  for (const side of [-1, 1]) decal(SEAM, battery.c[0] + side * (battery.s[0] / 2 + 0.0003),
    battery.max[1] - sz(0.019), battery.c[2], battery.s[2] - sz(0.012), sz(0.0018), side > 0 ? '+x' : '-x');
  label('battery', battery.c[0], battery.c[1] - sz(0.012), battery.max[2] + 0.0007, sz(0.158), sz(0.047), '+z');
  label('batteryBack', battery.c[0], battery.c[1] - sz(0.012), battery.min[2] - 0.0007, sz(0.12), sz(0.032), '-z');
  for (const sx of [-1, 1]) screw(battery.c[0] + sx * (battery.s[0] / 2 - sz(0.018)), battery.c[1] - sz(0.058), battery.max[2] + 0.001, sz(0.004), '+z');
  label('plus', battery.c[0] - sz(0.078), battery.max[1] + 0.0006, battery.c[2] + sz(0.026), sz(0.022), sz(0.022));
  label('minus', battery.c[0] + sz(0.078), battery.max[1] + 0.0006, battery.c[2] + sz(0.026), sz(0.022), sz(0.022));

  // Every original wire and binding post is copied exactly, including the parallel branches.
  const bulbParts = lesson.filter((p) => p.color[0] > 0.95 && p.color[1] > 0.85);
  const fanParts = variant === 2 ? lesson.slice(2, 6) : [];
  const knob = lesson.find((p) => p.s[0] < sz(0.05) && p.s[1] > sz(0.04) && p.color[0] > 0.7 && p.color[1] < 0.3);
  for (const part of lesson) {
    if (bulbParts.includes(part) || part === knob) continue;
    copy(part, sourceMaterial(part, fanParts.includes(part) ? 'Original amber fan geometry' : 'Original circuit route and terminals'));
  }
  for (const terminal of lesson.slice(0, 2)) {
    const cap = [];
    for (let i = 0; i < terminal.positions.length; i += 3)
      if (terminal.normals[i + 1] > 0.9999 && terminal.positions[i + 1] > battery.max[1]) cap.push(...terminal.positions.slice(i, i + 3));
    const centre = bounds(cap).c;
    if (!centre.every(Number.isFinite)) throw Error('Source binding post not found');
    cylinder(SCREW, centre[0], centre[1] + sz(0.0005), centre[2], sz(0.005), sz(0.0016), { ...CYLINDER, seg: 8 });
  }
  // The original switch blade remains closed, at its original centre and thickness.
  rounded(switchBase, SWITCH, sz(0.004));
  const blade = metal.at(-1), BRASS = sourceMaterial(blade, 'Original brass contacts, metallic compensation');
  rounded(blade, BRASS, sz(0.0018));
  screw(blade.min[0] + sz(0.012), blade.max[1] + 0.0005, blade.c[2], sz(0.006));
  if (knob) globe(knob, RED);
  for (const x of [switchBase.min[0] + sz(0.02), switchBase.max[0] - sz(0.02)])
    screw(x, switchBase.max[1] + 0.0005, switchBase.c[2] - sz(0.037), sz(0.004));
  label('switch', switchBase.c[0], top + 0.0008, switchBase.max[2] + sz(0.023), sz(0.14), sz(0.034));

  // Cable saddles attach the unchanged raised wires to the board.
  for (const [x, z, axis] of [[-0.44, -0.08, 'x'], [-0.44, 0.13, 'x'], [0.04, 0.24, 'z'], [0.02, -0.25, 'z']]) {
    const cy = top + sz(0.014), w = sz(axis === 'x' ? 0.024 : 0.012), d = sz(axis === 'x' ? 0.012 : 0.024);
    roundedBox(IVORY, sz(x), cy, sz(z), w, sz(0.029), d, sz(0.002), SMALL);
  }

  // Keep each bulb's exact dimensions and location; add socket threads and mounting screws.
  for (const [i, bulb] of bulbParts.entries()) {
    const socket = metal[4 + i], SOCKET = sourceMaterial(socket, 'Original brass bulb socket, metallic compensation');
    copy(socket, SOCKET);
    globe(bulb, sourceMaterial(bulb, 'Original warm ivory bulb globe'));
    for (const yy of [0.491, 0.506, 0.521])
      cylinder(SOCKET, socket.c[0], sz(yy), socket.c[2], socket.s[0] / 2 + sz(0.0007), sz(0.003), { ...CYLINDER, seg: 16 });
    label(variant === 1 ? i === 0 ? 'bulbA' : 'bulbB' : 'bulb', socket.c[0], top + 0.0007,
      socket.max[2] + sz(0.027), sz(0.112), sz(0.031));
  }

  if (variant === 2) {
    const motorBody = painted[7], MOTOR = sourceMaterial(motorBody, 'Original ivory motor housing');
    rounded(motorBody, MOTOR, sz(0.005), { seg: 2, res: 10 });
    const shaft = metal[4];
    copy(shaft, sourceMaterial(shaft, 'Original grey motor shaft, metallic compensation'));
    const seamY = motorBody.max[1] - sz(0.024);
    for (const side of [-1, 1]) {
      const z = motorBody.c[2] + side * motorBody.s[2] / 2;
      roundedBox(INK, motorBody.c[0], seamY, z + side * 0.0001,
        motorBody.s[0] - sz(0.014), sz(0.0016), sz(0.0006), sz(0.0002), SMALL);
      for (let i = 0; i < 5; i++) vent(motorBody.c[0] + sz((i - 2) * 0.022), motorBody.c[1] - sz(0.025), z + side * 0.0006,
        sz(0.009), sz(0.035), side);
    }
    for (const sx of [-1, 1]) screw(motorBody.c[0] + sx * sz(0.078), motorBody.max[1] - sz(0.04), motorBody.max[2] + 0.0008, sz(0.004), '+z');
    label('motor', motorBody.c[0], motorBody.max[1] - sz(0.043), motorBody.max[2] + 0.0008, sz(0.10), sz(0.034), '+z');
    screw(shaft.c[0], fanParts[0].max[1] + sz(0.0004), shaft.c[2], sz(0.008));
  }

  // Catalog rounding differs from source by only a few micrometres on model 003.
  const actual = bounds(allParts().filter((p) => !p.decal).flatMap((p) => p.positions));
  const fit = [row.w / actual.s[0], row.h / actual.s[1], row.d / actual.s[2]];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      part.positions[i + k] = (part.positions[i + k] - (k === 1 ? actual.min[1] : actual.c[k])) * fit[k];
      part.normals[i + k] /= fit[k];
    }
    for (let i = 0; i < part.normals.length; i += 3) {
      const length = Math.hypot(...part.normals.slice(i, i + 3)) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] /= length;
    }
    const bb = bounds(part.positions); part.box = { min: bb.min, max: bb.max };
  }
  const points = allParts().reduce((n, part) => n + part.positions.length / 3, 0);
  if (points > 6000) throw Error(`Circuit board exceeds point budget: ${points}`);
  return { materials, textures: await sharedTextures(), bake: { strength: 0.12 } };
}
