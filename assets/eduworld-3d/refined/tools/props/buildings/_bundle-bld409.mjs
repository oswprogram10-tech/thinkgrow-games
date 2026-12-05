import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P } from '../../style.mjs';
import { drawing } from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const SOFT = { seg: 1, res: 0.35 };

const HOUSE = {
  '001': { title: '바람길집', address: '12-3', sign: '#376b62', door: [.075, .245, .205, 1], accent: '#84b9a6' },
  '002': { title: '둘레마루', address: '27-1', sign: '#8c573c', door: [.20, .11, .075, 1], accent: '#d5a466' },
  '003': { title: '빗물마당', address: '18-2', sign: '#397a80', door: [.08, .20, .27, 1], accent: '#59a8a3' },
  '004': { title: '높은환기집', address: '34', sign: '#5a6e86', door: [.24, .095, .115, 1], accent: '#8299b0' },
};

let ART;
async function bundleTextures() {
  ART ??= (async () => {
    const signRows = Object.values(HOUSE).map((h, i) => {
      const y = i * 128;
      return `<rect x="6" y="${y + 7}" width="500" height="114" rx="15" fill="${h.sign}" stroke="#f3dfad" stroke-width="6"/>` +
        `<circle cx="52" cy="${y + 64}" r="27" fill="#f5e4b6"/><path d="M34 ${y + 66} L52 ${y + 48} L70 ${y + 66} V${y + 81} H34Z" fill="${h.sign}"/><rect x="48" y="${y + 66}" width="9" height="15" fill="#f5e4b6"/>` +
        `<text x="285" y="${y + 80}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="56" fill="#fff9e9">${h.title}</text>`;
    }).join('');
    const numbers = Object.values(HOUSE).map((h, i) => {
      const x = i * 128;
      return `<rect x="${x + 5}" y="5" width="118" height="118" rx="12" fill="#f6edcf" stroke="#704e36" stroke-width="5"/><text x="${x + 64}" y="80" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="31" fill="#403d35">${h.address}</text>`;
    }).join('');
    return [await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${signRows}</svg>`, 512, 512),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128">${numbers}</svg>`, 512, 128)];
  })();
  return ART;
}

function addPolygon(material, vertices, facing) {
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let pts = vertices.map(p => [...p]);
  let normal = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
  if (facing && dot(normal, facing) < 0) { pts.reverse(); normal = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])); }
  const len = Math.hypot(...normal) || 1, n = normal.map(v => v / len), indices = [];
  for (let i = 1; i < pts.length - 1; i++) indices.push(0, i, i + 1);
  const P = pts.flat();
  allParts().push({ material, positions: P, normals: pts.flatMap(() => n),
    uvs: pts.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...pts.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...pts.map(p => p[k]))) } });
}

function atlasDecal(material, rect, x, y, z, w, h, facing = '+z', tw = 512, th = 512) {
  const p = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  p.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return p;
}

function local(x, y, z, angle, build) {
  const first = allParts().length;
  build();
  for (const part of allParts().slice(first)) transform(part, { rotY: angle, move: [x, y, z] });
}

function gable(M, x0, x1, z0, z1, eave, ridge) {
  const xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
  addPolygon(M.roof, [[x0, eave, z1], [x1, eave, z1], [x1, ridge, zm], [x0, ridge, zm]], [0, 1, 0]);
  addPolygon(M.roof, [[x1, eave, z0], [x0, eave, z0], [x0, ridge, zm], [x1, ridge, zm]], [0, 1, 0]);
  // With the ridge running left-right, the triangular gable ends are on the
  // two x ends; the original keeps them in slate, so they use the roof material.
  addPolygon(M.roof, [[x0, eave, z0], [x0, eave, z1], [x0, ridge, zm]], [-1, 0, 0]);
  addPolygon(M.roof, [[x1, eave, z1], [x1, eave, z0], [x1, ridge, zm]], [1, 0, 0]);
  box(M.roof, (x0 + x1) / 2, eave - .045, z1 - .045, x1 - x0, .11, .07);
  box(M.roof, (x0 + x1) / 2, eave - .045, z0 + .045, x1 - x0, .11, .07);
}

