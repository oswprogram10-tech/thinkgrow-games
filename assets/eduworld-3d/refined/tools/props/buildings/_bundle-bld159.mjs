// Four enclosed Korean warehouses. The three loading doors, platforms, low A
// gables, taller B barrels and offset entrance are measured from the originals.
import { allParts, box, roundedBox, cylinder, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { dimensions, facade, wall, mesh, beam, warehouseRoof, roofY, compactGeometry } from './_bundle-bld159-geometry.mjs';
import { sharedTextures, label } from './_bundle-bld159-art.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const linear = c => [...c.map(v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }), 1];
const soft = (m, x, y, z, w, h, d, r = 0.02) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 20 });
const cyl = (m, x, y, z, r, h, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, h, { axis, seg, res: 20 });

function materialsFor(s) {
  const M = {}, materials = [];
  const add = (name, color, extra = {}) => { M[name] = materials.length; materials.push({ name, color: linear(color), ...extra }); };
  const walls = s.expanded ? (s.cold ? mix(P.mint, P.butter, 0.20) : mix(P.peach, P.butter, 0.18)) : mix(P.cream, P.butter, s.cold ? 0.42 : 0.65);
  add('wall', walls);
  add('gable', s.expanded ? mix(P.cream, P.butter, 0.50) : walls);
  add('trim', P.cream);
  add('accent', s.expanded ? (s.cold ? P.navy : mix(P.navy, P.teal, 0.15)) : (s.cold ? P.sky : P.teal));
  add('secondary', s.expanded ? (s.cold ? P.mint : P.peach) : (s.cold ? P.teal : P.mint));
  add('roof', s.expanded ? mix(P.navy, P.teal, s.cold ? 0.12 : 0.03) : mix(P.navy, P.teal, 0.25));
  // Source roof is nonmetallic, linear [0.12214, 0.17789, 0.20156].
  materials[M.roof].color = s.expanded ? (s.cold ? [0.143, 0.205, 0.269, 1] : [0.137, 0.183, 0.255, 1]) : [0.12214, 0.17789, 0.20156, 1];
  add('seam', mix(P.navy, P.steel, 0.27));
  add('door', s.expanded ? mix(P.navy, P.charcoal, 0.35) : mix(P.teal, P.navy, 0.60));
  add('entry', s.expanded ? mix(P.navy, P.charcoal, 0.35) : mix(P.teal, P.navy, 0.60));
  add('shutter', s.expanded ? mix(P.navy, P.teal, s.cold ? 0.25 : 0.12) : mix(P.teal, P.navy, s.cold ? 0.57 : 0.40));
  add('sand', P.sand);
  add('steel', mix(P.steel, P.navy, 0.28));
  add('dark', P.charcoal);
  add('rubber', P.charcoal.map(v => v * 0.62));
  add('brass', P.brass);
  add('light', P.butter);
  add('inside', P.ivory);
  add('glass', P.sky);
  materials[M.glass].color[3] = 0.42;
  materials[M.glass].alpha = 'blend';
  add('clay', P.clay);
  add('leaf', mix(P.sage, P.teal, 0.35));
  add('leaf2', P.mint);
  add('wood', [255, 255, 255], { texture: 2 });
  add('floor', [255, 255, 255], { texture: 3 });
  add('sign', [255, 255, 255], { texture: 0 });
  add('labels', [255, 255, 255], { texture: 1 });
  return { M, materials };
}

function plaque(face, M, key, x, y, out, w, h) {
  face.box(M.accent, x, y, out + 0.025, w + 0.07, h + 0.07, 0.05);
  label(face, M, key, x, y, out + 0.055, w, h);
}

