// A modal window: role="dialog", focus moves in when it opens and back when it closes, Tab stays inside,
// Esc closes it when `onClose` is given.
import React, { useEffect, useRef } from 'react';
import { lastInputWasPointer } from '../utils/inputMode';

interface DialogProps {
  titleId: string;
  onClose?: () => void;
  /** Element to focus first (otherwise the first button). */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
  className?: string;
  overlayClassName?: string;
  children: React.ReactNode;
}

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export const Dialog: React.FC<DialogProps> = ({ titleId, onClose, initialFocusRef, className = '', overlayClassName = 'z-50', children }) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const before = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const box = boxRef.current;
    const first = initialFocusRef?.current ?? box?.querySelector<HTMLElement>(FOCUSABLE) ?? box;
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (!box) return;
      if (e.key === 'Escape' && closeRef.current) {
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = [...box.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
      if (items.length === 0) {
        e.preventDefault();
        return;
      }
      const head = items[0];
      const tail = items[items.length - 1];
      if (e.shiftKey && document.activeElement === head) {
        e.preventDefault();
        tail.focus();
      } else if (!e.shiftKey && document.activeElement === tail) {
        e.preventDefault();
        head.focus();
      } else if (!box.contains(document.activeElement)) {
        e.preventDefault();
        head.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      // Keyboard users get focus back on the opener; after a click it would only make Space press it again.
      if (before && document.contains(before) && !lastInputWasPointer()) before.focus();
      else if (document.activeElement instanceof HTMLElement && box?.contains(document.activeElement)) document.activeElement.blur();
    };
    // Runs once per opening (the parent mounts the dialog only while it is open).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 ${overlayClassName}`}>
      <div ref={boxRef} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1} className={`outline-none ${className}`}>
        {children}
      </div>
    </div>
  );
};
