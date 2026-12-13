import { describe, expect, it } from 'vitest';
import { migratePlanV1ToV2 } from './migrations';
import { planRecord } from '../test/fixtures';

describe('migratePlanV1ToV2', () => {
  it('replaces the period text with empty period dates and keeps everything else', () => {
    const record = planRecord('submitted');
    const input: Record<string, unknown> = { ...record.input, period: 'Q1 2027' };
    delete input.periodStart;
    delete input.periodEnd;
    const v1 = { ...record, input };
    expect(migratePlanV1ToV2(v1)).toEqual({ ...record, input: { ...record.input, periodStart: '', periodEnd: '' } });
  });

  it('leaves a version 2 plan and anything malformed exactly as it is', () => {
    const v2 = planRecord();
    expect(migratePlanV1ToV2(v2)).toBe(v2);
    for (const value of [null, 'plan', [], { input: 'x' }]) expect(migratePlanV1ToV2(value)).toBe(value);
  });
});
