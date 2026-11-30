// Sink base cabinet (싱크 하부장): a painted cabinet on a steel kick plate with shaker doors (hinges, pulls), a counter around a real
// stainless sink basin (strainer, overflow, rim), a gooseneck tap with a lever, a tiled splash back with a utensil rail, and
// things on the counter. Front (doors) is +z, the tap and splash back are at the back.
// Variants: 0 sky doors, oak top, steel bar pulls, a false drawer strip (soap pump, sponge, basil pot, towel on a pull);
// 1 blush doors in four leaves, cream stone top, brass knobs (soap pump, dish rack with plates, spoon crock);
// 2 sage doors left and three drawers right, walnut top, wood pulls, sink in the left bay (soap pump, cutting board, jars).
import { roundedBox, cylinder, decal, transform, allParts } from '../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, tileTexture, labelTexture, drawing } from '../style.mjs';

const rgb = (c, k = 1) => [...c.map((v) => Math.pow(Math.min(1, (v / 255) * k), 2.2)), 1];
const hex = (c, k = 1) => '#' + c.map((v) => Math.round(Math.min(255, v * k)).toString(16).padStart(2, '0')).join('');
const bx = (m, X, Y, Z, r = 0.006, o = {}) => { const [x0, x1] = [...X].sort((a, b) => a - b), [y0, y1] = [...Y].sort((a, b) => a - b), [z0, z1] = [...Z].sort((a, b) => a - b); return roundedBox(m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, r, { seg: 1, res: 1, ...o }); };
const boundsOf = (P) => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 3) for (let k = 0; k < 3; k++) { min[k] = Math.min(min[k], P[i + k]); max[k] = Math.max(max[k], P[i + k]); } for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; } return { min, max }; };
/** A flat quad p0..p3 (counter-clockwise seen from where its normal n points). uv is (0,0) (1,0) (1,1) (0,1) unless given. */
function quad(material, p, n, { uv = [[0, 0], [1, 0], [1, 1], [0, 1]], decalLike = false } = {}) {
  const part = { material, positions: p.flat(), normals: [...n, ...n, ...n, ...n], uvs: uv.flat(), indices: [0, 1, 2, 0, 2, 3] };
  const a = p[1].map((v, k) => v - p[0][k]), b = p[2].map((v, k) => v - p[0][k]), c = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  if (c[0] * n[0] + c[1] * n[1] + c[2] * n[2] < 0) part.indices = [0, 2, 1, 0, 3, 2];
  part.box = boundsOf(part.positions); if (decalLike) part.decal = true; allParts().push(part); return part;
}

const LOOKS = [
  { door: PALETTE.sky, top: { wood: 'oak' }, pull: 'bar', soap: PALETTE.mint, accent: PALETTE.butter },
  { door: PALETTE.blush, top: { paint: PALETTE.ivory }, pull: 'knob', soap: PALETTE.lilac, accent: PALETTE.mint },
  { door: PALETTE.sage, top: { wood: 'walnut' }, pull: 'wood', soap: PALETTE.peach, accent: PALETTE.sky },
];

