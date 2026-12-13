import { useEffect, useId, useMemo, useReducer, useRef, useState } from 'react';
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
import { fillText } from '../../i18n/fill';
import { useLanguage } from '../../i18n/LanguageContext';
import { CourseRow } from './CourseRow';
import { courseFieldId, editorReducer, initialEditorState, type FieldId, type PlanFieldId } from './editorState';
import { Field } from './Field';
import { ResultsPanel } from './ResultsPanel';
import { SummaryBar } from './SummaryBar';

interface PlanEditorProps {
  heading: string;
  /** The plan to start from; a new plan when left out. Slice 5 passes a saved plan. */
  initial?: PlanInput;
}

/** How long typing must pause before a budget change is announced (S-5 #6). */
export const ANNOUNCE_DELAY_MS = 500;

type Announcement =
  | { kind: 'over'; overspend: { amount: bigint; percent: Percent }; currency: Currency }
  | { kind: 'within' }
  | null;

/** Where keyboard focus goes after a course is added or removed (S-2 #2). */
type FocusTarget = { kind: 'field'; field: FieldId } | { kind: 'add' } | null;

/** The plan editor: every field, with every figure updated as the user types (S-1 to S-5). */
export function PlanEditor({ heading, initial }: PlanEditorProps) {
  const { t, language } = useLanguage();
  const [state, dispatch] = useReducer(editorReducer, initial, initialEditorState);
  const evaluation = useMemo(() => evaluatePlan(state.input), [state.input]);
  const { fields, figures } = evaluation;
  const { input, shown } = state;

  const baseId = useId();
  const domId = (field: FieldId) => `${baseId}${field}`;
  const headingId = `${baseId}heading`;
  const resultsHeadingId = `${baseId}results`;
  const addButton = useRef<HTMLButtonElement>(null);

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

  const atMaximum = input.courses.length >= MAX_COURSES;
  const teamSize = fields.teamSize.status === 'valid' ? fields.teamSize.value : null;

  return (
    <main className="app-main plan-editor">
      <h1 id={headingId} tabIndex={-1} className="plan-editor__heading">
        {heading}
      </h1>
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

      <p className="visually-hidden" role="status" data-testid="budget-announcement">
        {announcement}
      </p>
    </main>
  );
}
