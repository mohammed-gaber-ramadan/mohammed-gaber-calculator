import { useId, type ReactNode } from 'react';
import { evaluatePlan, type FieldState, type PlanRecord } from '../../../domain';
import { formatAmount, formatCount, formatPeriod } from '../../format';
import { fillText } from '../../i18n/fill';
import { useLanguage } from '../../i18n/LanguageContext';
import { ResultsPanel } from '../plan-editor/ResultsPanel';
import { latestReturn } from './latestReturn';
import { HistoryList, ReturnedBanner, StatusLine } from './PlanParts';

/**
 * A plan that cannot be edited (S-7 #1, #5): every field and figure as text, with no Save, Submit or
 * Delete control. The Approver sees the same view and figures (S-16), with `actions` for a decision
 * and `backLink` to their list.
 */
export function PlanView({
  plan,
  headingId,
  message,
  actions,
  backLink,
}: {
  plan: PlanRecord;
  headingId: string;
  message?: ReactNode;
  actions?: ReactNode;
  backLink?: ReactNode;
}) {
  const { t, language } = useLanguage();
  const baseId = useId();
  const { fields, figures } = evaluatePlan(plan.input);
  const { input } = plan;
  const none = t('noValue');
  const raw = (state: FieldState<unknown>, text: string) => (state.status === 'valid' ? null : text.trim() || none);
  const amountOf = (state: FieldState<bigint>, text: string) =>
    state.status === 'valid' ? <bdi>{formatAmount(state.value, input.currency, language)}</bdi> : raw(state, text);
  const countOf = (state: FieldState<bigint>, text: string) =>
    state.status === 'valid' ? <bdi>{formatCount(state.value, language)}</bdi> : raw(state, text);
  const period =
    fields.periodStart.status === 'valid' && fields.periodEnd.status === 'valid'
      ? formatPeriod(fields.periodStart.value, fields.periodEnd.value, language)
      : none;

  const details: { label: string; value: ReactNode; testId: string }[] = [
    { label: t('periodLabel'), value: <bdi>{period}</bdi>, testId: 'view-period' },
    { label: t('currencyLabel'), value: input.currency, testId: 'view-currency' },
    { label: t('teamSizeLabel'), value: countOf(fields.teamSize, input.teamSize), testId: 'view-team-size' },
    {
      label: fillText(t('budgetLabel'), { currency: input.currency }),
      value: amountOf(fields.budget, input.budget),
      testId: 'view-budget',
    },
  ];

  const returned = plan.status === 'returned' ? latestReturn(plan) : null;

  return (
    <main className="app-main plan-editor">
      {backLink}
      <h1 id={headingId} tabIndex={-1} className="plan-editor__heading">
        <bdi>{input.name}</bdi>
      </h1>
      <StatusLine status={plan.status} />
      {returned && <ReturnedBanner entry={returned} />}
      {message}
      {actions}
      <div className="plan-editor__layout">
        <div className="plan-editor__form">
          <section className="card" aria-labelledby={`${baseId}details`}>
            <h2 id={`${baseId}details`}>{t('planDetailsHeading')}</h2>
            <dl className="readonly-list">
              {details.map((row) => (
                <div key={row.testId} className="readonly-list__row">
                  <dt>{row.label}</dt>
                  <dd data-testid={row.testId}>{row.value}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="card" aria-labelledby={`${baseId}courses`}>
            <h2 id={`${baseId}courses`}>{t('coursesHeading')}</h2>
            <ol className="readonly-courses">
              {input.courses.map((course, index) => {
                const state = fields.courses[index];
                const cost = figures.courseCosts[index] ?? null;
                return (
                  <li key={index} className="readonly-courses__item" data-testid="view-course">
                    <h3 dir="auto">{course.name.trim() || fillText(t('courseLegend'), { number: String(index + 1) })}</h3>
                    <dl className="readonly-list">
                      <div className="readonly-list__row">
                        <dt>{fillText(t('costPerLearnerLabel'), { currency: input.currency })}</dt>
                        <dd>{state ? amountOf(state.costPerLearner, course.costPerLearner) : none}</dd>
                      </div>
                      <div className="readonly-list__row">
                        <dt>{t('learnersLabel')}</dt>
                        <dd>{state ? countOf(state.learners, course.learners) : none}</dd>
                      </div>
                      <div className="readonly-list__row">
                        <dt>{t('courseCostLabel')}</dt>
                        <dd className="figure" data-testid="view-course-cost">
                          {cost === null ? none : <bdi>{formatAmount(cost, input.currency, language)}</bdi>}
                        </dd>
                      </div>
                    </dl>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
        <ResultsPanel
          headingId={`${baseId}results`}
          figures={figures}
          teamSize={fields.teamSize.status === 'valid' ? fields.teamSize.value : null}
          currency={input.currency}
          notice={null}
        />
      </div>
      <HistoryList history={plan.history} />
    </main>
  );
}
