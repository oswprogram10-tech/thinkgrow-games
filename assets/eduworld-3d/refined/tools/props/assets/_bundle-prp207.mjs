// Public-facing guide characters. The original component meshes, poses and source
// colours are retained; the additions are small fittings attached to the same
// boards, uniforms and belts so the six catalogue variants still read as the
// original people at a glance.
import { allParts, box, roundedBox, cylinder, decal } from '../../kit.mjs';
import { PALETTE, drawing } from '../../style.mjs';
import { readOriginal, sourcePart } from './_bundle-prp191-source.mjs';

const SOURCE = '/tmp/claude-0/-home-user/9a263d29-d9b1-5cac-8616-740faa2dc53e/scratchpad/refine/orig-bld/';
const rgbKey = c => c.map(v => Math.round(v * 255)).join('/');
const rgba = c => [...c, 1];
const col = a => a.map(v => v / 255);
const inkCss = c => `rgb(${c.join(',')})`;

const ROLE = {
  tourist: { cells: ['관광 안내', '길 찾기', '환영합니다', '관광 지도'], back: '여행 안내', badge: 0 },
  officer: { cells: ['민원 안내', '접수 창구', '행정 서비스', '서류 확인'], back: '공공 서비스', badge: 4 },
  docent: { cells: ['박물관', '전시 해설', '유물 이야기', '조용히 관람'], back: '문화 해설', badge: 8 },
};

function atlasTexture(role) {
  const r = ROLE[role];
  const ivory = inkCss(PALETTE.ivory), navy = inkCss(PALETTE.navy), teal = inkCss(PALETTE.teal);
  const cells = [];
  for (let i = 0; i < 16; i++) {
    const title = r.cells[i % 4] || r.back;
    const row = Math.floor(i / 4), accent = i % 4;
    const icon = accent === 0
      ? `<path d="M29 39q-8-17 5-27 8 10 17 3 4 16-8 25-8 6-14-1z" fill="${teal}"/><circle cx="38" cy="31" r="3" fill="${ivory}"/>`
      : accent === 1
        ? `<circle cx="38" cy="32" r="18" fill="none" stroke="${teal}" stroke-width="4"/><path d="m29 32 7 7 14-17" fill="none" stroke="${navy}" stroke-width="4"/>`
        : accent === 2
          ? `<path d="M23 19h29v5H29v8h18v5H29v8h23v5H23z" fill="${teal}"/>`
          : `<path d="M22 27h32M25 35h26M28 43h20" stroke="${teal}" stroke-width="4" stroke-linecap="round"/><circle cx="22" cy="20" r="4" fill="${navy}"/>`;
    cells.push(`<g transform="translate(${(i % 4) * 128},${row * 128})"><rect x="3" y="3" width="122" height="122" rx="12" fill="${ivory}"/><rect x="7" y="7" width="114" height="114" rx="9" fill="none" stroke="${teal}" stroke-width="3"/>${icon}<text x="77" y="75" text-anchor="middle" font-family="WenQuanYi Zen Hei,sans-serif" font-size="${title.length > 5 ? 17 : 22}" fill="${navy}">${title}</text><path d="M23 91h76" stroke="${teal}" stroke-width="2"/><text x="77" y="108" text-anchor="middle" font-family="sans-serif" font-size="10" letter-spacing="1" fill="${navy}">TG GUIDE · 01</text></g>`);
  }
  return drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">${cells.join('')}</svg>`, 512, 512);
}

function findColor(components, wanted) {
  const key = Array.isArray(wanted) ? wanted.join('/') : wanted;
  return components.find(c => rgbKey(c.color) === key)?.color;
}

function surfaceZ(c, x, y, back = false) {
  let best = back ? Infinity : -Infinity;
  for (let i = 0; i < c.sourceIndices.length; i += 3) {
    const [a, b, d] = c.sourceIndices.slice(i, i + 3).map(j => c.positions[j]);
    const det = (b[1] - d[1]) * (a[0] - d[0]) + (d[0] - b[0]) * (a[1] - d[1]);
    if (Math.abs(det) < 1e-10) continue;
    const u = ((b[1] - d[1]) * (x - d[0]) + (d[0] - b[0]) * (y - d[1])) / det;
    const v = ((d[1] - a[1]) * (x - d[0]) + (a[0] - d[0]) * (y - d[1])) / det;
    if (u < -1e-5 || v < -1e-5 || u + v > 1.00001) continue;
    const z = u * a[2] + v * b[2] + (1 - u - v) * d[2];
    best = back ? Math.min(best, z) : Math.max(best, z);
  }
  return Number.isFinite(best) ? best : back ? c.min[2] : c.max[2];
}

