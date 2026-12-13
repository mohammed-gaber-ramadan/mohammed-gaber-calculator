import type { HistoryEntry, PlanRecord } from '../../../domain';

/** The latest return, while the plan is Returned (S-10 #1, S-11 #1). */
export function latestReturn(plan: PlanRecord): HistoryEntry | null {
  if (plan.status !== 'returned') return null;
  return [...plan.history].reverse().find((entry) => entry.action === 'returned') ?? null;
}
