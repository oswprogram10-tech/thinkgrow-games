// Full-screen 3D map editor (plan: docs/plans/eduworld-3d-free-camera-editor-2026-11-21.md, step 1).
// The editor's own 3D preview canvas is moved into a full-screen layer and switched to the free perspective
// camera (view.js setFreeCamera); closing moves it back. Nothing here edits the map: tools still go through
// the map editor (toolDown & co., or its 2D map, which can be opened large inside this layer).
// This file owns the layer, the camera input (mouse, keys, screen edge), the minimap and the notices.
// The toolbar and the glass panels are drawn by editor3d-ui.js through the `api` object given to it.
(() => {
 'use strict';
 const EDGE = 24; // px from the screen edge where the camera starts to move
  const typing = (target) => Boolean(target?.closest?.('input,textarea,select,[contenteditable="true"]'));
 const el = (tag, className, text, attrs) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  if (attrs) for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
 };
 const KEYS = { KeyW: 'fwd', ArrowUp: 'fwd', KeyS: 'back', ArrowDown: 'back', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', KeyQ: 'turnL', KeyE: 'turnR', KeyR: 'up', KeyF: 'down', Equal: 'in', NumpadAdd: 'in', Minus: 'out', NumpadSubtract: 'out' };

 class Editor3D {
  constructor(editor) {
   this.editor = editor;
   // (kept for this page only: the screens store nothing in the browser)
   this.settings = { edgeScroll: true };
   this.held = new Set();
   this.pointer = null; // last pointer position over the layer {x, y, overStage}
   this.drag = null;
   this.listeners = new Set();
   this.isOpen = false;
   this.mode = 'view'; // 'view': left drag moves the map; 'tool': left click is for the chosen tool
  }

  // ---- the layer
  build() {
   if (this.root) return;
   const root = this.root = el('div', 'e3d', null, { role: 'dialog', 'aria-modal': 'true', 'aria-label': '3D 지도 편집' });
   root.hidden = true;
   this.stage = el('div', 'e3d-stage');
   const top = el('div', 'e3d-top');
   this.exitButton = el('button', 'e3d-exit e3d-glass', '← 나가기', { type: 'button', 'aria-label': '나가기 (3D 편집 화면 닫기)' });
   const title = el('div', 'e3d-title e3d-glass');
   this.titleText = el('strong', null, '');
   this.stateText = el('span', 'e3d-state', '');
   title.append(this.titleText, this.stateText);
   // a building with a made room (version 2): its room editor (interior-editor.js), shown while it is selected
   this.roomButton = el('button', 'e3d-exit e3d-glass e3d-room', '실내 편집', { type: 'button', title: '고른 건물의 실내를 편집해요 (건물을 두 번 눌러도 열려요)' });
   this.roomButton.hidden = true;
   this.roomButton.addEventListener('click', () => this.openRoom());
   top.append(this.exitButton, title, this.roomButton);
   const mini = this.minimap = el('div', 'e3d-minimap e3d-glass');
   this.miniCanvas = el('canvas', null, null, { width: '440', height: '440', 'aria-label': '미니맵: 누르면 그곳으로 이동해요', role: 'img' });
   this.bigButton = el('button', 'e3d-mini-big', '2D 크게', { type: 'button' });
   mini.append(this.miniCanvas, this.bigButton);
   const big = this.big = el('div', 'e3d-big e3d-glass', null, { role: 'region', 'aria-label': '2D 지도 편집' });
   big.hidden = true;
   const bigHead = el('div', 'e3d-big-head');
   this.bigTitle = el('strong', null, '2D 지도');
   this.bigClose = el('button', 'e3d-icon-button', '×', { type: 'button', 'aria-label': '2D 지도 닫기' });
   bigHead.append(this.bigTitle, this.bigClose);
   this.bigHost = el('div', 'e3d-big-host');
   big.append(bigHead, this.bigHost);
   this.dock = el('div', 'e3d-dock');
   // the 지층 단면 (cross-section) the section tool draws: the editor's own panel, borrowed while the layer is open
   this.sectionHost = el('div', 'e3d-section e3d-glass', null, { role: 'region', 'aria-label': '지층 단면' });
   // the underground view (cave passages): the editor's own buttons and passage cross-section, borrowed while open
   this.caveHost = el('div', 'e3d-cave e3d-glass', null, { role: 'region', 'aria-label': '지하 시점' });
   this.toast = el('div', 'e3d-toast e3d-glass', null, { role: 'status', 'aria-live': 'polite' });
   this.toast.hidden = true;
   root.append(this.stage, top, mini, big, this.sectionHost, this.caveHost, this.dock, this.toast);
   document.body.append(root);

   this.exitButton.addEventListener('click', () => this.close());
   this.bigButton.addEventListener('click', () => this.big2D(!this.isBig));
   this.bigClose.addEventListener('click', () => this.big2D(false));
   this.miniCanvas.addEventListener('pointerdown', (event) => { event.preventDefault(); const p = this.miniToWorld(event); if (p) this.editor.view?.freeLookAt(p.x, p.z); });
   root.addEventListener('pointermove', (event) => { this.pointer = { x: event.clientX, y: event.clientY, overStage: event.target === this.editor.view?.canvas }; }, { passive: true });
   root.addEventListener('pointerleave', () => { this.pointer = null; });
   this.stage.addEventListener('contextmenu', (event) => event.preventDefault());
   this.stage.addEventListener('dblclick', () => { if (this.mode === 'view' && this.roomFor(this.selected)) this.openRoom(); });
   this.stage.addEventListener('pointerdown', (event) => this.down(event));
   this.stage.addEventListener('pointermove', (event) => { this.hoverAt = event.target === this.editor.view?.canvas ? { x: event.clientX, y: event.clientY } : null; this.move(event); });
   this.stage.addEventListener('pointerleave', () => { this.hoverAt = null; this.editor.view?.hidePlacement(); this.previewKey = null; });
   for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) this.stage.addEventListener(type, (event) => this.up(event, type));
   this.stage.addEventListener('wheel', (event) => { event.preventDefault(); if (this.underground()) return; this.editor.view?.freeZoom(Math.exp(event.deltaY * 0.0015), event.clientX, event.clientY); }, { passive: false });
   this.onKeyDown = (event) => this.keyDown(event);
   this.onKeyUp = (event) => { const k = KEYS[event.code]; if (k) this.held.delete(k); if (event.code === 'Space') this.space = false; };
   this.onBlur = () => { this.held.clear(); this.space = false; this.pointer = null; };
  }

  open() {
   const ed = this.editor, view = ed.view;
   if (!view || this.isOpen) return false;
   this.build();
   this.home = { canvas: view.canvas, parent: view.canvas.parentNode, next: view.canvas.nextSibling };
   this.stage.append(view.canvas);
   if (!view.canvas.hasAttribute('tabindex')) view.canvas.setAttribute('tabindex', '0');
   view.setFreeCamera(true);
   view.onFreeFrame = (delta) => this.frame(delta);
   this.root.hidden = false;
   document.documentElement.classList.add('e3d-open');
   window.addEventListener('keydown', this.onKeyDown, true);
   window.addEventListener('keyup', this.onKeyUp, true);
   window.addEventListener('blur', this.onBlur);
   ed.overlayNotice = (text, error) => this.say(text, error);
   this.sectionPanel = ed.$('section-panel');
   if (this.sectionPanel) { this.sectionHome = { parent: this.sectionPanel.parentNode, next: this.sectionPanel.nextSibling }; this.sectionHost.append(this.sectionPanel); }
   this.caveParts = [ed.$('cave-view')?.parentNode, ed.$('cave-section')].filter(Boolean).map((node) => ({ node, parent: node.parentNode, next: node.nextSibling }));
   for (const part of this.caveParts) this.caveHost.append(part.node);
   ed.updateCaveButtons?.();
   this.isOpen = true;
   // the page behind is out of reach (Tab, screen readers) while the layer is open; focus goes back on close
   this.opener = document.activeElement;
   this.inerted = [...document.body.children].filter((node) => node !== this.root && !node.hasAttribute('inert'));
   for (const node of this.inerted) node.setAttribute('inert', '');
   this.refreshTitle();
   this.titleTimer = setInterval(() => this.refreshTitle(), 1000);
   view.resize();
   this.emit('open');
   this.stage.querySelector('canvas')?.focus?.();
   return true;
  }

  close() {
   if (!this.isOpen) return;
   const ed = this.editor, view = ed.view;
   this.big2D(false);
   this.returnBorrowed();
   if (ed.previewViewMode === 'cave') { ed.previewViewMode = 'surface'; ed.updateCaveButtons?.(); } // (back to the surface)
   for (const part of (this.caveParts || []).reverse()) part.parent.insertBefore(part.node, part.next && part.next.parentNode === part.parent ? part.next : null);
   this.caveParts = null;
   if (this.sectionPanel && this.sectionHome) { const { parent, next } = this.sectionHome; parent.insertBefore(this.sectionPanel, next && next.parentNode === parent ? next : null); this.sectionPanel = null; }
   view.hidePlacement(); view.hideSelection(); this.selected = null; this.moving = null; this.previewKey = null; this.hoverAt = null;
   view.setFreeCamera(false);
   view.onFreeFrame = null;
   const { canvas, parent, next } = this.home;
   parent.insertBefore(canvas, next && next.parentNode === parent ? next : null);
   this.root.hidden = true;
   document.documentElement.classList.remove('e3d-open');
   window.removeEventListener('keydown', this.onKeyDown, true);
   window.removeEventListener('keyup', this.onKeyUp, true);
   window.removeEventListener('blur', this.onBlur);
   ed.overlayNotice = null;
   clearInterval(this.titleTimer);
   this.held.clear(); this.drag = null; this.pointer = null; this.space = false;
   for (const node of this.inerted || []) node.removeAttribute('inert');
   this.inerted = null;
   this.isOpen = false;
   view.resize();
   ed.render();
   this.emit('close');
   const back = this.opener?.isConnected && this.opener.offsetParent !== null ? this.opener : document.querySelector('.e3d-launch:not([hidden])') || document.querySelector('.e3d-enter:not([hidden])');
   back?.focus?.();
  }

  refreshTitle() {
   const title = document.getElementById('lesson-title')?.value?.trim() || this.editor.lesson.title || '제목 없는 수업';
   const dirty = document.getElementById('lesson-dirty');
   this.titleText.textContent = title;
   this.stateText.textContent = dirty && !dirty.hidden ? '저장 안 됨' : '저장됨 ✓';
   this.stateText.classList.toggle('e3d-unsaved', Boolean(dirty && !dirty.hidden));
  }

  // ---- the 2D map, large, inside the layer (tools that do not work in 3D yet, or exact editing)
  big2D(on) {
   const ed = this.editor;
   if (on === Boolean(this.isBig)) return this.isBig;
   if (on) {
    const live = ed.canvas.nextElementSibling?.classList?.contains('editor-menu-live') ? ed.canvas.nextElementSibling : null;
    this.bigHome = { canvas: ed.canvas, parent: ed.canvas.parentNode, next: live ? live.nextSibling : ed.canvas.nextSibling, live };
    this.bigHost.append(ed.canvas);
    if (live) this.bigHost.append(live);
    this.big.hidden = false;
    this.isBig = true;
   } else {
    const { canvas, parent, next, live } = this.bigHome;
    const anchor = next && next.parentNode === parent ? next : null;
    parent.insertBefore(canvas, anchor);
    if (live) parent.insertBefore(live, anchor);
    this.big.hidden = true;
    this.isBig = false;
   }
   ed.draw();
   this.emit('big2d');
   return this.isBig;
  }

  // ---- camera input
  worldPerPixel() {
   const view = this.editor.view, f = view.free;
   if (!f) return 0.1;
   return 2 * f.distance * Math.tan((view.camera.fov || 45) * Math.PI / 360) / Math.max(1, view.height);
  }

  underground() { return this.editor.previewViewMode === 'cave' && Boolean(this.editor.view?.caveViewMode); }

  down(event) {
   const view = this.editor.view;
   if (event.target !== view.canvas) return;
   if (this.underground()) { event.preventDefault(); if (event.button === 0) this.say('지하 시점에서는 둘러보기만 해요. ← → 키나 위 버튼으로 관찰점을 옮기고, Esc로 표면에 돌아가 편집해요.'); return; }
   event.preventDefault();
   view.canvas.focus?.();
   if (event.button === 0 && this.editor.pickingProcessFocus) {
    const point = view.pickGround(event.clientX, event.clientY);
    if (point) this.editor.toolDown(point, { pointerId: event.pointerId, button: 0, capture: view.canvas, surface: '3d' }); else this.say('땅 위를 눌러 주세요.', true);
    return;
   }
   if (event.button === 0 && this.mode === 'view' && !this.space) {
    const hit = this.hitTest(event.clientX, event.clientY);
    if (hit) {
     this.select(hit);
     const ground = view.pickGround(event.clientX, event.clientY) || hit;
     this.moving = { id: event.pointerId, sel: hit, startX: event.clientX, startY: event.clientY, dx: hit.x - ground.x, dz: hit.z - ground.z, to: null, moved: false };
     view.canvas.setPointerCapture(event.pointerId);
     return;
    }
    this.select(null);
   }
   const pan = event.button === 1 || (event.button === 0 && (this.space || this.mode === 'view'));
   const rotate = event.button === 2;
   if (!pan && !rotate) { this.place(event); this.emit('stage-click', { event }); return; }
   this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY, kind: rotate ? 'rotate' : 'pan', button: event.button };
   view.canvas.setPointerCapture(event.pointerId);
  }

  // is the editor in a drag of its own (free-curve road, moving a road point, a brush stroke) for this pointer
  toolDragging(pointerId) {
   const ed = this.editor;
   return [ed.roadSketch?.pointerId, ed.roadDrag?.pointerId, ed.stroke?.id, ed.riverDrag?.pointerId].includes(pointerId);
  }

  move(event) {
   const d = this.drag, view = this.editor.view;
   const mv = this.moving;
   if (mv && mv.id === event.pointerId) {
    if (!mv.moved && Math.hypot(event.clientX - mv.startX, event.clientY - mv.startY) < 4) return;
    mv.moved = true;
    const ground = view.pickGround(event.clientX, event.clientY);
    if (ground) { mv.to = { x: ground.x + mv.dx, z: ground.z + mv.dz }; mv.dirty = true; } // (drawn in frame(): once per frame, not per pointer event)
    return;
   }
   if (!d && this.toolDragging(event.pointerId)) { const point = view.pickGround(event.clientX, event.clientY); if (point) this.editor.toolMove(point, { pointerId: event.pointerId, surface: '3d' }); return; }
   if (!d || d.id !== event.pointerId) return;
   const dx = event.clientX - d.x, dy = event.clientY - d.y;
   d.x = event.clientX; d.y = event.clientY;
   if (d.kind === 'rotate') view.freeRotate(-dx * 0.006, dy * 0.004);
   else { const k = this.worldPerPixel(); view.freePan(-dx * k, dy * k); }
  }

  up(event, type) {
   const mv = this.moving;
   if (mv && mv.id === event.pointerId) {
    this.moving = null;
    this.editor.view.hidePlacement();
    if (mv.moved && mv.to && type === 'pointerup') { try { this.editor.moveItem(mv.sel, mv.to); } catch (e) { this.editor.notice(window.EduMessages?.explain?.(e, { role: 'teacher' }) || String(e.message || e), true); } }
    else if (!mv.moved) this.say(mv.sel.kind === 'asset' ? `고름: ${mv.sel.name} · 끌어서 옮기고, [ ]로 돌리고, Delete로 지워요. Esc로 해제해요.` : `고름: ${mv.sel.name} · 끌어서 옮겨요. Esc로 해제해요.`);
    return;
   }
   const d = this.drag;
   if (!d && this.toolDragging(event.pointerId)) {
    if (type === 'pointercancel') { this.editor.toolCancel(); this.previewKey = null; return; } // (the 2D map undoes a cancelled drag too)
    const point = type === 'pointerup' ? this.editor.view.pickGround(event.clientX, event.clientY) : null;
    const before = this.editor.lesson;
    this.editor.toolUp(point, { pointerId: event.pointerId, surface: '3d' });
    if (this.editor.lesson !== before) this.previewKey = null;
    return;
   }
   if (!d || d.id !== event.pointerId) return;
   this.drag = null;
   // a short right click (no turning) cancels the step in progress, as on the 2D map
   if (type === 'pointerup' && d.button === 2 && Math.hypot(event.clientX - d.startX, event.clientY - d.startY) < 4) this.editor.handleCancelStep();
  }

  // ---- select & move (the 보기 tool)
  // The object under a screen point: placed assets as boxes (their footprint and height, turned), lesson
  // places as small posts; the nearest one along the view ray wins.
  hitTest(clientX, clientY) {
   const ed = this.editor, view = ed.view, T = window.THREE, M = window.EduMap, A = window.EduAssets;
   const world = window.EduLessons.worldFor(ed.lesson), r = view.canvas.getBoundingClientRect(), ray = new T.Raycaster();
   view.camera.updateMatrixWorld(true);
   ray.setFromCamera(new T.Vector2((clientX - r.left) / r.width * 2 - 1, -(clientY - r.top) / r.height * 2 + 1), view.camera);
   let best = null;
   const test = (item, box) => {
    const a = box.rotation, c = Math.cos(a), s = Math.sin(a), o = ray.ray.origin, dir = ray.ray.direction;
    const lx = o.x - box.x, lz = o.z - box.z, local = new T.Ray(new T.Vector3(lx * c - lz * s, o.y - box.y, lx * s + lz * c), new T.Vector3(dir.x * c - dir.z * s, dir.y, dir.x * s + dir.z * c));
    const hit = local.intersectBox(new T.Box3(new T.Vector3(-box.width / 2, 0, -box.depth / 2), new T.Vector3(box.width / 2, box.height, box.depth / 2)), new T.Vector3());
    if (hit) { const dist = hit.distanceTo(local.origin); if (!best || dist < best.dist) best = { ...item, ...box, dist }; }
   };
   for (const asset of ed.lesson.assets) { const box = this.boxOf({ kind: 'asset', id: asset.id }, world); if (box) test({ kind: 'asset', id: asset.id, name: A?.get(asset.assetId || 'builtin:' + asset.type)?.name || '물건' }, box); }
   for (const place of ed.lesson.landmarks || []) if (!place.space) test({ kind: 'landmark', id: place.id, name: place.name }, { x: place.x, z: place.z, y: M.heightAt(world, place.x, place.z), width: 3, depth: 3, height: 4, rotation: 0 });
   return best;
  }

  // where a chosen thing stands: centre, ground level, size and turn (radians)
  boxOf(sel, world = window.EduLessons.worldFor(this.editor.lesson)) {
   const ed = this.editor, M = window.EduMap;
   if (sel?.kind === 'asset') {
    const a = ed.lesson.assets.find((x) => x.id === sel.id); if (!a) return null;
    const spec = window.EduAssets?.get(a.assetId || 'builtin:' + a.type), k = a.scale || 1, col = spec?.collision || { width: 2, depth: 2, height: 3 };
    return { x: a.x, z: a.z, y: M.heightAt(world, a.x, a.z), width: col.width * k, depth: col.depth * k, height: Math.max(1, (col.height || 3) * k), rotation: (a.rotation || 0) * Math.PI / 180, spec, scale: k, deg: a.rotation || 0 };
   }
   if (sel?.kind === 'landmark') { const p = (ed.lesson.landmarks || []).find((x) => x.id === sel.id); return p ? { x: p.x, z: p.z, y: M.heightAt(world, p.x, p.z), width: 3, depth: 3, height: 4, rotation: 0 } : null; }
   return null;
  }

  roomFor(sel) { return sel?.kind === 'asset' && window.EduSpaces?.resolve(this.editor.lesson, sel.id)?.profile.generated ? sel.id : null; }
  openRoom() {
   const id = this.roomFor(this.selected); if (!id) return;
   try { this.editor.entryEditor.openInterior(id); } catch (e) { this.say(window.EduMessages?.explain?.(e, { role: 'teacher' }) || String(e.message || e), true); }
  }

  select(sel) {
   this.selected = sel ? { kind: sel.kind, id: sel.id, name: sel.name } : null;
   this.drawSelection();
   this.roomButton.hidden = !this.roomFor(this.selected);
   this.emit('select', { selected: this.selected });
  }

  drawSelection() {
   const view = this.editor.view, ed = this.editor;
   if (this.selected && this.selectionDrawn?.lesson === ed.lesson && this.selectionDrawn.id === this.selected.id && view.selectionMark?.parent === view.scene) return;
   this.selectionDrawn = this.selected ? { lesson: ed.lesson, id: this.selected.id } : null;
   const box = this.selected && this.boxOf(this.selected);
   if (this.selected && !box) this.selected = null; // gone (undone or erased)
   view.showSelection(box || null);
  }

  showMoveGhost(mv) {
   const ed = this.editor, view = ed.view, M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson), box = this.boxOf(mv.sel, world);
   if (!box || !mv.to) return;
   let blocked = false;
   if (mv.sel.kind === 'asset' && box.spec?.collision) blocked = !ed.footprintClear(world, mv.to.x, mv.to.z, box.spec, box.scale, box.deg);
   view.showPlacement({ x: mv.to.x, y: M.heightAt(world, mv.to.x, mv.to.z), z: mv.to.z }, { width: box.width, depth: box.depth, rotation: box.rotation, spec: box.spec?.glb ? box.spec : null, scale: box.scale || 1, blocked, height: box.height });
   this.previewNote = blocked ? '여기는 놓을 수 없어요. 땅 위, 길에 닿지 않는 곳으로 옮겨 주세요.' : '';
  }

  // a left click on the scene with a tool: the same tool input as the 2D map, at the ground point under the pointer
  place(event) {
   const ed = this.editor, view = ed.view;
   if (event.button !== 0) return;
   if (!ed.usableIn3D()) { this.say('이 도구는 지금은 2D 지도에서 써요. 아래 패널에서 2D 지도를 열어 편집해 주세요.'); return; }
   const point = view.pickGround(event.clientX, event.clientY);
   if (!point) { this.say('땅 위를 눌러 주세요.', true); return; }
   const before = ed.lesson;
   ed.toolDown(point, { pointerId: event.pointerId, button: 0, shiftKey: event.shiftKey, capture: view.canvas, surface: '3d' });
   if (ed.lesson !== before) { if (!ed.$('tool').value.startsWith('road-')) view.pulsePlacement(); this.previewKey = null; }
  }

  // the ghost under the pointer: what the tool would do there (asset, place, eraser target, road to close)
  updatePreview() {
   const ed = this.editor, view = ed.view, p = this.hoverAt;
   if (this.mode !== 'tool' || !p || this.drag || !ed.usableIn3D()) { if (this.previewKey) { view.hidePlacement(); this.previewKey = null; } if (!this.drag) this.previewNote = ''; return; }
   const tool = ed.$('tool').value;
   // a note belongs to the tool that wrote it (a road tool's crossings note stayed under the building tool
   // until the pointer moved again)
   if (this.noteTool !== tool) { this.previewNote = ''; this.noteTool = tool; }
   if (tool.startsWith('road-')) { this.updateRoadGuide(p, tool); return; }
   if (['raise', 'lower', 'smooth', 'land', 'water'].includes(tool)) { this.updateBrush(p, tool); return; }
   if (tool.startsWith('tool:') || ['river-move', 'river-delete', 'section', 'process', 'seafloor-spot', 'seafloor-spot-delete'].includes(tool)) { this.updateFeature(p, tool); return; }
   const key = [p.x, p.y, tool, ed.$('rotation').value, ed.$('scale').value, ed.history.length, ed.future.length, view.free?.x, view.free?.z, view.free?.distance, view.free?.yaw, view.free?.tilt].join('|');
   if (key === this.previewKey) return;
   this.previewKey = key;
   const point = view.pickGround(p.x, p.y);
   if (!point) { view.hidePlacement(); return; }
   const now = performance.now();
   if (now - (this.hoverSyncAt || 0) > 100) { this.hoverSyncAt = now; ed.hoverPoint = point; ed.draw(); } // the 2D map (and the minimap) shows it too
   let preview = null;
   try { preview = ed.placementPreview(point); } catch { preview = null; }
   if (!preview) { view.hidePlacement(); return; }
   const M = window.EduMap, world = window.EduLessons.worldFor(ed.lesson), y = M.heightAt(world, preview.x, preview.z);
   const points = preview.points ? preview.points.map((q) => ({ x: q.x, y: (q.y ?? M.heightAt(world, q.x, q.z)) + 0.35, z: q.z })) : [];
   view.showPlacement({ x: preview.x, y, z: preview.z }, { width: preview.width, depth: preview.depth, rotation: (preview.rotation || 0) * Math.PI / 180, points, spec: preview.spec?.glb ? preview.spec : null, scale: preview.scale || 1, blocked: Boolean(preview.blocked), height: preview.kind === 'closure' ? 0 : preview.kind === 'landmark' ? 3 : Math.max(1, (preview.spec?.collision?.height || 3) * (preview.scale || 1)) });
   this.previewNote = preview.blocked && preview.kind === 'asset' ? preview.blocked : preview.offRoad ? '길 위가 아니에요. 학생이 닿을 수 있게 길 위를 고르면 좋아요.' : '';
  }

  updateRoadGuide(p, tool) {
   const ed = this.editor, view = ed.view, draft = ed.roadDraft, sketch = ed.roadSketch;
   const key = ['road', p.x, p.y, tool, draft ? JSON.stringify(draft) : '', sketch ? sketch.points.length : -1, ed.history.length, ed.future.length, ed.$('road-width')?.value, ed.$('road-kind')?.value, ed.$('road-elevation')?.value, view.free?.x, view.free?.z, view.free?.distance, view.free?.yaw, view.free?.tilt].join('|');
   if (key === this.previewKey) return;
   this.previewKey = key;
   const point = view.pickGround(p.x, p.y);
   const now = performance.now();
   if (point && now - (this.hoverSyncAt || 0) > 100) { this.hoverSyncAt = now; ed.hoverPoint = point; ed.draw(); }
   let guide = null;
   try { guide = ed.roadGuide(point); } catch { guide = null; }
   if (!guide) { view.hidePlacement(); return; }
   view.showRoadGuide(guide);
   this.previewNote = guide.crossings.length ? `이 길은 ${guide.crossings.length}곳에서 다른 길과 만나 교차로가 생겨요.` : guide.snap ? '기존 길에 이어져요.' : '';
  }

  updateBrush(p, tool) {
   const ed = this.editor, view = ed.view;
   const key = ['brush', p.x, p.y, tool, ed.$('brush')?.value, ed.history.length, ed.future.length, this.strokeDrawnAt || 0, view.free?.x, view.free?.z, view.free?.distance, view.free?.yaw, view.free?.tilt].join('|');
   if (key === this.previewKey) return;
   this.previewKey = key;
   const point = view.pickGround(p.x, p.y);
   const now = performance.now();
   if (point && now - (this.hoverSyncAt || 0) > 100) { this.hoverSyncAt = now; ed.hoverPoint = point; ed.draw(); }
   const brush = point ? ed.brushPreview(point) : null;
   if (!brush) { view.hidePlacement(); return; }
   view.showBrushRing(brush);
   this.previewNote = { raise: '끌면 원 안의 땅이 높아져요.', lower: '끌면 원 안의 땅이 낮아져요.', smooth: '끌면 원 안의 땅이 고르게 다듬어져요.', land: '끌면 원 안의 물이 땅이 돼요.', water: '끌면 원 안의 땅이 깎여 물이 돼요.' }[tool] || '';
  }

  // terrain features, rivers and lines, cross-sections, processes, sea depth: a ring where the click lands (the
  // area tools show their real reach), and the line drawn so far for the line tools
  updateFeature(p, tool) {
   const ed = this.editor, view = ed.view, draft = ed.riverDraft;
   const key = ['feature', p.x, p.y, tool, draft ? draft.points.length : -1, ed.$('brush')?.value, ed.$('river-width')?.value, ed.history.length, view.free?.x, view.free?.z, view.free?.distance, view.free?.yaw, view.free?.tilt].join('|');
   if (key === this.previewKey) return;
   this.previewKey = key;
   const point = view.pickGround(p.x, p.y);
   const now = performance.now();
   if (point && now - (this.hoverSyncAt || 0) > 100) { this.hoverSyncAt = now; ed.hoverPoint = point; ed.draw(); }
   if (!point) { view.hidePlacement(); return; }
   const info = tool.startsWith('tool:') ? ed.toolInfo() : null;
   if (draft?.points?.length) {
    view.showRoadGuide({ lines: [[...draft.points, { x: point.x, z: point.z }]], width: Math.max(2, Number(ed.$('river-width')?.value) || 4), cursor: point });
    this.previewNote = `점 ${draft.points.length}개 · 누를 때마다 점이 더해져요. Enter나 '완료'로 마치고, 오른쪽 짧게 클릭으로 마지막 점을 지워요.`;
    return;
   }
   let reach = 4;
   if (info?.usage === 'area' && info.spec?.radius) { try { reach = ed.brushValue(info.spec.radius); } catch { reach = 8; } }
   else if (tool === 'process') reach = 10;
   else if (tool === 'river-move' || tool === 'river-delete') reach = 3;
   view.showBrushRing({ x: point.x, z: point.z, reach, tool: 'water' });
   this.previewNote = info?.usage === 'line' || info?.usage === 'stamp-line' ? '누를 때마다 점이 더해져요. 두 점 이상 찍고 Enter나 \'완료\'로 마쳐요.'
    : tool === 'section' ? '두 곳을 차례로 누르면 그 사이 땅속 단면이 보여요.'
    : tool === 'process' ? '누른 곳을 중심으로 지형이 변하는 과정을 미리 봐요(저장되지 않아요).'
    : tool === 'river-move' ? '옮길 하천 점을 눌러 끌어요.' : tool === 'river-delete' ? '지울 하천 점을 눌러요.'
    : info?.usage === 'area' ? '누른 곳을 중심으로 원 크기만큼 놓여요. 크기는 붓 크기로 정해요.' : '누른 곳에 놓여요.';
  }

  // while a brush stroke is going on, the 3D scene follows it at most every 0.3 s (the stroke is saved,
  // and drawn once more, when the button is let go)
  followStroke() {
   const ed = this.editor;
   if (!ed.stroke && !ed.roadDrag && !ed.riverDrag) { this.strokeDrawnAt = 0; return; }
   const now = performance.now();
   if (now - (this.strokeDrawnAt || 0) < 300) return;
   this.strokeDrawnAt = now;
   try { ed.render(); } catch { /* the stroke reports its own errors */ }
  }

  // [ and ] turn what is being placed by 15 degrees
  turn(step) {
   const box = this.editor.$('rotation');
   if (!box) return;
   box.value = String((((Number(box.value) || 0) + step) % 360 + 360) % 360);
   box.dispatchEvent(new Event('input', { bubbles: true })); box.dispatchEvent(new Event('change', { bubbles: true }));
   this.previewKey = null;
  }

  keyDown(event) {
   if (!this.isOpen || typing(event.target) || event.target?.closest?.('dialog[open]') || (this.editor.interiorEditor && !this.editor.interiorEditor.closed)) return;
   const ed = this.editor;
   // keys pressed on the toolbar, a panel or a card keep their own meaning (Space/Enter press a button)
   const inUi = Boolean(event.target && event.target !== this.root && this.root.contains(event.target) && !this.stage.contains(event.target));
   if (this.underground() && !inUi) {
    const press = (id) => { const b = ed.$(id); if (b && !b.hidden) b.click(); };
    if (['ArrowRight', 'KeyD', 'ArrowUp', 'KeyW'].includes(event.code)) { event.preventDefault(); press('cave-next'); return; }
    if (['ArrowLeft', 'KeyA', 'ArrowDown', 'KeyS'].includes(event.code)) { event.preventDefault(); press('cave-prev'); return; }
    if (event.code === 'Escape') { event.preventDefault(); press('cave-exit'); return; }
    if (KEYS[event.code] || event.code === 'Space' || event.code === 'Home') { event.preventDefault(); return; }
   }
   const busy = Boolean(this.moving) || [ed.roadSketch, ed.roadDrag, ed.stroke, ed.riverDrag].some(Boolean);
   if (event.code === 'Escape' && busy) {
    // Esc stops what is being dragged, nothing is saved
    event.preventDefault();
    if (this.moving) { this.moving = null; ed.view.hidePlacement(); } else ed.toolCancel();
    this.previewKey = null; this.say('하던 끌기를 취소했어요.');
    return;
   }
   if (ed.riverDraft && !inUi && (event.code === 'Enter' || event.code === 'NumpadEnter')) { event.preventDefault(); try { ed.finishRiver(); } catch (e) { ed.notice(window.EduMessages?.explain?.(e, { role: 'teacher' }) || String(e.message || e), true); } this.previewKey = null; return; }
   if (ed.riverDraft && event.code === 'Escape') { event.preventDefault(); ed.cancelRiver(true); this.previewKey = null; return; }
   if (busy && ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ' || event.code === 'Delete' || event.code === 'Backspace')) { event.preventDefault(); return; }
   if (inUi && ['Space', 'Enter', 'NumpadEnter', 'Delete', 'Backspace', 'BracketLeft', 'BracketRight'].includes(event.code)) return;
   if ((event.ctrlKey || event.metaKey) && event.code === 'KeyZ') { event.preventDefault(); try { event.shiftKey ? ed.redo() : ed.undo(); } catch (e) { ed.notice(String(e.message || e), true); } return; }
   if (this.selected && this.mode === 'view') {
    if (event.code === 'Escape') { event.preventDefault(); this.select(null); return; }
    if (event.code === 'Delete' || event.code === 'Backspace') { event.preventDefault(); try { ed.removeItem(this.selected); this.select(null); } catch (e) { this.say(String(e.message || e), true); } return; }
    if ((event.code === 'BracketLeft' || event.code === 'BracketRight') && this.selected.kind === 'asset') {
     event.preventDefault();
     const box = this.boxOf(this.selected);
     try { ed.moveItem(this.selected, { rotation: (box?.deg || 0) + (event.code === 'BracketLeft' ? -15 : 15) }); } catch (e) { ed.notice(window.EduMessages?.explain?.(e, { role: 'teacher' }) || String(e.message || e), true); }
     return;
    }
   }
   if (event.code === 'Escape') {
    if (this.emit('escape', { event })) return; // the panels close first
    event.preventDefault();
    if (this.isBig) this.big2D(false); else ed.handleCancelStep();
    return;
   }
   if (ed.walkMode) return; // the walker uses W A S D and the arrows
   if (event.code === 'Space') { this.space = true; event.preventDefault(); return; }
   if (event.code === 'Home') { event.preventDefault(); ed.view.freeReset(); return; }
   if ((event.code === 'BracketLeft' || event.code === 'BracketRight') && this.mode === 'tool') { event.preventDefault(); this.turn(event.code === 'BracketLeft' ? -15 : 15); return; }
   const k = KEYS[event.code];
   if (k && inUi) return; // (arrows and letters on a focused control are left to it)
   if (k && !event.ctrlKey && !event.metaKey && !event.altKey) { this.held.add(k); event.preventDefault(); }
  }

  // every drawn frame (view.js calls it with the frame time in seconds)
  frame(delta) {
   const view = this.editor.view, f = view.free;
   // a slow machine (the view's light mode) loses the frosted blur: glass becomes a plain tinted panel
   if (Boolean(view.low) !== this.root.classList.contains('e3d-low')) this.root.classList.toggle('e3d-low', Boolean(view.low));
   if (!f || !delta) { this.drawMinimap(); return; }
   const speed = f.distance * 0.9 * delta, h = this.held;
   const right = (h.has('right') ? 1 : 0) - (h.has('left') ? 1 : 0), fwd = (h.has('fwd') ? 1 : 0) - (h.has('back') ? 1 : 0);
   if (right || fwd) view.freePan(right * speed, fwd * speed);
   if (h.has('turnL') || h.has('turnR')) view.freeRotate(((h.has('turnL') ? 1 : 0) - (h.has('turnR') ? 1 : 0)) * 1.6 * delta, 0);
   if (h.has('up') || h.has('down')) view.freeRotate(0, ((h.has('up') ? 1 : 0) - (h.has('down') ? 1 : 0)) * 0.9 * delta);
   if (h.has('in') || h.has('out')) view.freeZoom(Math.exp(((h.has('out') ? 1 : 0) - (h.has('in') ? 1 : 0)) * 1.4 * delta));
   this.edgeMove(delta);
   if (this.editor.previewLesson !== this.shownPreview) { this.shownPreview = this.editor.previewLesson; try { this.editor.render(); } catch { /* the editor reports it */ } }
   if (this.moving?.dirty) { this.moving.dirty = false; this.showMoveGhost(this.moving); }
   if (this.selected) this.drawSelection();
   this.followStroke();
   this.updatePreview();
   this.drawMinimap();
  }

  // screen-edge scrolling: on by default, only over the 3D scene (not over the panels), never while
  // dragging, and only while this window has the focus and the pointer is inside it
  edgeMove(delta) {
   const p = this.pointer, view = this.editor.view;
   if (!this.settings.edgeScroll || !p || !p.overStage || this.drag || !document.hasFocus()) return;
   const r = this.root.getBoundingClientRect();
   const ramp = (dist) => (dist < EDGE ? 1 - Math.max(0, dist) / EDGE : 0);
   const vx = ramp(r.right - p.x) - ramp(p.x - r.left), vy = ramp(p.y - r.top) - ramp(r.bottom - p.y);
   if (!vx && !vy) return;
   const speed = view.free.distance * 1.1 * delta;
   view.freePan(vx * speed, vy * speed);
  }

  setEdgeScroll(on) { this.settings.edgeScroll = Boolean(on); this.emit('settings'); }

  // ---- minimap: the 2D map, scaled, with the part the camera sees
  drawMinimap() {
   const now = performance.now();
   if (!this.isOpen || this.isBig || now - (this.miniAt || 0) < 120) return;
   this.miniAt = now;
   const ed = this.editor, view = ed.view, c = this.miniCanvas, ctx = c.getContext('2d');
   ctx.clearRect(0, 0, c.width, c.height);
   ctx.drawImage(ed.canvas, 0, 0, c.width, c.height);
   const t = ed.transform(), k = c.width / 600, toMini = (p) => [((p.x - t.minX) * t.scale + t.ox) * k, ((p.z - t.minZ) * t.scale + t.oz) * k];
   const corners = view.freeFootprint();
   if (corners.length >= 3) {
    ctx.save();
    ctx.beginPath();
    corners.forEach((p, i) => { const [x, y] = toMini(p); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fill();
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.stroke();
    ctx.restore();
   }
   if (view.free) { const [x, y] = toMini(view.free); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill(); }
  }

  miniToWorld(event) {
   const ed = this.editor, r = this.miniCanvas.getBoundingClientRect(), t = ed.transform();
   const px = (event.clientX - r.left) / r.width * 600, pz = (event.clientY - r.top) / r.height * 600;
   return { x: (px - t.ox) / t.scale + t.minX, z: (pz - t.oz) / t.scale + t.minZ };
  }

  // ---- notices: a small glass pill above the toolbar
  say(text, error = false) {
   if (!this.isOpen || !text) return;
   this.toast.textContent = text;
   this.toast.classList.toggle('e3d-error', Boolean(error));
   this.toast.hidden = false;
   this.toast.classList.remove('e3d-toast-in'); void this.toast.offsetWidth; this.toast.classList.add('e3d-toast-in');
   clearTimeout(this.toastTimer);
   this.toastTimer = setTimeout(() => { this.toast.hidden = true; }, error ? 4200 : 2400);
  }

  // ---- borrowed controls: a part of the page's map editor (the map-base step, the process step) is moved into a
  // glass panel while it shows there, with its own listeners, and put back where it was afterwards
  borrow(node, host) {
   if (!node || !host) return;
   (this.borrowed ||= []).push({ node, parent: node.parentNode, next: node.nextSibling, hidden: node.hidden });
   host.append(node); node.hidden = false;
  }
  returnBorrowed() {
   for (const b of (this.borrowed || []).reverse()) { if (!b.parent) continue; b.parent.insertBefore(b.node, b.next && b.next.parentNode === b.parent ? b.next : null); b.node.hidden = b.hidden; }
   this.borrowed = [];
  }

  // ---- for the toolbar and panels (editor3d-ui.js)
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(type, detail = {}) { let handled = false; for (const fn of this.listeners) if (fn(type, detail) === true) handled = true; return handled; }
  api() {
   const ed = this.editor, self = this;
   return {
    editor: ed,
    view: () => ed.view,
    // tools the editor has: [{value, label, group}]
    tools: () => [...ed.$('tool').options].map((o) => ({ value: o.value, label: o.textContent, group: o.parentElement?.tagName === 'OPTGROUP' ? o.parentElement.label : '' })),
    tool: () => ed.$('tool').value,
    setTool(value) { const select = ed.$('tool'); if (select.value !== value) { select.value = value; select.dispatchEvent(new Event('change', { bubbles: true })); } },
    mode: () => self.mode,
    setMode(mode) { self.mode = mode === 'tool' ? 'tool' : 'view'; self.root.dataset.mode = self.mode; if (self.mode !== 'tool') { ed.view?.hidePlacement(); self.previewKey = null; } else self.select(null); self.emit('mode'); },
    selected: () => self.selected,
    clearSelection: () => self.select(null),
    // can the chosen tool be used on the 3D scene (else it is used on the 2D map)
    usableIn3D: (value) => ed.usableIn3D(value),
    // registered models: load every kind (resolves when the lists are in), search by name, choose one as the tool
    loadModels() { ed.openAllAssetGroups(); return ed.allGroupsJob || Promise.resolve(); },
    models(query = '', limit = 24) {
     const A = window.EduAssets, needle = String(query).trim().toLocaleLowerCase();
     return (A?.list?.() || []).filter((item) => item.glb && !item.indoorOnly && !item.id.startsWith('builtin:') && (!needle || [item.name, item.englishName, item.libraryGroup].join(' ').toLocaleLowerCase().includes(needle))).slice(0, limit).map((item) => ({ id: item.id, name: item.name, group: item.libraryGroup || '' }));
    },
    useModel(id) {
     const select = ed.$('tool'), value = 'asset:' + id, spec = window.EduAssets?.get(id);
     if (!spec) return false;
     if (![...select.options].some((o) => o.value === value)) { const option = document.createElement('option'); option.value = value; option.textContent = '현재 선택 · ' + spec.name; (ed.assetGroup || select).append(option); }
     if (select.value !== value) { select.value = value; select.dispatchEvent(new Event('change', { bubbles: true })); }
     return true;
    },
    modelName: (id) => window.EduAssets?.get(id)?.name || '',
    rotate: (step) => self.turn(step),
    // a part of the page's map editor (menuPanel('base'|'process')), moved into a panel while it is shown there
    menuPanel: (id) => ed.menuPanels?.[id] || null,
    borrow: (node, host) => self.borrow(node, host),
    returnBorrowed: () => self.returnBorrowed(),
    // the line being drawn by a line tool (rivers, …): points so far, finish, give up
    draftPoints: () => ed.riverDraft?.points?.length || 0,
    finishDraft() { try { ed.finishRiver(); } catch (e) { ed.notice(window.EduMessages?.explain?.(e, { role: 'teacher' }) || String(e.message || e), true); } self.previewKey = null; },
    cancelDraft() { ed.cancelRiver(true); self.previewKey = null; },
    // why the ghost under the pointer is red (or a hint about it), '' when nothing to say
    previewNote: () => (self.noteTool === ed.$('tool').value ? self.previewNote || '' : ''),
    big2D: (on) => self.big2D(on),
    isBig: () => Boolean(self.isBig),
    edgeScroll: () => self.settings.edgeScroll,
    setEdgeScroll: (on) => self.setEdgeScroll(on),
    check: (id) => Boolean(ed.$(id)?.checked),
    setCheck(id, on) { const box = ed.$(id); if (box && box.checked !== Boolean(on)) { box.checked = Boolean(on); box.dispatchEvent(new Event('change', { bubbles: true })); } },
    undo() { try { ed.undo(); } catch (e) { ed.notice(String(e.message || e), true); } },
    redo() { try { ed.redo(); } catch (e) { ed.notice(String(e.message || e), true); } },
    canUndo: () => !ed.$('undo').disabled,
    canRedo: () => !ed.$('redo').disabled,
    walk: (on) => ed.toggleWalkMode(on),
    walking: () => Boolean(ed.walkMode),
    resetCamera: () => ed.view?.freeReset(),
    say: (text, error) => self.say(text, error),
    exit: () => self.close(),
    on: (fn) => self.on(fn),
    dock: self.dock,
   };
  }
 }

 // Desktop (a wide window with WebGL): the full-screen 3D editor is the way in. The map editor card starts
 // folded to a launcher (map thumbnail, readiness, the 3D button); the full card (map base, rivers,
 // observation processes, the 2D tools) opens with one press. Narrow windows and no WebGL: the card as before.
 function attach(root, editor) {
  if (!editor || editor.e3d) return editor?.e3d;
  const e3d = editor.e3d = new Editor3D(editor);
  const open = () => { if (e3d.open()) window.EduEditor3DUI?.mount(e3d); };
  const bar = root.querySelector('.editor-menu-bar') || root;
  const button = el('button', 'e3d-enter', '🧭 3D로 편집', { type: 'button', title: '지도를 화면 가득 3D로 보며 편집해요' });
  button.addEventListener('click', open);
  bar.insertBefore(button, bar.querySelector('.editor-menu-fill')?.nextSibling || null);

  const launcher = el('section', 'e3d-launcher', null, { 'aria-label': '지도 편집' });
  const text = el('div', 'e3d-launcher-text');
  const heading = el('h3', null, '지도 편집');
  const lead = el('p', null, '지도를 화면 가득 3D로 보며 길을 긋고, 건물과 수업 장소를 놓고, 땅을 다듬어요.');
  const state = el('p', 'e3d-launcher-state', '');
  const actions = el('div', 'e3d-launcher-actions');
  const go = el('button', 'primary e3d-launch', '🧭 3D로 지도 편집하기', { type: 'button' });
  const unfold = el('button', 'e3d-unfold', '기존 편집 화면 펼치기', { type: 'button', 'aria-expanded': 'false' });
  const note = el('p', 'fineprint', '지도 바탕, 길, 건물, 땅, 하천·지형, 수업 장소, 관찰 과정을 모두 3D 화면에서 편집해요. 기존 편집 화면도 그대로 쓸 수 있어요.');
  actions.append(go, unfold);
  text.append(heading, lead, state, actions, note);
  const thumb = el('canvas', 'e3d-launcher-map', null, { width: '360', height: '360', role: 'img', 'aria-label': '지금 지도 미리보기' });
  launcher.append(text, thumb);
  root.prepend(launcher);
  go.addEventListener('click', open);
  thumb.addEventListener('click', open);

  let folded = true;
  const wide = () => Boolean(editor.view) && window.innerWidth >= 1100;
  const layout = () => {
   const on = wide();
   launcher.hidden = !on;
   button.hidden = !on;
   root.classList.toggle('e3d-folded', on && folded);
   unfold.textContent = folded ? '기존 편집 화면 펼치기' : '기존 편집 화면 접기';
   unfold.setAttribute('aria-expanded', String(!folded));
  };
  unfold.addEventListener('click', () => { folded = !folded; layout(); if (!folded) editor.render(); });
  e3d.fold = (on) => { folded = Boolean(on); layout(); };
  // thumbnail and state follow the editor's own drawing
  const refresh = () => {
   if (launcher.hidden) return;
   const ctx = thumb.getContext('2d');
   ctx.clearRect(0, 0, thumb.width, thumb.height);
   ctx.drawImage(editor.canvas, 0, 0, thumb.width, thumb.height);
   const badge = editor.$('readiness-badge')?.textContent?.trim(), summary = editor.$('summary')?.textContent?.trim();
   state.textContent = [badge, summary].filter(Boolean).join(' · ');
  };
  const draw = editor.draw.bind(editor);
  let hadView = Boolean(editor.view);
  editor.draw = (...args) => { const out = draw(...args); if (Boolean(editor.view) !== hadView) { hadView = Boolean(editor.view); layout(); } refresh(); return out; }; // (the 3D view may come late)
  layout();
  window.addEventListener('resize', layout);
  // the preview's view is made on the first render: look again a little later
  setTimeout(() => { layout(); refresh(); }, 1500);
  return e3d;
 }

 window.EduEditor3D = { attach, Editor3D };
})();
