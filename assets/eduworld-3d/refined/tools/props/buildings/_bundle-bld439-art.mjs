import { drawing, woodTexture } from '../../style.mjs';

let cached;
export async function bundleTextures() {
  if (cached) return cached;
  const names = [
    ['주얼 창이', 'JEWEL CHANGI · 실내 정원'],
    ['TWA 플라이트 센터', 'TWA FLIGHT CENTER · 항공 안내'],
    ['리에주 기유맹역', 'LIÈGE-GUILLEMINS · 철도역'],
  ];
  const nameArt = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="384">
    ${names.map(([title, sub], i) => `<g transform="translate(0 ${i * 128})">
      <rect width="512" height="128" fill="${['#235c52', '#863e31', '#244f60'][i]}"/>
      <rect x="5" y="5" width="502" height="118" rx="5" fill="none" stroke="#ebd9ad" stroke-width="3"/>
      <text x="256" y="64" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${i ? 42 : 51}" fill="#fff0c8">${title}</text>
      <text x="256" y="104" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="#eddfba">${sub}</text>
    </g>`).join('')}
  </svg>`;
  const details = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#e9ddbd"/>
    ${['04', '05', '06'].map((n, i) => `<g transform="translate(${i * 64} 0)">
      <rect x="2" y="2" width="60" height="58" rx="4" fill="#285361"/>
      <text x="32" y="39" font-family="sans-serif" font-size="33" text-anchor="middle" fill="#fff0c8">${n}</text>
    </g>`).join('')}
    <rect x="192" width="64" height="64" fill="#327167"/>
    <path d="M210 32h30m-10-10 10 10-10 10" fill="none" stroke="#fff0ce" stroke-width="5"/>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#244f5b">
      <text x="64" y="88" font-size="21">안내 · 입구</text><text x="192" y="88" font-size="21">분리수거</text>
      <text x="64" y="116" font-size="17">09:00 — 21:00</text><text x="192" y="116" font-size="17">재활용</text>
    </g>
    <rect x="0" y="128" width="128" height="128" fill="#b7bdb5"/>
    <circle cx="64" cy="192" r="47" fill="#3e5150" stroke="#e9dfc3" stroke-width="4"/>
    <g fill="none" stroke="#a8b2a7" stroke-width="3">
      <circle cx="64" cy="192" r="37"/><circle cx="64" cy="192" r="25"/>
      <path d="M20 192h88M64 148v88M33 161l62 62M33 223l62-62"/>
    </g><circle cx="64" cy="192" r="9" fill="#d5d6be"/>
    <rect x="128" y="128" width="128" height="128" fill="#dce4d9"/>
    <g stroke="#6e827b" stroke-width="3">${Array.from({ length: 10 }, (_, i) => `<path d="M141 ${144 + i * 10}h102"/>`).join('')}</g>
  </svg>`;
  const travel = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#234e59"/>
    <g font-family="WenQuanYi Zen Hei" fill="#fff0c8">
      <text x="128" y="28" font-size="23" text-anchor="middle">여행 안내</text>
      <text x="12" y="57" font-size="13">출발</text><text x="150" y="57" font-size="13">도착 · 승강장</text>
      ${['09:10  공항  01', '09:25  중앙  02', '09:40  시청  03'].map((s, i) => `<text x="15" y="${83 + i * 24}" font-size="17">${s}</text>`).join('')}
      <path d="M12 146h232" stroke="#dcc493" stroke-width="2"/>
      <text x="128" y="173" font-size="21" text-anchor="middle">승차권 · TICKETS</text>
      <rect x="20" y="186" width="216" height="41" rx="4" fill="#b9d1c2"/>
      <text x="128" y="212" font-size="17" fill="#285160" text-anchor="middle">출입구 →</text>
      <path d="M80 239h96" stroke="#ddc591" stroke-width="6"/>
    </g>
  </svg>`;
  cached = [await drawing(nameArt, 512, 384), await drawing(details, 256, 256),
    await drawing(travel, 256, 256), await woodTexture('oak', { size: 128, marks: false })];
  return cached;
}
