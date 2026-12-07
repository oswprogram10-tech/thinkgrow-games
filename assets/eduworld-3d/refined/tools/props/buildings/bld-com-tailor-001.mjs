// 패션 양장점 & 직조 아틀리에: keep the two-storey hipped shop, twin dormers,
// glazed round wing, rooftop spool/button/needle, bolt rack and street dress form.
import { box, roundedBox, cylinder, decal, prism, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture,
  glassTexture, woodTexture, drawing,
} from '../../style.mjs';

const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const shade = (a, k) => a.map(v => v * k);
const rgb = a => `rgb(${a.map(Math.round).join(',')})`;
const linear = a => [...a.map(v => {
  const n = v / 255;
  return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
}), 1];
const C = {
  ink: mix(P.navy, P.charcoal, 0.42),
  roof: mix(P.navy, P.lilac, 0.20),
  trim: mix(P.teal, P.navy, 0.28),
  rose: mix(P.blush, P.clay, 0.20),
  leaf: mix(P.sage, P.teal, 0.26),
  soil: shade(WOODS.walnut.base, 0.58),
};
const M = {
  wall: 0, brick: 1, roof: 2, glass: 3, wood: 4, art: 5,
  ivory: 6, trim: 7, ink: 8, brass: 9, steel: 10, blush: 11,
  mint: 12, lilac: 13, paving: 14, clay: 15, leaf: 16,
  soil: 17, light: 18, teal: 19, butter: 20, peach: 21,
};
const TILE = {
  sign: [0, 0, 512, 112],
  dresses: [0, 120, 248, 216], loom: [256, 120, 248, 216],
  open: [0, 344, 112, 48], number: [120, 344, 96, 48],
  fan: [224, 344, 88, 88], board: [320, 344, 184, 128],
  recycle: [0, 400, 104, 104], repairs: [112, 400, 104, 104],
};