function hipRoof(M, row) {
  const w = row.w, d = row.d, x = w / 2, z = d / 2, eave = 2.41, ridge = row.h, halfRidge = 1.39;
  addPolygon(M.roof, [[-x, eave, z], [x, eave, z], [halfRidge, ridge, 0], [-halfRidge, ridge, 0]], [0, 1, 0]);
  addPolygon(M.roof, [[x, eave, -z], [-x, eave, -z], [-halfRidge, ridge, 0], [halfRidge, ridge, 0]], [0, 1, 0]);
  addPolygon(M.roof, [[-x, eave, -z], [-x, eave, z], [-halfRidge, ridge, 0]], [-1, .2, 0]);
  addPolygon(M.roof, [[x, eave, z], [x, eave, -z], [halfRidge, ridge, 0]], [1, .2, 0]);
  for (const s of [-1, 1]) {
    box(M.roof, 0, eave - .045, s * (z - .035), w, .11, .07);
    box(M.roof, s * (x - .035), eave - .045, 0, .07, .11, d);
  }
}

function win(M, x, y, z, w, h, facing = '+z', style = 0) {
  const angle = facing === '+x' ? 90 : facing === '-x' ? -90 : facing === '-z' ? 180 : 0;
  local(x, y, z, angle, () => {
    // A single clean, flat jade pane with the original cream rails; the furnishings sit just in front of it.
    box(M.glass, 0, 0, .031, w - .13, h - .13, .026);
    for (const s of [-1, 1]) {
      box(M.trim, s * (w / 2 - .032), 0, .057, .064, h, .075);
      box(M.trim, 0, s * (h / 2 - .032), .057, w - .13, .064, .075);
      box(style % 2 ? M.curtain : M.paper, s * (w / 2 - .115), .005, .052, .065, h - .17, .012);
    }
    box(M.trim, 0, 0, .091, .032, h - .13, .026);
    box(M.trim, 0, -.015, .094, w - .13, .032, .026);
    box(M.trim, 0, -h / 2 - .012, .067, w + .10, .075, .18);
    // Small, bright household silhouettes behind the pane make the windows feel inhabited.
    if (style % 2 === 0) {
      box(M.wood, -.10, -h * .22, .053, w * .48, .035, .028);
      box(M.clay, .16, -h * .11, .06, .12, .16, .045);
      box(M.leaf, .16, .025, .062, .13, .12, .045);
    } else {
      for (let i = 0; i < 3; i++) box(i % 2 ? M.book : M.wood, -.08 + i * .11, -h * .2 + i * .07, .054, .075, .055, .028);
      box(M.paper, .18, -.10, .055, .12, .23, .025);
    }
  });
}

function door(M, row, wallFront) {
  const { x, z } = row.entrance;
  const frameZ = z - .025;
  // The marker is the outer threshold. A short, open-sided return links it to the original wall line on the veranda house.
  if (z - wallFront > .28) for (const s of [-1, 1])
    box(M.wall, x + s * .48, .94, (wallFront + z) / 2, .075, 1.52, z - wallFront);
  for (const s of [-1, 1]) box(M.trim, x + s * .47, .99, frameZ, .075, 1.68, .10);
  box(M.trim, x, 1.83, frameZ, 1.01, .075, .10);
  box(M.door, x, .96, z + .012, .83, 1.54, .075);
  for (const s of [-1, 1]) box(M.doorPanel, x + s * .19, 1.11, z + .055, .25, .77, .018);
  box(M.doorPanel, x, .53, z + .055, .52, .30, .018);
  box(M.brass, x + .27, .98, z + .077, .035, .19, .025);
  cylinder(M.brass, x + .27, .99, z + .098, .032, .018, { axis: 'z', seg: 8, res: 8 });
  box(M.stone, x, .07, z - .025, 1.02, .14, .22);
  const edge = row.d / 2;
  const lowZ = Math.min(z + .15, edge - .18);
  box(M.stone, x, .075, lowZ, 1.12, .15, .34);
  box(M.trim, x, .16, z - .035, .92, .06, .22);

  // Nameboard, ceramic address plate and a sheltered warm entry lamp sit on the facade.
  const plaqueZ = row.kind === 1 ? Math.min(row.d / 2 - .18, z + .04) : wallFront + .075;
  const signY = row.kind === 0 ? 1.93 : row.kind === 1 ? 2.08 : 2.045;
  box(M.signBack, x, signY, plaqueZ, 1.58, .40, .09);
  atlasDecal(M.sign, [0, row.kind * 128, 512, 128], x, signY, plaqueZ + .052, 1.52, .36);
  box(M.trim, x - .62, 1.59, plaqueZ, .40, .22, .065);
  atlasDecal(M.address, [row.kind * 128, 0, 128, 128], x - .62, 1.59, plaqueZ + .04, .36, .18);
  box(M.dark, x + .65, 1.48, plaqueZ, .16, .23, .13);
  box(M.lamp, x + .65, 1.48, plaqueZ + .071, .095, .13, .016);
  box(M.dark, x + .65, 1.615, plaqueZ, .21, .035, .15);
}

