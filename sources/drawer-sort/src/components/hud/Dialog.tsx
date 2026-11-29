// src/components/hud/Dialog.tsx
// One modal for every window of the game: drawn on document.body at the real screen size (never scaled
// with the 1920x1080 board), role="dialog" + aria-modal, everything behind it inert, focus moves in and
// stays inside, Esc closes it, and focus goes back where it was when it closes (see modalLayer.ts).
import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { useModalLayer } from './modalLayer';

interface DialogProps {
  labelledBy: string;
  onClose?: () => void;
  className?: string;
  /** Drawn over the dark backdrop but under the window (e.g. the confetti canvas). */
  behind?: React.ReactNode;
  children: React.ReactNode;
}

export const Dialog: React.FC<DialogProps> = ({ labelledBy, onClose, className = '', behind, children }) => {
  const layerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  useModalLayer(layerRef, panelRef, onClose);

  return createPortal(
    <div
      ref={layerRef}
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-4 animate-fadeIn"
      // A click on the dark backdrop keeps focus in the window.
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) e.preventDefault();
      }}
    >
      {behind}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`relative z-10 w-full max-h-[92vh] overflow-hidden flex flex-col outline-none ${className}`}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
};