function dress(x, y, color, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0 -77 V-64 M-19 -60 L0 -70 L19 -60" fill="none" stroke="${rgb(P.brass)}" stroke-width="3"/>
    <path d="M-12 -57 L-29 -43 L-22 -24 L-12 -30 L-10 -4 L-33 55 Q0 66 33 55 L10 -4 L12 -30 L22 -24 L29 -43 L12 -57 Q0 -44 -12 -57Z" fill="${rgb(color)}" stroke="${rgb(C.ink)}" stroke-width="2"/>
    <path d="M-10 -4 H10 M-13 9 L-22 50 M0 10 V55 M13 9 L22 50" fill="none" stroke="${rgb(P.ivory)}" stroke-width="2" opacity=".75"/>
    <circle cy="-31" r="2" fill="${rgb(P.brass)}"/><circle cy="-21" r="2" fill="${rgb(P.brass)}"/>
  </g>`;
}

function scene(kind, glass) {
  const cream = rgb(P.ivory), oak = rgb(WOODS.oak.base), dark = rgb(C.ink);
  const inside = kind === 'dresses'
    ? `<rect x="14" y="17" width="220" height="179" fill="${rgb(P.cream)}"/>
       <path d="M25 46 H223 M25 48 V184 M223 48 V184" stroke="${oak}" stroke-width="6"/>
       ${dress(80, 124, P.blush, 0.90)}${dress(166, 124, P.teal, 0.90)}
       <path d="M29 192 H220" stroke="${oak}" stroke-width="11"/>
       <rect x="25" y="163" width="31" height="13" rx="3" fill="${rgb(P.lilac)}"/>
       <rect x="25" y="179" width="31" height="9" rx="3" fill="${rgb(P.butter)}"/>
       <rect x="197" y="163" width="27" height="25" rx="3" fill="${rgb(P.peach)}"/>`
    : `<rect x="14" y="17" width="220" height="179" fill="${rgb(P.cream)}"/>
       <rect x="125" y="34" width="89" height="128" rx="2" fill="${rgb(P.sand)}" stroke="${oak}" stroke-width="8"/>
       ${Array.from({ length: 11 }, (_, i) => `<path d="M${135 + i * 7} 37 V155" stroke="${cream}" stroke-width="3"/>`).join('')}
       <path d="M131 71 H208 M131 89 H208 M131 107 H208 M131 125 H208" stroke="${rgb(P.blush)}" stroke-width="9"/>
       <path d="M122 48 L217 151 M122 156 H217 M138 163 V190 M204 163 V190" stroke="${oak}" stroke-width="5"/>
       <rect x="22" y="133" width="99" height="12" rx="2" fill="${oak}"/>
       <path d="M32 146 V191 M110 146 V191" stroke="${oak}" stroke-width="6"/>
       <path d="M39 123 H102 V114 H90 V89 Q90 82 81 82 H51 V103 H63 V94 H77 V123" fill="${dark}"/>
       <circle cx="93" cy="99" r="13" fill="none" stroke="${dark}" stroke-width="5"/>
       <path d="M50 103 V123" stroke="${rgb(P.steel)}" stroke-width="2"/>
       <rect x="30" y="117" width="12" height="14" fill="${rgb(P.blush)}"/>
       <path d="M22 44 H105" stroke="${oak}" stroke-width="6"/>
       ${[P.teal, P.lilac, P.blush, P.butter].map((c, i) => `<rect x="${29 + i * 19}" y="24" width="14" height="17" rx="2" fill="${rgb(c)}"/>`).join('')}`;
  return `<image href="data:${glass.mime};base64,${glass.data.toString('base64')}" width="248" height="216" preserveAspectRatio="none"/>
    ${inside}<path d="M16 18 L93 18 L16 119Z M141 194 L230 97 V126 L167 194Z" fill="${cream}" opacity=".24"/>
    <path d="M17 20 V196 M231 20 V196" stroke="${cream}" stroke-width="9" opacity=".65"/>
    <rect x="6" y="6" width="236" height="204" fill="none" stroke="${dark}" stroke-width="4"/>`;
}

async function shopAtlas(glass) {
  const cream = rgb(P.ivory), trim = rgb(C.trim), brass = rgb(P.brass), ink = rgb(C.ink);
  const text = (x, y, size, t, color = ink) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="middle" fill="${color}">${t}</text>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" font-family="WenQuanYi Zen Hei" font-weight="bold">
    <rect width="512" height="512" fill="${cream}"/>
    <rect x="3" y="3" width="506" height="106" rx="12" fill="${trim}" stroke="${brass}" stroke-width="5"/>
    <rect x="12" y="12" width="488" height="88" rx="8" fill="none" stroke="${cream}" stroke-width="2"/>
    <circle cx="59" cy="56" r="28" fill="${rgb(P.butter)}" stroke="${brass}" stroke-width="3"/>
    ${[[51,48],[67,48],[51,64],[67,64]].map(([x,y]) => `<circle cx="${x}" cy="${y}" r="4" fill="${trim}"/>`).join('')}
    ${text(300, 52, 44, '패션 양장점', cream)}${text(300, 88, 29, '&amp; 직조 아틀리에', rgb(P.butter))}
    <g transform="translate(0 120)">${scene('dresses', glass)}</g>
    <g transform="translate(256 120)">${scene('loom', glass)}</g>
    <g transform="translate(0 344)"><rect x="2" y="2" width="108" height="44" rx="5" fill="${cream}" stroke="${trim}" stroke-width="3"/>${text(56, 32, 25, '영업중', trim)}</g>
    <g transform="translate(120 344)"><rect x="2" y="2" width="92" height="44" rx="4" fill="${trim}" stroke="${brass}" stroke-width="3"/>${text(48, 32, 25, '12-3', cream)}</g>
    <g transform="translate(224 344)"><rect width="88" height="88" rx="5" fill="${cream}"/><circle cx="44" cy="44" r="33" fill="${rgb(P.steel)}" stroke="${ink}" stroke-width="3"/>
      <circle cx="44" cy="44" r="26" fill="none" stroke="${rgb(P.warmGrey)}" stroke-width="2"/><circle cx="44" cy="44" r="6" fill="${ink}"/>
      <path d="M44 17 V38 M20 58 L39 47 M68 58 L49 47" stroke="${ink}" stroke-width="6"/>
      <path d="M12 35 H76 M12 52 H76" stroke="${cream}" stroke-width="2" opacity=".6"/></g>
    <g transform="translate(320 344)"><rect x="4" y="4" width="176" height="120" rx="6" fill="${trim}" stroke="${brass}" stroke-width="4"/>
      ${text(92, 39, 26, '맞춤 · 수선', cream)}${text(92, 73, 25, '직조 교실', cream)}${text(92, 106, 18, '10:00 – 19:00', rgb(P.butter))}</g>
    <g transform="translate(0 400)"><rect x="4" y="4" width="96" height="96" rx="5" fill="${rgb(P.sage)}"/>
      <path d="M48 15 L64 38 H54 L48 28 L34 49 H21Z M69 44 L86 68 H57 V59 H70 L60 44Z M48 80 H18 L33 56 L41 61 L34 72 H54Z" fill="${trim}"/>
      ${text(52, 96, 12, '분리배출', trim)}</g>
    <g transform="translate(112 400)"><rect x="4" y="4" width="96" height="96" rx="9" fill="${rgb(P.blush)}" stroke="${brass}" stroke-width="4"/>
      ${text(52, 44, 25, '옷수선', ink)}${text(52, 77, 21, '맞춤옷', ink)}</g>
  </svg>`, 512, 512);
}

