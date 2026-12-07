import { allParts, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import sharp from 'sharp';

export const M = { WOOD: 0, IVORY: 1, DOOR: 2, METAL: 3, RUBBER: 4, INSET: 5, PRINT: 6, PAPER: 7 };
export const small = { seg: 1, res: 5, uv: 0.7 };
export function soft(m, x, y, z, w, h, d, r = 0.006, extra = {}) {
  return roundedBox(m, x, y, z, w, h, d, r, { ...small, ...extra });
}
// Original vertex colors are linear glTF values; embedded images are sRGB.
// Converting here preserves each source hue in the game's sRGB texture loader.
const srgb = rgb => rgb.map(v => {
  const n = v / 255;
  return Math.round(255 * (n <= 0.0031308 ? 12.92 * n : 1.055 * n ** (1 / 2.4) - 0.055));
});
const rgba = rgb => [...rgb.map(v => v / 255), 1];
const labels = ['음료 코너', '컵 · 받침', '차 · 티백', '냅킨', '설탕 · 스틱', '깨끗이 사용해요', '비품 보관', '이동 전 잠금', '정리함', '01', '02', '03', '04', '05', '따뜻한 차', '사용 후 정리'];
async function quietPaint(rgb, seed) {
  const base = srgb(rgb), t = await paintTexture(base, { seed, size: 128, chips: 1 });
  return { mime: 'image/jpeg', data: await sharp(t.data).linear([0.3, 0.3, 0.3], base.map(v => v * 0.7)).jpeg({ quality: 90 }).toBuffer() };
}
export async function finishes(source) {
  const tiles = labels.map((text, i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 64;
    return `<g transform="translate(${x} ${y})"><rect width="256" height="64" fill="#f8f4e8"/><rect x="5" y="5" width="246" height="54" rx="9" fill="none" stroke="#b3a17d" stroke-width="2"/><text x="128" y="43" font-family="WenQuanYi Zen Hei" font-size="${text.length > 7 ? 27 : 31}" text-anchor="middle" fill="#5c6862">${text}</text></g>`;
  }).join('');
  return {
    materials: [
      { name: `Source warm wood ${source.wood}`, texture: 0 },
      { name: `Source ivory ${source.ivory}`, texture: 1 },
      { name: `Source door ${source.door}`, texture: 2 },
      { name: `Source hardware ${source.metal}`, texture: 3 },
      { name: 'Source caster rubber', color: rgba(source.rubber || [57, 80, 84]) },
      { name: 'Recessed door routing', color: rgba(source.door.map(n => n * 0.84)) },
      { name: 'Shared Korean label atlas', texture: 4 },
      { name: 'Napkin and cup ceramic', color: rgba(PALETTE.ivory) },
    ],
    textures: [
      await woodTexture({ base: srgb(source.wood), grain: WOODS.oak.grain * 0.3 }, { seed: 80, size: 128, marks: false }),
      await quietPaint(source.ivory, 81),
      await quietPaint(source.door, 82),
      await metalTexture(srgb(source.metal), { seed: 83, size: 64 }),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${tiles}</svg>`, 512, 512),
    ],
    bake: { strength: 0.29, far: 0.18 },
  };
}
export function print(tile, x, y, z, w, h, facing = '+z') {
  const p = decal(M.PRINT, x, y, z, w, h, facing);
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = ((tile % 2) * 256 + 3 + p.uvs[i] * 250) / 512;
    p.uvs[i + 1] = (Math.floor(tile / 2) * 64 + 3 + p.uvs[i + 1] * 58) / 512;
  }
  return p;
}
export function screw(x, y, z, facing = '+z', radius = 0.005) {
  // Tiny fasteners need only the visible round cap, plus a sharply legible slot.
  const frames = { '+z': [[1,0,0],[0,1,0],[0,0,1]], '-z': [[-1,0,0],[0,1,0],[0,0,-1]], '+x': [[0,0,-1],[0,1,0],[1,0,0]], '-x': [[0,0,1],[0,1,0],[-1,0,0]] };
  const [r, u, n] = frames[facing], c = [x,y,z];
  const positions = [...c], normals = [...n], uvs = [0.5,0.5], indices = [];
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
    positions.push(...c.map((v,k) => v + radius * (r[k] * ca + u[k] * sa)));
    normals.push(...n); uvs.push(0.5 + ca * 0.5, 0.5 + sa * 0.5);
    indices.push(0, i + 1, (i + 1) % 8 + 1);
  }
  allParts().push({ material: M.METAL, positions, normals, uvs, indices, decal: true, box: { min: c.map(v => v - radius), max: c.map(v => v + radius) } });
  const at = c.map((v,k) => v + n[k] * 0.0002);
  decal(M.RUBBER, ...at, radius * 1.2, radius * 0.23, facing);
}
export function keyLock(x, y, z) {
  screw(x, y, z, '+z', 0.009);
  decal(M.RUBBER, x, y - 0.002, z + 0.0003, 0.0024, 0.008, '+z');
}
export function pull(x, y, face, front, len = 0.15, width = 0.016) {
  const reach = front - face;
  for (const dy of [-len / 2, len / 2]) cylinder(M.METAL, x, y + dy, face + reach * 0.43, width * 0.4, reach * 0.8, { axis: 'z', seg: 8, res: 5 });
  cylinder(M.METAL, x, y, front - 0.008, 0.008, len + 0.014, { seg: 8, res: 5 });
}
export function routedDoor(x, y, face, w, h) {
  const ix = w / 2 - 0.034, iy = h / 2 - 0.038;
  for (const s of [-1, 1]) {
    decal(M.INSET, x + s * ix, y, face + 0.0006, 0.0022, h - 0.076, '+z');
    decal(M.INSET, x, y + s * iy, face + 0.0007, w - 0.068, 0.0022, '+z');
  }
}
export function cup(x, floor, z, radius = 0.037, height = 0.066) {
  // A hollow, tapered vessel: lip, inner wall and visible inner bottom.
  const profile = [[radius * 0.77, 0], [radius * 0.81, 0.004], [radius, height - 0.004], [radius * 0.98, height], [radius * 0.85, height], [radius * 0.68, 0.009], [0, 0.009]];
  lathe(M.PAPER, x, floor, z, profile, 12);
}
export function lathe(material, x, floor, z, profile, seg = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j], a = profile[Math.max(0, j - 1)], b = profile[Math.min(profile.length - 1, j + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    for (let i = 0; i <= seg; i++) {
      const angle = i / seg * Math.PI * 2, c = Math.cos(angle), s = Math.sin(angle);
      positions.push(x + c * r, floor + y, z + s * r);
      normals.push(c * dy / len, -dx / len, s * dy / len);
      uvs.push(i / seg, y / 0.1);
      if (j && i < seg) {
        const k = (j - 1) * (seg + 1) + i;
        indices.push(k, k + seg + 1, k + 1, k + 1, k + seg + 1, k + seg + 2);
      }
    }
  }
  allParts().push({ material, positions, normals, uvs, indices, box: { min: [x - Math.max(...profile.map(v => v[0])), floor, z - Math.max(...profile.map(v => v[0]))], max: [x + Math.max(...profile.map(v => v[0])), floor + Math.max(...profile.map(v => v[1])), z + Math.max(...profile.map(v => v[0]))] } });
}
export function napkins(x, floor, z, w = 0.15, d = 0.13) {
  soft(M.WOOD, x, floor + 0.008, z, w + 0.025, 0.016, d + 0.025, 0.005);
  for (let i = 0; i < 2; i++) soft(M.PAPER, x + i * 0.003, floor + 0.022 + i * 0.013, z - i * 0.004, w, 0.012, d, 0.003);
  decal(M.IVORY, x + 0.003, floor + 0.0411, z - 0.004, 0.0018, d - 0.014, 'up');
}
export function saucer(x, floor, z) {
  lathe(M.PAPER, x, floor, z, [[0,0.001],[0.045,0.001],[0.051,0.004],[0.05,0.008],[0.034,0.005],[0,0.005]], 12);
}