function windowBay(face, M, u, y, w, h, cold, detailed) {
  // A real recessed room: liner, shelf, goods and monitor are behind one flat pane.
  face.box(M.inside, u, y, -0.26, w, h, 0.04);
  for (const side of [-1, 1]) {
    face.box(M.trim, u + side * (w / 2 + 0.026), y, -0.075, 0.052, h + 0.104, 0.20);
    face.box(M.trim, u, y + side * (h / 2 + 0.026), -0.075, w, 0.052, 0.20);
  }
  face.box(M.sand, u, y - h / 2 - 0.072, 0, w + 0.18, 0.065, 0.12);
  face.box(M.wood, u, y - h * 0.23, -0.10, w - 0.10, 0.035, 0.23);
  if (detailed) {
    face.box(M.dark, u - w * 0.15, y + h * 0.05, -0.115, w * 0.45, h * 0.44, 0.035);
    label(face, M, cold ? 'screen' : 'ledger', u - w * 0.15, y + h * 0.05, -0.092, w * 0.40, h * 0.36);
    face.box(M.steel, u - w * 0.15, y - h * 0.19, -0.12, 0.03, h * 0.13, 0.07);
  }
  for (let i = 0; i < (detailed ? 2 : 4); i++) {
    const x = u + (detailed ? w * 0.28 + i * 0.09 : -w * 0.30 + i * w * 0.20);
    face.box(i % 2 ? M.secondary : M.brass, x, y - h * 0.08, -0.12, detailed ? 0.065 : w * 0.13, h * 0.23, 0.11);
  }
  // Glass is inset from the frame, with no coplanar backing or texture scratches.
  face.pane(M.glass, u, y, 0.008, w, h);
  face.box(M.accent, u, y, 0.032, 0.032, h, 0.036);
}

function entryDoor(M, s, face) {
  const x = s.entrance.x, z = s.entrance.z, bottom = 0.18, height = 1.60;
  const revealDepth = z - s.front + 0.04;
  // Leaf front is exactly the catalog entrance plane, facing +z.
  box(M.entry, x, bottom + height / 2, z - 0.03, 0.65, height, 0.06);
  for (const side of [-1, 1]) {
    box(M.trim, x + side * 0.365, 1.04, s.front + revealDepth / 2 - 0.01, 0.08, 1.72, revealDepth);
    box(M.brass, x + side * 0.20, 0.98, z + 0.010, 0.014, 1.38, 0.014);
  }
  box(M.trim, x, 1.86, s.front + revealDepth / 2 - 0.01, 0.81, 0.08, revealDepth);
  box(M.brass, x, 0.98, z + 0.010, 0.014, 1.38, 0.014);
  box(M.brass, x + 0.19, 0.99, z + 0.032, 0.035, 0.18, 0.04);
  box(M.brass, x, 0.96, z + 0.028, 0.46, 0.025, 0.025);
  box(M.floor, x, 0.045, z + 0.10, 0.92, 0.09, 0.42, { uv: 0.8 });
  box(M.sand, x, 0.135, z + 0.01, 0.82, 0.09, 0.24);
  const own = facade([x, 0, z], '+z');
  label(own, M, 'open', 0, 1.50, 0.008, 0.37, 0.15);
  // A compact striped awning over the personnel door, attached at the original wall.
  const canopyW = 1.00, canopyD = 0.51;
  for (let i = 0; i < 7; i++) {
    const p = box(i % 2 ? M.trim : M.secondary, x - canopyW / 2 + canopyW / 7 * (i + 0.5), 2.12, s.front + canopyD / 2 - 0.01, canopyW / 7, 0.035, canopyD);
    transform(p, { rotX: 10, about: [x, 2.12, s.front] });
  }
  face.box(M.accent, x, 1.995, 0.49, canopyW, 0.085, 0.04);
  for (const dx of [-0.39, 0.39]) beam(M.steel, [x + dx, 1.97, s.front + 0.015], [x + dx, 2.08, s.front + 0.44], 0.025);
  face.box(M.dark, x, 2.32, 0.09, 0.18, 0.13, 0.18);
  face.box(M.light, x, 2.30, 0.188, 0.13, 0.07, 0.022);
  plaque(face, M, `number${s.cold ? '09' : '08'}${s.expanded ? 'b' : 'a'}`, x, 2.62, 0.005, 0.32, 0.16);
  plaque(face, M, 'hours', x, 2.94, 0.005, 0.76, 0.18);
}

