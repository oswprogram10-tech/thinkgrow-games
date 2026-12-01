import { PALETTE, paintTexture, metalTexture, drawing } from '../../style.mjs';

// These are the original GLBs' COLOR_0 values, multiplied by their white material factors.
// All six originals were inspected individually, including the pink and tan variants.
export const ORIGINAL = {
  'v96-airport-crash-tender-001-v1': [0.672443151473999, 0.37123769521713257, 0.35153260827064514],
  'v96-airport-crash-tender-002-v1': [0.6653872728347778, 0.4910208582878113, 0.35153260827064514],
  'v96-airport-crash-tender-003-v1': [0.6514056324958801, 0.42869049310684204, 0.5271151065826416],
  'v96-water-tender-001-v1': [0.672443151473999, 0.37123769521713257, 0.35153260827064514],
  'v96-water-tender-002-v1': [0.6653872728347778, 0.4910208582878113, 0.35153260827064514],
  'v96-water-tender-003-v1': [0.6514056324958801, 0.42869049310684204, 0.5271151065826416],
};
export const SOURCE = {
  cream: [0.8549926280975342, 0.8069522380828857, 0.68668532371521],
  tyre: [0.12477181851863861, 0.16513219475746155, 0.1946178376674652],
  chassis: [0.11697066575288773, 0.18447498977184296, 0.22696587443351746],
  metal: [0.3324515223503113, 0.40724021196365356, 0.43965718150138855],
  dark: [0.03433980792760849, 0.07036009430885315, 0.12477181851863861],
  glass: [0.5583403706550598, 0.7758222222328186, 0.8227857351303101],
  handle: [0.9046611785888672, 0.8631572127342224, 0.7605245113372803],
  tail: [0.6583748459815979, 0.34670406579971313, 0.31854677200317383],
  head: [1, 0.8713670969009399, 0.5457244515419006],
  red: [0.7991027235984802, 0.15292614698410034, 0.11697066575288773],
  blue: [0.08865558356046677, 0.34670406579971313, 0.6307571530342102],
  beacon: [1, 0.9386857151985168, 0.7379103899002075],
};
export const MAT = {
  body: 0, cream: 1, metal: 2, tyre: 3, dark: 4, chassis: 5, handle: 6,
  tail: 7, head: 8, red: 9, blue: 10, beacon: 11, seam: 12, print: 13,
};
export const PATCH = {
  glass: [0, 0, 256, 144], airport: [256, 0, 256, 64], water: [256, 64, 256, 64],
  rescue: [0, 144, 128, 48], supply: [128, 144, 128, 48], hose: [256, 144, 128, 48],
  check: [384, 144, 128, 48], wheel: [0, 192, 128, 128], pump: [128, 192, 256, 128],
  grille: [384, 192, 128, 128], deck: [0, 320, 256, 128],
  fire: [256, 320, 128, 48], plate: [384, 320, 128, 48],
  fill: [256, 368, 128, 48], foam: [384, 368, 128, 48],
  step: [256, 416, 128, 64], caution: [384, 416, 128, 64], cab: [0, 448, 256, 64],
  hinge: [0, 128, 96, 16], latch: [96, 128, 96, 16], reflector: [192, 128, 128, 16],
  gauge: [320, 128, 192, 16],
};

const srgb = v => v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
const css = rgb => '#' + rgb.map(v => Math.round(srgb(v) * 255).toString(16).padStart(2, '0')).join('');
const linear = v => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);

