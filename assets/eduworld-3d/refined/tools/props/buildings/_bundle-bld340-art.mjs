import { drawing, woodTexture } from '../../style.mjs';

const names = ['실내농구장', '실내농구장', '실내배구장', '실내배구장'];
const colors = ['#9c4e2f', '#264e68', '#28685c', '#784858'];
let cached;

export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      ${names.map((name, i) => `<g transform="translate(0 ${i * 64})">
        <rect width="512" height="64" fill="${colors[i]}"/>
        <rect x="4" y="4" width="504" height="56" rx="3" fill="none" stroke="#ebcf88" stroke-width="2"/>
        <g fill="#fff2ce" font-family="WenQuanYi Zen Hei" text-anchor="middle">
          <text x="256" y="49" font-size="50" font-weight="bold">${name}</text>
        </g>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff1d2"/>
      <rect width="128" height="32" fill="#9c4e2f"/><rect x="128" width="128" height="32" fill="#264e68"/>
      <rect y="32" width="128" height="32" fill="#28685c"/><rect x="128" y="32" width="128" height="32" fill="#784858"/>
      <rect y="96" width="128" height="96" fill="#944629"/><rect x="128" y="96" width="128" height="96" fill="#245e59"/>
      <rect y="192" width="128" height="32" fill="#315448"/><rect x="128" y="192" width="128" height="32" fill="#7b653a"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <g fill="#fff1d2" font-size="24" font-weight="bold">
          <text x="64" y="25">12-21</text><text x="192" y="25">12-22</text>
          <text x="64" y="57">12-31</text><text x="192" y="57">12-32</text>
          <text x="64" y="118" font-size="20">동네 농구교실</text><text x="192" y="118" font-size="20">동네 배구교실</text>
          <text x="64" y="213" font-size="19">재활용</text><text x="192" y="213" font-size="19">일반 쓰레기</text>
        </g>
        <text x="128" y="86" fill="#254d48" font-size="17">운영시간 09:00 ~ 21:00</text>
        <g fill="#ffe7ac" font-size="15">
          <text x="64" y="141">어린이 · 청소년</text><text x="192" y="141">기초반 · 동네 리그</text>
          <text x="64" y="181">함께 뛰어요!</text><text x="192" y="181">함께 나눠요!</text>
        </g>
        <text x="128" y="248" fill="#285649" font-size="19">비상구 · 출입문</text>
      </g>
      <g fill="none" stroke="#ffe7ac" stroke-width="2">
        <rect x="22" y="149" width="84" height="19"/><path d="M64 149 V168"/><circle cx="64" cy="158.5" r="7"/>
        <rect x="150" y="149" width="84" height="19"/><path d="M192 149 V168 M178 149 V168 M206 149 V168"/>
      </g>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f9e7c2"/>
      <g transform="translate(64 64)">
        <circle r="53" fill="#bd6536" stroke="#74432d" stroke-width="4"/>
        <g stroke="#663d2f" stroke-width="3" fill="none"><path d="M-53 0 H53 M0-53 V53 M-40-35 Q12 0-40 35 M40-35 Q-12 0 40 35"/></g>
      </g>
      <g transform="translate(192 64)">
        <circle r="53" fill="#fff3d2" stroke="#274f64" stroke-width="4"/>
        <g fill="none" stroke="#387393" stroke-width="14"><path d="M-42-30 Q-5-2 28 43 M-48 18 Q0 13 42-30"/></g>
        <path d="M-17-49 Q-5-2 48 18" fill="none" stroke="#d9ac41" stroke-width="13"/>
      </g>
      <rect y="128" width="128" height="128" fill="#fff0cd"/><rect x="128" y="128" width="128" height="128" fill="#e9edd5"/>
      <g stroke="#985338" stroke-width="4" fill="none">
        <rect x="14" y="142" width="100" height="58"/><rect x="45" y="171" width="38" height="24"/>
        <ellipse cx="64" cy="203" rx="25" ry="6"/>
        <path d="M41 205 L49 237 H79 L87 205 M50 206 L59 237 M77 206 L68 237 M45 217 H83 M47 228 H81" stroke-width="2"/>
      </g>
      <g stroke="#2e615f" stroke-width="3" fill="none">
        <path d="M141 152 V241 M243 152 V241 M141 157 H243 M141 219 H243"/>
        <path d="M153 157 V219 M166 157 V219 M179 157 V219 M192 157 V219 M205 157 V219 M218 157 V219 M231 157 V219 M141 172 H243 M141 188 H243 M141 204 H243" stroke-width="1.5"/>
      </g>
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 340, size: 128, marks: false }),
  ]);
  return cached;
}
