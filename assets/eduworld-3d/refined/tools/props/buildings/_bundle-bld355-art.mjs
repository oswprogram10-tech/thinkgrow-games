import { drawing } from '../../style.mjs';

let shared;

export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#f3e8cc"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <g transform="translate(0 0)">
          <rect x="4" y="4" width="248" height="120" rx="9" fill="#24584d"/>
          <rect x="10" y="10" width="236" height="108" rx="6" fill="none" stroke="#e7c77f" stroke-width="3"/>
          <path d="M23 35h19v25H23zM27 30h19v25H27z" fill="#e7c77f"/>
          <text x="139" y="55" font-size="34" font-weight="bold" fill="#fff3d2">작은도서관</text>
          <text x="132" y="91" font-size="15" fill="#e8d9b4">동네 책쉼터 · 책 읽는 집</text>
        </g>
        <g transform="translate(256 0)">
          <rect x="4" y="4" width="248" height="120" rx="9" fill="#23445b"/>
          <rect x="10" y="10" width="236" height="108" rx="6" fill="none" stroke="#edcc8c" stroke-width="3"/>
          <path d="M23 35h19v25H23zM27 30h19v25H27z" fill="#edcc8c"/>
          <text x="139" y="55" font-size="34" font-weight="bold" fill="#fff3d2">작은도서관</text>
          <text x="132" y="91" font-size="15" fill="#e8d9b4">함께 읽고 쉬어가는 곳</text>
        </g>
        <g transform="translate(0 128)">
          <rect x="4" y="4" width="248" height="120" rx="9" fill="#9e5034"/>
          <rect x="10" y="10" width="236" height="108" rx="6" fill="none" stroke="#ffe09a" stroke-width="3"/>
          <path d="M23 37q11-12 22 0v23q-11-9-22 0z" fill="#ffe09a"/>
          <text x="142" y="55" font-size="31" font-weight="bold" fill="#fff5dc">어린이도서관</text>
          <text x="132" y="91" font-size="15" fill="#ffdfb3">그림책 · 상상 놀이터</text>
        </g>
        <g transform="translate(256 128)">
          <rect x="4" y="4" width="248" height="120" rx="9" fill="#59416c"/>
          <rect x="10" y="10" width="236" height="108" rx="6" fill="none" stroke="#f1cc8d" stroke-width="3"/>
          <path d="M23 37q11-12 22 0v23q-11-9-22 0z" fill="#f1cc8d"/>
          <text x="142" y="55" font-size="31" font-weight="bold" fill="#fff3dc">어린이도서관</text>
          <text x="132" y="91" font-size="15" fill="#e4d2f0">그림책 · 이야기 마당</text>
        </g>
      </g>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f6efdc"/>
      ${[
        ['12-3', '#28564d'], ['열람실', '#315b65'], ['책 반납', '#78533b'], ['개관중', '#6a473c'],
        ['09:00–18:00', '#315b65'], ['그림책', '#9e5034'], ['조용히', '#28564d'], ['안내', '#59416c'],
        ['신간', '#9e5034'], ['독서모임', '#315b65'], ['어린이', '#59416c'], ['책 읽는 집', '#28564d'],
        ['분리수거', '#596d52'], ['직원용', '#59416c'], ['반납함', '#78533b'], ['환영합니다', '#315b65'],
      ].map(([label, color], i) => `<g transform="translate(${i % 4 * 64} ${Math.floor(i / 4) * 64})"><rect x="2" y="3" width="60" height="58" rx="5" fill="${color}"/><rect x="5" y="6" width="54" height="52" rx="3" fill="none" stroke="#ead49e" stroke-width="1.5"/><text x="32" y="38" font-family="WenQuanYi Zen Hei" font-size="${label.length > 6 ? 11 : label.length > 4 ? 13 : 17}" fill="#fff4d8" text-anchor="middle">${label}</text></g>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${[
        ['책과 함께', '우리 동네 독서모임', '#285b4d', '#efd898'],
        ['함께 읽어요', '매주 토요일 책 이야기', '#31556a', '#e1cc98'],
        ['이야기 시간', '그림책 읽고 상상해요', '#a34f36', '#f5d78c'],
        ['상상 도서관', '토요일 그림책 놀이터', '#624c78', '#ecd19d'],
      ].map(([title, subtitle, ink, gold], i) => `<g transform="translate(${i % 2 * 128} ${Math.floor(i / 2) * 128})">
        <rect width="128" height="128" fill="#f3e4be"/>
        <rect x="4" y="4" width="120" height="120" rx="4" fill="none" stroke="${ink}" stroke-width="3"/>
        <rect x="10" y="10" width="108" height="30" rx="3" fill="${ink}"/>
        <text x="64" y="31" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff2cf" font-weight="bold">${title}</text>
        <path d="M25 59q19-10 39 0q20-10 39 0v33q-20-10-39 0q-20-10-39 0z" fill="#fffbeb" stroke="${ink}" stroke-width="2"/>
        <path d="M64 59v33M31 66l24-1M31 73h24M31 80h24M73 66h22M73 73h22M73 80h22" fill="none" stroke="${gold}" stroke-width="3"/>
        <circle cx="103" cy="53" r="8" fill="${gold}"/>
        <text x="64" y="108" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="9" fill="${ink}">${subtitle}</text>
        <text x="64" y="119" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="7" fill="${ink}">09:00 – 18:00 · 책 반납함 이용</text>
      </g>`).join('')}
    </svg>`, 256, 256),
  ]);
}
