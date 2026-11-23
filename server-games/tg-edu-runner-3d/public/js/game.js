import * as THREE from '../vendor/three/three.lite.js'; // the parts of three.js this screen uses (sources/edu-runner-3d: npm run build:three)
import './game-rules.js';
import MODELS from './models.js'; // CC0 models by Kenney, built by sources/edu-runner-3d (npm run build:models)
const Rules = globalThis.EduRules;
// tg-client.js (loaded before this module) gives TgClient: session-path addresses, retrying fetch, who I am.

/* =============== 파라미터 / 상태 =============== */
const params = new URLSearchParams(location.search);
const DEMO_MAP = params.get('map'); // 교사 미리보기/연습 모드 (수업 없이 혼자 달리기)
// Score, hearts, combo, shield, elimination and the answers are decided by game-rules.js only: by the server in a
// lesson, by the same functions on this page in practice (localAnswer). This file draws and plays them.
const LOCAL_RULES = !!DEMO_MAP;
const ME = TgClient.me || {};
let nickname = ME.display_name || '연습생'; // the server's name for me replaces this after joining
const IS_TEACHER = ME.role === 'teacher';
// Less motion (the OS setting): no camera shake, no field-of-view swings, fewer particles, no pulsing.
const REDUCED_MOTION = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
const chaserOn = () => !game || !game.rules || game.rules.chaser !== false; // the teacher can turn the golem off
const $ = id => document.getElementById(id);
const overlay = $('overlay');

const SPEED = Rules.SPEED;
const MAX_BOOST = 1.4; // the top speed (the server's movement check allows up to this, times 1.55 while boosting)
// The golem waits out of sight behind the camera and comes up only when the runner stumbles.
const CHASER_FAR = 12;
const CHASER_CLOSE = 1.5;
const LANE_X = 1.9; // two lanes, left (-1) and right (1), under the O and X doors of a gate
// sky: the horizon (and the fog: the land fades into it), skyTop: the top of the sky, land: the ground around the road
// (none in space: the road floats among the stars), ground/curb: the road itself
const THEMES = {
  DESERT: { sky: 0xfbe3b8, skyTop: 0xf2a65e, land: 0xe9c88c, ground: 0xc89852, deco: 0x9a641a, curb: 0x7c4e12, ambient: 0xfacc15, fogDist: [40, 140] },
  FOREST: { sky: 0xd9f0fb, skyTop: 0x5fb6ec, land: 0x86c95f, ground: 0xc8b07f, deco: 0x1f4a24, curb: 0x6d5a3a, ambient: 0x4ade80, fogDist: [40, 130] },
  SPACE: { sky: 0x1d1648, skyTop: 0x03030c, land: null, ground: 0x242450, deco: 0x6d28d9, curb: 0x3b82f6, ambient: 0x60a5fa, fogDist: [50, 160] },
};

let game = null;      // { title, rules, questions }
let joined = false;   // the server has accepted this connection into the lesson
let socket = null;
let S = null;         // 런 상태
let isMuted = false;
let camYaw = 0; // the camera's heading: follows the stretch the runner is on, a moment late at a turn
let camSmoothY = 0;
let countdownInterval = null;
let countdownTimeout = null;
let countdownVersion = 0;

/* =============== 오디오 & BGM 엔진 (Web Audio API) =============== */
let actx = null;
function getAudioContext() {
  if (!actx) {
    actx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (actx.state === 'suspended') {
    actx.resume();
  }
  return actx;
}

function playTone(freq, dur = 0.12, type = 'sine', vol = 0.15) {
  if (isMuted) return;
  try {
    const ctx = getAudioContext();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(vol, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + dur);
  } catch {}
}

const sfx = {
  coin: () => { playTone(1200, 0.08, 'square', 0.06); },
  jump: () => { playTone(450, 0.14, 'triangle', 0.12); },
  slide: () => { playTone(240, 0.12, 'sawtooth', 0.08); },
  item: () => {
    playTone(587.33, 0.08, 'triangle', 0.15);
    setTimeout(() => playTone(880.00, 0.08, 'triangle', 0.16), 60);
    setTimeout(() => playTone(1174.66, 0.2, 'triangle', 0.18), 120);
  },
  shieldBreak: () => {
    playTone(1800, 0.05, 'sawtooth', 0.18);
    setTimeout(() => playTone(400, 0.25, 'square', 0.2), 40);
  },
  boost: () => {
    playTone(300, 0.1, 'sawtooth', 0.15);
    setTimeout(() => playTone(600, 0.12, 'sawtooth', 0.18), 70);
    setTimeout(() => playTone(1200, 0.25, 'triangle', 0.2), 140);
  },
  ok: () => {
    playTone(523.25, 0.08, 'triangle', 0.15);
    setTimeout(() => playTone(659.25, 0.08, 'triangle', 0.15), 70);
    setTimeout(() => playTone(783.99, 0.08, 'triangle', 0.15), 140);
    setTimeout(() => playTone(1046.5, 0.22, 'triangle', 0.18), 210);
  },
  bad: () => {
    playTone(220, 0.15, 'sawtooth', 0.2);
    setTimeout(() => playTone(164.81, 0.35, 'sawtooth', 0.25), 90);
  },
  hit: () => { playTone(180, 0.15, 'square', 0.12); },
  step: () => {
    if (isMuted) return;
    playTone(95 + Math.random() * 20, 0.035, 'square', 0.02);
  },
  monsterRoar: () => {
    if (isMuted || !chaserOn()) return;
    try {
      const ctx = getAudioContext();
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(115, ctx.currentTime);
      o.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.38);
      g.gain.setValueAtTime(0.24, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.42);
      o.connect(g);
      g.connect(ctx.destination);
      o.start();
      o.stop(ctx.currentTime + 0.42);
    } catch {}
  },
  finish: () => {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      setTimeout(() => playTone(freq, 0.2, 'triangle', 0.18), idx * 110);
    });
  },
  lifeUp: () => {
    if (isMuted) return;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, idx) => {
      setTimeout(() => playTone(freq, 0.11, 'triangle', 0.18), idx * 65);
    });
  }
};

let bgmTimer = null;
let bgmStep = 0;
const bgmNotes = [
  261.63, 329.63, 392.00, 523.25, 392.00, 329.63, 293.66, 349.23,
  440.00, 349.23, 329.63, 392.00, 261.63, 329.63, 392.00, 523.25
];
function startBGM() {
  stopBGM();
  if (isMuted) return;
  bgmStep = 0;
  bgmTimer = setInterval(() => {
    if (isMuted || !S || S.state !== 'run') return;
    const f = bgmNotes[bgmStep % bgmNotes.length];
    playTone(f * 0.5, 0.08, 'triangle', 0.035);
    if (bgmStep % 2 === 0) {
      playTone(f, 0.06, 'sine', 0.025);
    }
    bgmStep++;
  }, 160);
}
function stopBGM() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
}

const soundToggleBtn = $('soundToggle');
if (soundToggleBtn) {
  soundToggleBtn.onclick = () => {
    isMuted = !isMuted;
    soundToggleBtn.textContent = isMuted ? '🔇' : '🔊';
    soundToggleBtn.setAttribute('aria-pressed', String(!isMuted));
    if (isMuted) stopBGM();
    else if (S && S.state === 'run') startBGM();
  };
}

/* =============== Three.js 장면 구성 =============== */
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, 1, 0.1, 220);
scene.add(new THREE.HemisphereLight(0xffffff, 0x444466, 1.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.3);
sun.position.set(6, 14, 8);
scene.add(sun);

// The land around the road, a little lower than the road (the road is a low bank, a gap is a dark pit).
const GROUND_Y = -0.35;
const landCanvas = document.createElement('canvas');
landCanvas.width = landCanvas.height = 128;
{
  const c = landCanvas.getContext('2d');
  c.fillStyle = '#ffffff';
  c.fillRect(0, 0, 128, 128);
  // soft patches (grass tufts, sand ripples) so the land is seen to go by; the colour is the material's
  for (let i = 0; i < 26; i++) {
    c.fillStyle = `rgba(0, 0, 0, ${0.05 + Math.random() * 0.06})`;
    const x = Math.random() * 128, y = Math.random() * 128, r = 3 + Math.random() * 9;
    for (const [dx, dy] of [[0, 0], [128, 0], [-128, 0], [0, 128], [0, -128]]) { c.beginPath(); c.ellipse(x + dx, y + dy, r * 1.6, r, 0, 0, Math.PI * 2); c.fill(); }
  }
}
const landTex = new THREE.CanvasTexture(landCanvas);
landTex.wrapS = landTex.wrapT = THREE.RepeatWrapping;
landTex.repeat.set(50, 50); // 8 m a tile
const LAND_TILE = 8;
const land = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshToonMaterial({ color: 0x86c95f, map: landTex }));
land.rotation.x = -Math.PI / 2;
land.position.y = GROUND_Y;
scene.add(land);
// the bottom of a gap: dark (a pit in the bank); not in space, where there is no land under the road
const pitMat = new THREE.MeshBasicMaterial({ color: 0x2b2238 });

/** The sky of a theme: its colour from the top down to the horizon (stars in space). */
const skies = new Map();
function skyOf(name, t) {
  let tex = skies.get(name);
  if (tex) return tex;
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const g = c.getContext('2d'), hex = (v) => '#' + v.toString(16).padStart(6, '0');
  const grad = g.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, hex(t.skyTop));
  grad.addColorStop(0.62, hex(t.sky));
  grad.addColorStop(1, hex(t.sky));
  g.fillStyle = grad;
  g.fillRect(0, 0, 4, 256);
  if (name === 'SPACE') {
    // stars: a canvas about the shape of the screen, so they stay round dots when it is stretched over it
    c.width = 1024;
    c.height = 640;
    const g2 = c.getContext('2d'), grad2 = g2.createLinearGradient(0, 0, 0, 640);
    grad2.addColorStop(0, hex(t.skyTop));
    grad2.addColorStop(0.62, hex(t.sky));
    grad2.addColorStop(1, hex(t.sky));
    g2.fillStyle = grad2;
    g2.fillRect(0, 0, 1024, 640);
    for (let i = 0; i < 140; i++) {
      g2.fillStyle = `rgba(255, 255, 255, ${0.3 + Math.random() * 0.6})`;
      g2.beginPath();
      g2.arc(Math.random() * 1024, Math.random() * 400, 0.6 + Math.random() * 1.2, 0, Math.PI * 2);
      g2.fill();
    }
  }
  tex = new THREE.CanvasTexture(c);
  skies.set(name, tex);
  return tex;
}

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// One material per colour (and options), shared by every mesh that uses it: the scene had ~740 materials, one per box.
// A material whose colour changes later (decoMat, by theme) is made on its own, never through this cache.
const matCache = new Map();
const mat = (c, opts = {}) => {
  const key = c + JSON.stringify(opts);
  let m = matCache.get(key);
  if (!m) matCache.set(key, m = new THREE.MeshToonMaterial({ color: c, ...opts }));
  return m;
};

/* =============== Models (toon shading, black outline) =============== */
// Each model is its colour per vertex (one shared material) plus an inverted hull for the outline: the same mesh,
// pushed out along its smoothed normals and drawn black from the back. Both are shared by every copy (batched).
const OUTLINE = 0.035; // m
const toonMat = new THREE.MeshToonMaterial({ vertexColors: true });
const inkMat = new THREE.MeshBasicMaterial({ color: 0x14121a, side: THREE.BackSide });
const fromB64 = (text, T) => { const bin = atob(text); const u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return new T(u8.buffer); };
function modelGeos(d) {
  const p = fromB64(d.p, Float32Array), o = fromB64(d.o, Int8Array);
  const index = new THREE.BufferAttribute(fromB64(d.i, Uint16Array), 1);
  const fill = new THREE.BufferGeometry();
  fill.setAttribute('position', new THREE.BufferAttribute(p, 3));
  fill.setAttribute('normal', new THREE.BufferAttribute(fromB64(d.n, Int8Array), 3, true));
  fill.setAttribute('color', new THREE.BufferAttribute(fromB64(d.c, Uint8Array), 3, true));
  fill.setIndex(index);
  const hull = new Float32Array(p.length);
  for (let k = 0; k < p.length; k++) hull[k] = p[k] + (o[k] / 127) * OUTLINE;
  const line = new THREE.BufferGeometry();
  line.setAttribute('position', new THREE.BufferAttribute(hull, 3));
  line.setIndex(index);
  return { fill, line };
}
const modelCache = new Map();
/** A copy of a model (feet at y = 0; centre: its middle at y = 0 instead). */
function model(name, { centre = false } = {}) {
  let g = modelCache.get(name);
  if (!g) modelCache.set(name, g = modelGeos(MODELS[name]));
  const group = new THREE.Group();
  const fill = new THREE.Mesh(g.fill, toonMat), line = new THREE.Mesh(g.line, inkMat);
  if (centre) fill.position.y = line.position.y = -MODELS[name].size[1] / 2;
  group.add(fill, line);
  return group;
}
/** The outline (inverted hull) of a code-made geometry, made once per geometry: smoothed normals, pushed out. */
const hulls = new Map();
function hullOf(geo) {
  let hull = hulls.get(geo);
  if (hull) return hull;
  const p = geo.attributes.position.array, n = geo.attributes.normal.array, sum = new Map();
  const key = (k) => `${p[k * 3].toFixed(4)},${p[k * 3 + 1].toFixed(4)},${p[k * 3 + 2].toFixed(4)}`;
  for (let k = 0; k < p.length / 3; k++) {
    const s = sum.get(key(k)) || [0, 0, 0];
    s[0] += n[k * 3]; s[1] += n[k * 3 + 1]; s[2] += n[k * 3 + 2];
    sum.set(key(k), s);
  }
  const out = new Float32Array(p.length);
  for (let k = 0; k < p.length / 3; k++) {
    const s = sum.get(key(k)), l = Math.hypot(s[0], s[1], s[2]) || 1;
    for (let c = 0; c < 3; c++) out[k * 3 + c] = p[k * 3 + c] + (s[c] / l) * OUTLINE;
  }
  hull = new THREE.BufferGeometry();
  hull.setAttribute('position', new THREE.BufferAttribute(out, 3));
  if (geo.index) hull.setIndex(geo.index);
  hulls.set(geo, hull);
  return hull;
}
/** A code-made shape in the same style as the models: toon colour and a black outline. */
function outlined(geo, material) {
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, material), new THREE.Mesh(hullOf(geo), inkMat));
  return g;
}

