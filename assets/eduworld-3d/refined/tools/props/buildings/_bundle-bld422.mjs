import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, WOODS } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld422-art.mjs';

const soft = { seg: 1, res: 20 };
const rgba = (c, scale = 1) => [...c.map(v => v / 255 * scale), 1];

// Recovered from the source boxes, not an apartment template: the two smaller
// dormitories have four 1.65 m storeys; the long-wing dormitory has five.
function form(row) {
  const kind = Number(row.short.match(/corridor-(\d+)/)[1]) - 1;
  const top = row.h - .28, back = -row.d / 2 + .2;
  const main = { x: kind === 2 ? .225 : 0, z: back + 1.7,
    w: row.w - (kind === 2 ? .85 : .4), d: 3.4, top };
  const front = row.d / 2 - .72;
  const annex = kind === 1 ? null : { x: row.entrance.x,
    z: front - (kind === 0 ? 1.4 : 1), w: kind === 0 ? 4.5 : 2.8,
    d: kind === 0 ? 2.8 : 2, top: 1.81 };
  const wingW = (row.w - .7) / 2, wingD = row.d - .97;
  const wings = kind === 1 ? [-1, 1].map(s => ({ x: s * (row.w - .1) / 4,
    z: back + wingD / 2, w: wingW, d: wingD, top })) : [main];
  const stair = kind === 0 ? null : kind === 1
    ? { x: 0, z: wings[0].z + .5, w: 1.3, d: 3.4, top }
    : { x: -row.w / 2 + .75, z: main.z + .8, w: 1.1, d: 3, top };
  return { kind, main, annex, wings, stair, floors: kind === 2 ? 5 : 4, top,
    front: annex ? front : stair.z + stair.d / 2 };
}

function local(x, y, z, angle, make) {
  const first = allParts().length;
  make();
  for (const p of allParts().slice(first)) transform(p, { rotY: angle, move: [x, y, z] });
}

function quad(material, vertices) {
  const u = vertices[1].map((v, k) => v - vertices[0][k]);
  const v = vertices[2].map((v, k) => v - vertices[0][k]);
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const length = Math.hypot(...n);
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => n.map(c => c / length)),
    uvs: [0, 1, 1, 1, 1, 0, 0, 0], indices: [0, 1, 2, 0, 2, 3],
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(p => p[k]))),
      max: [0, 1, 2].map(k => Math.max(...vertices.map(p => p[k]))) } });
}

function rect(material, x, y, z, w, h) {
  quad(material, [[x - w / 2, y - h / 2, z], [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z], [x - w / 2, y + h / 2, z]]);
}

function frameFace(material, l, r, b, t, k, z) {
  const vertices = [[l, b, z], [r, b, z], [r, t, z], [l, t, z],
    [l + k, b + k, z], [r - k, b + k, z], [r - k, t - k, z], [l + k, t - k, z]];
  allParts().push({ material, positions: vertices.flat(), normals: vertices.flatMap(() => [0, 0, 1]),
    uvs: vertices.flatMap(p => [p[0], p[1]]),
    indices: [0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7],
    box: { min: [l, b, z], max: [r, t, z] } });
}

function label(mat, crop, x, y, z, w, h, facing = '+z') {
  const part = decal(mat, x, y, z, w, h, facing), [u, v, cw, ch] = crop;
  part.uvs = [u / 256, (v + ch) / 256, (u + cw) / 256, (v + ch) / 256,
    (u + cw) / 256, v / 256, u / 256, v / 256];
}

function shell(M, b, material = M.wall) {
  box(M.stone, b.x, .08, b.z, b.w + .08, .16, b.d + .08);
  box(material, b.x, (.16 + b.top) / 2, b.z, b.w, b.top - .16, b.d);
  for (let y = 1.8125; y < b.top - .5; y += 1.65) {
    box(M.trim, b.x, y, b.z, b.w + .09, .075, b.d + .09);
  }
}

function flatRoof(M, b, { omitLeft = false, omitRight = false, frontCut = null } = {}) {
  box(M.roof, b.x, b.top + .065, b.z, b.w + .3, .13, b.d + .3);
  for (const s of [-1, 1]) {
    if (!(s < 0 && omitLeft) && !(s > 0 && omitRight))
      box(M.wall, b.x + s * (b.w + .3) / 2, b.top + .14, b.z, .1, .28, b.d + .4);
    let l = b.x - (b.w + .2) / 2, r = b.x + (b.w + .2) / 2;
    if (s > 0 && frontCut !== null) {
      if (b.x < 0) r = -frontCut;
      else l = frontCut;
    }
    box(M.wall, (l + r) / 2, b.top + .14, b.z + s * (b.d + .3) / 2, r - l, .28, .1);
  }
}

