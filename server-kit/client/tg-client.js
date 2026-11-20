// TgClient: the browser side of the server-game contract. A plain script (no modules):
//   <script src="tg-client.js"></script>
// The gateway puts window.ThinkgrowGame into the page (identity and the base path of
// this game session). Games run in a sandboxed iframe without cookies or storage, so:
//   - TgClient.url(path)         address that works under the gateway's long path prefix
//   - TgClient.fetch(path, opts) fetch that retries a few times on 503 (state is being restored)
//   - TgClient.sse(path, h)      EventSource that reconnects by itself (1, 2, 4, 8, 8... seconds)
//   - TgClient.socket(path, h)   WebSocket that reconnects by itself, same schedule
//   - TgClient.memory            localStorage-shaped store that lives only in this page
//   - TgClient.me                {role, display_name, actor_id} or null
// Reserved for later (plan 4-4): window.ThinkgrowGame.assets (asset packs), not used here.
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.TgClient = api.create(root);
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const BACKOFF_MS = [1000, 2000, 4000, 8000];

  function create(env) {
    const timers = {
      set: (fn, ms) => (env.setTimeout || setTimeout)(fn, ms),
      clear: (id) => (env.clearTimeout || clearTimeout)(id),
    };

    function game() {
      const g = env.ThinkgrowGame;
      return g && typeof g === 'object' ? g : null;
    }

    function url(path) {
      const p = String(path);
      if (/^[a-z][a-z0-9+.-]*:/i.test(p) || p.startsWith('//')) return p;
      const g = game();
      const rest = p.replace(/^\.?\/+/, '');
      if (g && typeof g.base_path === 'string') return g.base_path.replace(/\/+$/, '') + '/' + rest;
      return './' + rest;
    }

    function absoluteUrl(path, scheme) {
      const href = new URL(url(path), env.document ? env.document.baseURI : env.location.href).href;
      return scheme ? href.replace(/^http/, 'ws') : href;
    }

    function wait(ms) { return new Promise((resolve) => timers.set(resolve, ms)); }

    async function fetchWithRetry(path, options = {}, { retries = 5 } = {}) {
      let response;
      for (let attempt = 0; attempt <= retries; attempt += 1) {
        response = await env.fetch(url(path), { ...options, credentials: 'omit' });
        if (response.status !== 503) return response;
        await wait(1000);
      }
      return response;
    }

    /** Shared reconnect loop: connect() returns a handle with close(); onDrop is called by the transport. */
    function keepAlive(connect) {
      let stopped = false;
      let attempt = 0;
      let timer = null;
      let current = null;
      function schedule() {
        if (stopped || timer !== null) return;
        const delay = BACKOFF_MS[Math.min(attempt, BACKOFF_MS.length - 1)];
        attempt += 1;
        timer = timers.set(() => { timer = null; start(); }, delay);
      }
      function start() {
        if (stopped) return;
        current = connect({ opened() { attempt = 0; }, dropped() { current = null; schedule(); } });
      }
      start();
      return {
        close() {
          stopped = true;
          if (timer !== null) timers.clear(timer);
          timer = null;
          if (current) current.close();
          current = null;
        },
        get connection() { return current; },
      };
    }

    /**
     * @param {string} path
     * @param {{onopen?: Function, onmessage?: Function, onerror?: Function, on?: Object<string, Function>}} handlers
     *   `on` maps SSE event names to listeners.
     */
    function sse(path, handlers = {}) {
      return keepAlive((life) => {
        const source = new env.EventSource(url(path));
        let dropped = false;
        const drop = () => { if (dropped) return; dropped = true; try { source.close(); } catch { /* closed */ } life.dropped(); };
        source.onopen = () => { life.opened(); if (handlers.onopen) handlers.onopen(source); };
        source.onmessage = (event) => { if (handlers.onmessage) handlers.onmessage(event); };
        for (const [name, fn] of Object.entries(handlers.on || {})) source.addEventListener(name, fn);
        source.onerror = (event) => { if (handlers.onerror) handlers.onerror(event); drop(); };
        return { close() { dropped = true; source.close(); } };
      });
    }

    /**
     * @param {string} path
     * @param {{onopen?: Function, onmessage?: Function, onclose?: Function, onerror?: Function}} handlers
     * @returns {{send(data): boolean, close(), readonly isOpen: boolean}}
     */
    function socket(path, handlers = {}) {
      let ws = null;
      const handle = keepAlive((life) => {
        ws = new env.WebSocket(absoluteUrl(path, 'ws'));
        const mine = ws;
        let dropped = false;
        const drop = () => { if (dropped) return; dropped = true; if (ws === mine) ws = null; life.dropped(); };
        mine.onopen = () => { life.opened(); if (handlers.onopen) handlers.onopen(mine); };
        mine.onmessage = (event) => { if (handlers.onmessage) handlers.onmessage(event); };
        mine.onerror = (event) => { if (handlers.onerror) handlers.onerror(event); };
        mine.onclose = (event) => { if (handlers.onclose) handlers.onclose(event); drop(); };
        return { close() { dropped = true; try { mine.close(); } catch { /* closed */ } } };
      });
      return {
        send(data) {
          if (!ws || ws.readyState !== 1) return false;
          ws.send(data);
          return true;
        },
        close() { handle.close(); ws = null; },
        get isOpen() { return !!ws && ws.readyState === 1; },
      };
    }

    function createMemory() {
      const map = new Map();
      return {
        get length() { return map.size; },
        key(i) { return [...map.keys()][i] ?? null; },
        getItem(k) { return map.has(String(k)) ? map.get(String(k)) : null; },
        setItem(k, v) { map.set(String(k), String(v)); },
        removeItem(k) { map.delete(String(k)); },
        clear() { map.clear(); },
      };
    }

    return {
      url,
      fetch: fetchWithRetry,
      sse,
      socket,
      memory: createMemory(),
      get me() {
        const g = game();
        if (!g || typeof g.role !== 'string') return null;
        return { role: g.role, display_name: String(g.display_name || ''), actor_id: String(g.actor_id || '') };
      },
      BACKOFF_MS,
    };
  }

  return { create, createTgClient: create, BACKOFF_MS };
}));
