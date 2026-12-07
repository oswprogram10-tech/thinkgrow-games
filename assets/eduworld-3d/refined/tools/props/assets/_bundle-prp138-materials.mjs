import { PALETTE, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

// These are the COLOR_0 values read independently from each original GLB.
// The originals have white material factors and put their actual colours on the vertices.
const ORIGINAL = {
  'interior-200-split-height-reception-001-v1': {
    ivory: [0.8388, 0.78354, 0.66539], wood: [0.63076, 0.45641, 0.27468],
    face: [0.47353, 0.5972, 0.6376], frame: [0.36131, 0.46208, 0.48515],
  },
  'interior-200-split-height-reception-003-v1': {
    ivory: [0.8388, 0.78354, 0.66539], wood: [0.63076, 0.45641, 0.27468],
    face: [0.67244, 0.50289, 0.57112], frame: [0.36131, 0.46208, 0.48515],
  },
  'interior-200-split-height-reception-002-v1': {
    ivory: [0.8388, 0.78354, 0.66539], wood: [0.63076, 0.45641, 0.27468],
    face: [0.53328, 0.5972, 0.39157], frame: [0.36131, 0.46208, 0.48515],
  },
  'interior-200-drawing-cabinet-001-v1': {
    ivory: [0.8388, 0.78354, 0.66539], wood: [0.63076, 0.45641, 0.27468],
    face: [0.47353, 0.5972, 0.6376], frame: [0.36131, 0.46208, 0.48515],
  },
  'interior-200-drawing-cabinet-003-v1': {
    ivory: [0.8388, 0.78354, 0.66539], wood: [0.63076, 0.45641, 0.27468],
    face: [0.67244, 0.50289, 0.57112], frame: [0.36131, 0.46208, 0.48515],
  },
  'interior-200-drawing-cabinet-002-v1': {
    ivory: [0.8388, 0.78354, 0.66539], wood: [0.63076, 0.45641, 0.27468],
    face: [0.53328, 0.5972, 0.39157], frame: [0.36131, 0.46208, 0.48515],
  },
};

export const M = {
  wood: 0, ivory: 1, face: 2, frame: 3, rubber: 4, steel: 5,
  paper: 6, navy: 7, brass: 8, print: 9, pencil: 10, eraser: 11,
};

const linear = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const solid = (c) => [...c.map(linear), 1];
const factor = (c, base) => [...c.map((v, i) => v / linear(base[i])), 1];
const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('');

export const TILES = {
  reception: [0, 0, 128, 64], accessible: [128, 0, 128, 64],
  door1: [256, 0, 128, 64], door2: [384, 0, 128, 64],
  door3: [0, 64, 128, 64], screen: [128, 64, 128, 64],
  form: [256, 64, 128, 64], ticket: [384, 64, 128, 64],
  archive: [0, 128, 128, 64],
  screw: [128, 256, 64, 64], lock: [256, 256, 64, 64],
  care: [0, 320, 128, 64], inventory: [128, 320, 128, 64],
  grommet: [256, 320, 64, 64], brand: [384, 320, 128, 64],
  plan: [0, 384, 256, 128],
};
for (let i = 0; i < 8; i++) TILES['drawer' + i] = [((i + 9) % 4) * 128, Math.floor((i + 9) / 4) * 64, 128, 64];

function atlasSvg() {
  const ink = hex(PALETTE.navy), cream = hex(PALETTE.ivory), steel = hex(PALETTE.steel);
  const blush = hex(PALETTE.blush), sky = hex(PALETTE.sky), sage = hex(PALETTE.sage);
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${cream}"/>`;
  const label = (name, title, sub, color = sky) => {
    const [x, y, w, h] = TILES[name];
    s += `<g transform="translate(${x},${y})"><rect x="3" y="3" width="${w - 6}" height="${h - 6}" rx="6" fill="${cream}" stroke="${color}" stroke-width="3"/><text x="${w / 2}" y="29" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${ink}">${title}</text><text x="${w / 2}" y="48" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="12" fill="${ink}">${sub}</text></g>`;
  };
  label('reception', '접수 안내', '어서 오세요', blush);
  label('accessible', '편한 접수', '이곳에서 도와드려요', sage);
  label('door1', '01 · 서류', '신청서 · 안내문');
  label('door2', '02 · 비품', '문구 · 소모품', sage);
  label('door3', '03 · 기록', '방문 기록', blush);
  label('ticket', '012', '접수 번호', blush);
  label('archive', '도면 보관', 'A3 · A2 / 평평하게', sky);
  const names = ['학교 지도', '교실 배치', '생활 도면', '건축 도면', '기획 자료', '참고 자료', '예비 도면', '보관 기록'];
  for (let i = 0; i < 8; i++) label('drawer' + i, `${String(i + 1).padStart(2, '0')}  ${names[i]}`, 'A3 · A2', [sky, sage, blush][i % 3]);
  label('care', '제자리에 쏙', '사용 후 정리해요', sage);
  label('inventory', '시설 관리', 'TG · 138 / 점검 완료', steel);
  label('brand', '안내', '방문을 환영합니다', blush);
  s += `<g transform="translate(128,64)"><rect x="2" y="2" width="124" height="60" rx="4" fill="${ink}"/><text x="10" y="18" font-family="WenQuanYi Zen Hei" font-size="12" fill="${cream}">방문 접수</text><rect x="8" y="25" width="112" height="20" rx="3" fill="${cream}"/><path d="M16 32h48m-48 7h72" stroke="${sky}" stroke-width="3"/><rect x="80" y="49" width="40" height="8" rx="3" fill="${sage}"/></g>`;
  s += `<g transform="translate(256,64)"><rect width="128" height="64" fill="${cream}"/><text x="64" y="15" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${ink}">방문 신청서</text><path d="M9 20h110M12 31h33m9 0h61M12 42h33m9 0h61M12 53h103" stroke="${ink}" stroke-width="1"/><path d="M15 25v32m33-32v32" stroke="${steel}" stroke-width=".8"/></g>`;
  s += `<g transform="translate(128,256)"><rect width="64" height="64" fill="${steel}"/><circle cx="32" cy="32" r="27" fill="${cream}" stroke="${ink}" stroke-width="3"/><path d="M17 32h30m-15-15v30" stroke="${ink}" stroke-width="5"/></g>`;
  s += `<g transform="translate(256,256)"><rect width="64" height="64" fill="${steel}"/><circle cx="32" cy="32" r="28" fill="${steel}" stroke="${ink}" stroke-width="3"/><circle cx="32" cy="26" r="7" fill="${ink}"/><path d="M28 29h8l3 18H25z" fill="${ink}"/></g>`;
  s += `<g transform="translate(256,320)"><rect width="64" height="64" fill="${cream}"/><circle cx="32" cy="32" r="29" fill="${ink}"/><circle cx="32" cy="32" r="19" fill="${steel}"/><path d="M22 32h20" stroke="${ink}" stroke-width="8"/></g>`;
  s += `<g transform="translate(0,384)"><rect width="256" height="128" fill="${cream}"/><path d="M8 8h240v112H8z" fill="none" stroke="${sky}" stroke-width="1"/><text x="17" y="22" font-family="WenQuanYi Zen Hei" font-size="11" fill="${ink}">우리 학교 · 배치도</text><path d="M18 33h167v72H18zM73 33v72m56-72v72M18 69h167M195 33h43v72h-43z" fill="none" stroke="${ink}" stroke-width="1.7"/><path d="M50 33v14h14m9 35h14v14m42-60h14v14m28 19v14h14" fill="none" stroke="${sky}" stroke-width="1.5"/><path d="M18 112h167m-167-4v8m167-8v8" stroke="${steel}"/><text x="98" y="122" font-size="7" fill="${ink}">1 : 100</text><text x="201" y="118" font-size="9" fill="${ink}">A3 / 01</text></g>`;
  return s + '</svg>';
}

let commonTextures;
export async function makeMaterials(row) {
  const c = ORIGINAL[row.short];
  if (!c) throw Error('Missing original colour record: ' + row.short);
  commonTextures ??= Promise.all([
    woodTexture('oak', { seed: 138, size: 256, marks: true }),
    paintTexture(PALETTE.ivory, { seed: 138, size: 128, chips: 1 }),
    metalTexture(PALETTE.steel, { seed: 138, size: 64 }),
    drawing(atlasSvg(), 512, 512),
  ]);
  const materials = [
    { name: 'Original warm tan wood / fine oak grain', color: factor(c.wood, WOODS.oak.base), texture: 0 },
    { name: 'Original ivory laminate', color: factor(c.ivory, PALETTE.ivory), texture: 1 },
    { name: 'Original variant colour / same front panels', color: factor(c.face, PALETTE.ivory), texture: 1 },
    { name: 'Original blue grey powder coated frame and handles', color: factor(c.frame, PALETTE.ivory), texture: 1 },
    { name: 'Soft rubber foot caps', color: solid(PALETTE.charcoal) },
    { name: 'Brushed label holders and hinge plates', texture: 2 },
    { name: 'Warm paper', color: solid(PALETTE.ivory) },
    { name: 'Display casing and pencil graphite', color: solid(PALETTE.navy) },
    { name: 'Small brass hardware', color: solid(PALETTE.brass) },
    { name: 'Shared Korean labels, forms and drawings', texture: 3 },
    { name: 'Butter yellow pencil', color: solid(PALETTE.butter) },
    { name: 'Blush drafting eraser', color: solid(PALETTE.blush) },
  ];
  return { materials, textures: await commonTextures };
}
