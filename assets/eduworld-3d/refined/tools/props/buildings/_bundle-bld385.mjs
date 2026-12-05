import { box, cylinder, decal, transform, allParts, svgTexture } from '../../kit.mjs';

const rgb = c => [...c.map(v => v / 255), 1];
const norm = v => { const d = Math.hypot(...v) || 1; return v.map(n => n / d); };
const soft = { seg: 1, res: 10 };

function face(material, points, direction) {
  const a = points[1].map((v, k) => v - points[0][k]);
  const b = points[2].map((v, k) => v - points[0][k]);
  const n = direction || norm([a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]);
  const indices = [];
  for (let i = 1; i < points.length - 1; i++) indices.push(0, i, i + 1);
  const part = { material, positions: points.flat(), normals: points.flatMap(() => n),
    uvs: points.flatMap(p => [p[0], p[1] + p[2]]), indices,
    box: { min: [0, 1, 2].map(k => Math.min(...points.map(p => p[k]))), max: [0, 1, 2].map(k => Math.max(...points.map(p => p[k]))) } };
  allParts().push(part);
  return part;
}

function atlasLabel(material, rect, x, y, z, w, h, facing = '+z', tw = 512, th = 512) {
  const part = decal(material, x, y, z, w, h, facing), [u, v, rw, rh] = rect;
  part.uvs = [u / tw, (v + rh) / th, (u + rw) / tw, (v + rh) / th,
    (u + rw) / tw, v / th, u / tw, v / th];
  return part;
}

function artTextures() {
  const sign = (y, bg, accent, title, sub, seal) => `<g transform="translate(0 ${y})">
    <rect width="512" height="128" fill="${bg}"/><path d="M0 8h512M0 120h512" stroke="${accent}" stroke-width="5"/>
    <path d="M20 22h70v84H20z" fill="${accent}"/><circle cx="55" cy="64" r="22" fill="${bg}"/><path d="m48 49 25 15-25 15z" fill="#fff3d1"/>
    <text x="112" y="65" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="37" fill="#fff4d6">${title}</text>
    <text x="114" y="98" font-family="WenQuanYi Zen Hei" font-size="18" letter-spacing="2" fill="${accent}">${sub}</text>
    <text x="477" y="75" text-anchor="end" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="17" fill="#fff4d6">${seal}</text>
  </g>`;
  const signs = [
    sign(0, '#174b49', '#d8b66d', '한결 시네마', 'MULTIPLEX · 1—5관', 'H'),
    sign(128, '#3f293e', '#e8a96f', '한결 시네마', 'PREMIUM SCREEN · 1—7관', 'H'),
    sign(256, '#253d58', '#e1a47f', '별숲 독립극장', 'INDEPENDENT FILM HOUSE', '별'),
    sign(384, '#5a3038', '#e8c17c', '별숲 독립극장', '작은 영화, 깊은 여운', '별'),
  ].join('');
  const signSheet = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${signs}</svg>`;

  const poster = (x, y, bg, sun, title, subtitle, scene) => `<g transform="translate(${x} ${y})">
    <rect width="128" height="256" fill="${bg}"/><rect x="7" y="7" width="114" height="242" rx="3" fill="none" stroke="#f5dfb4" stroke-width="3"/>
    ${scene === 0
      ? `<circle cx="84" cy="75" r="34" fill="${sun}"/><path d="M12 177 55 112l25 35 18-23 24 53v47H12z" fill="#315e61"/><path d="M12 197 51 153l23 24 25-36 23 26v39H12z" fill="#d89462"/>`
      : `<circle cx="64" cy="91" r="43" fill="${sun}"/><path d="M20 156h88v53H20z" fill="#edd9bd"/><path d="M31 167h66v3H31zm0 10h58v3H31zm0 10h62v3H31z" fill="#765c56"/>`}
    <text x="64" y="222" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-weight="bold" font-size="18" fill="#fff4d6">${title}</text>
    <text x="64" y="239" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="10" fill="#f3d7ac">${subtitle}</text>
  </g>`;
  const posters = [
    poster(0, 0, '#254f5c', '#e4ad64', '달빛 여행', '오늘의 상영', 0),
    poster(128, 0, '#462f49', '#e78068', '우리의 계절', 'SCREEN 02', 0),
    poster(256, 0, '#243c58', '#e9b57c', '바람의 편지', '작은 영화제', 1),
    poster(384, 0, '#583440', '#efc786', '골목의 오후', '독립 신작', 1),
  ].join('');
  return Promise.all([
    svgTexture(signSheet, 512, 512),
    svgTexture(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">${posters}</svg>`, 512, 256),
  ]);
}

