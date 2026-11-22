import type { ContainerSlotData, PlacedItemState, StageData } from './types/game';

type Items = Record<string, PlacedItemState>;
export function accepts(container: ContainerSlotData, item: StageData['items'][number]): boolean;
export function requiredItems(stage: StageData): StageData['items'];
export function initialItems(stage: StageData): Items;
export function firstFreeSlot(itemsState: Items, container: ContainerSlotData, exceptId?: string): number;
export function placeInContainer(
  itemsState: Items,
  stage: StageData,
  itemId: string,
  container: ContainerSlotData,
): { outcome: 'snapped' | 'wrong' | 'full'; next?: Items };
export function unplace(itemsState: Items, itemId: string): Items;
export function isStageCleared(stage: StageData, itemsState: Items): boolean;
export function starsFor(wrongDrops: number): 1 | 2;