function loadingBays(M, s, front) {
  for (const [i, x] of [-s.bayX, 0, s.bayX].entries()) {
    // Original 1.40 x 1.80 m shutters and their separate raised loading platforms.
    front.box(M.rubber, x, 1.45, 0.055, 1.48, 1.88, 0.08);
    front.box(M.shutter, x, 1.45, 0.105, 1.40, 1.80, 0.08);
    for (const dx of [-0.755, 0.755]) front.box(M.accent, x + dx, 1.45, 0.12, 0.07, 1.95, 0.10);
    front.box(M.accent, x, 2.405, 0.11, 1.59, 0.12, 0.15);
    for (let j = 0; j < 5; j++) front.box(M.trim, x, 0.7175 + j * 0.3625, 0.162, 1.30, 0.035, 0.025);
    front.box(M.brass, x, 0.66, 0.164, 0.28, 0.026, 0.027);
    if (i === 1) {
      // Keep the original loading deck's outer extent, with a low access notch
      // so the original small central door is usable rather than buried in it.
      for (const dx of [-0.6275, 0.6275])
        box(M.floor, x + dx, 0.54, s.front + 0.50, 0.395, 0.18, 0.90, { uv: 1.2 });
      box(M.sand, x, 0.04, s.front + 0.72, 0.86, 0.08, 0.45);
      box(M.sand, x, 0.11, s.front + 0.43, 0.82, 0.06, 0.28);
      box(M.sand, x, 0.16, s.front + 0.20, 0.78, 0.04, 0.22);
    } else box(M.floor, x, 0.54, s.front + 0.50, 1.65, 0.18, 0.90, { uv: 1.2 });
    for (const dx of [-0.57, 0.57]) front.box(M.rubber, x + dx, 0.49, 0.074, 0.13, 0.32, 0.14);
    plaque(front, M, `bay${i + 1}`, x, 2.64, 0.015, 0.38, 0.24);
    // Under-sill platform legs make the 45 cm loading deck read as supported.
    for (const dx of [-0.61, 0.61]) box(M.sand, x + dx, 0.225, s.front + 0.71, 0.16, 0.45, 0.19);
  }
  // Retain the original central small door on the middle shutter.
  front.box(M.door, 0, 0.88, 0.215, 0.72, 1.40, 0.06);
  for (const dx of [-0.40, 0.40]) front.box(M.trim, dx, 0.94, 0.19, 0.08, 1.52, 0.10);
  front.box(M.trim, 0, 1.66, 0.19, 0.88, 0.08, 0.10);
  for (const dx of [-0.216, 0, 0.216]) front.box(M.brass, dx, 0.88, 0.258, 0.014, 1.20, 0.015);
  front.box(M.brass, 0.21, 0.90, 0.282, 0.035, 0.18, 0.040);
}

function roofVents(M, s) {
  const xCenter = s.expanded ? (s.cold ? 3.8608 : 3.622464) : (s.cold ? 3.61 : 3.3972);
  const z = s.expanded ? (s.cold ? -1.465225 : -1.43593) : (s.cold ? -1.48 : -1.4485);
  for (const side of [-1, 1]) {
    const x = side * xCenter, w = 0.90, d = 0.585;
    const corners = [[x - w / 2, z - d / 2], [x + w / 2, z - d / 2], [x + w / 2, z + d / 2], [x - w / 2, z + d / 2]];
    const bottoms = corners.map(([xx, zz]) => roofY(s, xx, zz));
    const top = s.expanded ? Math.min(s.h - 0.06, Math.max(...bottoms) + 0.14) : s.h;
    // Each skirt follows the actual roof slope; the body is never half buried.
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, [xa, za] = corners[i], [xb, zb] = corners[j];
      const normal = i === 0 ? [0, 0, -1] : i === 1 ? [1, 0, 0] : i === 2 ? [0, 0, 1] : [-1, 0, 0];
      mesh(M.trim, [[xa, bottoms[i], za], [xb, bottoms[j], zb], [xb, top - 0.025, zb], [xa, top - 0.025, za]], normal);
    }
    box(M.trim, x, top - 0.0125, z, w, 0.025, d);
    const f = facade([x, 0, z + d / 2], '+z'), low = Math.max(bottoms[2], bottoms[3]) + 0.025;
    const h = top - low - 0.04;
    f.box(M.dark, 0, low + h / 2, 0.005, 0.73, h, 0.010);
    for (let i = 0; i < 3; i++) f.box(M.steel, 0, low + h * (i + 0.5) / 3, 0.016, 0.70, 0.018, 0.015);
  }
}