function stamp(material, tile, x, y, z, w, h, facing = '+z') {
  const p = decal(material, x, y, z, w, h, facing);
  const tx = tile % 4, ty = Math.floor(tile / 4);
  p.uvs = p.uvs.map((v, i) => ((i % 2 ? ty : tx) + 0.02 + v * 0.96) / 4);
  return p;
}

const flat = (m, x, y, z, w, h, d) => box(m, x, y, z, w, h, d, { res: 8, uv: 0.08 });
const soft = (m, x, y, z, w, h, d, r = 0.006) => roundedBox(m, x, y, z, w, h, d, Math.min(r, w * .42, h * .42, d * .42), { seg: 1, res: 8, uv: .08 });
const disk = (m, x, y, z, radius, length, axis = 'z') => cylinder(m, x, y, z, radius, length, { axis, seg: 8, res: 8, bevel: Math.min(radius * .2, length * .2) });

function fitCatalog(row) {
  const parts = allParts(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of parts) for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) {
    lo[k] = Math.min(lo[k], p.positions[i + k]);
    hi[k] = Math.max(hi[k], p.positions[i + k]);
  }
  const scale = [row.w, row.h, row.d].map((v, k) => v / (hi[k] - lo[k]));
  const origin = [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2];
  for (const p of parts) {
    for (let i = 0; i < p.positions.length; i += 3) for (let k = 0; k < 3; k++) p.positions[i + k] = (p.positions[i + k] - origin[k]) * scale[k];
    for (let i = 0; i < p.normals.length; i += 3) {
      const n = [0, 1, 2].map(k => p.normals[i + k] / scale[k]), length = Math.hypot(...n) || 1;
      for (let k = 0; k < 3; k++) p.normals[i + k] = n[k] / length;
    }
    p.box = { min: [0, 1, 2].map(k => Math.min(...p.positions.filter((_, i) => i % 3 === k))), max: [0, 1, 2].map(k => Math.max(...p.positions.filter((_, i) => i % 3 === k))) };
  }
  const points = parts.reduce((n, p) => n + p.positions.length / 3, 0);
  if (points > 6000) throw Error(`${row.short}: ${points} POSITION points exceeds 6000`);
  return points;
}

function roleOf(short) {
  return short.includes('tourist-information') ? 'tourist' : short.includes('public-service') ? 'officer' : 'docent';
}

function addBadge({ torso, paper, role, variant, mats }) {
  const { ivory, trim, garment } = mats;
  const x = torso.center[0] + torso.size[0] * .28;
  const y = torso.center[1] + torso.size[1] * .12;
  const z = surfaceZ(torso, x, y) + .004;
  soft(ivory, x, y, z, .116, .062, .009, .005);
  stamp(paper, ROLE[role].badge + (variant ? 1 : 0), x, y, z + .005, .098, .041);
  // Two visible fasteners and a short placket sit on the source-coloured shirt.
  flat(trim, torso.center[0], torso.center[1] + torso.size[1] * .16, surfaceZ(torso, torso.center[0], torso.center[1] + torso.size[1] * .16) + .003, .008, torso.size[1] * .26, .004);
  for (const dy of [-.035, .02]) disk(ivory, torso.center[0], torso.center[1] + torso.size[1] * .16 + dy, surfaceZ(torso, torso.center[0], torso.center[1] + torso.size[1] * .16 + dy) + .007, .009, .006);
  // A tiny fabric tab remains the original garment colour at the badge edge.
  flat(garment, x - .058, y, z + .001, .004, .039, .003);
}

