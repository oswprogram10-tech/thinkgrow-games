import { drawing, woodTexture } from '../../style.mjs';

let cached;
export function bundleTextures() {
  cached ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="64" fill="#245666"/>
      <rect y="64" width="256" height="64" fill="#2b6149"/>
      <g fill="none" stroke="#e7cb8d" stroke-width="2">
        <rect x="4" y="4" width="248" height="56" rx="4"/>
        <rect x="4" y="68" width="248" height="56" rx="4"/>
      </g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff1cd">
        <text x="128" y="29" font-size="20">외부 갤러리형 아파트</text>
        <text x="128" y="50" font-size="14">꺾인 개방복도 · 101동</text>
        <text x="128" y="93" font-size="20">외부 갤러리형 아파트</text>
        <text x="128" y="114" font-size="14">중정 회랑 · 102동</text>
      </g>
      <rect y="128" width="256" height="32" fill="#f2e7ca"/>
      <g fill="none" stroke="#51685a" stroke-width="1.5">
        <rect x="2" y="130" width="60" height="28" rx="3"/>
        <rect x="66" y="130" width="60" height="28" rx="3"/>
        <rect x="130" y="130" width="60" height="28" rx="3"/>
        <rect x="194" y="130" width="60" height="28" rx="3"/>
      </g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#294c48" font-size="19">
        <text x="32" y="151">101</text><text x="96" y="151">201</text>
        <text x="160" y="151">14-2</text><text x="224" y="151">14-3</text>
      </g>
      <rect y="160" width="128" height="32" fill="#c9d8b8"/>
      <rect x="128" y="160" width="128" height="32" fill="#e6d6b8"/>
      <rect y="192" width="128" height="32" fill="#245666"/>
      <rect x="128" y="192" width="128" height="32" fill="#e9d9b8"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="19">
        <text x="64" y="182" fill="#294c48">재활용</text>
        <text x="192" y="182" fill="#574e42">일반</text>
        <text x="64" y="214" fill="#fff1cd">공동현관</text>
        <text x="192" y="214" fill="#294c48">우편함</text>
      </g>
      <rect y="224" width="32" height="32" fill="#eee5ca"/>
      <g fill="none" stroke="#596b68" stroke-width="1.2">
        <circle cx="16" cy="240" r="12"/><circle cx="16" cy="240" r="9"/>
        <circle cx="16" cy="240" r="6"/><path d="M4 240h24M16 228v24M7 231l18 18M7 249l18-18"/>
      </g>
      <circle cx="16" cy="240" r="2.5" fill="#596b68"/>
      <rect x="32" y="224" width="96" height="32" fill="#e8d8ba"/>
      <rect x="128" y="224" width="128" height="32" fill="#305b49"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" font-size="17">
        <text x="80" y="246" fill="#465b4c">주민 안내</text>
        <text x="192" y="246" fill="#fff1cd">천천히 걸어요</text>
      </g>
    </svg>`, 256, 256),
    // Transparent room furnishings sit just behind the proud mullions. Most of every pane stays flat green.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <g fill="#f1e7cc"><path d="M3 3h17v121H3zM111 3h14v121h-9l-5-49z"/>
        <path d="M131 3h14v121h-9l-5-42zM237 3h16v121h-16z"/></g>
      <g fill="none" stroke="#cabb9d" stroke-width="2"><path d="M10 5v115M118 5v115M138 5v114M245 5v115"/></g>
      <path d="M85 109h23l-3 15H89z" fill="#ba704f"/>
      <g fill="#4e7952"><ellipse cx="96" cy="100" rx="5" ry="13"/>
        <ellipse cx="87" cy="103" rx="6" ry="9" transform="rotate(-35 87 103)"/>
        <ellipse cx="104" cy="102" rx="5" ry="10" transform="rotate(35 104 102)"/></g>
      <path d="M151 119h65v5h-65z" fill="#987655"/>
      <path d="M159 95h9v24h-9z" fill="#d5a467"/><path d="M169 91h9v28h-9z" fill="#7d9ca0"/>
      <path d="M180 98h8v21h-8z" fill="#be8080"/><path d="M191 94h10v25h-10z" fill="#d4c196"/>
      <g fill="#d8c0b9"><path d="M3 131h16v121H3zM111 131h14v121h-14z"/></g>
      <g fill="none" stroke="#b79791" stroke-width="2"><path d="M10 133v114M117 133v114"/></g>
      <path d="M81 222h27l-5-20H86z" fill="#ebcd8e"/><path d="M94 221h3v24h-3zM85 246h22v3H85z" fill="#8b7159"/>
      <g fill="#dce4cb"><path d="M131 131h15v121h-15zM239 131h14v121h-14z"/></g>
      <path d="M157 235h19l-3 15h-13z" fill="#c07d5b"/>
      <g fill="#557a53"><ellipse cx="166" cy="226" rx="5" ry="11"/>
        <ellipse cx="159" cy="230" rx="5" ry="7"/><ellipse cx="173" cy="229" rx="5" ry="8"/></g>
    </svg>`, 256, 256),
    woodTexture('oak', { seed: 473, size: 128, marks: false }),
  ]);
  return cached;
}
