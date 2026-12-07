// L18 alpine and aquatic conservatories. The original elliptical barrel, cream
// end caps, flower plaque, six front bays and inset entrance remain the landmarks.
import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, tileTexture } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => v / 255), 1];
const css = (c) => `rgb(${c.join(',')})`;
const GLASS = [0.30, 0.585, 0.52, 0.84]; // Clean mint glazing; the plants remain visible behind it.
const DEEP_GREEN = P.teal.map((v, i) => Math.round(v * [0.35, 0.58, 0.36][i]));
const RIB = 0.0432;

function mesh(material, positions, normals, indices, uvs) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < positions.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], positions[i + k]);
    max[k] = Math.max(max[k], positions[i + k]);
  }
  const part = { material, positions, normals, indices, uvs: uvs || positions.flatMap((_, i) => i % 3 === 0 ? [positions[i], positions[i + 2]] : []), box: { min, max } };
  allParts().push(part);
  return part;
}

function quad(material, a, b, c, d, normal) {
  return mesh(material, [...a, ...b, ...c, ...d], [...normal, ...normal, ...normal, ...normal], [0, 1, 2, 0, 2, 3], [0, 1, 1, 1, 1, 0, 0, 0]);
}

function cell(material, x, y, z, w, h, facing, u0, v0, u1, v1) {
  const p = decal(material, x, y, z, w, h, facing);
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

function roofHoop(material, radius, eave, rise, z) {
  // One indexed low-poly extrusion for the complete arch is visually the same
  // rib as sixteen tiny boxes, with far fewer repeated vertices.
  const segments = 16, t = RIB / 2, d = 0.043 / 2;
  const positions = [], normals = [], indices = [];
  const normalAt = (a, sign = 1) => {
    const n = [Math.cos(a) / radius, Math.sin(a) / rise, 0], len = Math.hypot(n[0], n[1]);
    return n.map((v) => sign * v / len);
  };
  const addStrip = (points, ns, order) => {
    const base = positions.length / 3;
    for (let i = 0; i < points.length; i++) for (let j = 0; j < 2; j++) {
      positions.push(...points[i][j]); normals.push(...ns[i][j]);
    }
    for (let i = 0; i < segments; i++) {
      const a = base + i * 2, b = a + 2;
      const q = order(a, b); indices.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  };
  const arc = Array.from({ length: segments + 1 }, (_, i) => {
    const a = Math.PI * i / segments;
    return { a, x: radius * Math.cos(a), y: eave + rise * Math.sin(a) };
  });
  addStrip(arc.map(({ x, y }) => [[x, y + t, z - d], [x, y + t, z + d]]), arc.map(({ a }) => [normalAt(a), normalAt(a)]), (a, b) => [a, b, b + 1, a + 1]);
  addStrip(arc.map(({ x, y }) => [[x, y - t, z + d], [x, y - t, z - d]]), arc.map(({ a }) => [normalAt(a, -1), normalAt(a, -1)]), (a, b) => [a, b, b + 1, a + 1]);
  addStrip(arc.map(({ x, y }) => [[x, y + t, z - d], [x, y - t, z - d]]), arc.map(() => [[0, 0, -1], [0, 0, -1]]), (a, b) => [a, a + 1, b + 1, b]);
  addStrip(arc.map(({ x, y }) => [[x, y + t, z + d], [x, y - t, z + d]]), arc.map(() => [[0, 0, 1], [0, 0, 1]]), (a, b) => [a, b, b + 1, a + 1]);
  for (const end of [0, segments]) {
    const { x, y } = arc[end], base = positions.length / 3, cap = end === 0
      ? [[x, y + t, z - d], [x, y + t, z + d], [x, y - t, z + d], [x, y - t, z - d]]
      : [[x, y + t, z - d], [x, y - t, z - d], [x, y - t, z + d], [x, y + t, z + d]];
    const n = end === 0 ? [1, 0, 0] : [-1, 0, 0];
    for (const p of cap) { positions.push(...p); normals.push(...n); }
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return mesh(material, positions, normals, indices);
}

// Every variant embeds these same four small images; panes and large walls have
// flat colours, with no glass streak/noise texture.
async function sharedTextures() {
  const text = (x, y, s, content, fill = css(P.navy)) => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" text-anchor="middle" fill="${fill}">${content}</text>`;
  const names = ['고산식물 온실', '수생식물 온실'];
  const captions = ['바위틈에 피는 작은 정원', '수련 · 연꽃 · 습지 식물'];
  const identity = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">${names.map((name, i) => `<rect x="2" y="${i * 64 + 2}" width="252" height="60" rx="5" fill="${css(DEEP_GREEN)}" stroke="${css(P.sage)}" stroke-width="3"/>${text(154, i * 64 + 30, 25, name, css(P.ivory))}${text(154, i * 64 + 50, 11, captions[i], css(P.cream))}`).join('')}</svg>`;
  const labels = ['관람중', '18-04', '18-05', '관리실', '빗물 재사용', '식물 관찰', '분리수거', '어서오세요'];
  let atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="${css(P.ivory)}"/>`;
  labels.forEach((s, i) => {
    const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
    atlas += `<rect x="${x + 2}" y="${y + 3}" width="60" height="58" rx="5" fill="${css(i % 2 ? P.butter : P.mint)}"/>${text(x + 32, y + 37, s.length > 4 ? 10 : 14, s)}`;
  });
  for (let i = 0; i < 2; i++) {
    const x = i * 128;
    atlas += `<rect x="${x + 4}" y="132" width="120" height="120" rx="5" fill="${css(P.cream)}" stroke="${css(P.teal)}" stroke-width="3"/>${text(x + 64, 153, 16, i ? '수생 식물' : '고산 식물')}`;
    if (i) {
      atlas += `<ellipse cx="${x + 64}" cy="210" rx="47" ry="22" fill="${css(P.sky)}"/><path d="M${x + 23} 211 Q${x + 62} 175 ${x + 71} 211 Q${x + 66} 225 ${x + 23} 211" fill="${css(P.teal)}"/>`;
      for (let j = -2; j <= 2; j++) atlas += `<ellipse cx="${x + 68 + j * 5}" cy="${198 + Math.abs(j) * 3}" rx="7" ry="14" transform="rotate(${j * 25} ${x + 68 + j * 5} ${198 + Math.abs(j) * 3})" fill="${css(j % 2 ? P.blush : P.lilac)}"/>`;
    } else {
      atlas += `<path d="M${x + 20} 224 L${x + 50} 184 L${x + 76} 218 L${x + 103} 193 L${x + 116} 227 Z" fill="${css(P.sand)}"/>`;
      for (let j = 0; j < 4; j++) atlas += `<path d="M${x + 28 + j * 23} 218 V${182 + j % 2 * 12}" stroke="${css(P.teal)}" stroke-width="3"/><circle cx="${x + 28 + j * 23}" cy="${182 + j % 2 * 12}" r="8" fill="${css(j % 2 ? P.blush : P.butter)}"/>`;
    }
    atlas += text(x + 64, 242, 10, i ? '물 위에 피는 정원' : '바람과 돌의 정원');
  }
  atlas += '</svg>';
  return [await drawing(identity, 256, 128), await drawing(atlas, 256, 256), await woodTexture('pine', { size: 128, marks: false }), await tileTexture(P.sand, { size: 128, count: 4, grout: P.cream })];
}

function leaf(material, x, y, z, length, width, angle = 0, tilt = 0) {
  const p = quad(material, [0, 0, 0], [width / 2, length * 0.42, 0.025], [0, length, 0], [-width / 2, length * 0.42, 0.025], [0, 0, 1]);
  const back = quad(material, [-width / 2, length * 0.42, 0.025], [0, length, 0], [width / 2, length * 0.42, 0.025], [0, 0, 0], [0, 0, -1]);
  for (const part of [p, back]) {
    transform(part, { rotZ: tilt });
    transform(part, { rotY: angle, move: [x, y, z] });
  }
}

function flower(M, x, y, z, size, water = false) {
  for (let i = 0; i < 5; i++) {
    const angle = i * 72;
    const p = quad(M.petal, [-size * 0.16, 0, 0], [0, size * 0.78, 0.02], [size * 0.16, 0, 0], [0, -size * 0.12, 0], [0, 0, -1]);
    transform(p, { rotZ: angle, rotX: water ? -62 : -12, move: [x, y, z] });
    const q = quad(M.petal, [0, -size * 0.12, 0], [size * 0.16, 0, 0], [0, size * 0.78, 0.02], [-size * 0.16, 0, 0], [0, 0, 1]);
    transform(q, { rotZ: angle, rotX: water ? -62 : -12, move: [x, y, z] });
  }
  cylinder(M.gold, x, y, z + (water ? 0 : 0.026), size * 0.19, 0.025, { axis: water ? 'y' : 'z', seg: 8, res: 5 });
}

function pot(M, x, z, scale = 1, alpine = true, base = 0) {
  const r = 0.135 * scale, top = base + 0.25 * scale;
  cylinder(M.pot, x, base + 0.125 * scale, z, r, 0.25 * scale, { seg: 8, caps: false, res: 5 });
  cylinder(M.potRim, x, top - 0.025 * scale, z, r + 0.015, 0.05 * scale, { seg: 8, caps: false, res: 5 });
  cylinder(M.soil, x, top - 0.012, z, r - 0.016, 0.014, { seg: 8, res: 5 });
  for (let j = 0; j < (alpine ? 5 : 7); j++) leaf(j % 2 ? M.green : M.leaf, x, top, z, (alpine ? 0.23 : 0.51) * scale, 0.09 * scale, j * 137, (j % 3 - 1) * 24);
  if (alpine) {
    box(M.green, x, top + 0.18 * scale, z, 0.016, 0.36 * scale, 0.016);
    flower(M, x, top + 0.36 * scale, z, 0.13 * scale);
  }
}

function waterBowl(M, x, z, scale = 1) {
  const r = 0.23 * scale, h = 0.21;
  cylinder(M.pot, x, h / 2, z, r, h, { seg: 12, caps: false, res: 5 });
  cylinder(M.potRim, x, h - 0.025, z, r + 0.014, 0.05, { seg: 12, caps: false, res: 5 });
  cylinder(M.water, x, h - 0.008, z, r - 0.022, 0.008, { seg: 12, res: 5 });
  for (const s of [-1, 1]) {
    cylinder(M.green, x + s * r * 0.35, h + 0.006, z, r * 0.38, 0.009, { seg: 8, res: 5 });
    flower(M, x + s * r * 0.30, h + 0.055, z - s * 0.045, 0.10, true);
  }
}

function bench(M, x, z, width = 1.25) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * (width / 2 - 0.12), 0.20, z, 0.055, 0.40, 0.18);
    box(M.dark, x + s * (width / 2 - 0.12), 0.53, z - 0.095, 0.04, 0.50, 0.04);
  }
  for (const dz of [-0.065, 0.035]) box(M.wood, x, 0.42, z + dz, width, 0.055, 0.085, { uv: 1 });
  for (const y of [0.61, 0.75]) box(M.wood, x, y, z - 0.095, width, 0.10, 0.04, { uv: 1 });
}

function guide(M, x, z, aquatic, B) {
  const y = B ? 1.20 : 1.04;
  for (const s of [-1, 1]) box(M.dark, x + s * 0.23, y / 2, z - 0.025, 0.035, y, 0.035);
  roundedBox(M.trim, x, y, z, 0.66, 0.69, 0.045, 0.025, { seg: 1, res: 2 });
  cell(M.labels, x, y, z + 0.028, 0.60, 0.62, '+z', aquatic ? 0.5 : 0, 0.5, aquatic ? 1 : 0.5, 1);
}

function windowBox(M, W, z, aquatic, B) {
  // Shallow wall-mounted specimen boxes fit under the original 10 cm eave.
  // Leaves face the street and stand in soil rather than intersecting the pane.
  const x = W / 2 - 0.06, len = B ? 1.26 : 1.12, soil = 0.825;
  box(M.pot, x, 0.74, z, 0.12, 0.16, len);
  box(M.soil, x, 0.821, z, 0.085, 0.008, len - 0.065);
  box(M.potRim, W / 2 - 0.012, 0.82, z, 0.024, 0.075, len);
  for (const s of [-1, 1]) {
    box(M.potRim, x, 0.82, z + s * (len / 2 - 0.016), 0.12, 0.075, 0.032);
    box(M.trim, W / 2 - 0.07, 0.63, z + s * (len / 2 - 0.13), 0.14, 0.06, 0.05);
  }
  const count = aquatic ? 5 : 3;
  for (let j = 0; j < count; j++) {
    const pz = z - len * 0.33 + len * 0.66 * j / (count - 1);
    if (aquatic) {
      for (const tilt of [-16, 6, 22]) leaf(j % 2 ? M.green : M.leaf, x, soil, pz, 0.38 + j % 2 * 0.13, 0.055, 90, tilt);
    } else {
      box(M.green, x, soil + 0.15, pz, 0.014, 0.30, 0.014);
      for (const tilt of [-32, 32]) leaf(M.green, x, soil, pz, 0.23, 0.095, 90, tilt);
      // A compact five-petal flower; these are raised geometry, not glass art.
      const start = allParts().length;
      for (let i = 0; i < 5; i++) {
        const p = quad(M.petal, [-0.024, 0, 0], [0, 0.080, 0.008], [0.024, 0, 0], [0, -0.012, 0], [0, 0, -1]);
        const q = quad(M.petal, [0, -0.012, 0], [0.024, 0, 0], [0, 0.080, 0.008], [-0.024, 0, 0], [0, 0, 1]);
        for (const part of [p, q]) transform(part, { rotZ: i * 72 });
      }
      box(M.gold, 0, 0, 0.012, 0.035, 0.035, 0.018);
      for (const part of allParts().slice(start)) transform(part, { rotY: 90, move: [x, soil + 0.30, pz] });
    }
  }
}

function interiorBeds(M, front, aquatic, B) {
  // Low growing beds sit behind the glazing, flanking a clear visitor path.
  const xs = [-1, 1].map((s) => s * (B ? 2.18 : 2.02));
  const zs = [front - 1.25, front - 4.35];
  for (const x of xs) for (const z of zs) {
    box(M.pot, x, 0.32, z, 1.10, 0.28, 1.18);
    box(M.potRim, x, 0.465, z, 1.15, 0.035, 1.23);
    if (aquatic) {
      box(M.water, x, 0.488, z, 0.98, 0.012, 1.06);
      for (const s of [-1, 0, 1]) {
        const px = x + s * 0.27, pz = z + (s % 2 ? 0.18 : -0.22);
        cylinder(M.green, px, 0.505, pz, 0.17, 0.018, { seg: 10, res: 5 });
        leaf(M.leaf, px, 0.505, pz, 0.32, 0.075, s * 31, -18);
        leaf(M.green, px, 0.505, pz, 0.26, 0.07, 90 + s * 27, 12);
      }
      for (const s of [-1, 1]) {
        const px = x + s * 0.33;
        box(M.green, px, 0.78, z + 0.20, 0.018, 0.56, 0.018);
        leaf(M.leaf, px, 0.50, z + 0.20, 0.68, 0.075, s * 20, s * 12);
      }
      flower(M, x, 0.70, z, 0.15, true);
    } else {
      box(M.soil, x, 0.487, z, 0.98, 0.018, 1.06);
      for (const s of [-1, 0, 1]) {
        const px = x + s * 0.29, pz = z + (s % 2 ? 0.18 : -0.20);
        for (const a of [-24, 0, 24]) leaf(s % 2 ? M.green : M.leaf, px, 0.50, pz, 0.52 + (s === 0 ? 0.16 : 0), 0.09, a, a * 0.55);
        box(M.green, px, 0.90, pz, 0.014, 0.80, 0.014);
      }
      cylinder(M.stone, x + 0.37, 0.55, z + 0.34, 0.11, 0.12, { seg: 7, res: 5 });
      flower(M, x, 1.30, z, 0.16, false);
    }
  }
  // A subdued tile walk preserves a legible open aisle through the room.
  box(M.stone, 0, 0.194, front - 3.0, 0.92, 0.025, 5.95);
  for (let i = 0; i < 8; i++) box(M.tile, 0, 0.211, front - 0.56 - i * 0.70, 0.80, 0.012, 0.56, { uv: 0.60 });
}

function endCap(material, radius, eave, rise, z, facing) {
  const positions = [0, eave, z], normals = [0, 0, facing], indices = [];
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI * i / 16;
    positions.push(radius * Math.cos(a), eave + rise * Math.sin(a), z);
    normals.push(0, 0, facing);
    if (i) indices.push(...(facing > 0 ? [0, i, i + 1] : [0, i + 1, i]));
  }
  mesh(material, positions, normals, indices);
}

function roof(M, W, H, eave, front, back, B) {
  const radius = W / 2, rise = H - RIB / 2 - eave;
  // Sixteen low-poly glazed strips preserve the original half-ellipse exactly.
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * i / 16, b = Math.PI * (i + 1) / 16;
    const x0 = radius * Math.cos(a), y0 = eave + rise * Math.sin(a), x1 = radius * Math.cos(b), y1 = eave + rise * Math.sin(b);
    const nx = Math.cos((a + b) / 2) / radius, ny = Math.sin((a + b) / 2) / rise, len = Math.hypot(nx, ny);
    quad(M.glass, [x0, y0, front], [x0, y0, back], [x1, y1, back], [x1, y1, front], [nx / len, ny / len, 0]);
  }
  endCap(M.fascia, radius, eave, rise, front + 0.001, 1);
  endCap(M.fascia, radius, eave, rise, back + 0.001, -1);
  const hoops = B ? 7 : 6;
  for (let j = 0; j < hoops; j++) {
    const z = back + 0.075 + (front - back - 0.15) * j / (hoops - 1);
    roofHoop(M.frame, radius, eave, rise, z);
  }
  box(M.frame, 0, H - RIB / 2, (front + back) / 2, RIB, RIB, front - back);
  for (const s of [-1, 1]) {
    box(M.trim, s * (radius - 0.035), eave - 0.065, (front + back) / 2, 0.07, 0.11, front - back);
  }
}

function serviceDetails(M, W, eave, front, back, B, aquatic) {
  // Back-wall cooling unit and connected brackets, inside the existing eave.
  const z = back + 0.115, x = B ? -2.55 : -2.10;
  roundedBox(M.ivory, x, 1.10, z, 0.72, 0.44, 0.22, 0.025, { seg: 1, res: 2 });
  cylinder(M.dark, x - 0.13, 1.10, back + 0.0075, 0.145, 0.010, { axis: 'z', seg: 12, res: 5 });
  for (let i = 0; i < 5; i++) box(M.steel, x - 0.13, 1.00 + i * 0.05, back + 0.0035, 0.30, 0.012, 0.005);
  for (let i = 0; i < 4; i++) box(M.trim, x + 0.22, 1.01 + i * 0.06, back + 0.0035, 0.16, 0.014, 0.005);
  for (const dx of [-0.25, 0.25]) box(M.dark, x + dx, 0.86, back + 0.12, 0.045, 0.05, 0.22);
  // Slim original-size gutter/downpipe. The pipe sits against the side glass.
  const pipeX = W / 2 - 0.06, pipeZ = back + 0.40;
  cylinder(M.trim, pipeX, (eave + 0.05) / 2, pipeZ, 0.028, eave - 0.15, { seg: 8, res: 5 });
  for (const y of [0.42, 1.65]) box(M.frame, pipeX - 0.025, y, pipeZ, 0.065, 0.045, 0.06);
  cylinder(M.trim, pipeX - 0.06, 0.10, pipeZ, 0.028, 0.12, { axis: 'x', seg: 8, res: 5 });
  // Small rainwater barrel at the back, not a new rooftop silhouette.
  cylinder(M.trim, W / 2 - 0.57, 0.40, back + 0.115, 0.10, 0.80, { seg: 10, res: 5 });
  cylinder(M.frame, W / 2 - 0.57, 0.81, back + 0.115, 0.11, 0.025, { seg: 10, res: 5 });
  cell(M.labels, W / 2 - 0.57, 0.47, back + 0.012, 0.17, 0.20, '-z', 0, 0.25, 0.25, 0.5);
  box(M.gold, W / 2 - 0.57, 0.14, back + 0.035, 0.05, 0.06, 0.07);
  // A real framed rear staff door and step, never a flat panel.
  const rearX = B ? 0.65 : 0.2, rearFace = back + 0.21;
  for (const s of [-1, 1]) box(M.frame, rearX + s * 0.43, 0.99, rearFace - 0.015, 0.065, 1.74, 0.06);
  box(M.frame, rearX, 1.86, rearFace - 0.015, 0.925, 0.065, 0.06);
  box(M.door, rearX, 0.99, rearFace - 0.004, 0.80, 1.68, 0.035);
  box(M.glass, rearX, 1.37, rearFace - 0.028, 0.58, 0.60, 0.02);
  box(M.frame, rearX, 1.05, rearFace - 0.043, 0.62, 0.045, 0.025);
  box(M.gold, rearX + 0.28, 0.92, rearFace - 0.052, 0.035, 0.17, 0.035);
  box(M.stone, rearX, 0.055, back + 0.115, 1.02, 0.11, 0.23);
  cell(M.labels, rearX, 1.72, rearFace - 0.029, 0.32, 0.15, '-z', 0.75, 0, 1, 0.25);
  // Rear high vents keep the roof unobstructed and retain the original height.
  const vents = B ? [-1.15, 1.8] : [1.65];
  for (const vx of vents) {
    box(M.trim, vx, eave - 0.37, back + 0.204, 0.74, 0.40, 0.055);
    for (let j = 0; j < 4; j++) box(M.frame, vx, eave - 0.51 + j * 0.09, back + 0.169, 0.65, 0.045, 0.025);
  }
  // Nursery shelf stands wholly outside the rear glass, under the existing eave.
  const shelfX = B ? 2.12 : 1.80, shelfZ = back + 0.11;
  box(M.wood, shelfX, 0.66, shelfZ, 1.48, 0.06, 0.16);
  for (const dx of [-0.56, 0.56]) {
    box(M.dark, shelfX + dx, 0.33, shelfZ, 0.045, 0.66, 0.045);
    box(M.dark, shelfX + dx, 0.62, back + 0.175, 0.045, 0.045, 0.12);
  }
  for (const dx of [-0.48, 0, 0.48]) pot(M, shelfX + dx, shelfZ, aquatic ? 0.46 : 0.58, !aquatic, 0.69);
}

async function greenhouse(row, aquatic) {
  const { w: W, d: D, h: H } = row, B = /(?:·\s*B\s*·)|-b-/.test(row.name + row.short);
  const materials = [], textures = await sharedTextures(), M = {};
  const color = (key, value) => M[key] = materials.push({ name: key, color: rgb(value) }) - 1;
  M.glass = materials.push({ name: 'Clean translucent mint greenhouse glazing', color: GLASS, alpha: 'blend' }) - 1;
  color('frame', B ? aquatic ? P.lilac : P.peach : P.cream);
  color('fascia', B ? (aquatic ? [222, 206, 176] : [238, 214, 178]) : [236, 222, 186]);
  color('trim', B ? aquatic ? P.teal : P.clay : P.teal);
  color('dark', P.navy); color('ivory', P.ivory); color('steel', P.steel);
  color('door', DEEP_GREEN); color('doorPanel', P.teal.map((v) => Math.round(v * 0.36)));
  color('gold', P.brass); color('stone', P.sand); color('pot', B ? P.peach : P.clay);
  color('potRim', B ? P.clay : P.peach); color('soil', P.charcoal);
  color('green', P.teal); color('leaf', P.sage); color('petal', aquatic ? B ? P.blush : P.lilac : B ? P.blush : P.butter);
  color('water', P.sky);
  M.identity = materials.push({ name: 'Shared Korean greenhouse names', texture: 0 }) - 1;
  M.labels = materials.push({ name: 'Shared botanical guide and neighbourhood labels', texture: 1 }) - 1;
  M.wood = materials.push({ name: 'Shared pine benches and nursery shelf', texture: 2 }) - 1;
  M.tile = materials.push({ name: 'Shared entrance tiles', texture: 3 }) - 1;
  const front = D / 2 - 0.34, back = -D / 2, eave = H - 1.3216;
  const wallW = W - 0.20, wallBack = back + 0.235, wallFront = front - 0.10, wallH = eave - 0.18;
  // The slab is confined to the original building, with only the original step
  // extending to the catalog entrance edge. No surrounding paved base.
  box(M.stone, 0, 0.09, (back + 0.025 + front + 0.025) / 2, W - 0.05, 0.18, front - back);
  box(M.tile, row.entrance.x, 0.07, D / 2 - 0.17, 1.18, 0.14, 0.34, { uv: 0.68 });
  box(M.stone, row.entrance.x, 0.035, D / 2 - 0.035, 1.28, 0.07, 0.07);
  // Clean mint glass panes sit behind the independent frame grid.
  for (const s of [-1, 1]) box(M.glass, s * (W / 2 - 0.125), 0.18 + wallH / 2, (wallFront + wallBack) / 2, 0.05, wallH, wallFront - wallBack);
  const sideWidth = wallW / 2 - 0.54;
  for (const s of [-1, 1]) box(M.glass, s * (0.54 + sideWidth / 2), 0.18 + wallH / 2, wallFront - 0.015, sideWidth, wallH, 0.05);
  box(M.glass, 0, (2.02 + eave) / 2, wallFront - 0.015, 1.08, eave - 2.02, 0.05);
  box(M.glass, 0, 0.18 + wallH / 2, wallBack + 0.015, wallW, wallH, 0.05);
  // A very thin front reveal connects the entrance projection to the facade.
  for (const s of [-1, 1]) box(M.frame, s * 0.57, 1.08, (wallFront + row.entrance.z) / 2, 0.065, 1.85, row.entrance.z - wallFront);
  const bays = B ? 5 : 4;
  for (const s of [-1, 1]) {
    for (let i = 0; i <= bays; i++) {
      const z = wallBack + (wallFront - wallBack) * i / bays;
      box(M.frame, s * (W / 2 - 0.105), 0.18 + wallH / 2, z, 0.065, wallH, 0.055);
    }
    for (const y of [0.23, 1.15, eave - 0.04]) box(M.frame, s * (W / 2 - 0.105), y, (wallBack + wallFront) / 2, 0.065, 0.048, wallFront - wallBack);
  }
  for (const z of [wallFront + 0.025, wallBack - 0.026]) {
    for (let i = 0; i <= 6; i++) {
      const x = -wallW / 2 + wallW * i / 6;
      if (i === 3) { box(M.frame, x, (2.02 + eave) / 2, z, 0.05, eave - 2.02, 0.06); continue; }
      box(M.frame, x, 0.18 + wallH / 2, z, 0.055, wallH, 0.06);
    }
    box(M.frame, 0, eave - 0.04, z, wallW, 0.065, 0.06);
    for (const s of [-1, 1]) box(M.frame, s * (0.57 + (wallW / 2 - 0.57) / 2), 1.15, z, wallW / 2 - 0.57, 0.045, 0.06);
  }
  roof(M, W, H, eave, front, back, B);
  // Main double entrance is exactly row.entrance, facing +z.
  const doorZ = row.entrance.z, doorX = row.entrance.x;
  box(M.frame, doorX, 1.075, doorZ - 0.025, 1.02, 1.79, 0.05);
  for (const s of [-1, 1]) {
    const leafX = doorX + s * 0.22;
    box(M.door, leafX, 1.075, doorZ + 0.014, 0.425, 1.66, 0.035);
    box(M.doorPanel, leafX, 0.99, doorZ + 0.035, 0.31, 0.48, 0.012);
    box(M.doorPanel, leafX, 1.53, doorZ + 0.035, 0.31, 0.48, 0.012);
  }
  for (const dx of [-0.49, 0, 0.49]) box(M.frame, doorX + dx, 1.075, doorZ + 0.043, dx ? 0.055 : 0.026, 1.79, 0.028);
  for (const y of [0.19, 0.54, 1.97]) box(M.frame, doorX, y, doorZ + 0.043, 1.06, 0.055, 0.028);
  for (const s of [-1, 1]) {
    const handleX = doorX + s * 0.075;
    box(M.gold, handleX, 1.02, doorZ + 0.062, 0.024, 0.22, 0.028);
    box(M.gold, handleX, 0.92, doorZ + 0.053, 0.07, 0.026, 0.025);
    box(M.gold, handleX, 1.12, doorZ + 0.053, 0.07, 0.026, 0.025);
  }
  cell(M.labels, doorX - 0.22, 1.48, doorZ + 0.059, 0.29, 0.19, '+z', 0, 0, 0.25, 0.25);
  // Small fabric rain hood below, not in place of, the original flower plaque.
  const hoodBack = wallFront + 0.025;
  box(M.trim, 0, 2.025, (hoodBack + doorZ + 0.08) / 2, 1.25, 0.055, doorZ + 0.08 - hoodBack);
  for (let i = 0; i < 8; i++) box(i % 2 ? M.ivory : M.frame, -0.546875 + i * 0.15625, 2.058, (hoodBack + doorZ + 0.08) / 2, 0.15625, 0.012, doorZ + 0.08 - hoodBack);
  for (const dx of [-0.70, 0.70]) box(M.trim, dx, 2.42, front - 0.045, 0.08, 0.22, 0.13);
  roundedBox(M.trim, 0, 2.42, front + 0.045, 2.14, 0.62, 0.10, 0.035, { seg: 1, res: 3 });
  cell(M.identity, 0, 2.42, front + 0.101, 2.04, 0.51, '+z', 0, aquatic ? 0.5 : 0, 1, aquatic ? 1 : 0.5);
  // Retain the raised five-petal flower in the original sign position.
  const emblem = { ...M, petal: M.ivory };
  flower(emblem, -0.81, 2.43, front + 0.139, 0.22);
  box(M.green, -0.81, 2.26, front + 0.146, 0.016, 0.20, 0.018);
  // Lamp and number are bracketed directly to the front glazing frame.
  box(M.dark, 0.79, 1.97, front - 0.005, 0.10, 0.17, 0.20);
  box(M.dark, 0.79, 2.07, front + 0.10, 0.035, 0.035, 0.21);
  roundedBox(M.gold, 0.79, 2.015, front + 0.19, 0.17, 0.12, 0.13, 0.022, { seg: 1, res: 2 });
  box(M.ivory, 0.79, 1.96, front + 0.19, 0.13, 0.025, 0.10);
  box(M.trim, 0.91, 1.50, front - 0.015, 0.40, 0.22, 0.15);
  cell(M.labels, 0.91, 1.50, front + 0.066, 0.36, 0.18, '+z', aquatic ? 0.5 : 0.25, 0, aquatic ? 0.75 : 0.5, 0.25);
  if (B) {
    // Taller B houses have an additional botanical observation badge.
    const x = -W / 2 + 1.15;
    box(M.trim, x, 2.79, wallFront + 0.04, 0.78, 0.25, 0.08);
    cell(M.labels, x, 2.79, wallFront + 0.085, 0.68, 0.20, '+z', 0.25, 0.25, 0.5, 0.5);
  }
  // Front furnishings fit in the original 34 cm entrance setback.
  const streetZ = D / 2 - 0.15;
  bench(M, -W / 2 + 1.15, streetZ, B ? 1.40 : 1.22);
  guide(M, W / 2 - 1.10, D / 2 - 0.12, aquatic, B);
  if (aquatic) {
    waterBowl(M, -1.36, D / 2 - 0.25, 0.83);
    waterBowl(M, 1.64, D / 2 - 0.25, 0.83);
    pot(M, W / 2 - 0.40, D / 2 - 0.18, 0.78, false);
  } else {
    for (const x of [-1.35, 1.45, W / 2 - 0.40]) pot(M, x, D / 2 - 0.17, x > 2 ? 0.9 : 0.78);
  }
  // A covered bin beside the information stand.
  const binX = W / 2 - 1.73;
  roundedBox(M.trim, binX, 0.25, D / 2 - 0.15, 0.22, 0.50, 0.24, 0.018, { seg: 1, res: 2 });
  box(M.frame, binX, 0.515, D / 2 - 0.15, 0.25, 0.035, 0.26);
  box(M.dark, binX, 0.43, D / 2 - 0.025, 0.13, 0.055, 0.012);
  for (const z of [front - 1.27, front - 4.60]) windowBox(M, W, z, aquatic, B);
  interiorBeds(M, front, aquatic, B);
  serviceDetails(M, W, eave, front, back, B, aquatic);
  return { materials, textures, bake: { strength: 0.15 } };
}

export async function makeAlpine(row) { return greenhouse(row, false); }
export async function makeAquatic(row) { return greenhouse(row, true); }
