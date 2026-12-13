import { describe, expect, it } from 'vitest';
import { planRecord } from '../test/fixtures';
import { filterByStatus, sortNewestFirst } from './planList';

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
});
