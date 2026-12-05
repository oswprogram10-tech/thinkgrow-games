import { box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

export const C = {
  trim: [.95, .87, .68, 1], cream: [.91, .82, .62, 1], stone: [.69, .59, .41, 1],
  slate: [.17, .24, .27, 1], glass: [.36, .64, .66, 1], glassDeep: [.16, .30, .31, 1],
  door: [.040, .16, .145, 1], doorInset: [.065, .23, .205, 1], brass: [.68, .45, .16, 1],
  wood: [.58, .37, .19, 1], woodLight: [.75, .55, .30, 1], dark: [.22, .20, .16, 1],
  pipe: [.36, .42, .37, 1], ac: [.80, .79, .67, 1], pot: [.68, .30, .18, 1],
  leaf: [.28, .43, .20, 1], leafLight: [.43, .57, .25, 1], flower: [.88, .54, .30, 1],
};

export function rgba(c) { return [...c]; }

export async function labelTexture(title) {
  const safe = title.replace(/[&<>]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect x="2" y="2" width="252" height="80" rx="7" fill="#365b4c" stroke="#e8d8ac" stroke-width="6"/>
    <text x="128" y="54" font-family="WenQuanYi Zen Hei" font-size="38" font-weight="bold" text-anchor="middle" fill="#fff0c8">${safe}</text>
    <rect x="3" y="88" width="250" height="37" rx="4" fill="#73543b" stroke="#e8d8ac" stroke-width="4"/>
    <text x="128" y="116" font-family="WenQuanYi Zen Hei" font-size="26" text-anchor="middle" fill="#fff0c8">12-3</text>
  </svg>`;
  return drawing(svg, 256, 128);
}

export function atlas(material, x, y, z, w, h, facing = '+z', rect = [0, 0, 256, 80]) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = p.uvs.map((n, i) => i % 2 ? (v + (1 - n) * rh) / 128 : (u + n * rw) / 256);
  return p;
}

const angle = { '+z': 0, '-z': 180, '+x': 90, '-x': -90 };
function local(x, y, z, facing, make) {
  const start = allParts().length;
  make();
  for (const p of allParts().slice(start)) transform(p, { rotY: angle[facing], move: [x, y, z] });
}

export function windowFrame(M, x, y, z, w, h, facing = '+z', { sill = true, mullion = true } = {}) {
  local(x, y, z, facing, () => {
    box(M.recess ?? M.dark, 0, 0, .012, w + .11, h + .11, .04);
    box(M.glass, 0, 0, .041, w - .13, h - .13, .016);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .032), 0, .067, .064, h + .105, .075);
      box(M.trim, 0, s * (h / 2 - .032), .067, w - .13, .064, .075);
      box(M.wood, s * (w / 2 - .12), 0, .092, .035, h - .14, .025);
    }
    if (mullion) {
      box(M.trim, 0, 0, .105, .035, h - .13, .025);
      box(M.trim, 0, -.04, .105, w - .13, .035, .025);
    }
    if (sill) box(M.cream ?? M.trim, 0, -h / 2 - .055, .073, w + .22, .09, .19);
    // A short inner curtain and a warm sill pot remain visible behind the flat pane.
    box(M.curtain ?? M.trim, -w * .34, 0, .030, .07, h - .19, .018);
    box(M.curtain ?? M.trim, w * .34, 0, .030, .07, h - .19, .018);
  });
}

export function doorFrame(M, x, z, { facing = '+z', width = .88, height = 1.9, bottom = .12 } = {}) {
  local(x, bottom + height / 2, z, facing, () => {
    box(M.dark, 0, 0, -.015, width + .14, height + .10, .065);
    box(M.door, 0, -.015, -.037, width, height, .09);
    for (const s of [-1, 1]) {
      box(M.trim, s * (width / 2 + .045), 0, .018, .09, height + .16, .105);
      box(M.doorInset ?? M.door, s * width * .27, -.015, .018, width * .32, height * .72, .018);
      box(M.brass, s * (width / 2 - .035), 0, .071, .018, height - .06, .018);
    }
    box(M.trim, 0, height / 2 + .047, .018, width + .18, .09, .105);
    box(M.brass, width * .31, -.05, .08, .035, .16, .035);
    box(M.brass, width * .31, -.18, .075, .045, .035, .045);
    // A slim glazed transom sits above the dark leaf, with a frame offset toward the street.
    box(M.glass, 0, height * .39, .044, width * .62, .16, .014);
    box(M.trim, 0, height * .39, .078, width * .68, .045, .07);
    box(M.trim, 0, height * .39 + .065, .078, width * .68, .035, .07);
  });
}

export function entryDetails(M, row, { width = 1.0, maxZ = row.d / 2, labelMat = M.labels, labelY = 2.08 } = {}) {
  const { x, z } = row.entrance;
  doorFrame(M, x, z, { width: .88, height: 1.9, bottom: .12 });
  const toward = Math.max(0, maxZ - z);
  const stepDepth = Math.max(.08, Math.min(.34, toward));
  box(M.stone, x, .075, z + stepDepth / 2, width, .15, stepDepth);
  box(M.trim, x, .16, z + stepDepth / 2, width - .08, .035, stepDepth - .025);
  box(M.dark, x, .181, z + stepDepth / 2, width - .28, .012, Math.max(.04, stepDepth - .09));
  // Wall lantern and a slim address plaque sit beside the entrance rather than over the glazing.
  const lx = x + .66;
  box(M.dark, lx, 1.72, z - .035, .17, .22, .10);
  box(M.lamp ?? M.brass, lx, 1.72, z + .025, .105, .14, .04);
  box(M.signEdge ?? M.wood, x - .65, 1.63, z - .01, .25, .36, .075);
  atlas(labelMat, x - .65, 1.63, z + .031, .20, .12, '+z', [0, 86, 256, 42]);
  if (labelY > 0) {
    box(M.signEdge ?? M.wood, x, labelY, z - .035, 1.24, .40, .10);
    atlas(labelMat, x, labelY, z + .019, 1.14, .32, '+z');
  }
}

export function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .13 * scale, z, .14 * scale, .26 * scale, { seg: 8, res: .2 });
  cylinder(M.trim, x, .264 * scale, z, .15 * scale, .035 * scale, { seg: 8, res: .2 });
  cylinder(M.dark, x, .286 * scale, z, .12 * scale, .012, { seg: 8, res: .2 });
  box(M.wood, x, .40 * scale, z, .03, .26 * scale, .03);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + .3;
    box(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .08 * scale, .49 * scale, z + Math.sin(a) * .06 * scale, .15 * scale, .20 * scale, .105 * scale);
    if (i < 2 && M.flower !== undefined) cylinder(M.flower, x + Math.cos(a) * .08 * scale, .60 * scale, z + Math.sin(a) * .06 * scale, .04 * scale, .035, { seg: 8, res: .2 });
  }
}

export function drainpipe(M, x, z, height, facing = '+z') {
  const axis = facing === '+x' || facing === '-x' ? 'z' : 'y';
  if (axis === 'y') {
    cylinder(M.pipe, x, height / 2, z, .035, height, { seg: 8, res: .25 });
    for (const y of [.38, height * .53, height - .18]) box(M.trim, x, y, z, .11, .035, .075);
    cylinder(M.pipe, x, .07, z + .06, .035, .12, { axis: 'z', seg: 8, res: .2 });
  }
}

export function acUnit(M, x, y, z, facing = '-x') {
  local(x, y, z, facing, () => {
    box(M.trim, -.24, -.27, -.015, .10, .05, .22);
    box(M.trim, .24, -.27, -.015, .10, .05, .22);
    box(M.ac, 0, 0, .11, .64, .42, .24);
    box(M.dark, 0, 0, .238, .48, .29, .025);
    for (let i = -3; i <= 3; i++) box(M.pipe, i * .055, 0, .258, .018, .23, .012);
    box(M.trim, 0, -.205, .14, .53, .035, .30);
  });
}

export function bench(M, x, z, width = 1.05) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .34, .19, z, .06, .38, .25);
    box(M.dark, x + s * width * .34, .48, z - .09, .04, .40, .04);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .34, z - .085 + i * .085, width, .045, .065);
  for (let i = 0; i < 2; i++) box(M.woodLight, x, .52 + i * .10, z - .09, width, .065, .035);
}

export function dome(material, cx, y0, cz, radius, height, segments = 32, rings = 8) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let r = 0; r <= rings; r++) {
    const theta = (r / rings) * Math.PI / 2, rr = radius * Math.cos(theta), yy = y0 + height * Math.sin(theta);
    for (let s = 0; s <= segments; s++) {
      const a = (s / segments) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
      positions.push(cx + rr * ca, yy, cz + rr * sa);
      const n = [Math.cos(theta) * ca, (radius / height) * Math.sin(theta), Math.cos(theta) * sa], l = Math.hypot(...n);
      normals.push(...n.map(v => v / l)); uvs.push(s / segments, r / rings);
    }
  }
  const stride = segments + 1;
  for (let r = 0; r < rings; r++) for (let s = 0; s < segments; s++) {
    const k = r * stride + s;
    indices.push(k, k + stride, k + 1, k + 1, k + stride, k + stride + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [cx - radius, y0, cz - radius], max: [cx + radius, y0 + height, cz + radius] } });
}

export function cylinderWall(material, cx, y0, cz, radius, height, { segments = 32, gapCenter = Math.PI / 2, gapHalf = .36 } = {}) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let s = 0; s <= segments; s++) {
    const a = (s / segments) * Math.PI * 2;
    let delta = Math.atan2(Math.sin(a - gapCenter), Math.cos(a - gapCenter));
    if (Math.abs(delta) < gapHalf) continue;
    const x = cx + radius * Math.cos(a), z = cz + radius * Math.sin(a), n = [Math.cos(a), 0, Math.sin(a)];
    const k = positions.length / 3;
    positions.push(x, y0, z, x, y0 + height, z); normals.push(...n, ...n); uvs.push(s / segments, 0, s / segments, 1);
    if (s > 0 && Math.abs(Math.atan2(Math.sin(a - 2 * Math.PI / segments - gapCenter), Math.cos(a - 2 * Math.PI / segments - gapCenter))) >= gapHalf) {
      const q = k - 2;
      indices.push(q, q + 1, k, q + 1, k + 1, k);
    }
  }
  // Independent boundary panels keep the open doorway edges crisp at both jambs.
  for (const sign of [-1, 1]) {
    const a = gapCenter + sign * gapHalf, x = cx + radius * Math.cos(a), z = cz + radius * Math.sin(a), n = [Math.cos(a), 0, Math.sin(a)], k = positions.length / 3;
    positions.push(x, y0, z, x, y0 + height, z); normals.push(...n, ...n); uvs.push(0, 0, 0, 1);
  }
  allParts().push({ material, positions, normals, uvs, indices,
    box: { min: [cx - radius, y0, cz - radius], max: [cx + radius, y0 + height, cz + radius] } });
}
