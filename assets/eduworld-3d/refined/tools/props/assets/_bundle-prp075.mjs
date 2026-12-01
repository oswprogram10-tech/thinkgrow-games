import { box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { woodTexture, fabricTexture, labelTexture } from '../../style.mjs';

const WOOD_RGB = [161, 116, 70];
const CREAM_RGB = [214, 200, 170];
const HARDWARE_RGB = [92, 118, 124];
const LOOKS = {
  '001': { cushion: [121, 152, 163], seats: 2, bedLabel: '접이식 침대', benchLabel: '잠깐 쉬어요' },
  '003': { cushion: [171, 128, 146], seats: 4, bedLabel: '포근한 휴식', benchLabel: '편히 쉬어요' },
  '002': { cushion: [136, 152, 100], seats: 3, bedLabel: '아늑한 침대', benchLabel: '함께 쉬어요' },
};

const materialColor = (rgb) => [...rgb.map((c) => c / 255), 1];
const seamColor = (rgb) => [...rgb.map((c) => (c * 0.79) / 255), 1];
// Source meshes store COLOR_0 in linear space; procedural image textures use sRGB bytes.
const displayRgb = (linear) => linear.map((c) => {
  const v = c / 255;
  return Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055));
});
const addBox = (mat, x, y, z, w, h, d, r = 0) => r > 0
  ? roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: 0.8, uv: mat === 0 ? 2.4 : 0.8 })
  : box(mat, x, y, z, w, h, d, { uv: mat === 0 ? 2.4 : 0.8 });

function bolt(mat, x, y, z, radius = 0.009, length = 0.006, axis = 'z') {
  cylinder(mat, x, y, z, radius, length, { axis, seg: 8, caps: true, res: 1 });
}