/** A model made of parts that turn about their joints (the runner): { root, parts: name -> group }. */
function partsModel(name) {
  const root = new THREE.Group(), parts = {};
  const list = MODELS[name].parts;
  list.forEach((pt, k) => {
    const g = new THREE.Group();
    const up = pt.parent >= 0 ? list[pt.parent].at : [0, 0, 0];
    g.position.set(pt.at[0] - up[0], pt.at[1] - up[1], pt.at[2] - up[2]);
    if (pt.p) {
      const key = `${name}:${k}`;
      let geos = modelCache.get(key);
      if (!geos) modelCache.set(key, geos = modelGeos(pt));
      g.add(new THREE.Mesh(geos.fill, toonMat), new THREE.Mesh(geos.line, inkMat));
    }
    (pt.parent >= 0 ? parts[list[pt.parent].name] : root).add(g);
    parts[pt.name] = g;
  });
  return { root, parts };
}
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
function box(w, h, d, color, opts = {}) {
  const m = new THREE.Mesh(boxGeo, mat(color, opts));
  m.scale.set(w, h, d);
  return m;
}

/* =============== 플레이어 모델 & 쉴드 돔 =============== */
const player = new THREE.Group();
const runner = partsModel('runner'); // a small robot (Kenney, CC0): legs, torso, arms and antenna turn about their joints
const { 'arm-left': armL, 'arm-right': armR, 'leg-left': legL, 'leg-right': legR } = runner.parts;

const shieldMesh = new THREE.Mesh(
  new THREE.SphereGeometry(1.2, 16, 12),
  new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, wireframe: true })
);
shieldMesh.position.y = 1.0;
shieldMesh.visible = false;

player.add(runner.root, shieldMesh);

const blob = new THREE.Mesh(new THREE.CircleGeometry(0.65, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 }));
blob.rotation.x = -Math.PI / 2;
blob.position.y = 0.03;
scene.add(player, blob);

/* =============== The chaser: a flying robot (Kenney, CC0, without its blasters) =============== */
const monsterGroup = new THREE.Group();
const chaser = partsModel('chaser');
const { antenna: mAntenna } = chaser.parts;
monsterGroup.add(chaser.root);
const monsterBlob = new THREE.Mesh(
  new THREE.CircleGeometry(0.75, 16),
  new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.4 })
);
monsterBlob.rotation.x = -Math.PI / 2;
monsterBlob.position.y = 0.03;
scene.add(monsterGroup, monsterBlob);

/* =============== 완전 무봉제 연속 롤러코스터 도로 (Seamless Road Ribbon) =============== */
let roadCanvas = null;
let roadCtx = null;
let roadTex = null;
let stripTex = null; // the same picture for the road strips of a run (one repeat per 8 m, in their uv)

function initRoadTexture() {
  roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 512;
  roadCtx = roadCanvas.getContext('2d');
  roadTex = new THREE.CanvasTexture(roadCanvas);
  roadTex.wrapS = THREE.RepeatWrapping;
  roadTex.wrapT = THREE.RepeatWrapping;
  roadTex.repeat.set(1, 30); // the straight road of the waiting screen
  stripTex = new THREE.CanvasTexture(roadCanvas);
  stripTex.wrapS = THREE.RepeatWrapping;
  stripTex.wrapT = THREE.RepeatWrapping;
}

function updateRoadTextureTheme(themeName) {
  if (!roadCtx) initRoadTexture();
  const t = THEMES[themeName] || THEMES.DESERT;
  const groundHex = '#' + t.ground.toString(16).padStart(6, '0');
  const curbHex = '#' + t.curb.toString(16).padStart(6, '0');

  // 도로 바탕면
  roadCtx.fillStyle = groundHex;
  roadCtx.fillRect(0, 0, 512, 512);

  // 고대 사원 돌바닥 타일 그리드
  roadCtx.strokeStyle = 'rgba(0, 0, 0, 0.15)';
  roadCtx.lineWidth = 2.5;
  for (let y = 0; y < 512; y += 64) {
    roadCtx.beginPath();
    roadCtx.moveTo(0, y);
    roadCtx.lineTo(512, y);
    roadCtx.stroke();
  }
  for (let x = 45; x < 468; x += 105) {
    roadCtx.beginPath();
    roadCtx.moveTo(x, 0);
    roadCtx.lineTo(x, 512);
    roadCtx.stroke();
  }

  // 도로 좌우 양쪽 짙은 석재 경계석 (Curbs)
  roadCtx.fillStyle = curbHex;
  roadCtx.fillRect(0, 0, 42, 512);
  roadCtx.fillRect(470, 0, 42, 512);

  // 경계석 입체 하이라이트 & 그림자
  roadCtx.fillStyle = 'rgba(255, 255, 255, 0.3)';
  roadCtx.fillRect(40, 0, 3, 512);
  roadCtx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  roadCtx.fillRect(469, 0, 3, 512);
  // the black edge of the road (the outline of the style)
  roadCtx.fillStyle = '#14121a';
  roadCtx.fillRect(0, 0, 6, 512);
  roadCtx.fillRect(506, 0, 6, 512);

  // 차선 구분 흰색 점선 (2차선)
  roadCtx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  const dashH = 34, gapH = 30;
  for (let y = 6; y < 512; y += dashH + gapH) roadCtx.fillRect(253, y, 7, dashH); // two lanes: one line in the middle

  roadTex.needsUpdate = true;
  stripTex.needsUpdate = true;
}

initRoadTexture();
updateRoadTextureTheme('DESERT');

// 단 하나의 완전 연속 일체형 도로 리본 메시 (틈새/단차 0%)
const TOTAL_TRACK_LEN = 240;
const SEG_Z = 120; // 2m마다 세그먼트 (총 120구간 = 240m)
const roadGeo = new THREE.PlaneGeometry(8.6, TOTAL_TRACK_LEN, 2, SEG_Z);
roadGeo.rotateX(-Math.PI / 2); // XZ 평면으로 눕힘

const roadMat = new THREE.MeshToonMaterial({ map: roadTex });
const roadMesh = new THREE.Mesh(roadGeo, roadMat);
roadMesh.position.set(0, 0, 0);
scene.add(roadMesh);

// 횃불 및 사원 기둥 환경 오브젝트 풀
function createTorchPedestal(x, z) { // a bush at the side of the road (Kenney, CC0)
  const g = model('bush');
  g.position.set(x + Math.sign(x) * 0.6, 0, z);
  g.rotation.y = Math.random() * Math.PI * 2;
  return g;
}

const TORCH_N = 14;
const torches = [];
for (let i = 0; i < TORCH_N; i++) {
  const tg = new THREE.Group();
  const themes = { FOREST: new THREE.Group(), DESERT: new THREE.Group(), SPACE: new THREE.Group() };
  themes.FOREST.add(createTorchPedestal(-4.6, 0), createTorchPedestal(4.6, 0));
  for (const side of [-1, 1]) {
    const r = model('rock'); // a small rock
    r.scale.setScalar(0.35 + Math.random() * 0.2);
    r.rotation.set(Math.random(), Math.random() * 6, 0);
    r.position.set(side * 5.3, 0.2, 0);
    const a = model('asteroid', { centre: true }); // a small asteroid, floating
    a.scale.setScalar(0.45 + Math.random() * 0.3);
    a.position.set(side * 5.4, 0.9 + Math.random() * 0.8, 0);
    themes.DESERT.add(r);
    themes.SPACE.add(a);
  }
  tg.add(...Object.values(themes));
  tg.userData.themes = themes;
  torches.push(tg);
}

const PILLAR_N = 18;
const pillars = [];
const decoMat = new THREE.MeshToonMaterial({ color: 0x9a641a }); // its colour follows the theme: not shared
for (let i = 0; i < PILLAR_N; i++) {
  const pg = new THREE.Group();
  const themes = { FOREST: new THREE.Group(), DESERT: new THREE.Group(), SPACE: new THREE.Group() };
  for (const side of [-1, 1]) {
    const t = model('tree'); // forest: a tree on each side
    t.scale.setScalar(0.7 + Math.random() * 0.6);
    t.rotation.y = Math.random() * Math.PI * 2;
    t.position.set(side * (6.4 + Math.random() * 2), 0, (Math.random() - 0.5) * 4);
    themes.FOREST.add(t);
    const r = model('rock'); // desert: a big rock and a sandstone block
    r.scale.setScalar(0.8 + Math.random() * 0.9);
    r.rotation.set(Math.random() * 0.4, Math.random() * 6, Math.random() * 0.4);
    r.position.set(side * (7 + Math.random() * 2.5), 0.4, (Math.random() - 0.5) * 4);
    const b = model('block');
    b.scale.set(1, 1 + Math.random() * 1.5, 1);
    b.rotation.y = Math.random() * 6;
    b.position.set(side * (6.2 + Math.random()), 0, (Math.random() - 0.5) * 5);
    themes.DESERT.add(r, b);
    const a = model('asteroid', { centre: true }); // space: an asteroid and a disc, floating
    a.scale.setScalar(1 + Math.random() * 1.4);
    a.rotation.set(Math.random() * 6, Math.random() * 6, 0);
    a.position.set(side * (8 + Math.random() * 3), 1.5 + Math.random() * 3, (Math.random() - 0.5) * 4);
    const disc = model('disc');
    disc.scale.setScalar(0.6 + Math.random() * 0.5);
    disc.rotation.set((Math.random() - 0.5) * 0.5, Math.random() * 6, (Math.random() - 0.5) * 0.5);
    disc.position.set(side * (7 + Math.random() * 3), -0.5 + Math.random() * 3.5, (Math.random() - 0.5) * 4);
    themes.SPACE.add(a, disc);
  }
  pg.add(...Object.values(themes));
  pg.userData.themes = themes;
  pillars.push(pg);
}

/* =============== 파티클 시스템 (VFX) =============== */
const MAX_PARTICLES = 140;
const particleGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
const particles = [];
const particleMats = new Map(); // one material per particle colour (a particle takes the one of its colour)
const particleMat = (hex) => {
  let m = particleMats.get(hex);
  if (!m) particleMats.set(hex, m = new THREE.MeshBasicMaterial({ color: hex }));
  return m;
};
for (let i = 0; i < MAX_PARTICLES; i++) {
  const pMesh = new THREE.Mesh(particleGeo, particleMat(0xffffff));
  pMesh.visible = false;
  pMesh.userData = { vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1 };
  particles.push(pMesh);
}

function spawnParticles(x, y, z, colorHex, count = 30, speedMult = 1) {
  if (pathSegs.length) ({ x, y, z } = segAt(-z).frame.localToWorld(_pv.set(x, y, z))); // the particles live in the world
  if (REDUCED_MOTION) count = Math.ceil(count / 4);
  else if (lowQuality) count = Math.ceil(count / 2);
  let spawned = 0;
  for (const p of particles) {
    if (!p.visible) {
      p.visible = true;
      p.position.set(x, y, z);
      p.material = particleMat(colorHex);
      const angle = Math.random() * Math.PI * 2;
      const spd = (3 + Math.random() * 6) * speedMult;
      p.userData.vx = Math.cos(angle) * spd * 0.8;
      p.userData.vy = (4 + Math.random() * 7) * speedMult;
      p.userData.vz = Math.sin(angle) * spd * 0.8;
      p.userData.life = 0;
      p.userData.maxLife = 0.6 + Math.random() * 0.5;
      spawned++;
      if (spawned >= count) break;
    }
  }
}

