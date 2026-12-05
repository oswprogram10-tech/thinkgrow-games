import { allParts, box as kitBox, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { bundleTextures } from './_bundle-bld423-art.mjs';

const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const soft = (m, x, y, z, w, h, d, r = .018) => roundedBox(m, x, y, z, w, h, d, r, { seg: 1, res: 10 });
const tube = (m, x, y, z, r, length, axis = 'y', seg = 8) => cylinder(m, x, y, z, r, length, { axis, seg, res: 10 });

function box(...args) { const p = kitBox(...args); p.solidBox = true; return p; }

// Remove only a rectangular face entirely enclosed by another opaque, axis-aligned box.
// Frames, battens and service fittings retain their visible thickness and independent shapes.
function omitBuriedFaces() {
  const solids = allParts().filter(p => p.solidBox);
  for (const p of solids) {
    if (p.positions.length !== 72) continue;
    const positions = [], normals = [], uvs = [], indices = [];
    for (let f = 0; f < 6; f++) {
      const start = f * 4, n = p.normals.slice(start * 3, start * 3 + 3);
      const pts = Array.from({ length: 4 }, (_, i) => p.positions.slice((start + i) * 3, (start + i) * 3 + 3));
      const center = [0, 1, 2].map(k => pts.reduce((s, v) => s + v[k] / 4, 0));
      const hidden = solids.some(q => q !== p && pts.every(v => v.every((x, k) => {
        const at = x * .9999 + center[k] * .0001 + n[k] * .0003;
        return at >= q.box.min[k] && at <= q.box.max[k];
      })));
      if (hidden) continue;
      const base = positions.length / 3;
      for (let i = 0; i < 4; i++) {
        positions.push(...pts[i]); normals.push(...p.normals.slice((start + i) * 3, (start + i) * 3 + 3));
        uvs.push(...p.uvs.slice((start + i) * 2, (start + i) * 2 + 2));
      }
      indices.push(...p.indices.slice(f * 6, f * 6 + 6).map(i => i - start + base));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = indices;
  }
}

function weldSolidColors(materials) {
  for (const p of allParts()) {
    if (materials[p.material].texture !== undefined) continue;
    const positions = [], normals = [], uvs = [], remap = [], seen = new Map();
    for (let i = 0; i < p.positions.length / 3; i++) {
      const pos = p.positions.slice(i * 3, i * 3 + 3), n = p.normals.slice(i * 3, i * 3 + 3);
      const key = [...pos, ...n].map(v => Math.round(v * 1e6)).join(',');
      if (!seen.has(key)) { seen.set(key, positions.length / 3); positions.push(...pos); normals.push(...n); uvs.push(0, 0); }
      remap.push(seen.get(key));
    }
    p.positions = positions; p.normals = normals; p.uvs = uvs; p.indices = p.indices.map(i => remap[i]);
  }
}

function face(material, vertices) {
  const n = unit(cross(vertices[1].map((v, k) => v - vertices[0][k]), vertices[2].map((v, k) => v - vertices[0][k])));
  const indices = [];
  for (let i = 1; i < vertices.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: vertices.flat(), normals: vertices.flatMap(() => n),
    uvs: vertices.flatMap(v => [v[0], v[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...vertices.map(v => v[k]))), max: [0, 1, 2].map(k => Math.max(...vertices.map(v => v[k]))) } };
  allParts().push(part); return part;
}

// A small indexed roof grid, with vertex normals following the sweep instead of a tile texture.
function patch(material, nu, nv, at) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = at(u, v), e = .00001;
    const a = at(Math.min(1, u + e), v), b = at(Math.max(0, u - e), v);
    const c = at(u, Math.min(1, v + e)), d = at(u, Math.max(0, v - e));
    let n = unit(cross(a.map((x, k) => x - b[k]), c.map((x, k) => x - d[k])));
    if (n[1] < 0) n = n.map(x => -x);
    positions.push(...p); normals.push(...n); uvs.push(u, v);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = b + nu + 1, d = a + nu + 1;
    const p = positions.slice(a * 3, a * 3 + 3), q = positions.slice(b * 3, b * 3 + 3), r = positions.slice(c * 3, c * 3 + 3);
    const n = cross(q.map((v, k) => v - p[k]), r.map((v, k) => v - p[k]));
    indices.push(...(n[1] >= 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]));
  }
  const part = { material, positions, normals, uvs, indices,
    box: { min: [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k))),
      max: [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k))) } };
  allParts().push(part); return part;
}