async function addMurphyBed(row, look, code) {
  const { w: W, d: D, h: H } = row;
  const WOOD = 0, CREAM = 1, ACCENT = 2, METAL = 3, THREAD = 4, LABEL = 5;
  const rear = -D / 2;
  const cabinetZ = rear + 0.15;
  const cabinetFront = rear + 0.30;

  // Full-height wall cabinet/back panel, as in the original folded-bed assembly.
  addBox(WOOD, 0, H / 2, cabinetZ, W, H, 0.30, 0.025);
  // A slim face frame follows the cabinet face without covering its original broad wood panel.
  const faceZ = cabinetFront;
  for (const side of [-1, 1]) {
    addBox(WOOD, side * W * 0.465, H * 0.50, faceZ + 0.008, W * 0.022, H * 0.94, 0.014, 0.006);
    // Visible hinge leaf and two discreet fasteners along the cabinet side.
    addBox(METAL, side * W * 0.435, H * 0.285, faceZ + 0.020, 0.035, 0.12, 0.009, 0.004);
    addBox(METAL, side * W * 0.435, H * 0.355, faceZ + 0.025, 0.023, 0.012, 0.018, 0.004);
    addBox(METAL, side * W * 0.435, H * 0.215, faceZ + 0.025, 0.023, 0.012, 0.018, 0.004);
  }
  addBox(WOOD, 0, H - 0.055, faceZ + 0.008, W * 0.91, 0.022, 0.014, 0.006);
  addBox(WOOD, 0, 0.055, faceZ + 0.008, W * 0.91, 0.022, 0.014, 0.006);
  // The original's narrow ivory cap remains ivory, set flush to the cabinet top.
  addBox(CREAM, 0, H - 0.012, cabinetZ, W, 0.024, 0.30, 0.006);

  if (code === '003') {
    // The modular variant has three quiet horizontal panel divisions and stepped trim.
    for (const y of [H * 0.42, H * 0.68]) {
      addBox(WOOD, 0, y, faceZ + 0.012, W * 0.83, 0.012, 0.017);
      addBox(WOOD, 0, y + 0.018, faceZ + 0.012, W * 0.83, 0.004, 0.017);
    }
    addBox(WOOD, 0, H * 0.90, faceZ + 0.022, W * 0.84, 0.025, 0.022, 0.004);
  } else if (code === '002') {
    // Reinforced/split version: paired face rails and a strengthened lower cabinet edge.
    for (const side of [-1, 1]) addBox(WOOD, side * W * 0.25, H * 0.52, faceZ + 0.014, 0.018, H * 0.78, 0.017);
    addBox(WOOD, 0, H * 0.12, faceZ + 0.022, W * 0.86, 0.035, 0.026, 0.004);
  }

  // Recreate the original one-, three-, or two-piece upholstery-colour markers in their own variant colours.
  const markerX = code === '003' ? [-W * 0.21, -W * 0.04, W * 0.12]
    : code === '002' ? [-W * 0.22, -W * 0.05] : [-W * 0.22];
  for (const x of markerX) addBox(ACCENT, x, H - 0.35, faceZ + 0.018, 0.08, 0.04, 0.028, 0.008);
  // A compact Korean product card sits lower on the cabinet, clear of the original colour markers.
  const cardX = W * 0.08, cardY = H * 0.45;
  addBox(LABEL, cardX, cardY, faceZ + 0.018, Math.min(0.30, W * 0.28), 0.102, 0.006, 0.003);
  decal(LABEL, cardX, cardY, faceZ + 0.022, Math.min(0.29, W * 0.27), 0.094, '+z');
  // Two small flush pulls and their paired fixings.
  for (const side of [-1, 1]) {
    const x = side * W * 0.31, y = H * 0.73;
    addBox(METAL, x, y, faceZ + 0.020, 0.10, 0.018, 0.018, 0.007);
    for (const dx of [-0.036, 0.036]) bolt(METAL, x + dx, y, faceZ + 0.031, 0.0055, 0.004);
  }
  for (const side of [-1, 1]) for (const y of [0.14, H - 0.16]) {
    bolt(METAL, side * W * 0.43, y, faceZ + 0.027, 0.008, 0.004);
  }

  // Low folding bed frame and warm wooden apron; footprint stays inside the catalog envelope.
  const baseFront = D / 2;
  const baseBack = rear + 0.11;
  const baseD = baseFront - baseBack;
  addBox(WOOD, 0, 0.35, (baseFront + baseBack) / 2, W * 0.78, 0.10, baseD, 0.018);
  for (const sx of [-1, 1]) for (const z of [rear + 0.21, D / 2 - 0.07]) {
    addBox(WOOD, sx * W * 0.34, 0.15, z, 0.046, 0.30, 0.046, 0.009);
    // Recessed wooden foot pad, same wood finish as the source model.
    addBox(WOOD, sx * W * 0.34, 0.012, z, 0.05, 0.024, 0.05, 0.006);
  }

  // Ivory mattress, a folded matching throw at the foot, and the original-color pillow.
  const mattressBack = rear + 0.13;
  const mattressFront = D / 2 - 0.03;
  const mattressD = mattressFront - mattressBack;
  const mattressZ = (mattressFront + mattressBack) / 2;
  addBox(CREAM, 0, 0.445, mattressZ, W * 0.75, 0.13, mattressD, 0.028);
  // Fine piping follows the mattress edge without changing its ivory color.
  addBox(CREAM, 0, 0.493, mattressZ + mattressD * 0.49, W * 0.70, 0.004, 0.006);
  const throwD = Math.min(0.22, D * 0.12);
  const throwZ = D / 2 - 0.16;
  addBox(CREAM, 0, 0.522, throwZ, W * 0.70, 0.022, throwD, 0.009);
  for (const sx of [-1, 1]) addBox(CREAM, sx * W * 0.23, 0.534, throwZ, 0.003, 0.002, throwD * 0.76);

  const pillowW = W * 0.55, pillowD = Math.min(0.35, D * 0.18);
  const pillowY = 0.5475, pillowZ = rear + 0.395;
  addBox(ACCENT, 0, pillowY, pillowZ, pillowW, 0.075, pillowD, 0.028);
  // Matching-color piping and short hand-stitched dashes on the top face.
  const stitchY = 0.584;
  for (const sx of [-1, 1]) addBox(THREAD, sx * (pillowW / 2 - 0.012), stitchY, pillowZ, 0.003, 0.0015, pillowD * 0.78);
  for (let i = -2; i <= 2; i++) addBox(THREAD, i * pillowW * 0.10, stitchY, pillowZ + pillowD * 0.25, 0.018, 0.0015, 0.003);

  // Folding hinge braces at the cabinet end and steel pivot caps, as on the source.
  for (const side of [-1, 1]) {
    const x = side * W * 0.405;
    addBox(METAL, x, 0.63, rear + 0.385, 0.025, 0.026, 0.19, 0.005);
    addBox(METAL, x, 0.565, rear + 0.36, 0.025, 0.13, 0.022, 0.004);
    bolt(METAL, x, 0.63, rear + 0.48, 0.018, 0.035, 'x');
    bolt(METAL, x, 0.565, rear + 0.36, 0.014, 0.035, 'x');
  }

  if (code === '002') {
    // Extra cross-support under the reinforced frame.
    addBox(WOOD, 0, 0.235, 0.02, W * 0.70, 0.035, 0.035, 0.006);
    for (const sx of [-1, 1]) addBox(METAL, sx * W * 0.35, 0.245, 0.02, 0.024, 0.05, 0.04, 0.004);
  } else if (code === '003') {
    // A two-step front apron line distinguishes the multi-module bed.
    addBox(WOOD, 0, 0.36, D / 2 - 0.018, W * 0.66, 0.012, 0.008);
  }

  return {
    materials: [
      { name: 'Original warm brown wood', texture: 0 },
      { name: 'Original ivory bedding', texture: 1 },
      { name: 'Original variant upholstery', texture: 2 },
      { name: 'Blue-grey folding hardware', color: materialColor(HARDWARE_RGB) },
      { name: 'Upholstery stitching', color: seamColor(look.cushion) },
      { name: 'Korean bed card', texture: 3 },
    ],
    textures: [
      await woodTexture({ base: displayRgb(WOOD_RGB), grain: 0.008 }, { seed: 76, size: 256, marks: false }),
      await fabricTexture(displayRgb(CREAM_RGB), { seed: 137, size: 256 }),
      await fabricTexture(displayRgb(look.cushion), { seed: 181, size: 256 }),
      await labelTexture([{ text: look.bedLabel, size: 42 }, { text: '편안한 하루', size: 27, color: '#7b6250' }], { out: [256, 112] }),
    ],
  };
}

