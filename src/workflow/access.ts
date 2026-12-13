// Who may see and change which plan (Appendix A.5 #3, #6 and A.4 #2).
import type { Person, PlanRecord } from '../domain';

/** A.5 #3: a manager sees only their own plans; the Approver sees every plan that is not a Draft. */
export function canView(person: Person, plan: PlanRecord): boolean {
  return person.role === 'manager' ? plan.ownerId === person.id : plan.status !== 'draft';
}

/** A.4 #2: editable only while Draft or Returned, and only by the manager who owns it. */
export function canEdit(person: Person, plan: PlanRecord): boolean {
  return (
    person.role === 'manager' && plan.ownerId === person.id && (plan.status === 'draft' || plan.status === 'returned')
  );
}

export function visiblePlans(person: Person, plans: readonly PlanRecord[]): PlanRecord[] {
  return plans.filter((plan) => canView(person, plan));
}

/** A.5 #6: a hidden plan and a missing plan look the same (null), so a hidden plan is never revealed. */
export function findVisible(person: Person, plans: readonly PlanRecord[], id: string): PlanRecord | null {
  return plans.find((plan) => plan.id === id && canView(person, plan)) ?? null;
}
