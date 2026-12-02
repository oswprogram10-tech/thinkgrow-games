import { allParts, cylinder, decal } from '../../kit.mjs';
import { originalParts } from './_bundle-prp283-source.mjs';
import { mailboxTextures } from './_bundle-prp283-textures.mjs';
import { roundedPart, smallBox, atlasDecal, outline, screw, hinge, beam, fitParts, sourceCylinder, archRoof } from './_bundle-prp283-geometry.mjs';

export default async function make(row) {
  const source = originalParts(row), materials = [], materialCache = new Map();
  const material = (part, texture = 0, shade = 1, name = 'Original paint') => {
    const reduction = part.metallic > 0.3 ? 1 - part.metallic : 1;
    const color = part.color.map(v => v * reduction * shade);
    const key = `${texture}/${color.join(',')}`;
    if (!materialCache.has(key)) {
      materialCache.set(key, materials.length);
      materials.push({ name, color: [...color, 1], ...(texture === null ? {} : { texture }) });
    }
    return materialCache.get(key);
  };
  const paintMat = g => material(g, 0);
  const metalMat = g => material(g, 1, 1, 'Original metal, compensated for matte rendering');
  const inkPart = source.detail.find(g => g.color[0] < 0.1);
  const paperPart = source.detail.find(g => g.color[0] > 0.9);
  const ink = material(inkPart, null), paper = paintMat(paperPart);
  const seam = g => material(g, null, 0.66, 'Folded panel seams');

  function envelope(g, emblem, supportZ) {
    roundedPart(g, paper, 0.003, 1);
    const gap = g.min[2] - supportZ;
    if (gap > 0) for (const side of [-1, 1]) {
      smallBox(paper, g.center[0] + side * g.size[0] * 0.3, g.center[1], (supportZ + g.min[2]) / 2,
        g.size[0] * 0.12, g.size[1] * 0.45, gap + 0.004, 0.002);
    }
    const [x, , z] = emblem.center, line = emblem.size[1] * 0.18;
    const low = [x, emblem.min[1] + line / 2, z];
    const strokes = [-1, 1].map(side => beam(ink,
      [x + side * (emblem.size[0] / 2 - line / 4), emblem.max[1] - line / 2, z], low, line, emblem.size[2]));
    fitParts(strokes, emblem);
  }
  function capSeam(cap) {
    const edge = seam(cap), y = cap.min[1] + 0.004;
    smallBox(edge, cap.center[0], y, cap.max[2] - 0.0025, cap.size[0] - 0.018, 0.002, 0.005, 0.0006);
    smallBox(edge, cap.max[0] - 0.0025, y, cap.center[2], 0.005, 0.002, cap.size[2] - 0.018, 0.0006);
  }
  function labelHolder(paint, x, y, z, w, h, cell) {
    // The shallow folded rim and paper sit directly on the coloured door.
    smallBox(material(paint, 0, 0.78, 'Label holder rim'), x, y, z + 0.0008, w + 0.005, h + 0.005, 0.004, 0.0015);
    smallBox(paintMat(paint), x, y, z + 0.0022, w, h, 0.003, 0.001);
    atlasDecal(material(paint, 2), cell, x, y, z + 0.0039, w * 0.97, h * 0.96);
  }
  function lightWear(g, x, y, length = 0.022) {
    decal(material(g, null, 1.06, 'Small paint rubs, original hue'), x, y, g.max[2] + 0.0008, length, 0.0015, '+z');
    decal(material(g, null, 1.04, 'Small paint rubs, original hue'), x + length * 0.23, y + 0.004, g.max[2] + 0.0008, length * 0.38, 0.001, '+z');
  }
  function anchorBolts(g, mat) {
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      const x = g.center[0] + side * g.size[0] * 0.34, z = g.center[2] + end * g.size[2] * 0.34;
      screw(mat, x, g.max[1] + 0.0002, z, 0.009, 'y');
      atlasDecal(material(g, 2, 1, 'Anchor screw heads'), 10, x, g.max[1] + 0.0018, z, 0.014, 0.014, 'up');
    }
  }
  function backPanel(g, labelCell = 15) {
    const [x, y] = g.center, back = g.min[2] - 0.0006;
    outline(seam(g), x, y, back, g.size[0] * 0.83, g.size[1] * 0.85, 0.002, '-z');
    for (const side of [-1, 1]) for (const end of [-1, 1]) {
      atlasDecal(material(g, 2), 10, x + side * g.size[0] * 0.365, y + end * g.size[1] * 0.36, back - 0.0004, 0.012, 0.012, '-z');
    }
    atlasDecal(material(g, 2), labelCell, x, y - g.size[1] * 0.23, back - 0.0005, Math.min(0.14, g.size[0] * 0.45), 0.055, '-z');
    for (let i = 0; i < 3; i++) decal(seam(g), x, y + g.size[1] * 0.22 - i * 0.014, back - 0.0007, g.size[0] * 0.32, 0.003, '-z');
  }

  if (row.short.endsWith('002')) {
    const [left, leftRoof, right, rightRoof] = source.paint;
    for (const body of [left, right]) roundedPart(body, paintMat(body), 0.009, 2);
    for (const cap of [leftRoof, rightRoof]) {
      roundedPart(cap, paintMat(cap), 0.008, 2);
      capSeam(cap);
    }
    source.metal.forEach((g, i) => {
      if (i === 4 || i === 5) {
        cylinder(metalMat(g), ...g.center, g.size[0] / 2, g.size[2], { axis: 'z', seg: 12, bevel: 0.001, res: 2 });
        const face = (i === 4 ? left : right).max[2];
        cylinder(metalMat(g), g.center[0], g.center[1], (face + g.min[2]) / 2,
          g.size[0] * 0.24, g.min[2] - face + 0.004, { axis: 'z', seg: 8, res: 2 });
        atlasDecal(material(g, 2), 14, g.center[0], g.center[1], g.max[2] + 0.0004, g.size[0] * 0.74, g.size[1] * 0.74);
      } else roundedPart(g, metalMat(g), i === 0 || i === 2 ? 0.005 : 0.003, 1);
    });
    anchorBolts(source.metal[0], metalMat(source.metal[0]));
    anchorBolts(source.metal[2], metalMat(source.metal[2]));
    for (const [i, body] of [left, right].entries()) {
      const slot = source.detail[i * 3], plate = source.detail[i * 3 + 1];
      const face = body.max[2], x = body.center[0], y = body.center[1];
      roundedPart(slot, ink, 0.004, 1);
      smallBox(paintMat(body), x, slot.max[1] - 0.0006, slot.max[2], slot.size[0] + 0.012, 0.009, 0.012, 0.003);
      envelope(plate, source.detail[i * 3 + 2], face);
      outline(seam(body), x, y - 0.022, face + 0.0006, body.size[0] - 0.022, body.size[1] - 0.044, 0.0025);
      for (const offset of [-0.18, 0.18]) hinge(metalMat(source.metal[4]), body.min[0] + 0.008, y + offset, face + 0.004, 0.031);
      atlasDecal(material(body, 2), 12, x, slot.center[1] + 0.062, face + 0.001, 0.19, 0.045);
      labelHolder(i === 0 ? leftRoof : rightRoof, x, plate.min[1] - 0.034, face, 0.103, 0.028, i === 0 ? 0 : 13);
      for (const sx of [-1, 1]) {
        atlasDecal(material(i === 0 ? leftRoof : rightRoof, 2), 10, slot.center[0] + sx * (slot.size[0] / 2 - 0.011), slot.center[1], slot.max[2] + 0.0007, 0.007, 0.007);
      }
      lightWear(body, body.max[0] - 0.038, body.min[1] + 0.025, 0.019);
      backPanel(body);
    }
  } else if (row.short.endsWith('003')) {
    const body = source.paint[0], roof = source.paint[7], base = source.metal[0];
    roundedPart(body, paintMat(body), 0.011, 2);
    roundedPart(roof, paintMat(roof), 0.009, 2);
    capSeam(roof);
    roundedPart(base, metalMat(base), 0.005, 1);
    anchorBolts(base, metalMat(base));
    const doorParts = source.paint.slice(1, 7);
    for (const [i, door] of doorParts.entries()) {
      roundedPart(door, paintMat(door), 0.005, 1);
      const handle = source.detail[i];
      roundedPart(handle, ink, 0.005, 1);
      const [x, y] = door.center, face = door.max[2] + 0.0007;
      outline(seam(door), x, y, face, door.size[0] - 0.015, door.size[1] - 0.015, 0.0018);
      for (const offset of [-0.098, 0.098]) hinge(metalMat(base), door.min[0] + 0.004, y + offset, face + 0.004, 0.032);
      labelHolder(body, x - 0.065, y + 0.056, face, 0.088, 0.068, 4 + (2 - i % 3) * 2 + Math.floor(i / 3));
      cylinder(metalMat(base), handle.center[0], y - 0.062, face + 0.002, 0.008, 0.004, { axis: 'z', seg: 8, res: 2 });
      atlasDecal(material(base, 2), 14, handle.center[0], y - 0.062, face + 0.0043, 0.012, 0.012);
      for (let vent = 0; vent < 3; vent++) decal(seam(door), x - 0.022, y - 0.107 + vent * 0.011, face + 0.0004, 0.15, 0.0028, '+z');
      for (const end of [-1, 1]) atlasDecal(material(door, 2), 10, door.min[0] + 0.019, y + end * 0.105, face + 0.0004, 0.009, 0.009);
      for (const end of [-1, 1]) atlasDecal(material(body, 2), 10, handle.center[0], y + end * 0.023, handle.max[2] + 0.0005, 0.006, 0.006);
      lightWear(door, door.min[0] + 0.038, door.min[1] + 0.024, 0.022);
    }
    envelope(source.detail[6], source.detail[7], body.max[2]);
    atlasDecal(material(body, 2), 2, -0.258, 1.324, body.max[2] + 0.001, 0.25, 0.074);
    atlasDecal(material(body, 2), 15, 0.276, 1.321, body.max[2] + 0.001, 0.145, 0.067);
    backPanel(body);
    // A folded service hatch stays flush with the original ivory side.
    const side = body.max[0] + 0.0008;
    decal(seam(body), side, 0.44, body.center[2], 0.28, 0.002, '+x');
    atlasDecal(material(body, 2), 15, side, 0.33, body.center[2], 0.14, 0.075, '+x');
  } else {
    const [body, roof, hood] = source.paint, [base, post, maker] = source.metal;
    roundedPart(body, paintMat(body), 0.009, 2);
    archRoof(roof, paintMat(roof));
    roundedPart(hood, paintMat(hood), 0.004, 2);
    sourceCylinder(base, metalMat(base), { seg: 12, bevel: 0.006 });
    sourceCylinder(post, metalMat(post), { seg: 16, bevel: 0.004 });
    roundedPart(maker, metalMat(maker), 0.002, 1);
    for (const x of [-0.14, 0.14]) {
      cylinder(metalMat(maker), x, maker.center[1], (body.max[2] + maker.min[2]) / 2,
        0.004, maker.min[2] - body.max[2] + 0.003, { axis: 'z', seg: 6, res: 2 });
    }
    const slot = source.detail[0];
    roundedPart(slot, ink, 0.004, 1);
    envelope(source.detail[1], source.detail[2], body.max[2]);
    const face = body.max[2] + 0.0007;
    outline(seam(body), 0, 0.877, face, body.size[0] - 0.038, 0.534, 0.0024);
    for (const y of [0.704, 1.041]) hinge(metalMat(maker), body.min[0] + 0.012, y, face + 0.003, 0.04);
    cylinder(metalMat(maker), 0.148, 0.723, face + 0.003, 0.015, 0.006, { axis: 'z', seg: 12, res: 2 });
    atlasDecal(material(maker, 2), 14, 0.148, 0.723, face + 0.0065, 0.023, 0.023);
    atlasDecal(material(body, 2), 1, 0, 1.301, roof.max[2] + 0.0008, 0.207, 0.106);
    atlasDecal(material(body, 2), 3, -0.025, 0.727, face + 0.001, 0.213, 0.062);
    atlasDecal(material(maker, 2), 11, 0, maker.center[1], maker.max[2] + 0.0004, maker.size[0] * 0.91, maker.size[1] * 0.95);
    for (const x of [-0.135, 0.135]) for (const z of [-0.135, 0.135]) {
      const pz = base.center[2] + z;
      screw(metalMat(base), x, base.max[1] - 0.0005, pz, 0.008, 'y');
    }
    for (const x of [-0.163, 0.163]) {
      atlasDecal(material(hood, 2), 10, x, hood.max[1] + 0.0005, hood.center[2], 0.011, 0.011, 'up');
    }
    for (const x of [-0.15, 0.15]) atlasDecal(material(maker, 2), 10, x, maker.center[1], maker.max[2] + 0.0007, 0.009, 0.009);
    lightWear(body, 0.176, 0.683, 0.024);
    backPanel(body);
  }

  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds the bundle budget`);
  return { materials, textures: await mailboxTextures(), bake: { strength: 0.12 } };
}