export default async function make({ w: W, d: D, h: H, variant }) {
  const v = variant % 3, look = LOOKS[v];
  const materials = [], textures = [];
  const col = (name, c, k) => (materials.push({ name, color: rgb(c, k) }), materials.length - 1);
  const tex = (name, t) => (textures.push(t), materials.push({ name, texture: textures.length - 1 }), materials.length - 1);
  const TOP = tex('Counter', look.top.wood ? await woodTexture(look.top.wood, { size: 256, seed: 9 }) : await paintTexture(look.top.paint, { seed: 21, chips: 2, size: 256 }));
  const DOOR = tex('Doors', await paintTexture(look.door, { seed: 33, size: 256 }));
  const BODY = tex('Carcass', await paintTexture(PALETTE.ivory, { seed: 35, size: 128 }));
  const TILE = tex('Tiles', await tileTexture(v === 1 ? PALETTE.blush : v === 2 ? PALETTE.cream : PALETTE.mint, { count: 4, seed: 71 + v, size: 256 }));
  const STEEL = tex('Steel', await metalTexture(PALETTE.steel));
  const DARKSTEEL = col('DarkSteel', PALETTE.steel, 0.7), BRASS = col('Brass', PALETTE.brass), WHITE = col('White', PALETTE.white), CREAM = col('Cream', PALETTE.cream);
  const DARK = col('Dark', [84, 78, 74]), RUBBER = col('Rubber', [80, 80, 82]), SOAP = col('Soap', look.soap), SOAP2 = col('SoapCap', look.soap, 0.8), ACC = col('Accent', look.accent), ACC2 = col('Accent2', look.accent, 0.85);
  const PULL = look.pull === 'knob' ? BRASS : look.pull === 'wood' ? col('WoodPull', PALETTE.sand, 0.9) : STEEL;

  const zb = -D / 2, zf = D / 2, hx = W / 2, CT = 0.86, topT = 0.04;
  // ---- plan: sink bay and doors
  const sinkCx = v === 2 ? -W / 4 : 0, bw = v === 1 ? 0.54 : 0.5, bd = 0.36, hb = zb + 0.15, hf = hb + bd, hx0 = sinkCx - bw / 2, hx1 = sinkCx + bw / 2;
  // ---- carcass: sides, back, base, front kick plate, rails under the top (open under the basin)
  const cf = zf - 0.045; // front of the carcass (the counter overhangs the doors)
  for (const s of [-1, 1]) roundedBox(BODY, s * (hx - 0.009), 0.41, (zb + 0.03 + cf) / 2 - 0.0, 0.018, 0.82, cf - zb - 0.03, 0.004, { seg: 1, res: 0.3, uv: 0.5 });
  roundedBox(BODY, 0, 0.41, zb + 0.03 + 0.009, W - 0.036, 0.82, 0.018, 0.004, { seg: 1, res: 0.3, uv: 0.5 });
  roundedBox(BODY, 0, 0.1, (zb + cf) / 2, W - 0.036, 0.018, cf - zb - 0.04, 0.004, { seg: 1, res: 0.4, uv: 0.5 });
  bx(STEEL, [-hx + 0.018, hx - 0.018], [0.0, 0.09], [cf - 0.1, cf - 0.086], 0.004, { res: 0.4 }); // kick plate
  for (const s of [-1, 1]) bx(RUBBER, [s * (hx - 0.05) - 0.02, s * (hx - 0.05) + 0.02], [0.0, 0.01], [zb + 0.08, zb + 0.12], 0.004); // feet marks
  bx(BODY, [-hx + 0.018, hx - 0.018], [0.78, 0.82], [cf - 0.05, cf - 0.002], 0.004, { res: 0.4 }); // front rail
  bx(BODY, [-hx + 0.018, hx - 0.018], [0.78, 0.82], [zb + 0.048, zb + 0.1], 0.004, { res: 0.4 });
  for (const [X, Y] of [[[-hx + 0.07, hx - 0.07], [0.17, 0.2]], [[-hx + 0.07, hx - 0.07], [0.7, 0.73]], [[-hx + 0.07, -hx + 0.1], [0.17, 0.73]], [[hx - 0.1, hx - 0.07], [0.17, 0.73]]]) bx(BODY, X, Y, [zb + 0.0, zb + 0.03], 0.004, { res: 0.4 }); // raised frame on the back
  // ---- counter top: four pieces around the basin hole, so the basin is real
  const to = { seg: 1, res: 0.2, uv: 0.8 }, ty0 = CT - topT, ty1 = CT, cr = 0.006;
  bx(TOP, [-hx, hx], [ty0, ty1], [zb, hb], cr, to);
  bx(TOP, [-hx, hx], [ty0, ty1], [hf, zf], cr, to);
  bx(TOP, [-hx, hx0], [ty0, ty1], [hb, hf], cr, to);
  bx(TOP, [hx1, hx], [ty0, ty1], [hb, hf], cr, to);
  // steel rim around the hole, then the basin: four inward walls, a floor, strainer, overflow slot
  const bt = CT - 0.18;
  for (const [X, Z] of [[[hx0 - 0.012, hx1 + 0.012], [hb - 0.012, hb + 0.002]], [[hx0 - 0.012, hx1 + 0.012], [hf - 0.002, hf + 0.012]], [[hx0 - 0.012, hx0 + 0.002], [hb, hf]], [[hx1 - 0.002, hx1 + 0.012], [hb, hf]]]) bx(STEEL, X, [CT - 0.004, CT + 0.006], Z, 0.003, { uv: 0.3 });
  quad(STEEL, [[hx0, CT, hb], [hx1, CT, hb], [hx1, bt, hb], [hx0, bt, hb]], [0, 0, 1]); // back wall faces +z
  quad(STEEL, [[hx0, CT, hf], [hx1, CT, hf], [hx1, bt, hf], [hx0, bt, hf]], [0, 0, -1]);
  quad(STEEL, [[hx0, CT, hb], [hx0, CT, hf], [hx0, bt, hf], [hx0, bt, hb]], [1, 0, 0]);
  quad(STEEL, [[hx1, CT, hb], [hx1, CT, hf], [hx1, bt, hf], [hx1, bt, hb]], [-1, 0, 0]);
  quad(DARKSTEEL, [[hx0, bt, hb], [hx1, bt, hb], [hx1, bt, hf], [hx0, bt, hf]], [0, 1, 0]);
  cylinder(DARKSTEEL, sinkCx, bt + 0.003, (hb + hf) / 2, 0.04, 0.006, { seg: 14, res: 1 });
  cylinder(STEEL, sinkCx, bt + 0.007, (hb + hf) / 2, 0.028, 0.004, { seg: 12, res: 1 });
  for (const [dx, dz] of [[0, 0], [0.012, 0], [-0.012, 0], [0, 0.012], [0, -0.012]]) cylinder(DARK, sinkCx + dx, bt + 0.0095, (hb + hf) / 2 + dz, 0.0035, 0.002, { seg: 5, res: 1 });
  bx(DARK, [sinkCx - 0.03, sinkCx + 0.03], [CT - 0.06, CT - 0.052], [hb + 0.001, hb + 0.004], 0.002); // overflow slot
  // ---- tap: base, riser, curved spout, nozzle, lever
  const tz = hb - 0.06, top = H - 0.012;
  cylinder(STEEL, sinkCx, CT + 0.008, tz, 0.03, 0.016, { seg: 12, bevel: 0.004, res: 1 });
  cylinder(STEEL, sinkCx, (CT + top) / 2, tz, 0.0115, top - CT - 0.01, { seg: 10, res: 1 });
  cylinder(STEEL, sinkCx, top, tz, 0.0125, 0.026, { axis: 'x', seg: 8, res: 1 });
  cylinder(STEEL, sinkCx, top, tz + 0.1, 0.0105, 0.2, { axis: 'z', seg: 10, res: 1 });
  cylinder(STEEL, sinkCx, top - 0.025, tz + 0.2, 0.0105, 0.05, { seg: 10, res: 1 });
  cylinder(DARKSTEEL, sinkCx, top - 0.055, tz + 0.2, 0.014, 0.018, { seg: 10, bevel: 0.003, res: 1 });
  const lever = bx(STEEL, [sinkCx - 0.007, sinkCx + 0.007], [CT + 0.09, CT + 0.098], [tz + 0.0, tz + 0.07], 0.003);
  transform(lever, { rotX: -22, about: [sinkCx, CT + 0.09, tz + 0.012] });
  cylinder(v === 1 ? BRASS : ACC2, sinkCx, CT + 0.094, tz + 0.012, 0.0125, 0.02, { axis: 'x', seg: 8, res: 1 });
  // ---- doors, hinges, pulls, drawers
  const dz = cf - 0.002 + 0.01, dt = 0.02, y0 = 0.1, y1 = v === 0 ? 0.72 : 0.8, gap = 0.003;
  const door = (xa, xb, ya, yb, hingeSide, pull) => {
    const w = xb - xa, h = yb - ya, xc = (xa + xb) / 2, yc = (ya + yb) / 2;
    roundedBox(DOOR, xc, yc, dz, w, h, dt, 0.006, { seg: 1, res: 0.3, uv: 0.7 });
    const m = 0.045, r = 0.007; // raised shaker frame
    bx(DOOR, [xa + m, xb - m], [yb - m - 0.012, yb - m], [dz + dt / 2 - 0.001, dz + dt / 2 + 0.004], 0.002, { uv: 0.7 });
    bx(DOOR, [xa + m, xb - m], [ya + m, ya + m + 0.012], [dz + dt / 2 - 0.001, dz + dt / 2 + 0.004], 0.002, { uv: 0.7 });
    bx(DOOR, [xa + m, xa + m + 0.012], [ya + m, yb - m], [dz + dt / 2 - 0.001, dz + dt / 2 + 0.004], 0.002, { uv: 0.7 });
    bx(DOOR, [xb - m - 0.012, xb - m], [ya + m, yb - m], [dz + dt / 2 - 0.001, dz + dt / 2 + 0.004], 0.002, { uv: 0.7 });
    if (hingeSide) for (const y of [ya + 0.09, yb - 0.09]) cylinder(STEEL, hingeSide < 0 ? xa + 0.003 : xb - 0.003, y, dz + dt / 2 + 0.002, 0.0048, 0.045, { seg: 6, res: 1 });
    if (pull === 'bar') {
      const px = hingeSide < 0 ? xb - 0.035 : xa + 0.035, py = yb - 0.15;
      cylinder(PULL, px, py, dz + dt / 2 + 0.03, 0.006, 0.13, { seg: 7, res: 1 });
      for (const s of [-1, 1]) cylinder(PULL, px, py + s * 0.05, dz + dt / 2 + 0.014, 0.0055, 0.03, { axis: 'z', seg: 6, res: 1 });
    } else if (pull === 'knob') {
      const px = hingeSide < 0 ? xb - 0.05 : xa + 0.05, py = yb - 0.09;
      cylinder(PULL, px, py, dz + dt / 2 + 0.012, 0.007, 0.024, { axis: 'z', seg: 8, res: 1 });
      cylinder(PULL, px, py, dz + dt / 2 + 0.026, 0.017, 0.012, { axis: 'z', seg: 12, bevel: 0.004, res: 1 });
    } else if (pull === 'wood') {
      const px = hingeSide < 0 ? xb - 0.04 : xa + 0.04, py = yb - 0.15;
      bx(PULL, [px - 0.011, px + 0.011], [py - 0.07, py + 0.07], [dz + dt / 2 - 0.002, dz + dt / 2 + 0.026], 0.008, { uv: 0.4 });
    }
    return { xc, yc };
  };
  const drawerFront = (xa, xb, ya, yb) => {
    const w = xb - xa, xc = (xa + xb) / 2, yc = (ya + yb) / 2;
    roundedBox(DOOR, xc, yc, dz, w, yb - ya, dt, 0.006, { seg: 1, res: 0.3, uv: 0.7 });
    const m = 0.04;
    for (const [X, Y] of [[[xa + m, xb - m], [yb - m - 0.008, yb - m]], [[xa + m, xb - m], [ya + m, ya + m + 0.008]]]) bx(DOOR, X, Y, [dz + dt / 2 - 0.001, dz + dt / 2 + 0.003], 0.002, { uv: 0.7 });
    if (look.pull === 'bar') { cylinder(PULL, xc, yb - 0.045, dz + dt / 2 + 0.028, 0.006, 0.18, { axis: 'x', seg: 7, res: 1 }); for (const s of [-1, 1]) cylinder(PULL, xc + s * 0.07, yb - 0.045, dz + dt / 2 + 0.013, 0.0055, 0.028, { axis: 'z', seg: 6, res: 1 }); }
    else if (look.pull === 'knob') { cylinder(PULL, xc, yb - 0.05, dz + dt / 2 + 0.012, 0.007, 0.024, { axis: 'z', seg: 8, res: 1 }); cylinder(PULL, xc, yb - 0.05, dz + dt / 2 + 0.026, 0.017, 0.012, { axis: 'z', seg: 12, bevel: 0.004, res: 1 }); }
    else bx(PULL, [xc - 0.07, xc + 0.07], [yb - 0.058, yb - 0.04], [dz + dt / 2 - 0.002, dz + dt / 2 + 0.024], 0.008, { uv: 0.4 });
  };
  const span = (a, b, n) => Array.from({ length: n }, (_, i) => [a + ((b - a) * i) / n + (i ? gap / 2 : 0), a + ((b - a) * (i + 1)) / n - (i < n - 1 ? gap / 2 : 0)]);
  const xa = -hx + 0.02, xb = hx - 0.02;
  if (v === 0) {
    const ds = span(xa, xb, 2); door(...ds[0], y0, y1, -1, 'bar'); door(...ds[1], y0, y1, 1, 'bar');
    drawerFront(xa, xb, y1 + gap, 0.8); // a false drawer strip under the counter: a tip-out sponge tray front
  } else if (v === 1) {
    const ds = span(xa, xb, 4); ds.forEach(([a, b], i) => door(a, b, y0, y1, i % 2 ? 1 : -1, 'knob'));
  } else {
    const mid = xa + (xb - xa) * 0.5, ds = span(xa, mid - gap, 2); door(...ds[0], y0, y1, -1, 'wood'); door(...ds[1], y0, y1, 1, 'wood');
    const hh = (y1 - y0 - 2 * gap) / 3; for (let i = 0; i < 3; i++) drawerFront(mid + gap, xb, y0 + i * (hh + gap), y0 + i * (hh + gap) + hh);
  }
  // ---- tiled splash back with a utensil rail
  roundedBox(TILE, 0, CT + 0.07, zb + 0.014, W, 0.14, 0.028, 0.006, { seg: 1, res: 0.3, uv: 0.45 });
  bx(WHITE, [-hx, hx], [CT + 0.14, CT + 0.15], [zb, zb + 0.032], 0.004, { res: 0.4 }); // cap rail
  if (v !== 2) {
    const ry = CT + 0.11, rx0 = v === 1 ? hx1 + 0.1 : hx1 + 0.08, rx1 = hx - 0.08;
    cylinder(STEEL, (rx0 + rx1) / 2, ry, zb + 0.04, 0.005, rx1 - rx0, { axis: 'x', seg: 6, res: 2 });
    for (const x of [rx0, rx1]) cylinder(STEEL, x, ry, zb + 0.032, 0.004, 0.012, { axis: 'z', seg: 6, res: 1 });
    const items = [['ladle', 0.2], ['spatula', 0.5], ['whisk', 0.8]];
    for (const [kind, t] of items) {
      const x = rx0 + (rx1 - rx0) * t, z = zb + 0.05;
      bx(STEEL, [x - 0.0025, x + 0.0025], [ry - 0.035, ry + 0.004], [z - 0.0015, z + 0.0015], 0.0008); // S-hook
      if (kind === 'ladle') { cylinder(ACC2, x, ry - 0.11, z + 0.004, 0.0042, 0.15, { seg: 6, res: 1 }); cylinder(STEEL, x, ry - 0.2, z + 0.004, 0.023, 0.02, { axis: 'z', seg: 10, bevel: 0.004, res: 1 }); }
      else if (kind === 'spatula') { cylinder(ACC2, x, ry - 0.09, z + 0.004, 0.0042, 0.1, { seg: 6, res: 1 }); bx(ACC, [x - 0.025, x + 0.025], [ry - 0.2, ry - 0.14], [z + 0.002, z + 0.007], 0.003); }
      else { cylinder(STEEL, x, ry - 0.1, z + 0.004, 0.004, 0.12, { seg: 6, res: 1 }); for (const dxw of [-0.012, 0, 0.012]) bx(STEEL, [x + dxw - 0.0012, x + dxw + 0.0012], [ry - 0.2, ry - 0.145], [z + 0.002, z + 0.006], 0.0006); }
    }
  }
  // ---- counter things
  const LID = col('Lid', PALETTE.sand, 0.92);
  const soapX = sinkCx + bw / 2 + 0.1, soapZ = hb - 0.01;
  cylinder(SOAP, soapX, CT + 0.055, soapZ, 0.032, 0.11, { seg: 12, bevel: 0.008, res: 1 }); // soap bottle
  cylinder(SOAP2, soapX, CT + 0.12, soapZ, 0.012, 0.03, { seg: 8, res: 1 });
  cylinder(SOAP2, soapX, CT + 0.138, soapZ + 0.012, 0.007, 0.034, { axis: 'z', seg: 6, res: 1 });
  const SOAPLABEL = tex('SoapLabel', await labelTexture([{ text: '비누', size: 54, color: '#6b5b4b' }], { width: 130, height: 130, border: hex(look.soap, 0.85), radius: 18, out: [64, 64] }));
  decal(SOAPLABEL, soapX, CT + 0.06, soapZ + 0.0335, 0.034, 0.05, '+z');
  if (v === 0) {
    // sponge on a little tray, a basil pot, a striped towel hanging from the right pull
    bx(WHITE, [sinkCx - bw / 2 - 0.2, sinkCx - bw / 2 - 0.1], [CT, CT + 0.012], [hb + 0.02, hb + 0.1], 0.004);
    bx(ACC, [sinkCx - bw / 2 - 0.192, sinkCx - bw / 2 - 0.108], [CT + 0.012, CT + 0.04], [hb + 0.028, hb + 0.092], 0.01);
    bx(col('Scrub', PALETTE.sage, 0.85), [sinkCx - bw / 2 - 0.192, sinkCx - bw / 2 - 0.108], [CT + 0.04, CT + 0.052], [hb + 0.028, hb + 0.092], 0.004);
    const bpx = -hx + 0.12, bpz = zb + 0.12;
    cylinder(col('Terra', PALETTE.clay, 1), bpx, CT + 0.04, bpz, 0.045, 0.08, { seg: 12, bevel: 0.006, res: 1 });
    cylinder(col('Soil', PALETTE.clay, 0.5), bpx, CT + 0.078, bpz, 0.04, 0.008, { seg: 10, res: 1 });
    for (const [dx, dzz, rz, rx] of [[0, 0, 0, 0], [0.025, 0.01, -35, 10], [-0.025, 0.005, 35, -10], [0.005, -0.025, 5, 30], [0, 0.025, -5, -30]]) {
      const lf = bx(col('Basil', PALETTE.sage, 0.88), [bpx + dx - 0.022, bpx + dx + 0.022], [CT + 0.082, CT + 0.088], [bpz + dzz - 0.016, bpz + dzz + 0.016], 0.003);
      transform(lf, { rotZ: rz, rotX: rx, move: [0, 0.03 + Math.abs(dx) * 0.3, 0], about: [bpx + dx, CT + 0.085, bpz + dzz] });
    }
    const TOWEL = tex('Towel', await (async () => { let s = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="96"><rect width="64" height="96" fill="${hex(PALETTE.cream)}"/>`; for (let i = 0; i < 6; i++) s += `<rect x="0" y="${8 + i * 16}" width="64" height="6" fill="${hex(PALETTE.butter, i % 2 ? 0.95 : 0.8)}"/>`; return drawing(s + '</svg>', 64, 96); })());
    const px = xb - 0.0; // the pull of the right door (bar), towel over it
    bx(TOWEL, [xa + (xb - xa) * 0.5 + 0.035 - 0.06, xa + (xb - xa) * 0.5 + 0.035 + 0.06], [y1 - 0.31, y1 - 0.06], [dz + dt / 2 + 0.05, dz + dt / 2 + 0.056], 0.002);
    cylinder(WHITE, xa + (xb - xa) * 0.5 + 0.035, y1 - 0.06, dz + dt / 2 + 0.047, 0.008, 0.125, { axis: 'x', seg: 8, res: 1 });
  } else if (v === 1) {
    // dish rack with plates, a crock of spoons
    const rx = hx - 0.26, rz = (hb + hf) / 2 + 0.02;
    bx(STEEL, [rx - 0.17, rx + 0.17], [CT, CT + 0.016], [rz - 0.13, rz + 0.13], 0.004, { res: 0.3 });
    for (const s of [-1, 1]) bx(STEEL, [rx - 0.17, rx + 0.17], [CT + 0.016, CT + 0.026], [rz + s * 0.12 - 0.004, rz + s * 0.12 + 0.004], 0.002);
    for (let i = 0; i < 6; i++) { const x = rx - 0.125 + i * 0.05; bx(STEEL, [x - 0.002, x + 0.002], [CT + 0.016, CT + 0.07], [rz - 0.1, rz - 0.098], 0.001); bx(STEEL, [x - 0.002, x + 0.002], [CT + 0.016, CT + 0.07], [rz + 0.098, rz + 0.1], 0.001); }
    for (let i = 0; i < 5; i++) { const pm = i % 2 ? WHITE : ACC; cylinder(pm, rx - 0.1 + i * 0.05, CT + 0.105, rz, 0.095, 0.006, { axis: 'x', seg: 18, res: 1 }); cylinder(CREAM, rx - 0.1 + i * 0.05, CT + 0.105, rz, 0.062, 0.0075, { axis: 'x', seg: 14, res: 1 }); }
    const kx = -hx + 0.1, kz = zb + 0.12;
    cylinder(col('Crock', PALETTE.sand, 0.95), kx, CT + 0.06, kz, 0.05, 0.12, { seg: 12, bevel: 0.008, res: 1 });
    for (const [dx, dzz, rz2, c] of [[-0.02, 0, 12, ACC2], [0.015, -0.01, -10, STEEL], [0.0, 0.02, 4, ACC]]) {
      const h = cylinder(c, kx + dx, CT + 0.14, kz + dzz, 0.0055, 0.14, { seg: 6, res: 1 }); transform(h, { rotZ: rz2, about: [kx + dx, CT + 0.07, kz + dzz] });
      const sp = cylinder(c, kx + dx, CT + 0.2, kz + dzz, 0.016, 0.006, { axis: 'z', seg: 10, res: 1 }); transform(sp, { rotZ: rz2, about: [kx + dx, CT + 0.07, kz + dzz] });
    }
  } else {
    // cutting board leaning on the splash back, two canisters with labels
    const board = roundedBox(TOP, hx - 0.3, CT + 0.095, zb + 0.085, 0.3, 0.02, 0.2, 0.008, { seg: 1, res: 0.3, uv: 0.5 });
    transform(board, { rotX: 68, about: [hx - 0.3, CT + 0.01, zb + 0.06] });
    bx(DARK, [hx - 0.3 - 0.012, hx - 0.3 + 0.012], [CT, CT + 0.012], [zb + 0.075, zb + 0.105], 0.003); // a little foot stop
    cylinder(DARK, hx - 0.3, CT + 0.15, zb + 0.108, 0.008, 0.01, { axis: 'z', seg: 8, res: 1 }); // hanging hole
    const l1 = tex('LabelSalt', await labelTexture([{ text: '소금', size: 56, color: '#6b5b4b' }], { width: 150, height: 130, border: '#a9c090', radius: 16, out: [64, 56] }));
    const l2 = tex('LabelSugar', await labelTexture([{ text: '설탕', size: 56, color: '#6b5b4b' }], { width: 150, height: 130, border: '#e0a0aa', radius: 16, out: [64, 56] }));
    [[-hx + 0.14 + 0.1, 0, l1, WHITE], [-hx + 0.14 + 0.1 + 0.115, 0, l2, CREAM]].forEach(([x, z, lt, cm], i) => {
      const cz = zb + 0.11;
      cylinder(cm, x, CT + 0.075, cz, 0.04, 0.15, { seg: 12, bevel: 0.007, res: 1 });
      cylinder(LID, x, CT + 0.16, cz, 0.043, 0.02, { seg: 12, bevel: 0.005, res: 1 });
      cylinder(LID, x, CT + 0.178, cz, 0.011, 0.016, { seg: 8, res: 1 });
      decal(lt, x, CT + 0.08, cz + 0.0405, 0.05, 0.044, '+z');
    });
  }
  return { materials, textures, bake: { strength: 0.5 } };
}
