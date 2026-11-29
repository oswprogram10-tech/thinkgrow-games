// Teacher map editor menu: rearranges the DOM that map-editor.js (and entry-editor.js) build into a fixed head
// (undo, redo, lesson state, four step tabs) and the content of the chosen step. No map data and no editing logic
// lives here: every control keeps its data-map name and its listeners; only its place changes. Tools are chosen
// through the hidden <select data-map="tool"> (its value is set and a "change" event is sent), and the select's
// "change" is listened to, so a tile always shows the tool that is really chosen.
// Texts that come from lessons or models (asset names, landmark names) are only ever put in with textContent.
(() => {
 'use strict';
 const ROAD_GROUP = '도로 편집 도구 (수동 모드)', ASSET_GROUP = '등록된 에셋 및 모델';
 const LINE_GROUPS = ['선형 지형 그리기', '지형 스탬프 (선)'];

 // Tools of step 2, by category: [value, name, icon, hint]. A tool the select does not have is left out.
 const CATEGORIES = [
  { id: 'terrain', label: '땅 다듬기', tools: [
   ['raise', '높이 올리기', '⬆', '지도에서 끌면 땅이 높아져요'],
   ['lower', '높이 낮추기', '⬇', '지도에서 끌면 땅이 낮아져요'],
   ['smooth', '고르게 다듬기', '≈', '지도에서 끌면 울퉁불퉁한 땅이 고르게 돼요'],
   ['land', '땅 늘리기', '＋', '지도에서 끌면 물이었던 곳이 땅이 돼요'],
   ['water', '땅 깎아 물 만들기', '−', '지도에서 끌면 땅이 깎여 물이 돼요']] },
  { id: 'water', label: '물', tools: [
   ['tool:river-draw', '하천 그리기', '〰', "점을 차례로 찍고 '완료'를 누르세요"],
   ['tool:lake-small', '작은 호수', '◯'], ['tool:waterfall', '폭포', '⇊'], ['tool:spring', '샘', '◉'],
   ['river-move', '하천 점 옮기기', '↔', '옮길 하천 점을 끌어 놓으세요'],
   ['river-delete', '하천 점 지우기', '✕', '지울 하천 점을 누르세요']] },
  { id: 'road', label: '길', tools: [
   ['road-sketch', '자유 곡선 길', '✎', '지도에서 끌어 곡선 길을 그려요. 다른 길 위에서 시작하거나 끝내면 이어져요'],
   ['road-straight', '곧은 길', '／', '시작점과 끝점을 차례로 누르세요'],
   ['road-curve', '굽은 길', '⌒', '시작점, 휘는 곳, 끝점을 차례로 누르세요'],
   ['road-node', '길 점 추가·옮기기', '●', '지도를 누르면 길 점이 생기고, 점을 끌면 옮겨져요'],
   ['road-segment', '두 점 잇기', '─', '이어 줄 길 점 두 개를 차례로 누르세요'],
   ['road-style', '길 모양 바꾸기', '▤', '바꿀 길 구간을 누르면 고른 길 종류와 폭이 돼요'],
   ['road-delete', '길 지우기', '✕', '지울 길 점이나 길 구간을 누르세요'],
   ['closure', '길 막기·풀기', '⛔', '막을 길을 누르세요. 다시 누르면 풀려요']] },
  { id: 'nature', label: '자연', tools: [
   ['tree', '나무', '🌳', '지도를 누르면 그 자리에 나무가 놓여요'],
   ['tool:oreum', '오름(작은 언덕)', '▲'], ['tool:sand-beach', '모래 해변', '◠'], ['tool:cape', '곶', '◢']] },
  { id: 'models', label: '건물·모델', tools: [] },
  { id: 'erase', label: '지우기', tools: [['erase', '놓은 것 지우기', '⌫', '지울 것 가까이를 누르세요']] },
 ];
 // Basic placing tools shown above the model list.
 const BASIC_MODELS = [['building', '임시 건물', '🏠'], ['sign', '표지판', '⚑']];
 const PLACE_HINT = '지도를 누르면 그 자리에 놓여요. 길 옆에 맞춰 놓여요';
 const FIXED_HINTS = {
  process: ['과정 보기', "과정 종류를 고르고 '진행 단계'를 움직여 보세요"],
  section: ['지층 단면 보기', '지도를 누르면 그 자리의 땅속 단면이 보여요'],
  'seafloor-spot': ['해저 수심 지점', '지도를 누르면 그 자리의 바다 깊이를 정해요'],
  'seafloor-spot-delete': ['해저 수심 지점 지우기', '지울 해저 수심 지점을 누르세요'],
  'road-grid': ['격자 도로망', '네모 구역의 두 모서리를 차례로 누르세요'],
  'road-parallel': ['평행 도로', '기준이 될 길을 따라 차례로 누르세요'],
  'road-circle': ['원형 길·회전교차로', '가운데와 가장자리를 차례로 누르세요'],
  'landmark:park': ['공원 입구', '지도를 누르면 그 자리가 공원 입구가 돼요'],
  'landmark:library': ['도서관 입구', '지도를 누르면 그 자리가 도서관 입구가 돼요'],
  'landmark:museum': ['박물관 입구', '지도를 누르면 그 자리가 박물관 입구가 돼요'],
 };
 const ROAD_EXTRA = ['road-grid', 'road-parallel', 'road-circle'];
 const SEA_SECTION = ['seafloor-spot', 'seafloor-spot-delete', 'section'];
 const BRUSH_TOOLS = ['raise', 'lower', 'smooth', 'land', 'water'];

 function el(tag, className, text, attrs) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  if (attrs) for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
  return node;
 }

 function attach(root, editor) {
  if (!root || !editor || root.querySelector(':scope > .editor-menu')) return null;
  const $ = (id) => editor.$(id), sel = $('tool'), labelOf = (id) => $(id)?.closest('label');
  const tiles = []; // every tile button: { button, value }
  const optionFor = (value) => [...sel.querySelectorAll('option')].find((o) => o.value === value);
  const hasTool = (value) => Boolean(optionFor(value));
  let uid = 0;

  const tileButton = (value, name, icon) => {
   const button = el('button', 'editor-menu-tile', undefined, { type: 'button', 'aria-pressed': 'false' });
   button.append(el('span', 'editor-menu-icon', icon, { 'aria-hidden': 'true' }), el('span', 'editor-menu-name', name));
   button.title = name;
   button.dataset.tool = value;
   button.addEventListener('click', () => choose(value));
   tiles.push({ button, value, road: value.startsWith('road-') });
   return button;
  };
  const choose = (value) => {
   if (sel.value !== value) {
    sel.value = value;
    if (sel.value !== value) return;
    sel.dispatchEvent(new Event('change', { bubbles: true }));
   }
   sync();
  };

  // ---- shell: head (sticky), step tabs, step panels
  const menu = el('div', 'editor-menu');
  const head = el('div', 'editor-menu-head');
  const bar = el('div', 'editor-menu-bar');
  const undo = $('undo'), redo = $('redo'), badge = $('readiness-badge');
  undo.textContent = '↶ 되돌리기'; redo.textContent = '↷ 다시';
  undo.title = '가장 최근 편집을 취소해요'; redo.title = '취소한 편집을 다시 적용해요';
  if (badge) badge.setAttribute('role', 'status');
  bar.append(undo, redo, el('span', 'editor-menu-fill'));
  if (badge) bar.append(badge);
  const tabList = el('div', 'editor-menu-tabs', undefined, { role: 'tablist', 'aria-label': '지도 만들기 단계' });
  const STEPS = [['base', '① 지도 바탕'], ['decor', '② 꾸미기'], ['places', '③ 수업 장소'], ['process', '④ 관찰 과정']];
  const tabs = {}, panels = {};
  const stamp = ++uid;
  for (const [id, label] of STEPS) {
   tabs[id] = el('button', 'editor-menu-tab', label, { type: 'button', role: 'tab', id: 'em-tab-' + id + stamp, 'aria-controls': 'em-panel-' + id + stamp, 'aria-selected': 'false', tabindex: '-1' });
   panels[id] = el('div', 'editor-menu-panel', undefined, { role: 'tabpanel', id: 'em-panel-' + id + stamp, 'aria-labelledby': 'em-tab-' + id + stamp });
   panels[id].hidden = true;
   tabList.append(tabs[id]);
  }
  head.append(bar, tabList);
  const order = STEPS.map((s) => s[0]);
  const select = (id, focus) => {
   for (const key of order) {
    const on = key === id;
    tabs[key].setAttribute('aria-selected', String(on)); tabs[key].tabIndex = on ? 0 : -1; panels[key].hidden = !on;
   }
   if (focus) tabs[id].focus();
  };
  tabList.addEventListener('keydown', (event) => {
   const at = order.indexOf(document.activeElement && order.find((key) => tabs[key] === document.activeElement));
   if (at < 0) return;
   let next = -1;
   if (event.key === 'ArrowRight') next = (at + 1) % order.length;
   else if (event.key === 'ArrowLeft') next = (at + order.length - 1) % order.length;
   else if (event.key === 'Home') next = 0;
   else if (event.key === 'End') next = order.length - 1;
   if (next < 0) return;
   event.preventDefault(); select(order[next], true);
  });
  for (const key of order) tabs[key].addEventListener('click', () => select(key));

  // old-lesson notice and its "copy to the new terrain" button stay visible on every tab
  const legacy = el('div', 'editor-menu-legacy');
  legacy.append($('legacy'), $('upgrade'));

  // ---- step 1: map base
  const base = panels.base;
  base.append(el('p', 'editor-menu-lead', "지도의 바탕을 정해요. 고른 뒤 '맵 설정 적용'을 눌러야 바뀌어요."));
  const baseGrid = el('div', 'editor-menu-grid');
  const setLabel = (id, text) => { const label = labelOf(id), input = $(id); if (!label) return; label.firstChild.nodeValue = text; input.setAttribute('aria-label', text); };
  setLabel('buildMode', '마을 만들기 방식'); setLabel('width', '지도 가로 칸 수'); setLabel('depth', '지도 세로 칸 수');
  setLabel('terrain', '지형 종류'); setLabel('relief', '언덕 모양'); setLabel('elevation', '높낮이 정도'); setLabel('layout', '길 모양'); setLabel('rotation', '돌리기 (도)'); setLabel('scale', '크기 (배)'); setLabel('road-setback', '길에서 떨어진 거리'); setLabel('river-width', '길·선 굵기'); setLabel('seafloor-depth', '바다 깊이');
  for (const id of ['shape', 'terrain', 'relief']) baseGrid.append(labelOf(id));
  const settingsFineprint = root.querySelector('.map-settings + .fineprint');
  const applyRow = el('div', 'editor-menu-actions');
  applyRow.append($('apply'));
  const advanced = el('details', 'editor-menu-details');
  advanced.append(el('summary', undefined, '자세히 설정'));
  const advGrid = el('div', 'editor-menu-grid');
  for (const id of ['buildMode', 'width', 'depth', 'elevation', 'layout']) advGrid.append(labelOf(id));
  const advActions = el('div', 'editor-menu-actions');
  advActions.append($('clear'));
  advanced.append(advGrid);
  if (settingsFineprint) advanced.append(settingsFineprint);
  advanced.append(advActions);
  base.append(baseGrid, applyRow, advanced);

  // ---- step 2: decorate
  const decor = panels.decor;
  const chipRow = el('div', 'editor-menu-chips', undefined, { role: 'group', 'aria-label': '꾸미기 분류' });
  const groupsBox = el('div', 'editor-menu-groups');
  const chips = {}, groups = {};
  for (const cat of CATEGORIES) {
   chips[cat.id] = el('button', 'editor-menu-chip', cat.label, { type: 'button', 'aria-pressed': 'false' });
   groups[cat.id] = el('div', 'editor-menu-group');
   groups[cat.id].hidden = true;
   chipRow.append(chips[cat.id]);
   chips[cat.id].addEventListener('click', () => showCategory(cat.id));
   groupsBox.append(groups[cat.id]);
  }
  const toolNames = new Map(); // value -> [name, hint] for the "current tool" line
  const mainValues = new Set();
  const grid = () => el('div', 'editor-menu-tiles');
  for (const cat of CATEGORIES) {
   const box = groups[cat.id];
   if (cat.id === 'road') {
    const actions = el('div', 'editor-menu-actions');
    const manual = $('road-manual'), auto = $('road-auto');
    manual.textContent = '직접 길 그리기로 바꾸기'; auto.textContent = '자동 길로 되돌리기';
    const shortcut = $('road-sketch-shortcut'); if (shortcut) shortcut.hidden = true;
    actions.append(manual, auto);
    const empty = $('road-empty'); if (empty) actions.append(empty);
    if (shortcut) actions.append(shortcut);
    box.append(actions);
    cat.note = el('p', 'editor-menu-note', "먼저 '직접 길 그리기로 바꾸기'(지금 마을 길을 가져와 고치기)나 '길 없이 처음부터 그리기'를 누르세요. 그러면 길 도구를 쓸 수 있어요.");
    box.append(cat.note);
   }
   if (cat.id === 'models') {
    const basic = grid();
    for (const [value, name, icon] of BASIC_MODELS) if (hasTool(value)) { basic.append(tileButton(value, name, icon)); mainValues.add(value); toolNames.set(value, [name, PLACE_HINT]); }
    box.append(el('p', 'editor-menu-sub', '기본 모양'), basic);
    const filter = root.querySelector('.asset-library-filter');
    cat.assetGrid = grid(); cat.assetGrid.classList.add('editor-menu-assets');
    cat.more = $('asset-more');
    box.append(el('p', 'editor-menu-sub', '등록된 모델'));
    if (filter) box.append(filter);
    box.append(cat.assetGrid);
    if (cat.more) box.append(cat.more);
    continue;
   }
   const g = grid();
   for (const [value, name, icon, hint] of cat.tools) {
    if (!hasTool(value)) continue;
    g.append(tileButton(value, name, icon)); mainValues.add(value);
    toolNames.set(value, [name, hint || hintFromGroup(value)]);
   }
   box.append(g);
  }
  function hintFromGroup(value) {
   const group = optionFor(value)?.parentElement;
   if (group?.tagName === 'OPTGROUP' && LINE_GROUPS.includes(group.label)) return "점을 차례로 찍고 '완료'를 누르세요";
   return '지도를 누르면 생겨요';
  }

  // current tool line and the settings that the tool needs
  const now = el('p', 'editor-menu-now', undefined, { role: 'status' });
  const settings = $('river-width')?.closest('.map-tools');
  if (settings) {
   settings.classList.add('editor-menu-settings');
   labelOf('tool').classList.add('editor-menu-sr');
   sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
  }
  const snapBar = $('snap-bar'); if (snapBar) snapBar.classList.add('editor-menu-snap');

  // more (geography) tools, from the select's own groups
  const more = el('details', 'editor-menu-details editor-menu-more');
  const moreSummary = el('summary', undefined, '지리 수업용 지형 더 보기');
  more.append(moreSummary);
  let moreCount = 0;
  const moreGroup = (title, values) => {
   const entries = values.filter(([value]) => hasTool(value) && !mainValues.has(value));
   if (!entries.length) return;
   const g = grid();
   for (const [value, name, hint] of entries) {
    const icon = value.startsWith('road-') ? '┼' : '◇';
    g.append(tileButton(value, name, icon)); mainValues.add(value); moreCount += 1;
    toolNames.set(value, [name, hint || hintFromGroup(value)]);
   }
   more.append(el('p', 'editor-menu-sub', title), g);
  };
  for (const node of sel.children) {
   if (node.tagName !== 'OPTGROUP' || node.label === ROAD_GROUP || node.label === ASSET_GROUP) continue;
   moreGroup(node.label, [...node.children].map((o) => [o.value, o.textContent]));
  }
  moreGroup('해저·지층 도구', SEA_SECTION.map((v) => [v, FIXED_HINTS[v][0], FIXED_HINTS[v][1]]));
  moreGroup('도로 구획 도구 (직접 길 그리기 필요)', ROAD_EXTRA.map((v) => [v, FIXED_HINTS[v][0], FIXED_HINTS[v][1]]));
  moreSummary.textContent = '지리 수업용 지형 더 보기 (' + moreCount + '종)';
  more.hidden = moreCount === 0;

  // precise placing and walking
  const precise = el('details', 'editor-menu-details');
  precise.append(el('summary', undefined, '더 정밀하게: 좌표로 놓기 · 직접 걸어보기'));
  const coordinate = root.querySelector('.map-coordinate');
  const oldHelp = coordinate?.nextElementSibling?.matches('p.fineprint') ? coordinate.nextElementSibling : null;
  const help = root.querySelector('[data-map="city-editor-help"]'); if (help) help.hidden = true;
  if ($('walk-bar')) precise.append($('walk-bar'));
  if (coordinate) precise.append(coordinate);
  if (oldHelp) precise.append(oldHelp);

  decor.append(chipRow, groupsBox, now);
  if (settings) decor.append(settings);
  if (snapBar) decor.append(snapBar);
  decor.append(more, precise);

  // ---- step 3: places
  const places = panels.places;
  places.append(el('p', 'editor-menu-lead', '학생들이 찾아갈 장소와 출입할 건물을 정해요.'));
  const landmarkGrid = grid();
  const landmarks = [...sel.querySelectorAll('option')].filter((o) => o.value.startsWith('landmark:'));
  for (const option of landmarks) {
   const fixed = FIXED_HINTS[option.value], name = fixed ? fixed[0] : option.textContent;
   landmarkGrid.append(tileButton(option.value, name, '◎'));
   toolNames.set(option.value, [name, fixed ? fixed[1] : '지도를 누르면 그 자리에 입구가 정해져요']);
  }
  if (hasTool('closure')) landmarkGrid.append(tileButton('closure', '길 막기·풀기', '⛔'));
  places.append(landmarkGrid);

  // ---- step 4: process
  const process = panels.process;
  process.append(el('p', 'editor-menu-lead', '고르면 쓰는 단계예요. 지형이 변하는 과정을 학생이 단계별로 관찰하게 해요.'));
  const processGrid = grid();
  if (hasTool('process')) { processGrid.append(tileButton('process', '과정 보기', '▶')); toolNames.set('process', FIXED_HINTS.process); }
  process.append(processGrid);
  if ($('process-bar')) process.append($('process-bar'));
  if ($('process-editor')) process.append($('process-editor'));

  // ---- bars the editor shows and hides itself while drawing: always visible, outside the tabs.
  // They sit right under the map, never above it: a bar that appears when a drag starts must not
  // push the map down under the pointer (the stroke would jump to another place).
  const live = el('div', 'editor-menu-live');
  for (const id of ['river-bar', 'road-bar', 'section-panel']) if ($(id)) live.append($(id));

  menu.append(head, legacy, ...order.map((key) => panels[key]));
  editor.menuPanels = panels; // (the full-screen 3D editor borrows the map-base and process steps)
  root.prepend(menu);
  if ($('canvas')) $('canvas').after(live); else menu.append(live);
  // empty wrappers left behind
  for (const row of [...root.querySelectorAll(':scope > .row, :scope > .map-settings')]) if (!row.children.length) row.remove();

  // ---- asset tiles follow the select's asset options (populateAssetOptions rewrites them)
  const renderAssets = () => {
   const g = CATEGORIES.find((c) => c.id === 'models').assetGrid;
   for (let i = tiles.length - 1; i >= 0; i -= 1) if (tiles[i].asset) tiles.splice(i, 1);
   const rows = [...sel.querySelectorAll('option')].filter((o) => o.value.startsWith('asset:'));
   const fragment = document.createDocumentFragment();
   for (const option of rows) {
    const name = option.textContent, button = tileButton(option.value, name, '◆');
    tiles[tiles.length - 1].asset = true;
    toolNames.set(option.value, [name, PLACE_HINT]);
    fragment.append(button);
   }
   g.replaceChildren(fragment);
   sync();
  };
  new MutationObserver(renderAssets).observe(sel, { childList: true, subtree: true });

  // ---- the entry editor is added by entry-editor.js a moment later: move it to step 3
  const moveEntry = () => {
   const entry = editor.root.querySelector(':scope > .entry-editor');
   if (!entry) return false;
   places.append(entry);
   return true;
  };
  if (!moveEntry()) {
   const watcher = new MutationObserver(() => { if (moveEntry()) watcher.disconnect(); });
   watcher.observe(editor.root, { childList: true });
  }

  // ---- state shown: pressed tiles, current tool line, needed settings, road availability
  const categoryOf = (value) => CATEGORIES.find((cat) => cat.id === 'models' ? (value.startsWith('asset:') || BASIC_MODELS.some((b) => b[0] === value)) : cat.tools.some((t) => t[0] === value))?.id || null;
  function showCategory(id) {
   for (const cat of CATEGORIES) { const on = cat.id === id; chips[cat.id].setAttribute('aria-pressed', String(on)); groups[cat.id].hidden = !on; }
  }
  function toolText(value) {
   const known = toolNames.get(value);
   if (known) return known;
   const option = optionFor(value);
   return [option ? option.textContent : value, hintFromGroup(value)];
  }
  function sync() {
   const value = sel.value;
   const map = editor.lesson?.map, manual = editor.lesson?.schema === 2 && map?.roadMode === 'manual';
   for (const tile of tiles) {
    const on = tile.value === value;
    tile.button.setAttribute('aria-pressed', String(on));
    tile.button.classList.toggle('is-active', on);
    if (tile.road) tile.button.disabled = !manual;
   }
   const cat = CATEGORIES.find((c) => c.id === 'road');
   if (cat?.note) cat.note.hidden = manual;
   const [name, hint] = toolText(value);
   now.replaceChildren(el('strong', undefined, '지금 도구: ' + name), el('span', undefined, ' → ' + hint));
   const isRoad = value.startsWith('road-'), isPlace = value.startsWith('asset:') || ['tree', 'building', 'sign'].includes(value);
   const show = {
    brush: BRUSH_TOOLS.includes(value),
    'river-width': !isRoad && Boolean(editor.lineTools?.()), // (a road's kind and width are in the road bar)
    'seafloor-depth': value.startsWith('seafloor-'),
    rotation: isPlace, scale: isPlace, 'road-setback': isPlace,
   };
   let any = false;
   for (const [id, on] of Object.entries(show)) { const label = labelOf(id); if (label) { label.hidden = !on; any = any || on; } }
   if (settings) settings.hidden = !any;
   if (snapBar) snapBar.hidden = !isRoad;
  }
  sel.addEventListener('change', () => {
   const value = sel.value, id = categoryOf(value);
   if (id) showCategory(id);
   else if (value && !landmarks.some((o) => o.value === value) && value !== 'process' && value !== 'closure') more.open = true;
   sync();
  });
  // road mode, readiness and the like change in editor.fill(): follow it
  const fill = editor.fill.bind(editor);
  editor.fill = (...args) => { const result = fill(...args); sync(); return result; };

  renderAssets();
  showCategory(categoryOf(sel.value) || 'terrain');
  select('decor');
  sync();
  return { select, choose };
 }

 window.EduEditorMenu = { attach };
})();
