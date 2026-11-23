// src/components/hud/modalLayer.ts
// Windows and notices are drawn straight on document.body. The topmost one is the only part of the page
// that can be used: every other child of <body> (the game in #root, a window underneath) gets `inert`,
// so neither the mouse nor the keyboard reaches what is behind it. Esc and Tab are handled at the
// document, so they work even after a click on the dark backdrop has moved focus to <body>.
import { useEffect, useRef, RefObject } from 'react';

const layers: HTMLElement[] = [];
const madeInert = new Set<Element>();

function apply() {
  const top = layers[layers.length - 1];
  for (const child of Array.from(document.body.children)) {
    const shouldBeInert = !!top && child !== top && !child.contains(top);
    if (shouldBeInert && !(child as HTMLElement).inert) {
      (child as HTMLElement).inert = true;
      madeInert.add(child);
    } else if (!shouldBeInert && madeInert.has(child)) {
      (child as HTMLElement).inert = false;
      madeInert.delete(child);
    }
  }
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Make `layerRef` (a direct child of <body>) the topmost layer while mounted.
 * Focus moves in (to [data-autofocus], else the first control, else `panelRef`), Tab stays inside,
 * Esc calls `onEscape`, and focus goes back where it was afterwards.
 */
export function useModalLayer(
  layerRef: RefObject<HTMLElement>,
  panelRef: RefObject<HTMLElement>,
  onEscape?: () => void,
): void {
  const escRef = useRef(onEscape);
  escRef.current = onEscape;

  useEffect(() => {
    const layer = layerRef.current;
    const panel = panelRef.current;
    if (!layer || !panel) return undefined;
    const before = document.activeElement as HTMLElement | null;
    layers.push(layer);
    apply();
    const first = panel.querySelector<HTMLElement>('[data-autofocus]') ?? panel.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel).focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (layers[layers.length - 1] !== layer) return;
      if (e.key === 'Escape') {
        if (escRef.current) {
          e.preventDefault();
          e.stopImmediatePropagation();
          escRef.current();
        }
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...panel.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) {
        e.preventDefault();
        panel.focus();
        return;
      }
      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      const active = document.activeElement;
      const inside = !!active && panel.contains(active) && active !== panel;
      if (!inside) {
        e.preventDefault();
        (e.shiftKey ? lastItem : firstItem).focus();
      } else if (e.shiftKey && active === firstItem) {
        e.preventDefault();
        lastItem.focus();
      } else if (!e.shiftKey && active === lastItem) {
        e.preventDefault();
        firstItem.focus();
      }
    };
    // Capture phase: runs before the game's own keyboard handling.
    document.addEventListener('keydown', onKeyDown, true);

    return () => {
      document.removeEventListener('keydown', onKeyDown, true);
      const i = layers.lastIndexOf(layer);
      if (i >= 0) layers.splice(i, 1);
      apply();
      if (before && typeof before.focus === 'function' && document.contains(before)) before.focus();
    };
  }, [layerRef, panelRef]);
}
