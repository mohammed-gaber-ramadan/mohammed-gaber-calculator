// Remembers who is signed in, until sign-out (Appendix A.5 #7, #9). Only the person's id is stored.
import type { Person } from '../domain';
import { DEMO_ACCOUNTS } from './demoPeople';
import { browserLocalStorage } from './localStorageRepository';

export const SESSION_KEY = 'tbc.session';

export interface SessionStore {
  /** The signed-in person, or null. Anything but a demo account's id means signed out (GR-6 #5). */
  read(): Person | null;
  write(person: Person): void;
  clear(): void;
}

export function createSessionStore(getStorage: () => Storage | undefined = browserLocalStorage): SessionStore {
  // Storage may be blocked, full or edited by hand: every call is guarded and never throws.
  function guarded<T>(body: (storage: Storage) => T, fallback: T): T {
    try {
      const storage = getStorage();
      return storage ? body(storage) : fallback;
    } catch {
      return fallback;
    }
  }

  return {
    read: () =>
      guarded((storage) => {
        const id = storage.getItem(SESSION_KEY);
        return DEMO_ACCOUNTS.find((account) => account.person.id === id)?.person ?? null;
      }, null),
    write: (person) => {
      // If it cannot be saved, the person is still signed in until the page is reloaded.
      guarded((storage) => {
        storage.setItem(SESSION_KEY, person.id);
      }, undefined);
    },
    clear: () => {
      guarded((storage) => {
        try {
          storage.removeItem(SESSION_KEY);
        } catch {
          // If removing is refused, an empty value still reads as signed out after a reload.
          storage.setItem(SESSION_KEY, '');
        }
      }, undefined);
    },
  };
}