function art(name, x, y, z, w, h, facing = '+z') {
  const p = decal(M.art, x, y, z, w, h, facing), [u, v, tw, th] = TILE[name];
  p.uvs = p.uvs.map((n, i) => (i % 2 ? v + n * th : u + n * tw) / 512);
  return p;
}

function face(facing, plane) {
  const isX = facing.endsWith('x'), sign = facing.startsWith('-') ? -1 : 1;
  const at = (u, y, o = 0) => isX ? [plane + sign * o, y, -sign * u] : [sign * u, y, plane + sign * o];
  return {
    box(m, u, y, o, w, h, d) { return box(m, ...at(u, y, o), ...(isX ? [d, h, w] : [w, h, d])); },
    pane(u, y, o, w, h, kind) {
      return kind ? art(kind, ...at(u, y, o), w, h, facing) : decal(M.glass, ...at(u, y, o), w, h, facing);
    },
  };
}

function windowAt(f, u, y, w, h, kind = null, divided = true) {
  f.box(M.trim, u, y, .028, w + .10, h + .10, .075);
  f.box(M.ivory, u, y, .070, w, h, .035);
  f.pane(u, y, .090, w - .075, h - .075, kind);
  if (divided) {
    f.box(M.ivory, u, y, .105, .035, h, .035);
    f.box(M.ivory, u, y + h * .20, .105, w, .03, .035);
  }
  f.box(M.wood, u, y - h / 2 - .065, .045, w + .20, .09, .20);
  f.box(M.ivory, u, y + h / 2 + .06, .035, w + .15, .06, .13);
}

function quad(m, corners, uv = 1) {
  const [a, b, c] = corners, u = b.map((v, k) => v - a[k]), v = c.map((n, k) => n - a[k]);
  const n = [u[1]*v[2] - u[2]*v[1], u[2]*v[0] - u[0]*v[2], u[0]*v[1] - u[1]*v[0]];
  const len = Math.hypot(...n), normal = n.map(t => t / len);
  const positions = corners.flat();
  const min = [0,1,2].map(k => Math.min(...corners.map(p => p[k])) - .001);
  const max = [0,1,2].map(k => Math.max(...corners.map(p => p[k])) + .001);
  const right = u.map(q => q / Math.hypot(...u));
  const uvs = corners.flatMap(p => {
    const d = p.map((q, k) => q - a[k]);
    return [d.reduce((s, q, k) => s + q * right[k], 0) / uv, Math.hypot(d[1], d[0]*normal[0] + d[2]*normal[2]) / uv];
  });
  const part = { material: m, positions, normals: corners.flatMap(() => normal), uvs,
    indices: [0,1,2,0,2,3], box: { min, max } };
  allParts().push(part); return part;
}

function hippedRoof() {
  const cx = -.55, cz = -.15, lower = [[-1.84,-1.95],[1.84,-1.95],[1.84,1.95],[-1.84,1.95]];
  const upper = [[-1.28,-1.14],[1.28,-1.14],[1.28,1.14],[-1.28,1.14]];
  for (let i = 0; i < 4; i++) {
    const j = (i + 1) % 4;
    const at = (p, y) => [cx + p[0], y, cz + p[1]];
    // Outside winding, four low-point trapezoidal slate slopes.
    quad(M.roof, [at(lower[j],3.60),at(lower[i],3.60),at(upper[i],4.25),at(upper[j],4.25)], .85);
  }
  box(M.ink, cx, 3.575, cz, 3.70, .075, 3.92);
  roundedBox(M.brass, cx, 4.29, cz, 2.70, .09, 2.42, .025, { seg: 1, res: 8 });
  box(M.wood, cx, 4.345, cz, 2.54, .03, 2.26);
}

