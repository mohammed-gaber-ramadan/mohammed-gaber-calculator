import { describe, expect, it } from 'vitest';
import type { Person, PlanStatus } from '../domain';
import { applyAction, createPlan, type PlanAction } from './transitions';
import { approver, manager, otherManager, planRecord, T0, T1 } from '../test/fixtures';
import { planE } from '../test/planE';

const STATUSES: PlanStatus[] = ['draft', 'submitted', 'approved', 'returned'];
const ACTIONS: PlanAction[] = ['save', 'submit', 'resubmit', 'approve', 'return', 'delete'];

// Appendix A.4: [from, action, who, to]. null "to" means the plan is removed.
const ALLOWED: [PlanStatus, PlanAction, Person, PlanStatus | null][] = [
  ['draft', 'save', manager, 'draft'],
  ['draft', 'submit', manager, 'submitted'],
  ['draft', 'delete', manager, null],
  ['submitted', 'approve', approver, 'approved'],
  ['submitted', 'return', approver, 'returned'],
  ['returned', 'save', manager, 'returned'],
  ['returned', 'resubmit', manager, 'submitted'],
];

const REASON = 'Reduce Course A learners to 15 and resubmit';

describe('createPlan', () => {
  it('S-6 #1, A.4 #3: a new plan is a Draft with one "Created" entry naming the manager and the UTC time', () => {
    const result = createPlan({ id: 'p1', owner: manager, input: planE(), now: T0 });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.plan.status).toBe('draft');
    expect(result.plan.ownerId).toBe(manager.id);
    expect(result.plan.version).toBe(1);
    expect(result.plan.history).toEqual([
      { action: 'created', actorId: manager.id, actorName: manager.name, at: '2026-12-10T08:00:00.000Z' },
    ]);
    expect(result.plan.submittedAt).toBeNull();
    expect(result.plan.decidedAt).toBeNull();
  });

  it('S-6 #4: a draft with empty course fields is saved with those fields still empty', () => {
    const input = planE({ courses: [{ name: '', costPerLearner: '', learners: '' }] });
    const result = createPlan({ id: 'p1', owner: manager, input, now: T0 });
    expect(result.ok && result.plan.input).toEqual(input);
  });

  it('S-6 #3: a plan with an empty name is not created', () => {
    expect(createPlan({ id: 'p1', owner: manager, input: planE({ name: '  ' }), now: T0 })).toEqual({
      ok: false,
      refusal: 'invalid-plan',
    });
  });

  it('S-6 #5: a plan with an invalid field (26 learners for a team of 25) is not created', () => {
    const input = planE({ courses: [{ name: 'A', costPerLearner: '10', learners: '26' }] });
    expect(createPlan({ id: 'p1', owner: manager, input, now: T0 })).toEqual({ ok: false, refusal: 'invalid-plan' });
  });

  it('A.4 table: only an L&D Manager creates plans', () => {
    expect(createPlan({ id: 'p1', owner: approver, input: planE(), now: T0 })).toEqual({ ok: false, refusal: 'not-allowed' });
  });
});