function longRoofs(M, f) {
  const b = f.main, t = f.stair, y = b.top, right = b.x + (b.w + .3) / 2;
  const left = b.x - (b.w + .3) / 2, cut = t.x + (t.w + .4) / 2;
  const back = b.z - (b.d + .3) / 2, front = b.z + (b.d + .3) / 2;
  const tb = t.z - (t.d + .4) / 2;
  // The roof is still the measured flat roof. Trim the hidden intersection so
  // the main roof and the end stairwell never have coplanar overlapping faces.
  box(M.roof, (cut + right) / 2, y + .065, b.z, right - cut, .13, b.d + .3);
  box(M.roof, (left + cut) / 2, y + .065, (back + tb) / 2, cut - left, .13, tb - back);
  box(M.wall, right, y + .14, b.z, .1, .28, b.d + .4);
  box(M.wall, left, y + .14, (back - .05 + tb) / 2, .1, .28, tb - back + .05);
  box(M.wall, b.x, y + .14, back, b.w + .2, .28, .1);
  box(M.wall, (cut + right - .05) / 2, y + .14, front, right - .05 - cut, .28, .1);
  flatRoof(M, t);
  box(M.trim, t.x, y + .19, t.z, t.w + .1, .18, t.d + .1);
}

function roofs(M, f) {
  if (f.kind === 2) longRoofs(M, f);
  else if (f.kind === 1) {
    flatRoof(M, f.wings[0], { omitRight: true, frontCut: .85 });
    flatRoof(M, f.wings[1], { omitLeft: true, frontCut: .85 });
    const b = f.stair;
    // The full-size cream central cap is the source's landmark roof strip.
    // Its top is the catalog height, not a new rooftop room or a water tank.
    for (const s of [-1, 1]) {
      box(M.wall, b.x + s * (b.w + .3) / 2, b.top + .14, b.z, .1, .28, b.d + .4);
      box(M.wall, b.x, b.top + .14, b.z + s * (b.d + .3) / 2, b.w + .2, .28, .1);
    }
    box(M.trim, b.x, b.top + .19, b.z, b.w + .1, .18, b.d + .1);
    const rear = f.wings[0].z - (f.wings[0].d + .4) / 2, end = b.z - (b.d + .4) / 2;
    box(M.wall, 0, b.top + .14, (rear + end) / 2, .1, .28, end - rear);
  } else flatRoof(M, f.main);
  if (f.annex) {
    flatRoof(M, f.annex);
    box(M.accent, f.annex.x, 1.98, f.annex.z, f.annex.w + .25, .08, f.annex.d + .25);
  }
}

// A 65 mm frame, 35 mm muntins and 70 x 190 mm sill, as in the originals.
// Open backs are against the solid wall, saving vertices without thin frames.
function window(M, x, y, z, w, h, angle, scene = 0) {
  local(x, y, z, angle, () => {
    const l = -w / 2, r = w / 2, b = -h / 2, t = h / 2, k = .065;
    const front = .1, back = .025, il = l + k, ir = r - k, ib = b + k, it = t - k;
    frameFace(M.trim, l, r, b, t, k, front);
    quad(M.trim, [[l, t, front], [r, t, front], [r, t, back], [l, t, back]]);
    quad(M.trim, [[l, b, back], [l, b, front], [l, t, front], [l, t, back]]);
    quad(M.trim, [[r, b, front], [r, b, back], [r, t, back], [r, t, front]]);
    quad(M.trim, [[il, ib, .082], [il, it, .082], [il, it, front], [il, ib, front]]);
    quad(M.trim, [[ir, ib, front], [ir, it, front], [ir, it, .082], [ir, ib, .082]]);
    rect(M.glass, 0, 0, .083, w - .13, h - .13);
    // Small silhouettes behind the opaque jade panes; most of the pane is a
    // single flat original colour, with no glass/noise/reflection texture.
    if (scene > 0) {
      rect(M.curtain, il + .033, .02, .087, .055, h - .18);
      rect(M.curtain, ir - .033, .02, .087, .055, h - .18);
      if (scene === 1) {
        rect(M.wood, -.015, ib + .12, .09, w - .23, .035);
        rect(M.book, -.12, ib + .215, .092, .065, .15);
        rect(M.butter, -.035, ib + .2, .092, .055, .12);
      } else if (scene === 2) {
        rect(M.door, .085, ib + .23, .091, .19, .13);
        rect(M.screen, .085, ib + .23, .094, .145, .09);
        rect(M.wood, 0, ib + .145, .092, w - .23, .028);
      } else if (scene === 3) {
        rect(M.pot, -.13, ib + .09, .09, .09, .1);
        rect(M.leaf, -.13, ib + .205, .093, .15, .16);
      }
    }
    rect(M.trim, 0, 0, .112, .035, h - .13);
    rect(M.trim, 0, -.0475, .114, w - .13, .035);
    const sl = l - .045, sr = r + .045, sb = b - .04, st = b + .03;
    quad(M.trim, [[sl, st, -.01], [sl, st, .18], [sr, st, .18], [sr, st, -.01]]);
    rect(M.trim, 0, (sb + st) / 2, .18, w + .09, .07);
    quad(M.trim, [[sl, sb, -.01], [sl, sb, .18], [sl, st, .18], [sl, st, -.01]]);
    quad(M.trim, [[sr, sb, .18], [sr, sb, -.01], [sr, st, -.01], [sr, st, .18]]);
  });
}

