// Teacher settings that arrive in the shell start info (`config`). Plain JS (see config.d.ts) for `node --test`.
//
//   config.stages  array of stage ids to play, in that order (unknown ids are dropped; empty or missing = all)
//   config.cat     false = no cat; a number = seconds of no activity before the cat comes (clamped to 5..120);
//                  missing or true = each stage's own setting

export const CAT_MIN_SECONDS = 5;
export const CAT_MAX_SECONDS = 120;

/**
 * @param {unknown} config the `config` object of the start info
 * @param {string[]} allStageIds ids of every built-in stage
 * @returns {{ stageIds: string[], cat: false | number | null }}
 */
export function parseConfig(config, allStageIds) {
  const cfg = config && typeof config === 'object' && !Array.isArray(config) ? config : {};
  let stageIds = allStageIds.slice();
  if (Array.isArray(cfg.stages)) {
    const known = new Set(allStageIds);
    const picked = [];
    for (const id of cfg.stages) {
      if (typeof id === 'string' && known.has(id) && !picked.includes(id)) picked.push(id);
    }
    if (picked.length > 0) stageIds = picked;
  }
  let cat = null;
  if (cfg.cat === false) cat = false;
  else if (typeof cfg.cat === 'number' && Number.isFinite(cfg.cat)) {
    cat = Math.max(CAT_MIN_SECONDS, Math.min(CAT_MAX_SECONDS, Math.round(cfg.cat)));
  }
  return { stageIds, cat };
}
