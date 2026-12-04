import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, tileTexture, woodTexture } from '../../style.mjs';
import { retainOriginal } from './_bundle-bld020-source.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const I = { wall: 0, ivory: 1, roof: 2, accent: 3, floor: 4, glass: 5, brass: 6, dark: 7, peach: 8, mint: 9, sign: 10, panel: 11, tile: 12, wood: 13, lamp: 14, leaf: 15 };
const LOOKS = {
  'fac-mf-487-v1': { n: 487, title: '폐형광등 수은회수동', accent: P.teal, trim: P.butter, tag: '수은 회수 · 밀폐 공정' },
  'fac-mf-488-v1': { n: 488, title: '지하공동 압축공기 실증동', accent: P.navy, trim: P.sky, tag: '압축공기 · 압력 실증' },
  'fac-mf-489-v1': { n: 489, title: '용융염 열교환 시험동', accent: P.clay, trim: P.peach, tag: '축열 · 열교환 시험' },
  'fac-mf-490-v1': { n: 490, title: 'CO2 지중저장 주입정', accent: P.navy, trim: P.lilac, tag: '이산화탄소 · 주입 관측' },
};

// Identical atlases and floor/wood recipes are shared by all four outputs.
async function textures() {
  const names = Object.values(LOOKS).map((l, i) => `<g transform="translate(0 ${64 * i})"><rect width="512" height="64" fill="#5c708c"/><rect x="8" y="7" width="496" height="50" rx="4" fill="none" stroke="#f0dea0" stroke-width="2"/><text x="256" y="40" text-anchor="middle" fill="#f8f4e8" font-size="32" font-family="WenQuanYi Zen Hei">${l.title}</text><path d="M22 50H490" stroke="#b2decd" stroke-width="2"/></g>`).join('');
  const controls = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="#f8f4e8"/>
    <g><rect x="3" y="3" width="122" height="122" rx="5" fill="#56585c"/><rect x="10" y="10" width="108" height="75" fill="#5c708c"/><path d="M15 55H30L39 28L50 66L62 42L72 45L80 24L90 58L101 36L113 40" fill="none" stroke="#b2decd" stroke-width="3"/><text x="16" y="77" fill="#f0dea0" font-family="sans-serif" font-size="14">24.6  OK</text><circle cx="22" cy="104" r="6" fill="#b2decd"/><circle cx="44" cy="104" r="6" fill="#f0dea0"/><rect x="69" y="97" width="42" height="10" fill="#bec2c6"/></g>
    <g transform="translate(128)"><rect x="3" y="3" width="122" height="122" rx="4" fill="#f0dea0"/><path d="M64 13L86 50H42Z" fill="#5c708c"/><text x="64" y="43" fill="#f8f4e8" text-anchor="middle" font-size="25">!</text><text x="64" y="76" fill="#56585c" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22">안전 수칙</text><text x="64" y="100" fill="#56585c" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13">보호구 착용 · 점검</text></g>
    <g transform="translate(0 128)"><rect x="3" y="3" width="122" height="122" rx="4" fill="#f8f4e8" stroke="#78b2b0" stroke-width="4"/><text x="64" y="35" fill="#5c708c" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22">연구 시설</text><path d="M20 48H108M20 78H108M20 107H108" stroke="#b2decd" stroke-width="3"/><text x="64" y="70" fill="#56585c" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17">출입 안내</text><text x="64" y="99" fill="#5c708c" text-anchor="middle" font-family="sans-serif" font-size="16">09:00–18:00</text></g>
    <g transform="translate(128 128)"><rect x="3" y="3" width="122" height="122" fill="#f8f4e8" stroke="#5c708c" stroke-width="4"/><circle cx="64" cy="64" r="46" fill="#f8f4e8" stroke="#5c708c" stroke-width="5"/><path d="M29 61A36 36 0 0 1 99 61" fill="none" stroke="#b2decd" stroke-width="8"/><path d="M64 64L88 35" stroke="#ce9678" stroke-width="5"/><circle cx="64" cy="64" r="5" fill="#5c708c"/><text x="64" y="91" text-anchor="middle" font-size="12" fill="#56585c">MPa / °C</text></g>
  </svg>`;
  return [await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${names}</svg>`, 512, 256), await drawing(controls, 256, 256), await tileTexture(P.cream, { size: 128, count: 4, grout: P.sand }), await woodTexture('pine', { size: 128, marks: false })];
}

