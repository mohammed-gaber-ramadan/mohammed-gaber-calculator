import { useEffect, useId, useState } from 'react';
import type { Person, PlanRecord } from '../../domain';
import { canEdit } from '../../workflow';
import { setFlash, takeFlash } from '../flash';
import { navigate } from '../routing';
import { clearUnsavedCheck } from '../unsaved/leaveGuard';
import { useLanguage } from '../i18n/LanguageContext';
import { planService } from '../services';
import { PlanEditor } from './plan-editor/PlanEditor';
import { outcomeOf } from './planOutcome';
import { latestReturn } from './plan/latestReturn';
import { BackLink, BackToMyPlans } from './plan/BackLink';
import { DecisionPanel, type DecisionOutcome } from './plan/DecisionPanel';
import { HistoryList, ReturnedBanner, StatusLine } from './plan/PlanParts';
import { PlanView } from './plan/PlanView';

type Loaded = { state: 'loading' } | { state: 'found'; plan: PlanRecord } | { state: 'not-found' } | { state: 'unreadable' };

/**
 * A plan's page. A.5 #6: a plan the person may not see looks exactly like a missing one.
 * A Draft or Returned plan of the manager's own opens in the editor (A.4 #2); any other plan is read-only.
 */
export function PlanScreen({ person, id }: { person: Person; id: string }) {
  const { t } = useLanguage();
  const headingId = useId();
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });
  const [arrival] = useState(() => takeFlash());
  const [submitted, setSubmitted] = useState(false);
  const [decision, setDecision] = useState<DecisionOutcome | null>(null);

  useEffect(() => {
    // App keys this screen by person and plan id, so a new plan starts again at 'loading'.
    let current = true;
    void planService.open(person, id).then(
      (result) => {
        if (!current) return;
        if (result.ok) setLoaded({ state: 'found', plan: result.value });
        else setLoaded({ state: result.error.kind === 'storage-unavailable' ? 'unreadable' : 'not-found' });
      },
      () => {
        if (current) setLoaded({ state: 'unreadable' });
      },
    );
    return () => {
      current = false;
    };
  }, [person, id]);

  // The loading heading is replaced by the plan's own heading; if it had focus, focus follows (GR-4 #2).
  const isFound = loaded.state === 'found';
  useEffect(() => {
    if (isFound && (document.activeElement === null || document.activeElement === document.body)) {
      document.querySelector<HTMLElement>('main h1')?.focus();
    }
  }, [isFound]);

  // S-7 #1: after a submit the plan is shown read-only; focus goes to its heading so the change is noticed.
  // S-17 #1, S-18 #2: the same after an Approver's decision.
  const decided = submitted || decision?.kind === 'decided';
  useEffect(() => {
    if (decided) document.getElementById(headingId)?.focus();
  }, [decided, headingId]);

  if (loaded.state === 'found') {
    const { plan } = loaded;
    const keep = (next: PlanRecord) => {
      setLoaded({ state: 'found', plan: next });
    };

    if (canEdit(person, plan)) {
      const returned = latestReturn(plan);
      return (
        <PlanEditor
          key={plan.id}
          heading={plan.input.name}
          backLink={<BackToMyPlans />}
          initial={plan.input}
          initialMessage={arrival}
          resubmit={plan.status === 'returned'}
          banner={
            <>
              <StatusLine status={plan.status} />
              {returned && <ReturnedBanner entry={returned} />}
            </>
          }
          footer={<HistoryList history={plan.history} />}
          onSave={async (input) => outcomeOf(await planService.save(person, plan.id, plan.version, input), keep)}
          onSubmit={async (input) =>
            outcomeOf(await planService.submit(person, plan.id, plan.version, input), (next) => {
              setSubmitted(true);
              keep(next);
            })
          }
          onDelete={
            plan.status === 'draft'
              ? async () =>
                  outcomeOf(await planService.deleteDraft(person, plan.id, plan.version), () => {
                    // S-8 #1: back to the list, which says "Draft deleted"; Back cannot return to the deleted plan.
                    setFlash('draftDeleted');
                    navigate({ kind: 'screen', screen: 'my-plans' }, { replace: true });
                  })
              : undefined
          }
        />
      );
    }

    if (person.role === 'approver') {
      const failure = decision?.kind === 'failed' ? decision.message : null;
      return (
        <PlanView
          plan={plan}
          headingId={headingId}
          backLink={
            // Back to the list the plan is in now.
            plan.status === 'submitted' ? (
              <BackLink screen="awaiting-decision" label="backToAwaitingDecision" />
            ) : (
              <BackLink screen="decided" label="backToDecided" />
            )
          }
          message={
            <>
              <div role="status" data-testid="plan-status-message">
                {decision?.kind === 'decided' && <p className="notice notice--success">{t(decision.message)}</p>}
              </div>
              <div role="alert" data-testid="plan-error-message">
                {failure && (
                  <div className="notice notice--error">
                    <p>{t(failure)}</p>
                    {failure !== 'decisionFailed' && (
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
            </>
          }
          actions={
            // S-16 #3, S-17 #2: decision controls only while the plan is Submitted.
            plan.status === 'submitted' && (
              <DecisionPanel
                key={`${plan.id}:${String(plan.version)}`}
                person={person}
                plan={plan}
                onOutcome={(outcome) => {
                  setDecision(outcome);
                  if (outcome.kind === 'decided') keep(outcome.plan);
                }}
              />
            )
          }
        />
      );
    }

    const message = submitted ? 'planSubmitted' : arrival?.kind === 'status' ? arrival.key : null;
    return (
      <PlanView
        plan={plan}
        headingId={headingId}
        backLink={<BackToMyPlans />}
        message={
          <div role="status" data-testid="plan-status-message">
            {message && <p className="notice notice--success">{t(message)}</p>}
          </div>
        }
      />
    );
  }

  const text = { loading: 'loading', 'not-found': 'planNotFound', unreadable: 'storageUnreadable' } as const;
  // One heading element for every state, so focus placed on it survives the load.
  return (
    <main className="app-main">
      <section className="card" aria-labelledby={headingId}>
        <h1 id={headingId} tabIndex={-1}>
          {t(text[loaded.state])}
        </h1>
      </section>
    </main>
  );
}
