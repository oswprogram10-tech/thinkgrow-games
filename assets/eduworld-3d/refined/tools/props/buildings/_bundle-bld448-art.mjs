import { drawing, woodTexture } from '../../style.mjs';

export const NAME_RECTS = [[2, 2, 252, 38], [2, 44, 252, 38], [2, 86, 252, 38]];
export const LABEL_RECTS = {
  numbers: [[2, 130, 80, 28], [88, 130, 80, 28], [174, 130, 80, 28]],
  mail: [2, 164, 78, 28], recycle: [88, 164, 166, 28],
  court: [2, 198, 252, 54],
};

// These same three images are embedded, byte-for-byte, in every bundle member.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#ead9ae"/>
      <g stroke="#d7b56b" stroke-width="2">
        <rect x="2" y="2" width="252" height="38" rx="3" fill="#235e51"/>
        <rect x="2" y="44" width="252" height="38" rx="3" fill="#284f78"/>
        <rect x="2" y="86" width="252" height="38" rx="3" fill="#8d4534"/>
      </g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff1cd" font-size="25">
        <text x="128" y="30">소형 리아드</text><text x="128" y="72">다층 리아드</text>
        <text x="128" y="114">정원 리아드</text>
      </g>
      <g fill="#285d51"><rect x="2" y="130" width="80" height="28"/>
        <rect x="88" y="130" width="80" height="28"/><rect x="174" y="130" width="80" height="28"/></g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff0c8" font-size="21">
        <text x="42" y="152">48-1</text><text x="128" y="152">48-2</text><text x="214" y="152">48-3</text>
      </g>
      <rect x="2" y="164" width="78" height="28" fill="#f2e7ca"/>
      <rect x="88" y="164" width="166" height="28" fill="#f2e7ca"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#315d54" font-size="20">
        <text x="41" y="185">우편</text><text x="171" y="185">분리수거</text>
      </g>
      <rect x="2" y="198" width="252" height="54" rx="3" fill="#f1e4c3" stroke="#b68c48" stroke-width="2"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#3d655c">
        <text x="128" y="223" font-size="23">북아프리카 리아드</text>
        <text x="128" y="243" font-size="15">안뜰을 품은 집</text>
      </g>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128">
      <rect width="128" height="128" fill="#eddfbc"/>
      <g fill="#337d71"><path d="M16 1l5 10 11 5-11 5-5 10-5-10L1 16l10-5z"/>
        <path d="M48 33l5 10 11 5-11 5-5 10-5-10-10-5 10-5z"/>
        <path d="M80 1l5 10 11 5-11 5-5 10-5-10-10-5 10-5z"/>
        <path d="M112 33l5 10 11 5-11 5-5 10-5-10-10-5 10-5z"/>
        <path d="M16 65l5 10 11 5-11 5-5 10-5-10-10-5 10-5z"/>
        <path d="M48 97l5 10 11 5-11 5-5 10-5-10-10-5 10-5z"/>
        <path d="M80 65l5 10 11 5-11 5-5 10-5-10-10-5 10-5z"/>
        <path d="M112 97l5 10 11 5-11 5-5 10-5-10-10-5 10-5z"/></g>
      <g fill="#b88542"><path d="M48 2l9 14-9 14-9-14zM112 2l9 14-9 14-9-14zM16 34l9 14-9 14-9-14zM80 34l9 14-9 14-9-14zM48 66l9 14-9 14-9-14zM112 66l9 14-9 14-9-14zM16 98l9 14-9 14-9-14zM80 98l9 14-9 14-9-14z"/></g>
      <g fill="none" stroke="#7aa193" stroke-width="1"><path d="M0 32h128M0 64h128M0 96h128M32 0v128M64 0v128M96 0v128"/></g>
    </svg>`, 128, 128),
    woodTexture('walnut', { size: 128, seed: 448, marks: false }),
  ]);
}
