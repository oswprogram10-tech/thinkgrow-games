import { drawing } from '../../style.mjs';

export async function makeTextures() {
  // White is the unmodified original vertex colour; these monochrome drawings
  // add small feather and skin relief without replacing any original hue.
  const scallops = [];
  for (let row = -1; row < 10; row++) for (let col = -1; col < 11; col++) {
    const x = col * 28 + (row % 2 ? 14 : 0), y = row * 28;
    scallops.push(`<path d="M${x - 11} ${y + 3} Q${x - 10} ${y + 18} ${x} ${y + 23} Q${x + 10} ${y + 18} ${x + 11} ${y + 3}" fill="none" stroke="#e9e9e9" stroke-width="1.2"/>`);
    scallops.push(`<path d="M${x} ${y + 8} L${x} ${y + 19}" stroke="#f1f1f1" stroke-width="0.8"/>`);
  }
  const plumage = `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="280"><rect width="280" height="280" fill="#fff"/>${scallops.join('')}</svg>`;

  const barbs = [];
  for (let y = 45; y < 510; y += 14) {
    barbs.push(`<path d="M64 ${y + 25} Q42 ${y + 14} 2 ${y} M64 ${y + 25} Q86 ${y + 14} 126 ${y}" fill="none" stroke="#e1e1e1" stroke-width="0.95"/>`);
  }
  const fan = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="512"><rect width="128" height="512" fill="#fff"/><path d="M0 43 Q64 54 128 43" fill="none" stroke="#e6e6e6" stroke-width="17"/><path d="M0 73 Q64 84 128 73" fill="none" stroke="#f4f4f4" stroke-width="5"/>${barbs.join('')}<path d="M64 500 Q65 260 64 12" stroke="#c7c7c7" stroke-width="3.1" fill="none"/><path d="M67 490 Q68 255 67 16" stroke="#fff" stroke-width="2" fill="none"/></svg>`;

  const scales = [];
  for (let y = -1; y < 17; y++) for (let x = -1; x < 9; x++) {
    const a = x * 16 + (y % 2 ? 8 : 0), b = y * 8;
    scales.push(`<path d="M${a - 7} ${b} Q${a} ${b + 10} ${a + 7} ${b}" fill="none" stroke="#dedede" stroke-width="0.7"/>`);
  }
  const leg = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fff"/>${scales.join('')}</svg>`;
  const papillae = [];
  for (let y = 7; y < 128; y += 13) for (let x = 6; x < 128; x += 13) papillae.push(`<ellipse cx="${x + (y % 3) * 2}" cy="${y}" rx="1.8" ry="2.4" fill="#f2f2f2"/><path d="M${x - 1} ${y + 2}q2 2 4 0" fill="none" stroke="#e2e2e2" stroke-width="0.65"/>`);
  const skin = `<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="#fff"/>${papillae.join('')}</svg>`;
  const folded = [];
  for (let i = 0; i < 5; i++) {
    const y = 33 + i * 20;
    folded.push(`<path d="M241 ${y - 10} C198 ${y - 2} 107 ${y + 6} 44 ${y + 41} Q23 ${y + 59} 41 ${y + 65} C73 ${y + 73} 132 ${y + 30} 238 ${y + 9}" fill="#fdfdfd" stroke="#e2e2e2" stroke-width="1.5"/>`);
    folded.push(`<path d="M230 ${y + 1} Q130 ${y + 18} 44 ${y + 55}" fill="none" stroke="#f2f2f2" stroke-width="1"/>`);
  }
  const coverts = [];
  for (let y = 9; y < 77; y += 20) for (let x = 108; x < 248; x += 28) {
    const u = x + (y % 3 ? 9 : 0);
    coverts.push(`<path d="M${u - 11} ${y} Q${u - 12} ${y + 15} ${u} ${y + 21} Q${u + 10} ${y + 15} ${u + 11} ${y}" fill="#fefefe" stroke="#e7e7e7" stroke-width="1.2"/>`);
  }
  const wing = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="208"><rect width="256" height="208" fill="#fff"/>${folded.join('')}${coverts.join('')}</svg>`;
  return [await drawing(plumage, 256, 256), await drawing(fan, 128, 512), await drawing(leg, 128, 128), await drawing(skin, 128, 128), await drawing(wing, 256, 208)];
}
