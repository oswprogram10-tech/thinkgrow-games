import type { StageData, UpgradeCard } from '../types/game';
export const UPGRADE_CARDS_POOL: UpgradeCard[];
export function isCardRelevant(card: UpgradeCard, stage: StageData): boolean;
export function getRandomUpgrades(count?: number, rng?: () => number, stage?: StageData): UpgradeCard[];