function lathe(m, x, z, profile, seg = 12) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let j = 0; j < profile.length; j++) {
    const [r, y] = profile[j], prev = profile[Math.max(0,j-1)], next = profile[Math.min(profile.length-1,j+1)];
    const dr = next[0] - prev[0], dy = next[1] - prev[1], l = Math.hypot(dr,dy) || 1;
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      positions.push(x + r*c, y, z + r*s); normals.push(c*dy/l, -dr/l, s*dy/l); uvs.push(i/seg, y);
    }
  }
  for (let j = 0; j < profile.length-1; j++) for (let i = 0; i < seg; i++) {
    const a = j*(seg+1)+i, b = a+seg+1;
    indices.push(a,b,a+1,a+1,b,b+1);
  }
  const r = Math.max(...profile.map(p => p[0]));
  const part = { material: m, positions, normals, uvs, indices,
    box: { min: [x-r,Math.min(...profile.map(p=>p[1])),z-r], max: [x+r,Math.max(...profile.map(p=>p[1])),z+r] } };
  allParts().push(part); return part;
}

function pot(x, z, s = 1) {
  const ground = .16;
  cylinder(M.clay, x, ground + .12*s, z, .15*s, .24*s, { seg: 8, res: 8 });
  cylinder(M.ivory, x, ground + .25*s, z, .17*s, .045*s, { seg: 8, res: 8 });
  cylinder(M.soil, x, ground + .28*s, z, .14*s, .015, { seg: 8, res: 8 });
  cylinder(M.leaf, x, ground + .40*s, z, .023*s, .25*s, { seg: 6, res: 8 });
  for (const [dx,dz,y] of [[-.085,0,.47],[.08,.025,.53],[0,-.05,.62]]) {
    roundedBox(M.leaf, x+dx*s, ground+y*s, z+dz*s, .22*s, .25*s, .22*s, .065*s, { seg: 1, res: 8 });
  }
}

function spool() {
  const x = -.64, z = -.10;
  cylinder(M.wood, x, 4.415, z, .64, .11, { seg: 12, bevel: .018, res: 8 });
  cylinder(M.blush, x, 4.70, z, .48, .46, { seg: 16, res: 8, caps: false });
  cylinder(M.teal, x, 5.165, z, .48, .47, { seg: 16, res: 8, caps: false });
  for (const y of [4.56,4.70,4.84]) cylinder(M.blush, x, y, z, .486, .015, { seg: 16, res: 8, caps: false });
  for (const y of [5.02,5.16,5.30]) cylinder(M.mint, x, y, z, .486, .012, { seg: 16, res: 8, caps: false });
  cylinder(M.wood, x, 5.46, z, .64, .12, { seg: 12, bevel: .018, res: 8 });
  cylinder(M.brass, x, 5.54, z, .26, .04, { seg: 12, res: 8 });
  cylinder(M.ink, x, 5.564, z, .07, .008, { seg: 8, res: 8 });
  // Button leans against a small seated bracket in front of the spool.
  box(M.trim, -1.03, 4.51, .57, .12, .30, .14);
  cylinder(M.brass, -1.03, 4.72, .64, .33, .10, { seg: 16, axis: 'z', res: 8 });
  cylinder(M.butter, -1.03, 4.72, .697, .276, .022, { seg: 16, axis: 'z', res: 8 });
  for (const dx of [-.075,.075]) for (const dy of [-.075,.075])
    cylinder(M.trim, -1.03+dx, 4.72+dy, .713, .034, .012, { seg: 8, axis: 'z', res: 8 });
  // The top of the needle eye is the exact catalog height, 5.82 m.
  cylinder(M.steel, .32, 4.98, -.13, .027, 1.24, { seg: 8, res: 8 });
  for (const dx of [-.042,.042]) box(M.steel, .32+dx, 5.69, -.13, .024, .23, .036);
  box(M.steel, .32, 5.803, -.13, .108, .034, .036);
  box(M.steel, .32, 5.583, -.13, .108, .026, .036);
}

