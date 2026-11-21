// Which stages a run counts, from the shell's start info `config` (set by the teacher in the app).
// Plain JS (see assignment.d.ts) so `node --test` can run it without a build.
//
//   config.stages: ["stage_01_neighborhood", ...]   or   config.stage: "stage_01_neighborhood"
//
// Unknown ids are ignored. Nothing valid → every counted stage (the game's default).

/**
 * @param {unknown} config start info config (any JSON object, or nothing)
 * @param {string[]} countedIds every stage id that can count for the result, in catalogue order
 * @returns {{ ids: string[], assigned: boolean }}
 */
export function pickStages(config, countedIds) {
  const wanted = new Set();
  if (config && typeof config === 'object' && !Array.isArray(config)) {
    const { stages, stage } = /** @type {{ stages?: unknown, stage?: unknown }} */ (config);
    if (Array.isArray(stages)) for (const id of stages) if (typeof id === 'string') wanted.add(id);
    if (typeof stage === 'string') wanted.add(stage);
  }
  const ids = countedIds.filter((id) => wanted.has(id));
  return ids.length > 0 ? { ids, assigned: true } : { ids: [...countedIds], assigned: false };
}
