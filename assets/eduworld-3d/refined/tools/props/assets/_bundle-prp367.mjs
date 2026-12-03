// Four-stream recycling station: retains the original left-to-right colour order and shared frame.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const M = { blue: 0, yellow: 1, green: 2, red: 3, steel: 4, dark: 5, rubber: 6, print: 7, ivory: 8 };
const rgb = {
  // Exact vertex colours sampled from the original's four powder-coated bins.
  blue: [0.013, 0.156, 0.479], yellow: [0.823, 0.361, 0.009],
  green: [0.018, 0.279, 0.072], red: [0.658, 0.037, 0.021],
  // Original frame is metallic (0.55); lowered to retain its satin-grey appearance as matte.
  steel: [0.322, 0.349, 0.378], dark: [0.019, 0.027, 0.037],
  rubber: [0.010, 0.014, 0.019], ivory: [0.922, 0.939, 0.956], ink: [0.085, 0.137, 0.176],
};
const rgba = (color) => [...color, 1];

function softBox(mat, x, y, z, w, h, d, r = 0.006, res = 0.18) {
  return roundedBox(mat, x, y, z, w, h, d, r, { seg: 1, res: Math.max(res, 2.5), uv: 0.8 });
}
function flatBox(mat, x, y, z, w, h, d) { return box(mat, x, y, z, w, h, d); }
function bolt(x, y, z) {
  cylinder(M.steel, x, y, z, 0.008, 0.006, { axis: 'z', seg: 8, bevel: 0.001, res: 0.1 });
}

