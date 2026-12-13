import { createContext, useContext } from 'react';
import type { Person } from '../../domain';
import type { SignInResult } from '../../workflow';

export interface SessionContextValue {
  /** The signed-in person, or null when signed out. */
  person: Person | null;
  signIn: (email: string, password: string) => Promise<SignInResult>;
  signOut: () => void;
}

export const SessionContext = createContext<SessionContextValue | null>(null);

export function useSession(): SessionContextValue {
  const value = useContext(SessionContext);
  if (!value) throw new Error('useSession must be used inside SessionProvider');
  return value;
}
