import { fabricTexture, woodTexture, paintTexture, drawing, PALETTE, WOODS } from '../../style.mjs';

// Neutral material recipes are reused byte-for-byte by all six figures; individual source colours tint them.
export async function sharedTextures() {
  const neutral = PALETTE.white.map(() => 255);
  const cells = [
    ['섬유', '공예가'], ['조각가', '손으로 빚어요'], ['화가', '그려 보아요'], ['실 · 천', '공예 재료'],
    ['도구', '차곡차곡'], ['미술 · 공예', '작은 작업실'], ['손작업', '천천히'], ['붓', '내 도구'],
  ];
  const labels = cells.map(([title, sub], i) => {
    const x = (i % 4) * 128, y = Math.floor(i / 4) * 128;
    return `<g transform="translate(${x} ${y})"><rect width="128" height="128" fill="#fff"/><rect x="9" y="10" width="110" height="108" rx="8" fill="none" stroke="#aaa" stroke-width="2" stroke-dasharray="4 3"/><path d="M49 29h30M54 24l9 10 11-10" fill="none" stroke="#777" stroke-width="3"/><text x="64" y="65" fill="#444" font-family="WenQuanYi Zen Hei" font-size="${title.length > 5 ? 19 : 25}" text-anchor="middle">${title}</text><text x="64" y="91" fill="#777" font-family="WenQuanYi Zen Hei" font-size="${sub.length > 5 ? 12 : 17}" text-anchor="middle">${sub}</text></g>`;
  }).join('');
  const yarnLines = Array.from({ length: 16 }, (_, i) => {
    const x = i * 20 - 40;
    return `<path d="M${x} -10Q${x + 92} 128 ${x} 266M${x + 3} -10Q${x + 95} 128 ${x + 3} 266" fill="none" stroke="#dadada" stroke-width="1.3"/>`;
  }).join('');
  return [
    await fabricTexture(neutral, { size: 128, seed: 224 }),
    await woodTexture({ ...WOODS.oak, base: neutral }, { size: 128, seed: 224, marks: false }),
    await paintTexture(neutral, { size: 128, seed: 224, chips: 1 }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${labels}</svg>`, 512, 256),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="white"/>${yarnLines}</svg>`, 256, 256),
  ];
}

export function materialsFor() {
  const materials = [], lookup = new Map();
  function material(name, rgba, texture) {
    const color = [...rgba.slice(0, 3), 1];
    const key = color.map(v => v.toFixed(5)).join(',') + ':' + texture;
    if (lookup.has(key)) return lookup.get(key);
    const index = materials.length;
    materials.push({ name, color, ...(texture === undefined ? {} : { texture }) }); lookup.set(key, index);
    return index;
  }
  function shade(name, rgba, factor, texture) { return material(name, rgba.map((v, k) => k < 3 ? Math.min(1, v * factor) : 1), texture); }
  const palette = name => [...PALETTE[name].map(v => v / 255), 1];
  return { materials, material, shade, palette };
}
