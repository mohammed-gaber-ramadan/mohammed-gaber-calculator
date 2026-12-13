// PlanRepository on the browser's Web Storage (localStorage).
// One key per plan, so a malformed plan never stops the others from loading and is never overwritten (GR-6 #5).
// A schema version key guards against data written by another version of the app.
import type {
  PlanList,
  PlanRecord,
  PlanRepository,
  RepositoryError,
  RepositoryResult,
  StorageProblem,
} from '../domain';
import { migratePlanV1ToV2 } from './migrations';
import { parsePlanRecord } from './parsePlanRecord';
import { samplePlans } from './sampleData';

export const PLAN_KEY_PREFIX = 'tbc.plan.';
export const SAMPLE_LOADED_KEY = 'tbc.sampleLoaded';
export const SCHEMA_VERSION_KEY = 'tbc.schemaVersion';
/** 2: the period is a start and an end date (A.3). Version 1 data is migrated on first use. */
export const SCHEMA_VERSION = 2;

type Result<T> = RepositoryResult<T>;

const ok = <T>(value: T): Result<T> => ({ ok: true, value });
const fail = <T>(error: RepositoryError): Result<T> => ({ ok: false, error });
const unavailable = <T>(reason: StorageProblem): Result<T> => fail({ kind: 'storage-unavailable', reason });
const NOT_FOUND: RepositoryError = { kind: 'not-found' };
const CONFLICT: RepositoryError = { kind: 'conflict' };

const keyOf = (id: string) => PLAN_KEY_PREFIX + id;

/** The browser's localStorage, or undefined when the browser blocks it. */
export function browserLocalStorage(): Storage | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

/** A stored plan: missing, present and readable, or present but unreadable. */
type Slot = { kind: 'missing' } | { kind: 'plan'; plan: PlanRecord } | { kind: 'unreadable' };

function readSlot(storage: Storage, key: string): Slot {
  const raw = storage.getItem(key);
  if (raw === null) return { kind: 'missing' };
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return { kind: 'unreadable' };
  }
  const plan = parsePlanRecord(value);
  return plan !== null && key === keyOf(plan.id) ? { kind: 'plan', plan } : { kind: 'unreadable' };
}

function planKeys(storage: Storage): string[] {
  const keys: string[] = [];
  for (let i = 0; i < storage.length; i += 1) {
    const key = storage.key(i);
    if (key?.startsWith(PLAN_KEY_PREFIX)) keys.push(key);
  }
  return keys;
}

