// Shared builder for bundle bld003: four small science-park lab buildings (음향 무향실동, 전파 무반사 시험동,
// 유전체 분석 센터, 생물안전 연구동). Each keeps its original massing: a one-storey block, a flat roof slab over the back
// half with a raised roof monitor (282: a gable roof over the back half and a glass clean-room wing at the front right),
// the door at the front left under a canopy, three back windows, and its side feature (booth, rack, gas cage, bay).
// Front is +z. Plain boxes and few-sided cylinders keep it cheap.
import { box, cylinder, decal, transform, prism } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, glassTexture, concreteTexture, roofTexture, brickTexture, tileTexture, drawing } from '../../style.mjs';

const rgb = (c) => [...c.map((v) => Math.max(0, Math.min(1, v / 255))), 1];
const hex = (c) => '#' + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

// ---- the atlas (512 x 512): sign 0..512 x 0..128; scene 0..384 x 128..384; cells 128 x 64 on the right and below
const R = {
  sign: [0, 0, 512, 128], scene: [0, 128, 384, 384],
  plate: [384, 128, 512, 192], lamp: [384, 192, 512, 256], staff: [384, 256, 512, 320], notice: [384, 320, 512, 384],
  poster: [0, 384, 256, 512], recycle: [256, 384, 384, 448], trash: [384, 384, 512, 448], side: [256, 448, 384, 512], meter: [384, 448, 512, 512],
};
const T = (x, y, s, c, txt, a = 'middle') => `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${s}" fill="${c}" text-anchor="${a}">${txt}</text>`;