function windows(M, f) {
  for (const b of f.wings) {
    const count = f.kind === 0 ? 6 : f.kind === 1 ? 3 : 7;
    const ww = f.kind === 1 ? .7775 : .79;
    for (let level = 0; level < f.floors; level++) {
      const y = 1.04 + level * 1.65;
      for (let i = 0; i < count; i++) {
        const x = b.x + (i - (count - 1) / 2) * b.w / (count + 1);
        for (const s of [-1, 1]) {
          // The source's windows hidden inside the annex/stairwell are omitted.
          if (s > 0 && level === 0 && f.annex && Math.abs(x - f.annex.x) < f.annex.w / 2 + ww / 2) continue;
          window(M, x, y, b.z + s * b.d / 2, ww, .9, s > 0 ? 0 : 180,
            s > 0 ? 1 + (i + level + f.kind) % 3 : (i + level) % 3 === 0 ? 1 : 0);
        }
      }
      const sideCount = f.kind === 1 ? 3 : 2;
      for (const s of [-1, 1]) {
        if (f.kind === 1 && s !== Math.sign(b.x) || f.kind === 2 && s < 0) continue;
        for (let i = 0; i < sideCount; i++) {
          const z = b.z + (i - (sideCount - 1) / 2) * b.d / (sideCount + 1);
          window(M, b.x + s * b.w / 2, y, z, .73, .9, s > 0 ? 90 : -90, (level + i) % 2 ? 3 : 0);
        }
      }
    }
  }
  if (f.stair) for (let level = f.kind === 1 ? 1 : 0; level < f.floors; level++) {
    window(M, f.stair.x, 1.015 + level * 1.65, f.stair.z + f.stair.d / 2, .48, 1.03, 0);
  }
  if (f.annex) {
    const a = f.annex;
    if (f.kind === 0) {
      for (const s of [-1, 1]) {
        window(M, s * 1.575, .955, f.front, .81, 1.15, 0, 1);
        window(M, s * .91, .955, f.front, .47, 1.15, 0, 0);
      }
    } else for (const s of [-1, 1]) window(M, a.x + s * .98, .955, f.front, .81, 1.15, 0, 2);
  }
}