/** Writes each [key, value] in order; false if the store refuses (for example, it is full). */
function write(storage: Storage, items: [string, string][]): boolean {
  try {
    for (const [key, value] of items) storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Version 1 → 2: every plan is kept; each readable one gets empty period dates in place of its period
 * text. Plans are rewritten first and the version last, so a migration that fails part-way runs again
 * next time (it is safe to repeat). False if the store refuses a write.
 */
function migrateFromV1(storage: Storage): boolean {
  const items: [string, string][] = [];
  for (const key of planKeys(storage)) {
    const raw = storage.getItem(key);
    if (raw === null) continue;
    let value: unknown;
    try {
      value = JSON.parse(raw);
    } catch {
      continue; // Unreadable before, unreadable after: left exactly as it is.
    }
    const migrated = migratePlanV1ToV2(value);
    if (migrated !== value) items.push([key, JSON.stringify(migrated)]);
  }
  return write(storage, [...items, [SCHEMA_VERSION_KEY, String(SCHEMA_VERSION)]]);
}

const schemaItem = (): [string, string] => [SCHEMA_VERSION_KEY, String(SCHEMA_VERSION)];
const planItem = (plan: PlanRecord): [string, string] => [keyOf(plan.id), JSON.stringify(plan)];

export function createLocalStorageRepository(getStorage: () => Storage | undefined = browserLocalStorage): PlanRepository {
  /**
   * Runs `body` with a storage this version can use. An unknown schema version, or plans stored with
   * no version at all, is reported as unsupported, and nothing is read or written.
   */
  function withStorage<T>(body: (storage: Storage) => Result<T>): Promise<Result<T>> {
    let storage: Storage | undefined;
    try {
      storage = getStorage();
    } catch {
      storage = undefined;
    }
    if (storage === undefined) return Promise.resolve(unavailable('unavailable'));
    try {
      let version = storage.getItem(SCHEMA_VERSION_KEY);
      if (version === '1') {
        if (!migrateFromV1(storage)) return Promise.resolve(unavailable('write-failed'));
        version = String(SCHEMA_VERSION);
      }
      const supported = version === null ? planKeys(storage).length === 0 : version === String(SCHEMA_VERSION);
      if (!supported) return Promise.resolve(unavailable('unsupported-schema-version'));
      return Promise.resolve(body(storage));
    } catch {
      return Promise.resolve(unavailable('unavailable'));
    }
  }

  /** Reads the plan to change and checks it is the version the caller read. */
  function readForChange(storage: Storage, id: string, expectedVersion: number): Result<PlanRecord> {
    const slot = readSlot(storage, keyOf(id));
    if (slot.kind !== 'plan') return fail(NOT_FOUND);
    return slot.plan.version === expectedVersion ? ok(slot.plan) : fail(CONFLICT);
  }

  function loadSamples(storage: Storage, samples: PlanRecord[], now: Date): boolean {
    // The "loaded" marker is written last, so a load that fails part-way is tried again next time.
    return write(storage, [schemaItem(), ...samples.map(planItem), [SAMPLE_LOADED_KEY, now.toISOString()]]);
  }

  /** Removes a key; false if the store refuses. */
  function erase(storage: Storage, key: string): boolean {
    try {
      storage.removeItem(key);
      return true;
    } catch {
      return false;
    }
  }

  return {
    list() {
      return withStorage<PlanList>((storage) => {
        const plans: PlanRecord[] = [];
        let unreadable = 0;
        for (const key of planKeys(storage)) {
          const slot = readSlot(storage, key);
          if (slot.kind === 'plan') plans.push(slot.plan);
          else unreadable += 1;
        }
        return ok({ plans, unreadable });
      });
    },

    get(id) {
      return withStorage((storage) => {
        const slot = readSlot(storage, keyOf(id));
        return slot.kind === 'plan' ? ok(slot.plan) : fail(NOT_FOUND);
      });
    },

    create(plan) {
      return withStorage((storage) => {
        // An id in use, even by an unreadable plan, is never overwritten.
        if (storage.getItem(keyOf(plan.id)) !== null) return fail(CONFLICT);
        return write(storage, [schemaItem(), planItem(plan)]) ? ok(plan) : unavailable('write-failed');
      });
    },

    update(plan, expectedVersion) {
      return withStorage((storage) => {
        const current = readForChange(storage, plan.id, expectedVersion);
        if (!current.ok) return current;
        const stored: PlanRecord = { ...plan, version: expectedVersion + 1 };
        return write(storage, [planItem(stored)]) ? ok(stored) : unavailable('write-failed');
      });
    },

    remove(id, expectedVersion) {
      return withStorage((storage) => {
        const current = readForChange(storage, id, expectedVersion);
        if (!current.ok) return fail(current.error);
        return erase(storage, keyOf(id)) ? ok(null) : unavailable('write-failed');
      });
    },

    ensureSampleData(now) {
      return withStorage((storage) => {
        if (storage.getItem(SAMPLE_LOADED_KEY) !== null) return ok({ loaded: false });
        return loadSamples(storage, samplePlans(now), now) ? ok({ loaded: true }) : unavailable('write-failed');
      });
    },

    resetToSampleData(now) {
      return withStorage((storage) => {
        // Each sample gets a version above the one it replaces, so a tab still holding the old
        // version cannot save over the reset plan (A.4 #1).
        const samples = samplePlans(now).map((sample) => {
          const slot = readSlot(storage, keyOf(sample.id));
          return slot.kind === 'plan' ? { ...sample, version: slot.plan.version + 1 } : sample;
        });
        // Samples are written first and other plans removed after. Writes go one key at a time, so a
        // failure part-way can leave some sample plans already reset; it is reported as write-failed.
        if (!loadSamples(storage, samples, now)) return unavailable('write-failed');
        const keep = new Set(samples.map((p) => keyOf(p.id)));
        for (const key of planKeys(storage)) {
          if (!keep.has(key) && !erase(storage, key)) return unavailable('write-failed');
        }
        return ok(null);
      });
    },
  };
}
