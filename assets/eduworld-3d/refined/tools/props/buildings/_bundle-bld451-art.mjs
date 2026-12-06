import { drawing, woodTexture } from '../../style.mjs';

export const NAME_RECTS = [[2, 2, 252, 46], [2, 52, 252, 46], [2, 102, 252, 46]];
export const LABEL_RECTS = {
  numbers: [[2, 154, 80, 28], [88, 154, 80, 28], [174, 154, 80, 28]],
  mail: [2, 188, 74, 28], recycle: [82, 188, 172, 28],
  court: [2, 222, 154, 28], ac: [162, 222, 92, 28],
};
export const ROOM_RECTS = [[0, 0, 128, 128], [128, 0, 128, 128], [0, 128, 128, 128], [128, 128, 128, 128]];

// Identical atlas and timber bytes are reused by all three houses. The glass
// has a constant mint background: no noise, reflection streaks or tile pattern.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#f3e8cb"/>
      <g stroke="#d6b36d" stroke-width="2">
        <rect x="2" y="2" width="252" height="46" rx="3" fill="#245e50"/>
        <rect x="2" y="52" width="252" height="46" rx="3" fill="#294f73"/>
        <rect x="2" y="102" width="252" height="46" rx="3" fill="#835035"/>
      </g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff0cb">
        <g font-size="23"><text x="128" y="24">도시 협소주택</text>
          <text x="128" y="74">도시 협소주택</text><text x="128" y="124">도시 협소주택</text></g>
        <g font-size="14"><text x="128" y="41">좁고 깊은 형</text>
          <text x="128" y="91">층별 어긋남</text><text x="128" y="141">옆 채광마당</text></g>
      </g>
      <g fill="#28584d"><rect x="2" y="154" width="80" height="28"/>
        <rect x="88" y="154" width="80" height="28"/><rect x="174" y="154" width="80" height="28"/></g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#fff1cb" font-size="22">
        <text x="42" y="176">51-1</text><text x="128" y="176">51-2</text><text x="214" y="176">51-3</text>
      </g>
      <g fill="#efe0bb"><rect x="2" y="188" width="74" height="28"/>
        <rect x="82" y="188" width="172" height="28"/><rect x="2" y="222" width="154" height="28"/>
        <rect x="162" y="222" width="92" height="28"/></g>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#2b5c50" font-size="20">
        <text x="39" y="210">우편</text><text x="168" y="210">분리수거</text>
        <text x="79" y="244">작은 채광마당</text><text x="208" y="244">절전</text>
      </g>
    </svg>`, 256, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#9fcfc5"/>
      ${[[0, 0], [128, 0], [0, 128], [128, 128]].map(([x, y], i) => `<g transform="translate(${x},${y})">
        <path d="M3 2h15l-2 77-5 22H3zM110 2h15v99h-8l-5-22z" fill="${['#eee5cc', '#e4d5c0', '#efdbc9', '#e8e4c9'][i]}"/>
        <path d="M9 3v72M119 3v72" stroke="#d7cdb5" stroke-width="2"/>
        <rect x="19" y="110" width="90" height="5" rx="1" fill="#b99a6d"/>
        ${i % 2 === 0 ? `<rect x="26" y="89" width="9" height="21" fill="#577e90"/>
          <rect x="37" y="84" width="8" height="26" fill="#d2986c"/>
          <rect x="47" y="92" width="8" height="18" fill="#89975d"/>
          <path d="M82 110l-4-13h17l-3 13z" fill="#bc805b"/>
          <path d="M86 98V78m0 10c-16 0-17-12-4-10m4 17c16-2 17-15 4-11" stroke="#4f8061" stroke-width="4" fill="none"/>`
          : `<path d="M27 92h20l-3 18H30z" fill="#ca9869"/>
          <path d="M37 92V76m0 7c-17 0-15-14-3-8m3 14c16 0 17-13 4-9" stroke="#5c8768" stroke-width="4" fill="none"/>
          <rect x="76" y="91" width="25" height="19" rx="2" fill="#ded2b5"/>
          <path d="M79 96h19m-19 5h19m-19 5h19" stroke="#9ca68a" stroke-width="2"/>`}
      </g>`).join('')}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, seed: 451, marks: false }),
  ]);
}
