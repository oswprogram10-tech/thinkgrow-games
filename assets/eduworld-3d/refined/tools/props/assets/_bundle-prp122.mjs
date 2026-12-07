// Food and school-garden variants: keep each source's forms, six planting positions,
// +z front, food order, and separately sampled material colours.
import { roundedBox, cylinder } from '../../kit.mjs';
import { surfaces } from './_bundle-prp122-materials.mjs';
import { oval, leaf, rod, tube, band, stamp, finish, mesh } from './_bundle-prp122-geometry.mjs';

const small = { seg: 1, res: 1, uv: 0.24 };
function rb(m, x, y, z, w, h, d, r = 0.003, o = small) { return roundedBox(m, x, y, z, w, h, d, r, o); }
const jitter = (i, seed = 0) => { const n = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return n - Math.floor(n); };

function lunch(row, m) {
  const { w: W, d: D } = row;
  // Teal lower shell and ALL four teal walls, matching the original.
  rb(m.shell, 0, 0.024, 0, W - 0.018, 0.048, D - 0.018, 0.01, { ...small, seg: 2 });
  for (const x of [-1, 1]) rb(m.shell, x * (W / 2 - 0.01), 0.071, 0, 0.02, 0.088, D - 0.01, 0.006);
  for (const z of [-1, 1]) rb(m.shell, 0, 0.071, z * (D / 2 - 0.01), W - 0.016, 0.088, 0.02, 0.006);
  // Rolled rim, a stacking seam and recessed side grips.
  for (const z of [-1, 1]) {
    rb(m.shell, 0, 0.112, z * (D / 2 - 0.01), W - 0.022, 0.006, 0.021, 0.0025);
    rb(m.edge, 0, 0.028, z * (D / 2 - 0.009), W - 0.03, 0.004, 0.003, 0.001);
  }
  for (const x of [-1, 1]) {
    rb(m.seam, x * (W / 2 - 0.0003), 0.072, 0, 0.001, 0.013, 0.071, 0.0004);
    rb(m.shell, x * (W / 2 - 0.0025), 0.067, 0, 0.005, 0.01, 0.078, 0.002);
  }
  for (const x of [-0.195, 0.195]) {
    rb(m.edge, x, 0.076, D / 2 - 0.0002, 0.025, 0.026, 0.003, 0.0013);
    rb(m.shell, x, 0.080, D / 2 + 0.0005, 0.022, 0.022, 0.003, 0.0013);
    rb(m.seam, x, 0.072, D / 2 + 0.0021, 0.014, 0.002, 0.001, 0.0003);
  }
  // Original ivory rice on the LEFT; ingredients stay in the original right-hand column.
  rb(m.rice, -0.08, 0.068, 0, 0.22, 0.06, 0.27, 0.014, { ...small, seg: 2 });
  for (let j = 0; j < 9; j++) for (let i = 0; i < 7; i++) {
    const x = -0.172 + i * 0.029 + (jitter(i + j * 7) - 0.5) * 0.013;
    const z = -0.118 + j * 0.029 + (jitter(i + j * 7, 1) - 0.5) * 0.012;
    oval(m.rice, x, 0.098, z, 0.0105, 0.0027, 0.0042, { seg: 6, rings: 2, rotY: jitter(i + j * 7, 2) * 110 - 55 });
  }
  rb(m.shell, 0.066, 0.066, 0, 0.009, 0.058, 0.282, 0.004);
  for (const z of [-0.035, 0.059]) rb(m.shell, 0.15, 0.056, z, 0.130, 0.018, 0.005, 0.002);
  // Tomato: rounded lobes, stem socket and little five-point calyx.
  oval(m.red, 0.15, 0.079, -0.09, 0.0475, 0.0445, 0.0362, { seg: 16, rings: 8, lobes: 0.035 });
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5;
    leaf(m.green, [0.15, 0.121, -0.09], [0.15 + Math.cos(a) * 0.020, 0.116, -0.09 + Math.sin(a) * 0.017], 0.008, { steps: 2, bend: 0 });
  }
  rod(m.green, [0.15, 0.119, -0.09], [0.151, 0.125, -0.09], 0.0025, 5);
  // Broccoli: one serving, seven tight florets, retaining the original dark green.
  oval(m.green, 0.15, 0.075, 0.020, 0.045, 0.036, 0.033, { seg: 10, rings: 6 });
  for (let i = 0; i < 7; i++) {
    const a = i / 6 * Math.PI * 2, r = i === 6 ? 0 : 0.022;
    oval(m.green, 0.15 + Math.cos(a) * r, 0.103 + (i === 6 ? 0.003 : 0), 0.02 + Math.sin(a) * r * 0.7, 0.020, 0.019, 0.016, { seg: 8, rings: 4, lobes: 0.07 });
  }
  // Golden-orange carrot medallion: the original frontmost orange portion.
  oval(m.orange, 0.15, 0.080, 0.10, 0.0465, 0.043, 0.035, { seg: 16, rings: 6, lobes: 0.045 });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    oval(m.orange, 0.15 + Math.cos(a) * 0.025, 0.118, 0.10 + Math.sin(a) * 0.016, 0.010, 0.004, 0.005, { seg: 6, rings: 2, rotY: -a * 180 / Math.PI });
  }
  band(m.orange, 0.15, 0.121, 0.10, 0.014, 0.010, 0.0012, 16);
  for (let i = 0; i < 8; i++) oval(m.garnish, -0.072 + (jitter(i, 4) - 0.5) * 0.12, 0.102, (jitter(i, 5) - 0.5) * 0.13, 0.003, 0.0008, 0.0013, { seg: 4, rings: 2, rotY: i * 29 });
  stamp(m.labels, 0, -0.084, 0.071, D / 2 + 0.0001, 0.137, 0.024);
}

