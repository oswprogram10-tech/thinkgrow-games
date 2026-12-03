import { allParts, roundedBox, box, cylinder, decal } from '../../kit.mjs';
import { drawing, PALETTE } from '../../style.mjs';
import { readOriginal } from './_bundle-prp348-source.mjs';

const dot = (a, b) => a.reduce((sum, x, k) => sum + x * b[k], 0);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = a => a.map(x => x / Math.hypot(...a));
const opts = { seg: 1, res: 2 };
// GLB factors are linear; PNG texels are sRGB and the game decodes them.
const rgb = a => `rgb(${a.slice(0, 3).map(x => Math.round((x <= 0.0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - 0.055) * 255)).join(',')})`;
const hex = a => '#' + a.map(x => x.toString(16).padStart(2, '0')).join('');

function bounds(part) {
  part.box = {
    min: [0, 1, 2].map(k => Math.min(...part.positions.filter((_, i) => i % 3 === k))),
    max: [0, 1, 2].map(k => Math.max(...part.positions.filter((_, i) => i % 3 === k))),
  };
  return part;
}

// Round each source cuboid in its own axes, including the triangular top's
// diagonal beams. This retains the source towers' substantial 43/47 mm widths.
function softenSource(piece, material) {
  if (piece.positions.length !== 108 || piece.alpha === 'BLEND') {
    const part = { material, positions: [...piece.positions], normals: [...piece.normals], uvs: [...piece.uvs], indices: [...piece.indices], box: piece.box };
    allParts().push(part);
    return part;
  }
  const axes = [];
  for (let i = 0; i < piece.normals.length; i += 3) {
    let n = unit(piece.normals.slice(i, i + 3));
    const first = n.find(x => Math.abs(x) > 1e-5);
    if (first < 0) n = n.map(x => -x);
    if (!axes.some(a => Math.abs(dot(a, n)) > 0.9999)) axes.push(n);
  }
  if (axes.length !== 3) throw new Error('Unexpected source cuboid: ' + piece.index);
  const yAxis = axes.reduce((a, b) => Math.abs(a[1]) > Math.abs(b[1]) ? a : b);
  const xAxis = axes.filter(a => a !== yAxis).reduce((a, b) => Math.abs(a[0]) > Math.abs(b[0]) ? a : b);
  const zAxis = unit(cross(xAxis, yAxis));
  const basis = [xAxis, yAxis, zAxis], local = basis.map(() => []);
  for (let i = 0; i < piece.positions.length; i += 3) {
    const p = piece.positions.slice(i, i + 3).map((x, k) => x - piece.center[k]);
    basis.forEach((axis, k) => local[k].push(dot(p, axis)));
  }
  const size = local.map(a => Math.max(...a) - Math.min(...a));
  const radius = Math.min(piece.index === 0 ? 0.012 : 0.005, Math.min(...size) * 0.16);
  const part = roundedBox(material, 0, 0, 0, ...size, radius, opts);
  for (let i = 0; i < part.positions.length; i += 3) {
    const p = part.positions.slice(i, i + 3), n = part.normals.slice(i, i + 3);
    for (let k = 0; k < 3; k++) {
      part.positions[i + k] = piece.center[k] + basis.reduce((sum, axis, j) => sum + axis[k] * p[j], 0);
      part.normals[i + k] = basis.reduce((sum, axis, j) => sum + axis[k] * n[j], 0);
    }
  }
  return bounds(part);
}

function round(material, center, size, radius = 0.002) {
  return roundedBox(material, ...center, ...size, radius, opts);
}

function pin(material, x, y, z, radius = 0.005, length = 0.003, axis = 'z') {
  return cylinder(material, x, y, z, radius, length, { axis, seg: 6, res: 2 });
}

function ring(material, center, radius, width, axis = 'y', segments = 12) {
  const P = [], N = [], U = [], I = [];
  const place = (x, y, z) => axis === 'y' ? [x, y, z] : [x, z, y];
  // A flat annular surface is enough for print layers and hub washers.
  for (let s = 0; s <= segments; s++) for (const r of [radius - width, radius]) {
    const a = s / segments * Math.PI * 2, at = place(Math.cos(a) * r, 0, Math.sin(a) * r);
    P.push(...at.map((v, k) => v + center[k])); N.push(...place(0, 1, 0)); U.push(0, 0);
  }
  for (let s = 0; s < segments; s++) { const i = s * 2; I.push(i, i + 2, i + 1, i + 1, i + 2, i + 3); }
  const part = bounds({ material, positions: P, normals: N, uvs: U, indices: I, decal: true });
  allParts().push(part);
  return part;
}

