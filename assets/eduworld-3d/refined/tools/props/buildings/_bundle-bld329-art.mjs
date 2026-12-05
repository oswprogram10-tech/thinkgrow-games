import { drawing, woodTexture } from '../../style.mjs';

let shared;
export function lodgeTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <defs><g id="mountain" fill="none" stroke="#f4e9cd" stroke-width="5" stroke-linejoin="round"><path d="M18 83L51 33L86 83ZM49 37L65 64L51 57L42 64"/><path d="M17 91H89"/></g></defs>
      <rect width="512" height="128" rx="9" fill="#244d42"/><rect x="5" y="5" width="502" height="118" rx="6" fill="none" stroke="#d6b679" stroke-width="3"/>
      <use href="#mountain"/><g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff2d2"><text x="300" y="62" font-size="40">스키장 베이스로지</text><text x="300" y="99" font-size="20" letter-spacing="3">솔바람 · 장비대여 · 휴게실</text></g>
      <g transform="translate(0 128)"><rect width="512" height="128" rx="9" fill="#263f58"/><rect x="5" y="5" width="502" height="118" rx="6" fill="none" stroke="#d6b679" stroke-width="3"/><use href="#mountain"/><g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff2d2"><text x="300" y="62" font-size="40">스키장 베이스로지</text><text x="300" y="99" font-size="20" letter-spacing="3">눈마루 · 스키학교 · 라운지</text></g></g>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f6edda"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect width="128" height="40" rx="5" fill="#244d42"/><rect x="128" width="128" height="40" rx="5" fill="#263f58"/>
        <g fill="#fff2d2" font-size="27"><text x="64" y="29">19-1</text><text x="192" y="29">19-2</text></g>
        <rect y="42" width="256" height="38" fill="#bf7956"/><text x="128" y="70" fill="#fff6dc" font-size="25">영업중 · 어서오세요</text>
        <text x="128" y="109" fill="#244d42" font-size="26">장비 대여 · 반납</text>
        <text x="128" y="146" fill="#263f58" font-size="25">직원 전용</text>
        <rect y="156" width="256" height="50" fill="#244d42"/><text x="128" y="188" fill="#fff2d2" font-size="26">스키학교 · 안내</text>
        <g fill="#263f58" font-size="19"><text x="64" y="236">일반쓰레기</text><text x="192" y="236">분리수거</text></g>
      </g></svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" rx="8" fill="#fcf3da"/><rect x="6" y="6" width="244" height="244" rx="6" fill="none" stroke="#2d5548" stroke-width="6"/>
      <rect x="10" y="10" width="236" height="39" fill="#2d5548"/><text x="128" y="37" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#fff4db">슬로프 안내</text>
      <path d="M27 183L83 72L115 119L154 62L231 183Z" fill="#b9cbb2"/><path d="M61 115L83 72L108 108L85 99Z M129 100L154 62L184 104L157 92Z" fill="#fbf6e7"/>
      <g fill="none" stroke-width="7" stroke-linecap="round"><path d="M154 99Q173 126 146 143T153 192" stroke="#bb735d"/><path d="M84 113Q63 142 101 165T119 192" stroke="#759e92"/><path d="M154 99Q118 122 122 146T119 192" stroke="#667c99"/></g>
      <rect x="104" y="190" width="63" height="24" rx="3" fill="#2d5548"/><text x="135" y="207" fill="#fff2d2" font-size="14" text-anchor="middle" font-family="WenQuanYi Zen Hei">현위치</text>
      <g font-family="WenQuanYi Zen Hei" font-size="14" fill="#334d42"><text x="20" y="239">초급</text><text x="102" y="239">중급</text><text x="185" y="239">상급</text></g>
      <g stroke-width="4"><path d="M56 234H83" stroke="#759e92"/><path d="M140 234H167" stroke="#667c99"/><path d="M220 234H238" stroke="#bb735d"/></g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 256, seed: 329, marks: false }),
  ]);
}
