// Shared finishing for the paired rice-cake and fresh-juice shops.
import makeShop from './_bundle-bld166.mjs';
import { box, cylinder } from '../../kit.mjs';
import { drawing } from '../../style.mjs';

const teokDisplay = `
  <rect width="256" height="256" fill="#9fcfc5"/>
  <path d="M0 111h256M0 220h256" stroke="#d9b887" stroke-width="7"/>
  <rect x="7" y="67" width="114" height="12" rx="4" fill="#fff4df"/>
  <rect x="135" y="67" width="114" height="12" rx="4" fill="#fff4df"/>
  <g stroke="#c19c69" stroke-width="4">
    <rect x="15" y="24" width="35" height="77" rx="9" fill="#f4d28d"/>
    <rect x="53" y="19" width="31" height="82" rx="9" fill="#f2b5a7"/>
    <rect x="87" y="29" width="27" height="72" rx="8" fill="#c5dcae"/>
    <rect x="143" y="26" width="28" height="74" rx="8" fill="#f2b5a7"/>
    <rect x="176" y="18" width="32" height="83" rx="9" fill="#f4d28d"/>
    <rect x="213" y="30" width="28" height="71" rx="8" fill="#c5dcae"/>
  </g>
  <g fill="#8d6149" font-family="WenQuanYi Zen Hei" font-weight="bold" text-anchor="middle">
    <text x="65" y="151" font-size="19">쑥떡 · 인절미</text>
    <text x="190" y="151" font-size="19">송편 · 찹쌀떡</text>
    <text x="65" y="189" font-size="15">오늘 만든 전통 간식</text>
    <text x="190" y="189" font-size="15">선물 포장 가능</text>
  </g>
  <path d="M16 231h224" stroke="#f7ead1" stroke-width="8"/>`;

const juiceDisplay = `
  <rect width="256" height="256" fill="#9fcfc5"/>
  <path d="M0 111h256M0 220h256" stroke="#d9b887" stroke-width="7"/>
  <rect x="7" y="67" width="114" height="12" rx="4" fill="#fff4df"/>
  <rect x="135" y="67" width="114" height="12" rx="4" fill="#fff4df"/>
  <g stroke="#fff3dc" stroke-width="4">
    <circle cx="35" cy="47" r="22" fill="#f3bb57"/><path d="M35 24q7-12 17-8q-4 10-16 12" fill="#7aab62"/>
    <circle cx="83" cy="47" r="22" fill="#e98067"/><path d="M83 24q7-12 17-8q-4 10-16 12" fill="#7aab62"/>
    <circle cx="174" cy="47" r="22" fill="#f1cf68"/><path d="M174 24q7-12 17-8q-4 10-16 12" fill="#7aab62"/>
    <circle cx="221" cy="47" r="22" fill="#bf7181"/><path d="M221 24q7-12 17-8q-4 10-16 12" fill="#7aab62"/>
  </g>
  <g stroke="#d7b98b" stroke-width="3">
    <path d="M25 83h27l-3 83q-10 12-21 0z" fill="#f4bf55"/>
    <path d="M66 83h27l-3 83q-10 12-21 0z" fill="#e88668"/>
    <path d="M158 83h27l-3 83q-10 12-21 0z" fill="#f4bf55"/>
    <path d="M199 83h27l-3 83q-10 12-21 0z" fill="#bd7384"/>
  </g>
  <g fill="#fff8e8" font-family="WenQuanYi Zen Hei" font-weight="bold" text-anchor="middle">
    <text x="59" y="195" font-size="17">당근 · 사과</text><text x="193" y="195" font-size="17">오렌지 · 자두</text>
    <text x="128" y="244" font-size="16">매일 아침 생과일 착즙</text>
  </g>`;

