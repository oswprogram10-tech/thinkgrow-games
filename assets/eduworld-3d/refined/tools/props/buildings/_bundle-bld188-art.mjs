import { drawing, woodTexture } from '../../style.mjs';

// The same three images are embedded in every member of this bundle.
export async function workshopTextures() {
  const signs = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect width="512" height="128" fill="#496b70"/>
      <rect x="7" y="7" width="498" height="114" rx="5" fill="none" stroke="#eddda8" stroke-width="3"/>
      <path d="M29 57h24m-12-12v24m-8-20 16 16m0-16L33 65" stroke="#eddda8" stroke-width="5"/>
      <text x="276" y="67" font-size="48" fill="#fff4d7">선박 기관정비동</text>
      <text x="256" y="108" font-size="18" fill="#e5d9b6">기관 · 동력 · 정밀 점검</text>
      <rect y="128" width="512" height="128" fill="#526477"/>
      <rect x="7" y="135" width="498" height="114" rx="5" fill="none" stroke="#efd5a2" stroke-width="3"/>
      <circle cx="30" cy="181" r="14" fill="none" stroke="#efd5a2" stroke-width="7"/>
      <text x="279" y="194" font-size="38" fill="#fff4d7">선박 안전장비 정비동</text>
      <text x="256" y="235" font-size="18" fill="#e9ddc0">구명장비 · 소화설비 · 정기검사</text>
    </g>
  </svg>`, 512, 256);
  const details = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect width="256" height="256" fill="#fff4d7"/>
      <rect width="256" height="48" fill="#496b70"/>
      <g fill="#fff4d7" font-size="19"><text x="64" y="30">해안로 13-6</text><text x="192" y="30">해안로 13-7</text></g>
      <g fill="#526477" font-size="23"><text x="42" y="79">01</text><text x="128" y="79">02</text><text x="214" y="79">03</text></g>
      <path d="M0 95h256" stroke="#ce9678" stroke-width="3"/>
      <text x="64" y="116" font-size="14" fill="#526477">관계자 외</text>
      <text x="64" y="135" font-size="14" fill="#526477">출입금지</text>
      <rect x="128" y="96" width="128" height="48" fill="#eddda0"/>
      <text x="192" y="128" font-size="23" fill="#496b70">안전제일</text>
      <rect x="3" y="147" width="90" height="74" rx="2" fill="#fffaf0" stroke="#526477" stroke-width="3"/>
      <text x="48" y="166" font-size="16" fill="#496b70">장비 점검표</text>
      <g stroke="#98b9b2" stroke-width="2"><path d="M13 178h70M13 191h70M13 204h70M25 173v38M58 173v38"/></g>
      <g fill="#ce9678"><path d="m15 182 3 3 5-6m-8 19 3 3 5-6m-8 19 3 3 5-6"/></g>
      <rect x="98" y="148" width="154" height="72" rx="4" fill="#bec2c6"/>
      <circle cx="140" cy="184" r="29" fill="#566476"/>
      <g stroke="#bec2c6" stroke-width="3"><circle cx="140" cy="184" r="21" fill="none"/><path d="M112 184h56m-28-28v56m-20-48 40 40m0-40-40 40"/></g>
      <g stroke="#566476" stroke-width="4"><path d="M183 161h56m-56 10h56m-56 10h56m-56 10h56m-56 10h56m-56 10h56"/></g>
      <rect y="224" width="86" height="32" fill="#496b70"/><rect x="86" y="224" width="84" height="32" fill="#b2decd"/><rect x="170" y="224" width="86" height="32" fill="#ce9678"/>
      <g font-size="16"><text x="43" y="246" fill="#fff4d7">영업중</text><text x="128" y="246" fill="#496b70">재활용</text><text x="213" y="246" fill="#fff4d7">정비 중</text></g>
    </g>
  </svg>`, 256, 256);
  return [signs, details, await woodTexture('oak', { size: 128, seed: 188, marks: false })];
}

export const LABEL = {
  engine: [0, 0, 512, 128, 512, 256],
  safety: [0, 128, 512, 128, 512, 256],
  engineNumber: [0, 0, 128, 48], safetyNumber: [128, 0, 128, 48],
  bay1: [0, 48, 84, 48], bay2: [86, 48, 84, 48], bay3: [172, 48, 84, 48],
  staff: [0, 96, 128, 48], safe: [128, 96, 128, 48],
  checklist: [0, 144, 96, 80], fan: [98, 148, 154, 72],
  open: [0, 224, 86, 32], recycle: [86, 224, 84, 32], work: [170, 224, 86, 32],
};
