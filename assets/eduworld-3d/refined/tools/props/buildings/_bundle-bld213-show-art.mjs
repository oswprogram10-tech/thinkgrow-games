// One sign atlas, one display sheet, and one oak texture are shared by all four T08 models.
import { drawing, woodTexture } from '../../style.mjs';

export const REGIONS = {
  rental: [0, 0, 512, 144], battery: [0, 144, 512, 144],
  open: [0, 288, 128, 56], addressA: [128, 288, 128, 56],
  addressB: [256, 288, 128, 56], hours: [384, 288, 128, 56],
  rentalService: [0, 344, 256, 64], batteryService: [256, 344, 256, 64],
  return: [0, 408, 128, 48], recycle: [128, 408, 128, 48],
  screen: [256, 408, 128, 48], rear: [384, 408, 128, 48],
  rentalPoster: [0, 456, 128, 56], caution: [128, 456, 128, 56],
  slotA: [256, 456, 128, 56], slotB: [384, 456, 128, 56],
};

const text = (x, y, value, size, color = '#f8f4e8') =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="bold" fill="${color}">${value}</text>`;

function cell(key, bg, title, size = 27, color = '#f8f4e8') {
  const [x, y, w, h] = REGIONS[key];
  return `<rect x="${x + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="5" fill="${bg}"/>` +
    text(x + w / 2, y + h / 2 + size * .34, title, size, color);
}

let cached;
export function bundleTextures() {
  return cached ??= makeTextures();
}

