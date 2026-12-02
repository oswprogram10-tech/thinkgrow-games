import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

const rgb = (values) => [...values.map((value) => value / 255), 1];
const MATERIAL = { body: 0, dark: 1, tire: 2, steel: 3, ivory: 4, glass: 5, headlamp: 6, tail: 7, plate: 8 };
const SOURCE = {
  // These are the source GLB COLOR_0 values, kept on the same body, glass, tire, rim and lamp parts.
  body: {
    'vehicle-car-001': rgb([42, 154, 159]),
    'vehicle-car-002': rgb([55, 121, 80]),
    'vehicle-car-003': rgb([23, 88, 161]),
  },
  dark: rgb([9, 18, 32]),
  tire: rgb([10, 14, 17]),
  // The original steel has metallicFactor .48. The build writes non-metallic materials,
  // so its base pigment is scaled by the remaining .52 to retain the source grey.
  steel: rgb([44, 54, 63]),
  ivory: rgb([231, 220, 194]),
  glass: rgb([142, 198, 210]),
  headlamp: rgb([255, 239, 188]),
  tail: rgb([204, 39, 30]),
};

const bound = (positions) => {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  return { min, max };
};

function quad(material, points, normal) {
  const positions = points.flat();
  const part = {
    material, positions,
    normals: points.flatMap(() => normal),
    uvs: [0, 1, 1, 1, 1, 0, 0, 0],
    indices: [0, 1, 2, 0, 2, 3],
    box: bound(positions),
  };
  allParts().push(part);
  return part;
}

function scaleQuad(points, amount) {
  const center = [0, 1, 2].map((k) => points.reduce((sum, point) => sum + point[k], 0) / points.length);
  return points.map((point) => point.map((value, k) => center[k] + (value - center[k]) * amount));
}

function round(material, x, y, z, w, h, d, radius = 0.01, res = 0.35) {
  if (Math.min(w, h, d) < 0.035 || Math.max(w, h, d) < 0.45) return box(material, x, y, z, w, h, d, { uv: 0.55 });
  const r = Math.max(0.0005, Math.min(radius, w * 0.42, h * 0.42, d * 0.42));
  return roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: Math.max(8, res), uv: 0.55 });
}

function sideQuad(material, side, x, profile) {
  // profile order is front-low, front-high, rear-high, rear-low; the winding faces outward.
  const ordered = side > 0 ? [profile[0], profile[3], profile[2], profile[1]] : profile;
  const points = ordered.map(([z, y]) => [x, y, z]);
  return quad(material, points, [side, 0, 0]);
}

function insetProfile(profile, scale) {
  const center = [profile.reduce((sum, p) => sum + p[0], 0) / profile.length, profile.reduce((sum, p) => sum + p[1], 0) / profile.length];
  return profile.map(([z, y]) => [center[0] + (z - center[0]) * scale, center[1] + (y - center[1]) * scale]);
}

function wheel(side, xCenter, yCenter, zCenter) {
  const tireRadius = 0.196, tireWidth = 0.15;
  cylinder(MATERIAL.tire, side * xCenter, yCenter, zCenter, tireRadius, tireWidth, { axis: 'x', seg: 12, res: 10 });
  const faceX = side * (xCenter + tireWidth / 2 + 0.002);
  cylinder(MATERIAL.steel, faceX, yCenter, zCenter, 0.137, 0.009, { axis: 'x', seg: 12, res: 10 });
  cylinder(MATERIAL.ivory, faceX + side * 0.006, yCenter, zCenter, 0.072, 0.009, { axis: 'x', seg: 12, res: 10 });
  cylinder(MATERIAL.steel, faceX + side * 0.012, yCenter, zCenter, 0.032, 0.009, { axis: 'x', seg: 10, res: 10 });
  for (let i = 0; i < 4; i++) {
    const angle = i * 90;
    const spoke = round(MATERIAL.steel, faceX + side * 0.018, yCenter + 0.045, zCenter, 0.009, 0.078, 0.021, 0.004, 10);
    transform(spoke, { rotX: angle, about: [faceX + side * 0.018, yCenter, zCenter] });
  }
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * 2 * i / 4 + Math.PI / 4;
    box(MATERIAL.ivory, faceX + side * 0.024, yCenter + Math.sin(a) * 0.049, zCenter + Math.cos(a) * 0.049, 0.006, 0.012, 0.012);
  }
}