function updateParticles(dt) {
  for (const p of particles) {
    if (p.visible) {
      p.userData.life += dt;
      if (p.userData.life >= p.userData.maxLife) {
        p.visible = false;
        continue;
      }
      p.userData.vy -= 16 * dt;
      p.position.x += p.userData.vx * dt;
      p.position.y += p.userData.vy * dt;
      p.position.z += p.userData.vz * dt;
      p.rotation.x += dt * 5;
      p.rotation.y += dt * 5;
      const scale = Math.max(0.01, 1 - (p.userData.life / p.userData.maxLife));
      p.scale.set(scale, scale, scale);
    }
  }
}

/* =============== 템플런형 3D 장애물 모델링 =============== */
const obstacles = [], coins = [], itemPool = [];

// 1) low obstacle "log": a low wall
function createFallenLogMesh() { return model('wall'); } // a low wall (Kenney, CC0): jump over it

// 2) low obstacle "stones": a heap of bricks
function createRuinStonesMesh() { return model('bricks'); } // a heap of bricks (Kenney, CC0): jump over it

// 3) the obstacle to slide under: an inflatable hoop (Kenney, CC0)
function createFlamingArchMesh() { return model('hoop'); }

// 장애물 14개 풀 구축
for (let i = 0; i < 14; i++) {
  const g = new THREE.Group();
  const fallenLog = createFallenLogMesh();
  const ruinStones = createRuinStonesMesh();
  const flamingArch = createFlamingArchMesh();

  g.add(fallenLog, ruinStones, flamingArch);
  g.visible = false;
  g.userData = { 
    fallenLog, 
    ruinStones, 
    flamingArch, 
    type: 'low', 
    subType: 'log',
    active: false, 
    hit: false 
  };
  obstacles.push(g);
}

// 코인 풀
for (let i = 0; i < 35; i++) {
  const c = model('coin', { centre: true });
  c.visible = false;
  c.userData = { active: false };
  coins.push(c);
}

// 템플런 스타일 4종 파워업 아이템 풀
const ITEM_TYPES = ['SHIELD', 'MAGNET', 'HINT', 'BOOST'];

// The four items: code-made shapes in the style of the models (toon colour, black outline), in the UI's colours.
const itemGeo = {
  hex: new THREE.CylinderGeometry(0.46, 0.46, 0.16, 6),
  hexIn: new THREE.CylinderGeometry(0.26, 0.26, 0.2, 6),
  arc: new THREE.TorusGeometry(0.3, 0.13, 8, 14, Math.PI),
  tip: new THREE.BoxGeometry(0.27, 0.2, 0.27),
  ball: new THREE.SphereGeometry(0.34, 14, 10),
  stand: new THREE.CylinderGeometry(0.2, 0.26, 0.16, 10),
  orb: new THREE.SphereGeometry(0.16, 10, 8),
  feather: [0.62, 0.5, 0.38].map(l => new THREE.BoxGeometry(l, 0.13, 0.1)),
};
function createItemMesh(type) {
  const g = new THREE.Group();
  if (type === 'SHIELD') { // a blue hexagon badge
    const badge = outlined(itemGeo.hex, mat(0x4da2ff));
    const inner = outlined(itemGeo.hexIn, mat(0xffffff));
    badge.rotation.x = inner.rotation.x = Math.PI / 2;
    g.add(badge, inner);
  } else if (type === 'MAGNET') { // a horseshoe magnet: an orange arc with white tips
    const arc = outlined(itemGeo.arc, mat(0xfb4903));
    arc.rotation.z = Math.PI; // open side down
    const l = outlined(itemGeo.tip, mat(0xffffff)), r = outlined(itemGeo.tip, mat(0xffffff));
    l.position.set(-0.3, -0.08, 0);
    r.position.set(0.3, -0.08, 0);
    g.add(arc, l, r);
  } else if (type === 'HINT') { // a crystal ball on a stand
    const ball = outlined(itemGeo.ball, mat(0xc79bff));
    const stand = outlined(itemGeo.stand, mat(0x4b5563));
    stand.position.y = -0.38;
    g.add(ball, stand);
  } else if (type === 'BOOST') { // a pair of wings around a small orb
    g.add(outlined(itemGeo.orb, mat(0xfb4903)));
    for (const side of [-1, 1]) itemGeo.feather.forEach((geo, k) => {
      const f = outlined(geo, mat(0xffd731));
      f.position.set(side * (0.42 + k * 0.02), 0.12 - k * 0.15, 0);
      f.rotation.z = side * (0.35 - k * 0.12);
      g.add(f);
    });
  }
  g.position.y = 1.0;
  return g;
}

for (let i = 0; i < 8; i++) {
  const itemGroup = new THREE.Group();
  const subMeshes = {};
  ITEM_TYPES.forEach(t => {
    const m = createItemMesh(t);
    m.visible = false;
    itemGroup.add(m);
    subMeshes[t] = m;
  });
  itemGroup.visible = false;
  itemGroup.userData = { active: false, type: 'SHIELD', subMeshes, bobPhase: Math.random() * Math.PI * 2 };
  scene.add(itemGroup);
  itemPool.push(itemGroup);
}

/* =============== 입체 3D OX 분기 게이트 =============== */
const gateRingGeo = new THREE.TorusGeometry(0.55, 0.16, 8, 18);
const gateBoardGeo = new THREE.BoxGeometry(3.4, 1.0, 0.4);
const gateBarGeo = new THREE.BoxGeometry(1.1, 0.26, 0.26);
// O and X in the colours of the O/X buttons (mint and orange), white signs on the boards
const GATE_COLOURS = { O: 0x55db9c, X: 0xfb4903 };
function makeGate() {
  const g = new THREE.Group();
  [-3.8, 0, 3.8].forEach(x => { // sandstone columns (Kenney, CC0)
    const c = model('column');
    c.position.set(x, 0, 0);
    c.scale.set(0.7, 1, 0.7);
    g.add(c);
  });
  const gateParts = {};
  [[-1.9, 'O'], [1.9, 'X']].forEach(([x, sign]) => {
    const c = GATE_COLOURS[sign];
    const beam = outlined(gateBoardGeo, mat(c));
    beam.position.set(x, 4.0, 0);
    g.add(beam);
    const emblemGroup = new THREE.Group();
    if (sign === 'O') emblemGroup.add(outlined(gateRingGeo, mat(0xffffff)));
    else {
      const a = outlined(gateBarGeo, mat(0xffffff)), b = outlined(gateBarGeo, mat(0xffffff));
      a.rotation.z = Math.PI / 4;
      b.rotation.z = -Math.PI / 4;
      emblemGroup.add(a, b);
    }
    emblemGroup.position.set(x, 4.0, 0.42);
    g.add(emblemGroup);

    // 게이트 통과 커튼 (반투명 발광)
    const curtain = new THREE.Mesh(
      new THREE.PlaneGeometry(3.3, 3.4), 
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, side: THREE.DoubleSide })
    );
    curtain.position.set(x, 1.7, 0);
    g.add(curtain);

    // 바닥 유도 발광선 (18미터 길이)
    const guideLine = new THREE.Mesh(
      new THREE.PlaneGeometry(3.3, 18),
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.4 })
    );
    guideLine.rotation.x = -Math.PI / 2;
    guideLine.position.set(x, 0.02, 9);
    g.add(guideLine);

    gateParts[sign] = { beam, curtain, guideLine, emblemGroup };
  });

  g.visible = false;
  g.userData = { q: -1, gateParts };
  scene.add(g);
  return g;
}
const gates = [makeGate(), makeGate(), makeGate()];

// 결승선 아치
// The finish: the inflatable race arch over the whole road (Kenney, CC0) and a chequered line under it.
const finishGroup = new THREE.Group();
const checker = document.createElement('canvas');
checker.width = 256;
checker.height = 64;
const checkerCtx = checker.getContext('2d');
for (let x = 0; x < 16; x++) for (let y = 0; y < 4; y++) {
  checkerCtx.fillStyle = (x + y) % 2 ? '#14121a' : '#ffffff';
  checkerCtx.fillRect(x * 16, y * 16, 16, 16);
}
const finishLineFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 2.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(checker) }));
finishLineFloor.rotation.x = -Math.PI / 2;
finishLineFloor.position.y = 0.05;
finishGroup.add(model('finishArch'), finishLineFloor);
finishGroup.visible = false;
scene.add(finishGroup);

/* =============== 트랙 고저차 (Elevation & Curvature) 엔진 =============== */
// The track is flat: the land beside it is a plane, and hills made the road rise off it or sink into it.
function getTrackY() { return 0; }
function getTrackSlope() { return 0; }

/* =============== The path: straight stretches joined by turns =============== */
// Everything on the track is placed in "path space": x across the road, y up, z = -(distance run). Each straight
// stretch has a root that bends path space into the world (its start point and heading), so the code that places
// and hits things keeps working in path space. Corners come from the course (a fixed side); at a question the path
// ends in a T and goes on to the side the student picks (left O, right X), so the path after an unanswered
// question is not known yet and nothing is put there.
const HALF_W = 4.3; // half the road
const TURN_WINDOW = 12; // m before a corner where the arrow of its side turns (instead of changing lane)
const TURN_GRACE = 0.6; // m past the corner point where a late turn is still taken
// The O/X gate stands across the road GATE_BEFORE m before the junction: the runner goes through the side it picked
// (O on the left, X on the right) and turns that way at the junction; with no side picked it waits in front of the gate.
const GATE_BEFORE = 8;
const STOP_BEFORE_JUNCTION = GATE_BEFORE + 3; // m before a question junction where the runner waits until a side is picked
const BRANCH_LEN = 40; // the two branches drawn at a junction before a side is picked
let turnPoints = []; // { d, dir (-1 left, 1 right, null: a question not answered yet), kind: 'corner' | 'gate', id, q, done }
let pathSegs = []; // { d0, d1, phi, root (in the scene), frame (outside it: for the batched pools), meshes, ghosts }
const _pv = new THREE.Vector3();

/** A root that maps path space to the world for a stretch starting at d0 (world point `at`) with heading phi. */
function segRoot(d0, phi, at) {
  const make = (o) => {
    o.rotation.y = phi;
    o.position.set(at.x + d0 * Math.sin(phi), 0, at.z + d0 * Math.cos(phi));
    o.updateMatrixWorld(true);
    return o;
  };
  const root = make(new THREE.Group());
  scene.add(root);
  return { root, frame: make(new THREE.Object3D()) };
}

/** The road between two distances, following the hills (path space). */
function roadStrip(from, to) {
  const rows = Math.max(1, Math.ceil((to - from) / 2));
  const geo = new THREE.PlaneGeometry(HALF_W * 2, 1, 2, rows);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let j = 0; j <= rows; j++) {
    const d = to - ((to - from) * j) / rows; // the first row is the far end, as the plane is made (faces up)
    for (let i = 0; i < 3; i++) { const k = j * 3 + i; pos.setY(k, getTrackY(d)); pos.setZ(k, -d); uv.setY(k, d / 8); }
  }
  geo.computeVertexNormals();
  const strip = new THREE.Mesh(geo, roadStripMat);
  strip.add(roadSkirt(from, to));
  return strip;
}
const roadStripMat = new THREE.MeshToonMaterial({ map: stripTex });
// the side of the road, under its edge (its colour follows the theme, like decoMat)
const skirtMat = new THREE.MeshToonMaterial({ color: 0x7c4e12, side: THREE.DoubleSide });
const SKIRT = -GROUND_Y + 0.02; // m: from the road down to the land

