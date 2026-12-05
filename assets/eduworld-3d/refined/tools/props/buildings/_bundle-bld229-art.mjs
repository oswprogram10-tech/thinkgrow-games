import { PALETTE as P, drawing, woodTexture, roofTexture, brickTexture } from '../../style.mjs';

// Every model embeds these same six images; the atlas crops select its own shop.
let shared;
export function bundleTextures() {
  return shared ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
      <rect width="512" height="256" fill="#315f55"/>
      ${[0, 128].map((y, i) => `<g transform="translate(0 ${y})">
        <rect x="5" y="5" width="502" height="118" rx="8" fill="${i ? '#3d6848' : '#315f55'}" stroke="#e8cc8f" stroke-width="3"/>
        ${i ? '<path d="M26 58H101Q96 100 64 100Q32 100 26 58Z" fill="#f2ead6"/><path d="M28 52Q26 26 48 39Q65 13 77 36Q105 28 99 53" fill="#bacc85"/><circle cx="47" cy="46" r="8" fill="#e29c73"/><circle cx="79" cy="49" r="7" fill="#df9272"/>' : '<path d="M25 92L64 25L103 92Z" fill="#e8cc8f"/><path d="M37 84L64 39L91 84Z" fill="#fff2c8"/><path d="M41 76H86M46 66H81" stroke="#a9bf7e" stroke-width="7"/><path d="M45 73H84" stroke="#da9272" stroke-width="5"/>'}
        <text x="306" y="65" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="55" fill="#fff2c8">${i ? '샐러드가게' : '샌드위치가게'}</text>
        <text x="306" y="104" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" fill="#e8cc8f">${i ? '오늘도 싱싱한 한 그릇' : '매일 아침 만드는 한 끼'}</text>
      </g>`).join('')}
    </svg>`, 512, 256),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#fff1d1"/>
      ${['04-1', '04-2', '05-1', '05-2'].map((t, i) => `<rect x="${i % 2 * 128 + 3}" y="${Math.floor(i / 2) * 48 + 3}" width="122" height="42" rx="5" fill="#315f55"/><text x="${i % 2 * 128 + 64}" y="${Math.floor(i / 2) * 48 + 34}" text-anchor="middle" font-family="sans-serif" font-size="29" fill="#fff1d1">${t}</text>`).join('')}
      <rect x="2" y="98" width="252" height="46" rx="5" fill="#315f55"/>
      <text x="128" y="132" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="#fff1d1">영업중 08–20시</text>
      <text x="128" y="176" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="29" fill="#315f55">직원 출입구</text>
      ${[0, 128].map((x, i) => `<rect x="${x + 3}" y="195" width="122" height="58" rx="5" fill="${i ? '#3d6848' : '#315f55'}"/><text x="${x + 64}" y="219" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="#fff1d1">${i ? '오늘의 채소' : '오늘의 세트'}</text><text x="${x + 64}" y="244" text-anchor="middle" font-family="sans-serif" font-size="23" fill="#e8cc8f">${i ? '6,500' : '5,500'}</text>`).join('')}
    </svg>`, 256, 256),
    // Flat original mint glass surrounds the drawn contents; no reflection streaks or noise.
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
      <rect width="256" height="256" fill="#9fcfc5"/>
      ${[0, 1, 2, 3].map(i => {
        const x = i % 2 * 128, y = Math.floor(i / 2) * 128, salad = i > 1;
        return `<g transform="translate(${x} ${y})">
          <path d="M13 21V111M115 21V111" stroke="#d7dfba" stroke-width="7"/>
          <path d="M17 61H111M17 110H111" stroke="#aabf9c" stroke-width="5"/>
          ${[0, 1, 2].map(j => salad
            ? `<g transform="translate(${24 + j * 29} 0)"><path d="M0 89H23Q21 105 11 105Q2 105 0 89Z" fill="#dce4c8"/><ellipse cx="11" cy="88" rx="13" ry="6" fill="#78a27f"/><circle cx="6" cy="85" r="5" fill="#a8c58a"/><circle cx="14" cy="83" r="5" fill="#a8c58a"/><circle cx="17" cy="88" r="3" fill="#cf9b7e"/></g>`
            : `<g transform="translate(${24 + j * 29} 0)"><path d="M0 104L12 77L25 104Z" fill="#cfc49b"/><path d="M4 101L12 84L20 101Z" fill="#edf0d0"/><path d="M5 97H20" stroke="#8eb38b" stroke-width="4"/><path d="M6 100H20" stroke="#c6a188" stroke-width="2"/></g>`).join('')}
          ${[0, 1, 2].map(j => `<rect x="${25 + j * 29}" y="${i % 2 ? 31 : 34}" width="18" height="24" rx="3" fill="${salad ? '#c1d9a3' : '#e5d7b0'}"/><rect x="${25 + j * 29}" y="30" width="18" height="5" fill="#89b09a"/><rect x="${29 + j * 29}" y="41" width="10" height="8" rx="2" fill="#e6e9cf"/>`).join('')}
        </g>`;
      }).join('')}
    </svg>`, 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 229 }),
    roofTexture(P.white, { size: 256, rows: 6, seed: 229 }),
    brickTexture(P.clay, { size: 128, rows: 6, seed: 229 }),
  ]);
}