function icon(kind) {
  if (kind === 'acoustic') return `<rect x="30" y="44" width="22" height="40" rx="4" fill="#fff"/><path d="M52 44 L78 26 L78 102 L52 84 Z" fill="#fff"/>` +
    [0, 1, 2].map((i) => `<path d="M${88 + i * 10} ${46 - i * 8} Q${100 + i * 14} 64 ${88 + i * 10} ${82 + i * 8}" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('');
  if (kind === 'rf') return `<path d="M64 30 L44 108 M64 30 L84 108 M52 76 L76 76 M48 92 L80 92" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="64" cy="28" r="7" fill="#fff"/>` +
    [0, 1].map((i) => `<path d="M${40 - i * 10} ${14 - i * 4} Q${28 - i * 12} 28 ${40 - i * 10} ${42 + i * 4} M${88 + i * 10} ${14 - i * 4} Q${100 + i * 12} 28 ${88 + i * 10} ${42 + i * 4}" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('');
  if (kind === 'genome') {
    let s = '';
    for (let i = 0; i <= 8; i++) { const y = 20 + i * 11, a = Math.sin(i * 0.8) * 22; s += `<line x1="${64 - a}" y1="${y}" x2="${64 + a}" y2="${y}" stroke="${i % 2 ? '#ffe39a' : '#ffffff'}" stroke-width="5" stroke-linecap="round"/>`; }
    return s;
  }
  return `<path d="M50 22 L78 22 L78 30 L72 30 L72 56 L96 100 Q98 108 90 108 L38 108 Q30 108 32 100 L56 56 L56 30 L50 30 Z" fill="#fff"/><path d="M44 84 L84 84 L92 100 Q93 104 89 104 L39 104 Q35 104 36 100 Z" fill="#9fe0c8"/><circle cx="60" cy="94" r="4" fill="#fff"/><circle cx="72" cy="90" r="3" fill="#fff"/>`;
}

function scene(kind) {
  // a wall chart for the room's inner wall (384 x 256): a framed board, a title, a diagram
  const W = 384, H = 256, fr = { acoustic: '#5f8fc8', rf: '#e08a4a', genome: '#4aa58a', bio: '#8a6cc4' }[kind];
  let s = `<rect width="${W}" height="${H}" rx="10" fill="${fr}"/><rect x="10" y="10" width="${W - 20}" height="${H - 20}" rx="6" fill="#fffdf4"/>`;
  if (kind === 'acoustic') {
    s += T(192, 46, 30, '#3a4a6a', '소리의 크기 (dB)');
    const lv = [['속삭임', 30, '#9fd2c0'], ['대화', 60, '#f2d068'], ['지하철', 90, '#f0a070'], ['비행기', 120, '#e06a5a']];
    lv.forEach(([t, db, c], i) => { const y = 70 + i * 40; s += `<rect x="130" y="${y}" width="${db * 1.8}" height="28" rx="6" fill="${c}"/>` + T(80, y + 21, 18, '#3a3d44', t) + T(140 + db * 1.8, y + 21, 16, '#3a3d44', db + 'dB', 'start'); });
  } else if (kind === 'rf') {
    s += T(192, 46, 30, '#7a4a2a', '전파의 종류');
    let d = 'M24 120'; for (let x = 24; x <= 360; x += 2) d += ` L${x} ${120 - Math.sin((x - 24) * (0.02 + (x - 24) * 0.0006)) * 34}`;
    s += `<path d="${d}" stroke="#5f8fc8" stroke-width="5" fill="none"/>`;
    [['라디오', '#9fd2c0'], ['TV', '#f2d068'], ['휴대폰', '#f0a070'], ['레이더', '#c3a6e0']].forEach(([t, c], i) => { s += `<rect x="${24 + i * 86}" y="172" width="80" height="56" rx="8" fill="${c}"/>` + T(64 + i * 86, 208, 20, '#3a3d44', t); });
  } else if (kind === 'genome') {
    s += T(250, 46, 30, '#2a6a5a', 'DNA 이중 나선');
    for (let i = 0; i <= 10; i++) { const y = 26 + i * 20, a = Math.sin(i * 0.7) * 34; s += `<line x1="${86 - a}" y1="${y}" x2="${86 + a}" y2="${y}" stroke="${['#ef8f8f', '#5f8fc8', '#f2cf6a', '#7ec4b0'][i % 4]}" stroke-width="7" stroke-linecap="round"/>`; }
    [['A — T', '#ef8f8f'], ['G — C', '#5f8fc8']].forEach(([t, c], i) => { s += `<rect x="190" y="${80 + i * 60}" width="140" height="44" rx="8" fill="${c}"/>` + T(260, 110 + i * 60, 24, '#ffffff', t); });
    s += T(260, 226, 16, '#3a3d44', '염기는 짝을 지어요');
  } else {
    s += T(192, 46, 30, '#5a3a8a', '실험실 안전 수칙');
    [['장갑', '#7ec4b0'], ['보안경', '#8fb0e6'], ['가운', '#f2cf6a']].forEach(([t, c], i) => { s += `<circle cx="${80 + i * 112}" cy="118" r="38" fill="${c}"/>` + T(80 + i * 112, 126, 20, '#ffffff', t); });
    s += `<rect x="40" y="178" width="304" height="46" rx="8" fill="#f6d6d0"/>` + T(192, 209, 20, '#b04a3a', '손 씻기 · 음식 금지');
  }
  return `<g transform="translate(0,128)">${s}</g>`;
}

export function atlasSvg(c) {
  const cell = ([x0, y0], body) => `<g transform="translate(${x0},${y0})">${body}</g>`;
  const fs = Math.min(54, Math.floor(360 / (c.name.length * 0.98)));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#ffffff"/>` +
    // the signboard
    `<rect width="512" height="128" rx="12" fill="${hex(c.signBg)}"/><rect x="8" y="8" width="496" height="112" rx="9" fill="none" stroke="#ffffff" stroke-opacity="0.75" stroke-width="4"/>` +
    `<circle cx="64" cy="64" r="50" fill="#ffffff" fill-opacity="0.18"/>${icon(c.kind)}` + T(312, 66, fs, '#ffffff', c.name) + T(312, 104, 19, '#fff6d8', '과학동네 연구단지 · ' + c.wing) +
    scene(c.kind) +
    cell(R.plate, `<rect x="3" y="3" width="122" height="58" rx="8" fill="#3f78b8"/><rect x="8" y="8" width="112" height="48" rx="5" fill="none" stroke="#ffffff" stroke-width="2"/>${T(64, 27, 14, '#ffffff', '연구단지로')}${T(64, 50, 22, '#ffffff', c.num)}`) +
    cell(R.lamp, `<rect width="128" height="64" rx="8" fill="#3a3d44"/><rect x="6" y="6" width="116" height="52" rx="6" fill="${hex(c.lampBg)}"/>${T(64, 42, 28, '#ffffff', c.lamp)}`) +
    cell(R.staff, `<rect width="128" height="64" fill="#fffdf6"/><rect x="4" y="4" width="120" height="56" rx="5" fill="none" stroke="#d65a50" stroke-width="4"/>${T(64, 28, 17, '#d65a50', '관계자 외')}${T(64, 50, 19, '#3a3d44', '출입금지')}`) +
    cell(R.notice, `<rect width="128" height="64" fill="#fff8e2"/><rect width="128" height="16" fill="#7ec4b0"/>${T(64, 13, 12, '#ffffff', '견학 안내')}${T(64, 34, 13, '#5d5144', '평일 10:00~16:00')}${T(64, 54, 12, '#5d5144', '어린이 환영!')}`) +
    cell(R.poster, `<rect width="256" height="128" fill="#fff3d6"/><rect x="6" y="6" width="244" height="116" rx="8" fill="none" stroke="#f0a070" stroke-width="5"/><circle cx="52" cy="64" r="34" fill="${hex(c.signBg)}"/><g transform="translate(16,26) scale(0.6)">${icon(c.kind)}</g>${T(166, 52, 26, '#d0603a', '과학 체험의 날')}${T(166, 88, 20, '#5d5144', c.posterLine)}`) +
    cell(R.recycle, `<rect width="128" height="64" rx="6" fill="#6db38a"/>${T(64, 42, 26, '#ffffff', '재활용')}`) +
    cell(R.trash, `<rect width="128" height="64" rx="6" fill="#6a96cc"/>${T(64, 42, 24, '#ffffff', '일반쓰레기')}`) +
    cell(R.side, `<rect width="128" height="64" rx="6" fill="#fffdf6" stroke="${hex(c.signBg)}" stroke-width="6"/>${T(64, 41, 22, '#3a3d44', c.sideLabel)}`) +
    cell(R.meter, `<rect width="128" height="64" rx="6" fill="#e9eaea"/><rect x="14" y="10" width="46" height="26" rx="4" fill="#98a8b0"/><rect x="18" y="14" width="38" height="12" fill="#e8f0e0"/>${T(90, 31, 16, '#555555', '전기')}${T(64, 55, 14, '#777777', '계량기')}`) +
    '</svg>';
  return svg;
}

// ---- small furniture for the open rooms (k = the kit object makeLab hands to the extras)
/** A potted plant on the floor (or a shelf at y). */
export function plant({ M, box, cylinder }, x, z, s = 1, y = 0) {
  box(M.pot, x, y + 0.17 * s, z, 0.3 * s, 0.34 * s, 0.3 * s);
  box(M.leaf2, x, y + 0.4 * s, z, 0.26 * s, 0.1 * s, 0.26 * s);
  cylinder(M.leaf, x, y + 0.6 * s, z, 0.23 * s, 0.4 * s, { seg: 7, bevel: 0.16 * s, res: 5 });
  cylinder(M.leaf2, x + 0.1 * s, y + 0.84 * s, z - 0.04, 0.12 * s, 0.22 * s, { seg: 6, bevel: 0.08 * s, res: 5 });
  box(M.pink, x - 0.12 * s, y + 0.74 * s, z + 0.14 * s, 0.07 * s, 0.07 * s, 0.07 * s);
}
/** An office chair facing `rot` degrees about y (0: the sitter looks to -z). */
export function chair({ M, box, cylinder, transform }, x, z, rot = 0, mat) {
  const ps = [box(mat ?? M.door, x, 0.5, z, 0.44, 0.07, 0.42), box(mat ?? M.door, x, 0.78, z + 0.2, 0.42, 0.42, 0.06), box(M.dark, x, 0.3, z, 0.05, 0.38, 0.05),
    box(M.dark, x, 0.16, z, 0.5, 0.04, 0.06), box(M.dark, x, 0.16, z, 0.06, 0.04, 0.5)];
  for (const p of ps) transform(p, { rotY: rot, about: [x, 0, z] });
}
/** A lab bench against a wall: cabinets, a worktop, handles; along x (face '+z': its back to a -z wall) or z. */
export function labBench({ M, box }, x0, x1, z0, z1, top = 0.92) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, y = 0.13;
  box(M.white, cx, y + (top - y - 0.05) / 2, cz, w - 0.04, top - y - 0.05, d - 0.04);
  box(M.wood, cx, top - 0.025, cz, w, 0.05, d);
  box(M.dark, cx, y + 0.04, cz, w - 0.1, 0.08, d - 0.1);
  if (w >= d) box(M.dark, cx, top - 0.16, z1 - 0.01, w - 0.2, 0.02, 0.02); else box(M.dark, x1 - 0.01, top - 0.16, cz, 0.02, 0.02, d - 0.2);
}
/** An open shelf rack with coloured boxes and binders, its back to a wall ('+z': against the back wall). */
export function shelf({ M, box }, x0, x1, z0, z1, h = 1.5) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0, along = w >= d, y = 0.13;
  for (const s of [-1, 1]) along ? box(M.metal, cx + s * (w / 2 - 0.02), y + h / 2, cz, 0.04, h, d) : box(M.metal, cx, y + h / 2, cz + s * (d / 2 - 0.02), w, h, 0.04);
  const cols = [M.binB, M.awnA, M.yellow, M.binG, M.pink, M.white], L = along ? w : d;
  [0.04, h * 0.5, h - 0.02].forEach((yy, r) => {
    box(M.trim, cx, y + yy, cz, along ? w : w - 0.02, 0.03, along ? d - 0.02 : d);
    if (r === 2) return;
    for (let i = 0; i < 3; i++) {
      const f = -0.33 + i * 0.33 + (r % 2 ? 0.05 : -0.04), m = cols[(i + r * 2) % cols.length], bh = 0.2 + ((i + r) % 2) * 0.08, bw = L * 0.24;
      along ? box(m, cx + f * L, y + yy + 0.015 + bh / 2, cz, bw, bh, d * 0.75) : box(m, cx, y + yy + 0.015 + bh / 2, cz + f * L, w * 0.75, bh, bw);
    }
  });
}
/** A desk monitor (stand, frame, glowing screen with a little chart), facing +z unless rot. */
export function monitor({ M, box, transform }, x, y, z, w = 0.55, h = 0.36, rot = 0, scr) {
  const ps = [box(M.dark, x, y + 0.01, z, 0.2, 0.02, 0.14), box(M.dark, x, y + 0.1, z - 0.02, 0.04, 0.18, 0.03), box(M.dark, x, y + 0.2 + h / 2, z, w, h, 0.04),
    box(scr ?? M.screen, x, y + 0.2 + h / 2, z + 0.021, w - 0.05, h - 0.05, 0.004), box(M.glow, x - w * 0.12, y + 0.2 + h * 0.4, z + 0.025, w * 0.5, 0.02, 0.003),
    box(M.yellow, x + w * 0.22, y + 0.2 + h * 0.6, z + 0.025, w * 0.18, h * 0.3, 0.003)];
  if (rot) for (const p of ps) transform(p, { rotY: rot, about: [x, 0, z] });
}