function plant(M, x, z, scale = 1) {
  cylinder(M.pot, x, .15 * scale, z, .145 * scale, .28 * scale, { seg: 8, res: 8 });
  cylinder(M.trim, x, .285 * scale, z, .158 * scale, .035 * scale, { seg: 8, res: 8 });
  cylinder(M.soil, x, .307 * scale, z, .125 * scale, .012, { seg: 8, res: 8 });
  box(M.wood, x, .43 * scale, z, .035, .26 * scale, .035);
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1, cx = x + Math.cos(a) * .08 * scale, cy = .57 * scale + (i % 2) * .06 * scale, cz = z + Math.sin(a) * .08 * scale;
    const leaf = roundedBox(i % 2 ? M.leaf : M.leafLight, cx, cy, cz, .22 * scale, .16 * scale, .17 * scale, .045 * scale, SOFT);
    transform(leaf, { rotY: i * 42, about: [cx, cy, cz] });
  }
}

function bench(M, x, z, width = .92) {
  for (const s of [-1, 1]) {
    box(M.dark, x + s * width * .35, .23, z, .055, .42, .24);
    box(M.dark, x + s * width * .35, .55, z - .08, .035, .48, .035);
  }
  for (let i = 0; i < 3; i++) box(M.wood, x, .46, z - .08 + i * .075, width, .045, .06);
  for (let i = 0; i < 2; i++) box(M.wood, x, .64 + i * .10, z - .08, width, .07, .035);
}

function bin(M, x, z) {
  roundedBox(M.bin, x, .31, z, .35, .57, .36, .035, SOFT);
  box(M.dark, x, .61, z, .38, .055, .39);
  box(M.trim, x, .65, z, .25, .025, .24);
  for (const dx of [-.09, .09]) box(M.dark, x + dx, .30, z + .188, .025, .28, .012);
}

function aircon(M, row, side, xAt, zAt) {
  const angle = side > 0 ? 90 : -90;
  local(xAt, 1.55, zAt, angle, () => {
    for (const s of [-1, 1]) box(M.dark, s * .18, -.25, .055, .05, .10, .14);
    roundedBox(M.trim, 0, 0, .10, .56, .41, .16, .025, SOFT);
    cylinder(M.dark, -.12, 0, .185, .125, .018, { axis: 'z', seg: 10, res: 8 });
    cylinder(M.steel, -.12, 0, .198, .035, .012, { axis: 'z', seg: 8, res: 8 });
    for (let i = 0; i < 4; i++) box(M.steel, .17, -.12 + i * .075, .188, .12, .014, .012);
  });
}

function utilities(M, row, f) {
  // A continuous rain gutter and clipped downpipes, all held inside the roof's original silhouette.
  const zFront = row.d / 2 - .075, zBack = -row.d / 2 + .075;
  for (const z of [zFront, zBack]) box(M.pipe, 0, f.eave - .075, z, row.w - .14, .065, .075);
  for (const s of [-1, 1]) {
    const x = s * (row.w / 2 - .10), z = zBack + .09;
    cylinder(M.pipe, x, (f.eave + .20) / 2, z, .032, f.eave - .20, { seg: 8, res: 8 });
    for (const y of [.43, 1.35, f.eave - .24]) box(M.dark, x, y, z, .072, .035, .075);
    box(M.pipe, x, .12, z - .06, .06, .06, .15);
  }
  aircon(M, row, -1, -f.bodySide + .02, f.sideZ);
}

