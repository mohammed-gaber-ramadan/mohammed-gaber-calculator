import { beforeEach, describe, expect, it } from 'vitest';
import {
  createLocalStorageRepository,
  PLAN_KEY_PREFIX,
  SAMPLE_LOADED_KEY,
  SCHEMA_VERSION,
  SCHEMA_VERSION_KEY,
} from './localStorageRepository';
import { samplePlans } from './sampleData';
import { MemoryStorage } from '../test/memoryStorage';
import { planRecord, T0, T1 } from '../test/fixtures';
import { planE } from '../test/planE';

let storage: MemoryStorage;
let repo: ReturnType<typeof createLocalStorageRepository>;

beforeEach(() => {
  storage = new MemoryStorage();
  repo = createLocalStorageRepository(() => storage);
});

const unavailable = (reason: string) => ({ ok: false, error: { kind: 'storage-unavailable', reason } });

describe('localStorage repository', () => {
  it('S-6 #2, #4: a plan reads back exactly as stored, empty fields included', async () => {
    const plan = planRecord('draft', { input: planE({ budget: '', courses: [{ name: '', costPerLearner: '', learners: '' }] }) });
    await repo.create(plan);
    expect(await repo.get(plan.id)).toEqual({ ok: true, value: plan });
    expect(await repo.list()).toEqual({ ok: true, value: { plans: [plan], unreadable: 0 } });
  });

  it('writes the schema version with the first plan', async () => {
    await repo.create(planRecord());
    expect(storage.getItem(SCHEMA_VERSION_KEY)).toBe(String(SCHEMA_VERSION));
  });

  it('create refuses an id that is already used', async () => {
    await repo.create(planRecord());
    expect(await repo.create(planRecord())).toEqual({ ok: false, error: { kind: 'conflict' } });
  });

  it('A.4 #1: update stores version + 1 only when the stored version is the expected one', async () => {
    const plan = planRecord();
    await repo.create(plan);
    const updated = await repo.update({ ...plan, input: planE({ name: 'Changed' }) }, 1);
    expect(updated.ok && updated.value.version).toBe(2);
    expect(await repo.update(plan, 1)).toEqual({ ok: false, error: { kind: 'conflict' } });
    const stored = await repo.get(plan.id);
    expect(stored.ok && stored.value.input.name).toBe('Changed');
  });

  it('update and remove of a missing plan are not-found', async () => {
    expect(await repo.update(planRecord(), 1)).toEqual({ ok: false, error: { kind: 'not-found' } });
    expect(await repo.remove('nope', 1)).toEqual({ ok: false, error: { kind: 'not-found' } });
    expect(await repo.get('nope')).toEqual({ ok: false, error: { kind: 'not-found' } });
  });

  it('S-8 #1: remove deletes the plan only at the expected version', async () => {
    await repo.create(planRecord());
    expect(await repo.remove('plan-1', 2)).toEqual({ ok: false, error: { kind: 'conflict' } });
    expect(await repo.remove('plan-1', 1)).toEqual({ ok: true, value: null });
    expect(storage.getItem(`${PLAN_KEY_PREFIX}plan-1`)).toBeNull();
  });

  it('S-6 #8: a full store gives storage-unavailable and keeps the stored plan as it was', async () => {
    const plan = planRecord();
    await repo.create(plan);
    storage.failWrites = true;
    expect(await repo.update({ ...plan, input: planE({ name: 'Lost' }) }, 1)).toEqual(unavailable('write-failed'));
    expect(await repo.create(planRecord('draft', { id: 'p2' }))).toEqual(unavailable('write-failed'));
    expect(await repo.get(plan.id)).toEqual({ ok: true, value: plan });
  });

  it('S-6 #8: no storage at all (blocked by the browser) gives storage-unavailable', async () => {
    const none = createLocalStorageRepository(() => undefined);
    expect(await none.list()).toEqual(unavailable('unavailable'));
    expect(await none.create(planRecord())).toEqual(unavailable('unavailable'));
    expect(await none.get('plan-1')).toEqual(unavailable('unavailable'));
    expect(await none.ensureSampleData(T0)).toEqual(unavailable('unavailable'));
    const throwing = createLocalStorageRepository(() => {
      throw new DOMException('denied', 'SecurityError');
    });
    expect(await throwing.list()).toEqual(unavailable('unavailable'));
  });

  describe('GR-6 #5: malformed stored data', () => {
    const bad = [
      'not json',
      '{"id":"x"}',
      'null',
      '[]',
      JSON.stringify({ ...planRecord(), status: 'deleted' }),
      JSON.stringify({ ...planRecord(), createdAt: '13/12/2026' }),
      JSON.stringify({ ...planRecord(), input: { ...planE(), currency: 'GBP' } }),
      JSON.stringify({ ...planRecord(), version: 0 }),
      JSON.stringify({ ...planRecord(), history: [{ action: 'hacked', actorId: 'a', actorName: 'b', at: T0.toISOString() }] }),
    ];

    it.each(bad)('GR-6 #5: skips and counts %s, and keeps reading the rest', async (raw) => {
      await repo.create(planRecord('draft', { id: 'good' }));
      storage.setItem(`${PLAN_KEY_PREFIX}x`, raw);
      const list = await repo.list();
      expect(list).toEqual({ ok: true, value: { plans: [expect.objectContaining({ id: 'good' })], unreadable: 1 } });
      expect(await repo.get('x')).toEqual({ ok: false, error: { kind: 'not-found' } });
    });

    it('GR-6 #4, #5: text such as <img onerror> stays plain data and the record is still read', async () => {
      const xss = '<img src=x onerror=alert(1)>';
      const plan = planRecord('draft', { input: planE({ name: xss, periodStart: xss }) });
      await repo.create(plan);
      const read = await repo.get(plan.id);
      expect(read.ok && read.value.input.name).toBe(xss);
    });

    it('GR-6 #5: a record whose id does not match its key is unreadable', async () => {
      storage.setItem(SCHEMA_VERSION_KEY, String(SCHEMA_VERSION));
      storage.setItem(`${PLAN_KEY_PREFIX}other`, JSON.stringify(planRecord()));
      expect(await repo.list()).toEqual({ ok: true, value: { plans: [], unreadable: 1 } });
    });

    it('GR-6 #5: an unreadable plan is never overwritten by a write', async () => {
      storage.setItem(SCHEMA_VERSION_KEY, String(SCHEMA_VERSION));
      storage.setItem(`${PLAN_KEY_PREFIX}plan-1`, 'garbage');
      expect(await repo.create(planRecord())).toEqual({ ok: false, error: { kind: 'conflict' } });
      expect(await repo.update(planRecord(), 1)).toEqual({ ok: false, error: { kind: 'not-found' } });
      expect(await repo.remove('plan-1', 1)).toEqual({ ok: false, error: { kind: 'not-found' } });
      expect(storage.getItem(`${PLAN_KEY_PREFIX}plan-1`)).toBe('garbage');
    });

    it('drops properties it does not know, such as __proto__', async () => {
      storage.setItem(SCHEMA_VERSION_KEY, String(SCHEMA_VERSION));
      const raw = JSON.stringify(planRecord()).replace('{', '{"__proto__":{"polluted":true},"extra":1,');
      storage.setItem(`${PLAN_KEY_PREFIX}plan-1`, raw);
      const read = await repo.get('plan-1');
      expect(read.ok).toBe(true);
      expect(read.ok && Object.keys(read.value)).not.toContain('extra');
      expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    });
  });

  describe('schema version', () => {
    it.each(['3', '0', 'x', ''])('an unknown schema version "%s" is storage-unavailable, not unreadable plans, and nothing is written', async (version) => {
      storage.setItem(`${PLAN_KEY_PREFIX}plan-1`, JSON.stringify(planRecord()));
      storage.setItem(SCHEMA_VERSION_KEY, version);
      const writesBefore = storage.writes;
      const before = storage.keys().map((k) => [k, storage.getItem(k)]);

      expect(await repo.list()).toEqual(unavailable('unsupported-schema-version'));
      expect(await repo.get('plan-1')).toEqual(unavailable('unsupported-schema-version'));
      expect(await repo.create(planRecord('draft', { id: 'p2' }))).toEqual(unavailable('unsupported-schema-version'));
      expect(await repo.update(planRecord(), 1)).toEqual(unavailable('unsupported-schema-version'));
      expect(await repo.remove('plan-1', 1)).toEqual(unavailable('unsupported-schema-version'));
      expect(await repo.ensureSampleData(T0)).toEqual(unavailable('unsupported-schema-version'));
      expect(await repo.resetToSampleData(T0)).toEqual(unavailable('unsupported-schema-version'));

      expect(storage.writes).toBe(writesBefore);
      expect(storage.keys().map((k) => [k, storage.getItem(k)])).toEqual(before);
    });

    /** A plan as version 1 stored it: the period as text, no period dates. */
    function v1Plan(id: string, period = 'Q1 2027') {
      const record = planRecord('draft', { id });
      const input: Record<string, unknown> = { ...record.input, period };
      delete input.periodStart;
      delete input.periodEnd;
      return { ...record, input };
    }

    it('version 1 data is migrated: every plan is kept with empty period dates, and version 2 is written', async () => {
      storage.setItem(SCHEMA_VERSION_KEY, '1');
      storage.setItem(SAMPLE_LOADED_KEY, T0.toISOString());
      storage.setItem(`${PLAN_KEY_PREFIX}a`, JSON.stringify(v1Plan('a')));
      storage.setItem(`${PLAN_KEY_PREFIX}b`, JSON.stringify(v1Plan('b', 'الربع الأول 2027')));
      storage.setItem(`${PLAN_KEY_PREFIX}broken`, '{not json');

      const list = await repo.list();
      expect(list.ok && list.value.plans.map((p) => p.id).sort()).toEqual(['a', 'b']);
      expect(list.ok && list.value.unreadable).toBe(1);
      for (const id of ['a', 'b']) {
        const read = await repo.get(id);
        const expected = planRecord('draft', { id });
        expect(read).toEqual({ ok: true, value: { ...expected, input: { ...expected.input, periodStart: '', periodEnd: '' } } });
        expect(storage.getItem(`${PLAN_KEY_PREFIX}${id}`)).not.toContain('"period":');
      }
      expect(storage.getItem(SCHEMA_VERSION_KEY)).toBe(String(SCHEMA_VERSION));
      expect(storage.getItem(`${PLAN_KEY_PREFIX}broken`)).toBe('{not json');
      // The samples are not loaded again over the migrated plans (DR-1 #4).
      expect(await repo.ensureSampleData(T1)).toEqual({ ok: true, value: { loaded: false } });
    });

    it('a migration that cannot write reports write-failed and leaves version 1 to try again', async () => {
      storage.setItem(SCHEMA_VERSION_KEY, '1');
      storage.setItem(`${PLAN_KEY_PREFIX}a`, JSON.stringify(v1Plan('a')));
      storage.failWrites = true;
      expect(await repo.list()).toEqual(unavailable('write-failed'));
      storage.failWrites = false;
      expect(storage.getItem(SCHEMA_VERSION_KEY)).toBe('1');
      const list = await repo.list();
      expect(list.ok && list.value.plans.map((p) => p.id)).toEqual(['a']);
    });

    it('plans stored with no schema version are treated as an unknown version', async () => {
      storage.setItem(`${PLAN_KEY_PREFIX}plan-1`, JSON.stringify(planRecord()));
      expect(await repo.list()).toEqual(unavailable('unsupported-schema-version'));
    });
  });

  describe('DR-1 sample data', () => {
    it('DR-1 #1: an empty browser gets the sample plans, with the schema version', async () => {
      expect(await repo.ensureSampleData(T0)).toEqual({ ok: true, value: { loaded: true } });
      const list = await repo.list();
      expect(list.ok && list.value.plans.map((p) => p.id).sort()).toEqual(samplePlans(T0).map((p) => p.id).sort());
      expect(list.ok && list.value.unreadable).toBe(0);
      expect(storage.getItem(SCHEMA_VERSION_KEY)).toBe('2');
      expect(storage.getItem(SAMPLE_LOADED_KEY)).toBe(T0.toISOString());
    });

    it('DR-1 #4: sample data is loaded once, and later changes are kept', async () => {
      await repo.ensureSampleData(T0);
      const first = samplePlans(T0)[0];
      if (!first) throw new Error('no sample plans');
      await repo.remove(first.id, first.version);
      expect(await repo.ensureSampleData(T1)).toEqual({ ok: true, value: { loaded: false } });
      expect(await repo.get(first.id)).toEqual({ ok: false, error: { kind: 'not-found' } });
    });

    it('S-6 #8: a failed sample load reports storage-unavailable and can be tried again', async () => {
      storage.failWrites = true;
      expect(await repo.ensureSampleData(T0)).toEqual(unavailable('write-failed'));
      storage.failWrites = false;
      expect(await repo.ensureSampleData(T0)).toEqual({ ok: true, value: { loaded: true } });
    });

    it('DR-2 #2, #3: reset replaces every plan with the samples and keeps the language choice', async () => {
      storage.setItem('tbc.language', 'ar');
      await repo.ensureSampleData(T0);
      await repo.create(planRecord('draft', { id: 'mine' }));
      storage.setItem(`${PLAN_KEY_PREFIX}broken`, 'garbage');
      expect(await repo.resetToSampleData(T1)).toEqual({ ok: true, value: null });
      const list = await repo.list();
      expect(list.ok && list.value.plans.map((p) => p.id).sort()).toEqual(samplePlans(T1).map((p) => p.id).sort());
      expect(list.ok && list.value.unreadable).toBe(0);
      expect(storage.getItem('tbc.language')).toBe('ar');
    });

    it('A.4 #1: reset gives each sample a newer version, so a tab holding the old version cannot save over it', async () => {
      await repo.ensureSampleData(T0);
      const draft = await repo.get('sample-layla-draft');
      if (!draft.ok) throw new Error('missing sample');
      await repo.update(draft.value, 1); // now version 2
      await repo.resetToSampleData(T1);
      const reset = await repo.get('sample-layla-draft');
      expect(reset.ok && reset.value.version).toBe(3);
      expect(await repo.update(draft.value, 1)).toEqual({ ok: false, error: { kind: 'conflict' } });
    });

    it('a refused removal is reported as write-failed, for delete and for reset', async () => {
      await repo.create(planRecord());
      storage.failRemoves = true;
      expect(await repo.remove('plan-1', 1)).toEqual(unavailable('write-failed'));
      expect(await repo.resetToSampleData(T1)).toEqual(unavailable('write-failed'));
    });

    it('reset reports a failed write', async () => {
      await repo.ensureSampleData(T0);
      storage.failWrites = true;
      expect(await repo.resetToSampleData(T1)).toEqual(unavailable('write-failed'));
    });
  });
});
