import { decal } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';

const hex = (name) => '#' + PALETTE[name].map((v) => v.toString(16).padStart(2, '0')).join('');
export const paletteColor = (name) => [...PALETTE[name].map((v) => v / 255), 1];

const RECTS = {
  musicTitle: [0, 0, 256, 96], musicCare: [256, 0, 256, 96],
  artTitle: [0, 96, 256, 96], artSide: [256, 96, 256, 96],
  musicInventory: [0, 192, 256, 64], artInventory: [256, 192, 256, 64],
  screw: [0, 320, 64, 64], grip: [64, 320, 192, 64], latch: [256, 320, 128, 64],
  sea: [0, 384, 128, 128], flowers: [128, 384, 128, 128], tree: [256, 384, 128, 128],
};
for (let i = 1; i <= 8; i++) RECTS[`n${i}`] = [(i - 1) * 64, 256, 64, 64];

// Subrects have an opaque paper or hardware background; the room loader does not
// need transparency.  One atlas is reused byte-for-byte across all six models.
export async function atlasTexture() {
  const text = (x, y, value, size = 25, color = 'charcoal') =>
    `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${size}" fill="${hex(color)}">${value}</text>`;
  const tag = (x, y, w, h, first, second, accent) =>
    `<g transform="translate(${x} ${y})"><rect width="${w}" height="${h}" fill="${hex('ivory')}"/>` +
    `<rect x="5" y="5" width="${w - 10}" height="${h - 10}" rx="9" fill="none" stroke="${hex(accent)}" stroke-width="3"/>` +
    text(w / 2, h * 0.43, first, h > 70 ? 28 : 22) +
    text(w / 2, h * 0.77, second, h > 70 ? 17 : 14, 'navy') + '</g>';
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${hex('ivory')}"/>`;
  svg += tag(0, 0, 256, 96, '합주 단상', '음악실 · 안전하게 사용해요', 'sky');
  svg += tag(256, 0, 256, 96, '천천히 올라가요', '발밑을 살펴요', 'sand');
  svg += tag(0, 96, 256, 96, '화판 보관', '사용한 뒤 제자리에', 'sage');
  svg += tag(256, 96, 256, 96, '미술실', '우리의 그림 도구', 'peach');
  svg += tag(0, 192, 256, 64, '음악 교구', '단상 · 손잡이를 잡고 이동', 'sand');
  svg += tag(256, 192, 256, 64, '미술 교구', '화판 · 깨끗하게 보관해요', 'sand');
  for (let i = 1; i <= 8; i++) {
    const x = (i - 1) * 64;
    svg += `<g transform="translate(${x} 256)"><rect width="64" height="64" fill="${hex('ivory')}"/>` +
      `<rect x="7" y="7" width="50" height="50" rx="9" fill="${hex('cream')}" stroke="${hex('sand')}" stroke-width="2"/>` +
      text(32, 43, String(i).padStart(2, '0'), 29, 'navy') + '</g>';
  }
  svg += `<g transform="translate(0 320)"><rect width="64" height="64" fill="${hex('steel')}"/><circle cx="32" cy="32" r="26" fill="${hex('warmGrey')}"/><circle cx="30" cy="29" r="23" fill="${hex('steel')}"/><path d="M18 29h25M30 17v25" stroke="${hex('charcoal')}" stroke-width="4"/><path d="M18 16q13-8 26 1" fill="none" stroke="${hex('white')}" stroke-width="3"/></g>`;
  svg += `<g transform="translate(64 320)"><rect width="192" height="64" fill="${hex('steel')}"/><rect x="7" y="7" width="178" height="50" rx="21" fill="${hex('warmGrey')}"/><rect x="18" y="15" width="156" height="34" rx="16" fill="${hex('charcoal')}"/><path d="M32 20h128" stroke="${hex('navy')}" stroke-width="5" stroke-linecap="round"/><circle cx="10" cy="32" r="3" fill="${hex('charcoal')}"/><circle cx="182" cy="32" r="3" fill="${hex('charcoal')}"/></g>`;
  svg += `<g transform="translate(256 320)"><rect width="128" height="64" fill="${hex('steel')}"/><rect x="10" y="8" width="108" height="48" rx="7" fill="${hex('warmGrey')}"/><rect x="42" y="12" width="44" height="40" rx="4" fill="${hex('steel')}"/><path d="M64 14v36M18 32h12M98 32h12" stroke="${hex('charcoal')}" stroke-width="3"/></g>`;
  svg += `<g transform="translate(0 384)"><rect width="128" height="128" fill="${hex('white')}"/><rect x="8" y="8" width="112" height="91" rx="3" fill="${hex('sky')}"/><circle cx="97" cy="29" r="12" fill="${hex('butter')}"/><path d="M8 74q18-15 36 0t36 0t40 0v25H8" fill="${hex('teal')}"/><path d="M58 31v41H29z" fill="${hex('ivory')}"/><path d="M61 40v32h25z" fill="${hex('peach')}"/><path d="M28 75h62l-10 10H38z" fill="${hex('navy')}"/>${text(64, 117, '푸른 바다', 14)}</g>`;
  svg += `<g transform="translate(128 384)"><rect width="128" height="128" fill="${hex('white')}"/><rect x="8" y="8" width="112" height="91" rx="3" fill="${hex('cream')}"/><path d="M35 86l6-43M65 85l-1-51M93 85l-2-36" stroke="${hex('sage')}" stroke-width="6"/><path d="M42 70Q20 50 22 70q6 15 18 7M65 60q24-18 25-2-2 12-24 13" fill="${hex('sage')}"/>`;
  for (const [x, y, c] of [[41, 38, 'blush'], [64, 29, 'peach'], [91, 43, 'blush']]) {
    svg += `<circle cx="${x - 8}" cy="${y}" r="10" fill="${hex(c)}"/><circle cx="${x + 8}" cy="${y}" r="10" fill="${hex(c)}"/><circle cx="${x}" cy="${y - 8}" r="10" fill="${hex(c)}"/><circle cx="${x}" cy="${y + 8}" r="10" fill="${hex(c)}"/><circle cx="${x}" cy="${y}" r="5" fill="${hex('butter')}"/>`;
  }
  svg += `${text(64, 117, '우리 꽃밭', 14)}</g>`;
  svg += `<g transform="translate(256 384)"><rect width="128" height="128" fill="${hex('white')}"/><rect x="8" y="8" width="112" height="91" rx="3" fill="${hex('sky')}"/><path d="M8 89q50-22 112 0v10H8" fill="${hex('sage')}"/><path d="M59 85V42h10v43" fill="${hex('clay')}"/><circle cx="64" cy="42" r="24" fill="${hex('sage')}"/><circle cx="42" cy="54" r="20" fill="${hex('mint')}"/><circle cx="84" cy="53" r="20" fill="${hex('sage')}"/>${text(64, 117, '초록 나무', 14)}</g></svg>`;
  return drawing(svg, 512, 512);
}

export function sticker(material, key, x, y, z, w, h, facing) {
  const rect = RECTS[key];
  if (!rect) throw new Error(`Unknown prp066 atlas region ${key}`);
  const part = decal(material, x, y, z, w, h, facing);
  const [rx, ry, rw, rh] = rect;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (rx + 0.5 + part.uvs[i] * (rw - 1)) / 512;
    part.uvs[i + 1] = (ry + 0.5 + part.uvs[i + 1] * (rh - 1)) / 512;
  }
  return part;
}

export function verticalGrain(part) {
  for (let i = 0; i < part.normals.length / 3; i++) {
    if (Math.abs(part.normals[i * 3 + 1]) < 0.6) {
      const u = part.uvs[i * 2];
      part.uvs[i * 2] = part.uvs[i * 2 + 1];
      part.uvs[i * 2 + 1] = u;
    }
  }
  return part;
}
