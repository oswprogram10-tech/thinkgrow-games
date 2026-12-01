import { PALETTE as P, WOODS, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';
import { decal } from '../../kit.mjs';

// Sampled separately from each original GLB's COLOR_0; PBR factors there are all white.
// These values are linear. Textures use the corresponding sRGB values, without shifting hue.
export const ORIGINAL = {
  'theme-tableware-002': { body: [.3324515224, .4072402120, .4735314846], wood: [.5840784311, .3139887154, .1247718185] },
  'theme-tableware-003': { ivory: [1, .9386857152, .7379103899], lid: [.1651321948, .6038273573, .6239603758], wood: [.5840784311, .3139887154, .1247718185] },
  'theme-tableware-001': { blue: [.0886555836, .3467040658, .6307571530], ivory: [1, .9386857152, .7379103899] },
  'theme-instrument-003': { body: [.0343398079, .0703600943, .1247718185], keys: [1, .9386857152, .7379103899], black: [.0630100146, .0908417106, .1301364750] },
  'theme-instrument-001': { wood: [.5840784311, .3139887154, .1247718185], skins: [1, .9386857152, .7379103899], cord: [.7011018991, .4677838087, .1499597877] },
  'theme-instrument-002': { wood: [.5840784311, .3139887154, .1247718185], neck: [.4125426114, .2269658744, .1144353747], hole: [.0343398079, .0703600943, .1247718185], strings: [.7011018991, .4677838087, .1499597877] },
};
export const srgb = color => color.map(v => Math.round(255 * (v <= .0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - .055)));
const css = color => `rgb(${color.join(',')})`;
const ink = css(P.navy), paper = css(P.ivory), ivory = '#fff8df', wood = '#c99863', pan = '#9cabb7', blue = '#549fd0', teal = '#71cccf', navy = '#344b63';

const CELLS = {
  pan: [0, 0, 256, 64], kettle: [256, 0, 256, 64], cup: [0, 64, 256, 64], keys: [256, 64, 256, 64],
  drum: [0, 128, 256, 64], strings: [256, 128, 256, 64], scale: [0, 192, 64, 128],
  notes: [64, 192, 384, 64], control: [64, 256, 256, 64], serial: [320, 256, 192, 64],
  speaker: [0, 320, 128, 128], screw: [128, 320, 64, 64], woodMark: [192, 320, 128, 64],
};
export function stamp(mat, key, x, y, z, w, h, facing = '+z') {
  const p = decal(mat, x, y, z, w, h, facing), [u, v, sw, sh] = CELLS[key];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + 1.5 + n * (sh - 3) : u + 1.5 + n * (sw - 3)) / 512);
  return p;
}
export async function makeTextures(row) {
  const source = ORIGINAL[row.short];
  const tex = [], mats = [], index = {};
  const add = async (key, recipe, description) => {
    const texture = tex.length;
    tex.push(await recipe()); index[key] = mats.length; mats.push({ name: description, texture });
  };
  const painted = color => paintTexture(srgb(color), { seed: 1211, size: 128, chips: 1 });
  const wooden = color => woodTexture({ ...WOODS.oak, base: srgb(color), grain: .035 }, { seed: 1212, size: 128, marks: false });
  const metal = color => metalTexture(srgb(color), { seed: 1213, size: 128 });
  for (const [key, color] of Object.entries(source)) {
    if (key === 'hole') { index[key] = mats.length; mats.push({ name: 'Original deep blue sound hole', color: [...color, 1] }); continue; }
    const recipe = ['wood', 'neck'].includes(key) ? () => wooden(color) : ['cord', 'strings'].includes(key) ? () => metal(color) : () => painted(color);
    await add(key, recipe, `Original ${key} colour / ${row.short}`);
  }
  await add('print', sharedAtlas, 'Shared Korean maker marks, musical controls and fine details');
  const shade = (key, base, factor, name) => {
    index[key] = mats.length;
    mats.push({ ...mats[index[base]], name, color: [factor, factor, factor, 1] });
  };
  if (row.short === 'theme-tableware-002') shade('inner', 'body', .90, 'Softly shaded original pan interior');
  if (row.short === 'theme-tableware-003') {
    shade('inside', 'ivory', .73, 'Recessed ivory spout interior');
    shade('vent', 'lid', .50, 'Tiny steam vents in the turquoise cover');
  }
  if (row.short === 'theme-tableware-001') shade('inside', 'blue', .94, 'Blue glazed cup interior');
  if (row.short === 'theme-instrument-003') shade('rubber', 'body', .62, 'Small underside keyboard feet');
  return { materials: mats, textures: tex, M: index };
}

