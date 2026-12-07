import { labelTexture, drawing } from '../../style.mjs';

export async function artwork(name) {
  const sign = await labelTexture([{ text: name, size: 50, color: '#fff3ce' }], {
    width: 768, height: 72, paper: '#526b36', border: '#c4bb85', radius: 2, out: [256, 24],
  });
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#fff1cd"/>
    <rect x="2" y="2" width="122" height="52" rx="4" fill="#294d42"/>
    <text x="63" y="38" fill="#fff1cd" font-family="WenQuanYi Zen Hei" font-size="32" text-anchor="middle">12-3</text>
    <rect x="130" y="2" width="124" height="52" rx="4" fill="#f0d7a0"/>
    <text x="192" y="37" fill="#3b5a48" font-family="WenQuanYi Zen Hei" font-size="27" text-anchor="middle">영업중</text>
    <rect x="3" y="64" width="250" height="70" fill="#355649"/>
    <text x="128" y="91" fill="#fff1cd" font-family="WenQuanYi Zen Hei" font-size="21" text-anchor="middle">골목 생활점</text>
    <text x="128" y="118" fill="#e9ce8a" font-family="WenQuanYi Zen Hei" font-size="16" text-anchor="middle">책 · 화분 · 작은 선물</text>
    <rect x="3" y="144" width="121" height="52" rx="3" fill="#728f64"/>
    <text x="63" y="179" fill="#fff6d8" font-family="WenQuanYi Zen Hei" font-size="25" text-anchor="middle">분리수거</text>
    <rect x="132" y="144" width="121" height="52" rx="3" fill="#bf805c"/>
    <text x="192" y="177" fill="#fff1cd" font-family="WenQuanYi Zen Hei" font-size="24" text-anchor="middle">우편함</text>
    <text x="128" y="235" fill="#355649" font-family="WenQuanYi Zen Hei" font-size="22" text-anchor="middle">이웃과 함께 사는 집</text>
  </svg>`, 256, 256);
  // Flat original jade glazing with a few goods occupying only its lower half.
  // No noise, cracks, fake reflections, or gradients are applied to the glass.
  const display = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#9fcfc5"/>
    <g fill="#f4e4bf"><path d="M4 3H14V237H4Z M114 3H124V237H114Z M132 3H142V237H132Z M242 3H252V237H242Z"/></g>
    <g stroke="#bf9466" stroke-width="4" fill="#f0d5a5"><path d="M12 184H116V191H12Z M140 184H244V191H140Z"/></g>
    <g fill="#d5b48c"><path d="M22 179V146H42V179Z M50 179V155H66V179Z M81 179V139H105V179Z"/></g>
    <g fill="#b76c4c"><path d="M24 144H40V150H24Z M52 153H64V159H52Z M83 137H103V143H83Z"/></g>
    <g fill="#4c794e"><ellipse cx="28" cy="131" rx="9" ry="13"/><ellipse cx="37" cy="127" rx="8" ry="11"/><ellipse cx="56" cy="139" rx="7" ry="11"/><ellipse cx="92" cy="123" rx="10" ry="16"/></g>
    <g stroke="#debd8b" stroke-width="2"><path d="M153 180V135H164V180Z" fill="#b56d52"/><path d="M166 180V129H178V180Z" fill="#e2be69"/><path d="M180 180V140H193V180Z" fill="#758f78"/><path d="M196 180V134H206V180Z" fill="#c7826c"/></g>
    <path d="M216 181V163H236V181Z" fill="#d8af83"/><path d="M214 160H238V165H214Z" fill="#f3d9ac"/>
    <path d="M223 160V181" stroke="#b66d50" stroke-width="3"/>
    <g fill="#e5c181"><rect x="17" y="203" width="38" height="28" rx="2"/><rect x="69" y="203" width="39" height="28" rx="2"/><rect x="146" y="203" width="36" height="28" rx="2"/><rect x="201" y="203" width="36" height="28" rx="2"/></g>
    <g fill="#6e8c6b"><rect x="25" y="210" width="22" height="6"/><rect x="77" y="210" width="22" height="6"/><rect x="153" y="210" width="22" height="6"/><rect x="208" y="210" width="22" height="6"/></g>
  </svg>`, 256, 256);
  return [sign, labels, display];
}
