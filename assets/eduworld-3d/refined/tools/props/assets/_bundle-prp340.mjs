import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { labelTexture } from '../../style.mjs';

// Source COLOR_0 values read separately from the three originals. The steel has
// metallicFactor .48 in each file; that pigment is multiplied by .52 here.
const C = {
  red: [0.7991027, 0.1529261, 0.1169707, 1],
  black: [0.04, 0.054, 0.068, 1],
  navy: [0.0343398, 0.0703601, 0.1247718, 1],
  steel: [0.173, 0.212, 0.247, 1],
  ivory: [0.9046612, 0.8631572, 0.7605245, 1],
  glass: [0.5583404, 0.7758222, 0.8227857, 1],
  lamp: [1, 0.9386857, 0.7379104, 1],
  blue: [0.0886556, 0.3467041, 0.6307572, 1],
  amber001: [0.8962694, 0.5840784, 0.1094617, 1],
  amber002: [0.831, 0.376, 0.138, 1],
  amberMetal003: [0.466, 0.304, 0.057, 1],
};

const M = { red: 0, tire: 1, navy: 2, steel: 3, ivory: 4, glass: 5, lamp: 6, blue: 7, amber: 8, label: 9 };

function quad(material, points, normal) {
  const positions = points.flat();
  const part = {
    material, positions, normals: points.flatMap(() => normal),
    uvs: [0, 1, 1, 1, 1, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3],
  };
  part.box = bounds(positions);
  allParts().push(part);
  return part;
}

function bounds(P) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]);
  }
  return { min, max };
}

function sideQuad(material, side, x, profile) {
  const p = side > 0 ? [profile[0], profile[3], profile[2], profile[1]] : profile;
  return quad(material, p.map(([z, y]) => [x, y, z]), [side, 0, 0]);
}

function soften(material, x, y, z, w, h, d, radius = 0.014, res = 0.55) {
  // Tiny applied hardware, vents, louvers and labels are clean, faceted parts;
  // reserve rounded grids for the larger body forms to stay within the GLB budget.
  if (Math.min(w, h, d) < 0.065 || Math.max(w, h, d) < 0.28) return box(material, x, y, z, w, h, d, { uv: 0.55 });
  const r = Math.max(0.001, Math.min(radius, w * 0.42, h * 0.42, d * 0.42));
  return roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: Math.max(1.4, res), uv: 0.55 });
}

function wheel(side, x, y, z, radius = 0.3105, width = 0.15) {
  const faceX = side * (x + width / 2 + 0.003);
  cylinder(M.tire, side * x, y, z, radius, width, { axis: 'x', seg: 10, res: 0.3 });
  cylinder(M.navy, faceX, y, z, 0.218, 0.009, { axis: 'x', seg: 10, res: 0.2 });
  cylinder(M.steel, faceX + side * 0.003, y, z, 0.1835, 0.018, { axis: 'x', seg: 10, res: 0.2 });
  cylinder(M.ivory, faceX + side * 0.014, y, z, 0.067, 0.012, { axis: 'x', seg: 8, res: 0.2 });
  cylinder(M.steel, faceX + side * 0.022, y, z, 0.031, 0.014, { axis: 'x', seg: 8, res: 0.2 });
}

