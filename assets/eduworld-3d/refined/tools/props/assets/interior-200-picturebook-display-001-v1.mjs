// Original layout: closed birch carcass, three horizontal boards, two 17-degree
// display trays and their retaining lips. Front is +z; all dimensions are metres.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const rgb = (key) => `rgb(${PALETTE[key].join(',')})`;
const rgba = (key) => [...PALETTE[key].map((v) => v / 255), 1];
const WOOD = 0, MINT = 1, PAPER = 2, COVERS = 3, LABELS = 4;
const METAL = 5, RUBBER = 6, EDGE = 7;
const small = { seg: 1, res: 2, uv: 0.45 };

function atlas(part, index, columns = 2, rows = 2) {
  const col = index % columns, row = Math.floor(index / columns);
  // Half-pixel inset keeps adjacent cover colours out of mipmapped edges.
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = (col + 0.006 + part.uvs[i] * 0.988) / columns;
    part.uvs[i + 1] = (row + 0.006 + part.uvs[i + 1] * 0.988) / rows;
  }
  return part;
}

function coverStock(part, index) {
  // The margin of each illustrated tile is also the cloth colour of its cover.
  const u = ((index % 2) * 128 + 2) / 256;
  const v = (Math.floor(index / 2) * 128 + 2) / 256;
  for (let i = 0; i < part.uvs.length; i += 2) {
    part.uvs[i] = u;
    part.uvs[i + 1] = v;
  }
  return part;
}

function book(w, length, thickness, tile, pose) {
  const cover = 0.0022, made = [];
  for (const y of [cover / 2, thickness - cover / 2]) {
    made.push(coverStock(box(COVERS, 0, y, 0, w, cover, length), tile));
  }
  made.push(box(PAPER, 0.001, thickness / 2, 0,
    w - 0.006, thickness - cover * 2, length - 0.006, { uv: 0.12 }));
  made.push(coverStock(box(COVERS, -w / 2 + 0.002, thickness / 2, 0,
    0.004, thickness, length), tile));
  made.push(atlas(decal(COVERS, 0, thickness + 0.0004, 0,
    w - 0.001, length - 0.001, 'up'), tile));
  const spine = decal(COVERS, -w / 2 - 0.00015, thickness / 2, 0,
    Math.min(0.10, length * 0.55), thickness * 0.65, '-x');
  // Reuse the large cover title for its bound spine, with no extra texture.
  for (let i = 0; i < spine.uvs.length; i += 2) {
    spine.uvs[i] = 0.14 + spine.uvs[i] * 0.72;
    spine.uvs[i + 1] = 0.075 + spine.uvs[i + 1] * 0.17;
  }
  made.push(atlas(spine, tile));
  for (const part of made) transform(part, pose);
}

function label(tile, x, y, z, w, h, facing = '+z') {
  return atlas(decal(LABELS, x, y, z, w, h, facing), tile);
}

function coversSvg() {
  const c = rgb;
  const tile = (x, y, bg, title, art) => `<g transform="translate(${x} ${y})">
    <rect width="128" height="128" fill="${c(bg)}"/>
    <rect x="6" y="6" width="116" height="116" rx="6" fill="none" stroke="${c('ivory')}" stroke-width="2"/>
    <text x="64" y="28" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" font-weight="bold" fill="${c('navy')}">${title}</text>
    ${art}<path d="M52 113h24" stroke="${c('navy')}" stroke-width="2"/>
    </g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    ${tile(0, 0, 'peach', '숲속 산책', `
      <path d="M18 101Q64 76 110 101V105H18Z" fill="${c('sage')}"/>
      <path d="M37 92V54M86 92V49" stroke="${c('clay')}" stroke-width="6"/>
      <circle cx="37" cy="59" r="20" fill="${c('sage')}"/><circle cx="86" cy="55" r="23" fill="${c('teal')}"/>
      <path d="M54 103Q66 86 74 104" fill="${c('ivory')}"/>
      <circle cx="64" cy="87" r="9" fill="${c('ivory')}"/>
      <path d="M59 81L56 73M68 80L73 73" stroke="${c('ivory')}" stroke-width="5"/>
      <circle cx="61" cy="86" r="1.5" fill="${c('navy')}"/><circle cx="68" cy="86" r="1.5" fill="${c('navy')}"/>`)}
    ${tile(128, 0, 'sky', '고래의 꿈', `
      <circle cx="94" cy="48" r="10" fill="${c('butter')}"/>
      <path d="M15 97Q29 89 43 97T71 97T99 97T127 97V107H15Z" fill="${c('ivory')}"/>
      <path d="M24 76Q21 54 52 56Q80 54 86 76L103 66L100 87L86 85Q47 112 24 76Z" fill="${c('teal')}"/>
      <path d="M45 56Q41 42 34 46M45 56Q48 40 57 46" fill="none" stroke="${c('ivory')}" stroke-width="3" stroke-linecap="round"/>
      <circle cx="34" cy="73" r="2" fill="${c('navy')}"/>
      <path d="M47 84Q59 89 69 80" fill="none" stroke="${c('ivory')}" stroke-width="3"/>`)}
    ${tile(0, 128, 'sage', '우리 동네', `
      <circle cx="95" cy="48" r="10" fill="${c('butter')}"/>
      <path d="M15 98H113" stroke="${c('ivory')}" stroke-width="8"/>
      <path d="M23 92V64H53V92Z" fill="${c('peach')}"/><path d="M18 64L38 47L58 64Z" fill="${c('clay')}"/>
      <path d="M65 92V57H99V92Z" fill="${c('ivory')}"/><path d="M61 57L82 41L103 57Z" fill="${c('teal')}"/>
      <path d="M33 92V77H43V92M76 92V75H87V92" fill="${c('navy')}"/>
      <path d="M29 69H36V75H29ZM43 69H49V75H43ZM73 63H80V69H73ZM86 63H93V69H86Z" fill="${c('sky')}"/>`)}
    ${tile(128, 128, 'lilac', '달 토끼', `
      <circle cx="82" cy="61" r="25" fill="${c('butter')}"/>
      <path d="M20 101Q64 87 109 101V106H20Z" fill="${c('sky')}"/>
      <ellipse cx="52" cy="87" rx="17" ry="15" fill="${c('ivory')}"/>
      <ellipse cx="46" cy="62" rx="5" ry="17" transform="rotate(-12 46 62)" fill="${c('ivory')}"/>
      <ellipse cx="59" cy="61" rx="5" ry="17" transform="rotate(10 59 61)" fill="${c('ivory')}"/>
      <circle cx="52" cy="77" r="13" fill="${c('ivory')}"/>
      <circle cx="48" cy="76" r="1.5" fill="${c('navy')}"/><circle cx="57" cy="76" r="1.5" fill="${c('navy')}"/>
      <circle cx="25" cy="48" r="2" fill="${c('ivory')}"/><circle cx="104" cy="37" r="2" fill="${c('ivory')}"/>`)}
  </svg>`;
}

