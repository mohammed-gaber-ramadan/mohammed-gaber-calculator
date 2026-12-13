import { useEffect } from 'react';
import type { Person } from '../domain';
import { canOpenScreen, startScreenOf, type Screen } from '../workflow';
import { AppHeader } from './AppHeader';
import { navigate, useRoute, type Route } from './routing';
import { NoAccessScreen, PlaceholderScreen } from './screens/MessageScreens';
import { PlanScreen } from './screens/PlanScreen';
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

  return (
    <>
      <AppHeader />
      {/* A.5 #4: signed out, every address shows the sign-in screen and loads no plan data. */}
      {person ? <SignedInScreen person={person} route={route} /> : <SignInScreen />}
    </>
  );
}

function SignedInScreen({ person, route }: { person: Person; route: Route }) {
  if (route.kind === 'plan') return <PlanScreen key={`${person.id}:${route.id}`} person={person} id={route.id} />;
  const screen = route.kind === 'screen' ? route.screen : startScreenOf(person.role);
  if (!canOpenScreen(person.role, screen)) return <NoAccessScreen person={person} />;
  return <PlaceholderScreen heading={SCREEN_HEADINGS[screen]} />;
}
