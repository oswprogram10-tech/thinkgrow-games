// Players' characters: four rigged, animated students (made with Meshy: concept image, image to 3D, auto rig, and
// its Idle_3, Casual_Walk and Wave_One_Hand clips; docs/plans/eduworld-3d-player-characters-2026-11-25.md).
// They come from the asset pack by path, as the built-in models do (EduAssets.fileHash); a pack without them, a
// model that does not load leaves the simple shapes the views drew before.
(function(root) {
  'use strict';
  const T = root.THREE;
  const FILES = Object.freeze([1, 2, 3, 4].map((n) => 'characters/players/ew3d-player-kid' + n + '-v1.glb'));
  const CLIPS = { idle: /^idle/i, walk: /walk/i, wave: /wave/i };
  // Model metres to game units: 1 unit is 1 m, as the rooms, the furniture, the library's people and the buildings
  // are, so the characters stand 1.36 to 1.42 tall. (They were drawn 1.65 times that, about 2.3, as tall as the
  // simple shapes before them: a desk came to their thighs and a room's 3-unit walls to 1.3 of them.)
  const SCALE = 1;
  // The walk clip covers about 1.1 m (1.1 units) a second: played faster or slower with the player's speed (up to 1.8
  // times; a player moves at Core.SPEED, faster than a walk, so the feet slide a little at full speed).
  const WALK_SPEED = 1.1;
  let loading = null, models = [];

  /** Loads the characters the pack has (once). Resolves with how many there are (0: draw the simple shapes). */
  function load() {
    if (loading) return loading;
    const L = root.EduGLBLoader, hashes = FILES.map((file) => root.EduAssets?.fileHash?.(file)).filter(Boolean);
    if (!L || !T || !hashes.length) return (loading = Promise.resolve(0));
    loading = Promise.all(hashes.map((hash) => L.loadHash(hash).catch((error) => { console.warn('EduWorld character not loaded:', error && error.message); return null; })))
      .then((list) => { models = list.filter((model) => model && model.animations.some((clip) => CLIPS.walk.test(clip.name)) && model.animations.some((clip) => CLIPS.idle.test(clip.name))); return models.length; });
    return loading;
  }

  /** The same character for a player every time (by id), spread over the ones there are. */
  function variant(id) {
    let h = 2166136261;
    for (const c of String(id)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
    return (h >>> 0) % Math.max(1, models.length);
  }

  /** A character for a player: `object` to add to a scene; `update(delta, speed)` each frame (speed in units/s);
   * `wave()` plays the wave once; `dispose()` takes it out (the model's geometry and materials are shared). */
  function create(id) {
    if (!models.length) return null;
    const L = root.EduGLBLoader, model = models[variant(id)], copy = L.cloneScene(model.scene);
    const object = new T.Group(), body = copy.scene;
    body.scale.setScalar(SCALE);
    object.add(body);
    object.userData.avatar = true;
    const mixer = new T.AnimationMixer(body), actions = {};
    for (const [name, pattern] of Object.entries(CLIPS)) {
      const clip = model.animations.find((c) => pattern.test(c.name));
      if (clip) actions[name] = mixer.clipAction(L.cloneClip(clip, copy.uuids));
    }
    // (held on its last pose as it ends, so idle fades in over it; let go, it would weigh nothing at once and the body
    // would blend toward its rest pose while idle fades in)
    if (actions.wave) { actions.wave.setLoop(T.LoopOnce, 1); actions.wave.clampWhenFinished = true; }
    let current = actions.idle, waving = false, moving = false, still = 0, pace = 0;
    current.play();
    const fade = (next) => { if (next === current) return; next.reset().play(); current.crossFadeTo(next, .25, false); current = next; };
    mixer.addEventListener('finished', (event) => { if (event.action === actions.wave && waving) { waving = false; fade(actions.idle); } });
    return {
      object,
      variant: variant(id),
      // (positions come in steps about ten times a second: the speed is smoothed, a walk starts above 0.45 units/s
      // and ends only after 0.15 s under 0.15, so a slow walk does not flick between walking and standing)
      update(delta, speed) {
        pace += (Math.min(speed, 12) - pace) * (1 - Math.exp(-10 * delta));
        if (pace > .45) { moving = true; still = 0; } else if (pace < .15 && moving && (still += delta) > .15) moving = false;
        if (moving && waving) waving = false;
        if (!waving) fade(moving ? actions.walk : actions.idle);
        if (actions.walk) actions.walk.timeScale = moving ? Math.max(.6, Math.min(1.8, pace / WALK_SPEED)) : 1;
        mixer.update(Math.min(delta, .1));
      },
      wave() { if (!actions.wave || waving) return; waving = true; fade(actions.wave); },
      playing() { return Object.keys(actions).find((name) => actions[name] === current) || null; },
      // (its bones' texture is its own; the geometry and materials are the loaded model's)
      dispose() { mixer.stopAllAction(); mixer.uncacheRoot(body); body.traverse((o) => o.skeleton?.dispose()); object.parent?.remove(object); }
    };
  }

  /** A name over another player's head: a sprite of its own (dispose its texture and material with the sprite). */
  function nameTag(name) {
    const canvas = root.document.createElement('canvas'), ctx = canvas.getContext('2d'), font = '700 28px sans-serif';
    ctx.font = font;
    const width = Math.max(96, Math.min(320, Math.ceil(ctx.measureText(name).width) + 28));
    canvas.width = width; canvas.height = 48;
    ctx.fillStyle = 'rgba(255,253,240,.92)'; ctx.fillRect(0, 0, width, 48);
    ctx.fillStyle = '#3f5a48'; ctx.font = font; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(name, width / 2, 25);
    const map = new T.CanvasTexture(canvas);
    map.encoding = T.sRGBEncoding;
    const sprite = new T.Sprite(new T.SpriteMaterial({ map, depthTest: false, depthWrite: false }));
    sprite.scale.set(1.6 * width / 160, .48, 1);
    sprite.userData.size = [sprite.scale.x, sprite.scale.y];
    sprite.renderOrder = 10;
    sprite.userData.nameTag = true;
    return sprite;
  }

  /** A name's size: its own (1), or smaller seen up close (over the shoulder: .3; a 1.4 tall character is seen from
   * about 2.8 away). */
  function tagSize(tag, k) { const [w, h] = tag.userData.size || [tag.scale.x, tag.scale.y]; tag.scale.set(w * k, h * k, 1); }

  root.EduAvatars = Object.freeze({ FILES, SCALE, load, ready: () => models.length > 0, count: () => models.length, variant, create, nameTag, tagSize });
})(typeof globalThis !== 'undefined' ? globalThis : this);
