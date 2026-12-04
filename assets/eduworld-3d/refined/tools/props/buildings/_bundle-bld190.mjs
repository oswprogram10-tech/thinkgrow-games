import { box, roundedBox, cylinder, decal, transform, allParts } from '../../kit.mjs';
import { PALETTE, drawing, woodTexture } from '../../style.mjs';
import { ORIGINALS, readGlb, pieces, bounds, center, dimensions } from './_bundle-bld190-source.mjs';

const linear = v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
const rgb = (c, scale = 1) => [...c.map(v => linear(Math.min(255, v * scale) / 255)), 1];
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const GLASS = [.3467040658, .6239603758, .5583403707, 1];
const CREAM = [.9473065367, .8713671192, .7083757799, 1];
const SLATE = [.1221387722, .1778884162, .2015562538, 1];
const FONT = 'WenQuanYi Zen Hei';
const text = (x, y, size, content, fill = '#f8efcf', anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="${FONT}" font-size="${size}" fill="${fill}">${content}</text>`;
const svg = body => `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">${body}</svg>`;

let texturePromise;
async function sharedTextures() {
  texturePromise ??= Promise.all([
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" rx="6" fill="#365f66"/><rect x="5" y="5" width="502" height="118" rx="4" stroke="#d8ba7c" stroke-width="3" fill="none"/><path d="M21 83h59l-12 16H33z M49 32v48m0-39 25 30H49" fill="#f8efcf" stroke="#f8efcf" stroke-width="3"/>${text(292, 62, 42, '항만 세관검사동')}${text(292, 99, 19, '안전한 항만 · 신속한 통관')}</svg>`, 512, 128),
    drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="128"><rect width="512" height="128" rx="5" fill="#365f66"/><rect x="5" y="5" width="502" height="118" rx="4" stroke="#d8ba7c" stroke-width="3" fill="none"/>${text(256, 63, 49, '항만 보안검색동')}${text(256, 103, 21, '안전한 항만 · 함께 지켜요')}</svg>`, 512, 128),
    drawing(svg(`<rect width="256" height="256" fill="#f8efcf"/>
      <rect x="1" y="1" width="126" height="62" rx="4" fill="#365f66"/>${text(64, 25, 17, '방문 안내')}${text(64, 49, 15, '신분증 지참')}
      <rect x="129" y="1" width="126" height="62" rx="4" fill="#ab684c"/>${text(192, 25, 16, '출입 관리')}${text(192, 49, 14, '안전 제일')}
      ${[1, 2, 3, 4].map((n, i) => `<rect x="${i * 64 + 2}" y="66" width="60" height="28" rx="3" fill="#365f66"/>${text(i * 64 + 32, 86, 17, `${n < 3 ? '10' : '11'}-${n % 2 ? '1' : '2'}`)}`).join('')}
      ${[1, 2, 3, 4].map((n, i) => `<rect x="${i * 64 + 2}" y="98" width="60" height="28" fill="#365f66"/>${text(i * 64 + 32, 120, 23, n < 4 ? `0${n}` : '출입')}`).join('')}
      <rect x="1" y="129" width="126" height="126" rx="3" fill="#365f66"/>${text(64, 153, 18, '세관 검사')}${text(64, 182, 15, '서류 접수')}${text(64, 207, 15, '화물 확인')}${text(64, 235, 12, '담당자에게 문의')}
      <rect x="129" y="129" width="126" height="126" rx="3" fill="#ab684c"/>${text(192, 153, 18, '보안 검색')}${text(192, 182, 15, '신분 확인')}${text(192, 207, 15, '소지품 검사')}${text(192, 235, 12, '질서를 지켜 주세요')}`), 256, 256),
    woodTexture('oak', { size: 128, marks: false, seed: 190 }),
  ]);
  return texturePromise;
}

export default async function make(row) {
  const customs = row.short.includes('-10-'), big = row.short.includes('-b-');
  const source = readGlb(`${ORIGINALS}/${row.short}.glb`), original = pieces(source);
  const materials = [], allTextures = await sharedTextures();
  const textures = [allTextures[customs ? 0 : 1], allTextures[2], allTextures[3]];
  const material = (name, color, texture, alpha) => {
    materials.push({ name, color, ...(texture === undefined ? {} : { texture }), ...(alpha ? { alpha } : {}) });
    return materials.length - 1;
  };
  const wall = material(big ? 'Warm clear apricot render' : 'Original clear cream render', big ? (customs ? [.94731, .825, .595, 1] : [.94731, .785, .635, 1]) : CREAM);
  const trim = material('Cream stone window frames', CREAM);
  const stone = material('Sandstone thresholds', rgb(PALETTE.sand));
  const dark = material(big ? 'Deep naval blue door enamel' : 'Deep sea green door enamel', rgb(big ? mix(PALETTE.navy, PALETTE.charcoal, .38) : mix(PALETTE.teal, PALETTE.charcoal, .56), .86));
  const accent = material(big ? 'Terracotta wayfinding and plinth' : 'Teal wayfinding and plinth', rgb(big ? PALETTE.clay : PALETTE.teal, big ? .91 : .83));
  const metal = material('Matte graphite fittings', rgb(PALETTE.charcoal, .85));
  const brass = material('Brass door handles', rgb(PALETTE.brass));
  const slate = material('Original dark slate roofing', SLATE);
  const seam = material('Dark slate folded roof seams', SLATE.map((v, i) => i < 3 ? v * 1.09 : v));
  const leaf = material('Sage leaves', rgb(PALETTE.sage, .75));
  const fresh = material('Mint leaves', rgb(PALETTE.mint, .82));
  const clay = material('Clay plant pots', rgb(PALETTE.clay, .86));
  const light = material('Warm lamp diffusers', rgb(PALETTE.ivory));
  const timber = material('Oiled oak slats', [1, 1, 1, 1], 2);
  const glass = material('Original clean mint glass', GLASS);
  const sign = material('Korean harbour building name', [1, 1, 1, 1], 0);
  const atlas = material('Shared harbour labels and numbers', [1, 1, 1, 1], 1);
  const curtain = material('Cream curtain edges', rgb(PALETTE.cream));
  const sourceMaterials = new Map();
  const mainFrame = customs ? (big ? 27 : 25) : (big ? 82 : 58);
  const mainDoorStart = customs ? (big ? 46 : 64) : (big ? 92 : 63);
  const body = original[1].box;
  const left = body.min[0], right = body.max[0], back = body.min[2], front = body.max[2], top = body.max[1];
  const bw = right - left, bd = front - back, cz = (front + back) / 2;
  const ex = row.entrance.x, ez = row.entrance.z;
  if (row.entrance.nx !== 0 || row.entrance.nz !== 1) throw Error('Unexpected harbour entrance direction');

  for (const p of original) {
    if (p.sourceIndex === mainFrame || (p.sourceIndex >= mainDoorStart && p.sourceIndex <= mainDoorStart + 4)) continue;
    if (p.sourceIndex === 1 || (customs && big && [5, 6].includes(p.sourceIndex))) p.material = wall;
    else {
      const sm = source.json.materials[p.sourceMaterial], factor = sm.pbrMetallicRoughness?.baseColorFactor || [1, 1, 1, 1];
      const metallic = sm.pbrMetallicRoughness?.metallicFactor || 0;
      const color = p.sourceColor.map((v, k) => v * factor[k] * (k < 3 && metallic > .3 ? 1 - metallic : 1));
      const key = [p.sourceMaterial, ...color, sm.alphaMode].join(',');
      if (!sourceMaterials.has(key)) sourceMaterials.set(key, material(`Original ${sm.name} ${sourceMaterials.size}`, color, undefined, sm.alphaMode === 'BLEND' ? 'blend' : undefined));
      p.material = sourceMaterials.get(key);
    }
    // The original HVAC boxes intersect the roof. Keep the complete units and their grilles,
    // and move them onto low, supported roof positions without increasing the catalogue height.
    if (customs && p.box.min[1] > (big ? 4.35 : 3.77) && dimensions(p)[0] < 1 && Math.abs(center(p)[0]) > 3) {
      const side = Math.sign(center(p)[0]);
      if (big) {
        const about = [side * 3.452224, 4.65, -1.504285];
        transform(p, { rotY: side * 90, about, move: [side * .80, .42, 0] });
      } else transform(p, { move: [0, 0, -1.66] });
    }
    allParts().push(p);
  }

  function label(key, x, y, z, w, h, facing = '+z') {
    const rects = { visitor: [0, 0, 128, 64], safety: [128, 0, 128, 64], customs: [0, 128, 128, 128], security: [128, 128, 128, 128],
      number: [(customs ? (big ? 1 : 0) : (big ? 3 : 2)) * 64, 64, 64, 32], bay1: [0, 96, 64, 32], bay2: [64, 96, 64, 32], bay3: [128, 96, 64, 32], entry: [192, 96, 64, 32] };
    const r = rects[key], p = decal(atlas, x, y, z, w, h, facing);
    p.uvs = [r[0] / 256, (r[1] + r[3]) / 256, (r[0] + r[2]) / 256, (r[1] + r[3]) / 256, (r[0] + r[2]) / 256, r[1] / 256, r[0] / 256, r[1] / 256];
  }
  function plant(x, z, radius = .13) {
    cylinder(clay, x, .13, z, radius, .26, { seg: 8, res: 2 });
    cylinder(stone, x, .267, z, radius * 1.08, .035, { seg: 8, res: 2 });
    box(leaf, x, .40, z, .028, .28, .028);
    for (const [dx, dy, dz, angle] of [[-.09, .39, 0, -25], [.08, .44, .03, 32], [0, .53, -.03, 12]]) {
      transform(box(dy > .5 ? fresh : leaf, x + dx, dy, z + dz, .19, .075, .13), { rotZ: angle, about: [x + dx, dy, z + dz] });
    }
  }
  function lamp(x, y, z, rear = false) {
    const s = rear ? -1 : 1;
    box(metal, x, y, z + s * .035, .18, .24, .07);
    box(light, x, y, z + s * .080, .13, .15, .025);
    box(metal, x, y + .135, z + s * .075, .23, .045, .15);
  }
  function door(x, z, rear = false, height = 1.60, width = .65) {
    const s = rear ? -1 : 1, base = .18, jamb = .08;
    const plane = z, wallPlane = rear ? back : front;
    const depth = Math.max(.08, Math.abs(plane - wallPlane));
    for (const side of [-1, 1]) box(trim, x + side * (width / 2 + jamb / 2), base + height / 2, plane - s * depth / 2, jamb, height + .08, depth);
    box(trim, x, base + height + .04, plane - s * depth / 2, width + 2 * jamb, .08, depth);
    const leafPart = box(dark, x, base + height / 2, plane - s * .025, width, height, .05);
    leafPart.entrance = !rear;
    for (const t of [-.3, 0, .3]) box(brass, x + t * width, base + height / 2, plane + s * .012, .018, height - .20, .014);
    box(brass, x, base + .12, plane + s * .012, width - .10, .10, .014);
    box(brass, x + width * .29, .95, plane + s * .043, .026, .25, .052);
    for (const y of [.86, 1.04]) box(brass, x + width * .29, y, plane + s * .018, .045, .035, .05);
    box(stone, x, .07, plane + s * (rear ? .045 : .065), width + .18, .14, rear ? .12 : .18);
    if (!rear) label('entry', x, 1.38, plane + .023, .33, .15);
    else lamp(x + .55, 1.72, wallPlane, true);
  }
  function bench(x, z, width = 1.15) {
    for (const t of [-1, 0, 1]) box(timber, x, .37, z + t * .085, width, .055, .07);
    for (const y of [.55, .68]) box(timber, x, y, z - .125, width, .09, .045);
    for (const s of [-1, 1]) {
      box(metal, x + s * width * .35, .175, z, .055, .35, .27);
      box(metal, x + s * width * .35, .50, z - .14, .04, .41, .04);
    }
  }
  function bin(x, z, color = accent) {
    roundedBox(color, x, .25, z, .30, .46, .24, .018, { seg: 1, res: 4 });
    box(metal, x, .49, z, .33, .045, .27);
    box(trim, x, .33, z + .126, .15, .10, .012);
    for (const s of [-1, 1]) box(metal, x + s * .10, .035, z - .065, .045, .07, .045);
  }
  function backAC(x, y) {
    box(trim, x, y, back - .055, .70, .42, .11);
    cylinder(metal, x - .13, y, back - .120, .135, .018, { axis: 'z', seg: 10, res: 2 });
    cylinder(stone, x - .13, y, back - .138, .038, .012, { axis: 'z', seg: 8, res: 2 });
    for (let i = 0; i < 4; i++) box(metal, x + .20, y - .13 + i * .085, back - .121, .13, .024, .018);
    for (const s of [-1, 1]) box(metal, x + s * .25, y - .24, back - .065, .055, .06, .13);
    box(trim, x + .37, y - .25, back - .025, .035, .58, .035);
  }
  function drain(x, z, h) {
    box(metal, x, h / 2 + .12, z, .045, h - .24, .045);
    box(metal, x, .18, z - .035, .045, .08, .11);
    for (const y of [.55, 1.65, ...(h > 3.5 ? [3.3] : [])]) box(brass, x, y, z - .006, .075, .035, .065);
  }
  function camera(x, y) {
    box(metal, x, y, front + .0225, .13, .22, .045);
    box(metal, x, y - .03, front + .11, .045, .045, .18);
    const about = [x, y, front + .28];
    const body = roundedBox(trim, ...about, .20, .14, .28, .018, { seg: 1, res: 2 });
    const hood = box(trim, x, y + .08, front + .30, .24, .025, .34);
    const lens = cylinder(metal, x, y, front + .428, .052, .018, { axis: 'z', seg: 8, res: 2 });
    const eye = cylinder(glass, x, y, front + .441, .032, .012, { axis: 'z', seg: 8, res: 2 });
    for (const p of [body, hood, lens, eye]) transform(p, { rotX: 12, about });
  }
  function notice(x, y, key) {
    box(trim, x, y, back - .028, .80, .91, .056);
    box(dark, x, y, back - .060, .73, .84, .018);
    label(key, x, y, back - .075, .69, .79, '-z');
    box(metal, x, y + .49, back - .06, .25, .055, .12);
    box(light, x, y + .455, back - .09, .20, .02, .08);
  }

  // Original door thickness and width, with a real jamb connected to the original facade.
  door(ex, ez, false, customs ? 1.60 : 1.40, customs ? .65 : .72);
  if (!customs) lamp(ex + .60, 1.72, front);
  const numberX = customs ? ex : ex + .65, numberY = customs ? 2.20 : 1.39;
  box(dark, numberX, numberY, front + .035, .38, .20, .07);
  label('number', numberX, numberY, front + .077, .35, .17);
  door(customs ? left + bw * .24 : 0, back - .040, true, 1.60, .67);
  backAC(customs ? right - 1.15 : right - .64, customs ? 2.65 : 2.05);
  drain(left + .12, back - .035, top);
  drain(right - .12, back - .035, top);
  camera(right - .30, customs ? (big ? 3.90 : 3.15) : 1.85);
  notice(customs ? right - 1.18 : -.65, customs ? 1.35 : 2.32, customs ? 'customs' : 'security');

  // A shallow coloured masonry course and visible corner edges enrich the flat render.
  for (const s of [-1, 1]) {
    box(accent, s * (bw / 2 + .008), .40, cz, .016, .36, bd);
    box(trim, s * (bw / 2 - .055), (top + .18) / 2, front + .012, .11, top - .18, .024);
    box(trim, s * (bw / 2 - .055), (top + .18) / 2, back - .012, .11, top - .18, .024);
  }
  box(accent, 0, .40, back - .012, bw, .36, .024);

  function smallWindow(x, y, z, w, h, facing) {
    const isSide = facing === '+x' || facing === '-x', s = facing.startsWith('-') ? -1 : 1;
    const b = (m, u, yy, p, ww, hh, dd) => isSide ? box(m, p, yy, u, dd, hh, ww) : box(m, u, yy, p, ww, hh, dd);
    const u = isSide ? z : x, plane = isSide ? x : z;
    b(glass, u, y, plane + s * .038, w, h, .036);
    for (const t of [-1, 1]) {
      b(trim, u + t * (w / 2 + .0325), y, plane + s * .034, .065, h + .13, .075);
      b(trim, u, y + t * (h / 2 + .0325), plane + s * .034, w, .065, .075);
      b(curtain, u + t * (w / 2 - .045), y, plane + s * .061, .065, h - .05, .012);
    }
    b(trim, u, y, plane + s * .060, .035, h, .024);
    b(trim, u, y - h / 2 - .08, plane + s * .035, w + .20, .07, .06);
  }

  if (customs) {
    const bays = [-bw * .32, 0, bw * .32], bayPlane = front + .08;
    for (let i = 0; i < bays.length; i++) {
      const x = bays[i], dock = original.find(p => Math.abs(center(p)[0] - x) < .001 && Math.abs(center(p)[1] - .54) < .001);
      const dz = center(dock)[2];
      // The existing platform slab keeps its size, with four real dock supports underneath.
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(stone, x + sx * .58, .225, dz + sz * .28, .20, .45, .19);
      const stairSide = i === 2 ? -1 : 1;
      for (let j = 0; j < 3; j++) {
        const h = .47 - j * .155;
        box(stone, x + stairSide * (.825 + .09 + j * .18), h / 2, front + .32, .18, h, .45);
      }
      for (const [dx, step] of [[.915, .47], [1.275, .16]]) box(metal, x + stairSide * dx, step + .26, front + .55, .035, .52, .035);
      const railX = x + stairSide * 1.095, railY = .835;
      transform(box(metal, railX, railY, front + .55, Math.hypot(.36, .31), .035, .035), { rotZ: -stairSide * Math.atan2(.31, .36) * 180 / Math.PI, about: [railX, railY, front + .55] });
      box(brass, x, .639, dz + .415, 1.51, .018, .03);
      for (const s of [-1, 1]) box(accent, x + s * .77, .78, front + .13, .09, .47, .14);
      for (const s of [-1, 1]) box(trim, x + s * .735, 1.46, bayPlane + .025, .07, 1.92, .08);
      box(trim, x, 2.405, bayPlane + .025, 1.54, .08, .08);
      box(accent, x, 2.60, front + .045, .70, .25, .09);
      label(`bay${i + 1}`, x, 2.60, front + .096, .62, .20);
      box(metal, x, 2.81, front + .08, .39, .10, .16);
      box(light, x, 2.755, front + .095, .31, .025, .13);
    }
    // A high, attached nameboard leaves the original roof silhouette and inspection bays clear.
    const signY = big ? 3.60 : 3.13;
    roundedBox(dark, 0, signY, front + .055, 3.75, .64, .11, .025, { seg: 1, res: 10 });
    decal(sign, 0, signY, front + .117, 3.67, .56, '+z');
    for (const s of [-1, 1]) {
      box(metal, s * 1.30, signY + .30, front + .10, .045, .08, .20);
      box(light, s * 1.30, signY + .263, front + .15, .10, .018, .12);
    }
    const canopyY = 2.00;
    transform(box(accent, ex, canopyY, front + .24, .95, .075, .50), { rotX: 7, about: [ex, canopyY, front + .24] });
    for (const s of [-1, 1]) transform(box(metal, ex + s * .34, 1.88, front + .14, .035, .035, .35), { rotX: -27, about: [ex + s * .34, 1.88, front + .14] });
    box(metal, ex, 1.951, front + .30, .25, .035, .17);
    box(light, ex, 1.929, front + .30, .20, .015, .13);
    label('visitor', ex, 2.54, front + .017, .55, .28);
    const wy = big ? 3.15 : 2.55;
    for (const z of [cz - bd * .29, cz + bd * .18]) smallWindow(right, wy, z, 1.05, .57, '+x');
    smallWindow(-.2, 2.55, back, 1.15, .60, '-z');
    bench(bw * .16, front + .78, .82);
    bin(right - .30, front + .37);
    plant(left + .23, front + .63, .12);
    plant(right - .33, front + .72, .13);
    // The lower positions of the gable roof allow the complete original HVAC boxes to remain visible.
    if (!big) for (const side of [-1, 1]) for (const sx of [-1, 1]) {
      box(metal, side * 3.2452 + sx * .31, 3.755, -3.182, .07, .09, .46);
    }
    else for (const side of [-1, 1]) {
      box(metal, side * 4.252224, 4.81, -1.504285, .48, .02, .70);
      box(metal, side * 4.43, 4.675, -1.504285, .065, .27, .62);
      box(metal, side * 4.10, 4.77, -1.504285, .065, .08, .62);
    }
    if (big) {
      const roof = original.find(p => p.sourceIndex === 34);
      const profile = [...new Map(Array.from({ length: roof.positions.length / 3 }, (_, i) => [roof.positions[i * 3], roof.positions[i * 3 + 1]])).entries()].sort((a, b) => a[0] - b[0]);
      const roofY = x => {
        const i = profile.findIndex(p => p[0] >= x), a = profile[i - 1], b = profile[i];
        return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
      };
      for (const x of [-4.35, -3.90, -3.30, -2.60, -1.80, -1, 1, 1.80, 2.60, 3.30, 3.90, 4.35]) box(seam, x, roofY(x) + .012, cz, .018, .018, bd + .27);
    } else {
      const run = (bd + .30) / 2, angle = Math.atan2(.60, run) * 180 / Math.PI;
      for (const x of [-3.75, -2.80, -1.85, -.92, 0, .92, 1.85, 2.80, 3.75]) for (const s of [-1, 1]) {
        const pos = [x, 3.842, cz + s * run / 2];
        transform(box(seam, ...pos, .018, .018, Math.hypot(run, .60)), { rotX: s * angle, about: pos });
      }
    }
  } else {
    // Original hip/flat roof, sage canopy, mint panes, and ship emblem all remain separate parts.
    const canopy = original.find(p => Math.abs(center(p)[1] - 2.165) < .001 && dimensions(p)[0] > 2);
    const cw = dimensions(canopy)[0], cf = canopy.box.max[2];
    box(dark, 0, 1.955, cf - .0255, cw - .14, .29, .035);
    const name = decal(sign, 0, 1.955, cf - .005, cw - .22, .26, '+z');
    // Crop to the main Korean name so the shallow fascia uses the full letter height.
    name.uvs = [.045, .59, .955, .59, .955, .10, .045, .10];
    for (const s of [-1, 1]) transform(box(metal, s * cw * .36, 1.95, front + .22, .04, .04, .51), { rotX: -28, about: [s * cw * .36, 1.95, front + .22] });
    box(trim, -.71, 1.20, front + .025, .35, .45, .05);
    box(dark, -.71, 1.20, front + .055, .32, .40, .018);
    label('visitor', -.71, 1.20, front + .071, .30, .34);
    bench(1.40, front + .63, 1.03);
    plant(-1.62, front + .62, .13);
    bin(right - .26, back - .10);
    // Curtains and small office objects read behind the preserved full, flat glass panes.
    for (const p of original.filter(p => p.sourceMaterial === 2 && Math.abs(p.sourceColor[0] - GLASS[0]) < .001)) {
      const c = center(p), d = dimensions(p), side = d[0] < .05;
      const face = side ? (c[0] > 0 ? '+x' : '-x') : (c[2] > cz ? '+z' : '-z');
      const s = face.startsWith('-') ? -1 : 1, pw = side ? d[2] : d[0], plane = side ? c[0] + s * d[0] / 2 : c[2] + s * d[2] / 2;
      const at = (m, u, y, pp, w, h, depth) => side ? box(m, pp, y, u, depth, h, w) : box(m, u, y, pp, w, h, depth);
      const u = side ? c[2] : c[0];
      for (const t of [-1, 1]) at(curtain, u + t * (pw / 2 - .052), c[1], plane + s * .006, .065, d[1] - .04, .008);
      if (c[1] < 1.4 && c[0] > 0 && !side) {
        at(dark, u + .10, c[1] - .19, plane + s * .012, .18, .12, .012);
        at(brass, u + .10, c[1] - .27, plane + s * .013, .025, .05, .014);
      }
    }
    const upperPane = original.filter(p => p.sourceMaterial === 2 && center(p)[0] > right && center(p)[2] > cz && Math.abs(p.sourceColor[0] - GLASS[0]) < .001).sort((a, b) => center(b)[1] - center(a)[1])[0];
    const flowerZ = center(upperPane)[2], flowerY = upperPane.box.min[1] - .20;
    box(clay, right + .12, flowerY, flowerZ, .24, .16, .64);
    box(stone, right + .12, flowerY + .085, flowerZ, .21, .018, .59);
    for (const s of [-1, 1]) {
      box(metal, right + .11, flowerY - .10, flowerZ + s * .23, .22, .04, .04);
      box(metal, right + .022, flowerY, flowerZ + s * .23, .044, .24, .04);
    }
    for (let i = 0; i < 3; i++) {
      box(leaf, right + .12, flowerY + .15, flowerZ + (i - 1) * .19, .025, .13, .025);
      roundedBox(i === 1 ? fresh : leaf, right + .13, flowerY + .22, flowerZ + (i - 1) * .19, .13, .13, .15, .035, { seg: 1, res: 2 });
    }
    if (big) {
      for (const s of [-1, 1]) box(metal, 1.52544 + s * .30, 4.655, -1.04832, .07, .09, .44);
      const tankX = left + .67, tankZ = back + .67;
      box(metal, tankX, 4.67, tankZ, .53, .12, .53);
      cylinder(stone, tankX, 4.87, tankZ, .23, .30, { seg: 10, res: 2 });
      cylinder(metal, tankX, 5.035, tankZ, .245, .04, { seg: 10, res: 2 });
      box(trim, tankX + .26, 4.77, tankZ, .035, .33, .035);
    } else {
      // Low roof exhaust at the rear eave stays below the original ridge.
      box(slate, -.92, 3.13, back + .16, .40, .18, .31);
      box(metal, -.92, 3.24, back + .16, .44, .045, .35);
    }
  }

  // Source coordinates contain float32 rounding. Normalize only that numerical error and
  // retain the exact original centred footprint, height, and y=0 floor in the exported GLB.
  const total = bounds(allParts().flatMap(p => p.positions));
  const expected = [row.w, row.h, row.d], shift = [(total.min[0] + total.max[0]) / 2, total.min[1], (total.min[2] + total.max[2]) / 2];
  const scale = expected.map((v, k) => v / (total.max[k] - total.min[k]));
  if (scale.some(v => Math.abs(v - 1) > .00002)) throw Error(`A detail exceeds the original bounds: ${JSON.stringify(total)}`);
  for (const p of allParts()) {
    p.positions = p.positions.map((v, i) => (v - shift[i % 3]) * scale[i % 3]);
    p.box = bounds(p.positions);
  }
  return { materials, textures, bake: { strength: .15 } };
}
