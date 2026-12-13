import type { ReactNode } from 'react';
import type { Currency, PlanFigures } from '../../../domain';
import { formatAmount, formatCount, formatPercent } from '../../format';
import { fillNodes } from '../../i18n/fill';
import { useLanguage } from '../../i18n/LanguageContext';
import { WarningIcon } from './WarningIcon';

interface ResultsPanelProps {
  headingId: string;
  figures: PlanFigures;
  teamSize: bigint | null;
  currency: Currency;
  /** A.3 #3: why figures show "—", or null when every figure can be shown. */
  notice: string | null;
}

/** Every A.1 figure, updated on every keystroke (S-1, S-3, S-4, S-5). "—" when an input is missing (A.1 #9). */
export function ResultsPanel({ headingId, figures, teamSize, currency, notice }: ResultsPanelProps) {
  const { t, language } = useLanguage();
  const amount = (value: bigint) => <bdi>{formatAmount(value, currency, language)}</bdi>;
  // Percentages read left to right, so "<" and ">" are never mirrored (A.6 #5).
  const percent = (value: Parameters<typeof formatPercent>[0]) => <bdi dir="ltr">{formatPercent(value, language)}</bdi>;
  const none = t('noValue');
  const budget = figures.budget;

  const rows: { label: string; testId: string; value: ReactNode }[] = [
    {
      label: t('totalCostLabel'),
      testId: 'total-cost',
      value: figures.totalCost === null ? none : amount(figures.totalCost),
    },
    {
      label: t('costPerEmployeeLabel'),
      testId: 'cost-per-employee',
      value: figures.costPerEmployee === null ? none : amount(figures.costPerEmployee),
    },
    {
      label: t('budgetUsedLabel'),
      testId: 'budget-used',
      value:
        budget === null || figures.totalCost === null
          ? none
          : fillNodes(t('amountWithPercent'), { amount: amount(figures.totalCost), percent: percent(budget.used) }),
    },
    {
      label: t('remainingLabel'),
      testId: 'remaining',
      value: budget === null ? none : amount(budget.remaining),
    },
    {
      label: t('employeesCoveredLabel'),
      testId: 'employees-covered',
      value:
        budget === null || teamSize === null
          ? none
          : fillNodes(t('employeesCovered'), {
              covered: <bdi>{formatCount(budget.employeesCovered, language)}</bdi>,
              team: <bdi>{formatCount(teamSize, language)}</bdi>,
            }),
    },
  ];

  return (
    <section id="plan-results" className="card results" aria-labelledby={headingId}>
      <h2 id={headingId} tabIndex={-1}>
        {t('resultsHeading')}
      </h2>
      {notice !== null && <p className="results__notice">{notice}</p>}
      <dl className="results__list">
        {rows.map((row) => (
          <div key={row.testId} className="results__row">
            <dt>{row.label}</dt>
            <dd className="figure" data-testid={row.testId}>
              {row.value}
            </dd>
          </div>
        ))}
      </dl>
      {/* S-5 #1: icon and text as well as colour (GR-4 #5). Announced through the editor's status region (S-5 #6). */}
      {budget?.overspend && (
        <p className="warning" data-testid="over-budget-warning">
          <WarningIcon />
          <span>
            {fillNodes(t('overBudget'), { amount: amount(budget.overspend.amount), percent: percent(budget.overspend.percent) })}
          </span>
        </p>
      )}
    </section>
  );
}
