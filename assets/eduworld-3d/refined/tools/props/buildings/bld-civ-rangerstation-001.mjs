// Ranger cabin: preserve the original gabled timber lodge, raised observation
// lantern, masonry chimney, evergreen and roofed park information board.
import { box, roundedBox, cylinder, prism, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, sidingTexture, woodTexture, roofTexture,
  glassTexture, concreteTexture, drawing,
} from '../../style.mjs';

const C = (rgb, k = 1) => [...rgb.map(v => v / 255 * k), 1];
const HEX = rgb => '#' + rgb.map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
const SOFT = { seg: 1, res: 10 };
const M = {
  siding: 0, timber: 1, roof: 2, stone: 3, cream: 4, metal: 5,
  dark: 6, green: 7, leaf: 8, mint: 9, brass: 10, clay: 11,
  glass: 12, signs: 13, warm: 14,
};

function tile(mat, x, y, z, w, h, facing, rect, atlasW, atlasH) {
  const p = decal(mat, x, y, z, w, h, facing);
  const [u, v, rw, rh] = rect;
  for (let i = 0; i < p.uvs.length; i += 2) {
    p.uvs[i] = (u + p.uvs[i] * rw) / atlasW;
    p.uvs[i + 1] = (v + p.uvs[i + 1] * rh) / atlasH;
  }
  return p;
}
const sign = (x, y, z, w, h, rect, face = '+z') =>
  tile(M.signs, x, y, z, w, h, face, rect, 512, 256);
const pane = (x, y, z, w, h, quadrant = 0, face = '+z') =>
  tile(M.glass, x, y, z, w, h, face,
    [(quadrant % 2) * 128, Math.floor(quadrant / 2) * 128, 128, 128], 256, 256);

// The kit's cylinder supplies the topology for tapered pots and conifer/hip caps.
// Keep cap normals flat and give the sloped sides their correct outward normals.
function taper(mat, x, y, z, bottom, top, h, seg = 8, rotY = 0) {
  const p = cylinder(mat, 0, 0, 0, 1, 1, { seg, res: 10 });
  const slope = (bottom - top) / h;
  for (let i = 0; i < p.positions.length; i += 3) {
    const py = p.positions[i + 1], r = bottom + (top - bottom) * (py + 0.5);
    p.positions[i] = x + p.positions[i] * r;
    p.positions[i + 1] = y + py * h;
    p.positions[i + 2] = z + p.positions[i + 2] * r;
    if (Math.abs(p.normals[i + 1]) < 0.5) {
      const norm = Math.hypot(1, slope);
      p.normals[i] /= norm;
      p.normals[i + 1] = slope / norm;
      p.normals[i + 2] /= norm;
    }
  }
  return transform(p, { rotY, about: [x, y, z] });
}

function beam(mat, a, b, thickness = 0.075) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const length = Math.hypot(dx, dy, dz);
  const p = box(mat, 0, 0, 0, thickness, length, thickness);
  // The kit applies Y before Z in a single transform: orient in two passes.
  transform(p, {
    rotZ: -Math.atan2(Math.hypot(dx, dz), dy) * 180 / Math.PI,
  });
  transform(p, {
    rotY: -Math.atan2(dz, dx) * 180 / Math.PI,
    move: a.map((v, i) => (v + b[i]) / 2),
  });
  return p;
}

function windowFront(x, y, z, w, h, quadrant = 0, face = '+z') {
  const horizontal = face.endsWith('z');
  const depth = 0.10, out = face.startsWith('-') ? -1 : 1;
  const cuboid = (a, b, width, height, dep, mat) => horizontal
    ? box(mat, a, b, z, width, height, dep)
    : box(mat, z, b, a, dep, height, width);
  cuboid(x, y, w + 0.14, h + 0.14, depth, M.timber);
  if (horizontal) pane(x, y, z + out * 0.052, w, h, quadrant, face);
  else pane(z + out * 0.052, y, x, w, h, quadrant, face);
  for (const dx of [-w / 2, w / 2]) cuboid(x + dx, y, 0.055, h + 0.08, depth + 0.018, M.cream);
  for (const dy of [-h / 2, h / 2]) cuboid(x, y + dy, w + 0.08, 0.055, depth + 0.018, M.cream);
  cuboid(x, y, 0.035, h, depth + 0.022, M.cream);
  if (horizontal) box(M.cream, x, y - h / 2 - 0.075, z + out * 0.025, w + 0.25, 0.085, 0.24);
  else box(M.cream, z + out * 0.025, y - h / 2 - 0.075, x, 0.24, 0.085, w + 0.25);
}

