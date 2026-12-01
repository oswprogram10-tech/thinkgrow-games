// Players' cameras (docs/plans/eduworld-3d-person-views-2026-11-26.md): over the shoulder of a character, or through
// its eyes. Students have these two; the teacher also has the view from above (view.js), which this leaves alone.
// `look` is one screen's camera: the way it looks (yaw, as players' heading: 0 faces +z) and up or down (pitch),
// how far behind the shoulder; the keys move along it (vector), dragging turns it (drag).
(function(root) {
  'use strict';
  const T = root.THREE;
  const MODES = Object.freeze(['top', 'shoulder', 'first']);
  // game units (a character is about 1.4 tall, 1 unit = 1 m): the eyes, the point the shoulder camera turns around,
  // how far right
  const EYE = 1.25, HEAD = 1.13, SHOULDER = .42;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function create(mode = 'shoulder') { return { mode: MODES.includes(mode) ? mode : 'shoulder', yaw: Math.PI, pitch: -.18, dist: 2.8, ready: false }; }

  /** A key's direction (map axes: x east, z south; ↑ is (0,-1)) as the screen sees it: ↑ goes the way it looks. */
  function vector(look, ix, iz) {
    if (!look || look.mode === 'top') return [ix, iz];
    const y = look.yaw, ahead = -iz, right = ix;
    return [Math.sin(y) * ahead - Math.cos(y) * right, Math.cos(y) * ahead + Math.sin(y) * right];
  }
  function drag(look, dx, dy) { look.yaw -= dx * .006; look.pitch = clamp(look.pitch - dy * .004, -1, .55); }
  function wheel(look, dy) { if (look.mode === 'shoulder') look.dist = clamp(look.dist * Math.exp(dy * .001), 1.6, 6); }

  /** Where the camera is and what it looks at, for a character standing at `p` ({x,y,z}). `block(from, to)` gives
   * the first thing between (0..1 along) or null: the shoulder camera comes in front of it. `room` (inside a
   * building): nearer (at most maxDist) and higher (lift), looking a little down over the character. */
  function pose(look, p, block, room = null) {
    const y = look.yaw, pt = look.pitch, flat = new T.Vector3(Math.sin(y), 0, Math.cos(y));
    const dir = new T.Vector3(Math.sin(y) * Math.cos(pt), Math.sin(pt), Math.cos(y) * Math.cos(pt));
    if (look.mode === 'first') {
      const eye = new T.Vector3(p.x, p.y + EYE, p.z).addScaledVector(flat, .15);
      return { position: eye, target: eye.clone().add(dir), fov: 72 };
    }
    const head = new T.Vector3(p.x, p.y + HEAD, p.z), right = new T.Vector3(-Math.cos(y), 0, Math.sin(y));
    const dist = room ? Math.min(look.dist, room.maxDist) : look.dist, lift = room ? room.lift : 0;
    const want = head.clone().addScaledVector(dir, -dist).addScaledVector(right, SHOULDER).add(new T.Vector3(0, .22 + lift, 0));
    let k = 1;
    if (block) { const hit = block(head, want); if (hit !== null) k = Math.max(.1, hit - .08); }
    return { position: head.clone().lerp(want, k), target: head.clone().addScaledVector(right, SHOULDER * .5 * k).addScaledVector(dir, 1.8), fov: 60 };
  }

  /** Boxes in the way of a camera: {x, z, w, d (full sizes), angle (radians about y), bottom, top}. Returns
   * block(from, to): how far along from→to the segment first enters one (0..1), or null. */
  function blocker(boxes) {
    return (a, b) => {
      let best = null;
      for (const box of boxes) {
        const c = Math.cos(-box.angle || 0), s = Math.sin(-box.angle || 0);
        // (into the box's own axes: the turn about y undone, as three.js turns by rotation.y)
        const lx = (x, z) => (x - box.x) * c + (z - box.z) * s, lz = (x, z) => -(x - box.x) * s + (z - box.z) * c;
        const ax = lx(a.x, a.z), az = lz(a.x, a.z), bx = lx(b.x, b.z), bz = lz(b.x, b.z), hw = box.w / 2, hd = box.d / 2;
        let t0 = 0, t1 = 1;
        for (const [p, q, h] of [[ax, bx - ax, hw], [az, bz - az, hd]]) {
          if (Math.abs(q) < 1e-9) { if (p < -h || p > h) { t0 = 2; break; } continue; }
          let u = (-h - p) / q, v = (h - p) / q; if (u > v) [u, v] = [v, u];
          t0 = Math.max(t0, u); t1 = Math.min(t1, v); if (t0 > t1) break;
        }
        if (t0 > t1 || t0 > 1) continue;
        const yAt = a.y + (b.y - a.y) * t0;
        if (yAt > box.top || yAt < box.bottom) continue;
        if (t0 <= 0) continue; // (the character is inside it: nothing to come in front of)
        if (best === null || t0 < best) best = t0;
      }
      return best;
    };
  }

  root.EduPersonCamera = Object.freeze({ MODES, EYE, create, vector, drag, wheel, pose, blocker });
})(typeof globalThis !== 'undefined' ? globalThis : this);
