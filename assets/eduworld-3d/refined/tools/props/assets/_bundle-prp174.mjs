// Road and longtail bicycles. Riding/front direction is -z, as in all six originals.
import { allParts, transform } from '../../kit.mjs';
import { PALETTE, WOODS, paintTexture, metalTexture, fabricTexture, woodTexture, drawing } from '../../style.mjs';
import { softBox as box, rod, sweep, ring, annulus, sticker, fitWidth, saddle } from './_bundle-prp174-geometry.mjs';

// Each entry was read independently from that original GLB's COLOR_0 and material factors.
// These colours are linear vertex colours, not sRGB image pixels. Neutral shared maps preserve their hue.
const ORIGINALS = {
  'v96-road-bicycle-001-v1': { frame: [115, 152, 164], metal: [85, 104, 112], spoke: [85, 104, 121], rubber: [10, 14, 17], seat: [30, 47, 58], ivory: [218, 206, 175] },
  'v96-road-bicycle-002-v1': { frame: [139, 157, 101], metal: [85, 104, 112], spoke: [85, 104, 121], rubber: [10, 14, 17], seat: [30, 47, 58], ivory: [218, 206, 175] },
  'v96-road-bicycle-003-v1': { frame: [175, 128, 147], metal: [85, 104, 112], spoke: [85, 104, 121], rubber: [10, 14, 17], seat: [30, 47, 58], ivory: [218, 206, 175] },
  'v96-longtail-cargo-bicycle-001-v1': { frame: [115, 152, 164], metal: [85, 104, 112], spoke: [85, 104, 121], rubber: [10, 14, 17], seat: [30, 47, 58], ivory: [218, 206, 175], wood: [154, 115, 73] },
  'v96-longtail-cargo-bicycle-002-v1': { frame: [139, 157, 101], metal: [85, 104, 112], spoke: [85, 104, 121], rubber: [10, 14, 17], seat: [30, 47, 58], ivory: [218, 206, 175], wood: [154, 115, 73] },
  'v96-longtail-cargo-bicycle-003-v1': { frame: [175, 128, 147], metal: [85, 104, 112], spoke: [85, 104, 121], rubber: [10, 14, 17], seat: [30, 47, 58], ivory: [218, 206, 175], wood: [154, 115, 73] },
};
const M = { FRAME: 0, METAL: 1, SPOKE: 2, TYRE: 3, SEAT: 4, IVORY: 5, WOOD: 6, LABEL: 7, AMBER: 8, RED: 9 };
const CELL = { brand: [0, 0, 256, 64], water: [256, 0, 128, 64], care: [384, 0, 128, 64],
  delivery: [0, 64, 256, 64], number: [256, 64, 128, 64], returns: [384, 64, 128, 64] };
const rgb = (c) => `rgb(${c.join(',')})`;
const neutralLinear = ((PALETTE.white[0] / 255 + 0.055) / 1.055) ** 2.4;
const tint = (c) => [...c.map((v) => v / 255 / neutralLinear), 1];

