import { registry, base, ctx, hip, box, cylinder, decal } from './_gH.mjs';
import { drawing } from '../../style.mjs';

// 철도박물관: preserve the original single-storey, twin-hipped-roof massing and its columned front.
// The opaque display windows show a small rail exhibit, with a welcoming entry and lived-in museum details.
export default async function make(row) {
  const { w: W, d: D, h: H } = row, R = registry();
  await base(R, { wall: [231, 225, 205], roof: [105, 125, 132], seed: 46 });
  R.color('doorDeep', [75, 117, 121]);
  const M = R.id, eave = 2.82, roofRise = H - eave, ex = row.entrance.x, doorZ = row.entrance.z;

  const atlas = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#f3ead3"/>
    <g transform="translate(0,0)"><rect x="4" y="4" width="504" height="92" rx="10" fill="#527b7d"/><rect x="11" y="11" width="490" height="78" rx="7" fill="none" stroke="#f5e5b8" stroke-width="4"/>
      <circle cx="54" cy="50" r="30" fill="#e8d6a5"/><circle cx="54" cy="50" r="21" fill="#527b7d"/><circle cx="54" cy="50" r="12" fill="#e8d6a5"/><path d="M26 50h56M54 22v56" stroke="#f4ead1" stroke-width="4"/>
      <text x="292" y="62" font-family="WenQuanYi Zen Hei" font-size="47" font-weight="bold" fill="#fff7df" text-anchor="middle">철도박물관</text></g>
    <g transform="translate(0,112)"><rect width="138" height="148" rx="7" fill="#d6e7e8"/><path d="M0 0h138v20H0z" fill="#79979a"/><path d="M13 34h112v89H13z" fill="#f7efd9" stroke="#b29466" stroke-width="5"/>
      <path d="M24 99h90" stroke="#8d704e" stroke-width="6"/><path d="M30 81h67v13H30z" fill="#b66f4e"/><path d="M42 55h36v25H42z" fill="#668d91"/><circle cx="45" cy="101" r="13" fill="#485d63"/><circle cx="82" cy="101" r="13" fill="#485d63"/><circle cx="45" cy="101" r="6" fill="#d6c79f"/><circle cx="82" cy="101" r="6" fill="#d6c79f"/><path d="M100 42v37M110 42v37" stroke="#9c7651" stroke-width="5"/><circle cx="105" cy="35" r="9" fill="#f0d27e"/><text x="69" y="140" font-family="WenQuanYi Zen Hei" font-size="14" fill="#52696a" text-anchor="middle">옛 기차 모형</text></g>
    <g transform="translate(144,112)"><rect width="138" height="148" rx="7" fill="#dbe9e8"/><path d="M0 0h138v20H0z" fill="#79979a"/><rect x="13" y="35" width="112" height="87" rx="4" fill="#f4eedc" stroke="#a18460" stroke-width="5"/>
      <path d="M27 91h82v16H27z" fill="#426b70"/><path d="M38 67h42v24H38z" fill="#557d83"/><path d="M80 75h18l12 16H80z" fill="#557d83"/><circle cx="48" cy="108" r="11" fill="#554f49"/><circle cx="91" cy="108" r="11" fill="#554f49"/><circle cx="48" cy="108" r="5" fill="#dfcfaa"/><circle cx="91" cy="108" r="5" fill="#dfcfaa"/><path d="M52 60v-9h13v9" fill="#a9684f"/><text x="69" y="140" font-family="WenQuanYi Zen Hei" font-size="14" fill="#52696a" text-anchor="middle">증기기관차 전시</text></g>
    <g transform="translate(288,112)"><rect width="104" height="148" rx="6" fill="#fff7e7" stroke="#9c8260" stroke-width="4"/><rect x="8" y="8" width="88" height="78" fill="#c9dfe2"/><path d="M16 68h74v10H16z" fill="#697f7f"/><path d="M23 49h42v19H23z" fill="#a85f4e"/><circle cx="35" cy="72" r="8" fill="#4e5a5c"/><circle cx="66" cy="72" r="8" fill="#4e5a5c"/><text x="52" y="110" font-family="WenQuanYi Zen Hei" font-size="17" fill="#5c5142" text-anchor="middle">기차의 역사</text><text x="52" y="133" font-family="WenQuanYi Zen Hei" font-size="13" fill="#7a6b56" text-anchor="middle">작은 전시실</text></g>
    <g transform="translate(398,112)"><rect width="110" height="148" rx="6" fill="#f8f2e4" stroke="#668488" stroke-width="4"/><rect x="7" y="7" width="96" height="134" rx="4" fill="none" stroke="#d5c69e" stroke-width="2"/><text x="55" y="38" font-family="WenQuanYi Zen Hei" font-size="20" fill="#557579" text-anchor="middle">관람 안내</text><path d="M20 51h70" stroke="#d2bd8d" stroke-width="3"/><text x="55" y="77" font-family="WenQuanYi Zen Hei" font-size="16" fill="#62594d" text-anchor="middle">09:00 - 18:00</text><text x="55" y="103" font-family="WenQuanYi Zen Hei" font-size="15" fill="#62594d" text-anchor="middle">월요일 휴관</text><text x="55" y="128" font-family="WenQuanYi Zen Hei" font-size="14" fill="#a35d52" text-anchor="middle">어린이 환영</text></g>
    <g transform="translate(0,272)"><rect width="110" height="220" rx="7" fill="#91b6ad"/><rect x="7" y="7" width="96" height="205" rx="5" fill="none" stroke="#f7efd9" stroke-width="3"/><path d="M18 153h74" stroke="#f5e8c5" stroke-width="5"/><path d="M23 149l20-40 18 40M56 149l18-54 17 54" fill="#6e967d"/><text x="55" y="183" font-family="WenQuanYi Zen Hei" font-size="16" fill="#fff7df" text-anchor="middle">기차의 역사</text><text x="55" y="204" font-family="WenQuanYi Zen Hei" font-size="13" fill="#fff7df" text-anchor="middle">철길 따라 추억 여행</text></g>
    <g transform="translate(116,272)"><rect width="110" height="220" rx="7" fill="#e4c98e"/><rect x="7" y="7" width="96" height="205" rx="5" fill="none" stroke="#fff7df" stroke-width="3"/><circle cx="55" cy="80" r="37" fill="#557579"/><circle cx="55" cy="80" r="24" fill="#e4c98e"/><circle cx="55" cy="80" r="11" fill="#557579"/><path d="M18 80h74M55 43v74" stroke="#fff2d4" stroke-width="5"/><text x="55" y="157" font-family="WenQuanYi Zen Hei" font-size="15" fill="#4e625f" text-anchor="middle">어린이 전시관</text><text x="55" y="183" font-family="WenQuanYi Zen Hei" font-size="13" fill="#4e625f" text-anchor="middle">칙칙폭폭!</text></g>
    <g transform="translate(232,284)"><rect width="136" height="76" rx="6" fill="#f7f0df" stroke="#68868a" stroke-width="4"/><text x="68" y="32" font-family="WenQuanYi Zen Hei" font-size="17" fill="#547579" text-anchor="middle">철도 유물 소장</text><text x="68" y="58" font-family="WenQuanYi Zen Hei" font-size="16" fill="#775c43" text-anchor="middle">기증 · 보존 · 전시</text></g>
    <g transform="translate(376,284)"><rect width="124" height="78" rx="6" fill="#f6f1e5" stroke="#809798" stroke-width="4"/><text x="62" y="32" font-family="WenQuanYi Zen Hei" font-size="17" fill="#526f74" text-anchor="middle">번호판</text><text x="62" y="61" font-family="WenQuanYi Zen Hei" font-size="25" fill="#665c4c" text-anchor="middle">12-3</text></g>
    <g transform="translate(232,372)"><rect width="268" height="120" rx="7" fill="#53676b"/><rect x="8" y="8" width="252" height="104" rx="5" fill="none" stroke="#e7d6a9" stroke-width="3"/><text x="134" y="39" font-family="WenQuanYi Zen Hei" font-size="21" fill="#f5e7c4" text-anchor="middle">오늘의 관람 안내</text><path d="M22 51h224" stroke="#a9b9ad" stroke-width="2"/><text x="134" y="79" font-family="WenQuanYi Zen Hei" font-size="18" fill="#fff6dd" text-anchor="middle">옛 역과 기차 이야기</text><text x="134" y="103" font-family="WenQuanYi Zen Hei" font-size="15" fill="#e8d79f" text-anchor="middle">가족 관람 · 무료 입장</text></g>
  </svg>`;
  await R.tex('atlas', drawing(atlas, 512, 512));

  // Exact footprint pad and inset warm plaster walls; twin hipped roof ridges match the source silhouette.
  box(M.conc, 0, 0.05, 0, W, 0.1, D, { uv: 1.5, res: 0.9 });
  const G = ctx(R, W, D, H, row.entrance, { inset: 0.3, front: 0.4 }), B = G.B;
  G.body(M.wall, eave, 0.82, 1.8);
  box(M.sand, 0, 0.19, 0, W - 0.12, 0.18, D - 0.12, { uv: 1, res: 0.8 });
  for (const sx of [-1, 1]) hip(M.roof, M.roofedge, sx * W / 4, eave, 0, W / 2, D, roofRise, { uv: 1.45, rl: D - W / 2 });
  // A pale eave bead defines the two original roof planes.
  for (const sx of [-1, 1]) {
    box(M.trim, sx * W / 4, eave - 0.02, D / 2 - 0.035, W / 2 - 0.04, 0.075, 0.05);
  }

  // Front veranda: four ivory posts and simple capitals echo the original portico.
  const postXs = [-3.62, -1.38, 1.38, 3.62], postZ = 3.11;
  for (const x of postXs) {
    box(M.trim, x, 1.39, postZ, 0.16, 2.48, 0.16);
    box(M.sand, x, 0.19, postZ, 0.29, 0.18, 0.27);
    box(M.trim, x, 2.66, postZ, 0.27, 0.16, 0.27);
    box(M.trim, x, 2.77, postZ, 0.21, 0.07, 0.21);
  }
  // Low rail/fascia across the porch, with the museum name directly above the entrance.
  box(M.trim, 0, 2.77, 3.18, 7.35, 0.12, 0.16);
  box(M.teal, 0, 2.58, 3.445, 3.58, 0.43, 0.075);
  G.px(M.atlas, 'z+', 0, 2.58, 0.55, 3.48, 0.36, [0, 0, 512, 100]);
  // Short, joined vestibule makes the door sit at the catalog entrance, just beyond the original inset wall.
  for (const s of [-1, 1]) box(M.wall, ex + s * 0.73, 1.16, 3.20, 0.12, 2.28, 0.62, { uv: 1.4 });
  box(M.trim, ex, 2.34, 3.20, 1.67, 0.12, 0.62);
  box(M.sand, ex, 0.06, 3.33, 1.52, 0.12, 0.30);
  for (const s of [-1, 1]) box(M.trim, ex + s * 0.59, 1.16, doorZ - 0.035, 0.12, 2.22, 0.09);
  box(M.trim, ex, 2.27, doorZ - 0.035, 1.30, 0.12, 0.09);
  box(M.doorDeep, ex, 1.12, doorZ - 0.035, 1.04, 2.08, 0.055);
  // Tall divided glass pane, kick plate, brass push bar and round pull.
  decal(M.glass, ex, 1.62, doorZ - 0.002, 0.67, 0.87, '+z');
  box(M.trim, ex, 1.62, doorZ + 0.012, 0.035, 0.9, 0.025);
  box(M.trim, ex, 1.62, doorZ + 0.012, 0.68, 0.035, 0.025);
  box(M.teal, ex, 0.70, doorZ + 0.006, 0.76, 0.54, 0.018);
  box(M.brass, ex, 0.98, doorZ + 0.018, 0.78, 0.025, 0.018);
  box(M.brass, ex - 0.39, 0.70, doorZ + 0.018, 0.025, 0.56, 0.018);
  box(M.brass, ex + 0.39, 0.70, doorZ + 0.018, 0.025, 0.56, 0.018);
  box(M.sand, ex, 0.38, doorZ + 0.006, 0.84, 0.22, 0.025);
  box(M.steel, ex, 1.02, doorZ - 0.005, 0.68, 0.035, 0.04);
  cylinder(M.brass, ex + 0.34, 0.95, doorZ - 0.002, 0.035, 0.08, { axis: 'z', seg: 8, res: 1 });
  box(M.cream, ex + 0.86, 2.48, 3.47, 0.03, 0.03, 0.03);
  box(M.butter, ex + 0.86, 2.40, 3.49, 0.11, 0.12, 0.06);
  // Entrance information board, two lamps and the number plaque.
  box(M.trim, ex - 1.02, 1.53, B.zf + 0.065, 0.64, 0.76, 0.10);
  G.px(M.atlas, 'z+', ex - 1.02, 1.53, 0.118, 0.56, 0.68, [398, 112, 110, 148]);
  box(M.trim, ex + 1.13, 1.73, B.zf + 0.058, 0.12, 0.44, 0.10);
  G.px(M.atlas, 'z+', ex + 1.13, 1.73, 0.112, 0.08, 0.34, [376, 284, 124, 78]);
  for (const x of [-1.95, 1.95]) {
    box(M.dark, x, 2.45, B.zf + 0.075, 0.16, 0.06, 0.12);
    box(M.glow, x, 2.37, B.zf + 0.105, 0.13, 0.10, 0.12);
  }

  // Front exhibit windows, framed glass with display dioramas, deep sills and shutters.
  for (const [i, x] of [[0, -2.52], [1, 2.52]]) {
    G.win('z+', x, 1.48, 1.42, 1.10, { shutters: 'sky' });
    G.px(M.atlas, 'z+', x, 1.48, 0.062, 1.32, 1.00, i === 0 ? [0, 112, 138, 148] : [144, 112, 138, 148]);
    box(M.wood, x, 0.48, B.zf + 0.075, 1.52, 0.20, 0.12);
    box(M.trim, x, 0.60, B.zf + 0.09, 1.43, 0.035, 0.12);
  }
  // Hanging museum banners on the outer bays.
  for (const [s, rect] of [[-1, [0, 272, 110, 220]], [1, [116, 272, 110, 220]]]) {
    const x = s * 3.30;
    box(M.steel, x, 2.80, B.zf + 0.10, 0.52, 0.04, 0.08);
    box(s < 0 ? M.sage : M.butter, x, 2.22, B.zf + 0.14, 0.45, 1.06, 0.035);
    G.px(M.atlas, 'z+', x, 2.22, 0.164, 0.41, 0.98, rect);
  }
  // A low visitor bench and carefully tucked planters beneath the porch.
  for (const x of [2.75, 3.08]) box(M.wood, x, 0.47, 2.73, 0.06, 0.56, 0.06);
  box(M.wood, 2.915, 0.76, 2.75, 1.18, 0.075, 0.38);
  box(M.wood, 2.915, 1.02, 2.93, 1.18, 0.48, 0.065);
  for (const x of [-3.92, 3.92]) {
    cylinder(M.clay, x, 0.16, 3.06, 0.16, 0.28, { seg: 9, bevel: 0.025, res: 0.2 });
    cylinder(M.sage, x, 0.43, 3.06, 0.19, 0.30, { seg: 8, bevel: 0.08, res: 0.2 });
    for (const dx of [-0.08, 0.06]) box(M.leaf, x + dx, 0.56, 3.06, 0.11, 0.12, 0.11);
  }
  // Small standing timetable board at the left end of the veranda.
  box(M.wood, -3.25, 0.37, 2.77, 0.43, 0.62, 0.055);
  G.px(M.atlas, 'z+', -3.25, 0.40, 0.21, 0.36, 0.50, [232, 372, 268, 120]);

  // Side windows, AC condenser and downpipes; back keeps the source's two-window rhythm.
  for (const f of ['x+', 'x-']) {
    G.win(f, -0.3, 1.54, 1.22, 1.0, { flower: f === 'x-' });
    G.pipe(f, D / 2 - 0.26, 0.10, eave - 0.05);
  }
  G.ac('x-', -1.95, 1.72);
  for (const x of [-1.75, 1.75]) G.win('z-', x, 1.50, 1.35, 1.08, { grille: true });
  G.pipe('z-', -3.75, 0.10, eave - 0.04);
  G.pipe('z-', 3.75, 0.10, eave - 0.04);
  // Two capped roof ventilators settle into the rear slopes of the twin roof sections.
  for (const x of [-W / 4, W / 4]) {
    const z = -1.95;
    cylinder(M.steel, x, 3.82, z, 0.09, 0.44, { seg: 9, res: 0.12 });
    cylinder(M.dark, x, 4.045, z, 0.145, 0.05, { seg: 9, res: 0.1 });
    box(M.steel, x, 4.07, z, 0.25, 0.02, 0.07);
  }
  // Subtle railway-wheel emblems on the gable ends of the two hip roofs.
  for (const x of [-W / 4, W / 4]) {
    cylinder(M.brass, x, 3.24, B.zb + 0.04, 0.13, 0.035, { axis: 'z', seg: 10, res: 0.05 });
    cylinder(M.roofedge, x, 3.24, B.zb + 0.065, 0.055, 0.04, { axis: 'z', seg: 8, res: 0.05 });
  }

  return R.out();
}