function bread(row, m) {
  const { w: W, d: D, h: H } = row;
  const rx = W / 2, ry = H / 2, rz = D / 2;
  oval(m.crust, 0, ry, 0, rx, ry, rz, { seg: 32, rings: 16 });
  const top = (x, z) => ry + ry * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2 - (z / rz) ** 2));
  // Three ivory slashes in exactly the original arrangement, now following the crust.
  for (const center of [-0.12, 0, 0.12]) {
    const P = [], U = [], I = [];
    for (let j = 0; j <= 10; j++) {
      const t = j / 10, z = (t - 0.5) * 0.108, cx = center + (t - 0.5) * 0.016;
      const half = 0.010 * Math.sin(Math.PI * t) ** 0.45 + 0.001;
      for (const s of [-1, 1]) { const x = cx + s * half; P.push(x, top(x, z) + 0.0005, z); U.push((s + 1) / 2, t); }
      if (j < 10) { const k = j * 2; I.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
    }
    mesh(m.scores, P, U, I);
    for (const side of [-1, 1]) {
      tube(m.edge, Array.from({ length: 9 }, (_, j) => {
        const t = 0.04 + j * 0.115, z = (t - 0.5) * 0.108, x = center + (t - 0.5) * 0.016 + side * (0.010 * Math.sin(Math.PI * t) ** 0.45 + 0.002);
        return [x, top(x, z) + 0.0007, z];
      }), 0.0015, 4);
    }
  }
  // A baked heel seam, sesame, flour flecks, and tiny shallow crust pores.
  band(m.edge, 0, 0.060, 0, rx * 0.842, rz * 0.842, 0.0012, 32);
  for (let i = 0; i < 38; i++) {
    const x = (jitter(i, 5) - 0.5) * W * 0.78, z = (jitter(i, 6) - 0.5) * D * 0.77;
    if ([0, -0.12, 0.12].some((cx) => Math.abs(x - cx - z * 0.15) < 0.022)) continue;
    oval(m.sesame, x, top(x, z) + 0.0013, z, 0.0053, 0.0013, 0.0020, { seg: 6, rings: 2, rotY: i * 47 });
  }
  for (let i = 0; i < 36; i++) {
    const x = (jitter(i, 10) - 0.5) * W * 0.88, z = (jitter(i, 11) - 0.5) * D * 0.80;
    if ((x / rx) ** 2 + (z / rz) ** 2 > 0.9) continue;
    oval(i % 4 ? m.scores : m.edge, x, top(x, z) + 0.0006, z, 0.0013, 0.0007, 0.001, { seg: 4, rings: 2 });
  }
  // Toasted pores on the front and rear shoulders, following the loaf's curved skin.
  for (const side of [-1, 1]) for (let i = 0; i < 14; i++) {
    const x = (jitter(i, 79) - 0.5) * W * 0.82, y = 0.080 + jitter(i, 80) * 0.073;
    const z = side * rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2 - ((y - ry) / ry) ** 2));
    oval(m.edge, x, y, z, 0.0020, 0.0013, 0.0009, { seg: 4, rings: 2 });
  }
}