function entrance(M, f, row) {
  const { x, z, nx, nz } = row.entrance;
  if (nx !== 0 || nz !== 1 || Math.abs(z - row.d / 2 + .08) > 1e-6) throw Error('Unexpected dormitory entrance');
  const depth = z - f.front;
  // Retain the original deep 1.42 x .72 blue canopy and 65 mm posts.
  box(M.accent, x, 1.69, f.front + .36, 1.42, .1, .72);
  for (const s of [-1, 1]) {
    box(M.trim, x + s * .53, .86, f.front + .59, .065, 1.56, .065);
    box(M.door, x + s * .45, .87, f.front + depth / 2, .08, 1.42, depth);
  }
  box(M.door, x, 1.54, f.front + depth / 2, .82, .08, depth);
  box(M.door, x, .81, z - .03, .82, 1.3, .06);
  for (const s of [-1, 1]) box(M.trim, x + s * .45, .87, z - .045, .08, 1.42, .08);
  box(M.trim, x, 1.54, z - .045, .82, .08, .08);
  for (const dx of [-.246, 0, .246]) box(M.brass, x + dx, .81, z + .009, .018, 1.1, .012);
  box(M.brass, x + .24, .81, z + .047, .025, .18, .025);
  for (const y of [.735, .885]) box(M.brass, x + .24, y, z + .028, .025, .018, .05);
  box(M.stone, x, .04, row.d / 2 - .25, 1.34, .08, .5);
  box(M.trim, x, .12, z - .055, .97, .08, .27);
  box(M.dark, x, .164, z - .04, .7, .008, .16);
  box(M.metal, x, 1.625, z - .23, .32, .03, .17);
  box(M.lamp, x, 1.605, z - .23, .25, .012, .12);
  const signZ = f.front + (f.annex ? .25 : .05);
  const signW = f.kind === 0 ? 3.5 : 2.65;
  const signH = f.annex ? .4 : .35, signY = f.annex ? 2.01 : 1.95;
  box(M.door, x, signY, signZ - .025, signW, signH, .05);
  label(M.signs, [0, f.kind * 84, 256, 82], x, signY, signZ + .004, signW - .04, signH - .015);
  const plateX = x - .67;
  box(M.door, plateX, 1.63, f.front + .027, .31, .15, .054);
  label(M.labels, [f.kind * 84, 0, 84, 44], plateX, 1.63, f.front + .058, .29, .145);
  const lx = x + .56;
  box(M.metal, lx, 1.52, f.front + .04, .12, .2, .08);
  box(M.lamp, lx, 1.52, f.front + .087, .085, .13, .014);
  box(M.metal, lx, 1.64, f.front + .064, .17, .035, .13);
}

function foliage(M, x, y, z, scale = 1) {
  const radius = .13 * scale, positions = [x, y - radius, z], normals = [0, -1, 0];
  const uvs = [0, 0], indices = [];
  for (let ring = 0; ring < 3; ring++) {
    const latitude = (ring - 1) * Math.PI / 4;
    for (let j = 0; j < 6; j++) {
      const a = j * Math.PI / 3, n = [Math.cos(latitude) * Math.cos(a), Math.sin(latitude), Math.cos(latitude) * Math.sin(a)];
      positions.push(x + radius * n[0], y + radius * n[1], z + radius * n[2]);
      normals.push(...n); uvs.push(j / 6, (ring + 1) / 4);
    }
  }
  positions.push(x, y + radius, z); normals.push(0, 1, 0); uvs.push(.5, 1);
  for (let j = 0; j < 6; j++) {
    const next = (j + 1) % 6;
    indices.push(0, 1 + j, 1 + next);
    for (let ring = 0; ring < 2; ring++) {
      const k = 1 + ring * 6;
      indices.push(k + j, k + 6 + next, k + next, k + j, k + 6 + j, k + 6 + next);
    }
    indices.push(13 + j, 19, 13 + next);
  }
  allParts().push({ material: M.leaf, positions, normals, uvs, indices,
    box: { min: [x - radius, y - radius, z - radius], max: [x + radius, y + radius, z + radius] } });
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .11 * scale, z, .13 * scale, .22 * scale, { seg: 8, res: 20 });
  cylinder(M.pot, x, .225 * scale, z, .145 * scale, .035 * scale, { seg: 8, res: 20 });
  cylinder(M.soil, x, .245 * scale, z, .117 * scale, .008, { seg: 8, res: 20 });
  box(M.wood, x, .34 * scale, z, .018, .2 * scale, .018);
  foliage(M, x - .05 * scale, .4 * scale, z, scale);
  foliage(M, x + .07 * scale, .52 * scale, z + .02, scale * .8);
}

