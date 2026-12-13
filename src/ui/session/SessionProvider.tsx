import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { Person } from '../../domain';
import { DEMO_ACCOUNTS, SESSION_KEY } from '../../data';
import { signIn as checkCredentials, startScreenOf } from '../../workflow';
import { navigate } from '../routing';
import { repository, sessionStore } from '../services';
import { SessionContext, type SessionContextValue } from './SessionContext';

export function SessionProvider({ children }: { children: ReactNode }) {
  // A.5 #7: a saved sign-in survives a reload.
  const [person, setPerson] = useState<Person | null>(() => sessionStore.read());

  const signIn = useCallback(async (email: string, password: string) => {
    const result = checkCredentials(DEMO_ACCOUNTS, email, password);
    if (!result.ok) return result;
    // DR-1 #1: sample plans load on the first sign-in only. If storage is unavailable, sign-in still
    // works; the plan screens report the storage problem.
    await repository.ensureSampleData(new Date());
    sessionStore.write(result.person);
    setPerson(result.person);
    // A.5 #8: land on the role's start screen. Replace, so Back does not return to the form.
    navigate({ kind: 'screen', screen: startScreenOf(result.person.role) }, { replace: true });
    return result;
  }, []);

  // S-12 #5, S-20 #6: clearing the person unmounts every screen that holds plan data, so Back and
  // direct addresses show only the sign-in screen.
  const signOut = useCallback(() => {
    sessionStore.clear();
    setPerson(null);
    navigate({ kind: 'sign-in' }, { replace: true });
  }, []);

  // Signing in or out in another tab changes this tab too, so no tab keeps showing plan data.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === SESSION_KEY || event.key === null) setPerson(sessionStore.read());
    };
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const value = useMemo<SessionContextValue>(() => ({ person, signIn, signOut }), [person, signIn, signOut]);
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