function rearDoor(M, s, back) {
  back.box(M.door, 0, 1.06, 0.016, 0.78, 1.76, 0.04);
  for (const dx of [-0.43, 0.43]) back.box(M.trim, dx, 1.10, 0.015, 0.08, 1.84, 0.08);
  back.box(M.trim, 0, 2.00, 0.015, 0.94, 0.08, 0.08);
  back.box(M.brass, 0.24, 1.04, 0.051, 0.035, 0.17, 0.035);
  back.box(M.sand, 0, 0.07, 0.020, 0.98, 0.14, 0.22);
  back.box(M.sand, 0, 0.16, 0.005, 0.86, 0.04, 0.18);
  label(back, M, 'staff', 0, 1.64, 0.040, 0.43, 0.16);
  back.box(M.dark, 0, 2.21, 0.018, 0.22, 0.13, 0.10);
  back.box(M.light, 0, 2.19, 0.074, 0.16, 0.07, 0.018);
}

function drain(M, s, x) {
  const z = s.front + 0.072, top = s.top - 0.075;
  cyl(M.accent, x, (top + 0.16) / 2, z, 0.035, top - 0.16);
  for (const y of [0.5, 1.85, top - 0.30]) box(M.steel, x, y, z - 0.019, 0.10, 0.035, 0.13);
  box(M.accent, x, 0.14, z + 0.055, 0.07, 0.075, 0.16);
  box(M.accent, x, top, z - 0.015, 0.12, 0.12, 0.13);
}

function airUnit(M, front, x, y, large) {
  const w = large ? 0.92 : 0.76, h = large ? 0.59 : 0.48;
  front.box(M.inside, x, y, 0.15, w, h, 0.28);
  for (const dx of [-w * 0.35, w * 0.35]) {
    front.box(M.steel, x + dx, y - h / 2 - 0.04, 0.13, 0.045, 0.08, 0.28);
    front.box(M.steel, x + dx, y - h / 2 + 0.065, 0.018, 0.045, 0.24, 0.036);
  }
  const c = front.at(x - w * 0.15, y, 0.300);
  cyl(M.dark, ...c, h * 0.36, 0.022, 'z', 12);
  for (const dy of [-0.11, 0, 0.11]) front.box(M.steel, x - w * 0.15, y + dy, 0.320, h * 0.61, 0.018, 0.016);
  for (const dx of [-0.11, 0, 0.11]) front.box(M.steel, x - w * 0.15 + dx, y, 0.327, 0.016, h * 0.61, 0.016);
  for (let i = 0; i < 4; i++) front.box(M.steel, x + w * 0.32, y - 0.12 + i * 0.08, 0.298, w * 0.19, 0.022, 0.022);
  front.box(M.secondary, x + w * 0.32, y + 0.17, 0.300, 0.12, 0.04, 0.02);
  front.box(M.trim, x + w / 2 + 0.08, y - 0.22, 0.035, 0.05, 0.65, 0.07);
  front.box(M.trim, x + w / 2 + 0.02, y + 0.07, 0.035, 0.16, 0.05, 0.07);
}

function plant(M, x, z, large = false) {
  const r = large ? 0.16 : 0.12, h = large ? 0.31 : 0.24;
  cyl(M.clay, x, h / 2, z, r, h);
  cyl(M.sand, x, h - 0.015, z, r + 0.013, 0.035);
  cyl(M.dark, x, h + 0.002, z, r * 0.83, 0.012);
  for (let i = 0; i < 4; i++) {
    const angle = i * Math.PI / 2, p = soft(i % 2 ? M.leaf : M.leaf2, x + Math.cos(angle) * r * 0.43, h + 0.16, z + Math.sin(angle) * r * 0.43, r * 1.05, 0.24, r * 0.8, 0.025);
    transform(p, { rotY: i * 90, rotZ: i % 2 ? 18 : -18, about: [x, h + 0.08, z] });
  }
}

function bench(M, x, z) {
  const w = 1.02;
  for (const dx of [-0.35, 0.35]) {
    box(M.dark, x + dx, 0.215, z, 0.055, 0.43, 0.31);
    box(M.dark, x + dx, 0.55, z - 0.12, 0.045, 0.64, 0.045);
  }
  for (const dz of [-0.105, 0, 0.105]) soft(M.wood, x, 0.45, z + dz, w, 0.055, 0.085, 0.008);
  for (const y of [0.64, 0.79]) soft(M.wood, x, y, z - 0.135, w, 0.11, 0.045, 0.007);
}

function bin(M, x, z) {
  soft(M.secondary, x, 0.30, z, 0.35, 0.60, 0.33, 0.025);
  box(M.accent, x, 0.615, z, 0.39, 0.055, 0.37);
  box(M.dark, x, 0.48, z + 0.173, 0.19, 0.075, 0.016);
  label(facade([x, 0, z + 0.166], '+z'), M, 'recycle', 0, 0.32, 0.016, 0.26, 0.13);
}

