// Shared refinements for the six related rail vehicles in bundle prp154.
// Body paints are read from each source model's own linear vertex colour and converted to sRGB for the textures.
import { roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { paintTexture, metalTexture, glassTexture, labelTexture } from '../../style.mjs';

const SOURCE_BODY = {
  'v96-diesel-locomotive-001-v1': [115, 152, 164],
  'v96-diesel-locomotive-003-v1': [175, 128, 147],
  'v96-diesel-locomotive-002-v1': [139, 157, 101],
  'v96-monorail-car-001-v1': [115, 152, 164],
  'v96-monorail-car-003-v1': [175, 128, 147],
  'v96-monorail-car-002-v1': [139, 157, 101],
};

const toSrgb = (byte) => {
  const c = byte / 255;
  return Math.round((c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055) * 255);
};

const BODY = 0, ROOF = 1, METAL = 2, UNDER = 3, GLASS = 4, LABEL = 5;
const soft = (m, x, y, z, w, h, d, r = 0.012, res = 0.4, seg = 2) => {
  // Keep small fittings lightweight; reserve rounded subdivision for the large silhouette pieces.
  if (Math.min(w, h, d) <= 0.24) return box(m, x, y, z, w, h, d, { uv: 0.6 });
  return roundedBox(m, x, y, z, w, h, d, r, { seg: Math.min(seg, 2), res: Math.max(res, 1.8), uv: 0.6 });
};
const trim = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { uv: 0.4 });

async function materialsFor(row, family) {
  const raw = SOURCE_BODY[row.short];
  if (!raw) throw new Error(`No source paint registered for ${row.short}`);
  const body = raw.map(toSrgb);
  // Source ivory, steel and blue-grey values are likewise converted from their GLB linear vertex colours.
  const ivory = [218, 206, 175].map(toSrgb);
  const steel = [85, 104, 112].map(toSrgb);
  const under = [32, 42, 50].map(toSrgb);
  const textures = [
    await paintTexture(body, { seed: 154, size: 128, chips: 1 }),
    await paintTexture(ivory, { seed: 164, size: 128, chips: 1 }),
    await metalTexture(steel, { seed: 174, size: 128 }),
    await paintTexture(under, { seed: 184, size: 128, chips: 1 }),
    await glassTexture({ tint: [197, 228, 236], curtain: steel, seed: 194, size: 128 }),
    await labelTexture([
      { text: family === 'diesel' ? '디젤 기관차' : '모노레일', size: 38 },
      { text: row.short.endsWith('003-v1') ? '03호차' : row.short.endsWith('002-v1') ? '02호차' : '01호차', size: 34, color: '#526d7b' },
    ], { width: 320, height: 140, paper: '#f4ecd9', border: '#a7c0c4', out: [256, 112] }),
  ];
  const materials = [
    { name: 'Original body enamel', texture: 0 },
    { name: 'Original ivory panels', texture: 1 },
    { name: 'Soft steel', texture: 2 },
    { name: 'Blue-grey underframe', texture: 3 },
    { name: 'Opaque pale blue glass', texture: 4 },
    { name: 'Korean service label', texture: 5 },
  ];
  return { materials, textures };
}

function wheelSet(w, d) {
  // Two four-wheel bogies, with the same blue-grey running gear as the source.
  const axles = [-0.33 * d, -0.26 * d, 0.26 * d, 0.33 * d];
  for (const z of axles) {
    soft(UNDER, 0, 0.31, z, w * 0.70, 0.16, 0.44, 0.04, 0.5, 2);
    for (const side of [-1, 1]) {
      const x = side * w * 0.36;
      soft(UNDER, x, 0.38, z, 0.16, 0.22, 0.40, 0.035, 0.5, 2);
      // Small suspension spring and its upper seat.
      soft(METAL, side * w * 0.37, 0.48, z, 0.09, 0.055, 0.20, 0.018, 0.3, 1);
      for (const dz of [-0.10, 0.10]) {
        const cx = side * w * 0.36;
        cylinder(UNDER, cx, 0.18, z + dz, 0.18, 0.14, { axis: 'x', seg: 8, bevel: 0.012, res: 0.4 });
        cylinder(METAL, side * (w * 0.36 + 0.078), 0.18, z + dz, 0.125, 0.022, { axis: 'x', seg: 8, bevel: 0.005, res: 0.4 });
        cylinder(METAL, side * (w * 0.36 + 0.095), 0.18, z + dz, 0.058, 0.018, { axis: 'x', seg: 8, bevel: 0.004, res: 0.4 });
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + Math.PI / 4;
          decal(UNDER, side * (w * 0.36 + 0.110), 0.18 + Math.cos(a) * 0.040, z + dz + Math.sin(a) * 0.040,
            0.012, 0.012, side > 0 ? '+x' : '-x');
        }
      }
    }
  }
}

