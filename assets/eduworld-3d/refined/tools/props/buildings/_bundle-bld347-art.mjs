import { drawing } from '../../style.mjs';

// The same two small atlases are embedded in every member of the bundle.
export async function bundleTextures() {
  const font = 'font-family="WenQuanYi Zen Hei"';
  let signs = '';
  const titles = ['택시 정비고', '택시 정비고', '택시 차고동', '택시 차고동'];
  const subtitles = ['안전 점검 · 경정비', '종합 정비 · 관리실', '택시 주차 · 교대 대기', '택시 차고 · 배차실'];
  const colors = ['#27644e', '#28506a', '#27796f', '#315d83'];
  for (let i = 0; i < 4; i++) {
    const y = i * 64;
    signs += `<g transform="translate(0 ${y})"><rect width="512" height="64" fill="${colors[i]}"/>
      <rect x="3" y="3" width="506" height="58" rx="2" fill="none" stroke="#f4e9c8" stroke-width="2"/>
      <rect x="22" y="11" width="39" height="39" rx="5" fill="#f4e9c8"/>
      <rect x="27" y="16" width="29" height="17" rx="2" fill="#69b6ae"/>
      <rect x="28" y="37" width="7" height="4" fill="${colors[i]}"/><rect x="48" y="37" width="7" height="4" fill="${colors[i]}"/>
      <rect x="27" y="47" width="7" height="7" rx="2" fill="#253c42"/><rect x="49" y="47" width="7" height="7" rx="2" fill="#253c42"/>
      <text x="87" y="32" ${font} font-size="30" fill="#fff5d9">${titles[i]}</text>
      <text x="90" y="51" ${font} font-size="13" fill="#dcebd3">${subtitles[i]}</text>
      <text x="471" y="40" ${font} font-size="27" text-anchor="middle" fill="#f5d58c">${i % 2 ? 'B' : 'A'}</text></g>`;
  }
  const sign = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${signs}</svg>`, 512, 256);
  const art = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f6ecd4"/>
    <rect x="2" y="2" width="122" height="122" rx="3" fill="#315f53"/>
    <text x="63" y="25" ${font} font-size="15" text-anchor="middle" fill="#fff3d3">안전 작업 수칙</text>
    <path d="M14 35h98M14 61h98M14 87h98" stroke="#a5c4ad"/>
    <text x="13" y="52" ${font} font-size="12" fill="#f8eed6">01  안전모 착용</text>
    <text x="13" y="78" ${font} font-size="12" fill="#f8eed6">02  엔진 정지</text>
    <text x="13" y="104" ${font} font-size="12" fill="#f8eed6">03  작업 전 확인</text>
    <rect x="130" y="2" width="124" height="122" rx="3" fill="#3a6e88"/>
    <text x="192" y="25" ${font} font-size="16" text-anchor="middle" fill="#fff3d3">택시 차고 안내</text>
    <path d="M190 36C181 49 169 62 169 75a22 22 0 0044 0c0-13-13-26-23-39" fill="#a8dfd7"/>
    <path d="M178 75c0 9 6 13 13 13" fill="none" stroke="#f0f4e7" stroke-width="3"/>
    <text x="192" y="113" ${font} font-size="11" text-anchor="middle" fill="#fff3d3">교대 시간 06 · 18시</text>
    <rect x="2" y="130" width="122" height="29" fill="#315f53"/>
    <text x="63" y="151" ${font} font-size="19" text-anchor="middle" fill="#fff3d3">2-7</text>
    <rect x="130" y="130" width="124" height="29" fill="#315d83"/>
    <text x="192" y="151" ${font} font-size="19" text-anchor="middle" fill="#fff3d3">2-6</text>
    <rect x="2" y="165" width="122" height="25" fill="#f6ecd4"/>
    <text x="63" y="183" ${font} font-size="16" text-anchor="middle" fill="#315f53">관리실</text>
    <rect x="130" y="165" width="124" height="25" fill="#f6ecd4"/>
    <text x="192" y="183" ${font} font-size="16" text-anchor="middle" fill="#315d83">직원 출입</text>
    <rect x="2" y="196" width="122" height="25" fill="#bd653e"/>
    <text x="63" y="214" ${font} font-size="15" text-anchor="middle" fill="#fff3d3">정비 중</text>
    <rect x="130" y="196" width="124" height="25" fill="#315d83"/>
    <text x="192" y="214" ${font} font-size="15" text-anchor="middle" fill="#fff3d3">주차 중</text>
    <rect x="2" y="227" width="122" height="27" fill="#f4d48a"/>
    <text x="63" y="247" ${font} font-size="15" text-anchor="middle" fill="#425451">01 · 점검</text>
    <rect x="130" y="227" width="124" height="27" fill="#b8ded5"/>
    <text x="192" y="247" ${font} font-size="15" text-anchor="middle" fill="#315d83">02 · 배차</text>
  </svg>`, 256, 256);
  return [sign, art];
}