const TILES = {
  screen: [0, 0, 256, 80], spool: [256, 0, 256, 80],
  title: [0, 80, 256, 80], caution: [256, 80, 256, 80],
  plate: [0, 160, 256, 256], fan: [256, 160, 128, 128],
  service: [384, 160, 128, 128], scale: [256, 288, 256, 48],
};

async function detailAtlas(colors) {
  const dark = rgb(colors.frame), steel = rgb(colors.steel), teal = rgb(colors.teal);
  const paper = hex(PALETTE.ivory), ink = hex(PALETTE.charcoal), cream = hex(PALETTE.cream);
  let grid = '';
  for (let i = 1; i < 10; i++) {
    const t = 12 + i * 23.2;
    grid += `<path d="M${t} 174V402M14 ${160 + t}H242"/>`;
  }
  let fan = '';
  for (let i = 0; i < 7; i++) fan += `<path d="M320 221Q349 187 355 219Q351 239 322 226" transform="rotate(${i * 360 / 7} 320 224)" fill="${steel}"/>`;
  let ruler = '';
  for (let i = 0; i < 26; i++) ruler += `<path d="M${261 + i * 9.6} 296v${i % 5 === 0 ? 23 : 11}"/>`;
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <g font-family="WenQuanYi Zen Hei, sans-serif">
      <rect width="256" height="80" fill="${teal}"/>
      <text x="13" y="28" fill="${paper}" font-size="21">인쇄 중 · PLA</text>
      <text x="14" y="57" fill="${paper}" font-size="17">노즐 200°  ·  베드 60°</text>
      <rect x="14" y="66" width="223" height="5" rx="2" fill="${dark}"/>
      <rect x="14" y="66" width="152" height="5" rx="2" fill="${cream}"/>
      <rect x="256" width="256" height="80" rx="10" fill="${paper}"/>
      <text x="384" y="37" text-anchor="middle" font-size="32" fill="${ink}">PLA</text>
      <text x="384" y="63" text-anchor="middle" font-size="20" fill="${ink}">1.75 mm · 교실용</text>
      <rect y="80" width="256" height="80" rx="8" fill="${paper}"/>
      <text x="128" y="113" text-anchor="middle" font-size="25" fill="${ink}">메이커 교실</text>
      <text x="128" y="144" text-anchor="middle" font-size="20" fill="${ink}">3D 프린터</text>
      <rect x="256" y="80" width="256" height="80" rx="8" fill="${cream}"/>
      <path d="M276 130L297 92L318 130Z" fill="none" stroke="${ink}" stroke-width="3"/>
      <text x="297" y="121" text-anchor="middle" font-size="24" fill="${ink}">!</text>
      <text x="405" y="112" text-anchor="middle" font-size="23" fill="${ink}">뜨거워요</text>
      <text x="405" y="143" text-anchor="middle" font-size="16" fill="${ink}">노즐에 손대지 않아요</text>
      <rect y="160" width="256" height="256" fill="${steel}"/>
      <g fill="none" stroke="${rgb(colors.steel.map(x => Math.min(1, x * 1.3)))}" stroke-width="0.75">${grid}<rect x="12" y="172" width="232" height="232" rx="3"/></g>
      <g fill="${cream}"><path d="M20 184h20v3H23v16h-3ZM216 184h20v19h-3v-16h-17ZM20 372h3v17h17v3H20ZM233 372h3v20h-20v-3h17Z"/></g>
      <rect x="256" y="160" width="128" height="128" fill="${dark}"/>
      <circle cx="320" cy="224" r="53" fill="none" stroke="${steel}" stroke-width="4"/>
      ${fan}<circle cx="320" cy="224" r="13" fill="${dark}"/>
      <g fill="${steel}"><circle cx="266" cy="170" r="4"/><circle cx="374" cy="170" r="4"/><circle cx="266" cy="278" r="4"/><circle cx="374" cy="278" r="4"/></g>
      <rect x="384" y="160" width="128" height="128" rx="5" fill="${paper}"/>
      <g fill="${ink}" text-anchor="middle"><text x="448" y="188" font-size="17">메이커 교실</text><text x="448" y="214" font-size="16">DC 24V</text><text x="448" y="237" font-size="15">사용 후 전원 끄기</text><text x="448" y="263" font-size="12">3D · PLA · 1.75</text></g>
      <rect x="256" y="288" width="256" height="48" fill="${steel}"/>
      <g stroke="${cream}" stroke-width="1.2">${ruler}</g>
    </g></svg>`, 512, 512);
}

function sticker(material, tile, center, w, h, facing = '+z') {
  const p = decal(material, ...center, w, h, facing), [x, y, tw, th] = TILES[tile];
  p.uvs = p.uvs.map((v, i) => i % 2 === 0 ? (x + 1 + v * (tw - 2)) / 512 : (y + 1 + v * (th - 2)) / 512);
  return p;
}

function finishEnvelope(row) {
  const parts = allParts();
  parts.forEach(bounds); // Quads' helper bounds include padding; fit actual vertices.
  const min = [0, 1, 2].map(k => Math.min(...parts.map(p => p.box.min[k])));
  const max = [0, 1, 2].map(k => Math.max(...parts.map(p => p.box.max[k])));
  const target = [row.w, row.h, row.d], scale = target.map((x, k) => x / (max[k] - min[k]));
  // Only microscopic catalog rounding and decal offsets are corrected here.
  if (scale.some(x => Math.abs(1 - x) > 0.003)) throw new Error('Detail exceeds source envelope');
  const origin = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2];
  for (const part of parts) {
    for (let i = 0; i < part.positions.length; i += 3) {
      const n = part.normals.slice(i, i + 3).map((x, k) => x / scale[k]);
      const norm = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) {
        part.positions[i + k] = (part.positions[i + k] - origin[k]) * scale[k];
        part.normals[i + k] = n[k] / norm;
      }
    }
    bounds(part);
  }
}

export default async function make(row) {
  const delta = row.short.endsWith('-003'), source = readOriginal(row.short);
  const materials = [], materialMap = new Map(), mapped = [];
  function sourceMaterial(piece) {
    const key = piece.sourceMaterial + '/' + piece.color.join(',');
    if (materialMap.has(key)) return materialMap.get(key);
    const compensation = (1 - piece.metallic) * (Math.max(...piece.color.slice(0, 3)) > 0.3 ? 1.1154 : 1);
    const color = piece.color.map((x, k) => k < 3 && piece.metallic > 0.3 ? x * compensation : x);
    const index = materials.length;
    materials.push({ name: piece.sourceMaterial + ' · original ' + index, color, ...(piece.alpha === 'BLEND' ? { alpha: 'blend' } : {}) });
    materialMap.set(key, index);
    return index;
  }
  for (const piece of source) {
    const index = sourceMaterial(piece); mapped.push(index);
    softenSource(piece, index);
  }
  const s = index => source[index], m = index => mapped[index];
  const BODY = m(0), RUBBER = m(1), FRAME = m(12), STEEL = m(15), ACCENT = m(delta ? 27 : 26);
  const BRASS = m(delta ? 25 : 22), TEAL = m(delta ? 30 : 29);
  const frameColor = materials[FRAME].color, steelColor = materials[STEEL].color;
  const atlas = materials.length;
  materials.push({ name: 'Shared Korean controls, bed grid and service markings', texture: 0 });

  const base = s(0), bezel = s(14), screen = s(delta ? 30 : 29), bed = s(15);
  // Keep the original control panel on the RIGHT side of the +z front.
  sticker(atlas, 'screen', [screen.center[0], screen.center[1], screen.box.max[2] + 0.00025], screen.size[0] * 0.96, screen.size[1] * 0.91);
  const knobX = bezel.box.max[0] - bezel.size[0] * 0.13;
  pin(STEEL, knobX, bezel.center[1], bezel.box.max[2] + 0.001, 0.012, 0.006);
  pin(FRAME, knobX, bezel.center[1], bezel.box.max[2] + 0.0042, 0.006, 0.001);
  sticker(atlas, 'title', [-row.w * 0.26, base.center[1] + 0.012, base.box.max[2] + 0.0007], 0.142, 0.044);
  sticker(atlas, 'caution', [-row.w * 0.245, base.box.max[1] + 0.0008, base.center[2] + 0.22], 0.152, 0.047, 'up');

  // Original grey steel plate, with a fine alignment grid and four corner clips.
  sticker(atlas, 'plate', [bed.center[0], bed.box.max[1] + 0.0004, bed.center[2]], bed.size[0] * 0.96, bed.size[2] * 0.96, 'up');
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = bed.center[0] + sx * bed.size[0] * 0.45, z = bed.center[2] + sz * bed.size[2] * 0.45;
    round(FRAME, [x, bed.box.max[1] + 0.003, z], [0.026, 0.006, 0.016], 0.0018);
    pin(STEEL, x, bed.box.max[1] + 0.007, z, 0.0035, 0.002, 'y');
  }

  // Small ventilation slots and a removable rear electronics cover.
  const sideX = base.box.max[0] + 0.0002;
  for (let i = 0; i < 6; i++) box(RUBBER, sideX, base.center[1], -0.145 + i * 0.021, 0.001, 0.038, 0.006);
  round(FRAME, [-0.03, base.center[1], base.box.min[2] + 0.0005], [0.24, base.size[1] * 0.66, 0.002], 0.0008);
  sticker(atlas, 'service', [-0.03, base.center[1], base.box.min[2] - 0.00075], 0.067, 0.067, '-z');
  for (const x of [-0.133, 0.073]) pin(STEEL, x, base.center[1], base.box.min[2] - 0.0007, 0.004, 0.001);

  // FDM first-layer brim touches the original sample; all its tiers are retained.
  const sample = s(delta ? 27 : 26), sampleRadius = sample.size[0] / 2;
  cylinder(ACCENT, sample.center[0], (sample.box.min[1] + bed.box.max[1]) / 2, sample.center[2], sampleRadius * 1.02,
    sample.box.min[1] - bed.box.max[1] + 0.0006, { seg: 12, res: 2 });
  // Fine raised concentric layer edges add the characteristic printed finish.
  for (let i = 1; i <= 4; i++) ring(ACCENT, [sample.center[0], sample.box.min[1] + i * 0.017, sample.center[2]], sampleRadius * 1.002, 0.0012);

  // Each reel retains its own source colour, diameter, axis and mount location.
  const reelFront = s(13), reelBack = s(12);
  for (const [reel, facing, side] of [[reelFront, '+z', 1], [reelBack, '-z', -1]]) {
    const z = side > 0 ? reel.box.max[2] + 0.0006 : reel.box.min[2] - 0.0006;
    sticker(atlas, 'spool', [reel.center[0], reel.center[1] + 0.052, z], 0.077, 0.024, facing);
  }
  const filament = s(delta ? 28 : 27), winding = materials.length;
  materials.push({ name: 'Fine filament winding, original filament hue', color: materials[ACCENT].color.map((v, k) => k < 3 ? v * 0.91 : v) });
  for (let i = 1; i <= 4; i++) cylinder(winding, filament.center[0], filament.center[1], filament.box.min[2] + filament.size[2] * i / 5,
    filament.size[0] / 2 + 0.0004, 0.0018, { axis: 'z', seg: 18, caps: false, res: 2 });
  // Recessed end screws on the substantial original tower columns.
  const towers = delta ? [16, 19, 22] : [16, 17, 18, 19];
  for (const index of towers) {
    const post = s(index);
    for (const y of [post.box.min[1] + 0.035, post.box.max[1] - 0.027]) {
      pin(STEEL, post.center[0], y, post.box.max[2] + 0.001, 0.0045, 0.003);
    }
  }
  if (delta) {
    for (const i of towers) {
      const post = s(i);
      box(RUBBER, post.center[0], post.center[1], post.box.max[2] + 0.0006, 0.006, post.size[1] - 0.07, 0.0015);
    }
    for (const i of [6, 7, 8]) {
      const carriage = s(i);
      for (const x of [-0.021, 0.021]) pin(STEEL, carriage.center[0] + x, carriage.center[1], carriage.box.max[2] + 0.001, 0.004, 0.003);
    }
    // Source brass effector remains the same diameter, with two cooling fins.
    const nozzle = s(25);
    for (const y of [nozzle.center[1] + 0.006, nozzle.center[1] + 0.019]) ring(BRASS, [nozzle.center[0], y, nozzle.center[2]], nozzle.size[0] * 0.51, 0.003);
  } else {
    // The rails are at their original equal height and original z separation.
    const head = s(10);
    sticker(atlas, 'fan', [head.center[0], head.center[1] + 0.006, head.box.max[2] + 0.0008], 0.091, 0.091);
    for (const i of [20, 21]) {
      const rail = s(i);
      for (const side of [-1, 1]) cylinder(STEEL, side * (rail.size[0] / 2 - 0.012), rail.center[1], rail.center[2],
        0.017, 0.024, { axis: 'x', seg: 8, caps: false, res: 2 });
    }
    const glass = [s(30), s(31)];
    for (const pane of glass) {
      const side = Math.sign(pane.center[0]);
      for (const z of [pane.box.min[2] + 0.003, pane.box.max[2] - 0.003]) {
        round(FRAME, [pane.center[0] + side * 0.004, pane.box.min[1] + 0.031, z], [0.012, 0.024, 0.022], 0.002);
        box(FRAME, pane.center[0] + side * 0.004, pane.box.max[1] - 0.008, z, 0.012, 0.035, 0.022);
      }
    }
    // Keep the original small brass side handle exactly on the right pane.
    const handle = s(23);
    for (const y of [handle.box.min[1] + 0.008, handle.box.max[1] - 0.008]) pin(STEEL, handle.center[0], y, handle.box.max[2] + 0.001, 0.004, 0.003);
  }

  finishEnvelope(row);
  return {
    materials,
    textures: [await detailAtlas({ frame: frameColor, steel: steelColor, teal: materials[TEAL].color })],
    bake: { strength: 0.06 },
  };
}