function buildingForm(row) {
  const B = row.short.includes('-b-'), indie = row.short.includes('-03-');
  const { w, d, h, entrance: e } = row, halfW = w / 2, halfD = d / 2;
  const eave = 3.52, bodyFront = e.z - 1.30, bodyBack = -halfD + .19;
  const bodyW = w - .34, lobbyW = B ? 4.48 : 3.72, lobbyD = e.z - bodyFront + .10;
  const lobbyBack = bodyFront - .05, lobbyFront = e.z + .05, lobbyZ = (lobbyBack + lobbyFront) / 2;
  return { B, indie, w, d, h, halfW, halfD, e, eave, bodyFront, bodyBack, bodyW, lobbyW, lobbyD,
    lobbyBack, lobbyFront, lobbyZ, sideX: bodyW / 2, rearZ: bodyBack };
}

function hipRoof(M, f) {
  const { halfW: x, halfD: z, eave: y0, h, w } = f, ridgeX = x - .82;
  face(M.roof, [[-ridgeX, h, 0], [ridgeX, h, 0], [x, y0, z], [-x, y0, z]]);
  face(M.roof, [[ridgeX, h, 0], [-ridgeX, h, 0], [-x, y0, -z], [x, y0, -z]]);
  face(M.roof, [[ridgeX, h, 0], [x, y0, z], [x, y0, -z]], [1, 0, 0]);
  face(M.roof, [[-ridgeX, h, 0], [-x, y0, -z], [-x, y0, z]], [-1, 0, 0]);
  // Narrow eave lips give the smooth, low hip roof a clean finished edge.
  box(M.roof, 0, y0 - .045, z - .035, w, .09, .07);
  box(M.roof, 0, y0 - .045, -z + .035, w, .09, .07);
  box(M.roof, x - .035, y0 - .045, 0, .07, .09, f.d - .12);
  box(M.roof, -x + .035, y0 - .045, 0, .07, .09, f.d - .12);
}

function barrelRoof(M, f) {
  const { halfW: x, halfD: z, eave: y0, h } = f, segments = 24;
  const profile = Array.from({ length: segments + 1 }, (_, i) => {
    const px = -x + (2 * x * i) / segments;
    return [px, y0 + (h - y0) * Math.sqrt(Math.max(0, 1 - (px / x) ** 2))];
  });
  for (let i = 0; i < segments; i++) {
    const [x0, y1] = profile[i], [x1, y2] = profile[i + 1];
    face(M.roof, [[x0, y1, z], [x0, y1, -z], [x1, y2, -z], [x1, y2, z]]);
  }
  // Curved end cheeks preserve the original closed, arched gable ends.
  for (const end of [-1, 1]) {
    const points = profile.map(([px, py]) => [px, py, end * z]);
    const center = [0, y0 + (h - y0) * .32, end * z];
    for (let i = 0; i < points.length - 1; i++) {
      const tri = end > 0 ? [center, points[i], points[i + 1]] : [center, points[i + 1], points[i]];
      face(M.wall, tri, [0, 0, end]);
    }
  }
  box(M.roof, -x + .035, y0 - .045, 0, .07, .09, f.d - .1);
  box(M.roof, x - .035, y0 - .045, 0, .07, .09, f.d - .1);
}