function atlas(mat, x, y, z, w, h, facing, rect) {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, a, b] = rect;
  p.uvs = [u / 256, (v + b) / 256, (u + a) / 256, (v + b) / 256, (u + a) / 256, v / 256, u / 256, v / 256];
  return p;
}

function foliage(mat, x, y, z, rx, ry, rz) {
  const positions = [x, y - ry, z], normals = [0, -1, 0], uvs = [0, 0], indices = [], seg = 8;
  for (let j = 1; j < 4; j++) {
    const a = -Math.PI / 2 + j * Math.PI / 4;
    for (let i = 0; i <= seg; i++) {
      const b = i / seg * Math.PI * 2, n = [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)];
      positions.push(x + rx * n[0], y + ry * n[1], z + rz * n[2]);
      normals.push(...unit([n[0] / rx, n[1] / ry, n[2] / rz])); uvs.push(i / seg, j / 4);
    }
  }
  const top = positions.length / 3; positions.push(x, y + ry, z); normals.push(0, 1, 0); uvs.push(0, 1);
  for (let i = 0; i < seg; i++) {
    indices.push(0, i + 1, i + 2);
    for (let j = 0; j < 2; j++) { const k = 1 + j * (seg + 1) + i; indices.push(k, k + seg + 2, k + 1, k, k + seg + 1, k + seg + 2); }
    const k = 1 + 2 * (seg + 1) + i; indices.push(k, top, k + 1);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices, box: { min: [x - rx, y - ry, z - rz], max: [x + rx, y + ry, z + rz] } });
}

function plant(M, x, z, { floor = 0, size = 1, bloom = false, bound = false } = {}) {
  // The two original 50 cm crowns still determine the front edge of the small houses.
  tube(M.stone, x, floor + .035 * size, z, .185 * size, .07 * size);
  tube(M.pot, x, floor + .185 * size, z, .16 * size, .23 * size);
  tube(M.potRim, x, floor + .295 * size, z, .18 * size, .045 * size);
  tube(M.soil, x, floor + .32 * size, z, .145 * size, .012 * size);
  box(M.timber, x, floor + .41 * size, z, .035 * size, .2 * size, .035 * size);
  foliage(M.leaf, x, floor + .5 * size, z, .25 * size, .2 * size, .25 * size);
  foliage(M.leafLight, x - .07 * size, floor + .61 * size, z - .02 * size, .13 * size, .12 * size, .13 * size);
  if (bloom) for (const [dx, dz] of [[-.12, .08], [.1, -.1], [.09, .12]]) foliage(M.flower, x + dx * size, floor + .665 * size, z + dz * size, .045 * size, .04 * size, .045 * size);
  if (bound) {
    // Keep an exact, real geometric leaf tip at the original footprint limit.
    face(M.leaf, [[x - .08, floor + .49, z + .22], [x, floor + .51, z + .25], [x + .08, floor + .49, z + .22]]);
  }
}