function ingredientTray(row, m) {
  const { w: W, d: D } = row;
  rb(m.tray, 0, 0.019, 0, W, 0.038, D, 0.010, { ...small, seg: 2 });
  for (const z of [-1, 1]) rb(m.tray, 0, 0.038, z * (D / 2 - 0.006), W - 0.018, 0.004, 0.011, 0.0018);
  for (const x of [-1, 1]) {
    rb(m.tray, x * (W / 2 - 0.006), 0.038, 0, 0.011, 0.004, D - 0.018, 0.0018);
    rb(m.edge, x * (W / 2 - 0.024), 0.039, 0.102, 0.019, 0.0015, 0.050, 0.0005);
    for (const z of [-0.06, 0.02, 0.10]) rb(m.tray, x * (W / 2 - 0.0005), 0.020, z, 0.002, 0.013, 0.026, 0.0008);
  }
  // The source's pink / golden / green ovals stay left / centre / right.
  for (const [n, key] of ['pink', 'gold', 'green'].entries()) {
    const x = (n - 1) * 0.17, rx = 0.0618, ry = 0.047, rz = 0.0904, cy = 0.083;
    oval(m[key], x, cy, 0, rx, ry, rz, { seg: 16, rings: 8, lobes: 0.018, phase: n * 2 });
    // Subtle kneading creases on each oval, with little ivory flour specks.
    for (const s of [-1, 1]) {
      const points = Array.from({ length: 6 }, (_, j) => {
        const z = -0.052 + j * 0.021, dx = s * 0.032 + Math.sin(j * Math.PI / 5) * 0.004;
        return [x + dx, cy + ry * Math.sqrt(Math.max(0, 1 - (dx / rx) ** 2 - (z / rz) ** 2)) + 0.0004, z];
      });
      tube(m[key], points, 0.0014, 4);
    }
    for (let i = 0; i < 9; i++) {
      const dx = (jitter(i, 21 + n) - 0.5) * 0.075, z = (jitter(i, 31 + n) - 0.5) * 0.115;
      const y = cy + ry * Math.sqrt(Math.max(0, 1 - (dx / rx) ** 2 - (z / rz) ** 2));
      oval(m.sesame, x + dx, y + 0.0005, z, 0.0012, 0.0007, 0.001, { seg: 4, rings: 2 });
    }
    // Individual little moulded position marks on the ivory front edge.
    for (let j = 0; j <= n; j++) rb(m.edge, x + (j - n / 2) * 0.008, 0.022, D / 2 + 0.0001, 0.003, 0.008, 0.0008, 0.0003);
    // A small radiused washable well under each ingredient; ivory stays ivory.
    band(m.tray, x, 0.0383, 0, 0.069, 0.098, 0.0013, 20);
  }
  stamp(m.labels, 2, 0, 0.0395, 0.125, 0.112, 0.024, 'up');
}

function gardenBase(row, m, labelRow) {
  const { w: W, d: D } = row;
  rb(m.soil, 0, 0.040, 0, W, 0.08, D, 0.009, { seg: 2, res: 0.2, uv: 0.28 });
  // The earth remains earth: softly layered edge, furrows, root mounds and crumbs.
  for (const z of [-1, 1]) rb(m.furrow, 0, 0.023, z * (D / 2 - 0.001), W - 0.022, 0.0025, 0.002, 0.0008);
  for (const z of [-0.16, 0.16]) rb(m.furrow, 0, 0.0803, z, W - 0.12, 0.0018, 0.010, 0.0008);
  for (let i = 0; i < 22; i++) {
    const x = (jitter(i, 53) - 0.5) * (W - 0.035), z = (jitter(i, 54) - 0.5) * (D - 0.035);
    oval(i % 3 ? m.clod : m.soil, x, 0.080, z, 0.004 + jitter(i, 56) * 0.006, 0.0025, 0.003 + jitter(i, 55) * 0.004, { seg: 5, rings: 2 });
  }
  for (let i = 0; i < 8; i++) {
    oval(m.clod, (jitter(i, 61) - 0.5) * (W - 0.07), 0.081, (jitter(i, 62) - 0.5) * (D - 0.08), 0.006, 0.0022, 0.004, { seg: 5, rings: 2, rotY: i * 51 });
  }
  // A small practical seed-marker at the front corner, below every plant's top.
  rb(m.tag, -0.292, 0.100, 0.254, 0.010, 0.065, 0.008, 0.002);
  rb(m.tag, -0.292, 0.129, 0.254, 0.114, 0.040, 0.008, 0.004);
  stamp(m.labels, labelRow, -0.292, 0.130, 0.2582, 0.106, 0.031);
  stamp(m.labels, 7, 0.13, 0.044, D / 2 + 0.0001, 0.128, 0.024);
}