function shell(M, f) {
  const bodyD = f.bodyFront - f.bodyBack;
  box(M.wall, 0, f.eave / 2, (f.bodyFront + f.bodyBack) / 2, f.bodyW, f.eave, bodyD, { res: .75 });
  box(M.foundation, 0, .09, (f.bodyFront + f.bodyBack) / 2, f.bodyW + .10, .18, bodyD + .1);
  if (f.B) barrelRoof(M, f); else hipRoof(M, f);
  // A projecting, enclosed entrance lobby leaves the original roof and shell massing intact.
  box(M.wall, f.e.x, 1.48, f.lobbyZ, f.lobbyW, 2.96, f.lobbyD, { res: .6 });
  box(M.foundation, f.e.x, .09, f.lobbyZ, f.lobbyW + .10, .18, f.lobbyD + .06);
  // Cream parapet caps the small entrance block, separate from the main roof.
  box(M.trim, f.e.x, 2.96, f.lobbyZ, f.lobbyW + .12, .14, f.lobbyD + .12);
  for (const s of [-1, 1]) box(M.trim, f.e.x + s * (f.lobbyW / 2 + .015), 3.075, f.lobbyZ,
    .07, .12, f.lobbyD + .10);
}

function panelSign(M, f) {
  const { e, B, lobbyFront, lobbyW } = f, width = B ? 2.62 : 2.48, z = lobbyFront + .055;
  const signIndex = (f.indie ? 2 : 0) + Number(B);
  box(M.signFrame, e.x, 2.83, z - .035, width + .10, .52, .08);
  atlasLabel(M.marquee, [0, signIndex * 128, 512, 128], e.x, 2.83, z + .010, width, .44);
  for (const s of [-1, 1]) box(M.brass, e.x + s * (width / 2 + .025), 2.49, lobbyFront + .015, .045, .24, .045);
}

