import { drawing, roofTexture } from '../../style.mjs';

let shared;

// Two reused atlases carry all four Korean ferry hall names and their wayfinding.
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#f5ecd6"/>
      <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
        <g><rect x="5" y="5" width="246" height="118" rx="9" fill="#536a35" stroke="#e0bd70" stroke-width="6"/>
          <circle cx="39" cy="64" r="22" fill="#f5ecd6"/><path d="M21 69h36l-7 8H29zm13-8 5-12 5 12m-11 0h20" fill="none" stroke="#536a35" stroke-width="4" stroke-linejoin="round"/>
          <text x="151" y="55" font-size="30" font-weight="bold" fill="#fff6df">도선장 대합실</text><text x="151" y="91" font-size="19" fill="#ead39b">FERRY WAITING HALL · A</text></g>
        <g><rect x="261" y="5" width="246" height="118" rx="9" fill="#245b57" stroke="#cf9868" stroke-width="6"/>
          <circle cx="295" cy="64" r="22" fill="#f5ecd6"/><path d="M277 69h36l-7 8h-22zm13-8 5-12 5 12m-11 0h20" fill="none" stroke="#245b57" stroke-width="4" stroke-linejoin="round"/>
          <text x="407" y="55" font-size="29" font-weight="bold" fill="#fff6df">도선장 대합실</text><text x="407" y="91" font-size="19" fill="#f0c997">FERRY WAITING HALL · B</text></g>
        <g><rect x="5" y="133" width="246" height="118" rx="9" fill="#39785e" stroke="#e1bc74" stroke-width="6"/>
          <path d="M23 204h43l-8 9H32zm13-9v-17h17v17m-20 12v12m24-12v12" fill="none" stroke="#f6f0dd" stroke-width="4" stroke-linejoin="round"/>
          <text x="153" y="183" font-size="27" font-weight="bold" fill="#fff6df">섬마을 선착장</text><text x="153" y="216" font-size="19" fill="#f1d39a">선착장 대합동 · A</text></g>
        <g><rect x="261" y="133" width="246" height="118" rx="9" fill="#285f69" stroke="#d69470" stroke-width="6"/>
          <path d="M279 204h43l-8 9h-27zm13-9v-17h17v17m-20 12v12m24-12v12" fill="none" stroke="#f6f0dd" stroke-width="4" stroke-linejoin="round"/>
          <text x="407" y="183" font-size="27" font-weight="bold" fill="#fff6df">섬마을 선착장</text><text x="407" y="216" font-size="19" fill="#f3c99b">선착장 대합동 · B</text></g>
      </g></svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#f4ead4"/>
      <g font-family="WenQuanYi Zen Hei, sans-serif" text-anchor="middle">
        <g><rect x="4" y="4" width="124" height="76" rx="7" fill="#f1dfb0" stroke="#416e57" stroke-width="4"/><text x="66" y="37" font-size="21" font-weight="bold" fill="#315847">운항 안내</text><text x="66" y="64" font-size="15" fill="#315847">SAILINGS</text></g>
        <g><rect x="132" y="4" width="124" height="76" rx="7" fill="#dcebe8" stroke="#36736d" stroke-width="4"/><text x="194" y="37" font-size="21" font-weight="bold" fill="#28605b">대합실</text><text x="194" y="64" font-size="15" fill="#28605b">WAITING</text></g>
        <g><rect x="260" y="4" width="124" height="76" rx="7" fill="#e9d7c2" stroke="#985a47" stroke-width="4"/><text x="322" y="37" font-size="21" font-weight="bold" fill="#754137">직원 출입</text><text x="322" y="64" font-size="15" fill="#754137">STAFF</text></g>
        <g><rect x="388" y="4" width="120" height="76" rx="7" fill="#e1eedf" stroke="#4b8060" stroke-width="4"/><text x="448" y="37" font-size="21" font-weight="bold" fill="#356447">영업중</text><text x="448" y="64" font-size="15" fill="#356447">OPEN</text></g>
        <g><rect x="4" y="90" width="124" height="76" rx="7" fill="#f1e6c9" stroke="#a26e35" stroke-width="4"/><text x="66" y="123" font-size="21" font-weight="bold" fill="#744d2c">12-3</text><text x="66" y="150" font-size="15" fill="#744d2c">선착장</text></g>
        <g><rect x="132" y="90" width="124" height="76" rx="7" fill="#e1ebef" stroke="#416d7a" stroke-width="4"/><text x="194" y="123" font-size="19" font-weight="bold" fill="#365e6b">승선 안내</text><text x="194" y="150" font-size="15" fill="#365e6b">BOARDING</text></g>
        <g><rect x="260" y="90" width="124" height="76" rx="7" fill="#f2e1d5" stroke="#965040" stroke-width="4"/><text x="322" y="123" font-size="21" font-weight="bold" fill="#754137">매표소</text><text x="322" y="150" font-size="15" fill="#754137">TICKETS</text></g>
        <g><rect x="388" y="90" width="120" height="76" rx="7" fill="#e4efdc" stroke="#4d7e59" stroke-width="4"/><text x="448" y="123" font-size="19" font-weight="bold" fill="#3b6848">안전 승선</text><text x="448" y="150" font-size="14" fill="#3b6848">LIFE JACKET</text></g>
        <g><rect x="4" y="176" width="244" height="76" rx="7" fill="#e7ddd0" stroke="#6a5e55" stroke-width="4"/><text x="126" y="208" font-size="20" font-weight="bold" fill="#4f4944">직원 출입구 · SERVICE</text><text x="126" y="235" font-size="15" fill="#4f4944">승객은 정문을 이용하세요</text></g>
        <g><rect x="256" y="176" width="252" height="76" rx="7" fill="#dcebe8" stroke="#36736d" stroke-width="4"/><text x="382" y="208" font-size="20" font-weight="bold" fill="#28605b">섬마을 선착장</text><text x="382" y="235" font-size="15" fill="#28605b">안전하고 즐거운 여행</text></g>
      </g></svg>`, 512, 256),
    roofTexture([95, 118, 127], { size: 256, rows: 8, seed: 281 }),
  ]);
}

export const MAIN_LABELS = {
  dockA: [0, 0, 256, 128], dockB: [256, 0, 256, 128],
  islandA: [0, 128, 256, 128], islandB: [256, 128, 256, 128],
};
export const SMALL_LABELS = {
  sailing: [0, 0, 128, 80], waiting: [128, 0, 128, 80], staff: [256, 0, 128, 80], open: [384, 0, 128, 80],
  number: [0, 86, 128, 80], boarding: [128, 86, 128, 80], tickets: [256, 86, 128, 80], safety: [384, 86, 128, 80],
  service: [4, 176, 244, 76], island: [256, 176, 252, 76],
};
