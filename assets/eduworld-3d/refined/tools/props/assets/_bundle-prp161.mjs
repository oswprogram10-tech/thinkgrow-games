import { allParts, cylinder } from '../../kit.mjs';
import { source } from './_bundle-prp161-source.mjs';
import { materials } from './_bundle-prp161-materials.mjs';
import { M, rb, rod, sticker, originalGeometry, fitCatalog } from './_bundle-prp161-geometry.mjs';

function carrierDetails(row) {
  const z = row.d * 0.34, cab = -row.d * 0.22, top = 3.13147549;
  // Retain the original gantry, narrow tyres, suspended spreader, cab,
  // access ladder and each variant's original diagonal reinforcements.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx * 1.175, wheelZ = sz * z;
    sticker(6, sx * 1.258, 0.33147549, wheelZ, 0.39, 0.39, sx > 0 ? '+x' : '-x');
    sticker(2, x, 0.735, wheelZ + sz * 0.091, 0.15, 0.10, sz > 0 ? '+z' : '-z');
    rb(M.body, x, 2.969, wheelZ, 0.204, 0.055, 0.204, 0.007);
    for (const dx of [-0.055, 0.055]) cylinder(M.ivory, x + dx, top - 0.032, wheelZ + sz * 0.103, 0.012, 0.008, { axis: 'z', seg: 6, res: 10 });
    // Wheel tread remains dark, with shallow moulded chevrons.
    sticker(3, x, 0.35, wheelZ + sz * 0.339, 0.092, 0.16, sz > 0 ? '+z' : '-z');
  }
  for (const sz of [-1, 1]) sticker(0, 0, top, sz * (z + 0.101), 0.58, 0.16, sz > 0 ? '+z' : '-z');
  // Spreader twist locks and its service/access texture.
  for (const x of [-0.68, 0.68]) for (const zz of [-row.d * 0.285, row.d * 0.285]) {
    cylinder(M.dark, x, 2.616, zz, 0.033, 0.11, { seg: 8, res: 10 });
    rb(M.metal, x, 2.563, zz, 0.12, 0.026, 0.048, 0.005);
  }
  sticker(9, 0.69, 2.783, 0, 0.18, row.d * 0.43, 'up');
  // Engine/service vents on the original coloured lower cab.
  sticker(4, 0, 2.235, cab + 0.361, 0.37, 0.14);
  for (const sx of [-1, 1]) {
    sticker(5, sx * 0.341, 2.245, cab - 0.12, 0.18, 0.12, sx > 0 ? '+x' : '-x');
    sticker(9, sx * 0.65, 2.143, cab, 0.30, 0.65, 'up');
    rb(M.metal, sx * 0.342, 2.16, cab + 0.20, 0.012, 0.046, 0.05, 0.003);
    rb(M.ivory, sx * 0.235, 2.22, cab - 0.362, 0.075, 0.055, 0.015, 0.004);
    rod(M.metal, [sx * 0.74, 2.15, cab + 0.31], [sx * 0.74, 2.38, cab + 0.31], 0.012, 6);
    rod(M.metal, [sx * 0.74, 2.38, cab + 0.31], [sx * 0.38, 2.38, cab + 0.31], 0.012, 6);
  }
  // A real wiper follows the cab's original sloped -z window.
  rod(M.dark, [-0.16, 2.48, cab - 0.309], [0.10, 2.75, cab - 0.224], 0.007, 6);
  cylinder(M.metal, 0, 2.962, cab, 0.055, 0.035, { seg: 10, res: 10 });
  cylinder(M.ivory, 0, 3.000, cab, 0.040, 0.045, { seg: 10, res: 10 });
  // Safe operating reminder beside the existing ladder, within its frame.
  sticker(10, 0.938, 1.57, z - 0.054, 0.13, 0.16);
  rod(M.dark, [0.855, 2.65, z - 0.025], [0.855, 1.51, z - 0.025], 0.007, 6);
  rb(M.ivory, 0.855, 1.43, z - 0.025, 0.09, 0.17, 0.055, 0.008);
  for (const [y, mat] of [[1.465, M.dark], [1.402, M.metal]]) {
    cylinder(mat, 0.855, y, z + 0.007, 0.013, 0.010, { axis: 'z', seg: 6, res: 10 });
  }
  rod(M.metal, [0.79, 2.65, z - 0.025], [0.855, 2.61, z - 0.025], 0.008, 6);
  for (const y of [2.61, 1.54]) cylinder(M.metal, 0.855, y, z - 0.025, 0.010, 0.025, { seg: 6, caps: false, res: 10 });
}