function picture(kind, x, y, z, w, h, facing = '+z') {
  const p = decal(I.panel, x, y, z, w, h, facing);
  const u = (kind % 2) / 2, v = Math.floor(kind / 2) / 2;
  for (let i = 0; i < p.uvs.length; i += 2) { p.uvs[i] = u + p.uvs[i] / 2; p.uvs[i + 1] = v + p.uvs[i + 1] / 2; }
  return p;
}
const pipe = (m, x, y, z, r, len, axis = 'y') => cylinder(m, x, y, z, r, len, { axis, seg: 8, res: 8 });
const soft = (m, x, y, z, w, h, d) => roundedBox(m, x, y, z, w, h, d, Math.min(.025, w / 5, h / 5, d / 5), { seg: 1, res: 10 });

function plant(x, z, y = .12) {
  cylinder(I.peach, x, y + .13, z, .14, .26, { seg: 8, res: 2 });
  cylinder(I.floor, x, y + .265, z, .151, .035, { seg: 8, res: 2 });
  pipe(I.leaf, x, y + .47, z, .018, .42);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2;
    transform(box(i % 2 ? I.mint : I.leaf, x, y + .42 + (i % 2) * .12, z, .22, .045, .11), { rotZ: i % 2 ? -28 : 28, rotY: i * 90, about: [x, y + .42 + (i % 2) * .12, z], move: [Math.cos(a) * .065, 0, Math.sin(a) * .065] });
  }
}

function gauge(x, y, z, size = .24) {
  pipe(I.brass, x, y, z - .025, size * .56, .075, 'z');
  picture(3, x, y, z + .016, size, size);
}

function controlBox(x, y, z, w = .42, h = .49) {
  soft(I.ivory, x, y, z, w, h, .12);
  picture(0, x, y + .015, z + .064, w * .84, h * .8);
}

