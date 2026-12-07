import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture } from '../../style.mjs';

export const GLASS = [0.347, 0.624, 0.558, 1];
export const DOOR_GLASS = [0.138, 0.262, 0.227, 1];
export const ROOF = [0.122, 0.178, 0.202, 1];
export const CANOPY = [0.283, 0.366, 0.181, 1];
export const rgb = (c, k = 1) => [...c.map(v => v / 255 * k), 1];
const css = c => `rgb(${c.join(',')})`;
const encoded = c => css(c.slice(0, 3).map(v => Math.round(255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055))));
const font = 'font-family="WenQuanYi Zen Hei"';

// The exact same four images are embedded in every member of this bundle.
// Window drawings have flat glass in the original linear colour, with small
// furnishings baked behind it; there are no noisy reflections or crack lines.
export async function bundleTextures() {
  const signColors = [P.teal, P.navy, P.navy, P.clay];
  const titles = ['전문직 공동사무소', '전문직 공동사무소', '지역 비즈니스센터', '지역 비즈니스센터'];
  const subtitles = ['법무 · 세무 · 건축   |   상담 안내', '공유 오피스   ·   전문가와 함께', '창업 지원   ·   상담   ·   회의실', '기업 상담   ·   커뮤니티 라운지'];
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${titles.map((title, i) => {
    const y = i * 64;
    return `<rect y="${y}" width="512" height="64" fill="${css(signColors[i])}"/><path d="M12 ${y + 4}H500 M12 ${y + 61}H500" stroke="${css(P.butter)}" stroke-width="1.5"/><text x="256" y="${y + 43}" ${font} font-size="42" text-anchor="middle" fill="${css(P.ivory)}">${title}</text><text x="256" y="${y + 57}" ${font} font-size="11" text-anchor="middle" fill="${css(P.ivory)}">${subtitles[i]}</text>`;
  }).join('')}</svg>`, 512, 256);
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${css(P.ivory)}"/>
    ${['08-1', '08-2', '09-1', '09-2'].map((s, i) => `<rect x="${i * 64}" width="64" height="42" fill="${css(P.navy)}"/><text x="${i * 64 + 32}" y="28" ${font} font-size="20" text-anchor="middle" fill="${css(P.ivory)}">${s}</text>`).join('')}
    <rect y="48" width="128" height="96" fill="${css(P.teal)}"/><text x="64" y="73" ${font} font-size="17" text-anchor="middle" fill="${css(P.ivory)}">이용 안내</text><text x="64" y="99" ${font} font-size="13" text-anchor="middle" fill="${css(P.ivory)}">평일 09:00–18:00</text><text x="64" y="122" ${font} font-size="15" text-anchor="middle" fill="${css(P.ivory)}">1F 안내 · 상담</text>
    <rect x="128" y="48" width="128" height="96" fill="${css(P.butter)}"/><text x="192" y="76" ${font} font-size="19" text-anchor="middle" fill="${css(P.navy)}">입주 안내</text><text x="192" y="103" ${font} font-size="15" text-anchor="middle" fill="${css(P.navy)}">공유 사무실</text><text x="192" y="125" ${font} font-size="15" text-anchor="middle" fill="${css(P.navy)}">회의실 · 상담실</text>
    <rect y="152" width="96" height="40" fill="${css(P.ivory)}"/><text x="48" y="180" ${font} font-size="22" text-anchor="middle" fill="${css(P.teal)}">영업중</text>
    <rect x="96" y="152" width="96" height="40" fill="${css(P.navy)}"/><text x="144" y="179" ${font} font-size="19" text-anchor="middle" fill="${css(P.ivory)}">관계자</text>
    <rect x="192" y="152" width="64" height="40" fill="${css(P.teal)}"/><text x="224" y="180" ${font} font-size="20" text-anchor="middle" fill="${css(P.ivory)}">우편</text>
    ${['2F', '3F', '4F', '5F', '6F'].map((s, i) => `<rect x="${i * 48}" y="208" width="48" height="48" fill="${css(P.navy)}"/><text x="${i * 48 + 24}" y="239" ${font} font-size="23" text-anchor="middle" fill="${css(P.ivory)}">${s}</text>`).join('')}
  </svg>`, 256, 256);
  const bg = encoded(GLASS), shade = encoded([0.245, 0.465, 0.414]);
  const interior = [0, 1, 2, 3].map(i => {
    const x = i % 2 * 128, y = Math.floor(i / 2) * 128;
    const desk = `<rect x="15" y="100" width="99" height="5" fill="${css(P.sand)}"/><path d="M23 105v17 M104 105v17" stroke="${shade}" stroke-width="4"/>`;
    const monitor = `<rect x="39" y="74" width="36" height="23" rx="2" fill="${shade}"/><rect x="43" y="78" width="28" height="15" fill="${css(P.sky)}"/><path d="M57 97v4 M48 102h18" stroke="${shade}" stroke-width="3"/>`;
    const books = `<rect x="20" y="62" width="37" height="41" fill="${shade}"/><path d="M22 81h33 M22 101h33" stroke="${css(P.sand)}" stroke-width="3"/>${[0, 1, 2, 3].map(j => `<rect x="${25 + j * 7}" y="${j % 2 ? 67 : 70}" width="5" height="${j % 2 ? 12 : 9}" fill="${css([P.butter, P.peach, P.ivory, P.sky][j])}"/>`).join('')}`;
    const plant = `<rect x="89" y="90" width="14" height="13" fill="${css(P.clay)}"/><path d="M96 92v-26" stroke="${shade}" stroke-width="3"/><ellipse cx="89" cy="74" rx="9" ry="5" fill="${shade}" transform="rotate(25 89 74)"/><ellipse cx="102" cy="66" rx="9" ry="5" fill="${shade}" transform="rotate(-35 102 66)"/>`;
    const curtains = `<path d="M7 7h10v103l-9 6z M111 7h10v109l-9-6z" fill="${css(P.cream)}"/>`;
    const inside = i === 0 ? desk + monitor + plant : i === 1 ? books + plant : i === 2 ? desk + `<rect x="38" y="91" width="43" height="8" fill="${css(P.ivory)}"/><path d="M31 108v14 M89 108v14" stroke="${shade}" stroke-width="5"/>` : desk + books;
    return `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="${bg}"/>${curtains}${inside}</g>`;
  }).join('');
  return [signs, labels, await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${interior}</svg>`, 256, 256), await woodTexture('oak', { size: 128, marks: false })];
}

export function patch(mat, x, y, z, w, h, facing, rect, atlas = [256, 256]) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, du, dv] = rect, [aw, ah] = atlas;
  const u0 = (u + 0.7) / aw, u1 = (u + du - 0.7) / aw;
  const v0 = (v + 0.7) / ah, v1 = (v + dv - 0.7) / ah;
  p.uvs = [u0, v1, u1, v1, u1, v0, u0, v0];
  return p;
}

export function pot(M, x, y, z, scale = 1, flowering = false) {
  const s = scale;
  roundedBox(M.pot, x, y + 0.17 * s, z, 0.34 * s, 0.34 * s, 0.32 * s, 0.035 * s, { seg: 1, res: 3 });
  box(M.soil, x, y + 0.331 * s, z, 0.28 * s, 0.015 * s, 0.26 * s);
  box(M.leaf, x, y + 0.49 * s, z, 0.025 * s, 0.32 * s, 0.025 * s);
  for (const [dx, dy, dz, rz] of [[-0.08, 0.49, 0, 35], [0.075, 0.59, 0.015, -30], [-0.025, 0.7, -0.02, 15]]) {
    const p = box(M.leaf, x + dx * s, y + dy * s, z + dz * s, 0.17 * s, 0.08 * s, 0.11 * s);
    transform(p, { rotZ: rz, about: [x + dx * s, y + dy * s, z + dz * s] });
  }
  if (flowering) for (const dx of [-0.07, 0.07]) {
    box(M.leaf, x + dx * s, y + 0.63 * s, z, 0.015 * s, 0.31 * s, 0.015 * s);
    roundedBox(M.flower, x + dx * s, y + 0.79 * s, z, 0.105 * s, 0.09 * s, 0.105 * s, 0.035 * s, { seg: 1, res: 3 });
  }
}

export function bench(M, x, z, length = 1.18) {
  for (const dx of [-length * 0.36, length * 0.36]) {
    box(M.metal, x + dx, 0.205, z, 0.065, 0.41, 0.35);
    box(M.metal, x + dx, 0.66, z - 0.145, 0.045, 0.48, 0.045);
  }
  for (const dz of [-0.12, 0, 0.12]) box(M.wood, x, 0.44, z + dz, length, 0.055, 0.105, { uv: 1 });
  for (const y of [0.66, 0.8]) box(M.wood, x, y, z - 0.14, length, 0.105, 0.045, { uv: 1 });
}

// A low, shortened ridge with four hips, matching the original B roof exactly.
export function hipRoof(mat, x, eave, z, w, d, rise) {
  const c = [[x - w / 2, eave, z - d / 2], [x + w / 2, eave, z - d / 2], [x + w / 2, eave, z + d / 2], [x - w / 2, eave, z + d / 2]];
  const l = [x - w / 4, eave + rise, z], r = [x + w / 4, eave + rise, z];
  const triangles = [[c[0], l, r], [c[0], r, c[1]], [c[1], r, c[2]], [c[2], r, l], [c[2], l, c[3]], [c[3], l, c[0]]];
  const positions = [], normals = [], uvs = [], indices = [];
  for (let t of triangles) {
    const a = t[1].map((v, k) => v - t[0][k]), b = t[2].map((v, k) => v - t[0][k]);
    let n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    if (n[1] < 0) { t = [t[0], t[2], t[1]]; n = n.map(v => -v); }
    const len = Math.hypot(...n), start = positions.length / 3;
    for (const p of t) { positions.push(...p); normals.push(...n.map(v => v / len)); uvs.push(p[0], p[2]); }
    indices.push(start, start + 1, start + 2);
  }
  allParts().push({ material: mat, positions, normals, uvs, indices, box: { min: [x - w / 2, eave, z - d / 2], max: [x + w / 2, eave + rise, z + d / 2] } });
}

export function framedWindow(M, facing, x, y, z, w, h, scene = 0) {
  const side = facing === '+x' || facing === '-x', sign = facing[0] === '+' ? 1 : -1;
  const B = (mat, a, b, out, width, height, depth) => side
    ? box(mat, x + sign * out, y + b, z - sign * a, depth, height, width)
    : box(mat, x + sign * a, y + b, z + sign * out, width, height, depth);
  B(M.glass, 0, 0, 0.012, w, h, 0.024);
  const edge = 0.055;
  for (const s of [-1, 1]) {
    B(M.trim, s * (w / 2 + edge / 2), 0, 0.025, edge, h + 2 * edge, 0.05);
    B(M.trim, 0, s * (h / 2 + edge / 2), 0.025, w, edge, 0.05);
  }
  B(M.trim, 0, -h / 2 - 0.065, 0.06, w + 0.16, 0.06, 0.12);
  patch(M.interior, x + (side ? sign * 0.026 : 0), y, z + (side ? 0 : sign * 0.026), w, h, facing, [(scene % 2) * 128, Math.floor(scene / 2) * 128, 128, 128]);
}
