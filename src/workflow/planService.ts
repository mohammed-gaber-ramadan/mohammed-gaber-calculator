// The plan workflow over a PlanRepository: each action re-reads the plan, checks access and the
// A.4 rules, and stores the result only if the plan is still the version the user opened (A.4 #1).
import type {
  Person,
  PlanInput,
  PlanList,
  PlanRecord,
  PlanRepository,
  RepositoryError,
  RepositoryResult,
} from '../domain';
import { canView, visiblePlans } from './access';
import { applyAction, createPlan, type ActionRequest, type Refusal } from './transitions';

export type ServiceError = RepositoryError | { kind: 'refused'; refusal: Refusal };
export type ServiceResult<T> = { ok: true; value: T } | { ok: false; error: ServiceError };

export interface PlanServiceDeps {
  repository: PlanRepository;
  /** The current time; injected so tests are deterministic. */
  now: () => Date;
  newId: () => string;
}

const notFound = { ok: false as const, error: { kind: 'not-found' as const } };
const refused = (refusal: Refusal) => ({ ok: false as const, error: { kind: 'refused' as const, refusal } });

export function createPlanService({ repository, now, newId }: PlanServiceDeps) {
  /** Reads a plan the person may see. A hidden plan is "not found" (A.5 #6). */
  async function open(person: Person, id: string): Promise<ServiceResult<PlanRecord>> {
    const result = await repository.get(id);
    if (!result.ok) return result;
    return canView(person, result.value) ? result : notFound;
  }

  /** Re-reads the plan, checks it is the version the user opened, applies the action and stores it. */
  async function act(
    person: Person,
    id: string,
    expectedVersion: number,
    request: Omit<ActionRequest, 'actor' | 'now'> | ((plan: PlanRecord) => Omit<ActionRequest, 'actor' | 'now'>),
  ): Promise<ServiceResult<PlanRecord | null>> {
    const current = await open(person, id);
    if (!current.ok) return current;
    const plan = current.value;
    if (plan.version !== expectedVersion) return { ok: false, error: { kind: 'conflict' } };

    const asked = typeof request === 'function' ? request(plan) : request;
    const next = applyAction(plan, { ...asked, actor: person, now: now() });
    if (!next.ok) return refused(next.refusal);

    const stored: RepositoryResult<PlanRecord | null> =
      next.plan === null ? await repository.remove(id, expectedVersion) : await repository.update(next.plan, expectedVersion);
    return stored;
  }

  const asPlan = (result: ServiceResult<PlanRecord | null>): ServiceResult<PlanRecord> =>
    result.ok && result.value === null ? notFound : (result as ServiceResult<PlanRecord>);

  return {
    open,

    /** S-9, S-15: the plans this person may see, and how many stored plans could not be read (GR-6 #5). */
    async listFor(person: Person): Promise<ServiceResult<PlanList>> {
      const result = await repository.list();
      if (!result.ok) return result;
      return { ok: true, value: { plans: visiblePlans(person, result.value.plans), unreadable: result.value.unreadable } };
    },

    /** S-6 #1: a new Draft. */
    async create(person: Person, input: PlanInput): Promise<ServiceResult<PlanRecord>> {
      const created = createPlan({ id: newId(), owner: person, input, now: now() });
      if (!created.ok) return refused(created.refusal);
      return repository.create(created.plan);
    },

    /** S-6, S-11 #2: saves a Draft or Returned plan; the status does not change. */
    async save(person: Person, id: string, expectedVersion: number, input: PlanInput) {
      return asPlan(await act(person, id, expectedVersion, { action: 'save', input }));
    },

    /** S-7, S-11 #3: Draft → Submitted ("Submitted"), Returned → Submitted ("Resubmitted"). */
    async submit(person: Person, id: string, expectedVersion: number, input?: PlanInput) {
      return asPlan(
        await act(person, id, expectedVersion, (plan) => ({
          action: plan.status === 'returned' ? 'resubmit' : 'submit',
          input,
        })),
      );
    },

    /** S-17. */
    async approve(person: Person, id: string, expectedVersion: number) {
      return asPlan(await act(person, id, expectedVersion, { action: 'approve' }));
    },

    /** S-18. */
    async returnPlan(person: Person, id: string, expectedVersion: number, reason: string) {
      return asPlan(await act(person, id, expectedVersion, { action: 'return', reason }));
    },

    /** S-8. */
    async deleteDraft(person: Person, id: string, expectedVersion: number): Promise<ServiceResult<null>> {
      const result = await act(person, id, expectedVersion, { action: 'delete' });
      return result.ok ? { ok: true, value: null } : result;
    },
  };
}

export type PlanService = ReturnType<typeof createPlanService>;