async function makeLabels() {
  const entries = [
    ['종이류', '깨끗이 접어 넣어요', 'paper'],
    ['캔류', '내용물을 비워요', 'can'],
    ['플라스틱', '라벨을 떼어 주세요', 'bottle'],
    ['일반쓰레기', '종량제 봉투에 넣어요', 'bag'],
  ];
  const cards = entries.map(([title, note, icon], i) => {
    const x = (i % 2) * 256, y = Math.floor(i / 2) * 128;
    let mark = '';
    if (icon === 'paper') mark = `<path d="M${x + 25} ${y + 31}h32v51H${x + 25}z M${x + 33} ${y + 44}h16 M${x + 33} ${y + 53}h16 M${x + 33} ${y + 62}h12" fill="none" stroke="#2871a0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (icon === 'can') mark = `<rect x="${x + 30}" y="${y + 31}" width="25" height="50" rx="7" fill="#d7a33a" stroke="#8c671c" stroke-width="4"/><path d="M${x + 31} ${y + 42}h23 M${x + 31} ${y + 68}h23" stroke="#fff5d9" stroke-width="4"/>`;
    if (icon === 'bottle') mark = `<path d="M${x + 37} ${y + 30}h12v10l7 8v29q0 7-7 7h-12q-7 0-7-7V48l7-8z" fill="#70a77f" stroke="#397653" stroke-width="4"/><path d="M${x + 36} ${y + 61}h20" stroke="#eff7eb" stroke-width="4"/>`;
    if (icon === 'bag') mark = `<path d="M${x + 30} ${y + 46}l8-12h13l9 12-3 34H${x + 33}z" fill="#e98672" stroke="#a44335" stroke-width="4" stroke-linejoin="round"/><path d="M${x + 38} ${y + 37}q7 12 14 0" fill="none" stroke="#a44335" stroke-width="4"/>`;
    return `<g><rect x="${x + 5}" y="${y + 5}" width="246" height="118" rx="13" fill="#fff9e9" stroke="#d8d1c2" stroke-width="4"/>${mark}<text x="${x + 74}" y="${y + 55}" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${i === 3 ? 26 : 30}" font-weight="bold" fill="#354552">${title}</text><text x="${x + 74}" y="${y + 84}" font-family="WenQuanYi Zen Hei,sans-serif" font-size="16" fill="#65716f">${note}</text><path d="M${x + 77} ${y + 99}h144" stroke="#e7e0d2" stroke-width="2"/></g>`;
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256"><rect width="512" height="256" fill="#f2ecdf"/>${cards}</svg>`;
  return drawing(svg, 512, 256);
}

function addLabel(index, cx, y) {
  const col = index % 2, row = Math.floor(index / 2), p = decal(M.print, cx - 0.012, y, 0.335, 0.275, 0.132, '+z');
  const left = col * 0.5, top = row * 0.5;
  p.uvs = p.uvs.map((v, i) => i % 2 ? top + v * 0.5 : left + v * 0.5);
}

function addBin(cx, index, binMat) {
  // Deep, colour-faithful bin shells and the return around their sides remain one compartment each.
  softBox(binMat, cx, 0.48, 0.006, 0.410, 0.760, 0.646, 0.022, 0.14);

  // Slightly tilted, charcoal intake hoods recall the original raised black chute flaps.
  const hood = softBox(M.dark, cx, 0.965, -0.130, 0.350, 0.026, 0.330, 0.008, 0.13);
  transform(hood, { rotX: 50, about: [cx, 0.965, -0.130] });
  flatBox(M.rubber, cx, 0.890, 0.105, 0.205, 0.012, 0.205);

  // Recessed black feed mouth, bright retaining rim, and a short brushed-metal pull.
  softBox(M.steel, cx, 0.884, 0.170, 0.228, 0.014, 0.200, 0.006, 0.1);
  softBox(M.dark, cx, 0.893, 0.171, 0.174, 0.009, 0.142, 0.004, 0.1);
  flatBox(M.steel, cx + 0.143, 0.545, 0.339, 0.018, 0.103, 0.018);
  flatBox(M.dark, cx + 0.143, 0.545, 0.344, 0.006, 0.060, 0.004);

  // Each face gets its own Korean sorting card and matching white recycle mark.
  addLabel(index, cx, 0.415);
  // Three ivory strokes retain the original front-facing recycling triangle.
  for (const [x, y, angle] of [[cx - 0.118, 0.738, 0], [cx - 0.134, 0.710, 58], [cx - 0.102, 0.710, -58]]) {
    const stroke = flatBox(M.ivory, x, y, 0.338, 0.030, 0.005, 0.004);
    transform(stroke, { rotZ: angle, about: [x, y, 0.338] });
  }

  // Four small corner screws, a side hinge, and an understated top lip add useful hardware detail.
  for (const x of [cx - 0.176, cx + 0.176]) for (const y of [0.145, 0.817]) bolt(x, y, 0.339);
  cylinder(M.steel, cx + 0.208, 0.774, -0.035, 0.012, 0.085, { axis: 'y', seg: 8, bevel: 0.003, res: 0.1 });
  softBox(M.steel, cx, 0.856, 0.006, 0.394, 0.018, 0.650, 0.006, 0.14);
}

export default async function make() {
  // A full-width satin-steel plinth fixes the exact catalog footprint and grounds the four modules.
  softBox(M.steel, 0, 0.045, 0, 1.800, 0.090, 0.700, 0.018, 0.16);
  for (const x of [-0.82, 0.82]) for (const z of [-0.276, 0.276])
    flatBox(M.rubber, x, 0.012, z, 0.105, 0.024, 0.075);

  const bins = [
    [-0.675, M.blue], [-0.225, M.yellow], [0.225, M.green], [0.675, M.red],
  ];
  bins.forEach(([cx, mat], i) => addBin(cx, i, mat));

  // Stainless divider rails follow the original four-bin partition.
  for (const x of [-0.887, -0.45, 0, 0.45, 0.887]) {
    softBox(M.steel, x, 0.495, 0.331, 0.022, 0.780, 0.024, 0.007, 0.12);
  }
  // The short front lip continues the original framed-bin top edge without a tall perimeter cage.
  softBox(M.steel, 0, 0.904, 0.330, 1.760, 0.018, 0.020, 0.006, 0.16);

  const labels = await makeLabels();
  return {
    materials: [
      { name: 'Original blue enamel', color: rgba(rgb.blue) },
      { name: 'Original golden-yellow enamel', color: rgba(rgb.yellow) },
      { name: 'Original green enamel', color: rgba(rgb.green) },
      { name: 'Original red enamel', color: rgba(rgb.red) },
      { name: 'Original stainless frame, matte equivalent', color: rgba(rgb.steel) },
      { name: 'Original charcoal chutes and dark trim', color: rgba(rgb.dark) },
      { name: 'Original black rubber feet and intake', color: rgba(rgb.rubber) },
      { name: 'Korean sorting cards', texture: 0, color: [1, 1, 1, 1] },
      { name: 'Warm ivory sorting marks', color: rgba(rgb.ivory) },
    ],
    textures: [labels],
    bake: { strength: 0.12 },
  };
}