async function addBedEndBench(row, look, code) {
  const { w: W, d: D } = row;
  const WOOD = 0, ACCENT = 1, METAL = 2, THREAD = 3, LABEL = 4;
  const count = look.seats;
  const footX = W / 2 - Math.min(0.05, W * 0.08);
  const footZ = D / 2 - Math.min(0.047, D * 0.15);

  // The original low timber bench body, with four square legs and a crisp lower reveal.
  addBox(WOOD, 0, 0.28, 0, W, 0.20, D, 0.018);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    addBox(WOOD, sx * footX, 0.10, sz * footZ, 0.046, 0.20, 0.046, 0.009);
    addBox(WOOD, sx * footX, 0.012, sz * footZ, 0.05, 0.024, 0.05, 0.006);
  }
  // Small side-to-side strengthening cleat under the apron (kept in the same warm wood).
  addBox(WOOD, 0, 0.205, -D * 0.19, W * 0.78, 0.028, 0.026, 0.004);

  const usableW = W * 0.98;
  const gap = Math.min(0.026, W * 0.022);
  const cushionW = (usableW - gap * (count - 1)) / count;
  const cushionD = D * 0.84;
  const cushionZ = D * 0.04;
  for (let i = 0; i < count; i++) {
    const x = -usableW / 2 + cushionW / 2 + i * (cushionW + gap);
    addBox(ACCENT, x, 0.39, cushionZ, cushionW, 0.12, cushionD, Math.min(0.025, cushionW * 0.09, D * 0.07));
    // Fine piping on the top and a row of visible stitch dashes; thread follows each cushion color.
    const topY = 0.449;
    for (const sx of [-1, 1]) addBox(THREAD, x + sx * (cushionW / 2 - 0.012), topY, cushionZ, 0.003, 0.002, cushionD * 0.78);
    for (const sz of [-1, 1]) addBox(THREAD, x, topY, cushionZ + sz * (cushionD / 2 - 0.012), cushionW * 0.80, 0.002, 0.003);
    // A fine welt across the front edge and short side piping make each pad read as upholstered.
    addBox(THREAD, x, 0.356, cushionZ + cushionD / 2 - 0.001, cushionW * 0.78, 0.003, 0.002);
    for (const sx of [-1, 1]) {
      addBox(THREAD, x + sx * (cushionW / 2 - 0.010), 0.39, cushionZ + cushionD * 0.14, 0.002, 0.003, cushionD * 0.62);
    }
    for (let dash = -2; dash <= 2; dash++) {
      addBox(THREAD, x + dash * cushionW * 0.12, topY, cushionZ, 0.014, 0.002, 0.0025);
    }
  }

  // Front-facing little brass-free room label and visible apron fasteners.
  const plateW = Math.min(0.22, W * 0.21);
  addBox(METAL, 0, 0.28, D / 2 - 0.010, plateW, 0.052, 0.016, 0.004);
  decal(LABEL, 0, 0.28, D / 2 - 0.001, plateW * 0.90, 0.044, '+z');
  for (const sx of [-1, 1]) {
    bolt(METAL, sx * (W / 2 - 0.09), 0.28, D / 2 - 0.006, 0.008, 0.01, 'z');
  }
  if (code === '002') {
    // The reinforced model has a pair of discreet corner brackets under the top.
    for (const sx of [-1, 1]) addBox(METAL, sx * W * 0.38, 0.195, 0, 0.028, 0.038, D * 0.58, 0.004);
  }

  return {
    materials: [
      { name: 'Original warm brown wood', texture: 0 },
      { name: 'Original variant seat upholstery', texture: 1 },
      { name: 'Blue-grey fasteners', color: materialColor(HARDWARE_RGB) },
      { name: 'Upholstery stitching', color: seamColor(look.cushion) },
      { name: 'Korean bench badge', texture: 2 },
    ],
    textures: [
      await woodTexture({ base: displayRgb(WOOD_RGB), grain: 0.008 }, { seed: 76, size: 256, marks: false }),
      await fabricTexture(displayRgb(look.cushion), { seed: 181, size: 256 }),
      await labelTexture([{ text: look.benchLabel, size: 39 }], { out: [256, 112] }),
    ],
  };
}

export default async function make(row) {
  const code = row.short.match(/-(\d{3})-v1$/)?.[1] ?? '001';
  const look = LOOKS[code] ?? LOOKS['001'];
  return row.short.includes('murphy-bed')
    ? addMurphyBed(row, look, code)
    : addBedEndBench(row, look, code);
}
