// Space-station teaching models. Every original component is measured independently;
// the original five solar rails and turquoise crossbar on each wing are kept verbatim.
import { roundedBox, box, decal } from '../../kit.mjs';
import { readOriginal, barrel, sticker, disk, screw, shellSeam, hullPatch, ellipsoid, finishSize } from './_bundle-prp310-geometry.mjs';
import { textures } from './_bundle-prp310-textures.mjs';

const soft = { seg: 1, res: 2, uv: 0.3 };
const tiny = { seg: 1, res: 2, uv: 0.12 };

export default async function make(row) {
  const original = readOriginal(row.short), pieces = original.pieces, materials = [];
  const material = (name, piece, texture = 0, shade = 1) => {
    const metal = piece.metallic > 0.3 ? 1 - piece.metallic : 1;
    const color = piece.color.map((v, k) => k < 3 ? v * metal * shade : v);
    materials.push({ name, color, ...(texture === null ? {} : { texture }) });
    return materials.length - 1;
  };
  const base = pieces.find(p => p.source === 0 && p.min[1] === 0);
  const hull = pieces.find(p => p.source === 0 && p.size[0] > 0.6 && p.size[1] > 0.2);
  const wings = pieces.filter(p => p.source === 0 && p.size[1] < 0.04 && p.size[0] < 0.4);
  const ports = pieces.filter(p => p.source === 0 && p !== base && p !== hull && !wings.includes(p));
  const post = pieces.find(p => p.source === 1 && p.size[1] > 0.5);
  const rims = pieces.filter(p => p.source === 1 && p.size[0] < 0.04 && p.size[1] > 0.2);
  const booms = pieces.filter(p => p.source === 1 && p.size[0] > 0.2 && p.size[1] < 0.03);
  const rails = pieces.filter(p => p.source === 1 && p.size[1] < 0.01);
  const crossbars = pieces.filter(p => p.source === 2 && p.size[1] < 0.01);
  const equipment = pieces.filter(p => p.source === 2 && p.size[1] > 0.1 && p.size[2] < 0.14);
  const dome = pieces.find(p => p.source === 2 && p.size[1] > 0.15 && p.size[2] > 0.15);
  const BASE = material('Original base colour', base);
  const HULL = material('Original ivory hull', hull);
  const METAL = material('Original grey metal · nonmetal compensation', post, 1);
  const SCREW = material('Grey screw print', post, 2);
  const HULL_SEAM = material('Ivory panel seams', hull, null, 0.78);
  const HULL_PRINT = material('Ivory service stencil', hull, 2);
  const LABEL = materials.length;
  materials.push({ name: 'Shared Korean museum labels', texture: 2 });

  // Preserve the slab's thickness, colour, footprint and the third variant's +z offset.
  roundedBox(BASE, ...base.center, ...base.size, 0.009, { ...soft, seg: 2 });
  const baseFront = base.max[2];
  roundedBox(HULL, 0, base.max[1] + 0.001, baseFront - 0.106, 0.49, 0.003, 0.122, 0.0012, soft);
  sticker(LABEL, [0, base.max[1] + 0.0027, baseFront - 0.106], 0.48, 0.12, 'up', [0, 0, 512, 128]);
  sticker(LABEL, [base.max[0] - 0.068, base.max[1] + 0.00025, baseFront - 0.070], 0.048, 0.048, 'up', [(Number(row.short.slice(-3)) - 1) * 64, 384, 64, 64]);
  for (const x of [base.min[0] + 0.035, base.max[0] - 0.035]) for (const z of [base.min[2] + 0.035, base.max[2] - 0.035]) {
    screw(METAL, SCREW, [x, base.max[1] + 0.0004, z], 'up', 0.005);
  }
  // A hairline mould seam stays in the base's own paint colour.
  const BASE_SEAM = material('Base mould seam', base, null, 0.82);
  for (const sign of [-1, 1]) {
    decal(BASE_SEAM, 0, 0.025, base.center[2] + sign * (base.size[2] / 2 + 0.00008), base.size[0] - 0.027, 0.0013, sign > 0 ? '+z' : '-z');
    decal(BASE_SEAM, sign * (base.size[0] / 2 - 0.061), base.max[1] + 0.00016, base.min[2] + 0.022, 0.014, 0.001, 'up');
    decal(BASE_SEAM, sign * (base.size[0] / 2 - 0.054), base.max[1] + 0.00016, base.min[2] + 0.026, 0.007, 0.0008, 'up');
  }

  const z0 = post.center[2], y0 = hull.center[1];
  // Read both radii and the shoulder height from the source post, not from a sibling.
  const levels = [...new Set(post.points.filter((_, i) => i % 3 === 1).map(v => Number(v.toFixed(6))))].sort((a, b) => a - b);
  for (let j = 0; j < levels.length - 1; j++) {
    const low = levels[j], high = levels[j + 1];
    const ringRadii = [];
    for (let i = 0; i < post.points.length; i += 3) if (Math.abs(post.points[i + 1] - high) < 0.00001) {
      const radius = Math.hypot(post.points[i], post.points[i + 2] - z0);
      if (radius > 0.001) ringRadii.push(radius);
    }
    const radius = j === 0 ? Math.max(...ringRadii) : Math.min(...ringRadii);
    barrel(METAL, [0, (low + high) / 2, z0], [radius * 2, high - low, radius * 2], 'y', 0.001, 16);
  }
  barrel(METAL, [0, base.max[1] + 0.003, z0], [0.133, 0.006, 0.133], 'y', 0.001, 16);
  for (const sign of [-1, 1]) screw(METAL, SCREW, [sign * 0.049, base.max[1] + 0.0065, z0], 'up', 0.004);
  barrel(METAL, [0, levels[1] - 0.004, z0], [post.size[0], 0.008, post.size[2]], 'y', 0.0006, 16);

  barrel(HULL, hull.center, hull.size, 'x', 0.0035, 32);
  for (const rim of rims) {
    barrel(METAL, rim.center, rim.size, 'x', 0.0024, 32);
    if (Math.abs(rim.center[0]) > 0.1) {
      const sign = Math.sign(rim.center[0]), face = sign > 0 ? '+x' : '-x';
      const x = rim.center[0] + sign * (rim.size[0] / 2 + 0.00015);
      disk(SCREW, [x, y0, z0], 0.271, 0.267, face, [192, 128, 192, 192], 32);
      for (let j = 0; j < 6; j++) {
        const angle = j / 6 * Math.PI * 2;
        screw(METAL, SCREW, [x + sign * 0.0003, y0 + Math.sin(angle) * 0.119, z0 + Math.cos(angle) * 0.121], face, 0.0041);
      }
    }
  }
  for (const offset of [-0.267, 0.267]) shellSeam(HULL_SEAM, hull.center, hull.size, 'x', offset);
  for (const theta of [-Math.PI / 3, Math.PI / 3]) for (const sign of [-1, 1]) {
    hullPatch(HULL_SEAM, hull.center, hull.size, sign * 0.157, theta, 0.264, 0.001, null, 1);
  }
  // Small service panel and the identification stencil sit against the hull, not in mid-air.
  for (const sign of [-1, 1]) {
    const x = sign > 0 && equipment.length ? -0.25 : 0.18;
    const y = sign > 0 && equipment.length ? y0 + 0.052 : y0 + 0.012;
    const theta = sign * Math.acos((y - y0) / (hull.size[1] / 2));
    hullPatch(HULL_PRINT, hull.center, hull.size, x, theta, equipment.length ? 0.115 : 0.135, 0.029, [192, 384, 160, 64]);
  }
  hullPatch(HULL_PRINT, hull.center, hull.size, -0.17, 0, 0.09, 0.079, [384, 192, 128, 128]);

  for (const port of ports) {
    const PORT = material('Original ivory docking tube', port);
    const PORT_PRINT = material('Ivory docking hatch engraving', port, 2);
    const PORT_SEAM = material('Docking tube joint seam', port, null, 0.8);
    const hatchInset = 0.006;
    barrel(PORT, port.center, port.size, 'z', 0.0028, 24, hatchInset);
    // Variant 003 has two separate tubes: bridge only the small original connection
    // gaps, keeping both original tubes and their original measured sizes separate.
    if (ports.length === 2) {
      const sign = Math.sign(port.center[2] - z0);
      const inside = sign > 0 ? port.min[2] : port.max[2], hullEnd = z0 + sign * hull.size[2] / 2;
      barrel(PORT, [port.center[0], y0, (inside + hullEnd) / 2], [0.117, 0.114, Math.abs(inside - hullEnd) + 0.014], 'z', 0.0015, 16);
    }
    const ends = ports.length === 1 && port.size[2] > 0.5 ? [-1, 1] : [Math.sign(port.center[2] - z0)];
    for (const sign of ends) {
      const end = port.center[2] + sign * (port.size[2] / 2 - hatchInset), face = sign > 0 ? '+z' : '-z';
      shellSeam(PORT_SEAM, port.center, port.size, 'z', sign * (port.size[2] / 2 - 0.018));
      disk(PORT_PRINT, [port.center[0], y0, end + sign * 0.00012], port.size[0] * 0.77, port.size[1] * 0.77, face, [0, 128, 192, 192], 24);
      // A compact grey latch leaves the original ivory hatch face visible.
      const hy = y0 + 0.014, hz = end + sign * 0.004;
      for (const sx of [-1, 1]) box(METAL, port.center[0] + sx * 0.022, hy, end + sign * 0.0018, 0.005, 0.006, 0.005);
      barrel(METAL, [port.center[0], hy, hz], [0.049, 0.006, 0.006], 'x', 0.0006, 8);
    }
  }

  for (const wing of wings) {
    const WING = material('Original navy solar wing', wing);
    const EDGE = material('Navy solar frame seam', wing, null, 0.72);
    roundedBox(WING, ...wing.center, ...wing.size, 0.0028, soft);
    const y = wing.max[1] + 0.0002;
    for (const sign of [-1, 1]) {
      decal(EDGE, wing.center[0], y, wing.center[2] + sign * (wing.size[2] / 2 - 0.009), wing.size[0] - 0.017, 0.0013, 'up');
      for (const end of [-1, 1]) screw(METAL, SCREW, [wing.center[0] + sign * (wing.size[0] / 2 - 0.010), y + 0.0003, wing.center[2] + end * (wing.size[2] / 2 - 0.010)], 'up', 0.0032);
    }
  }
  // Preserve every lesson line's original position, width, length, height and colour.
  for (const rail of rails) box(METAL, ...rail.center, ...rail.size);
  for (const crossbar of crossbars) {
    const TEAL = material('Original turquoise solar crossbar', crossbar);
    roundedBox(TEAL, ...crossbar.center, ...crossbar.size, 0.0008, tiny);
  }
  for (const boom of booms) {
    const BRASS = material('Original brass solar arm', boom, 1);
    roundedBox(BRASS, ...boom.center, ...boom.size, 0.0018, tiny);
    const sign = Math.sign(boom.center[0]);
    barrel(BRASS, [sign * 0.382, y0, boom.center[2]], [0.025, 0.032, 0.032], 'x', 0.0015, 12);
    screw(METAL, SCREW, [sign * 0.382, y0 + 0.0163, boom.center[2]], 'up', 0.004);
  }

  for (const unit of equipment) {
    const UNIT = material(unit.size[0] > 0.2 ? 'Original blue experiment box' : 'Original green life-support box', unit);
    const VENT = material('Equipment vent engraving', unit, null, 0.48);
    roundedBox(UNIT, ...unit.center, ...unit.size, 0.004, soft);
    const wide = unit.size[0] > 0.2, z = unit.max[2] + 0.0002;
    sticker(LABEL, [unit.center[0], unit.max[1] - 0.028, z], wide ? 0.16 : 0.096, 0.031, '+z', [wide ? 0 : 256, 320, 256, 64]);
    for (let i = 0; i < 4; i++) decal(VENT, unit.center[0] + (i - 1.5) * (wide ? 0.043 : 0.023), unit.min[1] + 0.031, z, wide ? 0.027 : 0.014, 0.004, '+z');
    for (const sign of [-1, 1]) screw(METAL, SCREW, [unit.center[0] + sign * (unit.size[0] / 2 - 0.012), unit.min[1] + 0.014, z + 0.0002], '+z', 0.0032);
  }
  if (dome) {
    const DOME = material('Original turquoise observation dome', dome);
    const DOME_SEAM = material('Turquoise dome mould seam', dome, null, 0.86);
    ellipsoid(DOME, dome.center, dome.size);
    const dy = 0.023, scale = Math.sqrt(1 - (dy / (dome.size[1] / 2)) ** 2);
    shellSeam(DOME_SEAM, [dome.center[0], dome.center[1] + dy, dome.center[2]], [dome.size[0] * scale, 0.001, dome.size[2] * scale], 'y', 0, 0.001);
  }

  finishSize(row);
  const images = await textures();
  if (images.length > 6) throw Error('Texture budget exceeded');
  return { materials, textures: images, bake: { strength: 0.025 } };
}
