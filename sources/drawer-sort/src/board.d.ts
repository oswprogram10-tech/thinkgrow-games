import type { ContainerSlotData, PlacedItemState, StageData } from './types/game';

export const DROP_MARGIN: number;
export function accepts(container: ContainerSlotData, item: StageData['items'][number]): boolean;
export function requiredItems(stage: StageData): StageData['items'];
export function findTargetContainer(stage: StageData, x: number, y: number): ContainerSlotData | null;
export function firstFreeSlot(itemsState: Record<string, PlacedItemState>, container: ContainerSlotData, exceptId?: string): number;
export function slotPosition(container: ContainerSlotData, index: number): { x: number; y: number };
export function placeInContainer(
  itemsState: Record<string, PlacedItemState>,
  stage: StageData,
  itemId: string,
  container: ContainerSlotData,
): { outcome: 'snapped' | 'wrong' | 'full'; next?: Record<string, PlacedItemState> };
export function isStageCleared(stage: StageData, itemsState: Record<string, PlacedItemState>): boolean;
export function starsFor(wrongDrops: number): 1 | 2;