function buildLocoRailings(W, D) {
  const bar = 0.022, x = W / 2 - bar / 2;
  const ends = [D / 2 - 0.29, -D / 2 + 0.25];
  for (const end of ends) {
    const dir = Math.sign(end);
    const z0 = end - dir * 0.19;
    for (const side of [-1, 1]) {
      const sx = side * x;
      trim(METAL, sx, 0.62, z0, bar, 0.30, 0.035);
      trim(METAL, sx, 0.62, end, bar, 0.30, 0.035);
      trim(METAL, sx, 0.77, (z0 + end) / 2, bar, 0.024, Math.abs(end - z0) + 0.02);
      trim(METAL, sx, 0.62, (z0 + end) / 2, bar, 0.020, Math.abs(end - z0));
    }
    for (const side of [-1, 1]) {
      trim(METAL, side * x / 2, 0.77, end, x, 0.024, bar);
      trim(METAL, side * x / 2, 0.62, end, x, 0.020, bar);
    }
  }
}

function addLocoCabWindows(W, D, H, cabCenter, cabDepth) {
  const sideX = W * 0.82 / 2;
  const faceY = 1.43;
  const paneH = 0.40;
  // Side cab lights, the forward windscreen above the long hood, and a small rear pane.
  for (const side of [-1, 1]) {
    const x = side * (sideX + 0.008);
    soft(UNDER, x, faceY, cabCenter, 0.025, paneH + 0.055, 0.47, 0.035, 0.3, 2);
    soft(GLASS, side * (sideX + 0.024), faceY, cabCenter, 0.013, paneH, 0.41, 0.025, 0.3, 2);
  }
  const frontZ = cabCenter + cabDepth / 2;
  soft(UNDER, 0, faceY, frontZ + 0.008, 0.78, paneH + 0.055, 0.025, 0.035, 0.3, 2);
  soft(GLASS, 0, faceY, frontZ + 0.024, 0.70, paneH, 0.013, 0.025, 0.3, 2);
  const rearZ = cabCenter - cabDepth / 2;
  soft(UNDER, 0, faceY, rearZ - 0.008, 0.58, paneH + 0.055, 0.025, 0.035, 0.3, 2);
  soft(GLASS, 0, faceY, rearZ - 0.024, 0.50, paneH, 0.013, 0.025, 0.3, 2);
  // Two short wipers on the front glass, kept below the cab roof line.
  trim(METAL, -0.16, faceY - 0.16, frontZ + 0.033, 0.24, 0.012, 0.012);
  trim(METAL, 0.16, faceY - 0.16, frontZ + 0.033, 0.24, 0.012, 0.012);
  // Compact side mirrors on short steel arms, a practical cab detail at this scale.
  for (const side of [-1, 1]) {
    soft(METAL, side * (sideX + 0.045), 1.61, frontZ - 0.04, 0.09, 0.12, 0.045, 0.012, 0.25, 1);
    soft(UNDER, side * (sideX + 0.092), 1.63, frontZ - 0.04, 0.012, 0.10, 0.034, 0.006, 0.25, 1);
    soft(GLASS, side * (sideX + 0.100), 1.63, frontZ - 0.04, 0.008, 0.075, 0.026, 0.005, 0.25, 1);
  }
}