function streets(M, row, f) {
  if (row.kind === 0) {
    bench(M, -2.18, row.d / 2 - .39, .90);
    plant(M, 2.34, row.d / 2 - .30, .82);
    bin(M, 2.30, row.d / 2 - .76);
  } else if (row.kind === 1) {
    // This house has a real, full wraparound timber veranda and its original four-corner post rhythm.
    bench(M, 1.92, 1.78, .94);
    plant(M, -2.28, 1.85, .9);
    plant(M, 2.26, -1.92, .82);
    bin(M, 2.15, 1.02);
  } else if (row.kind === 2) {
    bench(M, -2.34, 1.37, .88);
    plant(M, -2.60, 1.02, .78);
    bin(M, 2.36, 1.30);
  } else {
    bench(M, 1.37, 1.69, .78);
    plant(M, -1.67, 1.68, .72);
    bin(M, 1.55, .92);
  }
}

function house001(M, row) {
  const w = row.w, d = row.d, front = 1.625, back = -1.625, eave = 2.16;
  // Two wings linked by an open breezeway (the original's wind path) under the two gables.
  box(M.foundation, 0, .09, 0, w - .20, .18, 3.34);
  box(M.wall, -1.425, (eave + .18) / 2, 0, 2.25, eave - .18, 3.25, { res: 1.0 });
  box(M.wall2, 1.425, (eave + .18) / 2, 0, 2.25, eave - .18, 3.25, { res: 1.0 });
  box(M.deck, 0, .20, 0, .60, .05, 3.30);
  for (let i = 0; i < 6; i++) box(M.wood, 0, .228, -1.375 + i * .55, .58, .008, .03);
  for (const s of [-1, 1]) win(M, s * .30, 1.14, 0, .62, .74, s < 0 ? '+x' : '-x', 1);
  gable(M, -w / 2, 0, -d / 2, d / 2, eave, row.h);
  gable(M, 0, w / 2, -d / 2, d / 2, eave, 3.05);
  win(M, -.58, 1.17, front, .50, .84, '+z', 0);
  for (const x of [.92, 1.95]) win(M, x, 1.17, front, .64, .84, '+z', 1);
  for (const x of [-2.00, -.90, .92, 1.95]) win(M, x, 1.16, back, .60, .80, '-z', 0);
  for (const x of [-1.30, 1.30]) for (const z of [-.82, .82]) win(M, x * 1.96, 1.12, z, .64, .77, x < 0 ? '-x' : '+x', Math.round(z));
  // The original door sits on the left wing, clear of the breezeway.
  row.entrance.x = -1.55;
  row.entrance.z = Math.min(row.entrance.z, front + .03);
  utilities(M, row, { eave, sideZ: -.10, bodySide: 2.55 });
}

function house002(M, row) {
  const front = 1.55, back = -1.55, eave = 2.23;
  box(M.deck, 0, .105, 0, 5.28, .21, 4.50);
  box(M.wall, 0, (eave + .18) / 2, 0, 3.85, eave - .18, 3.10, { res: 1.0 });
  hipRoof(M, row);
  for (const s of [-1, 1]) for (const z of [-2.22, 2.22]) {
    box(M.post, s * 2.60, 1.26, z, .105, 2.30, .105);
    box(M.postCap, s * 2.60, 2.38, z, .19, .10, .19);
  }
  for (const x of [-1.23, 1.23]) win(M, x, 1.17, front, .76, .86, '+z', x < 0 ? 1 : 0);
  for (const x of [-1.20, 1.20]) win(M, x, 1.17, back, .74, .84, '-z', 0);
  for (const s of [-1, 1]) for (const z of [-.70, .70]) win(M, s * 1.925, 1.16, z, .70, .80, s > 0 ? '+x' : '-x', z > 0 ? 1 : 0);
  utilities(M, row, { eave, sideZ: -.10, bodySide: 1.925 });
}