function fenderLip(side, x, yCenter, zCenter) {
  const radius = 0.228, start = 0.22, end = Math.PI - 0.22, steps = 5;
  for (let i = 0; i < steps; i++) {
    const a0 = start + (end - start) * i / steps, a1 = start + (end - start) * (i + 1) / steps;
    const y0 = yCenter + Math.sin(a0) * radius, z0 = zCenter + Math.cos(a0) * radius;
    const y1 = yCenter + Math.sin(a1) * radius, z1 = zCenter + Math.cos(a1) * radius;
    const dy = y1 - y0, dz = z1 - z0, length = Math.hypot(dy, dz);
    const piece = round(MATERIAL.body, side * x, (y0 + y1) / 2, (z0 + z1) / 2, 0.016, 0.024, length + 0.006, 0.006, 10);
    transform(piece, { rotX: Math.atan2(-dy, dz) * 180 / Math.PI, about: [side * x, (y0 + y1) / 2, (z0 + z1) / 2] });
  }
}

function addCabShell({ bodyWidth, baseY, profileTop, frontBottomZ, frontTopZ, rearTopZ, rearBottomZ }) {
  const half = bodyWidth * 0.43;
  const profile = [[frontBottomZ, baseY], [frontTopZ, profileTop], [rearTopZ, profileTop], [rearBottomZ, baseY]];
  sideQuad(MATERIAL.body, -1, -half, profile);
  sideQuad(MATERIAL.body, 1, half, profile);

  // The inclined front and rear faces keep the windscreen and tail glass open and on their original ends.
  quad(MATERIAL.body, [
    [-half, baseY, frontBottomZ], [half, baseY, frontBottomZ],
    [half, profileTop, frontTopZ], [-half, profileTop, frontTopZ],
  ], [0, 0.7, 0.7]);
  quad(MATERIAL.body, [
    [half, baseY, rearBottomZ], [-half, baseY, rearBottomZ],
    [-half, profileTop, rearTopZ], [half, profileTop, rearTopZ],
  ], [0, -0.7, -0.7]);
  return { half, profile };
}

function addGlassWindows({ bodyWidth, baseY, profileTop, frontBottomZ, frontTopZ, rearTopZ, rearBottomZ, variant }) {
  const cabHalf = bodyWidth * 0.43, low = baseY + 0.085, high = profileTop - 0.075;
  const frontAt = (y) => frontBottomZ + (frontTopZ - frontBottomZ) * (y - baseY) / (profileTop - baseY);
  const rearAt = (y) => rearBottomZ + (rearTopZ - rearBottomZ) * (y - baseY) / (profileTop - baseY);
  const sideDividerBottom = variant === 'sedan' ? -0.04 : variant === 'wagon' ? -0.02 : -0.04;
  const sideDividerTop = sideDividerBottom + 0.025;
  const frontWindow = [
    [frontAt(low) + 0.025, low], [frontAt(high) + 0.025, high],
    [sideDividerTop, high], [sideDividerBottom, low],
  ];
  const rearWindow = [
    [sideDividerBottom - 0.022, low], [sideDividerTop - 0.022, high],
    [rearAt(high) - 0.025, high], [rearAt(low) - 0.025, low],
  ];
  for (const side of [-1, 1]) {
    const x = side * (cabHalf + 0.003);
    for (const profile of [frontWindow, rearWindow]) {
      sideQuad(MATERIAL.dark, side, x, insetProfile(profile, 1.04));
      sideQuad(MATERIAL.glass, side, x + side * 0.0015, insetProfile(profile, 0.92));
    }
    // A painted central pillar and low door seal keep the cabin divided as in the source.
    round(MATERIAL.body, side * (cabHalf + 0.004), (low + high) / 2, sideDividerBottom, 0.018, high - low + 0.018, 0.035, 0.005, 10);
    box(MATERIAL.dark, side * (bodyWidth * 0.49), 0.736, -0.02, 0.004, 0.012, 0.9);
  }

  const xGlass = bodyWidth * 0.34;
  const yLow = baseY + 0.07, yHigh = profileTop - 0.065;
  const fz = (y) => frontBottomZ + (frontTopZ - frontBottomZ) * (y - baseY) / (profileTop - baseY);
  const rz = (y) => rearBottomZ + (rearTopZ - rearBottomZ) * (y - baseY) / (profileTop - baseY);
  const front = [
    [-xGlass, yLow, fz(yLow) + 0.005], [xGlass, yLow, fz(yLow) + 0.005],
    [xGlass, yHigh, fz(yHigh) + 0.005], [-xGlass, yHigh, fz(yHigh) + 0.005],
  ];
  const rear = [
    [xGlass, yLow, rz(yLow) - 0.005], [-xGlass, yLow, rz(yLow) - 0.005],
    [-xGlass, yHigh, rz(yHigh) - 0.005], [xGlass, yHigh, rz(yHigh) - 0.005],
  ];
  quad(MATERIAL.dark, scaleQuad(front, 1.08), [0, 0.7, 0.7]);
  quad(MATERIAL.glass, scaleQuad(front, 0.92), [0, 0.7, 0.7]);
  quad(MATERIAL.dark, scaleQuad(rear, 1.08), [0, -0.7, -0.7]);
  quad(MATERIAL.glass, scaleQuad(rear, 0.92), [0, -0.7, -0.7]);

  // Two short wipers lie on the front pane; their positions follow its slope.
  for (const x of [-0.16, 0.16]) {
    const y = yLow + 0.035, z = fz(y) + 0.009;
    round(MATERIAL.dark, x, y, z, 0.22, 0.008, 0.008, 0.003, 10);
  }
}

