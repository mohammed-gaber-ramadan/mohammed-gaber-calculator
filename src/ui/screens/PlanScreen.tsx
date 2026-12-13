import { useEffect, useId, useState } from 'react';
import type { Person, PlanRecord } from '../../domain';
import { useLanguage } from '../i18n/LanguageContext';
import { planService } from '../services';

type Loaded = { state: 'loading' } | { state: 'found'; plan: PlanRecord } | { state: 'not-found' } | { state: 'unreadable' };

/**
 * A plan's page. A.5 #6: a plan the person may not see looks exactly like a missing one.
 * Slices 4 to 6 fill in the plan itself; for now it shows the plan's name.
 */
export function PlanScreen({ person, id }: { person: Person; id: string }) {
  const { t } = useLanguage();
  const headingId = useId();
  const [loaded, setLoaded] = useState<Loaded>({ state: 'loading' });

  useEffect(() => {
    // App keys this screen by person and plan id, so a new plan starts again at 'loading'.
    let current = true;
    void planService.open(person, id).then((result) => {
      if (!current) return;
      if (result.ok) setLoaded({ state: 'found', plan: result.value });
      else setLoaded({ state: result.error.kind === 'storage-unavailable' ? 'unreadable' : 'not-found' });
    }, () => {
      if (current) setLoaded({ state: 'unreadable' });
    });
    return () => {
      current = false;
    };
  }, [person, id]);

  const message = { loading: 'loading', 'not-found': 'planNotFound', unreadable: 'storageUnreadable' } as const;

  // One heading element for every state, so focus placed on it survives the load.
  return (
    <main className="app-main">
      <section className="card" aria-labelledby={headingId}>
        {/* User-entered text, rendered as text in its own direction (A.3 #6, A.6 #5). */}
        <h1 id={headingId} tabIndex={-1} dir={loaded.state === 'found' ? 'auto' : undefined}>
          {loaded.state === 'found' ? loaded.plan.input.name : t(message[loaded.state])}
        </h1>
      </section>
    </main>
  );
}
