import { PALETTE as P, fabricTexture, woodTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');

// Identical seeds and sizes deliberately reuse the same timber, trim, linen,
// hardware and care-label atlas throughout both families and their variants.
export async function surfaces(colour) {
  const cream = hex(P.cream), ivory = hex(P.ivory), ink = hex(P.navy);
  const teal = hex(P.teal), sage = hex(P.sage), brass = hex(P.brass);
  const tile = (i, body) => `<g transform="translate(${(i % 4) * 256} ${Math.floor(i / 4) * 128})">${body}</g>`;
  const label = (title, sub) => `<rect width="256" height="128" fill="${ivory}"/><rect x="6" y="7" width="244" height="114" rx="14" fill="none" stroke="${teal}" stroke-width="4"/><text x="128" y="60" font-size="38" text-anchor="middle" fill="${ink}">${title}</text><text x="128" y="98" font-size="23" text-anchor="middle" fill="${ink}">${sub}</text>`;
  const art = [
    tile(0, label('수유 의자', '편안한 돌봄')),
    tile(1, label('발 받침', '천천히 쉬어요')),
    tile(2, label('보호자 쉼터', '편안히 쉬세요')),
    tile(3, label('접이식', '손잡이를 당겨요')),
    tile(4, `<rect width="256" height="128" fill="${ivory}"/><path d="M26 65h48l-5 33H31z M34 65l-5-12m37 12 6-12" fill="none" stroke="${ink}" stroke-width="5"/><text x="153" y="62" fill="${ink}" text-anchor="middle" font-size="32">순면</text><text x="153" y="99" fill="${ink}" text-anchor="middle" font-size="21">부드럽게 세탁</text>`),
    tile(5, `<rect width="256" height="128" fill="${ivory}"/><rect x="0" width="23" height="128" fill="${teal}"/><text x="143" y="45" fill="${ink}" text-anchor="middle" font-size="36">돌봄 안내</text><path d="M119 76q-17-25-29-5t29 38q43-21 29-38t-29 5" fill="${hex(P.blush)}"/><path d="M174 77h54m-54 17h45" stroke="${sage}" stroke-width="6"/>`),
    tile(6, `<rect width="256" height="128" fill="${cream}"/><path d="M127 115q-13-53 7-99" stroke="${teal}" stroke-width="4" fill="none"/><path d="M128 92q-52-1-49-35 43-3 49 35m3-31q43-1 40-32-37-2-40 32m-2 10q-33-6-30-34 31 4 30 34" fill="${sage}"/><path d="M26 13h204v102H26z" fill="none" stroke="${brass}" stroke-dasharray="5 5" stroke-width="2"/>`),
    tile(7, `<rect width="256" height="128" fill="${cream}"/><path d="M0 18h256M0 109h256" stroke="${teal}" stroke-width="4"/><path d="M0 28h256M0 99h256" stroke="${brass}" stroke-width="3" stroke-dasharray="6 7"/><text x="128" y="81" fill="${ink}" text-anchor="middle" font-size="34">포근한 쉼</text>`),
    ...[0, 1, 2].map((v) => tile(8 + v, label(`0${v + 1}`, '돌봄 가구'))),
    tile(11, label('사용 안내', '천천히 펼쳐요')),
    tile(12, `<rect width="256" height="128" fill="${ivory}"/><path d="M0 23h256m-256 82h256" stroke="${teal}" stroke-dasharray="6 5" stroke-width="3"/><text x="128" y="81" fill="${ink}" text-anchor="middle" font-size="40">CARE</text>`),
  ].join('');
  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="512"><rect width="1024" height="512" fill="${ivory}"/><g font-family="WenQuanYi Zen Hei">${art}</g></svg>`;
  return [
    await fabricTexture(colour, { seed: 330, size: 128 }),
    await woodTexture('oak', { seed: 331, size: 128, marks: true }),
    await paintTexture(P.ivory, { seed: 332, size: 64, chips: 0.996, under: P.sand }),
    await fabricTexture(P.cream, { seed: 333, size: 128 }),
    await metalTexture(P.steel, { seed: 334, size: 64 }),
    await drawing(atlas, 512, 256),
  ];
}
