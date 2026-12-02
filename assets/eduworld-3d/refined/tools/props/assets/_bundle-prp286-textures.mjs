import { drawing, paintTexture, metalTexture, fabricTexture } from '../../style.mjs';

export const PATCH = {
  missions: [[0, 0, 256, 96], [0, 96, 256, 96], [0, 192, 256, 96]],
  solar: [256, 0, 256, 208],
  hub: [256, 208, 128, 128],
  service: [0, 288, 256, 112],
  camera: [384, 208, 128, 64],
  lens: [384, 272, 128, 128],
  seat: [0, 400, 256, 112],
  controls: [256, 400, 256, 112],
  tread: [384, 128, 128, 64],
};

// The originals store their colours in linear vertex attributes. Atlas ink uses
// their sRGB equivalents so a textured face keeps the source material's colour.
const css = (rgb, factor = 1) => '#' + rgb.map((v) => {
  const c = Math.max(0, Math.min(1, v * factor / 255));
  return Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)).toString(16).padStart(2, '0');
}).join('');

export async function roverTextures(colours) {
  const ivory = css(colours.ivory), navy = css(colours.navy);
  const steel = css(colours.steel, colours.metalFactor), teal = css(colours.teal);
  const fine = css(colours.ivory, 0.63), seam = css(colours.ivory, 0.8);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${ivory}"/>`;
  for (let i = 0; i < 3; i++) {
    const y = i * 96;
    svg += `<g transform="translate(0 ${y})"><rect x="4" y="4" width="248" height="88" rx="12" fill="${ivory}" stroke="${fine}" stroke-width="2"/><circle cx="41" cy="44" r="22" fill="${navy}"/><circle cx="49" cy="37" r="19" fill="${ivory}"/><circle cx="33" cy="48" r="3" fill="${fine}"/><text x="150" y="45" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="32" fill="${navy}">달 탐사 ${String(i + 1).padStart(2, '0')}</text><text x="147" y="73" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${steel}">LUNAR · 과학 교구</text></g>`;
  }
  svg += `<g transform="translate(256 0)"><rect width="256" height="208" fill="${navy}"/>`;
  for (let x = 6; x < 250; x += 4) svg += `<path d="M${x} 7V201" stroke="${css(colours.navy, 1.2)}" stroke-width="0.7"/>`;
  for (let y = 10; y < 208; y += 33) svg += `<path d="M5 ${y}H251" stroke="${css(colours.navy, 1.5)}" stroke-width="1"/>`;
  svg += `<rect x="3" y="3" width="250" height="202" rx="3" fill="none" stroke="${steel}" stroke-width="2"/></g>`;
  // This swatch is outside the solar face's sampled UVs (that face crops to
  // its left half below). Its charcoal stays inside the source rubber hue.
  const rubber = css(colours.rubber);
  svg += `<g transform="translate(384 128)"><rect width="128" height="64" fill="${rubber}"/><path d="M-24 11L0 32-24 53M8 11l24 21L8 53M40 11l24 21-24 21M72 11l24 21-24 21M104 11l24 21-24 21" fill="none" stroke="${css(colours.rubber, 0.65)}" stroke-width="4"/><path d="M0 6h128M0 58h128" stroke="${css(colours.rubber, 1.18)}" stroke-width="2"/></g>`;
  svg += `<g transform="translate(256 208)"><rect width="128" height="128" fill="${steel}"/><circle cx="64" cy="64" r="57" fill="none" stroke="${css(colours.steel, colours.metalFactor * 0.7)}" stroke-width="4"/><circle cx="64" cy="64" r="23" fill="${css(colours.steel, colours.metalFactor * 0.8)}"/><circle cx="64" cy="64" r="15" fill="${steel}"/>`;
  for (let i = 0; i < 5; i++) {
    const a = i * Math.PI * 2 / 5, x = 64 + Math.sin(a) * 39, y = 64 + Math.cos(a) * 39;
    svg += `<circle cx="${x}" cy="${y}" r="5" fill="${css(colours.steel, colours.metalFactor * 0.57)}"/><path d="M${x - 2.5} ${y}h5" stroke="${steel}" stroke-width="1.5"/>`;
  }
  svg += '</g>';
  svg += `<g transform="translate(0 288)"><rect width="256" height="112" fill="${ivory}"/><rect x="7" y="7" width="242" height="98" rx="10" fill="none" stroke="${seam}" stroke-width="2"/><text x="128" y="36" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${steel}">전원 · 점검</text>`;
  for (let i = 0; i < 6; i++) svg += `<rect x="${72 + i * 18}" y="53" width="9" height="28" rx="4" fill="${fine}"/>`;
  for (const x of [18, 238]) for (const y of [18, 94]) svg += `<circle cx="${x}" cy="${y}" r="3" fill="${steel}"/>`;
  svg += '</g>';
  svg += `<g transform="translate(384 208)"><rect width="128" height="64" fill="${navy}"/><rect x="4" y="4" width="120" height="56" rx="6" fill="none" stroke="${css(colours.navy, 1.5)}" stroke-width="1.5"/><text x="64" y="25" text-anchor="middle" font-family="sans-serif" font-size="14" fill="${steel}">STEREO CAM</text>`;
  for (let x = 19; x < 115; x += 13) svg += `<path d="M${x} 39v11" stroke="${css(colours.navy, 1.65)}" stroke-width="4" stroke-linecap="round"/>`;
  svg += '</g>';
  svg += `<g transform="translate(384 272)"><rect width="128" height="128" fill="${teal}"/><circle cx="64" cy="64" r="55" fill="${navy}"/><circle cx="64" cy="64" r="47" fill="${teal}"/><circle cx="64" cy="64" r="34" fill="${css(colours.teal, 0.78)}"/><circle cx="64" cy="64" r="27" fill="${teal}"/><path d="M34 50a35 35 0 0 1 37-20" fill="none" stroke="${css(colours.teal, 1.3)}" stroke-width="7" stroke-linecap="round"/></g>`;
  svg += `<g transform="translate(0 400)"><rect width="256" height="112" fill="${navy}"/><rect x="7" y="6" width="242" height="100" rx="13" fill="none" stroke="${css(colours.navy, 1.45)}" stroke-width="2"/><path d="M82 12v88m92-88v88" stroke="${css(colours.navy, 1.26)}" stroke-width="1.5" stroke-dasharray="3 4"/></g>`;
  svg += `<g transform="translate(256 400)"><rect width="256" height="112" rx="5" fill="${navy}"/><rect x="15" y="12" width="127" height="69" rx="4" fill="${steel}"/><path d="M25 64l23-16 23 9 20-25 34-10" fill="none" stroke="${teal}" stroke-width="4"/><text x="77" y="99" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${steel}">탐사 경로</text><circle cx="172" cy="35" r="9" fill="${teal}"/><circle cx="209" cy="35" r="9" fill="${ivory}"/><path d="M164 73h54m-54 10h41" stroke="${steel}" stroke-width="3"/></g></svg>`;
  const neutral = colours.neutral;
  return [
    await paintTexture(neutral, { size: 128, seed: 286, chips: 1 }),
    await metalTexture(neutral, { size: 64, seed: 286 }),
    await drawing(svg, 512, 512),
    await fabricTexture(neutral, { size: 128, seed: 286 }),
  ];
}
