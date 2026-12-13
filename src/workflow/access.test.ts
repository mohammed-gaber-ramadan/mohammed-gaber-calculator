import { describe, expect, it } from 'vitest';
import { canEdit, canView, findVisible, visiblePlans } from './access';
import { approver, manager, otherManager, planRecord } from '../test/fixtures';
import type { PlanStatus } from '../domain';

const STATUSES: PlanStatus[] = ['draft', 'submitted', 'approved', 'returned'];
const mine = STATUSES.map((s, i) => planRecord(s, { id: `mine-${i}` }));
const theirs = STATUSES.map((s, i) => planRecord(s, { id: `theirs-${i}`, owner: otherManager }));
const all = [...mine, ...theirs];

describe('A.5 access', () => {
  it('A.5 #3, S-9 #5: an L&D Manager sees only their own plans, in every status', () => {
    expect(visiblePlans(manager, all).map((p) => p.id)).toEqual(mine.map((p) => p.id));
  });

  it('A.5 #3, S-15 #4: the Approver sees every plan that is not a Draft, from every manager', () => {
    expect(visiblePlans(approver, all).map((p) => p.id)).toEqual(
      all.filter((p) => p.status !== 'draft').map((p) => p.id),
    );
  });

  it('A.5 #6, S-12 #7: another manager\'s plan and a missing plan are both "not found"', () => {
    expect(findVisible(manager, all, 'theirs-1')).toBeNull();
    expect(findVisible(manager, all, 'no-such-plan')).toBeNull();
    expect(findVisible(manager, all, 'mine-1')?.id).toBe('mine-1');
  });

  it('S-20 #4: a Draft is "not found" for the Approver', () => {
    expect(canView(approver, planRecord('draft'))).toBe(false);
    expect(findVisible(approver, all, 'mine-0')).toBeNull();
  });

  it('A.4 #2: a plan is editable only while Draft or Returned, and only by its owner', () => {
    expect(STATUSES.filter((s) => canEdit(manager, planRecord(s)))).toEqual(['draft', 'returned']);
    expect(STATUSES.some((s) => canEdit(otherManager, planRecord(s)))).toBe(false);
  });

  it('S-16 #3: the Approver can never edit a plan', () => {
    expect(STATUSES.some((s) => canEdit(approver, planRecord(s)))).toBe(false);
  });
});
