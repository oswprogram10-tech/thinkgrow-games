// Bundle bld001: four science-facility research halls (fac-mf-271..274). The originals are open dioramas: a floor
// slab, a back wall with three high windows, two full-depth side walls, a teal roof slab over the back strip only
// with a mint penthouse under a cream cap, a free-standing door frame with a small teal canopy at the front left,
// and the research machine standing in the open room. This keeps that cut-away and refines it: plaster walls with a
// lighter inside, wainscot, tiled floor, ceiling lights, an overhead crane, the machine in its place, lab furniture,
// and the street things (sign on the roof edge, door with plate/light/steps, bench, bicycle, bins, plants).
import { box, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, concreteTexture, glassTexture, tileTexture, drawing } from '../../style.mjs';

export { P };
export const css = (c) => `rgb(${c.map(Math.round).join(',')})`;
// (glTF colour factors are linear: sRGB palette values are converted so the colours show as drawn)
const lin = (v) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const rgb = (c) => [...c.map((v) => lin(Math.min(1, v / 255))), 1];
const tint = (c) => [...c.map((v) => Math.pow(Math.min(1, v / 244), 2.2)), 1];
export const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
const FONT = 'WenQuanYi Zen Hei';

// ---- atlas (512 x 512): regions in px [x, y, w, h]
export const A = {
  sign: [0, 0, 512, 112], win: [[0, 112, 128, 96], [128, 112, 128, 96], [256, 112, 128, 96], [384, 112, 128, 96]],
  plate: [0, 208, 128, 40], door: [128, 208, 96, 192], poster: [224, 208, 96, 128], label: [320, 208, 192, 64],
  warn: [320, 272, 64, 64], fan: [384, 272, 64, 64], louvre: [448, 272, 64, 64], screen: [0, 256, 128, 96],
  board: [320, 336, 192, 96], bins: [224, 336, 96, 48], hazard: [0, 352, 128, 48], staff: [0, 400, 128, 40],
  backdoor: [224, 384, 64, 112], panel: [288, 432, 224, 80],
  shelf: [0, 440, 128, 72], chart: [128, 400, 96, 112], clock: [288, 384, 32, 32],
};

function icon(kind, x, y, s, fg, ac) {
  if (kind === 'ring') return `<circle cx="${x}" cy="${y}" r="${s}" fill="none" stroke="${fg}" stroke-width="7"/><path d="M${x + s * 0.7} ${y - s * 0.7}L${x + s * 1.35} ${y - s * 1.2}" stroke="${ac}" stroke-width="6"/><circle cx="${x}" cy="${y}" r="${s * 0.25}" fill="${ac}"/>`;
  if (kind === 'linac') return `<rect x="${x - s * 1.2}" y="${y - 6}" width="${s * 2.4}" height="12" rx="6" fill="${fg}"/>${[-0.8, -0.3, 0.2, 0.7].map((k) => `<rect x="${x + s * k}" y="${y - 16}" width="9" height="32" rx="3" fill="${ac}"/>`).join('')}`;
  if (kind === 'neutron') return `<circle cx="${x}" cy="${y}" r="${s * 0.32}" fill="${ac}"/>${[0, 60, 120].map((r) => `<ellipse cx="${x}" cy="${y}" rx="${s}" ry="${s * 0.36}" transform="rotate(${r} ${x} ${y})" fill="none" stroke="${fg}" stroke-width="4"/>`).join('')}`;
  return `<path d="M${x - s} ${y + s * 0.8}V${y - s * 0.2}A${s} ${s} 0 0 1 ${x + s} ${y - s * 0.2}V${y + s * 0.8}H${x + s * 0.45}V${y - s * 0.2}A${s * 0.45} ${s * 0.45} 0 0 0 ${x - s * 0.45} ${y - s * 0.2}V${y + s * 0.8}Z" fill="${fg}"/><rect x="${x - s}" y="${y + s * 0.5}" width="${s * 0.55}" height="${s * 0.3}" fill="${ac}"/><rect x="${x + s * 0.45}" y="${y + s * 0.5}" width="${s * 0.55}" height="${s * 0.3}" fill="${ac}"/>`;
}