/** The two sides of a road strip, hanging under its edges. */
function roadSkirt(from, to) {
  const rows = Math.max(1, Math.ceil((to - from) / 2));
  const pos = new Float32Array((rows + 1) * 4 * 3), index = [];
  for (let j = 0; j <= rows; j++) {
    const d = from + ((to - from) * j) / rows, y = getTrackY(d);
    [[-HALF_W, y], [-HALF_W, y - SKIRT], [HALF_W, y], [HALF_W, y - SKIRT]].forEach(([x, yy], k) => pos.set([x, yy, -d], (j * 4 + k) * 3));
    if (j < rows) for (const side of [0, 2]) { const a = j * 4 + side, b = a + 4; index.push(a, a + 1, b, b, a + 1, b + 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, skirtMat);
}

/**
 * The road between two distances, left open at the gaps (S.gaps), with the edge of the road under each side of a gap
 * so the hole reads as one. Adds the meshes to root; returns the strips (their geometry is the stretch's own).
 */
function addRoad(root, from, to) {
  const strips = [];
  let at = from;
  const piece = (a, b) => { if (b - a > 0.05) { const m = roadStrip(a, b); root.add(m); strips.push(m); } };
  for (const g of S.gaps) {
    if (g.b <= from || g.a >= to) continue;
    piece(at, Math.max(at, g.a));
    for (const [d, z] of [[g.a, -(g.a - 0.3)], [g.b, -(g.b + 0.3)]]) {
      if (d <= from || d >= to) continue;
      root.add(wallBox(HALF_W * 2, 1.6, 0.6, 0, getTrackY(d) - 0.8, z)); // the edge of the road under it
      const lip = box(HALF_W * 2, 0.06, 0.6, 0xffd731); // a bright edge, seen from far
      lip.position.set(0, getTrackY(d) + 0.03, z);
      root.add(lip);
    }
    const pit = new THREE.Mesh(boxGeo, pitMat); // the bottom of the gap, just over the land
    pit.scale.set(HALF_W * 2, 0.02, g.b - g.a);
    pit.position.set(0, GROUND_Y + 0.02, -(g.a + g.b) / 2);
    root.add(pit);
    at = Math.max(at, g.b);
  }
  piece(at, to);
  return strips;
}

function wallBox(w, h, depth, x, y, z) {
  const m = new THREE.Mesh(boxGeo, decoMat);
  m.scale.set(w, h, depth);
  m.position.set(x, y, z);
  return m;
}

const turnAngle = (dir) => (dir < 0 ? Math.PI / 2 : -Math.PI / 2);

/** A wall at a corner: four high brick walls (Kenney, CC0) side by side, merged once into one shape (two draws). */
let cornerWallGeos = null;
function cornerWall() {
  if (!cornerWallGeos) {
    const one = modelGeos(MODELS.wallHigh), n = 4, step = MODELS.wallHigh.size[0];
    const merge = (geo) => {
      const out = new THREE.BufferGeometry(), count = geo.attributes.position.count, src = geo.index.array;
      for (const [name, attr] of Object.entries(geo.attributes)) {
        const arr = new attr.array.constructor(attr.array.length * n);
        for (let k = 0; k < n; k++) {
          arr.set(attr.array, k * attr.array.length);
          if (name === 'position') for (let v = 0; v < count; v++) arr[(k * count + v) * 3] += (k - (n - 1) / 2) * step;
        }
        out.setAttribute(name, new THREE.BufferAttribute(arr, attr.itemSize, attr.normalized));
      }
      const idx = new Uint16Array(src.length * n);
      for (let k = 0; k < n; k++) for (let i = 0; i < src.length; i++) idx[k * src.length + i] = src[i] + k * count;
      out.setIndex(new THREE.BufferAttribute(idx, 1));
      return out;
    };
    cornerWallGeos = { fill: merge(one.fill), line: merge(one.line) };
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(cornerWallGeos.fill, toonMat), new THREE.Mesh(cornerWallGeos.line, inkMat));
  return g;
}

/** The two roads drawn at a question junction until the student picks one. */
function branch(seg, d, dir) {
  const r = segRoot(d, seg.phi + turnAngle(dir), seg.root.localToWorld(new THREE.Vector3(0, 0, -d)));
  return { dir, root: r.root, strips: addRoad(r.root, d + HALF_W, d + HALF_W + BRANCH_LEN) };
}

/** Take a stretch (or a branch) out of the scene. Only its own road strips are disposed: the pooled objects
 * attached to it (runner, golem, gates, items) keep their shared geometry and are attached again when used. */
function dropRoot(part) {
  scene.remove(part.root);
  for (const strip of part.strips) strip.traverse(o => o.geometry.dispose()); // the strip and its skirt (its own)
}

/** The next stretch: its road (the last one runs past the finish) and, at its end, walls or the two branches. */
function addSeg(d0, phi, at) {
  const k = pathSegs.length;
  const end = turnPoints[k]; // the turn that ends this stretch (none: it runs to the finish)
  const seg = { d0, d1: end ? end.d : Infinity, phi, ...segRoot(d0, phi, at), ghosts: [] };
  seg.strips = addRoad(seg.root, k === 0 ? -40 : d0 + HALF_W, end ? end.d + HALF_W : S.finishDist + 90);
  if (end && end.kind === 'corner') {
    const ahead = cornerWall();
    ahead.position.set(0, GROUND_Y, -(end.d + HALF_W + 0.55));
    const side = cornerWall(); // the side it does not go
    side.rotation.y = Math.PI / 2;
    side.position.set(-end.dir * (HALF_W + 0.55), GROUND_Y, -end.d);
    seg.root.add(ahead, side);
  } else if (end) {
    // a question: the road goes on to both sides (its O/X gate stands GATE_BEFORE m before the turn)
    seg.ghosts = [-1, 1].map(dir => branch(seg, end.d, dir));
    const ahead = cornerWall(); // the end of the T
    ahead.position.set(0, GROUND_Y, -(end.d + HALF_W + 0.55));
    seg.root.add(ahead);
  }
  pathSegs.push(seg);
  return seg;
}

/** The stretches after the turns whose side is known: every corner, a question once it is answered. */
function extendPath() {
  for (;;) {
    const last = pathSegs[pathSegs.length - 1];
    const t = turnPoints[pathSegs.length - 1];
    if (!t || t.dir == null) return;
    for (const g of last.ghosts) if (g.dir === t.dir) dropRoot(g); // the real road takes the place of its branch
    last.ghosts = last.ghosts.filter(g => g.dir !== t.dir);
    addSeg(t.d, last.phi + turnAngle(t.dir), last.root.localToWorld(new THREE.Vector3(0, 0, -t.d)));
  }
}

function resetPath() {
  for (const seg of pathSegs) { dropRoot(seg); seg.ghosts.forEach(dropRoot); }
  oxPad.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false'));
  pathSegs = [];
  turnPoints = [
    ...game.course.objects.filter(o => o.type === 'turn').map(o => ({ d: o.d, dir: o.dir, kind: 'corner', id: o.id, done: false })),
    ...S.gateDist.map((d, q) => ({ d, dir: null, kind: 'gate', q, done: false })),
  ].sort((a, b) => a.d - b.d);
  S.gaps = game.course.objects.filter(o => o.type === 'gap').map(o => ({ a: o.d - o.len / 2, b: o.d + o.len / 2, id: o.id }));
  // a run that resumes: the turns behind it are taken (a question to the side of its answer)
  for (const t of turnPoints) {
    if (t.d > S.d) break;
    t.done = true;
    if (t.kind === 'gate') t.dir = S.answers[t.q] && S.answers[t.q].choice === 'X' ? 1 : -1;
  }
  addSeg(0, 0, new THREE.Vector3());
  extendPath();
  roadMesh.visible = false;
}

function segAt(d) {
  for (let k = pathSegs.length - 1; k > 0; k--) if (d >= pathSegs[k].d0) return pathSegs[k];
  return pathSegs[0];
}
/** How far the path is known (up to the next unanswered question). */
const knownTo = () => pathSegs[pathSegs.length - 1].d1;
const nextTurn = () => turnPoints.find(t => !t.done);

/** Put an object of path space under the stretch of distance d (inScene: drawn by the scene, else batched). */
function attach(o, d, inScene) {
  if (!pathSegs.length) return;
  const seg = segAt(d);
  const parent = inScene ? seg.root : seg.frame;
  if (o.parent !== parent) parent.add(o);
}

/* =============== 환경 앰비언스 부유 파티클 (Ambient Motes) =============== */
const ambientGroup = new THREE.Group();
const ambientMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.65 });
const ambientGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
const ambientParticles = [];

for (let i = 0; i < 35; i++) {
  const p = new THREE.Mesh(ambientGeo, ambientMat);
  p.position.set(
    (Math.random() - 0.5) * 16,
    Math.random() * 4.5 + 0.5,
    -(Math.random() * 40)
  );
  p.userData = {
    rx: Math.random() * 0.04 - 0.02,
    ry: Math.random() * 0.04 - 0.02,
    speedY: Math.random() * 0.3 - 0.15,
    baseX: p.position.x,
    wobblePhase: Math.random() * Math.PI * 2
  };
  ambientGroup.add(p);
  ambientParticles.push(p);
}

/* =============== 게임 루프 및 메카닉 =============== */
function updateRoad(startD) {
  if (!pathSegs.length) updateStraightRoad(startD);
  updateDecorations(startD);
}

function updateStraightRoad(startD) {
  const pos = roadGeo.attributes.position;
  const stepD = TOTAL_TRACK_LEN / SEG_Z; // 2.0m 간격 세그먼트
  for (let j = 0; j <= SEG_Z; j++) {
    const curD = startD + j * stepD;
    const curY = getTrackY(curD);
    const zPos = -curD;
    for (let i = 0; i < 3; i++) {
      const idx = j * 3 + i;
      pos.setY(idx, curY);
      pos.setZ(idx, zPos);
    }
  }
  pos.needsUpdate = true;
  roadGeo.computeVertexNormals();
}

function updateDecorations(startD) {
  // 환경 횃불 스탠드 배치 (18m 간격)
  const torchSpacing = 18;
  torches.forEach((tg, idx) => {
    const baseTorchD = Math.floor(startD / torchSpacing) * torchSpacing + idx * torchSpacing;
    const tD = baseTorchD < startD ? baseTorchD + TORCH_N * torchSpacing : baseTorchD;
    placeDeco(tg, tD);
  });

  // 환경 사원 기둥 배치 (14m 간격)
  const pillarSpacing = 14;
  pillars.forEach((pg, idx) => {
    const basePillarD = Math.floor(startD / pillarSpacing) * pillarSpacing + idx * pillarSpacing;
    const pD = basePillarD < startD ? basePillarD + PILLAR_N * pillarSpacing : basePillarD;
    placeDeco(pg, pD);
  });
}

/** A torch pair or pillar pair at distance d: not at a turn, not after the next unanswered question. */
function placeDeco(o, d) {
  if (pathSegs.length) {
    o.visible = d < knownTo() - 12 && !turnPoints.some(t => Math.abs(d - t.d) < 10);
    if (!o.visible) return;
    attach(o, d, false);
  }
  o.position.set(0, GROUND_Y, -d); // on the land beside the road
}

function applyTheme(name) {
  const t = THEMES[name] || THEMES.DESERT;
  scene.background = skyOf(THEMES[name] ? name : 'DESERT', t);
  land.visible = t.land != null;
  if (t.land != null) land.material.color.set(t.land);
  pitMat.visible = t.land != null;
  scene.fog = new THREE.Fog(t.sky, t.fogDist[0], t.fogDist[1]);
  decoMat.color.set(t.deco);
  skirtMat.color.set(t.curb);
  // the roadside of the theme: trees and bushes, rocks and blocks, or asteroids and floating discs
  for (const slot of [...pillars, ...torches]) for (const [theme, g] of Object.entries(slot.userData.themes)) g.visible = theme === (THEMES[name] ? name : 'DESERT');
  if (t.ambient) ambientMat.color.set(t.ambient);
  updateRoadTextureTheme(name);
}

function initRun(resume) {
  const base = SPEED[game.rules.speed] || 12;
  // A lesson sends a seed: the same course as the server's, without sending thousands of objects. Practice: a new one.
  game.course ||= Number.isInteger(game.seed) ? Rules.courseFor(game, game.seed) : Rules.createCourse(game);
  const { gateDist, finishDist } = game.course;
  const qi = resume ? Math.min(resume.qIndex, game.questions.length) : 0;
  const startDist = resume?.distance ?? (qi > 0 ? gateDist[qi - 1] + 12 : 0);

  S = {
    base, gateDist, finishDist, qi, state: 'run', time: (resume?.timeMs || 0) / 1000,
    d: startDist,
    lane: -1, x: -LANE_X, y: 0, vy: 0, sliding: 0,
    boost: 1, inv: resume?.inv || 0, stun: 0, shake: 0,
    stumble: resume?.stumble || 0, // seconds the golem is right behind after a stumble (another hit then = caught)
    grab: 0, caught: resume?.caught || 0,
    lives: resume ? resume.lives : game.rules.maxLives, score: resume ? resume.score : 0,
    combo: resume?.combo || 0, answers: resume && resume.answers ? resume.answers : [],
    courseIndex: 0, consumed: new Set(resume?.consumed || []), explTimer: 0,
    shield: !!resume?.shield,
    magnetTimer: resume?.magnetTimer || 0,
    hintActive: !!resume?.hintActive,
    hintWrong: resume?.hintWrong || null, // the wrong side of the next gate while a hint is active (from the rules)
    reveals: [], // answers of the gates passed in this run (told after each gate)
    review: resume?.review || null, // every answer, once the run has ended
    boostTimer: resume?.boostTimer || 0,
    monsterDist: CHASER_FAR,
    monsterTargetDist: CHASER_FAR,
    monsterRoar: 0,
    lastStepSw: 0,
    coinCount: resume && resume.coinCount ? resume.coinCount : 0,
    out: !!resume?.out, // no hearts left under "keep going": still answering, the score stays
    gateChosen: -1, // the question whose side is picked (gateChoice): the runner turns that way at its junction
    gateChoice: null,
    waiting: false, // stopped before a junction until a side is picked
    turnQueued: null, // the corner the runner will turn at (its arrow was pressed in time)
    falling: 0, // seconds left of a fall into a gap
    fell: null, // the gap fallen into (once each)
    yawLag: 0, // the runner turns over a moment after the world has turned
  };

  if (LOCAL_RULES) localProgress = null;
  resetPath();
  camYaw = segAt(startDist).phi;
  camSmoothY = getTrackY(startDist);
  player.position.set(0, camSmoothY, -startDist);
  player.rotation.set(0, 0, 0);
  blob.position.set(0, camSmoothY + 0.03, -startDist);
  attach(player, startDist, true);
  attach(blob, startDist, true);
  attach(monsterGroup, startDist - CHASER_FAR, true);
  attach(monsterBlob, startDist - CHASER_FAR, true);
  const mGroundY = getTrackY(startDist - CHASER_FAR);
  monsterGroup.visible = chaserOn();
  monsterBlob.visible = chaserOn();
  spokenQ = -1;
  setOxPad(false);
  monsterGroup.position.set(0, mGroundY, -(startDist - CHASER_FAR));
  monsterGroup.rotation.x = -Math.atan(getTrackSlope(startDist - CHASER_FAR));
  monsterBlob.position.set(0, mGroundY + 0.03, -(startDist - CHASER_FAR));
  const dv = $('dangerVignette');
  if (dv) dv.classList.remove('active');

  updateRoad(startDist - 12);
  [...obstacles, ...coins, ...itemPool].forEach(o => { o.visible = false; o.userData.active = false; });
  gates.forEach(g => { g.visible = false; g.userData.q = -1; });
  finishGroup.visible = false;
  shieldMesh.visible = false;
  hideExpl();
  $('qbox').style.display = 'none';
  updateHud();
}