function bench(M, x, z, width) {
  for (const s of [-1, 1]) {
    box(M.metal, x + s * width * .35, .19, z, .045, .38, .32);
    box(M.metal, x + s * width * .35, .48, z - .13, .035, .36, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .405, z - .105 + i * .105, width, .05, .085);
  for (const y of [.51, .64]) box(M.wood, x, y, z - .13, width, .09, .035);
}

function notice(M, x, z, cafeteria = false) {
  // This clear strip is above the ground-floor glass, below the next sills.
  box(M.wood, x, 1.98, z + .04, .69, .34, .08);
  label(M.labels, cafeteria ? [0, 202, 256, 52] : [0, 45, 256, 82], x, 1.98, z + .086, .61, .28);
}

function flowerBox(M, x, wy, z) {
  const y = wy - .575;
  for (const s of [-1, 1]) {
    box(M.metal, x + s * .23, y - .02, z + .015, .03, .17, .03);
    box(M.metal, x + s * .23, y - .0875, z + .11, .03, .035, .22);
  }
  box(M.pot, x, y, z + .15, .66, .14, .18);
  quad(M.soil, [[x - .29, y + .072, z + .07], [x - .29, y + .072, z + .23],
    [x + .29, y + .072, z + .23], [x + .29, y + .072, z + .07]]);
  for (const s of [-1, 1]) {
    foliage(M, x + s * .17, y + .15, z + .15, .6);
    box(M.leaf, x + s * .17, y + .22, z + .19, .018, .12, .018);
    const cx = x + s * .17, cy = y + .28;
    quad(s < 0 ? M.flower : M.butter, [[cx, cy - .035, z + .203], [cx + .03, cy, z + .203],
      [cx, cy + .035, z + .203], [cx - .03, cy, z + .203]]);
  }
}

function laundry(M, x, y, z) {
  for (const s of [-1, 1]) box(M.steel, x + s * .31, y, z + .11, .035, .025, .22);
  box(M.steel, x, y, z + .23, .72, .025, .025);
  for (const s of [-1, 1]) {
    const cx = x + s * .15;
    box(s < 0 ? M.curtain : M.book, cx, y - .15, z + .231, .22, .3, .012);
    rect(M.trim, cx, y - .265, z + .24, .2, .014);
  }
  rect(M.brass, x - .22, y + .004, z + .244, .025, .035);
}

function livedIn(M, f) {
  const z = f.wings[0].z + f.wings[0].d / 2;
  const xs = f.kind === 0 ? [-2.6785714286, 2.6785714286] : f.kind === 1 ? [-2, 2] : [-2.075, 2.525];
  for (const x of xs) flowerBox(M, x, f.kind === 1 ? 2.69 : 4.34, z);
  laundry(M, f.kind === 0 ? -.5357142857 : f.kind === 1 ? 2.925 : .225, 5.47, z);
}

function aircon(M, x, y, z, angle) {
  local(x, y, z, angle, () => {
    for (const s of [-1, 1]) {
      box(M.metal, s * .21, -.19, .095, .03, .035, .19);
      box(M.metal, s * .21, -.095, .016, .03, .19, .032);
    }
    roundedBox(M.trim, 0, 0, .075, .65, .34, .15, .012, soft);
    cylinder(M.dark, -.12, 0, .157, .116, .012, { axis: 'z', seg: 10, res: 20 });
    cylinder(M.steel, -.12, 0, .17, .036, .01, { axis: 'z', seg: 8, res: 20 });
    for (let i = -2; i <= 2; i++) rect(M.steel, -.12, i * .039, .178, .19, .009);
    for (let i = 0; i < 4; i++) rect(M.pipe, .19, -.1 + i * .065, .155, .14, .014);
    box(M.pipe, .35, -.15, .025, .035, .5, .05);
  });
}

function utilities(M, f, row) {
  for (const b of f.wings) {
    const side = f.kind === 1 ? Math.sign(b.x) : 1;
    for (const level of f.kind === 1 ? [0] : [0, 2]) aircon(M, b.x + side * b.w / 2, 1.98 + level * 1.65,
      b.z - (f.kind === 1 ? .55 : 0), side > 0 ? 90 : -90);
    const back = b.z - b.d / 2;
    for (const s of [-1, 1]) {
      const px = b.x + s * (b.w / 2 - .12);
      cylinder(M.pipe, px, (b.top + .14) / 2, back - .085, .027, b.top - .14, { seg: 8, res: 20 });
      box(M.pipe, px, b.top - .025, back - .12, .054, .054, .16);
      box(M.pipe, px, .14, back - .11, .054, .054, .15);
      for (const y of [.45, 3.4, b.top - .25]) box(M.metal, px, y, back - .042, .075, .032, .084);
    }
    // Low-wide rooftop exhaust boxes remain below the original cream parapet.
    const vx = b.x + b.w * .26, vz = b.z - b.d * .23;
    box(M.steel, vx, b.top + .185, vz, .65, .11, .42);
    for (let i = 0; i < 5; i++) box(M.roof, vx, b.top + .246, vz - .13 + i * .065, .51, .012, .024);
  }
  const b = f.wings.at(-1), back = b.z - b.d / 2;
  for (let i = 0; i < 2; i++) {
    const bx = b.x + b.w / 2 - .4 - i * .37;
    roundedBox(i ? M.book : M.door, bx, .21, back - .09, .29, .42, .18, .012, soft);
    box(M.metal, bx, .435, back - .09, .31, .03, .2);
    label(M.labels, [i * 128, 160, 128, 40], bx, .26, back - .187, .24, .08, '-z');
  }
}

function street(M, f, row) {
  if (f.kind === 0) {
    bench(M, -3.07, 1.8, 1.12);
    plant(M, -3.08, 2.57, .92);
    plant(M, 3.08, 2.47, 1.12);
    notice(M, -3.05, f.main.z + f.main.d / 2, true);
    notice(M, 3.07, f.main.z + f.main.d / 2);
  } else if (f.kind === 1) {
    bench(M, -2.35, 2.3, 1.22);
    plant(M, 2.4, 2.3, .92);
    plant(M, 3.43, 2.3, 1.05);
    notice(M, -2, f.wings[0].z + f.wings[0].d / 2);
    box(M.wood, 1.7, .28, 2.19, .55, .56, .3);
    label(M.labels, [0, 126, 256, 31], 1.7, .41, 2.346, .48, .09);
    box(M.dark, 1.7, .52, 2.349, .38, .018, .009);
  } else {
    bench(M, -.7, 1.83, 1.4);
    plant(M, -2.42, 1.92, 1.05);
    plant(M, 4.65, 2.1, .85);
    notice(M, -.7, f.main.z + f.main.d / 2);
    box(M.wood, .53, .24, 1.52, .46, .48, .28);
    label(M.labels, [0, 126, 256, 31], .53, .36, 1.666, .4, .08);
    box(M.dark, .53, .45, 1.669, .33, .016, .009);
  }
}

function exactBounds(row) {
  const parts = allParts().filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const lo = [-row.w / 2, 0, -row.d / 2], hi = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) if (Math.abs(min[k] - lo[k]) > 1e-6 || Math.abs(max[k] - hi[k]) > 1e-6) {
    throw Error(`bld422 bounds ${k}: ${min[k]} .. ${max[k]}, expected ${lo[k]} .. ${hi[k]}`);
  }
  const count = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (count > 10000) throw Error(`bld422 over budget: ${count} points`);
}

