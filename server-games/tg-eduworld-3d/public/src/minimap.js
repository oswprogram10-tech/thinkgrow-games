// The minimap (docs/plans/eduworld-3d-person-views-2026-11-26.md): the town around the student, north up, drawn on a
// canvas from the map's own data (land, water, roads, buildings, the lesson's places); inside a building, the floor
// the student is on (rooms, walls, stairs, the way out, people to talk with). Over it: the student (an arrow the way
// they face, and the way the camera looks), the others, the goal. A press on it shows the whole map, and again back.
// view.js draws it about ten times a second (draw(view)).
(function(root) {
  'use strict';
  const M = root.EduMap, S = root.EduSpaces;
  const ROADS = { avenue: '#b7c0b2', alley: '#a9b2a6', sidewalk: '#ddd6c4', dirt: '#cdb592', deck: '#b8987a', stone: '#bdb8aa' };
  const SPAN = 90; // game units across the small map (the town around the student)
  const PX = 3;    // pixels a game unit on the town's base picture

  class Minimap {
    constructor(canvas) {
      this.canvas = canvas; this.ctx = canvas.getContext('2d'); this.big = false; this.base = null; this.baseKey = null;
      canvas.addEventListener('click', () => { this.big = !this.big; canvas.classList.toggle('big', this.big); canvas.setAttribute('aria-pressed', String(this.big)); this.size = null; });
    }
    // (the canvas's pixels follow its size on the page)
    fit() {
      const r = this.canvas.getBoundingClientRect(), dpr = Math.min(2, root.devicePixelRatio || 1), w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr));
      if (this.canvas.width !== w || this.canvas.height !== h) { this.canvas.width = w; this.canvas.height = h; }
      return { w, h, dpr };
    }
    // The town, once per map: land and water, roads with their kinds and widths, buildings, the lesson's models and places.
    townBase(world, lesson) {
      const key = [world.fingerprint, JSON.stringify((lesson.assets || []).map((a) => [a.x, a.z, a.assetId, a.rotation, a.scale, Boolean(root.EduAssets?.get(a.assetId))])), JSON.stringify(lesson.landmarks || []),
        JSON.stringify(lesson.features || []), JSON.stringify((lesson.interiors?.bindings || []).map((b) => b.instanceId))].join('|');
      if (this.baseKey === key) return this.base;
      const b = world.bounds, W = Math.ceil((b.maxX - b.minX) * PX), H = Math.ceil((b.maxZ - b.minZ) * PX);
      const c = root.document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
      const X = (x) => (x - b.minX) * PX, Z = (z) => (z - b.minZ) * PX;
      g.fillStyle = '#a9cdd0'; g.fillRect(0, 0, W, H);
      const t = world.terrain;
      g.fillStyle = '#dfe7cf';
      if (t) { for (let j = 0; j < t.depth; j++) for (let i = 0; i < t.width; i++) if (t.cells[j * t.width + i]) g.fillRect(i * M.CELL * PX, j * M.CELL * PX, M.CELL * PX + 1, M.CELL * PX + 1); }
      else g.fillRect(0, 0, W, H);
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const river of world.water?.rivers || []) { g.strokeStyle = '#a9cdd0'; g.lineWidth = river.width * PX; g.beginPath(); river.points.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z)))); g.stroke(); }
      for (const lake of world.water?.lakes || []) { g.fillStyle = '#a9cdd0'; g.beginPath(); g.arc(X(lake.x), Z(lake.z), lake.radius * PX, 0, Math.PI * 2); g.fill(); }
      for (const e of world.segments || []) {
        const pts = e.points && e.points.length >= 2 ? e.points : [e.a, e.b];
        g.strokeStyle = e.type === 'bridge' || e.type === 'ramp' ? '#c9bfa8' : ROADS[e.kind || 'avenue']; g.lineWidth = (e.width || 6.4) * PX;
        g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(X(p.x), Z(p.z)) : g.moveTo(X(p.x), Z(p.z)))); g.stroke();
      }
      g.fillStyle = '#c9c1ae';
      for (const h of world.buildings || []) g.fillRect(X(h.x - h.width / 2), Z(h.z - h.depth / 2), h.width * PX, h.depth * PX);
      for (const item of lesson.assets || []) {
        const spec = root.EduAssets?.get(item.assetId), c2 = spec?.collision; if (!c2 || c2.blocking === false) continue;
        const sc = item.scale || 1; g.save(); g.translate(X(item.x), Z(item.z)); g.rotate(-(item.rotation || 0) * Math.PI / 180);
        g.fillStyle = '#b9ae96'; g.fillRect(-c2.width * sc * PX / 2, -c2.depth * sc * PX / 2, c2.width * sc * PX, c2.depth * sc * PX); g.restore();
      }
      // the buildings one can go into: a warm mark at the door
      for (const bnd of S?.bindingList?.(lesson) || []) { const entry = S.resolve(lesson, bnd.instanceId); if (!entry) continue; g.fillStyle = '#e0a63c'; g.beginPath(); g.arc(X(entry.outside.x), Z(entry.outside.z), 1.4 * PX, 0, Math.PI * 2); g.fill(); }
      this.base = { canvas: c, bounds: b, places: (lesson.landmarks || []).filter((p) => !p.space) }; this.baseKey = key;
      return this.base;
    }
    draw(view) {
      const st = view.state, run = st?.run; if (!run || !view.world) return;
      const { w, h, dpr } = this.fit(), g = this.ctx;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, w, h);
      // (whom the arrow is: the one the camera is with, the student; the teacher's walking demo)
      const demo = view.personSubjectId === 'teacher_demo' || (st.actor.role === 'teacher' && run.teacherDemo?.active && !view.personSubjectId) ? run.teacherDemo : null;
      const self = demo ? { id: 'teacher_demo', heading: demo.heading } : (view.targets?.find((p) => p.id === view.personSubjectId) || view.targets?.find((p) => p.id === view.selfId));
      const at = (self && view.positions?.get(self.id)) || (demo ? { x: demo.x, z: demo.z } : self) || null;
      const inside = view.displaySpace && view.displaySpace !== 'outdoor';
      let toScreen;
      if (inside) {
        const entry = S?.bySpace?.(run.lesson, view.displaySpace), p = entry && S.floorProfile(entry, view.displayFloor);
        if (!p) return;
        const scale = Math.min(w / (p.width + 2), h / (p.depth + 2));
        toScreen = (x, z) => [w / 2 + x * scale, h / 2 + z * scale];
        this.floor(g, p, toScreen, scale, dpr);
      } else {
        const base = this.townBase(view.world, run.lesson), b = base.bounds;
        // the small map: SPAN units around the student; the big one: the whole town
        const whole = this.big || !at, span = whole ? Math.max(b.maxX - b.minX, b.maxZ - b.minZ) : SPAN, scale = Math.min(w, h) / span;
        const cx = whole ? (b.minX + b.maxX) / 2 : at.x, cz = whole ? (b.minZ + b.maxZ) / 2 : at.z;
        toScreen = (x, z) => [w / 2 + (x - cx) * scale, h / 2 + (z - cz) * scale];
        g.fillStyle = '#a9cdd0'; g.fillRect(0, 0, w, h);
        const [x0, z0] = toScreen(b.minX, b.minZ);
        g.imageSmoothingEnabled = true; g.drawImage(base.canvas, x0, z0, (b.maxX - b.minX) * scale, (b.maxZ - b.minZ) * scale);
        g.font = `600 ${Math.round(11 * dpr)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'bottom';
        for (const place of base.places) { const [x, y] = toScreen(place.x, place.z); if (x < -40 || y < -20 || x > w + 40 || y > h + 20) continue; g.fillStyle = '#6d805d'; g.beginPath(); g.arc(x, y, 3 * dpr, 0, Math.PI * 2); g.fill(); if (this.big || scale > 1.4) { g.fillStyle = '#3f4f3a'; g.fillText(place.name, x, y - 4 * dpr); } }
      }
      // the goal, the others, the student (or the one the camera is with) and the way the camera looks
      const goal = inside ? view.interiorGoal : (view.goal?.space ? null : view.goal);
      if (goal) { const [x, y] = toScreen(goal.x, goal.z); g.strokeStyle = '#d18a1c'; g.lineWidth = 2.5 * dpr; g.beginPath(); g.arc(x, y, 6 * dpr, 0, Math.PI * 2); g.stroke(); }
      for (const p of view.targets || []) {
        if (self && p.id === self.id) continue;
        if (inside && S.levelOf(p.floorId) !== S.levelOf(view.displayFloor)) continue;
        const q = view.positions?.get(p.id) || p, [x, y] = toScreen(q.x, q.z);
        g.fillStyle = '#3f7fb0'; g.strokeStyle = '#fff'; g.lineWidth = 1.5 * dpr; g.beginPath(); g.arc(x, y, 3.6 * dpr, 0, Math.PI * 2); g.fill(); g.stroke();
      }
      if (at) {
        const [x, y] = toScreen(at.x, at.z), heading = self?.heading ?? Math.PI, r = 7 * dpr;
        if (view.personActive && view.look) {
          const yaw = view.look.yaw, a = Math.atan2(Math.cos(yaw), Math.sin(yaw)); // (a canvas angle: x right, z down)
          g.fillStyle = 'rgba(232,120,60,.22)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, 26 * dpr, a - .55, a + .55); g.closePath(); g.fill();
        }
        g.save(); g.translate(x, y); g.rotate(Math.atan2(Math.cos(heading), Math.sin(heading)) + Math.PI / 2);
        g.fillStyle = '#e2563b'; g.strokeStyle = '#fff'; g.lineWidth = 2 * dpr; g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .72, r * .75); g.lineTo(0, r * .35); g.lineTo(-r * .72, r * .75); g.closePath(); g.fill(); g.stroke(); g.restore();
      }
      // north
      g.font = `700 ${Math.round(11 * dpr)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillStyle = '#2f3d2c'; g.fillText('N ↑', w / 2, 4 * dpr);
    }
    // a floor of a building: its rooms with their names, walls and tall furniture, the stairs, the way out, people
    floor(g, p, toScreen, scale, dpr) {
      g.fillStyle = '#efeadb'; g.fillRect(0, 0, this.canvas.width, this.canvas.height);
      const rect = (x, z, wd, dp, fill) => { const [a, b] = toScreen(x - wd / 2, z - dp / 2); g.fillStyle = fill; g.fillRect(a, b, wd * scale, dp * scale); };
      rect(0, 0, p.width, p.depth, '#dcd5bf');
      for (const box of p.boxes || []) if (box.solid && box.name !== 'floor') rect(box.x, box.z, box.width, box.depth, /^(wall-|inner-|door-)/.test(box.name) ? '#8f8a78' : '#bfb59c');
      if (p.stairs) { rect(p.stairs.x, p.stairs.z, p.stairs.width, p.stairs.depth, '#9fb7c6'); }
      g.font = `600 ${Math.round(10 * dpr)}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#4a5644';
      if ((p.rooms || []).length > 1) for (const room of p.rooms) { const [x, y] = toScreen(room.x, room.z); g.fillText(room.name || '', x, y); }
      if (p.exit) { const [x, y] = toScreen(p.exit.x, p.exit.z); g.fillStyle = '#e0a63c'; g.beginPath(); g.arc(x, y, 4 * dpr, 0, Math.PI * 2); g.fill(); }
      for (const o of p.objects || []) { const [x, y] = toScreen(o.x, o.z); g.fillStyle = o.kind === 'talk' ? '#9b6bb3' : '#6d805d'; g.beginPath(); g.arc(x, y, 3.2 * dpr, 0, Math.PI * 2); g.fill(); }
    }
  }

  root.EduMinimap = Minimap;
})(typeof globalThis !== 'undefined' ? globalThis : this);
