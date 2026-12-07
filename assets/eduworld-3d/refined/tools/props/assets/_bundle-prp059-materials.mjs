import { decal } from '../../kit.mjs';
import { PALETTE as P, woodTexture, fabricTexture, paintTexture, metalTexture, drawing } from '../../style.mjs';

// Sampled from the original five-door cabinet's COLOR_0: dusty pink, sRGB #d6bcc7.
const DOOR_PINK = [214, 188, 199];
const css = (c) => `rgb(${c.join(',')})`;
const cell = (i, body) => `<g transform="translate(${(i % 4) * 128},${Math.floor(i / 4) * 128})">${body}</g>`;
const rect = (color) => `<rect width="128" height="128" fill="${css(color)}"/>`;

async function atlas() {
  const labels = ['밝은 옷', '색깔 옷', '수건', '양말', '섬세 의류'];
  const colors = [P.sky, P.peach, P.mint, P.butter, P.lilac];
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" fill="${css(P.ivory)}"/>`;
  labels.forEach((text, i) => {
    svg += cell(i, rect(P.ivory) + `<rect x="4" y="4" width="120" height="120" rx="10" fill="none" stroke="${css(colors[i])}" stroke-width="5"/><rect x="10" y="10" width="34" height="30" rx="5" fill="${css(colors[i])}"/><text x="27" y="32" text-anchor="middle" font-family="sans-serif" font-size="21" font-weight="bold" fill="${css(P.navy)}">0${i + 1}</text><path d="M47 52h34l-5 25H52z M51 54q13 15 27 0" fill="none" stroke="${css(P.teal)}" stroke-width="4" stroke-linejoin="round"/><text x="64" y="108" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="${i === 4 ? 22 : 26}" fill="${css(P.charcoal)}">${text}</text>`);
  });
  svg += cell(5, rect(P.ivory) + `<rect x="4" y="4" width="120" height="120" rx="8" fill="none" stroke="${css(P.teal)}" stroke-width="4"/><path d="M37 20v20l20 12v10H21V45h9V20 M86 20v20l20 12v10H70V45h9V20" fill="${css(P.sky)}" stroke="${css(P.navy)}" stroke-width="3"/><text x="64" y="93" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${css(P.charcoal)}">앉아서</text><text x="64" y="117" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="20" fill="${css(P.charcoal)}">신어요</text>`);
  svg += cell(6, rect(P.ivory) + `<text x="64" y="42" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="23" fill="${css(P.navy)}">신발 자리</text><path d="M28 63q-17 24 10 34h56q12-9-1-17L64 71 56 56z" fill="${css(P.sage)}" stroke="${css(P.teal)}" stroke-width="3"/><path d="M28 98h65" stroke="${css(P.navy)}" stroke-width="4"/>`);
  svg += cell(7, rect(P.cream) + `<rect x="5" y="5" width="118" height="118" rx="6" fill="none" stroke="${css(P.sand)}" stroke-width="3"/><text x="64" y="43" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${css(P.navy)}">생활 가구</text><text x="64" y="72" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="15" fill="${css(P.charcoal)}">마른 천으로 닦아요</text><path d="M35 93h58 M45 103h38" stroke="${css(P.teal)}" stroke-width="3"/>`);
  let slots = rect(DOOR_PINK);
  for (let y = 24; y < 112; y += 24) for (let x = 15; x < 125; x += 25) slots += `<rect x="${x}" y="${y}" width="11" height="9" rx="4" fill="${css(P.navy)}"/><path d="M${x + 1} ${y + 9}h9" stroke="${css(P.ivory)}" stroke-width="2"/>`;
  svg += cell(8, slots);
  svg += cell(9, rect(P.ivory) + `<path d="M25 0v128 M103 0v128" stroke="${css(P.sand)}" stroke-width="4"/>` + [22, 47, 72, 97].map((y) => `<path d="M23 ${y}L105 ${y + 11} M23 ${y + 12}L105 ${y}" stroke="${css(P.navy)}" stroke-width="5" stroke-linecap="round"/>`).join(''));
  svg += cell(10, rect(P.ivory) + `<ellipse cx="64" cy="64" rx="54" ry="51" fill="${css(P.sand)}"/><ellipse cx="64" cy="64" rx="43" ry="39" fill="${css(P.charcoal)}"/><path d="M40 93q25 13 48-1" fill="none" stroke="${css(P.navy)}" stroke-width="6"/>`);
  svg += cell(11, rect(P.ivory) + `<path d="M20 93L54 29h16L36 93z M60 93l34-64h16L76 93z" fill="${css(P.teal)}"/>`);
  svg += cell(12, rect(P.sand) + `<circle cx="64" cy="64" r="50" fill="${css(P.steel)}" stroke="${css(P.warmGrey)}" stroke-width="5"/><path d="M40 64h48 M64 40v48" stroke="${css(P.charcoal)}" stroke-width="8" stroke-linecap="round"/>`);
  let weave = rect(P.ivory);
  for (let i = -128; i <= 256; i += 12) weave += `<path d="M${i} 0l128 128 M${i} 128l128-128" stroke="${css(P.sand)}" stroke-width="1.4"/>`;
  svg += cell(13, weave);
  svg += cell(14, rect(P.ivory) + `<path d="M18 38h92l-10 61H29z M28 41q15 22 36 0 23 22 36 0" fill="none" stroke="${css(P.teal)}" stroke-width="5"/><text x="64" y="86" text-anchor="middle" font-family="sans-serif" font-size="30" fill="${css(P.navy)}">30°</text>`);
  svg += cell(15, rect(P.cream) + `<path d="M64 64c-14-18-31 5-11 17 28 18 51-15 28-35C42 10 7 61 35 91c40 43 94-7 60-55" fill="none" stroke="${css(P.sand)}" stroke-width="5" stroke-linecap="round"/>`);
  return drawing(svg + '</svg>', 512, 512);
}