function atlasSvg(cfg) {
  const c = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
  const sb = css(cfg.signBg), sf = css(cfg.signFg || P.white), ac = css(cfg.signAccent || P.butter), wall = css(cfg.wall), acc = css(cfg.accent);
  const len = [...cfg.name].reduce((a, ch) => a + (ch === ' ' || ch === '·' ? 0.45 : 1), 0), fs = Math.min(48, 318 / len);
  const glassOver = `<path d="M4 4L46 4L4 52M84 4L124 4L124 22L70 92" fill="#fff" opacity=".2"/><rect x="0" y="0" width="12" height="96" fill="${c.ivory}" opacity=".85"/><rect x="116" y="0" width="12" height="96" fill="${c.ivory}" opacity=".85"/>`;
  const win = (i, body) => `<g transform="translate(${A.win[i][0]} ${A.win[i][1]})"><rect width="128" height="96" fill="${css(mix(cfg.wall, P.white, 0.55))}"/>${body}${glassOver}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
  <rect width="512" height="512" fill="${c.ivory}"/>
  <rect width="512" height="112" fill="${sb}"/>
  <rect x="6" y="6" width="500" height="100" rx="9" fill="none" stroke="${sf}" stroke-width="3" opacity=".7"/>
  <circle cx="64" cy="56" r="42" fill="${css(mix(cfg.signBg, P.white, 0.18))}"/>
  ${icon(cfg.icon, 64, 56, 26, sf, ac)}
  <text x="298" y="${50 + fs * 0.32}" font-family="${FONT}" font-size="${fs}" font-weight="bold" fill="${sf}" text-anchor="middle">${cfg.name}</text>
  <text x="300" y="96" font-family="${FONT}" font-size="15" fill="${ac}" letter-spacing="3" text-anchor="middle">${cfg.en}</text>
  ${win(0, `<rect x="12" y="20" width="104" height="5" fill="${c.sand}"/><circle cx="30" cy="40" r="9" fill="${c.mint}"/><rect x="26" y="20" width="8" height="14" fill="${c.mint}"/><circle cx="58" cy="42" r="7" fill="${c.blush}"/><rect x="74" y="28" width="10" height="20" rx="2" fill="${c.sky}"/><rect x="90" y="32" width="18" height="16" fill="${c.butter}"/><rect x="8" y="58" width="112" height="8" fill="${c.clay}"/><rect x="14" y="66" width="8" height="30" fill="${c.navy}"/><rect x="104" y="66" width="8" height="30" fill="${c.navy}"/><rect x="44" y="46" width="22" height="12" fill="${c.steel}"/>`)}
  ${win(1, `${[0, 1, 2].map((r) => `<rect x="14" y="${16 + r * 26}" width="56" height="4" fill="${c.clay}"/>${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="${16 + k * 9}" y="${2 + r * 26 + (k % 2) * 3}" width="7" height="${14 - (k % 2) * 3}" fill="${[c.sky, c.blush, c.butter, c.sage, c.lilac, c.peach][(k + r) % 6]}"/>`).join('')}`).join('')}<rect x="80" y="56" width="20" height="20" fill="${c.clay}"/><circle cx="90" cy="48" r="14" fill="${c.sage}"/><circle cx="98" cy="40" r="8" fill="${css(mix(P.sage, P.teal, 0.4))}"/>`)}
  ${win(2, `<rect x="14" y="22" width="44" height="30" rx="3" fill="${c.charcoal}"/><path d="M18 42L26 34L32 40L40 28L48 36L54 30" stroke="${c.mint}" stroke-width="2.5" fill="none"/><rect x="64" y="22" width="44" height="30" rx="3" fill="${c.charcoal}"/><circle cx="86" cy="37" r="10" fill="none" stroke="${c.butter}" stroke-width="3"/><rect x="8" y="62" width="112" height="7" fill="${c.oak || c.sand}"/><rect x="30" y="52" width="6" height="10" fill="${c.steel}"/><rect x="82" y="52" width="6" height="10" fill="${c.steel}"/><circle cx="64" cy="82" r="10" fill="${acc}"/>`)}
  ${win(3, `<rect x="14" y="14" width="78" height="50" fill="${c.white}" stroke="${c.steel}" stroke-width="3"/><text x="52" y="36" font-family="${FONT}" font-size="13" fill="${c.navy}" text-anchor="middle">E = mc²</text><circle cx="52" cy="50" r="9" fill="none" stroke="${c.clay}" stroke-width="2"/><circle cx="106" cy="44" r="9" fill="${c.peach}"/><rect x="96" y="54" width="20" height="34" rx="6" fill="${acc}"/>`)}
  <g transform="translate(0 208)"><rect width="128" height="40" rx="6" fill="${c.navy}"/><rect x="3" y="3" width="122" height="34" rx="5" fill="none" stroke="${c.white}" stroke-width="2"/><text x="64" y="27" font-family="${FONT}" font-size="19" fill="${c.white}" text-anchor="middle">${cfg.plate}</text></g>
  <g transform="translate(128 208)"><rect width="96" height="192" fill="${css(cfg.doorFrame || P.teal)}"/><rect x="8" y="8" width="38" height="178" fill="${c.sky}"/><rect x="50" y="8" width="38" height="178" fill="${c.sky}"/><rect x="8" y="120" width="80" height="66" fill="${css(mix(P.sky, P.sand, 0.5))}"/><rect x="14" y="60" width="26" height="50" fill="${c.butter}" opacity=".7"/><path d="M10 10L40 10L10 60M54 10L86 10L86 30L54 70" fill="#fff" opacity=".28"/><rect x="12" y="96" width="30" height="6" rx="3" fill="${c.steel}"/><rect x="54" y="96" width="30" height="6" rx="3" fill="${c.steel}"/><rect x="18" y="70" width="20" height="12" rx="2" fill="${c.white}"/><text x="28" y="80" font-family="${FONT}" font-size="8" fill="${c.navy}" text-anchor="middle">당기세요</text><rect x="58" y="70" width="20" height="12" rx="2" fill="${c.white}"/><text x="68" y="80" font-family="${FONT}" font-size="8" fill="${c.navy}" text-anchor="middle">미세요</text><rect x="46" y="8" width="4" height="178" fill="${css(cfg.doorFrame || P.teal)}"/></g>
  <g transform="translate(224 208)"><rect width="96" height="128" fill="${css(cfg.posterBg || P.lilac)}"/><circle cx="48" cy="52" r="26" fill="${c.ivory}"/>${icon(cfg.icon, 48, 52, 17, c.navy, acc)}<text x="48" y="100" font-family="${FONT}" font-size="13" fill="${c.white}" text-anchor="middle">과학 탐구</text><text x="48" y="118" font-family="${FONT}" font-size="10" fill="${c.white}" text-anchor="middle">주말 체험교실</text></g>
  <g transform="translate(320 208)"><rect width="192" height="64" fill="${c.ivory}"/><rect x="4" y="4" width="184" height="56" rx="6" fill="none" stroke="${acc}" stroke-width="4"/><text x="96" y="30" font-family="${FONT}" font-size="20" fill="${c.navy}" text-anchor="middle">${cfg.label}</text><text x="96" y="51" font-family="${FONT}" font-size="13" fill="${c.charcoal}" text-anchor="middle">관람 10:00 – 17:00</text></g>
  <g transform="translate(320 272)"><rect width="64" height="64" fill="${c.butter}"/><path d="M32 8L58 54H6Z" fill="${css([238, 196, 70])}" stroke="${c.charcoal}" stroke-width="4"/><rect x="29" y="24" width="6" height="16" fill="${c.charcoal}"/><circle cx="32" cy="47" r="3.5" fill="${c.charcoal}"/></g>
  <g transform="translate(384 272)"><rect width="64" height="64" fill="${c.white}"/><circle cx="32" cy="32" r="27" fill="${c.steel}"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<circle cx="32" cy="32" r="${6 + k * 3}" fill="none" stroke="${c.charcoal}" stroke-width="1.2"/>`).join('')}<circle cx="32" cy="32" r="5" fill="${c.charcoal}"/></g>
  <g transform="translate(448 272)"><rect width="64" height="64" fill="${css(cfg.pent)}"/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<rect x="4" y="${5 + k * 8.5}" width="56" height="4" fill="${css(mix(cfg.pent, P.charcoal, 0.35))}"/>`).join('')}</g>
  <g transform="translate(0 256)"><rect width="128" height="96" rx="6" fill="${c.charcoal}"/><rect x="6" y="6" width="116" height="84" fill="${css([62, 92, 112])}"/><path d="M10 60Q26 20 42 60T74 60T106 60" stroke="${c.mint}" stroke-width="3" fill="none"/><text x="64" y="26" font-family="${FONT}" font-size="12" fill="${c.butter}" text-anchor="middle">빔 상태: 정상</text><rect x="12" y="72" width="60" height="8" fill="${c.peach}"/><rect x="12" y="72" width="40" height="8" fill="${c.butter}"/></g>
  <g transform="translate(320 336)"><rect width="192" height="96" fill="${c.walnut || css([150, 108, 78])}"/><rect x="8" y="8" width="176" height="80" fill="${css([70, 98, 86])}"/><text x="96" y="34" font-family="${FONT}" font-size="20" fill="${c.white}" text-anchor="middle">오늘의 견학</text><text x="96" y="58" font-family="${FONT}" font-size="15" fill="${c.butter}" text-anchor="middle">10:00 · 14:00 · 16:00</text><text x="96" y="78" font-family="${FONT}" font-size="12" fill="${c.mint}" text-anchor="middle">어린이 환영!</text></g>
  <g transform="translate(224 336)"><rect width="48" height="48" fill="${c.sky}"/><rect x="48" width="48" height="48" fill="${c.sage}"/><text x="24" y="30" font-family="${FONT}" font-size="11" fill="${c.white}" text-anchor="middle">일반</text><text x="72" y="30" font-family="${FONT}" font-size="11" fill="${c.white}" text-anchor="middle">재활용</text></g>
  <g transform="translate(0 352)"><rect width="128" height="48" fill="${css([240, 204, 86])}"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => `<path d="M${k * 16 - 16} 48L${k * 16 + 8} 0H${k * 16 + 16}L${k * 16 - 8} 48Z" fill="${c.charcoal}"/>`).join('')}</g>
  <g transform="translate(0 400)"><rect width="128" height="40" fill="${c.white}"/><rect x="2" y="2" width="124" height="36" fill="none" stroke="${css([214, 96, 86])}" stroke-width="3"/><text x="64" y="26" font-family="${FONT}" font-size="14" fill="${css([200, 80, 72])}" text-anchor="middle">관계자 외 출입금지</text></g>
  <g transform="translate(224 384)"><rect width="64" height="112" fill="${css(mix(cfg.band, P.charcoal, 0.15))}"/><rect x="6" y="6" width="52" height="100" fill="${css(cfg.band)}"/><rect x="12" y="14" width="40" height="30" fill="${c.sky}"/><rect x="44" y="60" width="8" height="4" fill="${c.steel}"/><rect x="12" y="76" width="40" height="22" fill="none" stroke="${css(mix(cfg.band, P.charcoal, 0.25))}" stroke-width="2"/></g>
  <g transform="translate(288 432)"><rect width="224" height="80" fill="${c.ivory}"/><rect x="6" y="6" width="212" height="68" rx="6" fill="${acc}"/><text x="112" y="36" font-family="${FONT}" font-size="22" fill="${c.white}" text-anchor="middle">${cfg.panel || cfg.label}</text><text x="112" y="60" font-family="${FONT}" font-size="12" fill="${c.white}" text-anchor="middle">${cfg.panelSub || '과학마을 연구단지'}</text></g>