function doorAndFrontWindows(M, f) {
  const { e, B, indie, lobbyFront } = f, z = lobbyFront + .012;
  const doorW = B ? 1.04 : .96, doorH = 1.98, doorY = 1.13;
  // Dark leaf, recessed glass lights, brass push-bar and a properly grounded threshold.
  box(M.doorFrame, e.x, doorY, z - .018, doorW + .18, doorH + .16, .09);
  box(M.door, e.x, doorY, z + .032, doorW, doorH, .055);
  box(M.glass, e.x, 1.60, z + .064, .48, .68, .012);
  box(M.doorInset, e.x, .93, z + .065, .70, .06, .012);
  box(M.brass, e.x, 1.18, z + .073, .76, .035, .025);
  box(M.brass, e.x + doorW * .33, 1.06, z + .083, .035, .20, .03);
  for (const dx of [-.38, -.19, 0, .19, .38]) box(M.doorInset, e.x + dx, .60, z + .066, .022, .16, .014);
  box(M.foundation, e.x, .07, f.lobbyFront + .10, 1.42, .14, .35);
  box(M.trim, e.x, .145, f.lobbyFront + .10, 1.28, .06, .26);
  box(M.dark, e.x, .18, f.lobbyFront + .10, 1.10, .012, .20);

  const offset = B ? 1.39 : 1.20, winW = B ? .94 : .82, winH = 1.36, winY = 1.58;
  for (const side of [-1, 1]) {
    const x = e.x + side * offset;
    // The colored pane sits a few centimetres behind the projecting ivory surround.
    box(M.windowGlass, x, winY, lobbyFront + .018, winW - .12, winH - .12, .018);
    box(M.curtain, x - side * (winW * .29), winY, lobbyFront + .035, .10, winH - .19, .018);
    box(M.curtain, x + side * (winW * .29), winY, lobbyFront + .035, .10, winH - .19, .018);
    for (const dx of [-1, 1]) box(M.trim, x + dx * (winW / 2 - .035), winY, lobbyFront + .075,
      .07, winH, .09);
    for (const dy of [-1, 1]) box(M.trim, x, winY + dy * (winH / 2 - .035), lobbyFront + .075,
      winW - .06, .07, .09);
    box(M.trim, x, winY, lobbyFront + .084, .035, winH - .10, .018);
    box(M.trim, x, winY - .08, lobbyFront + .084, winW - .10, .03, .018);
    box(M.foundation, x, .85, lobbyFront + .11, winW + .12, .10, .18);
  }

  // Two film posters are mounted on the exposed main-façade piers, not over glass.
  const posterX = e.x + (B ? 1 : -1) * (f.lobbyW / 2 + .39), posterW = .55, posterH = .84;
  const posterZ = f.bodyFront + .055;
  box(M.signFrame, posterX, 2.19, posterZ - .02, posterW + .08, posterH + .08, .05);
  const posterIndex = (f.indie ? 2 : 0) + Number(B);
  atlasLabel(M.poster, [posterIndex * 128, 0, 128, 256], posterX, 2.19, posterZ + .010, posterW, posterH);
  // Small ticket-hours plaque and warm sconce sit close to the entry jamb.
  box(M.signFrame, e.x - .67, 1.95, lobbyFront + .078, .42, .18, .035);
  box(M.marquee, e.x - .67, 1.95, lobbyFront + .100, .34, .105, .008);
  box(M.dark, e.x + .68, 2.12, lobbyFront + .07, .12, .19, .10);
  box(M.lamp, e.x + .68, 2.12, lobbyFront + .13, .075, .105, .018);
  box(M.dark, e.x + .68, 2.245, lobbyFront + .08, .18, .025, .12);
  // Doorstep lights set into the canopy soffit.
  for (const dx of [-.54, .54]) {
    box(M.dark, e.x + dx, 2.39, f.halfD - .17, .12, .035, .12);
    box(M.lamp, e.x + dx, 2.365, f.halfD - .17, .075, .012, .075);
  }
  if (indie) box(M.signFrame, e.x, 2.53, lobbyFront + .083, .36, .12, .025);
}

function canopy(M, f) {
  const { e, B, lobbyW, halfD } = f, width = lobbyW + .08;
  const depth = Math.min(.92, halfD - e.z + .56), frontZ = halfD - .035;
  const centerZ = frontZ - depth / 2;
  box(M.canopy, e.x, 2.38, centerZ, width, .16, depth);
  box(M.canopyEdge, e.x, 2.285, frontZ - .015, width, .045, .04);
  // Two slender timber supports preserve the recognizable projecting cinema canopy.
  const postX = Math.min(width / 2 - .20, B ? 2.02 : 1.70);
  for (const side of [-1, 1]) {
    box(M.post, e.x + side * postX, 1.20, frontZ - .10, .11, 2.28, .11);
    box(M.trim, e.x + side * postX, 2.35, frontZ - .10, .15, .08, .15);
  }
  // A thin cream rail echoes the original perimeter coping without becoming a second canopy.
  for (const side of [-1, 1]) box(M.trim, e.x + side * (width / 2 - .02), 2.70,
    centerZ, .075, .10, depth + .04);
  box(M.trim, e.x, 2.70, frontZ - .04, width, .10, .075);
  // The roof has a compact, low exhaust box near its rear, tilted to rest on the roof plane.
  if (!B) {
    const z = -f.halfD * .43, surfaceY = f.eave + (f.h - f.eave) * (1 - Math.abs(z) / f.halfD);
    const part = box(M.vent, 0, 0, 0, .62, .25, .48);
    transform(part, { rotX: -Math.atan((f.h - f.eave) / f.halfD) * 180 / Math.PI,
      move: [-.55, surfaceY + .105, z] });
    for (const dz of [-.15, 0, .15]) box(M.dark, -.55, surfaceY + .235, z + dz, .38, .018, .018);
  } else {
    const x = f.halfW * .82, surfaceY = f.eave + (f.h - f.eave) * Math.sqrt(1 - .82 ** 2);
    const angle = -Math.atan((f.h - f.eave) * .82 / (f.halfW * Math.sqrt(1 - .82 ** 2))) * 180 / Math.PI;
    const part = box(M.vent, 0, 0, 0, .46, .22, .52);
    transform(part, { rotZ: angle, move: [x, surfaceY + .09, -f.halfD * .44] });
    for (let i = -1; i <= 1; i++) box(M.dark, x + i * .10, surfaceY + .19, -f.halfD * .44,
      .025, .012, .34);
  }
}