function doorDetails(row, bodyWidth, wheelCenters, wheelX, wheelY, tireWidth) {
  for (const side of [-1, 1]) {
    const surfaceX = side * (bodyWidth / 2 + 0.002);
    for (const z of [0.16, -0.37]) {
      box(MATERIAL.dark, surfaceX, 0.545, z, 0.004, 0.26, 0.004);
      round(MATERIAL.steel, side * (bodyWidth / 2 + 0.008), 0.619, z + 0.13, 0.012, 0.024, 0.095, 0.006, 10);
      box(MATERIAL.ivory, side * (bodyWidth / 2 + 0.015), 0.619, z + 0.13, 0.002, 0.003, 0.044);
      for (const y of [0.49, 0.66]) cylinder(MATERIAL.steel, side * (bodyWidth / 2 + 0.008), y, z, 0.005, 0.004, { axis: 'x', seg: 8, res: 10 });
    }

    // A small flush fuel flap and a tiny rear quarter-panel badge.
    const fuelZ = -row.d * 0.34;
    round(MATERIAL.steel, side * (bodyWidth / 2 + 0.003), 0.625, fuelZ, 0.006, 0.068, 0.074, 0.01, 10);
    round(MATERIAL.body, side * (bodyWidth / 2 + 0.007), 0.625, fuelZ, 0.004, 0.052, 0.058, 0.009, 10);

    // A narrow sill line is a single thin chassis detail, not a dark skirt.
    box(MATERIAL.steel, side * (bodyWidth / 2 + 0.002), 0.345, 0, 0.008, 0.018, row.d * 0.30);
    for (const z of wheelCenters) fenderLip(side, wheelX + tireWidth / 2 + 0.006, wheelY, z);
  }
}

function addMirrors(row, cabHalf, frontBottomZ, baseY) {
  for (const side of [-1, 1]) {
    const x = row.w / 2 - 0.05, z = frontBottomZ + 0.04, y = baseY + 0.13;
    round(MATERIAL.steel, side * (cabHalf + (x - cabHalf) / 2), y, z, x - cabHalf, 0.018, 0.025, 0.007, 10);
    round(MATERIAL.body, side * x, y + 0.026, z, 0.10, 0.072, 0.11, 0.014, 10);
    round(MATERIAL.dark, side * (row.w / 2 - 0.006), y + 0.026, z + 0.004, 0.007, 0.05, 0.083, 0.006, 10);
    round(MATERIAL.glass, side * (row.w / 2 - 0.008), y + 0.026, z + 0.004, 0.005, 0.038, 0.067, 0.004, 10);
  }
}

