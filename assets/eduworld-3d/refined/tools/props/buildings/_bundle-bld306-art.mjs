import { drawing } from '../../style.mjs';

function esc(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export async function bundleTextures(row) {
  const B = row.short.includes('-b-');
  const business = row.short.includes('-05-');
  const title = business ? '비즈니스항공 터미널' : '일반항공 터미널';
  const subtitle = B ? '확장 · 구조변형' : '기본형';
  const sign = B ? '#185d69' : '#426b3e';
  const edge = B ? '#e0a16b' : '#e7c875';
  const main = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" rx="16" fill="${sign}"/>
    <rect x="8" y="8" width="496" height="240" rx="12" fill="none" stroke="${edge}" stroke-width="8"/>
    <text x="256" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="40" font-weight="bold" fill="#fff8dc">${esc(title)}</text>
    <text x="256" y="142" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="25" fill="#fff8dc">${esc(subtitle)}</text>
    <path d="M90 184h332" stroke="${edge}" stroke-width="5"/>
    <text x="256" y="220" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#fff8dc">탑승 · 안내</text>
  </svg>`, 512, 256);
  const details = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" rx="14" fill="#fff8e7"/>
    <rect x="7" y="7" width="242" height="242" rx="10" fill="none" stroke="${sign}" stroke-width="7"/>
    <text x="128" y=" sixty" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="34" fill="${sign}">출입구</text>
    <text x="128" y="126" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="30" fill="#8c4e3c">안내</text>
    <text x="128" y="181" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="${sign}">탑승</text>
    <text x="128" y="222" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="#8c4e3c">04 · 05</text>
  </svg>`.replace('y=" sixty"', 'y=" sixty"'), 256, 256);
  return [main, details];
}