function sideWindow(M, xWall, y, z, w, h, facing) {
  const xSign = facing === '+x' ? 1 : -1, glassX = xWall + xSign * .026, frameX = xWall + xSign * .072;
  box(M.windowGlass, glassX, y, z, .022, h - .12, w - .12);
  for (const s of [-1, 1]) {
    box(M.trim, frameX, y, z + s * (w / 2 - .035), .085, h, .07);
    box(M.trim, frameX, y + s * (h / 2 - .035), z, .085, .07, w - .12);
    box(M.curtain, xWall + xSign * .035, y, z + s * (w * .27), .018, h - .20, .09);
  }
  box(M.trim, frameX + xSign * .012, y, z, .022, h - .1, .035);
  box(M.trim, frameX + xSign * .012, y - .05, z, .022, .03, w - .12);
  box(M.foundation, xWall + xSign * .07, y - h / 2 - .035, z, .14, .07, w + .08);
}

function utilities(M, f) {
  const rear = f.bodyBack, { eave, sideX, halfW, halfD } = f;
  const count = f.B ? 2 : 3;
  for (const side of [-1, 1]) {
    const xWall = side * sideX;
    for (let i = 0; i < count; i++) {
      const z0 = rear + .75, z1 = f.bodyFront - (f.B ? .75 : .70);
      const z = z0 + i * ((z1 - z0) / Math.max(1, count - 1));
      sideWindow(M, xWall, 2.15, z, f.B ? 1.05 : .88, .92, side > 0 ? '+x' : '-x');
    }
    // A compact split-system condenser sits on short wall brackets.
    const acZ = rear + .62, acY = 1.30, fx = xWall + side * .075;
    for (const dz of [-.28, .28]) box(M.dark, xWall + side * .035, acY - .36, acZ + dz, .08, .05, .07);
    box(M.vent, xWall + side * .058, acY, acZ, .12, .62, .76);
    box(M.dark, fx, acY, acZ, .02, .40, .53);
    cylinder(M.trim, fx + side * .017, acY, acZ, .17, .025, { axis: 'x', seg: 12, res: 12 });
    cylinder(M.dark, fx + side * .032, acY, acZ, .115, .018, { axis: 'x', seg: 12, res: 12 });
    for (let i = -2; i <= 2; i++) box(M.trim, fx + side * .045, acY + i * .055, acZ, .015, .016, .34);
    // Rainwater downpipe and lower shoe stay within the roof outline.
    const px = side * (halfW - .21), pz = rear + .19;
    cylinder(M.pipe, px, eave / 2, pz, .035, eave, { seg: 8, res: 12 });
    for (const y of [.55, 1.75, 2.95]) box(M.trim, px, y, pz + .04, .09, .045, .045);
    box(M.pipe, px, .09, pz + .04, .10, .12, .12);
  }
  // Low twin gutter lines finish both eaves while staying flush with the roof edge.
  for (const side of [-1, 1]) box(M.trim, side * (halfW - .12), eave - .09, 0, .08, .08, f.d - .28);
  // A rear cinema service panel.
  box(M.signFrame, .15, 1.18, rear - .035, .72, .42, .055);
  box(M.door, .15, 1.18, rear - .068, .62, .32, .015);
  for (let i = 0; i < 4; i++) box(M.brass, -.08 + i * .15, 1.18, rear - .080, .025, .25, .012);
  // A small raised 12-3 street-number plate, face-mounted on the right wall.
  const nx = sideX + .045, nz = rear + 1.35, ny = .97;
  box(M.signFrame, nx, ny, nz, .035, .29, .73);
  box(M.trim, nx + .021, ny, nz, .012, .23, .66);
  const glyphs = [nz + .18, nz, nz - .18];
  const segments = [
    [[-.07, 0, .080, .018], [.07, 0, .080, .018], [0, .09, .018, .09], [0, -.09, .018, .09], [-.07, .09, .080, .018], [.07, -.09, .080, .018]],
    [[-.07, -.09, .080, .018], [0, .09, .018, .09], [0, -.09, .018, .09]],
    [[-.07, .09, .080, .018], [0, 0, .018, .09], [0, -.09, .018, .09], [.07, -.09, .080, .018]],
  ];
  for (let g = 0; g < glyphs.length; g++) for (const [dz, dy, lz, hy] of segments[g])
    box(M.doorInset, nx + .031, ny + dy, glyphs[g] + dz, .012, hy, lz);
  box(M.doorInset, nx + .031, ny, nz - .09, .012, .025, .055);
}