/** Builds one open lab building from its row and its config (see the four scripts). The originals are open
 * dioramas: floor slab, back and side walls, a roof over the back half only, no front wall; the door frame stands in
 * the open front at the entrance. */
export async function makeLab(row, c) {
  const materials = [], textures = [], M = {};
  const col = (k, v) => { M[k] = materials.push({ name: k, color: rgb(v) }) - 1; };
  const tex = async (t) => textures.push(await t) - 1;
  const tm = (k, ti, tint = [255, 255, 255]) => { M[k] = materials.push({ name: k, texture: ti, color: rgb(tint) }) - 1; };

  // textures (6 at most): plaster, concrete, glass, atlas, tiles, and brick (or roof tiles for the gable)
  const tPl = await tex(plasterTexture([252, 250, 246])), tCo = await tex(concreteTexture([240, 238, 234])), tGl = await tex(glassTexture());
  const tAt = await tex(drawing(atlasSvg(c), 512, 512)), tTi = await tex(tileTexture([250, 250, 248], { count: 4, grout: [205, 205, 200] }));
  tm('wall', tPl, c.wall); tm('accent', tPl, c.accent); tm('coping', tPl, P.ivory); tm('inner', tPl, c.inner); tm('dado', tPl, c.dado); tm('ceil', tPl, [252, 250, 244]);
  tm('roof', tCo, c.roof); tm('pave', tCo, [222, 214, 200]); tm('stepC', tCo, [236, 230, 218]);
  tm('glass', tGl); tm('atlas', tAt); tm('panel', tTi, c.panel); tm('louvre', tTi, [214, 226, 224]); tm('floor', tTi, c.floor);
  if (c.gable) { const tR = await tex(roofTexture(c.roof, { rows: 8 })); tm('tiles', tR); tm('plinth', tCo, c.plinth); }
  else { const tB = await tex(brickTexture(c.plinth, { rows: 12 })); tm('plinth', tB); }
  col('trim', P.ivory); col('lid', [250, 246, 222]); col('door', c.door); col('doorDark', c.door.map((v) => v * 0.78)); col('canopy', c.canopy);
  col('dark', P.charcoal); col('metal', P.steel); col('pipe', [196, 192, 186]); col('glow', [255, 238, 176]); col('red', [226, 112, 100]);
  col('leaf', [128, 182, 118]); col('leaf2', [104, 160, 104]); col('pot', P.clay); col('wood', [214, 172, 124]); col('yellow', [246, 206, 96]);
  col('white', P.white); col('acBody', [240, 240, 236]); col('tank', c.tank); col('binG', [110, 180, 140]); col('binB', [112, 154, 210]);
  col('awnA', c.awning); col('awnB', P.white); col('signBack', c.signBg.map((v) => v * 0.75)); col('pink', [240, 160, 176]); col('gas', [240, 204, 92]);
  col('screen', [70, 140, 190]); col('mat', c.mat ?? c.panel.map((v) => v * 0.8));

  const { bx0, bx1, bz0, bz1, H } = c, D2 = row.d / 2, ex = row.entrance.x, cx = (bx0 + bx1) / 2, BW = bx1 - bx0, BD = bz1 - bz0;
  const t = 0.18, xi0 = bx0 + t, xi1 = bx1 - t, zi0 = bz0 + t, FY = 0.13;
  // wall-attached boxes and decals: face '+z' '-z' '+x' '-x', plane = the wall, u along it, n off it
  const B = (face, m, plane, u, y, n, w, h, th) => { const s = face[0] === '+' ? 1 : -1; return face[1] === 'z' ? box(m, u, y, plane + s * n, w, h, th) : box(m, plane + s * n, y, u, th, h, w); };
  const Dc = (face, m, plane, u, y, n, w, h, rect) => {
    const s = face[0] === '+' ? 1 : -1, p = face[1] === 'z' ? decal(m, u, y, plane + s * n, w, h, face) : decal(m, plane + s * n, y, u, w, h, face);
    if (rect) { const [x0, y0, x1, y1] = rect.map((v) => v / 512); p.uvs = [x0, y1, x1, y1, x1, y0, x0, y0]; }
    return p;
  };
  const k = { M, B, Dc, R, box, cylinder, decal, transform, prism, bx0, bx1, bz0, bz1, H, D2, cx, xi0, xi1, zi0, FY, t, row, c, monitor, awning, plant, chair, labBench, shelf };

  // ---- floor slab with a tiled floor, a brick nosing at the open front
  box(M.pave, cx, 0.06, (bz0 + bz1) / 2, BW, 0.12, BD, { uv: 2 });
  box(M.floor, cx, 0.125, (zi0 + bz1) / 2, xi1 - xi0, 0.01, bz1 - zi0, { uv: 2 });
  B('+z', M.plinth, bz1, cx, 0.06, 0.012, BW, 0.12, 0.024);
  box(M.trim, cx, 0.125, bz1 - 0.03, BW, 0.012, 0.06);

  // ---- walls: back and two sides (no front), outside render, inside a lighter lining with a dado band
  const sideSegs = c.annex ? [[zi0, c.annex.z0], [c.annex.z1, bz1]] : [[zi0, bz1]];
  box(M.wall, cx, (0.12 + H) / 2, bz0 + t / 2, BW, H - 0.12, t, { uv: 2, res: 1.6 });
  box(M.wall, bx0 + t / 2, (0.12 + H) / 2, (zi0 + bz1) / 2, t, H - 0.12, bz1 - zi0, { uv: 2, res: 1.6 });
  for (const [a, b] of sideSegs) box(M.wall, bx1 - t / 2, (0.12 + H) / 2, (a + b) / 2, t, H - 0.12, b - a, { uv: 2, res: 1.6 });
  // inner linings
  B('+z', M.inner, zi0, cx, (FY + H) / 2, 0.004, xi1 - xi0, H - FY, 0.008);
  B('+x', M.inner, xi0, (zi0 + bz1) / 2, (FY + H) / 2, 0.004, bz1 - zi0, H - FY, 0.008);
  for (const [a, b] of sideSegs) B('-x', M.inner, xi1, (a + b) / 2, (FY + H) / 2, 0.004, b - a, H - FY, 0.008);
  const dh = 0.9;
  B('+z', M.dado, zi0, cx, FY + dh / 2, 0.01, xi1 - xi0, dh, 0.02);
  B('+x', M.dado, xi0, (zi0 + bz1) / 2, FY + dh / 2, 0.01, bz1 - zi0, dh, 0.02);
  for (const [a, b] of sideSegs) B('-x', M.dado, xi1, (a + b) / 2, FY + dh / 2, 0.01, b - a, dh, 0.02);
  // brick plinth outside, ivory cut edges on the open front, coping and an accent band on the wall tops
  const pl = 0.55;
  B('-z', M.plinth, bz0, cx, pl / 2, 0.02, BW + 0.04, pl, 0.04);
  B('-x', M.plinth, bx0, (bz0 + bz1) / 2, pl / 2, 0.02, BD, pl, 0.04);
  for (const [a, b] of [[bz0, c.annex ? c.annex.z0 : bz1], ...(c.annex ? [[c.annex.z1, bz1]] : [])]) B('+x', M.plinth, bx1, (a + b) / 2, pl / 2, 0.02, b - a, pl, 0.04);
  B('-z', M.trim, bz0, cx, pl + 0.02, 0.035, BW + 0.08, 0.04, 0.07);
  for (const x of [bx0 + t / 2, bx1 - t / 2]) { box(M.coping, x, H / 2 + 0.03, bz1 - 0.03, t + 0.05, H - 0.06, 0.08); box(M.plinth, x, 0.28, bz1 - 0.02, t + 0.07, 0.4, 0.08); }
  const cz0 = c.slab.z1 - 0.02, cl = bz1 - cz0;
  box(M.coping, bx0 + t / 2, H + 0.03, cz0 + cl / 2, t + 0.08, 0.06, cl + 0.02);
  if (c.annex) box(M.coping, bx1 - t / 2, H + 0.03, (c.annex.z1 + bz1) / 2, t + 0.08, 0.06, bz1 - c.annex.z1);
  else box(M.coping, bx1 - t / 2, H + 0.03, cz0 + cl / 2, t + 0.08, 0.06, cl + 0.02);
  B('-x', M.accent, bx0, (bz0 + bz1) / 2, H - 0.12, 0.012, BD, 0.18, 0.024);
  if (!c.annex) B('+x', M.accent, bx1, (bz0 + bz1) / 2, H - 0.12, 0.012, BD, 0.18, 0.024);
  if (!c.gable) B('-z', M.accent, bz0, cx, H - 0.12, 0.012, BW, 0.18, 0.024);

  // ---- roof over the back half: slab and monitor (or the gable in the script), ceiling with lights under it
  const sz0 = c.slab.z0, sz1 = c.slab.z1;
  if (!c.gable) {
    box(M.roof, (c.slab.x0 + c.slab.x1) / 2, H + 0.075, (sz0 + sz1) / 2, c.slab.x1 - c.slab.x0, 0.15, sz1 - sz0, { uv: 2 });
    box(M.trim, (c.slab.x0 + c.slab.x1) / 2, H + 0.165, sz1 - 0.02, c.slab.x1 - c.slab.x0, 0.03, 0.04);
    box(M.trim, (c.slab.x0 + c.slab.x1) / 2, H + 0.165, sz0 + 0.02, c.slab.x1 - c.slab.x0, 0.03, 0.04);
    const m = c.mon, mh = m.top - H - 0.15, my = H + 0.15 + mh / 2;
    box(M.panel, (m.x0 + m.x1) / 2, my, (m.z0 + m.z1) / 2, m.x1 - m.x0, mh, m.z1 - m.z0, { uv: 0.9 });
    const n = Math.max(3, Math.round((m.x1 - m.x0) / 0.62)), pw = (m.x1 - m.x0 - 0.2) / n;
    for (const f of ['+z', '-z']) for (let i = 0; i < n; i++) {
      const u = m.x0 + 0.1 + pw * (i + 0.5), pz = f === '+z' ? m.z1 : m.z0;
      Dc(f, M.glass, pz, u, my - 0.01, 0.006, pw - 0.08, mh - 0.16);
    }
    for (const f of ['+x', '-x']) for (let q = 0; q < 3; q++) B(f, M.louvre, f === '+x' ? m.x1 : m.x0, (m.z0 + m.z1) / 2, my - mh * 0.28 + q * mh * 0.26, 0.02, (m.z1 - m.z0) * 0.6, 0.05, 0.04);
    const l = c.lid; box(M.lid, (l.x0 + l.x1) / 2, c.top - 0.06, (l.z0 + l.z1) / 2, l.x1 - l.x0, 0.12, l.z1 - l.z0);
    box(M.trim, (l.x0 + l.x1) / 2, c.top - 0.135, (l.z0 + l.z1) / 2, l.x1 - l.x0 - 0.06, 0.03, l.z1 - l.z0 - 0.06);
  }
  box(M.ceil, cx, H - 0.01, (zi0 + sz1) / 2, xi1 - xi0, 0.02, sz1 - zi0);
  box(M.trim, cx, H - 0.09, sz1 - 0.06, xi1 - xi0, 0.18, 0.12); // the beam along the roof edge
  for (const lx of c.lights ?? [cx - BW * 0.25, cx + BW * 0.25]) { box(M.metal, lx, H - 0.035, (zi0 + sz1) / 2, 1.0, 0.03, 0.3); box(M.glow, lx, H - 0.052, (zi0 + sz1) / 2, 0.92, 0.006, 0.22); }

  // rooftop water tank on a steel stand (a Korean classic), a vent and a condenser, all on the back roof slab
  const dTop = H + 0.15;
  if (c.tank3) {
    const [tx, tz] = c.tank3, tr = 0.3, th = Math.min(0.5, c.top - dTop - 0.26);
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) box(M.metal, tx + a * 0.22, dTop + 0.09, tz + b * 0.22, 0.04, 0.18, 0.04);
    box(M.metal, tx, dTop + 0.19, tz, 0.54, 0.03, 0.54);
    cylinder(M.tank, tx, dTop + 0.2 + th / 2, tz, tr, th, { seg: 12, bevel: 0.04, res: 5 });
    cylinder(M.tank, tx, dTop + 0.2 + th + 0.015, tz, 0.11, 0.05, { seg: 10, res: 5 });
    box(M.pipe, tx + 0.28, dTop + 0.1, tz, 0.04, 0.2, 0.04); box(M.pipe, tx + 0.28, dTop + 0.02, tz + 0.3, 0.04, 0.04, 0.6);
  }
  if (c.vent) { const [vx, vz] = c.vent; cylinder(M.metal, vx, dTop + 0.15, vz, 0.07, 0.3, { seg: 8, res: 5 }); cylinder(M.metal, vx, dTop + 0.33, vz, 0.14, 0.08, { seg: 10, bevel: 0.03, res: 5 }); }
  if (c.condenser) { const [ux, uz] = c.condenser; box(M.acBody, ux, dTop + 0.2, uz, 0.7, 0.36, 0.42); cylinder(M.dark, ux, dTop + 0.385, uz, 0.15, 0.015, { seg: 12, res: 5 }); box(M.metal, ux, dTop + 0.01, uz, 0.8, 0.02, 0.5); }

  // ---- the signboard on the roof edge, facing the street over the open front
  {
    const sh = c.signH ?? 0.62, sW = sh * 4, sy = (c.gable ? H - 0.02 : H + 0.08) - sh / 2 + 0.06, sx = c.signX ?? cx + 0.55, sz = sz1 + 0.05;
    box(M.signBack, sx, sy, sz, sW + 0.12, sh + 0.12, 0.07);
    decal(M.atlas, sx, sy, sz + 0.037, sW, sh, '+z').uvs = [0, 128 / 512, 1, 128 / 512, 1, 0, 0, 0];
    for (const s of [-1, 1]) { box(M.dark, sx + s * sW * 0.3, sy + sh / 2 + 0.1, sz + 0.1, 0.03, 0.03, 0.22); box(M.glow, sx + s * sW * 0.3, sy + sh / 2 + 0.07, sz + 0.22, 0.12, 0.04, 0.07); }
  }

  // ---- the door frame in the open front at the entrance: pier to the left wall, posts, panel, leaf, canopy
  const y0 = FY, dw = 0.95, dhh = 1.88, fz = bz1 - 0.06, top = Math.min(H - 0.08, y0 + dhh + 0.55), xl = ex - dw / 2 - 0.06, xr = ex + dw / 2 + 0.14;
  box(M.wall, (bx0 + xl) / 2, top / 2, fz, xl - bx0, top, 0.14, { uv: 2 });
  box(M.plinth, (bx0 + xl) / 2, 0.28, fz + 0.01, xl - bx0 + 0.02, 0.4, 0.16);
  box(M.wall, xr - 0.04, top / 2, fz, 0.08, top, 0.14);
  box(M.wall, (xl + xr) / 2, (y0 + dhh + 0.08 + top) / 2, fz, xr - xl, top - y0 - dhh - 0.08, 0.14);
  box(M.coping, (bx0 + xr) / 2, top + 0.03, fz, xr - bx0 + 0.04, 0.06, 0.2);
  B('-z', M.inner, fz - 0.07, (bx0 + t + xl) / 2, top / 2, 0.004, xl - bx0 - t, top - 0.02, 0.008);
  box(M.trim, ex, y0 + dhh / 2 + 0.035, fz, dw + 0.14, dhh + 0.07, 0.17);
  box(M.door, ex, y0 + dhh / 2, fz, dw, dhh, 0.19);
  Dc('+z', M.glass, fz, ex, y0 + dhh * 0.62, 0.097, dw - 0.3, dhh * 0.5);
  Dc('+z', M.atlas, fz, ex, y0 + dhh * 0.3, 0.098, 0.36, 0.18, R.staff);
  B('+z', M.metal, fz, ex, y0 + 0.12, 0.097, dw - 0.08, 0.18, 0.006);
  B('+z', M.metal, fz, ex, y0 + dhh * 0.46, 0.14, dw - 0.24, 0.035, 0.035);
  for (const s of [-1, 1]) B('+z', M.metal, fz, ex + s * (dw / 2 - 0.15), y0 + dhh * 0.46, 0.115, 0.03, 0.03, 0.05);
  Dc('-z', M.glass, fz, ex, y0 + dhh * 0.62, 0.097, dw - 0.3, dhh * 0.5);
  const cy = y0 + dhh + 0.16, cd = Math.min(0.6, D2 - fz - 0.02);
  awning(k, '+z', fz + 0.07, ex, dw + 0.4, cy + 0.04, cd - 0.04);
  box(M.glow, ex, cy - 0.06, fz + 0.12, 0.26, 0.05, 0.06);
  const ly = (cy + 0.05 + top) / 2; Dc('+z', M.atlas, fz, ex, ly, 0.074, 0.44, Math.min(0.22, top - cy - 0.1), R.lamp);
  // plates on the pier: number plate, visit notice; the door light and card reader on the right post
  const px = (bx0 + xl) / 2;
  Dc('+z', M.atlas, fz, px, 1.62, 0.072, Math.min(0.36, xl - bx0 - 0.06), Math.min(0.18, (xl - bx0 - 0.06) / 2), R.plate);
  Dc('+z', M.atlas, fz, px, 1.2, 0.072, Math.min(0.34, xl - bx0 - 0.06), Math.min(0.17, (xl - bx0 - 0.06) / 2), R.notice);
  B('+z', M.dark, fz + 0.07, xr - 0.04, 1.72, 0.03, 0.07, 0.16, 0.06); B('+z', M.glow, fz + 0.07, xr - 0.04, 1.72, 0.08, 0.1, 0.13, 0.08); B('+z', M.dark, fz + 0.07, xr - 0.04, 1.8, 0.08, 0.13, 0.03, 0.11);
  B('+z', M.dark, fz + 0.07, xr - 0.04, 1.08, 0.025, 0.07, 0.13, 0.04); B('+z', M.leaf, fz + 0.07, xr - 0.04, 1.11, 0.046, 0.035, 0.02, 0.005);
  // paving and steps
  box(M.pave, ex, 0.03, (bz1 + D2) / 2, 1.5, 0.06, D2 - bz1);
  box(M.stepC, ex, 0.09, bz1 + 0.13, 1.15, 0.06, 0.26);

  // ---- inside, common: fire extinguisher by the door, wall chart and clock, a CCTV dome, a bin
  cylinder(M.red, xi0 + 0.08, 0.55, bz1 - 0.5, 0.07, 0.42, { seg: 8, res: 5 });
  B('+x', M.white, xi0, bz1 - 0.5, 0.95, 0.02, 0.24, 0.12, 0.01);
  const ch = c.chart ?? { face: '+x', u: (0.96 + bz1) / 2 - 0.05, y: 1.75, w: 0.95 };
  { const pl2 = ch.face === '+x' ? xi0 : ch.face === '-x' ? xi1 : zi0, hgt = ch.w / 1.5;
    B(ch.face, M.trim, pl2, ch.u, ch.y, 0.01, ch.w + 0.06, hgt + 0.06, 0.02); Dc(ch.face, M.atlas, pl2, ch.u, ch.y, 0.022, ch.w, hgt, R.scene); }
  if (c.clock !== false) {
    const [u, y] = c.clock ?? [(c.backWins[0] + c.backWins[1]) / 2, 2.2];
    cylinder(M.white, u, y, zi0 + 0.02, 0.15, 0.03, { axis: 'z', seg: 12, res: 5 }); box(M.dark, u, y, zi0 + 0.004, 0.34, 0.34, 0.01);
    box(M.dark, u, y + 0.04, zi0 + 0.037, 0.015, 0.09, 0.004); box(M.dark, u + 0.03, y, zi0 + 0.037, 0.07, 0.015, 0.004);
  }
  box(M.white, xi1 - 0.12, H - 0.25, sz1 - 0.18, 0.1, 0.08, 0.1); box(M.dark, xi1 - 0.14, H - 0.31, sz1 - 0.16, 0.08, 0.05, 0.08);

  // ---- the street strip in front of the opening: plant by the door, bench, bicycle, bins
  const sz = bz1 + 0.25;
  plant(k, xr + 0.25, sz, 0.85);
  box(M.pink, xr + 0.31, 0.72, sz + 0.12, 0.07, 0.07, 0.07); box(M.yellow, xr + 0.17, 0.66, sz + 0.13, 0.06, 0.06, 0.06);
  const bxC = c.benchX ?? xr + 1.15;
  for (let i = 0; i < 3; i++) box(M.wood, bxC, 0.42, sz - 0.1 + i * 0.1, 1.2, 0.035, 0.08);
  for (const s of [-1, 1]) box(M.dark, bxC + s * 0.5, 0.2, sz, 0.05, 0.4, 0.3);
  const bk = c.bikeX ?? bxC + 1.45, bkz = sz + 0.05;
  for (const s of [-1, 1]) { cylinder(M.dark, bk + s * 0.5, 0.33, bkz, 0.32, 0.04, { axis: 'z', seg: 12, res: 5 }); }
  const fr = (x, y, len, rz) => { const p = box(M.red, x, y, bkz, len, 0.04, 0.04); transform(p, { rotZ: rz, about: [x, y, bkz] }); };
  fr(bk, 0.6, 0.72, 0); fr(bk - 0.22, 0.46, 0.62, 52); fr(bk + 0.3, 0.46, 0.55, -60); fr(bk - 0.08, 0.72, 0.28, 72);
  box(M.dark, bk - 0.12, 0.84, bkz, 0.24, 0.05, 0.1); box(M.dark, bk + 0.44, 0.88, bkz, 0.05, 0.05, 0.36); box(M.white, bk + 0.55, 0.72, bkz, 0.2, 0.14, 0.22);
  const binX = bx1 - 0.42;
  [[M.binG, R.recycle, -0.2], [M.binB, R.trash, 0.2]].forEach(([m, rc, o]) => {
    box(m, binX + o, 0.32, sz, 0.36, 0.64, 0.38); box(m, binX + o, 0.66, sz, 0.39, 0.05, 0.41);
    decal(M.atlas, binX + o, 0.42, sz + 0.191, 0.3, 0.15, '+z').uvs = [rc[0] / 512, rc[3] / 512, rc[2] / 512, rc[3] / 512, rc[2] / 512, rc[1] / 512, rc[0] / 512, rc[1] / 512];
  });

  // drainpipes: the back corners and the front ends of the side walls
  for (const [x, z] of [[bx0 - 0.04, bz1 - 0.3], [bx1 + 0.04, bz1 - 0.3], [bx0 + 0.12, bz0 - 0.05], [bx1 - 0.12, bz0 - 0.05]]) {
    if (c.annex && x > cx && z > 0) continue;
    cylinder(M.pipe, x, H / 2, z, 0.035, H, { seg: 6, caps: false, res: 9 });
    box(M.pipe, x, H - 0.05, z, 0.08, 0.1, 0.1); box(M.pipe, x, 0.08, z, 0.08, 0.06, 0.1);
  }

  // ---- back (-z): three windows (outside: grilles or a flower box; inside: frame, sill), AC unit, poster board
  c.backWins.forEach((u, i) => {
    const [ya, yb] = c.backY, y = (ya + yb) / 2, h = yb - ya, w = 0.8;
    B('-z', M.trim, bz0, u, y, 0.03, w + 0.1, h + 0.1, 0.06); Dc('-z', M.glass, bz0, u, y, 0.062, w, h);
    B('-z', M.trim, bz0, u, y, 0.07, 0.035, h, 0.02);
    B('-z', M.trim, bz0, u, ya - 0.06, 0.08, w + 0.2, 0.045, 0.16); B('-z', M.accent, bz0, u, yb + 0.08, 0.05, w + 0.16, 0.06, 0.1);
    if (i === 1) { B('-z', M.wood, bz0, u, ya - 0.16, 0.12, w, 0.13, 0.17); B('-z', M.leaf, bz0, u, ya - 0.07, 0.12, w - 0.04, 0.06, 0.14);
      [-0.3, -0.1, 0.1, 0.3].forEach((f, q) => B('-z', [M.pink, M.yellow, M.awnB, M.pink][q], bz0, u + f * w, ya - 0.02, 0.13, 0.07, 0.07, 0.07)); }
    else for (const f of [-0.33, 0, 0.33]) B('-z', M.metal, bz0, u + f * w, y, 0.11, 0.02, h + 0.04, 0.02);
    // inside face
    B('+z', M.trim, zi0, u, y, 0.02, w + 0.1, h + 0.1, 0.04); Dc('+z', M.glass, zi0, u, y, 0.042, w, h);
    B('+z', M.trim, zi0, u, ya - 0.05, 0.06, w + 0.18, 0.04, 0.12);
  });
  {
    const u = c.backAC ?? (c.backWins[0] + c.backWins[1]) / 2;
    B('-z', M.acBody, bz0, u, 0.95, 0.12, 0.62, 0.42, 0.2); B('-z', M.dark, bz0, u - 0.06, 0.95, 0.222, 0.36, 0.3, 0.004);
    for (const s of [-1, 1]) B('-z', M.dark, bz0, u + s * 0.22, 0.71, 0.11, 0.03, 0.05, 0.22);
    B('-z', M.pipe, bz0, u + 0.38, 1.3, 0.03, 0.04, 0.75, 0.04);
    const pu = (c.backWins[1] + c.backWins[2]) / 2;
    B('-z', M.wood, bz0, pu, 1.0, 0.02, 0.62, 0.34, 0.04); Dc('-z', M.atlas, bz0, pu, 1.0, 0.042, 0.56, 0.28, R.poster);
  }

  // ---- +x side: a window under a striped awning, the meter box and the yellow gas pipe
  if (!c.annex) {
    const zc = c.sideWinZ ?? (bz0 + bz1) / 2 - 0.4, y = Math.min(1.7, H - 1.0);
    B('+x', M.trim, bx1, zc, y, 0.03, 0.9, 0.8, 0.06); Dc('+x', M.glass, bx1, zc, y, 0.062, 0.8, 0.7);
    B('+x', M.trim, bx1, zc, y, 0.07, 0.035, 0.7, 0.02); B('+x', M.trim, bx1, zc, y - 0.46, 0.045, 1.0, 0.045, 0.08);
    B('-x', M.trim, xi1, zc, y, 0.02, 0.9, 0.8, 0.04); Dc('-x', M.glass, xi1, zc, y, 0.042, 0.8, 0.7); B('-x', M.trim, xi1, zc, y - 0.43, 0.05, 1.0, 0.04, 0.1);
    if (c.sideAwning) awning(k, '+x', bx1, zc, 1.1, y + 0.5, 0.42);
    if (!c.noSideUtil) {
      const mz = bz1 - 0.75;
      B('+x', M.metal, bx1, mz, 1.15, 0.04, 0.3, 0.34, 0.08); Dc('+x', M.atlas, bx1, mz, 1.15, 0.082, 0.26, 0.13, R.meter);
      B('+x', M.gas, bx1, mz - 0.3, 0.8, 0.04, 0.035, 1.6, 0.035);
      for (const yy of [0.4, 0.9, 1.4]) B('+x', M.dark, bx1, mz - 0.3, yy, 0.03, 0.07, 0.03, 0.03);
    }
  }

  // ---- the building's own equipment and side feature
  await c.extra?.(k);
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: 0.34 } };
}