function inGateZone() {
  return S.qi < game.questions.length && S.gateDist[S.qi] - S.d < 24;
}

/** Pick the side of the question ahead (O = left, X = right): the runner turns that way at its junction. */
function pickSide(sign) {
  S.gateChosen = S.qi;
  S.gateChoice = sign;
  oxPad.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.ox === sign)));
}

function moveLane(dir) {
  if (!S || S.state !== 'run') return;
  const t = nextTurn();
  if (t && t.kind === 'corner' && dir === t.dir && t.d - S.d < TURN_WINDOW) {
    S.turnQueued = t; // turns at the corner
    S.lane = dir;
  } else if (inGateZone() && S.questionShown) {
    S.lane = dir < 0 ? -1 : 1;
    pickSide(dir < 0 ? 'O' : 'X');
  } else {
    S.lane = dir < 0 ? -1 : 1;
  }
}

function jump() {
  if (S && S.state === 'run' && S.y === 0 && S.sliding <= 0) {
    S.vy = 9.4;
    sfx.jump();
  }
}

function slide() {
  if (S && S.state === 'run') {
    if (S.y > 0) S.vy = -15;
    S.sliding = 0.75;
    sfx.slide();
    spawnParticles(S.x, 0.2, -S.d, 0xd9a65a, 8, 0.5);
  }
}

// 키보드 & 터치 입력
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'arrowleft' || k === 'a') moveLane(-1);
  else if (k === 'arrowright' || k === 'd') moveLane(1);
  else if (k === ' ' || k === 'arrowup' || k === 'w') { e.preventDefault(); jump(); }
  else if (k === 'arrowdown' || k === 's') slide();
  else if (k === 'o') chooseSide('O');
  else if (k === 'x') chooseSide('X');
});

/** O/X buttons (and the o / x keys) while a question is shown: pick its side (the lane stays free for dodging). */
function chooseSide(sign) {
  if (!S || S.state !== 'run' || !S.questionShown) return;
  pickSide(sign);
}
const oxPad = $('oxPad');
function setOxPad(on) { if (oxPad.hidden === on) oxPad.hidden = !on; }
oxPad.querySelectorAll('button').forEach(b => b.addEventListener('pointerdown', e => { e.preventDefault(); chooseSide(b.dataset.ox); }));
oxPad.querySelectorAll('button').forEach(b => b.addEventListener('click', () => chooseSide(b.dataset.ox))); // keyboard (Enter / Space)

// Read the question aloud (the student turns it on; useful for young readers).
let ttsOn = false;
let spokenQ = -1;
function speak(text) {
  try { const u = new SpeechSynthesisUtterance(text); u.lang = 'ko-KR'; u.rate = 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { /* not available */ }
}
const ttsBtn = $('ttsToggle');
if ('speechSynthesis' in window) {
  ttsBtn.hidden = false;
  ttsBtn.onclick = () => {
    ttsOn = !ttsOn;
    ttsBtn.setAttribute('aria-pressed', String(ttsOn));
    if (!ttsOn) { try { speechSynthesis.cancel(); } catch { /* */ } } else spokenQ = -1;
  };
}

document.querySelectorAll('#touch button').forEach(b => {
  b.addEventListener('pointerdown', e => {
    e.preventDefault();
    ({ left: () => moveLane(-1), right: () => moveLane(1), jump, slide })[b.dataset.k]();
  });
});

let tx = 0, ty = 0;
canvas.addEventListener('touchstart', e => {
  tx = e.touches[0].clientX;
  ty = e.touches[0].clientY;
}, { passive: true });

canvas.addEventListener('touchend', e => {
  const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 25) return;
  if (Math.abs(dx) > Math.abs(dy)) {
    moveLane(dx < 0 ? -1 : 1);
  } else if (dy < 0) {
    jump();
  } else {
    slide();
  }
});

function acquire(pool) { return pool.find(o => !o.userData.active); }

function spawnAhead() {
  const objects = game.course.objects;
  const until = Math.min(S.d + 115, knownTo() - 4);
  while (S.courseIndex < objects.length && objects[S.courseIndex].d < until) {
    const object = objects[S.courseIndex++];
    const { d, lane } = object;
    if (d < S.d - 14 || S.consumed.has(object.id) || object.type === 'turn' || object.type === 'gap') continue;
    if (object.type === 'item') {
      // 아이템 스폰
      const item = acquire(itemPool);
      if (item) {
        const itemType = object.itemType;
        item.userData.objectId = object.id;
        item.userData.active = true;
        item.userData.type = itemType;
        ITEM_TYPES.forEach(t => {
          item.userData.subMeshes[t].visible = (t === itemType);
        });
        attach(item, d, true);
        item.userData.baseY = getTrackY(d) + 1.0;
        item.position.set(lane * LANE_X, item.userData.baseY, -d);
        item.visible = true;
      }
    } else if (object.type === 'obstacle') {
      // 템플런형 장애물 스폰 (점프용 고목/석재 vs 슬라이딩용 불꽃아치)
      const o = acquire(obstacles);
      if (o) {
        const isLow = object.subType !== 'arch';
        const type = isLow ? 'low' : 'over';
        const subType = object.subType;

        Object.assign(o.userData, { type, subType, active: true, hit: false, objectId: object.id });
        o.userData.fallenLog.visible = (type === 'low' && subType === 'log');
        o.userData.ruinStones.visible = (type === 'low' && subType === 'stones');
        o.userData.flamingArch.visible = (type === 'over');

        const yO = getTrackY(d);
        attach(o, d, false);
        o.position.set(lane * LANE_X, yO, -d);
        o.rotation.x = -Math.atan(getTrackSlope(d));
        o.visible = true;
      }
    } else {
      // 코인 라인 스폰
      const c = acquire(coins);
      if (!c) continue;
      c.userData.active = true;
      c.userData.objectId = object.id;
      c.visible = true;
      attach(c, d, false);
      c.position.set(lane * LANE_X, getTrackY(d) + 1.1, -d);
    }
  }

  // OX 분기 게이트 프리팹 배치
  for (let i = S.qi; i < Math.min(S.qi + 2, game.questions.length); i++) {
    if (S.gateDist[i] - S.d < 150 && S.gateDist[i] <= knownTo() && !gates.some(g => g.userData.q === i)) {
      const g = gates.find(x => !x.visible);
      if (!g) break;
      g.userData.q = i;
      const gd = S.gateDist[i] - GATE_BEFORE; // across the road, before the turn
      attach(g, gd, true);
      g.position.set(0, getTrackY(gd), -gd);
      g.rotation.x = -Math.atan(getTrackSlope(gd));
      g.visible = true;

      if (g.userData.gateParts) {
        ['O', 'X'].forEach(sign => {
          const part = g.userData.gateParts[sign];
          if (part) {
            part.curtain.material.opacity = 0.85;
            part.guideLine.material.opacity = 0.4;
          }
        });
      }
    }
  }
  if (S.finishDist - S.d < 150 && S.finishDist < knownTo()) {
    attach(finishGroup, S.finishDist, true);
    finishGroup.visible = true;
    finishGroup.position.set(0, getTrackY(S.finishDist), -S.finishDist);
    finishGroup.rotation.x = -Math.atan(getTrackSlope(S.finishDist));
  }
}

function applyPowerup(type) {
  sfx.item();
  if (type === 'SHIELD') {
    S.shield = true;
    shieldMesh.visible = true;
    spawnParticles(S.x, 1.2, -S.d, 0x38bdf8, 10, 0.6);
    showExpl('🛡️ 실드 · 한 번 막아 줘요', true, 1000);
  } else if (type === 'MAGNET') {
    S.magnetTimer = 8.0;
    spawnParticles(S.x, 1.2, -S.d, 0xf59e0b, 10, 0.6);
    showExpl('🧲 자석 · 코인이 끌려와요', true, 1000);
  } else if (type === 'HINT') {
    S.hintActive = true;
    spawnParticles(S.x, 1.2, -S.d, 0xa855f7, 10, 0.6);
    showExpl('🔮 힌트 · 다음 문제의 틀린 쪽이 흐려져요', true, 1000);
  } else if (type === 'BOOST') {
    S.boostTimer = 5.0;
    S.stumble = 0; // the golem is left behind
    sfx.boost();
    spawnParticles(S.x, 1.2, -S.d, 0xec4899, 12, 0.8);
    showExpl('🪽 부스트 · 5초 동안 무적', true, 1000);
  }
  updateHud();
}

/**
 * A hit or a wrong answer no shield took, as the rules count it: a stumble (the golem comes up behind), or, while still
 * stumbling, caught (a heart, when there are hearts). Without the golem it is just the hit. Returns the message.
 */
function stumble(what) {
  S.shake = 0.45;
  const heart = game.rules.maxLives > 0 && !S.out ? ' ❤−1' : '';
  if (!chaserOn()) return `${what}${heart}`;
  sfx.monsterRoar();
  if (S.stumble > 0) {
    S.stumble = 0;
    S.caught++;
    S.grab = 0.9;
    S.stun = 0.8;
    S.monsterRoar = 1.5;
    return `${what} 로봇에게 잡혔어요!${heart}`;
  }
  S.stumble = Rules.STUMBLE_MS / 1000;
  S.stun = 0.35;
  S.monsterRoar = 1.0;
  return `${what} 로봇이 바짝 따라와요`;
}

/** The runner takes a turn (the side is known): the next stretch, the same lane in it, the body turning over a moment. */
function takeTurn(t) {
  t.done = true;
  S.turnQueued = null;
  extendPath();
  S.yawLag -= turnAngle(t.dir);
  S.x = S.lane * LANE_X;
}

const overGap = () => S.gaps.some(g => S.d > g.a - 0.2 && S.d < g.b + 0.2);

/** Not in the air over a gap: a hit (a shield bounces the runner over instead; nothing while still invulnerable). */
function fallIn(gap) {
  S.fell = gap.id; // once per gap
  if (S.inv <= 0) reportInteraction(gap.id);
  if (S.shield && S.inv <= 0) {
    S.shield = false;
    shieldMesh.visible = false;
    S.vy = 8; // a hop over the gap
    sfx.shieldBreak();
    showExpl('🛡️ 실드가 막았어요', true, 900);
    updateHud();
    return;
  }
  S.falling = 0.7;
  S.vy = -3;
  sfx.hit();
  if (S.inv <= 0) {
    S.inv = 1.3;
    showExpl(stumble('발을 헛디뎠어요!'), false, 1400);
  }
  updateHud();
}

/** A corner not taken: the wall, as an obstacle (nothing while boosting or still invulnerable). */
function missCorner(t) {
  if (S.boostTimer > 0 || S.inv > 0) return;
  const hadShield = S.shield;
  reportInteraction(t.id);
  sfx.hit();
  if (hadShield) {
    S.shield = false;
    shieldMesh.visible = false;
    sfx.shieldBreak();
    showExpl('🛡️ 실드가 막았어요', true, 900);
  } else {
    S.inv = 1.3;
    showExpl(stumble('벽에 쿵! 길을 따라 꺾어요.'), false, 1500);
  }
  updateHud();
}

