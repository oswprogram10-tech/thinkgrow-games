// Domestic Terminal B: retain the original low wide hall, shallow hip roof,
// deep covered forecourt and raised roof fin; the glazed entry is extended to
// the catalog's offset entrance point.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, metalTexture, concreteTexture,
  glassTexture, woodTexture, drawing,
} from '../../style.mjs';

const M = {
  wall: 0, roof: 1, paving: 2, glass: 3, wood: 4, art: 5,
  ivory: 6, mint: 7, teal: 8, navy: 9, steel: 10, sage: 11,
  clay: 12, dark: 13, butter: 14, peach: 15, brass: 16, soil: 17,
};
const rgba = c => [...c.map(v => v / 255), 1];
const css = c => `rgb(${c.join(',')})`;
const soft = { seg: 1, res: 12 };
const CELLS = {
  sign: [0, 0, 512, 88], departure: [0, 98, 238, 185], lounge: [246, 98, 382, 240],
  door: [391, 98, 512, 151], number: [391, 160, 512, 215], service: [0, 298, 176, 355],
  map: [186, 298, 386, 480], recycle: [394, 298, 512, 375], window: [0, 374, 176, 512],
  welcome: [394, 388, 512, 446],
};

function art(region, x, y, z, w, h, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing);
  const [x0, y0, x1, y1] = CELLS[region];
  p.uvs = [x0 / 512, y1 / 512, x1 / 512, y1 / 512, x1 / 512, y0 / 512, x0 / 512, y0 / 512];
  return p;
}

function faceMesh(material, corners, uvScale = 2) {
  let pts = corners;
  const sub = (a, b) => a.map((v, i) => v - b[i]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  let n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
  if (n[1] < 0) { pts = [pts[0], pts[3], pts[2], pts[1]]; n = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0])); }
  const len = Math.hypot(...n) || 1;
  n = n.map(v => v / len);
  const Pts = pts.flat(), ns = pts.flatMap(() => n);
  const uvs = pts.flatMap(p => [p[0] / uvScale, p[2] / uvScale]);
  const min = [0, 1, 2].map(k => Math.min(...pts.map(p => p[k])));
  const max = [0, 1, 2].map(k => Math.max(...pts.map(p => p[k])));
  allParts().push({ material, positions: Pts, normals: ns, uvs, indices: [0, 1, 2, 0, 2, 3], box: { min, max } });
}

function beam(material, a, b, thickness) {
  const d = b.map((v, i) => v - a[i]), length = Math.hypot(...d), c = a.map((v, i) => (v + b[i]) / 2);
  const p = box(material, ...c, thickness, length, thickness);
  transform(p, { rotX: Math.asin(d[2] / length) * 180 / Math.PI, rotZ: Math.atan2(-d[0], d[1]) * 180 / Math.PI, about: c });
  return p;
}

function pane(x, y, z, w, h, facing = '+z', scene = false) {
  const side = facing.endsWith('x'), sign = facing[0] === '-' ? -1 : 1;
  const at = (u, v, out) => side ? [x + sign * out, y + v, z - sign * u] : [x + u, y + v, z + sign * out];
  const partBox = (mat, u, v, out, ww, hh, dd) => {
    const c = at(u, v, out);
    box(mat, ...c, side ? dd : ww, hh, side ? ww : dd);
  };
  partBox(M.navy, 0, 0, .028, w + .15, h + .15, .08);
  const c = at(0, 0, .078);
  decal(M.glass, ...c, w, h, facing);
  if (scene) {
    const inside = at(0, -h * .17, .081);
    art('window', ...inside, w * .90, h * .56, facing);
  }
  for (const u of [-w / 2, 0, w / 2]) partBox(M.ivory, u, 0, .101, .045, h + .055, .045);
  for (const v of [-h / 2, h / 2]) partBox(M.ivory, 0, v, .101, w + .08, .05, .05);
  partBox(M.ivory, 0, .18, .109, w, .035, .035);
  partBox(M.paving, 0, -h / 2 - .075, .08, w + .20, .09, .22);
}