function endDetails(row, bodyWidth, plateTexture) {
  const { d: D } = row;
  const frontZ = D / 2;
  const rearZ = -D / 2;
  for (const end of [1, -1]) {
    const z = end * (D / 2 - 0.026);
    round(MATERIAL.steel, 0, 0.397, z, bodyWidth * 0.98, 0.052, 0.052, 0.015, 0.35);
    box(MATERIAL.ivory, 0, 0.411, end * (D / 2 - 0.055), bodyWidth * 0.58, 0.009, 0.009);
  }

  // Original driver/front is +z: ivory headlamps and grille remain here.
  const frontSurface = frontZ - 0.082;
  round(MATERIAL.dark, 0, 0.555, frontSurface, 0.39, 0.115, 0.026, 0.014, 0.25);
  for (let i = 0; i < 3; i++) box(MATERIAL.steel, 0, 0.518 + i * 0.036, frontSurface + 0.016, 0.32, 0.009, 0.006);
  for (const side of [-1, 1]) {
    round(MATERIAL.ivory, side * 0.34, 0.60, frontSurface + 0.002, 0.16, 0.094, 0.032, 0.018, 0.25);
    round(MATERIAL.headlamp, side * 0.34, 0.60, frontSurface + 0.020, 0.128, 0.066, 0.008, 0.012, 0.25);
    round(MATERIAL.tail, side * 0.35, 0.588, rearZ + 0.078, 0.105, 0.092, 0.028, 0.014, 0.25);
    box(MATERIAL.ivory, side * 0.35, 0.568, rearZ + 0.094, 0.072, 0.018, 0.006);
  }

  // Front/rear registration plates use one reusable Korean paper label texture.
  for (const end of [1, -1]) {
    const z = end > 0 ? D / 2 - 0.060 : -D / 2 + 0.060;
    round(MATERIAL.ivory, 0, 0.505, z, 0.292, 0.067, 0.012, 0.008, 0.25);
    decal(MATERIAL.plate, 0, 0.505, z + end * 0.007, 0.268, 0.052, end > 0 ? '+z' : '-z');
  }
  // Small rear-window defroster lines and a discrete maker badge.
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.10;
    box(MATERIAL.ivory, x, 0.803, -D * 0.20, 0.004, 0.003, 0.12);
  }
}

function addRoofRack(row, roofTop, frontTopZ, rearTopZ) {
  const railZ = (frontTopZ + rearTopZ) / 2;
  const railLength = Math.max(0.62, frontTopZ - rearTopZ - 0.12);
  const railY = row.h - 0.018;
  for (const x of [-0.29, 0.29]) {
    round(MATERIAL.steel, x, railY, railZ, 0.024, 0.028, railLength, 0.009, 0.25);
    for (const z of [railZ - railLength * 0.34, railZ, railZ + railLength * 0.34]) {
      const postH = Math.max(0.012, railY - 0.014 - roofTop);
      round(MATERIAL.steel, x, roofTop + postH / 2, z, 0.018, postH, 0.018, 0.005, 10);
    }
  }
  for (const z of [railZ - railLength * 0.34, railZ + railLength * 0.34]) {
    round(MATERIAL.steel, 0, railY - 0.004, z, 0.60, 0.018, 0.022, 0.007, 0.25);
  }
}

