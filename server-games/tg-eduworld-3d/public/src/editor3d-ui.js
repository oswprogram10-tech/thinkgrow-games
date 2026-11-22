// Toolbar and glass panels of the full-screen 3D editor (plan step 1). Plain DOM, no framework.
// editor3d.js owns the layer and gives us `e3d.api()`; this file only draws the toolbar (bottom centre) and the
// panel that opens above it, and talks to the map editor through that api. Text that comes from the page
// (option labels) is always put in with textContent. The icons are fixed SVG strings in this file, turned into
// elements by toSvg() with createElementNS: no markup sink (innerHTML & co.) is used anywhere.
(() => {
 'use strict';

 const el = (tag, className, text, attrs) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  if (attrs) for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
 };
 const button = (className, text, label, attrs) => el('button', className, text, { type: 'button', ...(label ? { 'aria-label': label } : {}), ...attrs });
 const mod = (n, m) => ((n % m) + m) % m;
 const fire = (node, types) => { for (const type of types) node.dispatchEvent(new Event(type, { bubbles: true })); };

 // ---- static SVG (stroke white 2px, 48 box)
 const SVG_OPEN = '<svg viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">';
 const svg = (inner) => SVG_OPEN + inner + '</svg>';
 const SVG_NS = 'http://www.w3.org/2000/svg';
 // Build SVG elements from one of this file's fixed icon strings (tags with "quoted" attributes, nested <g>).
 function toSvg(markup) {
  const frag = document.createDocumentFragment(), stack = [frag];
  for (const m of String(markup || '').matchAll(/<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g)) {
   const [, closing, tag, attrs, selfClosing] = m;
   if (closing) { if (stack.length > 1) stack.pop(); continue; }
   const node = document.createElementNS(SVG_NS, tag);
   for (const a of attrs.matchAll(/([a-zA-Z:-]+)="([^"]*)"/g)) node.setAttribute(a[1], a[2]);
   stack[stack.length - 1].append(node);
   if (!selfClosing) stack.push(node);
  }
  return frag;
 }
 const SHAPES = {
  'road-sketch': '<path d="M7 33c7-16 13 6 20-8s9-9 14-11"/><path d="M35 9l5 5"/>',
  'road-straight': '<path d="M9 39L39 9"/><circle cx="9" cy="39" r="3"/><circle cx="39" cy="9" r="3"/>',
  'road-curve': '<path d="M9 39C9 18 20 10 39 10"/><circle cx="9" cy="39" r="3"/><circle cx="39" cy="10" r="3"/>',
  'road-grid': '<path d="M17 8v32M31 8v32M8 17h32M8 31h32"/>',
  'road-parallel': '<path d="M8 30L30 8M18 40L40 18"/>',
  'road-circle': '<circle cx="24" cy="24" r="10"/><path d="M24 4v10M24 34v10M4 24h10M34 24h10"/>',
  'road-node': '<path d="M8 36l16-16 16 8"/><circle cx="8" cy="36" r="3"/><circle cx="24" cy="20" r="3"/><circle cx="40" cy="28" r="3"/>',
  'road-segment': '<circle cx="10" cy="34" r="4"/><circle cx="38" cy="14" r="4"/><path d="M14 31l20-14" stroke-dasharray="3 4"/>',
  'road-style': '<path d="M6 34l36-12" stroke-width="7" opacity=".35"/><path d="M6 34l36-12"/>',
  'road-delete': '<path d="M6 36l36-10"/><path d="M18 10l12 12M30 10L18 22"/>',
  closure: '<circle cx="24" cy="24" r="15"/><path d="M15 24h18"/>',
  building: '<path d="M9 22L24 8l15 14"/><path d="M13 20v20h22V20"/><path d="M20 40V30h8v10"/>',
  sign: '<path d="M24 20v22"/><rect x="10" y="7" width="28" height="15" rx="3"/>',
  tree: '<circle cx="24" cy="18" r="11"/><path d="M24 29v13"/>',
  erase: '<path d="M10 32l16-18 12 11-12 13H16z"/><path d="M20 38h20"/>',
  raise: '<path d="M6 38c8 0 8-14 18-14s10 14 18 14"/><path d="M24 6v12M18 12l6-6 6 6"/>',
  lower: '<path d="M6 24c8 0 8 14 18 14s10-14 18-14"/><path d="M24 42V30M18 36l6 6 6-6"/>',
  smooth: '<path d="M6 18c6-6 12 6 18 0s12 6 18 0"/><path d="M6 30c6-6 12 6 18 0s12 6 18 0"/>',
  land: '<path d="M6 36h36"/><path d="M10 36c4-12 10-16 14-16s10 4 14 16"/><path d="M24 6v8M20 10h8"/>',
  water: '<path d="M6 28c4-4 8 4 12 0s8 4 12 0 8 4 12 0"/><path d="M24 6c5 7 8 11 8 15a8 8 0 01-16 0c0-4 3-8 8-15z"/>',
  'landmark:park': '<circle cx="18" cy="17" r="9"/><path d="M18 26v14M8 40h32"/><path d="M32 40V30h8v10"/>',
  'landmark:library': '<path d="M8 12h14c2 0 2 2 2 2v26s0-2-2-2H8z"/><path d="M40 12H26c-2 0-2 2-2 2v26s0-2 2-2h14z"/>',
  'landmark:museum': '<path d="M6 18L24 7l18 11z"/><path d="M12 22v14M20 22v14M28 22v14M36 22v14M6 40h36"/>',
  dot: '<circle cx="24" cy="24" r="8"/>',
  // a registered model: generic box
  model: '<path d="M24 6l15 8v20l-15 8-15-8V14z"/><path d="M9 14l15 8 15-8M24 22v20"/>',
 };
 const HOUSE = '<path d="M10 23L24 9l14 14"/><path d="M14 21v17h20V21"/><path d="M21 38V29h6v9"/>';
 const BAR = {
  // toolbar icons, 24 box
  view: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  road: '<path d="M9 3L4 21M15 3l5 18"/><path d="M12 5v2M12 11v2M12 17v2"/>',
  things: '<path d="M3 11l9-8 9 8"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-6h4v6"/>',
  land: '<path d="M2 20l7-12 4 6 3-4 6 10z"/>',
  terrain: '<path d="M3 16l5-8 4 6 3-4 6 6"/><path d="M3 21c3-2 6 2 9 0s6 2 9 0"/>',
  base: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
  process: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l5 3.5-5 3.5z"/>',
  place: '<path d="M12 21s-7-6-7-11a7 7 0 0114 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
 };
 const barIcon = (key) => '<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + BAR[key] + '</svg>';

 // ---- tool names (copied from editor-menu.js, which does not export them)
 const TOOL_NAMES = {
  'road-sketch': '자유 곡선 길', 'road-straight': '곧은 길', 'road-curve': '굽은 길', 'road-grid': '격자 도로망', 'road-parallel': '평행 도로',
  'road-circle': '원형 길·회전교차로', 'road-node': '길 점 추가·옮기기', 'road-segment': '두 점 잇기', 'road-style': '길 모양 바꾸기', 'road-delete': '길 지우기', closure: '길 막기·풀기',
  building: '임시 건물', sign: '표지판', tree: '나무', erase: '놓은 것 지우기',
  raise: '높이 올리기', lower: '높이 낮추기', smooth: '고르게 다듬기', land: '땅 늘리기', water: '땅 깎아 물 만들기',
  'landmark:park': '공원 입구', 'landmark:library': '도서관 입구', 'landmark:museum': '박물관 입구',
 };
 const ROAD_NOTE = '3D 화면에서 끌거나 눌러 길을 그려요. 밝은 원은 기존 길에 이어지는 곳, 주황 원은 교차로가 생기는 곳이에요. 오른쪽 짧게 클릭이나 Esc로 취소해요.';
 const BRUSH_NOTE = '3D 화면에서 누른 채 끌면 원 안의 땅이 바뀌어요. 원의 크기는 붓 크기로 정해요. 손을 떼면 한 번에 저장되고, 되돌리기 한 번으로 돌아가요.';
 const PLACE_NOTE = '3D 화면에서 원하는 자리를 누르면 놓여요. 놓을 수 없는 자리는 빨갛게 보여요. [ ] 키로 돌려요.';
 const THREE_D_PANELS = ['things', 'place'];
 const CATEGORY_TOOLS = {
  road: ['road-sketch', 'road-straight', 'road-curve', 'road-grid', 'road-parallel', 'road-circle', 'road-node', 'road-segment', 'road-style', 'road-delete', 'closure'],
  things: ['building', 'sign', 'tree', 'erase'],
  land: ['raise', 'lower', 'smooth', 'land', 'water'],
  place: ['landmark:park', 'landmark:library', 'landmark:museum'],
 };
 const TITLES = { view: '둘러보기', road: '길 만들기', things: '건물·물건 놓기', land: '땅 다듬기', terrain: '지형 요소', place: '수업 장소 정하기', base: '지도 바탕', process: '관찰 과정', settings: '설정', more: '더 보기' };
 const BUTTONS = [['view', '보기'], ['road', '길'], ['things', '건물·물건'], ['land', '땅'], ['terrain', '지형'], ['place', '장소'], ['base', '지도 바탕'], ['process', '관찰 과정'], ['settings', '설정'], ['more', '더 보기']];
 const BASE_NOTE = "고른 뒤 '맵 설정 적용'을 눌러야 지도가 바뀌어요. 되돌리기로 돌아갈 수 있어요.";
 const PROCESS_NOTE = "'지도 클릭으로 중심 좌표 지정'을 누른 뒤 3D 장면을 누르면 그곳이 중심이 돼요. '3D 관찰 미리보기'는 장면에 바로 보여요.";
 const TERRAIN_NOTE = "3D 화면을 눌러 놓아요. 하천·선 모양은 점을 차례로 찍고 Enter로 마쳐요. 면적 지형의 크기는 '크기'로 정해요.";
 // terrain tools: option groups left out (road tools and registered models have their own panels) and the extra group
 const TERRAIN_SKIP = ['도로 편집 도구 (수동 모드)', '등록된 에셋 및 모델'];
 const TERRAIN_EXTRA_GROUP = '하천 점·바다·단면';
 const TERRAIN_EXTRA = [['river-move', '하천 점 옮기기'], ['river-delete', '하천 점 지우기'], ['seafloor-spot', '해저 수심 지점'], ['seafloor-spot-delete', '해저 수심 지점 지우기'], ['section', '지층 단면 보기']];
 // the generic icon of a group: decided from the group name
 const terrainKind = (group) => (group === TERRAIN_EXTRA_GROUP ? 'edit' : /스탬프/.test(group) ? 'stamp' : /선형/.test(group) ? 'line' : /면적/.test(group) ? 'area' : /점 요소/.test(group) ? 'point' : /수중/.test(group) ? 'sea' : /지하/.test(group) ? 'cave' : 'area');
 const TERRAIN_SHAPES = {
  line: '<path d="M5 30c6-14 10 10 16-2s10-12 22-8"/>',
  area: '<path d="M10 28c-3-9 5-17 14-15s17 4 15 14-10 12-18 11-9-4-11-10z"/>',
  point: '<path d="M24 42s-12-10-12-20a12 12 0 0124 0c0 10-12 20-12 20z"/><circle cx="24" cy="22" r="4"/>',
  stamp: '<path d="M18 8h12v14H18z"/><path d="M10 28h28v6H10z"/><path d="M8 41h32"/>',
  sea: '<path d="M5 20c4-5 8 5 12 0s8 5 12 0 8 5 12 0"/><path d="M5 31c4-5 8 5 12 0s8 5 12 0 8 5 12 0"/>',
  cave: '<path d="M8 41V26a16 16 0 0132 0v15"/><path d="M16 41V28a8 8 0 0116 0v13"/>',
  edit: '<path d="M18 22V10a3 3 0 016 0v14l4-1a3 3 0 013 3v6c0 6-4 10-10 10-5 0-8-3-10-7l-4-8a3 3 0 015-2l3 4"/>',
 };
 const ROTATIONS = Array.from({ length: 24 }, (_, i) => i * 15);
 const SCALES = [0.6, 0.8, 1, 1.2, 1.5, 2];
 const ELEVATIONS = [0, 2, 4, 6, 8];

 // ---- carousel icons: each returns { node, set(item, index) }
 const iconHolder = (inner) => { const node = el('div', 'e3d-ico'); node.append(toSvg(inner)); return node; };
 // kind icons: shapes stacked, the chosen one fades in
 function kindIcon(items) {
  const node = iconHolder(), shapes = [...items, { value: 'model' }].map((item) => { const s = el('span', 'e3d-shape'); s.append(toSvg(svg(SHAPES[item.value] || SHAPES.dot))); node.append(s); return s; });
  return { node, set: (item, i) => shapes.forEach((s, n) => s.classList.toggle('on', n === i)) };
 }
 // width: a road bar that gets thicker
 function widthIcon() {
  const node = iconHolder(svg('<rect class="e3d-bar" x="4" y="19" width="40" height="10" rx="2" fill="rgba(255,255,255,.22)"/><path d="M8 24h6M21 24h6M34 24h6" stroke-dasharray="1 0"/>'));
  const bar = node.querySelector('.e3d-bar');
  return { node, set: (item) => { bar.style.transform = `scaleY(${Math.min(2, Math.max(0.35, (Number(item.value) || 6.4) / 6.4))})`; } };
 }
 // elevation: the road lifts up, pillars grow under it
 function liftIcon() {
  const node = iconHolder(svg('<path d="M4 42h40"/><g class="e3d-pil"><path d="M12 24v18M24 24v18M36 24v18"/></g><g class="e3d-lift"><rect x="4" y="22" width="40" height="7" rx="2" fill="rgba(255,255,255,.22)"/></g>'));
  const lift = node.querySelector('.e3d-lift'), pil = node.querySelector('.e3d-pil');
  return { node, set: (item) => { const m = Number(item.value) || 0; lift.style.transform = `translateY(${12 - m * 2}px)`; pil.style.transform = `scaleY(${m ? 0.25 + m / 8 * 0.45 : 0.01})`; pil.style.opacity = m ? '1' : '0'; } };
 }
 // brush size: a circle that grows
 function brushIcon() {
  const node = iconHolder(svg('<circle class="e3d-circ" cx="24" cy="24" r="14" fill="rgba(255,255,255,.14)"/><circle cx="24" cy="24" r="2" fill="#fff"/>'));
  const c = node.querySelector('.e3d-circ');
  return { node, set: (item, i, n) => { c.style.transform = `scale(${0.3 + 0.7 * (n > 1 ? i / (n - 1) : 1)})`; } };
 }
 // rotation: a house that turns (the shortest way round, so 345 -> 0 does not spin back)
 function rotateIcon() {
  const node = iconHolder(svg(`<g class="e3d-house">${HOUSE}</g>`)), house = node.querySelector('.e3d-house');
  let shown = 0;
  return { node, set: (item) => { const target = Number(item.value) || 0; shown += mod(target - shown + 180, 360) - 180; house.style.transform = `rotate(${shown}deg)`; } };
 }
 // scale: a house that grows
 function scaleIcon() {
  const node = iconHolder(svg(`<g class="e3d-house">${HOUSE}</g>`)), house = node.querySelector('.e3d-house');
  return { node, set: (item) => { house.style.transform = `scale(${0.5 + 0.5 * (Number(item.value) || 1)})`; } };
 }

 // terrain kinds: generic shapes stacked, the one of the item's `kind` fades in
 function terrainIcon() {
  const node = iconHolder(), shapes = {};
  for (const [kind, inner] of Object.entries(TERRAIN_SHAPES)) { const sp = shapes[kind] = el('span', 'e3d-shape'); sp.append(toSvg(svg(inner))); node.append(sp); }
  return { node, set: (item) => { for (const [kind, sp] of Object.entries(shapes)) sp.classList.toggle('on', kind === item.kind); } };
 }

 function carousel({ label, noun, items, index = 0, icon, onChange }) {
  let list = items;
  const col = el('div', 'e3d-col');
  const prev = button('e3d-chev', '‹', `이전 ${noun}`), next = button('e3d-chev', '›', `다음 ${noun}`);
  const value = el('div', 'e3d-val', '', { 'aria-live': 'polite' });
  const picker = el('div', 'e3d-pick');
  picker.append(prev, value, next);
  col.append(el('span', 'e3d-col-label', label), icon.node, picker);
  let current = 0;
  const show = (i) => { current = mod(i, list.length); value.textContent = list[current].text; icon.set(list[current], current, list.length); };
  prev.addEventListener('click', () => { show(current - 1); onChange?.(list[current], current); });
  next.addEventListener('click', () => { show(current + 1); onChange?.(list[current], current); });
  show(index);
  // show a value that is not one of the items (e.g. a registered model); `iconIndex` picks the icon state
  const custom = (text, item, iconIndex) => { value.textContent = text; icon.set(item, iconIndex, list.length + 1); };
  // replace the items (the terrain panel's second carousel follows its first)
  const setItems = (next, i = 0) => { list = next; show(i); };
  return { el: col, get items() { return list; }, custom, setItems, set: (i) => show(i), setValue: (v) => { const i = list.findIndex((it) => String(it.value) === String(v)); if (i >= 0) show(i); return i >= 0; }, index: () => current };
 }

 function switchRow(name, get, set) {
  const row = el('div', 'e3d-switch-row');
  const sw = button('e3d-switch', null, name, { role: 'switch' });
  sw.append(el('span', 'e3d-knob'));
  const sync = () => sw.setAttribute('aria-checked', String(Boolean(get())));
  sw.addEventListener('click', () => { try { set(!get()); } catch (e) { /* the map editor reports its own errors */ } sync(); });
  sync();
  row.append(el('span', 'e3d-switch-name', name), sw);
  return { el: row, sync };
 }

 function mount(e3d) {
  if (e3d.ui) { e3d.ui.refresh(); return; }
  const api = e3d.api(), editor = api.editor;
  // editor.$ only searches the editor's own root; while the 2D map is large, its road bar (road-elevation) lives in our layer
  const $ = (id) => editor.$(id) || e3d.root.querySelector(`[data-map="${id}"]`);
  const ui = e3d.ui = {};
  const tools = () => new Map(api.tools().map((t) => [t.value, t]));
  let current = 'view', isOpen = false, panelId = null, carousels = [], switches = [], hideTimer = 0, fitTimer = 0, hintTimer = 0, searchInput = null, loadState = 'idle', modelChips = [], terrainChips = [], terrainSync = null;

  // ---- DOM: panel host above the toolbar
  const host = el('div', 'e3d-panel-host');
  host.hidden = true;
  const panel = el('div', 'e3d-panel e3d-glass', null, { role: 'region' });
  const head = el('div', 'e3d-panel-head');
  const title = el('h2', 'e3d-panel-title', '');
  const closeBtn = button('e3d-icon-button', '×', '패널 닫기');
  head.append(title, closeBtn);
  const fit = el('div', 'e3d-fit'), body = el('div', 'e3d-body');
  fit.append(body);
  // line draft row of the terrain panel: it sits outside `fit`, so it stays visible while the panel is folded to its title
  const draft = el('div', 'e3d-draft');
  draft.hidden = true;
  const draftCount = el('span', 'e3d-draft-count', '', { 'aria-live': 'polite' });
  const draftFinish = button('e3d-pill-btn', '완료 (Enter)', '선 그리기 완료');
  const draftCancel = button('e3d-pill-btn', '그리기 취소', '선 그리기 취소');
  draftFinish.addEventListener('click', () => { api.finishDraft(); updateHint(); });
  draftCancel.addEventListener('click', () => { api.cancelDraft(); updateHint(); });
  draft.append(draftCount, draftFinish, draftCancel);
  panel.append(head, draft, fit);
  host.append(panel);
  // Working on the scene folds the panel to its title line, so it does not cover where you are editing;
  // pointing at it (or its title, or Tab into it) opens it again.
  const unfold = () => panel.classList.remove('e3d-compact');
  panel.addEventListener('pointerenter', unfold);
  panel.addEventListener('focusin', unfold);
  head.addEventListener('click', (event) => { if (event.target !== closeBtn) unfold(); });

  const bar = el('div', 'e3d-bar e3d-glass', null, { role: 'toolbar', 'aria-label': '3D 편집 도구' });
  const pill = el('span', 'e3d-bar-pill', null, { 'aria-hidden': 'true' });
  bar.append(pill);
  const buttons = {};
  for (const [id, name] of BUTTONS) {
   const b = buttons[id] = button('e3d-bar-btn', null, name, { 'aria-pressed': 'false', title: name });
   b.append(toSvg(barIcon(id === 'road' ? 'road' : id)));
   b.addEventListener('click', () => (isOpen && current === id ? closePanel() : choose(id)));
   bar.append(b);
  }
  api.dock.append(host, bar);
  // the large 2D map is sized from the dock height (see classroom.css)
  const measure = () => e3d.root.style.setProperty('--e3d-dock-h', api.dock.offsetHeight + 'px');
  if (window.ResizeObserver) new ResizeObserver(measure).observe(api.dock); else window.addEventListener('resize', measure);
  measure();
  closeBtn.addEventListener('click', () => closePanel());

  const placePill = (still) => {
   const b = buttons[current];
   if (!b || !b.offsetWidth) return;
   if (still) pill.classList.add('e3d-still');
   pill.style.transform = `translateX(${b.offsetLeft}px)`;
   if (still) { void pill.offsetWidth; pill.classList.remove('e3d-still'); }
  };
  const markButtons = () => { for (const [id] of BUTTONS) buttons[id].setAttribute('aria-pressed', String(id === current)); };

  // ---- panel contents
  const toolItems = (id) => { const have = tools(); return CATEGORY_TOOLS[id].filter((v) => have.has(v)).map((v) => ({ value: v, text: TOOL_NAMES[v] || have.get(v).label })); };
  // the carousel that picks the tool; also puts the editor into tool mode on the 2D map
  // `threeD`: the tools of this panel are placed on the 3D scene (no 2D map); otherwise the 2D map opens
  function toolCarousel(id, label, noun, threeD) {
   const items = toolItems(id);
   if (!items.length) return null;
   const at = items.findIndex((it) => it.value === api.tool());
   const apply = (item) => { api.setTool(item.value); api.setMode('tool'); api.big2D(!threeD); };
   const c = carousel({ label, noun, items, index: Math.max(0, at), icon: kindIcon(items), onChange: apply });
   c.tool = true;
   c.threeD = Boolean(threeD);
   if (id === 'things' && api.tool().startsWith('asset:')) { api.setMode('tool'); api.big2D(false); showModel(c); } // keep the chosen registered model
   else apply(items[c.index()]);
   return c;
  }
  // the kind carousel says the tool is a registered model
  function showModel(c) {
   const mid = api.tool().slice(6);
   c.custom('모델: ' + (api.modelName(mid) || mid), { value: 'model' }, c.items.length);
  }
  function syncKind(c) {
   if (api.tool().startsWith('asset:')) { if (panelId === 'things') showModel(c); } else c.setValue(api.tool());
  }
  const selectCarousel = (select, label, noun, icon) => {
   if (!select) return null;
   const items = [...select.options].map((o) => ({ value: o.value, text: o.textContent }));
   if (!items.length) return null;
   const c = carousel({ label, noun, items, index: Math.max(0, select.selectedIndex), icon, onChange: (item) => { select.value = item.value; fire(select, ['change']); } });
   return c;
  };
  const numberCarousel = (input, label, noun, items, icon) => {
   if (!input) return null;
   const near = items.reduce((best, it, i) => (Math.abs(it.value - Number(input.value)) < Math.abs(items[best].value - Number(input.value)) ? i : best), 0);
   const c = carousel({ label, noun, items, index: near, icon, onChange: (item) => { input.value = String(item.value); fire(input, ['input', 'change']); } });
   // follow the input when something else turns it (the [ ] keys, the 2D panel)
   c.sync = () => { const v = Number(input.value); c.set(items.reduce((best, it, i) => (Math.abs(it.value - v) < Math.abs(items[best].value - v) ? i : best), 0)); };
   return c;
  };
  const note = (text) => el('p', 'e3d-note', text);

  // ---- registered models: search box + a grid of up to 12 chips (all names come from data: textContent only)
  function modelSection() {
   const wrap = el('div', 'e3d-models');
   const input = el('input', 'e3d-search', null, { type: 'text', 'aria-label': '모델 이름 검색', placeholder: '모델 이름으로 찾기', autocomplete: 'off', spellcheck: 'false' });
   const chips = el('div', 'e3d-chips'), status = el('p', 'e3d-models-status');
   // short list (one row) by default; "more" shows up to MODEL_MAX. A new query or a reopened panel starts short again.
   const MODEL_SHORT = 5, MODEL_MAX = 12;
   let expanded = false;
   const more = button('e3d-more-results', null, null);
   more.hidden = true;
   more.addEventListener('click', () => { expanded = true; refresh(); modelChips[MODEL_SHORT]?.node.focus(); });
   wrap.append(el('span', 'e3d-col-label', '등록된 모델'), input, status, chips, more);
   searchInput = input;
   modelChips = [];
   const mark = () => { const tool = api.tool(); for (const { node, id } of modelChips) node.setAttribute('aria-pressed', String('asset:' + id === tool)); };
   const refresh = () => {
    const all = loadState === 'done' ? api.models(input.value, MODEL_MAX) : [];
    const found = expanded ? all : all.slice(0, MODEL_SHORT);
    modelChips = [];
    chips.replaceChildren();
    chips.classList.toggle('e3d-chips-short', !expanded);
    const rest = all.length - found.length;
    more.hidden = rest <= 0;
    more.textContent = `결과 더 보기 (${rest}개 더)`;
    more.setAttribute('aria-label', `결과 더 보기, ${rest}개 더`);
    status.textContent = loadState === 'loading' ? '모델 목록을 불러오는 중…' : loadState === 'done' && !found.length ? '찾는 모델이 없어요.' : '';
    for (const m of found) {
     const chip = button('e3d-chip', null, m.name, { 'aria-pressed': 'false' });
     chip.append(el('span', 'e3d-chip-name', m.name));
     if (m.group) chip.append(el('span', 'e3d-chip-group', m.group));
     chip.addEventListener('click', () => { if (api.useModel(m.id)) { api.setMode('tool'); mark(); } });
     chips.append(chip);
     modelChips.push({ node: chip, id: m.id });
    }
    mark();
   };
   const load = () => {
    if (loadState !== 'idle') return;
    loadState = 'loading';
    refresh();
    const done = () => { loadState = 'done'; refresh(); };
    try { Promise.resolve(api.loadModels()).then(done, done); } catch (e) { done(); }
   };
   let timer = 0;
   input.addEventListener('input', () => { expanded = false; clearTimeout(timer); timer = setTimeout(refresh, 200); });
   input.addEventListener('focus', load, { once: true });
   // the core ignores keys while typing, so Escape is handled here: clear first, then leave the box
   input.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    if (input.value) { input.value = ''; expanded = false; clearTimeout(timer); refresh(); } else input.blur();
   });
   refresh();
   load();
   return { el: wrap, refresh };
  }

  // ---- terrain tools: groups from the tool select's optgroups (+ one extra group), carousels and a search over all of them
  function terrainGroups() {
   const all = api.tools(), have = new Map(all.map((t) => [t.value, t])), groups = [], byName = new Map();
   for (const t of all) {
    if (!t.group || TERRAIN_SKIP.includes(t.group)) continue;
    let g = byName.get(t.group);
    if (!g) { g = { name: t.group, kind: terrainKind(t.group), items: [] }; byName.set(t.group, g); groups.push(g); }
    g.items.push({ value: t.value, text: t.label, group: t.group, kind: g.kind });
   }
   const extra = TERRAIN_EXTRA.filter(([v]) => have.has(v)).map(([v, name]) => ({ value: v, text: have.get(v).label || name, group: TERRAIN_EXTRA_GROUP, kind: 'edit' }));
   if (extra.length) groups.push({ name: TERRAIN_EXTRA_GROUP, kind: 'edit', items: extra });
   return groups;
  }
  const TERRAIN_SHORT = 5, TERRAIN_MAX = 12;
  function terrainSearch(groups, pick) {
   const wrap = el('div', 'e3d-models');
   const input = el('input', 'e3d-search', null, { type: 'text', 'aria-label': '지형 이름 검색', placeholder: '지형 이름으로 찾기', autocomplete: 'off', spellcheck: 'false' });
   const chips = el('div', 'e3d-chips'), status = el('p', 'e3d-models-status');
   const more = button('e3d-more-results', null, null);
   more.hidden = true;
   wrap.append(el('span', 'e3d-col-label', '지형 찾기'), input, status, chips, more);
   const everything = groups.flatMap((g) => g.items);
   let expanded = false, timer = 0;
   terrainChips = [];
   const mark = () => { const tool = api.tool(); for (const { node, value } of terrainChips) node.setAttribute('aria-pressed', String(value === tool)); };
   const refresh = () => {
    const needle = input.value.trim().toLocaleLowerCase();
    const all = needle ? everything.filter((it) => (it.text + ' ' + it.group).toLocaleLowerCase().includes(needle)) : [];
    const found = expanded ? all.slice(0, TERRAIN_MAX) : all.slice(0, TERRAIN_SHORT);
    terrainChips = [];
    chips.replaceChildren();
    chips.classList.toggle('e3d-chips-short', !expanded);
    const rest = Math.min(all.length, TERRAIN_MAX) - found.length;
    more.hidden = rest <= 0;
    more.textContent = `결과 더 보기 (${rest}개 더)`;
    more.setAttribute('aria-label', `결과 더 보기, ${rest}개 더`);
    status.textContent = needle && !found.length ? '찾는 지형이 없어요.' : '';
    for (const it of found) {
     const chip = button('e3d-chip', null, it.text, { 'aria-pressed': 'false' });
     chip.append(el('span', 'e3d-chip-name', it.text), el('span', 'e3d-chip-group', it.group));
     chip.addEventListener('click', () => { pick(it); mark(); });
     chips.append(chip);
     terrainChips.push({ node: chip, value: it.value });
    }
    mark();
   };
   more.addEventListener('click', () => { expanded = true; refresh(); terrainChips[TERRAIN_SHORT]?.node.focus(); });
   input.addEventListener('input', () => { expanded = false; clearTimeout(timer); timer = setTimeout(refresh, 200); });
   // the core ignores keys while typing, so Escape is handled here: clear first, then leave the box
   input.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    event.stopPropagation();
    if (input.value) { input.value = ''; expanded = false; clearTimeout(timer); refresh(); } else input.blur();
   });
   searchInput = input;
   refresh();
   return { el: wrap };
  }
  // the second carousel's tools are used on the 3D scene (a line tool starts a draft there)
  const applyTerrain = (item) => { api.setTool(item.value); api.setMode('tool'); api.big2D(false); };
  function terrainPanel() {
   const groups = terrainGroups();
   if (!groups.length) return { cols: [], foot: TERRAIN_NOTE };
   const tool = api.tool();
   let gi = groups.findIndex((g) => g.items.some((it) => it.value === tool));
   const known = gi >= 0;
   if (!known) gi = 0;
   const ii = known ? groups[gi].items.findIndex((it) => it.value === tool) : 0;
   const groupItems = groups.map((g) => ({ value: g.name, text: g.name, kind: g.kind }));
   const itemC = carousel({ label: '요소', noun: '요소', items: groups[gi].items, index: ii, icon: terrainIcon(), onChange: applyTerrain });
   const groupC = carousel({
    label: '분류', noun: '분류', items: groupItems, index: gi, icon: terrainIcon(),
    onChange: (_, i) => { itemC.setItems(groups[i].items, 0); applyTerrain(groups[i].items[0]); },
   });
   const brushC = selectCarousel($('brush'), '크기 (면적 지형)', '크기', brushIcon());
   // follow the tool select (the search, the 2D panel, a 2D-map shortcut)
   terrainSync = () => {
    const now = api.tool(), at = groups.findIndex((g) => g.items.some((it) => it.value === now));
    if (at < 0) return;
    if (groupC.index() !== at) { groupC.set(at); itemC.setItems(groups[at].items, 0); }
    itemC.setValue(now);
   };
   const pick = (it) => { applyTerrain(it); terrainSync(); };
   const search = terrainSearch(groups, pick);
   if (known) applyTerrain(groups[gi].items[ii]); else applyTerrain(groups[0].items[0]);
   return { cols: [groupC, itemC, brushC], models: search, foot: TERRAIN_NOTE, hint: true };
  }
  // base / process: the page editor's own step panel, moved into a scrollable glass body while this panel shows
  function borrowedPanel(id, foot) {
   const wrap = el('div', 'e3d-borrow');
   const node = api.menuPanel(id);
   if (node) api.borrow(node, wrap); else wrap.append(note('이 화면은 지금 쓸 수 없어요.'));
   // Escape in a text box only leaves the box (the layer's own Escape handling ignores typing keys)
   wrap.addEventListener('keydown', (event) => { if (event.key === 'Escape' && /^(INPUT|TEXTAREA)$/.test(event.target?.tagName || '')) event.target.blur(); });
   return { cols: [], body: wrap, foot };
  }

  const BUILD = {
   view() {
    const col = el('div', 'e3d-col e3d-col-wide');
    const list = el('dl', 'e3d-keys');
    for (const [k, v] of [['이동', 'W A S D·방향키, 빈 땅 끌기, 화면 가장자리'], ['회전', '오른쪽 드래그·Q E'], ['기울이기', 'R F'], ['확대', '휠·+ −'], ['처음 시점', 'Home'], ['고르기', '놓은 물건이나 수업 장소를 누르기'], ['옮기기', '고른 것을 끌기'], ['돌리기·지우기', '[ ] · Delete (Esc로 고르기 해제)']]) list.append(el('dt', null, k), el('dd', null, v));
    const reset = button('e3d-pill-btn', '처음 시점으로', '처음 시점으로 돌아가기');
    reset.addEventListener('click', () => api.resetCamera());
    col.append(el('span', 'e3d-col-label', '카메라'), list, reset);
    return { cols: [col] };
   },
   road() {
    if (editor.lesson?.map?.roadMode !== 'manual') {
     // (no road tool can be used yet: a click on the scene must not use the tool chosen before)
     api.setMode('view');
     const col = el('div', 'e3d-col e3d-col-wide');
     col.append(note('이 수업의 길은 자동으로 만들어졌어요. 길을 직접 그리려면 먼저 어떻게 시작할지 골라 주세요.'));
     const row = el('div', 'e3d-btn-row');
     for (const [text, id] of [['지금 길을 가져와 직접 고치기', 'road-manual'], ['길 없이 처음부터 그리기', 'road-empty']]) {
      const b = button('e3d-pill-btn', text, text);
      b.addEventListener('click', () => { try { $(id)?.click(); } catch (e) { /* reported by the editor */ } render('road', true); });
      row.append(b);
     }
     col.append(row);
     return { cols: [col] };
    }
    const cols = [
     toolCarousel('road', '그리기 도구', '그리기 도구', true),
     selectCarousel($('road-kind'), '길 종류', '길 종류', widthIcon()),
     numberCarousel($('road-width'), '길 폭', '길 폭', [2, 2.4, 3, 3.4, 4, 4.5, 5, 6, 6.4, 7, 8, 10, 12].map((m) => ({ value: m, text: m + 'm' })), widthIcon()),
     numberCarousel($('road-elevation'), '길 높이', '길 높이', ELEVATIONS.map((m) => ({ value: m, text: m ? `+${m}m` : '지상' })), liftIcon()),
    ];
    return { cols, foot: ROAD_NOTE, hint: true };
   },
   things() {
    return {
     cols: [
      toolCarousel('things', '종류', '종류', true),
      numberCarousel($('rotation'), '돌리기', '돌리는 각도', ROTATIONS.map((d) => ({ value: d, text: `${d}°` })), rotateIcon()),
      numberCarousel($('scale'), '크기', '크기', SCALES.map((s) => ({ value: s, text: `${s}배` })), scaleIcon()),
     ],
     extra: $('road-align') ? [switchRow('길 옆에 맞추기', () => api.check('road-align'), (on) => api.setCheck('road-align', on))] : [],
     models: modelSection(),
     foot: PLACE_NOTE,
     hint: true,
    };
   },
   land() {
    return { cols: [toolCarousel('land', '붓 종류', '붓 종류', true), selectCarousel($('brush'), '붓 크기', '붓 크기', brushIcon())], foot: BRUSH_NOTE, hint: true };
   },
   terrain: () => terrainPanel(),
   base() { api.setMode('view'); api.big2D(false); return borrowedPanel('base', BASE_NOTE); },
   process() { api.setMode('view'); api.big2D(false); return borrowedPanel('process', PROCESS_NOTE); },
   place() {
    return { cols: [toolCarousel('place', '장소', '장소', true)], foot: PLACE_NOTE, hint: true };
   },
   settings() {
    const col = el('div', 'e3d-col e3d-col-wide');
    const rows = [
     switchRow('화면 가장자리로 이동', () => api.edgeScroll(), (on) => api.setEdgeScroll(on)),
     switchRow('격자 보기', () => api.check('grid'), (on) => api.setCheck('grid', on)),
     switchRow('높이 숫자', () => api.check('numbers'), (on) => api.setCheck('numbers', on)),
     // (on: trees, signs and models jump to the middle of a map cell; off: they stay where you click)
     switchRow('물건을 격자 칸 가운데에 맞추기', () => api.check('snap'), (on) => api.setCheck('snap', on)),
     ...($('layer-sea') ? [switchRow('수중 보기', () => api.check('layer-sea'), (on) => api.setCheck('layer-sea', on))] : []),
     ...($('layer-cave') ? [switchRow('지하 보기', () => api.check('layer-cave'), (on) => api.setCheck('layer-cave', on))] : []),
     switchRow('걸어 보기', () => api.walking(), (on) => api.walk(on)),
    ];
    col.append(el('span', 'e3d-col-label', '화면과 이동'), ...rows.map((r) => r.el));
    return { cols: [col], switches: rows };
   },
   more() {
    const col = el('div', 'e3d-col e3d-col-wide');
    const row = el('div', 'e3d-btn-row');
    const mk = (text, fn) => { const b = button('e3d-pill-btn', text, text); b.addEventListener('click', () => { fn(); refreshMore(); }); row.append(b); return b; };
    const big = mk('2D 크게 보기', () => api.big2D(!api.isBig()));
    big.dataset.role = 'big';
    const undo = mk('되돌리기', () => api.undo()); undo.dataset.role = 'undo';
    const redo = mk('다시', () => api.redo()); redo.dataset.role = 'redo';
    mk('처음 시점', () => api.resetCamera());
    mk('단축키 도움말 (?)', () => showHelp(false));
    mk('처음 안내 다시 보기', () => showGuide());
    mk('나가기', () => api.exit());
    const keys = el('dl', 'e3d-keys e3d-keys-compact');
    for (const [k, v] of [['이동', 'W A S D·방향키'], ['회전', 'Q E·오른쪽 드래그'], ['기울이기', 'R F'], ['확대', '휠·+ −'], ['처음 시점', 'Home'], ['되돌리기', 'Ctrl+Z'], ['다시', 'Ctrl+Shift+Z'], ['취소·닫기', 'Esc']]) keys.append(el('dt', null, k), el('dd', null, v));
    col.append(row, keys);
    return { cols: [col] };
   },
  };
  function refreshMore() {
   const set = (role, fn) => { const b = body.querySelector(`[data-role="${role}"]`); if (b) fn(b); };
   set('big', (b) => b.setAttribute('aria-pressed', String(api.isBig())));
   set('undo', (b) => { b.disabled = !api.canUndo(); });
   set('redo', (b) => { b.disabled = !api.canRedo(); });
  }

  function build(id) {
   const out = BUILD[id]();
   const frag = el('div', 'e3d-content');
   const cols = el('div', 'e3d-cols');
   carousels = out.cols.filter(Boolean);
   const real = out.cols.filter(Boolean).map((c) => c.el || c);
   if (out.body) frag.append(out.body);
   else {
    if (!real.length) cols.append(el('div', 'e3d-col e3d-col-wide', '쓸 수 있는 도구가 없어요.'));
    real.forEach((node, i) => { node.style.setProperty('--i', String(i)); cols.append(node); });
    frag.append(cols);
   }
   if (out.models) frag.append(out.models.el);
   if (out.extra?.length) { const ex = el('div', 'e3d-extra'); for (const s of out.extra) ex.append(s.el); frag.append(ex); }
   if (out.foot) frag.append(el('p', 'e3d-foot', out.foot));
   if (out.hint) frag.append(el('p', 'e3d-hint'));
   switches = [...(out.switches || []), ...(out.extra || [])];
   return frag;
  }

  // paint the panel; with `animate` the height follows the new content and the columns fade in one by one
  function render(id, animate) {
   api.returnBorrowed(); // a borrowed form never stays in a panel it does not belong to
   terrainSync = null;
   draft.hidden = true;
   panelId = id;
   title.textContent = TITLES[id];
   panel.setAttribute('aria-label', TITLES[id]);
   clearTimeout(fitTimer);
   if (id !== 'things' && id !== 'terrain') searchInput = null;
   if (id !== 'things') modelChips = [];
   if (id !== 'terrain') terrainChips = [];
   const from = fit.offsetHeight;
   if (animate) fit.style.height = from + 'px';
   body.replaceChildren(build(id));
   if (id === 'more') refreshMore();
   if (animate) {
    body.classList.remove('e3d-stagger'); void body.offsetWidth; body.classList.add('e3d-stagger');
    const to = body.offsetHeight;
    void fit.offsetHeight;
    fit.style.height = to + 'px';
    fitTimer = setTimeout(() => { fit.style.height = ''; }, 280);
   } else { fit.style.height = ''; body.classList.remove('e3d-stagger'); }
  }

  function openPanel(id) {
   clearTimeout(hideTimer);
   const was = isOpen;
   isOpen = true;
   host.hidden = false;
   panel.classList.remove('e3d-out', 'e3d-compact');
   if (!was) { panel.classList.remove('e3d-in'); void panel.offsetWidth; panel.classList.add('e3d-in'); }
   render(id, was);
   clearInterval(hintTimer);
   hintTimer = setInterval(updateHint, 300);
   updateHint();
  }
  // the ghost-preview note under the footnote; only while a 3D-capable tool is in use
  function updateHint() {
   const n = panelId === 'terrain' ? api.draftPoints() : 0;
   draft.hidden = n <= 0;
   if (n > 0 && draftCount.textContent !== `점 ${n}개`) draftCount.textContent = `점 ${n}개`;
   const node = body.querySelector('.e3d-hint');
   if (!node) return;
   let text = '';
   try { if (api.mode() === 'tool' && api.usableIn3D()) text = api.previewNote() || ''; } catch (e) { text = ''; }
   if (node.textContent !== text) node.textContent = text;
  }
  function closePanel(immediate) {
   if (!isOpen) return;
   isOpen = false;
   api.returnBorrowed();
   clearInterval(hintTimer);
   hintTimer = 0;
   clearTimeout(hideTimer);
   if (immediate) { host.hidden = true; panel.classList.remove('e3d-in', 'e3d-out'); return; }
   panel.classList.remove('e3d-in');
   panel.classList.add('e3d-out');
   hideTimer = setTimeout(() => { if (!isOpen) { host.hidden = true; panel.classList.remove('e3d-out'); } }, 170);
  }

  function choose(id) {
   current = id;
   markButtons();
   placePill();
   if (id === 'view') { api.setMode('view'); api.big2D(false); }
   openPanel(id);
  }

  // ---- shortcut help card and first-time guide (glass cards on the layer; neither blocks the scene)
  const HELP_GROUPS = [
   ['카메라', [['이동', 'W A S D·방향키'], ['회전', 'Q E'], ['기울이기', 'R F'], ['확대', '휠·+ −'], ['처음 시점', 'Home'], ['화면 가장자리로 이동', '마우스를 가장자리에 대면 움직여요'], ['끌어서 이동', '가운데 드래그·Space+드래그'], ['끌어서 회전', '오른쪽 드래그']]],
   ['편집', [['도구 사용', '왼쪽 클릭·드래그'], ['돌리기', '[ ]'], ['단계 취소', '오른쪽 짧게 클릭·Esc'], ['되돌리기', 'Ctrl+Z'], ['다시', 'Ctrl+Shift+Z']]],
   ['고르기 (보기 도구)', [['고르기', '누르기'], ['옮기기', '끌기'], ['돌리기', '[ ]'], ['지우기', 'Delete'], ['해제', 'Esc']]],
   ['도움말', [['이 도움말', '?']]],
  ];
  const card = (cls, id, title, closeLabel) => {
   const node = el('div', `${cls} e3d-glass`, null, { role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': id, tabindex: '-1' });
   const h = el('div', 'e3d-card-head');
   const t = el('h2', 'e3d-card-title', title, { id });
   const x = button('e3d-icon-button', '×', closeLabel);
   h.append(t, x);
   node.append(h);
   node.hidden = true;
   return { node, close: x };
  };
  const popIn = (node) => { node.hidden = false; node.classList.remove('e3d-in'); void node.offsetWidth; node.classList.add('e3d-in'); };
  const canvasFocus = () => e3d.stage.querySelector('canvas')?.focus?.();

  const help = card('e3d-help', 'e3d-help-title', '단축키 도움말', '단축키 도움말 닫기');
  const helpBody = el('div', 'e3d-help-groups');
  for (const [name, rows] of HELP_GROUPS) {
   const g = el('section', 'e3d-help-group');
   const list = el('dl', 'e3d-keys');
   for (const [k, v] of rows) list.append(el('dt', null, k), el('dd', null, v));
   g.append(el('h3', 'e3d-col-label', name), list);
   helpBody.append(g);
  }
  help.node.append(helpBody);
  let helpReturn = null;
  const helpOpen = () => !help.node.hidden;
  function showHelp(byKey) {
   if (helpOpen()) return;
   helpReturn = document.activeElement;
   popIn(help.node);
   if (byKey) help.node.focus();
  }
  function hideHelp() {
   if (!helpOpen()) return;
   const active = document.activeElement, had = help.node.contains(active) || active === document.body;
   help.node.hidden = true;
   help.node.classList.remove('e3d-in');
   const back = helpReturn;
   helpReturn = null;
   if (!had) return;
   if (back && back.isConnected && !back.closest('[hidden]') && back.focus) back.focus(); else canvasFocus();
  }
  help.close.addEventListener('click', hideHelp);

  const GUIDE_STEPS = [
   ['둘러보기', '끌거나 W A S D로 움직이고, 휠로 확대해요.', '<path d="M4 24s8-13 20-13 20 13 20 13-8 13-20 13S4 24 4 24z"/><circle cx="24" cy="24" r="6"/>'],
   ['도구 고르기', '아래 막대에서 길·건물·땅·장소를 골라요.', '<rect x="6" y="30" width="36" height="12" rx="6"/><circle cx="16" cy="36" r="2"/><circle cx="24" cy="36" r="2"/><circle cx="32" cy="36" r="2"/><path d="M24 6v14M18 14l6 6 6-6"/>'],
   ['바로 편집', '장면을 누르면 편집돼요. 초록은 놓을 수 있는 곳, 빨강은 안 되는 곳이에요.', '<path d="M12 8l22 14-10 2-5 10z"/><circle cx="38" cy="38" r="5"/>'],
   ['고치기', '보기 도구로 눌러 고르고 끌어서 옮겨요. 실수는 Ctrl+Z로 되돌려요.', '<path d="M14 16H30a9 9 0 010 18H16"/><path d="M20 10l-6 6 6 6"/>'],
  ];
  const guide = card('e3d-guide', 'e3d-guide-title', '3D 지도 편집 시작하기', '안내 닫기');
  const steps = el('ol', 'e3d-guide-steps');
  for (const [name, text, icon] of GUIDE_STEPS) {
   const li = el('li', 'e3d-guide-step');
   const ico = el('span', 'e3d-guide-ico');
   ico.append(toSvg(svg(icon)));
   const copy = el('span', 'e3d-guide-copy');
   copy.append(el('strong', null, name), el('span', null, text));
   li.append(ico, copy);
   steps.append(li);
  }
  const guideActions = el('div', 'e3d-btn-row e3d-guide-actions');
  const startBtn = button('e3d-pill-btn', '시작하기', '안내 닫고 시작하기');
  const keysBtn = button('e3d-pill-btn', '단축키 보기', '단축키 도움말 보기');
  guideActions.append(startBtn, keysBtn);
  guide.node.append(steps, guideActions);
  let guideAt = 0;
  const guideOpen = () => !guide.node.hidden;
  function showGuide() {
   guideAt = performance.now();
   popIn(guide.node);
  }
  function hideGuide() {
   if (!guideOpen()) return;
   const had = guide.node.contains(document.activeElement);
   guide.node.hidden = true;
   guide.node.classList.remove('e3d-in');
   if (had) canvasFocus();
  }
  guide.close.addEventListener('click', hideGuide);
  startBtn.addEventListener('click', hideGuide);
  keysBtn.addEventListener('click', () => { hideGuide(); showHelp(false); });
  e3d.root.append(guide.node, help.node);
  // Any press outside the guide closes it; the press is only observed (capture phase), so it still reaches the scene.
  e3d.root.addEventListener('pointerdown', (event) => { if (guideOpen() && event.timeStamp >= guideAt && !guide.node.contains(event.target)) hideGuide(); }, true);
  // `?` toggles the help while the layer is open; the first key that is not Tab closes the guide.
  window.addEventListener('keydown', (event) => {
   if (e3d.root.hidden) return;
   if (guideOpen() && event.timeStamp >= guideAt && event.key !== 'Tab') hideGuide();
   if (event.key !== '?' || event.ctrlKey || event.metaKey || event.altKey) return;
   const t = event.target, tag = t?.tagName;
   if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable) return;
   event.preventDefault();
   if (helpOpen()) hideHelp(); else showHelp(true);
  });

  // ---- keep in sync with the editor
  const syncTool = () => {
   if (!isOpen) return;
   for (const c of carousels) if (c.tool) syncKind(c);
   const tool = api.tool();
   if (panelId === 'terrain') { terrainSync?.(); for (const m of terrainChips) m.node.setAttribute('aria-pressed', String(m.value === tool)); }
   // the process step: a tool the 3D scene can use works there, anything else leaves the scene for looking
   if (panelId === 'process') api.setMode(api.usableIn3D(tool) ? 'tool' : 'view');
   for (const m of modelChips) m.node.setAttribute('aria-pressed', String('asset:' + m.id === tool));
  };
  $('tool').addEventListener('change', syncTool);
  // the [ ] keys and the 2D panel turn the object through the rotation input
  const syncNumbers = () => { if (isOpen) for (const c of carousels) c.sync?.(); };
  const rotation = $('rotation');
  if (rotation) for (const type of ['input', 'change']) rotation.addEventListener(type, syncNumbers);
  $('road-kind')?.addEventListener('change', syncNumbers); // (a kind of road sets its width)
  api.on((type) => {
   if (type === 'escape' && helpOpen()) { hideHelp(); return true; }
   if (type === 'escape' && guideOpen()) { hideGuide(); return true; }
   if (type === 'close') { hideHelp(); hideGuide(); api.returnBorrowed(); }
   if (type === 'escape' && isOpen && searchInput?.isConnected && document.activeElement === searchInput && searchInput.value) {
    searchInput.value = '';
    fire(searchInput, ['input']);
    return true;
   }
   if (type === 'escape' && isOpen) { closePanel(); return true; }
   if (type === 'close') { closePanel(true); return false; }
   if (type === 'stage-click' && isOpen && api.mode() === 'tool') panel.classList.add('e3d-compact');
   if (type === 'settings' || type === 'big2d') { switches.forEach((s) => s.sync()); if (isOpen && panelId === 'more') refreshMore(); }
   return false;
  });
  window.addEventListener('resize', () => placePill(true));

  ui.refresh = () => {
   closePanel(true);
   current = 'view';
   api.setMode('view');
   markButtons();
   placePill(true);
   // the layer was hidden until now, so measure again a moment later too
   setTimeout(() => placePill(true), 60);
  };
  ui.refresh();
  showGuide(); // once per page load: mount() runs only the first time the layer opens
 }

 window.EduEditor3DUI = { mount };
})();
