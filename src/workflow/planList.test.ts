import { describe, expect, it } from 'vitest';
import { planRecord } from '../test/fixtures';
import { awaitingDecision, decidedPlans, filterByStatus, sortNewestFirst } from './planList';

describe('plan list', () => {
  it('S-14 #6: 00:15Z sorts before 23:30Z the day before, whatever the time zone', () => {
    const late = planRecord('draft', { id: 'late', updatedAt: '2026-12-12T23:30:00.000Z' });
    const early = planRecord('draft', { id: 'early', updatedAt: '2026-12-13T00:15:00.000Z' });
    // The sort reads only the stored UTC strings, so the result is the same in every time zone.
    expect(sortNewestFirst([late, early]).map((p) => p.id)).toEqual(['early', 'late']);
    expect(sortNewestFirst([early, late]).map((p) => p.id)).toEqual(['early', 'late']);
  });

  it('S-9 #1: newest first; equal times keep a stable order by id', () => {
    const a = planRecord('draft', { id: 'a', updatedAt: '2026-12-10T08:00:00.000Z' });
    const b = planRecord('draft', { id: 'b', updatedAt: '2026-12-10T08:00:00.000Z' });
    const c = planRecord('draft', { id: 'c', updatedAt: '2026-12-11T08:00:00.000Z' });
    const input = [b, a, c];
    expect(sortNewestFirst(input).map((p) => p.id)).toEqual(['c', 'a', 'b']);
    expect(input.map((p) => p.id)).toEqual(['b', 'a', 'c']);
  });

  it('S-9 #3: Returned shows only Returned plans; All shows every plan', () => {
    const plans = [
      planRecord('draft', { id: 'd' }),
      planRecord('returned', { id: 'r' }),
      planRecord('submitted', { id: 's' }),
    ];
    expect(filterByStatus(plans, 'returned').map((p) => p.id)).toEqual(['r']);
    expect(filterByStatus(plans, 'all').map((p) => p.id)).toEqual(['d', 'r', 's']);
  });

  it('S-15 #1, #4: Awaiting decision holds only Submitted plans, the oldest submission first', () => {
    const plans = [
      planRecord('submitted', { id: 'new', submittedAt: '2026-12-12T10:00:00.000Z' }),
      planRecord('draft', { id: 'draft' }),
      planRecord('submitted', { id: 'old', submittedAt: '2026-12-09T10:00:00.000Z' }),
      planRecord('approved', { id: 'approved' }),
      planRecord('returned', { id: 'returned' }),
      planRecord('submitted', { id: 'same-b', submittedAt: '2026-12-10T10:00:00.000Z' }),
      planRecord('submitted', { id: 'same-a', submittedAt: '2026-12-10T10:00:00.000Z' }),
    ];
    expect(awaitingDecision(plans).map((p) => p.id)).toEqual(['old', 'same-a', 'same-b', 'new']);
  });

  it('S-15 #3, #4: Decided holds Approved and Returned plans, the most recent decision first by stored UTC time', () => {
    const plans = [
      planRecord('approved', { id: 'late-local', decidedAt: '2026-12-12T23:30:00.000Z' }),
      planRecord('submitted', { id: 'submitted' }),
      planRecord('returned', { id: 'newest', decidedAt: '2026-12-13T00:15:00.000Z' }),
      planRecord('draft', { id: 'draft' }),
      planRecord('approved', { id: 'oldest', decidedAt: '2026-12-01T08:00:00.000Z' }),
      planRecord('returned', { id: 'unknown', decidedAt: null }),
    ];
    expect(decidedPlans(plans).map((p) => p.id)).toEqual(['newest', 'late-local', 'oldest', 'unknown']);
  });

  it('a Submitted plan with no stored submission time sorts last', () => {
    const plans = [
      planRecord('submitted', { id: 'none', submittedAt: null }),
      planRecord('submitted', { id: 'dated', submittedAt: '2026-12-10T10:00:00.000Z' }),
    ];
    expect(awaitingDecision(plans).map((p) => p.id)).toEqual(['dated', 'none']);
    expect(awaitingDecision([...plans].reverse()).map((p) => p.id)).toEqual(['dated', 'none']);
  });
});
