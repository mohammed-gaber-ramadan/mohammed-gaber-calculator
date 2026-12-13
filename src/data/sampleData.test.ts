import { describe, expect, it } from 'vitest';
import { evaluatePlan, isUtcTimestamp, type PlanRecord } from '../domain';
import { DEMO_APPROVER, DEMO_MANAGER, SECOND_MANAGER } from './demoPeople';
import { parsePlanRecord } from './parsePlanRecord';
import { samplePlans } from './sampleData';
import { T0 } from '../test/fixtures';

const plans = samplePlans(T0);
const of = (ownerId: string) => plans.filter((p) => p.ownerId === ownerId);
const statuses = (list: PlanRecord[]) => new Set(list.map((p) => p.status));
const ARABIC = /[؀-ۿ]/;

describe('DR-1 sample plans', () => {
  it('DR-1 #1: belong to the demo L&D Manager and the second manager only', () => {
    expect(new Set(plans.map((p) => p.ownerId))).toEqual(new Set([DEMO_MANAGER.id, SECOND_MANAGER.id]));
    for (const p of plans) {
      expect(p.ownerName).toBe(p.ownerId === DEMO_MANAGER.id ? DEMO_MANAGER.name : SECOND_MANAGER.name);
    }
  });

  it('A.5 #1: names the three demo people', () => {
    expect([DEMO_MANAGER.name, DEMO_APPROVER.name, SECOND_MANAGER.name]).toEqual(['Layla Hassan', 'Omar Saeed', 'Karim Nabil']);
    expect([DEMO_MANAGER.role, DEMO_APPROVER.role, SECOND_MANAGER.role]).toEqual(['manager', 'approver', 'manager']);
  });

  it('DR-1 #2: the demo manager has every status; the second manager has a Draft and a Submitted plan', () => {
    expect(statuses(of(DEMO_MANAGER.id))).toEqual(new Set(['draft', 'submitted', 'approved', 'returned']));
    expect(statuses(of(SECOND_MANAGER.id)).has('draft')).toBe(true);
    expect(statuses(of(SECOND_MANAGER.id)).has('submitted')).toBe(true);
  });

  it('DR-1 #3: Submitted plans over and within budget, a non-SAR currency, and a returned-then-resubmitted history', () => {
    const submitted = plans.filter((p) => p.status === 'submitted').map((p) => evaluatePlan(p.input).figures.budget);
    expect(submitted.some((b) => Boolean(b?.overspend))).toBe(true);
    expect(submitted.some((b) => b !== null && b.overspend === null)).toBe(true);
    expect(plans.some((p) => p.input.currency !== 'SAR')).toBe(true);
    expect(
      plans.some((p) => {
        const actions = p.history.map((e) => e.action);
        return actions.includes('returned') && actions.includes('resubmitted');
      }),
    ).toBe(true);
  });

  it('S-16 #2: the over-budget sample is Plan E with a budget of 30,000 (over by SAR 8,000.00)', () => {
    const over = plans.find((p) => p.status === 'submitted' && evaluatePlan(p.input).figures.budget?.overspend);
    expect(over && evaluatePlan(over.input).figures.budget?.overspend?.amount).toBe(800_000n);
  });

  it('DR-1 #6: one plan has an Arabic plan name and Arabic course names', () => {
    expect(plans.some((p) => ARABIC.test(p.input.name) && p.input.courses.every((c) => ARABIC.test(c.name)))).toBe(true);
  });

  it('DR-1 #5, A.6 #6: every timestamp is UTC ISO and no later than the load time', () => {
    for (const p of plans) {
      const times = [p.createdAt, p.updatedAt, ...p.history.map((e) => e.at)];
      if (p.submittedAt) times.push(p.submittedAt);
      if (p.decidedAt) times.push(p.decidedAt);
      for (const t of times) {
        expect(isUtcTimestamp(t)).toBe(true);
        expect(Date.parse(t)).toBeLessThanOrEqual(T0.getTime());
      }
      const at = p.history.map((e) => Date.parse(e.at));
      expect([...at].sort((a, b) => a - b)).toEqual(at);
    }
  });

  it('DR-1 #5: timestamps move with the load time', () => {
    const later = new Date(T0.getTime() + 86_400_000);
    const shifted = samplePlans(later);
    expect(shifted.map((p) => Date.parse(p.createdAt) - Date.parse(plans.find((q) => q.id === p.id)?.createdAt ?? '')))
      .toEqual(plans.map(() => 86_400_000));
  });

  it('A.4: every sample is consistent with its status', () => {
    for (const p of plans) {
      const evaluation = evaluatePlan(p.input);
      if (p.status === 'draft') expect(evaluation.canSaveDraft).toBe(true);
      else expect(evaluation.canSubmit).toBe(true);
      expect(p.history[0]?.action).toBe('created');
      expect(p.history.at(-1)?.action).toBe(
        { draft: 'created', submitted: p.history.length > 2 ? 'resubmitted' : 'submitted', approved: 'approved', returned: 'returned' }[p.status],
      );
      expect(p.submittedAt === null).toBe(p.status === 'draft');
      expect(p.decidedAt !== null).toBe(p.status === 'approved' || p.status === 'returned');
      expect(p.version).toBe(1);
    }
  });

  it('GR-6 #5: every sample passes the stored-data check', () => {
    for (const p of plans) expect(parsePlanRecord(JSON.parse(JSON.stringify(p)))).toEqual(p);
  });

  it('has unique ids', () => {
    expect(new Set(plans.map((p) => p.id)).size).toBe(plans.length);
  });
});