function roundWing() {
  const x = 1.56, z = .30;
  cylinder(M.brick, x, .34, z, .76, .36, { seg: 12, res: 8, uv: 1 });
  const glazing = cylinder(M.glass, x, 1.64, z, .70, 2.24, { seg: 12, res: 8, caps: false });
  glazing.uvs = glazing.uvs.map((v,i) => i%2 ? 1-(glazing.positions[Math.floor(i/2)*3+1]-.52)/2.24 : v * (12/(Math.PI*1.4)));
  for (let i = 0; i < 12; i++) {
    const a = i/12*Math.PI*2;
    cylinder(M.ivory, x + .704*Math.cos(a), 1.65, z + .704*Math.sin(a), .023, 2.29, { seg: 6, res: 8, caps: false });
  }
  for (const y of [.54,1.62,2.78]) cylinder(M.ivory, x, y, z, .725, .06, { seg: 12, res: 8, caps: false });
  cylinder(M.brass, x, 2.86, z, .78, .095, { seg: 12, res: 8 });
  lathe(M.blush, x, z, [[.78,2.90],[.74,3.12],[.60,3.35],[.35,3.52],[0,3.60]], 16);
  cylinder(M.brass, x, 3.64, z, .055, .15, { seg: 8, res: 8 });
  // Small projecting atelier plaque is mechanically attached to the wing's front ring.
  box(M.wood, x, 2.04, z+.735, .55, .54, .075);
  art('repairs', x, 2.04, z+.775, .49, .48);
}

function streetProps() {
  // The original upright fabric bolts, now held in a timber display tray.
  box(M.wood, -1.70, .24, 2.00, .83, .16, .32);
  box(M.trim, -1.70, .34, 2.17, .86, .06, .045);
  for (const [i,m] of [M.blush,M.teal,M.lilac,M.butter,M.mint].entries()) {
    const x = -2.03+i*.165, h = [.72,.82,.66,.76,.62][i];
    cylinder(m, x, .31+h/2, 2.00, .064, h, { seg: 8, res: 8 });
    cylinder(M.wood, x, .32+h, 2.00, .030, .035, { seg: 6, res: 8 });
    cylinder(M.ivory, x, .49, 2.00, .066, .040, { seg: 8, res: 8, caps: false });
  }
  // A rose dress form stays in its original front-right position.
  const dx = 1.43, dz = 1.97;
  cylinder(M.brass, dx, .20, dz, .23, .08, { seg: 10, res: 8 });
  cylinder(M.ink, dx, .46, dz, .026, .46, { seg: 8, res: 8 });
  lathe(M.blush, dx, dz, [[0,.63],[.31,.66],[.29,.78],[.18,1.06],[.12,1.18],[.20,1.37],[.22,1.45],[.13,1.54],[.065,1.58]], 12);
  cylinder(M.brass, dx, 1.19, dz, .126, .035, { seg: 12, res: 8 });
  cylinder(M.wood, dx, 1.62, dz, .055, .09, { seg: 8, res: 8 });
  // Tape lies against the faceted bodice instead of bridging the narrow waist.
  const tapeProfile = [[1.23,.141],[1.37,.20],[1.45,.22],[1.51,.16]];
  for (const side of [-1,1]) for (let i = 0; i < tapeProfile.length-1; i++) {
    const [y0,r0] = tapeProfile[i], [y1,r1] = tapeProfile[i+1], x = side*.065;
    const surface = (u,y,r) => [dx+u,y,dz+r-Math.abs(u)*Math.tan(Math.PI/12)+.003];
    quad(M.ivory,[surface(x-.009,y0,r0),surface(x+.009,y0,r0),surface(x+.009,y1,r1),surface(x-.009,y1,r1)]);
  }
  // A-frame opening hours board beside the entrance, clear of the threshold.
  for (const s of [-1,1]) {
    const a = box(M.wood, .82, .55, 2.03+s*.105, .045, .77, .045);
    transform(a, { rotX: s*15, about: [.82,.55,2.03+s*.105] });
  }
  roundedBox(M.wood, .82, .62, 2.17, .45, .58, .065, .018, { seg: 1, res: 8 });
  art('board', .82, .62, 2.207, .40, .52);
  box(M.brass, .82, .93, 2.03, .49, .035, .06);
  pot(2.20,1.59,.95);
  pot(-2.39,-1.28,.72);
  // Narrow bench down the left wall: slats, two trestles and a back rail.
  for (const x of [-2.48,-2.38,-2.28]) box(M.wood, x, .59, -.25, .085, .07, 1.12);
  for (const z of [-.68,.18]) {
    for (const x of [-2.48,-2.28]) box(M.trim, x, .36, z, .045, .40, .055);
    box(M.trim, -2.38, .51, z, .29, .05, .055);
    box(M.trim, -2.245, .74, z, .035, .47, .045);
  }
  box(M.wood, -2.245, .91, -.25, .06, .15, 1.14);
  // Two lidded recycling bins have a base on the paving, rather than floating.
  for (const [x,m] of [[1.60,M.mint],[2.07,M.lilac]]) {
    roundedBox(m, x, .43, -1.74, .35, .54, .37, .035, { seg: 1, res: 8 });
    box(M.ink, x, .72, -1.74, .39, .07, .41);
    box(M.steel, x, .77, -1.74, .13, .035, .035);
    art('recycle', x, .46, -1.929, .23, .27, '-z');
  }
}

