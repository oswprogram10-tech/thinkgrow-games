// 마을 종합병원 (refined): a four-storey ward block with helipad, a low entrance wing with canopy and glass doors, an ambulance
// bay with a parked ambulance, a roof-garden annex. Front +z, door at (0, 2.45). Plaster + teal trim, soft pastel.
import { box, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

const ringOf = (mat, cx, y, cz, w, d, h, t = 0.1) => { box(mat, cx, y, cz + d / 2 - t / 2, w, h, t); box(mat, cx, y, cz - d / 2 + t / 2, w, h, t); box(mat, cx - w / 2 + t / 2, y, cz, t, h, d - 2 * t); box(mat, cx + w / 2 - t / 2, y, cz, t, h, d - 2 * t); };
const lin = (c) => [...c.map((v) => Math.pow(v / 255, 2.2)), 1];
const T = (x, y, s, f, t, extra = '') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${f}" text-anchor="middle" ${extra}>${t}</text>`;
// atlas 512 x 512 cells: [x, y, w, h]
const C = { sign: [0, 0, 512, 96], er: [0, 96, 256, 64], cross: [256, 96, 96, 96], pad: [352, 96, 160, 160], amb: [0, 160, 256, 96], notice: [256, 192, 96, 128], park: [0, 256, 128, 64], cafe: [128, 256, 128, 64] };
const uvr = (k) => [C[k][0] / 512, C[k][1] / 512, (C[k][0] + C[k][2]) / 512, (C[k][1] + C[k][3]) / 512];
function quad(mat, pts, k) { // decal-like quad with an atlas rect; pts bl, br, tr, tl; part is a decal (no shade box)
  const [u0, v0, u1, v1] = uvr(k), a = pts[0], b = pts[1], d = pts[3];
  const e1 = b.map((v, i) => v - a[i]), e2 = d.map((v, i) => v - a[i]); let n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]]; const l = Math.hypot(...n); n = n.map((v) => v / l);
  allParts().push({ material: mat, positions: pts.flat(), normals: [...n, ...n, ...n, ...n], uvs: [u0, v1, u1, v1, u1, v0, u0, v0], indices: [0, 1, 2, 0, 2, 3], decal: true, box: { min: a, max: a } });
}
export default async function make(row) {
  const materials = [], textures = [], M = {};
  const tex = async (k, t) => { textures.push(await t); M[k] = materials.push({ name: k, texture: textures.length - 1 }) - 1; };
  const tint = (k, c) => { M[k] = materials.push({ name: k, texture: 0, color: lin(c) }) - 1; };
  await tex('wall', plasterTexture([240, 242, 240], { seed: 131 })); await tex('glass', glassTexture({ tint: [168, 204, 222], curtain: [236, 246, 248] }));
  await tex('conc', concreteTexture([214, 210, 202], { joint: 0.5, seed: 133 }));
  const lines = (l) => l;
  await tex('atlas', drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#f4f0e6"/>
    <g transform="translate(${C.sign[0]},${C.sign[1]})"><rect width="512" height="96" rx="10" fill="#6fb3ad"/><rect x="5" y="5" width="502" height="86" rx="8" fill="none" stroke="#f6fff8" stroke-width="3" opacity=".8"/><rect x="26" y="20" width="56" height="56" rx="8" fill="#fff"/><rect x="48" y="26" width="12" height="44" fill="#dc6a64"/><rect x="32" y="42" width="44" height="12" fill="#dc6a64"/>${T(290, 58, 50, '#fff', '마을 종합병원')}${T(290, 84, 15, '#e6f6f2', 'MAUL GENERAL HOSPITAL · 진료 · 응급 · 입원')}</g>
    <g transform="translate(${C.er[0]},${C.er[1]})"><rect width="256" height="64" rx="8" fill="#d9625c"/><rect x="4" y="4" width="248" height="56" rx="6" fill="none" stroke="#fff" stroke-width="3" opacity=".8"/>${T(128, 38, 34, '#fff', '응급실')}${T(128, 56, 12, '#ffe', 'EMERGENCY 24h')}</g>
    <g transform="translate(${C.cross[0]},${C.cross[1]})"><rect width="96" height="96" rx="12" fill="#fff"/><rect x="2" y="2" width="92" height="92" rx="10" fill="none" stroke="#6fb3ad" stroke-width="4"/><rect x="38" y="14" width="20" height="68" fill="#dc6a64"/><rect x="14" y="38" width="68" height="20" fill="#dc6a64"/></g>
    <g transform="translate(${C.pad[0]},${C.pad[1]})"><rect width="160" height="160" fill="#8a96a0"/><circle cx="80" cy="80" r="74" fill="#6d7a86"/><circle cx="80" cy="80" r="68" fill="none" stroke="#f2e6a8" stroke-width="6"/>${T(80, 112, 90, '#f6f2e0', 'H')}</g>
    <g transform="translate(${C.amb[0]},${C.amb[1]})"><rect width="256" height="96" fill="#fbfbf8"/><rect y="46" width="256" height="14" fill="#dc6a64"/><rect y="62" width="256" height="5" fill="#6fa8d6"/><rect x="14" y="8" width="70" height="38" rx="5" fill="#bcd9e8"/><rect x="92" y="10" width="40" height="34" rx="4" fill="#bcd9e8"/>${T(190, 36, 30, '#dc6a64', '구급차')}${T(190, 90, 16, '#6a7a86', '119')}<rect x="226" y="14" width="14" height="30" fill="#dc6a64"/><rect x="218" y="22" width="30" height="14" fill="#dc6a64"/></g>
    <g transform="translate(${C.notice[0]},${C.notice[1]})"><rect width="96" height="128" rx="6" fill="#fffaf0" stroke="#6fb3ad" stroke-width="4"/>${T(48, 30, 18, '#4f7f7a', '진료안내')}${T(48, 58, 13, '#6a5b4b', '평일 09-18시')}${T(48, 78, 13, '#6a5b4b', '토 09-13시')}${T(48, 104, 13, '#c0615b', '응급 24시간')}</g>
    <g transform="translate(${C.park[0]},${C.park[1]})"><rect width="128" height="64" rx="6" fill="#4f7fb0"/>${T(64, 46, 34, '#fff', '주차')}<rect x="8" y="6" width="26" height="26" rx="4" fill="#fff"/>${T(21, 28, 24, '#4f7fb0', 'P')}</g>
    <g transform="translate(${C.cafe[0]},${C.cafe[1]})"><rect width="128" height="64" rx="6" fill="#f4e6c8"/>${T(64, 28, 20, '#7a5a44', '약국 · 편의점')}${T(64, 52, 14, '#7a5a44', '1층 로비')}</g>
  </svg>`, 512, 512));
  for (const [k, c] of Object.entries({ teal: [118, 178, 172], steel: [190, 194, 198], dark: [84, 88, 94], red: [222, 104, 98], green: [138, 184, 126], leaf2: [166, 204, 148], yellow: [246, 214, 120], blue: [118, 158, 210], wood: [214, 184, 144], white: [250, 250, 248], asphalt: [112, 116, 122], cream: [244, 238, 218], pot: [214, 140, 110], lamp: [250, 236, 170], orange: [238, 160, 100] })) tint(k, c);

  const { w: W, d: D, h: H } = row, yb = 0.24;
  // ---- base: paved platform, lawn strips, ambulance road with markings
  box(M.conc, 0, yb / 2, 0, W, yb, D, { uv: 2, res: 1.2 });
  box(M.green, -2.42, yb + 0.012, -0.2, 0.34, 0.025, 4.3, { uv: 1 }); box(M.green, 0, yb + 0.012, -2.28, 4.6, 0.025, 0.32);
  box(M.asphalt, 1.8, yb + 0.006, 1.35, 1.2, 0.012, 2.1); for (let i = 0; i < 4; i++) box(M.yellow, 1.8, yb + 0.014, 0.5 + i * 0.5, 0.06, 0.006, 0.28);
  box(M.asphalt, 0.0, yb + 0.005, 2.22, 2.0, 0.01, 0.4); // path to the door
  // ---- main ward block (4 floors) and its trim
  const mx0 = -2.25, mx1 = 1.15, mz0 = -2.0, mz1 = 0.85, top = 4.9, mcx = (mx0 + mx1) / 2, mcz = (mz0 + mz1) / 2, mw = mx1 - mx0, md = mz1 - mz0;
  box(M.wall, mcx, (yb + top) / 2, mcz, mw, top - yb, md, { uv: 2, res: 0.6 });
  ringOf(M.teal, mcx, top + 0.07, mcz, mw + 0.12, md + 0.12, 0.14);
  for (const y of [2.52, 3.72]) box(M.teal, mcx, y, mcz, mw + 0.05, 0.07, md + 0.05, { res: 1 });
  box(M.teal, mcx, yb + 0.11, mcz, mw + 0.06, 0.22, md + 0.06, { res: 1 }); // plinth band
  // ---- entrance wing (2 storeys-ish, tall ground floor) with parapet band for the big sign
  const wx0 = -2.25, wx1 = 1.15, wz0 = 0.85, wz1 = 1.95, wtop = 2.6, wcx = (wx0 + wx1) / 2, wcz = (wz0 + wz1) / 2;
  box(M.wall, wcx, (yb + wtop) / 2, wcz, wx1 - wx0, wtop - yb, wz1 - wz0, { uv: 2, res: 0.6 });
  box(M.teal, wcx, yb + 0.11, wcz, wx1 - wx0 + 0.06, 0.22, wz1 - wz0 + 0.06, { res: 1 });
  ringOf(M.white, wcx, wtop + 0.17, wcz, wx1 - wx0 + 0.12, wz1 - wz0 + 0.12, 0.34, 0.12); box(M.conc, wcx, wtop + 0.03, wcz, wx1 - wx0 - 0.1, 0.05, wz1 - wz0 - 0.1);
  quad(M.atlas, [[wcx - 1.35, wtop + 0.03, wz1 + 0.063], [wcx + 1.35, wtop + 0.03, wz1 + 0.063], [wcx + 1.35, wtop + 0.33, wz1 + 0.063], [wcx - 1.35, wtop + 0.33, wz1 + 0.063]], 'sign');
  
  // ---- ambulance bay annex (right): a 3-storey annex behind, an open bay canopy in front
  const ax0 = 1.15, ax1 = 2.45, az0 = -2.0, az1 = 0.2, atop = 3.5, acx = (ax0 + ax1) / 2, acz = (az0 + az1) / 2;
  box(M.wall, acx, (yb + atop) / 2, acz, ax1 - ax0, atop - yb, az1 - az0, { uv: 2, res: 0.6 });
  ringOf(M.teal, acx, atop + 0.07, acz, ax1 - ax0 + 0.1, az1 - az0 + 0.1, 0.14, 0.06); box(M.teal, acx, 2.52, acz, ax1 - ax0 + 0.05, 0.07, az1 - az0 + 0.05, { res: 1 }); box(M.teal, acx, yb + 0.11, acz, ax1 - ax0 + 0.06, 0.22, az1 - az0 + 0.06, { res: 1 });
  box(M.white, 1.8, 2.45, 1.25, 1.4, 0.1, 2.2, { res: 1 }); box(M.red, 1.8, 2.34, 2.34, 1.4, 0.12, 0.06); // bay roof slab and its red edge
  for (const sx of [-1, 1]) box(M.white, 1.8 + sx * 0.62, 1.34, 2.28, 0.09, 2.2, 0.09); // posts
  quad(M.atlas, [[1.2, 2.04, 2.375], [2.4, 2.04, 2.375], [2.4, 2.33, 2.375], [1.2, 2.33, 2.375]], 'er');
  quad(M.atlas, [[1.2, 2.04, 2.375], [2.4, 2.04, 2.375], [2.4, 2.33, 2.375], [1.2, 2.33, 2.375]], 'er'); allParts().pop();
  // ---- face helper: u runs to the viewer's right looking at the face from outside
  const FACES = { '+z': { r: [1, 0, 0], n: [0, 0, 1] }, '-z': { r: [-1, 0, 0], n: [0, 0, -1] }, '+x': { r: [0, 0, -1], n: [1, 0, 0] }, '-x': { r: [0, 0, 1], n: [-1, 0, 0] } };
  const F = (f, plane) => {
    const { r, n } = FACES[f], pos = (u, y, off) => [r[0] * u + n[0] * (plane + off), y, r[2] * u + n[2] * (plane + off)], ax = f.endsWith('z');
    return { pos, box: (m, u, y, off, wd, ht, t, op) => { const p = pos(u, y, off); return box(m, p[0], p[1], p[2], ax ? wd : t, ht, ax ? t : wd, op); },
      cyl: (m, u, y, off, rad, len, op = {}) => { const p = pos(u, y, off); return cylinder(m, p[0], p[1], p[2], rad, len, op); }, dec: (m, u, y, off, wd, ht) => { const p = pos(u, y, off); return decal(m, p[0], p[1], p[2], wd, ht, f); },
      atl: (k, u, y, off, wd, ht) => { const a = pos(u - wd / 2, y - ht / 2, off), b = pos(u + wd / 2, y - ht / 2, off), c = pos(u + wd / 2, y + ht / 2, off), d = pos(u - wd / 2, y + ht / 2, off); quad(M.atlas, [a, b, c, d], k); } };
  };
  const win = (f, u, y, w, h, o = {}) => { // glass, thin white frame, centre mullion, teal sill
    const g = f; g.dec(M.glass, u, y, 0.012, w, h); const t = 0.04;
    g.box(M.white, u - w / 2 - t / 2, y, 0.025, t, h + 2 * t, 0.05); g.box(M.white, u + w / 2 + t / 2, y, 0.025, t, h + 2 * t, 0.05); g.box(M.white, u, y + h / 2 + t / 2, 0.025, w + 2 * t, t, 0.05);
    g.box(M.teal, u, y - h / 2 - 0.03, 0.05, w + 0.14, 0.05, 0.1); if (!o.plain) g.box(M.white, u, y, 0.02, 0.03, h, 0.03);
    if (o.rail) { g.box(M.steel, u, y - h / 2 + 0.2, 0.12, w + 0.1, 0.025, 0.025); for (let i = 0; i <= 6; i++) g.box(M.steel, u - w / 2 - 0.05 + ((w + 0.1) * i) / 6, y - h / 2 + 0.1, 0.12, 0.015, 0.2, 0.015); }
  };
  // ---- tower front (z = 0.85) windows above the wing and the cross panel
  const tf = F('+z', mz1);
  for (const u of [-1.65, -0.55, 0.55]) win(tf, u, 3.2, 0.85, 0.75);
  for (const u of [-1.65, 0.55]) win(tf, u, 4.3, 0.85, 0.75);
  tf.box(M.white, -0.55, 4.28, 0.03, 1.1, 1.0, 0.06); tf.atl('cross', -0.55, 4.28, 0.065, 0.96, 0.96);
  // tower back (z = -2.0), left (x = -2.25), tower right side above annex (x = 1.15 face is shared with annex up to 3.5)
  const tb = F('-z', -mz0), tl = F('-x', -mx0);
  for (const y of [1.3, 3.2, 4.3]) for (const u of [1.6, 0.55, -0.5]) win(tb, u, y, 0.85, y === 1.3 ? 0.9 : 0.75, { rail: y === 3.2 && u === 0.55 });
  for (const y of [1.3, 3.2, 4.3]) for (const u of [-1.0, 0.0, 1.0]) win(tl, u - 0.575, y, 0.8, y === 1.3 ? 0.9 : 0.75);
  // tower right face above the annex roof (x = 1.15, from y 3.5): two windows
  const tr = F('+x', mx1); for (const u of [0.6, 1.4]) win(tr, u, 4.2, 0.8, 0.75);
  // ---- wing front (z = 1.95): glass double doors at the entrance, windows, notice board, 약국 sign, benches
  const wf = F('+z', wz1);
  win(wf, -1.55, 1.4, 1.15, 1.0);
  // doors
  const dw = 0.72, dh = 2.0, dy = yb + dh / 2 + 0.04;
  wf.box(M.white, 0, dy + 0.12, 0.03, 1.7, dh + 0.18, 0.06); wf.box(M.teal, 0, dy + dh / 2 + 0.2, 0.05, 1.9, 0.08, 0.1);
  for (const s of [-1, 1]) { wf.dec(M.glass, s * dw / 2, dy, 0.065, dw - 0.04, dh - 0.1); wf.box(M.steel, s * (dw - 0.02), dy, 0.075, 0.03, dh - 0.06, 0.03); wf.box(M.steel, s * 0.07, dy, 0.075, 0.03, dh - 0.06, 0.03); wf.cyl(M.steel, s * 0.14, 1.0, 0.1, 0.012, 0.5, { seg: 6, res: 1 }); wf.box(M.steel, s * 0.05, yb + 0.2, 0.075, dw - 0.05, 0.16, 0.012); }
  wf.box(M.teal, 0, yb + 0.1, 0.18, 2.0, 0.09, 0.4); wf.box(M.dark, 0, yb + 0.16, 0.2, 1.4, 0.012, 0.3); // step and mat
  wf.atl('notice', 1.05, 1.5, 0.012, 0.3, 0.38); wf.atl('cafe', -1.55, 2.25, 0.012, 0.8, 0.4); allParts().pop(); wf.atl('cafe', -0.55 + -0.55, 2.2, 0.012, 0.8, 0.4);
  // canopy over the entrance on two pillars with lights
  box(M.white, 0, 2.5, 2.2, 2.4, 0.12, 0.5, { res: 1 }); box(M.teal, 0, 2.44, 2.44, 2.4, 0.1, 0.06);
  for (const sx of [-1, 1]) { cylinder(M.white, sx * 1.1, 1.3, 2.38, 0.06, 2.1, { seg: 8, res: 5 }); box(M.lamp, sx * 0.5, 2.4, 2.2, 0.1, 0.03, 0.1); }
  // ramp rails and planters/benches at the entrance
  for (const sx of [-1, 1]) { box(M.steel, sx * 0.9, yb + 0.45, 2.33, 0.03, 0.03, 0.2); for (const z of [2.25, 2.4]) box(M.steel, sx * 0.9, yb + 0.22, z, 0.03, 0.44, 0.03); }
  for (const sx of [-1, 1]) { box(M.pot, sx * 1.55, yb + 0.15, 2.3, 0.4, 0.3, 0.3); box(M.green, sx * 1.55, yb + 0.43, 2.3, 0.34, 0.26, 0.26); box(M.red, sx * 1.55 - 0.08, yb + 0.6, 2.3, 0.08, 0.08, 0.08); box(M.yellow, sx * 1.55 + 0.08, yb + 0.58, 2.3, 0.08, 0.08, 0.08); }
  box(M.wood, -1.8, yb + 0.22, 2.2, 0.8, 0.05, 0.28); for (const s of [-1, 1]) box(M.dark, -1.8 + s * 0.34, yb + 0.1, 2.2, 0.05, 0.2, 0.24); box(M.wood, -1.8, yb + 0.42, 2.07, 0.8, 0.2, 0.04);
  // 주차 sign and a lamp post
  cylinder(M.dark, -2.1, 0.8, 2.35, 0.025, 1.2, { seg: 6, res: 5 }); quad(M.atlas, [[-2.28, 1.1, 2.37], [-1.92, 1.1, 2.37], [-1.92, 1.28, 2.37], [-2.28, 1.28, 2.37]], 'park');
  cylinder(M.dark, 0.95, 1.1, 2.33, 0.025, 1.7, { seg: 6, res: 5 }); box(M.lamp, 0.95, 2.0, 2.33, 0.12, 0.08, 0.12);
  // wing windows 2nd? wing is one tall floor: add a clerestory row
  for (const u of [-1.95, -1.1, 1.0]) { /* narrow transom windows above */ }
  // ---- wing left side (x = -2.25) and annex front / sides
  const wl = F('-x', -wx0); win(wl, 1.4, 1.4, 0.9, 1.0); // (u along the face)
  const af = F('+z', az1); // annex front under the bay: ER sliding door, windows
  af.box(M.white, 1.8, dy + 0.1, 0.03, 1.1, dh + 0.14, 0.06); for (const s of [-1, 1]) af.dec(M.glass, 1.8 + s * 0.26, dy, 0.065, 0.46, dh - 0.1); af.box(M.red, 1.8, dy + dh / 2 + 0.16, 0.05, 1.2, 0.18, 0.1);
  af.box(M.green, 1.8, 2.95, 0.03, 0.01, 0.01, 0.01); allParts().pop(); win(af, 1.8, 3.0, 0.85, 0.75);
  const ar = F('+x', ax1); for (const [u, y] of [[0.5, 1.3], [1.4, 1.3], [0.5, 3.0], [1.4, 3.0]]) win(ar, u, y, 0.75, y === 1.3 ? 0.9 : 0.75);
  const ab = F('-z', -az0); for (const [u, y] of [[-1.8, 1.3], [-1.8, 3.0]]) win(ab, u, y, 0.75, y === 1.3 ? 0.9 : 0.75);
  // ---- ambulance parked in the bay (nose toward +z), bay wall light
  const ax = 1.8, az = 1.3, ay = yb + 0.02;
  box(M.white, ax, ay + 0.46, az - 0.25, 0.86, 0.78, 1.15); box(M.white, ax, ay + 0.34, az + 0.62, 0.86, 0.52, 0.45); box(M.white, ax, ay + 0.1, az, 0.86, 0.16, 1.9);
  quad(M.atlas, [[ax + 0.432, ay + 0.1, az - 0.8], [ax + 0.432, ay + 0.1, az + 0.8], [ax + 0.432, ay + 0.78, az + 0.8], [ax + 0.432, ay + 0.78, az - 0.8]], 'amb'); allParts().pop();
  { const p = decal(M.atlas, ax + 0.432, ay + 0.46, az - 0.1, 1.1, 0.5, '+x'); p.uvs = [uvr('amb')[0], uvr('amb')[3], uvr('amb')[2], uvr('amb')[3], uvr('amb')[2], uvr('amb')[1], uvr('amb')[0], uvr('amb')[1]]; }
  { const p = decal(M.atlas, ax - 0.432, ay + 0.46, az - 0.1, 1.1, 0.5, '-x'); p.uvs = [uvr('amb')[0], uvr('amb')[3], uvr('amb')[2], uvr('amb')[3], uvr('amb')[2], uvr('amb')[1], uvr('amb')[0], uvr('amb')[1]]; }
  box(M.red, ax, ay + 0.51, az + 0.62, 0.88, 0.05, 0.47); decal(M.glass, ax, ay + 0.52, az + 0.855, 0.7, 0.25, '+z'); box(M.dark, ax, ay + 0.14, az + 0.86, 0.7, 0.1, 0.05); // windscreen, bumper
  box(M.red, ax - 0.2, ay + 0.88, az - 0.2, 0.14, 0.06, 0.22); box(M.blue, ax + 0.2, ay + 0.88, az - 0.2, 0.14, 0.06, 0.22);
  for (const sx of [-1, 1]) for (const z of [az - 0.6, az + 0.55]) cylinder(M.dark, ax + sx * 0.43, ay + 0.1, z, 0.13, 0.08, { axis: 'x', seg: 10, res: 5 });
  // ---- roofs: helipad on the ward block, roof garden on the annex, machines, tank, windsock pole
  box(M.conc, mcx, top + 0.015, mcz, mw - 0.08, 0.03, md - 0.08);
  const hx = -0.75, hz = -0.75; cylinder(M.dark, hx, top + 0.04, hz, 0.9, 0.04, { seg: 16, res: 5 }); quad(M.atlas, [[hx - 0.8, top + 0.065, hz + 0.8], [hx + 0.8, top + 0.065, hz + 0.8], [hx + 0.8, top + 0.065, hz - 0.8], [hx - 0.8, top + 0.065, hz - 0.8]], 'pad');
  for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.283; box(i % 2 ? M.yellow : M.white, hx + Math.cos(a) * 0.92, top + 0.07, hz + Math.sin(a) * 0.92, 0.06, 0.06, 0.06); }
  cylinder(M.steel, 1.0, top + 0.2, -1.7, 0.015, 0.4, { seg: 6, res: 5 }); box(M.red, 1.0, top + 0.38, -1.7, 0.012, 0.01, 0.01);
  box(M.red, 0.93, top + 0.36, -1.66, 0.14, 0.07, 0.02);
  box(M.conc, acx, atop + 0.1, acz, ax1 - ax0 - 0.1, 0.08, az1 - az0 - 0.1); // annex roof deck
  for (let i = 0; i < 3; i++) box(M.green, 1.55 + i * 0.4, atop + 0.2, -1.5 + (i % 2) * 0.1, 0.3, 0.12, 0.8);
  for (const [x, z] of [[1.4, -0.4], [2.1, -0.6]]) { cylinder(M.wood, x, atop + 0.26, z, 0.025, 0.25, { seg: 6, res: 5 }); box(M.leaf2, x, atop + 0.48, z, 0.3, 0.28, 0.3); box(M.green, x, atop + 0.56, z, 0.22, 0.22, 0.22); }
  for (const s of [-1, 1]) { box(M.steel, acx, atop + 0.32, az1 - 0.06 + (s < 0 ? -2.0 : 0), ax1 - ax0 - 0.1, 0.03, 0.03); }
  box(M.white, -1.6, top + 0.25, -1.5, 0.7, 0.45, 0.5); cylinder(M.dark, -1.6, top + 0.25, -1.24, 0.16, 0.02, { axis: 'z', seg: 10, res: 5 }); // roof AC
  box(M.white, -1.6, top + 0.2, -0.3, 0.5, 0.35, 0.5); cylinder(M.dark, -1.6, top + 0.2, -0.04, 0.12, 0.02, { axis: 'z', seg: 10, res: 5 });
  cylinder(M.steel, 0.55, top + 0.18, -0.3, 0.07, 0.3, { seg: 8, res: 5 }); cylinder(M.dark, 0.55, top + 0.35, -0.3, 0.11, 0.03, { seg: 8, res: 5 });
  box(M.white, 0.65, top + 0.2, -1.5, 0.5, 0.36, 0.5); // lift motor room
  // ---- drainpipes, utility, rails
  for (const [x, z] of [[mx0 - 0.03, mz0 + 0.3], [wx0 - 0.03, wz1 - 0.1]]) { cylinder(M.steel, x, 1.2, z, 0.028, wx0 === x + 0.03 && z > 1 ? 2.3 : 2.3, { seg: 8, res: 5 }); }
  cylinder(M.steel, 2.48, 1.7, -1.9, 0.026, 3.2, { seg: 8, res: 5 });
  // flag pole at the front-left corner
  cylinder(M.steel, -2.4, 1.2, 2.3, 0.02, 2.0, { seg: 6, res: 5 }); box(M.white, -2.28, 2.0, 2.3, 0.22, 0.14, 0.01); box(M.red, -2.28, 2.0, 2.3, 0.05, 0.05, 0.012); box(M.red, -2.28, 2.0, 2.3, 0.14, 0.02, 0.012);
  return { materials, textures };
}