function judge() {
  const qn = S.qi;
  const choice = S.gateChoice; // the runner only passes a junction with a side picked
  S.qi++;
  S.gateChoice = null;
  S.questionShown = false;
  oxPad.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', 'false'));
  const t = turnPoints.find(x => x.kind === 'gate' && x.q === qn);
  t.dir = choice === 'X' ? 1 : -1;
  takeTurn(t);
  S.hintActive = false; // the hint was for this gate
  S.hintWrong = null;
  $('qbox').style.display = 'none';
  setOxPad(false);
  updateHud();
  // The answer is not on this page before the gate: it comes back with the rules' answer (reveal).
  reportAction('player:passed_gate', { qIndex: qn, choice }, res => {
    const a = res.progress && res.progress.answers[qn];
    if (res.reveal && a) showJudgement(qn, a, res.reveal, res.progress);
  });
}

/** Sound, particles, the chaser and the message for one gate (before the numbers are taken from progress). */
function showJudgement(qn, a, reveal, progress) {
  S.answers[qn] = { choice: a.choice, isCorrect: a.isCorrect };
  S.reveals[qn] = reveal;
  if (S.state !== 'run') return;
  const why = reveal.explanation ? `<br><small style="opacity:.9">${esc(reveal.explanation)}</small>` : '';
  if (a.isCorrect) {
    sfx.ok();
    spawnParticles(S.x, 2.2, -S.d, 0x22c55e, 12, 0.8);
    showExpl(`정답${progress.combo > 1 ? ` <span class="num">×${progress.combo}</span>` : ''}`, true, 800);
  } else if (S.shield && !progress.shield) { // the shield took the wrong answer
    sfx.shieldBreak();
    spawnParticles(S.x, 1.5, -S.d, 0x38bdf8, 12, 0.8);
    showExpl(`🛡️ 실드가 막았어요 · 정답은 ${reveal.correctAnswer}${why}`, true, 1800);
  } else {
    S.inv = 2.0;
    sfx.bad();
    const what = stumble('오답!');
    // long enough to read the explanation while running (it is on the result screen again at the end)
    showExpl(`${what} 정답은 ${reveal.correctAnswer}${why}`, false, Math.min(6000, 1600 + 60 * (reveal.explanation || '').length));
  }
}

function endRun(reason = 'completed', report = true) {
  if (!S || S.state === 'over') return;
  cancelCountdown();
  const eliminated = reason === 'eliminated';
  S.state = 'over';
  S.endReason = reason;
  stopBGM();
  hideExpl();
  $('qbox').style.display = 'none';

  if (reason === 'completed') {
    sfx.finish();
    monsterGroup.visible = false;
    monsterBlob.visible = false;
  } else if (eliminated) {
    S.monsterRoar = 2.0;
    sfx.monsterRoar();
  }

  if (report && reason === 'completed') reportAction('player:finished');

  overlay.style.display = 'flex';
  overlay.innerHTML = `<div class="room">
    <h1>${eliminated ? '😵 라이프 소진!' : reason === 'stopped' ? '■ 선생님이 수업을 종료했습니다' : '🏁 레이스 완주!'}</h1>
    <div class="score">⭐ <span class="num" id="resultScore">${S.score}</span><b>점</b></div>
    <p class="tally">정답 <span id="resultCorrect"></span> / ${game.questions.length}</p>
    ${S.out ? '<p class="out">💔 하트를 다 쓴 뒤로는 점수가 멈췄지만, 끝까지 풀었어요!</p>' : ''}
    <div id="review"></div>
    <div style="margin-top:16px">
      ${DEMO_MAP ? '<button onclick="location.reload()">다시 달리기</button>' + backLink()
             : '<p class="note">교사 관제 화면에 현재까지의 기록이 집계되었습니다.</p>'}
    </div></div>`;
  renderReview();
}

/** The result list: my answer and, once known, the right one and its explanation. */
function renderReview() {
  const el = $('review');
  if (!el || !S) return;
  $('resultCorrect').textContent = S.answers.filter(a => a && a.isCorrect).length;
  el.innerHTML = game.questions.map((q, i) => {
    const a = S.answers[i];
    const r = (S.review && S.review[i]) || S.reveals[i] || null;
    const right = r ? `정답: ${r.correctAnswer}${r.explanation ? ' · ' + esc(r.explanation) : ''}` : '정답은 선생님이 수업을 마치면 보여요';
    const mine = a ? (a.choice || '–') : '';
    return `<div class="rev ${a && a.isCorrect ? 'ok' : 'no'}"><span class="mark" aria-hidden="true">${mine}</span><div>${i + 1}. ${esc(q.statement)}<small>내 답: ${a ? (a.choice || '무응답') : '—'} / ${right}</small></div></div>`;
  }).join('');
}

function update(dt) {
  if (!S || S.state !== 'run') return;
  S.time += dt;
  S.stun = Math.max(0, S.stun - dt);
  S.inv = Math.max(0, S.inv - dt);
  S.shake = Math.max(0, S.shake - dt);
  S.sliding = Math.max(0, S.sliding - dt);

  // 파워업 타이머 갱신
  if (S.magnetTimer > 0) S.magnetTimer = Math.max(0, S.magnetTimer - dt);
  if (S.boostTimer > 0) {
    S.boostTimer = Math.max(0, S.boostTimer - dt);
    S.inv = Math.max(S.inv, 0.5);
  }

  // Faster the further the run goes (1 at the start, MAX_BOOST at the finish), whatever the answers.
  // The question gap is made for MAX_BOOST, so the time to read is never below the teacher's time limit.
  S.boost = 1 + (MAX_BOOST - 1) * Math.min(1, S.d / S.finishDist);
  S.stumble = Math.max(0, S.stumble - dt);
  S.grab = Math.max(0, S.grab - dt);
  const isBoosting = S.boostTimer > 0;
  const mult = isBoosting ? 1.55 : (S.stun > 0 ? 0.35 : 1);
  let speed = S.base * S.boost * mult;
  // A question junction: stand still in front of it until O or X is picked.
  const stopAt = S.qi < game.questions.length && S.gateChosen !== S.qi ? S.gateDist[S.qi] - STOP_BEFORE_JUNCTION : Infinity;
  S.waiting = S.d + speed * dt >= stopAt;
  if (S.waiting) { S.d = Math.max(S.d, stopAt); speed = 0; }
  else S.d += speed * dt;
  // near the gate the runner keeps to the side it picked, to go through that side (the middle has a column)
  if (S.qi < game.questions.length && S.gateChosen === S.qi && S.gateDist[S.qi] - S.d < GATE_BEFORE + 14) S.lane = S.gateChoice === 'O' ? -1 : 1;
  S.x += (S.lane * LANE_X - S.x) * Math.min(1, dt * 13);

  // a corner: turn with the path (its arrow was pressed in time), or hit the wall and be turned
  const turn = nextTurn();
  if (turn && turn.kind === 'corner') {
    if (S.turnQueued === turn && S.d >= turn.d) takeTurn(turn);
    else if (S.d >= turn.d + TURN_GRACE) { missCorner(turn); takeTurn(turn); }
  }
  S.yawLag *= Math.exp(-dt * 9);
  for (const seg of pathSegs) {
    seg.root.visible = seg.d0 < S.d + 190 && seg.d1 + HALF_W > S.d - 30;
    for (const g of seg.ghosts) g.root.visible = seg.root.visible;
  }
  S.vy -= 25 * dt;
  // a gap in the road: over it in the air, or falling in (the wings of a boost carry the runner over)
  const gap = S.gaps.find(g => S.d > g.a && S.d < g.b);
  if (gap && S.fell !== gap.id && S.falling <= 0 && S.y <= 0 && S.boostTimer <= 0) fallIn(gap);
  if (S.falling > 0) {
    // down into the gap, then back on the road past it (not before the runner is past the gap)
    S.y = Math.max(-9, S.y + S.vy * dt);
    S.falling = Math.max(0.001, S.falling - dt);
    if (S.falling <= 0.001 && !overGap()) { S.falling = 0; S.y = 0; S.vy = 0; S.inv = Math.max(S.inv, 0.8); }
  } else {
    S.y = Math.max(0, S.y + S.vy * dt);
    if (S.y === 0 && S.vy < 0) S.vy = 0;
  }

  // 현재 위치의 지형 고저차 및 경사각 계산
  const groundY = getTrackY(S.d);
  const slope = getTrackSlope(S.d);

  // 플레이어 포즈, 경사각 & 애니메이션
  player.position.set(S.x, groundY + S.y, -S.d);
  attach(player, S.d, true);
  attach(blob, S.d, true);
  player.rotation.x = -Math.atan(slope);
  player.rotation.y = S.yawLag;
  player.scale.y = S.sliding > 0 ? 0.5 : 1;
  player.visible = S.inv > 0 && !isBoosting ? Math.floor(S.time * 16) % 2 === 0 : true;

  if (S.shield) {
    shieldMesh.visible = true;
    shieldMesh.rotation.y += dt * 2;
    shieldMesh.rotation.x += dt * 1.5;
  } else {
    shieldMesh.visible = false;
  }

  if (isBoosting && Math.random() < 0.25) {
    spawnParticles(S.x, groundY + S.y + 0.5, -S.d + 0.5, 0xec4899, 4, 0.3);
  }

  const runSw = S.waiting ? 0 : Math.sin(S.time * (isBoosting ? 22 : 15)) * 0.55;
  legL.rotation.x = runSw;
  legR.rotation.x = -runSw;
  armL.rotation.x = -runSw;
  armR.rotation.x = runSw;
  blob.position.set(S.x, groundY + 0.03, -S.d);
  blob.visible = !S.falling && !overGap();

  // 러닝 풋스텝 발소리 (지면 접촉 시 리듬감 있는 가벼운 탭음)
  if (S.y === 0 && S.sliding <= 0) {
    if ((runSw > 0 && S.lastStepSw <= 0) || (runSw < 0 && S.lastStepSw >= 0)) {
      sfx.step();
    }
  }
  S.lastStepSw = runSw;

  // 추적자 몬스터 물리, 지형 높이/경사각 안착 및 3D 애니메이션
  if (S.monsterRoar > 0) S.monsterRoar = Math.max(0, S.monsterRoar - dt);

  // Right behind while the runner stumbles (closer still when it catches up), out of sight otherwise.
  S.monsterTargetDist = S.grab > 0 ? 0.6 : S.stumble > 0 ? CHASER_CLOSE : CHASER_FAR;
  const chaseSpeed = S.monsterTargetDist < S.monsterDist ? 5.2 : 0.9;
  S.monsterDist += (S.monsterTargetDist - S.monsterDist) * Math.min(1, dt * chaseSpeed);

  // 몬스터 위치: 플레이어 뒤쪽 추적 및 지형 고저차 안착
  const mZ = -S.d + S.monsterDist;
  const mDist = S.d - S.monsterDist;
  const mGroundY = getTrackY(mDist);
  const mSlope = getTrackSlope(mDist);

  attach(monsterGroup, mDist, true);
  attach(monsterBlob, mDist, true);
  monsterGroup.position.z = mZ;
  monsterGroup.position.y = mGroundY;
  // beside the runner, not behind it (it would hide the runner from the camera): the side with more room
  const chaseX = Math.max(-3, Math.min(3, S.x + (S.x > 0.5 ? -1.7 : 1.7)));
  monsterGroup.position.x += (chaseX - monsterGroup.position.x) * Math.min(1, dt * 6);
  monsterGroup.rotation.x = -Math.atan(mSlope);
  monsterBlob.position.set(monsterGroup.position.x, mGroundY + 0.03, mZ);

  // 화면 테두리 위험 비네트 (몬스터가 2.8m 이내로 접근하거나 포효 시)
  if (dangerVignette) {
    if (chaserOn() && (S.stumble > 0 || S.grab > 0)) {
      dangerVignette.classList.add('active');
    } else {
      dangerVignette.classList.remove('active');
    }
  }

  // the robot hovers, leans in while it chases and shakes when it roars
  const roaring = S.monsterRoar > 0 && !REDUCED_MOTION;
  chaser.root.position.y = 0.5 + Math.sin(S.time * 5) * 0.12;
  chaser.root.rotation.x = roaring ? -0.38 + Math.sin(S.time * 18) * 0.08 : -0.15;
  chaser.root.scale.setScalar(roaring ? 1 + Math.sin(S.time * 22) * 0.05 : 1);
  mAntenna.rotation.z = Math.sin(S.time * 9) * 0.3;


  // 환경 앰비언스 부유 파티클 시뮬레이션
  attach(ambientGroup, S.d, false);
  if (ambientGroup.visible) ambientParticles.forEach(p => {
    p.rotation.x += p.userData.rx;
    p.rotation.y += p.userData.ry;
    p.position.y += p.userData.speedY * dt;
    p.position.x = p.userData.baseX + Math.sin(S.time * 1.5 + p.userData.wobblePhase) * 0.4;
    if (p.position.z > -S.d + 6) {
      p.position.z = -S.d - (15 + Math.random() * 35);
      p.position.y = groundY + Math.random() * 4.0 + 0.5;
    }
  });

  // 파티클 물리 갱신
  updateParticles(dt);

  // 완전 무봉제 연속 도로 버텍스 및 환경 오브젝트 실시간 갱신
  updateRoad(S.d - 12);
  spawnAhead();

  // 1) 아이템 획득 및 애니메이션
  itemPool.forEach(item => {
    const u = item.userData;
    if (!u.active) return;
    if (item.position.z > -S.d + 14) {
      u.active = false;
      item.visible = false;
      return;
    }
    item.rotation.y += dt * 2.5;
    item.position.y = u.baseY + Math.sin(S.time * 3 + u.bobPhase) * 0.25; // about its height over the road (hills)

    if (Math.abs(item.position.z + S.d) < 0.8 && Math.abs(item.position.x - S.x) < 0.95 && S.y < 2.0) {
      u.active = false;
      item.visible = false;
      reportInteraction(u.objectId);
      applyPowerup(u.type);
    }
  });

  // 2) 장애물 충돌 검사
  obstacles.forEach(o => {
    const u = o.userData;
    if (!u.active) return;

    if (o.position.z > -S.d + 14) {
      u.active = false;
      o.visible = false;
      return;
    }

    // 부스트 중에는 장애물 자동 파괴
    if (isBoosting && Math.abs(o.position.z + S.d) < 1.0 && Math.abs(o.position.x - S.x) < 1.2) {
      u.active = false;
      o.visible = false;
      reportInteraction(u.objectId);
      sfx.hit();
      spawnParticles(o.position.x, 1, o.position.z, 0xf97316, 20, 1.2);
      return;
    }

    if (u.hit || S.inv > 0) return;
    if (Math.abs(o.position.z + S.d) < 0.65 && Math.abs(o.position.x - S.x) < 0.95) {
      const isHit = u.type === 'low' ? S.y < 0.75 : S.sliding <= 0;
      if (isHit) {
        u.hit = true;
        const hadShield = S.shield; // in practice the rules answer at once and may already have used it up
        reportInteraction(u.objectId);
        if (hadShield) {
          S.shield = false;
          shieldMesh.visible = false;
          sfx.shieldBreak();
          spawnParticles(S.x, groundY + 1, -S.d, 0x38bdf8, 12, 0.8);
          showExpl('🛡️ 실드가 막았어요', true, 900);
        } else {
          S.inv = 1.3; // 피격 무적 시간
          sfx.hit();
          spawnParticles(S.x, groundY + 1, -S.d, 0xef4444, 10, 0.7);
          showExpl(stumble('쿵!'), false, 1300);
        }
        updateHud();
      }
    }
  });

  if (S.state !== 'run') return;
  // 3) 코인 습득 및 자석 효과
  const isMagnet = S.magnetTimer > 0;
  coins.forEach(c => {
    const u = c.userData;
    if (!u.active) return;
    c.rotation.y += dt * 4;

    if (isMagnet) {
      const dz = Math.abs(c.position.z + S.d);
      if (dz < 16) {
        c.position.x += (S.x - c.position.x) * dt * 10;
        c.position.y += ((S.y + 1) - c.position.y) * dt * 10;
        c.position.z += (-S.d - c.position.z) * dt * 10;
      }
    }

    if (c.position.z > -S.d + 14) {
      u.active = false;
      c.visible = false;
      return;
    }
    if (Math.abs(c.position.z + S.d) < 0.75 && Math.abs(c.position.x - S.x) < 0.95 && S.y < 1.9) {
      u.active = false;
      c.visible = false;
      reportInteraction(u.objectId); // +10 and a heart every 15 coins: the rules (see syncFromServer)
      sfx.coin();
      spawnParticles(c.position.x, 1.2, c.position.z, 0xfacc15, 6, 0.4);
    }
  });

  // 4) 게이트 입체 엠블럼 회전 & 힌트 연출
  gates.forEach(g => {
    if (g.visible && g.position.z > -S.d + 14) {
      g.visible = false;
      g.userData.q = -1;
    }
    // 게이트 바닥 유도선 네온 펄스
    if (g.visible && g.userData.gateParts) {
      const pulse = Math.sin(S.time * 6) * 0.1 + 0.4;
      ['O', 'X'].forEach(sign => {
        const part = g.userData.gateParts[sign];
        if (part && !S.hintActive) {
          part.guideLine.material.opacity = pulse;
        }
      });
    }
  });

  if (S.qi < game.questions.length) {
    const rem = S.gateDist[S.qi] - S.d;
    const q = game.questions[S.qi];

    if (S.hintActive && S.hintWrong && rem < 60) {
      const activeGate = gates.find(g => g.userData.q === S.qi);
      if (activeGate && activeGate.userData.gateParts) {
        const wrongPart = activeGate.userData.gateParts[S.hintWrong];
        if (wrongPart) {
          wrongPart.curtain.material.opacity = 0.25;
          wrongPart.guideLine.material.opacity = 0.08;
        }
      }
    }

    if (rem <= 0) {
      judge();
    } else if (S.waiting || rem <= game.rules.timeLimit * speed + 0.001) {
      const boxEl = $('qbox');
      boxEl.style.display = 'block';
      S.questionShown = true;
      setOxPad(true);
      if (ttsOn && spokenQ !== S.qi) { spokenQ = S.qi; speak(`${S.qi + 1}번. ${q.statement}`); }
      const secRem = Math.max(0, rem / Math.max(speed, 1)).toFixed(1);
      const hintText = S.hintActive ? '<span class="h">🔮 힌트: 틀린 쪽이 흐려져요</span>' : '';
      const picked = S.gateChosen === S.qi ? `<span class="t">${S.gateChoice === 'O' ? '← O로 꺾어요' : 'X로 꺾어요 →'}</span>` : '';
      const how = S.waiting
        ? `<span class="t">⏸ 골라야 지나가요</span>${hintText}<span class="how">← 왼쪽 길 O · 오른쪽 길 X →</span>`
        : `${picked || `<span class="t">⏱ <span class="num">${secRem}</span>초</span>`}${hintText}<span class="how">갈림길에서 ← 왼쪽 O · 오른쪽 X →</span>`;
      boxEl.innerHTML = `<span class="qn">Q${S.qi + 1}</span>${esc(q.statement)}<span class="cd">${how}</span>`;
    }
  } else if (S.d >= S.finishDist) {
    endRun('completed');
  }

  // 상단 미니 트랙 프로그레스 바 갱신
  if (trackBarFill && S.finishDist > 0) {
    const ratio = Math.min(100, Math.max(0, (S.d / S.finishDist) * 100));
    trackBarFill.style.width = ratio + '%';
  }

  const targetFov = REDUCED_MOTION ? 64 : isBoosting ? 78 : (60 + (S.boost - 1) * 30);
  camera.fov += (targetFov - camera.fov) * 0.08;
  camera.updateProjectionMatrix();

  // 카메라 Y축 부드러운 댐핑 추종 (언덕 오르내림 시 캐릭터 상하 이동감 극대화)
  placeCamera(dt, groundY, isBoosting);

  if (S.explTimer > 0 && (S.explTimer -= dt) <= 0) hideExpl();
  updateItemHud();
}

