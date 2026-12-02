// School support staff: preserve each source figure and its own vertex-colour
// palette, then add small uniform, clipboard and catering details in place.
import { allParts, box, roundedBox, decal } from '../../kit.mjs';
import { drawing } from '../../style.mjs';
import { readOriginal, sourcePart } from './_bundle-prp191-source.mjs';

const detail = { seg: 1, res: 0.12, uv: 0.08 };
const rgb8 = (c) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * 255))));
const key = (c) => rgb8(c).join('/');
const hex = (c) => `#${rgb8(c).map((v) => v.toString(16).padStart(2, '0')).join('')}`;

function makeLabel(title, subtitle, paper, ink) {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="320" height="140">
    <rect x="2" y="2" width="316" height="136" rx="16" fill="${hex(paper)}"/>
    <rect x="7" y="7" width="306" height="126" rx="12" fill="none" stroke="${hex(ink)}" stroke-width="4"/>
    <path d="M28 70h34m196 0h34" stroke="${hex(ink)}" stroke-width="3" stroke-linecap="round"/>
    <text x="160" y="59" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="43" fill="${hex(ink)}">${title}</text>
    <text x="160" y="103" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${hex(ink)}">${subtitle}</text>
  </svg>`, 256, 112);
}

function boundsOf(points) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 3) for (let k = 0; k < 3; k++) {
    min[k] = Math.min(min[k], points[i + k]);
    max[k] = Math.max(max[k], points[i + k]);
  }
  return { min, max };
}

function fitCatalog(row) {
  const parts = allParts().filter((p) => !p.decal);
  const min = [0, 1, 2].map((k) => Math.min(...parts.map((p) => p.box.min[k])));
  const max = [0, 1, 2].map((k) => Math.max(...parts.map((p) => p.box.max[k])));
  const scale = [row.w / (max[0] - min[0]), row.h / (max[1] - min[1]), row.d / (max[2] - min[2])];
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of allParts()) {
    for (let i = 0; i < part.positions.length; i += 3) for (let k = 0; k < 3; k++) {
      part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
    }
    for (let i = 0; i < part.normals.length; i += 3) {
      const n = [0, 1, 2].map((k) => part.normals[i + k] / scale[k]);
      const length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) part.normals[i + k] = n[k] / length;
    }
    part.box = boundsOf(part.positions);
  }
  return parts.reduce((n, p) => n + p.positions.length / 3, 0);
}

export default async function make(row) {
  const components = readOriginal(row.short).components;
  const materials = [], materialMap = new Map();
  const mat = (color) => {
    const k = key(color);
    if (!materialMap.has(k)) {
      materialMap.set(k, materials.length);
      materials.push({ name: `source vertex colour ${k}`, color: [...color, 1] });
    }
    return materialMap.get(k);
  };
  const colorOf = (target) => {
    const component = components.find((c) => key(c.color) === target.join('/'));
    if (!component) throw new Error(`${row.short}: original palette is missing ${target.join('/')}`);
    return component.color;
  };
  const exact = (component) => mat(component.color);
  for (const c of components) allParts().push(sourcePart(c, exact(c)));

  const ivoryC = colorOf([218, 204, 175]);
  const slateC = colorOf([85, 109, 118]);
  const stitch = mat(ivoryC), hardware = mat(slateC);
  const textureIndex = 0;
  const labelMat = materials.length;
  materials.push({ name: 'Korean school staff label', texture: textureIndex });
  const role = row.short.includes('school-administrator') ? 'administrator'
    : row.short.includes('school-kitchen-worker') ? 'kitchen' : 'librarian';
  const variant = row.short.includes('-002-') ? 1 : 0;
  const labelNames = role === 'administrator'
    ? [['학교 운영', '교직원 안내'], ['안전 안내', '학교 지원']]
    : role === 'kitchen'
      ? [['급식 조리', '위생 점검'], ['급식실', '안전 안내']]
      : [['대출 안내', '책과 함께'], ['도서관', '반납함 확인']];
  const textures = [await makeLabel(...labelNames[variant], ivoryC, slateC)];

  const small = (material, x, y, z, w, h, d, radius = 0) => {
    if (radius > 0) return roundedBox(material, x, y, z, w, h, d, radius, detail);
    return box(material, x, y, z, w, h, d, detail);
  };
  const torso = components.filter((c) => c.size[0] > 0.30 && c.size[1] > 0.36 && c.size[2] > 0.12
    && c.center[1] > 0.85 && c.center[1] < 1.4).sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  const pantsColor = components.find((c) => c.center[1] < 0.2 && c.size[0] > 0.1 && c.size[1] < 0.14)?.color;

  // Fine double stitching follows the original sleeve cuffs, including the
  // bent-arm poses; the uniform fabric colour remains on every source surface.
  const cuffParts = components.filter((c) => key(c.color) === key(torso.color)
    && Math.abs(c.center[0] - torso.center[0]) > 0.15
    && c.center[1] > 0.92 && c.center[1] < 1.34
    && c.size[0] > 0.075 && c.size[0] < 0.13
    && c.size[1] > 0.085 && c.size[1] < 0.15);
  for (const cuff of cuffParts) for (const side of [-1, 1]) {
    small(stitch, cuff.center[0], cuff.center[1] + side * cuff.size[1] * 0.27, cuff.max[2] + 0.001,
      cuff.size[0] * 0.68, 0.002, 0.0015);
  }

  // Shoe laces and a narrow sole accent add finish without changing the feet.
  if (pantsColor) {
    const shoes = components.filter((c) => key(c.color) === key(pantsColor) && c.center[1] < 0.15
      && c.size[0] > 0.10 && c.size[1] < 0.14 && c.size[2] > 0.12);
    for (const shoe of shoes) {
      for (let i = 0; i < 2; i++) small(stitch, shoe.center[0], shoe.max[1] - 0.026,
        shoe.max[2] - 0.066 + i * 0.024, shoe.size[0] * 0.34, 0.003, 0.003);
      small(hardware, shoe.center[0], shoe.min[1] + 0.008, shoe.max[2] - 0.017,
        shoe.size[0] * 0.54, 0.0025, 0.004);
    }
  }

  if (role === 'administrator' || role === 'librarian') {
    // The original held ivory board/clipboard remains in place. A restrained
    // frame, top clip, corner studs and printed Korean title clarify its use.
    const board = components.filter((c) => key(c.color) === key(ivoryC)
      && c.size[0] > 0.29 && c.size[1] > 0.20 && c.size[2] < 0.07
      && c.center[1] > 0.72 && c.center[1] < 1.35)
      .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
    if (board) {
      const x = board.center[0], y = board.center[1], z = board.max[2] + 0.002;
      const insetX = board.size[0] * 0.045, insetY = board.size[1] * 0.035;
      for (const side of [-1, 1]) small(hardware, x + side * (board.size[0] / 2 - insetX), y, z,
        0.0028, board.size[1] - 2 * insetY, 0.0025);
      for (const side of [-1, 1]) small(hardware, x, y + side * (board.size[1] / 2 - insetY), z,
        board.size[0] - 2 * insetX, 0.0028, 0.0025);
      small(hardware, x, board.max[1] - 0.016, board.max[2] + 0.008,
        board.size[0] * 0.19, 0.019, 0.009, 0.003);
      for (const dx of [-1, 1]) for (const dy of [-1, 1]) small(stitch,
        x + dx * board.size[0] * 0.40, y + dy * board.size[1] * 0.40, board.max[2] + 0.004,
        0.007, 0.007, 0.002, 0.002);
      const labelY = board.min[1] + board.size[1] * (role === 'administrator' ? 0.20 : 0.21);
      const labelW = Math.min(board.size[0] * 0.54, role === 'administrator' ? 0.19 : 0.18);
      const labelH = Math.min(board.size[1] * 0.30, 0.075);
      decal(labelMat, x, labelY, board.max[2] + 0.010, labelW, labelH, '+z');
      if (role === 'librarian') {
        // Small visible loan-card tab on the lower right edge of the board.
        small(hardware, board.max[0] - board.size[0] * 0.075,
          board.min[1] + board.size[1] * 0.24, board.max[2] + 0.007,
          0.006, board.size[1] * 0.12, 0.003, 0.002);
      }
    }
  }

  if (role === 'kitchen') {
    const apron = components.filter((c) => c.size[0] > 0.30 && c.size[1] > 0.42 && c.size[2] < 0.06
      && c.center[1] > 0.75 && c.center[1] < 1.2)
      .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
    if (apron) {
      const x = apron.center[0], z = apron.max[2] + 0.002;
      // A source-coloured patch, double-stitched pocket, label and small studs.
      small(mat(apron.color), x, apron.center[1] - apron.size[1] * 0.20, z,
        apron.size[0] * 0.36, 0.085, 0.005, 0.008);
      for (const side of [-1, 1]) small(stitch,
        x + side * apron.size[0] * 0.18, apron.center[1] - apron.size[1] * 0.20, z + 0.004,
        0.002, 0.070, 0.002);
      small(stitch, x, apron.center[1] - apron.size[1] * 0.20 + 0.040, z + 0.004,
        apron.size[0] * 0.34, 0.002, 0.002);
      for (const dx of [-1, 1]) small(hardware, x + dx * apron.size[0] * 0.13,
        apron.center[1] - apron.size[1] * 0.20 + 0.025, z + 0.006, 0.004, 0.004, 0.002, 0.001);
      decal(labelMat, x, apron.max[1] - apron.size[1] * 0.16, apron.max[2] + 0.008,
        Math.min(0.12, apron.size[0] * 0.40), 0.050, '+z');
    }

    // The original tray and food stay untouched; add a slim front rim, end
    // grips, and tiny fasteners to the existing tray edge.
    const tray = components.filter((c) => key(c.color) === key(slateC)
      && c.size[0] > 0.45 && c.size[1] < 0.06 && c.center[1] > 0.85)
      .sort((a, b) => b.size[0] - a.size[0])[0];
    if (tray) {
      const z = tray.max[2] + 0.002;
      small(stitch, tray.center[0], tray.center[1], z,
        tray.size[0] * 0.70, 0.003, 0.002);
      for (const side of [-1, 1]) {
        const x = tray.center[0] + side * tray.size[0] * 0.43;
        small(hardware, x, tray.center[1], z + 0.002, 0.010, 0.010, 0.003, 0.002);
        small(stitch, x, tray.center[1] + tray.size[1] * 0.20, z + 0.003,
          0.022, 0.008, 0.004, 0.003);
      }
    }

    // Chef-cap edge binding and a little school-kitchen emblem use only the
    // cap's own ivory and the original slate uniform trim colour.
    const cap = components.filter((c) => key(c.color) === key(ivoryC)
      && c.center[1] > 1.54 && c.size[0] > 0.25 && c.size[1] < 0.20)
      .sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
    if (cap) {
      small(hardware, cap.center[0], cap.center[1] - cap.size[1] * 0.16, cap.max[2] + 0.002,
        cap.size[0] * 0.56, 0.003, 0.002);
      small(stitch, cap.center[0], cap.center[1] - 0.006, cap.max[2] + 0.003,
        0.020, 0.006, 0.002, 0.002);
      small(stitch, cap.center[0], cap.center[1] + 0.006, cap.max[2] + 0.003,
        0.006, 0.020, 0.002, 0.002);
    }
  }

  // A small sewn staff ID on the back makes the rear view as finished as the
  // front; a simple yoke seam follows the actual back of each original torso.
  const backZ = torso.min[2] - 0.002;
  const backLabelY = torso.max[1] - torso.size[1] * 0.27;
  decal(labelMat, torso.center[0], backLabelY, backZ - 0.001,
    Math.min(0.14, torso.size[0] * 0.34), 0.061, '-z');
  small(hardware, torso.center[0], backLabelY + 0.045, backZ - 0.001,
    torso.size[0] * 0.57, 0.0025, 0.002);

  const points = fitCatalog(row);
  if (points > 6000) throw new Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  console.log(`${row.short}: ${points} POSITION points; ${textures.length} texture`);
  return { materials, textures, bake: { rays: 32, far: 0.045, strength: 0.10 } };
}