async function artwork() {
  const h = Object.fromEntries(Object.entries(P).map(([k, v]) => [k, HEX(v)]));
  const font = 'font-family="WenQuanYi Zen Hei"';
  const labels = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">
    <rect width="512" height="256" fill="${h.cream}"/>
    <rect x="3" y="3" width="506" height="89" rx="8" fill="${h.teal}" stroke="${h.sand}" stroke-width="5"/>
    <path d="M23 71L41 22L60 71ZM39 72V80" fill="${h.cream}" stroke="${h.cream}" stroke-width="4"/>
    <text x="283" y="28" ${font} font-size="23" text-anchor="middle" fill="${h.ivory}">국립공원 · 삼림 · 산림청</text>
    <text x="282" y="77" ${font} font-size="47" font-weight="bold" text-anchor="middle" fill="${h.ivory}">레인저 본부</text>
    <rect x="4" y="103" width="200" height="149" rx="4" fill="${h.ivory}" stroke="${h.teal}" stroke-width="5"/>
    <rect x="8" y="107" width="192" height="27" fill="${h.teal}"/>
    <text x="104" y="127" ${font} font-size="19" text-anchor="middle" fill="${h.ivory}">탐방 안내도</text>
    <path d="M16 202L50 145L85 185L122 139L190 202Z" fill="${h.sage}"/>
    <path d="M18 218Q80 179 97 207T191 174" fill="none" stroke="${h.sky}" stroke-width="12"/>
    <path d="M52 229L72 196L111 188L126 155L166 171" fill="none" stroke="${h.clay}" stroke-width="5" stroke-dasharray="7 4"/>
    <circle cx="52" cy="229" r="6" fill="${h.teal}"/>
    <text x="117" y="245" ${font} font-size="14" text-anchor="middle" fill="${h.charcoal}">숲길 · 안전하게 함께</text>
    <rect x="213" y="103" width="87" height="87" rx="10" fill="${h.teal}" stroke="${h.brass}" stroke-width="4"/>
    <path d="M229 161L256 117L284 161ZM238 146L256 114L275 146Z" fill="${h.cream}"/>
    <rect x="252" y="158" width="8" height="17" fill="${h.cream}"/>
    <rect x="311" y="104" width="94" height="45" rx="5" fill="${h.navy}"/>
    <text x="358" y="137" ${font} font-size="31" text-anchor="middle" fill="${h.ivory}">12-3</text>
    <rect x="310" y="157" width="196" height="42" rx="5" fill="${h.cream}" stroke="${h.teal}" stroke-width="3"/>
    <text x="408" y="185" ${font} font-size="23" text-anchor="middle" fill="${h.navy}">탐방 안내 · 순찰중</text>
    <rect x="214" y="205" width="138" height="45" fill="${h.sage}"/>
    <text x="283" y="234" ${font} font-size="22" text-anchor="middle" fill="${h.charcoal}">재활용</text>
    <rect x="362" y="205" width="144" height="45" fill="${h.sand}"/>
    <text x="434" y="234" ${font} font-size="22" text-anchor="middle" fill="${h.charcoal}">일반쓰레기</text>
    </svg>`, 512, 256);
  const glass = await glassTexture({ tint: P.sky, curtain: P.ivory, size: 128 });
  const src = `data:${glass.mime};base64,${glass.data.toString('base64')}`;
  const windows = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="256" height="256">
    <defs><pattern id="glass" width="128" height="128" patternUnits="userSpaceOnUse"><image width="128" height="128" xlink:href="${src}"/></pattern></defs>
    <rect width="256" height="256" fill="url(#glass)"/>
    <rect x="15" y="19" width="98" height="64" rx="2" fill="${h.cream}"/>
    <rect x="21" y="24" width="36" height="27" fill="${h.sage}"/>
    <path d="M22 48L34 29L46 43L53 35" fill="none" stroke="${h.teal}" stroke-width="4"/>
    <path d="M65 31H103M65 39H99M65 47H104" stroke="${h.sand}" stroke-width="4"/>
    <rect x="14" y="86" width="101" height="11" fill="${HEX(WOODS.walnut.base)}"/>
    <rect x="25" y="72" width="8" height="14" fill="${h.clay}"/><rect x="35" y="65" width="8" height="21" fill="${h.teal}"/>
    <rect x="45" y="68" width="8" height="18" fill="${h.butter}"/>
    <rect x="69" y="60" width="33" height="24" rx="2" fill="${h.navy}"/><rect x="73" y="64" width="25" height="16" fill="${h.sky}"/>
    <path d="M19 97V113M110 97V113" stroke="${HEX(WOODS.walnut.base)}" stroke-width="5"/>
    <rect x="145" y="21" width="90" height="68" fill="${h.ivory}"/>
    <path d="M151 72L174 34L195 65L213 39L229 73Z" fill="${h.sage}"/>
    <path d="M155 81L174 65L196 74L215 54" fill="none" stroke="${h.clay}" stroke-width="4"/>
    <rect x="145" y="99" width="91" height="8" fill="${HEX(WOODS.walnut.base)}"/>
    <rect x="161" y="88" width="17" height="10" fill="${h.clay}"/>
    <path d="M168 88V71M168 81L160 74M168 83L177 73" stroke="${h.teal}" stroke-width="5"/>
    <path d="M8 218L37 187L65 206L87 177L121 213V254H8Z" fill="${h.sage}" opacity=".45"/>
    <rect x="28" y="223" width="74" height="9" fill="${HEX(WOODS.walnut.base)}"/>
    <rect x="50" y="208" width="28" height="15" rx="3" fill="${h.navy}"/>
    <circle cx="57" cy="215" r="3" fill="${h.brass}"/><path d="M74 209L77 182" stroke="${h.navy}" stroke-width="3"/>
    <rect x="146" y="180" width="92" height="38" rx="3" fill="${h.cream}"/>
    <text x="192" y="196" ${font} font-size="11" text-anchor="middle" fill="${h.teal}">탐방 안내</text>
    <text x="192" y="211" ${font} font-size="11" text-anchor="middle" fill="${h.navy}">09:00–18:00</text>
    <path d="M2 110L112 6M134 116L246 5M4 244L120 136M136 246L248 136" stroke="${h.ivory}" opacity=".23" stroke-width="7"/>
    </svg>`, 256, 256);
  return { labels, windows };
}

