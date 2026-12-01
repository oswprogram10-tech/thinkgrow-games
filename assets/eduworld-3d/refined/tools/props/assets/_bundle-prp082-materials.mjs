import { PALETTE, WOODS, paintTexture, woodTexture, metalTexture, drawing } from '../../style.mjs';

// Read independently from each original GLB's COLOR_0 attributes. The original
// material factors are white: these vertex values are the actual linear colour.
// Every entry deliberately records its own palette, even where values agree.
export const ORIGINALS = {
  'interior-200-pot-rack-003-v1': {
    hooks: 6, frame: [0.361307, 0.462077, 0.485150],
  },
  'interior-200-pot-rack-002-v1': {
    hooks: 5, frame: [0.361307, 0.462077, 0.485150],
  },
  'interior-200-dish-cabinet-001-v1': {
    doors: 2, handleOffset: 0.175,
    wood: [0.630757, 0.456411, 0.274677], ivory: [0.838799, 0.783538, 0.665387],
    frame: [0.361307, 0.462077, 0.485150], glass: [0.533276, 0.715693, 0.745404],
  },
  'interior-200-dish-cabinet-003-v1': {
    doors: 4, handleOffset: 0.084,
    wood: [0.630757, 0.456411, 0.274677], ivory: [0.838799, 0.783538, 0.665387],
    frame: [0.361307, 0.462077, 0.485150], glass: [0.533276, 0.715693, 0.745404],
  },
  'interior-200-dish-cabinet-002-v1': {
    doors: 3, handleOffset: 0.114666667,
    wood: [0.630757, 0.456411, 0.274677], ivory: [0.838799, 0.783538, 0.665387],
    frame: [0.361307, 0.462077, 0.485150], glass: [0.533276, 0.715693, 0.745404],
  },
};

export const M = { WOOD: 0, IVORY: 1, FRAME: 2, STEEL: 3, SEAL: 4, PRINT: 5, DISPLAY: 6, GLASS: 7, EDGE: 8 };
const linear = x => x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
const srgb = x => x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055;
const rgb = c => `rgb(${c.map(v => Math.round(v)).join(',')})`;
const fromLinear = c => rgb(c.map(v => srgb(v) * 255));
const neutral = [PALETTE.white[0], PALETTE.white[0], PALETTE.white[0]];
const neutralLight = linear(neutral[0] / 255);
const fact = (c, scale = 1) => [...c.map(v => v * scale / neutralLight), 1];

export const PRINTS = {
  rack: [0, 0, 256, 64], cabinet: [256, 0, 256, 64],
  plates: [0, 64, 128, 64], bowls: [128, 64, 128, 64],
  cups: [256, 64, 128, 64], linen: [384, 64, 128, 64],
  care: [0, 192, 256, 64], dry: [256, 192, 256, 64],
};
for (let i = 0; i < 6; i++) PRINTS[`n${i + 1}`] = [i * 64, 128, 64, 64];

async function printAtlas() {
  const ivory = rgb(PALETTE.ivory), sky = rgb(PALETTE.sky), ink = rgb(PALETTE.navy), teal = rgb(PALETTE.teal);
  const label = (x, y, w, text, size = 30) => `<rect x="${x + 3}" y="${y + 4}" width="${w - 6}" height="56" rx="10" fill="${ivory}" stroke="${teal}" stroke-width="2"/><text x="${x + w / 2}" y="${y + 43}" font-family="WenQuanYi Zen Hei" font-size="${size}" text-anchor="middle" fill="${ink}">${text}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${ivory}"/>
    ${label(0, 0, 256, '냄비 걸이', 36)}${label(256, 0, 256, '우리 식기장', 34)}
    ${['접시', '그릇', '컵', '정리함'].map((text, i) => label(i * 128, 64, 128, text)).join('')}
    ${[1, 2, 3, 4, 5, 6].map((n, i) => `<rect x="${i * 64 + 6}" y="134" width="52" height="52" rx="12" fill="${sky}"/><text x="${i * 64 + 32}" y="174" font-family="sans-serif" text-anchor="middle" font-size="34" font-weight="bold" fill="${ink}">${n}</text>`).join('')}
    ${label(0, 192, 256, '사용 후 제자리에', 24)}${label(256, 192, 256, '물기를 닦아 주세요', 24)}
  </svg>`, 512, 256);
}