function addCab(row, bodyW, roofY) {
  const D = row.d, half = bodyW * 0.465, baseY = 0.76;
  const frontBottom = D / 2 - 0.10, frontTop = D / 2 - 0.40, rearZ = D / 2 - 1.04;
  const profile = [[frontBottom, baseY], [frontTop, roofY], [rearZ, roofY], [rearZ, baseY]];
  sideQuad(M.red, -1, -half, profile); sideQuad(M.red, 1, half, profile);
  quad(M.red, [[-half, baseY, frontBottom], [half, baseY, frontBottom], [half, roofY, frontTop], [-half, roofY, frontTop]], [0, 0.7, 0.7]);
  quad(M.red, [[half, baseY, rearZ], [-half, baseY, rearZ], [-half, roofY, rearZ], [half, roofY, rearZ]], [0, 0, -1]);
  soften(M.red, 0, roofY - 0.006, (frontTop + rearZ) / 2, half * 2 + 0.018, 0.035, frontTop - rearZ + 0.06, 0.012, 0.7);

  const y0 = baseY + 0.26, y1 = roofY - 0.075;
  const zAtFront = (y) => frontBottom + (frontTop - frontBottom) * ((y - baseY) / (roofY - baseY));
  const wind = [
    [-half * 0.78, y0, zAtFront(y0) + 0.014], [half * 0.78, y0, zAtFront(y0) + 0.014],
    [half * 0.78, y1, zAtFront(y1) + 0.014], [-half * 0.78, y1, zAtFront(y1) + 0.014],
  ];
  const center = [0, 1, 2].map(k => wind.reduce((s, p) => s + p[k], 0) / 4);
  const border = wind.map(p => p.map((v, k) => center[k] + (v - center[k]) * 1.035));
  quad(M.navy, border, [0, 0.42, 0.91]);
  // Lift the glass off the navy border plane along the face normal so the two do not z-fight (streaks).
  const lift = [0, 0.42 * 0.006, 0.91 * 0.006];
  quad(M.glass, wind.map(p => p.map((v, k) => center[k] + (v - center[k]) * 0.965 + lift[k])), [0, 0.42, 0.91]);

  // Side panes sit on the original cab sides; the painted red pillars stay visible.
  const sideWindow = [[zAtFront(y0) - 0.06, y0], [zAtFront(y1) - 0.06, y1], [rearZ + 0.12, y1], [rearZ + 0.12, y0]];
  for (const side of [-1, 1]) {
    sideQuad(M.navy, side, side * (half + 0.004), sideWindow.map(([z, y]) => [z - 0.012, y - 0.012]));
    sideQuad(M.glass, side, side * (half + 0.007), sideWindow);
    // Door seam, handle and two hinge buttons.
    const x = side * (bodyW / 2 + 0.014), doorZ = D * 0.12;
    box(M.navy, x, 0.59, doorZ, 0.006, 0.27, 0.006);
    soften(M.steel, side * (bodyW / 2 + 0.023), 0.70, doorZ + 0.12, 0.014, 0.022, 0.085, 0.006, 0.4);
    cylinder(M.steel, side * (bodyW / 2 + 0.023), 0.55, doorZ - 0.02, 0.008, 0.006, { axis: 'x', seg: 7, res: 0.2 });
    // Original mirror pods sit on the cab corners: a short, stout red mount
    // meets the cab and the mirror keeps its source width and position.
    const mx = side * (row.w / 2 - 0.059), my = row.short === 'vehicle-fire-engine-002' ? 1.061 : 1.071;
    const mz = D / 2 - 0.265, mirrorInner = Math.abs(mx) - 0.059, mountW = mirrorInner - half;
    soften(M.red, side * (half + mountW / 2), my, mz, mountW, 0.052, 0.066, 0.012, 0.3);
    soften(M.red, mx, my, mz, 0.118, 0.086, 0.107, 0.016, 0.35);
    soften(M.glass, side * (row.w / 2 - 0.003), my, mz, 0.006, 0.058, 0.078, 0.008, 0.3);
  }

  // Original blue/red roof beacon bar with its dark mounting rail.
  const barZ = frontTop - 0.12, barY = roofY + 0.058;
  soften(M.navy, 0, roofY + 0.023, barZ, 0.53, 0.035, 0.18, 0.012, 0.3);
  soften(M.red, -0.145, barY, barZ, 0.22, 0.075, 0.15, 0.018, 0.3);
  soften(M.blue, 0.145, barY, barZ, 0.22, 0.075, 0.15, 0.018, 0.3);
  soften(M.ivory, 0, barY + 0.004, barZ, 0.055, 0.066, 0.14, 0.01, 0.3);
  return { half, baseY, roofY, frontBottom, frontTop, rearZ };
}

