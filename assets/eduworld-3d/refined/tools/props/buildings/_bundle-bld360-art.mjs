import { drawing } from '../../style.mjs';

let shared;

export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <g transform="translate(0 0)"><rect width="256" height="128" fill="#315f55"/><rect x="5" y="5" width="246" height="118" rx="8" fill="none" stroke="#e8cc8f" stroke-width="4"/><text x="128" y="66" font-size="54" font-weight="bold" fill="#fff2c8">지역문화원</text><text x="128" y="108" font-size="18" fill="#e7d9b2">전시 · 강좌 · 동네 모임</text></g>
        <g transform="translate(256 0)"><rect width="256" height="128" fill="#3d5740"/><rect x="5" y="5" width="246" height="118" rx="8" fill="none" stroke="#f0dca9" stroke-width="4"/><text x="128" y="66" font-size="54" font-weight="bold" fill="#fff5d6">지역문화원</text><text x="128" y="108" font-size="18" fill="#e8dbba">주민과 함께하는 문화공간</text></g>
        <g transform="translate(0 128)"><rect width="256" height="128" fill="#365c64"/><rect x="5" y="5" width="246" height="118" rx="8" fill="none" stroke="#efc5a8" stroke-width="4"/><text x="128" y="66" font-size="58" font-weight="bold" fill="#fff2df">문화의집</text><text x="128" y="108" font-size="18" fill="#f0d8c8">공연 · 전시 · 주민 동아리</text></g>
        <g transform="translate(256 128)"><rect width="256" height="128" fill="#65464a"/><rect x="5" y="5" width="246" height="118" rx="8" fill="none" stroke="#eed5a5" stroke-width="4"/><text x="128" y="66" font-size="58" font-weight="bold" fill="#fff3d9">문화의집</text><text x="128" y="108" font-size="18" fill="#efd9c3">함께 만드는 우리 동네 문화</text></g>
      </g>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff3dc"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff3dc">
        <rect x="4" y="4" width="120" height="42" rx="5" fill="#315f55"/><text x="64" y="34" font-size="25">12-3</text>
        <rect x="132" y="4" width="120" height="42" rx="5" fill="#365c64"/><text x="192" y="34" font-size="24">문화 02</text>
        <rect x="4" y="52" width="120" height="42" rx="5" fill="#3d5740"/><text x="64" y="82" font-size="24">문화 03</text>
        <rect x="132" y="52" width="120" height="42" rx="5" fill="#65464a"/><text x="192" y="82" font-size="23">운영중</text>
        <rect x="4" y="103" width="248" height="58" rx="5" fill="#315f55"/><text x="128" y="139" font-size="29">주민 문화 프로그램</text>
        <text x="128" y="194" font-size="23" fill="#315f55">안내 · 접수</text>
        <rect x="4" y="207" width="120" height="45" rx="5" fill="#365c64"/><text x="64" y="237" font-size="22">작은 전시</text>
        <rect x="132" y="207" width="120" height="45" rx="5" fill="#65464a"/><text x="192" y="237" font-size="22">모임 환영</text>
      </g>
    </svg>`, 256, 256),
  ]);
}