export default async function make(row) {
  const cx = -0.54, front = 2.12, back = -1.96;
  // A softly chamfered, precisely centred footprint is the only ground slab.
  roundedBox(M.stone, 0, 0.10, 0, row.w, 0.20, row.d, 0.045, SOFT);
  box(M.stone, cx, 0.35, 0.08, 3.32, 0.30, 4.08, { uv: 1.25 });
  box(M.siding, cx, 1.55, 0.08, 3.32, 2.10, 4.08, { uv: 2, res: 0.85 });
  for (const x of [-2.17, 1.09]) for (const z of [back + 0.035, front - 0.035])
    box(M.timber, x, 1.46, z, 0.12, 2.51, 0.12, { uv: 0.7 });
  for (const z of [back - 0.012, front + 0.012]) {
    box(M.timber, cx, 0.75, z, 3.36, 0.10, 0.09);
    box(M.timber, cx, 2.54, z, 3.36, 0.14, 0.10);
  }
  for (const x of [-2.21, 1.13]) box(M.timber, x, 0.75, 0.08, 0.10, 0.10, 4.08);

  prism(M.roof, M.siding, cx, 2.62, 0.07, 3.70, 4.32, 1.04,
    { ridge: 'z', slab: 0.10, uv: 1.8, res: 0.9 });
  for (const z of [-2.10, 2.228]) for (const s of [-1, 1])
    beam(M.timber, [cx, 3.68, z], [cx + s * 1.86, 2.63, z], 0.095);
  box(M.roof, cx, 3.69, 0.07, 0.15, 0.095, 4.36);
  for (const x of [-2.40, 1.32]) {
    box(M.metal, x, 2.59, 0.06, 0.095, 0.10, 4.34);
    box(M.metal, x, 1.40, -1.82, 0.07, 2.34, 0.07);
    box(M.metal, x + (x < 0 ? 0.04 : -0.04), 0.26, -1.82, 0.15, 0.07, 0.07);
    for (const y of [0.7, 1.7, 2.4]) box(M.dark, x, y, -1.82, 0.10, 0.035, 0.10);
  }

  // Public entrance remains centred on the +z footprint edge.
  roundedBox(M.stone, 0, 0.23, 2.10, 1.28, 0.12, 0.36, 0.025, SOFT);
  box(M.cream, 0, 0.30, 2.16, 1.08, 0.06, 0.24);
  box(M.timber, 0, 1.30, 2.15, 1.10, 2.00, 0.17);
  box(M.green, 0, 1.30, 2.251, 0.89, 1.92, 0.048);
  pane(0, 1.53, 2.276, 0.74, 1.24, 3);
  box(M.timber, 0, 0.64, 2.277, 0.78, 0.20, 0.004);
  for (const x of [-0.48, 0.48]) box(M.cream, x, 1.30, 2.245, 0.065, 2.02, 0.07);
  box(M.cream, 0, 2.29, 2.24, 1.04, 0.075, 0.08);
  box(M.brass, 0.28, 1.20, 2.268, 0.045, 0.28, 0.022);
  box(M.brass, 0.18, 1.20, 2.27, 0.24, 0.035, 0.016);
  // Small sheet-metal door canopy, enclosed within the overall footprint.
  transform(box(M.roof, 0, 2.38, 2.06, 1.42, 0.09, 0.42),
    { rotX: 8, about: [0, 2.38, 2.06] });
  for (const x of [-0.59, 0.59]) beam(M.timber, [x, 2.15, 2.14], [x, 2.35, 2.23], 0.055);
  box(M.dark, 0.71, 2.26, 2.16, 0.17, 0.28, 0.14);
  box(M.warm, 0.71, 2.27, 2.235, 0.13, 0.19, 0.035);
  box(M.dark, 0.71, 2.40, 2.17, 0.24, 0.05, 0.21);
  sign(0.83, 1.03, 2.176, 0.37, 0.18, [311, 104, 94, 45]);

  windowFront(-1.39, 1.68, front + 0.012, 1.02, 0.99, 0);
  windowFront(0.83, 1.74, front + 0.012, 0.39, 0.69, 1);
  windowFront(-0.83, 1.70, back - 0.035, 1.29, 0.98, 0, '-z');
  windowFront(0.88, 1.73, 1.165, 1.07, 0.93, 1, '+x');
  windowFront(0.55, 1.70, -2.245, 0.98, 0.96, 0, '-x');
  // Broad, legible nameboard with an original conifer emblem.
  roundedBox(M.timber, cx, 2.72, 2.232, 2.76, 0.44, 0.075, 0.025, SOFT);
  sign(cx, 2.72, 2.272, 2.66, 0.39, [0, 0, 512, 96]);
  for (const [z, facing] of [[2.25, '+z'], [-2.11, '-z']]) {
    roundedBox(M.brass, cx, 3.23, z, 0.46, 0.46, 0.035, 0.055, SOFT);
    sign(cx, 3.23, z + (facing === '+z' ? 0.019 : -0.019),
      0.40, 0.40, [213, 103, 87, 87], facing);
  }

  // Stone flue occupies the same left/back position as the original's chimney.
  box(M.stone, -2.285, 2.08, -0.92, 0.31, 3.76, 0.46, { uv: 0.9, res: 0.9 });
  for (const y of [0.70, 1.20, 1.70, 2.20, 2.70, 3.20, 3.70])
    box(M.cream, -2.447, y, -0.92, 0.012, 0.028, 0.46);
  box(M.dark, -2.285, 4.00, -0.92, 0.24, 0.16, 0.34);
  roundedBox(M.stone, -2.285, 4.105, -0.92, 0.43, 0.11, 0.60, 0.025, SOFT);

  // Open timber trestle and walk-around lookout, not an extra storey.
  const tz = -0.10;
  for (const x of [cx - 0.61, cx + 0.61]) for (const z of [tz - 0.60, tz + 0.60]) {
    box(M.timber, x, 3.77, z, 0.15, 0.94, 0.15);
    box(M.brass, x, 4.03, z + 0.079, 0.17, 0.13, 0.012);
  }
  for (const z of [tz - 0.60, tz + 0.60]) {
    beam(M.timber, [cx - 0.61, 3.56, z], [cx + 0.15, 4.18, z], 0.075);
    beam(M.timber, [cx + 0.61, 3.56, z], [cx - 0.15, 4.18, z], 0.075);
  }
  roundedBox(M.timber, cx, 4.23, tz, 2.08, 0.15, 2.06, 0.025, SOFT);
  box(M.cream, cx, 4.315, tz, 2.02, 0.035, 2.00);
  for (const side of [-1, 1]) {
    if (side > 0) {
      box(M.timber, cx, 4.78, tz + side * 0.97, 2.10, 0.075, 0.075);
      box(M.timber, cx, 4.41, tz + side * 0.97, 2.02, 0.06, 0.055);
    } else {
      // Gated maintenance opening above the ridge access ladder.
      for (const s of [-1, 1]) {
        box(M.timber, cx + s * 0.645, 4.78, tz - 0.97, 0.81, 0.075, 0.075);
        box(M.timber, cx + s * 0.625, 4.41, tz - 0.97, 0.77, 0.06, 0.055);
      }
      cylinder(M.brass, cx, 4.74, tz - 0.97, 0.012, 0.48, { axis: 'x', seg: 8, res: 10 });
    }
    box(M.timber, cx + side * 1.00, 4.78, tz, 0.075, 0.075, 1.94);
    box(M.timber, cx + side * 1.00, 4.41, tz, 0.055, 0.06, 1.94);
    for (let i = 0; i < 7; i++) {
      const k = -0.94 + i * 1.88 / 6;
      if (side > 0 || i !== 3) box(M.timber, cx + k, 4.56, tz + side * 0.97, 0.052, 0.45, 0.052);
      if (i > 0 && i < 6) box(M.timber, cx + side * 1.00, 4.56, tz + k, 0.052, 0.45, 0.052);
    }
  }
  box(M.siding, cx, 4.49, tz, 1.44, 0.34, 1.42);
  box(M.timber, cx, 5.155, tz, 1.53, 0.10, 1.51);
  for (const x of [cx - 0.70, cx + 0.70]) for (const z of [tz - 0.69, tz + 0.69])
    box(M.cream, x, 4.86, z, 0.075, 0.63, 0.075);
  for (const side of [-1, 1]) {
    pane(cx, 4.87, tz + side * 0.713, 1.33, 0.49, 2, side > 0 ? '+z' : '-z');
    pane(cx + side * 0.723, 4.87, tz, 1.30, 0.49, 2, side > 0 ? '+x' : '-x');
    box(M.cream, cx, 4.87, tz + side * 0.72, 0.045, 0.52, 0.045);
    box(M.cream, cx + side * 0.73, 4.87, tz, 0.045, 0.52, 0.045);
  }
  taper(M.roof, cx, 5.425, tz, 1.37, 0.025, 0.45, 4, 45);
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    beam(M.green, [cx + sx * 0.969, 5.20, tz + sz * 0.969], [cx, 5.66, tz], 0.045);
  cylinder(M.brass, cx, 5.765, tz, 0.025, 0.23, { seg: 8, res: 10 });
  box(M.brass, cx + 0.105, 5.80, tz, 0.19, 0.04, 0.025);
  // A brass sighting scope on a real pedestal, facing the public approach.
  cylinder(M.timber, cx - 0.46, 4.48, tz + 0.85, 0.04, 0.30, { seg: 8, res: 10 });
  cylinder(M.brass, cx - 0.46, 4.66, tz + 0.88, 0.075, 0.30, { axis: 'z', seg: 8, res: 10 });
  cylinder(M.dark, cx - 0.46, 4.66, tz + 1.035, 0.052, 0.014, { axis: 'z', seg: 8, res: 10 });
  for (const x of [cx - 0.20, cx + 0.20])
    beam(M.timber, [x, 3.61, -1.84], [x, 4.65, -1.07], 0.055);
  for (let i = 0; i < 5; i++) {
    const t = 0.08 + i * 0.135;
    cylinder(M.metal, cx, 3.61 + 1.04 * t, -1.84 + 0.77 * t,
      0.025, 0.45, { axis: 'x', seg: 8, res: 10 });
  }

  // The original standalone, roofed notice board remains beside the front door.
  const bx = 1.89, bz = 1.15;
  box(M.stone, bx, 0.245, bz, 1.02, 0.09, 0.74);
  for (const x of [bx - 0.40, bx + 0.40]) box(M.timber, x, 0.94, bz, 0.085, 1.39, 0.085);
  box(M.timber, bx, 1.30, bz, 0.87, 0.95, 0.095);
  sign(bx, 1.30, bz + 0.049, 0.76, 0.81, [0, 100, 208, 156]);
  sign(bx, 1.30, bz - 0.049, 0.76, 0.81, [0, 100, 208, 156], '-z');
  prism(M.roof, M.timber, bx, 1.84, bz, 1.15, 0.83, 0.31,
    { ridge: 'z', slab: 0.07, uv: 0.9, res: 10 });
  box(M.roof, bx, 2.16, bz, 0.09, 0.06, 0.88);

  // Evergreen on the same rear/right garden strip as the original.
  const tx = 1.89, treeZ = -1.35;
  taper(M.stone, tx, 0.29, treeZ, 0.52, 0.49, 0.18, 10);
  cylinder(M.timber, tx, 0.73, treeZ, 0.105, 0.90, { seg: 8, res: 10 });
  taper(M.green, tx, 1.41, treeZ, 0.53, 0.035, 1.20, 8);
  taper(M.leaf, tx, 2.03, treeZ, 0.43, 0.025, 1.12, 8);
  taper(M.green, tx, 2.63, treeZ, 0.32, 0.008, 1.14, 8);

  // Two supported AC brackets, fan grille, service cable and exterior meter.
  for (const z of [-0.59, -0.05]) {
    box(M.metal, 1.34, 0.86, z, 0.43, 0.055, 0.055);
    box(M.metal, 1.17, 0.98, z, 0.055, 0.24, 0.055);
  }
  roundedBox(M.cream, 1.37, 1.12, -0.32, 0.39, 0.49, 0.79, 0.035, SOFT);
  cylinder(M.dark, 1.571, 1.13, -0.38, 0.177, 0.014, { axis: 'x', seg: 12, res: 10 });
  cylinder(M.metal, 1.582, 1.13, -0.38, 0.048, 0.017, { axis: 'x', seg: 8, res: 10 });
  for (let i = -2; i <= 2; i++) box(M.metal, 1.592, 1.13 + i * 0.052, -0.38, 0.016, 0.014, 0.32 - Math.abs(i) * 0.025);
  box(M.cream, 1.19, 0.70, -0.80, 0.055, 0.96, 0.055);
  box(M.metal, 1.20, 1.58, -1.39, 0.13, 0.30, 0.21);
  box(M.dark, 1.272, 1.62, -1.39, 0.016, 0.09, 0.11);

  // Small staff rest bench under the side window, with clear ground contact.
  for (const z of [-0.43, 0.41]) for (const x of [1.77, 2.20])
    box(M.metal, x, 0.42, z, 0.055, 0.43, 0.055);
  for (let i = 0; i < 3; i++) box(M.timber, 1.81 + i * 0.15, 0.65, -0.01, 0.12, 0.075, 1.10);
  for (const z of [-0.43, 0.41]) box(M.metal, 1.75, 0.82, z, 0.055, 0.51, 0.055);
  for (const y of [0.86, 1.03]) box(M.timber, 1.77, y, -0.01, 0.07, 0.13, 1.08);

  // Rear sorting bins keep their labels visible in the back comparison view.
  for (const [x, mat, label] of [[0.01, M.leaf, [214, 205, 138, 45]], [0.56, M.cream, [362, 205, 144, 45]]]) {
    roundedBox(mat, x, 0.55, -2.03, 0.43, 0.66, 0.40, 0.035, SOFT);
    box(M.dark, x, 0.88, -2.03, 0.46, 0.075, 0.43);
    box(M.dark, x, 0.73, -2.24, 0.22, 0.08, 0.012);
    sign(x, 0.51, -2.234, 0.34, 0.13, label, '-z');
  }
  // Fern pots and a low window planter soften the timber façade.
  for (const [x, z, scale] of [[-2.35, 1.64, 0.75], [1.45, 1.96, 1]]) {
    const top = 0.20 + 0.34 * scale;
    taper(M.clay, x, 0.20 + 0.17 * scale, z, 0.115 * scale, 0.16 * scale, 0.34 * scale, 8);
    cylinder(M.dark, x, top, z, 0.135 * scale, 0.02, { seg: 8, res: 10 });
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5;
      beam(i % 2 ? M.green : M.leaf, [x, top, z],
        [x + Math.cos(a) * 0.16 * scale, top + (0.20 + (i % 2) * 0.10) * scale,
          z + Math.sin(a) * 0.16 * scale], 0.065 * scale);
    }
  }
  box(M.clay, -1.39, 1.045, 2.165, 1.02, 0.16, 0.21);
  for (let i = 0; i < 5; i++) roundedBox(i % 2 ? M.leaf : M.green,
    -1.78 + i * 0.19, 1.17, 2.16, 0.21, 0.19, 0.18, 0.055, SOFT);

  const art = await artwork();
  return {
    materials: [
      { name: 'Honey timber lap siding', texture: 0 },
      { name: 'Walnut structural timber', texture: 1 },
      { name: 'Soft teal shingle roofs', texture: 2 },
      { name: 'Warm speckled stone', texture: 5 },
      { name: 'Ivory painted frames', color: C(P.ivory) },
      { name: 'Satin warm grey hardware', color: C(P.warmGrey) },
      { name: 'Charcoal recesses', color: C(P.charcoal) },
      { name: 'Deep muted evergreen', color: C(P.teal, 0.50) },
      { name: 'Sage foliage', color: C(P.sage, 0.72) },
      { name: 'Mint leaves', color: C(P.mint) },
      { name: 'Brass scope and fittings', color: C(P.brass) },
      { name: 'Terracotta planters', color: C(P.clay) },
      { name: 'Opaque glass with ranger office and reflections', texture: 3 },
      { name: 'Korean park sign and wayfinding atlas', texture: 4 },
      { name: 'Warm porch lantern', color: C(P.butter) },
    ],
    textures: [
      await sidingTexture(WOODS.oak.base, { boards: 8, size: 256 }),
      await woodTexture('walnut', { size: 256 }),
      await roofTexture(P.teal, { rows: 7, size: 256 }),
      art.windows, art.labels,
      await concreteTexture(P.sand, { joint: 0.5, size: 256 }),
    ],
    bake: { rays: 48, far: 1.2, strength: 0.44 },
  };
}