async function atlas() {
  const C = css(SOURCE.cream), D = css(SOURCE.dark), M = css(SOURCE.metal);
  const H = css(SOURCE.handle), G = css(SOURCE.glass);
  const text = (x, y, s, t, color = D) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="WenQuanYi Zen Hei, sans-serif" font-size="${s}" font-weight="bold" fill="${color}">${t}</text>`;
  const tag = (key, title) => {
    const [x, y, w, h] = PATCH[key];
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="5" fill="${C}"/><rect x="${x + 3}" y="${y + 3}" width="${w - 6}" height="${h - 6}" rx="4" fill="none" stroke="${M}" stroke-width="2"/>${text(x + w / 2, y + h * 0.68, 21, title)}`;
  };
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${C}"/>
    <defs><pattern id="diamond" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M4 10l6-6m4 16l6-6" stroke="${M}" stroke-opacity=".22" stroke-width="2.5" stroke-linecap="round"/></pattern></defs>
    <rect width="256" height="144" fill="${G}"/>
    <path d="M22 142L119 0h29L51 144zM165 144L256 10v22L187 144z" fill="#ffffff" opacity=".15"/>
    <path d="M0 3h256M3 0v144M253 0v144M0 141h256" stroke="${D}" stroke-opacity=".55" stroke-width="4"/>
    <rect x="256" width="256" height="64" fill="${C}"/>${text(370, 28, 23, '공항 소방')}${text(469, 49, 37, '119', css(SOURCE.tail))}
    <path d="M275 42h54l-21-9v-9l-9 15-21-3z" fill="${M}"/>
    <rect x="256" y="64" width="256" height="64" fill="${C}"/>${text(374, 92, 23, '물탱크 소방')}${text(469, 113, 37, '119', css(SOURCE.tail))}
    <path d="M289 76q-17 22-17 28a17 17 0 0034 0q0-6-17-28" fill="${css(SOURCE.blue)}"/>`;
  svg += `<rect y="128" width="96" height="16" rx="3" fill="${M}"/><path d="M48 129v14M44 130v12M52 130v12" stroke="${H}" stroke-width="1.5"/>`;
  for (const x of [9, 87]) svg += `<circle cx="${x}" cy="136" r="3" fill="${C}"/><path d="M${x - 2} 136h4" stroke="${D}"/>`;
  svg += `<rect x="96" y="128" width="96" height="16" rx="4" fill="${M}"/><rect x="114" y="132" width="60" height="8" rx="3" fill="${C}"/><circle cx="181" cy="136" r="3" fill="${D}"/>
    <rect x="192" y="128" width="128" height="16" rx="3" fill="${C}"/><rect x="195" y="131" width="122" height="10" rx="2" fill="${css(SOURCE.tail)}"/>
    <rect x="320" y="128" width="192" height="16" rx="3" fill="${M}"/>`;
  for (let j = 0; j < 8; j++) svg += `<rect x="${325 + j * 23}" y="131" width="19" height="10" rx="1" fill="${j < 6 ? css(SOURCE.glass) : C}"/>`;
  for (const [key, label] of [['rescue', '구조 장비'], ['supply', '급수 장비'], ['hose', '호스'], ['check', '안전 점검'], ['fire', '119 소방'], ['plate', '소방 119'], ['fill', '물 보충'], ['foam', '포 소화약제']]) svg += tag(key, label);
  svg += `<rect y="192" width="128" height="128" fill="${C}"/><circle cx="64" cy="256" r="59" fill="none" stroke="${M}" stroke-width="4"/><circle cx="64" cy="256" r="25" fill="${M}"/><circle cx="64" cy="256" r="15" fill="${H}"/>`;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4, x = 64 + Math.sin(a) * 40, y = 256 + Math.cos(a) * 40;
    svg += `<ellipse cx="${x}" cy="${y}" rx="7" ry="12" transform="rotate(${-i * 45} ${x} ${y})" fill="${D}"/>`;
    const bx = 64 + Math.sin(a) * 21, by = 256 + Math.cos(a) * 21;
    svg += `<circle cx="${bx}" cy="${by}" r="2.3" fill="${C}"/>`;
  }
  svg += `<rect x="128" y="192" width="256" height="128" rx="8" fill="${M}"/><rect x="133" y="197" width="246" height="118" rx="6" fill="none" stroke="${C}" stroke-width="2"/>`;
  for (const x of [181, 254]) {
    svg += `<circle cx="${x}" cy="229" r="24" fill="${D}"/><circle cx="${x}" cy="229" r="20" fill="${C}"/><path d="M${x - 14} 236a17 17 0 0128 0" fill="none" stroke="${M}" stroke-width="2"/><path d="M${x} 233l9-15" stroke="${D}" stroke-width="2.5"/><circle cx="${x}" cy="233" r="3" fill="${D}"/>`;
    svg += text(x, 270, 15, x === 181 ? '방수' : '흡수', C);
  }
  svg += `<rect x="302" y="208" width="55" height="31" rx="4" fill="${D}"/>${text(329, 230, 18, '0.8', C)}
    <circle cx="173" cy="292" r="9" fill="${css(SOURCE.red)}"/><circle cx="223" cy="292" r="9" fill="${css(SOURCE.blue)}"/>
    <rect x="276" y="286" width="79" height="12" rx="4" fill="${C}"/>`;
  for (const x of [139, 373]) for (const y of [203, 309]) svg += `<circle cx="${x}" cy="${y}" r="3" fill="${C}"/><path d="M${x - 2} ${y}h4" stroke="${D}"/>`;
  svg += `<rect x="384" y="192" width="128" height="128" fill="${M}"/>`;
  for (let y = 202; y < 315; y += 11) svg += `<rect x="391" y="${y}" width="114" height="6" rx="3" fill="${D}"/>`;
  svg += `<rect y="320" width="256" height="128" fill="${C}"/><rect y="320" width="256" height="128" fill="url(#diamond)"/>
    <rect x="256" y="416" width="128" height="64" fill="${M}"/><rect x="256" y="416" width="128" height="64" fill="url(#diamond)"/>
    <rect x="384" y="416" width="128" height="64" fill="${C}"/><path d="M391 461l23-37 23 37z" fill="none" stroke="${M}" stroke-width="4"/>${text(414, 454, 27, '!')}${text(472, 452, 19, '주의')}
    <rect y="448" width="256" height="64" fill="${C}"/>${text(67, 495, 48, '119', css(SOURCE.tail))}${text(185, 487, 29, '소방')}
    </svg>`;
  return drawing(svg, 512, 512);
}

export async function surfaces(short) {
  const body = ORIGINAL[short];
  if (!body) throw Error('Unknown prp145 model: ' + short);
  // Neutral textures are shared byte-for-byte across all variants. Correct for their sRGB
  // decode so the original linear vertex colours remain the paint's actual base colours.
  const neutral = PALETTE.white.map(v => linear(v / 255));
  const coated = (name, color, texture = 0) => ({ name, texture, color: [...color.map((v, k) => v / neutral[k]), 1] });
  const plain = (name, rgb) => ({ name, color: [...rgb, 1] });
  return {
    materials: [
      coated('Original body paint', body), coated('Original ivory deck and tank', SOURCE.cream),
      coated('Original blue grey metal', SOURCE.metal, 1), coated('Original rubber', SOURCE.tyre),
      plain('Original dark gaskets', SOURCE.dark), plain('Original chassis', SOURCE.chassis),
      coated('Original ivory handles', SOURCE.handle, 1), plain('Original rear lamps', SOURCE.tail),
      plain('Original front lamps', SOURCE.head), plain('Original red beacon', SOURCE.red),
      plain('Original blue beacon', SOURCE.blue), plain('Original centre beacon', SOURCE.beacon),
      plain('Painted panel recesses', body.map(v => v * 0.79)), { name: 'Shared glass and equipment markings', texture: 2 },
    ],
    textures: [
      await paintTexture(PALETTE.white, { size: 128, seed: 145, chips: 1 }),
      await metalTexture(PALETTE.white, { size: 128, seed: 145 }),
      await atlas(),
    ],
  };
}
