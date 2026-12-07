import { drawing, woodTexture, brickTexture, PALETTE as P } from '../../style.mjs';

// The same four small images serve every building in this bundle.
let cached;
export async function stationTextures() {
  if (cached) return cached;
  const text = (x, y, value, size, fill = '#f2ead6', anchor = 'middle') =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="${size}" fill="${fill}">${value}</text>`;
  const signs = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="128" fill="#214e45"/><rect y="128" width="512" height="128" fill="#6e3326"/>
    <g fill="none" stroke="#ddc48c" stroke-width="3"><rect x="6" y="6" width="500" height="116" rx="3"/><rect x="6" y="134" width="500" height="116" rx="3"/></g>
    ${text(256, 69, '철도 국경역사', 53)}${text(256, 105, '출입국 · 세관 · 승차권', 22, '#ebd7a7')}
    ${text(256, 197, '복합민자역사', 53)}${text(256, 233, '승차권 · 상점 · 환승', 22, '#ebd7a7')}
  </svg>`;
  const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f2ead6"/>
    <rect width="128" height="32" fill="#254c45"/>${text(32,23,'11-1',20)}${text(96,23,'11-2',20)}
    <rect x="128" width="128" height="32" fill="#794437"/>${text(160,23,'12-1',20)}${text(224,23,'12-2',20)}
    <rect y="32" width="128" height="32" fill="#254c45"/>${text(64,54,'출입국 · 세관',16)}
    <rect x="128" y="32" width="128" height="32" fill="#794437"/>${text(192,54,'상점 · 환승',16)}
    <rect y="64" width="128" height="32" fill="#254c45"/>${text(40,86,'승차권',19)}${text(92,88,'1',25)}${text(116,88,'2',25)}
    <rect x="128" y="64" width="128" height="32" fill="#254c45"/>${text(192,86,'출입문',20)}
    <rect y="96" width="128" height="96" fill="#193c43"/>${text(64,115,'열차 시간표',15)}
    <g stroke="#b8d2c2" stroke-width="2"><path d="M12 126H116M12 146H116M12 166H116"/></g>
    ${text(17,140,'09:10',12,'#f2ead6','start')}${text(75,140,'1번',12,'#e5c47b','start')}
    ${text(17,160,'10:25',12,'#f2ead6','start')}${text(75,160,'2번',12,'#e5c47b','start')}
    ${text(17,180,'11:40',12,'#f2ead6','start')}${text(75,180,'1번',12,'#e5c47b','start')}
    <rect x="128" y="96" width="128" height="96" fill="#e6d9b6"/>${text(192,114,'이용 안내',15,'#254c45')}
    <path d="M143 170L164 141L193 156L226 129L243 148" fill="none" stroke="#41796c" stroke-width="6"/>
    <g fill="#b47b3d" stroke="#f2ead6" stroke-width="2"><circle cx="164" cy="141" r="5"/><circle cx="193" cy="156" r="5"/><circle cx="226" cy="129" r="5"/></g>
    ${text(192,185,'대합실 →',13,'#254c45')}
    <rect y="192" width="128" height="32" fill="#254c45"/>${text(64,214,'관계자 출입',17)}
    <rect x="128" y="192" width="128" height="32" fill="#794437"/>${text(192,214,'동네 카페',18)}
    <rect y="224" width="85" height="32" fill="#294c49"/>${text(42,246,'분리수거',14)}
    <rect x="85" y="224" width="85" height="32" fill="#a97437"/>${text(127,246,'수하물',16)}
    <rect x="170" y="224" width="86" height="32" fill="#794437"/>${text(213,246,'음료',18)}
  </svg>`;
  cached = await Promise.all([
    drawing(signs, 512, 256), drawing(labels, 256, 256),
    woodTexture('oak', { size: 128, marks: false }),
    brickTexture(P.sand, { size: 128, rows: 5, mortar: P.cream }),
  ]);
  return cached;
}
