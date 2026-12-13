import { useEffect, useId, useRef, useState } from 'react';
import {
  RETURN_REASON_MAX,
  trimmedLength,
  validateReturnReason,
  type Person,
  type PlanRecord,
} from '../../../domain';
import type { ServiceResult } from '../../../workflow';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { fieldMessage } from '../../fieldMessages';
import { formatCount } from '../../format';
import { fillText } from '../../i18n/fill';
import { useLanguage } from '../../i18n/LanguageContext';
import { planService } from '../../services';
import { registerUnsavedCheck } from '../../unsaved/leaveGuard';

export type DecisionOutcome =
  | { kind: 'decided'; plan: PlanRecord; message: 'planApproved' | 'planReturned' }
  | { kind: 'failed'; message: 'noLongerWaiting' | 'decisionPlanChanged' | 'decisionFailed' };

/**
 * The Approver's controls on a Submitted plan (S-17, S-18). Approve asks first in a modal dialog
 * (A.4 #5). Return opens an inline panel, not a modal, so the header's language switch stays
 * reachable while a reason is typed (S-21 #4).
 */
export function DecisionPanel({
  person,
  plan,
  onOutcome,
}: {
  person: Person;
  plan: PlanRecord;
  onOutcome: (outcome: DecisionOutcome) => void;
}) {
  const { t, language } = useLanguage();
  const headingId = useId();
  const reasonId = useId();
  const counterId = useId();
  const messageId = useId();
  const approveButton = useRef<HTMLButtonElement>(null);
  const returnButton = useRef<HTMLButtonElement>(null);
  const reasonField = useRef<HTMLTextAreaElement>(null);
  const [confirmingApprove, setConfirmingApprove] = useState(false);
  const [returning, setReturning] = useState(false);
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  // Set when a press starts on Cancel or Return plan. The field's blur then shows no message, because the
  // message would push the buttons down before the press ends and the click would miss. The button's own
  // handler decides instead: Return plan shows the message, Cancel discards the reason.
  const pressingButton = useRef(false);
  const pressStart = () => {
    pressingButton.current = true;
    // The field's blur happens on press, before the release, so the flag is not needed after it, even if
    // the press ends off the button and no click follows.
    const release = () => {
      pressingButton.current = false;
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
  };
  const failed = () => {
    onOutcome({ kind: 'failed', message: 'decisionFailed' });
  };

  // S-18 #7: a typed, unconfirmed reason counts as unsaved, so leaving asks first (as in S-6 #7).
  const reasonText = useRef(reason);
  useEffect(() => {
    reasonText.current = reason;
  }, [reason]);
  useEffect(() => registerUnsavedCheck(() => reasonText.current.trim() !== ''), []);

  // Focus moves into the panel when it opens, and back to Return when it is cancelled.
  const wasReturning = useRef(false);
  useEffect(() => {
    if (returning) reasonField.current?.focus();
    else if (wasReturning.current) returnButton.current?.focus();
    wasReturning.current = returning;
  }, [returning]);

  const state = validateReturnReason(reason);
  const message = touched && state.status !== 'valid' ? fieldMessage(state.error, t, language) : null;

  /**
   * S-17 #3, S-18 #6: a plan that changed or stopped being Submitted after it was opened is left alone.
   * The plan is read again so the message matches its status now: still Submitted means it only changed.
   */
  const report = async (result: ServiceResult<PlanRecord>, success: 'planApproved' | 'planReturned') => {
    if (result.ok) {
      onOutcome({ kind: 'decided', plan: result.value, message: success });
      return;
    }
    if (result.error.kind === 'storage-unavailable') {
      failed();
      return;
    }
    const current = await planService.open(person, plan.id);
    const stillWaiting = current.ok && current.value.status === 'submitted';
    onOutcome({ kind: 'failed', message: stillWaiting ? 'decisionPlanChanged' : 'noLongerWaiting' });
  };

  const approve = async () => {
    setConfirmingApprove(false);
    setBusy(true);
    try {
      await report(await planService.approve(person, plan.id, plan.version), 'planApproved');
    } catch {
      failed();
    } finally {
      setBusy(false);
    }
  };

  const confirmReturn = async () => {
    setTouched(true);
    // S-18 #3, #4: an invalid reason shows its message and nothing is sent.
    if (state.status !== 'valid') {
      reasonField.current?.focus();
      return;
    }
    setBusy(true);
    try {
      const result = await planService.returnPlan(person, plan.id, plan.version, reason);
      // The reason has been used (or the plan is gone), so it no longer blocks leaving.
      if (result.ok) setReason('');
      await report(result, 'planReturned');
    } catch {
      failed();
    } finally {
      setBusy(false);
    }
  };

  const cancelReturn = () => {
    // S-18 #5: the reason is discarded and the plan stays Submitted.
    setReturning(false);
    setReason('');
    setTouched(false);
  };

  return (
    <section className="card decision" aria-labelledby={headingId} data-testid="decision-panel">
      <h2 id={headingId}>{t('decisionHeading')}</h2>
      {!returning && (
        <div className="plan-editor__buttons">
          <button
            ref={approveButton}
            type="button"
            className="button button--primary"
            disabled={busy}
            onClick={() => {
              setConfirmingApprove(true);
            }}
          >
            {t('approve')}
          </button>
          <button
            ref={returnButton}
            type="button"
            className="button button--secondary"
            disabled={busy}
            onClick={() => {
              setReturning(true);
            }}
          >
            {t('returnPlan')}
          </button>
        </div>
      )}

      {returning && (
        <div className="decision__return">
          <h3>{t('returnPanelHeading')}</h3>
          <div className="field">
            <label htmlFor={reasonId}>{t('returnReasonLabel')}</label>
            <textarea
              ref={reasonField}
              id={reasonId}
              value={reason}
              dir="auto"
              rows={5}
              aria-invalid={message !== null}
              aria-describedby={message === null ? counterId : `${counterId} ${messageId}`}
              onChange={(event) => {
                setReason(event.target.value);
              }}
              onBlur={() => {
                // A.3 #2: the message first appears when the user leaves a field they have changed.
                const toButton = pressingButton.current;
                pressingButton.current = false;
                if (reason !== '' && !toButton) setTouched(true);
              }}
            />
            {/* S-18 #1: a live counter of the characters that count (A.3 #7). Numbers read left to right. */}
            <p id={counterId} className="decision__counter" data-testid="reason-counter">
              <bdi dir="ltr">
                {fillText(t('reasonCounter'), {
                  count: formatCount(trimmedLength(reason), language),
                  max: formatCount(RETURN_REASON_MAX, language),
                })}
              </bdi>
            </p>
            {message !== null && (
              <p id={messageId} className="field__message">
                {message}
              </p>
            )}
          </div>
          <div className="plan-editor__buttons">
            <button
              type="button"
              className="button button--secondary"
              disabled={busy}
              onPointerDown={pressStart}
              onClick={cancelReturn}
            >
              {t('cancel')}
            </button>
            <button
              type="button"
              className="button button--primary"
              disabled={busy}
              onPointerDown={pressStart}
              onClick={() => {
                pressingButton.current = false;
                void confirmReturn();
              }}
            >
              {t('confirmReturn')}
            </button>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmingApprove}
        message={t('approveConfirm')}
        confirmLabel={t('approve')}
        cancelLabel={t('cancel')}
        returnFocusTo={approveButton}
        onConfirm={() => {
          void approve();
        }}
        onCancel={() => {
          setConfirmingApprove(false);
        }}
      />
    </section>
  );
}