async function makeTextures() {
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#f2ead6"/>
    <rect x="1" y="1" width="510" height="142" rx="8" fill="#28594f"/>
    <rect x="7" y="7" width="498" height="130" rx="5" fill="none" stroke="#ceb070" stroke-width="3"/>
    <path d="M24 72L36 42H82L99 72V99H22V76Z" fill="#b2decd"/>
    <path d="M39 48H77L87 69H31Z" fill="#28594f"/>
    <circle cx="38" cy="99" r="10" fill="#223b40"/><circle cx="82" cy="99" r="10" fill="#223b40"/>
    <path d="M26 80H42M80 80H95" stroke="#f0dea0" stroke-width="6"/>
    ${text(302, 70, '자동차 판매전시장', 44)}
    <path d="M122 88H484" stroke="#ceb070" stroke-width="2"/>
    ${text(302, 119, '신차 전시 · 시승 상담', 22, '#f0dea0')}
    <rect x="1" y="145" width="510" height="142" rx="8" fill="#456037"/>
    <rect x="7" y="151" width="498" height="130" rx="5" fill="none" stroke="#f0dea0" stroke-width="3"/>
    <rect x="29" y="176" width="61" height="74" rx="7" fill="none" stroke="#f8f4e8" stroke-width="6"/>
    <path d="M49 169H71" stroke="#f8f4e8" stroke-width="8"/>
    <path d="M65 186L47 216H62L53 243L78 207H63Z" fill="#f0dea0"/>
    ${text(302, 215, '배터리 교환소', 51)}
    <path d="M122 233H484" stroke="#f0dea0" stroke-width="2"/>
    ${text(302, 264, '충전 · 교환 · 안전 점검', 23, '#f0dea0')}
    ${cell('open', '#28594f', '영업중', 30)}
    ${cell('addressA', '#355971', '28-1', 35)}
    ${cell('addressB', '#6d553c', '28-2', 35)}
    ${cell('hours', '#f0dea0', '09–20', 30, '#28594f')}
    ${cell('rentalService', '#f2ead6', '예약 · 상담 · 차량 인수', 23, '#28594f')}
    ${cell('batteryService', '#f0dea0', '배터리 교환소 · 24H', 24, '#36543b')}
    ${cell('return', '#355971', '열쇠 반납', 23)}
    ${cell('recycle', '#456037', '분리수거', 23)}
    ${cell('screen', '#1d4841', '100%  준비', 21, '#b2decd')}
    ${cell('rear', '#355971', '관리실', 25)}
    ${cell('rentalPoster', '#f0dea0', '안전 운전', 23, '#355971')}
    ${cell('caution', '#f0dea0', '안전 점검', 23, '#456037')}
    ${cell('slotA', '#28594f', '01  교환', 24)}
    ${cell('slotB', '#355971', '02  충전', 24)}
  </svg>`;

  // Flat, opaque jade window illustrations, with maps, key racks and battery equipment behind the glass.
  const displays = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <defs><clipPath id="a"><rect width="128" height="128"/></clipPath>
    <clipPath id="b"><rect x="128" width="128" height="128"/></clipPath>
    <clipPath id="c"><rect y="128" width="128" height="128"/></clipPath>
    <clipPath id="d"><rect x="128" y="128" width="128" height="128"/></clipPath></defs>
    <g clip-path="url(#a)"><rect width="128" height="128" fill="#9fcfc5"/>
      <rect x="12" y="12" width="105" height="60" rx="2" fill="#a8ccb5" stroke="#b79768" stroke-width="4"/>
      <path d="M19 48L42 28L57 53L85 28L112 40M35 17L45 66M82 15L74 67" fill="none" stroke="#f8f4e8" stroke-width="5"/>
      <path d="M25 35L94 57" stroke="#c58b63" stroke-width="3"/>
      <circle cx="54" cy="48" r="4" fill="#355971"/>
      <rect x="9" y="96" width="110" height="32" fill="#b79768"/>
      <rect x="46" y="72" width="40" height="26" rx="2" fill="#355971"/>
      <rect x="50" y="76" width="32" height="17" fill="#9fcbbb"/>
      <path d="M64 98V103M51 104H79" stroke="#355971" stroke-width="4"/>
      <rect x="98" y="80" width="12" height="16" fill="#f0dea0"/>
    </g>
    <g clip-path="url(#b)"><rect x="128" width="128" height="128" fill="#9fcfc5"/>
      <rect x="141" y="12" width="101" height="74" rx="3" fill="#355971"/>
      <path d="M154 29H230M154 59H230" stroke="#ceb070" stroke-width="3"/>
      <g fill="none" stroke="#f0dea0" stroke-width="3">
      <circle cx="161" cy="39" r="4"/><path d="M161 44V52H167"/>
      <circle cx="185" cy="39" r="4"/><path d="M185 44V52H191"/>
      <circle cx="214" cy="39" r="4"/><path d="M214 44V52H220"/>
      <circle cx="174" cy="69" r="4"/><path d="M174 74V80H180"/>
      <circle cx="208" cy="69" r="4"/><path d="M208 74V80H214"/></g>
      <rect x="137" y="103" width="111" height="25" fill="#b79768"/>
      <path d="M145 102V89H166V102M173 102V91H194V102M202 102V87H226V102" fill="#c68c68" stroke="#f8f4e8" stroke-width="3"/>
    </g>
    <g clip-path="url(#c)"><rect y="128" width="128" height="128" fill="#9fcfc5"/>
      <rect x="9" y="137" width="110" height="106" fill="#456037"/>
      <path d="M12 185H116M12 235H116" stroke="#ceb070" stroke-width="5"/>
      <g fill="#a8ccb5" stroke="#f0dea0" stroke-width="2">
      <rect x="22" y="151" width="19" height="31" rx="3"/><rect x="54" y="151" width="19" height="31" rx="3"/>
      <rect x="86" y="151" width="19" height="31" rx="3"/><rect x="22" y="201" width="19" height="31" rx="3"/>
      <rect x="54" y="201" width="19" height="31" rx="3"/><rect x="86" y="201" width="19" height="31" rx="3"/></g>
      <path d="M28 148H35M60 148H67M92 148H99M28 198H35M60 198H67M92 198H99" stroke="#355971" stroke-width="4"/>
      <rect y="246" width="128" height="10" fill="#b79768"/>
    </g>
    <g clip-path="url(#d)"><rect x="128" y="128" width="128" height="128" fill="#9fcfc5"/>
      <rect x="144" y="141" width="95" height="45" rx="2" fill="#a8ccb5" stroke="#b79768" stroke-width="3"/>
      ${text(191, 170, '안전 충전', 17, '#355971')}
      <rect x="137" y="226" width="111" height="30" fill="#b79768"/>
      <rect x="150" y="191" width="37" height="29" rx="2" fill="#355971"/>
      <rect x="154" y="195" width="29" height="19" fill="#a8ccb5"/>
      <path d="M168 219V225H179" stroke="#355971" stroke-width="3"/>
      <rect x="207" y="194" width="22" height="32" rx="3" fill="#456037"/>
      <path d="M214 189H223M215 200V217M210 208H223" stroke="#f0dea0" stroke-width="3"/>
    </g>
  </svg>`;

  return [await drawing(signs, 512, 512), await drawing(displays, 256, 256),
    await woodTexture('oak', { size: 128, marks: false })];
}
