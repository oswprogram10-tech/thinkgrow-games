import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, drawing, woodTexture, roofTexture, tileTexture } from '../../style.mjs';
import { originalParts, bounds } from './_bundle-bld117-original.mjs';

const linear = (v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const color = (rgb) => [...rgb.map(linear), 1];
const near = (a, b, tolerance = 0.012) => Math.abs(a - b) < tolerance;
const colorIs = (p, r, g, b) => near(p.sourceColor[0], r) && near(p.sourceColor[1], g) && near(p.sourceColor[2], b);
const simple = { seg: 8, res: 10 };
const soft = { seg: 1, res: 10 };

// The identical atlas is shared by every member of the bundle; all other recipes are shared too.
async function signs() {
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="#f8f4e8"/>
    <g fill="#405f62" font-family="WenQuanYi Zen Hei" text-anchor="middle">
      <rect x="7" y="7" width="498" height="114" rx="8" fill="none" stroke="#78b2b0" stroke-width="5"/>
      <text x="256" y="69" font-size="58" font-weight="bold">해물탕집</text>
      <text x="256" y="103" font-size="20">바다의 맛 · 따뜻한 한 끼</text>
      <rect x="7" y="135" width="498" height="114" rx="8" fill="none" stroke="#ce9678" stroke-width="5"/>
      <text x="256" y="197" font-size="58" font-weight="bold">죽 전문점</text>
      <text x="256" y="231" font-size="20">정성으로 끓인 건강한 한 그릇</text>
      <rect x="5" y="261" width="118" height="118" rx="5" fill="#5c708c"/>
      <rect x="133" y="261" width="118" height="118" rx="5" fill="#5c708c"/>
      <g fill="#f8f4e8" font-size="22">
        <text x="64" y="286" font-size="18">오늘의 메뉴</text><text x="64" y="315">해물탕</text><text x="64" y="342">꽃게탕</text><text x="64" y="367" font-size="17">신선한 한 상</text>
        <text x="192" y="286" font-size="18">오늘의 메뉴</text><text x="192" y="315">전복죽</text><text x="192" y="342">단호박죽</text><text x="192" y="367" font-size="17">매일 정성껏</text>
      </g>
      <rect x="2" y="386" width="124" height="60" rx="5" fill="#78b2b0"/>
      <text x="64" y="427" font-size="29" fill="#f8f4e8">영업중</text>
      <rect x="130" y="386" width="124" height="60" rx="5" fill="#5c708c"/>
      <text x="192" y="427" font-size="35" fill="#f8f4e8">12-3</text>
      <rect x="258" y="386" width="124" height="60" rx="5" fill="#5c708c"/>
      <text x="320" y="427" font-size="35" fill="#f8f4e8">12-5</text>
      <rect x="386" y="386" width="124" height="60" rx="5" fill="#ce9678"/>
      <text x="448" y="427" font-size="28" fill="#f8f4e8">준비실</text>
      <text x="64" y="487" font-size="25">분리수거</text><text x="192" y="487" font-size="25">포장 가능</text>
      <text x="320" y="487" font-size="26">어서오세요</text><text x="448" y="487" font-size="24">신선한 재료</text>
    </g>
    <g fill="#78b2b0" stroke="#78b2b0" stroke-width="3" stroke-linejoin="round">
      <ellipse cx="55" cy="61" rx="22" ry="13"/><path d="M75 61l18-15v30z"/>
      <path d="M421 61q29 38 58 0z" fill="#ce9678" stroke="#ce9678"/>
      <path d="M434 51q-8-9 0-17m13 17q-8-9 0-17m13 17q-8-9 0-17" fill="none"/>
      <path d="M29 190q27 38 54 0z" fill="#ce9678" stroke="#ce9678"/>
      <path d="M42 181q-8-9 0-17m13 17q-8-9 0-17m13 17q-8-9 0-17" fill="none"/>
      <ellipse cx="450" cy="176" rx="7" ry="15"/><path d="M450 188v30" stroke-width="5"/>
    </g><circle cx="45" cy="58" r="3" fill="#f8f4e8"/>
    </svg>`, 512, 512);
}

async function windowDisplays(originalColor) {
  const srgb = (c) => Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055));
  const jade = '#' + originalColor.slice(0, 3).map((c) => srgb(c).toString(16).padStart(2, '0')).join('');
  // Quiet, flat jade panes with goods drawn behind them, as required for the game's opaque glazing.
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">
    <rect width="256" height="256" fill="${jade}"/>
    <g opacity="0.73">
      <g fill="#f2ead6"><path d="M5 5h9v109l-9 6zM114 5h9v115l-9-6z"/>
        <path d="M24 96h30q-2 15-15 15T24 96M73 96h30q-2 15-15 15T73 96"/>
        <ellipse cx="39" cy="96" rx="15" ry="4"/><ellipse cx="88" cy="96" rx="15" ry="4"/>
      </g>
      <path d="M28 95q11-5 22 0M77 95q11-5 22 0" fill="none" stroke="#ce9678" stroke-width="3"/>
      <path d="M18 113h92" stroke="#c6b597" stroke-width="4"/>
      <rect x="48" y="31" width="33" height="24" rx="4" fill="#a1b6b0"/>
      <path d="M44 32h41M43 41h6m32 0h6" stroke="#f2ead6" stroke-width="3"/>
      <rect x="61" y="25" width="7" height="5" rx="2" fill="#c6b597"/>
      <path d="M38 60h53" stroke="#c6b597" stroke-width="3"/>
      <g transform="translate(128 0)">
        <path d="M5 5h20l-5 95-15 6zM104 5h19v101l-14-6z" fill="#f2ead6"/>
        <path d="M11 5v87m6-87v87m94-87v87m6-87v87" stroke="#ded0b4" stroke-width="2"/>
        <path d="M49 100h29l-4 16H53z" fill="#ce9678"/><path d="M64 103V72" stroke="#78b2b0" stroke-width="3"/>
        <path d="M64 90q-19 2-19-14 16-2 19 14m0-9q18 0 18-14-15-3-18 14" fill="#78b2b0"/>
        <path d="M33 118h63" stroke="#c6b597" stroke-width="3"/>
      </g>
      <g transform="translate(0 128)">
        <path d="M8 5h8v112H8m104-112h8v112h-8" fill="#f2ead6"/>
        <path d="M20 112h88" stroke="#c6b597" stroke-width="4"/>
        <path d="M49 95h30l-5 16H54z" fill="#ce9678"/><path d="M64 97V64" stroke="#78b2b0" stroke-width="3"/>
        <path d="M64 85q-23-1-20-17 17-1 20 17m0-6q20-2 20-19-19 0-20 19" fill="#78b2b0"/>
      </g>
    </g></svg>`, 256, 256);
}