async function sharedAtlas() {
  const text = (x, y, size, content, fill = ink, extra = '') => `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" ${extra}>${content}</text>`;
  const cell = (key, bg, content) => {
    const [x, y, w, h] = CELLS[key];
    return `<g transform="translate(${x},${y})"><rect width="${w}" height="${h}" fill="${bg}"/>${content}</g>`;
  };
  const paths = [
    cell('pan', pan, `<path d="M18 29H56L51 48H24ZM27 22H48M20 17L15 12M53 17L58 12" stroke="${ink}" stroke-width="3" fill="none"/>${text(74, 30, 21, '살림 · 냄비')}${text(74, 49, 12, '가볍게, 정성껏')}`),
    cell('kettle', ivory, `<path d="M25 42V21H50V42ZM23 17H52M53 28L65 23L61 36M22 24H13V37H24" stroke="${teal}" stroke-width="4" fill="none"/>${text(82, 30, 23, '따뜻한 물', '#547f80')}${text(83, 49, 12, '천천히 따라요', '#547f80')}`),
    cell('cup', blue, `<path d="M27 17C48 17 58 29 47 43C27 43 18 31 27 17ZM26 20L47 40" stroke="${ivory}" stroke-width="3" fill="none"/>${text(76, 35, 26, '차 한 잔', ivory)}${text(77, 52, 10, '잠깐 쉬어 가요', ivory)}`),
    cell('keys', navy, `${text(12, 31, 24, '작은 음악실', ivory)}${text(13, 51, 11, 'MUSIC  ·  12 KEYS', '#becdd7')}<path d="M213 13V38M213 19L238 13V32" stroke="${ivory}" stroke-width="4"/><ellipse cx="207" cy="40" rx="8" ry="6" fill="${ivory}"/><ellipse cx="232" cy="34" rx="8" ry="6" fill="${ivory}"/>`),
    cell('drum', ivory, `<ellipse cx="47" cy="32" rx="26" ry="23" fill="none" stroke="#c99863" stroke-width="2"/>${text(30, 40, 22, '둥', '#b08a5d')}${text(88, 30, 20, '우리 장단', '#b08a5d')}${text(88, 48, 11, '둥 · 둥 · 짝', '#b08a5d')}`),
    cell('strings', wood, `<path d="M18 15Q37 27 18 49M24 15Q43 27 24 49" stroke="#a07849" stroke-width="2" fill="none"/>${text(59, 31, 22, '고운 소리', '#8e673f')}${text(60, 49, 11, '세 줄의 작은 울림', '#8e673f')}`),
    cell('scale', '#94a1ac', [0, 1, 2, 3, 4].map(i => `<path d="M10 ${16 + i * 23}H${i % 2 ? 28 : 38}" stroke="${ivory}" stroke-width="2"/>${i % 2 ? '' : text(40, 20 + i * 23, 9, ['.75', '.5', '.25'][i / 2], ivory)}`).join('')),
    cell('notes', ivory, ['도', '레', '미', '파', '솔', '라', '시', '도', '레', '미', '파', '솔'].map((s, i) => text(i * 32 + 16, 43, 22, s, '#8a968e', 'text-anchor="middle"')).join('')),
    cell('control', navy, `${text(12, 21, 12, '소리  01', ivory)}<rect x="12" y="30" width="64" height="20" rx="3" fill="#789e9c"/>${text(22, 45, 12, 'PIANO', '#e3ead5')}<path d="M95 38H135M115 25V51M154 38H189" stroke="${ivory}" stroke-width="3"/><circle cx="226" cy="38" r="11" fill="none" stroke="${ivory}" stroke-width="3"/><path d="M226 24V37" stroke="${ivory}" stroke-width="3"/>`),
    cell('serial', navy, `${text(8, 24, 15, '음악 교구  03', '#becdd7')}${text(8, 44, 10, 'DC 9V     MIDI    PHONES', '#becdd7')}<path d="M10 55H178" stroke="#8294a0"/>`),
    cell('speaker', navy, Array.from({ length: 10 }, (_, j) => Array.from({ length: 10 }, (_, i) => `<circle cx="${10 + i * 12}" cy="${10 + j * 12}" r="2.8" fill="#203346"/>`).join('')).join('')),
    cell('screw', '#9cabb7', `<circle cx="32" cy="32" r="24" fill="#b9c5cb"/><circle cx="32" cy="32" r="18" fill="none" stroke="#899ca6" stroke-width="2"/><path d="M19 32H45M32 19V45" stroke="#607783" stroke-width="3"/>`),
    cell('woodMark', wood, `<path d="M8 13Q44 17 70 13M10 19Q43 22 78 19M89 42L113 42" fill="none" stroke="#bd8c57" stroke-width="1.5"/>${text(9, 53, 12, '살림  01', '#936e46')}`),
  ].join('');
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${paper}"/><g font-family="WenQuanYi Zen Hei, sans-serif">${paths}</g></svg>`, 512, 512);
}
