import { useEffect, useId, useMemo, useReducer, useRef, useState, type ReactNode } from 'react';
import {
  CURRENCIES,
  evaluatePlan,
  isCurrency,
  MAX_COURSES,
  type Currency,
  type FieldState,
  type Percent,
  type PlanInput,
} from '../../../domain';
import { fieldMessage, type TextField } from '../../fieldMessages';
import { currencyName, formatAmount, formatPercent, formatPeriod } from '../../format';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { fillText } from '../../i18n/fill';
import type { MessageKey } from '../../i18n/en';
import { clearUnsavedCheck, registerUnsavedCheck } from '../../unsaved/leaveGuard';
import { useLanguage } from '../../i18n/LanguageContext';
import { CourseRow } from './CourseRow';
import {
  blockingFields,
  courseFieldId,
  editorReducer,
  initialEditorState,
  type FieldId,
  type PlanFieldId,
} from './editorState';
import { Field } from './Field';
import { ResultsPanel } from './ResultsPanel';
import { SummaryBar } from './SummaryBar';

/** What a save or submit came to. `after` runs once the editor has recorded the save (e.g. to move on). */
export type ActionOutcome = { ok: true; after?: () => void } | { ok: false; problem: 'storage' | 'conflict' | 'invalid' };

interface PlanEditorProps {
  heading: string;
  /** Shown above the heading: the link back to the list. */
  backLink?: ReactNode;
  /** The plan to start from; a new plan when left out. */
  initial?: PlanInput;
  /** Shown above the form, e.g. the latest return reason (S-11 #1). */
  banner?: ReactNode;
  /** Shown below the form, e.g. the plan's history. */
  footer?: ReactNode;
  /** A message to show on arrival, e.g. "Draft saved" after a new plan moved to its own address. */
  initialMessage?: FormMessage;
  /** Resubmit wording for a Returned plan (S-11 #3). */
  resubmit?: boolean;
  onSave?: (input: PlanInput) => Promise<ActionOutcome>;
  onSubmit?: (input: PlanInput) => Promise<ActionOutcome>;
  /** Deletes the plan; given only for a Draft (S-8). */
  onDelete?: (() => Promise<ActionOutcome>) | undefined;
}

/** The message under the Save and Submit buttons: a confirmation, or why nothing happened. */
type FormMessage = { kind: 'status' | 'error'; key: MessageKey } | null;

/** How long typing must pause before a budget change is announced (S-5 #6). */
export const ANNOUNCE_DELAY_MS = 500;

type Announcement =
  | { kind: 'over'; overspend: { amount: bigint; percent: Percent }; currency: Currency }
  | { kind: 'within' }
  | null;

/** Where keyboard focus goes after a course is added or removed (S-2 #2). */
type FocusTarget = { kind: 'field'; field: FieldId } | { kind: 'add' } | null;