function planter(x, z, scale = 1) {
  roundedBox(M.clay, x, .22 * scale, z, .46 * scale, .38 * scale, .46 * scale, .035 * scale, soft);
  box(M.soil, x, .414 * scale, z, .35 * scale, .012, .35 * scale);
  cylinder(M.wood, x, .58 * scale, z, .025 * scale, .34 * scale, { seg: 8, res: 1 });
  for (const [dx, dy, dz, r, mat] of [[0, .77, 0, .22, M.sage], [-.14, .66, .08, .17, M.mint], [.13, .68, -.08, .18, M.sage]]) {
    roundedBox(mat, x + dx * scale, dy * scale, z + dz * scale, r * 1.9 * scale, r * 1.65 * scale, r * 1.8 * scale, r * .58 * scale, soft);
  }
}

async function signAtlas(glass) {
  const n = css(P.navy), i = css(P.ivory), m = css(P.mint), t = css(P.teal), s = css(P.sky), sand = css(P.sand),
    wood = css(WOODS.oak.base), peach = css(P.peach), sage = css(P.sage), dark = css(P.charcoal);
  const text = (x, y, size, value, color = i, more = '') => `<text x="${x}" y="${y}" fill="${color}" font-size="${size}" ${more}>${value}</text>`;
  const terminalSign = `<g><rect width="512" height="88" rx="9" fill="${n}"/><rect x="6" y="6" width="500" height="76" rx="6" fill="none" stroke="${m}" stroke-width="3"/><path d="M19 53 38 49 54 26 61 27 56 47 78 50 86 40 91 42 88 57 82 68 77 67 75 58 54 56 59 75 51 74 38 56 20 57Z" fill="${m}"/>${text(111, 43, 33, '국내선 여객터미널', i, 'font-family="WenQuanYi Zen Hei, sans-serif" font-weight="bold"')}${text(113, 68, 13, 'DOMESTIC PASSENGER TERMINAL  ·  B', m, 'font-family="sans-serif" letter-spacing="2"')}</g>`;
  const departure = `<g transform="translate(0 98)"><rect width="238" height="185" rx="5" fill="${n}"/><text x="16" y="28" fill="${m}" font-size="15" font-family="WenQuanYi Zen Hei">출발 안내</text><text x="16" y="47" fill="${i}" font-size="10" font-family="sans-serif">DEPARTURES  ·  오늘</text><path d="M14 56H224" stroke="${m}" stroke-width="2"/>${[['서울','09:20'],['제주','10:10'],['부산','11:30'],['광주','12:45']].map(([city,time],j)=>`<text x="17" y="${82+j*23}" fill="${i}" font-size="15" font-family="WenQuanYi Zen Hei">${city}</text><text x="212" y="${82+j*23}" fill="${i}" font-size="13" text-anchor="end">${time}</text>`).join('')}<rect x="12" y="151" width="214" height="24" rx="3" fill="${t}"/>${text(119, 168, 13, '탑승구 01  →', i, 'text-anchor="middle" font-family="WenQuanYi Zen Hei"')}</g>`;
  const lounge = `<g transform="translate(246 98)"><rect width="136" height="240" rx="4" fill="${s}"/><path d="M0 165H136V240H0Z" fill="${sand}"/><path d="M0 24H136M0 34H136" stroke="${i}" stroke-width="3"/><rect x="12" y="50" width="110" height="18" rx="2" fill="${n}"/><text x="67" y="63" fill="${i}" font-size="10" text-anchor="middle" font-family="WenQuanYi Zen Hei">탑승 대기실</text><path d="M20 198H116M28 198V224M108 198V224" stroke="${n}" stroke-width="5"/><rect x="28" y="177" width="27" height="21" rx="5" fill="${t}"/><rect x="64" y="177" width="27" height="21" rx="5" fill="${peach}"/><rect x="100" y="177" width="23" height="21" rx="5" fill="${sage}"/><path d="M12 91H124M12 96H124" stroke="${i}" stroke-width="3"/><circle cx="33" cy="136" r="19" fill="${n}"/><path d="M33 118V152M16 135H50" stroke="${m}" stroke-width="3"/><path d="M77 149Q94 127 112 149" fill="none" stroke="${t}" stroke-width="3"/></g>`;
  const door = `<g transform="translate(391 98)"><rect width="121" height="53" rx="4" fill="${m}"/><text x="60" y="34" fill="${n}" font-size="22" text-anchor="middle" font-family="WenQuanYi Zen Hei">들어가는 곳</text><rect y="62" width="121" height="55" rx="4" fill="${n}"/><text x="60" y="97" fill="${i}" font-size="25" text-anchor="middle" font-family="WenQuanYi Zen Hei">10-1  ·  B</text></g>`;
  const number = `<g transform="translate(391 160)"><rect width="121" height="55" rx="4" fill="${n}"/><rect x="4" y="4" width="113" height="47" rx="3" fill="none" stroke="${m}" stroke-width="2"/><text x="60" y="37" fill="${i}" font-size="27" text-anchor="middle" font-family="WenQuanYi Zen Hei">국내선  B</text></g>`;
  const service = `<g transform="translate(0 298)"><rect width="176" height="57" rx="4" fill="${t}"/><text x="88" y="23" fill="${i}" font-size="17" text-anchor="middle" font-family="WenQuanYi Zen Hei">직원 전용</text><text x="88" y="44" fill="${i}" font-size="12" text-anchor="middle" font-family="WenQuanYi Zen Hei">시설 · 수하물</text></g>`;
  const map = `<g transform="translate(186 298)"><rect width="200" height="182" rx="4" fill="${i}"/><text x="100" y="22" fill="${n}" font-size="16" text-anchor="middle" font-family="WenQuanYi Zen Hei">터미널 안내</text><path d="M18 40H182V164H18Z" fill="${s}"/><path d="M30 51H79V81H54V151M87 44V74H132V115H165M86 92H141V151H177" fill="none" stroke="${sand}" stroke-width="11"/><path d="M44 132Q76 94 104 110T158 70" fill="none" stroke="${t}" stroke-width="5" stroke-dasharray="7 5"/><path d="M48 126 57 128 53 137Z" fill="${n}"/><circle cx="158" cy="70" r="7" fill="${peach}"/><rect x="125" y="137" width="45" height="17" rx="3" fill="${n}"/><text x="147" y="149" fill="${i}" font-size="11" text-anchor="middle" font-family="WenQuanYi Zen Hei">출구</text></g>`;
  const recycle = `<g transform="translate(394 298)"><rect width="118" height="77" rx="4" fill="${sage}"/><text x="59" y="20" fill="${n}" font-size="14" text-anchor="middle" font-family="WenQuanYi Zen Hei">분리수거</text><path d="M38 35H80L75 65H43Z M48 32 53 27H66L71 32" fill="none" stroke="${n}" stroke-width="4"/><text x="59" y="72" fill="${n}" font-size="9" text-anchor="middle" font-family="WenQuanYi Zen Hei">종이 · 병 · 캔</text></g>`;
  const windowScene = `<g transform="translate(0 374)"><rect width="176" height="138" fill="${glass.mime === 'image/png' ? '#b5d1df' : s}"/><rect y="89" width="176" height="49" fill="${sand}"/><rect x="9" y="33" width="75" height="31" rx="3" fill="${n}"/><text x="46" y="53" fill="${i}" font-size="13" text-anchor="middle" font-family="WenQuanYi Zen Hei">탑승권</text><rect x="96" y="28" width="68" height="49" fill="${i}"/><path d="M105 41H154M105 51H154M105 61H140" stroke="${t}" stroke-width="4"/><path d="M23 104H151M30 104V130M143 104V130" stroke="${n}" stroke-width="5"/><rect x="36" y="78" width="29" height="26" rx="5" fill="${peach}"/><rect x="77" y="78" width="29" height="26" rx="5" fill="${sage}"/><rect x="118" y="78" width="25" height="26" rx="5" fill="${t}"/><path d="M4 5 64 0 125 138H108ZM116 0H125L176 113V129Z" fill="${i}" opacity=".18"/></g>`;
  const welcome = `<g transform="translate(394 388)"><rect width="118" height="58" rx="4" fill="${n}"/><text x="59" y="23" fill="${m}" font-size="14" text-anchor="middle" font-family="WenQuanYi Zen Hei">하늘 여행</text><text x="59" y="45" fill="${i}" font-size="12" text-anchor="middle" font-family="WenQuanYi Zen Hei">환영합니다</text></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${terminalSign}${departure}${lounge}${door}${number}${service}${map}${recycle}${windowScene}${welcome}</svg>`;
  return drawing(svg, 512, 512);
}