export default async function make(row) {
  const { w: W, d: D, h: H, short } = row;
  const bodyColor = SOURCE.body[short];
  if (!bodyColor) throw new Error(`Unexpected PRP339 car ${short}`);

  const isSedan = short === 'vehicle-car-002';
  const isWagon = short === 'vehicle-car-003';
  const style = isSedan ? 'sedan' : isWagon ? 'wagon' : 'hatch';
  const bodyWidth = Math.min(0.99, W * 0.82);
  const wheelY = 0.196, wheelX = Math.min(0.47, bodyWidth * 0.475), wheelZ = D * 0.287;
  const wheelCenters = [-wheelZ, wheelZ];
  const baseY = 0.675;
  const roofTop = isWagon ? H - 0.12 : H;
  const profileTop = roofTop - 0.025;
  const frontBottomZ = D * 0.225;
  const frontTopZ = D * (isSedan ? 0.115 : 0.105);
  const rearTopZ = isWagon ? -D * 0.285 : isSedan ? -D * 0.135 : -D * 0.205;
  const rearBottomZ = isWagon ? -D * 0.405 : isSedan ? -D * 0.235 : -D * 0.37;
  const materials = [
    { name: 'Original painted body', color: bodyColor },
    { name: 'Original deep blue-black trim', color: SOURCE.dark },
    { name: 'Original near-black rubber', color: SOURCE.tire },
    { name: 'Original steel, metallic-adjusted', color: SOURCE.steel },
    { name: 'Original warm ivory', color: SOURCE.ivory },
    { name: 'Original pale blue opaque glazing', color: SOURCE.glass },
    { name: 'Original warm headlamp lens', color: SOURCE.headlamp },
    { name: 'Original red rear lamp lens', color: SOURCE.tail },
    { name: 'Korean registration label', color: [1, 1, 1, 1], texture: 0 },
  ];
  const plateTexture = await labelTexture([{ text: '서울 12가 3456', size: 25, color: '#091220' }], {
    width: 288, height: 76, paper: '#e7dcc2', border: '#2c363f', radius: 9, out: [256, 72],
  });

  // Thin chassis, smooth colored lower shell and separate hood/deck keep the original height steps.
  round(MATERIAL.dark, 0, 0.282, 0, bodyWidth * 0.75, 0.032, D - 0.26, 0.009, 0.45);
  for (const z of wheelCenters) box(MATERIAL.steel, 0, wheelY, z, bodyWidth * 0.78, 0.026, 0.028);
  round(MATERIAL.body, 0, 0.50, 0, bodyWidth, 0.36, D - 0.14, 0.055, 0.32);
  const hoodZ = D * 0.326;
  round(MATERIAL.body, 0, 0.699, hoodZ, bodyWidth * 0.96, 0.058, 0.57, 0.025, 0.28);
  if (!isWagon) {
    const trunkZ = -D * 0.345;
    round(MATERIAL.body, 0, 0.694, trunkZ, bodyWidth * 0.96, 0.054, 0.47, 0.022, 0.28);
  } else {
    round(MATERIAL.body, 0, 0.704, -D * 0.405, bodyWidth * 0.96, 0.06, 0.25, 0.025, 0.28);
  }

  addCabShell({ bodyWidth, baseY, profileTop, frontBottomZ, frontTopZ, rearTopZ, rearBottomZ });
  const cabHalf = bodyWidth * 0.43;
  round(MATERIAL.body, 0, roofTop - 0.0125, (frontTopZ + rearTopZ) / 2, cabHalf * 2 + 0.018, 0.025, frontTopZ - rearTopZ + 0.04, 0.012, 0.28);
  addGlassWindows({ bodyWidth, baseY, profileTop, frontBottomZ, frontTopZ, rearTopZ, rearBottomZ, variant: style });
  addMirrors(row, cabHalf, frontBottomZ, baseY);

  // Four separate tires retain the original road stance and exposed wheel size.
  for (const side of [-1, 1]) for (const z of wheelCenters) wheel(side, wheelX, wheelY, z);
  doorDetails(row, bodyWidth, wheelCenters, wheelX, wheelY, 0.15);

  // Door pockets, handles, hood and hatch panel seams, hinges, and small side reflectors.
  for (const side of [-1, 1]) {
    const x = side * (bodyWidth / 2 + 0.002);
    for (const z of [-D * 0.36, D * 0.11]) {
      round(MATERIAL.steel, side * (bodyWidth / 2 + 0.008), 0.59, z, 0.012, 0.026, 0.10, 0.007, 10);
      cylinder(MATERIAL.ivory, side * (bodyWidth / 2 + 0.016), 0.59, z + 0.052, 0.0045, 0.004, { axis: 'x', seg: 8, res: 10 });
    }
    box(MATERIAL.dark, side * (bodyWidth * 0.37), 0.731, hoodZ + 0.06, 0.003, 0.004, 0.48);
    // A thin bright side marker close to the front wheel, matching the original ivory trim family.
    round(MATERIAL.ivory, x + side * 0.004, 0.585, D * 0.31, 0.012, 0.024, 0.07, 0.006, 10);
  }
  endDetails(row, bodyWidth, plateTexture);
  if (isWagon) addRoofRack(row, roofTop, frontTopZ, rearTopZ);

  return { materials, textures: [plateTexture], bake: { rays: 32, far: 0.18, strength: 0.12 } };
}
