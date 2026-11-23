/*
 * PicoRender: draws one board (a PicoEngine world) on a canvas. The student screen and the studio's test play
 * use this same file, so the teacher sees what the students will see.
 *
 * Look ("하늘 픽셀"): a sky-blue board with crisp stepped clouds, grass on top of the ground and warm earth below,
 * white blocks with a charcoal edge, signal orange only for things that act (switches, gates, the "나" marker).
 * Everything is drawn in engine units (1 cell = PicoEngine.CELL); the caller sets the canvas transform.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./engine'));
  else root.PicoRender = factory(root.PicoEngine);
}(typeof self !== 'undefined' ? self : this, function (E) {
  'use strict';

  const COLORS = {
    skyTop: '#cfe7fd',
    skyBottom: '#e6f3ff',
    cloud: '#ffffff',
    cloudShade: 'rgba(255,255,255,0.65)',
    cloudBase: 'rgba(35,38,41,0.04)',
    ink: '#232629',
    secondary: '#5c6066',
    muted: '#989ea4',
    orange: '#ff5e24',
    orangeSoft: '#ffb08f',
    grass: '#5fd068',
    grassDark: '#2f9a45',
    earth: '#8a5524',
    earthDark: '#6c3200',
    plank: '#c98a4b',
    white: '#ffffff',
    fixed: '#e3f1fe',
    stone: '#c9d3dc',
    ok: '#2f9a45',
    bad: '#f4352f',
  };
  const PLAYER_COLORS = ['#f43f5e', '#60a5fa', '#4ade80', '#facc15', '#c084fc', '#22d3ee'];
  const FONT = '"Pretendard Variable", "Pretendard", -apple-system, "Segoe UI", "Malgun Gothic", sans-serif';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /**
   * Text that has to fit inside one cell: one or two characters on one line, three or more on two lines
   * (학교/에, 갑니/다), numbers and symbols (up to 4) on one line. The largest size that fits is used.
   */
  function splitWord(text) {
    const chars = Array.from(String(text));
    const plain = /^[\x21-\x7e]+$/.test(text);
    if (chars.length >= 3 && !(plain && chars.length <= 4)) {
      const first = chars.length === 5 ? 2 : Math.ceil(chars.length / 2);
      return [chars.slice(0, first).join(''), chars.slice(first).join('')];
    }
    return [String(text)];
  }
  const wordLines = (text) => splitWord(text).length;
  function fitText(ctx, text, maxW, areaH, maxSize) {
    const lines = splitWord(text);
    let size = Math.min(maxSize, Math.floor(areaH / lines.length));
    for (; size > 6; size -= 0.5) {
      ctx.font = `800 ${size}px ${FONT}`;
      if (Math.max(...lines.map((l) => ctx.measureText(l).width)) <= maxW) break;
    }
    ctx.font = `800 ${size}px ${FONT}`;
    return { lines, size };
  }
  function drawFitText(ctx, text, cx, cy, maxW, areaH, maxSize, outline) {
    const { lines, size } = fitText(ctx, text, maxW, areaH, maxSize);
    lines.forEach((l, k) => {
      const ly = cy + (k - (lines.length - 1) / 2) * size;
      if (outline) { ctx.lineWidth = 3; ctx.strokeStyle = outline; ctx.strokeText(l, cx, ly, maxW + 2); }
      ctx.fillText(l, cx, ly, maxW + 2);
    });
    return lines.length;
  }

  // ---------------------------------------------------------------- sky
  // A stepped cloud on an 8-unit grid (225 x 160 box): flat bottom, one off-centre peak.
  const CLOUD = [[0, 120], [16, 120], [16, 104], [40, 104], [40, 80], [72, 80], [72, 64], [96, 64], [96, 40], [136, 40],
    [136, 64], [160, 64], [160, 80], [184, 80], [184, 104], [208, 104], [208, 120], [225, 120], [225, 160], [0, 160]];
  // where the clouds sit, as fractions of the board (they stay behind everything)
  const CLOUDS = [[0.04, 0.10, 0.20], [0.40, 0.22, 0.15], [0.70, 0.06, 0.22], [0.88, 0.34, 0.13]];

  function cloudPath(ctx, x, y, s) {
    ctx.beginPath();
    CLOUD.forEach(([cx, cy], i) => (i ? ctx.lineTo(x + cx * s, y + cy * s) : ctx.moveTo(x + cx * s, y + cy * s)));
    ctx.closePath();
  }
  function drawSky(ctx, W, H) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, COLORS.skyTop);
    g.addColorStop(1, COLORS.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (const [fx, fy, fw] of CLOUDS) {
      const w = W * fw; const s = w / 225; const x = Math.round(W * fx); const y = Math.round(H * fy);
      ctx.fillStyle = COLORS.cloudBase; cloudPath(ctx, x, y + 8 * s, s); ctx.fill();
      ctx.fillStyle = COLORS.cloud; cloudPath(ctx, x, y, s); ctx.fill();
      ctx.fillStyle = COLORS.cloudShade; ctx.fillRect(x, y + 136 * s, 225 * s, 24 * s);
    }
  }

  // ---------------------------------------------------------------- tiles
  function isSolid(w, r, c) {
    if (r < 0 || r >= E.ROWS || c < 0 || c >= E.COLS) return false;
    const t = w.grid[r][c];
    return t === E.TILE.SOLID || t === E.TILE.CLIFF;
  }
  /** Ground: grass where the top is open to the sky, earth below, a few darker pixels so it reads as soil. */
  function drawGround(ctx, x, y, C, grassTop, seed) {
    ctx.fillStyle = COLORS.earth; ctx.fillRect(x, y, C, C);
    ctx.fillStyle = COLORS.earthDark;
    const d = 4;
    ctx.fillRect(x + ((seed * 7) % 5 + 1) * d, y + 14 + ((seed * 3) % 3) * d, d, d);
    ctx.fillRect(x + ((seed * 11) % 4 + 3) * d, y + 24 + ((seed * 5) % 2) * d, d, d);
    if (grassTop) {
      ctx.fillStyle = COLORS.grassDark; ctx.fillRect(x, y + 8, C, 4);
      // stepped fringe: a few 4-unit teeth hang below the grass
      ctx.fillRect(x + ((seed * 5) % 6) * d, y + 12, d, d);
      ctx.fillRect(x + ((seed * 3) % 4 + 4) * d, y + 12, d * 2, d);
      ctx.fillStyle = COLORS.grass; ctx.fillRect(x, y, C, 8);
    }
  }
  function drawTiles(ctx, w) {
    const C = E.CELL;
    for (let r = 0; r < E.ROWS; r += 1) {
      for (let c = 0; c < E.COLS; c += 1) {
        const t = w.grid[r][c];
        const x = c * C; const y = r * C;
        if (t === E.TILE.SOLID) {
          drawGround(ctx, x, y, C, !isSolid(w, r - 1, c), r * 31 + c);
        } else if (t === E.TILE.CLIFF) {
          drawGround(ctx, x, y, C, !isSolid(w, r - 1, c), r * 31 + c);
          ctx.strokeStyle = COLORS.earthDark; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(x, y + C); ctx.lineTo(x + C, y); ctx.stroke();
        } else if (t === E.TILE.ONEWAY) {
          ctx.fillStyle = COLORS.plank; ctx.fillRect(x, y + E.ONEWAY_TOP, C, 6);
          ctx.fillStyle = COLORS.earthDark; ctx.fillRect(x, y + E.ONEWAY_TOP + 6, C, 2);
          ctx.fillRect(x + C - 2, y + E.ONEWAY_TOP, 2, 6);
        }
      }
    }
  }

  // ---------------------------------------------------------------- things on the board
  function drawSockets(ctx, w) {
    const C = E.CELL;
    for (const s of w.sockets) {
      const x = s.cx * C; const y = s.cy * C;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      roundRect(ctx, x + 2, y + 2, C - 4, C - 4, 6); ctx.fill();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = s.filled >= 0 ? COLORS.ok : COLORS.ink;
      ctx.lineWidth = 2;
      roundRect(ctx, x + 2, y + 2, C - 4, C - 4, 6); ctx.stroke();
      ctx.restore();
      if (s.filled < 0 && (s.hidden || s.token)) {
        ctx.fillStyle = s.hidden ? COLORS.orange : COLORS.muted;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (s.hidden) { ctx.font = `800 20px ${FONT}`; ctx.fillText('?', x + C / 2, y + C / 2 + 1, C - 8); }
        else drawFitText(ctx, s.token, x + C / 2, y + C / 2, C - 8, C - 8, 16);
      }
    }
  }

  // pressed: flat and green with a check; up: a raised orange button with an arrow
  function drawSwitches(ctx, w) {
    for (const sw of w.switches) {
      ctx.fillStyle = COLORS.ink; ctx.fillRect(sw.x - 2, sw.y + sw.h - 3, sw.w + 4, 3);
      if (sw.pressed) {
        ctx.fillStyle = COLORS.ok; roundRect(ctx, sw.x + 2, sw.y + sw.h - 7, sw.w - 4, 5, 2); ctx.fill();
        ctx.fillStyle = COLORS.ink; ctx.font = `800 9px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.fillText('✓', sw.x + sw.w / 2, sw.y + sw.h - 8);
      } else {
        ctx.fillStyle = COLORS.orange; roundRect(ctx, sw.x + 2, sw.y, sw.w - 4, sw.h - 3, 4); ctx.fill();
        ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = COLORS.white; ctx.beginPath();
        ctx.moveTo(sw.x + sw.w / 2, sw.y + 2); ctx.lineTo(sw.x + sw.w / 2 + 4, sw.y + 7); ctx.lineTo(sw.x + sw.w / 2 - 4, sw.y + 7); ctx.closePath(); ctx.fill();
      }
    }
  }

  // open: a dark doorway with an orange frame and "출구"; shut: a white door with a padlock
  function drawExit(ctx, ex, open) {
    const r = Math.min(ex.w / 2, 14);
    const arch = () => {
      ctx.beginPath();
      ctx.moveTo(ex.x, ex.y + ex.h);
      ctx.lineTo(ex.x, ex.y + r);
      ctx.arcTo(ex.x, ex.y, ex.x + r, ex.y, r);
      ctx.arcTo(ex.x + ex.w, ex.y, ex.x + ex.w, ex.y + r, r);
      ctx.lineTo(ex.x + ex.w, ex.y + ex.h);
      ctx.closePath();
    };
    if (open) {
      ctx.fillStyle = COLORS.ink; arch(); ctx.fill();
      ctx.strokeStyle = COLORS.orange; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = COLORS.white; ctx.font = `800 13px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('출구', ex.x + ex.w / 2, ex.y + ex.h / 2, ex.w - 4);
    } else {
      ctx.fillStyle = COLORS.white; arch(); ctx.fill();
      ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2; ctx.stroke();
      const lx = ex.x + ex.w / 2; const ly = ex.y + ex.h / 2;
      ctx.strokeStyle = COLORS.secondary; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(lx, ly - 5, 5, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = COLORS.secondary; roundRect(ctx, lx - 8, ly - 4, 16, 12, 2); ctx.fill();
      ctx.fillStyle = COLORS.white; ctx.fillRect(lx - 1, ly - 1, 2, 5);
    }
  }

  // gates shrink from the bottom as they open (height x (1 - progress))
  function drawDoors(ctx, w) {
    for (const d of w.doors) {
      const h = d.h * (1 - d.progress);
      if (h <= 0.5) continue;
      ctx.fillStyle = COLORS.orange; ctx.fillRect(d.x, d.y, d.w, h);
      ctx.fillStyle = COLORS.orangeSoft;
      for (let yy = d.y + 6; yy < d.y + h - 3; yy += 10) ctx.fillRect(d.x, yy, d.w, 4);
      ctx.strokeStyle = COLORS.ink; ctx.lineWidth = 2; ctx.strokeRect(d.x + 1, d.y + 1, d.w - 2, h - 2);
    }
  }

  function badge(ctx, b, fill, mark) {
    ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(b.x + b.w - 5, b.y + 5, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLORS.white; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = COLORS.white; ctx.font = `800 10px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(mark, b.x + b.w - 5, b.y + 5.5);
  }

  /**
   * Blocks: white with a charcoal edge and a 3-unit lip (they can be pushed); problem parts that never move are
   * pale and flat; heavy blocks are charcoal with white text; a correct block gets a green edge and check.
   */
  function drawBlock(ctx, b) {
    const wrong = !b.locked && b.wrongAt >= 0;
    const lip = b.fixed ? 0 : 3;
    ctx.save();
    const face = b.heavy ? COLORS.ink : b.fixed ? COLORS.fixed : b.text === '' ? COLORS.stone : COLORS.white;
    const edge = wrong ? COLORS.bad : b.locked && !b.fixed ? COLORS.ok : COLORS.ink;
    // the lip sits inside the block's own box so pushing contact looks exact
    ctx.fillStyle = edge; roundRect(ctx, b.x, b.y, b.w, b.h, 6); ctx.fill();
    ctx.fillStyle = face; roundRect(ctx, b.x + 2, b.y + 2, b.w - 4, b.h - 4 - lip, 4); ctx.fill();
    if (wrong) { ctx.strokeStyle = COLORS.bad; ctx.lineWidth = 3; roundRect(ctx, b.x + 1.5, b.y + 1.5, b.w - 3, b.h - 3, 5); ctx.stroke(); }
    if (b.heavy) {
      // hatching so "heavy" also reads without colour
      ctx.save(); roundRect(ctx, b.x + 2, b.y + 2, b.w - 4, b.h - 4 - lip, 4); ctx.clip();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)'; ctx.lineWidth = 3;
      for (let o = -b.h; o < b.w; o += 9) { ctx.beginPath(); ctx.moveTo(b.x + o, b.y + b.h); ctx.lineTo(b.x + o + b.h, b.y); ctx.stroke(); }
      ctx.restore();
    }
    const textColor = b.heavy ? COLORS.white : COLORS.ink;
    const midY = b.y + (b.h - lip) / 2;
    ctx.fillStyle = textColor; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (b.text !== '') {
      const label = b.heavy && wordLines(b.text) === 1; // two-line words drop the "무거움" mark to keep the text large
      const cy = label ? b.y + 12 : midY;
      drawFitText(ctx, b.text, b.x + b.w / 2, cy, b.w - 6, label ? 18 : 24, 16, null);
    } else {
      ctx.fillStyle = COLORS.secondary; ctx.fillRect(b.x + 8, b.y + 9, 6, 3); ctx.fillRect(b.x + 17, b.y + 15, 6, 3);
    }
    if (b.heavy && (b.text === '' || wordLines(b.text) === 1)) {
      ctx.fillStyle = COLORS.white; ctx.font = `800 8px ${FONT}`; ctx.textBaseline = 'alphabetic';
      ctx.fillText('무거움', b.x + b.w / 2, b.y + b.h - lip - 4);
    }
    if (b.locked && !b.fixed) badge(ctx, b, COLORS.ok, '✓');
    else if (wrong) badge(ctx, b, COLORS.bad, '✗');
    ctx.restore();
  }

  // ---------------------------------------------------------------- characters
  /** The top of a character, or of the block it carries over its head (the name goes above that). */
  const headTop = (p) => (p.carrying >= 0 ? p.y - E.BLOCK : p.y);
  const shortName = (n) => { const s = n || ''; return s.length > 6 ? `${s.slice(0, 6)}…` : s; };
  /** Name labels that would overlap (characters standing close together) are lifted one line each. */
  function placeNameLabels(ctx, players, labelPx, mySlot) {
    ctx.save();
    ctx.font = `800 ${labelPx}px ${FONT}`;
    // my label also carries the "나" arrow above it, so it takes more height
    const items = players.map((p) => {
      const w = ctx.measureText(shortName(p.name)).width + 4;
      const cx = p.x + p.w / 2;
      const h = (mySlot !== null && mySlot !== undefined && p.slot === mySlot) ? labelPx * 2 + 14 : labelPx + 2;
      return { p, left: cx - w / 2, right: cx + w / 2, y: headTop(p) - 4, h };
    }).sort((a, b) => a.left - b.left);
    ctx.restore();
    const placed = [];
    const out = new Map();
    for (const it of items) {
      let y = it.y;
      for (let guard = 0; guard <= players.length; guard += 1) {
        const hit = placed.find((o) => o.left < it.right && it.left < o.right && o.y - o.h < y && y - it.h < o.y);
        if (!hit) break;
        y = hit.y - hit.h; // sit right above the label it would cover
      }
      placed.push({ ...it, y });
      out.set(it.p.slot, y);
    }
    return out;
  }

  function drawPlayer(ctx, p, labelPx, labelY, mine) {
    const color = PLAYER_COLORS[((Number(p.color) || 0) % 6 + 6) % 6];
    ctx.save();
    ctx.globalAlpha = p.active === false ? 0.38 : 1;
    ctx.fillStyle = mine ? COLORS.orange : COLORS.ink; roundRect(ctx, p.x, p.y, p.w, p.h, 8); ctx.fill();
    const t = mine ? 3 : 2;
    ctx.fillStyle = color; roundRect(ctx, p.x + t, p.y + t, p.w - 2 * t, p.h - 2 * t, 6); ctx.fill();
    // a hard-edged highlight, no blur
    ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(p.x + t + 2, p.y + t + 2, 3, 6);
    // eyes look the way the character faces
    const dir = p.facing >= 0 ? 1 : -1;
    const ex = p.x + p.w / 2 + dir * 4;
    ctx.fillStyle = COLORS.white; ctx.fillRect(ex - 6, p.y + 7, 5, 7); ctx.fillRect(ex + 1, p.y + 7, 5, 7);
    ctx.fillStyle = COLORS.ink; ctx.fillRect(ex - 5 + (dir > 0 ? 2 : 0), p.y + 9, 2, 4); ctx.fillRect(ex + 2 + (dir > 0 ? 2 : 0), p.y + 9, 2, 4);
    // name: charcoal on a white halo, readable over sky, grass and earth
    const name = shortName(p.name);
    ctx.font = `800 ${labelPx}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    const cx = p.x + p.w / 2;
    const ny = labelY === undefined ? headTop(p) - 4 : labelY;
    ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, labelPx * 0.3); ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    if (name) { ctx.strokeText(name, cx, ny); ctx.fillStyle = COLORS.ink; ctx.fillText(name, cx, ny); }
    if (mine) {
      const ay = ny - labelPx - 2;
      ctx.fillStyle = COLORS.orange; ctx.strokeStyle = COLORS.white; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx - 6, ay - 8); ctx.lineTo(cx + 6, ay - 8); ctx.lineTo(cx, ay + 1); ctx.closePath(); ctx.stroke(); ctx.fill();
      ctx.font = `800 ${labelPx}px ${FONT}`; ctx.lineWidth = Math.max(3, labelPx * 0.3);
      ctx.strokeStyle = 'rgba(255,255,255,0.95)'; ctx.strokeText('나', cx, ay - 10); ctx.fillStyle = COLORS.orange; ctx.fillText('나', cx, ay - 10);
    }
    ctx.restore();
  }

  /**
   * Draw a whole world. opts.mySlot marks "my" character; opts.labelPx is the name size in engine units
   * (the caller keeps it readable on small screens).
   */
  function drawWorld(ctx, w, opts = {}) {
    const W = E.COLS * E.CELL; const H = E.ROWS * E.CELL;
    const mySlot = opts.mySlot === undefined ? null : opts.mySlot;
    drawSky(ctx, W, H);
    drawTiles(ctx, w);
    drawSockets(ctx, w);
    drawSwitches(ctx, w);
    drawExit(ctx, E.exitRect(w), w.exitOpen);
    drawDoors(ctx, w);
    for (const b of w.blocks) drawBlock(ctx, b);
    const labelPx = opts.labelPx || 12;
    const labelY = placeNameLabels(ctx, w.players, labelPx, mySlot);
    for (const p of w.players) drawPlayer(ctx, p, labelPx, labelY.get(p.slot), mySlot !== null && p.slot === mySlot);
  }

  return { COLORS, PLAYER_COLORS, FONT, drawWorld, drawSky, drawTiles, drawBlock, drawPlayer, placeNameLabels, roundRect, splitWord, fitText, drawFitText, shortName };
}));
