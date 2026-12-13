import { useEffect, useRef } from 'react';
import type { Person, PlanRecord } from '../domain';
import { canOpenScreen, startScreenOf, type Screen } from '../workflow';
import { AppHeader } from './AppHeader';
import { hrefOf, navigate, useRoute, type Route } from './routing';
import { useLanguage } from './i18n/LanguageContext';
import { setFlash } from './flash';
import { NoAccessScreen, PlaceholderScreen } from './screens/MessageScreens';
import { MyPlansScreen } from './screens/plan-list/MyPlansScreen';
import { PlanEditor } from './screens/plan-editor/PlanEditor';
import { PlanScreen } from './screens/PlanScreen';
import { outcomeOf } from './screens/planOutcome';
import { planService } from './services';
import { LeavePromptProvider } from './unsaved/LeavePromptProvider';
import { SignInScreen } from './screens/SignInScreen';
import { useSession } from './session/SessionContext';

const SCREEN_HEADINGS = {
  'my-plans': 'myPlansHeading',
  'new-plan': 'newPlanHeading',
  'awaiting-decision': 'awaitingDecisionHeading',
} as const satisfies Record<Screen, string>;

export function App() {
  const { person } = useSession();
  const route = useRoute();
  const atStart = route.kind === 'start' || route.kind === 'sign-in';

  // A signed-in person at the sign-in or an unknown address goes to their start screen (A.5 #8).
  useEffect(() => {
    if (person && atStart) navigate({ kind: 'screen', screen: startScreenOf(person.role) }, { replace: true });
  }, [person, atStart]);

  // GR-4 #2: after sign-in, sign-out or a change of screen, focus goes to the new screen's heading,
  // so keyboard and screen-reader users start there. The first load keeps the browser's focus.
  const where = person ? `${person.id} ${hrefOf(route)}` : 'signed-out';
  const shownWhere = useRef(where);
  useEffect(() => {
    if (shownWhere.current === where) return;
    shownWhere.current = where;
    document.querySelector<HTMLElement>('main h1')?.focus();
  }, [where]);

  return (
    <LeavePromptProvider>
      <AppHeader />
      {/* A.5 #4: signed out, every address shows the sign-in screen and loads no plan data. */}
      {person ? <SignedInScreen person={person} route={route} /> : <SignInScreen />}
    </LeavePromptProvider>
  );
}

function SignedInScreen({ person, route }: { person: Person; route: Route }) {
  if (route.kind === 'plan') return <PlanScreen key={`${person.id}:${route.id}`} person={person} id={route.id} />;
  const screen = route.kind === 'screen' ? route.screen : startScreenOf(person.role);
  if (!canOpenScreen(person.role, screen)) return <NoAccessScreen person={person} />;
  if (screen === 'new-plan') return <NewPlanScreen person={person} />;
  if (screen === 'my-plans') return <MyPlansScreen person={person} />;
  return <PlaceholderScreen heading={SCREEN_HEADINGS[screen]} />;
}

/**
 * A new plan in the editor (S-1 to S-5). The first save creates the Draft (S-6 #1) and moves to the plan's
 * own address without a new history entry, so Back does not return to an empty form. Submitting a new
 * plan creates it and then submits it (S-7).
 */
function NewPlanScreen({ person }: { person: Person }) {
  const { t } = useLanguage();
  // Set once the plan exists, so a retry after a failed submit does not create it twice.
  const created = useRef<PlanRecord | null>(null);
  const openPlan = (plan: PlanRecord, message: 'draftSaved' | 'planSubmitted') => {
    setFlash(message);
    navigate({ kind: 'plan', id: plan.id }, { replace: true });
  };
  return (
    <PlanEditor
      heading={t('newPlanHeading')}
      onSave={async (input) => {
        const existing = created.current;
        const result = existing
          ? await planService.save(person, existing.id, existing.version, input)
          : await planService.create(person, input);
        return outcomeOf(result, (plan) => {
          openPlan(plan, 'draftSaved');
        });
      }}
      onSubmit={async (input) => {
        let plan = created.current;
        if (!plan) {
          const made = await planService.create(person, input);
          if (!made.ok) return outcomeOf(made, () => undefined);
          plan = made.value;
          created.current = plan;
        }
        const submitted = await planService.submit(person, plan.id, plan.version, input);
        if (!submitted.ok) {
          // The Draft exists now: open it at its own address, so it is not shown as unsaved, and say
          // that it was saved but not submitted.
          const saved = plan;
          return {
            ok: true,
            after: () => {
              setFlash('draftSavedNotSubmitted', 'error');
              navigate({ kind: 'plan', id: saved.id }, { replace: true });
            },
          };
        }
        return outcomeOf(submitted, (next) => {
          openPlan(next, 'planSubmitted');
        });
      }}
    />
  );
}