function addBackLabel({ torso, paper, role, mats }) {
  const y = torso.center[1] - torso.size[1] * .08;
  const z = surfaceZ(torso, torso.center[0], y, true) - .002;
  stamp(paper, ROLE[role].badge + 2, torso.center[0], y, z, .17, .055, '-z');
  flat(mats.garmentDark, torso.center[0], torso.center[1] + torso.size[1] * .25, z - .002, torso.size[0] * .52, .004, .003);
  flat(mats.garmentDark, torso.center[0], torso.center[1] - torso.size[1] * .16, z - .002, .004, torso.size[1] * .42, .003);
}

function addBoardDetails({ board, paper, role, variant, mats }) {
  const z = board.max[2] + .003;
  const title = ROLE[role].badge + (variant ? 1 : 0);
  // The original ivory hand board remains ivory; the printed title occupies its open upper area.
  stamp(paper, title, board.center[0], board.center[1] + board.size[1] * .26, z, Math.min(.155, board.size[0] * .56), .050);
  flat(mats.trim, board.center[0], board.center[1] + board.size[1] * .385, z + .004, board.size[0] * .58, .006, .006);
  // The source's broad ruled lines remain visible; this short vertical route/check mark
  // makes the handout read as a working guide rather than an unprinted slab.
  flat(mats.trim, board.center[0] - board.size[0] * .23, board.center[1] - board.size[1] * .14, z + .004, .006, board.size[1] * .18, .006);
  for (let i = 0; i < 3; i++) disk(mats.trim, board.center[0] - board.size[0] * .23, board.center[1] - board.size[1] * (.22 - i * .075), z + .008, .006, .004);
  for (const sx of [-1, 1]) disk(mats.trim, board.center[0] + sx * board.size[0] * .39, board.center[1] - board.size[1] * .37, z + .003, .011, .006);
  soft(mats.trim, board.center[0], board.max[1] - .018, z + .004, board.size[0] * .20, .011, .011, .003);
  // A paper corner and a colored route/museum marker make the board useful at a glance.
  flat(mats.ivory, board.center[0] + board.size[0] * .29, board.center[1] - board.size[1] * .23, z + .002, board.size[0] * .13, .018, .003);
  disk(role === 'tourist' ? mats.garment : mats.trim, board.center[0] + board.size[0] * .34, board.center[1] - board.size[1] * .23, z + .007, .014, .006);
}

function addPouchDetails({ pouch, role, paper, mats }) {
  if (!pouch) return;
  const z = pouch.max[2] + .004, x = pouch.center[0], y = pouch.center[1] + pouch.size[1] * .12;
  soft(mats.trim, x, y, z, Math.min(.055, pouch.size[0] * .45), .022, .008, .004);
  disk(mats.ivory, x, pouch.max[1] - .017, z + .006, .008, .006);
  stamp(paper, ROLE[role].badge + 3, x, pouch.center[1] - pouch.size[1] * .12, z + .006, Math.min(.06, pouch.size[0] * .46), .024);
  // Two little key heads and a short ring make the existing brown utility pouch
  // read as something a guide or officer actually uses.
  for (const dx of [-.024, .024]) disk(mats.trim, x + dx, pouch.min[1] + .020, z + .008, .006, .005);
  flat(mats.trim, x, pouch.min[1] + .020, z + .006, .062, .004, .004);
}

function addCapBadge({ cap, paper, role, mats }) {
  if (!cap) return;
  const x = cap.center[0], y = cap.center[1] - cap.size[1] * .10, z = surfaceZ(cap, x, y) + .002;
  stamp(paper, ROLE[role].badge + 1, x, y, z, .055, .032);
  flat(mats.trim, x, y - cap.size[1] * .18, z + .001, cap.size[0] * .42, .004, .003);
}