function compartmentDoors(row, centers, width) {
  const bodyW = 1.18, face = bodyW / 2 + 0.012;
  for (const side of [-1, 1]) for (const z of centers) {
    soften(M.navy, side * (face - 0.002), 0.99, z, 0.018, 0.51, width, 0.018, 0.3);
    soften(M.steel, side * (face + 0.006), 0.99, z, 0.014, 0.48, width - 0.035, 0.013, 0.3);
    for (let i = 0; i < 4; i++) {
      const y = 0.82 + i * 0.11;
      soften(M.ivory, side * (face + 0.016), y, z, 0.012, 0.019, width - 0.07, 0.006, 0.25);
    }
    soften(M.steel, side * (face + 0.023), 0.77, z + width * 0.32, 0.012, 0.038, 0.095, 0.009, 0.3);
  }
}

function underbodyAndBumpers(row, axleZ) {
  const W = row.w, D = row.d, bodyW = 1.18;
  // Only the narrow chassis line shows below the body; wheel arches remain open.
  box(M.navy, 0, 0.415, 0, bodyW * 0.82, 0.035, D - 0.22);
  for (const z of axleZ) box(M.steel, 0, 0.31, z, bodyW * 0.88, 0.036, 0.045);
  for (const side of [-1, 1]) {
    for (const z of axleZ) {
      // Four short curved fender segments follow the visible upper edge of each tire.
      const radius = 0.335;
      for (let i = 0; i < 4; i++) {
        const a0 = Math.PI * 0.12 + Math.PI * 0.76 * i / 4;
        const a1 = Math.PI * 0.12 + Math.PI * 0.76 * (i + 1) / 4;
        const y0 = 0.31 + Math.sin(a0) * radius, z0 = z + Math.cos(a0) * radius;
        const y1 = 0.31 + Math.sin(a1) * radius, z1 = z + Math.cos(a1) * radius;
        const dy = y1 - y0, dz = z1 - z0, length = Math.hypot(dy, dz);
        const piece = soften(M.red, side * (bodyW / 2 + 0.006), (y0 + y1) / 2, (z0 + z1) / 2, 0.022, 0.026, length + 0.012, 0.008, 0.3);
        transform(piece, { rotX: Math.atan2(-dy, dz) * 180 / Math.PI, about: [side * (bodyW / 2 + 0.006), (y0 + y1) / 2, (z0 + z1) / 2] });
      }
    }
  }
  for (const end of [-1, 1]) {
    const z = end * (D / 2 - 0.035);
    box(M.steel, 0, 0.40, z, 0.98, 0.075, 0.07);
    box(M.ivory, 0, 0.417, z + end * -0.038, 0.48, 0.012, 0.012);
    for (const side of [-1, 1]) soften(M.ivory, side * 0.38, 0.46, z, 0.10, 0.04, 0.025, 0.009, 0.3);
  }
  void W;
}

function endFeatures(row, plate) {
  const D = row.d, W = row.w;
  const front = D / 2 - 0.12, rear = -D / 2 + 0.12;
  // Grille, slats, headlamps and small indicator lenses stay on the +z driver end.
  soften(M.navy, 0, 0.59, front, 0.38, 0.13, 0.035, 0.014, 0.3);
  for (let i = 0; i < 4; i++) box(M.steel, 0, 0.545 + i * 0.03, front + 0.021, 0.30, 0.008, 0.008);
  for (const side of [-1, 1]) {
    soften(M.ivory, side * 0.35, 0.62, front + 0.006, 0.15, 0.092, 0.036, 0.016, 0.3);
    soften(M.lamp, side * 0.35, 0.62, front + 0.026, 0.112, 0.059, 0.009, 0.012, 0.3);
    soften(M.red, side * 0.36, 0.59, rear - 0.004, 0.09, 0.11, 0.028, 0.014, 0.3);
    soften(M.lamp, side * 0.36, 0.58, rear - 0.021, 0.055, 0.022, 0.008, 0.005, 0.3);
  }
  // Rear body panel, tail lights and registration labels; no driver windshield at this end.
  soften(M.navy, 0, 0.53, rear, 0.27, 0.075, 0.026, 0.012, 0.3);
  box(M.ivory, 0, 0.686, -D / 2 + 0.10, 1.06, 0.08, 0.018);
  decal(M.label, 0, 0.47, front + 0.028, 0.25, 0.065, '+z');
  decal(M.label, 0, 0.47, rear - 0.028, 0.25, 0.065, '-z');
  void W; void plate;
}

