// In-page confirmation (window.confirm does not work in the sandbox). The safe button gets focus.
import React, { useRef } from 'react';
import { useDialogFocus } from './useDialogFocus';

interface ConfirmDialogProps {
  isOpen: boolean;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  message,
  confirmLabel,
  cancelLabel = '취소',
  onConfirm,
  onCancel,
}) => {
  const boxRef = useRef<HTMLDivElement | null>(null);
  useDialogFocus(isOpen, boxRef);

  if (!isOpen) return null;

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onCancel();
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-4" onKeyDown={onKeyDown}>
      <div
        ref={boxRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-dialog-message"
        className="tg-panel max-w-sm w-full p-6 text-center"
      >
        <p id="confirm-dialog-message" className="text-base font-extrabold text-[var(--tg-ink)] leading-relaxed mb-5">
          {message}
        </p>
        <div className="flex gap-3">
          <button
            data-autofocus
            onClick={onCancel}
            className="tk tk-white flex-1 min-h-11 px-4 py-2.5 font-extrabold text-sm"
          >
            {cancelLabel}
          </button>
          <button
            onClick={onConfirm}
            className="tk tk-danger flex-1 min-h-11 px-4 py-2.5 font-extrabold text-sm"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
