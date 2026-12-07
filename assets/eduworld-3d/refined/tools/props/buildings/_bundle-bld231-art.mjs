import { PALETTE as P, drawing, woodTexture, tileTexture, brickTexture } from '../../style.mjs';

// One shared image set for the entire cafeteria / communal-kitchen bundle.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#28594d"/>
      ${[0, 128].map(y => `<rect x="8" y="${y + 8}" width="496" height="112" rx="6" fill="none" stroke="#e5c889" stroke-width="3"/>`).join('')}
      <path d="M25 58 Q51 89 77 58Z" fill="#fff0cc"/><path d="M38 48q-6-9 0-17m13 17q-6-9 0-17m13 17q-6-9 0-17" stroke="#fff0cc" stroke-width="3" fill="none"/>
      <text x="286" y="69" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="61" fill="#fff0cc">구내식당</text>
      <text x="256" y="104" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#e5c889">따뜻한 집밥 · 오늘의 백반</text>
      <path d="M26 185h46v22q-23 12-46 0Z M32 179h34 M49 173h3 M25 191h-8v10h9 M73 191h9v10h-9" fill="none" stroke="#fff0cc" stroke-width="4"/>
      <text x="290" y="197" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="55" fill="#fff0cc">공동조리장</text>
      <text x="256" y="232" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#e5c889">함께 만들고 · 함께 나누는 부엌</text>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff0cb"/>
      ${['08-2', '09-1', '09-2'].map((t, i) => `<rect x="${i * 85 + 2}" y="2" width="81" height="36" rx="4" fill="#28594d"/><text x="${i * 85 + 42.5}" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="26" fill="#fff0cb">${t}</text>`).join('')}
      <rect x="2" y="42" width="252" height="36" rx="4" fill="#28594d"/>
      <text x="128" y="68" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff0cb">영업중 11:30–14:00</text>
      <text x="128" y="109" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="28" fill="#28594d">직원 출입구</text>
      <rect x="2" y="122" width="124" height="45" rx="4" fill="#28594d"/>
      <text x="64" y="141" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff0cb">오늘의 백반</text><text x="64" y="159" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff0cb">정성 가득 한 끼</text>
      <rect x="130" y="122" width="124" height="45" rx="4" fill="#3d5965"/>
      <text x="192" y="141" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff0cb">동네 요리교실</text><text x="192" y="159" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff0cb">함께하는 토요일</text>
      <text x="64" y="193" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#28594d">식권</text><text x="192" y="193" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#28594d">공유부엌</text>
      <rect x="2" y="210" width="81" height="44" fill="#3d5965"/><rect x="87" y="210" width="81" height="44" fill="#6e8052"/><rect x="172" y="210" width="82" height="44" fill="#ba704c"/>
      <text x="43" y="238" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff0cb">재활용</text><text x="128" y="238" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff0cb">음식물</text><text x="213" y="238" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="#fff0cb">반납</text>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 231 }),
    tileTexture(P.butter, { size: 128, count: 4, grout: P.sand, seed: 231 }),
    brickTexture(P.clay, { size: 128, rows: 5, mortar: P.sand, seed: 231 }),
  ]);
}