function addSideLabel(row) {
  const x = 1.18 / 2 + 0.028;
  for (const side of [-1, 1]) decal(M.label, side * x, 0.99, row.d * 0.03, 0.25, 0.14, side > 0 ? '+x' : '-x');
}

function addReels(row, amber) {
  const D = row.d, top = row.h, y = top - 0.195;
  const zs = [-D * 0.33, -D * 0.17];
  // Pump deck rails and two individual wound hose drums (axis x), as on the original.
  for (const z of zs) {
    for (const side of [-1, 1]) {
      soften(M.steel, side * 0.25, y - 0.01, z, 0.035, 0.28, 0.045, 0.01, 0.3);
      cylinder(M.steel, side * 0.215, y, z, 0.195, 0.025, { axis: 'x', seg: 10, res: 0.2 });
    }
    cylinder(M.amber, 0, y, z, 0.164, 0.39, { axis: 'x', seg: 12, res: 0.2 });
    // Raised hose turns are distinct rings, not a smooth plain cylinder.
    for (const side of [-1, 1]) cylinder(M.ivory, side * 0.10, y, z, 0.169, 0.018, { axis: 'x', seg: 12, res: 0.2 });
    for (const side of [-1, 1]) {
      cylinder(M.navy, side * 0.235, y, z, 0.061, 0.014, { axis: 'x', seg: 8, res: 0.2 });
      cylinder(M.ivory, side * 0.245, y, z, 0.028, 0.012, { axis: 'x', seg: 8, res: 0.2 });
    }
    for (const side of [-1, 1]) {
      const hose = soften(M.navy, side * 0.30, y - 0.015, z + 0.14, 0.045, 0.04, 0.22, 0.012, 0.25);
      transform(hose, { rotX: -22, about: [side * 0.30, y - 0.015, z + 0.14] });
    }
  }
  const barZ = zs[0] - 0.31;
  for (const side of [-1, 1]) soften(M.steel, side * 0.25, 1.30, barZ, 0.027, 0.11, 0.48, 0.008, 0.3);
  soften(M.navy, 0, 1.26, zs[1] + 0.36, 0.36, 0.12, 0.25, 0.015, 0.3);
  soften(M.steel, 0, 1.33, zs[1] + 0.36, 0.12, 0.06, 0.09, 0.012, 0.3);
  void amber;
}

function addLadder(row, amber) {
  const D = row.d, H = row.h, length = 2.334, z0 = -0.267;
  const yTop = 1.623, rungY = 1.538;
  // Turntable and separate nested ladder frames retain the roof-mounted long ladder.
  soften(M.navy, 0, 1.421, -0.309, 0.615, 0.127, 0.615, 0.035, 0.3);
  cylinder(M.steel, 0, 1.485, -0.309, 0.22, 0.08, { axis: 'y', seg: 16, res: 0.2 });
  // Cream outer rails, steel sliding rails, and the dark, evenly spaced rungs.
  for (const x of [-0.178, 0.178]) soften(M.ivory, x, yTop, z0, 0.036, 0.036, length, 0.008, 0.35);
  for (const x of [-0.255, 0.255]) soften(M.ivory, x, rungY, -0.416, 0.048, 0.048, length, 0.009, 0.35);
  const rungCount = 13, rungStart = -1.497, rungEnd = 0.698;
  for (let i = 0; i < rungCount; i++) {
    const z = rungStart + (rungEnd - rungStart) * i / (rungCount - 1);
    soften(M.ivory, 0, rungY, z, 0.509, 0.028, 0.028, 0.006, 0.3); // original ladder is cream throughout
  }
  // Two guide shoes at the extending end and visible sliding rail overlap.
  for (const x of [-0.27, 0.27]) soften(M.navy, x, yTop - 0.045, z0 + length * 0.42, 0.065, 0.06, 0.09, 0.012, 0.3);
  const headZ = -D / 2 + 0.328, headY = H - 0.1325;
  soften(M.amber, 0, headY, headZ, 0.658, 0.265, 0.318, 0.035, 0.35);
  soften(M.navy, 0, headY - 0.17, headZ, 0.42, 0.035, 0.23, 0.009, 0.3);
  void amber;
}