async function sharedTextures() {
  const ivory = rgb(PALETTE.ivory), navy = rgb(PALETTE.navy), clay = rgb(PALETTE.clay), sage = rgb(PALETTE.sage);
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${ivory}"/>
    <g fill="none" stroke="${navy}" stroke-width="3"><circle cx="26" cy="37" r="12"/><circle cx="65" cy="37" r="12"/>
      <path d="M26 37L39 17L52 37H26L46 23L65 37M36 17H45M47 15H57"/></g>
    <g font-family="WenQuanYi Zen Hei" fill="${navy}" text-anchor="middle">
      <text x="160" y="30" font-size="27">두바퀴</text><text x="160" y="51" font-size="13">매일 즐겁게</text>
      <text x="320" y="44" font-size="34">물</text>
      <text x="448" y="28" font-size="22">안전 운반</text><text x="448" y="49" font-size="14">천천히 함께</text>
      <text x="135" y="93" font-size="22">우리동네</text><text x="135" y="119" font-size="24">도서 배달</text>
      <text x="320" y="92" font-size="17">자전거</text><text x="320" y="119" font-size="25">01</text>
      <text x="448" y="93" font-size="22">반납 도서</text><text x="448" y="116" font-size="14">소중히 담아요</text>
    </g>
    <g fill="none" stroke="${clay}" stroke-width="2"><rect x="3" y="3" width="250" height="58" rx="9"/>
      <rect x="3" y="67" width="250" height="58" rx="8"/><path d="M12 86L35 90L58 86V113L35 119L12 113ZM35 90V119"/></g>
    <path d="M272 19Q281 4 288 19Q293 29 280 30Q270 28 272 19" fill="${sage}"/>
  </svg>`;
  return [
    await paintTexture(PALETTE.white, { size: 128, seed: 174, chips: 1 }),
    await metalTexture(PALETTE.white, { size: 128, seed: 174 }),
    await fabricTexture(PALETTE.white, { size: 128, seed: 174 }),
    await woodTexture({ base: PALETTE.white, grain: WOODS.oak.grain }, { size: 128, seed: 174, marks: false }),
    await drawing(atlas, 512, 256),
  ];
}

function bolt(x, y, z, axis = 'x', radius = 0.006) {
  const a = [x, y, z], b = [...a], k = { x: 0, y: 1, z: 2 }[axis];
  a[k] -= 0.002; b[k] += 0.002;
  rod(M.SPOKE, a, b, radius, { sides: 6 });
  if (axis === 'x' && radius >= 0.008) box(M.TYRE, x + Math.sign(x || 1) * 0.0018, y, z, 0.0004, radius * 0.35, radius * 1.2, 0.0001);
}

function wheel(z, radius) {
  const y = radius;
  const profile = Array.from({ length: 8 }, (_, i) => {
    const a = i / 8 * Math.PI * 2;
    // Original tyre radii were 0.2226..0.2694 m: retain that full, softly rounded section.
    return [Math.sin(a) * 0.0228, radius - 0.0234 + Math.cos(a) * 0.0234, Math.sin(a), Math.cos(a)];
  });
  ring(M.TYRE, [0, y, z], profile, { segments: 40, uv: 0.065 });
  annulus(M.SPOKE, 0, y, z, radius - 0.039, radius - 0.048, 0.025, 40);
  rod(M.SPOKE, [-0.05, y, z], [0.05, y, z], 0.027, { sides: 10 });
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, offset = (i % 2 ? 1 : -1) * 0.018;
    rod(M.SPOKE, [offset, y + Math.cos(a + 0.32) * 0.026, z + Math.sin(a + 0.32) * 0.026],
      [offset * 0.35, y + Math.cos(a) * (radius - 0.043), z + Math.sin(a) * (radius - 0.043)], 0.0024, { sides: 4, caps: false });
  }
  for (const x of [-0.055, 0.055]) bolt(x, y, z, 'x', 0.010);
  // A valve stem and two small spoke reflectors are visible through the open wheel.
  rod(M.TYRE, [0.009, y - radius + 0.045, z], [0.009, y - radius + 0.07, z], 0.0035, { sides: 6 });
  for (const side of [-1, 1]) box(M.IVORY, side * 0.012, y + 0.10, z + 0.092, 0.005, 0.045, 0.014, 0.002);
}

function controls(cargo, variant, row, r, head, seatZ, seatY) {
  const handleZ = cargo ? -0.515 : -0.4;
  rod(M.METAL, head, [0, r + 0.76, handleZ], 0.019, { sides: 10 });
  // Headset lock rings, seat-post clamp, and separate saddle rails.
  rod(M.SPOKE, [0, head[1] - 0.028, head[2] + 0.014], [0, head[1] + 0.023, head[2] - 0.006], 0.029, { sides: 10 });
  rod(M.METAL, [0, seatY, seatZ], [0, r + 0.70 + variant * 0.025, seatZ], 0.019, { sides: 10 });
  rod(M.SPOKE, [0, seatY - 0.008, seatZ], [0, seatY + 0.016, seatZ], 0.027, { sides: 10 });
  bolt(0.028, seatY + 0.005, seatZ);
  const saddleCentre = r + 0.72 + variant * 0.025;
  for (const sx of [-1, 1]) {
    sweep(M.METAL, [[sx * 0.034, saddleCentre - 0.025, seatZ - 0.08], [sx * 0.034, saddleCentre - 0.046, seatZ],
      [sx * 0.034, saddleCentre - 0.025, seatZ + 0.085]], 0.004, { sides: 6 });
  }
  const upholstery = saddle(M.SEAT, saddleCentre, seatZ);
  // A continuous fine seam follows the tapered nose and the curved rear of the dark saddle.
  sweep(M.METAL, upholstery.outline, 0.0012, { sides: 4, closed: true });
  const bars = [];
  if (cargo) {
    bars.push(rod(M.SEAT, [-row.w / 2, r + 0.76, handleZ], [row.w / 2, r + 0.76, handleZ], 0.019, { sides: 12 }));
    for (const sx of [-1, 1]) {
      rod(M.TYRE, [sx * 0.14, r + 0.76, handleZ], [sx * (row.w / 2 - 0.003), r + 0.76, handleZ], 0.019, { sides: 8 });
      box(M.METAL, sx * 0.13, r + 0.725, handleZ - 0.025, 0.012, 0.012, 0.09, 0.005);
    }
  } else {
    for (const sx of [-1, 1]) bars.push(sweep(M.SEAT, [[0, 1.029, handleZ], [sx * 0.18, 1.029, handleZ],
      [sx * 0.22935, 0.994, -0.45], [sx * 0.22935, 0.946, -0.55], [sx * 0.222, 0.906, -0.568],
      [sx * 0.205, 0.865, -0.542], [sx * 0.20, 0.8632, -0.495]], 0.016, { sides: 8 }));
    fitWidth(bars, row.w);
    for (const sx of [-1, 1]) {
      box(M.TYRE, sx * 0.218, 0.983, -0.453, 0.028, 0.046, 0.038, 0.009);
      rod(M.METAL, [sx * 0.218, 0.979, -0.475], [sx * 0.214, 0.916, -0.505], 0.005, { sides: 6 });
      for (let j = 0; j < 3; j++) {
        const t = 0.25 + j * 0.23, centre = [sx * (0.22935 - t * 0.02435), 0.946 - t * 0.081, -0.55 + t * 0.008];
        const loop = Array.from({ length: 8 }, (_, i) => {
          const a = i / 8 * Math.PI * 2;
          return [centre[0] + Math.cos(a) * 0.0163, centre[1] + Math.sin(a) * 0.0016, centre[2] + Math.sin(a) * 0.0162];
        });
        sweep(M.METAL, loop, 0.0007, { sides: 3, closed: true });
      }
    }
  }
  // Control housings arc naturally towards the fork and rear brake.
  for (const sx of [-1, 1]) {
    if (!cargo && sx === -1) {
      const rearZ = 0.65;
      sweep(M.TYRE, [[-0.14, 0.975, handleZ - 0.025], [-0.09, 0.93, head[2] - 0.035],
        [-0.029, head[1] + 0.022, head[2] + 0.028], [-0.027, (head[1] + seatY) / 2 + 0.019, (head[2] + seatZ) / 2],
        [-0.027, seatY + 0.019, seatZ - 0.025], [-0.038, seatY - 0.028, seatZ + 0.045],
        [-0.045, r + 0.25, rearZ - 0.10]], 0.0025, { sides: 5, caps: false });
      for (const side of [-1, 1]) {
        box(M.TYRE, side * 0.025, r + 0.206, rearZ - 0.12, 0.012, 0.023, 0.028, 0.003);
        rod(M.METAL, [side * 0.045, r + 0.18, rearZ - 0.15], [side * 0.04, r + 0.25, rearZ - 0.10], 0.006, { sides: 6 });
      }
      rod(M.METAL, [-0.04, r + 0.24, rearZ - 0.10], [0.04, r + 0.24, rearZ - 0.10], 0.006, { sides: 6 });
      continue;
    }
    const frontZ = cargo ? -0.765 : -0.65;
    const control = [[sx * 0.14, cargo ? 0.993 : 0.975, handleZ - 0.025], [sx * 0.08, 0.89, head[2] - 0.23],
      [sx * 0.07, 0.68, head[2] - 0.12], [sx * 0.04, r + 0.253, frontZ + 0.09]];
    const cable = Array.from({ length: 10 }, (_, i) => {
      const t = i / 9, q = 1 - t;
      return [0, 1, 2].map((k) => q ** 3 * control[0][k] + 3 * q * q * t * control[1][k] + 3 * q * t * t * control[2][k] + t ** 3 * control[3][k]);
    });
    sweep(M.TYRE, cable, 0.0026, { sides: 5, caps: false });
  }
  bolt(0, r + 0.755, handleZ, 'y', 0.009);
  // White forward lamp and red rear reflector stay at their correct ends.
  box(M.METAL, 0, 0.76, head[2] - 0.088, 0.062, 0.038, 0.035, 0.008);
  box(M.IVORY, 0, 0.76, head[2] - 0.108, 0.049, 0.023, 0.008, 0.005);
  box(M.RED, 0, saddleCentre - 0.035, seatZ + 0.137, 0.058, 0.018, 0.008, 0.004);
}

function drivetrain(cargo, r, rearZ, bb) {
  const [cx, cy, cz] = bb;
  rod(M.METAL, [-0.09, cy, cz], [0.09, cy, cz], 0.031, { sides: 10 });
  annulus(M.METAL, 0.065, cy, cz, 0.075, 0.043, 0.009, 24);
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * Math.PI * 2;
    rod(M.SPOKE, [0.071, cy + Math.cos(a) * 0.018, cz + Math.sin(a) * 0.018],
      [0.071, cy + Math.cos(a) * 0.058, cz + Math.sin(a) * 0.058], 0.0045, { sides: 4, caps: false });
  }
  annulus(M.METAL, 0.057, r, rearZ, 0.043, 0.020, 0.018, 20);
  const chain = [[0.08, cy + 0.073, cz - 0.007], [0.08, r + 0.041, rearZ + 0.008],
    [0.08, r + 0.02, rearZ + 0.038], [0.08, r - 0.02, rearZ + 0.038], [0.08, r - 0.041, rearZ],
    [0.08, cy - 0.074, cz], [0.08, cy - 0.05, cz - 0.056], [0.08, cy, cz - 0.075], [0.08, cy + 0.05, cz - 0.056]];
  sweep(M.SPOKE, chain, 0.0035, { sides: 4, closed: true });
  for (const sx of [-1, 1]) {
    rod(M.METAL, [sx * 0.078, cy, cz], [sx * 0.132, cy, cz], 0.009, { sides: 6 });
    box(M.SEAT, sx * 0.15, cy, cz, 0.08, 0.028, 0.12, 0.006, 0.12);
    for (const dz of [-0.043, 0.043]) {
      box(M.AMBER, sx * 0.15, cy, cz + dz, 0.055, 0.013, 0.007, 0.002);
      for (const dx of [-0.02, 0.02]) box(M.SPOKE, sx * 0.15 + dx, cy + 0.0143, cz + dz, 0.005, 0.002, 0.009, 0.0005);
    }
    bolt(sx * 0.088, cy, cz, 'x', 0.010);
  }
  // Original right-side kickstand, with a small rubber shoe just above the tyre contact plane.
  rod(M.METAL, [0.06, cy + 0.008, cz + 0.024], [0.195, 0.012, cz + 0.19], 0.009, { sides: 8 });
  box(M.TYRE, 0.195, 0.010, cz + 0.19, 0.023, 0.012, 0.034, 0.004);
  if (cargo) {
    rod(M.METAL, [0.075, r - 0.012, rearZ], [0.094, r - 0.10, rearZ - 0.026], 0.009, { sides: 6 });
    annulus(M.TYRE, 0.094, r - 0.10, rearZ - 0.026, 0.018, 0.007, 0.009, 12);
  }
}

function bottleAndPump(variant, r) {
  // The original ivory bottle and, on 003, the ivory diagonal pump.
  const x = 0.033, z = 0.17, bottom = r + 0.07;
  rod(M.IVORY, [x, bottom + 0.015, z], [x, bottom + 0.23, z], 0.040, { sides: 12 });
  rod(M.IVORY, [x, bottom + 0.23, z], [x, bottom + 0.259, z], 0.031, { sides: 12 });
  rod(M.IVORY, [x, bottom + 0.259, z], [x, bottom + 0.28, z], 0.025, { sides: 12 });
  sticker(M.LABEL, CELL.water, x + 0.0406, bottom + 0.137, z, 0.048, 0.044);
  for (const dx of [-0.044, 0.044]) sweep(M.METAL, [[x + dx, bottom + 0.18, z + 0.016],
    [x + dx, bottom + 0.018, z + 0.014], [x, bottom + 0.008, z - 0.025]], 0.0038, { sides: 5 });
  if (variant === 2) {
    rod(M.IVORY, [0.0597, r + 0.15, 0.08], [0.0597, r + 0.41, -0.20], 0.018, { sides: 8 });
    rod(M.METAL, [0.0597, r + 0.405, -0.195], [0.0597, r + 0.43, -0.221], 0.008, { sides: 6 });
    rod(M.IVORY, [0.025, r + 0.43, -0.221], [0.095, r + 0.43, -0.221], 0.008, { sides: 6 });
    for (const y of [r + 0.19, r + 0.36]) box(M.METAL, 0.0597, y, 0.08 - (y - r - 0.15) / 0.26 * 0.28, 0.040, 0.012, 0.024, 0.003);
  }
}

function cargoRack(variant, r) {
  const y = r + 0.33, z0 = 0.39, z1 = 0.94;
  for (const sx of [-1, 1]) {
    rod(M.METAL, [sx * 0.20, y, z0], [sx * 0.20, y, z1], 0.017, { sides: 8 });
    rod(M.METAL, [sx * 0.20, y, z0], [sx * 0.20, y - 0.10, z0], 0.017, { sides: 8 });
    rod(M.METAL, [sx * 0.20, y, z1], [sx * 0.20, y - 0.10, z1], 0.017, { sides: 8 });
    rod(M.METAL, [sx * 0.035, r + 0.005, 0.765], [sx * 0.16, y - 0.005, 0.785], 0.013, { sides: 8, caps: false });
    for (const z of [z0 + 0.035, z1 - 0.035]) bolt(sx * 0.218, y, z, 'x', 0.006);
    box(M.TYRE, sx * 0.20, y - 0.10, z1, 0.037, 0.014, 0.039, 0.004);
  }
  for (let i = 0; i <= variant; i++) rod(M.METAL, [-0.20, y, 0.665 + (i - variant / 2) * 0.14],
    [0.20, y, 0.665 + (i - variant / 2) * 0.14], 0.012, { sides: 8, caps: false });
  rod(M.METAL, [-0.20, y, z0], [0.20, y, z0], 0.012, { sides: 8, caps: false });
  rod(M.METAL, [-0.20, y, z1], [0.20, y, z1], 0.012, { sides: 8, caps: false });
  box(M.RED, 0, y - 0.024, z1 + 0.018, 0.067, 0.027, 0.009, 0.005);
}

function crate(x, width, lid, index, variant, r) {
  const z = 0.655, bottom = r + 0.36, top = r + 0.60, wall = 0.013, h = top - bottom;
  // The tan floor remains wood; the coloured walls and ivory lids remain on their original faces.
  box(M.WOOD, x, bottom + 0.025, z, width, 0.05, 0.50, 0.005, 0.20);
  for (const sx of [-1, 1]) box(M.FRAME, x + sx * (width / 2 - wall / 2), bottom + h / 2, z,
    wall, h, 0.50, 0.004, 0.22);
  for (const sz of [-1, 1]) box(M.FRAME, x, bottom + h / 2, z + sz * (0.25 - wall / 2),
    width - 0.012, h, wall, 0.004, 0.22);
  for (const sx of [-1, 1]) box(M.FRAME, x + sx * (width / 2 - 0.007), top - 0.006, z,
    0.018, 0.014, 0.50, 0.004);
  for (const side of [-1, 1]) if (variant === 0 || side === Math.sign(x)) {
    if (variant !== 2 || Math.abs(x) > 0.10) for (const dz of [-0.19, 0.19]) {
      box(M.FRAME, x + side * (width / 2 + 0.001), bottom + 0.13, z + dz, 0.005, 0.19, 0.011, 0.002);
    }
  }
  // Recessed carrying handles, wall ribs, and paired fastening rivets.
  for (const sz of [-1, 1]) {
    box(M.SEAT, x, top - 0.047, z + sz * 0.251, Math.min(width * 0.53, 0.13), 0.022, 0.003, 0.006);
    for (const sx of [-1, 1]) {
      box(M.METAL, x + sx * (width / 2 - 0.022), bottom + 0.052, z + sz * 0.251, 0.018, 0.047, 0.003, 0.002);
      bolt(x + sx * (width / 2 - 0.022), bottom + 0.049, z + sz * 0.254, 'z', 0.0045);
    }
  }
  if (lid) {
    box(M.IVORY, x, top + 0.015, z, width + 0.02, 0.035, 0.52, 0.006, 0.25);
    box(M.SEAT, x, top - 0.003, z, width + 0.009, 0.006, 0.506, 0.001);
    for (const dz of [-0.16, 0.16]) box(M.METAL, x - width / 2 + 0.014, top + 0.016, z + dz, 0.026, 0.017, 0.045, 0.003);
    box(M.METAL, x + width / 2 + 0.005, top - 0.02, z, 0.008, 0.045, 0.035, 0.003);
    box(M.IVORY, x + width / 2 + 0.01, top - 0.015, z, 0.006, 0.018, 0.020, 0.002);
    sticker(M.LABEL, CELL.care, x, top + 0.033, z + 0.06, width * 0.78, 0.075, 'up');
  } else {
    // Preserve the original narrow ivory strap(s) on the end nearest the saddle.
    const straps = variant === 2 ? [-0.30, 0, 0.30] : [0.30];
    for (const dx of straps) box(M.IVORY, x + dx * width, bottom + 0.12, 0.401, 0.030, 0.192, 0.012, 0.002);
    // A few returned school books sit low enough to keep the open crate silhouette.
    if (index === 0) for (let i = 0; i < 3; i++) {
      const bw = Math.min(width - 0.045, 0.16), by = bottom + 0.058 + i * 0.018;
      box(i % 2 ? M.IVORY : M.SEAT, x, by, z + 0.06, bw, 0.015, 0.24 - i * 0.018, 0.003);
      box(M.IVORY, x, by + 0.002, z + 0.055, bw - 0.012, 0.009, 0.235 - i * 0.018, 0.001);
    }
  }
  // Side labels are small and placed on the same coloured walls, never replacing them.
  if (variant !== 2 || Math.abs(x) > 0.10) {
    const side = x < 0 ? -1 : 1;
    sticker(M.LABEL, variant === 2 ? CELL.returns : CELL.delivery, x + side * (width / 2 + 0.0008), bottom + 0.13,
      z + 0.015, 0.235, 0.09, side > 0 ? '+x' : '-x');
  }
}

export default async function make(row) {
  const look = ORIGINALS[row.short];
  if (!look) throw new Error('Unknown bicycle in prp174: ' + row.short);
  const cargo = row.short.includes('longtail-cargo'), variant = Number(row.short.match(/-(00[123])-v1$/)[1]) - 1;
  const axleZ = cargo ? 0.765 : 0.65, r = row.d / 2 - axleZ;
  const seatZ = cargo ? 0.125 : 0.24, headZ = cargo ? -0.475 : -0.36, bbZ = cargo ? 0.005 : 0.12;
  const bb = [0, r + 0.02, bbZ], head = [0, r + 0.61, headZ], seat = [0, r + 0.57 + variant * 0.025, seatZ];
  wheel(-axleZ, r); wheel(axleZ, r);
  rod(M.FRAME, bb, seat, 0.024, { sides: 10, caps: false });
  rod(M.FRAME, bb, head, 0.024, { sides: 10, caps: false });
  rod(M.FRAME, head, seat, 0.023, { sides: 10, caps: false });
  for (const sx of [-1, 1]) {
    rod(M.FRAME, [sx * 0.014, seat[1] - 0.012, seatZ], [sx * 0.036, r, axleZ], 0.012, { sides: 8, caps: false });
    rod(M.FRAME, [sx * 0.018, bb[1], bbZ], [sx * 0.036, r, axleZ], 0.013, { sides: 8, caps: false });
    rod(M.METAL, [sx * 0.04, r, -axleZ], [sx * 0.04, head[1], headZ], 0.018, { sides: 10, caps: false });
    // Brake shoes, arches and their cable ferrules.
    box(M.TYRE, sx * 0.025, r + 0.206, -axleZ + 0.035, 0.012, 0.023, 0.028, 0.003);
    rod(M.METAL, [sx * 0.045, r + 0.18, -axleZ + 0.07], [sx * 0.04, r + 0.253, -axleZ + 0.09], 0.006, { sides: 6 });
  }
  rod(M.METAL, [-0.04, r + 0.24, -axleZ + 0.09], [0.04, r + 0.24, -axleZ + 0.09], 0.006, { sides: 6 });
  if (!cargo && variant > 0) rod(M.FRAME, [0, r + 0.11, -0.58], [0, r + 0.59, -0.35], 0.032, { sides: 10 });
  controls(cargo, variant, row, r, head, seatZ, seat[1]);
  drivetrain(cargo, r, axleZ, bb);
  // Original frame paint is interrupted only by a modest bicycle maker's decal.
  for (const side of [-1, 1]) {
    const sign = side > 0 ? '+x' : '-x';
    const labelY = (seat[1] + head[1]) / 2;
    const label = sticker(M.LABEL, CELL.brand, side * 0.025, labelY, (headZ + seatZ) / 2,
      0.20, 0.030, sign);
    transform(label, { rotX: -Math.atan2(seat[1] - head[1], seatZ - headZ) * 180 / Math.PI, about: [0, labelY, (headZ + seatZ) / 2] });
  }
  if (cargo) {
    cargoRack(variant, r);
    if (variant === 0) crate(0, 0.36, false, 0, variant, r);
    if (variant === 1) {
      // Two overlapping original crates become two adjacent shells with the same combined footprint.
      crate(-0.08, 0.15, true, 0, variant, r); crate(0.08, 0.15, true, 1, variant, r);
    }
    if (variant === 2) for (const [i, x] of [-0.13, 0, 0.13].entries()) crate(x, 0.12, false, i, variant, r);
  } else bottleAndPump(variant, r);
  const points = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`prp174 point budget exceeded: ${row.short}: ${points}`);
  return {
    materials: [
      { name: 'Original frame enamel', color: tint(look.frame), texture: 0 },
      { name: 'Original silver fittings', color: tint(look.metal), texture: 1 },
      { name: 'Original steel rims and spokes', color: tint(look.spoke), texture: 1 },
      { name: 'Original black tyres and rubber', color: tint(look.rubber), texture: 2 },
      { name: 'Original dark saddle grips and pedals', color: tint(look.seat), texture: 2 },
      { name: 'Original ivory bottle straps and lids', color: tint(look.ivory), texture: 0 },
      { name: 'Original warm tan cargo floor', color: tint(look.wood || [154, 115, 73]), texture: 3 },
      { name: 'Shared Korean maker and delivery labels', texture: 4 },
      { name: 'Pedal amber reflectors', color: tint(PALETTE.brass), texture: 0 },
      { name: 'Rear safety reflector', color: tint(PALETTE.clay), texture: 0 },
    ],
    textures: await sharedTextures(),
    bake: { rays: 32, far: 0.065, strength: 0.16 },
  };
}