// Opaque glass with a baked view of its stocked interior, rather than alpha.
// Shelves in this image align with the original's four physical shelf levels.
// All interior colours are derived from this asset's independently read palette.
async function displayTexture(row, original) {
  const n = original.doors, sx = 512 / row.w, sy = 512 / 1.62;
  const blend = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
  const wood = fromLinear(blend(original.wood, original.glass, 0.10));
  const cream = fromLinear(blend(original.ivory, original.glass, 0.04));
  const woodShadow = fromLinear(blend(original.wood.map(v => v * 0.75), original.glass, 0.12));
  const edge = fromLinear(original.ivory.map(v => v * 0.82));
  const ceramic = rgb(PALETTE.ivory), blue = rgb(PALETTE.sky), teal = rgb(PALETTE.teal);
  const ink = rgb(PALETTE.navy), white = rgb(PALETTE.white), sand = rgb(PALETTE.sand);
  const y = v => (1.66 - v) * sy;
  const x = (col, offset) => (col + 0.5) * 512 / n + offset * sx;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="384" height="512" viewBox="0 0 512 512" preserveAspectRatio="none"><defs>
    <linearGradient id="back" x2="0.8" y2="1"><stop stop-color="${woodShadow}"/><stop offset=".35" stop-color="${wood}"/><stop offset="1" stop-color="${wood}"/></linearGradient>
    <linearGradient id="ceramic"><stop stop-color="${sand}"/><stop offset=".23" stop-color="${ceramic}"/><stop offset=".78" stop-color="${white}"/><stop offset="1" stop-color="${sand}"/></linearGradient>
    <linearGradient id="blue"><stop stop-color="${teal}"/><stop offset=".30" stop-color="${blue}"/><stop offset=".82" stop-color="${blue}"/><stop offset="1" stop-color="${teal}"/></linearGradient>
    <linearGradient id="glass"><stop stop-color="${fromLinear(original.glass)}" stop-opacity=".10"/><stop offset=".5" stop-color="${white}" stop-opacity=".02"/><stop offset="1" stop-color="${fromLinear(original.glass)}" stop-opacity=".08"/></linearGradient>
  </defs><rect width="512" height="512" fill="${wood}"/>`;
  const plates = (cx, base, diameter, count = 5) => {
    const rx = diameter * sx / 2, ry = 0.018 * sy;
    let out = `<ellipse cx="${cx + 2}" cy="${base + 3}" rx="${rx + 3}" ry="${ry + 2}" fill="${woodShadow}"/>`;
    for (let k = 0; k < count; k++) {
      const cy = base - k * 3.2;
      out += `<path d="M${cx - rx} ${cy - 3}q${rx} 13 ${rx * 2} 0v3q${-rx} 13 ${-rx * 2} 0z" fill="url(#ceramic)"/><ellipse cx="${cx}" cy="${cy - 3}" rx="${rx}" ry="${ry}" fill="${ceramic}" stroke="${edge}" stroke-width="1"/>`;
    }
    return out + `<ellipse cx="${cx}" cy="${base - (count - 1) * 3.2 - 3}" rx="${rx * 0.72}" ry="${ry * 0.68}" fill="none" stroke="${blue}" stroke-width="1.6"/>`;
  };
  const bowl = (cx, base, diameter, blueGlaze = false, count = 2) => {
    const rx = diameter * sx / 2, h = 0.075 * sy;
    let out = `<ellipse cx="${cx}" cy="${base + 3}" rx="${rx * .75}" ry="4" fill="${woodShadow}"/>`;
    for (let k = 0; k < count; k++) {
      const by = base - k * 7;
      out += `<path d="M${cx - rx} ${by - h}Q${cx - rx * .85} ${by + 1} ${cx} ${by}Q${cx + rx * .85} ${by + 1} ${cx + rx} ${by - h}Z" fill="url(#${blueGlaze ? 'blue' : 'ceramic'})" stroke="${edge}" stroke-width=".7"/><ellipse cx="${cx}" cy="${by - h}" rx="${rx}" ry="${h * .20}" fill="${cream}" stroke="${ceramic}" stroke-width="2.2"/><path d="M${cx - rx * .8} ${by - h * .5}Q${cx} ${by - h * .17} ${cx + rx * .8} ${by - h * .5}" fill="none" stroke="${blueGlaze ? ceramic : blue}" stroke-width="2"/>`;
    }
    return out;
  };
  const cup = (cx, base, blueGlaze = false) => {
    const rx = .039 * sx, h = .10 * sy;
    return `<ellipse cx="${cx}" cy="${base + 2}" rx="${rx * 1.25}" ry="4" fill="${woodShadow}"/><path d="M${cx + rx * .8} ${base - h * .8}q${rx * 1.5} -5 ${rx * 1.4} ${h * .37}q-2 ${h * .45} ${-rx * 1.4} ${h * .29}" fill="none" stroke="${blueGlaze ? blue : ceramic}" stroke-width="4"/><path d="M${cx - rx} ${base - h}l2 ${h - 3}q${rx - 2} 6 ${rx * 2 - 4} 0l2 ${-h + 3}Z" fill="url(#${blueGlaze ? 'blue' : 'ceramic'})"/><ellipse cx="${cx}" cy="${base - h}" rx="${rx}" ry="4" fill="${edge}" stroke="${ceramic}" stroke-width="2"/><path d="M${cx - rx * .75} ${base - 10}h${rx * 1.5}" stroke="${blueGlaze ? ceramic : blue}" stroke-width="2"/>`;
  };
  for (let c = 0; c < n; c++) {
    const left = c * 512 / n, width = 512 / n;
    for (let r = 0; r < 4; r++) {
      const bottom = .045 + r * .41375, top = bottom + .41375;
      const by = y(bottom), ty = y(top), shelf = by - 2;
      svg += `<rect x="${left}" y="${ty}" width="${width}" height="${by - ty}" fill="url(#back)"/><path d="M${left} ${ty}h${width}v7h${-width + 9}v${by - ty - 15}l-9 8Z" fill="${woodShadow}"/><path d="M${left} ${shelf}l12 -14h${width - 24}l12 14Z" fill="${cream}"/><rect x="${left}" y="${shelf}" width="${width}" height="6" fill="${cream}"/><path d="M${left + 2} ${shelf + 6}h${width - 4}" stroke="${edge}" stroke-width="1"/>`;
      const base = shelf - 10, wide = n === 2;
      if (r === 0) {
        svg += plates(x(c, wide ? -.13 : -.035), base, wide ? .24 : .19, 6 - c % 2);
        svg += cup(x(c, wide ? .16 : .085), base - 1, c % 2 === 1);
      } else if (r === 1) {
        svg += bowl(x(c, wide ? -.13 : -.015), base, wide ? .23 : .19, c % 2 === 0, 3);
        if (wide) svg += bowl(x(c, .15), base, .17, c % 2 === 1, 2);
      } else if (r === 2) {
        svg += cup(x(c, wide ? -.17 : -.062), base, c % 2 === 0);
        svg += cup(x(c, wide ? 0 : .055), base, false);
        if (wide) svg += cup(x(c, .17), base, c % 2 === 1);
      } else {
        svg += plates(x(c, wide ? -.13 : -.02), base, .20, 3);
        if (wide) svg += bowl(x(c, .15), base, .18, true, 1);
        else svg += cup(x(c, .085), base, c % 2 === 0);
      }
    }
    svg += `<rect x="${left}" width="${width}" height="512" fill="url(#glass)"/><path d="M${left + width * .35} 8L${left + width * .12} 92M${left + width * .43} 8L${left + width * .16} 113M${left + width * .94} 365L${left + width * .74} 436" fill="none" stroke="${white}" stroke-width="${Math.max(2, width * .022)}" stroke-opacity=".33"/>`;
  }
  return drawing(svg + '</svg>', 384, 512);
}

let shared;
async function commonTextures() {
  shared ??= Promise.all([
    woodTexture({ base: neutral, grain: WOODS.oak.grain * .65 }, { size: 256, seed: 8201, marks: false }),
    paintTexture(neutral, { size: 128, seed: 8202, chips: 1 }),
    metalTexture(neutral, { size: 128, seed: 8203 }),
    printAtlas(),
  ]);
  return shared;
}

export async function materialsFor(row) {
  const original = ORIGINALS[row.short];
  if (!original) throw new Error(`Unknown prp082 model: ${row.short}`);
  const textures = [...await commonTextures()];
  if (original.doors) textures.push(await displayTexture(row, original));
  return {
    original, textures,
    materials: [
      { name: 'Original warm tan wood, fine oak grain', color: fact(original.wood || original.frame), texture: 0 },
      { name: 'Original cream shelves and edge bands', color: fact(original.ivory || PALETTE.ivory.map(v => v / 255)), texture: 1 },
      { name: 'Original blue-grey frame, rods, hooks and door pulls', color: fact(original.frame), texture: 2 },
      { name: 'Brushed stainless fasteners and hinge pins', color: fact(PALETTE.steel.map(v => v / 255)), texture: 2 },
      { name: 'Small recessed seals and screw slots', color: [...PALETTE.charcoal.map(v => v / 255), 1] },
      { name: 'Shared Korean care labels and numbered tags', texture: 3 },
      { name: 'Opaque display glass with stocked shelves and reflections', ...(original.doors ? { texture: 4 } : { color: [1, 1, 1, 1] }) },
      { name: 'Original glass tint, opaque pane edge', color: [...(original.glass || original.frame), 1] },
      { name: 'Wood panel join shadow', color: [...(original.wood || original.frame).map(v => v * .84), 1] },
    ],
  };
}