function labelsSvg() {
  const titles = ['그림책', '함께 읽어요', '오늘의 이야기', '도서관 · 081'];
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">${titles.map((text, i) => {
    const x = (i % 2) * 128, y = Math.floor(i / 2) * 64;
    return `<g transform="translate(${x} ${y})"><rect width="128" height="64" fill="${rgb('ivory')}"/>
      <rect x="4" y="5" width="120" height="54" rx="8" fill="none" stroke="${rgb('teal')}" stroke-width="2"/>
      <text x="64" y="39" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i === 0 ? 24 : 17}" font-weight="bold" fill="${rgb('navy')}">${text}</text></g>`;
  }).join('')}</svg>`;
}

export default async function make({ w: W, d: D, h: H }) {
  const sx = W / 1.05, sy = H / 1.05, sz = D / 0.35;
  // The single requested catalogue row is 1.05 x .35 x 1.05. This guard keeps
  // carefully fitted books and joinery from silently being used for another row.
  if (Math.abs(sx - 1) + Math.abs(sy - 1) + Math.abs(sz - 1) > 1e-6) {
    throw new Error('This picturebook-display layout is fitted to its catalogue row.');
  }

  // Full-height sides, solid rear, base, middle board and top: original positions.
  for (const sign of [-1, 1]) {
    roundedBox(WOOD, sign * 0.5015, 0.529, 0, 0.045, 1.042, D,
      0.01, { seg: 2, res: 0.32, uv: 0.7 });
  }
  roundedBox(WOOD, 0, 0.525, -0.1485, 0.96, 1.005, 0.045,
    0.006, { seg: 1, res: 0.26, uv: 0.8 });
  roundedBox(WOOD, 0, 0.0285, 0, W, 0.033, D,
    0.011, { seg: 2, res: 0.32, uv: 0.7 });
  roundedBox(WOOD, 0, 0.525, 0, 0.96, 0.045, D,
    0.01, { seg: 2, res: 0.32, uv: 0.7 });
  roundedBox(WOOD, 0, 1.0275, 0, W, 0.045, D,
    0.012, { seg: 2, res: 0.32, uv: 0.7 });

  // Pale solid-wood edge bands, plus a slightly recessed rear assembly seam.
  for (const y of [0.03, 0.525, 1.0275]) {
    roundedBox(EDGE, 0, y, 0.173, 0.946, 0.012, 0.0035, 0.0015, small);
  }
  for (const sign of [-1, 1]) {
    box(EDGE, sign * 0.5015, 0.53, 0.174, 0.019, 0.976, 0.002);
  }
  box(EDGE, 0, 0.525, -0.172, 0.003, 0.955, 0.003);
  for (const y of [0.095, 0.955]) {
    roundedBox(WOOD, 0, y, -0.1729, 0.92, 0.024, 0.004, 0.0018, small);
  }

  // Matching shallow sloping trays and the original tall front retaining lips.
  for (const [tier, y] of [0.18, 0.48].entries()) {
    transform(roundedBox(WOOD, 0, 0, 0, 0.978, 0.035, 0.30,
      0.008, { seg: 1, res: 0.34, uv: 0.55 }), { rotX: 17, move: [0, y, 0] });
    const lipY = y - 0.025;
    roundedBox(MINT, 0, lipY, 0.16, 0.978, 0.08, 0.025, 0.008,
      { seg: 1, res: 0.40, uv: 0.45 });
    roundedBox(EDGE, 0, lipY + 0.037, 0.16, 0.95, 0.006, 0.026,
      0.002, small);
    // Recessed label holders and tiny brass-coloured attachment pins.
    roundedBox(METAL, 0, lipY - 0.001, 0.173, 0.269, 0.062, 0.003,
      0.003, small);
    label(tier, 0, lipY - 0.001, 0.1747, 0.257, 0.054);
    for (const x of [-0.437, 0.437]) {
      cylinder(METAL, x, lipY, 0.1727, 0.0035, 0.0015,
        { axis: 'z', seg: 6, res: 1 });
    }
  }

  // Three varied picturebooks lie on the lower tray. The original upper
  // tray stays beneath the middle board, with its retaining lip exposed.
  [-0.313, 0, 0.305].forEach((x, i) => {
    book([0.243, 0.255, 0.225][i], [0.22, 0.235, 0.211][i], 0.02,
      [0, 1, 3][i], { rotX: 17, rotY: [2, -3, 3][i], move: [x, 0.1975, 0.003] });
  });

  // Upper open shelf remains open: two face-out titles and a small tidy stack.
  for (const [x, width, height, tile] of [[-0.302, 0.23, 0.31, 2], [-0.031, 0.237, 0.349, 1]]) {
    book(width, height, 0.023, tile,
      { rotX: 81, move: [x, 0.552 + height * 0.49385, 0.065 - height * 0.07822] });
  }
  for (let i = 0; i < 3; i++) {
    book(0.188 - i * 0.006, 0.247 - i * 0.008, 0.023, [3, 0, 1][i],
      { rotY: [87, 92, 89][i], move: [0.301 + [0, -0.006, 0.004][i], 0.548 + i * 0.0235, 0.005] });
  }

  // Low folded bookends keep the face-out titles in place; the feet sit on
  // the middle board and the upright flanges touch the outside cover edges.
  for (const sign of [-1, 1]) {
    const x = sign < 0 ? -0.426 : 0.101;
    roundedBox(MINT, x, 0.59, 0.005, 0.008, 0.083, 0.104, 0.003, small);
    box(MINT, x - sign * 0.024, 0.550, 0.005, 0.053, 0.004, 0.104);
  }
  label(2, 0.14, 0.797, -0.1257, 0.27, 0.079);
  // Side-facing category plate reads from the aisle as well as the front.
  box(MINT, 0.523, 0.795, 0.015, 0.003, 0.082, 0.189);
  label(0, 0.5247, 0.795, 0.015, 0.18, 0.070, '+x');

  // Small inset screw heads and slots, visible on both sides without changing width.
  for (const sign of [-1, 1]) for (const y of [0.105, 0.945]) for (const z of [-0.10, 0.10]) {
    cylinder(METAL, sign * 0.524, y, z, 0.0045, 0.002,
      { axis: 'x', seg: 6, res: 1 });
    box(RUBBER, sign * 0.52485, y, z, 0.0003, 0.001, 0.005);
  }
  roundedBox(WOOD, -0.315, 0.103, -0.1729, 0.13, 0.051, 0.004,
    0.0018, small);
  label(3, -0.315, 0.103, -0.175, 0.12, 0.044, '-z');

  // Four inset non-slip pads carry the base exactly on y = 0.
  for (const x of [-0.473, 0.473]) for (const z of [-0.122, 0.122]) {
    roundedBox(RUBBER, x, 0.006, z, 0.065, 0.012, 0.062, 0.004, small);
  }

  return {
    materials: [
      { name: 'Matte birch panels', texture: 0 },
      { name: 'Mint retaining lips', texture: 1 },
      { name: 'Ivory page edges', texture: 4 },
      { name: 'Illustrated picturebook jackets', texture: 2 },
      { name: 'Korean shelf labels', texture: 3 },
      { name: 'Brushed fasteners and label holders', texture: 5 },
      { name: 'Quiet charcoal rubber', color: rgba('charcoal') },
      { name: 'Light birch edge banding', texture: 0, color: rgba('ivory') },
    ],
    textures: [
      await woodTexture('birch', { size: 256, seed: 81, marks: false }),
      await paintTexture(PALETTE.mint, { size: 128, seed: 81, chips: 0.999 }),
      await drawing(coversSvg(), 256, 256),
      await drawing(labelsSvg(), 256, 128),
      await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128"><rect width="256" height="128" fill="${rgb('ivory')}"/>${Array.from({ length: 32 }, (_, i) => `<path d="M0 ${i * 4 + 2}H256" stroke="${rgb('sand')}" stroke-width="0.5" opacity="0.48"/>`).join('')}</svg>`, 256, 128),
      await metalTexture(PALETTE.steel, { size: 128 }),
    ],
  };
}
