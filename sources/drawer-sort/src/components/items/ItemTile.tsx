// src/components/items/ItemTile.tsx
// One item as a card: its drawing and its name. Used on the workbench, inside drawers (compact) and as the
// copy that follows the finger while dragging (ghost).
import React from 'react';
import { ItemData } from '../../types/game';
import { ItemGraphic } from './ItemGraphic';

interface ItemTileProps {
  item: ItemData;
  /** Label of the drawer it is in, for screen readers. */
  placedIn?: string | null;
  compact?: boolean;
  selected?: boolean;
  /** The item is being dragged: this is the spot it came from. */
  lifted?: boolean;
  /** The copy that follows the pointer (not focusable, not announced). */
  ghost?: boolean;
  tilt?: number;
  float?: boolean;
  onPointerDown?: (e: React.PointerEvent) => void;
  onKeyDown?: (e: React.KeyboardEvent) => void;
}

export const ItemTile: React.FC<ItemTileProps> = ({
  item,
  placedIn,
  compact = false,
  selected = false,
  lifted = false,
  ghost = false,
  tilt = 0,
  float = false,
  onPointerDown,
  onKeyDown,
}) => {
  const interactive = !ghost;
  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : -1}
      aria-pressed={interactive ? selected : undefined}
      aria-label={interactive ? (placedIn ? `${item.name}, ${placedIn}에 있음` : item.name) : undefined}
      aria-hidden={ghost || undefined}
      data-item={item.item_id}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      // A tap selects (handled on pointerup); the click must not reach the drawer or workbench underneath.
      onClick={(e) => e.stopPropagation()}
      className={`item-tile relative flex flex-col items-center justify-end gap-1 rounded-2xl outline-none select-none transition-[opacity,box-shadow] duration-150 focus-visible:ring-4 focus-visible:ring-sky-600 ${
        compact ? 'item-compact px-1 pt-1 pb-0.5' : 'px-2 pt-2 pb-1.5'
      } ${selected ? 'ring-4 ring-sky-500 bg-sky-100/80' : ''} ${lifted ? 'opacity-25' : ''} ${
        ghost ? 'drop-shadow-2xl' : 'cursor-grab active:cursor-grabbing'
      }`}
      style={{ transform: tilt ? `rotate(${tilt}deg)` : undefined, touchAction: 'none' }}
    >
      <div className={`item-art ${float ? 'animate-float' : ''}`}>
        <ItemGraphic item={item} />
      </div>
      <span
        aria-hidden="true"
        className={`max-w-[7rem] text-center leading-tight font-black text-stone-900 bg-white/95 rounded-xl border border-stone-200 shadow-sm break-keep ${
          compact ? 'text-sm px-2 py-0.5' : 'text-base px-2.5 py-0.5'
        }`}
      >
        {item.name}
      </span>
    </div>
  );
};
