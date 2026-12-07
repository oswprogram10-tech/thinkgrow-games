import { roundedBox } from '../../kit.mjs';
import { makeMaterials, M } from './_bundle-prp088-materials.mjs';
import { slab, sector, band, line, stamp, pin, drain, cover, bead, tile, printedTop, edgeJoints, arcEdgeJoint } from './_bundle-prp088-geometry.mjs';

const halfPi = Math.PI / 2;
const cheap = { seg: 1, res: 10, uv: 1 };

function rectangle(w, d) { return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]]; }

function straight(row) {
  const { w: W, d: D, h: H } = row, top = .1;
  slab(M.body, rectangle(W, D), 0, top, .009, .8);
  // Retain all FOUR original ivory dashes, including their positions and sizes.
  for (const z of [-4.5, -1.5, 1.5, 4.5]) {
    const dash = roundedBox(M.ivory, 0, (top + H) / 2, z, .09, H - top, 1.2, .002, { ...cheap, uv: .4 });
    printedTop(dash, 'dash', 0, z, .09, 1.2);
  }
  for (const side of [-1, 1]) {
    line(M.edge, side * (W / 2 - .085), -D / 2 + .015, side * (W / 2 - .085), D / 2 - .015, top + .0002, .038);
    for (const z of [-4.7, 0, 4.7]) pin(side * (W / 2 - .22), z, top + .002, .045);
  }
  for (const z of [-5.7, 5.7]) line(M.joint, -W / 2 + .06, z, W / 2 - .06, z, top + .0003, .014);
  drain(-W / 2 + .39, -2.5, top - .002, .25, .64);
  drain(W / 2 - .39, 2.5, top - .002, .25, .64);
  cover(1.68, -3.0, top - .002, .34);
  stamp('roadId', -2.15, top + .0005, 4.35, .32, .095);
  // A neatly bounded utility repair, kept within the original asphalt hue.
  roundedBox(M.patch, -1.82, top - .0038, .9, .8, .008, 1.35, .003, cheap);
  for (const x of [-2.22, -1.42]) line(M.edge, x, .225, x, 1.575, top + .0003, .012);
  for (const z of [.225, 1.575]) line(M.edge, -2.22, z, -1.42, z, top + .0003, .012);
}

function curve(row) {
  const R = row.w, cx = -R / 2, cz = -row.d / 2, ri = R / 3, top = row.h - .003;
  sector(M.body, cx, cz, ri, R, 0, halfPi, 0, top, { steps: 48, bevel: .009, uv: .8 });
  for (const radius of [ri + .085, R - .085]) band(M.edge, cx, cz, radius, .038, .001, halfPi - .001, top + .0002);
  for (const a of [.19, .62, 1.05, 1.43]) arcEdgeJoint(cx, cz, R, a);
  for (const a of [.032, halfPi - .032]) line(M.joint, cx + (ri + .03) * Math.cos(a), cz + (ri + .03) * Math.sin(a), cx + (R - .03) * Math.cos(a), cz + (R - .03) * Math.sin(a), top + .0003, .014);
  for (const radius of [ri + .22, R - .22]) for (const a of [.08, .8, 1.49]) pin(cx + radius * Math.cos(a), cz + radius * Math.sin(a), top + .0006, .05);
  const at = (r, a) => [cx + r * Math.cos(a), cz + r * Math.sin(a)];
  for (const a of [.28, 1.25]) {
    const [x, z] = at(R - .43, a); drain(x, z, top + .0005, .27, .66, -a * 180 / Math.PI);
  }
  const [x, z] = at(6.5, .88); cover(x, z, top + .0009, .36);
  const [tx, tz] = at(ri + .6, .52); stamp('roadId', tx, top + .0003, tz, .34, .1, -30);
}

function junction(row) {
  const half = row.w / 2, lane = 3.2, top = row.h - .003;
  const poly = [[-lane, -half], [lane, -half], [lane, -lane], [half, -lane], [half, lane], [lane, lane], [lane, half], [-lane, half], [-lane, lane], [-half, lane], [-half, -lane], [-lane, -lane]];
  slab(M.body, poly, 0, top, .009, .8);
  // Seal only the outside edges; all four connecting mouths stay open.
  for (const s of [-1, 1]) for (const t of [-1, 1]) {
    line(M.edge, s * (lane - .08), t * (lane + .04), s * (lane - .08), t * (half - .02), top + .0002, .038);
    line(M.edge, s * (lane + .04), t * (lane - .08), s * (half - .02), t * (lane - .08), top + .0002, .038);
    pin(s * (lane - .22), t * (half - .36), top + .0006, .05);
    drain(s * (lane - .42), t * (lane - .42), top + .0005, .28, .62, s * t * 90);
  }
  for (const s of [-1, 1]) {
    line(M.joint, -lane + .04, s * (half - .3), lane - .04, s * (half - .3), top + .0003, .014);
    line(M.joint, s * (half - .3), -lane + .04, s * (half - .3), lane - .04, top + .0003, .014);
  }
  edgeJoints(row.w, row.d, [-2.4, 2.4], [-2.4, 2.4]);
  cover(1.2, -.95, top + .0009, .39);
  cover(-1.75, 1.5, top + .0009, .27);
  stamp('roadId', -2.25, top + .0003, -4.55, .34, .1);
}