function label(material, rect, x, y, z, w, h, facing = '+z') {
  const part = decal(material, x, y, z, w, h, facing);
  const [u, v, du, dv] = rect;
  part.uvs = [u, v + dv, u + du, v + dv, u + du, v, u, v];
  return part;
}

function foodSurface(material, x, y, z, radius) {
  const positions = [x, y, z], normals = [0, 1, 0], uvs = [0.5, 0.5], indices = [];
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    positions.push(x + Math.cos(a) * radius, y, z + Math.sin(a) * radius);
    normals.push(0, 1, 0); uvs.push(0.5 + Math.cos(a) / 2, 0.5 + Math.sin(a) / 2);
    indices.push(0, (i + 1) % 8 + 1, i + 1);
  }
  allParts().push({ material, positions, normals, uvs, indices, decal: true,
    box: { min: [x - radius, y - 0.001, z - radius], max: [x + radius, y + 0.001, z + radius] } });
}

// A rectangular wall subdivided only at the original openings. No catalog face is opened up.
function piercedWall(material, center, width, height, depth, openings, side = false) {
  const lowU = center[0] - width / 2, lowY = center[1] - height / 2;
  const cutsY = [...new Set([lowY, lowY + height, ...openings.flatMap((o) => [o.y - o.h / 2, o.y + o.h / 2])])].sort((a, b) => a - b);
  for (let b = 1; b < cutsY.length; b++) {
    const y = (cutsY[b - 1] + cutsY[b]) / 2, h = cutsY[b] - cutsY[b - 1];
    if (y < lowY || y > lowY + height || h < 0.001) continue;
    const holes = openings.filter((o) => Math.abs(y - o.y) < o.h / 2 - 0.0001).sort((a, b) => a.u - b.u);
    let start = lowU;
    for (const hole of [...holes, { u: lowU + width, w: 0 }]) {
      const end = hole.u - hole.w / 2, w = end - start;
      if (w > 0.001) {
        if (side) box(material, center[2], y, (start + end) / 2, depth, h, w);
        else box(material, (start + end) / 2, y, center[2], w, h, depth);
      }
      start = Math.max(start, hole.u + hole.w / 2);
    }
  }
}

