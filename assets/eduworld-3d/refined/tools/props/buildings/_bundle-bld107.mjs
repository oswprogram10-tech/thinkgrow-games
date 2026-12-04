// C17 mountain lodges. The original two/three storeys, ridge along x, one-metre
// canopy, 100 mm posts, window positions and roof overhangs are shared here.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, woodTexture, roofTexture, brickTexture, labelTexture, drawing } from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const flat = (c) => [...c.map((v) => v / 255), 1];
const linear = (c) => [...c.map((v) => { const s = v / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; }), 1];
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const ATLAS = {
  numberA: [0, 0, 128, 64], numberB: [128, 0, 128, 64],
  welcome: [0, 64, 256, 64], service: [0, 128, 128, 64],
  recycle: [128, 128, 128, 64], trail: [0, 192, 128, 64], rest: [128, 192, 128, 64],
};

// Byte-identical textures for both variants: oak, neutral shingles, stone,
// the lodge name, and a small shared label/map atlas. Glass stays untextured.
async function sharedTextures() {
  const cream = hex(P.ivory), ink = hex(P.navy), green = hex(P.teal), gold = hex(P.brass);
  const text = (x, y, s, value, fill = ink) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" text-anchor="middle" fill="${fill}">${value}</text>`;
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${cream}"/>
    <g fill="none" stroke="${gold}" stroke-width="3">
      <rect x="4" y="4" width="120" height="56" rx="7"/><rect x="132" y="4" width="120" height="56" rx="7"/>
      <rect x="4" y="68" width="248" height="56" rx="5"/>
    </g>
    ${text(64, 44, 35, '12-1')}${text(192, 44, 35, '12-2')}
    ${text(128, 107, 30, '어서 오세요', green)}
    ${text(64, 167, 27, '관리실')}${text(192, 167, 23, '분리배출', green)}
    <rect x="5" y="197" width="118" height="54" rx="4" fill="${hex(P.mint)}"/>
    <path d="M16 233L41 203L68 234L86 212L115 243" fill="none" stroke="${green}" stroke-width="5"/>
    <path d="M34 247Q81 225 99 203" fill="none" stroke="${cream}" stroke-width="6"/>
    <circle cx="107" cy="207" r="6" fill="${gold}"/>
    ${text(192, 218, 18, '산장 안내')}${text(192, 243, 24, '휴식 · 숙박', green)}
  </svg>`;
  return [
    await woodTexture('oak', { size: 128, marks: false, seed: 107 }),
    await roofTexture(P.white, { size: 256, rows: 7, seed: 107 }),
    await brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 107 }),
    await labelTexture([{ text: '산장형 숙박동', size: 47, color: ink }], {
      width: 360, height: 64, paper: cream, border: gold, radius: 5, out: [256, 48],
    }),
    await drawing(atlas, 256, 256),
  ];
}

export default async function make(row) {
  const expanded = /-b-v1$/.test(row.short || row.id || '') || row.h > 5;
  const W = row.w, D = row.d, H = row.h, floors = expanded ? 3 : 2;
  const bodyW = W - 0.4, bodyD = D - 1.245, cz = -0.3775;
  const front = cz + bodyD / 2, back = cz - bodyD / 2;
  const eave = H - 1.3183, rise = 1.25, roofD = D - 0.845;
  const floorH = (eave - 0.18) / floors, canopyW = bodyW * 0.65;
  const materials = [];
  const mat = (name, color, texture) => {
    materials.push({ name, ...(color ? { color } : {}), ...(texture === undefined ? {} : { texture }) });
    return materials.length - 1;
  };
  const wall = mat(expanded ? 'Peach lodge render' : 'Butter lodge render', flat(expanded ? P.peach : mix(P.butter, P.cream, 0.4)));
  const roofColor = expanded ? P.clay : mix(P.navy, P.teal, 0.45);
  const roof = mat(expanded ? 'Terracotta shingles' : 'Blue slate shingles', linear(roofColor), 1);
  const roofEdge = mat('Folded roof edges', linear(roofColor));
  const timber = mat('Oak joinery', null, 0);
  const ivory = mat('Ivory window frames', flat(P.ivory));
  const glass = mat('Original clean opaque jade glass', [0.347, 0.624, 0.558, 1]);
  const curtain = mat('Linen curtains', flat(expanded ? P.sky : P.cream));
  const stone = mat('Sandstone foundation and steps', null, 2);
  const canopy = mat('Original olive canopy', linear(P.sage.map((v) => v * 0.82)));
  const green = mat('Deep green doors and sign casing', linear(mix(P.teal, P.charcoal, 0.36)));
  const brass = mat('Brass handles and lamp fittings', linear(P.brass));
  const charcoal = mat('Vent, soil and fan recesses', linear(P.charcoal));
  const steel = mat('Warm grey service metal', linear(P.warmGrey));
  const leaf = mat('Evergreen foliage', linear(mix(P.teal, P.sage, 0.5)));
  const leafLight = mat('Fresh sage leaves', linear(P.sage));
  const pot = mat('Clay flowerpots', linear(P.clay));
  const flower = mat('Small lodge flowers', flat(expanded ? P.butter : P.blush));
  const light = mat('Warm porch lamp glass', flat(P.butter));
  const sign = mat('Korean lodge name', null, 3);
  const labels = mat('Shared house numbers and small signs', null, 4);

  // Local coordinates: u is right as viewed from outside; out is the wall normal.
  const faces = {
    front: { angle: 0, at: [0, 0, front] }, back: { angle: 180, at: [0, 0, back] },
    right: { angle: 90, at: [bodyW / 2, 0, cz] }, left: { angle: -90, at: [-bodyW / 2, 0, cz] },
  };
  const place = (part, face) => transform(part, { rotY: faces[face].angle, move: faces[face].at });
  const b = (face, m, u, y, out, w, h, d) => place(box(m, u, y, out, w, h, d), face);
  const q = (face, m, u, y, out, w, h, region) => {
    const part = decal(m, u, y, out, w, h, '+z');
    if (region) {
      const [x, y0, rw, rh] = ATLAS[region];
      part.uvs = part.uvs.map((v, i) => (v * (i % 2 ? rh : rw) + (i % 2 ? y0 : x)) / 256);
    }
    return place(part, face);
  };
  const c = (face, m, u, y, out, r, len, options = {}) => place(cylinder(m, u, y, out, r, len, { seg: 8, res: 10, ...options }), face);

  // Preserve the original compact masonry block and low foundation, without a plaza.
  box(stone, 0, 0.09, cz, bodyW + 0.15, 0.18, bodyD + 0.15, { uv: 1.3 });
  box(wall, 0, (eave + 0.18) / 2, cz, bodyW, eave - 0.18, bodyD, { res: 0.95 });
  for (const face of ['front', 'back', 'right', 'left']) {
    const width = face === 'front' || face === 'back' ? bodyW : bodyD;
    for (const s of [-1, 1]) b(face, timber, s * (width / 2 - 0.045), (eave + 0.18) / 2, 0.019, 0.09, eave - 0.18, 0.04);
    b(face, timber, 0, eave - 0.08, 0.02, width, 0.075, 0.045);
    for (let f = 1; f < floors; f++) b(face, ivory, 0, 0.18 + f * floorH - 0.07, 0.012, width - 0.12, 0.045, 0.028);
  }

  // Same gable orientation, rise and footprint as the source. The ridge cap sets H.
  const roofParts = prism(roof, roofEdge, 0, eave, cz, W, roofD, rise, { ridge: 'x', slab: 0.07, uv: 1.65, res: 0 });
  // Recess the triangular cladding 35 mm under the verge so its vent trim also
  // fits inside the original overall width.
  transform(roofParts[2], { move: [0.035, 0, 0] });
  transform(roofParts[3], { move: [-0.035, 0, 0] });
  roundedBox(roofEdge, 0, H - 0.045, cz, W, 0.09, 0.13, 0.018, { seg: 1, res: 20 });
  const angle = Math.atan2(rise, roofD / 2) * 180 / Math.PI;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const edge = box(roofEdge, 0, 0, 0, 0.08, 0.075, Math.hypot(roofD / 2, rise));
    transform(edge, { rotX: sz * angle, move: [sx * (W / 2 - 0.04), eave + rise / 2, cz + sz * roofD / 4] });
  }
  for (const z of [cz - roofD / 2, cz + roofD / 2]) {
    cylinder(roofEdge, 0, eave - 0.03, z, 0.045, W, { axis: 'x', seg: 12, res: 20 });
  }

  // Small slatted gable vents sit on the original dark triangular ends.
  for (const face of ['left', 'right']) {
    c(face, ivory, 0, eave + 0.52, 0.176, 0.18, 0.025, { axis: 'z', seg: 12 });
    c(face, charcoal, 0, eave + 0.52, 0.19, 0.135, 0.012, { axis: 'z', seg: 12 });
    for (const dy of [-0.075, 0, 0.075]) b(face, timber, 0, eave + 0.52 + dy, 0.198, 0.22, 0.023, 0.004);
  }

  const window = (face, u, bottom, w, h, room) => {
    const t = 0.065, mid = bottom + h / 2, innerW = w - 2 * t, innerH = h - 2 * t;
    for (const s of [-1, 1]) {
      b(face, ivory, u + s * (w / 2 - t / 2), mid, 0.03, t, h, 0.075);
      b(face, ivory, u, bottom + (s > 0 ? h - t / 2 : t / 2), 0.03, w - 2 * t, t, 0.075);
    }
    // Opaque source glazing remains a clean, flat jade pane. Curtains occupy
    // the narrow reveal at its edges; the window's central pane stays clear.
    q(face, glass, u, mid, 0.081, innerW, innerH);
    for (const s of [-1, 1]) q(face, curtain, u + s * (innerW / 2 - 0.025), mid, 0.085, 0.047, innerH);
    b(face, ivory, u, mid, 0.103, 0.035, innerH, 0.024);
    b(face, ivory, u, bottom + h * 0.46, 0.103, innerW, 0.035, 0.024);
    b(face, ivory, u, bottom - 0.005, 0.09, w + 0.09, 0.07, 0.19);
    if (room) {
      // A folded blanket/book visible at the sill inside the window frame.
      b(face, room % 2 ? curtain : flower, u + 0.13, bottom + 0.11, 0.088, 0.13, 0.06, 0.018);
    }
  };
  for (let f = 0; f < floors; f++) {
    const bottom = 0.73 + f * floorH;
    for (const s of [-1, 1]) {
      window('front', s * bodyW * 0.28, bottom, 0.77, floorH > 1.45 ? 0.88 : 0.838333, f + 1);
    }
    for (const face of ['right', 'left']) for (const z of [-bodyD * 0.27, bodyD * 0.27]) {
      window(face, z, bottom, 0.73, 0.83, f === floors - 1 ? 1 : 0);
    }
  }
  for (const s of [-1, 1]) window('back', s * bodyW * 0.25, 0.83, 0.73, 0.78, 1);

  // Retain the full original porch canopy and its two separate 100 mm posts.
  roundedBox(canopy, 0, 2.065, front + 0.5, canopyW, 0.13, 1, 0.018, { seg: 1, res: 20 });
  for (const s of [-1, 1]) {
    const x = s * (canopyW / 2 - 0.1), z = front + 0.9;
    box(timber, x, 1, z, 0.1, 2, 0.1, { uv: 0.8 });
    box(steel, x, 0.055, z, 0.104, 0.11, 0.104);
    box(timber, x, 1.955, front + 0.46, 0.1, 0.09, 0.88);
  }
  box(timber, 0, 1.965, front + 0.9, canopyW - 0.16, 0.07, 0.075);

  // Same wall-mounted sign position, above the canopy rather than on the roof.
  b('front', green, 0, 2.205, 0.045, 1.8, 0.49, 0.09);
  q('front', sign, 0, 2.294, 0.094, 1.72, 0.29);
  for (const x of [-0.68, 0.68]) {
    b('front', brass, x, 2.45, 0.05, 0.045, 0.045, 0.1);
    b('front', light, x, 2.44, 0.122, 0.1, 0.035, 0.07);
  }

  const door = (face, main) => {
    const width = main ? 0.88 : 0.76, top = main ? 1.7 : 1.62, bottom = 0.18;
    b(face, green, 0, (bottom + top - 0.1) / 2, 0.065, width - 0.16, top - bottom - 0.1, 0.055);
    for (const s of [-1, 1]) b(face, ivory, s * (width / 2 - 0.04), (top + bottom) / 2, 0.035, 0.08, top - bottom, 0.08);
    b(face, ivory, 0, top - 0.045, 0.035, width - 0.16, 0.09, 0.08);
    for (const x of [-0.19, 0, 0.19]) b(face, timber, x, 0.88, 0.097, 0.018, main ? 1.2 : 1.1, 0.012);
    b(face, brass, 0.22, 0.89, 0.115, 0.024, 0.15, 0.045);
    b(face, brass, 0.22, 0.89, 0.142, 0.035, 0.12, 0.018);
    if (main) {
      b(face, ivory, -0.018, 1.3, 0.106, 0.46, 0.14, 0.015);
      q(face, labels, -0.018, 1.3, 0.1175, 0.435, 0.115, 'welcome');
      b(face, stone, 0, 0.07, 0.16, 0.9, 0.14, 0.28);
      b(face, stone, 0, 0.04, 0.32, 0.9, 0.08, 0.28);
      b(face, brass, 0.61, 1.63, 0.04, 0.31, 0.17, 0.08);
      q(face, labels, 0.61, 1.63, 0.084, 0.285, 0.142, expanded ? 'numberB' : 'numberA');
    } else {
      b(face, stone, 0, 0.075, 0.115, 0.86, 0.15, 0.23);
      b(face, timber, 0, 1.82, 0.03, 0.52, 0.19, 0.055);
      q(face, labels, 0, 1.82, 0.0615, 0.47, 0.15, 'service');
      for (const y of [0.46, 1.31]) b(face, steel, -0.25, y, 0.105, 0.045, 0.065, 0.025);
    }
  };
  door('front', true);
  door('back', false);
  for (const face of ['front', 'back']) {
    b(face, green, 0, 1.88, 0.035, 0.16, 0.13, 0.075);
    b(face, light, 0, 1.88, 0.104, 0.115, 0.095, 0.065);
    b(face, brass, 0, 1.942, 0.102, 0.18, 0.035, 0.11);
  }

  // Drainpipes connect roof gutters to low wall brackets, staying inside W/D.
  for (const face of ['front', 'back']) for (const s of [-1, 1]) {
    const u = s * (bodyW / 2 - 0.15);
    c(face, roofEdge, u, (eave - 0.03 + 0.08) / 2, 0.16, 0.027, eave - 0.11);
    for (const y of [0.52, 1.72]) b(face, steel, u, y, 0.08, 0.07, 0.035, 0.17);
    c(face, roofEdge, u, eave - 0.06, 0.18, 0.027, 0.065, { axis: 'z' });
  }

  // Outdoor AC on brackets at the back; fan, grille, conduit, and condensate.
  const acX = expanded ? -1.65 : 1.7, acY = expanded ? 2.5 : 2.25;
  b('back', ivory, acX, acY, 0.087, 0.67, 0.43, 0.16);
  c('back', charcoal, acX - 0.11, acY, 0.175, 0.142, 0.015, { axis: 'z', seg: 12 });
  c('back', steel, acX - 0.11, acY, 0.185, 0.045, 0.015, { axis: 'z', seg: 8 });
  for (const dy of [-0.09, -0.03, 0.03, 0.09]) b('back', steel, acX - 0.11, acY + dy, 0.189, 0.24, 0.014, 0.016);
  for (const dy of [-0.1, -0.05, 0, 0.05, 0.1]) b('back', steel, acX + 0.22, acY + dy, 0.171, 0.11, 0.012, 0.012);
  for (const dx of [-0.24, 0.24]) b('back', steel, acX + dx, acY - 0.24, 0.082, 0.045, 0.06, 0.19);
  b('back', ivory, acX + 0.4, acY - 0.19, 0.025, 0.045, 0.45, 0.06);
  b('back', ivory, acX + 0.34, acY - 0.1, 0.025, 0.12, 0.045, 0.06);
  c('back', ivory, acX + 0.3, acY / 2, 0.055, 0.012, acY - 0.43);

  // Modest rear-slope roof vent; its cap is well below the unchanged ridge.
  const ventZ = cz - roofD * 0.28, ventY = eave + rise * 0.44;
  const flashing = box(roofEdge, 0, 0, 0, 0.38, 0.025, 0.4);
  transform(flashing, { rotX: -angle, move: [expanded ? -1.3 : 1.25, ventY + 0.052, ventZ] });
  cylinder(steel, expanded ? -1.3 : 1.25, ventY + 0.195, ventZ, 0.085, 0.28, { seg: 8, res: 10 });
  box(roofEdge, expanded ? -1.3 : 1.25, ventY + 0.35, ventZ, 0.27, 0.055, 0.24);

  const flowerBox = (face, u, y, width = 0.49) => {
    const out = 0.09, depth = 0.18, base = y + 0.07;
    b(face, pot, u, base + 0.085, out, width, 0.17, depth);
    b(face, charcoal, u, base + 0.174, out, width - 0.035, 0.012, depth - 0.04);
    for (const s of [-1, 0, 1]) {
      b(face, leaf, u + s * width * 0.28, base + 0.245, out, 0.09, 0.14, 0.11);
      c(face, flower, u + s * width * 0.28, base + 0.33 - Math.abs(s) * 0.035, out, 0.055, 0.065, { seg: 6 });
    }
  };
  flowerBox('front', -bodyW * 0.28, 0.69 + (floors - 1) * floorH);
  if (!expanded) flowerBox('front', bodyW * 0.28, 0.69 + floorH);
  else flowerBox('right', -bodyD * 0.27, 0.69);

  const groundPot = (x, z, taller) => {
    cylinder(pot, x, 0.125, z, 0.145, 0.25, { seg: 8, res: 10 });
    cylinder(charcoal, x, 0.253, z, 0.13, 0.014, { seg: 8, res: 10 });
    cylinder(timber, x, 0.43, z, 0.025, 0.36, { seg: 6, res: 10 });
    for (const [dx, dy, dz, r] of [[0, 0.53, 0, 0.2], [-0.1, 0.43, 0.03, 0.14], [0.09, 0.42, -0.04, 0.14]]) {
      cylinder(taller ? leaf : leafLight, x + dx, dy + (taller ? 0.07 : 0), z + dz, r, 0.18, { seg: 8, res: 10, bevel: dx === 0 ? 0.035 : 0 });
    }
  };
  groundPot(-canopyW / 2 - 0.38, front + 0.55, false);
  groundPot(canopyW / 2 + 0.38, front + 0.55, true);

  // A timber bench, with individual slats, feet on the ground and a low back.
  const benchX = -1.12, benchZ = front + 0.46, benchW = expanded ? 1.25 : 1.1;
  for (const dx of [-benchW * 0.38, benchW * 0.38]) {
    for (const dz of [-0.115, 0.115]) box(green, benchX + dx, 0.17, benchZ + dz, 0.055, 0.34, 0.055);
    box(green, benchX + dx, 0.48, benchZ - 0.13, 0.045, 0.41, 0.045);
  }
  for (const dz of [-0.1, 0, 0.1]) box(timber, benchX, 0.36, benchZ + dz, benchW, 0.05, 0.085);
  for (const y of [0.52, 0.65]) box(timber, benchX, y, benchZ - 0.14, benchW, 0.09, 0.035);

  // Lidded recycling bin under the canopy, and a map at the door.
  roundedBox(green, 1.07, 0.255, front + 0.42, 0.31, 0.51, 0.32, 0.025, { seg: 1, res: 20 });
  box(steel, 1.07, 0.525, front + 0.42, 0.34, 0.035, 0.34);
  q('front', labels, 1.07, 0.3, 0.584, 0.245, 0.12, 'recycle');
  b('front', timber, -0.68, 1.27, 0.03, 0.33, 0.43, 0.06);
  q('front', labels, -0.68, 1.33, 0.064, 0.285, 0.235, 'trail');
  q('front', labels, -0.68, 1.13, 0.064, 0.285, 0.12, 'rest');
  if (expanded) {
    // Larger lodge: a boot/trekking-pole rack tucked against the porch wall.
    b('front', timber, 0.84, 0.76, 0.035, 0.43, 0.06, 0.055);
    for (const dx of [-0.14, 0, 0.14]) {
      b('front', steel, 0.84 + dx, 0.74, 0.085, 0.025, 0.055, 0.065);
      b('front', brass, 0.84 + dx, 0.42, 0.112, 0.017, 0.64, 0.018);
      b('front', charcoal, 0.84 + dx, 0.71, 0.113, 0.034, 0.095, 0.028);
    }
  }

  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