function house003(M, row) {
  const cx = -.365, cz = -.02, bw = 4.10, bd = 2.80, front = 1.38, back = -1.42, eave = 2.23;
  box(M.foundation, cx, .09, cz, bw + .12, .18, bd + .12);
  box(M.wall, cx, (eave + .18) / 2, cz, bw, eave - .18, bd, { res: 1.0 });
  // Rain-catching butterfly roof: both broad slate wings rise to their outside edges and dip to a central valley.
  const left = -row.w / 2, right = row.w / 2, valley = -.015, z0 = -row.d / 2, z1 = row.d / 2, low = 2.26, high = row.h;
  addPolygon(M.roof, [[left, high, z0], [valley, low, z0], [valley, low, z1], [left, high, z1]], [0, 1, 0]);
  addPolygon(M.roof, [[valley, low, z0], [right, high, z0], [right, high, z1], [valley, low, z1]], [0, 1, 0]);
  box(M.roof, left + .035, high - .045, 0, .07, .09, row.d - .04);
  box(M.roof, right - .035, high - .045, 0, .07, .09, row.d - .04);
  box(M.gutter, valley, low - .035, 0, .09, .07, row.d - .04);
  for (const x of [-1.55, .82]) win(M, x, 1.17, front, .72, .84, '+z', x < 0 ? 0 : 1);
  for (const x of [-1.45, .82]) win(M, x, 1.16, back, .67, .80, '-z', 1);
  for (const s of [-1, 1]) for (const z of [-.72, .72]) win(M, cx + s * bw / 2, 1.15, cz + z, .68, .80, s > 0 ? '+x' : '-x', z > 0 ? 1 : 0);
  // Original freestanding rain tank at the right wall, now banded and connected to the roof drain.
  const tx = 2.32, tz = -.34;
  cylinder(M.tank, tx, .48, tz, .37, .88, { seg: 10, res: 8 });
  cylinder(M.tankBand, tx, .11, tz, .385, .07, { seg: 10, res: 8 });
  cylinder(M.tankBand, tx, .86, tz, .385, .065, { seg: 10, res: 8 });
  cylinder(M.trim, tx, .94, tz, .375, .10, { seg: 10, res: 8 });
  cylinder(M.tankTop, tx, 1.00, tz, .34, .035, { seg: 10, res: 8 });
  box(M.pipe, 2.68, 1.15, .70, .06, .08, 1.95);
  cylinder(M.pipe, 2.71, .71, -.21, .035, .92, { seg: 8, res: 8 });
  box(M.pipe, 2.54, .31, -.24, .35, .06, .06);
  // A low central trough and edge drains suit the butterfly planes; no straight
  // front gutter is added where this roof has no horizontal eave.
  aircon(M, row, -1, -2.315, -.10);
  cylinder(M.pipe, -2.67, 1.48, -1.63, .03, 2.78, { seg: 8, res: 8 });
  for (const y of [.43, 1.40, 2.46]) box(M.dark, -2.67, y, -1.63, .07, .035, .08);
}

function house004(M, row) {
  const cx = -.0075, cz = -.022, bw = 3.60, bd = 3.10, front = 1.528, back = -1.572;
  const eave = 2.23;
  box(M.foundation, cx, .09, cz, bw + .12, .18, bd + .12);
  box(M.wall, cx, (eave + .18) / 2, cz, bw, eave - .18, bd, { res: 1.0 });
  // Two overlapping parallel gables preserve the stepped high-vent roof: a lower left wing and raised right ridge.
  gable(M, -row.w / 2, .0925, -row.d / 2, row.d / 2, 2.43, 2.77);
  gable(M, -.2075, row.w / 2, -row.d / 2, row.d / 2, 2.77, row.h);
  for (const x of [-1.02, 1.00]) win(M, x, 1.16, front, .72, .83, '+z', x < 0 ? 0 : 1);
  for (const x of [-1.02, 1.00]) win(M, x, 1.15, back, .68, .79, '-z', 1);
  for (const s of [-1, 1]) for (const z of [-.72, .72]) win(M, cx + s * bw / 2, 1.14, cz + z, .65, .78, s > 0 ? '+x' : '-x', z > 0 ? 0 : 1);
  // The original raised clerestory has a solid upper wall band on both long faces.
  // Its small, high panes and louvres remain below the eaves of the raised gable.
  for (const z of [front - .05, back + .05]) box(M.wall, .49, 2.55, z, 1.45, .64, .10);
  win(M, .49, 2.52, front, 1.30, .24, '+z', 1);
  win(M, .49, 2.52, back, 1.30, .24, '-z', 0);
  for (let i = 0; i < 5; i++) box(M.vent, .02 + i * .23, 2.52, front + .086, .018, .14, .014);
  utilities(M, row, { eave: 2.43, sideZ: -.10, bodySide: 1.8075 });
}

