import { drawing, woodTexture } from '../../style.mjs';

export const labels = {
  mountainA: [0, 0, 512, 64], mountainB: [0, 64, 512, 64],
  funicularA: [0, 128, 512, 64], funicularB: [0, 192, 512, 64],
  numberA: [0, 0, 128, 48], numberB: [128, 0, 128, 48],
  tickets: [0, 48, 128, 48], exit: [128, 48, 128, 48],
  timetable: [0, 96, 128, 80], route: [128, 96, 128, 80],
  service: [0, 176, 128, 40], recycling: [128, 176, 128, 40],
  open: [0, 216, 128, 40], platform: [128, 216, 128, 40],
};

let shared;
export function bundleTextures() {
  return shared ??= (async () => {
    const names = [
      ['산악궤도열차 역사', '#235747', 'MOUNTAIN RAIL · 04'],
      ['산악궤도열차 역사', '#234857', 'MOUNTAIN RAIL · 04'],
      ['강삭철도 역사', '#784534', 'FUNICULAR · 05'],
      ['강삭철도 역사', '#24565c', 'FUNICULAR · 05'],
    ];
    const main = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">${names.map(([name, color, sub], i) => `<rect x="0" y="${i * 64}" width="512" height="64" fill="${color}"/><rect x="4" y="${i * 64 + 4}" width="504" height="56" rx="3" fill="none" stroke="#d7b976" stroke-width="2"/><text x="256" y="${i * 64 + 34}" font-size="31" font-weight="bold" fill="#fff0cc">${name}</text><text x="256" y="${i * 64 + 53}" font-size="13" letter-spacing="3" fill="#e1cd9c">${sub}</text>`).join('')}</g></svg>`;
    const small = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><rect width="256" height="256" fill="#f5e8c9"/><g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle" fill="#234d4c">
      <rect x="3" y="3" width="122" height="42" rx="4" fill="#ecdbad" stroke="#997344" stroke-width="2"/><text x="64" y="33" font-size="26" font-weight="bold">15-04</text>
      <rect x="131" y="3" width="122" height="42" rx="4" fill="#dfebdf" stroke="#47716a" stroke-width="2"/><text x="192" y="33" font-size="26" font-weight="bold">15-05</text>
      <text x="64" y="78" font-size="22" font-weight="bold">매표소</text><text x="192" y="78" font-size="22">출구 →</text>
      <rect x="5" y="101" width="118" height="70" rx="3" fill="#ffefca" stroke="#aa8956" stroke-width="2"/><text x="64" y="120" font-size="16" font-weight="bold">열차 시간표</text><text x="64" y="139" font-size="12">09:00 · 09:30</text><text x="64" y="156" font-size="12">10:00 · 10:30</text>
      <rect x="133" y="101" width="118" height="70" rx="3" fill="#e2ecdb" stroke="#5a886c" stroke-width="2"/><text x="192" y="120" font-size="15" font-weight="bold">산 정상 방면</text><path d="M143 158L160 137L173 149L189 130L212 157" fill="none" stroke="#508478" stroke-width="3"/><path d="M148 160L192 135L235 129" fill="none" stroke="#bb743f" stroke-width="3"/><g fill="#784a35"><circle cx="148" cy="160" r="3"/><circle cx="192" cy="135" r="3"/><circle cx="235" cy="129" r="3"/></g>
      <text x="64" y="201" font-size="20">직원 전용</text><text x="192" y="201" font-size="18">분리수거</text>
      <rect x="0" y="218" width="128" height="38" fill="#28594c"/><text x="64" y="245" font-size="22" fill="#fff2ce">운행중</text><text x="192" y="244" font-size="18">승강장 1 →</text>
    </g></svg>`;
    return [await drawing(main, 512, 256), await drawing(small, 256, 256), await woodTexture('oak', { size: 128, marks: false })];
  })();
}