describe('A.4 status table', () => {
  it.each(ALLOWED)('A.4: %s → %s by %o is allowed', (from, action, actor, to) => {
    const result = applyAction(planRecord(from), { action, actor, now: T1, reason: REASON });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.plan?.status ?? null).toBe(to);
  });

  const refused = STATUSES.flatMap((from) =>
    ACTIONS.flatMap((action) =>
      [manager, approver]
        .filter((actor) => !ALLOWED.some(([f, a, who]) => f === from && a === action && who === actor))
        .map((actor) => [from, action, actor] as const),
    ),
  );

  it.each(refused)('A.4 #1: %s → %s by %o is refused', (from, action, actor) => {
    const result = applyAction(planRecord(from), { action, actor, now: T1, reason: REASON });
    expect(result.ok).toBe(false);
  });

  it('A.4 #1: the right role on the wrong status is refused as wrong-status', () => {
    expect(applyAction(planRecord('approved'), { action: 'approve', actor: approver, now: T1 })).toEqual({
      ok: false,
      refusal: 'wrong-status',
    });
  });

  it('A.4 #2, A.5 #3: another manager cannot save, submit or delete a plan they do not own', () => {
    for (const action of ['save', 'submit', 'delete'] as const) {
      expect(applyAction(planRecord('draft'), { action, actor: otherManager, now: T1 })).toEqual({
        ok: false,
        refusal: 'not-allowed',
      });
    }
  });

  it('S-20 #5: an L&D Manager can never approve or return, even their own submitted plan', () => {
    for (const action of ['approve', 'return'] as const) {
      expect(applyAction(planRecord('submitted'), { action, actor: manager, now: T1, reason: REASON })).toEqual({
        ok: false,
        refusal: 'not-allowed',
      });
    }
  });
});

