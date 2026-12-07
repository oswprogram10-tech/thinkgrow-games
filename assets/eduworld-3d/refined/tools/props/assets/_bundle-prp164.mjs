// Shared refinement for the six V96 city and double-decker bus variants.
// The source uses vertex colours, so the exact source swatches are kept on the
// same parts: body paint, warm roof, charcoal frame, blue opaque glazing and lamps.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';

const rgb = (r, g, b) => [r / 255, g / 255, b / 255, 1];
// Inspected each GLB separately: the material factors are white and these are
// the body primitive's COLOR_0 swatches. All six share the other source swatches.
const BODY_COLOURS = {
  'v96-doubledecker-bus-001-v1': [115, 152, 164],
  'v96-doubledecker-bus-003-v1': [175, 128, 147],
  'v96-doubledecker-bus-002-v1': [139, 157, 101],
  'v96-flatfront-city-bus-001-v1': [115, 152, 164],
  'v96-flatfront-city-bus-003-v1': [175, 128, 147],
  'v96-flatfront-city-bus-002-v1': [139, 157, 101],
};
const MAT = { body: 0, cream: 1, chassis: 2, trim: 3, wheel: 4, glass: 5, windscreen: 6, tail: 7, lamp: 8, label: 9, reflection: 10, detail: 11 };

function variantFrom(short) { return Number(short.match(/-(00[123])-v1$/)?.[1] || '001') - 1; }
const plain = (material, x, y, z, w, h, d, options) => box(material, x, y, z, w, h, d, options);
const soft = (material, x, y, z, w, h, d, r, options = {}) => roundedBox(material, x, y, z, w, h, d, r, { seg: 1, res: 0.25, ...options });

function detailLabel(x, y, z, w, h, facing, strip) {
  const p = decal(MAT.detail, x, y, z, w, h, facing);
  for (let i = 1; i < p.uvs.length; i += 2) p.uvs[i] = (p.uvs[i] + strip) / 4;
}

function wheelDisc(material, side, x, y, z, radius, segments) {
  // Small recessed holes and bolt heads need only their visible face.
  const P = [x, y, z], N = [side, 0, 0], U = [0.5, 0.5], I = [];
  for (let i = 0; i <= segments; i++) {
    const a = i * Math.PI * 2 / segments, c = Math.cos(a), s = Math.sin(a);
    P.push(x, y + radius * c, z + radius * s); N.push(side, 0, 0); U.push(0.5 + c * 0.5, 0.5 + s * 0.5);
    if (i > 0) I.push(...(side > 0 ? [0, i, i + 1] : [0, i + 1, i]));
  }
  allParts().push({ material, positions: P, normals: N, uvs: U, indices: I, decal: true, box: { min: [x - 0.001, y - radius, z - radius], max: [x + 0.001, y + radius, z + radius] } });
}

function makeWheel(side, z, W) {
  // Source: radius .28, centres (+/-.61, .2729798154, +/-bodyLength*.34).
  // Its 14-sided profile is rotated so its exact lowest point remains y=0.
  const x = side * (W / 2 - 0.10), y = 0.27297981541091065;
  const tyre = cylinder(MAT.chassis, x, y, z, 0.28, 0.13, { axis: 'x', seg: 14, bevel: 0.012, res: 0.2 });
  transform(tyre, { rotX: 90, about: [x, y, z] });
  const faceX = side * (W / 2 - 0.027);
  cylinder(MAT.wheel, faceX, y, z, 0.185, 0.018, { axis: 'x', seg: 16 });
  cylinder(MAT.cream, side * (W / 2 - 0.020), y, z, 0.168, 0.008, { axis: 'x', seg: 16 });
  cylinder(MAT.wheel, side * (W / 2 - 0.008), y, z, 0.052, 0.016, { axis: 'x', seg: 12, bevel: 0.003 });
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI * 2 * i) / 6;
    wheelDisc(MAT.trim, side, side * (W / 2 - 0.015), y + Math.sin(a) * 0.118, z + Math.cos(a) * 0.118, 0.019, 8);
    wheelDisc(MAT.wheel, side, side * (W / 2 - 0.014), y + Math.sin(a) * 0.080, z + Math.cos(a) * 0.080, 0.009, 6);
  }
}

