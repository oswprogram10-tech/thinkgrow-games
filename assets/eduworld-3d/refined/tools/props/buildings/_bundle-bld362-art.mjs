import { drawing, woodTexture } from '../../style.mjs';

// Identical atlas and wood images are reused by all four members of the bundle.
let cached;
export function bundleTextures() {
  return cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#173f35"/>
      <rect x="256" width="256" height="96" fill="#183952"/>
      <rect y="96" width="256" height="96" fill="#185049"/>
      <rect x="256" y="96" width="256" height="96" fill="#333b67"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff1c9">
        <g font-size="30"><text x="128" y="48">평생학습관</text><text x="384" y="48">평생학습관</text></g>
        <g font-size="26"><text x="128" y="145">다문화교류센터</text><text x="384" y="145">다문화교류센터</text></g>
        <g font-size="12" fill="#d4e7bd"><text x="128" y="74">배움으로 만나는 우리 동네</text><text x="384" y="74">책 · 문화 · 열린 배움터</text>
          <text x="128" y="170">서로의 문화를 잇는 공간</text><text x="384" y="170">함께 배우는 세계 이야기</text></g>
      </g>
      <rect y="192" width="512" height="64" fill="#f7edcf"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#244f48" font-size="22">
        <text x="64" y="221">배움길 16</text><text x="192" y="221">배움길 18</text><text x="320" y="221">이음길 21</text><text x="448" y="221">이음길 23</text>
        <text x="64" y="250" font-size="17">열려 있어요</text><text x="192" y="250" font-size="17">안내 · 접수</text><text x="320" y="250" font-size="17">분리 배출</text><text x="448" y="250" font-size="17">직원 출입구</text>
      </g>
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f9efd4"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <rect x="5" y="5" width="118" height="115" rx="4" fill="#254f43"/>
        <text x="64" y="30" fill="#ffefc4" font-size="18">배움 소식</text>
        <rect x="13" y="41" width="102" height="66" fill="#f3dfb3"/>
        <text x="64" y="62" font-size="13" fill="#31564c">독서 · 글쓰기</text><text x="64" y="82" font-size="13" fill="#31564c">생활 공예 교실</text><text x="64" y="101" font-size="11" fill="#31564c">누구나 함께해요</text>
        <rect x="133" y="5" width="118" height="115" rx="4" fill="#3b456c"/>
        <text x="192" y="30" fill="#ffefc4" font-size="18">이음 소식</text>
        <rect x="141" y="41" width="102" height="66" fill="#f5dfbc"/>
        <text x="192" y="63" font-size="13" fill="#44476b">한국어 교실</text><text x="192" y="82" font-size="13" fill="#44476b">세계 문화 모임</text><text x="192" y="101" font-size="11" fill="#44476b">모두를 환영합니다</text>
        <rect x="7" y="134" width="114" height="114" rx="4" fill="#e4c293"/>
        <path d="M20 157 Q42 150 63 162 Q85 150 108 157 L108 222 Q85 214 63 226 Q42 214 20 222Z" fill="#fffae7" stroke="#856847" stroke-width="3"/>
        <path d="M63 162V226M28 169L54 173M28 182L54 186M73 173L99 168M73 186L99 181" stroke="#9caa8c" stroke-width="3"/>
        <text x="64" y="242" font-size="13" fill="#36564b">작은 책 쉼터</text>
        <rect x="135" y="134" width="114" height="114" rx="4" fill="#d4e2ca"/>
        <circle cx="192" cy="183" r="35" fill="#72b7b3" stroke="#355b60" stroke-width="3"/>
        <path d="M160 174L175 158L187 171L178 185L186 196L173 212M205 153L201 171L219 182L210 194L220 204" fill="#d4dfa4"/>
        <ellipse cx="192" cy="183" rx="16" ry="35" fill="none" stroke="#e2f0d7" stroke-width="2"/>
        <text x="192" y="242" font-size="13" fill="#365660">문화로 만나요</text>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
  ]);
}
