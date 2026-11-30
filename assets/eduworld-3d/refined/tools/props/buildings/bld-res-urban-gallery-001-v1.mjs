import { apartment } from './_apt.mjs';
import { box, cyl, face, win, pot, bicycle, ac } from './_rb.mjs';
export default async function make(row) {
  const a = await apartment(row, { floors: 4, gallery: true, ph: 0.3, brick: false, wall: [240, 230, 206], trim: [252, 248, 236], coreC: [176, 208, 224], name: '햇살아파트', sub: '다동 · 개방복도', unit: '103동', house: '9', panelC: '#cfe3ee', doorC: '#c8b4dc', doorC2: [200, 190, 226],
    doorNums: ['101', '102', '103', '104', '201', '202', '203', '204'], cols: [] });
  const { M, R, r, F, ph, fh, hw, zf, cx, cw, N } = a, Rr = R.id, x0 = cx + cw / 2 + 0.02, x1 = hw + 0.02, cxm = (x0 + x1) / 2, cwid = x1 - x0, cd = 0.78;
  const doors = [-1.75, -0.25, 1.25, 2.75];
  for (let f = 0; f < N; f++) {
    const y = ph + f * fh;
    if (f > 0) { box(Rr.conc, cxm, y + 0.04, zf + cd / 2, cwid, 0.08, cd, { uv: 0.6 });
      // parapet: a base box, slatted panels and a top rail, plus the end cap
      F.box(Rr.sage, cxm, y + 0.36, cd, cwid, 0.5, 0.05); const seg = 4, sw = cwid / seg; for (let k = 0; k < seg; k++) F.at(Rr.atlas, r.panel, x0 + sw * (k + 0.5), y + 0.36, cd + 0.026, sw - 0.04, 0.46);
      F.box(Rr.trim, cxm, y + 0.63, cd, cwid, 0.04, 0.09); F.box(Rr.sage, x1 - 0.025, y + 0.36, cd / 2, 0.05, 0.5, cd);
      box(Rr.steel, cxm, y - 0.05, zf + cd - 0.06, cwid - 0.1, 0.03, 0.03);   // soffit strip light
    } else { box(Rr.conc, cxm, 0.03, (zf + a.D / 2) / 2, cwid, 0.06, a.D / 2 - zf, { uv: 0.6 }); }
    doors.forEach((dx, i) => {
      F.box(Rr.frame, dx, y + 0.96, 0.03, 1.0, 1.9, 0.06); F.at(Rr.atlas, r.door, dx, y + 0.95, 0.065, 0.9, 1.8);
      F.at(Rr.atlas, r['n' + ((f % 2) * 4 + i)], dx + 0.62, y + 1.6, 0.02, 0.22, 0.1);
      F.cyl(Rr.yellow, dx - 0.55, y + 1.85, 0.07, 0.045, 0.08, 8);
      if (i < 3) { win(F, M, dx + 0.95 - 0.0, y + 1.1, 0.62, 0.75, { cheap: true }); }
      if ((i + f) % 2 === 0) { F.box(Rr.walnut, dx - 0.45, y + 0.14, 0.25, 0.36, 0.26, 0.2); F.box(Rr.dark, dx - 0.45, y + 0.28, 0.25, 0.3, 0.03, 0.16); }
      if ((i + f) % 3 === 1) { const z = zf + 0.45; cyl(Rr.clay, dx + 0.55, y + 0.11, z, 0.1, 0.18, 8); box(Rr.leaf, dx + 0.55, y + 0.27, z, 0.18, 0.16, 0.18); }
    });
    if (f > 0 && f % 2 === 1) { const lx = 0.9, y2 = y; box(Rr.steel, lx, y2 + 1.2, zf + 0.55, 1.1, 0.02, 0.02); for (let k = 0; k < 3; k++) box([Rr.pink, Rr.white, Rr.sky][(k + f) % 3], lx - 0.35 + k * 0.35, y2 + 1.02, zf + 0.55, 0.25, 0.3, 0.02); }
  }
  bicycle(M, 1.9, zf + 0.5, 0); bicycle(M, 2.7, zf + 0.5, 0);
  ac(F, M, 3.3, ph + 3 * fh + 1.95, 0.5);
  return a.R.out();
}
