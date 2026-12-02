import { PALETTE, fabricTexture, drawing } from '../../style.mjs';

const hex = (rgb) => '#' + rgb.map((v) => v.toString(16).padStart(2, '0')).join('');
const ink = hex(PALETTE.navy), light = hex(PALETTE.warmGrey);
const text = (value, y, size = 23) => `<text x="64" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${size}" font-weight="600" fill="${ink}">${value}</text>`;
const path = (d, width = 3) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const envelope = `<rect x="32" y="14" width="64" height="41" rx="5" fill="none" stroke="${ink}" stroke-width="3"/>${path('M33 17L64 39L95 17M33 53L52 35M95 53L76 35', 2)}`;
const run = `<circle cx="58" cy="23" r="7" fill="${ink}"/>${path('M59 36L48 59L68 70L73 91M48 59L29 79M56 42L76 48L88 36M54 40L37 40L28 52', 7)}`;
const arrow = path('M18 103H108M90 88L108 103L90 118', 6);
const cells = [
  envelope + text('우편', 88, 26) + text('POST', 111, 12),
  run + text('대피 안내', 117, 17),
  path('M22 22H106M29 22V55M50 22V45M75 22V55M99 22V45', 2) + `<path d="M29 25L42 25L35 39ZM50 25L63 25L56 39ZM75 25L88 25L81 39ZM99 25L112 25L105 39Z" fill="${ink}"/>` + text('행사 운영', 86, 23) + text('STAFF', 110, 15),
  text('안내', 58, 32) + text('도와드려요', 92, 15),
  `<rect x="12" y="9" width="104" height="110" rx="7" fill="none" stroke="${light}" stroke-width="2"/>${text('우편물', 36, 21)}${path('M23 51H91M23 60H103M23 69H74', 2)}<rect x="86" y="84" width="20" height="23" rx="1" fill="none" stroke="${ink}" stroke-width="2"/>${path('M24 93L41 104L57 87', 2)}`,
  `<rect x="10" y="10" width="108" height="108" rx="5" fill="none" stroke="${light}" stroke-width="2"/>${path('M18 19L64 61L110 19M18 109L49 77M110 109L79 77', 2)}${text('우편', 91, 19)}`,
  text('안전', 45, 27) + text('대피', 77, 27) + arrow,
  `<rect x="12" y="12" width="104" height="104" rx="6" fill="none" stroke="${ink}" stroke-width="2"/>${text('운영 안내', 40, 19)}${path('M24 55H101M24 67H86M24 79H96M24 91H73', 2)}<circle cx="98" cy="98" r="8" fill="none" stroke="${ink}" stroke-width="2"/>`,
  `<rect x="17" y="13" width="94" height="102" rx="9" fill="none" stroke="${light}" stroke-width="3"/>${text('CH 01', 44, 22)}${path('M33 62H95M33 74H95M33 86H95M33 98H80', 3)}`,
  `<rect x="14" y="14" width="100" height="100" rx="9" fill="none" stroke="${ink}" stroke-width="2" stroke-dasharray="4 4"/>${path('M27 29H101', 2)}<circle cx="64" cy="45" r="3" fill="${ink}"/>`,
  `${path('M6 30H122M6 97H122', 1)}<path d="M8 23H120M8 104H120" stroke="${ink}" stroke-width="2" stroke-dasharray="4 4" fill="none"/>`,
  text('집배원', 65, 31) + text('우편 안내', 99, 15),
  text('안전 요원', 65, 25) + text('함께 이동해요', 99, 14),
  text('운영 요원', 65, 25) + text('행사 안내', 99, 15),
  `${path('M24 18V110M104 18V110', 2)}<path d="M31 18V110M97 18V110" stroke="${ink}" stroke-width="2" stroke-dasharray="3 4" fill="none"/>${path('M42 40L86 60M42 62L86 82M42 84L86 104', 3)}`,
  `<rect x="35" y="21" width="58" height="86" rx="6" fill="none" stroke="${ink}" stroke-width="3"/><circle cx="64" cy="42" r="8" fill="none" stroke="${ink}" stroke-width="3"/>${path('M47 68H81M47 79H81M47 90H72', 2)}`,
];

let shared;
export function textures() {
  return shared ||= Promise.all([
    fabricTexture(PALETTE.white, { seed: 208, size: 128 }),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="#ffffff"/>${cells.map((cell, i) => `<g transform="translate(${i % 4 * 128},${Math.floor(i / 4) * 128})">${cell}</g>`).join('')}</svg>`, 512, 512),
  ]);
}

// The source colors are linear vertex colors. Compensate only for the neutral fabric's base,
// so the texture adds weave without replacing butter, blue, mint, or sage with a palette sibling.
export const FABRIC_BASE = (246 / 255) ** 2.2;