function logistics(M, s, front) {
  const x = s.bayX / 2, z = s.front + 0.50;
  if (s.cold) {
    // Insulated parcel trolley, with its four wheels on the ground.
    for (const dx of [-0.30, 0.30]) for (const dz of [-0.17, 0.17]) {
      cyl(M.rubber, x + dx, 0.060, z + dz, 0.06, 0.045, 'x');
      box(M.steel, x + dx, 0.115, z + dz, 0.03, 0.08, 0.035);
    }
    box(M.steel, x, 0.17, z, 0.75, 0.055, 0.48);
    box(M.inside, x, 0.41, z, 0.61, 0.43, 0.39);
    box(M.secondary, x, 0.64, z, 0.64, 0.045, 0.42);
    for (const dx of [-0.25, 0.25]) box(M.steel, x + dx, 0.53, z - 0.20, 0.025, 0.72, 0.025);
    box(M.steel, x, 0.88, z - 0.20, 0.525, 0.028, 0.028);
    label(facade([x, 0, z + 0.196], '+z'), M, 'cold', 0, 0.42, 0.008, 0.46, 0.20);
    front.box(M.accent, x, 1.42, 0.04, 0.58, 0.50, 0.08);
    label(front, M, 'screen', x, 1.44, 0.087, 0.50, 0.25);
    front.box(M.brass, x + 0.15, 1.27, 0.089, 0.06, 0.055, 0.025);
  } else {
    // Timber pallet and labelled, strapped customs parcels.
    for (const dx of [-0.28, 0.28]) box(M.wood, x + dx, 0.055, z, 0.12, 0.11, 0.43);
    for (const dz of [-0.17, 0, 0.17]) box(M.wood, x, 0.13, z + dz, 0.76, 0.04, 0.13);
    for (const [dx, y, w, h, d] of [[-0.18, 0.32, 0.33, 0.34, 0.35], [0.18, 0.35, 0.30, 0.40, 0.33], [-0.15, 0.61, 0.28, 0.24, 0.29]]) {
      box(M.sand, x + dx, y, z, w, h, d);
      box(M.brass, x + dx, y + h / 2 + 0.004, z, 0.045, 0.008, d);
      box(M.brass, x + dx, y, z + d / 2 + 0.004, 0.045, h, 0.008);
      label(facade([x + dx, 0, z + d / 2 + 0.008], '+z'), M, 'parcel', 0, y, 0.006, w * 0.73, 0.10);
    }
    plaque(front, M, 'bonded', x, 1.38, 0.01, 0.68, 0.30);
  }
}

function receivingDetails(M, s, front, back) {
  if (s.cold) {
    // Rear refrigeration manifold: insulated pipes, a wall cabinet and two valves.
    const x = s.bayX * 1.17;
    back.box(M.inside, x, 1.37, 0.040, 0.56, 0.54, 0.08);
    back.box(M.accent, x, 1.37, 0.089, 0.48, 0.44, 0.018);
    label(back, M, 'screen', x, 1.44, 0.105, 0.40, 0.20);
    for (const dx of [-0.17, 0.17]) {
      back.box(M.steel, x + dx, 0.69, 0.039, 0.045, 0.82, 0.065);
      back.box(M.steel, x + dx, 1.93, 0.039, 0.045, 0.58, 0.065);
      back.box(M.secondary, x + dx, 0.82, 0.080, 0.13, 0.045, 0.035);
      for (const y of [0.39, 2.10]) back.box(M.dark, x + dx, y, 0.020, 0.085, 0.035, 0.04);
    }
  } else {
    // Customs cameras are attached by their plate and arm, well clear of the sign.
    const xs = s.expanded ? [s.left + 0.53, s.right - 0.50] : [s.right - 0.50];
    for (const x of xs) {
      const y = s.expanded ? 3.72 : 3.18;
      front.box(M.steel, x, y, 0.018, 0.13, 0.18, 0.036);
      front.box(M.steel, x, y - 0.035, 0.15, 0.035, 0.045, 0.28);
      front.box(M.inside, x, y + 0.025, 0.27, 0.17, 0.13, 0.26);
      front.box(M.dark, x, y + 0.025, 0.406, 0.12, 0.085, 0.016);
      front.pane(M.glass, x, y + 0.025, 0.423, 0.055, 0.055);
    }
    plaque(back, M, 'ledger', -s.bayX * 0.76, 1.50, 0.005, 0.66, 0.36);
  }
}

