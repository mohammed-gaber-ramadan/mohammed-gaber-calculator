import { describe, expect, it } from 'vitest';
import { parsePlanRecord } from './parsePlanRecord';
import { planRecord, T0 } from '../test/fixtures';
import { planE } from '../test/planE';

const good = () => JSON.parse(JSON.stringify(planRecord('returned'))) as Record<string, unknown>;
const at = T0.toISOString();
const course = { name: 'A', costPerLearner: '1', learners: '1' };

describe('GR-6 #5: parsePlanRecord rejects every malformed shape', () => {
  it('accepts a well-formed record', () => {
    expect(parsePlanRecord(good())).toEqual(planRecord('returned'));
  });

  const cases: [string, (r: Record<string, unknown>) => unknown][] = [
    ['an empty id', (r) => ({ ...r, id: '' })],
    ['a very long id', (r) => ({ ...r, id: 'x'.repeat(201) })],
    ['a numeric owner name', (r) => ({ ...r, ownerName: 7 })],
    ['a fractional version', (r) => ({ ...r, version: 1.5 })],
    ['a string version', (r) => ({ ...r, version: '1' })],
    ['a bad updatedAt', (r) => ({ ...r, updatedAt: 'yesterday' })],
    ['a bad submittedAt', (r) => ({ ...r, submittedAt: 'soon' })],
    ['a missing decidedAt', (r) => ({ ...r, decidedAt: undefined })],
    ['input that is not an object', (r) => ({ ...r, input: 'plan' })],
    ['a numeric start date', (r) => ({ ...r, input: { ...planE(), periodStart: 20270101 } })],
    ['no period at all', (r) => ({ ...r, input: { ...planE(), periodStart: undefined, periodEnd: undefined } })],
    ['a numeric team size', (r) => ({ ...r, input: { ...planE(), teamSize: 25 } })],
    ['a numeric currency', (r) => ({ ...r, input: { ...planE(), currency: 1 } })],
    ['courses that are not a list', (r) => ({ ...r, input: { ...planE(), courses: {} } })],
    ['51 courses', (r) => ({ ...r, input: { ...planE(), courses: Array.from({ length: 51 }, () => course) } })],
    ['a course that is not an object', (r) => ({ ...r, input: { ...planE(), courses: [null] } })],
    ['a course with a numeric cost', (r) => ({ ...r, input: { ...planE(), courses: [{ ...course, costPerLearner: 1 }] } })],
    ['history that is not a list', (r) => ({ ...r, history: 'created' })],
    ['empty history', (r) => ({ ...r, history: [] })],
    ['history not starting with "created"', (r) => ({ ...r, history: (r.history as unknown[]).slice(1) })],
    ['a history entry that is not an object', (r) => ({ ...r, history: [...(r.history as unknown[]), 3] })],
    ['an entry with an empty actor id', (r) => ({ ...r, history: [{ action: 'created', actorId: '', actorName: 'a', at }] })],
    ['a "returned" entry with no reason', (r) => ({ ...r, history: [...(r.history as unknown[]), { action: 'returned', actorId: 'a', actorName: 'a', at }] })],
    ['a reason on a non-return entry', (r) => ({ ...r, history: [{ action: 'created', actorId: 'a', actorName: 'a', at, reason: 'x' }] })],
    ['a Submitted plan with no submittedAt', (r) => ({ ...r, status: 'submitted', submittedAt: null, decidedAt: null })],
    ['a Returned plan with no decidedAt', (r) => ({ ...r, decidedAt: null })],
    ['a Draft with a submittedAt', (r) => ({ ...r, status: 'draft', history: (r.history as unknown[]).slice(0, 1), decidedAt: null })],
    ['an Approved plan whose history ends in "returned"', (r) => ({ ...r, status: 'approved' })],
    ['an array', () => []],
    ['a string', () => 'plan'],
  ];

  it.each(cases)('GR-6 #5: rejects %s', (_name, mutate) => {
    expect(parsePlanRecord(mutate(good()))).toBeNull();
  });

  it('reads a plan saved with the old `period` text, with empty period dates', () => {
    const legacyInput: Record<string, unknown> = { ...planE(), period: 'Q1 2027' };
    delete legacyInput.periodStart;
    delete legacyInput.periodEnd;
    const value = { ...good(), input: legacyInput };
    expect(parsePlanRecord(value)?.input).toEqual({ ...planE(), periodStart: '', periodEnd: '' });
  });

  it('accepts 0 courses in a draft and keeps each text exactly', () => {
    const value = { ...good(), input: { ...planE({ name: '  <b>x</b>  ' }), courses: [] } };
    expect(parsePlanRecord(value)?.input.name).toBe('  <b>x</b>  ');
  });
});