function streetLife(M, f) {
  const { e, B, lobbyW, bodyFront, halfD } = f;
  // Two small lidded recycling bins at the left edge of the entrance apron.
  const binX = e.x - lobbyW / 2 - .34, binZ = bodyFront + .72;
  for (let i = 0; i < 2; i++) {
    const x = binX - i * .34;
    box(M.bin, x, .39, binZ, .27, .70, .32);
    box(M.dark, x, .755, binZ, .31, .07, .36);
    box(i ? M.lamp : M.trim, x, .47, binZ + .166, .14, .18, .014);
    box(M.dark, x, .17, binZ + .166, .19, .025, .015);
  }
  // A timber bench, planter and compact bicycle loop occupy the right-hand margin.
  const bx = e.x + lobbyW / 2 + .78, bz = bodyFront + .75;
  for (const s of [-1, 1]) {
    box(M.dark, bx + s * .45, .24, bz, .07, .46, .32);
    box(M.dark, bx + s * .45, .61, bz - .12, .045, .5, .05);
  }
  for (let i = 0; i < 3; i++) box(M.wood, bx, .47, bz - .09 + i * .09, 1.12, .055, .08);
  for (let i = 0; i < 2; i++) box(M.wood, bx, .62 + i * .12, bz - .12, 1.12, .07, .035);
  const plantX = e.x + lobbyW / 2 + .20, plantZ = bodyFront + .72;
  for (const dz of [-.20, .20]) {
    cylinder(M.pot, plantX, .20, plantZ + dz, .18, .38, { seg: 8, res: 12 });
    cylinder(M.trim, plantX, .40, plantZ + dz, .19, .035, { seg: 8, res: 12 });
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3, lx = plantX + Math.cos(a) * .07, lz = plantZ + dz + Math.sin(a) * .07;
      box(M.leaf, lx, .62, lz, .045, .43, .05);
      cylinder(i % 2 ? M.leaf : M.leafLight, lx, .77, lz, .115, .20, { seg: 6, res: 12 });
    }
  }
  const rackX = e.x + lobbyW / 2 + .18, rackZ = bodyFront + .26;
  for (const dx of [-.19, .19]) {
    cylinder(M.pipe, rackX + dx, .29, rackZ, .024, .58, { seg: 8, res: 12 });
    cylinder(M.pipe, rackX + dx, .58, rackZ, .024, .38, { axis: 'z', seg: 8, res: 12 });
  }
  box(M.trim, e.x, .055, Math.min(halfD - .13, e.z + .24), 1.52, .11, .28);
}

