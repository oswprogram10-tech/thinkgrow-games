// 플라워 가든 숍: retain the two-storey mint shop, clay hip roof, glazed roof lantern,
// sunflower silhouette, and the original right-hand timber flower pergola.
import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import {
  PALETTE as P, WOODS, plasterTexture, roofTexture, woodTexture,
  glassTexture, brickTexture, drawing,
} from '../../style.mjs';

// glTF factors are linear; the shared palette and procedural image pixels are sRGB.
const rgb = (c, k = 1) => [...c.map(v => {
  const s = v * k / 255;
  return s <= .04045 ? s / 12.92 : ((s + .055) / 1.055) ** 2.4;
}), 1];
const ink = (c, k = 1) => `rgb(${c.map(v => Math.round(v * k)).join(',')})`;
const font = 'WenQuanYi Zen Hei';
const cheap = { seg: 1, res: 8 };
const tube = { seg: 8, res: 8 };

function mesh(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

// Smooth-normal octahedra give leaves and petals a softly folded silhouette for six points.
function leaf(mat, x, y, z, w, h, d, rotZ = 0, rotY = 0) {
  const offsets = [[-w / 2, 0, 0], [w / 2, 0, 0], [0, -h / 2, 0],
    [0, h / 2, 0], [0, 0, -d / 2], [0, 0, d / 2]];
  const normals = [[-1, 0, 0], [1, 0, 0], [0, -1, 0], [0, 1, 0], [0, 0, -1], [0, 0, 1]];
  const p = mesh(mat, offsets.flatMap(v => [x + v[0], y + v[1], z + v[2]]), normals.flat(),
    [0, .5, 1, .5, .5, 1, .5, 0, 0, 0, 1, 1],
    [0, 5, 3, 3, 5, 1, 1, 5, 2, 2, 5, 0, 3, 4, 0, 1, 4, 3, 2, 4, 1, 0, 4, 2]);
  return transform(p, { rotZ, rotY, about: [x, y, z] });
}

// A real four-sided hip, with a short flat crown hidden beneath the glazed lantern.
function hip(mat, cx, cz, w, d, bottom, top, crownW, crownD) {
  const ring = (ww, dd, yy) => [[-ww / 2, yy, dd / 2], [ww / 2, yy, dd / 2],
    [ww / 2, yy, -dd / 2], [-ww / 2, yy, -dd / 2]].map(p => [p[0] + cx, p[1], p[2] + cz]);
  const outer = ring(w, d, bottom), inner = ring(crownW, crownD, top);
  const positions = [], normals = [], uvs = [], indices = [];
  for (let side = 0; side < 4; side++) {
    const a = outer[side], b = outer[(side + 1) % 4], c = inner[(side + 1) % 4], e = inner[side];
    const ab = b.map((v, k) => v - a[k]), ae = e.map((v, k) => v - a[k]);
    const n = [ab[1] * ae[2] - ab[2] * ae[1], ab[2] * ae[0] - ab[0] * ae[2], ab[0] * ae[1] - ab[1] * ae[0]];
    const length = Math.hypot(...n); n.forEach((v, k) => { n[k] = v / length; });
    const base = positions.length / 3, divisions = 3;
    for (let j = 0; j <= divisions; j++) for (let i = 0; i <= divisions; i++) {
      const u = i / divisions, v = j / divisions;
      const p = a.map((_, k) => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (e[k] * (1 - u) + c[k] * u) * v);
      positions.push(...p); normals.push(...n);
      uvs.push((side % 2 ? p[2] : p[0]) / 1.5, Math.hypot(top - bottom, (w - crownW) / 2) * v / 1.5);
    }
    for (let j = 0; j < divisions; j++) for (let i = 0; i < divisions; i++) {
      const k = base + j * (divisions + 1) + i;
      indices.push(k, k + 1, k + divisions + 2, k, k + divisions + 2, k + divisions + 1);
    }
  }
  return mesh(mat, positions, normals, uvs, indices);
}

// Every illustrated surface shares one opaque atlas. Its large Korean shop sign is 512 px wide.
function atlasSvg() {
  const c = name => ink(P[name]);
  const text = (x, y, value, size, color = 'charcoal', extra = '') =>
    `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" fill="${c(color)}" ${extra}>${value}</text>`;
  const flower = (x, y, r, color) => Array.from({ length: 5 }, (_, i) => {
    const a = i * Math.PI * 2 / 5;
    return `<circle cx="${x + Math.sin(a) * r * .64}" cy="${y + Math.cos(a) * r * .64}" r="${r * .56}" fill="${c(color)}"/>`;
  }).join('') + `<circle cx="${x}" cy="${y}" r="${r * .28}" fill="${c('butter')}"/>`;
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${c('cream')}"/>`;
  // Main sign: [0, 0, 512, 104].
  svg += `<rect x="3" y="3" width="506" height="98" rx="12" fill="${c('teal')}"/><rect x="9" y="9" width="494" height="86" rx="9" fill="${c('ivory')}"/>`;
  svg += flower(43, 44, 18, 'blush') + `<path d="M43 59v23m0-8q-22-16-21-3m21-4q22-16 21-3" fill="none" stroke="${c('sage')}" stroke-width="5"/>`;
  svg += text(280, 58, '플라워 가든 숍', 43, 'charcoal', 'text-anchor="middle" font-weight="bold"');
  svg += text(280, 83, '꽃다발 · 식물 · 작은 선물', 18, 'teal', 'text-anchor="middle"');
  // Shop-window scene: [0, 112, 256, 304], opaque reflected glass and illustrated goods.
  svg += `<rect x="0" y="112" width="256" height="192" fill="${c('sky')}"/><rect x="8" y="126" width="240" height="170" fill="${c('cream')}"/>`;
  svg += `<rect x="16" y="128" width="224" height="23" fill="${c('mint')}"/>`;
  for (const yy of [203, 273]) {
    svg += `<rect x="16" y="${yy}" width="224" height="9" rx="2" fill="${ink(WOODS.oak.base)}"/>`;
    for (let i = 0; i < 5; i++) {
      const x = 36 + i * 46, y = yy - 9;
      svg += `<path d="M${x - 11} ${y - 18}h22l-4 25h-14Z" fill="${c(i % 2 ? 'clay' : 'ivory')}"/><path d="M${x} ${y - 17}v-28m0 16q-18-14-17-3m17-2q18-17 18-5" fill="none" stroke="${c('sage')}" stroke-width="5"/>`;
      svg += flower(x - 7, y - 44, 10, ['blush', 'butter', 'lilac', 'peach', 'mint'][i]);
      svg += flower(x + 8, y - 37, 8, ['butter', 'peach', 'blush', 'lilac', 'butter'][i]);
    }
  }
  svg += `<path d="M9 115h28L8 251V191l30-76h22L9 287Z" fill="${c('white')}" opacity=".26"/><path d="M225 113h23v178h-10Z" fill="${c('ivory')}" opacity=".55"/>`;
  // A-frame florist board: [272, 112, 400, 304].
  svg += `<rect x="272" y="112" width="128" height="192" rx="7" fill="${c('teal')}"/><rect x="279" y="119" width="114" height="178" rx="4" fill="none" stroke="${c('ivory')}" stroke-width="2"/>`;
  svg += text(336, 151, '오늘의 꽃', 23, 'ivory', 'text-anchor="middle"');
  svg += flower(335, 193, 22, 'blush');
  svg += `<path d="M335 211v22m0-5q-24-17-25-4m25-4q23-17 24-5" stroke="${c('sage')}" stroke-width="5" fill="none"/>`;
  svg += text(336, 260, '꽃다발', 20, 'ivory', 'text-anchor="middle"');
  svg += text(336, 284, '15,000원', 18, 'butter', 'text-anchor="middle"');
  // Open plaque [408,112,512,176], address [408,184,512,240], AC fan [408,248,512,352].
  svg += `<rect x="408" y="112" width="104" height="64" rx="8" fill="${c('ivory')}"/>` + text(460, 153, '영업중', 27, 'teal', 'text-anchor="middle"');
  svg += `<rect x="408" y="184" width="104" height="56" rx="6" fill="${c('navy')}"/>` + text(460, 224, '12-3', 31, 'ivory', 'text-anchor="middle"');
  svg += `<rect x="408" y="248" width="104" height="104" fill="${c('ivory')}"/><circle cx="460" cy="300" r="45" fill="${c('steel')}"/>`;
  for (let r = 8; r < 46; r += 7) svg += `<circle cx="460" cy="300" r="${r}" fill="none" stroke="${c('warmGrey')}" stroke-width="2"/>`;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    svg += `<path d="M460 300l${Math.cos(a) * 43} ${Math.sin(a) * 43}" stroke="${c('warmGrey')}" stroke-width="2"/>`;
  }
  svg += `<circle cx="460" cy="300" r="7" fill="${c('charcoal')}"/>`;
  // Side service placard and plant-pot tags.
  svg += `<rect x="0" y="320" width="256" height="64" rx="8" fill="${c('ivory')}"/>`;
  svg += text(128, 361, '꽃과 함께하는 하루', 25, 'teal', 'text-anchor="middle"');
  svg += `<rect x="272" y="320" width="128" height="56" fill="${c('cream')}"/>` + text(336, 356, '분갈이', 25, 'charcoal', 'text-anchor="middle"');
  // Glass-fronted vestibule display [0,392,256,120]: larger pots, shelves and reflections.
  svg += `<rect x="0" y="392" width="256" height="120" fill="${c('sky')}"/><rect x="9" y="399" width="238" height="105" fill="${c('cream')}"/><rect x="10" y="488" width="236" height="10" fill="${ink(WOODS.oak.base)}"/>`;
  for (let i = 0; i < 4; i++) {
    const x = 38 + i * 60, yy = 462 - (i % 2) * 8;
    svg += `<path d="M${x - 18} ${yy}h36l-6 26h-24Z" fill="${c(i % 2 ? 'clay' : 'teal')}"/><path d="M${x} ${yy}v-37m0 21q-24-27-25-7m25-5q27-26 27-5" stroke="${c('sage')}" stroke-width="7" fill="none"/>`;
    svg += flower(x, yy - 40, 15, i % 2 ? 'butter' : 'blush');
  }
  svg += `<path d="M20 394h21L1 505v-56Zm171 0h16l-40 118h-17Z" fill="${c('white')}" opacity=".32"/>`;
  return svg + '</svg>';
}

