import type { UpgradeCard } from '../types/game';
export const UPGRADE_CARDS_POOL: UpgradeCard[];
export function getRandomUpgrades(count?: number, rng?: () => number): UpgradeCard[];