function addTank(row) {
  const D = row.d, top = 1.53, cz = -0.56;
  // Tapered warm-ivory tank: broad flat roof, sloped shoulders and a narrower base.
  const yBottom = 0.61, yTop = 1.49, xBottom = 0.27, xTop = 0.47;
  const zFrontBottom = 0.20, zFrontTop = 0.41, zRearBottom = -1.34, zRearTop = -1.53;
  for (const side of [-1, 1]) {
    const xB = side * xBottom, xT = side * xTop;
    const p = [[xB, yBottom, zRearBottom], [xT, yTop, zRearTop], [xT, yTop, zFrontTop], [xB, yBottom, zFrontBottom]];
    quad(M.ivory, side > 0 ? p : [...p].reverse(), [side, 0, 0]);
  }
  quad(M.ivory, [[-xBottom, yBottom, zFrontBottom], [xBottom, yBottom, zFrontBottom], [xTop, yTop, zFrontTop], [-xTop, yTop, zFrontTop]], [0, -0.23, 0.97]);
  quad(M.ivory, [[xBottom, yBottom, zRearBottom], [-xBottom, yBottom, zRearBottom], [-xTop, yTop, zRearTop], [xTop, yTop, zRearTop]], [0, -0.2, -0.98]);
  quad(M.ivory, [[-xTop, yTop, zRearTop], [-xTop, yTop, zFrontTop], [xTop, yTop, zFrontTop], [xTop, yTop, zRearTop]], [0, 1, 0]);
  // Raised edge strip makes the horizontal lid read as a real tank cover.
  box(M.ivory, 0, 1.505, cz, 0.90, 0.05, 1.87);
  for (const side of [-1, 1]) {
    for (const z of [cz - 0.78, cz + 0.78]) {
      soften(M.red, side * 0.485, 1.46, z, 0.035, 0.13, 0.035, 0.01, 0.3);
      cylinder(M.ivory, side * 0.485, 1.53, z, 0.021, 0.025, { axis: 'y', seg: 8, res: 0.2 });
    }
  }
  // Circular inspection hatch and a short vent on top, with source-metal grey retained.
  cylinder(M.steel, 0, top + 0.052, cz - 0.48, 0.115, 0.105, { axis: 'y', seg: 12, res: 0.2 });
  cylinder(M.navy, 0, top + 0.11, cz - 0.48, 0.067, 0.018, { axis: 'y', seg: 12, res: 0.2 });
  cylinder(M.steel, 0, top + 0.1082, cz - 0.48, 0.044, 0.045, { axis: 'y', seg: 10, res: 0.2 });
  cylinder(M.amber, 0, top + 0.014, cz + 0.72, 0.055, 0.028, { axis: 'y', seg: 10, res: 0.2 });
  // A compact rear hose outlet and coupling stay at the back end.
  const rear = -D / 2 + 0.09;
  soften(M.navy, 0, 0.83, rear, 0.52, 0.24, 0.035, 0.024, 0.3);
  cylinder(M.amber, 0, 0.83, rear - 0.025, 0.105, 0.045, { axis: 'z', seg: 12, res: 0.2 });
  cylinder(M.steel, 0, 0.83, rear - 0.052, 0.073, 0.018, { axis: 'z', seg: 12, res: 0.2 });
  for (const side of [-1, 1]) soften(M.ivory, side * 0.18, 0.83, rear - 0.064, 0.018, 0.012, 0.008, 0.004, 0.2);
}

