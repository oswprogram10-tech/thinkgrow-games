// University campus main hall: preserve the brick two-storey block, formal porch,
// rooftop graduation cap and diploma, and small memorial garden from the original.
import { allParts, box, roundedBox, cylinder, decal, transform } from '../../kit.mjs';
import { PALETTE as P, plasterTexture, brickTexture, roofTexture, glassTexture, concreteTexture, drawing } from '../../style.mjs';

const M = { wall: 0, brick: 1, roof: 2, glass: 3, print: 4, paving: 5, ivory: 6, stone: 7, navy: 8, sage: 9, teal: 10, brass: 11, wood: 12, steel: 13, dark: 14, light: 15, leaf: 16, soil: 17, peach: 18, chalk: 19, ribbon: 20 };
const rgb = c => [...c.map(v => v / 255), 1];
const soft = { seg: 1, res: 5 };

function mesh(material, positions, normals, uvs, indices) {
  const min = [0, 1, 2].map(k => Math.min(...positions.filter((_, i) => i % 3 === k)));
  const max = [0, 1, 2].map(k => Math.max(...positions.filter((_, i) => i % 3 === k)));
  for (let k = 0; k < 3; k++) if (max[k] - min[k] < 0.002) { min[k] -= 0.001; max[k] += 0.001; }
  const part = { material, positions, normals, uvs, indices, box: { min, max } };
  allParts().push(part);
  return part;
}

function norm(v) { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }
function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }

function triangle(material, a, b, c, normal = [0, 0, 1]) {
  mesh(material, [...a, ...b, ...c], [...normal, ...normal, ...normal], [0, 1, 1, 1, .5, 0], [0, 1, 2]);
}

function hipRoof(cx, eaveY, cz, w, d, rise) {
  const x0 = cx - w / 2, x1 = cx + w / 2, z0 = cz - d / 2, z1 = cz + d / 2;
  const ridgeZ = cz, ridgeY = eaveY + rise, inset = Math.min(w, d) * .34;
  const left = [x0 + inset, ridgeY, ridgeZ], right = [x1 - inset, ridgeY, ridgeZ];
  const faces = [
    [[x0,eaveY,z1],[x1,eaveY,z1],right,left],
    [[x1,eaveY,z0],[x0,eaveY,z0],left,right],
    [[x0,eaveY,z0],[x0,eaveY,z1],left],
    [[x1,eaveY,z1],[x1,eaveY,z0],right],
  ];
  for (const face of faces) {
    const n = norm(cross(face[1].map((v,k)=>v-face[0][k]), face[2].map((v,k)=>v-face[0][k])));
    const positions = face.flat(), normals = face.flatMap(() => n), uvs = face.flatMap(p => [p[0], p[2]]);
    const indices = face.length === 4 ? [0,1,2,0,2,3] : [0,1,2];
    mesh(M.roof, positions, normals, uvs, indices);
  }
  // A pale fascia makes the shallow hipped edge read clearly from the street.
  box(M.ivory, cx, eaveY - .012, cz + d/2 - .015, w + .08, .09, .08);
  box(M.ivory, cx, eaveY - .012, cz - d/2 + .015, w + .08, .09, .08);
  box(M.ivory, cx - w/2 + .015, eaveY - .012, cz, .08, .09, d - .04);
  box(M.ivory, cx + w/2 - .015, eaveY - .012, cz, .08, .09, d - .04);
}

function coneTip(material, x, yBase, z, radius, height, segments = 8) {
  const positions = [], normals = [], uvs = [], indices = [];
  for (let i = 0; i < segments; i++) {
    const a = i * Math.PI * 2 / segments, b = (i + 1) * Math.PI * 2 / segments;
    const p0 = [x + Math.cos(a) * radius, yBase, z + Math.sin(a) * radius];
    const p1 = [x + Math.cos(b) * radius, yBase, z + Math.sin(b) * radius];
    const tip = [x, yBase + height, z], n = norm(cross(p1.map((v,k)=>v-p0[k]), tip.map((v,k)=>v-p0[k])));
    const at = positions.length / 3;
    positions.push(...p0, ...p1, ...tip); normals.push(...n, ...n, ...n); uvs.push(0,0,1,0,.5,1); indices.push(at,at+1,at+2);
  }
  mesh(material, positions, normals, uvs, indices);
}