/** The plan editor: every field, with every figure updated as the user types (S-1 to S-5). */
export function PlanEditor({
  heading,
  backLink,
  initial,
  banner,
  footer,
  initialMessage = null,
  resubmit = false,
  onSave,
  onSubmit,
  onDelete,
}: PlanEditorProps) {
  const { t, language } = useLanguage();
  const [state, dispatch] = useReducer(editorReducer, initial, initialEditorState);
  const evaluation = useMemo(() => evaluatePlan(state.input), [state.input]);
  const { fields, figures } = evaluation;
  const { input, shown } = state;

  // S-6 #7: unsaved changes are anything that differs from what was last saved (or from a new plan).
  // Both are set in effects (refs are not touched during render); the first effect run records the start.
  const currentText = useRef('');
  const savedText = useRef<string | null>(null);
  useEffect(() => {
    currentText.current = JSON.stringify(input);
    savedText.current ??= currentText.current;
  }, [input]);
  useEffect(() => registerUnsavedCheck(() => currentText.current !== savedText.current), []);

  const [message, setMessage] = useState<FormMessage>(initialMessage);
  const [busy, setBusy] = useState(false);
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const deleteButton = useRef<HTMLButtonElement>(null);

  const baseId = useId();
  const domId = (field: FieldId) => `${baseId}${field}`;
  const headingId = `${baseId}heading`;
  const resultsHeadingId = `${baseId}results`;
  const addButton = useRef<HTMLButtonElement>(null);
  const submitButton = useRef<HTMLButtonElement>(null);

  // Set by a click handler, applied once the new rows are on screen.
  const pendingFocus = useRef<FocusTarget>(null);
  useEffect(() => {
    const target = pendingFocus.current;
    if (target === null) return;
    pendingFocus.current = null;
    if (target.kind === 'add') addButton.current?.focus();
    else document.getElementById(`${baseId}${target.field}`)?.focus();
  });

  const messageOf = (field: PlanFieldId, fieldState: FieldState<unknown>, textField?: TextField) =>
    fieldState.status === 'valid' || !shown.has(field) ? null : fieldMessage(fieldState.error, t, language, textField);

  // S-5 #6: the status region changes only when the plan goes over or back within budget, and only
  // once typing pauses, so passing through a state mid-number (a budget of 4 on the way to 40,000)
  // is not announced. A screen reader then announces each change once. While figures show "—",
  // nothing changes. A plan that opens over budget is not announced: nothing has changed yet.
  const overspend = figures.budget?.overspend ?? null;
  const over = figures.budget === null ? null : overspend !== null;
  const [announced, setAnnounced] = useState<Announcement>(null);
  const announcedOver = useRef(over);
  useEffect(() => {
    if (over === null) return;
    const timer = setTimeout(() => {
      if (over === announcedOver.current) return;
      const previous = announcedOver.current;
      announcedOver.current = over;
      if (overspend) setAnnounced({ kind: 'over', overspend, currency: input.currency });
      else if (previous !== null) setAnnounced({ kind: 'within' });
    }, ANNOUNCE_DELAY_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [over, overspend, input.currency]);
  // Rendered in the current language, so a language switch never leaves the other language's text.
  const announcement =
    announced === null
      ? ''
      : announced.kind === 'within'
        ? t('withinBudgetAnnouncement')
        : fillText(t('overBudget'), {
            amount: formatAmount(announced.overspend.amount, announced.currency, language),
            percent: formatPercent(announced.overspend.percent, language),
          });

  // A.3 #3: figures show "—" because a field used in a calculation holds an invalid value. The notice
  // points at highlighted fields only once one is highlighted (its message is shown).
  const calculationStates: [FieldId, FieldState<unknown>][] = [
    ['teamSize', fields.teamSize],
    ['budget', fields.budget],
    ...state.courseKeys.flatMap((key, index): [FieldId, FieldState<unknown>][] => {
      const c = fields.courses[index];
      return c
        ? [
            [courseFieldId(key, 'costPerLearner'), c.costPerLearner],
            [courseFieldId(key, 'learners'), c.learners],
          ]
        : [];
    }),
  ];
  const notice = calculationStates.some(([id, s]) => s.status === 'invalid' && shown.has(id))
    ? t('resultsFixFields')
    : figures.totalCost === null
      ? t('resultsEnterValues')
      : null;

  /** A.3 #2: show every message that blocks the action, and move focus to the first (S-7 #3, GR-4 #4). */
  const blocked = (mode: 'save' | 'submit'): boolean => {
    const problems = blockingFields(state, mode);
    if (problems.length === 0) return false;
    dispatch({ type: 'showFields', fields: problems });
    setMessage({ kind: 'error', key: mode === 'save' ? 'fixBeforeSaving' : 'fixBeforeSubmitting' });
    const first = problems[0];
    if (first !== undefined) pendingFocus.current = { kind: 'field', field: first };
    return true;
  };

  const run = async (action: (input: PlanInput) => Promise<ActionOutcome>, done: MessageKey) => {
    setBusy(true);
    const sent = input;
    const outcome = await action(sent).catch((): ActionOutcome => ({ ok: false, problem: 'storage' }));
    setBusy(false);
    if (!outcome.ok) {
      // S-6 #8, #9: nothing is saved and every entry stays on screen.
      const failure = { conflict: 'planConflict', storage: 'saveFailed', invalid: 'fixBeforeSubmitting' } as const;
      setMessage({ kind: 'error', key: failure[outcome.problem] });
      return;
    }
    savedText.current = JSON.stringify(sent);
    setMessage({ kind: 'status', key: done });
    outcome.after?.();
  };

  const save = () => {
    if (!onSave || busy || blocked('save')) return;
    // S-11 #2: a Returned plan stays Returned, so its save is not called a draft.
    void run(onSave, resubmit ? 'changesSaved' : 'draftSaved');
  };

  const submit = () => {
    if (!onSubmit || busy || blocked('submit')) return;
    // S-7 #2, S-11 #5: an over-budget plan asks first.
    if (figures.budget?.overspend) setConfirmingSubmit(true);
    else void run(onSubmit, 'planSubmitted');
  };

  // S-8 #1: after a confirmed delete, unsaved changes go with the draft, so leaving does not ask.
  const remove = async () => {
    if (!onDelete) return;
    setBusy(true);
    const outcome = await onDelete().catch((): ActionOutcome => ({ ok: false, problem: 'storage' }));
    setBusy(false);
    if (!outcome.ok) {
      setMessage({ kind: 'error', key: outcome.problem === 'conflict' ? 'deleteConflict' : 'deleteFailed' });
      return;
    }
    clearUnsavedCheck();
    outcome.after?.();
  };

  const overspendNow = figures.budget?.overspend ?? null;

  const atMaximum = input.courses.length >= MAX_COURSES;
  const teamSize = fields.teamSize.status === 'valid' ? fields.teamSize.value : null;

  return (
    <main className="app-main plan-editor">
      {backLink}
      <h1 id={headingId} tabIndex={-1} className="plan-editor__heading">
        {/* A saved plan's name is user text: isolated in its own direction, aligned with the page (A.6 #5). */}
        <bdi>{heading}</bdi>
      </h1>
      {banner}
      <div className="plan-editor__layout">
        <form
          className="plan-editor__form"
          aria-labelledby={headingId}
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
          }}
        >
          <section className="card" aria-labelledby={`${baseId}details`}>
            <h2 id={`${baseId}details`}>{t('planDetailsHeading')}</h2>
            <div className="plan-editor__details">
              <Field
                id={domId('name')}
                label={t('planNameLabel')}
                kind="text"
                value={input.name}
                message={messageOf('name', fields.name, 'planName')}
                onChange={(value) => {
                  dispatch({ type: 'setPlanField', field: 'name', value });
                }}
                onBlur={() => {
                  dispatch({ type: 'leaveField', field: 'name' });
                }}
              />
              {/* A.3: the period is a start and an end date, shown below as a range in the interface language. */}
              <fieldset className="period" aria-describedby={`${baseId}period-summary`}>
                <legend className="period__legend">{t('periodLegend')}</legend>
                <div className="period__dates">
                  {(['periodStart', 'periodEnd'] as const).map((field) => (
                    <Field
                      key={field}
                      id={domId(field)}
                      label={t(field === 'periodStart' ? 'periodStartLabel' : 'periodEndLabel')}
                      kind="date"
                      value={input[field]}
                      message={messageOf(field, fields[field], field)}
                      onChange={(value) => {
                        dispatch({ type: 'setPlanField', field, value });
                      }}
                      onBlur={() => {
                        dispatch({ type: 'leaveField', field });
                      }}
                    />
                  ))}
                </div>
                <p id={`${baseId}period-summary`} className="period__summary" data-testid="period-summary">
                  {fields.periodStart.status === 'valid' && fields.periodEnd.status === 'valid' ? (
                    <bdi>{formatPeriod(fields.periodStart.value, fields.periodEnd.value, language)}</bdi>
                  ) : (
                    t('periodHint')
                  )}
                </p>
              </fieldset>
              <div className="field">
                <label htmlFor={`${baseId}currency`}>{t('currencyLabel')}</label>
                {/* A native select for keyboard and screen-reader support, with its own arrow (CSS). */}
                <div className="select">
                  <select
                    id={`${baseId}currency`}
                    value={input.currency}
                    onChange={(event) => {
                      if (isCurrency(event.target.value)) dispatch({ type: 'setCurrency', currency: event.target.value });
                    }}
                  >
                    {CURRENCIES.map((code) => (
                      <option key={code} value={code}>
                        {fillText(t('currencyOption'), { code, name: currencyName(code, language) })}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <Field
                id={domId('teamSize')}
                label={t('teamSizeLabel')}
                kind="whole"
                value={input.teamSize}
                message={messageOf('teamSize', fields.teamSize)}
                onChange={(value) => {
                  dispatch({ type: 'setPlanField', field: 'teamSize', value });
                }}
                onBlur={() => {
                  dispatch({ type: 'leaveField', field: 'teamSize' });
                }}
              />
              <Field
                id={domId('budget')}
                label={fillText(t('budgetLabel'), { currency: input.currency })}
                kind="amount"
                value={input.budget}
                message={messageOf('budget', fields.budget)}
                onChange={(value) => {
                  dispatch({ type: 'setPlanField', field: 'budget', value });
                }}
                onBlur={() => {
                  dispatch({ type: 'leaveField', field: 'budget' });
                }}
              />
            </div>
          </section>

          <section className="card" aria-labelledby={`${baseId}courses`}>
            <h2 id={`${baseId}courses`}>{t('coursesHeading')}</h2>
            <div className="plan-editor__courses">
              {state.courseKeys.map((key, index) => {
                const course = input.courses[index];
                const courseFields = fields.courses[index];
                if (!course || !courseFields) return null;
                return (
                  <CourseRow
                    key={key}
                    courseKey={key}
                    number={index + 1}
                    course={course}
                    fields={courseFields}
                    cost={figures.courseCosts[index] ?? null}
                    currency={input.currency}
                    teamSizeKnown={fields.teamSize.status === 'valid'}
                    canRemove={input.courses.length > 1}
                    shown={shown}
                    domId={domId}
                    onChange={(field, value) => {
                      dispatch({ type: 'setCourseField', key, field, value });
                    }}
                    onLeave={(field) => {
                      dispatch({ type: 'leaveField', field });
                    }}
                    onRemove={() => {
                      const nextKey = state.courseKeys[index + 1];
                      dispatch({ type: 'removeCourse', key });
                      pendingFocus.current =
                        nextKey === undefined ? { kind: 'add' } : { kind: 'field', field: courseFieldId(nextKey, 'name') };
                    }}
                  />
                );
              })}
            </div>
            <div className="plan-editor__add">
              {/* S-2 #5: at 50 courses the add control is disabled and says why. */}
              <button
                ref={addButton}
                type="button"
                className="button button--secondary"
                disabled={atMaximum}
                aria-describedby={atMaximum ? `${baseId}max-courses` : undefined}
                onClick={() => {
                  pendingFocus.current = { kind: 'field', field: courseFieldId(state.nextKey, 'name') };
                  dispatch({ type: 'addCourse' });
                }}
              >
                {t('addCourse')}
              </button>
              {atMaximum && (
                <p id={`${baseId}max-courses`} className="field__message">
                  {fieldMessage({ code: 'tooManyCourses' }, t, language)}
                </p>
              )}
            </div>
          </section>

          {(onSave ?? onSubmit) && (
            <div className="plan-editor__actions" data-testid="plan-actions">
              <div className="plan-editor__buttons">
                {onSave && (
                  <button type="button" className="button button--secondary" disabled={busy} onClick={save}>
                    {t(resubmit ? 'saveChanges' : 'saveDraft')}
                  </button>
                )}
                {onSubmit && (
                  <button
                    ref={submitButton}
                    type="button"
                    className="button button--primary"
                    disabled={busy}
                    onClick={submit}
                  >
                    {t(resubmit ? 'resubmitForApproval' : 'submitForApproval')}
                  </button>
                )}
                {onDelete && (
                  <button
                    ref={deleteButton}
                    type="button"
                    className="button button--secondary"
                    disabled={busy}
                    onClick={() => {
                      setConfirmingDelete(true);
                    }}
                  >
                    {t('deleteDraft')}
                  </button>
                )}
              </div>
              {/* A confirmation is announced politely; a failure at once. */}
              <div role="status" data-testid="plan-status-message">
                {message?.kind === 'status' && <p className="notice notice--success">{t(message.key)}</p>}
              </div>
              <div role="alert" data-testid="plan-error-message">
                {message?.kind === 'error' && (
                  <div className="notice notice--error">
                    <p>{t(message.key)}</p>
                    {(message.key === 'planConflict' || message.key === 'deleteConflict') && (
                      <button
                        type="button"
                        className="button button--secondary"
                        onClick={() => {
                          clearUnsavedCheck();
                          window.location.reload();
                        }}
                      >
                        {t('reload')}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </form>

        <ResultsPanel
          headingId={resultsHeadingId}
          figures={figures}
          teamSize={teamSize}
          currency={input.currency}
          notice={notice}
        />
      </div>

      <SummaryBar
        totalCost={figures.totalCost}
        overBudget={over === true}
        currency={input.currency}
        onSeeResults={() => {
          const results = document.getElementById(resultsHeadingId);
          results?.scrollIntoView({ block: 'start' });
          results?.focus();
        }}
      />

      {footer}

      <p className="visually-hidden" role="status" data-testid="budget-announcement">
        {announcement}
      </p>

      <ConfirmDialog
        open={confirmingSubmit}
        message={
          overspendNow
            ? fillText(t('overBudgetConfirm'), {
                amount: formatAmount(overspendNow.amount, input.currency, language),
                percent: formatPercent(overspendNow.percent, language),
              })
            : ''
        }
        confirmLabel={t('submitAnyway')}
        returnFocusTo={submitButton}
        cancelLabel={t('cancel')}
        onConfirm={() => {
          setConfirmingSubmit(false);
          if (onSubmit) void run(onSubmit, 'planSubmitted');
        }}
        onCancel={() => {
          setConfirmingSubmit(false);
        }}
      />

      <ConfirmDialog
        open={confirmingDelete}
        message={t('deleteDraftConfirm')}
        confirmLabel={t('deleteConfirm')}
        cancelLabel={t('cancel')}
        returnFocusTo={deleteButton}
        onConfirm={() => {
          setConfirmingDelete(false);
          void remove();
        }}
        onCancel={() => {
          setConfirmingDelete(false);
        }}
      />
    </main>
  );
}
