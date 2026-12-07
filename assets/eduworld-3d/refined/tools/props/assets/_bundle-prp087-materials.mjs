import { PALETTE, WOODS, woodTexture, paintTexture, concreteTexture, drawing } from '../../style.mjs';
import sharp from 'sharp';

// Each entry was checked independently against that original GLB's material
// factors AND COLOR_0. Originals store linear vertex colors; these are sRGB.
export const ORIGINAL_COLORS = {
  'path-stairs-001': { cream: [255, 248, 223] },
  'path-stairs-002': { cream: [255, 248, 223] },
  'path-stairs-003': { cream: [255, 248, 223], landing: [223, 233, 233] },
  'path-boardwalk-001': { wood: [201, 152, 99], cream: [255, 248, 223] },
  'path-boardwalk-002': { wood: [201, 152, 99], cream: [255, 248, 223] },
  'path-boardwalk-003': { wood: [201, 152, 99], cream: [255, 248, 223] },
};

const hex = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const dark = hex(PALETTE.charcoal), sand = hex(PALETTE.sand), steel = hex(PALETTE.steel);

export const REGIONS = {
  plank: [0, 0, 512, 112],
  slow: [0, 128, 256, 64],
  walk: [256, 128, 256, 64],
  lookout: [0, 192, 256, 64],
  caution: [256, 192, 256, 64],
  plate: [0, 256, 96, 96],
  sleeve: [96, 256, 64, 96],
  endgrain: [160, 256, 192, 80],
  id: [352, 256, 160, 80],
  tread: [0, 368, 512, 128],
};

async function atlas(colors) {
  const wood = hex(colors.wood || ORIGINAL_COLORS['path-boardwalk-001'].wood), cream = hex(colors.cream);
  let art = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${cream}"/>`;
  art += `<rect width="512" height="112" fill="${wood}"/>`;
  for (let i = 0; i < 18; i++) {
    const y = 4 + i * 6;
    art += `<path d="M0 ${y} Q85 ${y - 3} 170 ${y + 1} T340 ${y - 1} T512 ${y}" fill="none" stroke="#866039" stroke-width="${i % 4 === 0 ? 1.1 : 0.6}" opacity=".25"/>`;
  }
  art += `<path d="M168 65q25-11 50 0q-25 11-50 0m8 0q16-6 32 0q-16 6-32 0" fill="none" stroke="#805a35" stroke-width=".8" opacity=".22"/>`;
  for (const x of [16, 496]) for (const y of [26, 86]) {
    art += `<circle cx="${x}" cy="${y}" r="3.4" fill="#997145"/><circle cx="${x}" cy="${y}" r="2.5" fill="${steel}"/><path d="M${x - 1.5} ${y + 1.5}l3-3" stroke="${dark}" stroke-width="1"/>`;
  }
  const sign = (x, y, text, small, icon) => {
    art += `<g transform="translate(${x} ${y})"><rect width="256" height="64" rx="9" fill="${cream}"/><rect x="3" y="3" width="250" height="58" rx="7" fill="none" stroke="${sand}" stroke-width="2"/>`;
    if (icon === 'wave') art += `<path d="M15 37q9-12 18 0t18 0m-36 11q9-12 18 0t18 0" stroke="#789390" stroke-width="3" fill="none"/>`;
    else art += `<path d="M17 43L32 14L47 43Z" stroke="#ad8956" stroke-width="2.5" fill="none"/><path d="M32 24v9m0 5v1" stroke="#ad8956" stroke-width="3"/>`;
    art += `<text x="150" y="${small ? 30 : 42}" fill="${dark}" font-size="${small ? 24 : 29}" text-anchor="middle" font-family="WenQuanYi Zen Hei">${text}</text>`;
    if (small) art += `<text x="150" y="49" fill="#85745e" font-size="12" text-anchor="middle" font-family="WenQuanYi Zen Hei">${small}</text>`;
    art += '</g>';
  };
  sign(0, 128, '천천히', '안전한 한 걸음', 'step');
  sign(256, 128, '수변 산책로', '함께 걷는 길', 'wave');
  sign(0, 192, '전망 쉼터', '잠깐 쉬어 가요', 'wave');
  sign(256, 192, '발밑 조심', '', 'step');
  art += `<g transform="translate(0 256)"><rect x="4" y="3" width="88" height="90" rx="9" fill="${steel}"/><rect x="10" y="9" width="76" height="78" rx="5" fill="none" stroke="#9b9e9f" stroke-width="1.4"/>`;
  for (const x of [22, 74]) for (const y of [23, 73]) art += `<circle cx="${x}" cy="${y}" r="6" fill="#92989b"/><path d="M${x - 3} ${y}h6m-3-3v6" stroke="#e7e7df" stroke-width="1.5"/>`;
  art += `</g><g transform="translate(96 256)"><rect width="64" height="96" fill="${cream}"/><path d="M4 0v96M60 0v96" stroke="#c8bb98" stroke-width="2"/><circle cx="32" cy="48" r="5" fill="${steel}"/><path d="M29 48h6" stroke="${dark}"/></g>`;
  art += `<g transform="translate(160 256)"><rect width="192" height="80" fill="${wood}"/>`;
  for (let r = 7; r < 100; r += 8) art += `<ellipse cx="96" cy="40" rx="${r * 1.7}" ry="${r}" fill="none" stroke="#8f693e" stroke-width="1.1" opacity=".27"/>`;
  art += `</g><g transform="translate(352 256)"><rect width="160" height="80" rx="5" fill="${cream}"/><rect x="5" y="5" width="150" height="70" rx="4" fill="none" stroke="${sand}"/><text x="80" y="34" text-anchor="middle" fill="${dark}" font-family="WenQuanYi Zen Hei" font-size="18">시설 점검</text><text x="80" y="61" text-anchor="middle" fill="#89775e" font-family="sans-serif" font-size="20">P · 087</text></g>`;
  art += `<g transform="translate(0 368)"><rect width="512" height="128" fill="${cream}"/><path d="M12 97H500M12 108H500" stroke="#c5b998" stroke-width="2"/><path d="M12 95H500M12 106H500" stroke="#fffbed" stroke-width="1.2"/><path d="M171 0v92m170-92v92" stroke="#cabea0" stroke-width="1" opacity=".6"/>`;
  for (let i = 0; i < 160; i++) art += `<circle cx="${(i * 79) % 512}" cy="${(i * 31) % 128}" r=".6" fill="#b7ab8e" opacity=".11"/>`;
  art += `</g></svg>`;
  return drawing(art, 512, 512);
}