export async function makeDiesel(row) {
  const { w: W, d: D, h: H } = row;
  const { materials, textures } = await materialsFor(row, 'diesel');
  const variant = row.short.endsWith('003-v1') ? 3 : row.short.endsWith('002-v1') ? 2 : 1;
  const hoodW = W * 0.86, cabW = W * 0.82;
  const hoodD = D * 0.69, hoodZ = D * 0.12;
  const cabD = D * 0.255, cabZ = -D * 0.34;

  // Long engine hood, raised cab at the -z end, low deck and full-length underframe.
  soft(UNDER, 0, 0.38, 0, W * 0.83, 0.28, D - 0.22, 0.055, 0.45, 2);
  for (const side of [-1, 1]) soft(UNDER, side * W * 0.39, 0.45, 0, 0.105, 0.14, D - 0.36, 0.025, 0.45, 1);
  wheelSet(W, D);
  soft(METAL, 0, 0.49, D * 0.12, W * 0.84, 0.09, D * 0.58, 0.025, 0.45, 2);
  soft(BODY, 0, 0.54 + 0.92 / 2, hoodZ, hoodW, 0.92, hoodD, 0.055, 0.45, 2);
  soft(BODY, 0, (0.54 + H) / 2, cabZ, cabW, H - 0.54, cabD, 0.06, 0.35, 3);
  soft(BODY, 0, H - 0.035, cabZ, cabW, 0.07, cabD, 0.025, 0.35, 2);

  // Cooling louvers on both long sides: dark recesses, three raised slats, and corner fasteners.
  const sideX = hoodW / 2 + 0.008;
  const ventZ = variant === 3 ? [1.58, 1.02, 0.46, -0.10, -0.62] : [1.42, 0.82, 0.22, -0.38];
  for (const side of [-1, 1]) for (const z of ventZ) {
    soft(UNDER, side * sideX, 1.00, z, 0.020, 0.48, 0.15, 0.018, 0.3, 2);
    for (const dy of [-0.12, 0, 0.12]) decal(METAL, side * (sideX + 0.014), 1.00 + dy, z, 0.12, 0.018, side > 0 ? '+x' : '-x');
    for (const dz of [-0.055, 0.055]) decal(METAL, side * (sideX + 0.020), 1.19, z + dz, 0.018, 0.018, side > 0 ? '+x' : '-x');
  }
  // Access-panel seams and small latch pairs on the engine compartment.
  for (const side of [-1, 1]) {
    for (const z of [0.98, 0.42, -0.18]) {
      decal(METAL, side * (hoodW / 2 + 0.014), 0.69, z, 0.34, 0.025, side > 0 ? '+x' : '-x');
      for (const dz of [-0.12, 0.12]) decal(METAL, side * (hoodW / 2 + 0.023), 0.70, z + dz, 0.018, 0.018, side > 0 ? '+x' : '-x');
    }
    // Service plaque on each side.
    decal(LABEL, side * (hoodW / 2 + 0.014), 0.83, 1.78, 0.38, 0.15, side > 0 ? '+x' : '-x');
  }
  addLocoCabWindows(W, D, H, cabZ, cabD);

  // Low exhaust covers on the hood and a louvered roof inspection strip.
  for (const z of [0.30, 0.72]) {
    soft(UNDER, 0, 1.475, z, 0.24, 0.055, 0.34, 0.018, 0.25, 2);
    for (let i = -1; i <= 1; i++) decal(METAL, i * 0.065, 1.509, z, 0.018, 0.26, 'up');
  }

  // End decks, buffing blocks, centered couplers, marker lamps, grab handles and steps.
  for (const end of [-1, 1]) {
    const z = end * (D / 2 - 0.21);
    soft(METAL, 0, 0.50, z, W * 0.82, 0.08, 0.38, 0.025, 0.4, 2);
    const faceZ = end * (D / 2 - 0.10);
    soft(UNDER, 0, 0.38, faceZ, W * 0.70, 0.12, 0.10, 0.025, 0.3, 2);
    cylinder(UNDER, 0, 0.31, end * (D / 2 - 0.10), 0.075, 0.20, { axis: 'z', seg: 10, bevel: 0.01, res: 0.3 });
    for (const side of [-1, 1]) {
      cylinder(ROOF, side * W * 0.22, 0.67, end * (D / 2 - 0.21), 0.050, 0.025, { axis: 'z', seg: 8, bevel: 0.004, res: 0.3 });
      trim(METAL, side * (W * 0.31), 0.58, end * (D / 2 - 0.34), 0.035, 0.14, 0.035);
      trim(METAL, side * (W * 0.31), 0.48, end * (D / 2 - 0.34), 0.10, 0.025, 0.035);
    }
    if (end > 0) decal(LABEL, 0, 0.73, D / 2 - 0.012, 0.36, 0.12, '+z');
  }
  buildLocoRailings(W, D);

  // Fine running-gear seams, brake reservoirs, hoses and a few service fasteners.
  for (const z of [-D * 0.30, D * 0.30]) {
    soft(UNDER, 0, 0.30, z, W * 0.48, 0.20, 0.28, 0.04, 0.35, 2);
    for (const side of [-1, 1]) {
      cylinder(METAL, side * W * 0.27, 0.32, z, 0.045, 0.10, { axis: 'x', seg: 10, bevel: 0.008, res: 0.4 });
      trim(METAL, side * W * 0.42, 0.30, z, 0.08, 0.012, 0.24);
    }
  }

  return { materials, textures };
}

