// Identical small material maps and one opaque print atlas shared by all six props.
import { PALETTE as P, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { decal } from '../../kit.mjs';

export const M = { wood: 0, top: 1, paint: 2, trim: 3, dark: 4, steel: 5, paper: 6, print: 7, accent: 8, rubber: 9 };
export const A = {
  numbers: Array.from({ length: 6 }, (_, i) => [i * 80, 0, 80, 80]),
  cabinet: [0, 80, 256, 64], service: [256, 80, 256, 112],
  podium: [0, 144, 256, 112], notes: [256, 192, 192, 144],
  shelf: [[0, 256, 128, 32], [128, 256, 128, 32], [0, 288, 128, 32], [128, 288, 128, 32]],
  spines: Array.from({ length: 4 }, (_, i) => [i * 48, 336, 48, 128]),
  basket: [192, 336, 160, 112], screw: [448, 192, 32, 32], lock: [480, 192, 32, 32],
  vent: [352, 336, 160, 96], book: [0, 464, 192, 48], power: [352, 432, 160, 80],
  remote: [448, 224, 64, 112], cueCards: [192, 448, 160, 64],
  pages: [480, 0, 32, 80],
};
const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const text = (x, y, content, size = 18, color = P.navy, anchor = 'middle') =>
  `<text x="${x}" y="${y}" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="bold" fill="${hex(color)}" text-anchor="${anchor}">${content}</text>`;
function atlasSvg() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${hex(P.ivory)}"/>`;
  for (let i = 0; i < 6; i++) {
    const x = i * 80;
    s += `<rect x="${x + 2}" y="2" width="76" height="76" rx="10" fill="${hex(P.navy)}"/><rect x="${x + 11}" y="10" width="58" height="3" rx="1" fill="${hex(P.mint)}"/>`;
    s += text(x + 40, 47, String(i + 1).padStart(2, '0'), 31, P.ivory) + text(x + 40, 66, '기기', 13, P.ivory);
  }
  s += `<rect x="3" y="83" width="250" height="58" rx="9" fill="${hex(P.teal)}"/>`;
  s += text(128, 106, '기기 충전함', 22, P.ivory) + text(128, 128, '사용 후 제자리에', 15, P.ivory);
  s += `<rect x="260" y="84" width="248" height="104" rx="6" fill="${hex(P.cream)}" stroke="${hex(P.navy)}" stroke-width="2"/>`;
  s += text(384, 110, '충전 · 보관', 24) + text(384, 135, '전원을 끄고 정리해요', 16);
  s += text(384, 158, '통풍구를 막지 마세요', 15) + text(384, 180, '학교 공용 기기', 14, P.teal);
  s += `<rect x="5" y="149" width="246" height="102" rx="14" fill="${hex(P.teal)}"/>`;
  s += text(128, 181, '함께 듣고', 29, P.ivory) + text(128, 217, '서로 응원해요', 27, P.ivory);
  s += `<path d="M113 235h30" stroke="${hex(P.butter)}" stroke-width="4" stroke-linecap="round"/>`;
  s += `<rect x="259" y="195" width="186" height="138" rx="4" fill="${hex(P.ivory)}" stroke="${hex(P.sand)}" stroke-width="3"/>`;
  s += text(352, 223, '오늘의 발표', 23) + text(274, 249, '1. 인사하기', 16, P.navy, 'start') + text(274, 276, '2. 또박또박 말하기', 15, P.navy, 'start') + text(274, 304, '3. 질문 듣기', 16, P.navy, 'start');
  const labels = ['발표 자료', '준비물', '보관함', '정리해요'];
  A.shelf.forEach(([x, y, w, h], i) => {
    s += `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="5" fill="${hex(P.cream)}" stroke="${hex(P.teal)}" stroke-width="2"/>`;
    s += text(x + w / 2, y + 23, labels[i], 19);
  });
  [P.teal, P.blush, P.butter, P.sky].forEach((c, i) => {
    const x = i * 48;
    s += `<rect x="${x}" y="336" width="48" height="128" fill="${hex(c)}"/><path d="M${x + 4} 345h40M${x + 4} 454h40" stroke="${hex(P.ivory)}" stroke-width="3"/>`;
    s += `<rect x="${x + 8}" y="366" width="32" height="58" rx="3" fill="${hex(P.ivory)}"/>`;
    const title = ['발표', '자료', '이야기', '질문'][i];
    [...title].forEach((letter, j) => { s += text(x + 24, title.length === 3 ? 382 + j * 18 : 387 + j * 22, letter, title.length === 3 ? 17 : 19); });
  });
  s += `<rect x="192" y="336" width="160" height="112" fill="${hex(P.sand)}"/>`;
  for (let y = 340; y < 448; y += 8) s += `<path d="M192 ${y}h160" stroke="${hex(P.cream)}" stroke-width="3"/>`;
  for (let x = 196; x < 352; x += 10) s += `<path d="M${x} 336v112" stroke="${hex(WOODS.oak.base)}" stroke-width="2"/>`;
  s += `<rect x="232" y="370" width="80" height="40" rx="5" fill="${hex(P.ivory)}"/>` + text(272, 397, '준비물', 20);
  s += `<rect x="448" y="192" width="32" height="32" fill="${hex(P.steel)}"/><circle cx="464" cy="208" r="11" fill="${hex(P.warmGrey)}"/><path d="M457 208h14M464 201v14" stroke="${hex(P.charcoal)}" stroke-width="2"/>`;
  s += `<rect x="480" y="192" width="32" height="32" fill="${hex(P.steel)}"/><circle cx="496" cy="205" r="4" fill="${hex(P.charcoal)}"/><path d="M496 207v9" stroke="${hex(P.charcoal)}" stroke-width="4"/>`;
  s += `<rect x="352" y="336" width="160" height="96" rx="8" fill="${hex(P.navy)}"/>`;
  for (let y = 349; y < 425; y += 12) s += `<path d="M365 ${y}h134" stroke="${hex(P.charcoal)}" stroke-width="6" stroke-linecap="round"/><path d="M365 ${y - 3}h134" stroke="${hex(P.steel)}" stroke-width="1"/>`;
  s += `<rect x="0" y="464" width="192" height="48" fill="${hex(P.teal)}"/>` + text(96, 495, '우리 반 이야기', 24, P.ivory);
  s += `<rect x="352" y="432" width="160" height="80" rx="7" fill="${hex(P.cream)}"/>` + text(432, 454, '전원', 17);
  s += `<rect x="370" y="467" width="38" height="25" rx="5" fill="${hex(P.charcoal)}"/><rect x="426" y="464" width="57" height="29" rx="5" fill="${hex(P.navy)}"/><path d="M439 472v13m16-13v13m16-13v13" stroke="${hex(P.steel)}" stroke-width="3"/>`;
  s += `<rect x="448" y="224" width="64" height="112" fill="${hex(P.charcoal)}"/><circle cx="480" cy="243" r="8" fill="${hex(P.blush)}"/><circle cx="480" cy="276" r="17" fill="${hex(P.steel)}"/><circle cx="480" cy="276" r="9" fill="${hex(P.navy)}"/>`;
  for (const x of [466, 490]) for (const y of [307, 322]) s += `<rect x="${x - 6}" y="${y - 3}" width="12" height="6" rx="2" fill="${hex(P.ivory)}"/>`;
  s += `<rect x="192" y="448" width="160" height="64" fill="${hex(P.ivory)}"/><path d="M204 470h136m-136 16h104m-104 14h122" stroke="${hex(P.sand)}" stroke-width="2"/>` + text(272, 466, '발표 순서', 16);
  s += `<rect x="480" y="0" width="32" height="80" fill="${hex(P.ivory)}"/>`;
  for (let y = 5; y < 80; y += 6) s += `<path d="M480 ${y}h32" stroke="${hex(P.sand)}" stroke-width="1"/>`;
  return s + '</svg>';
}
export function print(rect, x, y, z, w, h, facing = '+z') {
  const part = decal(M.print, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  part.uvs = part.uvs.map((n, i) => (i % 2 ? v + n * rh : u + n * rw) / 512);
  return part;
}
export function screw(x, y, z, facing = '+z', size = .012) { return print(A.screw, x, y, z, size, size, facing); }

export async function materials({ paint, trim = P.teal, wood = 'oak', accent = P.butter }) {
  const linear = v => v / 255 <= .04045 ? v / 255 / 12.92 : Math.pow((v / 255 + .055) / 1.055, 2.4);
  const tint = c => [...c.map(linear), 1];
  const woodTint = WOODS[wood].base.map((v, i) => Math.min(1, linear(v) / linear(WOODS.birch.base[i])));
  return {
    materials: [
      { name: 'Warm wood grain', texture: 0, color: [...woodTint, 1] },
      { name: 'Birch worktop and shelf edges', texture: 0 },
      { name: 'Pastel powder coat', texture: 1, color: tint(paint) },
      { name: 'Teal hardware and edge trim', texture: 1, color: tint(trim) },
      { name: 'Vent and cable recess', color: tint(P.navy) },
      { name: 'Brushed hardware', texture: 2 },
      { name: 'Paper and book pages', texture: 1, color: tint(P.ivory) },
      { name: 'Korean print and useful details', texture: 3 },
      { name: 'Colour accent', texture: 1, color: tint(accent) },
      { name: 'Soft rubber feet and cable', color: tint(P.charcoal) },
    ],
    textures: [await woodTexture({ ...WOODS.birch, grain: .012 }, { size: 128, seed: 43 }),
      await paintTexture(P.white, { size: 128, seed: 43, chips: .997, under: P.cream }),
      await metalTexture(P.steel, { size: 64, seed: 43 }), await drawing(atlasSvg(), 512, 512)],
    bake: { strength: .45, far: .23 },
  };
}
