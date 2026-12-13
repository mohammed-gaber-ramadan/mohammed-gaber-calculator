import { useEffect, useId, useRef, type RefObject } from 'react';
import { RETURN_REASON_MAX, RETURN_REASON_MIN, type Role } from '../../domain';
import { fillText } from '../i18n/fill';
import { useLanguage } from '../i18n/LanguageContext';
import type { MessageKey } from '../i18n/en';

const GUIDES: Record<Role, { heading: MessageKey; steps: readonly MessageKey[]; tip: MessageKey }> = {
  manager: {
    heading: 'guideManagerHeading',
    steps: ['guideManagerStep1', 'guideManagerStep2', 'guideManagerStep3', 'guideManagerStep4', 'guideManagerStep5'],
    tip: 'guideManagerTip',
  },
  approver: {
    heading: 'guideApproverHeading',
    steps: ['guideApproverStep1', 'guideApproverStep2', 'guideApproverStep3', 'guideApproverStep4', 'guideApproverStep5'],
    tip: 'guideApproverTip',
  },
};

interface GuideDialogProps {
  open: boolean;
  role: Role;
  onClose: () => void;
  /** The "How to use" control: focus returns here when the guide closes (GR-1 #4). */
  returnFocusTo: RefObject<HTMLElement | null>;
}

/**
 * GR-1: the "How to use" guide for the signed-in role. A native modal <dialog>, so focus moves in and stays
 * inside until it closes (GR-4 #3). Esc or Close shuts it, and focus returns to the "How to use" control.
 * It opens over the current screen, so nothing typed in a plan is lost (GR-1 #5).
 */
export function GuideDialog({ open, role, onClose, returnFocusTo }: GuideDialogProps) {
  const { t } = useLanguage();
  const dialog = useRef<HTMLDialogElement>(null);
  const headingId = useId();
  const guide = GUIDES[role];

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) element.showModal();
    else if (!open && element.open) element.close();
  }, [open]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const restore = () => {
      returnFocusTo.current?.focus();
    };
    element.addEventListener('close', restore);
    return () => {
      element.removeEventListener('close', restore);
    };
  }, [returnFocusTo]);

  return (
    <dialog
      ref={dialog}
      className="dialog guide"
      aria-labelledby={headingId}
      data-testid="guide-dialog"
      onCancel={(event) => {
        // Esc: let React state close it, so state and dialog never disagree.
        event.preventDefault();
        onClose();
      }}
    >
      <h2 id={headingId} className="dialog__message">
        {t(guide.heading)}
      </h2>
      <ol className="guide__steps">
        {guide.steps.map((step) => (
          // The reason limits come from the domain (A.3), never restated in the text.
          <li key={step}>{fillText(t(step), { min: String(RETURN_REASON_MIN), max: String(RETURN_REASON_MAX) })}</li>
        ))}
      </ol>
      <p className="guide__tip">{t(guide.tip)}</p>
      <div className="dialog__actions">
        <button type="button" className="button button--primary" onClick={onClose}>
          {t('close')}
        </button>
      </div>
    </dialog>
  );
}