<g transform="translate(0 440)"><rect width="128" height="72" fill="${c.white}"/>${[0, 1, 2].map((r) => `<rect x="0" y="${22 + r * 24}" width="128" height="3" fill="${c.steel}"/>`).join('')}${[0, 1, 2].map((r) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((k) => (k + r) % 4 === 3 ? `<circle cx="${8 + k * 12.4}" cy="${14 + r * 24}" r="5" fill="${[c.mint, c.butter, c.blush][r]}" stroke="${c.steel}" stroke-width="1"/>` : `<rect x="${3 + k * 12.4}" y="${3 + r * 24 + (k % 3)}" width="10" height="${19 - (k % 3)}" fill="${[c.sky, c.clay, c.sage, c.lilac, c.navy, c.peach][(k * 2 + r) % 6]}"/>`).join('')).join('')}<rect x="0" y="0" width="3" height="72" fill="${c.steel}"/><rect x="125" y="0" width="3" height="72" fill="${c.steel}"/></g>
  <g transform="translate(128 400)"><rect width="96" height="112" fill="${c.white}"/><rect x="0" y="0" width="96" height="24" fill="${css([214, 96, 86])}"/><text x="48" y="17" font-family="${FONT}" font-size="12" fill="${c.white}" text-anchor="middle">실험실 안전 수칙</text>${['보안경 착용', '뛰지 않기', '손 씻기', '정리 정돈'].map((l, k) => `<circle cx="12" cy="${40 + k * 19}" r="5" fill="${[c.sky, c.butter, c.mint, c.blush][k]}"/><text x="22" y="${45 + k * 19}" font-family="${FONT}" font-size="11" fill="${c.charcoal}">${l}</text>`).join('')}</g>
  <g transform="translate(288 384)"><circle cx="16" cy="16" r="15" fill="${c.white}" stroke="${c.navy}" stroke-width="2"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((k) => `<rect x="15.3" y="3" width="1.4" height="3" fill="${c.charcoal}" transform="rotate(${k * 30} 16 16)"/>`).join('')}<path d="M16 16L16 7M16 16L22 19" stroke="${c.charcoal}" stroke-width="2" stroke-linecap="round"/></g>
