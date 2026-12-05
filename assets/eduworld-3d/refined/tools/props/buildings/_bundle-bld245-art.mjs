import { drawing } from '../../style.mjs';

let shared;

export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#234d51"/>
      ${[
        ['어항 제빙 공장', '저빙 · 얼음 공급', '#27707b'],
        ['어선 급수 보급소', '어선 식수와 청수', '#245f72'],
        ['어구 건조 · 수선장', '그물 손질 · 건조', '#725139'],
        ['패류 정화 처리동', '깨끗한 해수 순환', '#286c68'],
      ].map(([title, sub, color], i) => `<g transform="translate(0 ${i * 64})"><rect width="512" height="64" fill="${color}"/><rect x="5" y="4" width="502" height="56" rx="7" fill="none" stroke="#efcf86" stroke-width="3"/><text x="256" y="32" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="27" fill="#fff1cb">${title}</text><text x="256" y="53" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#d9eee1">${sub}</text></g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
      <rect width="256" height="128" fill="#f4dfad"/>
      ${[
        ['14-1', '주의 · 저온'], ['14-2', '급수중'],
        ['14-3', '작업중'], ['14-4', '해수 세척'],
      ].map(([title, sub], i) => {
        const x = (i % 2) * 128, y = Math.floor(i / 2) * 64;
        return `<g transform="translate(${x} ${y})"><rect x="3" y="3" width="122" height="58" rx="5" fill="#284f56"/><text x="64" y="31" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="23" fill="#fff0c9">${title}</text><text x="64" y="51" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="#cde1d5">${sub}</text></g>`;
      }).join('')}
    </svg>`, 256, 128),
  ]);
}
