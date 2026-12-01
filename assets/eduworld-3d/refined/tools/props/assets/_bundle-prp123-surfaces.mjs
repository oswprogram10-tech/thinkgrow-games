import { PALETTE as P, WOODS, woodTexture, fabricTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const linear = color => color.map(v => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
const tint = (target, base, gain = 1) => [...target.map((v, k) => v * gain / linear(base)[k]), 1];
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');

async function labels() {
  const ivory = hex(P.ivory), ink = hex(P.navy), line = hex(P.sand), sky = hex(P.sky);
  const tile = (x, y, a, b, symbol) => `<g transform="translate(${x} ${y})"><rect width="256" height="256" fill="${ivory}"/><rect x="13" y="16" width="230" height="224" rx="13" fill="none" stroke="${line}" stroke-width="4"/><text x="128" y="95" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="35" fill="${ink}">${a}</text><text x="128" y="143" font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="24" fill="${ink}">${b}</text><path d="${symbol}" stroke="${ink}" stroke-width="5" fill="none" stroke-linecap="round"/></g>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${tile(0, 0, '쉬어가요', '편안한 한 자리', 'M95 185q33 30 66 0 M88 184h8 M161 184h8')}${tile(256, 0, '잠깐 쉼', '천천히 쉬어요', 'M93 190h70 M103 176q25-35 50 0')}${tile(0, 256, '관리 안내', '부드럽게 닦아요', 'M94 181l12 25h43l13-25 M104 181q8 10 16 0t16 0t16 0')}<g transform="translate(256 256)"><rect width="256" height="256" fill="${ivory}"/><rect x="16" y="27" width="224" height="202" rx="12" fill="none" stroke="${line}" stroke-width="4"/><text x="128" y="90" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="${ink}">등받이 조절</text><path d="M56 165h70l48-57 M63 190h111 M164 179l10 11-10 11" stroke="${ink}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="126" cy="164" r="9" fill="${sky}" stroke="${ink}" stroke-width="4"/></g></svg>`, 512, 512);
}

async function stitches() {
  const bg = hex(P.white), stitch = hex(P.steel), soft = hex(P.ivory);
  let art = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><pattern id="weave" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="8" height="8" fill="${bg}"/><path d="M0 0h8M0 4h8" stroke="${soft}" stroke-width=".5" opacity=".3"/></pattern></defs><rect width="512" height="512" fill="url(#weave)"/>`;
  art += `<rect x="9" y="10" width="238" height="236" rx="21" fill="none" stroke="${stitch}" stroke-width="1.5" stroke-dasharray="4 4"/><rect x="15" y="16" width="226" height="224" rx="18" fill="none" stroke="${stitch}" stroke-width=".8" opacity=".65"/>`;
  art += `<g transform="translate(256 0)"><path d="M76 10v236M180 10v236" stroke="${stitch}" stroke-width="1.8" stroke-dasharray="5 4"/><path d="M80 10v236M176 10v236" stroke="${stitch}" stroke-width=".7" opacity=".5"/></g>`;
  art += `<g transform="translate(0 256)"><rect x="11" y="11" width="234" height="234" rx="22" stroke="${stitch}" stroke-width="1.6" stroke-dasharray="4 4" fill="none"/><path d="M60 181Q87 82 167 62M96 119q-35-13-34-40 30-2 45 28M120 99q8-38 39-38 3 27-26 43M82 151q24-18 45-7-7 24-40 21" stroke="${stitch}" stroke-width="2.5" fill="none"/></g>`;
  art += `<g transform="translate(256 256)"><path d="M15 122h226M15 134h226" stroke="${stitch}" stroke-width="2"/><path d="M20 128h216" stroke="${stitch}" stroke-width="6" stroke-dasharray="2 4"/><path d="M15 112h226M15 144h226" stroke="${stitch}" stroke-width="1" stroke-dasharray="4 4"/></g></svg>`;
  return drawing(art, 512, 512);
}

// All six models embed the exact same five image byte streams. Source colours are applied in linear material factors.
export async function surfaces(source) {
  const c = source.colors, fabric = tint(c.fabric, P.white), ivory = tint(c.ivory || linear(P.ivory), P.ivory);
  const materials = [
    { name: 'Original warm wood / fine oak grain', texture: 1, color: tint(c.wood, WOODS.oak.base) },
    { name: 'Original upholstery colour / woven cloth', texture: 0, color: fabric },
    { name: 'Original ivory arm panels', texture: 2, color: ivory },
    { name: 'Original blue grey chaise frame', texture: 3, color: tint(c.frame || linear(P.steel), P.steel) },
    { name: 'Matching upholstery welt', texture: 0, color: tint(c.fabric, P.white, .92) },
    { name: 'Recessed wooden joints', texture: 1, color: tint(c.wood, WOODS.oak.base, .88) },
    { name: 'Soft charcoal felt foot glides', color: [...linear(P.charcoal), 1] },
    { name: 'Warm brass screw heads', color: [...linear(P.brass), 1] },
    { name: 'Shared Korean woven care labels', texture: 4 },
    { name: 'Upholstery stitched panels', texture: 5, color: fabric },
    { name: 'Ivory stitched arm panels', texture: 5, color: tint(c.ivory || linear(P.ivory), P.white) },
    { name: 'Ivory linen comfort cushion', texture: 0, color: tint(linear(P.ivory), P.white) },
    { name: 'Ivory embroidered comfort cushion', texture: 5, color: tint(linear(P.ivory), P.white) },
  ];
  // Pack the label and stitch artwork into one atlas, leaving five textures per model.
  const label = await labels(), stitch = await stitches();
  const sharp = (await import('sharp')).default;
  const atlas = { mime: 'image/png', data: await sharp({ create: { width: 512, height: 1024, channels: 3, background: hex(P.white) } }).composite([{ input: label.data, top: 0, left: 0 }, { input: stitch.data, top: 512, left: 0 }]).resize(256, 512).png({ palette: true, colours: 64 }).toBuffer() };
  materials[9].texture = 4; materials[10].texture = 4; materials[12].texture = 4;
  return { materials, textures: [await fabricTexture(P.white, { seed: 123, size: 128 }), await woodTexture('oak', { seed: 123, size: 128, marks: false }), await paintTexture(P.ivory, { seed: 124, size: 128, chips: 1 }), await metalTexture(P.steel, { seed: 125, size: 64 }), atlas], bake: { far: .15, strength: .25 } };
}
