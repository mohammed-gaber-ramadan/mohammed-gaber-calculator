import { describe, expect, it } from 'vitest';
import { isHistoryAction, isPlanStatus, isUtcTimestamp } from './planRecord';

describe('plan record checks', () => {
  it('A.4: knows the four statuses and nothing else', () => {
    for (const s of ['draft', 'submitted', 'approved', 'returned']) expect(isPlanStatus(s)).toBe(true);
    for (const s of ['Draft', 'deleted', '', 1, null, undefined]) expect(isPlanStatus(s)).toBe(false);
  });

  it('A.4 #3: knows the five history actions and nothing else', () => {
    for (const a of ['created', 'submitted', 'returned', 'resubmitted', 'approved']) expect(isHistoryAction(a)).toBe(true);
    for (const a of ['saved', 'deleted', {}, 0]) expect(isHistoryAction(a)).toBe(false);
  });

  it('A.6 #6: accepts only UTC ISO 8601 timestamps for real dates', () => {
    expect(isUtcTimestamp('2026-12-13T01:09:00.000Z')).toBe(true);
    expect(isUtcTimestamp(new Date(0).toISOString())).toBe(true);
    for (const bad of [
      '2026-12-13T01:09:00Z',
      '2026-12-13T03:09:00.000+02:00',
      '2026-02-30T00:00:00.000Z',
      '2026-13-01T00:00:00.000Z',
      '13/12/2026',
      '',
      1_765_000_000_000,
      null,
    ]) {
      expect(isUtcTimestamp(bad)).toBe(false);
    }
  });
});
