// The PlanRepository interface: how the workflow reaches stored plans.
// It is a type in the domain so that both the workflow and the data layer can import it
// (each may import only the domain). The localStorage adapter in src/data implements it,
// and a backend API could replace that adapter without changing any other layer (S-23 #4).
import type { PlanRecord } from './planRecord';

/** Why storage could not be used: none, a failed write (for example, full), or data from an unknown version. */
export type StorageProblem = 'unavailable' | 'write-failed' | 'unsupported-schema-version';

export type RepositoryError =
  | { kind: 'not-found' }
  /** The stored plan is not the version the caller read, or the id is already taken. */
  | { kind: 'conflict' }
  | { kind: 'storage-unavailable'; reason: StorageProblem };

export type RepositoryResult<T> = { ok: true; value: T } | { ok: false; error: RepositoryError };

export interface PlanList {
  plans: PlanRecord[];
  /** Stored plans that could not be read (GR-6 #5). They are skipped, never overwritten. */
  unreadable: number;
}

export interface PlanRepository {
  list(): Promise<RepositoryResult<PlanList>>;
  /** not-found when the plan is missing or cannot be read. */
  get(id: string): Promise<RepositoryResult<PlanRecord>>;
  /** Stores a new plan as given. conflict if the id is already used. */
  create(plan: PlanRecord): Promise<RepositoryResult<PlanRecord>>;
  /** Stores the plan with version `expectedVersion + 1`, only if the stored version is `expectedVersion`. */
  update(plan: PlanRecord, expectedVersion: number): Promise<RepositoryResult<PlanRecord>>;
  /** Removes the plan, only if the stored version is `expectedVersion`. */
  remove(id: string, expectedVersion: number): Promise<RepositoryResult<null>>;
  /** DR-1: loads the sample plans the first time only. `loaded` says whether they were loaded now. */
  ensureSampleData(now: Date): Promise<RepositoryResult<{ loaded: boolean }>>;
  /** DR-2: replaces every plan with the original sample plans. */
  resetToSampleData(now: Date): Promise<RepositoryResult<null>>;
}
