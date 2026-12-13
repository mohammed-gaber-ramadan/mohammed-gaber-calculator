import { useEffect, useId, useState } from 'react';
import { evaluatePlan, type Person, type PlanRecord } from '../../../domain';
import { awaitingDecision, decidedPlans, type Screen } from '../../../workflow';
import { formatAmount, formatDate, formatPercent, formatPeriod } from '../../format';
import { fillNodes } from '../../i18n/fill';
import { useLanguage } from '../../i18n/LanguageContext';
import { hrefOf } from '../../routing';
import { planService } from '../../services';
import { WarningIcon } from '../plan-editor/WarningIcon';
import { StatusBadge } from '../plan/PlanParts';

type View = 'awaiting' | 'decided';
type Loaded = { state: 'loading' } | { state: 'ready'; plans: PlanRecord[]; unreadable: number } | { state: 'failed' };

const VIEW_SCREEN: Record<View, Screen> = { awaiting: 'awaiting-decision', decided: 'decided' };

/**
 * S-15: the Approver's two lists. "Awaiting decision" holds every Submitted plan, the oldest submission
 * first; "Decided" every Approved and Returned plan, the most recent decision first. Drafts are never
 * listed (A.5 #3). Each list has its own address, joined by tab-style links.
 */
export function ApprovalsScreen({ person, view }: { person: Person; view: View }) {
  const { t } = useLanguage();
  const headingId = useId();
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });

  useEffect(() => {
    let current = true;
    void planService.listFor(person).then(
      (result) => {
        if (!current) return;
        if (result.ok) setLoaded({ state: 'ready', plans: result.value.plans, unreadable: result.value.unreadable });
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

  const plans =
    loaded.state === 'ready' ? (view === 'awaiting' ? awaitingDecision(loaded.plans) : decidedPlans(loaded.plans)) : [];

  return (
    <main className="app-main">
      <div className="plan-list__top">
        <h1 id={headingId} tabIndex={-1}>
          {t(view === 'awaiting' ? 'awaitingDecisionHeading' : 'decidedHeading')}
        </h1>
      </div>
      <nav className="list-tabs" aria-label={t('approvalListsLabel')}>
        {(['awaiting', 'decided'] as const).map((tab) => (
          <a
            key={tab}
            className="list-tabs__tab"
            href={hrefOf({ kind: 'screen', screen: VIEW_SCREEN[tab] })}
            aria-current={tab === view ? 'page' : undefined}
          >
            {t(tab === 'awaiting' ? 'awaitingDecisionHeading' : 'decidedHeading')}
          </a>
        ))}
      </nav>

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
          {plans.length === 0 ? (
            // S-15 #5
            <section className="card">
              <p data-testid="approvals-empty">{t(view === 'awaiting' ? 'noPlansAwaiting' : 'noPlansDecided')}</p>
            </section>
          ) : (
            <ul className="plan-list" aria-label={t(view === 'awaiting' ? 'awaitingListLabel' : 'decidedListLabel')}>
              {plans.map((plan) => (
                <ApprovalRow key={plan.id} plan={plan} view={view} />
              ))}
            </ul>
          )}
        </>
      )}
    </main>
  );
}

/**
 * S-15 #1, #2: name, manager, period, total cost, budget and submission date, with an over-budget marker and
 * its percentage. A Decided row shows the status and decision date instead of the submission date.
 */
function ApprovalRow({ plan, view }: { plan: PlanRecord; view: View }) {
  const { t, language } = useLanguage();
  const { fields, figures } = evaluatePlan(plan.input);
  const none = t('noValue');
  const { currency } = plan.input;
  const period =
    fields.periodStart.status === 'valid' && fields.periodEnd.status === 'valid'
      ? formatPeriod(fields.periodStart.value, fields.periodEnd.value, language)
      : none;
  const date = view === 'awaiting' ? plan.submittedAt : plan.decidedAt;
  const overspend = figures.budget?.overspend ?? null;

  return (
    <li className="plan-row card" data-testid="approval-row">
      <h2 className="plan-row__name">
        {/* User text, in its own direction; long names wrap (GR-2 #4). */}
        <a href={hrefOf({ kind: 'plan', id: plan.id })} dir="auto">
          {plan.input.name}
        </a>
      </h2>
      <dl className="plan-row__facts">
        <div>
          <dt>{t('managerLabel')}</dt>
          <dd data-testid="approval-row-manager">
            <bdi>{plan.ownerName}</bdi>
          </dd>
        </div>
        <div>
          <dt>{t('periodLabel')}</dt>
          <dd data-testid="approval-row-period">
            <bdi>{period}</bdi>
          </dd>
        </div>
        <div>
          <dt>{t('totalCostLabel')}</dt>
          <dd className="figure" data-testid="approval-row-total">
            {figures.totalCost === null ? none : <bdi>{formatAmount(figures.totalCost, currency, language)}</bdi>}
          </dd>
        </div>
        <div>
          <dt>{t('budgetColumnLabel')}</dt>
          <dd className="figure" data-testid="approval-row-budget">
            {fields.budget.status === 'valid' ? <bdi>{formatAmount(fields.budget.value, currency, language)}</bdi> : none}
          </dd>
        </div>
        {view === 'decided' && (
          <div>
            <dt>{t('statusLabel')}</dt>
            <dd>
              <StatusBadge status={plan.status} />
            </dd>
          </div>
        )}
        <div>
          <dt>{t(view === 'awaiting' ? 'submittedOnLabel' : 'decidedOnLabel')}</dt>
          <dd data-testid="approval-row-date">{date === null ? none : <bdi>{formatDate(date, language)}</bdi>}</dd>
        </div>
      </dl>
      {overspend && (
        <p className="plan-row__marker" data-testid="approval-row-over-budget">
          <WarningIcon />
          <span>
            {fillNodes(t('overBudgetByPercent'), {
              // Percentages read left to right (A.6 #5).
              percent: <bdi dir="ltr">{formatPercent(overspend.percent, language)}</bdi>,
            })}
          </span>
        </p>
      )}
    </li>
  );
}