export default async function make(row) {
  const { w: W, d: D, h: H, short } = row;
  const isLadder = short === 'vehicle-fire-engine-002';
  const isWater = short === 'vehicle-fire-engine-003';
  const amber = short === 'vehicle-fire-engine-001' ? C.amber001 : isLadder ? C.amber002 : C.amberMetal003;
  const wheelSpec = isLadder
    ? { x: 0.583, y: 0.3075, radius: 0.3075, z: [-1.235, -0.43, 1.18] }
    : isWater
      ? { x: 0.589, y: 0.3105, radius: 0.3105, z: [-1.07, 1.07] }
      : { x: 0.589, y: 0.3105, radius: 0.3105, z: [-1.087, 1.038] };
  const axles = wheelSpec.z;
  const bodyW = 1.18, cabRoof = H - 0.27;
  const materials = [
    { name: 'Original fire-engine red paint', color: C.red },
    { name: 'Original tire rubber', color: C.black },
    { name: 'Original deep blue-black details', color: C.navy },
    { name: 'Original metallic grey (factor adjusted from .48)', color: C.steel },
    { name: 'Original warm ivory', color: C.ivory },
    { name: 'Original pale blue glazing', color: C.glass },
    { name: 'Original warm headlamp lens', color: C.lamp },
    { name: 'Original blue warning light', color: C.blue },
    { name: 'Original equipment amber', color: amber },
    { name: 'Korean fire-service identification', texture: 0 },
  ];
  const label = await labelTexture([{ text: '소방 · 119', size: 39, color: '#1b334d' }], {
    width: 300, height: 100, paper: '#e7dcc2', border: '#b94b3f', radius: 12, out: [256, 84],
  });

  // Thin lower shell, distinct raised cargo deck, and separate forward driver cab.
  soften(M.red, 0, 0.68, 0, bodyW, 0.48, D - 0.18, 0.045, 0.44);
  const rearStart = -D / 2 + 0.20, cargoEnd = D / 2 - 1.02;
  const cargoLength = cargoEnd - rearStart, cargoZ = (cargoEnd + rearStart) / 2;
  soften(M.red, 0, 1.075, cargoZ, bodyW, 0.39, cargoLength, 0.04, 0.42);
  const cab = addCab(row, bodyW + 0.02, cabRoof);

  underbodyAndBumpers(row, axles);
  for (const side of [-1, 1]) for (const z of axles) wheel(side, wheelSpec.x, wheelSpec.y, z, wheelSpec.radius);

  const doorCenters = isLadder ? [-D * 0.392, -D * 0.145, D * 0.103] : isWater ? [-D * 0.37, -D * 0.15, D * 0.068] : [-D * 0.375, -D * 0.16, D * 0.057];
  compartmentDoors(row, doorCenters, isLadder ? 0.44 : 0.46);
  endFeatures(row, label);
  addSideLabel(row);
  // The source's warm-ivory lower-side stripe, kept on the cargo-side faces.
  for (const side of [-1, 1]) {
    const stripeStart = -D / 2 + (isWater ? 0.13 : 0.08), stripeEnd = D / 2 - 1.27;
    box(M.ivory, side * (bodyW / 2 + 0.012), 0.686, (stripeStart + stripeEnd) / 2, 0.02, 0.08, stripeEnd - stripeStart);
    for (const z of [stripeStart + 0.05, stripeEnd - 0.05]) cylinder(M.steel, side * (bodyW / 2 + 0.022), 0.686, z, 0.012, 0.008, { axis: 'x', seg: 8, res: 0.2 });
  }

  if (isLadder) addLadder(row, amber);
  else if (isWater) addTank(row);
  else addReels(row, amber);

  // addCab places the source's separate blue/red siren cluster on the cab roof.
  void W;
  return { materials, textures: [label], bake: { rays: 32, far: 0.24, strength: 0.18 } };
}