export default async function make(row) {
  const suffix = row.short.match(/tropical-(\d{3})/); if (!suffix || !HOUSE[suffix[1]]) throw Error(`Unexpected bld409 model ${row.short}`);
  const kind = Number(suffix[1]) - 1, style = HOUSE[suffix[1]], materials = [], M = {};
  const add = (name, color, extra = {}) => M[name] = materials.push({ name, color, ...extra }) - 1;
  M.wall = add('warm cream plaster', [.94, .86, .68, 1]);
  M.wall2 = add('soft sunlit cream', [.96, .885, .70, 1]);
  M.roof = add('dark slate roof', [.1221, .1779, .2016, 1]);
  M.trim = add('chalk ivory trim', [.96, .91, .79, 1]);
  M.foundation = add('stone plinth', [.5776, .5210, .4125, 1]);
  M.glass = add('jade glazing', [.3467, .6240, .5583, 1]);
  M.door = add('door enamel', style.door);
  M.doorPanel = add('door inset', style.door.map((v, i) => i === 3 ? 1 : Math.min(.48, v * 1.35)));
  M.brass = add('aged brass', [.66, .44, .16, 1]);
  M.wood = add('warm timber', rgba([176, 124, 73]));
  M.dark = add('dark fittings', rgba(P.charcoal, .48));
  M.pipe = add('rain pipe teal', [.20, .42, .39, 1]);
  M.curtain = add('curtain linen', rgba(P.butter));
  M.paper = add('paper linen', rgba(P.ivory));
  M.clay = add('clay pot', rgba(P.clay));
  M.pot = M.clay;
  M.soil = add('pot soil', rgba([92, 67, 46]));
  M.leaf = add('leaf deep', [.13, .34, .16, 1]);
  M.leafLight = add('leaf light', [.26, .50, .22, 1]);
  M.bin = add('street bin', [.25, .42, .40, 1]);
  M.steel = add('steel detail', rgba(P.steel, .48));
  M.signBack = add('painted sign ground', rgba(style.sign === '#376b62' ? [55, 107, 98] : style.sign === '#8c573c' ? [140, 87, 60] : style.sign === '#397a80' ? [57, 122, 128] : [90, 110, 134]));
  M.sign = add('sign atlas', [1, 1, 1, 1], { texture: 0 });
  M.address = add('address atlas', [1, 1, 1, 1], { texture: 1 });
  M.vent = add('butterfly valley and vents', rgba(P.mint));
  M.tank = add('tank body', [.26, .57, .55, 1]);
  M.tankBand = add('tank band', [.16, .36, .36, 1]);
  M.tankTop = add('tank lid', [.83, .80, .67, 1]);
  M.deck = add('veranda deck', rgba([198, 153, 96]));
  M.post = add('veranda posts', rgba([131, 82, 49]));
  M.gutter = add('roof gutter', rgba([95, 113, 117]));
  M.book = add('book and window display', rgba(P.clay));
  M.postCap = add('post caps', rgba([222, 190, 141]));
  M.flowerbox = add('flowerbox leaves', rgba(P.sage));

  row.kind = kind;
  if (kind === 0) house001(M, row);
  else if (kind === 1) house002(M, row);
  else if (kind === 2) house003(M, row);
  else house004(M, row);
  door(M, row, kind === 0 ? 1.625 : kind === 1 ? 1.55 : kind === 2 ? 1.38 : 1.528);
  streets(M, row, { sideZ: -.10 });
  const total = allParts().reduce((n, p) => n + p.positions.length / 3, 0);
  if (total > 10000) throw Error(`bld409 point budget exceeded: ${total}`);
  return { materials, textures: await bundleTextures(), bake: { strength: .15 } };
}
