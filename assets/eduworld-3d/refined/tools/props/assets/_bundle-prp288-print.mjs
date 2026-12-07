import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { decal } from '../../kit.mjs';

const hex = c => '#' + c.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const P = Object.fromEntries(Object.entries(PALETTE).map(([k, c]) => [k, hex(c)]));
export const CELLS = {
  title: [0, 0, 256, 64], circleTitle: [256, 0, 256, 64],
  task: [0, 64, 256, 160], circleTask: [256, 64, 256, 160],
  care: [0, 224, 256, 64], inventory: [256, 224, 128, 64],
  peg: [384, 224, 64, 64], screw: [448, 224, 64, 64],
  columns: [0, 288, 512, 48], rows: [0, 336, 48, 176],
  clock: [48, 336, 176, 176], rule: [224, 336, 288, 56],
  glyphs: [224, 392, 288, 120],
};

function atlas() {
  const out = [`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${P.ivory}"/>`];
  const text = (x, y, value, size = 24, color = P.charcoal) => `<text x="${x}" y="${y}" font-family="Noto Sans CJK KR,WenQuanYi Zen Hei,sans-serif" text-anchor="middle" font-size="${size}" fill="${color}">${value}</text>`;
  const cell = (name, body, bg = P.ivory) => {
    const [x, y, w, h] = CELLS[name];
    out.push(`<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" fill="${bg}"/>${body}</g>`);
  };
  cell('title', `<rect x="4" y="4" width="248" height="56" rx="9" fill="none" stroke="${P.brass}" stroke-width="2"/>` + text(128, 43, '지오보드', 35));
  cell('circleTitle', `<rect x="4" y="4" width="248" height="56" rx="9" fill="none" stroke="${P.sky}" stroke-width="2"/>` + text(128, 43, '원형 지오보드', 29));
  const task = circular => `<rect x="5" y="5" width="246" height="150" rx="9" fill="none" stroke="${P.brass}" stroke-width="2"/>` +
    text(128, 33, '도형을 만들어요', 25) +
    (circular ? `<circle cx="77" cy="88" r="36" fill="none" stroke="${P.sky}" stroke-width="2"/><path d="m77 52 31 54H46Z" stroke="${P.clay}" stroke-width="4" fill="none"/>` : `<path d="M26 108h66V58H26Z" stroke="${P.teal}" stroke-width="4" fill="none"/><path d="m143 108 36-56 36 56Z" stroke="${P.clay}" stroke-width="4" fill="none"/>`) +
    text(circular ? 178 : 128, circular ? 90 : 143, circular ? '삼각형' : '고무줄로 이어요', circular ? 20 : 17);
  cell('task', task(false)); cell('circleTask', task(true));
  cell('care', text(128, 26, '놀이가 끝나면 정리해요', 20) + text(128, 49, '수학 교구 · 깨끗이 사용해요', 16));
  cell('inventory', text(64, 25, '수학 교구', 18) + text(64, 49, 'GEO · 01', 17));
  // White cells can be tinted to the source fitting colour without a paper halo.
  cell('peg', '<circle cx="32" cy="32" r="20" fill="none" stroke="#dbdbdb" stroke-width="2"/><path d="M25 32h14" stroke="#b0b0b0" stroke-width="3" stroke-linecap="round"/>', '#ffffff');
  cell('screw', '<circle cx="32" cy="32" r="23" fill="none" stroke="#bebebe" stroke-width="3"/><path d="M20 32h24m-12-12v24" stroke="#777777" stroke-width="5" stroke-linecap="round"/>', '#ffffff');
  cell('columns', ['1', '2', '3', '4', '5'].map((n, i) => text(38 + i * 109, 33, n, 25, P.brass)).join(''));
  cell('rows', ['A', 'B', 'C', 'D', 'E'].map((n, i) => text(24, 23 + i * 36, n, 22, P.brass)).join(''));
  cell('clock', Array.from({ length: 12 }, (_, i) => {
    const angle = i * Math.PI / 6, x = 88 + Math.sin(angle) * 71, y = 88 - Math.cos(angle) * 71;
    return text(x, y + 7, String(i || 12), 18, P.brass);
  }).join(''));
  cell('rule', text(144, 35, '삼각형 · 사각형', 26, P.charcoal));
  cell('glyphs', [...Array.from({ length: 12 }, (_, i) => String(i + 1)), 'A', 'B', 'C', 'D', 'E'].map((value, i) =>
    text(24 + (i % 6) * 48, 29 + Math.floor(i / 6) * 40, value, 27, '#909090')).join(''), '#ffffff');
  return out.join('') + '</svg>';
}

export function stamp(material, name, x, y, z, w, h, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing), [u, v, tw, th] = CELLS[name];
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (u + 0.7 + part.uvs[i] * (tw - 1.4)) / 512;
    part.uvs[i + 1] = (v + 0.7 + part.uvs[i + 1] * (th - 1.4)) / 512;
  }
  return part;
}

export function glyph(material, value, x, y, z, facing = '+z', size = 0.021) {
  const index = typeof value === 'number' ? value - 1 : 12 + value.charCodeAt(0) - 65;
  const u = 224 + (index % 6) * 48, v = 392 + Math.floor(index / 6) * 40;
  const part = decal(material, x, y, z, size * 1.2, size, facing);
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (u + 0.7 + part.uvs[i] * 46.6) / 512;
    part.uvs[i + 1] = (v + 0.7 + part.uvs[i + 1] * 38.6) / 512;
  }
  return part;
}

// Neutral finish maps are reused byte for byte by all three models. Material
// factors carry the independently sampled source colours rather than a palette substitution.
export async function textures() {
  const neutral = [255, 255, 255];
  return [
    await woodTexture({ ...WOODS.oak, base: neutral, grain: WOODS.oak.grain * 0.65 }, { size: 128, seed: 288, marks: true }),
    await paintTexture(neutral, { size: 128, seed: 288, chips: 1 }),
    await metalTexture(neutral, { size: 64, seed: 288 }),
    await drawing(atlas(), 512, 512),
  ];
}
