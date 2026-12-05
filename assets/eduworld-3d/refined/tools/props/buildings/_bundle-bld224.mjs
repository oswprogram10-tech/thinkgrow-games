import { allParts, box, cylinder, decal, roundedBox, transform } from '../../kit.mjs';
import { PALETTE } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld224-art.mjs';

const rgba = (c, k = 1) => [...c.map(v => {
  const s = v * k / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const geo = short => short.includes('-05-');
const variantB = short => short.includes('-b-');

function face(material, vertices) {
  const a = vertices[0], b = vertices[1], c = vertices[2];
  const u = b.map((v, i) => v - a[i]), v = c.map((n, i) => n - a[i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const len = Math.hypot(...n) || 1;
  n = n.map(q => q / len);
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(p => [p[0], p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function wallZ(mat, cx, faceZ, width, bottom, top, thickness, holes, outward = 1) {
  const lo = cx - width / 2, hi = cx + width / 2;
  const levels = [...new Set([bottom, top, ...holes.flatMap(h => [Math.max(bottom, h.y - h.h / 2), Math.min(top, h.y + h.h / 2)])])].sort((a, b) => a - b);
  for (let j = 0; j < levels.length - 1; j++) {
    const y0 = levels[j], y1 = levels[j + 1], ym = (y0 + y1) / 2;
    const open = holes.filter(h => ym > h.y - h.h / 2 && ym < h.y + h.h / 2).map(h => [Math.max(lo, h.x - h.w / 2), Math.min(hi, h.x + h.w / 2)]).sort((a, b) => a[0] - b[0]);
    let x = lo;
    for (const [a, b] of [...open, [hi, hi]]) {
      if (a > x + .002) box(mat, (x + a) / 2, (y0 + y1) / 2, faceZ - outward * thickness / 2, a - x, y1 - y0, thickness);
      x = Math.max(x, b);
    }
  }
}

function wallX(mat, faceX, centerZ, widthZ, bottom, top, thickness, holes, outward = 1) {
  const lo = centerZ - widthZ / 2, hi = centerZ + widthZ / 2;
  const levels = [...new Set([bottom, top, ...holes.flatMap(h => [Math.max(bottom, h.y - h.h / 2), Math.min(top, h.y + h.h / 2)])])].sort((a, b) => a - b);
  for (let j = 0; j < levels.length - 1; j++) {
    const y0 = levels[j], y1 = levels[j + 1], ym = (y0 + y1) / 2;
    const open = holes.filter(h => ym > h.y - h.h / 2 && ym < h.y + h.h / 2).map(h => [Math.max(lo, h.z - h.w / 2), Math.min(hi, h.z + h.w / 2)]).sort((a, b) => a[0] - b[0]);
    let z = lo;
    for (const [a, b] of [...open, [hi, hi]]) {
      if (a > z + .002) box(mat, faceX - outward * thickness / 2, (y0 + y1) / 2, (z + a) / 2, thickness, y1 - y0, a - z);
      z = Math.max(z, b);
    }
  }
}

function surfaceBox(M, facing, u, y, plane, w, h, depth, mat) {
  if (facing === '+z' || facing === '-z') box(mat, u, y, plane, w, h, depth);
  else box(mat, plane, y, u, depth, h, w);
}

function surfaceDecal(mat, facing, u, y, plane, w, h) {
  return decal(mat, facing === '+z' || facing === '-z' ? u : plane, y, facing === '+z' || facing === '-z' ? plane : u, w, h, facing);
}

function framedWindow(M, o, kind, B) {
  const { facing, u, y, plane, w, h } = o, n = facing === '+z' ? 1 : facing === '-z' ? -1 : facing === '+x' ? 1 : -1;
  const frameOffset = .026, frameDepth = .042, crossOffset = .037, sillOffset = .004, sillDepth = .078;
  const horizontal = (center, width, yy, height, offset, depth, mat) => surfaceBox(M, facing, center, yy, plane + n * offset, width, height, depth, mat);
  // A clean, single flat pane; the projecting frame is a few centimetres in front.
  surfaceDecal(M.glass, facing, u, y, plane + n * .016, w - .12, h - .12);
  for (const s of [-1, 1]) {
    horizontal(u + s * (w / 2 - .032), .064, y, h, frameOffset, frameDepth, M.trim);
    horizontal(u, w - .06, y + s * (h / 2 - .032), .064, frameOffset, frameDepth, M.trim);
  }
  horizontal(u, .035, y, h - .12, crossOffset, .018, M.trim);
  horizontal(u, w - .12, y - .045, .035, crossOffset, .018, M.trim);
  horizontal(u, w + .12, y - h / 2 - .052, .075, sillOffset, sillDepth, M.sill);
  // The displays sit behind the pane, in the recessed opening.
  horizontal(u, w - .22, y - h * .25, .045, -.18, .34, M.wood);
  const base = y - h * .25 + .06, center = plane - n * .27;
  if (facing === '+z' || facing === '-z') {
    for (let i = 0; i < 3; i++) {
      const x = u + (i - 1) * w * .25;
      if (kind) {
        cylinder(i === 1 ? M.crystal : M.crystalLight, x, base + .13 + (i % 2) * .06, center, .075, .24 + (i % 2) * .12, { seg: 6, res: 4 });
        cylinder(M.brass, x, base + .018, center, .09, .035, { seg: 8, res: 4 });
      } else {
        cylinder(i === 1 ? M.fossil : M.stone, x, base + .095 + (i % 2) * .04, center, .085, .16 + (i % 2) * .05, { seg: 7, res: 4 });
        box(M.brass, x, base + .012, center, .19, .025, .18);
      }
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const z = u + (i - 1) * w * .25;
      if (kind) {
        cylinder(i === 1 ? M.crystal : M.crystalLight, center, base + .13 + (i % 2) * .06, z, .075, .24 + (i % 2) * .12, { seg: 6, res: 4 });
        cylinder(M.brass, center, base + .018, z, .09, .035, { seg: 8, res: 4 });
      } else {
        cylinder(i === 1 ? M.fossil : M.stone, center, base + .095 + (i % 2) * .04, z, .085, .16 + (i % 2) * .05, { seg: 7, res: 4 });
        box(M.brass, center, base + .012, z, .18, .025, .19);
      }
    }
  }
  if (B && (facing === '+z' || facing === '-z')) {
    for (const s of [-1, 1]) horizontal(u + s * .08, .045, y + h * .31, .045, .028, .018, M.accent);
  }
}

function label(M, facing, u, y, plane, w, h, rect) {
  const p = surfaceDecal(M.labels, facing, u, y, plane, w, h);
  const [x, z, rw, rh] = rect, tw = 256, th = 128;
  p.uvs = [x / tw, (z + rh) / th, (x + rw) / tw, (z + rh) / th,
    (x + rw) / tw, z / th, x / tw, z / th];
  return p;
}

function hipRoof(M, cx, cz, w, d, eave, peak) {
  const x = w / 2, z = d / 2;
  const fl = [cx - x, eave, cz + z], fr = [cx + x, eave, cz + z];
  const bl = [cx - x, eave, cz - z], br = [cx + x, eave, cz - z];
  const rl = [cx - x * .48, peak, cz], rr = [cx + x * .48, peak, cz];
  face(M.roof, [fl, fr, rr, rl]); face(M.roof, [br, bl, rl, rr]);
  face(M.roof, [bl, fl, rl]); face(M.roof, [fr, br, rr]);
  for (const s of [-1, 1]) {
    box(M.roofEdge, cx, eave, cz + s * (z - .055), w, .11, .11);
    box(M.roofEdge, cx + s * (x - .055), eave, cz, .11, .11, d - .08);
  }
  box(M.roofEdge, cx, peak - .018, cz, x * .96, .036, .07);
}

function roundDome(M, x, z, baseY, radius = 1.08) {
  const scale = radius / 1.08;
  const ring = [[1.08, baseY], [1.02, baseY + .18], [.87, baseY + .36], [.60, baseY + .53], [.31, baseY + .65], [0, baseY + .70]].map(([r, y]) => [r * scale, y]);
  const seg = 12;
  for (let r = 0; r < ring.length - 1; r++) {
    for (let i = 0; i < seg; i++) {
      const a = i * Math.PI * 2 / seg, b = (i + 1) * Math.PI * 2 / seg;
      const p = [[x + ring[r][0] * Math.cos(a), ring[r][1], z + ring[r][0] * Math.sin(a)],
        [x + ring[r][0] * Math.cos(b), ring[r][1], z + ring[r][0] * Math.sin(b)],
        [x + ring[r + 1][0] * Math.cos(b), ring[r + 1][1], z + ring[r + 1][0] * Math.sin(b)],
        [x + ring[r + 1][0] * Math.cos(a), ring[r + 1][1], z + ring[r + 1][0] * Math.sin(a)]];
      face(M.dome, [p[0], p[3], p[2], p[1]]);
    }
  }
}

function mainRoofA(M, row) {
  hipRoof(M, 0, 0, row.w, row.d, 2.78, row.h);
  // A low hood vent follows the near hip slope without changing the roof silhouette.
  const z = .78, y = 2.78 + (row.h - 2.78) * (1 - z / (row.d / 2));
  box(M.steel, .85, y + .10, z, .35, .20, .30);
  box(M.roofEdge, .85, y + .215, z, .40, .035, .34);
}

function rooftopBlock(M, row, cx, cz) {
  const w = row.w * .29, d = row.d * .26, eave = row.h - .45, bottom = 4.25;
  box(M.sill, cx, bottom + .035, cz, w + .12, .07, d + .12);
  box(M.wall, cx, (bottom + eave) / 2, cz, w, eave - bottom, d);
  // The distinct roof unit is a complete, small hipped volume resting on the roof slab.
  hipRoof(M, cx, cz, w + .16, d + .16, eave, row.h);
  const front = cz + d / 2;
  box(M.door, cx + w * .18, 4.59, front + .014, .37, .42, .028);
  box(M.brass, cx + w * .31, 4.57, front + .034, .018, .07, .018);
  for (let i = 0; i < 4; i++) box(M.dark, cx - w * .22, 4.43 + i * .075, front + .012, .24, .022, .025);
}

function parapetRoof(M, row, g) {
  const rowBack = -row.d / 2, rowFront = row.d / 2;
  if (g.roofNotch) {
    // The broad slate roof keeps its catalog bounds but steps back over the projecting round entrance.
    const cutW = g.roofNotchWidth, sideW = (row.w - cutW) / 2, wingD = rowFront - g.front;
    const rearD = g.front - rowBack;
    box(M.roof, 0, 4.15, (rowBack + g.front) / 2, row.w, .14, rearD);
    for (const s of [-1, 1]) box(M.roof, s * (cutW / 2 + sideW / 2), 4.15, (rowFront + g.front) / 2, sideW, .14, wingD);
    for (const s of [-1, 1]) box(M.roofEdge, s * cutW / 2, 4.15, (rowFront + g.front) / 2, .09, .14, wingD);
  } else box(M.roof, 0, 4.15, 0, row.w, .14, row.d);
  const left = g.cx - g.w / 2, right = g.cx + g.w / 2;
  const back = g.roofParapetFull ? -row.d / 2 : g.cz - g.d / 2;
  const front = g.roofParapetFull ? row.d / 2 : g.cz + g.d / 2;
  const railCz = g.roofParapetFull || g.roofNotch ? 0 : g.cz;
  const railDepth = g.roofParapetFull || g.roofNotch ? row.d : g.d;
  // Thin cream parapet follows the original main roof's footprint, leaving the slate deck visible.
  if (g.roofNotch) {
    const cutW = g.roofNotchWidth, sideW = (row.w - cutW) / 2;
    box(M.parapet, 0, 4.28, back + .045, row.w, .12, .09);
    for (const s of [-1, 1]) box(M.parapet, s * (cutW / 2 + sideW / 2), 4.28, rowFront - .045, sideW, .12, .09);
    box(M.parapet, 0, 4.28, g.front - .045, cutW, .12, .09);
  } else {
    box(M.parapet, g.cx, 4.28, back + .045, g.w, .12, .09);
    box(M.parapet, g.cx, 4.28, front - .045, g.w, .12, .09);
  }
  box(M.parapet, left + .045, 4.28, railCz, .09, .12, railDepth - .18);
  box(M.parapet, right - .045, 4.28, railCz, .09, .12, railDepth - .18);
  if (g.roofNotch) {
    const cutW = g.roofNotchWidth, sideW = (row.w - cutW) / 2;
    box(M.trim, 0, 4.35, back + .045, row.w, .02, .09);
    for (const s of [-1, 1]) box(M.trim, s * (cutW / 2 + sideW / 2), 4.35, rowFront - .045, sideW, .02, .09);
  } else {
    box(M.trim, g.cx, 4.35, back + .045, g.w, .02, .09);
    box(M.trim, g.cx, 4.35, front - .045, g.w, .02, .09);
  }
  rooftopBlock(M, row, g.roofUnitX, g.roofUnitZ);
}

function signboard(M, isGeo, x, y, z, width, height, front = '+z') {
  const forward = front === '+z' ? .055 : front === '-z' ? -.055 : front === '+x' ? .055 : -.055;
  const facing = front;
  surfaceBox(M, facing, x, y, z, width, height, .11, M.signBase);
  const normal = front === '+z' ? 1 : front === '-z' ? -1 : front === '+x' ? 1 : -1;
  surfaceDecal(M.sign, facing, x, y, z + forward + normal * .004, width - .12, height - .10);
  // Side cleats connect the hanging board back to the wall/fascia.
  if (front === '+z' || front === '-z') for (const s of [-1, 1]) box(M.steel, x + s * (width * .36), y, z - forward, .045, height + .08, .10);
}

function mainDoor(M, row, isGeo, B, front, surface, physical) {
  const x = row.entrance.x, z = row.entrance.z, h = 1.93, y = .18 + h / 2;
  const n = 1;
  if (physical) {
    // The leaf and jambs are real, dark separate parts, with the front face at the catalog interaction point.
    box(M.door, x, y, z - .035, .82, h, .07);
    for (const s of [-1, 1]) box(M.trim, x + s * .46, .18 + h / 2, z - .045, .08, h + .12, .10);
    box(M.trim, x, .18 + h + .06, z - .045, 1.0, .08, .10);
    for (const s of [-1, 1]) box(M.glassDoor, x + s * .20, 1.47, z + .004, .17, .62, .012);
    for (const q of [.35, .43, .51]) box(M.brass, x + q - .28, .46, z + .008, .018, .37, .012);
    box(M.brass, x + .27, .89, z + .017, .038, .21, .035);
    box(M.sill, x, .055, Math.min(z - .05, row.d / 2 - .17), 1.05, .11, .33);
    box(M.sill, x, .13, Math.min(z - .14, row.d / 2 - .22), .96, .055, .23);
    const reveal = z - surface;
    if (reveal > .06) {
      for (const s of [-1, 1]) box(M.wall, x + s * .47, 1.13, surface + reveal / 2, .075, 1.90, reveal);
      box(M.trim, x, 2.13, surface + reveal / 2, 1.01, .08, reveal);
    }
  } else {
    // A's original catalog doorway lies 17.5 cm beyond the nominal front edge; a flat leaf keeps the catalog face exact.
    decal(M.door, x, y, z, .82, h, '+z');
    decal(M.glassDoor, x - .20, 1.48, z + .004, .16, .55, '+z');
    for (const q of [-.26, -.18, -.10]) decal(M.brass, x + q, .47, z + .008, .018, .37, '+z');
    decal(M.brass, x + .26, .89, z + .008, .04, .20, '+z');
    box(M.sill, x, .055, Math.min(z - .28, row.d / 2 - .18), 1.02, .11, .32);
    box(M.sill, x, .13, Math.min(z - .36, row.d / 2 - .23), .94, .055, .22);
    // The recessed opening is bridged by the front portico's cream side returns.
    for (const s of [-1, 1]) box(M.trim, x + s * .47, 1.15, surface + .028, .075, 2.20, .10);
    box(M.trim, x, 2.31, surface + .028, 1.01, .08, .10);
  }
  const labelZ = z + .01;
  label(M, '+z', x - .20, 1.66, labelZ, .39, .17, [0, 0, 120, 56]);
  // Real warm wall light and number tile immediately beside the entrance.
  const signX = x + .69, wallZpos = Math.min(surface + .045, row.d / 2 - .10);
  box(M.steel, signX, 1.78, wallZpos, .16, .18, .12);
  box(M.lamp, signX, 1.75, wallZpos + .045, .12, .12, .07);
  const plateZ = Math.min(surface + .055, row.d / 2 - .085);
  box(M.signBase, x - .70, 1.64, plateZ, .32, .24, .055);
  label(M, '+z', x - .70, 1.64, plateZ + .03, .29, .20, [128, 0, 120, 56]);
}

function frontCanopyA(M, row, front) {
  // The front fascia and four slim posts preserve the original deep columned entry line.
  const y = 2.66, d = .42, z = Math.min(row.d / 2 - d / 2, front + .16), w = row.w - .42;
  box(M.sill, 0, y, z, w, .15, d);
  for (const x of [-w * .39, -1.18, 1.18, w * .39]) {
    box(M.trim, x, 1.40, z + .04, .11, 2.50, .11);
    box(M.sill, x, .19, z + .04, .22, .18, .22);
    box(M.trim, x, 2.62, z + .04, .18, .11, .18);
  }
  // Sign fascia sits under the eave and above the doors/windows.
  signboard(M, geo(row.short), 0, 2.98, Math.min(row.d / 2 - .065, front + .20), 2.85, .56);
}

function roundEntrance(M, row, isGeo, front) {
  const z = row.entrance.z - 1.60, x = row.entrance.x;
  // Hollow cylindrical entry drum and its own low domed roof are the B05 landmark.
  cylinder(M.wall, x, 1.20, z, 1.60, 2.40, { seg: 12, caps: false, res: 10 });
  cylinder(M.sill, x, .13, z, 1.61, .20, { seg: 12, res: 10 });
  cylinder(M.trim, x, 2.31, z, 1.61, .07, { seg: 12, res: 5 });
  roundDome(M, x, z, 2.31, 1.55);
  // Slim curved-wall pilasters make the drum's cylindrical plan legible from the street.
  const ribZ = z + Math.sqrt(1.60 * 1.60 - .88 * .88);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .88, 1.20, ribZ, .065, 2.08, .065);
    box(M.brass, x + s * .88, .31, ribZ + .02, .09, .045, .08);
    // The curved shell meets the recessed main facade without leaving an open side gap.
    box(M.wall, x + s * 1.65, 1.20, (z + front) / 2, .23, 2.40, front - z);
  }
  box(M.sill, x, .055, row.entrance.z - .12, 2.75, .11, .38);
  box(M.sill, x, .13, row.entrance.z - .22, 2.55, .055, .26);
  // An upper wall sign remains visible above the rounded drum's independent dome.
  signboard(M, isGeo, 0, 3.60, Math.min(front + .075, row.d / 2 - .060), 2.95, .56);
  label(M, '+z', x - .17, 2.13, row.entrance.z + .009, .42, .16, [0, 0, 120, 56]);
}

function slantedEntrance(M, row, isGeo, front) {
  const z = row.entrance.z, w = 2.25, d = 1.48, roofY = 2.40;
  // Slate canopy retains the original unmistakable pitched-down entrance angle and projection.
  const slab = box(M.doorRoof, 0, roofY, front + d * .49, w, .12, d);
  transform(slab, { rotX: 11, about: [0, roofY, front + d * .49] });
  for (const x of [-w * .42, w * .42]) {
    box(M.trim, x, 1.20, front + .27, .075, 2.22, .075);
    box(M.sill, x, .18, front + .27, .16, .16, .16);
  }
  signboard(M, isGeo, 0, 3.18, front + .09, 2.95, .54);
  // Low wide roof-strip detail at the rear keeps the source's small secondary roof element.
  const strip = box(M.doorRoof, 2.70, 4.52, -3.45, 1.45, .10, .72);
  transform(strip, { rotX: -7, about: [2.70, 4.52, -3.45] });
}

function flatRoofDetails(M, row, g, B, isGeo) {
  if (B) {
    // Rooftop service tank stays a low cylinder on the terrace, away from the complete rooftop room.
    const tx = g.cx + g.w * .31, tz = g.cz - g.d * .34;
    box(M.dark, tx, 4.245, tz, .72, .06, .62);
    cylinder(M.tank, tx, 4.49, tz, .26, .44, { seg: 10, res: 5 });
    for (const y of [4.29, 4.68]) cylinder(M.steel, tx, y, tz, .28, .035, { seg: 10, res: 5 });
    cylinder(M.steel, tx, 4.72, tz, .24, .05, { seg: 10, res: 5 });
    box(M.pipe, tx + .29, 4.44, tz, .08, .04, .04);
  }
}

function exteriorDetails(M, g, B, row) {
  const left = g.cx - g.w / 2, right = g.cx + g.w / 2, back = g.cz - g.d / 2;
  const top = B ? 4.14 : 2.78;
  // Rainwater pipes and collars follow the two rear corners.
  for (const x of [left + .13, right - .13]) {
    const xx = Math.max(-row.w / 2 + .08, Math.min(row.w / 2 - .08, x));
    const pipeZ = Math.max(-row.d / 2 + .08, Math.min(row.d / 2 - .08, back + .12));
    box(M.pipe, xx, top / 2, pipeZ, .065, top - .22, .065);
    for (const y of [.50, 1.28, 2.06, 2.84]) if (y < top - .12) box(M.steel, xx, y, pipeZ, .105, .045, .09);
    box(M.pipe, xx, .16, pipeZ + .12, .065, .07, .24);
  }
  // Side-mounted split AC is bracketed firmly to the wall and remains within the roof outline.
  const ax = Math.min(row.w / 2 - .18, right + .11), az = g.cz + .10;
  for (const s of [-1, 1]) box(M.steel, right + .012, 1.61, az + s * .25, .07, .04, .08);
  roundedBox(M.sill, ax, 1.88, az, .23, .48, .68, .025, { seg: 1, res: 3 });
  box(M.steel, ax + .125, 1.88, az, .025, .31, .50);
  cylinder(M.dark, ax + .145, 1.88, az - .08, .14, .018, { axis: 'x', seg: 10, res: 3 });
  cylinder(M.steel, ax + .157, 1.88, az - .08, .052, .018, { axis: 'x', seg: 8, res: 3 });
  for (let i = 0; i < 5; i++) box(M.dark, ax + .14, 1.74 + i * .07, az + .22, .02, .022, .30);
  // Two pottery planters and a small bench bring the front street edge to life.
  const streetZ = g.entryDrum ? Math.min(row.d / 2 - .46, row.entrance.z - .17) : Math.min(row.d / 2 - .46, (g.front ?? row.d / 2 - .18) + .16);
  for (const s of [-1, 1]) {
    const x = s * Math.min(row.w * .36, row.w / 2 - .42);
    cylinder(M.pot, x, .18, streetZ, .17, .32, { seg: 8, res: 5 });
    cylinder(M.sill, x, .345, streetZ, .18, .04, { seg: 8, res: 5 });
    box(M.leaf, x, .52, streetZ, .055, .34, .055);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      cylinder(i % 2 ? M.leaf : M.leafLight, x + Math.cos(a) * .10, .57, streetZ + Math.sin(a) * .08, .09, .17, { seg: 6, res: 4 });
    }
  }
  const bx = -row.w * .26, bz = streetZ - .12;
  for (const s of [-1, 1]) {
    box(M.dark, bx + s * .42, .22, bz, .055, .44, .28);
    box(M.dark, bx + s * .42, .50, bz - .10, .045, .46, .045);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, .40, bz - .10 + i * .09, .98, .055, .07);
}

export async function make(row) {
  const isGeo = geo(row.short), B = variantB(row.short), textures = await bundleTextures(), materials = [], M = {};
  const add = (key, name, color, extra = {}) => M[key] = materials.push({ name, color, ...extra }) - 1;
  const wallTone = isGeo ? (B ? [216, 183, 123] : [231, 202, 143]) : (B ? [219, 190, 137] : [237, 214, 164]);
  const trimTone = B ? [231, 213, 167] : [243, 228, 190];
  add('wall', 'Saturated warm ochre museum render', rgba(wallTone));
  add('trim', 'Cream painted window and entry frames', rgba(trimTone));
  add('parapet', 'Thin cream B-variant parapet', rgba(B ? [239, 222, 175] : [242, 230, 195]));
  add('sill', 'Warm sandstone thresholds and sills', rgba([195, 158, 99]));
  add('roof', 'Original dark slate roof', rgba([94, 115, 121]));
  add('roofEdge', 'Slate eave edges and ridge caps', rgba([68, 87, 94]));
  add('doorRoof', 'Dark slanted slate entry canopy', rgba([78, 99, 106]));
  add('dome', 'Rounded entrance drum slate dome', rgba([73, 97, 104]));
  const doorColors = isGeo ? (B ? [82, 43, 52] : [28, 81, 70]) : (B ? [83, 39, 57] : [39, 55, 100]);
  add('door', 'Dark saturated museum entry doors', rgba(doorColors));
  add('glass', 'Clean flat original turquoise window glass', rgba([102, 172, 162]));
  add('glassDoor', 'Small clear entrance glazing', rgba([129, 188, 175]));
  add('brass', 'Warm brass hardware and display fittings', rgba(PALETTE.brass, .90));
  add('steel', 'Matte dark grey metal fixtures', rgba([94, 107, 107], .72));
  add('pipe', 'Blue-grey rainwater pipework', rgba([105, 139, 139], .82));
  add('dark', 'Deep charcoal recess and grille', rgba([66, 73, 73], .80));
  add('wood', 'Museum exhibit shelf timber', rgba([153, 112, 68]));
  add('pot', 'Neighbourhood clay planters', rgba([177, 89, 54]));
  add('leaf', 'Sage planting', rgba(PALETTE.sage, .83));
  add('leafLight', 'Light mint leaf tips', rgba(PALETTE.mint, .90));
  add('stone', 'Fossil display stone', rgba([130, 113, 86]));
  add('fossil', 'Warm limestone fossil exhibits', rgba([214, 191, 143]));
  add('crystal', 'Blue mineral crystals', rgba([102, 166, 187]));
  add('crystalLight', 'Pale crystal facets', rgba([175, 208, 203]));
  add('tank', 'Muted steel rooftop water tank', rgba([128, 153, 151], .70));
  add('accent', 'Museum exhibit detail accent', rgba(isGeo ? [187, 127, 44] : [112, 159, 180]));
  add('signBase', 'Forest green and indigo museum sign back', isGeo ? rgba([40, 87, 73]) : rgba([52, 74, 105]));
  add('sign', 'Korean museum lettering artwork', [1, 1, 1, 1], { texture: isGeo ? 0 : 1 });
  add('labels', 'Shared Korean entry and number labels', [1, 1, 1, 1], { texture: 2 });
  add('lamp', 'Warm entry lamp glass', rgba([255, 213, 127]));

  const holesFront = [], holesBack = [], holesRight = [], holesLeft = [];
  let g;
  const baseY = .18, bottom = baseY;
  if (!B) {
    const w = row.w - .54, d = row.d - .38, cx = 0, cz = 0, front = d / 2, back = -d / 2, top = 2.78;
    g = { cx, cz, w, d, front, back, left: -w / 2, right: w / 2 };
    // One solid interior shell with actual window openings, kept inside the original hipped roof footprint.
    const frontDoor = { x: row.entrance.x, y: 1.15, w: 1.02, h: 2.18 };
    for (const x of [-w * .27, w * .27]) holesFront.push({ x, y: 1.38, w: 1.20, h: .92 });
    wallZ(M.wall, cx, front, w, bottom, top, .18, [...holesFront, frontDoor]);
    for (const z of [-d * .22, d * .22]) holesBack.push({ x: z, y: 1.42, w: 1.32, h: 1.02 });
    wallZ(M.wall, cx, back, w, bottom, top, .18, holesBack, -1);
    for (const z of [-d * .24, d * .20]) holesRight.push({ z, y: 1.42, w: 1.12, h: 1.00 });
    for (const z of [-d * .24, d * .20]) holesLeft.push({ z, y: 1.42, w: 1.12, h: 1.00 });
    wallX(M.wall, g.right, cz, d, bottom, top, .18, holesRight, 1);
    wallX(M.wall, g.left, cz, d, bottom, top, .18, holesLeft, -1);
    // Fine sandstone water-table strips; no broad base slab.
    box(M.sill, cx, .22, front - .10, w, .12, .16);
    box(M.sill, cx, .22, back + .10, w, .12, .16);
    box(M.sill, g.right - .10, .22, cz, .16, .12, d - .22);
    box(M.sill, g.left + .10, .22, cz, .16, .12, d - .22);
    mainRoofA(M, row);
    frontCanopyA(M, row, front);
    const panes = [];
    for (const x of [-w * .27, w * .27]) panes.push({ facing: '+z', u: x, y: 1.38, plane: front, w: 1.20, h: .92 });
    for (const z of [-d * .22, d * .22]) {
      panes.push({ facing: '-z', u: z, y: 1.42, plane: back, w: 1.32, h: 1.02 });
      panes.push({ facing: '+x', u: z, y: 1.42, plane: g.right, w: 1.12, h: 1.00 });
      panes.push({ facing: '-x', u: z, y: 1.42, plane: g.left, w: 1.12, h: 1.00 });
    }
    for (const p of panes) framedWindow(M, p, !isGeo, B);
    mainDoor(M, row, isGeo, B, front, front, false);
  } else {
    // B's main room preserves the original asymmetric footprint on the mineral museum.
    const w = row.w - .10;
    const cx = 0, front = row.entrance.z - (isGeo ? 1.14 : .175);
    const back = -row.d / 2 + (isGeo ? .16 : .10), d = front - back, cz = (front + back) / 2, top = 4.15;
    g = { cx, cz, w, d, front, back, left: -w / 2, right: w / 2,
      roofUnitX: isGeo ? -.70 : .35, roofUnitZ: isGeo ? -.55 : -.85, roofParapetFull: !isGeo,
      roofNotch: isGeo, roofNotchWidth: isGeo ? 3.45 : 0, entryDrum: isGeo };
    const drumEntry = isGeo;
    const entryHoles = drumEntry ? [
      { x: row.entrance.x, y: 1.29, w: 3.45, h: 2.22 },
      { x: row.entrance.x, y: 2.47, w: 3.10, h: .22 },
      { x: row.entrance.x, y: 2.63, w: 2.70, h: .16 },
      { x: row.entrance.x, y: 2.78, w: 2.20, h: .16 },
      { x: row.entrance.x, y: 2.94, w: 1.70, h: .16 },
    ] : [{ x: row.entrance.x, y: 1.20, w: .94, h: 2.30 }];
    for (const x of [-w * .31, w * .31]) holesFront.push({ x, y: 1.48, w: 1.10, h: 1.02 });
    wallZ(M.wall, cx, front, w, bottom, top, .20, [...holesFront, ...entryHoles]);
    for (const z of [-d * .28, d * .24]) holesBack.push({ x: z, y: 1.52, w: 1.35, h: 1.08 });
    wallZ(M.wall, cx, back, w, bottom, top, .20, holesBack, -1);
    for (const z of [-d * .28, d * .24]) {
      holesRight.push({ z, y: 1.52, w: 1.18, h: 1.04 });
      holesLeft.push({ z, y: 1.52, w: 1.18, h: 1.04 });
    }
    wallX(M.wall, g.right, cz, d, bottom, top, .20, holesRight, 1);
    wallX(M.wall, g.left, cz, d, bottom, top, .20, holesLeft, -1);
    // Four restrained foundation courses hug the shifted B shell, not the roof plaza.
    box(M.sill, cx, .22, front - .10, w, .12, .16);
    box(M.sill, cx, .22, back + .10, w, .12, .16);
    box(M.sill, g.right - .10, .22, cz, .16, .12, d - .22);
    box(M.sill, g.left + .10, .22, cz, .16, .12, d - .22);
    parapetRoof(M, row, g);
    const panes = [];
    for (const x of [-w * .31, w * .31]) panes.push({ facing: '+z', u: x, y: 1.48, plane: front, w: 1.10, h: 1.02 });
    for (const z of [-d * .28, d * .24]) {
      panes.push({ facing: '-z', u: z, y: 1.52, plane: back, w: 1.35, h: 1.08 });
      panes.push({ facing: '+x', u: z, y: 1.52, plane: g.right, w: 1.18, h: 1.04 });
      panes.push({ facing: '-x', u: z, y: 1.52, plane: g.left, w: 1.18, h: 1.04 });
    }
    for (const p of panes) framedWindow(M, p, !isGeo, B);
    if (drumEntry) {
      roundEntrance(M, row, isGeo, front);
      mainDoor(M, row, isGeo, B, front, front, true);
    } else {
      mainDoor(M, row, isGeo, B, front, front, true);
      slantedEntrance(M, row, isGeo, front);
    }
    flatRoofDetails(M, row, g, B, isGeo);
  }
  g.front = g.front ?? g.d / 2;
  exteriorDetails(M, g, B, row);
  return { materials, textures, bake: { strength: .15 } };
}

export default make;
