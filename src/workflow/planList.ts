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