function pyramid(material, cx, y0, cz, width, depth, yTop) {
  const x0 = cx - width/2, x1 = cx + width/2, z0 = cz - depth/2, z1 = cz + depth/2;
  const tip = [cx, yTop, cz];
  const corners = [[x0,y0,z1],[x1,y0,z1],[x1,y0,z0],[x0,y0,z0]];
  for (let i = 0; i < 4; i++) {
    const a = corners[i], b = corners[(i+1)%4], n = norm(cross(b.map((v,k)=>v-a[k]), tip.map((v,k)=>v-a[k])));
    triangle(material, a, b, tip, n);
  }
}

function atlasSvg() {
  const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
  const navy = hex(P.navy), ivory = hex(P.ivory), teal = hex(P.teal), sage = hex(P.sage), clay = hex(P.clay), gold = hex(P.brass), sky = hex(P.sky), charcoal = hex(P.charcoal), cream = hex(P.cream), peach = hex(P.peach);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
    <rect width="512" height="512" fill="${ivory}"/>
    <rect x="4" y="4" width="504" height="102" rx="8" fill="${navy}" stroke="${gold}" stroke-width="5"/>
    <text x="256" y="48" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="42" fill="${ivory}">푸른별대학교 본관</text>
    <text x="256" y="84" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="27" fill="${gold}">졸업식 · 명예의 전당</text>
    <g transform="translate(8 122)">
      <rect width="116" height="166" fill="${sky}"/><rect y="108" width="116" height="58" fill="${cream}"/>
      <rect x="9" y="25" width="98" height="91" fill="${ivory}" stroke="${teal}" stroke-width="4"/>
      <path d="M15 38h86M15 50h86M15 62h86M15 74h86" stroke="${clay}" stroke-width="7"/>
      <rect x="20" y="83" width="18" height="29" fill="${navy}"/><rect x="49" y="79" width="19" height="33" fill="${sage}"/><rect x="78" y="86" width="18" height="26" fill="${peach}"/>
      <text x="58" y="145" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${navy}">도서 자료실</text>
    </g>
    <g transform="translate(136 122)">
      <rect width="116" height="166" fill="${sky}"/><rect y="108" width="116" height="58" fill="${cream}"/>
      <rect x="9" y="25" width="98" height="91" fill="${ivory}" stroke="${teal}" stroke-width="4"/>
      <rect x="19" y="39" width="78" height="55" fill="${navy}"/>
      <circle cx="58" cy="60" r="17" fill="${gold}"/><path d="M38 91q20-32 40 0" fill="${peach}"/>
      <text x="58" y="145" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${navy}">선배들의 발자취</text>
    </g>
    <g transform="translate(264 122)">
      <rect width="116" height="166" fill="${sky}"/><rect y="108" width="116" height="58" fill="${cream}"/>
      <rect x="9" y="25" width="98" height="91" fill="${ivory}" stroke="${teal}" stroke-width="4"/>
      <path d="M20 96h76M27 96V56h14v40M51 96V45h15v51M77 96V63h14v33" fill="none" stroke="${navy}" stroke-width="7"/>
      <path d="M31 49h7M55 38h7M81 56h7" stroke="${gold}" stroke-width="5"/>
      <text x="58" y="145" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${navy}">명예의 전당</text>
    </g>
    <g transform="translate(392 122)">
      <rect width="112" height="166" fill="${sky}"/><rect y="108" width="112" height="58" fill="${cream}"/>
      <rect x="8" y="25" width="96" height="91" fill="${ivory}" stroke="${teal}" stroke-width="4"/>
      <path d="M23 85h67v25H23z" fill="${sage}"/><path d="M31 85l17-24 16 24M54 85l17-30 16 30" fill="${clay}"/>
      <circle cx="58" cy="43" r="10" fill="${gold}"/>
      <text x="56" y="145" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${navy}">졸업의 뜰</text>
    </g>
    <rect x="10" y="315" width="150" height="74" rx="5" fill="${navy}" stroke="${gold}" stroke-width="4"/>
    <text x="85" y="362" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="35" fill="${ivory}">12-3</text>
    <rect x="179" y="315" width="318" height="74" rx="5" fill="${ivory}" stroke="${teal}" stroke-width="4"/>
    <text x="338" y="347" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${navy}">개교 기념 · 졸업의 길</text>
    <text x="338" y="374" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${charcoal}">배움과 꿈이 자라는 곳</text>
    <rect x="20" y="414" width="215" height="75" fill="${ivory}" stroke="${gold}" stroke-width="4"/>
    <text x="127" y="447" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="21" fill="${navy}">입학 · 졸업 안내</text>
    <text x="127" y="475" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="17" fill="${charcoal}">함께 배우고 성장해요</text>
    <rect x="260" y="414" width="232" height="75" fill="${teal}" stroke="${ivory}" stroke-width="4"/>
    <text x="376" y="447" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="22" fill="${ivory}">본관 · 1987</text>
    <text x="376" y="475" text-anchor="middle" font-family="WenQuanYi Zen Hei" font-size="16" fill="${ivory}">환영합니다</text>
  </svg>`;
}

function patch(x, y, z, w, h, rect, face = '+z') {
  const p = decal(M.print, x, y, z, w, h, face);
  const [u, v, rw, rh] = rect;
  p.uvs = [u/512,(v+rh)/512,(u+rw)/512,(v+rh)/512,(u+rw)/512,v/512,u/512,v/512];
  return p;
}

function frontWindow(x, y, z, w, h, panel) {
  box(M.navy, x, y, z, w+.13, h+.13, .075);
  decal(M.glass, x, y, z+.043, w, h, '+z');
  patch(x, y-.10, z+.047, w*.76, h*.58, panel);
  for (const dx of [-w/2-.025, w/2+.025]) box(M.ivory, x+dx, y, z+.075, .05, h+.12, .055);
  for (const dy of [-h/2-.025, h/2+.025]) box(M.ivory, x, y+dy, z+.075, w+.13, .05, .055);
  box(M.ivory, x, y+.06, z+.078, w, .035, .045);
  box(M.stone, x, y-h/2-.075, z+.08, w+.22, .105, .19);
}

function rearWindow(x, y, z, w, h, panel) {
  box(M.navy, x, y, z, w+.13, h+.13, .075);
  decal(M.glass, x, y, z-.043, w, h, '-z');
  patch(x, y-.10, z-.047, w*.76, h*.58, panel, '-z');
  for (const dx of [-w/2-.025, w/2+.025]) box(M.ivory, x+dx, y, z-.075, .05, h+.12, .055);
  for (const dy of [-h/2-.025, h/2+.025]) box(M.ivory, x, y+dy, z-.075, w+.13, .05, .055);
  box(M.ivory, x, y+.06, z-.078, w, .035, .045);
  box(M.stone, x, y-h/2-.075, z-.08, w+.22, .105, .19);
}

function sideWindow(x, y, z, w, h, panel, face = '+x') {
  const s = face === '+x' ? 1 : -1;
  box(M.navy, x, y, z, .075, h+.13, w+.13);
  decal(M.glass, x+s*.043, y, z, w, h, face);
  patch(x+s*.047, y-.10, z, w*.76, h*.58, panel, face);
  for (const dz of [-w/2-.025, w/2+.025]) box(M.ivory, x+s*.075, y, z+dz, .055, h+.12, .05);
  for (const dy of [-h/2-.025, h/2+.025]) box(M.ivory, x+s*.075, y+dy, z, .055, .05, w+.13);
  box(M.ivory, x+s*.078, y+.06, z, .045, .035, w);
  box(M.stone, x+s*.09, y-h/2-.075, z, .18, .105, w+.22);
}

function planter(x, z, flowers = false) {
  roundedBox(M.peach, x, .34, z, .48, .36, .44, .035, soft);
  box(M.soil, x, .53, z, .38, .035, .34);
  for (const [dx,dz,h] of [[-.12,0,.37],[.02,.08,.49],[.14,-.06,.34]]) {
    box(M.wood, x+dx, .55+h/2, z+dz, .026, h, .026);
    roundedBox(M.leaf, x+dx, .62+h, z+dz, .23, .31, .21, .065, soft);
    if (flowers) roundedBox(M.peach, x+dx, .79+h, z+dz, .105, .09, .105, .03, soft);
  }
}

export default async function make(row) {
  // Full lot slab, short grass margin, and a paved approach to the front door.
  box(M.paving, 0, .07, 0, row.w, .14, row.d);
  box(M.sage, 0, .165, 0, 5.04, .05, 4.64);
  box(M.paving, -.03, .198, 1.72, 1.72, .035, 1.25);
  for (const z of [1.28, 1.54, 1.80, 2.06]) box(M.ivory, -.03, .218, z, 1.60, .018, .035);
  // Original offset two-storey brick block with pale plinth, string course, and hipped slate roof.
  const cx = -.55, cz = -.47;
  box(M.stone, cx, .34, cz, 3.34, .28, 3.35);
  box(M.brick, cx, 1.93, cz, 3.18, 2.92, 3.18, { uv: 1.5, res: .85 });
  box(M.ivory, cx, .55, cz, 3.30, .12, 3.30);
  box(M.stone, cx, 2.02, cz, 3.25, .13, 3.25);
  box(M.ivory, cx, 2.20, cz, 3.26, .11, 3.26);
  box(M.ivory, cx, 3.34, cz, 3.30, .16, 3.30);
  for (const x of [cx-1.53,cx+1.53]) for (const z of [cz-1.53,cz+1.53]) {
    box(M.ivory, x, 1.92, z, .13, 2.62, .13);
    for (const y of [.75,1.36,2.26,2.83]) box(M.stone, x, y, z, .19, .055, .19);
  }
  hipRoof(cx, 3.44, cz, 3.42, 3.42, .42);

  // Two balanced rows of framed windows; the opaque panes carry small room scenes.
  for (const x of [-1.46,.40]) {
    frontWindow(x, 1.36, 1.145, .72, .95, [8,122,116,166]);
    frontWindow(x, 2.62, 1.145, .72, .93, [136,122,116,166]);
  }
  sideWindow(1.075, 1.37, -1.33, .77, .96, [264,122,116,166], '+x');
  sideWindow(1.075, 2.62, -1.33, .77, .95, [392,122,112,166], '+x');
  sideWindow(1.075, 1.37, -.04, .77, .96, [8,122,116,166], '+x');
  sideWindow(1.075, 2.62, -.04, .77, .95, [264,122,116,166], '+x');
  for (const x of [-1.35,.35]) {
    rearWindow(x, 1.43, -2.065, .68, .90, [136,122,116,166]);
    rearWindow(x, 2.61, -2.065, .68, .90, [392,122,112,166]);
  }

  // Classical portico and front-facing vestibule deliver the entrance at z = 2.45.
  for (const x of [-1.12,-.37,.37,1.12]) {
    box(M.stone, x, .48, 1.88, .42, .22, .42);
    cylinder(M.ivory, x, 1.67, 1.88, .105, 2.18, { seg: 10, res: 4 });
    cylinder(M.ivory, x, 2.78, 1.88, .17, .10, { seg: 10, res: 4 });
    box(M.brass, x, 2.84, 1.88, .31, .035, .31);
  }
  box(M.ivory, 0, 2.99, 1.82, 3.05, .22, 1.02);
  box(M.stone, 0, 3.12, 1.82, 3.12, .055, 1.08);
  // Gable pediment faces the street, while the navy canopy cap echoes the old roof.
  triangle(M.ivory, [-1.50,3.16,2.43], [1.50,3.16,2.43], [0,3.57,2.43]);
  cylinder(M.brass, 0, 3.405, 2.424, .145, .020, { axis: 'z', seg: 12, res: 4 });
  cylinder(M.teal, 0, 3.405, 2.436, .105, .012, { axis: 'z', seg: 12, res: 4 });
  box(M.ivory, 0, 3.405, 2.443, .018, .12, .006);
  box(M.ivory, -.035, 3.435, 2.443, .045, .012, .006);
  box(M.ivory, .035, 3.435, 2.443, .045, .012, .006);
  box(M.roof, 0, 3.40, 1.82, 3.24, .10, 1.20);
  box(M.brass, 0, 3.34, 2.39, 3.13, .045, .055);
  box(M.navy, 0, 3.05, 2.405, 2.46, .38, .065);
  box(M.brass, 0, 3.05, 2.430, 2.50, .42, .025);
  box(M.navy, 0, 3.05, 2.436, 2.42, .34, .012);
  patch(0, 3.05, 2.445, 2.34, .32, [0,0,512,106]);
  // Double glazed timber door with a warm transom, handles, and stepped stone landing.
  box(M.navy, 0, 1.43, 2.385, 1.44, 2.22, .075);
  box(M.ivory, 0, 2.57, 2.432, 1.39, .17, .035);
  box(M.light, 0, 2.57, 2.444, 1.22, .105, .006);
  for (const x of [-.285,.285]) {
    box(M.wood, x, 1.40, 2.414, .55, 1.96, .055);
    decal(M.glass, x, 1.69, 2.445, .41, 1.12, '+z');
    box(M.brass, x, 1.12, 2.443, .30, .045, .014);
    box(M.brass, x+(x<0?.17:-.17), 1.35, 2.443, .025, .20, .014);
  }
  box(M.ivory, 0, 1.40, 2.439, .035, 1.98, .022);
  box(M.stone, 0, .28, 2.22, 1.48, .18, .36);
  box(M.ivory, 0, .16, 2.34, 1.70, .14, .20);
  box(M.stone, 0, .07, 2.34, 1.84, .10, .22);
  box(M.navy, .92, 2.36, 2.38, .14, .20, .10);
  box(M.light, .92, 2.34, 2.437, .095, .10, .012);
  box(M.ivory, .86, 2.68, 2.397, .38, .29, .06);
  patch(.86, 2.68, 2.431, .33, .24, [10,315,150,74]);
  box(M.navy, -.90, 2.66, 2.397, .43, .27, .06);
  patch(-.90, 2.66, 2.431, .38, .22, [10,315,150,74]);

  // Preserve the original landmark: a giant mortarboard on a pale stone drum.
  cylinder(M.stone, cx, 4.08, cz, .67, .62, { seg: 12, res: 4 });
  cylinder(M.brass, cx, 4.40, cz, .77, .09, { seg: 12, res: 4 });
  cylinder(M.navy, cx, 4.99, cz, .61, 1.10, { seg: 12, res: 4 });
  roundedBox(M.navy, cx, 5.60, cz, 2.02, .16, 2.02, .025, soft);
  box(M.brass, cx, 5.535, cz, 2.025, .028, 2.025);
  cylinder(M.brass, cx, 5.75, cz, .13, .14, { seg: 10, res: 4 });
  // A diagonal gold cord clears the scroll and hangs from the front-right corner.
  const tasselX = cx+.80, tasselZ = cz+1.035;
  const cordCentre = [cx+.40,5.70,cz+.5175];
  transform(box(M.brass, ...cordCentre, .055, .045, Math.hypot(.80,1.035)), {
    rotY: Math.atan2(.80,1.035)*180/Math.PI, about: cordCentre,
  });
  cylinder(M.brass, tasselX, 5.25, tasselZ, .042, .94, { seg: 8, res: 4 });
  cylinder(M.brass, tasselX, 4.78, tasselZ, .085, .12, { seg: 8, res: 4 });
  for (const dx of [-.08,-.04,0,.04,.08]) cylinder(M.brass, tasselX+dx, 4.62, tasselZ, .018, .27, { seg: 6, res: 4 });
  // A rolled ivory diploma rests on the drum's brass rim, tied with a clay-red ribbon.
  cylinder(M.ivory, cx, 4.59, cz+.73, .145, 1.28, { axis: 'x', seg: 10, res: 4 });
  for (const s of [-1,1]) {
    cylinder(M.stone, cx+s*.645, 4.59, cz+.73, .113, .012, { axis: 'x', seg: 10, res: 4 });
    cylinder(M.ivory, cx+s*.653, 4.59, cz+.73, .084, .014, { axis: 'x', seg: 10, res: 4 });
  }
  cylinder(M.ribbon, cx, 4.59, cz+.73, .153, .19, { axis: 'x', seg: 10, res: 4 });
  for (const s of [-1,1]) {
    transform(roundedBox(M.ribbon, cx+s*.12, 4.67, cz+.875, .23, .13, .055, .025, soft), { rotZ: s*22, about: [cx,4.67,cz+.875] });
    transform(box(M.ribbon, cx+s*.055, 4.53, cz+.875, .075, .20, .04), { rotZ: s*14, about: [cx,4.63,cz+.875] });
  }
  box(M.ribbon, cx, 4.66, cz+.90, .09, .11, .045);

  // The original right-hand obelisk becomes a small campus founding memorial.
  box(M.stone, 1.73, .18, .40, .92, .22, .94);
  box(M.ivory, 1.73, .34, .40, .68, .12, .70);
  pyramid(M.stone, 1.73, .40, .40, .48, .48, 2.04);
  coneTip(M.brass, 1.73, 1.98, .40, .115, .19, 6);
  box(M.navy, 1.73, .84, .653, .38, .31, .035);
  patch(1.73, .84, .674, .34, .27, [179,315,318,74]);
  // Small school wayfinding marker on its own red-brick pad, as in the source scene.
  box(M.brick, 1.48, .18, 1.39, .68, .16, .62);
  box(M.navy, 1.48, .64, 1.39, .40, .80, .36);
  box(M.brass, 1.48, 1.07, 1.39, .52, .10, .46);
  box(M.ivory, 1.48, .65, 1.583, .30, .42, .025);
  patch(1.48, .65, 1.601, .27, .38, [260,414,232,75]);

  // A shaded garden edge, flowering pots, bench, and sorting bin fill the side yard.
  planter(-2.18, 1.77, true);
  planter(2.22, 1.95, true);
  planter(2.27, -.05, false);
  for (const x of [1.42,2.24]) box(M.navy, x, .46, -1.17, .07, .54, .07);
  for (const z of [-1.31,-1.18,-1.05]) box(M.wood, 1.83, .73, z, .93, .07, .08);
  for (const x of [1.42,2.24]) box(M.navy, x, .94, -1.04, .055, .48, .055);
  for (const y of [.90,1.06]) box(M.wood, 1.83, y, -1.04, .93, .10, .05);
  box(M.teal, 2.36, .51, -1.96, .32, .64, .34);
  box(M.navy, 2.36, .85, -1.96, .35, .06, .37);
  box(M.ivory, 2.36, .72, -1.782, .19, .07, .015);
  // Right-wall air conditioner on feet; louvres face the garden and conduit meets the wall.
  for (const z of [-1.78,-1.14]) box(M.steel, 1.17, 1.19, z, .30, .07, .10);
  roundedBox(M.ivory, 1.25, 1.50, -1.46, .34, .52, .76, .025, soft);
  cylinder(M.steel, 1.43, 1.50, -1.46, .15, .022, { axis: 'x', seg: 10, res: 4 });
  cylinder(M.navy, 1.45, 1.50, -1.46, .112, .012, { axis: 'x', seg: 10, res: 4 });
  for (const y of [1.32,1.39,1.61,1.68]) box(M.steel, 1.443, y, -1.46, .018, .022, .51);
  box(M.ivory, 1.09, 1.05, -1.08, .06, .78, .06);

  // Zinc gutters and downpipes hug the brick corners; two squat vents sit on the back roof slope.
  box(M.steel, cx, 3.38, cz+1.65, 3.25, .055, .07);
  box(M.steel, cx, 3.38, cz-1.65, 3.25, .055, .07);
  for (const x of [cx-1.57,cx+1.57]) {
    cylinder(M.steel, x, 1.96, cz+1.57, .035, 2.80, { seg: 8, res: 5 });
    box(M.steel, x, .55, cz+1.57, .09, .08, .12);
    for (const y of [.82,1.78,2.74]) box(M.navy, x, y, cz+1.60, .07, .035, .07);
  }
  for (const x of [-1.02,-.12]) {
    box(M.stone, x, 3.63, -1.34, .25, .34, .26);
    box(M.navy, x, 3.82, -1.34, .34, .055, .34);
    for (const y of [3.59,3.67]) box(M.steel, x, y, -1.195, .19, .022, .018);
  }

  const materials = [
    { name: 'Warm cream campus render', texture: 0 },
    { name: 'Soft terracotta brick', texture: 1 },
    { name: 'Slate-blue hipped roof', texture: 2 },
    { name: 'Opaque reflected glass', texture: 3 },
    { name: 'Korean campus signs and room scenes', texture: 4 },
    { name: 'Pale campus paving', texture: 5 },
    ...[['ivory','Ivory trim and columns'],['sand','Limestone'],['navy','Navy ironwork'],['sage','Campus lawn'],['teal','Wayfinding teal'],['brass','Muted brass'],['clay','Oak joinery'],['steel','Zinc and frames'],['charcoal','Recesses'],['butter','Warm lights'],['sage','Garden foliage'],['charcoal','Garden soil'],['peach','Terracotta planters'],['white','Painted details'],['clay','Clay-red diploma ribbon']].map(([key,name]) => ({ name, color: rgb(P[key]) })),
  ];
  const textures = [
    await plasterTexture(P.cream, { size: 256 }),
    await brickTexture(P.clay, { size: 256, rows: 10, seed: 83 }),
    await roofTexture(P.navy, { size: 256, rows: 7 }),
    await glassTexture({ tint: P.sky, size: 128 }),
    await drawing(atlasSvg(), 512, 512),
    await concreteTexture(P.sand, { size: 128, joint: .5 }),
  ];
  return { materials, textures, bake: { rays: 48, far: .8, strength: .43 } };
}