function makeBody(W, D, bodyBottom, bodyTop, wheelZ) {
  const shoulder = 0.61, halfLength = (D - 0.06) / 2, outerX = W / 2 - 0.10, innerX = outerX - 0.10;
  soft(MAT.body, 0, (shoulder + bodyTop) / 2, 0, outerX * 2, bodyTop - shoulder, D - 0.06, 0.05, { res: 0.42 });
  // The low centre stays inside the tyres. No full-width dark base obscures them.
  plain(MAT.body, 0, (bodyBottom + shoulder) / 2, 0, innerX * 2, shoulder - bodyBottom, D - 0.16);
  for (const end of [-1, 1]) soft(MAT.body, 0, (bodyBottom + shoulder) / 2, end * (D / 2 - 0.055), outerX * 2, shoulder - bodyBottom, 0.05, 0.01, { res: 0.5 });
  const archR = 0.305, wheelY = 0.27297981541091065;
  const archSpan = Math.sqrt(archR * archR - (bodyBottom - wheelY) ** 2);
  const zs = [-halfLength, halfLength];
  for (const centre of [-wheelZ, wheelZ]) for (let i = 0; i <= 10; i++) zs.push(centre - archSpan + archSpan * 2 * i / 10);
  zs.sort((a, b) => a - b);
  const floor = (z) => Math.max(bodyBottom, ...[-wheelZ, wheelZ].map((centre) => Math.abs(z - centre) < archR ? wheelY + Math.sqrt(archR * archR - (z - centre) ** 2) : bodyBottom));
  // Extruded painted side strips follow actual curved openings, including a small
  // bevel on the lower edge. Their holes remain open all the way into the wheel well.
  for (const side of [-1, 1]) {
    const P = [], N = [], U = [], I = [];
    const quad = (vertices, normal) => {
      const start = P.length / 3;
      for (const p of vertices) { P.push(...p); N.push(...normal); U.push(p[2], p[1]); }
      const a = vertices[0], b = vertices[1], c = vertices[2];
      const ab = b.map((v, k) => v - a[k]), ac = c.map((v, k) => v - a[k]);
      const cross = [ab[1] * ac[2] - ab[2] * ac[1], ab[2] * ac[0] - ab[0] * ac[2], ab[0] * ac[1] - ab[1] * ac[0]];
      const order = cross.reduce((s, v, k) => s + v * normal[k], 0) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      I.push(...order.map((i) => start + i));
    };
    const x = side * outerX, bevelX = side * (outerX - 0.007), insideX = side * innerX;
    for (let i = 0; i < zs.length - 1; i++) {
      const a = zs[i], b = zs[i + 1], ya = floor(a), yb = floor(b), slope = (yb - ya) / (b - a), scale = Math.hypot(1, slope);
      quad([[x, ya + 0.007, a], [x, yb + 0.007, b], [x, shoulder + 0.025, b], [x, shoulder + 0.025, a]], [side, 0, 0]);
      quad([[bevelX, ya, a], [bevelX, yb, b], [x, yb + 0.007, b], [x, ya + 0.007, a]], [side * Math.SQRT1_2, -Math.SQRT1_2 / scale, slope * Math.SQRT1_2 / scale]);
      quad([[insideX, ya, a], [insideX, yb, b], [bevelX, yb, b], [bevelX, ya, a]], [0, -1 / scale, slope / scale]);
    }
    allParts().push({ material: MAT.body, positions: P, normals: N, uvs: U, indices: I, box: { min: [Math.min(x, insideX), bodyBottom, -halfLength], max: [Math.max(x, insideX), shoulder + 0.025, halfLength] } });
  }
}

