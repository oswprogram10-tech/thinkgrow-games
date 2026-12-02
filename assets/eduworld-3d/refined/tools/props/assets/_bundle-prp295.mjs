// Source-measured waterwheel experiments. All three keep their own colours,
// individual paddles, original pulley train and one dark flume support.
import { cylinder, decal, allParts } from '../../kit.mjs';
import { PALETTE, WOODS, woodTexture, paintTexture, drawing } from '../../style.mjs';
import { source, roundedSource, softBox, copySource, ring, fit } from './_bundle-prp295-source.mjs';

export default async function make(row) {
  const { groups } = source(row), [body, metal, learning] = groups;
  const double = body.length > 35, wheels = double ? [5, 30] : [5];
  const chuteStart = double ? 55 : 30, motor = body.at(-1), foot = body.at(-2);
  const materials = [], materialKeys = new Map();
  function material(component, name, texture) {
    const key = `${component.color.join(',')}:${texture ?? ''}`;
    if (materialKeys.has(key)) return materialKeys.get(key);
    const id = materials.length;
    materials.push({ name, color: component.color, ...(texture !== undefined ? { texture } : {}) });
    materialKeys.set(key, id);
    return id;
  }
  const paint = (component, name) => material(component, name, 0);
  const wood = (component, name) => material(component, name, 1);
  const ivory = paint(body[1], 'Original warm ivory rim');
  const dark = material(metal[1], 'Original dark navy metal');
  const steel = material(metal[0], 'Original grey axle, metallic compensation');
  const brass = material(metal[9], 'Original brass, metallic compensation');
  const water = material(learning[0], 'Original turquoise water');

  // Rebuild every original box at its own centre, dimensions and rotation.
  // The lower tray keeps its accent; all four original upper walls stay ivory.
  for (let i = 0; i < 5; i++) roundedSource(i ? ivory : paint(body[i], 'Original tray accent'), body[i], 0.004);
  for (const first of wheels) {
    const hub = body[first];
    const timber = wood(hub, 'Warm original timber wheel core');
    fit(cylinder(timber, ...hub.center, hub.size[0] / 2, hub.size[2], { axis: 'z', seg: 32, bevel: 0.002, res: 1 }), hub);
    for (let i = first + 1; i < first + 25; i++) {
      const spoke = (i - first) % 2 === 1;
      roundedSource(spoke ? wood(body[i], 'Original spoke colour') : paint(body[i], 'Original contrasting paddle tips'), body[i], spoke ? 0.0018 : 0.0028);
    }
  }
  for (let i = chuteStart; i < chuteStart + 3; i++) roundedSource(wood(body[i], 'Warm original timber flume'), body[i], 0.0028);
  roundedSource(paint(foot, 'Generator dark mounting foot'), foot, 0.003);
  roundedSource(paint(motor, 'Original generator casing colour'), motor, 0.009);

  // Original A-frame widths and single post: no extra risers or cross-buckets.
  for (let i = 0; i < metal.length; i++) {
    const component = metal[i], mat = material(component, 'Original mechanical fitting');
    if (i >= 1 && i <= 6) roundedSource(mat, component, 0.0016);
    else if (i === 8 || i === 11) ring(mat, component);
    else if (i === 7 || i === 10) {
      fit(cylinder(mat, ...component.center, component.size[0] / 2, component.size[2], { axis: 'z', seg: 28, bevel: 0.002, res: 1 }), component);
    } else copySource(mat, component);
  }
  for (let i = 0; i < learning.length; i++) copySource(material(learning[i], i === 4 ? 'Original rounded pilot bulb' : 'Original water path and closed belt'), learning[i]);

  // A single shared atlas carries the friendly Korean plates and the tiny
  // mechanism marks; wood and paint textures are likewise shared by all variants.
  const atlas = materials.length;
  materials.push({ name: 'Korean experiment labels and hardware marks', texture: 2 });
  function sticker(rect, center, size, facing = '+z') {
    const p = decal(atlas, ...center, ...size, facing);
    for (let i = 0; i < p.uvs.length; i += 2) {
      p.uvs[i] = (rect[0] + p.uvs[i] * rect[2]) / 512;
      p.uvs[i + 1] = (rect[1] + p.uvs[i + 1] * rect[3]) / 512;
    }
    return p;
  }
  const plate = [0, 0, 512, 112], meter = [0, 128, 256, 160];
  const screw = [288, 144, 64, 64], levels = [384, 128, 64, 160];
  const rimFront = body[2];
  sticker(plate, [0.30, rimFront.center[1], rimFront.max[2] + 0.0004], [0.24, 0.052]);

  // Separate flush fasteners on each paddle, never a continuous outer band.
  for (const first of wheels) for (let i = first + 2; i < first + 25; i += 2) {
    const paddle = body[i];
    for (const front of [true, false]) {
      sticker(screw, [paddle.center[0], paddle.center[1], front ? paddle.max[2] + 0.00025 : paddle.min[2] - 0.00025], [0.0065, 0.0065], front ? '+z' : '-z');
    }
  }

  // Bearing sleeves meet the existing axle and the original A-frame tips.
  for (const side of [1, 3]) {
    const support = metal[side];
    cylinder(steel, metal[0].center[0], metal[0].center[1], support.center[2], 0.027, support.size[2] + 0.004, { axis: 'z', seg: 16, res: 1 });
  }

  // Generator: a small voltmeter, vent slots, captive screws and access seams.
  const [mx, my] = motor.center, front = motor.max[2];
  const panelY = my - motor.size[1] * 0.18;
  softBox(ivory, [mx, panelY, front + 0.001], [0.089, 0.057, 0.004], 0.003);
  sticker(meter, [mx, panelY, front + 0.0032], [0.082, 0.051]);
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    sticker(screw, [mx + sx * motor.size[0] * 0.40, my + sy * motor.size[1] * 0.40, front + 0.0005], [0.009, 0.009]);
  }
  // A raised service cover, visible vent slots and brass lamp socket threads.
  const casing = paint(motor, 'Original generator casing colour');
  softBox(casing, [motor.max[0] + 0.0005, my, motor.center[2]], [0.0015, motor.size[1] * 0.75, motor.size[2] * 0.80], 0.0006);
  for (let i = 0; i < 4; i++) {
    softBox(dark, [motor.max[0] + 0.0013, my - 0.037 + i * 0.018, motor.center[2]], [0.001, 0.004, 0.087], 0.0004);
  }
  for (const sy of [-1, 1]) {
    sticker(screw, [motor.max[0] + 0.0015, my + sy * motor.size[1] * 0.31, motor.center[2]], [0.008, 0.008], '+x');
  }
  for (let i = 0; i < 3; i++) {
    cylinder(brass, motor.center[0], metal[13].center[1] - 0.012 + i * 0.009, motor.center[2], metal[13].size[0] * 0.505, 0.0025, { seg: 12, res: 1 });
  }

  // Flume cheeks retain their original warm wood. Flush bolts and a water
  // depth scale give this classroom apparatus a useful, handled appearance.
  const cheek = body[chuteStart + 2];
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    sticker(screw, [cheek.center[0] + sx * cheek.size[0] * 0.42, cheek.center[1] + sy * cheek.size[1] * 0.27, cheek.max[2] + 0.0004], [0.009, 0.009]);
  }
  const feedLabel = [0, double ? 440 : row.short.endsWith('002') ? 320 : 380, 512, 48];
  sticker(feedLabel, [cheek.center[0], cheek.center[1], cheek.max[2] + 0.0004], [0.104, 0.020]);
  sticker(levels, [body[4].min[0] - 0.0004, learning[0].center[1] + 0.025, 0.10], [0.025, 0.053], '-x');

  // Short highlights sit directly on the existing water surface.
  const ripple = materials.length;
  materials.push({ name: 'Water ripple highlights', color: [...learning[0].color.slice(0, 3).map((v) => v * 1.12), 1] });
  for (const [x, z] of [[-0.39, 0.14], [0.30, -0.13]]) for (let i = 0; i < 3; i++) {
    decal(ripple, x, learning[0].max[1] + 0.00025, z + i * 0.014, i === 1 ? 0.07 : 0.042, 0.0015, 'up');
  }

  // Retained source geometry is compacted above; assert budgets before baking.
  const points = allParts().reduce((sum, p) => sum + p.positions.length / 3, 0);
  if (points > 6000) throw new Error(`${row.short}: ${points} points exceeds 6000`);
  const textures = [
    await paintTexture(PALETTE.white.map(() => 255), { size: 128, seed: 295, chips: 1 }),
    await woodTexture({ ...WOODS.oak, base: [255, 255, 255], grain: 0.045 }, { size: 128, seed: 295, marks: true }),
    await drawing(`<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
      <rect width="512" height="512" fill="#f5edd7"/>
      <rect x="3" y="3" width="506" height="106" rx="12" fill="#f5edd7" stroke="#9f8659" stroke-width="3"/>
      <g font-family="WenQuanYi Zen Hei" text-anchor="middle" fill="#344e59">
        <text x="256" y="50" font-size="38">물레방아 · 수력 발전</text>
        <text x="256" y="88" font-size="24">물의 힘으로 전기를 만들어요</text>
      </g>
      <rect x="2" y="130" width="252" height="156" rx="12" fill="#efe9d5" stroke="#526673" stroke-width="4"/>
      <path d="M32 232 A100 100 0 0 1 224 232" fill="none" stroke="#596d74" stroke-width="4"/>
      <g stroke="#596d74" stroke-width="3"><path d="M43 226l14-7M72 178l9 13M128 161v18M185 178l-9 13M213 226l-14-7"/></g>
      <path d="M128 237l47-52" stroke="#b67343" stroke-width="5"/><circle cx="128" cy="237" r="6" fill="#526673"/>
      <text x="128" y="213" text-anchor="middle" font-size="27" font-family="sans-serif" fill="#526673">V</text>
      <text x="128" y="273" text-anchor="middle" font-size="21" font-family="WenQuanYi Zen Hei" fill="#526673">발전기</text>
      <rect x="288" y="144" width="64" height="64" fill="#aab0ab"/>
      <circle cx="320" cy="176" r="24" fill="#747b78" stroke="#c4c3ae" stroke-width="5"/>
      <path d="M306 190l28-28" stroke="#404e53" stroke-width="7"/>
      <rect x="384" y="128" width="64" height="160" fill="#e9e5cf"/>
      <path d="M400 142v132m0-122h28m-28 24h18m-18 24h28m-28 24h18m-18 24h28" fill="none" stroke="#48797d" stroke-width="4"/>
      <g font-family="WenQuanYi Zen Hei" font-size="38" text-anchor="middle" fill="#344e59">
        <text x="256" y="358">하부 급수 →</text>
        <text x="256" y="418">상부 급수 →</text>
        <text x="256" y="478">이중 수차 →</text>
      </g>
    </svg>`, 512, 512),
  ];
  return { materials, textures, bake: { strength: 0.10 } };
}