function palletDetails(row) {
  const rear = 0.50606011, roller = -0.64393989;
  const tier = row.short.includes('-003-') ? 3 : row.short.includes('-002-') ? 2 : 1;
  // Original fork direction is -z; preserve its ring handle at +z.
  for (const sx of [-1, 1]) {
    const x = sx * 0.23;
    sticker(8, x, 0.219, -0.23, 0.092, 0.28, 'up');
    sticker(2, x, 0.219, -0.785, 0.115, 0.047, 'up');
    sticker(6, sx * 0.313, 0.08774, roller, 0.09, 0.09, sx > 0 ? '+x' : '-x');
    rb(M.body, x, 0.102, 0.19, 0.128, 0.025, 0.22, 0.004);
    for (const zz of [-0.43, 0.14]) cylinder(M.metal, x + sx * 0.036, 0.2205, zz, 0.008, 0.004, { seg: 6, res: 10 });
    // Two tiny polished scuffs on the high-contact fork noses.
    sticker(14, x, 0.2186, -0.733, 0.095, 0.045, 'up');
  }
  sticker(1, 0, 0.170, rear + 0.171, 0.35, 0.085);
  sticker(12, 0, tier === 1 ? 0.3387 : 0.3314 + (tier - 1) * 0.07, 0.474, 0.27, 0.15, 'up');
  sticker(6, -0.101, 0.09774, 0.57606, 0.095, 0.095, '-x');
  // Hydraulic block, ram, pivot, return line and ribbed foot release.
  cylinder(M.metal, 0, 0.257, 0.603, 0.049, 0.19, { seg: 10, res: 10 });
  cylinder(M.ivory, 0, 0.362, 0.603, 0.019, 0.10, { seg: 8, res: 10 });
  cylinder(M.ivory, 0, 0.271, 0.647, 0.026, 0.074, { axis: 'x', seg: 8, res: 10 });
  rod(M.dark, [0.046, 0.26, 0.602], [0.086, 0.33, 0.64], 0.009, 6);
  rod(M.dark, [0.086, 0.33, 0.64], [0.036, 0.41, 0.656], 0.009, 6);
  rb(M.metal, 0.092, 0.252, 0.726, 0.13, 0.026, 0.093, 0.006);
  sticker(9, 0.092, 0.266, 0.726, 0.11, 0.075, 'up');
  if (tier > 1) for (const sx of [-1, 1]) rod(M.metal, [sx * 0.135, 0.33, 0.476], [sx * 0.135, 0.318 + (tier - 1) * 0.07, 0.476], 0.010, 6);
  // Cast lever and separate grip sleeves on the original circular handle.
  rod(M.ivory, [0.036, 0.934, 0.773], [0.078, 1.018, 0.786], 0.009, 6);
  for (const sx of [-1, 1]) rod(M.dark, [sx * 0.075, 1.2477, 0.78606], [sx * 0.018, 1.2629, 0.78606], 0.021, 10);
  sticker(11, 0, 0.80, 0.737, 0.064, 0.099);
  sticker(13, 0, 0.285, rear - 0.171, 0.22, 0.08, '-z');
}

export default async function make(row) {
  const s = source(row);
  originalGeometry(s);
  if (s.carrier) carrierDetails(row); else palletDetails(row);
  const points = fitCatalog(row);
  const result = await materials(s.palette);
  if (result.textures.length > 6) throw Error('prp161 texture budget exceeded');
  console.log(`prp161: ${points} points; ${result.textures.length} shared textures; ${allParts().length} parts`);
  return { ...result, bake: { far: s.carrier ? 0.18 : 0.065, strength: 0.28 } };
}