export default async function make(row) {
  const expanded = row.short.includes('-b-v1');
  const seafood = row.short.includes('-08-');
  const parts = originalParts(row.short);
  const materials = [], textures = [];
  const solid = (name, rgb) => (materials.push({ name, color: color(rgb) }) - 1);
  const raw = (name, rgba, alpha) => (materials.push({ name, color: rgba, ...(alpha ? { alpha } : {}) }) - 1);
  const tex = (name, index) => (materials.push({ name, texture: index }) - 1);
  textures.push(await signs(), await woodTexture('oak', { size: 128, marks: false }),
    await roofTexture(P.navy, { size: 128, rows: 10 }),
    await tileTexture(P.sand, { size: 128, count: 6, grout: P.cream }));
  const ATLAS = tex('Shared Korean restaurant signs', 0), WOOD = tex('Oiled oak', 1), ROOF = tex('Slate roof tiles', 2), TILE = tex('Glazed footing tiles', 3);
  const WALL = solid('Flat painted render', seafood ? (expanded ? P.peach : P.butter) : (expanded ? P.sage : P.mint));
  const IVORY = raw('Existing warm ivory window joinery', [0.947, 0.871, 0.708, 1]);
  const ACCENT = solid('Restaurant painted joinery', seafood ? (expanded ? P.navy : P.teal) : (expanded ? P.teal : P.clay));
  const DARK = solid('Charcoal rubber and fan', P.charcoal), STEEL = solid('Brushed grey utility metal', P.warmGrey);
  const BRASS = solid('Brass handles', P.brass), CLAY = solid('Terracotta planters', P.clay);
  const GREEN = solid('Fresh leaves', P.teal), LEAF = solid('New leaves', P.sage), CREAM = solid('Ceramic bowls', P.ivory);
  const BUTTER = solid('Door light and porridge', P.butter), PEACH = solid('Food and flowers', P.peach);
  const originalGlass = parts.find((p) => colorIs(p, 0.347, 0.624, 0.558)).sourceColor;
  const GLASS = raw('Clean opaque original jade glass', originalGlass);
  textures.push(await windowDisplays(originalGlass));
  const DISPLAY = tex('Opaque jade panes with drawn interior displays', 4);
  const cache = new Map();
  function originalMaterial(part) {
    if (colorIs(part, 0.863, 0.776, 0.604)) return WALL;
    if (colorIs(part, 0.947, 0.871, 0.708)) return IVORY;
    if (colorIs(part, 0.138, 0.262, 0.227)) return ACCENT;
    const key = part.sourceColor.join(',');
    if (!cache.has(key)) cache.set(key, raw('Catalog finish ' + cache.size, part.sourceColor, part.sourceAlpha === 'BLEND' ? 'blend' : undefined));
    return cache.get(key);
  }

  const bodyPart = parts.find((p) => colorIs(p, 0.863, 0.776, 0.604) && bounds(p).w > 4 && bounds(p).h > 2);
  const body = bounds(bodyPart), front = body.z + body.d / 2, back = body.z - body.d / 2;
  const right = body.x + body.w / 2, left = body.x - body.w / 2, top = body.y + body.h / 2;
  const glassParts = parts.filter((p) => colorIs(p, 0.347, 0.624, 0.558));
  const frontPanes = glassParts.filter((p) => bounds(p).d < 0.05).map(bounds);
  const sidePanes = glassParts.filter((p) => bounds(p).w < 0.05).map(bounds);
  const signPart = parts.find((p) => colorIs(p, 0.138, 0.262, 0.227) && bounds(p).y > 2 && bounds(p).w > 1);
  const sign = bounds(signPart);
  const canopyPart = parts.find((p) => (colorIs(p, 0.283, 0.366, 0.181) || colorIs(p, 0.485, 0.159, 0.089)) && bounds(p).w > 4);
  const canopy = bounds(canopyPart);
  const frontLeaf = parts.find((p) => colorIs(p, 0.138, 0.262, 0.227) && bounds(p).z > front && bounds(p).y < 1.5);
  const oldDoor = bounds(frontLeaf), shift = row.entrance.z - (oldDoor.z + oldDoor.d / 2);

  for (const part of parts) {
    const q = bounds(part);
    // Replace the cup pictogram with readable Korean lettering in the same sign location.
    if (part.material === 2 && !colorIs(part, 0.347, 0.624, 0.558)) continue;
    if (part === signPart || part === bodyPart) continue;
    if (part === canopyPart && expanded) {
      // A nine-millimetre inset under the stripe caps avoids coplanar faces at the catalog's front bound.
      const face = q.z + q.d / 2;
      for (let i = 2; i < part.positions.length; i += 3) if (near(part.positions[i], face, 0.0001)) part.positions[i] -= 0.009;
      part.box.max[2] -= 0.009;
    }
    const pane = glassParts.find((p) => {
      const g = bounds(p);
      return near(q.y, g.y) && ((q.d < 0.09 && g.d < 0.05 && near(q.x, g.x) && near(q.w, g.w + 0.13) && near(q.h, g.h + 0.13)) ||
        (q.w < 0.09 && g.w < 0.05 && near(q.z, g.z) && near(q.d, g.d + 0.13) && near(q.h, g.h + 0.13)));
    });
    if (pane) {
      // Four bars keep the exact original section; the old solid frame backing is opened for a real display.
      if (q.d < 0.09) {
        for (const s of [-1, 1]) box(IVORY, q.x + s * (q.w - 0.065) / 2, q.y, q.z, 0.065, q.h, q.d);
        for (const s of [-1, 1]) box(IVORY, q.x, q.y + s * (q.h - 0.065) / 2, q.z, q.w - 0.13, 0.065, q.d);
      } else {
        for (const s of [-1, 1]) box(IVORY, q.x, q.y, q.z + s * (q.d - 0.065) / 2, q.w, q.h, 0.065);
        for (const s of [-1, 1]) box(IVORY, q.x, q.y + s * (q.h - 0.065) / 2, q.z, q.w, 0.065, q.d - 0.13);
      }
      continue;
    }
    // The catalog entrance is a little forward of the original door. Extend a small sheltered entry to it.
    const frontDoorPart = Math.abs(q.x - row.entrance.x) < 0.25 && q.z > front && q.y < 1.8 && q.w < 1;
    if (frontDoorPart) {
      if (q.y < 0.2) continue;
      transform(part, { move: [0, 0, shift] });
    }
    const isPane = glassParts.includes(part);
    part.material = isPane ? DISPLAY : originalMaterial(part);
    if (isPane) {
      const side = q.w < 0.05;
      const u = side ? 0 : q.y > 2 ? 0.5 : 0, v = side ? 0.5 : 0;
      part.uvs = [];
      for (let i = 0; i < part.positions.length; i += 3) {
        const horizontal = side ? (part.box.max[2] - part.positions[i + 2]) / q.d : (part.positions[i] - part.box.min[0]) / q.w;
        const vertical = (part.box.max[1] - part.positions[i + 1]) / q.h;
        part.uvs.push(u + horizontal * 0.5, v + vertical * 0.5);
      }
    }
    if (colorIs(part, 0.122, 0.178, 0.202) || colorIs(part, 0.118, 0.172, 0.195)) {
      if (q.h > 0.2 && q.w > 1) {
        part.material = ROOF;
        part.uvs = part.positions.flatMap((_, i, a) => i % 3 ? [] : [a[i] / 2.1, a[i + 2] / 2.1]);
      }
    }
    if (q.w > 0.6 && q.w < 0.7 && q.d > 0.6 && q.h > 0.5 && colorIs(part, 0.617, 0.402, 0.165)) part.material = WOOD;
    allParts().push(part);
  }

  // Same exterior footprint and storeys, with shallow, furnished window recesses.
  const wallThickness = 0.12;
  piercedWall(WALL, [body.x, body.y, front - wallThickness / 2], body.w, body.h, wallThickness,
    [...frontPanes.map((g) => ({ u: g.x, y: g.y, w: g.w, h: g.h })), { u: row.entrance.x, y: 0.94, w: 0.75, h: 1.52 }]);
  piercedWall(WALL, [body.z, body.y, right - wallThickness / 2], body.d, body.h, wallThickness,
    sidePanes.map((g) => ({ u: g.z, y: g.y, w: g.d, h: g.h })), true);
  box(WALL, left + wallThickness / 2, body.y, body.z, wallThickness, body.h, body.d);
  box(WALL, body.x, body.y, back + wallThickness / 2, body.w, body.h, wallThickness);
  box(WALL, body.x, top - 0.045, body.z, body.w, 0.09, body.d);
  box(WOOD, body.x, 0.19, body.z, body.w - 0.24, 0.035, body.d - 0.24, { uv: 1.8 });
  // Light interior linings and ceiling lights are visible through the jade glass.
  box(CREAM, body.x, 1.34, back + 0.125, body.w - 0.24, 2.20, 0.015);
  if (expanded) box(WOOD, body.x, 2.45, body.z, body.w - 0.24, 0.10, body.d - 0.24, { uv: 1.8 });
  for (const x of [body.x - 1.15, body.x + 1.15]) {
    box(BUTTER, x, 1.89, front - 0.63, 0.45, 0.035, 0.20);
    const ceiling = expanded ? 2.40 : top - 0.09;
    box(STEEL, x, (ceiling + 1.9075) / 2, front - 0.63, 0.016, ceiling - 1.9075, 0.016);
  }

  const entryDepth = Math.max(0.1, row.entrance.z - 0.06 - front);
  const entryZ = front + entryDepth / 2;
  for (const s of [-1, 1]) box(WALL, row.entrance.x + s * 0.45, 0.94, entryZ, 0.07, 1.52, entryDepth);
  box(IVORY, row.entrance.x, 1.72, entryZ, 0.97, 0.06, entryDepth);
  box(TILE, row.entrance.x, 0.10, front + (row.entrance.z - front) / 2, 0.94, 0.16, row.entrance.z - front + 0.04, { uv: 0.7 });
  box(TILE, row.entrance.x, 0.10, row.entrance.z + 0.066, 0.94, 0.08, 0.14);
  box(TILE, row.entrance.x, 0.04, row.entrance.z + 0.176, 1.02, 0.08, 0.12);
  box(GLASS, row.entrance.x, 1.23, row.entrance.z + 0.005, 0.49, 0.46, 0.008);
  roundedBox(BRASS, row.entrance.x, 0.84, row.entrance.z + 0.048, 0.39, 0.035, 0.035, 0.009, soft);
  for (const x of [-0.15, 0.15]) box(BRASS, row.entrance.x + x, 0.84, row.entrance.z + 0.028, 0.024, 0.035, 0.04);
  label(ATLAS, [0, 0.75, 0.25, 0.125], row.entrance.x, 1.31, row.entrance.z + 0.011, 0.33, 0.16);
  label(ATLAS, [seafood ? 0.25 : 0.5, 0.75, 0.25, 0.125], row.entrance.x + 0.66, 1.69, front + 0.013, 0.28, 0.14);
  box(ACCENT, row.entrance.x + 0.66, 1.69, front + 0.006, 0.31, 0.17, 0.012);

  // Original canopy depth, section, colour, and B posts are kept intact.
  const canopyFront = canopy.z + canopy.d / 2, canopyTop = canopy.y + canopy.h / 2;
  for (let x = canopy.x - canopy.w / 2 + 0.22; x < canopy.x + canopy.w / 2 - 0.1; x += 0.48) {
    box(IVORY, x, canopyTop + 0.003, canopy.z, 0.12, 0.006, canopy.d - 0.020);
    box(IVORY, x, canopy.y - 0.015, canopyFront + (expanded ? -0.0045 : 0.003), 0.12, canopy.h - 0.03, expanded ? 0.009 : 0.006);
  }
  for (const dx of [-1.35, 1.35]) {
    const underside = canopy.y - canopy.h / 2;
    box(IVORY, body.x + dx, underside - 0.018, canopy.z - 0.09, 0.30, 0.036, 0.13);
    box(BUTTER, body.x + dx, underside - 0.040, canopy.z - 0.09, 0.25, 0.008, 0.09);
  }
  const boardW = 2.28, boardD = 0.10, boardZ = sign.z + 0.036;
  roundedBox(ACCENT, sign.x, sign.y, boardZ, boardW, sign.h, boardD, 0.025, soft);
  label(ATLAS, [0, seafood ? 0 : 0.25, 1, 0.25], sign.x, sign.y, boardZ + boardD / 2 + 0.004, boardW - 0.10, sign.h - 0.09);
  for (const s of [-1, 1]) {
    const bottom = sign.y - sign.h / 2;
    box(STEEL, sign.x + s * 0.71, (bottom + canopyTop) / 2, sign.z, 0.045, bottom - canopyTop + 0.015, 0.10);
  }

  function bowl(x, y, z, scale = 1, food = seafood ? PEACH : BUTTER, vessel = CREAM) {
    cylinder(vessel, x, y + 0.045 * scale, z, 0.095 * scale, 0.09 * scale, simple);
    foodSurface(food, x, y + 0.093 * scale, z, 0.078 * scale);
    for (const s of [-1, 1]) box(GREEN, x + s * 0.025 * scale, y + 0.104 * scale, z, 0.035 * scale, 0.012 * scale, 0.014 * scale);
  }
  function pot(x, y, z, scale = 1, flowering = false) {
    const profile = scale < 0.6 ? { ...simple, seg: 6 } : simple;
    cylinder(CLAY, x, y + 0.12 * scale, z, 0.13 * scale, 0.24 * scale, profile);
    cylinder(WOOD, x, y + 0.245 * scale, z, 0.115 * scale, 0.014 * scale, profile);
    cylinder(GREEN, x, y + 0.38 * scale, z, 0.018 * scale, 0.29 * scale, profile);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2, leaf = box(i % 2 ? GREEN : LEAF,
        x + Math.cos(a) * 0.07 * scale, y + (0.38 + (i % 2) * 0.08) * scale, z + Math.sin(a) * 0.07 * scale,
        0.16 * scale, 0.045 * scale, 0.095 * scale);
      transform(leaf, { rotY: -i * 90, rotZ: (i % 2 ? -1 : 1) * 28, about: [x, y + 0.38 * scale, z] });
    }
    if (flowering) cylinder(PEACH, x, y + 0.55 * scale, z, 0.065 * scale, 0.06 * scale, simple);
  }

  frontPanes.forEach((g, i) => {
    if (g.y < 2) {
      const shelfY = g.y - g.h / 2 + 0.11;
      box(WOOD, g.x, shelfY, front - 0.12, g.w - 0.09, 0.055, 0.30);
      for (const dx of [-0.24, 0.24]) bowl(g.x + dx, shelfY + 0.028, front - 0.09, 0.88);
      box(IVORY, g.x, shelfY + 0.34, front - 0.24, g.w - 0.12, 0.04, 0.12);
      for (const dx of [0]) {
        cylinder(seafood ? STEEL : CLAY, g.x + dx, shelfY + 0.46, front - 0.24, 0.105, 0.20, simple);
        cylinder(IVORY, g.x + dx, shelfY + 0.57, front - 0.24, 0.113, 0.025, simple);
        cylinder(BRASS, g.x + dx, shelfY + 0.5985, front - 0.24, 0.025, 0.032, { ...simple, seg: 6 });
        if (seafood) for (const s of [-1, 1]) box(STEEL, g.x + dx + s * 0.125, shelfY + 0.49, front - 0.24, 0.065, 0.025, 0.045);
      }
      // Curtain edges leave the whole central glass pane clean and readable.
      for (const s of [-1, 1]) box(CREAM, g.x + s * (g.w / 2 - 0.07), g.y + 0.08, front - 0.02, 0.10, g.h - 0.18, 0.025);
    } else {
      for (const s of [-1, 1]) box(CREAM, g.x + s * (g.w / 2 - 0.09), g.y + 0.02, front - 0.035, 0.16, g.h - 0.04, 0.025);
      box(WOOD, g.x, g.y - g.h / 2 + 0.035, front - 0.08, g.w - 0.10, 0.035, 0.21);
      pot(g.x, g.y - g.h / 2 + 0.055, front - 0.08, 0.46);
    }
  });
  for (const g of sidePanes) {
    box(WOOD, right - 0.10, g.y - g.h / 2 + 0.08, g.z, 0.26, 0.05, g.d - 0.06);
    pot(right - 0.11, g.y - g.h / 2 + 0.11, g.z, 0.57, !seafood);
  }

  // The original round outdoor table and two stools remain in their catalog positions.
  const table = bounds(parts.find((p) => colorIs(p, 0.617, 0.402, 0.165) && bounds(p).w > 0.6 && bounds(p).w < 0.7 && bounds(p).d > 0.6));
  for (let i = 0; i < 3; i++) {
    const a = i * Math.PI * 2 / 3;
    box(WOOD, table.x + Math.cos(a) * 0.18, 0.07, table.z + Math.sin(a) * 0.18, 0.07, 0.14, 0.07);
  }
  for (const stool of parts.filter((p) => colorIs(p, 0.947, 0.871, 0.708) && near(bounds(p).w, 0.25) && near(bounds(p).h, 0.32) && bounds(p).z > front)) {
    const q = bounds(stool);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(WOOD, q.x + sx * 0.07, 0.06, q.z + sz * 0.085, 0.04, 0.12, 0.04);
  }
  cylinder(IVORY, table.x, table.y + table.h / 2 + 0.014, table.z, 0.318, 0.028, { ...simple, seg: 12 });
  const tableTop = table.y + table.h / 2 + 0.028;
  bowl(table.x - 0.07, tableTop, table.z, seafood ? 1.25 : 0.95, seafood ? PEACH : BUTTER, seafood ? STEEL : CREAM);
  if (seafood) {
    for (const s of [-1, 1]) box(STEEL, table.x - 0.07 + s * 0.14, tableTop + 0.07, table.z, 0.075, 0.025, 0.045);
  } else {
    cylinder(CREAM, table.x + 0.16, tableTop + 0.055, table.z - 0.08, 0.052, 0.11, simple);
    foodSurface(WOOD, table.x + 0.16, tableTop + 0.111, table.z - 0.08, 0.043);
    box(CREAM, table.x + 0.225, tableTop + 0.06, table.z - 0.08, 0.05, 0.035, 0.025);
  }
  for (const x of [0.10, 0.135]) box(WOOD, table.x + x, table.y + table.h / 2 + 0.04, table.z + 0.05, 0.012, 0.012, 0.20);

  // Compact oak bench, planter, and menu stand all fit beneath the existing overhang.
  const benchX = right - 0.93, benchZ = canopyFront - 0.30;
  for (const s of [-1, 1]) {
    box(ACCENT, benchX + s * 0.44, 0.20, benchZ, 0.06, 0.40, 0.33);
    box(ACCENT, benchX + s * 0.44, 0.59, benchZ - 0.15, 0.045, 0.50, 0.045);
  }
  for (const dz of [-0.11, 0, 0.11]) roundedBox(WOOD, benchX, 0.42, benchZ + dz, 1.08, 0.05, 0.09, 0.012, soft);
  for (const y of [0.61, 0.74]) box(WOOD, benchX, y, benchZ - 0.15, 1.08, 0.09, 0.04);
  pot(right - 0.14, 0, canopyFront - 0.25, 1.45, !seafood);
  const menuX = row.entrance.x + 0.64, menuZ = row.entrance.z + 0.045;
  for (const side of [-1, 1]) for (const s of [-1, 1]) {
    const legZ = menuZ + side * 0.06;
    const leg = box(WOOD, menuX + s * 0.20, 0.342, legZ, 0.035, 0.68, 0.08);
    transform(leg, { rotX: -side * 10, about: [menuX, 0.342, legZ] });
  }
  const menuPanel = box(ACCENT, menuX, 0.43, menuZ + 0.105, 0.42, 0.50, 0.045);
  const menuPrint = label(ATLAS, [seafood ? 0 : 0.25, 0.5, 0.25, 0.25], menuX, 0.43, menuZ + 0.131, 0.39, 0.45);
  for (const part of [menuPanel, menuPrint]) transform(part, { rotX: -10, about: [menuX, 0.342, menuZ + 0.06] });
  box(WOOD, menuX, 0.20, menuZ, 0.40, 0.035, 0.21);
  const sideMenuZ = (sidePanes[0].z + sidePanes[1].z) / 2;
  box(ACCENT, right + 0.018, 1.23, sideMenuZ, 0.036, 0.59, 0.52);
  label(ATLAS, [seafood ? 0 : 0.25, 0.5, 0.25, 0.25], right + 0.039, 1.23, sideMenuZ, 0.47, 0.54, '+x');

  function lamp(x, y, z, direction = 1) {
    box(ACCENT, x, y, z + direction * 0.035, 0.16, 0.28, 0.07);
    box(BUTTER, x, y, z + direction * 0.083, 0.12, 0.17, 0.03);
    box(ACCENT, x, y + 0.12, z + direction * 0.08, 0.19, 0.045, 0.16);
  }
  lamp(row.entrance.x - 0.64, 1.70, front);
  const rearDoor = bounds(parts.find((p) => colorIs(p, 0.138, 0.262, 0.227) && bounds(p).z < back));
  box(TILE, rearDoor.x, 0.05, back - 0.145, 0.88, 0.10, 0.19);
  label(ATLAS, [0.75, 0.75, 0.25, 0.125], rearDoor.x, 1.29, rearDoor.z - rearDoor.d / 2 - 0.004, 0.38, 0.18, '-z');
  lamp(rearDoor.x + 0.62, 1.65, back, -1);

  const acX = body.x + 0.76, acY = expanded ? 2.83 : 1.75;
  for (const dx of [-0.29, 0.29]) {
    box(STEEL, acX + dx, acY - 0.27, back - 0.10, 0.035, 0.05, 0.20);
    box(STEEL, acX + dx, acY - 0.15, back - 0.02, 0.035, 0.24, 0.04);
  }
  roundedBox(IVORY, acX, acY, back - 0.115, 0.82, 0.48, 0.21, 0.025, soft);
  cylinder(DARK, acX - 0.16, acY, back - 0.226, 0.16, 0.012, { ...simple, axis: 'z', seg: 12 });
  cylinder(STEEL, acX - 0.16, acY, back - 0.235, 0.13, 0.008, { ...simple, axis: 'z', seg: 12 });
  for (const a of [0, 60, 120]) {
    const grille = box(IVORY, acX - 0.16, acY, back - 0.243, 0.29, 0.014, 0.012);
    transform(grille, { rotZ: a, about: [acX - 0.16, acY, back - 0.243] });
  }
  for (let i = 0; i < 5; i++) box(STEEL, acX + 0.23, acY - 0.12 + i * 0.055, back - 0.227, 0.19, 0.016, 0.01);
  cylinder(IVORY, acX + 0.37, acY - 0.38, back - 0.052, 0.022, 0.30, simple);

  const pipeX = right + 0.065, pipeZ = back + 0.18, pipeTop = expanded ? 4.22 : 2.61;
  cylinder(STEEL, pipeX, (pipeTop + 0.10) / 2, pipeZ, 0.034, pipeTop - 0.10, simple);
  for (const y of [0.35, pipeTop - 0.24]) {
    cylinder(ACCENT, pipeX, y, pipeZ, 0.045, 0.05, simple);
    box(STEEL, right + 0.028, y, pipeZ, 0.08, 0.05, 0.07);
  }
  cylinder(STEEL, pipeX, pipeTop - 0.02, pipeZ - 0.10, 0.034, 0.20, { ...simple, axis: 'z' });

  for (let i = 0; i < 2; i++) {
    const x = body.x - 0.18 + i * 0.35;
    roundedBox(i ? ACCENT : STEEL, x, 0.26, back - 0.115, 0.27, 0.52, 0.21, 0.018, soft);
    box(IVORY, x, 0.525, back - 0.115, 0.29, 0.035, 0.22);
    label(ATLAS, [0, 0.875, 0.25, 0.125], x, 0.32, back - 0.224, 0.23, 0.12, '-z');
  }

  // A keeps its original chimney height and radius; B keeps the rooftop room and gains service equipment beside it.
  if (expanded) {
    const tankX = right - 0.57, tankZ = body.z - 0.54;
    for (const dx of [-0.23, 0.23]) box(STEEL, tankX + dx, 4.37, tankZ, 0.06, 0.24, 0.38);
    cylinder(IVORY, tankX, 4.76, tankZ, 0.33, 0.62, { ...simple, seg: 12 });
    for (const y of [4.51, 5.01]) cylinder(STEEL, tankX, y, tankZ, 0.34, 0.035, { ...simple, seg: 12 });
    cylinder(ACCENT, tankX, 5.09, tankZ, 0.13, 0.04, simple);
    cylinder(STEEL, tankX + 0.27, 4.47, tankZ + 0.08, 0.025, 0.40, simple);
    const room = parts.find((p) => colorIs(p, 0.863, 0.776, 0.604) && bounds(p).y > 4.5 && bounds(p).w > 1);
    const q = bounds(room);
    for (let i = 0; i < 4; i++) box(STEEL, q.x, q.y - 0.09 + i * 0.07, q.z + q.d / 2 + 0.008, 0.42, 0.025, 0.016);
    label(ATLAS, [0.25, 0.875, 0.25, 0.125], body.x + 1.15, 2.86, front + 0.009, 0.75, 0.25);
  }
  return { materials, textures, bake: { strength: 0.15 } };
}