export async function makeMaterials(cushion) {
  const textures = [
    await woodTexture('pine', { size: 256, seed: 59 }),
    await woodTexture('birch', { size: 128, seed: 59 }),
    await fabricTexture(P.white, { size: 128, seed: 59 }),
    await paintTexture(P.white, { size: 128, chips: 0.9995, under: P.ivory, seed: 59 }),
    await metalTexture(P.steel, { size: 64, seed: 59 }),
    await atlas(),
  ];
  const materials = [], M = {};
  const add = (name, texture, color = null) => {
    M[name] = materials.length;
    // glTF factors are linear. Converting the palette preserves its saturation in the room renderer.
    materials.push({ name: `prp059-${name}`, texture, ...(color ? { color: [...color.map((v) => (v / 255) ** 2.2), 1] } : {}) });
  };
  add('wood', 0); add('edge', 1); add('metal', 4); add('print', 5);
  add('door', 3);
  materials[M.door].color = [...DOOR_PINK.map((v) => ((v / 255 + 0.055) / 1.055) ** 2.4), 1];
  add('handle', 3, P.teal); add('rubber', 3, P.charcoal);
  add('seat', 2, cushion); add('piping', 2, P.teal); add('stitch', 2, P.ivory);
  add('cream', 2, P.cream); add('ivory', 3, P.ivory); add('navy', 3, P.navy);
  add('sky', 2, P.sky); add('mint', 2, P.mint); add('peach', 2, P.peach); add('sage', 2, P.sage); add('blush', 2, P.blush); add('butter', 2, P.butter);
  add('basket', 5, P.sage);
  add('skyMesh', 5, P.sky); add('peachMesh', 5, P.peach); add('mintMesh', 5, P.mint); add('butterMesh', 5, P.butter);
  return { materials, textures, M };
}

// A single atlas is embedded unchanged in all six assets; every stamp uses a padded cell.
export function stamp(material, tile, x, y, z, w, h, facing = '+z', crop = [4, 4, 120, 120]) {
  const p = decal(material, x, y, z, w, h, facing);
  const [cx, cy, cw, ch] = crop, u = ((tile % 4) * 128 + cx) / 512, v = (Math.floor(tile / 4) * 128 + cy) / 512;
  p.uvs = p.uvs.map((a, i) => (i % 2 ? v + a * ch / 512 : u + a * cw / 512));
  return p;
}
