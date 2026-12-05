import { drawing, woodTexture } from '../../style.mjs';

export const NAMES = [[0, 0, 256, 64], [0, 64, 256, 64], [0, 128, 256, 64]];
export const LABELS = {
  numbers: [[0, 0, 80, 40], [80, 0, 80, 40], [160, 0, 80, 40]],
  mail: [0, 44, 80, 36], recycling: [80, 44, 88, 36], waste: [168, 44, 88, 36],
  notice: [0, 84, 128, 112], intercom: [132, 84, 52, 80], ac: [188, 84, 68, 36],
  fan: [188, 124, 68, 68], fins: [132, 168, 52, 28],
  floors: [[0, 204, 48, 44], [48, 204, 48, 44], [96, 204, 48, 44], [144, 204, 48, 44], [192, 204, 48, 44]],
};

let cached;
export function bundleTextures() {
  return cached ??= (async () => {
    const inks = ['#316778', '#3b5679', '#427264'];
    const text = (x, y, value, size, fill = '#fff1d6') =>
      `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" fill="${fill}">${value}</text>`;
    const subtitles = ['중앙 현관 홀', '끝 계단실', '층별 공용 홀'];
    const names = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#eee0bb"/>` +
      subtitles.map((value, i) => {
        const y = i * 64;
        return `<rect x="1" y="${y + 1}" width="254" height="62" rx="3" fill="${inks[i]}"/>` +
          `<path d="M9 ${y + 7}h238M9 ${y + 57}h238" stroke="#ddc591" stroke-width="1.5"/>` +
          text(128, y + 28, '내부 복도형 아파트', 23) + text(128, y + 49, value, 17);
      }).join('') + '</svg>';
    let labels = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#eee0bb"/>`;
    for (let i = 0; i < 3; i++) labels += `<rect x="${i * 80 + 2}" y="2" width="76" height="36" rx="3" fill="${inks[i]}"/>` + text(i * 80 + 40, 28, `46-${i + 1}`, 23);
    labels += text(40, 69, '우편', 22, '#4a544b') + text(124, 69, '분리수거', 17, '#345d51') + text(212, 69, '일반', 20, '#5a5147') +
      `<rect x="4" y="88" width="120" height="104" rx="3" fill="#42665e"/>` + text(64, 110, '이웃 소식', 20) +
      `<rect x="12" y="120" width="104" height="30" fill="#fff0d0"/><rect x="12" y="157" width="48" height="27" fill="#d4dfc4"/><rect x="68" y="157" width="48" height="27" fill="#dfc7b3"/>` +
      text(64, 139, '함께 가꾸는 우리 집', 10, '#3b5e53') + text(36, 173, '화단 모임', 9, '#3b5e53') + text(92, 173, '생활 안내', 9, '#624c3d') +
      `<rect x="134" y="86" width="48" height="76" rx="3" fill="#4a5960"/><rect x="142" y="92" width="32" height="20" fill="#9db9ae"/>` +
      Array.from({ length: 9 }, (_, i) => `<rect x="${142 + i % 3 * 11}" y="${120 + Math.floor(i / 3) * 11}" width="7" height="6" rx="1" fill="#e6dbc1"/>`).join('') +
      `<rect x="190" y="86" width="64" height="32" fill="#eee9d5"/>` + text(222, 106, '바람 ECO', 12, '#526d68') +
      `<rect x="188" y="124" width="68" height="68" fill="#eee9d5"/><circle cx="222" cy="158" r="29" fill="#4c6063"/>` +
      [9, 15, 21, 27].map(r => `<circle cx="222" cy="158" r="${r}" fill="none" stroke="#acb9ae" stroke-width="1.7"/>`).join('') +
      `<path d="M193 158h58m-29-29v58m-21-50l42 42m0-42l-42 42" stroke="#acb9ae" stroke-width="1.5"/><circle cx="222" cy="158" r="5" fill="#d5d9c8"/>` +
      `<rect x="132" y="168" width="52" height="28" fill="#eee9d5"/>` +
      Array.from({ length: 5 }, (_, i) => `<path d="M136 ${172 + i * 4}h44" stroke="#727e7a" stroke-width="2"/>`).join('');
    for (let i = 0; i < 5; i++) labels += `<rect x="${i * 48 + 2}" y="206" width="44" height="40" rx="3" fill="${inks[i % 3]}"/>` + text(i * 48 + 24, 236, `${i + 1}F`, 26);
    labels += '</svg>';
    return Promise.all([drawing(names, 256, 256), drawing(labels, 256, 256),
      woodTexture('oak', { size: 128, marks: false, seed: 446 })]);
  })();
}
