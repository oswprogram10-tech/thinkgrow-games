import { roundedBox, box, cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { SOURCE, sharedTextures } from './_bundle-prp134-textures.mjs';

const LOOKS = {
  '001': { columns: 2, levels: 4, grip: 0.150, title: 0, exhibits: [0, 2, 1, 3, 6, 9, 5, 7] },
  '002': { columns: 3, levels: 5, grip: 0.150, title: 1, exhibits: [0, 1, 2, 15, 6, 11, 8, 10, 12, 3, 9, 14, 5, 7, 13] },
  '003': { columns: 4, levels: 6, grip: 0.120, title: 2, exhibits: [0, 1, 2, 3, 15, 6, 11, 14, 8, 7, 12, 9, 10, 5, 4, 13, 1, 6, 2, 14, 5, 10, 4, 9] },
};
const M = { wood: 0, ivory: 1, frame: 2, rubber: 3, steel: 4, exhibits: 5, labels: 6, seam: 7, brass: 8 };
const factor = (c) => [...c.map((v) => v / 255), 1];

// A seg=1 rounded kit box has duplicated vertices along its six face borders.
// Welding equal positions/normals keeps the bevels and their baked shade while
// reducing each small fitting from 96 to 56 points. Grain stays on broad faces.
function soft(mat, x, y, z, w, h, d, r, res = 9) {
  const part = roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res, uv: mat === M.wood ? 0.65 : 0.3 });
  const positions = [], normals = [], uvs = [], remap = [], unique = new Map();
  for (let i = 0; i < part.positions.length / 3; i++) {
    const pos = part.positions.slice(i * 3, i * 3 + 3), normal = part.normals.slice(i * 3, i * 3 + 3);
    const key = [...pos, ...normal].map((v) => v.toFixed(8)).join(',');
    if (!unique.has(key)) {
      unique.set(key, positions.length / 3);
      positions.push(...pos); normals.push(...normal); uvs.push(...part.uvs.slice(i * 2, i * 2 + 2));
    }
    remap.push(unique.get(key));
  }
  part.positions = positions; part.normals = normals; part.uvs = uvs;
  part.indices = part.indices.map((i) => remap[i]);
  return part;
}

function atlas(mat, tile, x, y, z, w, h, facing = '+z') {
  const part = decal(mat, x, y, z, w, h, facing);
  const rows = mat === M.exhibits ? 4 : 8, col = tile % 4, row = Math.floor(tile / 4);
  const u0 = (col + 0.008) / 4, u1 = (col + 0.992) / 4;
  const v0 = (row + 0.008) / rows, v1 = (row + 0.992) / rows;
  part.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return part;
}

function screw(x, y, z, facing = '+z', ivory = false) {
  atlas(M.labels, ivory ? 29 : 28, x, y, z, 0.009, 0.009, facing);
}