function common(row, look) {
  const n = look.n, tall = n === 488, large = n === 489;
  const ox = n === 488 ? .21425 : n === 490 ? .13175 : 0;
  const W = large ? 7 : 6, D = large ? 5.5 : 4.6, back = large ? -2.895 : -2.445;
  const front = back + D, roofY = large ? 3.12 : tall ? 4.12 : 3.02;
  const left = ox - W / 2, right = ox + W / 2, ex = row.entrance.x;

  // A floor finish, never a front facade. Keep the entry apron and the entire
  // equipment opening unobstructed, as in the original cutaway.
  const f = decal(I.tile, ox, .1225, back + D / 2, W - .37, D - .19, 'up');
  for (let i = 0; i < f.uvs.length; i += 2) { f.uvs[i] *= (W - .37) / 1.4; f.uvs[i + 1] *= (D - .19) / 1.4; }
  // Interior lower wall paint and thin coping keep the existing wall thickness.
  box(I.mint, ox, .37, back + .184, W - .36, .49, .012);
  for (const x of [left + .09, right - .09]) box(I.ivory, x, roofY + .012, front - D / 2, .18, .024, D);

  // Name board sits on the partial roof's existing front fascia.
  const signZ = large ? -.255 : -.237, signW = Math.min(W - 1.3, 4.4), sy = roofY + .07;
  soft(I.ivory, ox, sy, signZ + .05, signW + .12, .53, .105);
  const title = decal(I.sign, ox, sy, signZ + .106, signW, .43, '+z');
  const strip = (n - 487) / 4;
  for (let i = 1; i < title.uvs.length; i += 2) title.uvs[i] = strip + title.uvs[i] / 4;
  // Door and canopy stay at the source location. The catalog's entrance is the
  // navigation approach (7.5 cm outside the size box), on this same x axis.
  const dz = front + .15;
  box(I.ivory, ex, .84, dz + .002, .82, 1.49, .045);
  box(I.accent, ex, .85, dz + .029, .72, 1.36, .022);
  box(I.glass, ex, 1.12, dz + .044, .53, .48, .012);
  for (const sx of [-1, 1]) box(I.ivory, ex + sx * .295, 1.12, dz + .058, .035, .55, .026);
  for (const y of [.863, 1.377]) box(I.ivory, ex, y, dz + .058, .62, .035, .026);
  box(I.brass, ex + .24, .71, dz + .081, .028, .24, .034);
  box(I.brass, ex + .212, .71, dz + .093, .085, .032, .028);
  // Small entry tread over the existing shallow apron, fully within its bounds.
  box(I.ivory, ex, .064, front + .248, 1.12, .038, .44);
  box(I.floor, ex, .047, front + .432, 1.2, .004, .12);
  // Door light and wall notice are fixed to the original door surround.
  box(I.accent, ex + .405, 1.435, front + .112, .16, .19, .08);
  soft(I.lamp, ex + .405, 1.435, front + .162, .12, .13, .025);
  picture(2, ex - .005, .43, dz + .047, .29, .31);
  // Plate on the canopy's vertical fascia; the row's laboratory number is
  // shown with seven-segment geometry so it stays readable without extra maps.
  numberPlate(String(look.n), ex, 1.754, front + .445);
  for (let i = 0; i < 6; i++) box(i % 2 ? I.ivory : I.accent, ex - .56 + i * .224, 1.807, front + .19, .214, .014, .45);

  // Back windows retain their opaque, flat, original jade panes. Curtains,
  // instruments and plant life are placed on the room side of the glazing.
  const winY = large ? 2.015 : tall ? 2.565 : 1.96;
  for (const x of [ox - (large ? 1.61 : 1.38), ox, ox + (large ? 1.61 : 1.38)]) {
    box(I.brass, x + .01, winY, back - .128, .026, .48, .025);
    box(I.ivory, x, winY - .38, back + .26, 1.03, .065, .29);
    box(I.mint, x - .29, winY - .23, back + .26, .16, .24, .13);
    box(I.dark, x + .08, winY - .23, back + .26, .2, .24, .13);
  }
  // AC, bracket, service conduit and paired drainpipes attach to the back wall,
  // above/below the windows, using the existing rear projection allowance.
  soft(I.ivory, right - .6, .66, back - .087, .78, .46, .174);
  box(I.dark, right - .6, .65, back - .178, .6, .31, .012);
  for (let i = 0; i < 5; i++) box(I.ivory, right - .6, .535 + i * .056, back - .188, .62, .018, .018);
  for (const x of [right - .9, right - .3]) box(I.accent, x, .392, back - .075, .05, .08, .15);
  pipe(I.ivory, right - .12, roofY / 2, back - .1, .036, roofY - .12);
  pipe(I.ivory, left + .12, roofY / 2, back - .1, .036, roofY - .12);
  for (const y of [.49, roofY - .38]) for (const x of [right - .12, left + .12]) box(I.accent, x, y, back - .045, .11, .045, .15);
  for (const x of [right - .12, left + .12]) pipe(I.ivory, x, roofY - .07, back - .01, .036, .19, 'z');
  // Flat painted plinth and a properly mounted side-wall visitor notice.
  box(I.peach, right + .006, .275, back + D / 2, .012, .29, D - .02);
  box(I.peach, left - .006, .275, back + D / 2, .012, .29, D - .02);
  box(I.ivory, right + .011, 1.53, front - .98, .022, .76, .59);
  picture(2, right + .025, 1.53, front - .98, .53, .69, '+x');
  // A shallow wall-side bench, small sorted-waste bin and living plants.
  const bz = front - .42, bx = right - 1.08;
  for (const x of [bx - .43, bx + .43]) for (const z of [bz - .15, bz + .15]) box(I.accent, x, .27, z, .055, .3, .055);
  for (const z of [bz - .15, bz, bz + .15]) box(I.wood, bx, .445, z, 1.07, .055, .125);
  for (const x of [bx - .43, bx + .43]) box(I.accent, x, .59, bz - .2, .045, .4, .045);
  for (const y of [.62, .77]) box(I.wood, bx, y, bz - .2, 1.07, .105, .045);
  soft(I.accent, right - .34, .37, front - .3, .28, .5, .29);
  soft(I.ivory, right - .34, .635, front - .3, .3, .035, .31);
  box(I.dark, right - .34, .61, front - .136, .17, .065, .015);
  plant(ex + .92, front - .17);
  plant(right - .38, back + .47);

  // Low rooftop vents occupy the flat roof, below the landmark clerestory cap.
  for (const x of [left + .43, right - .4]) {
    box(I.ivory, x, roofY + .27, back + .44, .33, .24, .31);
    box(I.accent, x, roofY + .4, back + .44, .42, .035, .39);
    for (const z of [back + .32, back + .42, back + .52]) box(I.dark, x, roofY + .4215, z, .24, .012, .018);
  }
  // Two real ceiling lights hang under the existing rear roof, with conduit.
  for (const x of [ox - .95, ox + .95]) {
    box(I.ivory, x, roofY - .055, -.91, .64, .09, .23);
    box(I.lamp, x, roofY - .108, -.91, .56, .018, .17);
  }
  box(I.ivory, ox, roofY - .02, -1.15, 2.62, .035, .035);
  // The safety notice is on the visible interior side wall, leaving the front
  // cutaway open and the main apparatus in exactly its original location.
  picture(1, right - .187, 2.36, front - 1.12, .58, .58, '-x');
  return { ox, left, right, front, back, roofY, winY };
}

