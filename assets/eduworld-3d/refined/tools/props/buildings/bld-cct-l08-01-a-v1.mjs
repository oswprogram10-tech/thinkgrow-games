// A neighbourhood broadcast studio: retain the original single-storey hall,
// low transverse gable, projecting entrance pavilion, sage awning and aerial.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import { PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture, glassTexture, drawing } from '../../style.mjs';

const rgba = (c, k = 1) => [...c.map(v => v * k / 255), 1];
const css = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const soft = { seg: 1, res: 20 };
const tube = { seg: 8, res: 20 };
const C = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, css(v)]));
const svg = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><g font-family="WenQuanYi Zen Hei, sans-serif">${body}</g></svg>`;

// One large sign sheet also supplies the little door, address and bin plates.
function signs() {
  return svg(512, 256, `
    <rect width="512" height="256" fill="${C.cream}"/>
    <rect x="0" y="0" width="512" height="128" rx="8" fill="${css(P.teal, .72)}"/>
    <rect x="6" y="6" width="500" height="116" rx="6" fill="none" stroke="${C.sage}" stroke-width="3"/>
    <rect x="24" y="35" width="67" height="48" rx="8" fill="${C.ivory}"/>
    <path d="M34 35v-9h22l7 9M91 48l20-10v41L91 69" fill="${C.ivory}"/>
    <circle cx="59" cy="59" r="16" fill="${C.teal}"/>
    <circle cx="59" cy="59" r="9" fill="${C.navy}"/>
    <path d="M119 41q15 18 0 36M129 32q22 27 0 54" fill="none" stroke="${C.butter}" stroke-width="4" stroke-linecap="round"/>
    <text x="322" y="77" font-size="49" font-weight="bold" fill="${C.ivory}" text-anchor="middle">방송스튜디오</text>
    <text x="322" y="106" font-size="18" fill="${C.cream}" text-anchor="middle">우리 동네 이야기를 담아요</text>
    <rect x="0" y="128" width="224" height="64" fill="${C.cream}"/>
    <text x="112" y="169" font-size="35" fill="${C.navy}" text-anchor="middle">동네방송</text>
    <rect x="224" y="128" width="144" height="64" fill="${C.blush}"/>
    <circle cx="240" cy="159" r="5" fill="${C.clay}"/>
    <text x="302" y="170" font-size="31" fill="${C.charcoal}" text-anchor="middle">녹음중</text>
    <rect x="368" y="128" width="144" height="64" fill="${C.navy}"/>
    <text x="440" y="174" font-size="43" fill="${C.ivory}" text-anchor="middle">12-3</text>
    <rect x="4" y="196" width="152" height="56" rx="3" fill="${C.ivory}" stroke="${C.teal}" stroke-width="3"/>
    <text x="80" y="219" font-size="21" fill="${C.navy}" text-anchor="middle">방송 안내</text>
    <text x="80" y="240" font-size="13" fill="${C.charcoal}" text-anchor="middle">오늘의 동네 이야기</text>
    <rect x="160" y="192" width="128" height="64" fill="${C.ivory}"/>
    <text x="224" y="222" font-size="23" fill="${C.navy}" text-anchor="middle">출입구</text>
    <text x="224" y="244" font-size="13" fill="${C.charcoal}" text-anchor="middle">09:00~18:00</text>
    <rect x="288" y="192" width="112" height="64" fill="${C.mint}"/>
    <text x="344" y="222" font-size="21" fill="${C.charcoal}" text-anchor="middle">분리수거</text>
    <path d="M325 237h36m-7-6l7 6-7 6" fill="none" stroke="${C.teal}" stroke-width="3"/>
    <rect x="400" y="192" width="112" height="64" fill="${C.sky}"/>
    <text x="456" y="230" font-size="22" fill="${C.navy}" text-anchor="middle">미디어실</text>
  `);
}

// Opaque illustrations of recording/editing rooms, with reflected highlights
// and curtains painted into the image; the game's glass never needs alpha.
function rooms() {
  const pane = (x, y, kind) => {
    let body = `<rect width="128" height="128" fill="${css(P.navy, .8)}"/>
      <rect x="7" y="8" width="114" height="87" fill="${C.sky}"/>
      <path d="M7 95h114v33H7" fill="${C.sand}"/>
      <path d="M10 97l54-12 54 12" fill="none" stroke="${C.warmGrey}" stroke-width="2"/>`;
    if (kind === 0) body += `
      <rect x="13" y="14" width="28" height="45" rx="2" fill="${C.peach}"/>
      <path d="M18 19v34m7-34v34m7-34v34" stroke="${C.clay}" stroke-width="3"/>
      <rect x="88" y="15" width="24" height="43" fill="${C.navy}"/>
      <path d="M19 81h90v11H19zM27 92v23m72-23v23" fill="${C.sand}" stroke="${C.charcoal}" stroke-width="3"/>
      <rect x="65" y="54" width="33" height="25" rx="2" fill="${C.charcoal}"/>
      <path d="M70 68l4-5 4 11 5-16 5 13 5-6" fill="none" stroke="${C.mint}" stroke-width="2"/>
      <path d="M36 80V59l20-13" fill="none" stroke="${C.charcoal}" stroke-width="3"/>
      <rect x="51" y="41" width="9" height="19" rx="4" fill="${C.steel}"/>
      <circle cx="48" cy="57" r="9" fill="none" stroke="${C.charcoal}" stroke-width="2"/>
      <rect x="46" y="97" width="28" height="7" rx="3" fill="${C.teal}"/>
      <path d="M59 103v15" stroke="${C.charcoal}" stroke-width="3"/>`;
    if (kind === 1) body += `
      <rect x="13" y="13" width="80" height="71" rx="4" fill="${C.sage}"/>
      <path d="M10 17h89" stroke="${C.ivory}" stroke-width="6"/>
      <rect x="26" y="58" width="48" height="9" fill="${C.cream}"/>
      <path d="M34 67v27m32-27v27" stroke="${C.sand}" stroke-width="4"/>
      <path d="M91 60v40m0-14l-18 28m18-28l19 28" fill="none" stroke="${C.charcoal}" stroke-width="3"/>
      <rect x="78" y="45" width="24" height="18" rx="3" fill="${C.navy}"/>
      <path d="M78 49l-10 4v9l10-5" fill="${C.charcoal}"/>
      <rect x="90" y="40" width="10" height="6" fill="${C.blush}"/>
      <path d="M109 22v43m0-35l-11 9" stroke="${C.charcoal}" stroke-width="3"/>
      <rect x="98" y="21" width="18" height="12" fill="${C.butter}"/>`;
    if (kind === 2) body += `
      <rect x="13" y="15" width="102" height="22" fill="${C.cream}"/>
      <path d="M20 27h20m7 0h14m7 0h33" stroke="${C.teal}" stroke-width="4"/>
      <path d="M16 85h96v9H16zM22 94v22m83-22v22" fill="${C.sand}" stroke="${C.charcoal}" stroke-width="3"/>
      <rect x="21" y="47" width="39" height="30" rx="2" fill="${C.charcoal}"/>
      <rect x="66" y="47" width="38" height="30" rx="2" fill="${C.charcoal}"/>
      <path d="M25 62l6 3 6-10 5 17 5-14 8 6" fill="none" stroke="${C.mint}" stroke-width="2"/>
      <path d="M71 54h27m-27 7h17m-17 8h23" stroke="${C.sky}" stroke-width="3"/>
      <path d="M40 77v7m45-7v7" stroke="${C.steel}" stroke-width="3"/>
      <rect x="51" y="98" width="27" height="8" rx="4" fill="${C.peach}"/>
      <path d="M64 106v13" stroke="${C.charcoal}" stroke-width="3"/>`;
    if (kind === 3) body += `
      <rect x="17" y="18" width="42" height="70" fill="${C.sand}"/>
      <path d="M18 41h40m-40 23h40" stroke="${C.ivory}" stroke-width="4"/>
      <path d="M24 23v15m9-15v15m10-15v15m6 8v15m-10-15v15m-9-15v15" stroke="${C.navy}" stroke-width="6"/>
      <path d="M72 82h36v10H72zM78 92v22m24-22v22" fill="${C.cream}" stroke="${C.sand}" stroke-width="3"/>
      <rect x="77" y="51" width="24" height="27" fill="${C.blush}"/>
      <circle cx="89" cy="63" r="8" fill="${C.ivory}"/>
      <path d="M65 26h44m-35 9h28" stroke="${C.teal}" stroke-width="4"/>`;
    return `<g transform="translate(${x} ${y})">${body}
      <path d="M6 7h10v110H6m105-110h11v110h-11" fill="${C.ivory}" opacity=".72"/>
      <path d="M18 8h21l-23 54V32M88 9h12L25 107H13z" fill="${C.white}" opacity=".19"/>
      <path d="M8 9h112" stroke="${C.sky}" stroke-width="5"/>
    </g>`;
  };
  return svg(256, 256, pane(0, 0, 0) + pane(128, 0, 1) + pane(0, 128, 2) + pane(128, 128, 3));
}

function patch(mat, x, y, z, w, h, face, rect, atlasW = 512, atlasH = 256) {
  const p = decal(mat, x, y, z, w, h, face);
  const [u, v, rw, rh] = rect;
  const a = (u + .5) / atlasW, b = (u + rw - .5) / atlasW;
  const c = (v + .5) / atlasH, d = (v + rh - .5) / atlasH;
  p.uvs = [a, d, b, d, b, c, a, c];
  return p;
}

export default async function make(row) {
  const { w: W, d: D, h: H, entrance } = row;
  const ex = entrance.x, ez = entrance.z;
  const textures = [
    await plasterTexture(P.cream, { size: 256, seed: 108 }),
    await brickTexture(P.sand, { size: 128, rows: 8, mortar: P.cream, seed: 108 }),
    await roofTexture(P.navy, { size: 256, rows: 7, seed: 108 }),
    await glassTexture({ size: 128, tint: P.sky, curtain: P.ivory }),
    await drawing(signs(), 512, 256),
    await drawing(rooms(), 256, 256),
  ];
  const materials = [], M = {};
  const tex = (name, texture) => M[name] = materials.push({ name, texture }) - 1;
  const col = (name, c, k = 1) => M[name] = materials.push({ name, color: rgba(c, k) }) - 1;
  tex('Warm lime render', 0); tex('Sand brick foundation', 1); tex('Blue slate roof', 2);
  tex('Opaque reflected glass', 3); tex('Korean studio signs', 4); tex('Rooms behind glass', 5);
  col('Ivory trim', P.ivory); col('Sage awning', P.sage); col('Deep teal joinery', P.teal, .78);
  col('Metalwork', P.steel); col('Slate edge', P.navy, .85); col('Warm stone', P.warmGrey);
  col('Brass handles', P.brass); col('Oak bench', WOODS.oak.base); col('Clay pots', P.clay);
  col('Leaf sage', P.sage, .78); col('Leaf mint', P.mint, .8); col('Dark grille', P.charcoal);
  col('Door lamp', P.butter); col('Notice blush', P.blush); col('Bin mint', P.mint);
  const wall = M['Warm lime render'], brick = M['Sand brick foundation'], roof = M['Blue slate roof'];
  const trim = M['Ivory trim'], sage = M['Sage awning'], teal = M['Deep teal joinery'];
  const steel = M.Metalwork, edge = M['Slate edge'], stone = M['Warm stone'], dark = M['Dark grille'];
  const glass = M['Opaque reflected glass'], sign = M['Korean studio signs'], room = M['Rooms behind glass'];

  // Main hall has the original depth and roof line, rather than filling in the
  // entrance forecourt. The global bounds are supplied by real eaves and steps.
  box(stone, 0, .09, -.615, W - .24, .18, 7.1, { uv: 2, res: 1.4 });
  roundedBox(wall, 0, 1.855, -.615, W - .32, 3.35, 6.88, .055, { seg: 1, res: 1.4, uv: 2.1 });
  box(brick, 0, .36, -.615, W - .29, .36, 6.91, { uv: 2, res: 1.4 });
  box(trim, 0, .56, -.615, W - .26, .065, 6.95);
  prism(roof, roof, 0, 3.5, -.625, W - .12, 7.1, .73, { ridge: 'x', slab: .085, uv: 2.6, res: 1.1 });
  roundedBox(edge, 0, 4.267, -.625, W - .1, .09, .15, .03, soft);
  for (const z of [-D / 2 + .055, 2.98]) {
    roundedBox(edge, 0, 3.49, z, W, .12, .11, .025, soft);
    box(trim, 0, 3.405, z + (z < 0 ? .03 : -.03), W - .14, .065, .085);
  }
  // The two sloping verge strips finish the gable ends without altering massing.
  const slope = Math.atan2(.73, 3.55) * 180 / Math.PI;
  for (const x of [-W / 2 + .05, W / 2 - .05]) for (const s of [-1, 1]) {
    const p = box(edge, x, 3.865, -.625 + s * 1.775, .1, .11, Math.hypot(3.55, .73));
    transform(p, { rotX: s * slope, about: [x, 3.865, -.625 + s * 1.775] });
  }

  // Projecting, flat-roofed front pavilion with the original low parapet.
  box(stone, ex, .09, 3.17, 4.15, .18, 1.32);
  roundedBox(wall, ex, 1.36, 3.17, 4.02, 2.36, 1.14, .045, { seg: 1, res: 1.2, uv: 1.8 });
  box(brick, ex, .36, 3.18, 4.045, .36, 1.16, { uv: 2 });
  box(trim, ex, .565, 3.18, 4.09, .06, 1.19);
  box(edge, ex, 2.57, 3.16, 4.22, .12, 1.34);
  for (const x of [ex - 2.06, ex + 2.06]) {
    box(wall, x, 2.735, 3.16, .12, .28, 1.36);
    roundedBox(trim, x, 2.89, 3.16, .16, .06, 1.4, .018, soft);
  }
  box(wall, ex, 2.735, 2.54, 4.12, .28, .12);
  box(trim, ex, 2.89, 2.54, 4.22, .06, .16);
  box(wall, ex, 2.735, 3.78, 4.12, .28, .12);
  box(trim, ex, 2.89, 3.78, 4.22, .06, .16);

  // Door exactly on the supplied entrance, with a believable 2.09 m leaf.
  box(edge, ex, 1.285, ez - .065, 1.16, 2.21, .105);
  roundedBox(teal, ex, 1.225, ez, .98, 2.09, .07, .025, soft);
  decal(glass, ex, 1.545, ez + .037, .78, 1.16, '+z');
  patch(sign, ex, 1.89, ez + .039, .43, .215, '+z', [160, 192, 128, 64]);
  for (const x of [ex - .27, ex, ex + .27]) box(M['Brass handles'], x, .465, ez + .041, .022, .42, .018);
  box(steel, ex, .265, ez + .04, .91, .1, .025);
  for (const x of [ex - .3, ex + .3]) box(M['Brass handles'], x, 1.08, ez + .085, .035, .055, .095);
  roundedBox(M['Brass handles'], ex, 1.08, ez + .135, .65, .035, .035, .012, soft);
  box(stone, ex, .045, D / 2 - .19, 1.4, .09, .38);
  box(trim, ex, .09, ez + .1, 1.25, .18, .32);
  for (const z of [ez + .252, D / 2 - .018]) box(edge, ex, z > 4.2 ? .094 : .184, z, 1.17, .009, .025);

  function window(x, y, z, w, h, facing, picture) {
    const right = facing === '+x' ? [0, 0, -1] : facing === '-x' ? [0, 0, 1] : [1, 0, 0];
    const out = facing === '+x' ? [1, 0, 0] : facing === '-x' ? [-1, 0, 0] : [0, 0, 1];
    const at = (u, v, t) => [x + right[0] * u + out[0] * t, y + v, z + right[2] * u + out[2] * t];
    const rect = (m, u, v, t, a, b, depth) => {
      const p = at(u, v, t);
      box(m, ...p, facing.endsWith('x') ? depth : a, b, facing.endsWith('x') ? a : depth);
    };
    rect(edge, 0, 0, 0, w + .13, h + .13, .055);
    decal(glass, ...at(0, 0, .033), w, h, facing);
    if (picture !== undefined) patch(room, ...at(0, -.035, .035), w * .96, h * .91, facing,
      [(picture % 2) * 128, Math.floor(picture / 2) * 128, 128, 128], 256, 256);
    for (const u of [-w / 2 - .02, w / 2 + .02]) rect(trim, u, 0, .048, .065, h + .13, .075);
    for (const v of [-h / 2 - .02, h / 2 + .02]) rect(trim, 0, v, .048, w + .1, .065, .075);
    rect(trim, 0, 0, .08, .038, h, .04);
    rect(trim, 0, -h * .1, .08, w, .035, .04);
    rect(stone, 0, -h / 2 - .09, .065, w + .24, .095, .22);
    rect(sage, 0, h / 2 + .1, .025, w + .17, .065, .11);
  }
  window(ex - 1.24, 1.36, 3.768, .98, 1.37, '+z', 0);
  window(ex + 1.24, 1.36, 3.768, .98, 1.37, '+z', 1);
  for (const [i, z] of [-2.68, -.615, 1.45].entries()) window(W / 2 - .175, 2.4, z, 1.2, .72, '+x', i === 1 ? 2 : undefined);
  for (const z of [-2.25, .7]) window(-W / 2 + .175, 2.42, z, 1.1, .69, '-x', z < 0 ? 2 : 3);
  roundedBox(teal, W / 2 - .095, 3.14, 1.45, .14, .38, 1.48, .025, soft);
  patch(sign, W / 2 - .023, 3.14, 1.45, 1.36, .3, '+x', [0, 128, 224, 64]);

  // Sage/ivory striped canopy, its brackets visibly connected to the pavilion.
  const aw = 4.12, ad = .7, acz = D / 2 - ad / 2;
  box(sage, ex, 2.45, acz, aw, .105, ad);
  for (let i = 0; i < 10; i++) if (i % 2 === 0) box(trim, ex - aw / 2 + (i + .5) * aw / 10, 2.507, acz, aw / 10, .012, ad - .035);
  roundedBox(sage, ex, 2.415, D / 2 - .035, aw + .02, .17, .07, .025, soft);
  for (const x of [ex - 1.91, ex + 1.91]) {
    box(teal, x, 2.25, 3.81, .045, .32, .045);
    const brace = box(teal, x, 2.29, 3.995, .04, .04, .46);
    transform(brace, { rotX: -28, about: [x, 2.29, 3.995] });
  }
  roundedBox(teal, ex, 3.14, 3.785, 3.92, .78, .14, .045, soft);
  patch(sign, ex, 3.14, 3.858, 3.77, .69, '+z', [0, 0, 512, 128]);
  for (const x of [ex - 1.38, ex + 1.38]) box(steel, x, 2.93, 3.735, .055, .48, .06);
  patch(sign, ex, 2.30, ez + .048, .68, .24, '+z', [224, 128, 144, 64]);
  box(edge, ex + .67, 2.15, 3.8, .18, .24, .1);
  roundedBox(M['Door lamp'], ex + .67, 2.15, 3.87, .125, .165, .075, .035, soft);
  box(edge, -2.65, 1.88, 2.8575, .62, .31, .07);
  patch(sign, -2.65, 1.88, 2.894, .56, .255, '+z', [368, 128, 144, 64]);
  box(teal, -3.38, 1.57, 2.855, .67, .64, .065);
  patch(sign, -3.38, 1.57, 2.889, .6, .54, '+z', [0, 192, 160, 64]);

  // An oak waiting bench fits in the original entrance's left forecourt.
  for (const x of [-3.67, -2.63]) {
    for (const z of [3.1, 3.43]) box(edge, x, .225, z, .075, .45, .075);
    box(edge, x, .43, 3.27, .09, .07, .5);
    box(edge, x, .64, 3.04, .06, .46, .055);
  }
  for (let i = 0; i < 4; i++) box(M['Oak bench'], -3.15, .4825, 3.09 + i * .12, 1.37, .065, .095);
  for (const y of [.7, .86]) roundedBox(M['Oak bench'], -3.15, y, 3.055, 1.37, .115, .045, .014, soft);

  // A wall-mounted AC with a fan, louvres, support brackets and insulated line.
  for (const x of [2.61, 3.25]) {
    box(steel, x, .7275, 3.1, .065, .065, .62);
    box(steel, x, .82, 2.91, .065, .3, .065);
  }
  roundedBox(trim, 2.94, 1.04, 3.12, 1.03, .56, .47, .045, soft);
  cylinder(dark, 2.76, 1.04, 3.365, .207, .024, { ...tube, axis: 'z', seg: 12 });
  cylinder(steel, 2.76, 1.04, 3.381, .065, .028, { ...tube, axis: 'z' });
  for (let i = -2; i <= 2; i++) box(steel, 2.76 + i * .063, 1.04, 3.389, .012, .35, .015);
  for (let i = 0; i < 5; i++) box(edge, 3.22, .87 + i * .082, 3.365, .26, .025, .024);
  box(trim, 3.61, 1.72, 2.85, .07, 1.31, .06);
  box(trim, 3.5, 1.1, 2.87, .28, .065, .1);
  box(steel, 3.61, 2.36, 2.85, .15, .12, .08);
  for (const [x, m] of [[3.25, M['Bin mint']], [3.79, sage]]) {
    roundedBox(m, x, .32, 3.91, .43, .61, .44, .035, soft);
    roundedBox(edge, x, .645, 3.91, .47, .07, .48, .025, soft);
    box(dark, x, .69, 3.88, .12, .035, .065);
    patch(sign, x, .39, 4.136, .32, .19, '+z', [288, 192, 112, 64]);
    for (const dx of [-.14, .14]) cylinder(dark, x + dx, .05, 3.77, .05, .04, { ...tube, axis: 'x' });
  }

  function plant(x, z, radius, height, seed) {
    cylinder(M['Clay pots'], x, height * .22, z, radius, height * .44, tube);
    cylinder(M['Clay pots'], x, height * .43, z, radius * 1.1, .055, tube);
    cylinder(dark, x, height * .452, z, radius * .88, .02, tube);
    box(M['Oak bench'], x, height * .62, z, .035, height * .4, .035);
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + seed, r = radius * (i === 4 ? .08 : .43);
      const args = [i % 2 ? M['Leaf mint'] : M['Leaf sage'], x + Math.cos(a) * r,
        height * (.62 + i * .06), z - Math.sin(a) * r, radius * 1.25, height * .23, radius * .58];
      const p = i % 2 ? box(...args) : roundedBox(...args, .035, soft);
      transform(p, { rotY: a * 180 / Math.PI, rotZ: (i % 2 ? 1 : -1) * 23,
        about: [x + Math.cos(a) * r, height * (.62 + i * .06), z - Math.sin(a) * r] });
    }
  }
  plant(ex - 1.77, 3.94, .16, .73, .2);
  plant(ex + 1.77, 3.94, .16, .64, 1.4);
  plant(-3.98, 3.76, .20, .91, .7);

  // Original roof aerial, now with an anchored boot, crossbars and bracing.
  box(edge, -2.7, 4.025, -1.99, .36, .12, .34);
  cylinder(steel, -2.7, (H + 4.03) / 2, -1.99, .032, H - 4.03, tube);
  for (const [i, y] of [5.0, 5.3, 5.6].entries()) {
    cylinder(edge, -2.7, y, -1.99, .022, .68 + i * .11, { ...tube, axis: 'x' });
    box(steel, -2.7, y, -1.99, .1, .065, .085);
  }
  for (const s of [-1, 1]) {
    const p = box(steel, -2.7 + s * .2, 4.26, -1.99, .025, .66, .025);
    transform(p, { rotZ: s * 38, about: [-2.7 + s * .2, 4.26, -1.99] });
    box(edge, -2.7 + s * .4, 4.005, -1.99, .12, .05, .2);
  }
  // Hooded exhaust and a short round roof vent, both seated into the slope.
  box(edge, 2.62, 3.92, -2.5, .57, .14, .67);
  box(steel, 2.62, 4.18, -2.5, .36, .5, .4);
  for (let i = 0; i < 3; i++) box(edge, 2.62, 4.11 + i * .1, -2.284, .31, .045, .04);
  roundedBox(edge, 2.62, 4.465, -2.5, .6, .1, .62, .025, soft);
  cylinder(steel, 1.08, 4.28, -.7, .13, .37, tube);
  cylinder(edge, 1.08, 4.48, -.7, .22, .075, tube);

  // Gutter drops, pipe clips, and a small rear service panel/louvred intake.
  for (const [x, z] of [[W / 2 - .16, 2.825], [-W / 2 + .16, -4.08]]) {
    cylinder(edge, x, 1.84, z, .043, 3.26, tube);
    for (const y of [.52, 1.7, 3.02]) box(steel, x, y, z, .12, .055, .11);
    cylinder(edge, x, .22, z + (z > 0 ? .08 : -.03), .043, .16, { ...tube, axis: 'z' });
    box(stone, x, .1, z, .21, .2, .19);
  }
  for (const x of [-2.23, 1.5]) {
    box(trim, x, 2.28, -4.09, 1.19, .73, .075);
    box(dark, x, 2.28, -4.135, 1.04, .59, .03);
    for (let i = 0; i < 6; i++) box(edge, x, 2.04 + i * .095, -4.16, 1.08, .046, .038);
  }
  box(steel, 3.25, 1.33, -4.115, .47, .65, .12);
  box(edge, 3.25, 1.33, -4.183, .37, .51, .025);
  box(steel, 3.25, 2.17, -4.1, .055, 1.02, .055);
  patch(sign, 3.25, 1.33, -4.201, .33, .22, '-z', [400, 192, 112, 64]);
  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .42 } };
}