export default async function make(row) {
  const f = form(row), materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  add('wall', [[.94, .86, .68, 1], [.96, .885, .7, 1], [.94731, .87137, .70838, 1]][f.kind]);
  add('trim', [.94731, .87137, .70838, 1]);
  add('stone', [.57758, .521, .41254, 1]);
  add('roof', [.12214, .17789, .20156, 1]);
  add('accent', [[.14413, .28744, .34191, 1], [.13, .265, .33, 1], [.14, .29, .35, 1]][f.kind]);
  add('glass', [.346704, .62396, .55834, 1]);
  add('door', [[.13843, .26225, .22697, 1], [.065, .135, .23, 1], [.07, .235, .25, 1]][f.kind]);
  add('brass', [.65837, .43966, .14703, 1]);
  add('metal', rgba(P.charcoal, .38)); add('dark', rgba(P.charcoal, .2));
  add('steel', rgba(P.steel, .48)); add('pipe', rgba(P.teal, .48));
  add('curtain', rgba([P.cream, P.lilac, P.peach][f.kind], .92));
  add('pot', rgba([P.clay, P.sky, P.peach][f.kind], .65));
  add('soil', rgba(WOODS.walnut.base, .2)); add('leaf', rgba(P.sage, .34));
  add('flower', rgba(P.blush, .88));
  add('book', rgba([P.clay, P.navy, P.teal][f.kind], .62));
  add('butter', rgba(P.butter, .8)); add('screen', rgba(P.mint, .65)); add('lamp', rgba(P.butter));
  add('wood', [1, 1, 1, 1], { texture: 2 });
  add('signs', [1, 1, 1, 1], { texture: 0 }); add('labels', [1, 1, 1, 1], { texture: 1 });

  for (const b of f.wings) shell(M, b);
  if (f.stair) shell(M, f.stair, M.accent);
  if (f.annex) shell(M, f.annex);
  roofs(M, f);
  windows(M, f);
  entrance(M, f, row);
  utilities(M, f, row);
  street(M, f, row);
  livedIn(M, f);
  exactBounds(row);
  // The first comparison showed the default .55 bake greying the source's
  // cream, blue and jade. Preserve their colours and use the requested light bake.
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