function makeWindows({ W, D, H, doubleDeck, doorPositions, variant }) {
  // Four, five and six panes per side are the source's length variants. The two
  // close-spaced pairs retain the original cheerful window rhythm around doors.
  const count = 4 + variant;
  const first = -D / 2 + 0.80, last = D / 2 - 0.65;
  const positions = Array.from({ length: count }, (_, i) => first + (last - first) * i / (count - 1));
  const rows = doubleDeck ? [{ y: 1.16, h: 0.46 }, { y: 1.84, h: 0.46 }] : [{ y: 1.18, h: 0.46 }];
  for (const side of [-1, 1]) for (const row of rows) for (const z of positions) {
    if (side < 0 && row === rows[0] && doorPositions.some((door) => Math.abs(door - z) < 0.34)) continue;
    const frameX = side * (W / 2 - 0.078), glassX = side * (W / 2 - 0.052), paneW = Math.min(0.31, (last - first) / (count - 1) * 0.58);
    plain(MAT.trim, frameX, row.y, z, 0.045, row.h + 0.055, paneW + 0.05);
    plain(MAT.glass, glassX, row.y, z, 0.014, row.h, paneW);
    decal(MAT.reflection, side * (W / 2 - 0.043), row.y, z, paneW, row.h, side > 0 ? '+x' : '-x');
    // A short central gasket makes each opaque pane read as a fitted bus window.
    plain(MAT.trim, side * (W / 2 - 0.041), row.y, z, 0.008, row.h - 0.07, 0.012);
  }
}

function makeDoor(W, z, H, doubleDeck, bodyBottom, exit) {
  const doorH = 0.89, bottom = bodyBottom + 0.015, y = bottom + doorH / 2;
  const frameX = -(W / 2 - 0.084), glassX = -(W / 2 - 0.068), width = 0.42;
  plain(MAT.trim, frameX, y, z, 0.025, doorH, width);
  for (const dz of [-0.103, 0.103]) plain(MAT.windscreen, glassX, y + 0.025, z + dz, 0.012, doorH - 0.11, 0.175);
  plain(MAT.chassis, -(W / 2 - 0.059), y + 0.025, z, 0.010, doorH - 0.11, 0.014);
  // Hinges, paired grab handles and a warm step under each leaf.
  for (const dz of [-0.18, 0.18]) cylinder(MAT.wheel, -(W / 2 - 0.057), bottom + 0.10, z + dz, 0.018, 0.012, { axis: 'x', seg: 8, bevel: 0.002 });
  for (const dz of [-0.055, 0.055]) soft(MAT.wheel, -(W / 2 - 0.054), y + 0.02, z + dz, 0.014, 0.11, 0.014, 0.005, { res: 0.5 });
  soft(MAT.cream, -(W / 2 - 0.067), bottom + 0.025, z, 0.026, 0.05, width - 0.04, 0.006, { res: 0.2 });
  detailLabel(-(W / 2 - 0.061), bottom + doorH + 0.050, z, 0.23, 0.055, '-x', exit ? 1 : 0);
}

function makeServiceDetails(W, D) {
  const rearZ = D / 2, hatchZ = rearZ - 0.66;
  for (const side of [-1, 1]) {
    const x = side * (W / 2 - 0.098);
    for (const y of [0.66, 0.86]) plain(MAT.trim, x, y, hatchZ, 0.004, 0.005, 0.46);
    for (const z of [hatchZ - 0.23, hatchZ + 0.23]) plain(MAT.trim, x, 0.76, z, 0.004, 0.20, 0.005);
    for (const y of [0.695, 0.825]) plain(MAT.wheel, side * (W / 2 - 0.094), y, hatchZ - 0.23, 0.009, 0.025, 0.04);
    for (const y of [0.685, 0.835]) for (const dz of [-0.205, 0.205]) wheelDisc(MAT.wheel, side, side * (W / 2 - 0.091), y, hatchZ + dz, 0.007, 6);
    wheelDisc(MAT.trim, side, side * (W / 2 - 0.091), 0.76, hatchZ + 0.16, 0.014, 8);
    detailLabel(side * (W / 2 - 0.090), 0.76, hatchZ - 0.015, 0.19, 0.045, side > 0 ? '+x' : '-x', 2);
  }
  for (let i = 0; i < 3; i++) plain(MAT.trim, 0, 0.92 + i * 0.035, rearZ - 0.027, W * 0.37, 0.012, 0.008);
  detailLabel(0, 0.63, rearZ - 0.007, 0.28, 0.068, '+z', 3);
}

function makeRoofEquipment(W, H, variant) {
  const count = variant + 1, width = Math.min(0.44, W * 0.34);
  for (let i = 0; i < count; i++) {
    const z = 0.60 + (i - (count - 1) / 2) * 0.29;
    soft(MAT.wheel, 0, H - 0.08, z, width, 0.16, 0.27, 0.025, { res: 0.2 });
    plain(MAT.trim, 0, H - 0.003, z, width - 0.08, 0.006, 0.17);
    for (const x of [-0.075, 0, 0.075]) plain(MAT.chassis, x, H - 0.007, z, 0.018, 0.008, 0.14);
    for (const x of [-1, 1]) plain(MAT.cream, x * (width / 2 - 0.045), H - 0.018, z, 0.018, 0.012, 0.035);
  }
}

