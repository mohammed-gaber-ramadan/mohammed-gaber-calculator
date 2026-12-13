import { describe, expect, it } from 'vitest';
import { MemoryStorage } from '../test/memoryStorage';
import { DEMO_APPROVER, DEMO_MANAGER, SECOND_MANAGER } from './demoPeople';
import { SESSION_KEY, createSessionStore } from './sessionStore';

describe('session store (A.5 #7, #9)', () => {
  it('A.5 #7: a saved sign-in is read back after a reload', () => {
    const storage = new MemoryStorage();
    createSessionStore(() => storage).write(DEMO_MANAGER);
    expect(storage.getItem(SESSION_KEY)).toBe(DEMO_MANAGER.id);
    expect(createSessionStore(() => storage).read()).toEqual(DEMO_MANAGER);
  });

  it('A.5 #7: sign-out removes the saved sign-in', () => {
    const storage = new MemoryStorage();
    const store = createSessionStore(() => storage);
    store.write(DEMO_APPROVER);
    store.clear();
    expect(store.read()).toBeNull();
    expect(storage.getItem(SESSION_KEY)).toBeNull();
  });

  it('A.5 #7: if removing is refused at sign-out, the stored value still reads as signed out', () => {
    const storage = new MemoryStorage();
    const store = createSessionStore(() => storage);
    store.write(DEMO_MANAGER);
    storage.failRemoves = true;
    store.clear();
    expect(store.read()).toBeNull();
  });

  it('GR-6 #5: an edited or unknown value means signed out, including a person with no sign-in', () => {
    const storage = new MemoryStorage();
    const store = createSessionStore(() => storage);
    for (const value of ['', 'nobody', '{"id":"manager-layla"}', '<script>', SECOND_MANAGER.id]) {
      storage.setItem(SESSION_KEY, value);
      expect(store.read()).toBeNull();
    }
  });

  it('unavailable or failing storage means signed out and never throws', () => {
    expect(createSessionStore(() => undefined).read()).toBeNull();
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('full');
      },
      removeItem: () => {
        throw new Error('blocked');
      },
    } as unknown as Storage;
    const store = createSessionStore(() => broken);
    expect(store.read()).toBeNull();
    expect(() => {
      store.write(DEMO_MANAGER);
      store.clear();
    }).not.toThrow();
    expect(() => {
      createSessionStore(() => undefined).write(DEMO_MANAGER);
    }).not.toThrow();
  });
});