function windowPanel(side, x, y, z, width, height) {
  // width is along z for side windows; side sets the face normal.
  soft(UNDER, x, y, z, 0.018, height + 0.07, width + 0.07, 0.035, 0.3, 2);
  soft(GLASS, x + side * 0.012, y, z, 0.008, height, width, 0.025, 0.3, 2);
}

function doorPanel(side, x, y, z) {
  soft(UNDER, x, y, z, 0.024, 0.98, 0.56, 0.04, 0.3, 2);
  soft(METAL, x + side * 0.012, y - 0.24, z, 0.008, 0.018, 0.47, 0.005, 0.25, 1);
  // Door vision pane, grab rail, sill, and an inset horizontal seam.
  soft(GLASS, x + side * 0.016, y + 0.22, z, 0.008, 0.25, 0.39, 0.022, 0.3, 2);
  trim(METAL, x + side * 0.018, y - 0.03, z + 0.18, 0.008, 0.31, 0.018);
  trim(METAL, x + side * 0.018, y - 0.45, z, 0.008, 0.026, 0.50);
  for (const dz of [-0.21, 0.21]) cylinder(METAL, x + side * 0.021, y + 0.01, z + dz, 0.010, 0.006, { axis: 'x', seg: 6, res: 1 });
}

export async function makeMonorail(row) {
  const { w: W, d: D, h: H } = row;
  const { materials, textures } = await materialsFor(row, 'monorail');
  const variant = row.short.endsWith('003-v1') ? 3 : row.short.endsWith('002-v1') ? 2 : 1;
  const bodyW = W * 0.96, bodyD = D - 0.40;
  const bodyBottom = 0.52, bodyTop = H - 0.205;
  const bodyH = bodyTop - bodyBottom, bodyY = (bodyTop + bodyBottom) / 2;

  // Flush undercarriage, two tucked guide bogies, coloured passenger shell and ivory roof cap.
  soft(UNDER, 0, 0.11, 0, W * 0.76, 0.22, D - 0.16, 0.045, 0.45, 2);
  for (const z of [-D * 0.31, D * 0.31]) {
    soft(UNDER, 0, 0.29, z, W * 0.79, 0.22, 0.48, 0.04, 0.4, 2);
    for (const side of [-1, 1]) {
      cylinder(UNDER, side * W * 0.31, 0.10, z, 0.10, 0.12, { axis: 'x', seg: 10, bevel: 0.012, res: 0.3 });
      cylinder(METAL, side * (W * 0.31 + 0.065), 0.10, z, 0.054, 0.014, { axis: 'x', seg: 10, bevel: 0.004, res: 0.3 });
    }
  }
  for (const side of [-1, 1]) soft(METAL, side * W * 0.37, 0.39, 0, 0.09, 0.10, D - 0.36, 0.023, 0.4, 1);
  soft(BODY, 0, bodyY, 0, bodyW, bodyH, bodyD, 0.055, 0.42, 2);
  soft(ROOF, 0, bodyTop + 0.035, 0, W, 0.07, D - 0.28, 0.04, 0.4, 2);
  // Roof edge band, panel joints and a narrow raised perimeter lip.
  for (const side of [-1, 1]) {
    trim(METAL, side * (W / 2 - 0.024), bodyTop + 0.077, 0, 0.018, 0.012, D - 0.48);
    for (const z of [-D * 0.30, 0, D * 0.30]) trim(METAL, side * (W / 2 - 0.05), bodyTop + 0.078, z, 0.06, 0.008, 0.018);
  }

  // Passenger doors and evenly spaced opaque-blue windows, mirrored on both long sides.
  const doorPositions = variant === 3 ? [-D * 0.345, D * 0.345] : variant === 2 ? [-D * 0.335, D * 0.335] : [D * 0.34];
  const windowPositions = variant === 3
    ? [-D * 0.25, -D * 0.125, 0, D * 0.125, D * 0.25]
    : variant === 2
      ? [-D * 0.23, -D * 0.075, D * 0.075, D * 0.23]
      : [-D * 0.235, -D * 0.085, D * 0.065, D * 0.215];
  for (const side of [-1, 1]) {
    const x = side * (bodyW / 2 + 0.004);
    for (const z of doorPositions) {
      doorPanel(side, x, 1.04, z);
      trim(METAL, x + side * 0.018, 1.56, z, 0.008, 0.014, 0.54);
    }
    for (const z of windowPositions) {
      if (doorPositions.some((door) => Math.abs(door - z) < 0.48)) continue;
      windowPanel(side, x, 1.32, z, variant === 3 ? 0.49 : 0.46, 0.39);
      // Three small lower sill fasteners per pane.
      for (const dz of [-0.14, 0, 0.14]) cylinder(METAL, side * (bodyW / 2 + 0.021), 1.09, z + dz, 0.008, 0.006, { axis: 'x', seg: 6, res: 1 });
    }
    trim(METAL, side * (bodyW / 2 + 0.018), 0.57, 0, 0.018, 0.035, bodyD - 0.16);
    // Small Korean fleet plate at eye level on each side.
    decal(LABEL, side * (bodyW / 2 + 0.014), 1.63, -0.12, 0.44, 0.14, side > 0 ? '+x' : '-x');
    // Door-side route marker and a short grab handle at the leading door.
    const markerZ = doorPositions[0];
    trim(METAL, side * (bodyW / 2 + 0.018), 0.90, markerZ - 0.35, 0.010, 0.24, 0.018);
  }

  // End panels, destination boards, paired lamps and compact coupler noses. The two reinforced variants
  // have the source model's single pale rear end pane; the basic car keeps both end caps opaque.
  const endZ = bodyD / 2;
  for (const end of [-1, 1]) {
    if (end < 0 && variant > 1) {
      const z = end * (endZ + 0.006);
      soft(UNDER, 0, 1.25, z, 0.96, 0.49, 0.018, 0.035, 0.3, 2);
      soft(GLASS, 0, 1.25, z + end * 0.012, 0.86, 0.40, 0.008, 0.025, 0.3, 2);
    }
    for (const side of [-1, 1]) {
      cylinder(ROOF, side * W * 0.27, 0.78, end * (endZ + 0.055), 0.043, 0.020, { axis: 'z', seg: 12, bevel: 0.004, res: 0.3 });
      cylinder(METAL, side * W * 0.27, 0.78, end * (endZ + 0.069), 0.052, 0.010, { axis: 'z', seg: 12, bevel: 0.003, res: 0.3 });
      trim(METAL, side * W * 0.27, 0.55, end * (endZ + 0.018), 0.08, 0.06, 0.045);
    }
    trim(UNDER, 0, 0.38, end * (D / 2 - 0.10), 0.42, 0.16, 0.18);
    cylinder(UNDER, 0, 0.30, end * (D / 2 - 0.10), 0.055, 0.20, { axis: 'z', seg: 10, bevel: 0.008, res: 0.3 });
    if (end > 0) decal(LABEL, 0, 1.66, endZ + 0.004, 0.42, 0.12, '+z');
  }

  // Rooftop HVAC blocks: one basic unit, two reinforced units, or the three-unit carrier set.
  const unitCount = variant === 3 ? 3 : variant === 2 ? 2 : 1;
  const positions = unitCount === 1 ? [0] : unitCount === 2 ? [-0.42, 0.42] : [-0.76, 0, 0.76];
  for (const z of positions) {
    soft(METAL, 0, H - 0.075, z, 0.48, 0.15, 0.52, 0.035, 0.3, 2);
    soft(UNDER, 0, H - 0.022, z, 0.38, 0.025, 0.40, 0.015, 0.3, 2);
    for (const x of [-0.12, 0, 0.12]) trim(ROOF, x, H - 0.008, z, 0.018, 0.008, 0.31);
    for (const side of [-1, 1]) {
      trim(UNDER, side * 0.245, H - 0.076, z, 0.012, 0.08, 0.37);
      for (const dz of [-0.13, -0.04, 0.05, 0.14]) trim(METAL, side * 0.253, H - 0.076, z + dz, 0.010, 0.012, 0.015);
    }
  }
  // Small roof access hatches and corner rivets remain on the original ivory roof surface.
  for (const z of [-D * 0.36, D * 0.36]) {
    soft(ROOF, 0, bodyTop + 0.076, z, 0.42, 0.012, 0.27, 0.025, 0.25, 2);
    for (const side of [-1, 1]) cylinder(METAL, side * 0.17, bodyTop + 0.085, z, 0.010, 0.008, { axis: 'y', seg: 6, res: 1 });
  }

  return { materials, textures };
}