function plants(row, m, kind) {
  gardenBase(row, m, kind === 'sprout' ? 3 : kind === 'leafy' ? 4 : 5);
  let index = 0;
  for (const x of [-0.24, 0, 0.24]) for (const z of [-0.16, 0.16]) {
    const i = index++;
    oval(m.soil, x, 0.078, z, 0.025, 0.008, 0.023, { seg: 8, rings: 2 });
    if (kind === 'sprout') {
      tube(m.stem, [[x, 0.079, z], [x + 0.002, 0.129, z], [x, 0.171, z]], 0.0103, 6);
      cylinder(m.rib, x, 0.116, z, 0.0106, 0.005, { seg: 6, res: 1, caps: false });
      for (const s of [-1, 1]) leaf(m.leaf, [x, 0.128, z], [x + s * 0.100, 0.174, z + s * 0.005], 0.074, { bend: 0.004, curl: 0.002, steps: 5, vein: m.rib });
      for (const s of [-1, 1]) leaf(m.stem, [x, 0.153, z], [x + s * 0.010, 0.180, z - 0.010], 0.014, { steps: 3, bend: 0 });
      oval(m.clod, x + 0.014, 0.086, z + 0.010, 0.007, 0.0035, 0.004, { seg: 6, rings: 2, rotY: i * 37 });
    } else if (kind === 'leafy') {
      rod(m.stem, [x, 0.079, z], [x, 0.301, z], 0.0105, 6);
      cylinder(m.rib, x, 0.120, z, 0.0114, 0.006, { seg: 6, res: 1, caps: false });
      for (let j = 0; j < 5; j++) {
        const a = j * Math.PI * 2 / 5 + i * 0.14;
        leaf(m.leaf, [x, 0.128, z], [x + Math.cos(a) * 0.117, 0.323 + (j % 2) * 0.012, z + Math.sin(a) * 0.117], 0.078, { steps: 6, bend: 0.021, curl: -0.004, vein: m.rib });
      }
      for (let j = 0; j < 2; j++) {
        const a = j * Math.PI + i * 0.41;
        leaf(m.leaf, [x, 0.194, z], [x + Math.cos(a) * 0.030, 0.350, z + Math.sin(a) * 0.030], 0.042, { steps: 5, bend: 0.010, curl: 0.004, vein: m.rib });
      }
    } else {
      tube(m.stem, [[x, 0.079, z], [x - 0.004, 0.29, z], [x, 0.53, z], [x, 0.737, z]], 0.0102, 6);
      for (const y of [0.25, 0.44]) cylinder(m.rib, x, y, z, 0.0112, 0.009, { seg: 6, res: 1, caps: false });
      leaf(m.stem, [x, 0.25, z], [x + 0.165, 0.449, z + 0.01], 0.067, { steps: 5, bend: 0.018, vein: m.rib });
      // Paired plump kernels, central rachis and fine short awns: one golden ear per stalk.
      rod(m.grain, [x, 0.523, z], [x, 0.768, z], 0.007, 6);
      for (let j = 0; j < 7; j++) for (const s of [-1, 1]) {
        const y = 0.545 + j * 0.031;
        oval(m.grain, x + s * 0.013, y, z, 0.015, 0.023, 0.019, { seg: 6, rings: 3, rotZ: -s * 24 });
        if (j % 2 === 0) rod(m.grain, [x + s * 0.020, y + 0.012, z], [x + s * 0.034, Math.min(0.778, y + 0.043), z - 0.003], 0.0010, 3);
      }
      oval(m.grain, x, 0.765, z, 0.012, 0.015, 0.013, { seg: 8, rings: 4 });
    }
  }
}

export default async function make(row) {
  const { materials, textures, m } = await surfaces(row.short);
  if (row.short === 'theme-food-002') lunch(row, m);
  else if (row.short === 'theme-food-001') bread(row, m);
  else if (row.short === 'theme-food-003') ingredientTray(row, m);
  else plants(row, m, row.short.endsWith('001') ? 'sprout' : row.short.endsWith('002') ? 'leafy' : 'wheat');
  finish(row);
  return { materials, textures, bake: { rays: 32, far: row.short.includes('crops') ? 0.045 : 0.035, strength: 0.24 } };
}
