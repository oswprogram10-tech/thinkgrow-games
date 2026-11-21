export const CAT_MIN_SECONDS: number;
export const CAT_MAX_SECONDS: number;
export function parseConfig(config: unknown, allStageIds: string[]): { stageIds: string[]; cat: false | number | null };