</svg>`;
}

/**
 * A research hall as an open diorama, like the original: floor slab, back wall and two full-depth side walls, the
 * roof slab over the back strip only (with the penthouse), and no front wall, so the room and its machine are seen
 * from the street. cfg: colours, texts, wall positions (xL, xR), side-wall openings, and cfg.exhibit(ctx) /
 * cfg.life(ctx) for the machine and the lab's furniture. Returns {materials, textures}.
 */
export async function buildLab(row, cfg) {
  const { w: W, d: D, h: H } = row, E = row.entrance || { x: 0, z: D / 2 };
  const materials = [], textures = [], cache = {};
  const addTex = async (t) => textures.push(await t) - 1;
  const tPl = await addTex(plasterTexture(P.white, { size: 256 }));
  const tCo = await addTex(concreteTexture(P.white, { size: 128, joint: 0.5 }));
  const tGl = await addTex(glassTexture({ size: 128 }));
  const tTi = await addTex(tileTexture(P.white, { count: 4, size: 128 }));
  const tAt = await addTex(drawing(atlasSvg(cfg), 512, 512));
  const mat = (key, o) => (cache[key] ??= materials.push({ name: key, ...o }) - 1);
  const col = (c) => mat('c' + c.map(Math.round).join('-'), { color: rgb(c) });
  const pl = (c) => mat('plaster ' + c.map(Math.round).join('-'), { texture: tPl, color: tint(c) });
  const co = (c) => mat('concrete ' + c.map(Math.round).join('-'), { texture: tCo, color: tint(c) });
  const ti = (c) => mat('tile ' + c.map(Math.round).join('-'), { texture: tTi, color: tint(c) });
  const GL = mat('glass', { texture: tGl }), AT = mat('atlas', { texture: tAt });

  const patch = (x, y, z, w, h, face, r) => {
    const p = decal(AT, x, y, z, w, h, face), [u, v, a, b] = r.map((n) => n / 512);
    p.uvs = [u, v + b, u + a, v + b, u + a, v, u, v]; return p;
  };

  // ---- frame numbers (the original's): wall outer faces, back wall, floor front edge, roof front edge
  const g = 0.04, fl = 0.12, t = 0.18;
  const xL = cfg.xL ?? -W / 2 + 0.09, xR = cfg.xR ?? W / 2 - 0.09, xi0 = xL + t, xi1 = xR - t;
  const zb = -D / 2 + 0.23, zi = zb + t, zf = D / 2 - 0.52, zr = cfg.zr ?? -0.24, Ht = H - 0.72, Hs = Ht + 0.15;
  const ex = E.x, dw = 1.0, dh = 1.72;
  const plane = { '-z': zb, '+x': xR, '-x': xL, '+z': zf };
  const WALL = pl(cfg.wall), INNER = pl(cfg.inner || mix(cfg.wall, P.white, 0.62)), WAIN = pl(cfg.wain || mix(cfg.accent, P.white, 0.4));
  const TRIM = col(cfg.trim || P.ivory), BAND = col(cfg.band), BASE = co(cfg.base || mix(P.warmGrey, P.sand, 0.4)), ACC = col(cfg.accent);
  const STEEL = col(P.steel), DARK = col(P.charcoal);
  const fbox = (m, face, u, y, o, w, h, dd, opt) => {
    const s = plane[face];
    if (face === '+z') return box(m, u, y, s + o, w, h, dd, opt);
    if (face === '-z') return box(m, u, y, s - o, w, h, dd, opt);
    if (face === '+x') return box(m, s + o, y, u, dd, h, w, opt);
    return box(m, s - o, y, u, dd, h, w, opt);
  };
  const fpatch = (face, u, y, o, w, h, r) => {
    const s = plane[face];
    if (face === '+z') return patch(u, y, s + o, w, h, face, r);
    if (face === '-z') return patch(u, y, s - o, w, h, face, r);
    if (face === '+x') return patch(s + o, y, u, w, h, face, r);
    return patch(s - o, y, u, w, h, face, r);
  };
  const fdecal = (m, face, u, y, o, w, h) => {
    const s = plane[face];
    if (face === '+z') return decal(m, u, y, s + o, w, h, face);
    if (face === '-z') return decal(m, u, y, s - o, w, h, face);
    if (face === '+x') return decal(m, s + o, y, u, w, h, face);
    return decal(m, s - o, y, u, w, h, face);
  };
  // the same face seen from inside: (inner plane, facing into the room)
  const inside = { '-z': [zi, '+z'], '-x': [xi0, '+x'], '+x': [xi1, '-x'] };
  const ibox = (m, face, u, y, o, w, h, dd) => {
    const [s] = inside[face];
    if (face === '-z') return box(m, u, y, s + o, w, h, dd);
    if (face === '-x') return box(m, s + o, y, u, dd, h, w);
    return box(m, s - o, y, u, dd, h, w);
  };
  const ipatch = (face, u, y, o, w, h, r, m) => {
    const [s, f] = inside[face];
    const at = face === '-z' ? [u, y, s + o] : face === '-x' ? [s + o, y, u] : [s - o, y, u];
    return r ? patch(...at, w, h, f, r) : decal(m, ...at, w, h, f);
  };

  // striped awning over a window: stripes slope out and down from the wall
  const awning = (face, u, ytop, w, depth = 0.38, drop = 0.24, cols = cfg.awning) => {
    const n = Math.max(3, Math.round(w / 0.17)), sw = w / n, L = Math.hypot(depth, drop), ang = (Math.atan2(drop, depth) * 180) / Math.PI;
    for (let i = 0; i < n; i++) {
      const m = col(cols[i % 2]), off = -w / 2 + sw * (i + 0.5);
      if (face === '+z' || face === '-z') {
        const sg = face === '+z' ? 1 : -1, p = box(m, 0, 0, 0, sw, 0.03, L);
        transform(p, { rotX: sg * ang }); transform(p, { move: [u + off, ytop - drop / 2, plane[face] + sg * depth / 2] });
      } else {
        const sg = face === '+x' ? 1 : -1, p = box(m, 0, 0, 0, L, 0.03, sw);
        transform(p, { rotZ: -sg * ang }); transform(p, { move: [plane[face] + sg * depth / 2, ytop - drop / 2, u + off] });
      }
    }
    fbox(col(cols[0]), face, u, ytop - drop - 0.06, depth, w, 0.12, 0.025);
  };

  // framed window, outside and inside: things behind the glass outside, glass and a sill inside
  let winI = cfg.winStart || 0;
  const window = (face, u, y, w, h, o = {}) => {
    if (o.inside !== false) fpatch(face, u, y, 0.046, w, h, A.win[winI++ % 4]); else fdecal(GL, face, u, y, 0.046, w, h);
    const F = o.frame ? col(o.frame) : TRIM;
    fbox(F, face, u, y, 0.02, w + 0.14, h + 0.14, 0.04);
    if (o.cross !== false) fbox(F, face, u, y + h * 0.22, 0.055, w, 0.035, 0.02);
    if (o.head) fbox(F, face, u, y + h / 2 + 0.1, 0.05, w + 0.26, 0.06, 0.1);
    fbox(TRIM, face, u, y - h / 2 - 0.07, 0.045, w + 0.26, 0.06, 0.08);
    if (o.flowers) {
      fbox(col(o.box || P.clay), face, u, y - h / 2 - 0.17, 0.1, w * 0.85, 0.16, 0.17);
      for (let k = 0; k < 3; k++) fbox(col(k % 2 ? mix(P.sage, P.teal, 0.25) : P.sage), face, u - w * 0.3 + k * w * 0.3, y - h / 2 - 0.04, 0.1, w * 0.26, 0.12, 0.14);
      for (let k = 0; k < 2; k++) fbox(col(o.bloom || cfg.bloom || P.blush), face, u - w * 0.15 + k * w * 0.3, y - h / 2 + 0.03, 0.12, 0.09, 0.07, 0.08);
    }
    if (o.awning) awning(face, u, y + h / 2 + 0.3, w + 0.2);
    if (o.grille) for (let k = -1; k <= 1; k++) fbox(col(P.charcoal), face, u + (k * w) / 3.2, y, 0.075, 0.025, h * 0.9, 0.025);
    // inside: frame, glass, sill
    ibox(F, face, u, y, 0.03, w + 0.14, h + 0.14, 0.03);
    ipatch(face, u, y, 0.047, w, h, null, GL);
    ibox(TRIM, face, u, y - h / 2 - 0.05, 0.06, w + 0.2, 0.04, 0.1);
  };

  // ---- ground pad (the footprint), the floor slab and its finish
  box(co(cfg.pad || mix(P.warmGrey, P.white, 0.45)), 0, g / 2, 0, W, g, D, { uv: 1.2 });
  box(co(mix(P.warmGrey, P.white, 0.3)), (xL + xR) / 2, (g + fl) / 2, (zb + zf) / 2, xR - xL, fl - g, zf - zb, { uv: 1.2 });
  box(ti(cfg.floor || mix(P.steel, P.white, 0.3)), (xi0 + xi1) / 2, fl + 0.004, (zi + zf) / 2, xi1 - xi0, 0.008, zf - zi, { uv: 1.6 });
  box(ACC, (xL + xR) / 2, (g + fl) / 2 + 0.003, zf + 0.012, xR - xL + 0.02, fl - g + 0.006, 0.024);
  patch((xi0 + xi1) / 2 + 0.4, fl + 0.01, zf - 0.12, xi1 - xi0 - 1.0, 0.08, 'up', A.hazard);

  // ---- walls: plaster outside, a lighter tone inside with a wainscot and a rail; openings where a machine passes
  const wy = (fl + Ht) / 2, wh = Ht - fl, RAILC = TRIM;
  const sideSegs = (s) => {
    const op = (cfg.openings || []).find((o) => o.side === s);
    return op ? [[zb, op.z0, fl, Ht, true], [op.z1, zf, fl, Ht, true], [op.z0, op.z1, op.y1, Ht, false]] : [[zb, zf, fl, Ht, true]];
  };
  for (const s of [-1, 1]) {
    const xo = s < 0 ? xL : xR, xc = xo - (s * t) / 2, xin = xo - s * t;
    for (const [z0, z1, y0, y1, low] of sideSegs(s)) {
      if (z1 - z0 < 0.01) continue;
      box(WALL, xc, (y0 + y1) / 2, (z0 + z1) / 2, t, y1 - y0, z1 - z0, { res: 0.9, uv: 2 });
      const iz0 = Math.max(z0, zi);
      box(INNER, xin + s * 0.006, (y0 + y1) / 2, (iz0 + z1) / 2, 0.012, y1 - y0, z1 - iz0, { res: 0.9, uv: 2 });
      if (low) {
        box(WAIN, xin + s * 0.014, fl + 0.45, (iz0 + z1) / 2, 0.01, 0.9, z1 - iz0, { uv: 2 });
        box(RAILC, xin + s * 0.02, fl + 0.92, (iz0 + z1) / 2, 0.03, 0.05, z1 - iz0);
        const bz0 = z0 <= zb ? zb - 0.03 : z0;
        box(BASE, xo + s * 0.015, g + 0.2, (bz0 + z1) / 2, 0.03, 0.4, z1 - bz0);
      }
    }
    const op = (cfg.openings || []).find((o) => o.side === s);
    if (op) {
      // the cut opening: jambs and a head through the wall's thickness
      for (const z of [op.z0 + 0.03, op.z1 - 0.03]) box(TRIM, xc, (fl + op.y1) / 2, z, t + 0.05, op.y1 - fl, 0.06);
      box(TRIM, xc, op.y1 + 0.03, (op.z0 + op.z1) / 2, t + 0.05, 0.06, op.z1 - op.z0);
    }
    // the cut front edge of the wall, and the coping where the roof does not cover it
    box(TRIM, xc, wy, zf - 0.035, t + 0.05, wh, 0.07);
    box(TRIM, xc, Ht + 0.03, (zr + zf) / 2, t + 0.06, 0.06, zf - zr + 0.01);
  }
  box(WALL, (xi0 + xi1) / 2, wy, zb + t / 2, xi1 - xi0, wh, t, { res: 0.9, uv: 2 });
  box(INNER, (xi0 + xi1) / 2, wy, zi + 0.006, xi1 - xi0, wh, 0.012, { res: 0.9, uv: 2 });
  box(WAIN, (xi0 + xi1) / 2, fl + 0.45, zi + 0.014, xi1 - xi0, 0.9, 0.01, { uv: 2 });
  box(RAILC, (xi0 + xi1) / 2, fl + 0.92, zi + 0.02, xi1 - xi0, 0.05, 0.03);
  box(BASE, (xL + xR) / 2, g + 0.2, zb - 0.015, xR - xL, 0.4, 0.03);
  // a colour band round the outside under the roof line
  const by = Ht - 0.32;
  box(ACC, (xL + xR) / 2, by, zb - 0.02, xR - xL + 0.08, 0.1, 0.04);
  for (const x of [xL - 0.02, xR + 0.02]) box(ACC, x, by, (zb + zf) / 2 - 0.02, 0.04, 0.1, zf - zb + 0.04);

  // ---- roof slab over the back strip, ceiling, the downstand beam at its front edge, penthouse, tank and vents
  const rx0 = Math.max(-W / 2, cfg.roofX0 ?? xL - 0.09), rx1 = Math.min(W / 2, cfg.roofX1 ?? xR + 0.09), rcx = (rx0 + rx1) / 2, rz0 = zb - 0.1;
  box(BAND, rcx, Ht + 0.075, (rz0 + zr) / 2, rx1 - rx0, 0.15, zr - rz0, { res: 1.2 });
  box(TRIM, rcx, Ht + 0.08, zr + 0.015, rx1 - rx0, 0.17, 0.03);
  box(TRIM, rcx, Ht + 0.08, rz0 - 0.015, rx1 - rx0, 0.17, 0.03);
  box(col(mix(P.white, cfg.inner || cfg.wall, 0.15)), (xi0 + xi1) / 2, Ht - 0.006, (zi + zr) / 2, xi1 - xi0, 0.012, zr - zi);
  box(TRIM, (xi0 + xi1) / 2, Ht - 0.11, zr - 0.09, xi1 - xi0, 0.22, 0.18);
  const pw = cfg.pentW || 2.7, pd = zr - zb - 0.54, px = cfg.pentX ?? 0, pz = (zb + zr) / 2 + 0.03, ph = H - 0.12 - Hs;
  box(pl(cfg.pent), px, Hs + ph / 2, pz, pw, ph, pd, { res: 0.7 });
  box(col(cfg.cap || P.ivory), px, H - 0.06, pz, pw + 0.3, 0.12, pd + 0.22);
  for (const s of [-1, 1]) patch(px + s * pw * 0.28, Hs + ph * 0.5, pz + pd / 2 + 0.006, 0.6, 0.28, '+z', A.louvre);
  patch(px, Hs + ph * 0.5, pz - pd / 2 - 0.006, 0.7, 0.28, '-z', A.louvre);
  // water tank (rooftop classic) on a steel stand, beside the penthouse
  const tx = cfg.tankX ?? (Math.max(rx0, xL) + px - pw / 2) / 2, tz = pz;
  if (!cfg.noTank) {
    box(STEEL, tx, Hs + 0.05, tz, 0.62, 0.1, 0.62);
    cylinder(col(cfg.tank || mix(P.sky, P.navy, 0.25)), tx, Hs + 0.1 + 0.2, tz, 0.27, 0.4, { seg: 14, bevel: 0.04, res: 1 });
    cylinder(col(P.white), tx, Hs + 0.1 + 0.41, tz, 0.1, 0.04, { seg: 10, res: 1 });
  }
  for (const [vx, vz] of cfg.vents || [[px + pw / 2 + 0.4, zr - 0.45], [px + pw / 2 + 0.4, zb + 0.5]]) {
    cylinder(STEEL, vx, Hs + 0.12, vz, 0.06, 0.24, { seg: 8, res: 1 });
    cylinder(col(P.white), vx, Hs + 0.26, vz, 0.11, 0.05, { seg: 10, res: 1 });
  }
  // gutters front and back, downpipes at the corners of the roofed strip
  box(STEEL, rcx, Ht - 0.04, zr + 0.08, rx1 - rx0 - 0.1, 0.07, 0.08);
  for (const x of [Math.max(xL - 0.05, -W / 2 + 0.06), Math.min(xR + 0.05, W / 2 - 0.06)]) for (const z of [zb + 0.14, zr - 0.14]) {
    box(TRIM, x, (g + Ht) / 2, z, 0.08, Ht - g, 0.08);
    box(TRIM, x, g + 0.08, z, 0.12, 0.08, 0.12);
    box(STEEL, x, Ht * 0.5, z, 0.11, 0.03, 0.11);
  }

  // ---- signboard on the roof's front edge, lit by two lamps
  const sw0 = cfg.signW || 3.0, sh = sw0 * (112 / 512), sx = cfg.signX ?? px, sy = Hs - sh / 2 - 0.04;
  box(col(cfg.signFrame || P.ivory), sx, sy, zr + 0.065, sw0 + 0.1, sh + 0.08, 0.07);
  patch(sx, sy, zr + 0.102, sw0, sh, '+z', A.sign);
  for (const s of [-1, 1]) {
    box(DARK, sx + s * sw0 * 0.3, Hs + 0.03, zr + 0.2, 0.03, 0.03, 0.22);
    box(DARK, sx + s * sw0 * 0.3, Hs + 0.0, zr + 0.3, 0.14, 0.06, 0.08);
  }

  // ---- front door at the entrance, standing on the slab edge as in the original: frame, leaf, plate, canopy, light
  const CON = co(mix(P.warmGrey, P.white, 0.25)), DF = col(cfg.doorFrame || P.teal), dz = zf + 0.05;
  box(CON, ex, (g + fl) / 2, zf + 0.2, dw + 0.5, fl - g, 0.4);
  box(CON, ex, (g + 0.08) / 2, D / 2 - 0.06, dw + 0.5, 0.08 - g, 0.12);
  box(col(mix(cfg.doorFrame || P.teal, P.charcoal, 0.15)), ex, fl + dh / 2, dz, dw, dh, 0.04);
  patch(ex, fl + dh / 2, dz + 0.021, dw - 0.04, dh - 0.04, '+z', A.door);
  patch(ex, fl + dh / 2, dz - 0.021, dw - 0.04, dh - 0.04, '-z', A.door);
  for (const s of [-1, 1]) box(DF, ex + s * (dw / 2 + 0.05), fl + (dh + 0.2) / 2, dz, 0.1, dh + 0.2, 0.12);
  box(DF, ex, fl + dh + 0.1, dz, dw + 0.2, 0.2, 0.12);
  patch(ex, fl + dh + 0.1, dz + 0.061, 0.5, 0.155, '+z', A.plate);
  const cy = fl + dh + 0.27;
  box(BAND, ex, cy, dz, dw + 0.45, 0.09, 0.56);
  box(TRIM, ex, cy - 0.06, dz + 0.27, dw + 0.45, 0.05, 0.03);
  box(col(P.butter), ex, cy - 0.07, dz + 0.12, 0.22, 0.04, 0.1);
  box(DARK, ex + dw / 2 + 0.05, fl + 1.05, dz + 0.07, 0.07, 0.12, 0.03);

  // ---- back: three windows high up as the original, AC unit, back door, staff sign
  const winX = cfg.winX || [px - 1.38, px, px + 1.38], winY = cfg.winY ?? Ht * 0.62;
  for (const x of winX) window('-z', x, winY, 0.72, 0.6, { frame: cfg.backFrame, grille: Ht < 3.5 });
  const bd = cfg.backDoorX ?? xi0 + 0.62;
  patch(bd, fl + 0.95, zb - 0.012, 0.85, 1.9, '-z', A.backdoor);
  patch(bd, fl + 0.95, zi + 0.022, 0.85, 1.9, '+z', A.backdoor);
  box(CON, bd, (g + 0.12) / 2, zb - 0.1, 1.1, 0.12 - g, 0.2);
  box(BAND, bd, fl + 2.08, zb - 0.1, 0.98, 0.07, 0.2);
  patch(bd, fl + 2.28, zb - 0.012, 0.6, 0.19, '-z', A.staff);
  const acX = cfg.acX ?? xR - 0.75;
  box(col(P.white), acX, g + 0.32, zb - 0.11, 0.72, 0.52, 0.2);
  patch(acX - 0.12, g + 0.32, zb - 0.212, 0.38, 0.38, '-z', A.fan);
  box(STEEL, acX + 0.24, g + 0.32, zb - 0.213, 0.14, 0.4, 0.004);
  box(TRIM, acX + 0.42, (g + 0.5 + Ht - 0.5) / 2, zb - 0.04, 0.05, Ht - 1.0, 0.05);

  // ---- sides: a window on each side under the roof (unless an opening is there)
  const sz = cfg.sideWinZ ?? (zi + zr) / 2 - 0.15;
  for (const face of ['-x', '+x']) {
    const op = (cfg.openings || []).find((o) => o.side === (face === '-x' ? -1 : 1));
    if (op && sz + 0.45 > op.z0) continue;
    if (cfg.noSideWin?.includes(face)) continue;
    window(face, sz, cfg.sideWinY ?? Math.min(1.55, Ht - 1.3), 0.7, 0.8, { grille: face === '-x', cross: false, inside: true });
  }

  // ---- inside: ceiling lights, wall lamps, the overhead crane
  for (const k of [0.28, 0.72]) {
    const x = xi0 + (xi1 - xi0) * k, z = (zi + zr) / 2;
    box(col(P.white), x, Ht - 0.04, z, 1.0, 0.06, 0.28);
    box(col(mix(P.butter, P.white, 0.55)), x, Ht - 0.075, z, 0.9, 0.012, 0.2);
  }
  for (const s of [-1, 1]) {
    const x = s < 0 ? xi0 + 0.05 : xi1 - 0.05;
    box(col(P.white), x, Ht - 0.9, (zr + zf) / 2, 0.1, 0.14, 0.34);
    box(col(mix(P.butter, P.white, 0.4)), x + s * -0.051, Ht - 0.9, (zr + zf) / 2, 0.002, 0.08, 0.26);
  }
  if (!cfg.noCrane) {
    const cz = cfg.craneZ ?? 1.0, cyb = Ht - 0.42, CR = col(cfg.crane || [238, 196, 86]);
    for (const s of [-1, 1]) box(DARK, s < 0 ? xi0 + 0.06 : xi1 - 0.06, cyb - 0.12, (zi + zf) / 2 + 0.2, 0.1, 0.1, zf - zi - 0.5);
    box(CR, (xi0 + xi1) / 2, cyb, cz, xi1 - xi0 - 0.04, 0.16, 0.18);
    for (const s of [-1, 1]) box(CR, s < 0 ? xi0 + 0.1 : xi1 - 0.1, cyb - 0.02, cz, 0.16, 0.12, 0.5);
    const hx = cfg.hoistX ?? (xi0 + xi1) / 2 + 0.6, hy = cfg.hookY ?? Ht - 1.15;
    box(col(P.navy), hx, cyb - 0.17, cz, 0.3, 0.2, 0.28);
    box(DARK, hx, (cyb - 0.27 + hy) / 2, cz, 0.02, cyb - 0.27 - hy, 0.02);
    box(CR, hx, hy - 0.05, cz, 0.12, 0.1, 0.05);
    patch(hx, cyb, cz + 0.091, 0.3, 0.1, '+z', A.hazard);
  }

  // ---- lab life kit for the scripts
  const DESK = col(mix(P.sand, P.white, 0.35));
  /** a lab bench against a wall: (x, z) centre, w long, along 'x' or 'z'; top items optional */
  const labBench = (x, z, w, along = 'x', o = {}) => {
    const d = o.d || 0.6, cab = col(o.cab || mix(cfg.accent, P.white, 0.25)), ax = along === 'x';
    const B = (m, a, y, b, lw, h, ld) => (ax ? box(m, x + a, y, z + b, lw, h, ld) : box(m, x + b, y, z + a, ld, h, lw));
    B(cab, 0, fl + 0.42, 0, w, 0.84, d - 0.05);
    B(DESK, 0, fl + 0.87, 0, w + 0.04, 0.05, d);
    const f = o.face || 1; // the cabinet front faces +z (or +x) when 1
    for (const k of [-0.25, 0.25]) B(col(P.white), k * w, fl + 0.6, (f * (d - 0.05)) / 2 + f * 0.005, 0.12, 0.03, 0.01);
    if (o.screen !== false) {
      B(DARK, o.sx ?? -w * 0.22, fl + 1.12, -f * (d * 0.2), 0.52, 0.34, 0.04);
      B(DARK, o.sx ?? -w * 0.22, fl + 0.94, -f * (d * 0.2), 0.06, 0.1, 0.06);
      const sxx = o.sx ?? -w * 0.22, off = -f * (d * 0.2) + f * 0.021;
      if (ax) patch(x + sxx, fl + 1.12, z + off, 0.48, 0.3, f > 0 ? '+z' : '-z', A.screen);
      else patch(x + off, fl + 1.12, z + sxx, 0.48, 0.3, f > 0 ? '+x' : '-x', A.screen);
    }
    cylinder(col(o.flask || P.mint), ax ? x + w * 0.18 : x, fl + 0.97, ax ? z : z + w * 0.18, 0.05, 0.16, { seg: 8, res: 1 });
    B(col(o.boxC || P.lilac), w * 0.36, fl + 0.96, 0, 0.2, 0.13, 0.24);
  };
  /** a shelf unit with things on its shelves (drawn), against a wall, facing 'face' */
  const shelf = (x, z, w, h, face = '+z', c = P.white) => {
    const d = 0.34, ax = face === '+z' || face === '-z', sg = face[0] === '+' ? 1 : -1;
    if (ax) { box(col(c), x, fl + h / 2, z, w, h, d); patch(x, fl + h / 2, z + sg * (d / 2 + 0.003), w - 0.06, h - 0.06, face, A.shelf); }
    else { box(col(c), x, fl + h / 2, z, d, h, w); patch(x + sg * (d / 2 + 0.003), fl + h / 2, z, w - 0.06, h - 0.06, face, A.shelf); }
  };
  const chair = (x, z, face = '+z', c = cfg.chair || P.navy) => {
    const ax = face === '+z' || face === '-z', sg = face[0] === '+' ? 1 : -1;
    box(col(c), x, fl + 0.47, z, 0.42, 0.06, 0.42);
    if (ax) box(col(c), x, fl + 0.75, z - sg * 0.2, 0.4, 0.42, 0.05); else box(col(c), x - sg * 0.2, fl + 0.75, z, 0.05, 0.42, 0.4);
    box(DARK, x, fl + 0.25, z, 0.05, 0.4, 0.05);
    box(DARK, x, fl + 0.03, z, 0.44, 0.04, 0.44);
  };
  const crate = (x, z, s = 0.4, c = mix(P.sand, P.clay, 0.2), y = fl) => {
    box(col(c), x, y + s * 0.4, z, s, s * 0.8, s * 0.8);
    box(col(mix(c, P.charcoal, 0.2)), x, y + s * 0.8 + 0.01, z, s + 0.02, 0.02, s * 0.8 + 0.02);
  };
  const extinguisher = (x, z) => {
    cylinder(col([222, 92, 84]), x, fl + 0.28, z, 0.09, 0.5, { seg: 10, bevel: 0.03, res: 1 });
    box(DARK, x, fl + 0.57, z, 0.05, 0.08, 0.05);
  };
  const clock = (face, u, y) => {
    const [s, f] = inside[face], at = face === '-z' ? [u, y, s + 0.02] : face === '-x' ? [s + 0.02, y, u] : [s - 0.02, y, u];
    cylinder(col(P.white), ...at, 0.19, 0.035, { axis: face === '-z' ? 'z' : 'x', seg: 14, res: 1 });
    const o = face === '-z' ? [0, 0, 0.019] : face === '-x' ? [0.019, 0, 0] : [-0.019, 0, 0];
    patch(at[0] + o[0], at[1], at[2] + o[2], 0.32, 0.32, f, A.clock);
  };
  const plant = (x, z, s = 1, bloom = cfg.bloom || P.blush, y0 = g) => {
    cylinder(col(P.clay), x, y0 + 0.15 * s, z, 0.15 * s, 0.3 * s, { seg: 10, bevel: 0.02, res: 1 });
    cylinder(col(mix(P.sage, P.teal, 0.2)), x, y0 + 0.42 * s, z, 0.19 * s, 0.26 * s, { seg: 9, bevel: 0.08 * s, res: 1 });
    box(col(bloom), x + 0.06 * s, y0 + 0.58 * s, z + 0.08 * s, 0.08, 0.06, 0.08);
    box(col(P.butter), x - 0.08 * s, y0 + 0.55 * s, z - 0.02, 0.07, 0.06, 0.07);
  };

  // ---- the street strip in front: plant by the door, A-board, bench, bicycle and rack, bins
  const zs = (zf + D / 2) / 2 + 0.02;
  if (ex - dw / 2 - 0.4 > -W / 2 + 0.2) plant(ex - dw / 2 - 0.42, zs, 1.0);
  const aBoard = (x, z) => {
    const WD = col([150, 108, 78]);
    for (const s of [-1, 1]) { const p = box(WD, 0, 0, 0, 0.46, 0.72, 0.03); transform(p, { rotX: -s * 12 }); transform(p, { move: [x, g + 0.35, z + s * 0.07] }); }
    const d = patch(0, 0, 0.017, 0.4, 0.3, '+z', A.board); transform(d, { rotX: -12 }); transform(d, { move: [x, g + 0.4, z + 0.07] });
  };
  const bench = (x, z, w = 1.2) => {
    for (let k = 0; k < 3; k++) box(col([214, 184, 144]), x, g + 0.43, z - 0.11 + k * 0.11, w, 0.04, 0.09);
    for (const s of [-1, 1]) box(DARK, x + s * (w / 2 - 0.12), g + 0.2, z, 0.06, 0.41, 0.3);
  };
  const bins = (x, z) => {
    [[P.sky, -0.19], [P.sage, 0.19]].forEach(([c, o]) => {
      box(col(mix(c, P.navy, 0.15)), x + o, g + 0.32, z, 0.34, 0.6, 0.34);
      box(col(mix(c, P.navy, 0.35)), x + o, g + 0.64, z, 0.37, 0.05, 0.37);
    });
    patch(x, g + 0.42, z + 0.171, 0.66, 0.3, '+z', A.bins);
  };
  const bicycle = (x, z, c) => {
    for (const s of [-1, 1]) {
      cylinder(DARK, x + s * 0.5, g + 0.31, z, 0.31, 0.05, { axis: 'z', seg: 12, res: 1 });
      cylinder(STEEL, x + s * 0.5, g + 0.31, z, 0.24, 0.06, { axis: 'z', seg: 10, res: 1 });
    }
    const F = col(c);
    const bar = (x0, y0, x1, y1, th = 0.04) => {
      const L = Math.hypot(x1 - x0, y1 - y0), p = box(F, 0, 0, 0, L, th, th);
      transform(p, { rotZ: (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI }); transform(p, { move: [(x0 + x1) / 2, (y0 + y1) / 2, z] });
    };
    bar(x - 0.5, g + 0.31, x - 0.05, g + 0.31); bar(x - 0.05, g + 0.31, x - 0.15, g + 0.75); bar(x - 0.15, g + 0.68, x + 0.38, g + 0.72);
    bar(x - 0.05, g + 0.31, x + 0.38, g + 0.72); bar(x + 0.38, g + 0.8, x + 0.5, g + 0.31);
    box(DARK, x - 0.16, g + 0.79, z, 0.22, 0.05, 0.1);
    box(DARK, x + 0.38, g + 0.85, z, 0.05, 0.04, 0.4);
    box(col(P.butter), x + 0.6, g + 0.62, z, 0.18, 0.12, 0.22);
  };
  const RAIL = col(cfg.rail || mix(P.teal, P.navy, 0.3));
  let fx = ex + dw / 2 + 0.45;
  aBoard(fx, zs); fx += 0.45;
  const right = W / 2 - 0.1, room = right - fx;
  const binsX = right - 0.4;
  bins(binsX, zs - 0.02);
  if (room > 3.2) {
    const bikeX = binsX - 0.45 - 0.85;
    bicycle(bikeX, zs, cfg.bike || P.peach);
    box(RAIL, bikeX - 0.15, g + 0.36, zs + 0.2, 0.05, 0.64, 0.05);
    box(RAIL, bikeX - 0.15, g + 0.36, zs - 0.15, 0.05, 0.64, 0.05);
    box(RAIL, bikeX - 0.15, g + 0.66, zs + 0.025, 0.05, 0.05, 0.4);
    const bw = Math.min(1.4, bikeX - 0.8 - fx - 0.15);
    if (bw > 0.8) bench((fx + bikeX - 0.8) / 2, zs, bw);
  } else if (room > 1.8) bench((fx + binsX - 0.45) / 2, zs, Math.min(1.3, binsX - 0.5 - fx - 0.1));

  // the machine and the lab's furniture
  const ctx = { W, D, H, Ht, Hs, g, fl, t, xL, xR, xi0, xi1, zb, zi, zf, zr, ex, dw, px, pw, winX, winY, bd, col, pl, co, ti, GL, AT, patch, ipatch, ibox,
    labBench, shelf, chair, crate, extinguisher, clock, plant, STEEL, TRIM, BAND, ACC, DARK, DESK, RAIL, mix, P, A };
  cfg.exhibit?.(ctx);
  cfg.life?.(ctx);
  return { materials, textures };
}

/** A ring of n boxes in the xy plane (facing +z), centred at (cx, cy, cz). */
export function ring(m, cx, cy, cz, R, th, depth, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, p = box(m, 0, 0, 0, ((2 * Math.PI * R) / n) * 1.08, th, depth);
    transform(p, { rotZ: (a * 180) / Math.PI + 90 }); transform(p, { move: [cx + R * Math.cos(a), cy + R * Math.sin(a), cz] });
  }
}
/** An arc of boxes lying in the xz plane (a ring seen from above), centre (cx, cz), angles in degrees. */
export function arcXZ(m, cx, cy, cz, R, th, h, a0, a1, n) {
  for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * (i + 0.5)) / n, r = (a * Math.PI) / 180, L = ((Math.abs(a1 - a0) * Math.PI) / 180) * R / n * 1.06;
    const p = box(m, 0, 0, 0, L, h, th);
    transform(p, { rotY: -(a + 90) }); transform(p, { move: [cx + R * Math.cos(r), cy, cz + R * Math.sin(r)] });
  }
}