export default async function make(row) {
  // Full-width paving alone establishes the exact centered catalog footprint.
  box(M.paving, 0, .08, 0, row.w, .16, row.d, { res: .8, uv: 1 });
  for (const x of [-1.73,-.87,0,.87,1.73]) box(M.steel, x, .162, 2.26, .012, .003, .27);
  box(M.wall, -.55, 1.88, -.15, 3.30, 3.44, 3.50, { uv: 1.1, res: .8 });
  box(M.brick, -.55, .44, -.15, 3.33, .56, 3.53, { uv: 1.1 });
  for (const y of [.74,2.59,3.52]) box(M.ivory, -.55, y, -.15, 3.38, .07, 3.58);
  box(M.brass, -.55, 2.61, -.15, 3.40, .028, 3.60);
  hippedRoof();
  const front = face('+z',1.60), back = face('-z',-1.90);
  const left = face('-x',-2.20), right = face('+x',1.10);
  windowAt(front,-1.28,1.30,1.38,1.33,'dresses',false);
  windowAt(front,.72,1.29,.38,1.30,null,false);
  for (const x of [-1.73,-.64,.45]) windowAt(front,x,3.12,.59,.78);
  for (const u of [-1.23,.25]) windowAt(back,u,3.10,.85,.77);
  windowAt(back,.74,1.35,1.35,1.21,'loom',false);
  for (const u of [-.81,.72]) windowAt(left,u,3.10,.82,.79);
  windowAt(left,.65,1.34,1.02,1.08,'loom',false);
  windowAt(right,.98,3.12,.67,.74);
  // The original two front dormers remain separate from the rooftop platform.
  for (const x of [-1.48,.27]) {
    box(M.wall,x,3.855,1.38,.60,.51,.58);
    prism(M.blush,M.wall,x,4.11,1.38,.76,.78,.24,{ridge:'z',slab:.045,uv:.55,res:0});
    windowAt(face('+z',1.67),x,3.905,.38,.34,null,false);
  }
  // A striped shop awning, supported at the wall, over the left display.
  for (let i = 0; i < 10; i++) {
    const x = -2.09 + (i+.5)*.168;
    const a = box(i%2 ? M.ivory : M.blush,x,2.04,1.83,.168,.045,.49);
    transform(a,{rotX:12,about:[x,2.04,1.83]});
    box(i%2 ? M.ivory : M.blush,x,1.958,2.07,.168,.12,.035);
  }
  box(M.wood,-1.25,2.10,1.66,1.80,.11,.13);
  // Front canopy fascia keeps both Korean name lines in front of the porch roof.
  for (const x of [-1.95,-.55,.85]) box(M.trim,x,2.38,1.94,.07,.06,.72);
  roundedBox(M.wood,-.55,2.48,2.31,3.27,.55,.17,.045,{seg:1,res:8});
  art('sign',-.55,2.48,2.399,3.17,.49);
  // Centered vestibule brings the doorway to the prescribed (0,+2.4) entrance.
  box(M.wall,0,1.235,1.96,1.16,2.13,.72);
  box(M.trim,0,1.23,2.343,1.02,2.04,.07);
  box(M.ivory,0,1.23,2.382,.91,1.93,.025);
  decal(M.glass,0,1.235,2.398,.81,1.79,'+z');
  box(M.trim,0,.48,2.398,.86,.30,.003);
  box(M.brass,.20,1.18,2.397,.36,.035,.006);
  for (const x of [.04,.36]) box(M.brass,x,1.18,2.382,.025,.06,.035);
  art('open',-.04,1.53,2.399,.34,.145);
  box(M.ivory,0,2.275,2.13,1.25,.10,.54);
  box(M.trim,0,2.335,2.13,1.30,.035,.54);
  art('number',0,2.08,2.3998,.26,.11);
  box(M.paving,0,.19,2.225,1.21,.06,.35);
  box(M.ivory,0,.245,2.30,1.06,.05,.20);
  box(M.brass,0,.268,2.386,1.04,.004,.025);
  box(M.wood,.50,1.96,2.30,.13,.27,.10);
  roundedBox(M.light,.50,1.96,2.365,.10,.15,.055,.025,{seg:1,res:8});
  box(M.trim,.50,2.06,2.36,.18,.05,.08);
  roundWing();
  spool();
  // Rear gutters, clipped drainpipes and a bracketed external AC unit.
  box(M.trim,-.55,3.57,-2.11,3.70,.09,.08);
  for (const x of [-2.22,1.12]) {
    cylinder(M.steel,x,1.88,-1.96,.032,3.40,{seg:8,res:8,caps:false});
    cylinder(M.steel,x,3.53,-2.005,.032,.12,{seg:8,axis:'z',res:8,caps:false});
    for (const y of [.55,1.85,3.18]) box(M.trim,x,y,-1.96,.10,.045,.09);
    cylinder(M.steel,x,.21,-2.015,.032,.12,{seg:8,axis:'z',res:8,caps:false});
  }
  roundedBox(M.ivory,.60,1.77,-2.085,.75,.51,.29,.035,{seg:1,res:8});
  art('fan',.46,1.78,-2.235,.40,.40,'-z');
  for (let i = 0; i < 4; i++) box(M.steel,.87,1.65+i*.075,-2.238,.16,.016,.015);
  for (const x of [.31,.89]) {
    box(M.trim,x,1.47,-2.08,.045,.08,.39);
    box(M.trim,x,1.55,-1.935,.045,.22,.045);
  }
  cylinder(M.steel,1.07,1.38,-1.99,.022,.64,{seg:6,res:8,caps:false});
  // Flashing and a capped metal roof vent sit behind the rooftop haberdashery sign.
  box(M.steel,.34,4.37,-.92,.34,.035,.34);
  cylinder(M.steel,.34,4.51,-.92,.105,.26,{seg:8,res:8});
  cylinder(M.ink,.34,4.65,-.92,.13,.04,{seg:8,res:8});
  cylinder(M.steel,.34,4.70,-.92,.17,.06,{seg:8,res:8});
  streetProps();

  const glass = await glassTexture({tint:mix(P.sky,P.teal,.12),curtain:P.ivory,size:128});
  return {
    materials: [
      {name:'Warm lime plaster',texture:0}, {name:'Rose brick plinth',texture:1},
      {name:'Muted slate hip roof',texture:2}, {name:'Opaque reflected glass',texture:3},
      {name:'Oak joinery and spool flanges',texture:4}, {name:'Korean signs and atelier window scenes',texture:5},
      ...[
        ['Ivory frames',P.ivory],['Deep teal painted trim',C.trim],['Soft charcoal iron',C.ink],
        ['Old brass',P.brass],['Zinc pipes and needle',P.steel],['Rose canvas',P.blush],
        ['Mint fabric',P.mint],['Lilac fabric',P.lilac],['Warm stone paving',P.warmGrey],
        ['Terracotta pots',P.clay],['Sage foliage',C.leaf],['Potting earth',C.soil],
        ['Warm entrance lamp',P.butter],['Teal thread',P.teal],['Butter fabric',P.butter],['Peach fabric',P.peach],
      ].map(([name,color])=>({name,color:linear(color)})),
    ],
    textures: [
      await plasterTexture(P.cream,{size:256}),
      await brickTexture(C.rose,{rows:8,mortar:P.cream,size:128}),
      await roofTexture(C.roof,{rows:6,size:256}),
      glass,await woodTexture('oak',{size:128,marks:false}),await shopAtlas(glass),
    ],
    bake: {rays:48,far:1.2,strength:.44},
  };
}
