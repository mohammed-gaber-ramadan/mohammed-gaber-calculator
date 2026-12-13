// An in-memory PlanRepository for workflow tests. It follows the interface's version rules,
// so the workflow is tested against the contract, not against localStorage.
import type { PlanList, PlanRecord, PlanRepository, RepositoryResult } from '../domain';

const ok = <T>(value: T): RepositoryResult<T> => ({ ok: true, value });

export class MemoryRepository implements PlanRepository {
  readonly plans = new Map<string, PlanRecord>();
  unavailable = false;

  constructor(plans: PlanRecord[] = []) {
    for (const plan of plans) this.plans.set(plan.id, structuredClone(plan));
  }

  private down<T>(): RepositoryResult<T> {
    return { ok: false, error: { kind: 'storage-unavailable', reason: 'write-failed' } };
  }

  list(): Promise<RepositoryResult<PlanList>> {
    if (this.unavailable) return Promise.resolve(this.down());
    return Promise.resolve(ok({ plans: [...this.plans.values()].map((p) => structuredClone(p)), unreadable: 0 }));
  }

  get(id: string): Promise<RepositoryResult<PlanRecord>> {
    const plan = this.plans.get(id);
    return Promise.resolve(plan ? ok(structuredClone(plan)) : { ok: false, error: { kind: 'not-found' } });
  }

  create(plan: PlanRecord): Promise<RepositoryResult<PlanRecord>> {
    if (this.unavailable) return Promise.resolve(this.down());
    if (this.plans.has(plan.id)) return Promise.resolve({ ok: false, error: { kind: 'conflict' } });
    this.plans.set(plan.id, structuredClone(plan));
    return Promise.resolve(ok(structuredClone(plan)));
  }

  update(plan: PlanRecord, expectedVersion: number): Promise<RepositoryResult<PlanRecord>> {
    if (this.unavailable) return Promise.resolve(this.down());
    const current = this.plans.get(plan.id);
    if (!current) return Promise.resolve({ ok: false, error: { kind: 'not-found' } });
    if (current.version !== expectedVersion) return Promise.resolve({ ok: false, error: { kind: 'conflict' } });
    const stored = { ...structuredClone(plan), version: expectedVersion + 1 };
    this.plans.set(plan.id, stored);
    return Promise.resolve(ok(structuredClone(stored)));
  }

  remove(id: string, expectedVersion: number): Promise<RepositoryResult<null>> {
    if (this.unavailable) return Promise.resolve(this.down());
    const current = this.plans.get(id);
    if (!current) return Promise.resolve({ ok: false, error: { kind: 'not-found' } });
    if (current.version !== expectedVersion) return Promise.resolve({ ok: false, error: { kind: 'conflict' } });
    this.plans.delete(id);
    return Promise.resolve(ok(null));
  }

  ensureSampleData(): Promise<RepositoryResult<{ loaded: boolean }>> {
    return Promise.resolve(ok({ loaded: false }));
  }

  resetToSampleData(): Promise<RepositoryResult<null>> {
    this.plans.clear();
    return Promise.resolve(ok(null));
  }
}