function squarePaving(row) {
  const { w: W, d: D, h: H } = row, top = .08;
  slab(M.joint, rectangle(W, D), 0, .069, .004, .6);
  const zEdges = [-D / 2, -1, 0, 1, D / 2];
  for (let iz = 0; iz < zEdges.length - 1; iz++) for (let ix = 0; ix < 6; ix++) tile(M.body, -W / 2 + ix * .5, zEdges[iz], -W / 2 + (ix + 1) * .5, zEdges[iz + 1], .066, top, .014);
  // Preserve the original five long and three crosswise ivory raised joints.
  for (const x of [-1, -.5, 0, .5, 1]) roundedBox(M.ivory, x, .084, 0, .018, .008, D, .002, cheap);
  for (const z of [-1, 0, 1]) roundedBox(M.ivory, 0, (.081 + H) / 2, z, W, H - .081, .018, .002, cheap);
  for (const s of [-1, 1]) for (const t of [-1, 1]) pin(s * (W / 2 - .09), t * (D / 2 - .09), top + .001, .032);
  drain(1.22, -1.28, top + .0003, .16, .22);
  stamp('pavingId', -1.22, top + .0003, 1.25, .28, .07);
  stamp('blueWear', .72, top + .00025, -.66, .32, .075);
  for (const x of [-1.46, 1.46]) line(M.edge, x, -1.46, x, 1.46, top + .0003, .007);
  for (const z of [-1.46, 1.46]) line(M.edge, -1.46, z, 1.46, z, top + .0003, .007);
  edgeJoints(W, D, [-1, -.5, 0, .5, 1], [-1, 0, 1]);
}

function fanPaving(row) {
  const R = row.w, cx = -R / 2, cz = -row.d / 2, top = .08;
  sector(M.joint, cx, cz, 0, R, 0, halfPi, 0, .069, { steps: 48, bevel: .003, uv: .6 });
  const rings = [0, .8, 1.6, 2.4, R];
  for (let ring = 0; ring < 4; ring++) {
    const count = [3, 5, 7, 9][ring];
    for (let i = 0; i < count; i++) {
      const a0 = i / count * halfPi + .003, a1 = (i + 1) / count * halfPi - .003;
      sector(M.body, cx, cz, rings[ring] + (ring ? .008 : 0), rings[ring + 1] - .008, a0, a1, .066, top, { steps: Math.max(3, Math.ceil(48 / count)), bevel: .0025, uv: .55 });
    }
  }
  for (const r of [.8, 1.6, 2.4]) bead(cx, cz, r, .085, row.h - .085);
  band(M.edge, cx, cz, R - .035, .007, .012, halfPi - .012, top + .0003);
  for (let i = 1; i < 9; i++) arcEdgeJoint(cx, cz, R, i / 9 * halfPi);
  for (const a of [.1, 1.47]) pin(cx + (R - .12) * Math.cos(a), cz + (R - .12) * Math.sin(a), top + .001, .032);
  pin(cx + .12, cz + .12, top + .001, .032);
  drain(cx + 2.73, cz + .35, top + .0003, .15, .2, -7);
  stamp('pavingId', cx + 1.68, top + .0003, cz + 1.85, .25, .065, -42);
  for (const a of [.015, halfPi - .015]) line(M.edge, cx + .26 * Math.cos(a), cz + .26 * Math.sin(a), cx + (R - .06) * Math.cos(a), cz + (R - .06) * Math.sin(a), top + .0003, .007);
}

function plaza(row) {
  const { w: W, d: D, h: H } = row, top = .08;
  slab(M.joint, rectangle(W, D), 0, .069, .004, .6);
  const edges = [-1.5, -1.25, -.75, -.25, .25, .75, 1.25, 1.5];
  for (let iz = 0; iz < edges.length - 1; iz++) for (let ix = 0; ix < edges.length - 1; ix++) tile(M.body, edges[ix], edges[iz], edges[ix + 1], edges[iz + 1], .066, top);
  // Exactly the original five orange insets, on the same yellow surface.
  for (const [x, z] of [[0, 0], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
    const inset = roundedBox(M.orange, x, (.078 + H) / 2, z, .45, H - .078, .45, .004, { ...cheap, uv: .4 });
    printedTop(inset, 'orangeInset', x, z, .45, .45);
  }
  for (const s of [-1, 1]) for (const t of [-1, 1]) pin(s * 1.4, t * 1.4, top + .001, .032);
  drain(1.37, -.5, top + .0003, .14, .22);
  stamp('plazaId', 0, top + .0003, 1.36, .28, .07);
  stamp('yellowWear', -.5, top + .0003, -.6, .27, .07);
  for (const x of [-1.46, 1.46]) line(M.edge, x, -1.46, x, 1.46, top + .0003, .007);
  for (const z of [-1.46, 1.46]) line(M.edge, -1.46, z, 1.46, z, top + .0003, .007);
  edgeJoints(W, D, edges.slice(1, -1), edges.slice(1, -1));
}

export default async function make(row) {
  const makers = {
    'path-road-001': straight,
    'path-road-002': curve,
    'path-road-003': junction,
    'path-paving-001': squarePaving,
    'path-paving-002': fanPaving,
    'path-paving-003': plaza,
  };
  if (!makers[row.short]) throw new Error(`Unexpected prp088 asset: ${row.short}`);
  makers[row.short](row);
  return makeMaterials(row.short);
}