/** A striped awning on a wall: strips tilted down, a valance, a steel bar. */
export function awning({ M, B, box, transform }, face, plane, u, w, y, d) {
  const ns = Math.max(4, Math.round(w / 0.26)), sw = w / ns, s = face[0] === '+' ? 1 : -1;
  for (let i = 0; i < ns; i++) {
    const uu = u - w / 2 + sw * (i + 0.5), m = i % 2 ? M.awnB : M.awnA;
    if (face[1] === 'z') {
      const p = box(m, uu, y, plane + s * d / 2, sw, 0.03, d); transform(p, { rotX: s * 20, about: [uu, y, plane] });
      box(m, uu, y - d * 0.342 - 0.06, plane + s * (d * 0.94 + 0.005), sw, 0.12, 0.015);
    } else {
      const p = box(m, plane + s * d / 2, y, uu, d, 0.03, sw); transform(p, { rotZ: -s * 20, about: [plane, y, uu] });
      box(m, plane + s * (d * 0.94 + 0.005), y - d * 0.342 - 0.06, uu, 0.015, 0.12, sw);
    }
  }
  B(face, M.metal, plane, u, y + 0.02, 0.03, w + 0.06, 0.05, 0.06);
}

/** The quiet booth corner (279, 282): a foam floor mat, a partition faced with acoustic wedges, a high desk with a big
 * monitor, keyboard and microphone, a stool, and the inner side of the booth hatch in the left wall. */