function productAtlas(juice) {
  const title = juice ? '과일주스' : '떡집';
  const accent = juice ? '#d67b51' : '#ad6f58';
  const bottom = juice ? '100% 생과일 · 아침 착즙' : '전통 떡 · 답례품 주문';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f4ead4"/>
    <path d="M0 64h256M0 128h256M0 192h256" stroke="#dfcfad" stroke-width="3"/>
    <g font-family="WenQuanYi Zen Hei" font-weight="bold" text-anchor="middle" fill="${accent}">
      <text x="128" y="43" font-size="33">12-3</text>
      <text x="128" y="109" font-size="31">영업중</text>
      <text x="128" y="174" font-size="25">${bottom}</text>
      <text x="128" y="237" font-size="26">${juice ? '오늘도 신선한 과일' : '매일 아침 직접 빚어요'}</text>
    </g>
  </svg>`;
}

function signArt(juice, expanded) {
  const bg = juice ? (expanded ? '#b6d7b1' : '#edcc76') : (expanded ? '#e7a08a' : '#88b9ac');
  const ink = juice ? '#375b4c' : '#38594f';
  const title = juice ? '과일주스바' : '떡집';
  const sub = juice ? (expanded ? '생과일 착즙 · 건강한 한 잔' : '우리 동네 신선한 주스')
    : (expanded ? '전통 떡 · 답례품 · 선물 포장' : '갓 만든 떡 · 따뜻한 정성');
  const icon = juice
    ? `<circle cx="34" cy="36" r="14" fill="#f6d078"/><circle cx="51" cy="45" r="12" fill="#e78668"/><path d="M38 20q6-11 17-8q-4 10-16 12" fill="#648e5f"/>`
    : `<path d="M23 46q10-26 30 0v10H23z" fill="#f2d491" stroke="#fff1d7" stroke-width="3"/><circle cx="34" cy="38" r="3" fill="#cc8b70"/><circle cx="45" cy="39" r="3" fill="#cc8b70"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="128">
    <rect width="256" height="128" rx="10" fill="${bg}"/><rect x="5" y="5" width="246" height="118" rx="8" fill="none" stroke="#f8eed8" stroke-width="4"/>
    ${icon}<g font-family="WenQuanYi Zen Hei" font-weight="bold" text-anchor="middle" fill="${ink}">
      <text x="150" y="55" font-size="41">${title}</text><text x="150" y="91" font-size="18">${sub}</text>
    </g><path d="M78 104h162" stroke="#fff1d6" stroke-width="3"/></svg>`;
}

function footprintDetails(row, expanded) {
  const awning = 8, roof = 1, metal = 12;
  const cz = expanded ? -0.5375 : -0.325;
  // Fine eave returns finish the catalog-width outline while staying attached to the source roof/canopy.
  if (expanded) {
    const backZ = -row.d / 2 + 0.04;
    box(roof, 0, 4.195, backZ, row.w - 0.22, 0.08, 0.08);
    // The existing side-return canopy reaches the right edge; a narrow matching return closes the left eave.
    const x = -row.w / 2 + 0.025;
    const front = cz + (row.d - 1.575) / 2;
    const z0 = front - 0.025, z1 = row.d / 2;
    box(awning, x, 2.215, (z0 + z1) / 2, 0.05, 0.13, z1 - z0);
  } else {
    const eaveY = 2.63;
    for (const side of [-1, 1]) box(metal, side * (row.w / 2 - 0.025), eaveY, cz, 0.05, 0.08, row.d - 0.75);
    box(roof, 0, eaveY, -row.d / 2 + 0.04, row.w - 0.10, 0.08, 0.08);
  }
}

function counterDisplay(row, juice, expanded) {
  // Small product samples sit on the existing street-side barrel, inside its rim.
  const cx = expanded ? row.entrance.x : 0;
  const cz = expanded ? -0.5375 : -0.325;
  const bw = row.w - (expanded ? 0.775 : 0.5);
  const bd = row.d - (expanded ? 1.575 : 1.15);
  const front = cz + bd / 2;
  const x = cx - bw * 0.32;
  const z = front + 0.565;
  box(18, x, 0.748, z, 0.38, 0.036, 0.30);
  if (juice) {
    for (const [dx, mat] of [[-0.115, 14], [0, 19], [0.115, 20]]) {
      cylinder(mat, x + dx, 0.81, z, 0.069, 0.124, { seg: 8, res: 1 });
      box(15, x + dx, 0.879, z, 0.07, 0.012, 0.045);
    }
  } else {
    for (const [dx, mat] of [[-0.105, 14], [0, 20], [0.105, 19]]) {
      box(mat, x + dx, 0.803, z, 0.085, 0.085, 0.13);
      box(18, x + dx, 0.849, z, 0.089, 0.012, 0.134);
    }
  }
}

export default async function make(row) {
  const juice = row.short.includes('-12-');
  const expanded = row.short.endsWith('-b-v1');
  // The shared shop geometry follows the original paired roof, facade and full-width canopy proportions.
  const base = await makeShop({ ...row, name: juice ? '과일주스바' : '초콜릿 떡집' });
  base.textures[2] = await drawing(productAtlas(juice), 256, 256);
  base.textures[3] = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${juice ? juiceDisplay : teokDisplay}</svg>`, 256, 256);
  base.textures[4] = await drawing(signArt(juice, expanded), 256, 128);

  // Keep the two shop types legible at street distance as well as across their A/B variants.
  base.materials[10].name = juice ? 'Citrus enamel sign surround' : 'Rice-cake green enamel sign surround';
  base.materials[11].name = juice ? 'Korean fresh-juice signboard' : 'Korean traditional rice-cake signboard';
  base.materials[22].name = juice ? 'Fruit, juice bottles and menu behind clean glass' : 'Traditional rice cakes and gift display behind clean glass';
  footprintDetails(row, expanded);
  counterDisplay(row, juice, expanded);
  return base;
}
