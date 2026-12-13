import { useEffect, useId, useState } from 'react';
import { evaluatePlan, PLAN_STATUSES, type Person, type PlanRecord } from '../../../domain';
import { filterByStatus, sortNewestFirst, type StatusFilter } from '../../../workflow';
import { takeFlash } from '../../flash';
import { formatAmount, formatDate, formatPeriod } from '../../format';
import { useLanguage } from '../../i18n/LanguageContext';
import { hrefOf } from '../../routing';
import { planService } from '../../services';
import { STATUS_LABEL } from '../../statusLabels';
import { WarningIcon } from '../plan-editor/WarningIcon';
import { StatusBadge } from '../plan/PlanParts';

type Loaded = { state: 'loading' } | { state: 'ready'; plans: PlanRecord[]; unreadable: number } | { state: 'failed' };

/** S-9: the manager's own plans with status and key figures, newest first (S-14 #6), filtered by status. */
export function MyPlansScreen({ person }: { person: Person }) {
  const { t } = useLanguage();
  const headingId = useId();
  const filterId = useId();
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });
  const [filter, setFilter] = useState<StatusFilter>('all');
  // S-8 #1: "Draft deleted" after a draft was deleted.
  const [arrival] = useState(() => takeFlash());
  // The editor that sent the message is gone, so focus would fall to the page: put it on the heading, so
  // keyboard users keep their place and screen readers read on into the message (GR-4 #2).
  useEffect(() => {
    if (arrival) document.getElementById(headingId)?.focus();
  }, [arrival, headingId]);

  useEffect(() => {
    let current = true;
    void planService.listFor(person).then(
      (result) => {
        if (!current) return;
        if (result.ok) setLoaded({ state: 'ready', plans: sortNewestFirst(result.value.plans), unreadable: result.value.unreadable });
        else setLoaded({ state: 'failed' });
      },
      () => {
        if (current) setLoaded({ state: 'failed' });
      },
    );
    return () => {
      current = false;
    };
  }, [person]);

  const newPlan = (
    <a className="button button--primary" href={hrefOf({ kind: 'screen', screen: 'new-plan' })}>
      {t('newPlanHeading')}
    </a>
  );

  return (
    <main className="app-main">
      <div className="plan-list__top">
        <h1 id={headingId} tabIndex={-1}>
          {t('myPlansHeading')}
        </h1>
        {newPlan}
      </div>
      <div role="status" data-testid="list-status-message">
        {arrival && <p className={`notice notice--${arrival.kind === 'error' ? 'error' : 'success'}`}>{t(arrival.key)}</p>}
      </div>

      {loaded.state === 'loading' && <p>{t('loading')}</p>}
      {loaded.state === 'failed' && (
        <p className="notice notice--error" role="alert">
          {t('storageUnreadable')}
        </p>
      )}
      {loaded.state === 'ready' && (
        <>
          {/* GR-6 #5: plans that could not be read are left out, and the user is told. */}
          {loaded.unreadable > 0 && (
            <p className="notice notice--error" role="alert">
              {t('storageUnreadable')}
            </p>
          )}
          {loaded.plans.length === 0 ? (
            // S-9 #4
            <section className="card" aria-labelledby={`${headingId}-empty`}>
              <p id={`${headingId}-empty`}>{t('noPlans')}</p>
              <p>{newPlan}</p>
            </section>
          ) : (
            <>
              <div className="field plan-list__filter">
                <label htmlFor={filterId}>{t('filterLabel')}</label>
                <div className="select">
                  <select
                    id={filterId}
                    value={filter}
                    onChange={(event) => {
                      setFilter(event.target.value as StatusFilter);
                    }}
                  >
                    <option value="all">{t('filterAll')}</option>
                    {PLAN_STATUSES.map((status) => (
                      <option key={status} value={status}>
                        {t(STATUS_LABEL[status])}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <PlanRows plans={filterByStatus(loaded.plans, filter)} />
            </>
          )}
        </>
      )}
    </main>
  );
}

function PlanRows({ plans }: { plans: PlanRecord[] }) {
  const { t } = useLanguage();
  if (plans.length === 0) return <p className="plan-list__none">{t('noPlansWithStatus')}</p>;
  return (
    <ul className="plan-list" aria-label={t('planListLabel')}>
      {plans.map((plan) => (
        <PlanRow key={plan.id} plan={plan} />
      ))}
    </ul>
  );
}

/** S-9 #1, #2, #6: name, period, total, status, last updated and an over-budget marker. */
function PlanRow({ plan }: { plan: PlanRecord }) {
  const { t, language } = useLanguage();
  const { fields, figures } = evaluatePlan(plan.input);
  const none = t('noValue');
  const period =
    fields.periodStart.status === 'valid' && fields.periodEnd.status === 'valid'
      ? formatPeriod(fields.periodStart.value, fields.periodEnd.value, language)
      : none;
  return (
    <li className="plan-row card" data-testid="plan-row">
      <h2 className="plan-row__name">
        {/* User text, in its own direction; long names wrap (S-9 #6). */}
        <a href={hrefOf({ kind: 'plan', id: plan.id })} dir="auto">
          {plan.input.name}
        </a>
      </h2>
      <dl className="plan-row__facts">
        <div>
          <dt>{t('periodLabel')}</dt>
          <dd>
            <bdi>{period}</bdi>
          </dd>
        </div>
        <div>
          <dt>{t('totalCostLabel')}</dt>
          <dd className="figure" data-testid="plan-row-total">
            {figures.totalCost === null ? none : <bdi>{formatAmount(figures.totalCost, plan.input.currency, language)}</bdi>}
          </dd>
        </div>
        <div>
          <dt>{t('statusLabel')}</dt>
          <dd>
            <StatusBadge status={plan.status} />
          </dd>
        </div>
        <div>
          <dt>{t('lastUpdatedLabel')}</dt>
          <dd data-testid="plan-row-updated">
            <bdi>{formatDate(plan.updatedAt, language)}</bdi>
          </dd>
        </div>
      </dl>
      {figures.budget?.overspend && (
        <p className="plan-row__marker" data-testid="plan-row-over-budget">
          <WarningIcon />
          {t('overBudgetMarker')}
        </p>
      )}
    </li>
  );
}
