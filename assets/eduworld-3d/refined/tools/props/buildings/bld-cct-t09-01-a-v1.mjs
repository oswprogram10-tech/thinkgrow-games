// A compact Korean neighbourhood bicycle shop.  Keep the original low shop
// block, broad shallow hip roof, long green front awning and central entrance.
import { box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, brickTexture, roofTexture,
  glassTexture, concreteTexture, drawing,
} from '../../style.mjs';

const rgba = c => [...c.map(v => v / 255), 1];
const css = c => `rgb(${c.join(',')})`;

export default async function make(row) {
  const { w: W, d: D, h: H } = row;
  const M = {
    wall: 0, roof: 1, brick: 2, concrete: 3, glass: 4, art: 5,
    trim: 6, teal: 7, mint: 8, dark: 9, steel: 10, wood: 11,
    leaf: 12, pot: 13, yellow: 14, white: 15, peach: 16, navy: 17,
  };
  const mat = (name, color, k = 1) => ({ name, color: rgba(color.map(v => Math.min(255, v * k))) });
  const materials = [
    { name: 'Warm cream plaster', texture: 0 },
    { name: 'Muted blue slate roof', texture: 1 },
    { name: 'Soft clay brick base course', texture: 2 },
    { name: 'Speckled concrete and step stone', texture: 3 },
    { name: 'Opaque sky-reflecting shop glass', texture: 4 },
    { name: 'Korean bicycle shop sign and window display', texture: 5 },
    mat('Ivory painted trim', P.ivory), mat('Shopfront teal enamel', P.teal),
    mat('Pale mint bicycle enamel', P.mint), mat('Rubber and recesses', P.charcoal),
    mat('Brushed steel fittings', P.steel), mat('Warm oak', WOODS.oak.base),
    mat('Sage leaves', P.sage), mat('Terracotta planters', P.clay),
    mat('Butter yellow details', P.butter), mat('Porcelain white', P.white),
    mat('Soft peach accent', P.peach), mat('Deep blue lettering and metal', P.navy),
  ];
  const b = (m, x, y, z, w, h, d, options) => box(M[m], x, y, z, w, h, d, options);
  const tube = (m, x, y, z, r, len, axis = 'y', seg = 8) =>
    cylinder(M[m], x, y, z, r, len, { axis, seg, res: 0.2 });
  const soft = (m, x, y, z, w, h, d, r = 0.025) =>
    roundedBox(M[m], x, y, z, w, h, d, r, { seg: 1, res: 0.1 });
  const stamp = (x, y, z, w, h, face, tile) => {
    const p = decal(M.art, x, y, z, w, h, face);
    const [u, v, tw, th] = tile.map(n => n / 512);
    p.uvs = [u, v + th, u + tw, v + th, u + tw, v, u, v];
    return p;
  };

  const bikeArt = (cx, cy, s, color) => `<g fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
    <circle cx="${cx - 43 * s}" cy="${cy}" r="31"/><circle cx="${cx + 43 * s}" cy="${cy}" r="31"/>
    <path d="M${cx - 43 * s} ${cy}l${24 * s} ${-38 * s} ${31 * s} ${38 * s}h${-55 * s}l${24 * s} ${-38 * s} ${19 * s} 0m${-10 * s} 0l${16 * s} ${-8 * s}m${-42 * s} 8l${-7 * s} ${-12 * s}h${-13 * s}"/>
    <path d="M${cx + 10 * s} ${cy - 38 * s}l${-5 * s} ${-13 * s}m${-40 * s} 3h${-18 * s}" stroke-width="5"/>
  </g>`;
  const signAndDisplays = await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${css(P.ivory)}"/>
    <!-- Main sign, retaining the original projecting signboard's visual emphasis. -->
    <rect x="3" y="3" width="506" height="106" rx="13" fill="${css(P.teal)}" stroke="${css(P.ivory)}" stroke-width="6"/>
    <circle cx="62" cy="55" r="39" fill="${css(P.cream)}"/>
    <g fill="none" stroke="${css(P.navy)}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
      <circle cx="45" cy="60" r="16"/><circle cx="78" cy="60" r="16"/><path d="M45 60l13-23 17 23H45l13-23h10m-2 0-3-7m-16 7H49"/>
    </g>
    <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="${css(P.ivory)}">
      <text x="302" y="52" font-size="46" font-weight="bold">자전거 판매수리점</text>
      <text x="302" y="82" font-size="17">판매 · 수리 · 자전거 용품</text>
    </g>
    <!-- Two warmly lit opaque shop-window illustrations with real-looking stock. -->
    <g transform="translate(0 120)">
      <rect width="252" height="170" rx="5" fill="${css(P.sky)}"/><rect y="92" width="252" height="78" fill="${css(P.cream)}"/>
      <path d="M0 89h252M12 128h228M18 155h218" stroke="${css(P.sand)}" stroke-width="5"/>
      ${bikeArt(88, 119, 0.9, css(P.teal))}${bikeArt(184, 130, 0.62, css(P.clay))}
      <path d="M8 11l74 82m-39-82 62 72" stroke="white" stroke-width="7" opacity=".30"/>
      <rect x="15" y="12" width="50" height="22" rx="6" fill="${css(P.butter)}"/><text x="40" y="28" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${css(P.navy)}">새 자전거</text>
    </g>
    <g transform="translate(260 120)">
      <rect width="252" height="170" rx="5" fill="${css(P.sky)}"/><rect y="96" width="252" height="74" fill="${css(P.cream)}"/>
      <path d="M0 93h252M10 129h230M16 155h220" stroke="${css(P.sand)}" stroke-width="5"/>
      ${bikeArt(102, 125, 0.78, css(P.mint))}
      <rect x="171" y="31" width="62" height="56" rx="5" fill="${css(P.ivory)}" stroke="${css(WOODS.oak.base)}" stroke-width="4"/>
      <path d="M181 42h42m-42 12h42m-42 12h31" stroke="${css(P.clay)}" stroke-width="6" stroke-linecap="round"/>
      <circle cx="186" cy="22" r="12" fill="${css(P.peach)}"/><circle cx="216" cy="22" r="12" fill="${css(P.butter)}"/>
      <path d="M5 12l74 82m-40-82 64 74" stroke="white" stroke-width="7" opacity=".30"/>
      <text x="201" y="112" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${css(P.navy)}">수리 접수</text>
    </g>
    <!-- Door notice, house number, opening hours and A-frame board. -->
    <g transform="translate(0 302)">
      <rect x="3" y="3" width="126" height="70" rx="8" fill="${css(P.ivory)}" stroke="${css(P.clay)}" stroke-width="5"/>
      <text x="66" y="34" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="24" font-weight="bold" fill="${css(P.clay)}">영업중</text>
      <text x="66" y="58" text-anchor="middle" font-family="sans-serif" font-size="14" fill="${css(P.navy)}">OPEN</text>
      <rect x="141" y="3" width="102" height="70" rx="6" fill="${css(P.navy)}"/>
      <text x="192" y="34" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${css(P.ivory)}">12-3</text>
      <text x="192" y="56" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="13" fill="${css(P.butter)}">자전거점</text>
      <rect x="255" y="3" width="254" height="70" rx="6" fill="${css(P.butter)}"/>
      <text x="382" y="30" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${css(P.navy)}">수리 · 점검</text>
      <text x="382" y="54" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${css(P.navy)}">매일 09:00 - 19:00</text>
      <rect x="6" y="87" width="154" height="118" rx="8" fill="${css(P.teal)}" stroke="${css(P.ivory)}" stroke-width="5"/>
      <text x="83" y="126" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${css(P.ivory)}">오늘도 안전하게</text>
      <text x="83" y="160" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="18" fill="${css(P.butter)}">타이어 · 브레이크</text>
      <text x="83" y="185" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${css(P.ivory)}">무료 점검</text>
      <rect x="174" y="87" width="334" height="118" rx="8" fill="${css(P.cream)}"/>
      <path d="M190 178h300" stroke="${css(WOODS.oak.base)}" stroke-width="8"/>
      <g fill="${css(P.clay)}"><circle cx="224" cy="122" r="19"/><circle cx="277" cy="122" r="19"/><circle cx="330" cy="122" r="19"/></g>
      <g fill="${css(P.butter)}"><path d="M224 100c-19-18-16-31-3-27 3-16 16-13 17 1 16-11 22 3 7 17z"/><path d="M277 100c-19-18-16-31-3-27 3-16 16-13 17 1 16-11 22 3 7 17z"/><path d="M330 100c-19-18-16-31-3-27 3-16 16-13 17 1 16-11 22 3 7 17z"/></g>
      <text x="426" y="124" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${css(P.navy)}">동네 자전거</text>
      <text x="426" y="157" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${css(P.teal)}">정성껏 고쳐드려요</text>
    </g>
  </svg>`, 512, 512);

  // A tidy 0.16 m plinth sets the full catalog footprint on the ground.
  b('concrete', 0, 0.08, 0, W, 0.16, D, { uv: 1.8 });
  // Single-storey cream shop block, offset slightly back from the entrance line.
  const shellZ = -0.025, shellW = W - 0.30, shellD = D - 0.42, shellH = 2.76;
  b('wall', 0, 0.16 + shellH / 2, shellZ, shellW, shellH, shellD, { uv: 1.5, res: 0.82 });
  // Low warm brick splash course and pale sill band on all elevations.
  b('brick', 0, 0.40, shellZ, shellW + 0.02, 0.46, shellD + 0.02, { uv: 1.2, res: 0.8 });
  b('trim', 0, 0.65, shellZ, shellW + 0.06, 0.055, shellD + 0.06);
  for (const sx of [-1, 1]) {
    b('trim', sx * (shellW / 2 - 0.04), 1.56, shellZ, 0.075, 2.48, shellD - 0.02);
  }
  b('trim', 0, 2.91, shellZ, shellW + 0.12, 0.08, shellD + 0.10);

  // Shallow four-sided hip, a hallmark of the original squat neighbourhood block.
  // Four roof planes meet a small flat crown; the fascia and plinth define exact bounds.
  // The kit's rotated boxes make inexpensive shallow hipped roof planes that
  // participate in the usual shade bake.
  const eaveY = 3.035, crownY = 3.285, capW = 3.82, capD = 4.04;
  // Flat crown exactly reaches the catalog top; its low silhouette keeps the source massing.
  b('roof', 0, H - 0.03, 0, capW, 0.06, capD, { uv: 2.2 });
  // Gentle sloping planes are thin boxes whose outer edges stop just inside the exact eaves.
  const slopeZ = (D - capD) / 2, rise = crownY - eaveY;
  const zLen = Math.hypot(slopeZ, rise), zAngle = Math.atan2(rise, slopeZ) * 180 / Math.PI;
  for (const s of [-1, 1]) {
    const zMid = s * (D / 2 - slopeZ / 2 - 0.015);
    const p = b('roof', 0, (eaveY + crownY) / 2, zMid, W - 0.02, 0.012, zLen, { uv: 2.2 });
    transform(p, { rotX: s * zAngle, about: [0, (eaveY + crownY) / 2, zMid] });
  }
  const slopeX = (W - capW) / 2, xLen = Math.hypot(slopeX, rise), xAngle = Math.atan2(rise, slopeX) * 180 / Math.PI;
  for (const s of [-1, 1]) {
    const xMid = s * (W / 2 - slopeX / 2 - 0.015);
    const p = b('roof', xMid, (eaveY + crownY) / 2, 0, xLen, 0.012, D - 0.02, { uv: 2.2 });
    transform(p, { rotZ: -s * xAngle, about: [xMid, (eaveY + crownY) / 2, 0] });
  }
  // Continuous fascia/gutters, flush to the footprint, and a restrained teal underside.
  for (const s of [-1, 1]) {
    b('teal', 0, 3.00, s * (D / 2 - 0.045), W, 0.11, 0.09);
    b('teal', s * (W / 2 - 0.045), 3.00, 0, 0.09, 0.11, D);
    b('trim', 0, 2.955, s * (D / 2 - 0.035), W - 0.08, 0.035, 0.045);
  }

  // Street-facing wall: the wide awning and sign preserve the original front rhythm.
  const front = row.entrance.z;
  const faceZ = shellZ + shellD / 2;
  // Long green canopy with a striped scalloped valance, just below the sign.
  b('teal', 0, 2.405, faceZ + 0.08, W - 0.32, 0.085, 0.20);
  b('teal', 0, 2.325, faceZ + 0.175, W - 0.38, 0.16, 0.045);
  for (let i = 0; i < 11; i++) {
    const x = -2.05 + i * 0.41;
    b(i % 2 ? 'white' : 'mint', x, 2.325, faceZ + 0.202, 0.205, 0.15, 0.012);
    b(i % 2 ? 'white' : 'mint', x, 2.235, faceZ + 0.205, 0.20, 0.035, 0.018);
  }
  // Signboard with the shop's own Korean name and a small bicycle emblem.
  soft('wood', 0, 2.755, faceZ + 0.075, 3.78, 0.46, 0.105, 0.035);
  stamp(0, 2.755, faceZ + 0.132, 3.64, 0.405, '+z', [0, 0, 512, 112]);

  // Two broad opaque display windows, their drawn stock reads as bicycles at street scale.
  function frontWindow(x, width, tile) {
    const y = 1.39, hh = 1.02, z = faceZ + 0.005;
    b('dark', x, y, z, width + 0.16, hh + 0.16, 0.055);
    decal(M.glass, x, y, z + 0.034, width, hh, '+z');
    stamp(x, y, z + 0.041, width - 0.06, hh - 0.06, '+z', tile);
    for (const sx of [-1, 1]) b('trim', x + sx * (width / 2 + 0.045), y, z + 0.062, 0.075, hh + 0.10, 0.07);
    for (const yy of [y - hh / 2 - 0.035, y + hh / 2 + 0.035]) b('trim', x, yy, z + 0.062, width + 0.14, 0.075, 0.07);
    b('white', x, y - hh / 2 - 0.14, z + 0.075, width + 0.22, 0.09, 0.18);
    b('teal', x, y + hh / 2 + 0.155, z + 0.065, width + 0.22, 0.045, 0.12);
    // A restrained center mullion and a small sill lip.
    b('trim', x, y, z + 0.078, 0.045, hh, 0.035);
    b('steel', x, y - hh / 2 - 0.192, z + 0.12, width + 0.28, 0.035, 0.22);
  }
  frontWindow(-1.37, 1.30, [0, 120, 252, 170]);
  frontWindow(1.36, 1.48, [260, 120, 252, 170]);

  // Central glazed shop door is placed at the catalog entrance and faces +z.
  const dx = row.entrance.x, dz = front;
  b('trim', dx, 1.165, dz - 0.005, 1.00, 2.20, 0.075);
  b('teal', dx, 1.155, dz + 0.012, 0.84, 2.08, 0.055);
  decal(M.glass, dx, 1.51, dz + 0.043, 0.60, 1.18, '+z');
  b('white', dx, 0.535, dz + 0.05, 0.70, 0.62, 0.035);
  b('teal', dx, 1.52, dz + 0.067, 0.035, 1.20, 0.03);
  b('steel', dx + 0.285, 1.13, dz + 0.088, 0.025, 0.32, 0.025);
  b('yellow', dx + 0.285, 1.13, dz + 0.106, 0.055, 0.055, 0.025);
  stamp(dx, 1.975, dz + 0.083, 0.40, 0.18, '+z', [0, 302, 130, 70]);
  // Threshold, two shallow steps and warm entrance lamp.
  b('concrete', dx, 0.045, dz + 0.03, 1.12, 0.09, 0.24);
  b('concrete', dx, 0.105, dz + 0.10, 1.00, 0.12, 0.20);
  b('dark', dx, 0.16, dz + 0.13, 0.72, 0.025, 0.07);
  b('dark', dx + 0.67, 2.235, faceZ + 0.075, 0.20, 0.22, 0.09);
  b('yellow', dx + 0.67, 2.235, faceZ + 0.125, 0.14, 0.15, 0.025);
  stamp(dx - 0.69, 2.11, faceZ + 0.052, 0.34, 0.19, '+z', [141, 302, 102, 70]);

  // Front sill-level brick piers and tiny enamel details keep the rendered shop grounded.
  for (const x of [-2.18, 2.18]) {
    b('brick', x, 1.49, faceZ + 0.015, 0.19, 2.42, 0.08);
    b('trim', x, 2.68, faceZ + 0.06, 0.24, 0.09, 0.13);
  }

  // A-frame service board, a real rack and one display bicycle in the narrow frontage apron.
  const az = 2.405, ax = 0.94;
  for (const s of [-1, 1]) {
    const leg = b('wood', ax + s * 0.19, 0.39, az, 0.045, 0.66, 0.045);
    transform(leg, { rotZ: s * 7, about: [ax, 0.39, az] });
  }
  b('navy', ax, 0.43, az + 0.025, 0.43, 0.48, 0.055);
  stamp(ax, 0.43, az + 0.057, 0.39, 0.42, '+z', [6, 389, 154, 116]);
  // U-shaped bicycle rack, scaled to the remaining right side of the entrance.
  for (const x of [1.82, 2.12]) {
    tube('steel', x, 0.18, 2.39, 0.022, 0.36, 'y', 8);
    tube('steel', x, 0.37, 2.39, 0.022, 0.30, 'z', 8);
  }
  tube('steel', 1.97, 0.50, 2.39, 0.022, 0.30, 'x', 8);

  function beam(x1, y1, x2, y2, z, width, depth, material) {
    const cx = (x1 + x2) / 2, cy = (y1 + y2) / 2, len = Math.hypot(x2 - x1, y2 - y1);
    const p = b(material, cx, cy, z, len, width, depth);
    transform(p, { rotZ: Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI, about: [cx, cy, z] });
    return p;
  }
  function streetBicycle(cx, z) {
    const rear = cx - 0.27, frontX = cx + 0.27, cy = 0.315, wheelR = 0.255;
    for (const x of [rear, frontX]) {
      tube('dark', x, cy, z, wheelR, 0.055, 'z', 12);
      tube('steel', x, cy, z + 0.032, wheelR * 0.78, 0.012, 'z', 12);
      tube('dark', x, cy, z + 0.040, 0.045, 0.025, 'z', 8);
      for (let i = 0; i < 4; i++) {
        const spoke = b('steel', x, cy, z + 0.048, wheelR * 1.42, 0.009, 0.008);
        transform(spoke, { rotZ: i * 45, about: [x, cy, z + 0.048] });
      }
    }
    const crank = [cx - 0.005, 0.33];
    beam(rear, cy, cx - 0.055, 0.62, z + 0.055, 0.035, 0.035, 'teal');
    beam(cx - 0.055, 0.62, frontX - 0.045, 0.62, z + 0.055, 0.035, 0.035, 'mint');
    beam(frontX - 0.045, 0.62, crank[0], crank[1], z + 0.055, 0.035, 0.035, 'teal');
    beam(crank[0], crank[1], rear, cy, z + 0.055, 0.035, 0.035, 'mint');
    beam(cx - 0.055, 0.62, crank[0], crank[1], z + 0.055, 0.035, 0.035, 'teal');
    beam(frontX - 0.045, 0.62, frontX, cy, z + 0.055, 0.035, 0.035, 'teal');
    beam(cx - 0.055, 0.62, cx - 0.11, 0.70, z + 0.055, 0.027, 0.03, 'steel');
    beam(cx - 0.23, 0.70, cx - 0.075, 0.70, z + 0.055, 0.04, 0.06, 'dark');
    beam(frontX, cy, frontX + 0.015, 0.69, z + 0.055, 0.028, 0.03, 'steel');
    beam(frontX - 0.10, 0.70, frontX + 0.12, 0.70, z + 0.055, 0.027, 0.03, 'dark');
    tube('steel', crank[0], crank[1], z + 0.06, 0.035, 0.07, 'z', 8);
    b('yellow', cx + 0.03, 0.86, z + 0.02, 0.10, 0.035, 0.04);
  }
  streetBicycle(-1.80, 2.39);

  // A pair of leafy ceramic planters tucked beside the display.
  function planter(x, z) {
    tube('pot', x, 0.15, z, 0.14, 0.28, 'y', 8);
    tube('trim', x, 0.29, z, 0.15, 0.045, 'y', 8);
    b('dark', x, 0.315, z, 0.22, 0.018, 0.22);
    tube('leaf', x, 0.51, z, 0.025, 0.42, 'y', 6);
    for (let i = 0; i < 5; i++) {
      const a = i * 72, rad = a * Math.PI / 180;
      const leaf = b(i % 2 ? 'mint' : 'leaf', x + Math.cos(rad) * 0.08, 0.47 + (i % 3) * 0.06, z + Math.sin(rad) * 0.07, 0.22, 0.06, 0.095);
      transform(leaf, { rotZ: (i % 2 ? -1 : 1) * 26, rotY: a, about: [x, 0.47, z] });
    }
  }
  planter(2.20, 2.37);

  // Side and rear windows, a service door, condenser, downpipes and discreet vents.
  function sideWindow(face, u, y, width, height) {
    const sign = face === '+x' || face === '+z' ? 1 : -1;
    const side = face.endsWith('x');
    const at = (offset) => side ? [sign * (shellW / 2 + offset), y, shellZ + u] : [u, y, sign * (shellD / 2 + offset)];
    const plane = at(0.025);
    b('dark', ...at(0), side ? 0.07 : width + 0.12, height + 0.12, side ? width + 0.12 : 0.07);
    decal(M.glass, ...plane, width, height, face);
    for (const du of [-width / 2 - 0.035, width / 2 + 0.035]) {
      const q = at(0.065);
      b('trim', side ? q[0] : q[0] + du, y, side ? q[2] + du : q[2], side ? 0.07 : 0.065, height + 0.09, side ? 0.065 : 0.07);
    }
    const q = at(0.065);
    b('trim', ...q, side ? 0.05 : width + 0.11, 0.055, side ? width + 0.11 : 0.05);
    b('white', side ? q[0] : q[0], y - height / 2 - 0.075, side ? q[2] : q[2], side ? 0.16 : width + 0.20, 0.08, side ? width + 0.20 : 0.18);
  }
  sideWindow('+x', 0.72, 1.52, 1.10, 0.82);
  sideWindow('-x', -0.58, 1.50, 0.96, 0.78);
  sideWindow('-z', -1.32, 1.50, 0.96, 0.80);
  sideWindow('-z', 0.10, 1.50, 0.96, 0.80);
  // Small rear service door and concrete threshold, not confused with the public front entrance.
  b('trim', 1.48, 1.13, -2.36, 0.92, 2.02, 0.07);
  b('teal', 1.48, 1.12, -2.385, 0.78, 1.90, 0.045);
  decal(M.glass, 1.48, 1.56, -2.412, 0.50, 0.72, '-z');
  b('steel', 1.72, 1.07, -2.424, 0.025, 0.24, 0.025);
  b('concrete', 1.48, 0.07, -2.44, 1.04, 0.14, 0.20);
  stamp(1.48, 2.17, -2.405, 0.62, 0.20, '-z', [255, 302, 254, 70]);

  // Side-mounted air conditioner and vertical drainpipe with simple wall clips.
  b('trim', 2.355, 1.93, -1.16, 0.15, 0.62, 0.72);
  b('white', 2.375, 1.94, -1.16, 0.12, 0.52, 0.62);
  tube('dark', 2.414, 1.94, -1.16, 0.17, 0.018, 'x', 10);
  tube('steel', 2.426, 1.94, -1.16, 0.055, 0.014, 'x', 8);
  for (const z of [-1.39, -1.27, -1.05, -0.93]) b('steel', 2.43, 1.94, z, 0.018, 0.025, 0.035);
  tube('teal', 2.35, 1.48, -2.28, 0.032, 2.55, 'y', 8);
  for (const y of [0.42, 1.42, 2.38]) b('steel', 2.39, y, -2.28, 0.055, 0.035, 0.12);
  // Rear service corner: sorting bins and a short staff bench make the back
  // elevation feel used without changing the original squat silhouette.
  for (const [x, colour] of [[-1.94, 'mint'], [-1.48, 'sky']]) {
    soft(colour === 'mint' ? 'mint' : 'teal', x, 0.37, -2.31, 0.34, 0.62, 0.34, 0.035);
    b('dark', x, 0.70, -2.31, 0.37, 0.07, 0.37);
    b('white', x, 0.46, -2.492, 0.16, 0.15, 0.014);
  }
  b('wood', -0.76, 0.50, -2.34, 1.02, 0.075, 0.34);
  for (const x of [-1.18, -0.34]) b('steel', x, 0.28, -2.34, 0.055, 0.42, 0.055);
  b('wood', -0.76, 0.77, -2.49, 1.02, 0.12, 0.06);
  b('wood', -0.76, 0.92, -2.49, 1.02, 0.08, 0.06);
  // A pair of very low vent cowls sit on the back roof slope without changing the height.
  for (const x of [-1.20, -0.70]) {
    tube('steel', x, 3.255, -2.18, 0.075, 0.15, 'y', 8);
    tube('navy', x, 3.3175, -2.18, 0.12, 0.025, 'y', 8);
  }

  return {
    materials,
    textures: [
      await plasterTexture(P.cream, { size: 256, seed: 19 }),
      await roofTexture(P.navy, { size: 256, rows: 5, seed: 47 }),
      await brickTexture(P.clay, { size: 256, rows: 10, mortar: P.sand, seed: 53 }),
      await concreteTexture(P.warmGrey, { size: 128, joint: 0.5, seed: 59 }),
      await glassTexture({ tint: P.sky, curtain: P.ivory, seed: 61, size: 128 }),
      signAndDisplays,
    ],
    bake: { rays: 48, far: 1.0, strength: 0.46 },
  };
}