function makeMaterials(f) {
  const materials = [], M = {};
  const add = (name, color) => M[name] = materials.push({ name, color }) - 1;
  const wall = f.B ? [.96, .885, .70, 1] : [.94, .86, .68, 1];
  add('warm cream plaster', wall);
  add('arched end plaster', wall);
  add('ivory trim', [.96, .92, .82, 1]);
  add('cut stone foundation', [.59, .52, .40, 1]);
  add('smooth slate roof', [.122, .178, .202, 1]);
  add('clear jade glazing', [.24, .66, .59, 1]);
  add('deep cinema door', f.indie ? (f.B ? [.25, .09, .15, 1] : [.14, .12, .25, 1]) : (f.B ? [.10, .14, .25, 1] : [.075, .22, .20, 1]));
  add('dark door inset', f.indie ? [.08, .075, .14, 1] : [.045, .11, .12, 1]);
  add('olive canopy', f.B ? [.26, .34, .13, 1] : [.32, .42, .20, 1]);
  add('canopy edge', f.B ? [.21, .29, .12, 1] : [.26, .36, .16, 1]);
  add('marquee backing', f.indie ? (f.B ? [.32, .13, .15, 1] : [.13, .20, .31, 1]) : (f.B ? [.23, .16, .23, 1] : [.10, .25, .24, 1]));
  add('warm brass', [.72, .48, .17, 1]);
  add('dark iron', rgb([74, 78, 75]));
  add('painted steel equipment', f.B ? [.46, .49, .47, 1] : [.50, .51, .46, 1]);
  add('rainwater pipe', f.B ? [.27, .38, .29, 1] : [.32, .43, .31, 1]);
  add('soft curtain', f.indie ? (f.B ? [.78, .51, .45, 1] : [.72, .56, .70, 1]) : (f.B ? [.70, .60, .73, 1] : [.78, .60, .49, 1]));
  add('golden lamp', [.98, .77, .37, 1]);
  add('wood bench', f.B ? [.48, .29, .17, 1] : [.60, .40, .23, 1]);
  add('planter ceramic', f.indie ? [.61, .35, .34, 1] : [.39, .50, .36, 1]);
  add('leaf green', [.25, .43, .24, 1]);
  add('leaf light', [.43, .59, .30, 1]);
  add('recycling bin', f.B ? [.20, .36, .39, 1] : [.30, .43, .38, 1]);
  add('roof ventilator', [.56, .57, .52, 1]);
  add('poster atlas', [1, 1, 1, 1]);
  materials[materials.length - 1].texture = 1;
  add('marquee atlas', [1, 1, 1, 1]);
  materials[materials.length - 1].texture = 0;
  return { materials, M };
}

function verifyBounds(row) {
  const solids = allParts().filter(p => !p.decal);
  const min = [0, 1, 2].map(k => Math.min(...solids.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...solids.map(p => p.box.max[k])));
  const expectedMin = [-row.w / 2, 0, -row.d / 2], expectedMax = [row.w / 2, row.h, row.d / 2];
  for (let k = 0; k < 3; k++) {
    if (Math.abs(min[k] - expectedMin[k]) > .003 || Math.abs(max[k] - expectedMax[k]) > .003)
      throw new Error(`Cinema bounds axis ${k}: ${min[k]}..${max[k]} expected ${expectedMin[k]}..${expectedMax[k]}`);
  }
}

export default async function makeCinema(row) {
  const f = buildingForm(row), { materials, M } = makeMaterials(f);
  shell(M, f);
  doorAndFrontWindows(M, f);
  panelSign(M, f);
  canopy(M, f);
  utilities(M, f);
  streetLife(M, f);
  verifyBounds(row);
  return { materials, textures: await artTextures(), bake: { strength: .15 } };
}