describe('history and timestamps', () => {
  it('A.4 #3: saving does not add a history entry, and the saved input is kept', () => {
    const input = planE({ name: 'Renamed' });
    const result = applyAction(planRecord('draft'), { action: 'save', actor: manager, now: T1, input });
    expect(result.ok && result.plan?.history).toHaveLength(1);
    expect(result.ok && result.plan?.input).toEqual(input);
    expect(result.ok && result.plan?.updatedAt).toBe(T1.toISOString());
  });

  it('S-7 #1: submitting adds a "Submitted" entry with the manager and time', () => {
    const result = applyAction(planRecord('draft'), { action: 'submit', actor: manager, now: T1 });
    if (!result.ok || !result.plan) throw new Error('expected a plan');
    expect(result.plan.history.at(-1)).toEqual({
      action: 'submitted',
      actorId: manager.id,
      actorName: manager.name,
      at: T1.toISOString(),
    });
    expect(result.plan.submittedAt).toBe(T1.toISOString());
  });

  it('S-7 #6: submitting with unsaved changes submits those changes', () => {
    const input = planE({ budget: '40,000' });
    const result = applyAction(planRecord('draft'), { action: 'submit', actor: manager, now: T1, input });
    expect(result.ok && result.plan?.input).toEqual(input);
  });

  it('S-7 #3: a draft with no budget, or an invalid field, cannot be submitted', () => {
    const noBudget = planRecord('draft', { input: planE({ budget: '' }) });
    expect(applyAction(noBudget, { action: 'submit', actor: manager, now: T1 })).toEqual({ ok: false, refusal: 'invalid-plan' });
    const input = planE({ budget: '30,000', teamSize: '0' });
    expect(applyAction(planRecord('draft'), { action: 'submit', actor: manager, now: T1, input })).toEqual({
      ok: false,
      refusal: 'invalid-plan',
    });
  });

  it('S-6 #5: a save with an invalid field is refused', () => {
    const input = planE({ teamSize: '0' });
    expect(applyAction(planRecord('draft'), { action: 'save', actor: manager, now: T1, input })).toEqual({
      ok: false,
      refusal: 'invalid-plan',
    });
  });

  it('S-17 #1, S-20 #7: approving adds an "Approved" entry naming the Approver account', () => {
    const result = applyAction(planRecord('submitted'), { action: 'approve', actor: approver, now: T1 });
    if (!result.ok || !result.plan) throw new Error('expected a plan');
    expect(result.plan.history.at(-1)).toEqual({
      action: 'approved',
      actorId: approver.id,
      actorName: approver.name,
      at: T1.toISOString(),
    });
    expect(result.plan.decidedAt).toBe(T1.toISOString());
  });

  it('S-18 #2: returning adds a "Returned" entry with the Approver, the time and the reason', () => {
    const result = applyAction(planRecord('submitted'), { action: 'return', actor: approver, now: T1, reason: REASON });
    if (!result.ok || !result.plan) throw new Error('expected a plan');
    expect(result.plan.history.at(-1)).toEqual({
      action: 'returned',
      actorId: approver.id,
      actorName: approver.name,
      at: T1.toISOString(),
      reason: REASON,
    });
  });

  it('S-18 #2–#4: the reason must be 10 to 500 characters after trimming', () => {
    const tryReason = (reason: string | undefined) =>
      applyAction(planRecord('submitted'), { action: 'return', actor: approver, now: T1, reason }).ok;
    expect(tryReason('  1234567890  ')).toBe(true);
    expect(tryReason('123456789')).toBe(false);
    expect(tryReason('          ')).toBe(false);
    expect(tryReason(undefined)).toBe(false);
    expect(tryReason('x'.repeat(500))).toBe(true);
    expect(tryReason('x'.repeat(501))).toBe(false);
    expect(applyAction(planRecord('submitted'), { action: 'return', actor: approver, now: T1, reason: 'short' })).toEqual({
      ok: false,
      refusal: 'reason-invalid',
    });
  });

  it('S-10 #3: a reason keeps its inner line breaks and <script> text exactly', () => {
    const reason = 'Line one\nLine two <script>alert(1)</script>';
    const result = applyAction(planRecord('submitted'), { action: 'return', actor: approver, now: T1, reason });
    expect(result.ok && result.plan?.history.at(-1)?.reason).toBe(reason);
  });

  it('S-11 #2: saving a Returned plan keeps it Returned with the changes', () => {
    const input = planE({ budget: '45,000' });
    const result = applyAction(planRecord('returned'), { action: 'save', actor: manager, now: T1, input });
    expect(result.ok && result.plan?.status).toBe('returned');
    expect(result.ok && result.plan?.input).toEqual(input);
  });

  it('S-11 #3, S-19 #1: resubmitting adds "Resubmitted" and keeps the earlier entries', () => {
    const before = planRecord('returned');
    const result = applyAction(before, { action: 'resubmit', actor: manager, now: T1 });
    if (!result.ok || !result.plan) throw new Error('expected a plan');
    expect(result.plan.history.slice(0, -1)).toEqual(before.history);
    expect(result.plan.history.map((e) => e.action)).toEqual(['created', 'submitted', 'returned', 'resubmitted']);
    expect(result.plan.decidedAt).toBeNull();
  });

  it('S-11 #4: a Returned plan with an invalid field cannot be resubmitted', () => {
    const input = planE({ budget: 'abc' });
    expect(applyAction(planRecord('returned'), { action: 'resubmit', actor: manager, now: T1, input })).toEqual({
      ok: false,
      refusal: 'invalid-plan',
    });
  });

  it('A.4 #4: an action never changes the history entries already there', () => {
    const before = planRecord('submitted');
    const snapshot = structuredClone(before.history);
    applyAction(before, { action: 'return', actor: approver, now: T1, reason: REASON });
    expect(before.history).toEqual(snapshot);
  });

  it('S-16 #3, A.4 #2: approving or returning never changes the plan\'s fields, even if an input is passed', () => {
    const before = planRecord('submitted');
    const input = planE({ budget: '999,999' });
    for (const action of ['approve', 'return'] as const) {
      const result = applyAction(before, { action, actor: approver, now: T1, reason: REASON, input });
      expect(result.ok && result.plan?.input).toEqual(before.input);
    }
  });

  it('A.4: deleting a draft gives no plan', () => {
    expect(applyAction(planRecord('draft'), { action: 'delete', actor: manager, now: T1 })).toEqual({ ok: true, plan: null });
  });

  it('A.6 #6: every timestamp written is a UTC ISO string', () => {
    const result = createPlan({ id: 'p', owner: manager, input: planE(), now: new Date('2026-12-13T03:09:00+02:00') });
    expect(result.ok && result.plan.createdAt).toBe('2026-12-13T01:09:00.000Z');
    expect(T0.toISOString()).toMatch(/Z$/);
  });
});