function window(M, x, y, z, w, h, facing, lived = false) {
  const start = allParts().length;
  box(M.glass, 0, 0, .077, w - .13, h - .13, .036);
  for (const s of [-1, 1]) {
    box(M.trim, s * (w / 2 - .0325), 0, .033, .065, h, .075);
    box(M.trim, 0, s * (h / 2 - .0325), .033, w - .13, .065, .075);
  }
  // Clean original amber glazing behind 2.5 cm timber lattice; every layer has a distinct depth.
  for (let i = 1; i < 4; i++) box(M.lattice, (w - .13) * (i / 4 - .5), 0, .106, .025, h - .13, .026);
  for (let i = 1; i < 4; i++) box(M.lattice, 0, (h - .13) * (i / 4 - .5), .108, w - .13, .025, .026);
  box(M.trim, 0, -h / 2 - .005, .09, w + .09, .07, .19);
  if (lived) {
    box(M.curtain, -(w - .13) / 2 + .038, .015, .099, .07, h - .17, .006);
    box(M.oak, .035, -h / 2 + .18, .099, w * .5, .025, .007);
    for (let i = 0; i < 3; i++) box(i % 2 ? M.teal : M.flower, -.02 + i * .06, -h / 2 + .24, .099, .045, .1 + i * .018, .008);
  }
  const rotY = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function houseShell(M, f, { frontWindows = true, rearWindows = true, sideWindows = true, wood = false } = {}) {
  const { x, z, w, d } = f, front = z + d / 2, back = z - d / 2;
  box(M.stone, x, .1, z, w + .15, .16, d + .15);
  box(wood ? M.siding : M.wall, x, 1.08, z, w, 1.8, d);
  // The original front has 7 cm posts and 6 cm horizontal members.
  for (const sx of [-1, 1]) {
    box(M.timber, x + sx * w / 2, 1.08, front + .014, .07, 1.8, .07);
    box(M.timber, x + sx * w / 2, 1.08, back + .014, .07, 1.8, .07);
  }
  for (const yy of [.21, 1.11, 2.01]) box(M.timber, x, yy, front + .025, w, .06, .06);
  for (const sx of [-1, 1]) for (const yy of [.21, 2.01]) box(M.timber, x + sx * (w / 2 + .008), yy, z, .055, .06, d);
  // Narrow individual battens on the back remain individual parts, matching the original timber facade.
  const n = Math.round(w / .2);
  for (let i = 0; i <= n; i++) box(M.lattice, x - w / 2 + i * w / n, 1.08, back - .015, .025, 1.8, .03);
  if (wood) for (const sx of [-1, 1]) for (let i = 1; i < 10; i++) box(M.lattice, x + sx * (w / 2 + .006), 1.08, back + i * d / 10, .016, 1.8, .018);
  if (frontWindows) for (const sx of [-1, 1]) window(M, x + sx * w * .28, 1.185, front, .77, .91, '+z', true);
  if (rearWindows) for (const sx of [-1, 1]) window(M, x + sx * w * .25, 1.22, back, Math.min(.73, w * .22 + .13), .78, '-z');
  if (sideWindows) for (const sx of [-1, 1]) for (const sz of [-1, 1]) window(M, x + sx * w / 2, 1.145, z + sz * d * .27, Math.max(.47, Math.min(.73, d * .2 + .13)), .83, sx > 0 ? '+x' : '-x');
}

function roof(M, f, { tiled, kind, height }) {
  const rw = f.w + .4, rd = f.d + .4, half = rd / 2, ridgeY = height - (tiled ? .1883 : .0683), eave = tiled ? 2.16 : 1.98;
  const rise = ridgeY - eave;
  const curve = t => {
    if (!tiled) return t;
    const ys = [0, .1574 / .77, .367 / .77, .5747 / .77, 1], a = Math.min(3, Math.floor(t * 4)), u = t * 4 - a;
    return ys[a] * (1 - u) + ys[a + 1] * u;
  };
  const uplift = x => {
    if (!tiled) return 0;
    // Match the actual eight-segment roof mesh. Analytic rolls otherwise sink between its samples.
    const u = Math.max(0, Math.min(8, (x - f.x + rw / 2) / rw * 8));
    const i = Math.min(7, Math.floor(u)), t = u - i;
    return .12 * ((1 - t) * Math.abs(i / 4 - 1) ** 7 + t * Math.abs((i + 1) / 4 - 1) ** 7);
  };
  const topAt = (x, t) => eave + rise * curve(t) + uplift(x);
  const xl = f.x - rw / 2, xr = f.x + rw / 2;
  for (const side of [-1, 1]) {
    patch(M.roof, 8, tiled ? 4 : 1, (u, t) => { const x = xl + u * rw; return [x, topAt(x, t), f.z + side * half * (1 - t)]; });
    // Original fascia: a straight, 12 cm solid beam, not a deep skirt closing the swept eave.
    const edgeZ = f.z + side * half;
    box(M.roof, f.x, tiled ? 2.11 : 1.93, edgeZ, rw, .12, .09);
    if (tiled) {
      const n = Math.round(rw / .19);
      // Three vertices around each low roll are enough at town-view distance.
      for (let i = 0; i < n; i++) {
        const x = xl + (i + .5) * rw / n;
        patch(M.roof, 2, 4, (a, t) => {
          const xx = x + (a - .5) * .046;
          return [xx, topAt(xx, t) + .002 + Math.sin(a * Math.PI) * .032, f.z + side * half * (1 - t)];
        });
      }
      const nr = Math.floor(rw / .43);
      for (let i = 0; i < nr; i++) box(M.oak, xl + (i + .5) * rw / nr, 1.955, f.z + side * (half - .16), .045, .065, .26);
    } else {
      // Original straw lashings / wooden shingle battens run left-right over both straight slopes.
      for (let i = 0; i < 4; i++) {
        const t = .08 + i * .235, z = f.z + side * half * (1 - t), angle = Math.atan2(rise, half);
        const y = topAt(f.x, t) + .0125 / Math.cos(angle);
        const p = box(kind === 'wood' ? M.timber : M.lattice, f.x, y, z, rw, .025, .035);
        transform(p, { rotX: side * angle * 180 / Math.PI, about: [f.x, y, z] });
        p.solidBox = false;
      }
    }
  }
  for (const side of [-1, 1]) {
    const x = f.x + side * rw / 2, pts = [[x, 1.88, f.z - half - .045], [x, 1.88, f.z + half + .045], [x, topAt(x, 0), f.z + half]];
    for (let i = 1; i <= 4; i++) pts.push([x, topAt(x, i / 4), f.z + half * (1 - i / 4)]);
    for (let i = 3; i >= 0; i--) pts.push([x, topAt(x, i / 4), f.z - half * (1 - i / 4)]);
    face(M.roof, side > 0 ? pts.reverse() : pts);
  }
  // A continuous swept ridge cap follows the original raised ends. Its high point is exactly row.h.
  for (let i = 0; i < 16; i++) {
    const a = xl + i * rw / 16, b = xl + (i + 1) * rw / 16, ya = topAt(a, 1), yb = topAt(b, 1);
    face(M.roof, [[a, ya + .018, f.z + .052], [b, yb + .018, f.z + .052], [b, yb + .0683, f.z], [a, ya + .0683, f.z]]);
    face(M.roof, [[b, yb + .018, f.z - .052], [a, ya + .018, f.z - .052], [a, ya + .0683, f.z], [b, yb + .0683, f.z]]);
  }
}

function door(M, x, z, kind, signIndex) {
  // House door, its original dimensions, deep saturated timber and separate jambs.
  for (const s of [-1, 1]) box(M.trim, x + s * .4, .915, z + .06, .08, 1.47, .08);
  box(M.trim, x, 1.61, z + .06, .88, .08, .08);
  box(M.door, x, .855, z + .125, .72, 1.35, .06);
  for (const dx of [-.21, 0, .21]) box(M.lattice, x + dx, .855, z + .164, .03, 1.15, .012);
  for (const yy of [.36, 1.35]) for (const dx of [-.29, .29]) box(M.dark, x + dx, yy, z + .17, .08, .028, .016);
  tube(M.brass, x + .21, .87, z + .19, .027, .035, 'z');
  box(M.stone, x, .04, z + .18, .9, .08, .28);
  box(M.stone, x, .1, z + .3, .9, .08, .28);
  soft(M.timber, x, 1.81, z + .088, 1.32, .245, .055, .014);
  atlas(M.art, x, 1.81, z + .12, 1.27, .218, '+z', [0, signIndex * 48, 256, 44]);
  lamp(M, x - .53, 1.67, z + .025);
}

function lamp(M, x, y, z) {
  box(M.dark, x, y + .07, z + .035, .045, .06, .09);
  box(M.lamp, x, y, z + .105, .105, .16, .08);
  for (const s of [-1, 1]) box(M.timber, x + s * .059, y, z + .105, .02, .19, .095);
  box(M.timber, x, y + .1, z + .1, .17, .035, .14);
  box(M.timber, x, y - .1, z + .1, .14, .025, .11);
}

function veranda(M, x, z, width, postTop = 1.75) {
  box(M.deck, x, .135, z, width, .13, .7, { uv: .8 });
  const n = Math.round(width / .25);
  for (let i = 1; i < n; i++) box(M.lattice, x - width / 2 + i * width / n, .204, z, .009, .008, .66);
  for (const s of [-1, 1]) {
    box(M.stone, x + s * (width / 2 - .1), .23, z + .27, .14, .06, .14);
    box(M.door, x + s * (width / 2 - .1), (.26 + postTop) / 2, z + .27, .09, postTop - .26, .09);
  }
}

function bench(M, x, z, floor = 0, w = .82) {
  for (const s of [-1, 1]) box(M.timber, x + s * w * .34, floor + .18, z, .055, .36, .24);
  for (let i = 0; i < 3; i++) box(M.deck, x, floor + .38, z - .1 + .1 * i, w, .055, .08, { uv: .7 });
  for (const s of [-1, 1]) box(M.timber, x + s * w * .36, floor + .56, z - .11, .04, .4, .035);
  box(M.deck, x, floor + .7, z - .12, w, .1, .04);
}

function windowBox(M, x, y, z, facing) {
  const start = allParts().length;
  box(M.pot, 0, 0, .09, .6, .13, .18);
  box(M.soil, 0, .07, .09, .54, .012, .14);
  box(M.oak, 0, -.027, .184, .61, .03, .015);
  for (const dx of [-.18, 0, .18]) {
    box(M.timber, dx, .11, .09, .02, .08, .02);
    foliage(M.leaf, dx, .18, .09, .12, .105, .09);
    foliage(M.flower, dx + .025, .275, .105, .045, .04, .045);
  }
  const rotY = facing === '-x' ? -90 : facing === '+x' ? 90 : facing === '-z' ? 180 : 0;
  for (const p of allParts().slice(start)) transform(p, { rotY, move: [x, y, z] });
}

function gate(M, row, signIndex, floor = 0) {
  // Catalog interaction markers sit 10 cm outside every original asset, along the approach normal.
  // Keep the real threshold inside that existing boundary instead of changing the centered footprint.
  const x = row.entrance.x, z = row.entrance.z - .1, width = .91, y = floor + .59;
  for (const s of [-1, 1]) {
    box(M.stone, x + s * .52, floor + .07, z - .08, .16, .14, .16);
    box(M.door, x + s * .52, floor + .65, z - .08, .09, 1.16, .1);
    box(M.oak, x + s * .52, floor + 1.25, z - .08, .13, .045, .14);
    box(M.door, x + s * .235, y, z - .055, .445, .96, .056);
    for (let i = 0; i < 3; i++) box(M.lattice, x + s * .235 + (i - 1) * .116, y, z - .02, .022, .87, .012);
    for (const yy of [floor + .27, floor + .92]) box(M.timber, x + s * .235, yy, z - .014, .44, .045, .018);
    tube(M.brass, x + s * .06, floor + .63, z - .006, .023, .01, 'z');
  }
  box(M.stone, x, floor + .035, z - .14, 1.13, .07, .28);
  box(M.teal, x - .52, floor + 1.04, z - .025, .27, .14, .008);
  atlas(M.art, x - .52, floor + 1.04, z - .016, .25, .125, '+z', [signIndex * 64, 192, 64, 32]);
  lamp(M, x + .52, floor + 1.04, z - .18);
}

function utility(M, f, row, kind, L = false) {
  const back = f.z - f.d / 2, left = f.x - f.w / 2, right = f.x + f.w / 2;
  // Original ondol chimney keeps its 38 cm shaft, 48 cm cap and original 2.37 m top.
  if (!L) {
    const cx = -row.w / 2 + .24, cz = -.765;
    box(M.chimney, cx, 1.2, cz, .38, 2.1, .38);
    box(M.stone, cx, .075, cz, .42, .15, .42);
    box(M.slate, cx, 2.31, cz, .48, .12, .48);
    box(M.dark, cx - .195, .49, cz, .012, .35, .23);
    for (const y of [.96, 1.63, 2.2]) box(M.stone, cx - .195, y, cz, .012, .025, .38);
    box(M.dark, cx, 2.255, cz + .199, .25, .045, .01);
  }
  const acx = f.x + f.w * .03, acy = .73;
  for (const s of [-1, 1]) box(M.dark, acx + s * .24, acy - .235, back - .07, .035, .05, .2);
  soft(M.trim, acx, acy, back - .115, .65, .42, .22);
  tube(M.dark, acx - .13, acy, back - .232, .145, .012, 'z', 12);
  tube(M.steel, acx - .13, acy, back - .235, .045, .012, 'z');
  for (let i = 0; i < 4; i++) box(M.steel, acx + .19, acy - .105 + i * .07, back - .233, .15, .02, .014);
  box(M.pipe, acx + .35, acy + .04, back - .035, .025, .54, .06);
  for (const sx of [-1, 1]) {
    const x = f.x + sx * (f.w / 2 - .12);
    tube(M.pipe, x, 1.04, back - .055, .026, 1.72);
    box(M.pipe, x, 1.92, back - .07, .052, .08, .18);
    for (const yy of [.46, 1.53]) box(M.dark, x, yy, back - .032, .075, .027, .064);
  }
  box(M.pipe, f.x, 1.96, back - .11, f.w + .08, .065, .075);
  const bx = left + .39;
  const floor = L ? .07 : 0;
  box(M.teal, bx, floor + .25, back - .1, .26, .5, .2);
  box(M.dark, bx, floor + .515, back - .1, .29, .04, .22);
  atlas(M.art, bx, floor + .3, back - .205, .23, .075, '-z', [82, 228, 110, 28]);
  // A modest wall vent under the back eave avoids adding a new rooftop silhouette.
  box(M.dark, f.x + f.w * .26, 1.79, back - .035, .28, .13, .07);
  for (let i = 0; i < 3; i++) box(M.steel, f.x + f.w * .26, 1.75 + i * .035, back - .076, .23, .014, .014);
}

function smallHouse(M, row, kind, index) {
  const wood = kind === 'wood', f = { x: wood ? .17 : .07, z: -.465, w: wood ? row.w - .94 : row.w - .54, d: row.d - 1.42 };
  houseShell(M, f, { wood });
  roof(M, f, { tiled: kind === 'tile', kind, height: row.h });
  veranda(M, f.x, .935, 3.8);
  door(M, row.entrance.x, f.z + f.d / 2, kind, index);
  utility(M, f, row, kind);
  for (const s of [-1, 1]) plant(M, row.entrance.x + s * 1.3, 1.635, { bloom: s > 0 && kind !== 'tile', bound: true });
  bench(M, f.x + .99, 1.035, .2, .68);
  box(M.teal, f.x + .82, .625, 1.06, .2, .035, .14);
  box(M.curtain, f.x + .82, .648, 1.06, .19, .012, .13);
  tube(M.trim, f.x + 1.16, .633, 1.06, .036, .05);
  // An old enamel mailbox is fixed to the left veranda post.
  box(M.teal, f.x - 1.8, .87, 1.265, .24, .28, .1);
  box(M.dark, f.x - 1.8, .95, 1.32, .17, .022, .012);
  atlas(M.art, f.x - 1.8, .82, 1.321, .2, .075, '+z', [0, 228, 78, 28]);
  gate(M, row, index);
}

function courtyard(M, row, index) {
  // Two closed wings, with BOTH original giwa ridges running left-right.
  const back = { x: 0, z: -1.525, w: row.w - .4, d: 1.7 };
  const wing = { x: 1.8, z: .475, w: 1.7, d: 3.8 };
  // The warm compact courtyard slab exists in this original; no surrounding pavement is added.
  box(M.earth, 0, .035, .025, row.w, .07, 5);
  houseShell(M, back, { sideWindows: false });
  houseShell(M, wing, { frontWindows: false, rearWindows: false, sideWindows: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) window(M, back.x + sx * back.w / 2, 1.145, back.z + sz * back.d * .27, .47, .83, sx > 0 ? '+x' : '-x');
  for (const z of [-.551, 1.501]) for (const sx of [-1, 1]) window(M, wing.x + sx * wing.w / 2, 1.145, z, .73, .83, sx > 0 ? '+x' : '-x', sx < 0);
  roof(M, back, { tiled: true, height: row.h });
  roof(M, wing, { tiled: true, height: row.h });
  // The courtyard wing's original blank front remains a wall; a small plaque makes its name readable.
  box(M.timber, wing.x, 1.73, 2.3975, 1.3, .24, .045);
  atlas(M.art, wing.x, 1.73, 2.424, 1.25, .215, '+z', [0, index * 48, 256, 44]);
  windowBox(M, .95, .6, 1.501, '-x');
  // A low ondol vent on the rear slope stays well below the original ridge height.
  tube(M.slate, -.82, 2.4, -2.21, .075, .22);
  box(M.slate, -.82, 2.525, -2.21, .22, .04, .22);
  veranda(M, 0, -.575, 2.4, 1.7);
  door(M, 0, -.675, 'tile', index);
  utility(M, back, row, 'tile', true);
  plant(M, -1.3, 1.825, { floor: .07, bloom: true });
  plant(M, .54, .7, { floor: .07, size: .7 });
  bench(M, -1.55, .28, .07, 1.05);
  // A low tea tray and two earthenware jars give the open yard its own daily life.
  box(M.deck, -.35, .38, .48, .6, .055, .38, { uv: .7 });
  for (const sx of [-1, 1]) box(M.timber, -.35 + sx * .22, .21, .48, .05, .28, .27);
  tube(M.pot, -.43, .46, .48, .08, .1);
  tube(M.trim, -.18, .438, .49, .045, .06);
  for (const [x, z, s] of [[-2.28, -.02, 1], [-2.27, .48, .8]]) {
    tube(M.stone, x, .11, z, .2 * s, .08);
    foliage(M.jar, x, .3 * s + .07, z, .19 * s, .24 * s, .19 * s);
    tube(M.jar, x, .53 * s + .07, z, .13 * s, .04);
  }
  gate(M, row, index, 0);
}

export async function makeHanok(row, kind, index) {
  const materials = [], M = {};
  const add = (name, color, extra = {}) => { M[name] = materials.push({ name, color, ...extra }) - 1; };
  add('wall', [.94, .86, .68, 1]);
  add('trim', [.9473, .8714, .7084, 1]);
  add('siding', [.6172, .402, .1651, 1]);
  add('timber', [.1845, .0823, .0423, 1]);
  add('lattice', [.6172, .402, .1651, 1]);
  add('door', [.314, .1356, .063, 1]);
  add('roof', kind === 'straw' ? [.624, .4452, .1812, 1] : kind === 'wood' ? [.6172, .402, .1651, 1] : [.1221, .1779, .2016, 1]);
  add('slate', [.1221, .1779, .2016, 1]);
  add('glass', [.8963, .807, .5972, 1]);
  add('stone', [.5776, .521, .4125, 1]);
  add('chimney', [.4125, .3712, .2918, 1]);
  add('earth', [.7084, .5711, .3663, 1]);
  add('pot', [.4851, .159, .0887, 1]);
  add('potRim', rgb(P.clay, .68));
  add('jar', [.22, .105, .065, 1]);
  add('soil', rgb(P.charcoal, .35));
  add('leaf', [.2831, .3663, .1812, 1]);
  add('leafLight', rgb(P.sage, .64));
  add('flower', rgb(kind === 'straw' ? P.butter : P.blush));
  add('dark', rgb(P.charcoal, .4));
  add('brass', [.6584, .4397, .147, 1]);
  add('steel', rgb(P.steel, .45));
  add('pipe', rgb(P.teal, .4));
  add('teal', rgb(P.teal, .58));
  add('curtain', rgb(kind === 'wood' ? P.peach : P.cream));
  add('lamp', rgb(P.butter));
  add('art', [1, 1, 1, 1], { texture: 0 });
  add('deck', [1, 1, 1, 1], { texture: 1 });
  add('oak', [1, 1, 1, 1], { texture: 2 });
  if (kind === 'courtyard') courtyard(M, row, index);
  else smallHouse(M, row, kind, index);
  omitBuriedFaces();
  weldSolidColors(materials);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