export default async function make(row) {
  const W = row.w, D = row.d, ez = row.entrance.z, ex = row.entrance.x;
  const wallDepth = 6.556, wallFront = 2.6855, wallBack = wallFront - wallDepth;
  const roofX = W / 2, roofFront = D / 2, roofBack = -D / 2;
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128, seed: 1001 });
  const atlas = await signAtlas(glass);
  const textures = [
    await plasterTexture(P.cream, { size: 256, seed: 1001 }),
    await metalTexture(P.navy, { size: 128, seed: 1001 }),
    await concreteTexture(P.sand, { size: 128, joint: .75, seed: 1001 }),
    glass,
    await woodTexture('oak', { size: 128, marks: false, seed: 1001 }),
    atlas,
  ];

  // Main shell and low stone course, preserving the original long hall.
  box(M.paving, 0, .09, -.5928, 11.6224, .18, 6.556, { uv: 1.5 });
  box(M.wall, 0, 1.48, -.5928, 11.6224, 2.60, 6.556, { uv: 2, res: 1.0 });
  box(M.paving, 0, .32, -.5928, 11.70, .28, 6.60, { uv: 1.5 });
  box(M.sage, 0, .38, 2.736, 11.66, .36, .085);
  for (const x of [-5.76, 5.76]) box(M.ivory, x, 1.50, 2.72, .12, 2.60, .12);

  // Four true roof planes keep the original shallow hipped, oversized cover.
  const eY = 2.80, ridgeY = 3.16, ridgeZ = -.60, ridgeHalf = 2.85;
  const a = [-roofX, eY, roofFront], b = [roofX, eY, roofFront], c = [roofX, eY, roofBack], d = [-roofX, eY, roofBack];
  const l = [-ridgeHalf, ridgeY, ridgeZ], r = [ridgeHalf, ridgeY, ridgeZ];
  for (const f of [[a, b, r, l], [b, c, r], [c, d, l, r], [d, a, l]]) faceMesh(M.roof, f, 2.5);
  for (const z of [roofFront - .06, roofBack + .06]) box(M.navy, 0, eY - .01, z, W, .12, .12);
  for (const x of [-roofX + .06, roofX - .06]) box(M.navy, x, eY - .01, (roofFront + roofBack) / 2, .12, .12, D - .12);
  // Folded standing seams trace the broad front and rear roof slopes.
  for (const x of [-4.7, -2.7, -.7, 1.3, 3.3, 5.3]) {
    const t = Math.max(0, Math.min(1, (x + roofX) / (2 * roofX)));
    const peakX = -ridgeHalf + t * (2 * ridgeHalf);
    beam(M.navy, [x, eY + .012, roofFront - .08], [peakX, ridgeY + .012, ridgeZ], .012);
  }
  for (const x of [-2.85, 2.85]) beam(M.navy, [x, ridgeY + .03, ridgeZ], [Math.sign(x) * (roofX - .08), eY + .025, (roofFront + roofBack) / 2], .035);
  roundedBox(M.navy, 0, ridgeY + .015, ridgeZ, ridgeHalf * 2, .09, .12, .025, soft);

  // Raised right-hand roof blade: the original B variant's structural marker.
  const finX = 5.36, finZ = -.73, finLen = 3.74, finLow = 3.43, finTop = row.h;
  for (const z of [finZ - finLen * .31, finZ + finLen * .31]) {
    box(M.steel, finX, (3.00 + finLow) / 2, z, .075, finLow - 3.00, .075);
    box(M.steel, finX, (3.00 + finLow) / 2, z + .12, .075, finLow - 3.00, .075);
    box(M.steel, finX, 3.12, z + .06, .06, .055, .28);
  }
  roundedBox(M.mint, finX, (finLow + finTop) / 2, finZ, .22, finTop - finLow, finLen, .025, soft);
  box(M.teal, finX + .12, finTop - .07, finZ, .035, .06, finLen - .08);
  art('sign', finX + .116, 3.78, finZ, finLen - .28, .30, '+x');
  art('sign', finX - .116, 3.78, finZ, finLen - .28, .30, '-x');

  // Long front wall: framed terminal glazing with an interior check-in scene.
  for (const x of [-4.45, -2.55, 2.62, 4.47]) pane(x, 1.62, wallFront + .014, 1.35, 1.25, '+z', true);
  pane(-5.82, 1.58, -.48, 1.18, 1.24, '-x', true);
  pane(-5.82, 1.58, -2.42, 1.18, 1.24, '-x', true);
  pane(5.82, 1.58, -.50, 1.18, 1.24, '+x', true);
  pane(5.82, 1.58, -2.43, 1.18, 1.24, '+x', true);
  for (const z of [-2.90, -.80, 1.28]) pane(0, 1.62, z, 1.55, 1.12, '-z', true);

  // B's glazed projecting vestibule reaches the supplied +z entrance point.
  const vestibuleW = 2.50, back = wallFront + .18, front = ez;
  const midZ = (back + front) / 2, depth = front - back;
  box(M.paving, ex, .12, midZ, vestibuleW + .20, .18, depth, { uv: .8 });
  box(M.navy, ex, 1.25, front - .09, vestibuleW, 2.38, .16);
  decal(M.glass, ex - .52, 1.32, front -.005, .91, 1.77, '+z');
  decal(M.glass, ex + .52, 1.32, front -.005, .91, 1.77, '+z');
  for (const x of [ex - 1.14, ex, ex + 1.14]) box(M.teal, x, 1.25, front -.02, .055, 2.28, .05);
  for (const y of [.22, 2.38]) box(M.ivory, ex, y, front -.02, 2.35, .075, .055);
  for (const x of [ex - 1.18, ex + 1.18]) {
    const sx = x < ex ? -1 : 1;
    pane(x, 1.36, midZ, .80, 1.74, sx < 0 ? '-x' : '+x', true);
    box(M.ivory, x, 2.39, midZ, .10, .11, depth);
  }
  // Twin automatic leaves, brass pull rails and clear safety markings.
  for (const x of [ex - .50, ex + .50]) {
    box(M.teal, x, 1.27, front -.02, .91, 2.08, .045);
    decal(M.glass, x, 1.34, front + .005, .77, 1.62, '+z');
    box(M.ivory, x, .61, front -.005, .77, .045, .025);
    box(M.brass, x + (x < ex ? .31 : -.31), 1.12, front -.005, .035, .29, .035);
    box(M.brass, x, 1.09, front -.005, .32, .035, .035);
    for (const y of [.65, .77]) box(M.mint, x, y, front -.005, .74, .018, .02);
  }
  box(M.paving, ex, .09, front - .20, 2.46, .18, .40, { uv: .8 });
  box(M.sand, ex, .045, front - .39, 2.62, .09, .28);
  for (const x of [ex - 1.12, ex + 1.12]) {
    box(M.navy, x, 2.49, front - .10, .11, .29, .11);
    box(M.butter, x, 2.49, front - .035, .075, .20, .025);
  }
  // A canopy links the entrance pavilion back into the terminal's deep roof.
  roundedBox(M.teal, ex, 2.64, (back + front) / 2, 2.82, .15, depth, .04, soft);
  box(M.ivory, ex, 2.55, midZ, 2.68, .035, depth);
  for (const x of [ex - 1.28, ex + 1.28]) {
    box(M.ivory, x, 1.40, midZ, .085, 2.30, .085);
    box(M.ivory, x, 2.56, midZ, .14, .12, depth);
  }
  art('door', ex, 2.77, front + .09, 1.38, .52);
  art('number', ex - .88, 1.91, front + .09, .44, .24);
  box(M.navy, ex - 1.42, 1.74, front - .02, .16, .28, .13);
  roundedBox(M.butter, ex - 1.42, 1.75, front, .11, .17, .04, .018, soft);
  box(M.navy, ex + 1.42, 1.74, front - .02, .16, .28, .13);
  roundedBox(M.butter, ex + 1.42, 1.75, front, .11, .17, .04, .018, soft);
  for (const x of [ex - .54, ex - .32, ex - .10, ex + .10, ex + .32, ex + .54]) {
    box(M.butter, x, .238, front - .27, .055, .012, .05);
  }

  // Terminal nameboard is mounted to the front roof fascia, clear of the canopy.
  for (const x of [ex - 2.06, ex + 2.06]) {
    box(M.ivory, x, 2.95, roofFront - .075, .10, .46, .11);
    box(M.steel, x, 2.93, roofFront - .075, .17, .07, .17);
  }
  roundedBox(M.navy, ex, 3.25, roofFront - .045, 4.90, .72, .13, .035, soft);
  art('sign', ex, 3.25, roofFront + .025, 4.72, .64);
  art('sign', ex, 3.25, roofFront - .111, 4.72, .64, '-z');

  // Main wayfinding fascia, clock, and departure information under the eaves.
  roundedBox(M.navy, ex, 2.52, wallFront + .08, 5.35, .72, .16, .035, soft);
  art('sign', ex, 2.52, wallFront + .167, 5.17, .66);
  roundedBox(M.navy, -4.12, 1.66, wallFront + .10, 1.36, 1.52, .12, .03, soft);
  art('departure', -4.12, 1.66, wallFront + .17, 1.27, 1.41);
  box(M.navy, 4.52, 2.18, wallFront + .10, 1.35, .50, .10);
  art('welcome', 4.52, 2.18, wallFront + .16, 1.22, .45);
  box(M.steel, -5.25, 2.50, 2.94, .07, .30, .08);
  cylinder(M.navy, -5.25, 2.70, 2.98, .25, .07, { axis: 'z', seg: 16, res: 1 });
  cylinder(M.ivory, -5.25, 2.70, 3.02, .21, .018, { axis: 'z', seg: 16, res: 1 });
  box(M.navy, -5.25, 2.75, 3.033, .023, .13, .012);
  box(M.navy, -5.20, 2.70, 3.033, .12, .023, .012);

  // Covered waiting place, carry-on luggage, plants and sorting bins.
  for (const x of [-5.0, -3.95]) box(M.navy, x, .28, 3.69, .075, .43, .39);
  for (const z of [3.52, 3.68, 3.84]) box(M.wood, -4.47, .51, z, 1.32, .07, .13, { uv: 1 });
  for (const x of [-5.0, -3.95]) {
    box(M.navy, x, .72, 3.50, .06, .48, .06);
    box(M.wood, -4.47, .82, 3.50, 1.32, .11, .065, { uv: 1 });
  }
  for (const x of [-2.78, -2.38]) cylinder(M.dark, x, .25, 3.52, .065, .07, { axis: 'x', seg: 8, res: 1 });
  roundedBox(M.peach, -2.58, .58, 3.52, .55, .59, .38, .045, soft);
  for (const x of [-2.76, -2.40]) {
    box(M.steel, x, .94, 3.46, .025, .39, .025);
    box(M.ivory, x, .59, 3.72, .025, .46, .02);
  }
  box(M.navy, -2.58, 1.14, 3.46, .30, .05, .05);
  for (const x of [3.22, 3.77]) {
    roundedBox(x < 3.5 ? M.teal : M.sage, x, .40, 3.58, .42, .68, .42, .035, soft);
    box(M.ivory, x, .75, 3.58, .45, .07, .45);
    art('recycle', x, .43, 3.80, .34, .22);
  }
  planter(-5.60, 3.68, .9);
  planter(5.55, 3.66, .9);

  // Rear staff door, AC condensers and connected drainpipes.
  box(M.navy, 2.35, 1.13, wallBack - .04, 1.12, 1.90, .09);
  box(M.teal, 2.35, 1.13, wallBack - .095, .94, 1.75, .025);
  box(M.brass, 2.05, 1.08, wallBack - .12, .035, .25, .035);
  art('service', 2.35, 1.77, wallBack - .12, .78, .25, '-z');
  for (const x of [-5.59, 5.59]) {
    cylinder(M.steel, x, 1.48, wallBack - .10, .043, 2.55, { seg: 8, res: 1 });
    for (const y of [.42, 1.48, 2.45]) box(M.navy, x, y, wallBack - .08, .11, .06, .14);
  }
  for (const x of [3.82, 4.95]) {
    for (const dx of [-.29, .29]) box(M.steel, x + dx, .38, wallBack - .22, .055, .10, .28);
    roundedBox(M.ivory, x, .74, wallBack - .20, .84, .58, .38, .04, soft);
    cylinder(M.navy, x - .13, .75, wallBack - .40, .17, .025, { axis: 'z', seg: 12, res: 1 });
    cylinder(M.steel, x - .13, .75, wallBack - .416, .06, .018, { axis: 'z', seg: 8, res: 1 });
    for (const y of [.60, .68, .76, .84, .92]) box(M.steel, x + .26, y, wallBack - .417, .20, .022, .018);
  }
  // Roof-top exhausts and a small water tank are grounded on a service deck.
  box(M.paving, -3.85, 2.93, -.85, 1.46, .12, 1.00);
  for (const x of [-4.28, -3.42]) for (const z of [-1.12, -.58]) {
    box(M.steel, x, 3.085, z, .07, .19, .07);
  }
  roundedBox(M.ivory, -3.85, 3.30, -.85, 1.05, .24, .68, .035, soft);
  for (const z of [-1.12, -.98, -.84]) box(M.teal, -3.85, 3.31, z, .86, .035, .025);
  cylinder(M.sage, -1.85, 3.16, -1.20, .34, .56, { seg: 12, res: 1 });
  cylinder(M.ivory, -1.85, 3.45, -1.20, .36, .045, { seg: 12, res: 1 });
  cylinder(M.ivory, -1.85, 2.87, -1.20, .36, .045, { seg: 12, res: 1 });
  cylinder(M.teal, -1.85, 3.50, -1.20, .17, .07, { seg: 10, res: 1 });
  for (const x of [-2.10, -1.60]) box(M.dark, x, 2.89, -1.20, .06, .09, .06);

  // Small canopy lights are attached to the soffit above the front waiting area.
  for (const x of [-3.40, 3.42]) {
    box(M.navy, x, 2.49, 3.46, .54, .06, .22);
    box(M.butter, x, 2.447, 3.46, .44, .018, .14);
  }

  const materials = [
    { name: 'Cream terminal render', texture: 0 },
    { name: 'Slate-blue tiled hip roof', texture: 1 },
    { name: 'Pale concrete apron and steps', texture: 2 },
    { name: 'Opaque reflective terminal glazing', texture: 3 },
    { name: 'Oak waiting bench', texture: 4 },
    { name: 'Korean airport signs and room illustrations', texture: 5 },
    ...[
      ['Warm ivory trim', P.ivory], ['Mint roof blade', P.mint], ['Terminal teal', P.teal],
      ['Deep navy metalwork', P.navy], ['Brushed steel', P.steel], ['Sage planting', P.sage],
      ['Terracotta planters', P.clay], ['Rubber and shadow', P.charcoal], ['Warm lighting', P.butter],
      ['Luggage coral', P.peach], ['Brass pulls', P.brass], ['Potting soil', WOODS.walnut.base],
    ].map(([name, color]) => ({ name, color: rgba(color) })),
  ];
  return { materials, textures, bake: { rays: 48, far: 1.0, strength: .40 } };
}
