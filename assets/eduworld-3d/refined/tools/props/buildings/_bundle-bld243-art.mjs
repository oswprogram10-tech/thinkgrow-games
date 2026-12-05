import { drawing } from '../../style.mjs';

const mainSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256" viewBox="0 0 512 256">
<rect width="512" height="256" fill="#f3ead2"/>
<g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
 <g><rect x="4" y="4" width="248" height="120" rx="12" fill="#285b55" stroke="#e0bd69" stroke-width="7"/><text x="128" y="57" font-size="36" font-weight="bold" fill="#fff3d3">도시철도역</text><text x="128" y="96" font-size="21" letter-spacing="2" fill="#f0d997">CITY RAIL · 02</text></g>
 <g><rect x="260" y="4" width="248" height="120" rx="12" fill="#704238" stroke="#ddb66d" stroke-width="7"/><text x="384" y="57" font-size="36" font-weight="bold" fill="#fff0d9">고속철도역</text><text x="384" y="96" font-size="21" letter-spacing="2" fill="#f2d39a">EXPRESS · KTX</text></g>
 <g><rect x="4" y="132" width="248" height="120" rx="12" fill="#356c53" stroke="#e1c579" stroke-width="7"/><text x="128" y="185" font-size="33" font-weight="bold" fill="#fff1d2">보존철도 관광역</text><text x="128" y="224" font-size="20" letter-spacing="2" fill="#f3daa0">HERITAGE RAIL · 1931</text></g>
 <g><rect x="260" y="132" width="248" height="120" rx="12" fill="#285b67" stroke="#e1be77" stroke-width="7"/><text x="384" y="185" font-size="33" font-weight="bold" fill="#fff1d5">보존철도 관광역</text><text x="384" y="224" font-size="20" letter-spacing="2" fill="#f1d79e">STEAM LINE · 10</text></g>
</g></svg>`;

const smallSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="192" viewBox="0 0 512 192">
<rect width="512" height="192" fill="#f5edd9"/>
<g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle" fill="#244d4d">
 <g><rect x="3" y="3" width="122" height="88" rx="8" fill="#e7dfc7" stroke="#7b5937" stroke-width="4"/><text x="64" y="42" font-size="24" font-weight="bold">S12</text><text x="64" y="72" font-size="18">역 번호</text></g>
 <g><rect x="131" y="3" width="122" height="88" rx="8" fill="#f9f3e5" stroke="#518276" stroke-width="4"/><text x="192" y="42" font-size="22" font-weight="bold">열차 시간표</text><text x="192" y="72" font-size="16">첫차 05:30</text></g>
 <g><rect x="259" y="3" width="122" height="88" rx="8" fill="#f3e9d3" stroke="#bd8734" stroke-width="4"/><text x="320" y="42" font-size="22" font-weight="bold">매표소</text><text x="320" y="72" font-size="16">TICKETS</text></g>
 <g><rect x="387" y="3" width="122" height="88" rx="8" fill="#e1eee6" stroke="#3e7f70" stroke-width="4"/><text x="448" y="42" font-size="22" font-weight="bold">출구 →</text><text x="448" y="72" font-size="16">EXIT</text></g>
 <g><rect x="3" y="99" width="122" height="88" rx="8" fill="#e7f0e7" stroke="#4e8060" stroke-width="4"/><text x="64" y="138" font-size="22" font-weight="bold">관광 열차</text><text x="64" y="168" font-size="16">HERITAGE</text></g>
 <g><rect x="131" y="99" width="122" height="88" rx="8" fill="#f4e7db" stroke="#a35e42" stroke-width="4"/><text x="192" y="138" font-size="22" font-weight="bold">플랫폼 2</text><text x="192" y="168" font-size="16">TRACK 02</text></g>
 <g><rect x="259" y="99" width="122" height="88" rx="8" fill="#e0ebed" stroke="#4e7580" stroke-width="4"/><text x="320" y="138" font-size="22" font-weight="bold">운행 안내</text><text x="320" y="168" font-size="16">INFORMATION</text></g>
 <g><rect x="387" y="99" width="122" height="88" rx="8" fill="#eee7d7" stroke="#827557" stroke-width="4"/><text x="448" y="138" font-size="22" font-weight="bold">안내소</text><text x="448" y="168" font-size="16">INFORMATION</text></g>
</g></svg>`;

export async function bundleTextures() {
  return [await drawing(mainSvg, 512, 256), await drawing(smallSvg, 512, 192)];
}

export const MAIN_LABELS = {
  city: [0, 0, 256, 128],
  high: [256, 0, 256, 128],
  transfer: [0, 128, 256, 128],
  transferB: [256, 128, 256, 128],
};

export const SMALL_LABELS = {
  station: [0, 0, 128, 96], timetable: [128, 0, 128, 96], tickets: [256, 0, 128, 96], exit: [384, 0, 128, 96],
  transfer: [0, 96, 128, 96], platform: [128, 96, 128, 96], notice: [256, 96, 128, 96], info: [384, 96, 128, 96],
};
