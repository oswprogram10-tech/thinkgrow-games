import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#204d42"/>
      <rect x="3" y="3" width="506" height="74" rx="6" fill="#335d39" stroke="#e9dcb6" stroke-width="3"/>
      <rect x="3" y="83" width="506" height="74" rx="6" fill="#263e50" stroke="#e9dcb6" stroke-width="3"/>
      <g fill="none" stroke="#fff2cd" stroke-width="2.5"><circle cx="49" cy="40" r="23"/><circle cx="49" cy="120" r="23"/></g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff2cd">
        <text x="49" y="51" font-size="33" font-weight="bold">P</text><text x="49" y="131" font-size="33" font-weight="bold">P</text>
        <text x="284" y="46" font-size="39">오토바이 보관동</text>
        <text x="284" y="68" font-size="13">동네 안심주차 · MOTO PARKING</text>
        <text x="284" y="126" font-size="39">오토바이 보관동</text>
        <text x="284" y="148" font-size="13">안전주차 · 충전보관 · MOTO PARKING</text>
      </g>
      <rect x="4" y="164" width="248" height="88" rx="5" fill="#215345" stroke="#eee3bf" stroke-width="3"/>
      <g font-family="WenQuanYi Zen Hei" fill="#fff2cd" text-anchor="middle">
        <text x="60" y="229" font-size="69" font-weight="bold">P</text>
        <text x="173" y="201" font-size="22">오토바이</text><text x="173" y="230" font-size="22">전용주차</text>
      </g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect x="258" y="162" width="124" height="44" rx="5" fill="#fff0c9"/><text x="320" y="193" font-size="27" fill="#214d43">06-10</text>
        <rect x="386" y="162" width="124" height="44" rx="5" fill="#fff0c9"/><text x="448" y="193" font-size="26" fill="#214d43">입구</text>
        <rect x="258" y="210" width="124" height="44" rx="5" fill="#f1d98f"/><text x="320" y="241" font-size="25" fill="#344c40">천천히</text>
        <rect x="386" y="210" width="124" height="44" rx="5" fill="#fff0c9"/><text x="448" y="240" font-size="23" fill="#9c5839">시동 OFF</text>
      </g>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#ecdfbc"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" font-weight="bold" fill="#245247">
        <text x="32" y="47" font-size="42">01</text><text x="96" y="47" font-size="42">02</text>
        <text x="160" y="47" font-size="42">03</text><text x="224" y="47" font-size="42">04</text>
      </g>
      <rect x="3" y="67" width="122" height="58" rx="5" fill="#215345"/><rect x="131" y="67" width="122" height="58" rx="5" fill="#26475a"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff0c8">
        <text x="64" y="92" font-size="17">잠금 확인</text><text x="64" y="116" font-size="16">LOCK</text>
        <text x="192" y="92" font-size="17">충전 보관</text><text x="192" y="116" font-size="16">CHARGE</text>
      </g>
      <rect x="4" y="132" width="120" height="120" rx="5" fill="#fff5d9" stroke="#427263" stroke-width="3"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#305b4d">
        <text x="64" y="155" font-size="18">보관 수칙</text><path d="M16 166H112" stroke="#4b7768" stroke-width="2"/>
        <text x="64" y="188" font-size="13">시동은 꺼 주세요</text><text x="64" y="211" font-size="13">안전모를 착용해요</text><text x="64" y="234" font-size="13">주차 후 잠금 확인</text>
      </g>
      <rect x="132" y="132" width="120" height="58" rx="4" fill="#d5e6da"/>
      <rect x="132" y="196" width="120" height="56" rx="4" fill="#c0d7e5"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#244f47">
        <text x="192" y="157" font-size="17">공기주입</text><text x="192" y="179" font-size="13">AIR · 무료</text>
        <text x="192" y="220" font-size="17">분리수거</text><text x="192" y="242" font-size="13">깨끗한 우리 동네</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 299, marks: false }),
  ]);
}
