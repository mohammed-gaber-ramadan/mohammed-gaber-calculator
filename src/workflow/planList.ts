// The manager's plan list (S-9): newest first by the stored UTC value (S-14 #6, A.6 #6), filtered by status.
import type { PlanRecord, PlanStatus } from '../domain';

/**
 * Newest first by `updatedAt`. Stored timestamps are all in the same UTC ISO form (A.6 #6), so comparing
 * the strings compares the moments, whatever the browser's time zone. Ties are broken by id for a stable order.
 */
export function sortNewestFirst(plans: readonly PlanRecord[]): PlanRecord[] {
  return [...plans].sort((a, b) =>
    a.updatedAt === b.updatedAt ? (a.id < b.id ? -1 : a.id > b.id ? 1 : 0) : a.updatedAt < b.updatedAt ? 1 : -1,
  );
}

export type StatusFilter = PlanStatus | 'all';

/** S-9 #3: only the plans in one status, or every plan for "all". */
export function filterByStatus(plans: readonly PlanRecord[], filter: StatusFilter): PlanRecord[] {
  return filter === 'all' ? [...plans] : plans.filter((plan) => plan.status === filter);
}

/** Compares two stored UTC timestamps (A.6 #6); a missing one sorts last. Ties fall back to the id. */
function byTime(pick: (plan: PlanRecord) => string | null, direction: 1 | -1) {
  return (a: PlanRecord, b: PlanRecord): number => {
    const x = pick(a);
    const y = pick(b);
    if (x !== y) {
      if (x === null) return 1;
      if (y === null) return -1;
      return x < y ? -direction : direction;
    }
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  };
}

/** S-15 #1: every Submitted plan, the oldest submission first. */
export function awaitingDecision(plans: readonly PlanRecord[]): PlanRecord[] {
  return plans.filter((plan) => plan.status === 'submitted').sort(byTime((plan) => plan.submittedAt, 1));
}

/** S-15 #3: every Approved and Returned plan, the most recent decision first, by the stored UTC `decidedAt`. */
export function decidedPlans(plans: readonly PlanRecord[]): PlanRecord[] {
  return plans
    .filter((plan) => plan.status === 'approved' || plan.status === 'returned')
    .sort(byTime((plan) => plan.decidedAt, -1));
}