export default async function make(row) {
  const s = dimensions(row), { M, materials } = materialsFor(s);
  const front = facade([0, 0, s.front], '+z'), back = facade([0, 0, s.back], '-z');
  const zc = (s.front + s.back) / 2, depth = s.front - s.back;
  // Exact source foundation extent, with no added surrounding paving.
  box(M.floor, 0, 0.10, zc, s.w - (s.expanded ? 0.15 : 0), 0.16, depth + 0.15, { uv: 1.5 });
  const mainHole = { u: s.entrance.x, y: 1.04, w: 0.81, h: 1.72 };
  wall(M.wall, front, s.left, s.right, 0.18, s.top, [mainHole]);
  const backWindows = [-s.bayX * 0.76, s.bayX * 0.76].map(u => ({ u, y: s.expanded ? 2.68 : 2.42, w: 1.12, h: 0.68 }));
  wall(M.wall, back, -s.right, -s.left, 0.18, s.top, [...backWindows, { u: 0, y: 1.06, w: 0.78, h: 1.76 }]);
  for (const win of backWindows) windowBay(back, M, win.u, win.y, win.w, win.h, s.cold, false);
  for (const side of [-1, 1]) {
    const sideFace = facade([side < 0 ? s.left : s.right, 0, 0], side < 0 ? '-x' : '+x');
    const windows = [-2.35, 0.75].map(z => ({ u: side < 0 ? z : -z, y: s.expanded ? 2.55 : 2.30, w: 1.35, h: 0.78 }));
    wall(M.wall, sideFace, side < 0 ? s.back : -s.front, side < 0 ? s.front : -s.back, 0.18, s.top, windows);
    for (const [i, win] of windows.entries()) windowBay(sideFace, M, win.u, win.y, win.w, win.h, s.cold, i === 1);
    sideFace.box(M.accent, side < 0 ? zc : -zc, 0.37, 0.013, depth, 0.25, 0.026);
    sideFace.box(M.secondary, side < 0 ? zc : -zc, 0.52, 0.017, depth, 0.04, 0.034);
  }
  for (const face of [front, back]) {
    // A thin painted plinth retains clear colour without greying the large walls.
    for (const [a, b] of face === front ? [[s.left, s.entrance.x - 0.44], [s.entrance.x + 0.44, s.right]] : [[-s.right, -0.47], [0.47, -s.left]])
      if (b > a) face.box(M.accent, (a + b) / 2, 0.37, 0.013, b - a, 0.25, 0.026);
  }
  warehouseRoof(M, s);
  roofVents(M, s);
  loadingBays(M, s, front);
  entryDoor(M, s, front);
  rearDoor(M, s, back);
  const key = `sign${s.cold ? '09' : '08'}${s.expanded ? 'b' : 'a'}`;
  plaque(front, M, key, 0, s.expanded ? 3.48 : 3.15, 0.015, 4.20, s.expanded ? 0.65 : 0.57);
  for (const x of [s.left + 0.10, s.right - 0.10]) drain(M, s, x);
  airUnit(M, front, s.bayX / 2, s.expanded ? 2.65 : 2.28, s.cold && s.expanded);
  bench(M, -s.bayX / 2, s.front + 0.52);
  bin(M, s.right - 0.25, s.front + 0.48);
  plant(M, s.left + 0.16, s.front + 0.57);
  plant(M, -s.bayX / 2 - 0.65, s.front + 0.55);
  logistics(M, s, front);
  receivingDetails(M, s, front, back);
  plaque(back, M, s.cold ? 'cold' : 'bonded', s.bayX * 0.74, 1.53, 0.005, 0.68, 0.30);
  // Two separate source service blocks behind the bonded warehouses remain separate.
  if (!s.cold) for (const [dx, h] of [[-0.12, 0.32], [0.12, 0.355]])
    box(M.sand, -s.bayX * 1.02 + dx, h / 2, s.back + 0.12, 0.16, h, 0.20);
  compactGeometry();
  return { materials, textures: await sharedTextures(), bake: { strength: 0.15 } };
}