function addRoleHardware({ role, activity, board, torso, mats }) {
  // A narrow lanyard/guide pointer is kept close to the existing torso and hand pose.
  if (role === 'tourist') {
    const x = board.center[0] + board.size[0] * .39, y = board.center[1] - board.size[1] * .28, z = board.max[2] + .010;
    disk(mats.trim, x, y, z, .014, .009);
    disk(mats.garment, x, y, z + .007, .007, .004);
    flat(mats.trim, board.center[0] - board.size[0] * .28, board.center[1] + board.size[1] * .37, board.max[2] + .006, .095, .006, .006);
  } else if (role === 'officer') {
    // A compact numbered queue token belongs to the civil-service clipboard.
    const x = board.center[0] - board.size[0] * .34, y = board.center[1] - board.size[1] * .26, z = board.max[2] + .008;
    disk(mats.ivory, x, y, z, .019, .007);
    disk(mats.trim, x, y, z + .006, .010, .004);
    flat(mats.trim, torso.center[0] - torso.size[0] * .24, torso.center[1] - torso.size[1] * .28, surfaceZ(torso, torso.center[0] - torso.size[0] * .24, torso.center[1] - torso.size[1] * .28) + .006, .045, .006, .004);
  } else {
    // Museum docents carry a slim pointer; active variants get a second bright end cap.
    const x = torso.center[0] + torso.size[0] * .33, y = torso.center[1] - torso.size[1] * .30;
    const z = surfaceZ(torso, x, y) + .008;
    flat(mats.trim, x, y, z, .012, .11, .006);
    disk(activity ? mats.garment : mats.ivory, x, y + .058, z + .004, .010, .006);
  }
}

export default async function make(row) {
  const role = roleOf(row.short), activity = row.short.endsWith('002-v1');
  const source = readOriginal(row.short).components;
  const materials = [], byColor = new Map();
  const mat = color => {
    const key = rgbKey(color);
    if (!byColor.has(key)) {
      byColor.set(key, materials.length);
      materials.push({ name: `source ${key}`, color: rgba(color) });
    }
    return byColor.get(key);
  };
  for (const c of source) allParts().push(sourcePart(c, mat(c.color)));

  const ivoryC = findColor(source, '218/204/175') || col([218, 204, 175]);
  const trimC = findColor(source, '85/109/118') || col([85, 109, 118]);
  const pantsC = findColor(source, '25/38/50') || col([25, 38, 50]);
  const brownC = findColor(source, '154/108/62') || col([154, 108, 62]);
  const garmentC = source.find(c => ['173/139/80', '118/152/166'].includes(rgbKey(c.color)))?.color || col(activity ? [118, 152, 166] : [173, 139, 80]);
  const hairC = source.find(c => c.center[1] > 1.35 && c.size[0] > .12 && !['218/204/175', '85/109/118', '173/139/80', '118/152/166'].includes(rgbKey(c.color)))?.color || col([66, 37, 20]);
  const garmentDarkC = garmentC.map(v => v * .74);
  const ivory = mat(ivoryC), trim = mat(trimC), pants = mat(pantsC), brown = mat(brownC), garment = mat(garmentC), garmentDark = mat(garmentDarkC);
  const paper = materials.length;
  materials.push({ name: `${role} Korean labels`, texture: 0 });

  const colorIs = (c, values) => values.includes(rgbKey(c.color));
  const torso = source.filter(c => colorIs(c, ['173/139/80', '118/152/166']) && c.size[0] > .32 && c.size[1] > .25 && c.center[1] > .85 && c.center[1] < 1.4).sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  const board = source.filter(c => rgbKey(c.color) === '218/204/175' && c.size[0] > .25 && c.size[1] > .20 && c.center[1] > .75 && c.center[1] < 1.4 && c.max[2] > .15).sort((a, b) => b.size[0] * b.size[1] - a.size[0] * a.size[1])[0];
  const pouch = source.find(c => rgbKey(c.color) === '154/108/62');
  const cap = source.filter(c => rgbKey(c.color) === rgbKey(garmentC) && c.center[1] > 1.45 && c.size[0] > .20).sort((a, b) => b.size[0] - a.size[0])[0];
  const mats = { ivory, trim, pants, brown, garment, garmentDark };

  if (torso) {
    addBadge({ torso, paper, role, variant: activity ? 1 : 0, mats });
    addBackLabel({ torso, paper, role, mats });
  }
  if (board) {
    addBoardDetails({ board, paper, role, variant: activity ? 1 : 0, mats });
    if (torso) addRoleHardware({ role, activity, board, torso, mats });
  }
  addPouchDetails({ pouch, role, paper, mats });
  addCapBadge({ cap, paper, role, mats });

  fitCatalog(row);
  return { materials, textures: [await atlasTexture(role)], bake: { rays: 32, far: .045, strength: .10 } };
}
