import { PALETTE as P, drawing, woodTexture, brickTexture } from '../../style.mjs';

// All four buildings embed the same six small images, including both sign variants.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      ${[
        ['교통약자', '이동지원센터', '#315e55', false],
        ['교통약자', '이동지원센터', '#3e536b', false],
        ['교통정보', '안내센터', '#315965', true],
        ['교통정보', '안내센터', '#554e69', true],
      ].map(([a, b, bg, info], i) => `<g transform="translate(0,${i * 64})">
        <rect width="256" height="64" fill="${bg}"/>
        <rect x="2" y="2" width="252" height="60" rx="3" fill="none" stroke="#dec18b" stroke-width="2"/>
        ${info
          ? '<circle cx="31" cy="31" r="20" fill="none" stroke="#f8eed6" stroke-width="3"/><circle cx="31" cy="20" r="3" fill="#f8eed6"/><path d="M31 29V44M25 44H37" stroke="#f8eed6" stroke-width="4" fill="none"/>'
          : '<circle cx="29" cy="14" r="5" fill="#f8eed6"/><path d="M27 23V36H39L45 48M28 29H39M23 32A13 13 0 1 0 37 46" stroke="#f8eed6" stroke-width="3.5" fill="none" stroke-linecap="round"/>'}
        <text x="151" y="27" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" font-weight="bold" fill="#fff3d5">${a}</text>
        <text x="151" y="53" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" font-weight="bold" fill="#fff3d5">${b}</text>
      </g>`).join('')}
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f2ead6"/>
      ${['16-41', '16-42', '16-51', '16-52'].map((t, i) => `<g transform="translate(${i % 2 * 128},${Math.floor(i / 2) * 32})"><rect x="2" y="2" width="124" height="28" rx="3" fill="${i < 2 ? '#315e55' : '#315965'}"/><text x="64" y="24" text-anchor="middle" font-family="sans-serif" font-size="23" font-weight="bold" fill="#fff3d5">${t}</text></g>`).join('')}
      <rect x="2" y="66" width="252" height="30" rx="3" fill="#315e55"/>
      <text x="128" y="88" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff3d5">안내중 · 09–18시</text>
      <text x="128" y="119" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#315965">직원 출입구</text>
      <g transform="translate(0,128)"><rect x="2" y="2" width="124" height="62" rx="3" fill="#fff4dd"/><text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315e55">이동지원 예약</text><text x="64" y="48" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#315e55">상담 · 동행 · 배차</text></g>
      <g transform="translate(128,128)"><rect x="2" y="2" width="124" height="62" rx="3" fill="#fff4dd"/><text x="64" y="24" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315965">우리 동네 교통</text><text x="64" y="48" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="#554e69">버스 · 철도 · 도보</text></g>
      <rect x="2" y="196" width="124" height="26" rx="3" fill="#315e55"/>
      <rect x="130" y="196" width="124" height="26" rx="3" fill="#315965"/>
      <text x="64" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff3d5">종이</text>
      <text x="192" y="215" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff3d5">재활용</text>
      <g transform="translate(0,224)"><rect x="2" y="2" width="30" height="30" rx="3" fill="#315965"/><circle cx="16" cy="8" r="3" fill="#fff3d5"/><path d="M15 13V21H22L26 27M13 19A7 7 0 1 0 21 26" stroke="#fff3d5" stroke-width="2" fill="none"/></g>
      <text x="94" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315e55">예약 상담</text>
      <text x="192" y="247" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="#315965">길찾기 안내</text>
    </svg>`, 256, 256),
    // Sparse flat room illustrations leave most of each original jade pane clear.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <defs><g id="room"><rect width="128" height="128" fill="#9fcfc5"/><path d="M0 0H8V108H0ZM128 0H120V108H128Z" fill="#f2ead6"/><path d="M4 0V104M124 0V104" stroke="#deccb0" stroke-width="1.5"/></g></defs>
      <g><use href="#room"/><rect x="18" y="91" width="36" height="7" rx="2" fill="#d5b88b"/><path d="M22 98V114M49 98V114" stroke="#887253" stroke-width="3"/><rect x="24" y="72" width="23" height="17" rx="2" fill="#3e536b"/><rect x="27" y="75" width="17" height="10" fill="#b0d0e0"/><path d="M35 89V92" stroke="#3e536b" stroke-width="3"/><circle cx="88" cy="102" r="13" fill="none" stroke="#526778" stroke-width="4"/><path d="M84 70V93H104L111 111M85 82H103" stroke="#f2ead6" stroke-width="5" fill="none"/><circle cx="85" cy="60" r="6" fill="#f2ead6"/></g>
      <g transform="translate(128,0)"><use href="#room"/><rect x="21" y="72" width="38" height="5" fill="#d6b183"/><path d="M25 77V111M55 77V111" stroke="#8c7157" stroke-width="3"/><rect x="28" y="51" width="25" height="19" rx="2" fill="#3e536b"/><rect x="31" y="54" width="19" height="12" fill="#b0d0e0"/><rect x="77" y="84" width="27" height="15" rx="3" fill="#b5a8ce"/><path d="M81 100V111M101 100V111M81 84V74H101V84" stroke="#6c7e76" stroke-width="3" fill="none"/><rect x="81" y="27" width="27" height="28" fill="#fff3d5"/><path d="M86 36H103M86 42H101M86 48H97" stroke="#668c8b" stroke-width="2"/></g>
      <g transform="translate(0,128)"><use href="#room"/><rect x="20" y="25" width="40" height="43" rx="2" fill="#fff3d5"/><path d="M27 60V34H51M27 48H46V34M46 48V60H54" stroke="#6b9d90" stroke-width="3" fill="none"/><circle cx="27" cy="48" r="3" fill="#d5a36a"/><circle cx="46" cy="48" r="3" fill="#b5a8ce"/><rect x="68" y="90" width="40" height="6" fill="#d5b88b"/><path d="M72 96V113M104 96V113" stroke="#887253" stroke-width="3"/><rect x="76" y="69" width="25" height="19" rx="2" fill="#315965"/><rect x="79" y="72" width="19" height="12" fill="#b0d0e0"/></g>
      <g transform="translate(128,128)"><use href="#room"/><path d="M19 105H59M19 84H59" stroke="#c2a178" stroke-width="4"/><path d="M22 84V114M56 84V114" stroke="#887253" stroke-width="3"/><path d="M27 82V65M37 82V61M47 82V66" stroke="#e6b299" stroke-width="7"/><rect x="83" y="97" width="17" height="17" fill="#cfa07c"/><path d="M91 97V74M90 88L81 78M92 83L102 71" stroke="#607f6e" stroke-width="4"/><ellipse cx="80" cy="75" rx="7" ry="4" fill="#7eab8e"/><ellipse cx="103" cy="69" rx="8" ry="5" fill="#7eab8e"/></g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 311 }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream, seed: 311 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff4dd"/>
      ${['#315965', '#554e69'].map((color, i) => `<g transform="translate(${i * 128},0)">
        <rect x="3" y="3" width="122" height="122" rx="3" fill="#fff4dd" stroke="${color}" stroke-width="2"/>
        <rect x="3" y="3" width="122" height="24" fill="${color}"/>
        <text x="64" y="21" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff3d5">동네 교통 안내</text>
        <path d="M25 105V42H66V82H106M25 66H96V105M46 42V105" stroke="#719d8e" stroke-width="5" fill="none"/>
        <path d="M25 87H82V43H108" stroke="#b29cbe" stroke-width="5" fill="none"/>
        ${[[25, 42], [25, 66], [25, 87], [46, 66], [46, 87], [66, 66], [82, 66], [82, 87], [96, 82], [106, 82]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#fff4dd" stroke="${color}" stroke-width="1.5"/>`).join('')}
        <circle cx="46" cy="87" r="6" fill="#d5a36a"/>
        <path d="M44 87H48M46 85V89" stroke="#fff4dd" stroke-width="1.5"/>
        <text x="64" y="119" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="${color}">여기에서 출발해요</text>
      </g>`).join('')}
      ${['버스 도착 안내', '실시간 교통 안내'].map((title, i) => `<g transform="translate(${i * 128},128)">
        <rect x="3" y="3" width="122" height="124" rx="3" fill="${i ? '#344457' : '#fff4dd'}" stroke="#315965" stroke-width="2"/>
        <rect x="3" y="3" width="122" height="26" fill="${i ? '#554e69' : '#315965'}"/>
        <text x="64" y="22" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="#fff3d5">${title}</text>
        ${[['101', '3분'], ['203', '7분'], ['마을', '12분']].map(([route, time], n) => `<text x="15" y="51" transform="translate(0,${n * 24})" font-family="WenQuanYi Zen Hei" font-size="15" fill="${i ? '#b2decd' : '#315965'}">${route}</text><text x="111" y="51" transform="translate(0,${n * 24})" text-anchor="end" font-family="WenQuanYi Zen Hei" font-size="15" fill="${i ? '#f0dea0' : '#554e69'}">${time}</text><path d="M12 ${57 + n * 24}H116" stroke="${i ? '#607c80' : '#deccb0'}" stroke-width="1"/>`).join('')}
        <text x="64" y="120" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="${i ? '#f0dea0' : '#315965'}">길찾기 · 환승 안내</text>
      </g>`).join('')}
    </svg>`, 256, 256),
  ]);
}
