// Identical texture bytes are reused by all six media workers. Exact original
// colours are supplied separately as material factors, never borrowed by variant.
import { PALETTE, fabricTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

export const REGION = {
  photo: [0, 0, 128, 64], video: [128, 0, 128, 64], sound: [256, 0, 128, 64], camera: [384, 0, 128, 64],
  pocket: [0, 64, 128, 192], bag: [128, 64, 128, 192], screen: [256, 64, 128, 128], controls: [384, 64, 128, 128],
  lens: [256, 192, 128, 128], grille: [384, 192, 128, 128],
  backPhoto: [0, 320, 256, 64], backVideo: [256, 320, 256, 64], backSound: [0, 384, 256, 64],
  left: [256, 384, 64, 64], right: [320, 384, 64, 64], cap: [384, 384, 128, 64],
  recorder: [0, 448, 256, 64], strap: [256, 448, 128, 64], focus: [384, 448, 128, 64],
};
let cached;
export function bundleTextures() {
  return cached ||= Promise.all([
    fabricTexture(PALETTE.white, { size: 128, seed: 216 }),
    paintTexture(PALETTE.white, { size: 128, seed: 216, chips: 0.999, under: PALETTE.white }),
    metalTexture(PALETTE.white, { size: 64, seed: 216 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
      <rect width="512" height="512" fill="white"/>
      <g fill="#53616a" font-family="WenQuanYi Zen Hei" text-anchor="middle">
        <text x="64" y="42" font-size="35">사진</text><text x="192" y="42" font-size="35">영상</text><text x="320" y="42" font-size="35">음향</text>
        <text x="448" y="38" font-size="27">촬영</text>
      </g>
      <g fill="none" stroke="#a9b1b1" stroke-width="1.8">
        <path d="M10 75H118V245H10Z M15 80H113V240H15Z" stroke-dasharray="3 3"/>
        <path d="M12 168H116 M12 171H116 M24 168V211Q64 226 104 211V168 M24 181H104"/>
        <path d="M139 78H245V241H139Z M145 84H239V235H145Z" stroke-dasharray="3 3"/>
        <path d="M139 120L192 146L245 120 M139 128L192 155L245 128 M152 213H174"/>
      </g>
      <g fill="#717f88"><rect x="184" y="139" width="16" height="32" rx="3"/><rect x="188" y="150" width="8" height="10" rx="1" fill="white"/></g>
      <g fill="none" stroke="#bac2c2" stroke-width="2"><rect x="266" y="74" width="108" height="108" rx="7"/><path d="M275 93H365 M275 165H365 M278 100V154 M362 100V154"/></g>
      <g fill="#6c7c87" font-family="sans-serif"><text x="278" y="91" font-size="11">REC</text><text x="278" y="160" font-size="10">01:24</text></g>
      <path d="M279 141L302 118L321 132L340 106L361 137" fill="none" stroke="#9faeae" stroke-width="2"/>
      <g stroke="#84939a" fill="none" stroke-width="2"><circle cx="418" cy="102" r="18"/><circle cx="468" cy="102" r="18"/><path d="M418 88V99L428 106 M468 88L462 102 M400 142H483 M400 152H467 M400 162H478"/></g>
      <g fill="none" stroke="#6d8591" stroke-width="2"><circle cx="320" cy="256" r="59"/><circle cx="320" cy="256" r="53"/><circle cx="320" cy="256" r="44"/><circle cx="320" cy="256" r="24" stroke="#9aafb7"/></g>
      <path d="M282 232L306 214 M283 242L318 216" stroke="white" stroke-width="4" opacity=".8"/>
      <path d="M310 258L319 238L339 242L346 260L332 275L313 274Z" fill="none" stroke="#9baeb7" stroke-width="1.5"/>
      <g fill="#68747b">${Array.from({ length: 9 }, (_, y) => Array.from({ length: 11 }, (_, x) => `<circle cx="${390 + x * 11}" cy="${202 + y * 12}" r="2.2"/>`).join('')).join('')}</g>
      <g font-family="WenQuanYi Zen Hei" fill="#8a9798" text-anchor="middle">
        <text x="128" y="360" font-size="25" letter-spacing="3">사진 기록</text><text x="384" y="360" font-size="25" letter-spacing="3">영상 기록</text><text x="128" y="424" font-size="25" letter-spacing="3">소리 기록</text>
      </g>
      <g fill="#788b95" font-family="sans-serif" text-anchor="middle"><text x="288" y="428" font-size="38">L</text><text x="352" y="428" font-size="38">R</text></g>
      <g fill="none" stroke="#8f9c9b" stroke-width="3"><rect x="421" y="403" width="54" height="30" rx="6"/><circle cx="448" cy="418" r="10"/><path d="M431 402L436 396H458L465 402"/></g>
      <g fill="#83918a"><rect x="12" y="467" width="104" height="22" rx="3"/><path d="M135 474H147V484H135Z M154 468H166V484H154Z M173 461H185V484H173Z M192 456H204V484H192Z"/></g>
      <g fill="#5b6870" font-family="WenQuanYi Zen Hei"><text x="23" y="483" font-size="17">녹음</text><text x="211" y="483" font-size="17">01</text></g>
      <g fill="none" stroke="#aab2b1" stroke-width="2"><path d="M266 458H374V502H266Z M273 465H367V495H273Z"/><path d="M394 470H502 M394 477H502 M394 484H502 M394 491H502"/></g>
    </svg>`, 512, 512),
  ]);
}