/** The camera behind the runner, turning with the path over a moment (also during the countdown). */
function placeCamera(dt, groundY, isBoosting) {
  camSmoothY += (groundY - camSmoothY) * Math.min(1, dt * 4.2);
  const sh = S.shake > 0 && !REDUCED_MOTION ? (Math.random() - 0.5) * 0.45 * S.shake : 0;
  const seg = segAt(S.d);
  let turnLeft = seg.phi - camYaw;
  turnLeft = Math.atan2(Math.sin(turnLeft), Math.cos(turnLeft));
  camYaw += REDUCED_MOTION ? turnLeft : turnLeft * Math.min(1, dt * 7);
  const at = seg.root.localToWorld(_pv.set(S.x, camSmoothY, -S.d));
  const cy = Math.cos(camYaw), sy = Math.sin(camYaw);
  const back = isBoosting ? 6.4 : 5.6;
  const ox = -0.3 * S.x + sh, lx = -0.5 * S.x;
  camera.position.set(at.x + ox * cy + back * sy, at.y + 3.0 + sh, at.z - ox * sy + back * cy);
  camera.lookAt(at.x + lx * cy - 12 * sy, at.y + 1.4, at.z - lx * sy - 12 * cy);
}

/* =============== HUD & UI =============== */
function esc(s) {
  return String(s || '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
}

// The badges are made once and only shown, hidden or re-labelled: rebuilding them every frame restarted
// their pop-in animation at opacity 0, so they were never visible.
const itemBadges = {};
function setBadge(key, on, label) {
  let el = itemBadges[key];
  if (!el) {
    el = itemBadges[key] = document.createElement('div');
    el.className = 'item-badge ' + key;
    el.hidden = true;
    $('itemHUD').appendChild(el);
  }
  if (el.hidden === on) el.hidden = !on;
  if (on && el.textContent !== label) el.textContent = label;
}
function updateItemHud() {
  if (!S) return;
  setBadge('shield', !!S.shield, '🛡️ 실드 활성 (1회 보호)');
  setBadge('magnet', S.magnetTimer > 0, `🧲 자석 ${S.magnetTimer.toFixed(1)}초`);
  setBadge('hint', !!S.hintActive, '🔮 힌트: 다음 게이트의 오답 쪽이 흐려져요');
  setBadge('boost', S.boostTimer > 0, `🪽 피버 부스트 ${S.boostTimer.toFixed(1)}초`);
}

function updateHud() {
  $('hScore').innerHTML = `⭐ <span class="num">${Number(S.score) || 0}</span>`;
  $('hProg').innerHTML = `문항 <span class="num">${Math.min(S.qi + 1, game.questions.length)} / ${game.questions.length}</span>`;
  $('hLives').textContent = game.rules.maxLives === 0 ? '❤ ∞' : S.out ? '💔 끝까지!' : S.lives > 5 ? `❤×${S.lives}` : '❤'.repeat(Math.max(0, S.lives));
  $('combo').textContent = S.combo >= 2 ? `🔥 콤보 x${S.combo}` : '';
  $('fbar').style.width = Math.min(100, (S.combo % 5) * 20 + (S.combo >= 5 ? 20 : 0)) + '%';
  updateItemHud();
}

function showExpl(html, good, ms) {
  const e = $('expl');
  e.innerHTML = html;
  e.className = 'hud' + (good ? ' good' : '');
  e.style.display = 'block';
  S.explTimer = ms / 1000;
}

function hideExpl() {
  $('expl').style.display = 'none';
}

/* =============== 세션 복구 / 소켓 통신 =============== */
// Practice only: the way back to the teacher screen (same session, same window; no new window).
function backLink() {
  return IS_TEACHER ? '<a href="' + TgClient.url('') + '">교사 페이지</a>' : '';
}

/** Score, hearts, combo, shield, the hint and elimination are the rules': take them from every answer. */
function syncFromServer(progress) {
  if (!S || !progress) return;
  const gainedHeart = game.rules.maxLives > 0 && progress.lives > S.lives && progress.coinCount > S.coinCount;
  S.score = progress.score;
  S.lives = progress.lives;
  S.combo = progress.combo;
  S.shield = !!progress.shield;
  S.coinCount = progress.coinCount;
  if (progress.out && !S.out && S.state === 'run') showExpl('💔 하트를 다 썼어요! 탈락하지 않고 끝까지 풀어요. (점수는 여기서 멈춰요)', false, 3000);
  S.out = !!progress.out;
  if (progress.qIndex === S.qi) { // an older answer (before the last gate) must not bring back that gate's hint
    S.hintActive = !!progress.hintActive;
    S.hintWrong = progress.hintWrong || null;
  }
  if (progress.review) S.review = progress.review;
  if ($('resultScore')) $('resultScore').textContent = S.score;
  updateHud();
  if (gainedHeart && S.state === 'run') {
    sfx.lifeUp();
    spawnParticles(S.x, 1.6, -S.d, 0xec4899, 30, 1.0);
    showExpl(`💖 동전 15개 수집! 하트 +1 (지금 ❤ ${S.lives})`, true, 1400);
  }
  if (progress.eliminated && S.state === 'run') endRun('eliminated', false);
  if (S.state === 'over') renderReview();
}

// Practice: the rules run on this page exactly as the server runs them in a lesson.
let localProgress = null;
function localAnswer(event, body) {
  if (!localProgress) localProgress = { ...Rules.createProgress(game.rules), startedAt: 1 };
  const kind = { 'player:passed_gate': 'gate', 'player:interaction': 'interaction', 'player:finished': 'finish' }[event];
  const ev = { ...body, timeMs: Math.round(S.time * 1000), distance: S.d };
  const gate = localProgress.qIndex;
  const error = Rules.applyEvent(game, game.course, localProgress, kind, ev, 1 + ev.timeMs);
  return { ok: !error, error: error || undefined, progress: Rules.progressFor(game, localProgress, !!localProgress.endReason), reveal: !error && kind === 'gate' ? Rules.revealFor(game, gate) : undefined };
}

function reportAction(event, body = {}, onAnswer) {
  if (!S) return;
  const handle = res => {
    if (!res) return;
    if (onAnswer) onAnswer(res); // before the numbers change (it compares the shield before and after)
    if (res.progress) syncFromServer(res.progress);
    if (!res.error) return;
    // A coin, item or obstacle the rules did not count (the screen and the server see it a frame apart):
    // the numbers above are already the rules', so the run simply goes on.
    if (event === 'player:interaction') return;
    if (S.endReason === 'stopped' || S.state === 'over') return; // the result screen stays (e.g. eliminated a moment earlier)
    cancelCountdown();
    if (S.state !== 'over') S.state = 'wait';
    stopBGM();
    showWaiting('⚠ ' + esc(res.error) + '<br><button onclick="location.reload()">기록을 복구하고 다시 연결</button>');
  };
  if (LOCAL_RULES) return handle(localAnswer(event, body));
  if (!socket?.connected || !joined) return;
  socket.emit(event, { ...body, timeMs: Math.round(S.time * 1000), distance: S.d }, handle);
}

function reportInteraction(objectId) {
  S.consumed.add(objectId);
  reportAction('player:interaction', { objectId });
}

function cancelCountdown() {
  countdownVersion++;
  clearInterval(countdownInterval);
  clearTimeout(countdownTimeout);
  countdownInterval = countdownTimeout = null;
  $('countdown').style.display = 'none';
}

function countdownThen(resume) {
  cancelCountdown();
  const version = countdownVersion;
  overlay.style.display = 'none';
  const el = $('countdown');
  el.style.display = 'block';
  game.rules && applyTheme(game.rules.theme);
  initRun(resume);
  S.state = 'wait';

  let n = 3;
  el.textContent = n;
  playTone(440, 0.15, 'triangle', 0.2);

  countdownInterval = setInterval(() => {
    if (version !== countdownVersion || S.state !== 'wait') return;
    n--;
    if (n > 0) {
      el.textContent = n;
      playTone(440, 0.15, 'triangle', 0.2);
    } else {
      clearInterval(countdownInterval);
      countdownInterval = null;
      el.textContent = 'RUN!';
      playTone(880, 0.25, 'triangle', 0.25);
      countdownTimeout = setTimeout(() => {
        if (version !== countdownVersion || S.state !== 'wait') return;
        countdownTimeout = null;
        el.style.display = 'none';
        S.state = 'run';
        startBGM();
      }, Rules.COUNTDOWN_LAST_MS);
    }
  }, (Rules.COUNTDOWN_MS - Rules.COUNTDOWN_LAST_MS) / 3); // the server lets the run start COUNTDOWN_MS after the signal
}

function showWaiting(msg, roomClass = '') {
  overlay.style.display = 'flex';
  overlay.innerHTML = `<div class="room ${roomClass}"><h1>🏃 ${esc(nickname)}</h1><p>${msg}</p></div>`;
}

/**
 * In the lobby: "준비됐어요". Pressing it puts the keyboard in this game frame (the page around it has it until
 * the student clicks in here; a lesson starts by itself, so nobody ever did) and allows the sound to play.
 */
let isReady = false;
function showLobby(msg) {
  showWaiting(msg + (isReady
    ? '<br><span class="done">✋ 준비 완료! 선생님이 시작하면 방향키(← →)나 화면 버튼으로 움직여요.</span>'
    : '<br><button id="readyBtn" type="button">✋ 준비됐어요</button><br><small>이 버튼을 눌러야 키보드로 움직일 수 있어요.</small>'), 'lobby');
  const btn = $('readyBtn');
  if (btn) btn.onclick = () => {
    getAudioContext();
    socket?.emit('player:ready', {}, () => {});
    isReady = true;
    showLobby(msg);
  };
}

// While running: if the keyboard is outside this frame, say how to get it back (the arrow keys would do nothing).
const focusHint = document.createElement('div');
focusHint.id = 'focusHint';
focusHint.className = 'hud';
focusHint.setAttribute('role', 'status');
focusHint.textContent = '⌨ 게임 화면을 한 번 눌러 주세요. 그래야 방향키로 움직일 수 있어요.';
document.body.appendChild(focusHint);
let touchUsed = false;
addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') touchUsed = true; }, true);
setInterval(() => {
  const show = !!S && S.state === 'run' && !touchUsed && !document.hasFocus();
  focusHint.style.display = show ? 'block' : 'none';
}, 400);

function startGame(resume) {
  countdownThen(resume);
}

async function boot() {
  if (DEMO_MAP) {
    // practice (teacher only: the server refuses a student): no lesson, nothing is reported
    let r = null;
    try { r = await TgClient.fetch('api/maps/' + encodeURIComponent(DEMO_MAP)); } catch { r = null; }
    if (!r || !r.ok) return showWaiting('맵을 불러올 수 없습니다.' + backLink());
    const m = await r.json();
    game = { title: m.title, rules: m.rules, questions: m.questions };
    overlay.innerHTML = `<div class="room"><h1>${esc(m.title)}</h1><p>🎮 연습 모드 · 방향키 / 스와이프로 O/X 게이트를 통과하세요!</p><button id="st">▶ 게임 시작</button>${backLink()}</div>`;
    $('st').onclick = () => startGame();
    return;
  }
  showWaiting('서버에 접속하는 중…');
  // WebSocket first, polling when it is not possible. The address is built from the session path
  // (TgClient.url), not left to the gateway's script. Socket.IO reconnects by itself.
  socket = io({ path: TgClient.url('socket.io'), transports: ['websocket', 'polling'], tryAllTransports: true });
  let started = false;

  // The server knows who this is (the gateway's identity), so there is no code, nickname or token to send.
  const join = () => socket.emit('room:join', {}, res => {
    if (res.error) return showWaiting('⚠ ' + esc(res.error));
    joined = true;
    game = res.game;
    nickname = res.nickname || nickname;
    if (res.status === 'NONE') {
      started = false;
      showLobby(`<b>${esc(nickname)}</b>님, 입장 완료!<br>선생님이 수업을 만들 때까지 잠시만 기다려 주세요…`);
    } else if (res.progress.endReason || res.status === 'FINISHED') {
      started = true;
      initRun(res.progress);
      endRun(res.progress.endReason || 'stopped', false);
    } else if (res.status === 'RUNNING') {
      started = true;
      startGame(res.progress);
    } else {
      started = false;
      if (isReady) socket.emit('player:ready', {}, () => {}); // a new connection asks again; the frame still has the keyboard
      showLobby(`<b>${esc(res.nickname)}</b>님, 대기실 입장 완료!<br>선생님이 시작할 때까지 잠시만 기다려 주세요…`);
    }
  });

  socket.on('connect', join); // every (re)connect says hello again; the server sends the progress back
  socket.on('lesson:ready', () => { cancelCountdown(); started = false; join(); }); // the teacher opened a (new) lesson
  socket.on('disconnect', reason => {
    joined = false;
    cancelCountdown();
    if (S && S.state !== 'over') S.state = 'wait';
    stopBGM();
    started = false;
    // The server dropped this page on purpose (the teacher reopened the room): Socket.IO does not reconnect then.
    if (reason === 'io server disconnect') showWaiting('선생님이 수업 방을 새로 열었습니다.<br><button onclick="location.reload()">게임 화면 다시 열기</button>');
    else showWaiting('연결이 끊겼습니다. 서버에 다시 연결하고 기록을 복구하는 중…');
  });
  socket.on('game:started', g => {
    if (started) return;
    started = true;
    game = g;
    startGame(null);
  });
  socket.on('game:ended', (res = {}) => {
    cancelCountdown();
    if (res.progress) {
      initRun(res.progress);
      endRun(res.progress.endReason || 'stopped', false);
    } else if (S) endRun('stopped', false);
    else showWaiting('선생님이 수업을 종료했습니다.');
  });
}

/* =============== 메인 렌더링 루프 =============== */
/* =============== 한꺼번에 그리기 (instancing) =============== */
// Torches, side pillars, obstacles, coins, particles and floating motes are many small meshes (they were ~180
// draw calls a frame). They stay as plain objects that the game moves, shows and hides as before, but they are
// not in the scene: every frame each (geometry, material) pair is drawn once as an InstancedMesh of the visible ones.
const shown = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
// keepInScene: for objects that stay in the scene because they also have see-through parts (the gate curtains and
// floor guides keep their own draw, sorted by distance as before). Only their opaque meshes are batched; those move
// to layer 1, which the camera does not draw, so they are not drawn twice.
const BATCHED_LAYER = 1;
class Batch {
  constructor(roots, { keepInScene = false } = {}) {
    this.roots = roots;
    this.meshes = [];
    for (const r of roots) r.traverse(o => {
      if (!o.isMesh) return;
      if (keepInScene) {
        if (o.material.transparent) return;
        o.layers.set(BATCHED_LAYER);
      }
      this.meshes.push(o);
    });
    this.capacity = new Map(); // geometry -> how many meshes use it (the most one InstancedMesh can need)
    for (const m of this.meshes) this.capacity.set(m.geometry, (this.capacity.get(m.geometry) || 0) + 1);
    this.drawn = new Map(); // geometry + material -> InstancedMesh (made when first needed; a particle changes material)
  }
  sync() {
    for (const r of this.roots) r.updateMatrixWorld(true);
    for (const inst of this.drawn.values()) inst.count = 0;
    for (const m of this.meshes) {
      if (!shown(m)) continue;
      const key = m.geometry.uuid + m.material.uuid;
      let inst = this.drawn.get(key);
      if (!inst) {
        inst = new THREE.InstancedMesh(m.geometry, m.material, this.capacity.get(m.geometry));
        inst.frustumCulled = false; // the instances move: a bounding sphere computed once would be wrong
        inst.count = 0;
        scene.add(inst);
        this.drawn.set(key, inst);
      }
      inst.setMatrixAt(inst.count++, m.matrixWorld);
    }
    for (const inst of this.drawn.values()) { inst.visible = inst.count > 0; inst.instanceMatrix.needsUpdate = true; }
  }
}
const batches = [new Batch(torches), new Batch(pillars), new Batch(itemPool, { keepInScene: true }), new Batch(obstacles), new Batch(coins), new Batch(particles), new Batch([ambientGroup]),
  new Batch(gates, { keepInScene: true }), new Batch([monsterGroup], { keepInScene: true }), new Batch([finishGroup], { keepInScene: true }),
  new Batch([player], { keepInScene: true })]; // the see-through shield dome stays an ordinary object

const clock = new THREE.Clock();
const dangerVignette = $('dangerVignette');
const trackBarFill = $('trackBarFill');
// Slow device (a low-end Chromebook): after ~2 s of running at under ~35 fps, draw fewer pixels and
// fewer decorations. Decided once; nothing about the game changes.
let lowQuality = false;
let slowFrames = 0;
let runFrames = 0;
function adaptQuality(dt) {
  if (lowQuality || !S || S.state !== 'run') return;
  runFrames++;
  if (dt > 1 / 35) slowFrames++;
  if (runFrames < 120) return;
  if (slowFrames > 60) {
    lowQuality = true;
    renderer.setPixelRatio(1);
    resize();
    ambientGroup.visible = false;
  } else { runFrames = 0; slowFrames = 0; }
}
function loop() {
  requestAnimationFrame(loop);
  const dt = clock.getDelta();
  adaptQuality(dt);
  update(Math.min(dt, 0.05));
  if (!S || !pathSegs.length) {
    camera.position.set(0, 4.3, 7.2);
    camera.lookAt(0, 1.3, -8);
  } else if (S.state === 'wait') placeCamera(1 / 60, getTrackY(S.d), false);
  land.position.x = Math.round(camera.position.x / LAND_TILE) * LAND_TILE; // the land goes with the camera, a tile at a time
  land.position.z = Math.round(camera.position.z / LAND_TILE) * LAND_TILE;
  for (const b of batches) b.sync();
  renderer.render(scene, camera);
}

applyTheme('DESERT');
camera.position.set(0, 4.3, 7.2);
camera.lookAt(0, 1.3, -8);
updateRoad(0);
boot();
loop();

// Read-only state accessor used by the synthetic browser verification harness.
export function __thinkgrowDiagnostics(){return S?{state:S.state,x:S.x,lane:S.lane,d:S.d,score:S.score,lives:S.lives,answers:S.answers.length,time:S.time}:null;}