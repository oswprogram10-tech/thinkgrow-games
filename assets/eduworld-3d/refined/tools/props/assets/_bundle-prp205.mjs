// prp205: refine the actual six source figures, preserving every measured body/held-item shell.
import { allParts, roundedBox, cylinder } from '../../kit.mjs';
import { fabricTexture, woodTexture, paintTexture, drawing, WOODS } from '../../style.mjs';
import { loadOriginal, components } from './_bundle-prp205-original.mjs';
import { softenedShell, atlasDecal, surfaceZ, ribbon, fitSourceEnvelope } from './_bundle-prp205-geometry.mjs';

const IVORY = [218, 204, 175], INK = [85, 109, 118];
const rects = { science: [0, 0, 128, 96], homeroom: [128, 0, 128, 96], art: [256, 0, 128, 96],
  notes: [0, 96, 256, 224], chart: [256, 96, 256, 224], tubes: [0, 320, 192, 64], plants: [192, 320, 192, 64],
  paint: [0, 384, 192, 64], care: [192, 384, 192, 64], sample: [384, 320, 64, 64], swatch: [384, 384, 128, 128] };

// All variants use these same four texture images. Colour stays in the original per-shell
// material, so the common neutral weave and grain cannot swap a variant's garment hues.
async function sharedTextures() {
  // GLB factors and vertex colours are linear; image colours are sRGB. Encode ivory
  // accordingly so added paper matches the original paper rather than becoming tan.
  const paper = '#' + IVORY.map(v => {
    const linear = v / 255, srgb = linear <= .0031308 ? linear * 12.92 : 1.055 * Math.pow(linear, 1 / 2.4) - .055;
    return Math.round(srgb * 255).toString(16).padStart(2, '0');
  }).join('');
  const badge = (x, title, sub) => `<g transform="translate(${x},0)"><rect x="2" y="2" width="124" height="92" rx="7" fill="${paper}"/><path d="M8 17H120" stroke="#556d76" stroke-width="4"/><text x="64" y="52" font-size="28" text-anchor="middle">${title}</text><text x="64" y="78" font-size="17" text-anchor="middle">${sub}</text></g>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${paper}"/>
  <g font-family="WenQuanYi Zen Hei,sans-serif" fill="#556d76">${badge(0, '과학', '관찰 · 탐구')}${badge(128, '담임', '우리 반')}${badge(256, '미술', '상상 · 표현')}
  <g transform="translate(0,96)"><text x="128" y="31" font-size="22" text-anchor="middle">우리 반 배움 기록</text><path d="M19 42H236" stroke="#556d76" stroke-width="2"/>
    <text x="29" y="69" font-size="15">오늘도 함께 배워요</text>
    ${[88, 119, 150, 181].map((y, i) => `<rect x="25" y="${y}" width="12" height="12" rx="2" fill="none" stroke="#556d76" stroke-width="1.3"/><path d="M27 ${y + 5}l3 4 6-8M48 ${y + 3}H${205 - i * 19}M48 ${y + 10}H${173 - i * 14}" fill="none" stroke="#556d76" stroke-width="1.4"/>`).join('')}
    <text x="222" y="211" font-size="13" text-anchor="end">함께 성장해요</text></g>
  <g transform="translate(256,96)"><text x="128" y="29" font-size="22" text-anchor="middle">이번 주 학급 안내</text><path d="M20 41H235" stroke="#556d76" stroke-width="2"/>
    <text x="27" y="65" font-size="15">배움과 나눔</text><path d="M32 85H224M32 117H224M32 149H224M32 181H224M32 85V182" fill="none" stroke="#556d76" stroke-opacity=".34" stroke-width="1"/>
    <path d="M42 164L88 112L131 144L178 97L215 121" fill="none" stroke="#8882b3" stroke-width="3"/>
    ${[[42, 164], [88, 112], [131, 144], [178, 97], [215, 121]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#8882b3"/>`).join('')}
    <text x="224" y="211" font-size="13" text-anchor="end">서로 도와요</text></g>
  <g font-size="23" text-anchor="middle"><text x="96" y="360">실험 도구</text><text x="288" y="360">씨앗 관찰</text><text x="96" y="425">색을 살펴봐요</text><text x="288" y="425">천천히 빚어요</text></g>
  <text x="416" y="360" font-size="25" text-anchor="middle">관찰</text><g stroke="#556d76" stroke-width="2"><path d="M393 375H438M394 399H413M394 410H407M394 421H413M394 432H407"/></g>
  <g stroke="#556d76" stroke-width="1" opacity=".6"><path d="M15 472H170M15 477H170"/><path d="M420 472h75M420 481h55"/></g></g></svg>`;
  return [await fabricTexture([255, 255, 255], { size: 128, seed: 51 }),
    await woodTexture({ base: [255, 255, 255], grain: WOODS.oak.grain }, { size: 128, seed: 3, marks: false }),
    await paintTexture([255, 255, 255], { size: 128, seed: 31, chips: 1 }), await drawing(svg, 512, 512)];
}

function soft(mat, x, y, z, w, h, d, r = 0.002) {
  return roundedBox(mat, x, y, z, w, h, d, Math.min(r, w * .24, h * .24, d * .24), { seg: 1, res: 1, uv: .38 });
}

export default async function make(row) {
  // Read each figure's own original on every build: source colours are COLOR_0 under
  // white glTF materials. Never use a sibling's palette or a memorised approximation.
  const source = loadOriginal(row.short), cs = components(source), role = row.short.split('-')[1], second = row.short.includes('-002-');
  const materials = [], materialIds = new Map();
  const mat = (color, texture, name = 'Source colour') => {
    const factor = color.map(v => v / 255), key = `${factor.join(',')}|${texture ?? ''}`;
    if (!materialIds.has(key)) { materialIds.set(key, materials.length); materials.push({ name, color: [...factor, 1], ...(texture === undefined ? {} : { texture }) }); }
    return materialIds.get(key);
  };
  const tone = (c, k) => mat(c.map(v => Math.min(255, v * k)), undefined, 'Tone-on-tone stitching');
  const outfit = cs[13].color, skin = cs[37].color, hair = cs[40].color;
  const cloth = mat(outfit, 0, 'Original garment colour · woven fabric'), seam = tone(outfit, .91), thread = tone(outfit, 1.065);
  const ivory = mat(IVORY, 0, 'Original warm ivory'), ink = mat(INK, 2, 'Original blue-grey trim'), tanColor = cs.find(c => c.color.join(',') === '154,108,62')?.color;
  const tan = tanColor ? mat(tanColor, 1, 'Original warm tan accessory') : ink;
  const atlas = materials.length; materials.push({ name: 'Shared Korean school detail atlas', texture: 3 });

  const garment = c => c.id === 13 || [14, 15, 16, 25, 26, 27].includes(c.id) ||
    (role === 'science' && c.primitive.material === 0 && c.color.join(',') === outfit.join(',')) ||
    (role === 'art' && c.id >= 44 && c.primitive.material === 0 && (c.color.join(',') === outfit.join(',') || c.color.join(',') === IVORY.join(',')));
  for (const c of cs) {
    const isWood = c.color.join(',') === '154,108,62';
    const texture = garment(c) ? 0 : isWood ? 1 : c.id < 13 ? 0 : c.color.join(',') === hair.join(',') || c.color.join(',') === skin.join(',') ? undefined : 2;
    softenedShell(c, mat(c.color, texture, `Source shell ${c.id} · ${c.color.join('/')}`));
  }

  const torso = cs[13], [tx, ty] = torso.center, [tw, th] = torso.size;
  // Neck binding, placket, rolled hem, and pocket stitching remain flat against the
  // original tapered torso; the broad shoulders and original torso length are retained.
  ribbon(seam, torso, [[tx - tw * .20, torso.max[1] - .029], [tx - tw * .12, torso.max[1] - .047], [tx + tw * .12, torso.max[1] - .047], [tx + tw * .20, torso.max[1] - .029]], .0025);
  ribbon(thread, torso, [[tx - tw * .36, torso.min[1] + .022], [tx, torso.min[1] + .020], [tx + tw * .36, torso.min[1] + .022]], .0018);
  ribbon(seam, torso, [[tx, torso.min[1] + .040], [tx, torso.max[1] - .070]], .0018);
  ribbon(seam, torso, [[tx, torso.min[1] + .035], [tx, torso.max[1] - .050]], .0015, false);
  for (const id of [1, 7]) {
    const c = cs[id], [x, y] = c.center, h = c.size[1], z = surfaceZ(c, x, y);
    ribbon(tone(c.color, 1.08), c, [[x, y - h * .36], [x + (id === 1 ? -.004 : .004), y], [x, y + h * .36]], .0016);
    ribbon(tone(c.color, 1.06), c, [[x - c.size[0] * .22, c.min[1] + .022], [x + c.size[0] * .22, c.min[1] + .022]], .002);
  }
  for (const id of [0, 6]) {
    const c = cs[id], [x, y] = c.center;
    ribbon(tone(c.color, 1.13), c, [[x - c.size[0] * .34, y - .028], [x, y - .034], [x + c.size[0] * .34, y - .028]], .0022);
    ribbon(tone(c.color, 1.10), c, [[x - c.size[0] * .23, y + .020], [x, y + .027], [x + c.size[0] * .23, y + .020]], .002);
  }

  const badge = cs.find(c => c.primitive.material === 2 && c.vertices.length === 36 && c.size[0] > .075 && c.size[0] < .10);
  if (badge) {
    atlasDecal(atlas, badge.center[0], badge.center[1], badge.max[2] + .0007, badge.size[0] * .94, badge.size[1] * .90, rects[role]);
    // The small pin and stitched border are inside the original badge envelope.
    soft(ink, badge.center[0], badge.max[1] - .005, badge.max[2] + .0010, .016, .003, .0016, .0003);
  }
  // Tonal ear contour and hair parting add detail without increasing head or hair bounds.
  for (const id of [38, 39]) {
    const c = cs[id]; ribbon(tone(skin, .90), c, [[c.center[0], c.center[1] - .014], [c.center[0] + (id === 38 ? -.005 : .005), c.center[1]], [c.center[0], c.center[1] + .014]], .0015);
  }
  for (const pupil of cs.filter(c => c.primitive.material === 2 && c.size[0] < .018 && c.size[1] > .020 && c.center[1] > row.h * .88)) {
    const x = pupil.center[0] - .0020, y = pupil.center[1] + .0040;
    cylinder(mat(IVORY), x, y, surfaceZ(pupil, x, y) + .0005, .0015, .0007, { axis: 'z', seg: 6, res: 1 });
  }
  const crown = cs[40];
  ribbon(tone(hair, 1.11), crown, [[crown.center[0] - .025, crown.max[1] - .015], [crown.center[0] - .028, crown.center[1] + .010], [crown.center[0] - .018, crown.min[1] + .010]], .0015);
  for (const id of role === 'science' ? [18, 29] : [16, 27]) {
    const cuff = cs[id];
    ribbon(tone(outfit, .92), cuff, [[cuff.min[0] + .019, cuff.center[1] - .012], [cuff.center[0], cuff.center[1] - .016], [cuff.max[0] - .019, cuff.center[1] - .012]], .0018);
  }
  for (const c of cs.filter(c => c.id > 40 && c.id < 44 && c.color.join(',') === hair.join(',') && c.size[1] > .15)) {
    ribbon(tone(hair, 1.12), c, [[c.center[0] - .010, c.min[1] + .030], [c.center[0] - .015, c.center[1]], [c.center[0] - .009, c.max[1] - .030]], .0016, false);
  }

  if (role === 'science') {
    const tray = cs[second ? 49 : 46];
    atlasDecal(atlas, 0, tray.center[1] - .001, tray.max[2] + .0005, .125, .025, second ? rects.plants : rects.tubes);
    for (const c of cs.filter(c => c.primitive.material === 0 && c.vertices.length === 36 && c.size[0] < .045 && c.size[1] > .18)) {
      // Existing blue-grey coat pocket strips: a pressed edge and ivory hem stitch.
      ribbon(tone(c.color, 1.10), c, [[c.min[0] + .004, c.min[1] + .012], [c.max[0] - .004, c.min[1] + .012]], .0016);
    }
    const coatPanels = cs.filter(c => c.primitive.material === 0 && c.vertices.length === 36 && c.size[1] > .34 && c.color.join(',') === IVORY.join(','));
    for (const c of coatPanels) {
      ribbon(tone(IVORY, .94), c, [[c.min[0] + .016, c.min[1] + .017], [c.max[0] - .016, c.min[1] + .017]], .002);
      const x = c.center[0], y = c.center[1] + .040;
      ribbon(tone(IVORY, .92), c, [[x - .054, y + .035], [x - .050, y - .032], [x + .050, y - .032], [x + .054, y + .035]], .0015);
    }
    if (!second) {
      for (const id of [49, 51, 53]) {
        const c = cs[id], [x, y] = c.center;
        atlasDecal(atlas, x, y + .010, c.max[2] + .0005, .026, .055, [388, 388, 30, 61]);
        ribbon(tone(c.color, 1.13), c, [[x - .014, c.min[1] + .020], [x - .014, c.max[1] - .020]], .003);
        const cap = cs[id + 1];
        for (const dx of [-.014, 0, .014]) ribbon(tone(cap.color, .88), cap, [[x + dx, cap.min[1] + .006], [x + dx, cap.max[1] - .005]], .0014);
      }
    } else {
      for (const id of [52, 56, 60, 64]) {
        const pot = cs[id], [x, y, z] = pot.center, soil = tone(tanColor, .55);
        soft(soil, x, pot.max[1] + .0004, z, pot.size[0] * .80, .002, pot.size[2] * .81, .0004);
        ribbon(tone(tanColor, 1.10), pot, [[pot.min[0] + .005, pot.max[1] - .008], [pot.max[0] - .005, pot.max[1] - .008]], .003);
        atlasDecal(atlas, x, y - .002, pot.max[2] + .0005, .040, .019, rects.sample);
        for (const leaf of [cs[id + 2], cs[id + 3]]) ribbon(tone(leaf.color, 1.15), leaf,
          [[leaf.min[0] + .008, leaf.center[1]], [leaf.max[0] - .008, leaf.center[1]]], .0014);
      }
    }
  } else if (role === 'homeroom') {
    const board = cs[second ? 45 : 50], clip = cs[second ? 46 : 51];
    const [x, y] = board.center, [w, h] = board.size;
    // The ORIGINAL ivory clipboard, at its original (asymmetric in 002) location.
    // Keep the original two note rules / lilac chart in their original locations.
    // A concise heading and small notes sit in the remaining whitespace.
    atlasDecal(atlas, x, y + h * .343, board.max[2] + .0006, w * .80, .030,
      second ? [256, 100, 256, 32] : [0, 100, 256, 32]);
    if (second) {
      atlasDecal(atlas, x + .040, y - h * .370, board.max[2] + .0007, .132, .021, [342, 293, 146, 22]);
    } else {
      atlasDecal(atlas, x, y - .057, board.max[2] + .0007, w * .80, .103, [18, 176, 220, 118]);
    }
    ribbon(tone(IVORY, .92), board, [[x - w * .43, y - h * .44], [x + w * .41, y - h * .44]], .0014);
    for (const side of [-1, 1]) cylinder(ivory, x + side * clip.size[0] * .36, clip.center[1], clip.max[2] + .0005, .0023, .0012, { axis: 'z', seg: 6, res: 1 });
    ribbon(tone(INK, .82), clip, [[clip.min[0] + .010, clip.center[1] - .004], [clip.max[0] - .010, clip.center[1] - .004]], .0013);
    const pocket = cs[second ? 58 : 62];
    ribbon(tone(IVORY, .90), pocket, [[pocket.min[0] + .008, pocket.max[1] - .012], [pocket.min[0] + .008, pocket.min[1] + .008], [pocket.max[0] - .008, pocket.min[1] + .008], [pocket.max[0] - .008, pocket.max[1] - .012]], .0015);
    const pouch = cs[second ? 44 : 49];
    ribbon(tone(tanColor, .85), pouch, [[pouch.min[0] + .009, pouch.max[1] - .016], [pouch.max[0] - .009, pouch.max[1] - .016]], .002);
    soft(tan, pouch.center[0] + .025, pouch.max[1] - .034, pouch.max[2] + .0005, .014, .012, .0015, .0004);
  } else {
    const apron = cs[second ? 44 : 49], pocket = cs[second ? 47 : 52], [x, y] = apron.center;
    ribbon(tone(IVORY, .91), apron, [[apron.min[0] + .010, apron.max[1] - .010], [apron.min[0] + .010, apron.min[1] + .014], [apron.max[0] - .010, apron.min[1] + .014], [apron.max[0] - .010, apron.max[1] - .010]], .0018);
    ribbon(thread, pocket, [[pocket.min[0] + .009, pocket.max[1] - .010], [pocket.min[0] + .009, pocket.min[1] + .008], [pocket.max[0] - .009, pocket.min[1] + .008], [pocket.max[0] - .009, pocket.max[1] - .010]], .0018);
    ribbon(seam, pocket, [[pocket.center[0] + .030, pocket.min[1] + .008], [pocket.center[0] + .030, pocket.max[1] - .010]], .0015);
    atlasDecal(atlas, pocket.center[0] - .016, pocket.center[1], pocket.max[2] + .0006, .125, .023, second ? rects.care : rects.paint);
    for (const id of second ? [45, 46] : [50, 51]) {
      const c = cs[id]; soft(ink, c.center[0], c.min[1] + .020, c.max[2] - .002, .007, .008, .002, .0005);
    }
    if (!second) {
      const palette = cs[56], brush = cs[57], ferrule = cs[58], bristle = cs[59];
      // Preserve the horizontal palette in the left hand and the tall brush in the right.
      const thumb = cs[19];
      cylinder(tone(tanColor, .68), thumb.center[0] + .025, palette.max[1] + .0005, palette.center[2] + .010, .011, .0014, { axis: 'y', seg: 10, res: 1 });
      for (const c of cs.filter(c => c.primitive.material === 2 && c.id >= 68)) {
        cylinder(tone(c.color, 1.12), c.center[0] - .003, c.max[1] + .0005, c.center[2], .004, .0010, { axis: 'y', seg: 6, res: 1 });
      }
      for (const y of [ferrule.min[1] + .014, ferrule.max[1] - .014]) ribbon(tone(ferrule.color, .82), ferrule, [[ferrule.min[0] + .008, y], [ferrule.max[0] - .008, y]], .0025);
      for (const dx of [-.022, -.011, 0, .011, .022]) ribbon(tone(tanColor, .80), bristle, [[bristle.center[0] + dx, bristle.min[1] + .004], [bristle.center[0] + dx * .85, bristle.max[1] - .004]], .0014);
      ribbon(tone(tanColor, 1.12), brush, [[brush.center[0] - .004, brush.min[1] + .022], [brush.center[0] - .004, brush.max[1] - .022]], .0018);
    } else {
      // The source carries an ochre clay study, not a replacement vessel with a new neck.
      const clay = cs[51], [x, y] = clay.center;
      for (const dy of [-.095, -.052, .012, .071]) {
        ribbon(tone(tanColor, .94), clay, [[x - .069, y + dy + .004], [x - .035, y + dy], [x, y + dy - .002], [x + .039, y + dy], [x + .068, y + dy + .003]], .0013);
      }
      ribbon(tone(tanColor, 1.055), clay, [[x - .075, y - .025], [x - .081, y + .020], [x - .061, y + .066]], .002);
    }
  }

  fitSourceEnvelope(source, row);
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds the 6000-point budget`);
  const textures = await sharedTextures();
  if (textures.length > 6) throw new Error('prp205 texture budget exceeded');
  // Mild AO keeps the source's clear ivory, green and lilac readable at contact points.
  return { materials, textures, bake: { strength: .12, far: .07 } };
}