export async function makeMaterials(short) {
  const colors = ORIGINAL_COLORS[short];
  if (!colors) throw new Error(`Unexpected prp087 model: ${short}`);
  if (colors.wood) {
    return {
      materials: [
        { name: 'Original warm tan wood - boards and posts', texture: 0 },
        { name: 'Original cream handrails', texture: 1 },
        { name: 'Shared wood joinery, screw heads and Korean signs', texture: 2 },
        { name: 'Galvanized fasteners', color: [...PALETTE.steel.map(v => v / 255), 1] },
      ],
      textures: [await woodTexture({ base: colors.wood, grain: WOODS.oak.grain }, { seed: 87, size: 256, marks: true }), await paintTexture(colors.cream, { seed: 87, size: 128, chips: 1 }), await atlas(colors)],
    };
  }
  return {
    materials: [
      { name: 'Original warm cream precast stair', texture: 0 },
      { name: 'Original pale blue grey landing', texture: colors.landing ? 2 : 0 },
      { name: 'Shared tread grooves and Korean safety labels', texture: 1 },
      { name: 'Recessed stone joints', color: colors.cream.map(v => v / 255 * 0.84).concat(1) },
      { name: 'Small metal fixing heads', color: [...PALETTE.steel.map(v => v / 255), 1] },
    ],
    textures: [await cleanStone(colors.cream, 256), await atlas(colors), ...(colors.landing ? [await cleanStone(colors.landing, 128)] : [])],
  };
}

async function cleanStone(color, size) {
  const source = await concreteTexture(color, { seed: 87, size });
  return {
    mime: 'image/jpeg',
    data: await sharp(source.data).linear([0.3, 0.3, 0.3], color.map(v => v * 0.7)).jpeg({ quality: 88 }).toBuffer(),
  };
}
