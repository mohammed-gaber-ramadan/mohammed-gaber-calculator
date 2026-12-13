// People and plan records for workflow and data tests.
import type { HistoryEntry, Person, PlanInput, PlanRecord, PlanStatus } from '../domain';
import { planE } from './planE';

export const manager: Person = { id: 'manager-1', name: 'Test Manager', role: 'manager' };
export const otherManager: Person = { id: 'manager-2', name: 'Other Manager', role: 'manager' };
export const approver: Person = { id: 'approver-1', name: 'Test Approver', role: 'approver' };

export const T0 = new Date('2026-12-10T08:00:00.000Z');
export const T1 = new Date('2026-12-11T09:30:00.000Z');

const created = (owner: Person): HistoryEntry => ({
  action: 'created',
  actorId: owner.id,
  actorName: owner.name,
  at: T0.toISOString(),
});

/** A stored plan in the given status, owned by `manager` unless `owner` is given. Plan E with a budget of 30,000. */
export function planRecord(
  status: PlanStatus = 'draft',
  overrides: Partial<PlanRecord> & { owner?: Person; input?: PlanInput } = {},
): PlanRecord {
  const { owner = manager, ...rest } = overrides;
  const history: HistoryEntry[] = [created(owner)];
  const at = T0.toISOString();
  if (status !== 'draft') history.push({ action: 'submitted', actorId: owner.id, actorName: owner.name, at });
  if (status === 'approved') history.push({ action: 'approved', actorId: approver.id, actorName: approver.name, at });
  if (status === 'returned') {
    history.push({ action: 'returned', actorId: approver.id, actorName: approver.name, at, reason: 'Reduce Course A learners' });
  }
  return {
    id: 'plan-1',
    ownerId: owner.id,
    ownerName: owner.name,
    status,
    input: planE({ budget: '30,000' }),
    history,
    version: 1,
    createdAt: at,
    updatedAt: at,
    submittedAt: status === 'draft' ? null : at,
    decidedAt: status === 'approved' || status === 'returned' ? at : null,
    ...rest,
  };
}
