// Postal, evacuation, and community-event characters. The original geometry is the proportion
// and pose template; each model supplies its own vertex colors, never a sibling's colors.
import { transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { loadSource } from './_bundle-prp208-source.mjs';
import { sourcePart, soft, line, label, stud, fitCatalog, surfaceSeam, surfaceZ, surfaceY } from './_bundle-prp208-geometry.mjs';
import { textures, FABRIC_BASE } from './_bundle-prp208-textures.mjs';

const sameColor = (a, b) => a.slice(0, 3).every((v, k) => Math.abs(v - b[k]) < 1e-5);
const colorKey = (color) => color.slice(0, 3).map((v) => v.toFixed(6)).join(',');
const linear = (rgb) => rgb.map((v) => (v / 255) ** 2.2).concat(1);

export default async function make(row) {
  const source = loadSource(row), C = source.components;
  const postal = row.short.includes('postal-carrier');
  const evacuation = row.short.includes('evacuation-guide');
  const role = postal ? 0 : evacuation ? 1 : 2;
  const torso = C[13], uniform = torso.color;
  const head = C.find((c) => c.sourceMaterial === 0 && c.size[1] > 0.3 && c.size[1] < 0.4 && c.size[0] > 0.24 && c.center[1] > 1.45);
  const skin = head.color, trousers = C[0].color;
  const materials = [], registry = new Map();
  function mat(name, color, texture) {
    const key = `${colorKey(color)}:${texture ?? '-'}`;
    if (registry.has(key)) return registry.get(key);
    const index = materials.length, factor = texture === 0 ? FABRIC_BASE : 1;
    materials.push({ name, color: color.slice(0, 3).map((v) => v / factor).concat(1), ...(texture === undefined ? {} : { texture }) });
    registry.set(key, index); return index;
  }
  const cloth = mat('Original uniform · woven fabric', uniform, 0);
  const ink = mat('Original trouser and equipment navy', trousers);
  const trouserSeam = mat('Tonal trouser creases', trousers.map((v) => v * 0.82));
  const shoeStitch = mat('Tonal blue shoe laces', trousers.map((v) => v * 1.5));
  const steel = mat('Small brushed fasteners', linear(PALETTE.steel));
  const stitch = mat('Tonal topstitching', uniform.map((v) => v * 0.79));
  const paleComponent = C.find((c) => c.sourceMaterial === 2 && c.corners === 8);
  const ivory = paleComponent.color;
  const paper = mat('Original ivory labels', ivory);
  const printIvory = mat('Role labels on original ivory', ivory, 1);
  const printUniform = mat('Tonal markings on original uniform', uniform, 1);
  const printNavy = mat('Small equipment markings', trousers.map((v) => Math.min(1, v * 1.24)), 1);

  for (const component of C) {
    const fabric = component.sourceMaterial === 0 && !sameColor(component.color, skin) && component.center[1] < head.max[1];
    const material = mat(`Source ${component.sourceMaterial} · ${colorKey(component.color)}`, component.color, fabric ? 0 : undefined);
    sourcePart(component, material);
  }

  const cx = torso.center[0], fy = torso.max[1], fz = Math.max(C[20].max[2], C[21].max[2]);
  const by = torso.min[2], tw = torso.size[0], th = torso.size[1];
  const s = th / 0.46;
  const badge = paleComponent;
  label(printIvory, role, badge.center[0], badge.center[1], badge.max[2] + 0.00045, badge.size[0] * 0.94, badge.size[1] * 0.92);
  // Collar/lapel points meet the shoulder; the underlying neck and torso remain in contact.
  for (const side of [-1, 1]) {
    const lapel = soft(cloth, cx + side * 0.055 * s, fy - 0.034 * s, torso.max[2] + 0.004, 0.073 * s, 0.032 * s, 0.012 * s, 0.004);
    transform(lapel, { rotZ: side * 15, about: [cx + side * 0.055 * s, fy - 0.034 * s, torso.max[2] + 0.004] });
    stud(stitch, cx + side * 0.067 * s, fy - 0.044 * s, torso.max[2] + 0.011, 0.0025 * s);
  }
  // Front zipper and shaped pocket flaps are within the original vest's front panels.
  const zipperZ = torso.max[2] + 0.0015;
  line(ink, [cx, torso.min[1] + 0.035 * s, zipperZ], [cx, fy - 0.084 * s, zipperZ], 0.004 * s);
  soft(steel, cx, fy - 0.106 * s, zipperZ + 0.002, 0.012 * s, 0.022 * s, 0.004, 0.0012);
  for (const panel of [C[20], C[21]]) {
    const x = panel.center[0], z = panel.max[2] + 0.0006;
    const y = panel.min[1] + panel.size[1] * 0.28;
    label(printUniform, 9, x, y, z, panel.size[0] * 0.82, panel.size[1] * 0.24);
    soft(cloth, x, y + panel.size[1] * 0.1, z + 0.001, panel.size[0] * 0.86, 0.023 * s, 0.006, 0.0018);
    stud(stitch, x, y + panel.size[1] * 0.09, z + 0.005, 0.0027 * s);
    line(stitch, [panel.min[0] + 0.012 * s, panel.min[1] + 0.01 * s, z], [panel.max[0] - 0.012 * s, panel.min[1] + 0.01 * s, z], 0.0016 * s);
  }
  // A short pen, clip, and button at the chest pocket.
  const penX = cx + tw * 0.28, penY = fy - 0.107 * s;
  soft(ink, penX, penY, fz + 0.002, 0.007 * s, 0.062 * s, 0.007, 0.0018);
  line(steel, [penX + 0.004 * s, penY + 0.025 * s, fz + 0.006], [penX + 0.004 * s, penY + 0.003 * s, fz + 0.006], 0.0025 * s);

  // Tonal back yoke, central stitched seam, and a small friendly role marking.
  label(printUniform, 11 + role, cx, torso.center[1] + th * 0.16, by - 0.0005, tw * 0.51, th * 0.17, '-z');
  surfaceSeam(stitch, torso, [cx - tw * 0.37, fy - th * 0.24], [cx + tw * 0.37, fy - th * 0.24], 0.002, 12, true);
  surfaceSeam(stitch, torso, [cx, torso.min[1] + th * 0.13], [cx, fy - th * 0.39], 0.0014, 10, true);

  // Shoes retain their original bounds and small size; laces follow their real upper surface.
  for (const shoe of [C[0], C[6]]) {
    const px = shoe.center[0];
    for (const offset of [0.02, 0.075, 0.13]) {
      const z = shoe.center[2] + shoe.size[2] * offset;
      let previous;
      for (let i = 0; i <= 4; i++) {
        const x = px + shoe.size[0] * (-0.21 + i * 0.105), y = surfaceY(shoe, x, z);
        const current = y === null ? null : [x, y + 0.0007, z];
        if (previous && current) line(shoeStitch, previous, current, 0.002 * s, [0, 1, 0]);
        previous = current;
      }
    }
    surfaceSeam(trouserSeam, shoe, [px - shoe.size[0] * 0.32, shoe.center[1]], [px + shoe.size[0] * 0.32, shoe.center[1]], 0.002);
  }
  for (const [leg, hip, ankle] of [[C[1], C[2], C[5]], [C[7], C[8], C[11]]]) {
    surfaceSeam(trouserSeam, leg, [ankle.center[0], ankle.max[1] + 0.015], [hip.center[0], hip.center[1] - 0.035], 0.0017, 12);
    surfaceSeam(trouserSeam, leg, [ankle.center[0] - 0.028 * s, ankle.max[1] + 0.005], [ankle.center[0] + 0.028 * s, ankle.max[1] + 0.005], 0.0015, 4);
  }
  for (const [sleeve, shoulder, elbow] of [[C[14], C[15], C[16]], [C[17], C[18], C[19]]]) {
    const a = [shoulder.center[0], shoulder.center[1] - 0.022 * s];
    const b = [elbow.center[0], elbow.center[1] + 0.018 * s];
    surfaceSeam(stitch, sleeve, a, b, 0.0016, 8);
    const z = surfaceZ(elbow, elbow.center[0], elbow.center[1]);
    if (z !== null) stud(stitch, elbow.center[0], elbow.center[1], z + 0.0008, 0.003);
  }
  // Tiny belt buckle and matching loops, visible only below the vest hem.
  const pelvis = C[12];
  soft(steel, cx, torso.min[1] - 0.01 * s, pelvis.max[2] + 0.0005, 0.035 * s, 0.021 * s, 0.004, 0.0012);
  for (const side of [-1, 1]) soft(ink, cx + side * 0.105 * s, torso.min[1] - 0.01 * s, pelvis.max[2], 0.013, 0.027, 0.006, 0.0015);

  if (postal) postalDetails();
  else if (evacuation) evacuationDetails();
  else eventDetails();

  fitCatalog(row);
  return { materials, textures: await textures(), bake: { rays: 36, far: 0.10, strength: 0.14 } };

  function postalDetails() {
    const cap = C[22], brim = C[23], bag = C[24];
    label(printUniform, 0, cap.center[0], brim.center[1] + 0.055 * s, cap.max[2] - 0.003, 0.072 * s, 0.047 * s);
    line(stitch, [brim.min[0] + 0.014, brim.max[1] + 0.0005, brim.max[2] - 0.014], [brim.max[0] - 0.014, brim.max[1] + 0.0005, brim.max[2] - 0.014], 0.002, [0, 1, 0]);
    for (const side of [-1, 1]) surfaceSeam(stitch, cap,
      [cap.center[0] + side * cap.size[0] * 0.3, cap.center[1] - cap.size[1] * 0.13],
      [cap.center[0] + side * cap.size[0] * 0.08, cap.max[1] - 0.013], 0.0013, 6);
    const bagLabel = C.find((c) => c.corners === 8 && sameColor(c.color, ivory) && c.center[1] < 0.8);
    label(printIvory, 4, bagLabel.center[0], bagLabel.center[1], bagLabel.max[2] + 0.0005, bagLabel.size[0] * 0.94, bagLabel.size[1] * 0.94);
    for (const side of [-1, 1]) {
      stud(steel, bag.center[0] + side * bag.size[0] * 0.36, bag.max[1] - 0.024, bag.max[2] + 0.0005, 0.004);
      line(stitch, [bag.center[0] + side * bag.size[0] * 0.45, bag.min[1] + 0.018, bag.max[2] + 0.0004], [bag.center[0] + side * bag.size[0] * 0.45, bag.max[1] - 0.018, bag.max[2] + 0.0004], 0.0018);
    }
    line(stitch, [bag.min[0] + 0.02, bag.max[1] - 0.017, bag.max[2] + 0.0004], [bag.max[0] - 0.02, bag.max[1] - 0.017, bag.max[2] + 0.0004], 0.0018);
    const satchel = C.find((c) => c.corners === 8 && c.center[0] < cx && c.center[1] < 1.1 && c.size[1] > 0.2 && !sameColor(c.color, uniform));
    const tan = mat('Original warm tan satchel', satchel.color, 0);
    const tanPrint = mat('Tonal tan satchel seams', satchel.color, 1);
    soft(tan, satchel.center[0], satchel.max[1] - 0.053 * s, satchel.max[2] + 0.001, satchel.size[0] * 0.94, 0.092 * s, 0.01, 0.003);
    label(tanPrint, 9, satchel.center[0], satchel.center[1] - 0.004, satchel.max[2] + 0.0065, satchel.size[0] * 0.89, satchel.size[1] * 0.89);
    stud(steel, satchel.center[0], satchel.max[1] - 0.092 * s, satchel.max[2] + 0.007, 0.0045);
    // A letter peeking from the satchel's original opening, well inside the character's bounds.
    soft(paper, satchel.center[0] + 0.018 * s, satchel.max[1] + 0.009, satchel.center[2] + 0.015, satchel.size[0] * 0.62, 0.035, 0.008, 0.0015);
    label(printIvory, 5, satchel.center[0] + 0.018 * s, satchel.max[1] + 0.01, satchel.center[2] + 0.02, satchel.size[0] * 0.53, 0.027);
    // A strap buckle follows the original diagonal shoulder strap.
    const strap = C.find((c) => c.sourceMaterial === 1 && c.center[1] > 1.1);
    soft(steel, strap.center[0] - 0.05 * s, strap.center[1], torso.max[2] + 0.019, 0.031, 0.035, 0.005, 0.0015);
  }

  function evacuationDetails() {
    const sign = C[22], front = sign.max[2] + 0.0005;
    label(printUniform, 6, sign.center[0], sign.center[1] + sign.size[1] * 0.12, front, sign.size[0] * 0.47, sign.size[1] * 0.53);
    label(printUniform, 6, sign.center[0], sign.center[1] + sign.size[1] * 0.12, sign.min[2] - 0.0005, sign.size[0] * 0.47, sign.size[1] * 0.53, '-z');
    for (const side of [-1, 1]) stud(steel, sign.center[0] + side * sign.size[0] * 0.30, sign.center[1], front + 0.0002, 0.003);
    const cap = C.find((c) => c.sourceMaterial === 0 && c.center[1] > 1.55 && c.size[0] > 0.28 && c.size[1] > 0.1 && !sameColor(c.color, skin) && !sameColor(c.color, uniform));
    const capPrint = mat('Original khaki cap markings', cap.color, 1);
    const capStitch = mat('Tonal khaki cap topstitching', cap.color.map((v) => v * 0.76));
    label(capPrint, 6, cap.center[0], cap.center[1] + 0.009, cap.max[2] - 0.004, 0.067, 0.048);
    surfaceSeam(capStitch, cap, [cap.center[0] - cap.size[0] * 0.37, cap.center[1] - cap.size[1] * 0.18], [cap.center[0] + cap.size[0] * 0.37, cap.center[1] - cap.size[1] * 0.18], 0.002, 12);
    const radio = C.find((c) => c.corners === 8 && c.center[0] > cx && c.size[1] > 0.15 && c.size[1] < 0.2);
    label(printNavy, 8, radio.center[0], radio.center[1], radio.max[2] + 0.0005, radio.size[0] * 0.81, radio.size[1] * 0.81);
    for (const side of [-1, 1]) stud(steel, radio.center[0] + side * radio.size[0] * 0.24, radio.min[1] + 0.024, radio.max[2] + 0.0008, 0.004);
    const pole = C.find((c) => c.center[0] > cx && c.size[0] < 0.04 && c.size[1] > 0.3);
    for (const offset of [-0.027, -0.018, -0.009]) line(stitch, [pole.min[0], pole.center[1] + offset, pole.max[2] + 0.0005], [pole.max[0], pole.center[1] + offset, pole.max[2] + 0.0005], 0.0025);
  }

  function eventDetails() {
    const screen = C.find((c) => c.sourceMaterial === 2 && c.corners === 8 && c.center[0] > cx && c.center[1] < 1.2);
    const radio = C.find((c) => c.sourceMaterial === 0 && c.corners === 8 && Math.abs(c.center[0] - screen.center[0]) < 0.005 && c.size[1] > 0.18 && c.size[1] < 0.2);
    const screenPrint = mat('Original pale blue radio screen', screen.color, 1);
    label(screenPrint, 8, screen.center[0], screen.center[1], screen.max[2] + 0.0005, screen.size[0] * 0.9, screen.size[1] * 0.9);
    for (let i = 0; i < 4; i++) line(ink, [radio.min[0] + 0.016, radio.center[1] - i * 0.008, radio.max[2] + 0.0005], [radio.max[0] - 0.016, radio.center[1] - i * 0.008, radio.max[2] + 0.0005], 0.002);
    for (const side of [-1, 1]) stud(steel, radio.center[0] + side * radio.size[0] * 0.21, radio.min[1] + 0.022, radio.max[2] + 0.0005, 0.0035);
    const clipboard = C.find((c) => c.sourceMaterial === 0 && c.corners === 8 && c.center[0] > cx && c.size[1] > 0.17 && c.size[1] < 0.19 && c.id !== radio.id);
    soft(paper, clipboard.center[0], clipboard.center[1] - 0.003, clipboard.max[2] + 0.0003, clipboard.size[0] * 0.8, clipboard.size[1] * 0.85, 0.002, 0.0005);
    label(printIvory, 7, clipboard.center[0], clipboard.center[1] - 0.003, clipboard.max[2] + 0.0015, clipboard.size[0] * 0.77, clipboard.size[1] * 0.81);
    soft(steel, clipboard.center[0], clipboard.max[1] - 0.01, clipboard.max[2] + 0.0025, clipboard.size[0] * 0.4, 0.015, 0.004, 0.0012);
    // The original ID card stays ivory; add a printed role and short lanyard.
    const idCard = C.find((c) => c.sourceMaterial === 2 && c.corners === 8 && c.size[1] > 0.1);
    label(printIvory, 13, idCard.center[0], idCard.center[1], idCard.max[2] + 0.0005, idCard.size[0] * 0.94, idCard.size[1] * 0.93);
    line(ink, [cx - 0.052 * s, fy - 0.058 * s, fz + 0.001], [idCard.center[0], idCard.max[1] + 0.001, idCard.max[2] + 0.0004], 0.003);
    line(ink, [cx + 0.043 * s, fy - 0.058 * s, fz + 0.001], [idCard.center[0], idCard.max[1] + 0.001, idCard.max[2] + 0.0004], 0.003);
    const ear = C.find((c) => c.sourceMaterial === 1 && c.size[0] > 0.06 && c.size[1] > 0.1 && c.center[0] > cx);
    // The boom curves along the actual cheek, keeping a continuous line from ear cup to microphone.
    const mouth = C.find((c) => c.sourceMaterial === 2 && sameColor(c.color, trousers) && c.size[0] > 0.04);
    const a = [ear.min[0] + 0.008, ear.center[1] - 0.015];
    const b = [mouth.center[0] + 0.029, mouth.center[1] + 0.012];
    const az = surfaceZ(head, ...a), bz = surfaceZ(head, ...b);
    if (az !== null && bz !== null) {
      line(ink, [ear.center[0], ear.center[1] - 0.015, ear.max[2] - 0.003], [a[0], a[1], az + 0.0007], 0.0045);
      surfaceSeam(ink, head, a, b, 0.0045, 12);
      soft(ink, b[0], b[1], bz + 0.0015, 0.013, 0.009, 0.007, 0.002);
    }
    label(printNavy, 10, ear.max[0] + 0.0004, ear.center[1], ear.center[2], ear.size[2] * 0.7, ear.size[1] * 0.59, '+x');
  }
}
