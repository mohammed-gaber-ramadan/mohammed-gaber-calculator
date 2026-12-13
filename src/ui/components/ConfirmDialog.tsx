import { useEffect, useId, useRef, type RefObject } from 'react';

interface ConfirmDialogProps {
  open: boolean;
  /** The question, shown as the dialog's heading and accessible name. */
  message: string;
  confirmLabel: string;
  cancelLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
  /**
   * Where focus returns when the dialog closes. Defaults to whatever had focus when it opened; give the
   * opening control here too, because Safari does not focus a button when it is clicked.
   */
  returnFocusTo?: RefObject<HTMLElement | null>;
}

/**
 * A modal confirmation (A.4 #5, S-6 #7). A native <dialog> opened with showModal(), so focus moves in
 * (to Cancel, the first control and the safe choice) and stays inside until it closes; Esc cancels.
 * Focus then returns to the control that opened it (GR-4 #3).
 */
export function ConfirmDialog({
  open,
  message,
  confirmLabel,
  cancelLabel,
  onConfirm,
  onCancel,
  returnFocusTo,
}: ConfirmDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  const headingId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      opener.current = returnFocusTo?.current ?? document.activeElement;
      element.showModal();
    } else if (!open && element.open) {
      element.close();
    }
  }, [open, returnFocusTo]);

  // Return focus whenever the dialog closes, however it was closed.
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const restore = () => {
      const target = opener.current;
      opener.current = null;
      if (target instanceof HTMLElement && target.isConnected) target.focus();
    };
    element.addEventListener('close', restore);
    return () => {
      element.removeEventListener('close', restore);
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      className="dialog"
      aria-labelledby={headingId}
      onCancel={(event) => {
        // Esc: let React state close it, so state and dialog never disagree.
        event.preventDefault();
        onCancel();
      }}
    >
      <h2 id={headingId} className="dialog__message">
        {message}
      </h2>
      <div className="dialog__actions">
        <button type="button" className="button button--secondary" onClick={onCancel}>
          {cancelLabel}
        </button>
        <button type="button" className="button button--primary" onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
