import { drawing, woodTexture } from '../../style.mjs';

let shared;
export function bundleTextures() {
  return shared ??= makeTextures();
}
async function makeTextures() {
  const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`;
  const text = (x,y,s,fill,value,anchor='middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="WenQuanYi Zen Hei" font-size="${s}" font-weight="bold" fill="${fill}">${value}</text>`;
  let signs = '';
  for (let i=0; i<2; i++) {
    const y=i*128, bg=i?'#265b7b':'#235e4b';
    signs += `<g transform="translate(0 ${y})"><rect width="512" height="128" fill="${bg}"/><rect x="5" y="5" width="502" height="118" rx="6" fill="none" stroke="#ead5a0" stroke-width="4"/><circle cx="62" cy="62" r="35" fill="none" stroke="#eeddb0" stroke-width="3"/><path d="M34 64L91 40 75 61 94 70 86 77 64 70 50 91 42 90 51 67Z" fill="#fff2cb"/>${text(297,81,60,'#fff3ce','동네 여행사')}</g>`;
  }
  const signsTexture = await drawing(svg(512,256,signs),512,256);
  let labels = `<rect width="256" height="256" fill="#f4e8c9"/>`;
  for (let i=0; i<2; i++) labels += `<rect x="${i*128}" width="128" height="40" fill="${i?'#285c7c':'#285c4b'}"/>${text(i*128+64,29,27,'#fff0c5',i?'24-2':'24-1')}`;
  labels += `<rect y="40" width="256" height="40" fill="#fff1c9"/>${text(128,69,27,'#285b4c','영업중 · OPEN')}`;
  labels += `<rect y="80" width="256" height="56" fill="#285d51"/>${text(128,103,20,'#fff1c9','여행 상담')}${text(128,127,19,'#fff1c9','09:00 - 18:00')}`;
  labels += `<rect y="136" width="256" height="36" fill="#f4e8ca"/>${text(128,162,23,'#315b60','직원 출입문')}`;
  for (let i=0; i<2; i++) labels += `<rect x="${i*128}" y="172" width="128" height="40" fill="${i?'#527d83':'#4a795c'}"/>${text(i*128+64,200,23,'#fff4d2',i?'재활용':'일반')}`;
  labels += `<rect y="212" width="256" height="44" fill="#e6c393"/>${text(128,241,22,'#33585b','국내 · 해외 · 항공')}`;
  const labelsTexture = await drawing(svg(256,256,labels),256,256);
  const posters = await drawing(svg(256,256,`
    <rect width="128" height="176" fill="#faf0d5"/><rect x="6" y="6" width="116" height="117" fill="#91c9cd"/>
    <circle cx="98" cy="31" r="14" fill="#f6dd91"/><path d="M6 91L42 48 76 91 98 65 122 95V123H6Z" fill="#428a70"/><path d="M6 108Q45 83 79 113T122 107V123H6Z" fill="#397894"/>
    ${text(64,147,22,'#285c54','제주 여행')}${text(64,168,13,'#846b44','바다와 함께 쉬어요')}
    <rect x="128" width="128" height="176" fill="#faf0d5"/><rect x="134" y="6" width="116" height="117" fill="#b7cfe2"/>
    <circle cx="225" cy="31" r="14" fill="#efd59b"/><path d="M134 117V67H149V46H164V79H175V29H191V76H205V56H225V84H250V123H134Z" fill="#42697c"/>
    <path d="M134 110H250" stroke="#edc777" stroke-width="4"/>${text(192,147,22,'#285576','도시 여행')}${text(192,168,13,'#846b44','새로운 길을 만나요')}
    <rect y="176" width="256" height="80" fill="#f7e9cd"/><path d="M12 214Q37 177 75 202T142 213 180 193 244 212" fill="none" stroke="#739f93" stroke-width="3" stroke-dasharray="6 5"/>
    <path d="M27 225L64 188 83 209 98 187 127 229Z" fill="#4f8a74"/><path d="M154 222H231L222 233H164Z" fill="#39788d"/><path d="M195 186V220H218Z" fill="#d69665"/>
    <circle cx="136" cy="196" r="9" fill="#e3bb66"/>`),256,256);
  return [signsTexture, labelsTexture, posters, await woodTexture('oak',{size:128,marks:false})];
}