export default async function make(row) {
  const key = row.short.match(/cabinet-(\d{3})-/)?.[1], look = LOOKS[key];
  if (!look) throw Error(`Unknown specimen cabinet: ${row.short}`);
  const source = SOURCE[key], { w: W, d: D, h: H } = row;
  const { columns, levels } = look;
  const sx = W / 1.15, sz = D / 0.568, step = W / columns;
  const side = 0.045 * sx, shelf = 0.045, pitch = (H - shelf) / levels;
  const rear = -D / 2, bodyFront = 0.216 * sz, bodyDepth = bodyFront - rear, bodyZ = (bodyFront + rear) / 2;
  const frameZ = 0.228 * sz, frameDepth = 0.035 * sz, frameFront = frameZ + frameDepth / 2;
  const paneZ = 0.2325 * sz, gap = 0.025 * sx, rail = 0.035 * sx;

  // Original warm wood side walls, rear panel and vertical dividers. Only the
  // horizontal shelves/caps are ivory; the wood never changes to ivory.
  for (const sign of [-1, 1]) soft(M.wood, sign * (W - side) / 2, H / 2, bodyZ, side, H, bodyDepth, 0.006, 0.62);
  soft(M.wood, 0, H / 2, rear + 0.0225 * sz, W - side, H - 0.012, 0.045 * sz, 0.004, 0.65);
  for (let c = 1; c < columns; c++) soft(M.wood, -W / 2 + c * step, H / 2, bodyZ, side, H - 0.01, bodyDepth, 0.004, 0.7);
  for (let r = 0; r <= levels; r++) {
    const y = r * pitch + shelf / 2;
    soft(M.ivory, 0, y, bodyZ, W, shelf, bodyDepth, 0.006, 0.75);
  }

  for (let c = 0; c < columns; c++) {
    const left = -W / 2 + c * step, center = left + step / 2;
    const leafW = step - gap, lx = center - leafW / 2, rx = center + leafW / 2;
    // Four continuous blue-grey members per original full-height glazed door.
    for (const x of [lx + rail / 2, rx - rail / 2]) soft(M.frame, x, H / 2, frameZ, rail, H - 0.025, frameDepth, 0.004);
    for (const y of [0.0305, H - 0.0305]) soft(M.frame, center, y, frameZ, leafW - 2 * rail, 0.035, frameDepth, 0.004);

    // Opaque, depth-painted exhibit glazing avoids alpha in the room loader.
    // Cards, shelf floors and glass glints are baked into the shared atlas;
    // actual horizontal shelves remain at every original catalog shelf level.
    const paneW = leafW - 2 * rail - 0.002;
    for (let r = 0; r < levels; r++) {
      const bottom = r * pitch + shelf + 0.002, top = (r + 1) * pitch - 0.002;
      const n = (levels - 1 - r) * columns + c;
      const tile = look.exhibits[n % look.exhibits.length];
      atlas(M.exhibits, tile, center, (bottom + top) / 2, paneZ, paneW, top - bottom);
      atlas(M.labels, 4 + ((levels - 1 - r + c) % 8), center, r * pitch + shelf / 2, bodyFront + 0.001, Math.min(paneW * 0.72, 0.145), 0.023);
    }

    // The original handles are all on the right of their respective doors.
    const handleX = center + step * 0.26, handleY = H / 2, gripZ = D / 2 - 0.006;
    for (const sign of [-1, 1]) {
      const y = handleY + sign * (look.grip / 2 - 0.012);
      soft(M.frame, handleX, y, (frameFront + gripZ) / 2, 0.014, 0.019, gripZ - frameFront + 0.005, 0.003);
      screw(handleX, y, frameFront + 0.002);
    }
    soft(M.frame, handleX, handleY, gripZ, 0.012, look.grip, 0.012, 0.005);
    cylinder(M.brass, handleX, handleY - look.grip / 2 - 0.025, frameFront + 0.0015, 0.009, 0.002, { axis: 'z', seg: 10, res: 9 });
    box(M.rubber, handleX, handleY - look.grip / 2 - 0.026, frameFront + 0.0028, 0.002, 0.007, 0.0008);

    // Hinge leaves, pivot barrels, fixing screws and individual door numbers.
    for (const y of [0.19, H - 0.19]) {
      soft(M.frame, lx + 0.006, y, frameFront + 0.0015, 0.022, 0.043, 0.005, 0.002);
      cylinder(M.steel, lx + 0.002, y, frameFront + 0.003, 0.0038, 0.045, { seg: 8, res: 9 });
      for (const sy of [-1, 1]) screw(lx + 0.012, y + sy * 0.013, frameFront + 0.0045);
    }
    atlas(M.labels, 20 + c, center, H - 0.0305, frameFront + 0.001, Math.min(0.145, leafW * 0.48), 0.034);
    atlas(M.labels, c === 0 ? look.title : 16, center, 0.0305, frameFront + 0.001, Math.min(0.235, leafW * 0.86), 0.034);
  }

  // Quiet construction detail on the back: inset joins, screws and a small
  // Korean care card. All stay inside the original width/depth/height bounds.
  for (let c = 1; c < columns; c++) box(M.seam, -W / 2 + c * step, H / 2, rear + 0.00005, 0.0011, H - 0.07, 0.0001);
  for (const x of [-W / 2 + 0.065, W / 2 - 0.065]) for (const y of [0.085, H - 0.085]) {
    // Back-face screw heads sit flush with the rear plane, inside the exact bounds.
    cylinder(M.steel, x, y, rear + 0.001, 0.0045, 0.002, { axis: 'z', seg: 8, res: 9 });
  }
  atlas(M.labels, 18, 0, 0.20, rear, 0.19, 0.047, '-z');
  for (const x of [-W / 2 + 0.07, W / 2 - 0.07]) for (const z of [rear + 0.07, bodyFront - 0.07]) {
    soft(M.rubber, x, 0.004, z, 0.045, 0.008, 0.04, 0.003);
  }

  const points = allParts().reduce((n, part) => n + part.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} points exceeds 6000`);
  return {
    materials: [
      { name: 'Original warm wood · sides back dividers', color: factor(source.wood), texture: 0 },
      { name: 'Original ivory · shelves and caps', color: factor(source.ivory), texture: 1 },
      { name: 'Original blue-grey · door frames and handles', color: factor(source.frame), texture: 2 },
      { name: 'Rubber feet and key slot', color: factor(PALETTE.charcoal) },
      { name: 'Hinge pins', color: factor(PALETTE.steel) },
      { name: 'Opaque specimen glazing · mounted natural specimens', texture: 3 },
      { name: 'Korean collection labels and screw heads', texture: 4 },
      { name: 'Rear timber panel joins', color: factor(source.wood.map((v) => v * 0.80)) },
      { name: 'Small door lock', color: factor(PALETTE.brass) },
    ],
    textures: await sharedTextures(source),
    bake: { strength: 0.38, far: 0.22 },
  };
}
