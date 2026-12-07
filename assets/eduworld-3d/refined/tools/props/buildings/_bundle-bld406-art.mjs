import { drawing, woodTexture } from '../../style.mjs';

// One identical Korean label atlas and one timber texture are shared by all four houses.
export async function bundleTextures() {
  const names = ['두꺼운 흙벽 주택', '그늘 중정 주택', '쌍 바람탑 주택', '연속 볼트 주택'];
  const labels = names.map((name, i) => `<g transform="translate(0 ${i * 40})"><rect width="256" height="40" rx="4" fill="#244f48"/><rect x="3" y="3" width="250" height="34" rx="3" fill="none" stroke="#d6b978" stroke-width="2"/><text x="128" y="27" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#fff0cb">${name}</text></g>`).join('');
  const numbers = [1, 2, 3, 4].map((n, i) => `<g transform="translate(${i * 64} 164)"><rect width="62" height="36" rx="4" fill="#f5e8c7"/><text x="31" y="25" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#244f48">26-${n}</text></g>`).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${labels}${numbers}<rect y="204" width="128" height="52" fill="#335c50"/><text x="64" y="238" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff2ce">분리수거</text><rect x="128" y="204" width="128" height="52" fill="#f4e6c8"/><text x="192" y="238" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#6b4532">우편함</text></svg>`;
  return [await drawing(svg, 256, 256), await woodTexture('walnut', { size: 128, marks: false })];
}