function numberPlate(text, x, y, z) {
  box(I.ivory, x, y, z, .34, .083, .018);
  const digits = { 0: 'abcedf', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgecd', 7: 'abc', 8: 'abcdefg', 9: 'abfgcd' };
  const segments = { a: [0, .028, .036, .008], b: [.022, .014, .008, .022], c: [.022, -.014, .008, .022], d: [0, -.028, .036, .008], e: [-.022, -.014, .008, .022], f: [-.022, .014, .008, .022], g: [0, 0, .036, .008] };
  for (let j = 0; j < text.length; j++) for (const s of digits[text[j]]) {
    const [dx, dy, w, h] = segments[s]; box(I.accent, x + (j - 1) * .084 + dx, y + dy, z + .012, w, h, .006);
  }
}

function detailMercury(c) {
  // Original tall conical recovery vessel and corrugated extraction bench.
  const x = -2.232, z = .0275;
  for (const y of [.58, 1.25, 1.98]) cylinder(I.brass, x, y, z, .702, .045, { seg: 16, res: 4 });
  gauge(x + .03, 1.71, z + .709, .27);
  picture(1, x, .92, z + .711, .31, .25);
  controlBox(-.55, 1.085, .567, .31, .28);
  // Extraction hood task light, filter slots and intact sample box.
  box(I.lamp, -.992, 1.203, .48, 1.04, .025, .055);
  box(I.ivory, -.3, .88, .18, .03, .4, .46);
  for (let i = 0; i < 4; i++) box(I.accent, -.276, .76 + i * .08, .18, .021, .025, .34);
  pipe(I.accent, -.395, 1.47, -.34, .065, .43);
  pipe(I.accent, -.395, 1.67, -.57, .065, .46, 'z');
  box(I.accent, -.395, 1.67, -.81, .18, .18, .055);
  box(I.ivory, .5, .94, -1.62, 1.18, .085, .56);
  for (const x of [.03, .97]) box(I.accent, x, .52, -1.62, .065, .8, .065);
  for (let i = 0; i < 3; i++) {
    pipe(I.glass, .2 + i * .23, 1.105, -1.61, .055, .24);
    pipe(I.brass, .2 + i * .23, 1.236, -1.61, .057, .025);
  }
}

function detailAir(c) {
  // Do not cap or fill the original open curved compressed-air chamber.
  controlBox(-.36, 1.21, -.05, .53, .64);
  box(I.accent, -.36, .62, -.06, .075, .99, .075);
  box(I.accent, -.36, .155, -.06, .4, .06, .33);
  gauge(-.36, 1.93, -.005, .29);
  pipe(I.brass, -.36, 1.66, -.035, .025, .28);
  // Manifold, valve heads and a wall pressure chart are beside the open mouth.
  pipe(I.accent, .53, .52, -.61, .06, 1.34, 'x');
  for (const x of [.12, .56, 1]) {
    pipe(I.brass, x, .69, -.61, .035, .34);
    pipe(I.peach, x, .88, -.61, .11, .034, 'y');
  }
  for (const x of [.12, 1]) box(I.ivory, x, .31, -.61, .06, .38, .08);
  picture(0, 1.14, 2.19, c.back + .188, .73, .62);
  box(I.ivory, 1.14, 2.19, c.back + .165, .79, .68, .04);
  box(I.ivory, .85, .57, -1.52, .88, .9, .54);
  picture(0, .85, .69, -1.244, .69, .57);
  for (const x of [.51, 1.19]) box(I.accent, x, .16, -1.52, .07, .1, .42);
}

function detailSalt(c) {
  // Both original insulated vessels, top pipework and exchanger stay intact.
  for (const [x, z, r, ys] of [[-2.604, .06125, .8494, [.83, 1.69, 2.54]], [-1.209, .37125, .465, [.5, 1.13, 1.91]]]) {
    for (const y of ys) cylinder(I.brass, x, y, z, r + .012, .045, { seg: 16, res: 5 });
    gauge(x, ys[1] + .17, z + r + .026, .23);
    picture(1, x, ys[0] + .25, z + r + .025, .29, .23);
  }
  for (const [x, y, z] of [[-2.6, 2.98, .062], [-1.2, 2.34, .37]]) {
    pipe(I.brass, x + .12, y, z, .095, .055, 'x');
    pipe(I.peach, x + .12, y + .14, z, .11, .035, 'y');
    pipe(I.brass, x + .12, y + .12, z, .022, .09);
  }
  controlBox(1.7, 1.84, 1.165, .36, .43);
  // Equipment's original rectangular exchanger plate is at x=1.69, not a wall.
  for (let i = 0; i < 4; i++) box(I.accent, 1.6895, .92 + i * .25, 1.116, .42, .04, .018);
  gauge(2.85, 1.24, 1.102, .27);
  pipe(I.brass, 1.7, .82, 1.16, .045, .4);
  pipe(I.brass, 2.01, .68, 1.16, .045, .63, 'x');
}

function detailCarbon(c) {
  // Keep the source left pipe rack, right instrument table and step members.
  for (let i = 0; i < 3; i++) {
    const y = .6975 + i * .465;
    pipe(I.brass, -1.72, y, .96, .055, .05, 'z');
    gauge(-1.72, y, 1.03, .17);
  }
  controlBox(2.25, 1.75, .102, .55, .56);
  // Clean sample bottles on the original tabletop, with caps and labels.
  for (const x of [1.48025, 2.17775, 2.87525]) {
    pipe(I.brass, x, 1.6605, .384, .143, .035);
    box(I.ivory, x, 1.47, .521, .14, .09, .009);
  }
  box(I.ivory, 2.84, .49, .38, .45, .67, .4);
  picture(0, 2.84, .52, .586, .34, .43);
  pipe(I.accent, 1.5, .64, -.36, .055, .99);
  pipe(I.accent, .9, .17, -.36, .055, 1.2, 'x');
  pipe(I.peach, 1.5, .89, -.36, .12, .035, 'y');
  gauge(1.5, .67, -.285, .21);
}

export default async function make(row) {
  const look = LOOKS[row.short];
  if (!look) throw new Error('Not a bld020 model: ' + row.short);
  const materials = [
    // Keep the originals' warm, saturated cream, with a small brightness lift.
    { name: 'Flat warm plaster', color: [.91, .822, .652, 1] }, { name: 'Ivory frames and insulated vessels', color: [.97, .898, .751, 1] },
    { name: 'Original blue green partial flat roof', color: [.144, .287, .342, 1] },
    { name: 'Laboratory enamel', color: rgb(look.accent) }, { name: 'Warm concrete and equipment foundations', color: rgb(P.sand) },
    { name: 'Original clean flat jade glass', color: [.347, .624, .558, 1] }, { name: 'Brass clips and handles', color: rgb(P.brass) },
    { name: 'Instrument screen and rubber', color: rgb(P.charcoal) }, { name: 'Warm equipment accents', color: rgb(look.trim) },
    { name: 'Mint interior lower wall', color: rgb(P.mint) }, { name: 'Shared Korean laboratory name atlas', texture: 0 },
    { name: 'Shared controls notices and gauges', texture: 1 }, { name: 'Shared laboratory floor tiles', texture: 2 },
    { name: 'Shared pine bench', texture: 3 }, { name: 'Warm task lighting', color: rgb(P.butter) }, { name: 'Plant leaves', color: rgb(P.sage) },
  ];
  await retainOriginal(row, s => {
    if (s.primitive === 0 && s.first < 360) return [I.floor, I.wall, I.wall, I.wall, I.roof, I.glass, I.ivory, I.ivory, I.roof, I.floor][s.first / 36];
    if (s.primitive === 2) return I.glass;
    if (s.primitive === 1 && s.first < 36) return I.accent;
    if (s.primitive === 1 && s.first < 240) return I.brass;
    const [r, g] = s.color;
    if (r > .9) return I.ivory;
    if (r > .8) return I.peach;
    if (r > .6) return I.brass;
    if (r > .5) return I.floor;
    if (r > .3 && g > .5) return I.glass;
    return I.accent;
  });
  const context = common(row, look);
  ({ 487: detailMercury, 488: detailAir, 489: detailSalt, 490: detailCarbon })[look.n](context);
  return { materials, textures: await textures(), bake: { strength: .15 } };
}