function makeMirrors(W, H, D) {
  const frontZ = -D / 2, mirrorY = Math.min(H - 0.42, H * 0.64);
  for (const side of [-1, 1]) {
    soft(MAT.trim, side * (W / 2 - 0.045), mirrorY - 0.055, frontZ + 0.17, 0.04, 0.035, 0.24, 0.008, { res: 0.2 });
    plain(MAT.trim, side * (W / 2 - 0.032), mirrorY, frontZ + 0.15, 0.035, 0.12, 0.13);
    plain(MAT.glass, side * (W / 2 - 0.010), mirrorY, frontZ + 0.15, 0.014, 0.075, 0.085);
  }
}

export default async function make(row) {
  const W = row.w, D = row.d, H = row.h, short = row.short || '';
  const doubleDeck = short.includes('doubledecker'), variant = variantFrom(short);
  const bodyBottom = 0.49297981541091065, bodyTop = H - 0.21, frontZ = -D / 2, rearZ = D / 2;
  const sourceLength = D - 0.135, wheelZ = sourceLength * 0.34;
  const doorPositions = doubleDeck ? [-sourceLength * 0.28] : [-sourceLength * 0.28, sourceLength * 0.12];

  // The original underframe is narrow and suspended between the visible wheels.
  soft(MAT.chassis, 0, 0.32897981541091065, 0, 0.9028, 0.12, sourceLength * 0.86, 0.025, { res: 0.42 });
  makeBody(W, D, bodyBottom, bodyTop, wheelZ);
  const roofFront = frontZ + 0.62, roofBack = rearZ - 0.26;
  soft(MAT.cream, 0, H - 0.175, (roofFront + roofBack) / 2, W - 0.16, 0.07, roofBack - roofFront, 0.025, { res: 0.42 });
  // Full-width end bumpers preserve the source's exact front/back extent.
  soft(MAT.wheel, 0, 0.32, frontZ + 0.035, W - 0.18, 0.16, 0.07, 0.018, { res: 0.3 });
  soft(MAT.wheel, 0, 0.32, rearZ - 0.035, W - 0.18, 0.16, 0.07, 0.018, { res: 0.3 });

  // Four source wheel positions, with open body-coloured arches and no dark skirt.
  for (const z of [-wheelZ, wheelZ]) for (const side of [-1, 1]) {
    makeWheel(side, z, W);
  }

  makeWindows({ W, D, H, doubleDeck, doorPositions, variant });
  for (const [i, z] of doorPositions.entries()) makeDoor(W, z, H, doubleDeck, bodyBottom, i > 0);
  makeMirrors(W, H, D);

  // Driver end is the -z end in the source: framed lower windscreen, upper deck glazing,
  // destination board, grille and warm headlamps. The +z end keeps red tail lamps and a plate.
  const lowerY = 1.293, lowerH = 0.70;
  // On a -z face the smaller z surface is visible: keep glass ahead of its frame.
  plain(MAT.trim, 0, lowerY, frontZ + 0.045, W * 0.83, lowerH + 0.075, 0.03);
  decal(MAT.windscreen, 0, lowerY, frontZ + 0.027, W * 0.75, lowerH, '-z');
  // Pair of tidy wiper blades at the lower edge of the opaque windscreen.
  for (const side of [-1, 1]) {
    const x = side * 0.17, y = lowerY - 0.23;
    const blade = plain(MAT.trim, x, y, frontZ + 0.018, 0.30, 0.012, 0.008);
    transform(blade, { rotZ: side * 18, about: [x, y, frontZ + 0.018] });
  }
  const signY = doubleDeck ? H - 0.35 : H - 0.37;
  soft(MAT.trim, 0, signY, frontZ + 0.057, W * 0.47, 0.15, 0.05, 0.012, { res: 0.2 });
  decal(MAT.label, 0, signY, frontZ + 0.012, W * 0.42, 0.112, '-z');
  soft(MAT.trim, 0, 0.52, frontZ + 0.027, W * 0.43, 0.13, 0.03, 0.012, { res: 0.2 });
  for (let i = 0; i < 3; i++) plain(MAT.chassis, 0, 0.49 + i * 0.025, frontZ + 0.010, W * 0.31, 0.008, 0.008);
  for (const side of [-1, 1]) {
    soft(MAT.lamp, side * W * 0.32, 0.63, frontZ + 0.014, 0.15, 0.085, 0.025, 0.012, { res: 0.2 });
    soft(MAT.tail, side * W * 0.32, 0.63, rearZ - 0.014, 0.15, 0.085, 0.025, 0.012, { res: 0.2 });
    plain(MAT.lamp, side * (W / 2 - 0.052), 0.69, 0, 0.014, 0.045, 0.09);
    plain(MAT.cream, side * W * 0.29, 0.74, rearZ - 0.018, 0.13, 0.04, 0.018);
  }
  soft(MAT.cream, 0, 0.63, rearZ - 0.018, 0.34, 0.10, 0.018, 0.012, { res: 0.2 });
  for (const side of [-1, 1]) cylinder(MAT.trim, side * 0.43, 0.64, rearZ - 0.018, 0.012, 0.012, { axis: 'z', seg: 8, bevel: 0.002 });

  makeServiceDetails(W, D);
  makeRoofEquipment(W, H, variant);
  const labelText = doubleDeck ? '이층버스  순환' : '시내버스  순환';
  const texture = await drawing(
    `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="112"><rect width="360" height="112" rx="18" fill="#daceaf"/><rect x="5" y="5" width="350" height="102" rx="15" fill="none" stroke="#1e2f3a" stroke-width="8"/><text x="180" y="73" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="42" font-weight="bold" fill="#202a32">${labelText}</text></svg>`,
    256,
    80,
  );
  // The neutral paint grain modulates the original swatch very lightly; it adds
  // no new body hue. All six reuse these same surface and safety-label textures.
  const grain = PALETTE.white.map((v) => v.toString(16).padStart(2, '0')).join('');
  const flecks = Array.from({ length: 64 }, (_, i) => `<circle cx="${(i * 37 + 11) % 128}" cy="${(i * 53 + 7) % 128}" r="0.28" fill="#${grain}"/>`).join('');
  const paint = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fff"/>${flecks}</svg>`, 128, 128);
  const glass = await drawing('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#f9f9f9"/><path d="M-30 128L66 0H87L-9 128Z" fill="#fff"/><path d="M9 128L105 0H112L16 128Z" fill="#fdfdfd"/></svg>', 128, 128);
  const detailRows = ['타는 문 ↑', '내리는 문 ↓', '점검구', '12가 0812'];
  const details = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#daceaf"/>${detailRows.map((text, i) => `<rect x="4" y="${i * 64 + 4}" width="248" height="56" rx="7" fill="none" stroke="#556870" stroke-width="2"/><text x="128" y="${i * 64 + 44}" font-family="WenQuanYi Zen Hei" font-size="30" text-anchor="middle" fill="#1e2f3a">${text}</text>`).join('')}</svg>`, 256, 256);

  return {
    materials: [
      { name: 'Source pastel body paint', color: rgb(...BODY_COLOURS[short]), texture: 1 },
      { name: 'Source warm ivory roof and steps', color: rgb(218, 206, 175), texture: 1 },
      { name: 'Source charcoal underframe', color: rgb(32, 42, 50) },
      { name: 'Source dark trim and tyre', color: rgb(30, 47, 58) },
      { name: 'Source wheel grey', color: rgb(85, 104, 112), texture: 1 },
      { name: 'Source opaque blue side glass', color: rgb(142, 198, 210) },
      { name: 'Source pale driver windscreen', color: rgb(131, 183, 196), texture: 2 },
      { name: 'Source red tail lamps', color: rgb(168, 88, 81) },
      { name: 'Source warm headlamps and markers', color: rgb(255, 222, 139) },
      { name: 'Korean route destination label', texture: 0 },
      { name: 'Source blue glass with soft diagonal reflection', color: rgb(142, 198, 210), texture: 2 },
      { name: 'Korean entry exit inspection and number labels', texture: 3 },
    ],
    textures: [texture, paint, glass, details],
  };
}
