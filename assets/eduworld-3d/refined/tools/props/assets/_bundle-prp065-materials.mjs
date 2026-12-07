import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { PALETTE, drawing, fabricTexture, metalTexture, paintTexture, woodTexture } from '../../style.mjs';

const ORIGINALS = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld';
export const M = { wood: 0, frame: 1, seat: 2, metal: 3, rubber: 4, dark: 5, woodline: 6, welt: 7, print: 8, engraving: 9, finish: 10 };
const srgb = (values) => values.map((v) => (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055) * 255);
const linear = (values) => values.map((v) => { v /= 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
const rgba = (values, multiplier = 1) => [...values.map((v) => Math.min(1, v * multiplier)), 1];

// Read the actual variant's source GLB. Its white materials multiply COLOR_0;
// those linear vertex colours, rather than a sibling's palette, are authoritative.
export function sourceColors(short) {
  const buffer = readFileSync(`${ORIGINALS}/${short}.glb`), length = buffer.readUInt32LE(12);
  const gltf = JSON.parse(buffer.subarray(20, 20 + length).toString()), bin = 28 + length;
  const colorAt = (primitive, last = false) => {
    const accessor = gltf.accessors[primitive.attributes.COLOR_0], view = gltf.bufferViews[accessor.bufferView];
    if (accessor.componentType !== 5126 || accessor.type !== 'VEC4') throw new Error('Unexpected original colour format.');
    const offset = bin + (view.byteOffset || 0) + (accessor.byteOffset || 0) + (last ? accessor.count - 1 : 0) * (view.byteStride || 16);
    const factor = gltf.materials[primitive.material].pbrMetallicRoughness.baseColorFactor;
    return [0, 1, 2].map((k) => buffer.readFloatLE(offset + k * 4) * factor[k]);
  };
  const primitives = gltf.meshes[0].primitives, turntable = short.includes('sculpture-turntable');
  return {
    wood: colorAt(primitives[0], turntable),
    frame: colorAt(primitives[0], !turntable),
    seat: turntable ? null : colorAt(primitives.find((p) => gltf.materials[p.material].name === 'Upholstery')),
  };
}

async function sharedPrint() {
  const ivory = `rgb(${PALETTE.ivory.join(',')})`, ink = `rgb(${PALETTE.navy.join(',')})`;
  const captions = ['음악실 · 01', '음악실 · 02', '음악실 · 03', '회전 작업대', '조각 · 01', '조각 · 02', '조각 · 03', '잠금 ↔ 풀림'];
  const cells = captions.map((text, i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 64;
    return `<g><rect x="${x + 2}" y="${y + 2}" width="124" height="60" rx="7" fill="${ivory}" stroke="rgb(${PALETTE.brass.join(',')})" stroke-width="2"/><text x="${x + 64}" y="${y + 39}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${text.length > 7 ? 16 : 18}" font-weight="bold" fill="${ink}">${text}</text></g>`;
  }).join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" fill="${ivory}"/>${cells}</svg>`, 512, 128);
}

async function finishedSurface(source) {
  const seat = Boolean(source.seat), color = source.seat || source.wood;
  const base = seat
    ? await fabricTexture(srgb(color), { seed: 6504, size: 256 })
    : await woodTexture({ base: srgb(color), grain: .018 }, { seed: 6501, size: 256, marks: false });
  const ink = `rgb(${srgb(color.map((v) => v * (seat ? .83 : .76))).map(Math.round).join(',')})`;
  const thread = `rgb(${srgb(color.map((v) => Math.min(1, v * 1.16))).map(Math.round).join(',')})`;
  let marks;
  if (seat) {
    marks = `<rect x="12" y="14" width="488" height="228" rx="19" fill="none" stroke="${thread}" stroke-width="1.1" stroke-dasharray="3.3 3.8"/><rect x="15" y="18" width="482" height="220" rx="17" fill="none" stroke="${ink}" stroke-opacity=".45" stroke-width=".7"/>`;
  } else {
    const ticks = Array.from({ length: 12 }, (_, i) => {
      const a = i / 12 * Math.PI * 2, length = i % 3 ? 3 : 5;
      return `<path d="M${128 + Math.sin(a) * 89} ${128 + Math.cos(a) * 89}L${128 + Math.sin(a) * (89 + length)} ${128 + Math.cos(a) * (89 + length)}"/>`;
    }).join('');
    const pins = [80.64, 175.36].map((x) => `<circle cx="${x}" cy="128" r="1.55" fill="${ink}" stroke="none"/><path d="M${x - .7} 128h1.4" stroke="rgb(${PALETTE.ivory.join(',')})" stroke-width=".5"/>`).join('');
    marks = `<g fill="none" stroke="${ink}" stroke-width=".8" stroke-opacity=".85"><circle cx="128" cy="128" r="53"/><circle cx="128" cy="128" r="88"/>${ticks}<path d="M125 128h6m-3-3v6" stroke-opacity=".65"/><path d="M191 84q5 5 7 10m-132 91 5 4" stroke-opacity=".3" stroke-width=".6"/></g>${pins}`;
  }
  const width = seat ? 512 : 256;
  const overlay = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="256">${marks}</svg>`);
  const surface = seat ? await sharp(base.data).resize(width, 256).linear([.4, .4, .4], srgb(color).map((v) => v * .6)).toBuffer() : base.data;
  return { mime: 'image/jpeg', data: await sharp(surface).composite([{ input: overlay }]).removeAlpha().jpeg({ quality: 92 }).toBuffer() };
}

export async function makeMaterials(row) {
  const source = sourceColors(row.short);
  const textures = [
    await woodTexture({ base: srgb(source.wood), grain: .022 }, { seed: 6501, size: 128, marks: false }),
    await paintTexture(srgb(source.frame), { seed: 6502, size: 128, chips: 1.1 }),
    await metalTexture(PALETTE.steel, { seed: 6503, size: 64 }),
    await sharedPrint(),
  ];
  if (source.seat) textures.push(await fabricTexture(srgb(source.seat), { seed: 6504, size: 128 }));
  const finishIndex = textures.length;
  textures.push(await finishedSurface(source));
  return {
    source,
    textures,
    materials: [
      { name: 'Original warm wood / softly sealed grain', texture: 0 },
      { name: 'Original cool blue-grey frame / powder coat', texture: 1 },
      source.seat ? { name: 'Original variant upholstery / fine woven fabric', texture: 4 } : { name: 'Unused upholstery', color: rgba(linear(PALETTE.ivory)) },
      { name: 'Brushed fasteners and bearing metal', texture: 2 },
      { name: 'Protective rubber glides', color: rgba(linear(PALETTE.charcoal)) },
      { name: 'Recesses and hardware slots', color: rgba(source.frame, .56) },
      { name: 'Wood edge joins', color: rgba(source.wood, .9) },
      { name: 'Matching upholstered welt', color: rgba(source.seat || source.frame, .94) },
      { name: 'Shared Korean equipment labels', texture: 3 },
      { name: 'Subtle inlaid guide marks', color: rgba(source.wood, .79) },
      { name: source.seat ? 'Upholstery with inset saddle stitching' : 'Ivory worktop with centring guides and flush bat pins', texture: finishIndex },
    ],
  };
}
