import { useId } from 'react';
import type { Person } from '../../domain';
import { startScreenOf } from '../../workflow';
import { useLanguage } from '../i18n/LanguageContext';
import type { MessageKey } from '../i18n/en';
import { hrefOf } from '../routing';

function Card({ heading, children }: { heading: string; children?: React.ReactNode }) {
  const id = useId();
  return (
    <main className="app-main">
      <section className="card" aria-labelledby={id}>
        <h1 id={id} tabIndex={-1}>
          {heading}
        </h1>
        {children}
      </section>
    </main>
  );
}

/** A role's own screen. Slices 4 to 6 replace these with the real lists and editor. */
export function PlaceholderScreen({ heading }: { heading: MessageKey }) {
  const { t } = useLanguage();
  return <Card heading={t(heading)} />;
}

/** The manager's start screen until slice 5 builds the plan list (S-9): a way to start a new plan. */
export function MyPlansPlaceholder() {
  const { t } = useLanguage();
  return (
    <Card heading={t('myPlansHeading')}>
      <p>
        <a className="button button--primary" href={hrefOf({ kind: 'screen', screen: 'new-plan' })}>
          {t('newPlanHeading')}
        </a>
      </p>
    </Card>
  );
}

export function MessageScreen({ message }: { message: MessageKey }) {
  const { t } = useLanguage();
  return <Card heading={t(message)} />;
}

/** A.5 #5, S-12 #8, S-20 #3: the other role's screen, with a link to the person's own start screen. */
export function NoAccessScreen({ person }: { person: Person }) {
  const { t } = useLanguage();
  const start = startScreenOf(person.role);
  return (
    <Card heading={t('noAccess')}>
      <p>
        <a href={hrefOf({ kind: 'screen', screen: start })}>
          {t(start === 'my-plans' ? 'backToMyPlans' : 'backToAwaitingDecision')}
        </a>
      </p>
    </Card>
  );
}