export function boothRoom(k, x1, deskX1) {
  const { M, B, box, cylinder, transform, xi0, FY } = k, mx = (xi0 + x1) / 2, mw = x1 - xi0;
  box(M.mat, mx, FY + 0.02, 0.03, mw, 0.04, 1.86, { uv: 0.5 });
  // partition at z -0.9 with wedge foam on its front
  box(M.white, mx, (FY + 1.98) / 2, -0.9, mw, 1.98 - FY, 0.12);
  box(M.trim, mx, 2.0, -0.9, mw + 0.02, 0.04, 0.16);
  box(M.panel, mx, 1.2, -0.835, mw - 0.08, 1.4, 0.01, { uv: 0.5 });
  const nc = Math.max(3, Math.floor((mw - 0.1) / 0.3));
  for (let r = 0; r < 2; r++) for (let i = 0; i < nc; i++) {
    const x = xi0 + 0.05 + (mw - 0.1) * (i + 0.5) / nc, y = 1.55 + r * 0.24, p = box((i + r) % 2 ? M.mat : M.panel, x, y, -0.83, 0.13, 0.13, 0.13);
    transform(p, { rotZ: 45, about: [x, y, -0.83] });
  }
  // the high desk (top at 1.12 as the original), monitor, keyboard, mic on a stand
  const dx0 = xi0 + 0.04, dx1 = deskX1, dc = (dx0 + dx1) / 2, dw = dx1 - dx0;
  for (const x of [dx0 + 0.05, dx1 - 0.05]) box(M.wood, x, (FY + 1.12) / 2, 0.03, 0.05, 1.12 - FY, 0.8);
  box(M.wood, dc, 1.15, 0.03, dw, 0.06, 1.0);
  box(M.trim, dc, 0.55, -0.3, dw - 0.1, 0.03, 0.3);
  k.monitor(k, dc, 1.18, -0.25, Math.min(1.0, dw - 0.15), 0.52);
  box(M.dark, dc, 1.19, 0.15, 0.48, 0.02, 0.16);
  box(M.white, dc + 0.36, 1.19, 0.18, 0.07, 0.02, 0.1);
  const mxp = dx1 - 0.16; box(M.dark, mxp, 1.19, 0.3, 0.14, 0.02, 0.14); box(M.metal, mxp, 1.35, 0.3, 0.02, 0.32, 0.02);
  cylinder(M.dark, mxp, 1.54, 0.3, 0.04, 0.1, { seg: 8, bevel: 0.02, res: 5 });
  // a high stool
  cylinder(M.door, dc, 0.86, 0.62, 0.17, 0.06, { seg: 10, res: 5 }); cylinder(M.metal, dc, 0.5, 0.62, 0.025, 0.7, { seg: 6, res: 5 });
  cylinder(M.metal, dc, 0.45, 0.62, 0.14, 0.02, { seg: 10, res: 5 }); box(M.dark, dc, FY + 0.01, 0.62, 0.4, 0.02, 0.05); box(M.dark, dc, FY + 0.01, 0.62, 0.05, 0.02, 0.4);
  // inner face of the booth hatch in the left wall: door with a porthole, warning lamp, cable
  B('+x', M.trim, xi0, 0.45, 1.0, 0.01, 0.76, 1.58, 0.02); B('+x', M.door, xi0, 0.45, 0.98, 0.025, 0.64, 1.46, 0.02);
  cylinder(M.trim, xi0 + 0.04, 1.35, 0.45, 0.13, 0.02, { axis: 'x', seg: 10, res: 5 }); cylinder(M.glass, xi0 + 0.052, 1.35, 0.45, 0.095, 0.01, { axis: 'x', seg: 10, res: 5 });
  B('+x', M.metal, xi0, 0.2, 0.95, 0.05, 0.04, 0.26, 0.04);
  B('+x', M.red, xi0, 0.45, 1.86, 0.04, 0.16, 0.08, 0.06);
}
