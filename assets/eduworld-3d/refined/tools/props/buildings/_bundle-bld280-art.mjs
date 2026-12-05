import { drawing, glassTexture, roofTexture } from '../../style.mjs';

let shared;

// Two small atlases keep Korean wayfinding legible without multiplying textures on
// each of the four otherwise very similar terminal models.
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#f0e6c9"/>
      <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
        <g><rect x="5" y="5" width="246" height="118" rx="10" fill="#28615d" stroke="#d8b66b" stroke-width="6"/>
          <text x="128" y="57" font-size="31" font-weight="bold" fill="#fff5d9">국제여객선 터미널</text><text x="128" y="94" font-size="20" fill="#efcf8b">INTERNATIONAL FERRY</text></g>
        <g><rect x="261" y="5" width="246" height="118" rx="10" fill="#315e75" stroke="#d9b76d" stroke-width="6"/>
          <text x="384" y="57" font-size="34" font-weight="bold" fill="#fff5d9">크루즈 터미널</text><text x="384" y="94" font-size="20" fill="#efcf8b">CRUISE TERMINAL</text></g>
        <g><rect x="5" y="133" width="246" height="118" rx="10" fill="#397052" stroke="#d8b66b" stroke-width="6"/>
          <text x="128" y="185" font-size="32" font-weight="bold" fill="#fff5d9">국제여객선 · B</text><text x="128" y="222" font-size="20" fill="#efcf8b">EXPANDED HALL</text></g>
        <g><rect x="261" y="133" width="246" height="118" rx="10" fill="#824d45" stroke="#d9b76d" stroke-width="6"/>
          <text x="384" y="185" font-size="34" font-weight="bold" fill="#fff5d9">크루즈 · B</text><text x="384" y="222" font-size="20" fill="#efcf8b">CRUISE HALL</text></g>
      </g></svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#f5ecd9"/>
      <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
        <g><rect x="4" y="4" width="124" height="76" rx="7" fill="#2c615d" stroke="#c49445" stroke-width="4"/><text x="66" y="38" font-size="21" font-weight="bold" fill="#fff4d1">출입구</text><text x="66" y="65" font-size="16" fill="#efd18e">ENTRANCE</text></g>
        <g><rect x="132" y="4" width="124" height="76" rx="7" fill="#f1dfb0" stroke="#3f756b" stroke-width="4"/><text x="194" y="38" font-size="21" font-weight="bold" fill="#285953">매표소</text><text x="194" y="65" font-size="16" fill="#285953">TICKETS</text></g>
        <g><rect x="260" y="4" width="124" height="76" rx="7" fill="#e9d7c2" stroke="#8a5246" stroke-width="4"/><text x="322" y="38" font-size="20" font-weight="bold" fill="#673d3b">운항 안내</text><text x="322" y="65" font-size="16" fill="#673d3b">INFO</text></g>
        <g><rect x="388" y="4" width="120" height="76" rx="7" fill="#e1eedf" stroke="#4b8060" stroke-width="4"/><text x="448" y="38" font-size="20" font-weight="bold" fill="#356447">영업중</text><text x="448" y="65" font-size="16" fill="#356447">OPEN</text></g>
        <g><rect x="4" y="90" width="124" height="76" rx="7" fill="#f1e6c9" stroke="#a26e35" stroke-width="4"/><text x="66" y="124" font-size="20" font-weight="bold" fill="#744d2c">T12-A</text><text x="66" y="151" font-size="16" fill="#744d2c">2번 출입구</text></g>
        <g><rect x="132" y="90" width="124" height="76" rx="7" fill="#e1ebef" stroke="#416d7a" stroke-width="4"/><text x="194" y="124" font-size="20" font-weight="bold" fill="#365e6b">T12-B</text><text x="194" y="151" font-size="16" fill="#365e6b">확장홀</text></g>
        <g><rect x="260" y="90" width="124" height="76" rx="7" fill="#f2e1d5" stroke="#965040" stroke-width="4"/><text x="322" y="124" font-size="19" font-weight="bold" fill="#754137">수하물</text><text x="322" y="151" font-size="16" fill="#754137">BAGGAGE</text></g>
        <g><rect x="388" y="90" width="120" height="76" rx="7" fill="#e4efdc" stroke="#4d7e59" stroke-width="4"/><text x="448" y="124" font-size="19" font-weight="bold" fill="#3b6848">탑승 대기</text><text x="448" y="151" font-size="16" fill="#3b6848">BOARDING</text></g>
        <g><rect x="4" y="176" width="244" height="76" rx="7" fill="#e7ddd0" stroke="#6a5e55" stroke-width="4"/><text x="126" y="211" font-size="22" font-weight="bold" fill="#4f4944">직원 출입구  ·  SERVICE</text><text x="126" y="237" font-size="16" fill="#4f4944">비상구 뒤편</text></g>
        <g><rect x="256" y="176" width="252" height="76" rx="7" fill="#dcebe8" stroke="#36736d" stroke-width="4"/><text x="382" y="211" font-size="22" font-weight="bold" fill="#28605b">안전한 여행 되세요</text><text x="382" y="237" font-size="16" fill="#28605b">HAVE A NICE VOYAGE</text></g>
      </g></svg>`, 512, 256),
    roofTexture([66, 83, 88], { size: 256, rows: 7, seed: 280 }),
    glassTexture({ tint: [116, 174, 177], curtain: [226, 219, 190], size: 128, seed: 280 }),
  ]);
}

export const MAIN_LABELS = {
  ferryA: [0, 0, 256, 128], cruiseA: [256, 0, 256, 128],
  ferryB: [0, 128, 256, 128], cruiseB: [256, 128, 256, 128],
};
export const SMALL_LABELS = {
  entrance: [0, 0, 128, 80], tickets: [128, 0, 128, 80], info: [256, 0, 128, 80], open: [384, 0, 128, 80],
  numberA: [0, 86, 128, 80], numberB: [128, 86, 128, 80], baggage: [256, 86, 128, 80], boarding: [384, 86, 128, 80],
  service: [4, 176, 244, 76], voyage: [256, 176, 252, 76],
};