export default async function make(row) {
  const materials = [], textures = [], M = {};
  const solid = (name, color, k = 1) => { M[name] = materials.push({ name, color: rgb(color, k) }) - 1; };
  const tex = async (name, promise) => {
    const texture = textures.push(await promise) - 1;
    M[name] = materials.push({ name, texture }) - 1;
  };
  await tex('mint plaster', plasterTexture(P.mint, { size: 256, seed: 271 }));
  await tex('clay roof tiles', roofTexture(P.clay, { size: 256, rows: 8, seed: 273 }));
  await tex('oak joinery', woodTexture('oak', { size: 128, marks: false, seed: 275 }));
  await tex('opaque reflected glass', glassTexture({ tint: P.sky, size: 128, seed: 277 }));
  await tex('warm brick plinth', brickTexture(P.clay, { size: 128, rows: 6, mortar: P.cream, seed: 279 }));
  await tex('Korean florist illustrations', drawing(atlasSvg(), 512, 512));
  for (const name of ['cream', 'ivory', 'sage', 'teal', 'steel', 'charcoal', 'butter', 'blush', 'lilac', 'clay', 'sand', 'white', 'navy', 'peach', 'brass']) solid(name, P[name]);
  solid('deep foliage', P.teal, .70);
  solid('soil', WOODS.walnut.base, .62);
  solid('walnut', WOODS.walnut.base);
  const B = (m, ...args) => box(M[m], ...args);
  const R = (m, x, y, z, w, h, d, r = .025) => roundedBox(M[m], x, y, z, w, h, d, r, cheap);
  const C = (m, x, y, z, r, h, options = {}) => {
    const part = cylinder(M[m], x, y, z, r, h, { ...tube, ...options });
    // The kit's z-axis mapping swaps two axes. Correct its handedness locally.
    if (options.axis === 'z') for (let i = 0; i < part.indices.length; i += 3) {
      [part.indices[i + 1], part.indices[i + 2]] = [part.indices[i + 2], part.indices[i + 1]];
    }
    return part;
  };
  const pane = (x, y, z, w, h, facing = '+z') => decal(M['opaque reflected glass'], x, y, z, w, h, facing);
  const image = (region, x, y, z, w, h, facing = '+z') => {
    const [u, v, uw, vh] = region.map(n => n / 512);
    const p = decal(M['Korean florist illustrations'], x, y, z, w, h, facing);
    p.uvs = [u, v + vh, u + uw, v + vh, u + uw, v, u, v];
    return p;
  };
  const frontWindow = (x, y, z, w, h, scene = false) => {
    B('walnut', x, y, z, w + .11, h + .10, .075);
    B('ivory', x, y, z + .04, w + .055, h + .045, .06);
    if (scene) image([0, 112, 256, 192], x, y, z + .072, w - .035, h - .04);
    else pane(x, y, z + .072, w - .035, h - .04);
    B('ivory', x, y, z + .085, .035, h, .035);
    R('cream', x, y - h / 2 - .07, z + .07, w + .19, .095, .21, .018);
  };
  const sideWindow = (x, y, z, w, h, facing = '-z') => {
    const s = facing === '-z' ? -1 : 1;
    B('ivory', x, y, z, w + .12, h + .11, .07);
    pane(x, y, z + s * .037, w, h, facing);
    B('ivory', x, y, z + s * .045, .035, h, .035);
    B('cream', x, y - h / 2 - .055, z + s * .045, w + .21, .08, .19);
  };
  // Open eight-sided nursery pots: 54 points for body, rolled lip and soil together.
  // The original three closed kit cylinders took 162 points for the same small silhouette.
  const pot = (x, bottom, z, radius, height) => {
    const rings = (mat, profile) => {
      const positions = [], normals = [], uvs = [], indices = [], seg = 8;
      for (let j = 0; j < profile.length; j++) for (let i = 0; i <= seg; i++) {
        const a = i * Math.PI * 2 / seg, [r, yy] = profile[j];
        positions.push(x + Math.cos(a) * r, bottom + yy, z + Math.sin(a) * r);
        const upward = j === profile.length - 1 && profile.length > 2;
        normals.push(upward ? 0 : Math.cos(a), upward ? 1 : 0, upward ? 0 : Math.sin(a));
        uvs.push(i / seg, yy / height);
        if (j && i < seg) {
          const k = j * (seg + 1) + i;
          indices.push(k - seg - 1, k, k + 1, k - seg - 1, k + 1, k - seg);
        }
      }
      mesh(M[mat], positions, normals, uvs, indices);
    };
    rings('clay', [[radius * .73, 0], [radius, height - .025]]);
    rings('cream', [[radius, height - .035], [radius * 1.07, height + .004], [radius * .85, height + .004]]);
    const positions = [x, bottom + height - .009, z], normals = [0, 1, 0], uvs = [.5, .5], indices = [];
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      positions.push(x + Math.cos(a) * radius * .86, bottom + height - .009, z + Math.sin(a) * radius * .86);
      normals.push(0, 1, 0); uvs.push(.5 + Math.cos(a) / 2, .5 + Math.sin(a) / 2);
      indices.push(0, (i + 1) % 8 + 1, i + 1);
    }
    mesh(M.soil, positions, normals, uvs, indices);
  };
  const plant = (x, bottom, z, radius = .15, height = .65, color = 'blush', blossoms = true) => {
    const ph = height * .34;
    pot(x, bottom, z, radius, ph);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + x, xx = x + Math.cos(a) * radius * .48, zz = z + Math.sin(a) * radius * .48;
      const stem = height * (.48 + i * .055), yy = bottom + ph;
      B('deep foliage', xx, yy + stem / 2, zz, .019, stem, .019);
      for (const s of [-1, 1]) leaf(M[i % 2 ? 'sage' : 'deep foliage'], xx + s * radius * .32, yy + stem * .48, zz, radius * .60, height * .24, .055, -s * 45, i * 45);
      if (blossoms) {
        const fy = yy + stem;
        for (let p = 0; p < 5; p++) {
          const a = p * Math.PI * 2 / 5;
          leaf(M[color], xx + Math.sin(a) * radius * .52, fy + Math.cos(a) * radius * .52, zz,
            radius * .85, radius * .85, radius * .46, p * 72);
        }
        leaf(M.butter, xx, fy, zz + radius * .20, radius * .35, radius * .35, radius * .22);
      } else {
        leaf(M.sage, xx, yy + stem, zz, radius * 1.2, height * .40, radius * .95, i * 35 - 30, i * 55);
      }
    }
  };

  // The original square pavement, with a green border, remains the exact catalog footprint.
  B('sand', 0, .055, 0, row.w, .11, row.d);
  B('sage', 0, .115, 0, row.w - .06, .04, row.d - .06);
  R('cream', 0, .155, 0, row.w - .30, .045, row.d - .30, .02);
  // Paving joints and a small front approach remain grounded in the raised forecourt.
  for (const x of [-1.75, -.75, .75, 1.75]) B('sand', x, .179, 1.55, .012, .004, 1.30);
  for (const z of [1.25, 1.85]) B('sand', -.70, .179, z, 2.9, .004, .012);

  const cx = -.69, cz = -.53, wallFront = .77, wallBack = -1.83;
  B('warm brick plinth', cx, .38, cz, 2.80, .40, 2.60, { uv: 1.35 });
  B('cream', cx, 1.32, cz, 2.76, 1.57, 2.56);
  // The textured upper storey is only lightly subdivided for the baked soft shade.
  B('mint plaster', cx, 2.76, cz, 2.80, 1.20, 2.60, { uv: 1.4, res: .8 });
  B('oak joinery', cx, 2.12, cz, 2.91, .12, 2.71, { uv: .75 });
  B('ivory', cx, 3.38, cz, 2.98, .13, 2.78);
  for (const x of [-2.08, .70]) B('cream', x, 2.79, wallFront + .02, .07, 1.04, .10);
  hip(M['clay roof tiles'], cx, cz, 3.14, 2.94, 3.44, 4.12, .92, .72);
  B('clay', cx, 3.445, cz, 3.14, .07, 2.94);
  // Glazed roof lantern and its small teal cap echo the original turquoise roof volume.
  R('ivory', cx, 4.105, cz, 1.18, .105, .99, .02);
  B('teal', cx, 4.36, cz, 1.05, .46, .88);
  pane(cx, 4.37, cz + .447, .94, .36);
  pane(cx, 4.37, cz - .447, .94, .36, '-z');
  pane(cx + .532, 4.37, cz, .77, .36, '+x');
  pane(cx - .532, 4.37, cz, .77, .36, '-x');
  for (const x of [cx - .51, cx, cx + .51]) B('ivory', x, 4.37, cz + .46, .035, .45, .035);
  hip(M.teal, cx, cz, 1.24, 1.05, 4.61, 4.76, .30, .23);
  B('teal', cx, 4.605, cz, 1.24, .055, 1.05);

  // A generous sunflower sign is the original's strongest identifying feature.
  const flowerY = row.h - .46;
  B('deep foliage', cx, 4.28, .29, .075, 1.00, .075);
  leaf(M.sage, cx - .17, 4.30, .29, .35, .15, .07, -26);
  leaf(M['deep foliage'], cx + .15, 4.42, .29, .31, .14, .07, 27);
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI * 2 / 10;
    leaf(M[i % 2 ? 'butter' : 'brass'], cx + Math.sin(angle) * .30, flowerY + Math.cos(angle) * .30, .30,
      .14, .32, .07, -i * 36);
  }
  C('walnut', cx, flowerY, .355, .205, .11, { axis: 'z', seg: 12 });
  for (let i = 0; i < 7; i++) {
    const a = i * Math.PI * 2 / 7;
    leaf(M.brass, cx + Math.cos(a) * .095, flowerY + Math.sin(a) * .095, .414, .021, .031, .012, i * 25);
  }

  // Three upper windows and their individual window boxes preserve the original facade rhythm.
  for (const [i, x] of [-1.68, -.91, -.14].entries()) {
    frontWindow(x, 2.86, wallFront + .045, .48, .70);
    B('oak joinery', x, 2.41, .96, .57, .16, .24);
    B('deep foliage', x, 2.50, .96, .51, .08, .17);
    for (const s of [-1, 0, 1]) {
      leaf(M[['blush', 'lilac', 'butter'][i]], x + s * .15, 2.57 + (s === 0 ? .035 : 0), 1.01, .15, .12, .11, s * 20);
    }
  }
  frontWindow(-1.31, 1.30, wallFront + .035, 1.34, 1.15, true);
  B('ivory', -1.31, .58, .88, 1.53, .10, .19);
  R('teal', -1.35, 2.17, 1.59, 1.55, .36, .095, .022);
  image([0, 0, 512, 104], -1.35, 2.17, 1.641, 1.51, .325);
  for (const x of [-2.05, -.65]) B('walnut', x, 2.21, 1.23, .035, .035, .76);

  // Sage-and-ivory fabric awning, in front of the flower display, supported by two metal stays.
  for (let i = 0; i < 10; i++) {
    const x = -2.12 + (i + .5) * .17;
    const p = B(i % 2 ? 'ivory' : 'sage', x, 1.99, 1.22, .17, .045, .65);
    transform(p, { rotX: 12, about: [x, 1.99, 1.22] });
    B(i % 2 ? 'ivory' : 'sage', x, 1.875, 1.535, .169, .13, .045);
  }
  for (const x of [-2.05, -.49]) {
    const p = B('teal', x, 1.76, 1.11, .025, .025, .66);
    transform(p, { rotX: -24, about: [x, 1.76, 1.11] });
  }

  // A light glazed entrance porch brings the recessed original doorway to the catalog entrance.
  const ex = row.entrance.x, ez = row.entrance.z;
  B('warm brick plinth', ex, .255, 1.57, 1.06, .16, 1.65, { uv: 1.35 });
  B('ivory', ex, .345, 1.58, 1.08, .06, 1.63);
  for (const x of [ex - .51, ex + .51]) {
    B('teal', x, 1.26, 1.57, .055, 1.86, 1.64);
    for (const z of [1.04, 1.67, 2.30]) B('ivory', x, 1.29, z, .065, 1.76, .045);
    const facing = x > ex ? '+x' : '-x';
    for (const z of [1.35, 1.97]) {
      const faceX = x + (x > ex ? .029 : -.029);
      pane(faceX, 1.30, z, .56, 1.62, facing);
      image([0, 392, 256, 120], faceX + (x > ex ? .001 : -.001), .94, z, .53, .62, facing);
    }
  }
  R('ivory', ex, 2.235, 1.57, 1.14, .10, 1.66, .024);
  B('sage', ex, 2.30, 1.57, 1.14, .04, 1.66);
  for (const x of [ex - .27, ex + .27]) pane(x, 2.321, 1.57, .46, 1.47, 'up');
  B('teal', ex, 1.28, ez - .078, .96, 1.91, .06);
  pane(ex, 1.34, ez - .045, .79, 1.69);
  B('ivory', ex, .42, ez - .018, .90, .15, .035);
  for (const x of [ex - .45, ex + .45]) B('ivory', x, 1.28, ez - .014, .06, 1.91, .025);
  B('ivory', ex, 2.21, ez - .015, .96, .07, .03);
  B('brass', ex, 1.15, ez - .017, .57, .045, .025);
  for (const x of [ex - .245, ex + .245]) B('brass', x, 1.15, ez - .030, .035, .045, .03);
  image([408, 112, 104, 64], ex, 1.64, ez - .043, .41, .25);
  // Front thresholds end precisely at z=2.4; the door has no geometry beyond the footprint.
  B('sand', ex, .225, 2.33, 1.13, .10, .14);
  B('charcoal', ex, .375, 2.16, .69, .025, .30);
  B('teal', .38, 2.03, 2.35, .16, .07, .10);
  B('butter', .38, 1.96, 2.35, .12, .10, .09);
  B('navy', .30, 2.31, 2.372, .32, .17, .055);
  image([408, 184, 104, 56], .30, 2.31, 2.3998, .30, .15);

  // The original timber side pergola: three pairs of posts, rafters, and two raised flower trays.
  for (const x of [.88, 2.03]) for (const z of [-1.43, 0, 1.43]) {
    B('steel', x, .235, z, .16, .11, .16);
    B('oak joinery', x, 1.25, z, .10, 2.10, .10, { uv: .6 });
  }
  for (const x of [.88, 2.03]) B('oak joinery', x, 2.29, 0, .13, .13, 3.20, { uv: .8 });
  for (const z of [-1.43, -.72, 0, .72, 1.43]) B('oak joinery', 1.455, 2.39, z, 1.43, .09, .09, { uv: .6 });
  B('teal', 1.455, 2.24, 1.46, .70, .27, .055);
  image([272, 320, 128, 56], 1.455, 2.24, 1.489, .64, .22);
  for (const z of [-.73, .73]) {
    B('oak joinery', 1.455, 2.48, z, .90, .12, .90);
    B('deep foliage', 1.455, 2.555, z, .78, .05, .78);
    for (let i = 0; i < 6; i++) {
      const x = 1.18 + (i % 3) * .27, zz = z - .21 + Math.floor(i / 3) * .42;
      leaf(M.sage, x, 2.62, zz, .29, .13, .29, i * 23);
      leaf(M[i % 2 ? 'blush' : 'lilac'], x + .04, 2.68, zz + .04, .13, .11, .13, i * 20);
    }
  }
  // Wooden retail benches and flower buckets are clearly grounded under the pergola.
  for (const z of [-1.00, .22, 1.15]) {
    B('oak joinery', 1.47, .63, z, .69, .09, .55);
    for (const x of [1.20, 1.74]) for (const zz of [z - .19, z + .19]) B('oak joinery', x, .40, zz, .055, .45, .055);
    plant(1.36, .68, z - .04, .14, .58, z < 0 ? 'butter' : 'lilac');
    plant(1.66, .68, z + .04, .12, .48, 'blush');
  }
  // Forecourt bouquet crates, an unobstructed entrance, and a framed A-board.
  B('oak joinery', -1.52, .325, 1.95, .86, .29, .48);
  for (const x of [-1.77, -1.47, -1.19]) plant(x, .475, 1.95, .115, .55, x < -1.6 ? 'blush' : 'butter');
  for (const y of [.24, .34, .44]) B('walnut', -1.52, y, 2.198, .83, .025, .016);
  for (const s of [-1, 1]) {
    const p = B('oak joinery', .88, .62, 1.96 + s * .19, .46, .88, .055);
    transform(p, { rotX: s * 11, about: [.88, .62, 1.96 + s * .19] });
  }
  image([272, 112, 128, 192], .88, .67, 2.192, .37, .59);
  B('steel', .88, .89, 1.96, .53, .025, .025);
  plant(-2.24, .18, .20, .16, .94, 'sage', false);

  // Back and side living details: upper rooms, a potting bench, condenser, drain and bins.
  for (const x of [-1.54, -.38]) sideWindow(x, 2.80, wallBack - .035, .66, .68);
  sideWindow(-1.34, 1.35, wallBack - .035, .98, .72);
  B('teal', .46, 1.07, wallBack - .035, .52, 1.62, .055);
  B('cream', .46, 1.63, wallBack - .070, .39, .30, .02);
  B('steel', .29, 1.04, wallBack - .074, .04, .15, .022);
  R('ivory', -.25, 1.42, -1.99, .75, .52, .27, .025);
  image([408, 248, 104, 104], -.36, 1.42, -2.129, .40, .40, '-z');
  for (const y of [1.26, 1.33, 1.40, 1.47, 1.54]) B('steel', .055, y, -2.13, .16, .018, .014);
  for (const x of [-.53, .03]) {
    B('steel', x, 1.11, -2.00, .045, .12, .31);
    B('steel', x, 1.22, -2.01, .045, .23, .045);
  }
  C('ivory', .12, 1.74, -1.94, .027, .70);
  // Rain gutters connect to the downpipe on the rear right corner.
  B('teal', cx, 3.40, -2.02, 3.12, .07, .08);
  B('teal', cx, 3.40, .96, 3.12, .07, .08);
  C('teal', .73, 1.76, -1.93, .035, 3.12);
  for (const y of [.40, 1.78, 3.13]) B('steel', .73, y, -1.93, .10, .035, .10);
  B('teal', .73, 3.35, -1.96, .09, .07, .16);
  // A modest roof exhaust, rather than a new dominant roof volume.
  C('steel', -1.65, 3.85, -1.20, .085, .36);
  C('ivory', -1.65, 4.04, -1.20, .14, .055);
  B('oak joinery', -1.47, .72, -2.10, .92, .065, .40);
  for (const x of [-1.83, -1.12]) B('oak joinery', x, .45, -2.10, .065, .54, .30);
  plant(-1.68, .755, -2.10, .12, .47, 'blush');
  C('sage', -1.24, .865, -2.09, .10, .20);
  const spout = B('sage', -1.07, .88, -2.09, .19, .045, .045);
  transform(spout, { rotZ: 25, about: [-1.07, .88, -2.09] });
  C('steel', -1.24, .99, -2.09, .045, .08);
  for (const [x, color] of [[1.27, 'sage'], [1.76, 'steel']]) {
    B(color, x, .41, -1.99, .36, .46, .35);
    B('charcoal', x, .65, -1.99, .39, .05, .38);
    B('cream', x, .47, -2.17, .17, .13, .013);
  }
  // A simple garden bench in the quiet left side passage.
  for (const z of [-.69, .08]) {
    B('teal', -2.30, .36, z, .25, .36, .055);
    B('teal', -2.42, .66, z, .04, .55, .055);
  }
  for (const x of [-2.38, -2.24]) B('oak joinery', x, .56, -.31, .11, .07, 1.07);
  B('oak joinery', -2.42, .84, -.31, .055, .16, 1.07);
  image([0, 320, 256, 64], -1.31, 1.93, -1.918, .91, .23, '-z');

  return { materials, textures, bake: { rays: 48, far: 1.2, strength: .42 } };
}
